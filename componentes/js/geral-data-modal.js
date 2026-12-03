/* ============================================================
   MODAL DE DATA — pergunta "a partir de quando vale"
   RosterWork.pedirData({ titulo, mensagem, pergunta, textoConfirmar, confirmarPerigo,
                          data, conteudo, passado, minimo, mensagemMinimo,
                          aoConfirmar(iso), aoCancelar })
   Três respostas, nenhuma marcada: do próximo serviço, do serviço de hoje
   (o dia vira às 08h: de madrugada ainda é o de ontem) e de outra data (o
   campo, com máscara e calendário, só aparece nela). O Confirmar fica
   desligado até escolher; na outra data, até ela estar escrita inteira.
   Mínimo: o serviço de hoje (a configuração nunca muda o passado); com
   passado (o evento com data real, como a saída do setor), hoje − 7 dias.
   minimo (AAAA-MM-DD) sobe ele, com a frase mensagemMinimo. A resposta
   antes do mínimo não aparece; o futuro não tem teto. Sem passado, o
   calendário apaga os dias antes do mínimo (data-minimo no campo).
   data (AAAA-MM-DD) é a resposta de agora (mudar uma data): já vem marcada
   e o Confirmar só liga quando ela muda. titulo, mensagem (em cima) e
   pergunta trocam os textos do HTML; conteudo (um elemento) entra embaixo
   e sai ao fechar. Fecha só pelos botões. O #veu-data é fixo no shell; aqui
   só preenchemos e mostramos/escondemos (o geral-modal cuida do Tab
   preso/foco).
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var veu, tituloEl, mensagemEl, perguntaEl, opcaoProximo, opcaoHoje, radios, input, campoEl, erroEl,
    conteudoEl, btnConfirmar, btnCancelar;
  var padrao = {};   /* os textos do HTML, para voltar a eles */
  var aoConfirmar = null;
  var aoCancelar = null;
  var focoAnterior = null;
  var minimoAtual = null;      /* a primeira data que pode ser escolhida (Date à meia-noite) */
  var mensagemMinimo = '';     /* a frase de quando a data vem antes dela */
  var dias = {};               /* o dia (AAAA-MM-DD) das respostas fixas: { proximo, hoje } */
  var dataAtual = null;        /* a resposta de agora (AAAA-MM-DD), quando é mudar uma data */

  function preparar() {
    if (veu) return true;
    veu = document.getElementById('veu-data');
    if (!veu) return false;
    tituloEl = veu.querySelector('.modal-titulo');
    mensagemEl = veu.querySelector('.data-modal-mensagem');
    perguntaEl = veu.querySelector('.data-modal-pergunta .campo-rotulo');
    opcaoProximo = veu.querySelector('.data-modal-opcao-proximo');
    opcaoHoje = veu.querySelector('.data-modal-opcao-hoje');
    radios = veu.querySelectorAll('.data-modal-opcoes input[type="radio"]');
    conteudoEl = veu.querySelector('.data-modal-conteudo');
    padrao = { titulo: tituloEl.textContent, pergunta: perguntaEl.textContent };
    input = veu.querySelector('[data-recalculo-data]');
    campoEl = veu.querySelector('.data-modal-outra');
    erroEl = campoEl.querySelector('.campo-erro-texto');
    btnConfirmar = veu.querySelector('.data-modal-confirmar');
    btnCancelar = veu.querySelector('.data-modal-cancelar');
    if (RosterWork.campos) RosterWork.campos.ligarData(input);
    btnConfirmar.addEventListener('click', confirmar);
    btnCancelar.addEventListener('click', function () {
      var fn = aoCancelar;
      fechar();
      if (fn) fn();
    });
    veu.querySelector('.data-modal-opcoes').addEventListener('change', function (evento) {
      if (evento.target.name === 'data-modal-opcao') escolher();
    });
    input.addEventListener('input', atualizarConfirmar);
    input.addEventListener('keydown', function (evento) {
      /* Enter confirma aqui mesmo (vale também para o botão perigoso); o stopPropagation evita que o Enter global do
         geral-modal dispare em dobro */
      if (evento.key !== 'Enter') return;
      evento.preventDefault();
      evento.stopPropagation();
      if (!btnConfirmar.disabled) confirmar();
    });
    return true;
  }

  function fechar() {
    if (veu) veu.classList.remove('modal-veu--aberto');
    if (conteudoEl) { conteudoEl.textContent = ''; conteudoEl.classList.add('oculto'); }
    if (focoAnterior && focoAnterior.focus) focoAnterior.focus();
    focoAnterior = null;
  }

  function limparErro() {
    if (campoEl) campoEl.classList.remove('campo--erro');
    if (erroEl) erroEl.textContent = '';
  }
  function marcarErro(texto) {
    if (campoEl) campoEl.classList.add('campo--erro');
    if (erroEl) erroEl.textContent = texto;
  }

  /* meia-noite de hoje */
  function meiaNoiteHoje() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }

  /* a primeira data que pode ser escolhida: a configuração vale do dia de serviço em curso em diante (o dia vira às
     08h); o evento com data real (passado) volta até uma semana. minimo (AAAA-MM-DD), quando depois, sobe ele, com a
     frase própria. Sem passado, o campo leva a data em data-minimo, para o calendário apagar os dias antes dela */
  function definirMinimo(passado, minimo, mensagem) {
    var D = RosterWork.data;
    var M = RosterWork.mensagens;
    if (!passado) {
      minimoAtual = D.diaDeServico();
      mensagemMinimo = M.geral.dataAntesDoServico;
    } else {
      minimoAtual = meiaNoiteHoje();
      minimoAtual.setDate(minimoAtual.getDate() - 7);
      mensagemMinimo = M.geral.dataMuitoAntiga;
    }
    var acima = minimo ? D.paraData(D.isoParaBR(minimo)) : null;
    if (acima && acima > minimoAtual) {
      minimoAtual = acima;
      if (mensagem) mensagemMinimo = mensagem;
    }
    if (!passado) input.setAttribute('data-minimo', D.paraIsoDeData(minimoAtual));
    else input.removeAttribute('data-minimo');
  }

  /* a resposta marcada ('proximo', 'hoje', 'outra' ou null) */
  function marcada() {
    for (var i = 0; i < radios.length; i++) if (radios[i].checked) return radios[i].value;
    return null;
  }

  /* o Confirmar liga com uma resposta (na outra data, escrita inteira) e, ao mudar uma data, só quando ela muda */
  function atualizarConfirmar() {
    var resposta = marcada();
    var dia = resposta === 'outra'
      ? (input.value.length === 10 ? (RosterWork.data.paraISO(input.value) || input.value) : null)
      : (resposta ? dias[resposta] : null);
    btnConfirmar.disabled = !dia || (!!dataAtual && dia === dataAtual);
  }

  /* marcou uma resposta: o campo só aparece na outra data (e já recebe o foco) */
  function escolher() {
    var outra = marcada() === 'outra';
    campoEl.classList.toggle('oculto', !outra);
    limparErro();
    if (outra) input.focus();
    atualizarConfirmar();
  }

  function confirmar() {
    var D = RosterWork.data;
    var M = RosterWork.mensagens;
    var resposta = marcada();
    if (!resposta || btnConfirmar.disabled) return;
    limparErro();
    var iso = dias[resposta];
    if (resposta === 'outra') {
      var dt = D.paraData(input.value);
      if (!dt) { marcarErro(M.cadastro.dataInvalida); return; }
      dt.setHours(0, 0, 0, 0);
      if (minimoAtual && dt < minimoAtual) { marcarErro(mensagemMinimo); return; }
      iso = D.paraISO(input.value);
    }
    var fn = aoConfirmar;
    fechar();
    if (fn) fn(iso);
  }

  function pedirData(opcoes) {
    if (!preparar()) return;
    opcoes = opcoes || {};
    var D = RosterWork.data;
    var mensagem = opcoes.mensagem || '';
    mensagemEl.textContent = mensagem;
    mensagemEl.classList.toggle('oculto', !mensagem);
    tituloEl.textContent = opcoes.titulo || padrao.titulo;
    perguntaEl.textContent = opcoes.pergunta || padrao.pergunta;
    btnConfirmar.textContent = opcoes.textoConfirmar || 'Confirmar';
    /* botão de confirmação em vermelho para ações destrutivas */
    btnConfirmar.classList.toggle('botao--perigo', !!opcoes.confirmarPerigo);
    btnConfirmar.classList.toggle('botao--primario', !opcoes.confirmarPerigo);
    limparErro();
    conteudoEl.textContent = '';
    if (opcoes.conteudo) conteudoEl.appendChild(opcoes.conteudo);
    conteudoEl.classList.toggle('oculto', !opcoes.conteudo);
    definirMinimo(!!opcoes.passado, opcoes.minimo, opcoes.mensagemMinimo);
    /* as respostas fixas, com o nome do dia; a que fica antes do mínimo não aparece */
    var hoje = D.diaDeServico();
    var proximo = D.diaDeServico();
    proximo.setDate(proximo.getDate() + 1);
    dias = { proximo: D.paraIsoDeData(proximo), hoje: D.paraIsoDeData(hoje) };
    opcaoProximo.querySelector('.data-modal-dia').textContent = D.diaComNome(dias.proximo);
    opcaoHoje.querySelector('.data-modal-dia').textContent = D.diaComNome(dias.hoje);
    var semProximo = proximo < minimoAtual;
    var semHoje = hoje < minimoAtual;
    opcaoProximo.classList.toggle('oculto', semProximo);
    opcaoHoje.classList.toggle('oculto', semHoje);
    /* a resposta de agora já vem marcada; sem ela, nenhuma */
    dataAtual = opcoes.data || null;
    var marcar = null;
    if (dataAtual) {
      marcar = dataAtual === dias.proximo && !semProximo ? 'proximo'
        : (dataAtual === dias.hoje && !semHoje ? 'hoje' : 'outra');
    }
    for (var i = 0; i < radios.length; i++) radios[i].checked = radios[i].value === marcar;
    input.value = marcar === 'outra' ? D.isoParaBR(dataAtual) : '';
    campoEl.classList.toggle('oculto', marcar !== 'outra');
    atualizarConfirmar();
    aoConfirmar = opcoes.aoConfirmar || null;
    aoCancelar = opcoes.aoCancelar || null;
    focoAnterior = document.activeElement;
    veu.classList.add('modal-veu--aberto');
    /* o foco: no campo, quando a outra data já vem marcada; senão, na resposta marcada ou na primeira */
    var alvo = marcar === 'outra' ? input : null;
    for (var j = 0; !alvo && j < radios.length; j++) {
      if ((marcar ? radios[j].checked : true) && !radios[j].closest('.oculto')) alvo = radios[j];
    }
    RosterWork.focarJanela(veu, alvo, function () {
      if (alvo === input && input.select) input.select();
    });
  }

  window.RosterWork.pedirData = pedirData;
})();
