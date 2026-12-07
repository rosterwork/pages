/* ============================================================
   ESCALAS — o que cada item faz na caixa flutuante da célula da grade
   (escalas-celula-editar.js), no rascunho do Dia, com o mesmo código
   do painel (os itens do nome também abrem assim no menu da linha do
   painel do dia, e os do pelotão no menu Editar dele e nos menus dos
   títulos da lista, ao lado deles, a.noPainel:
   escalas-painel-ao-lado-caixa.js):
   - na caixa 2: Mudar o horário do serviço (escalas-painel-horario-dia
     › criar), Mudar o dia do serviço (escalas-painel-mudar-dia ›
     criar), Mudar de unidade neste dia (escalas-painel-remanejar ›
     criar, no Enviar), Editar onde fica (o mesmo do painel,
     escalas-painel-funcoes › naCaixa: as funções em grupos, com o menu
     do horário ao lado da caixa 2; o Esc com ele
     aberto fecha só ele), Mudar onde fica do estagiário (o Posto,
     escalas-estagio-posto.js), Mudar o horário da folga da linha riscada (escalas-
     painel-remover-listas › horarioDaFolga), Dar folga neste dia (num
     horário de serviço só, com o Horário dela) e Remover deste dia (escalas-painel-
     remover › analisarDoDia), o Devolver e o Remover deste dia do
     remanejado (escalas-painel-remover › analisarRemanejado: onde ele
     está, Devolver ou Tirar do dia), o Remover deste dia de quem veio
     de outro dia (escalas-painel-remover › analisarMudanca: Fica de
     folga, Muda para outra data ou Volta ao serviço), na linha riscada
     da mudança (pelo dia de antes) o Mudar o dia do serviço
     (escalas-painel-mudar-dia › criar com mudancaDaFolga) e o Dar folga
     neste dia (escalas-painel-remover › analisarFolgaDaMudanca), Mudar
     de guarnição (escalas-painel-mudar-guarnicao › perguntar), Remover
     da guarnição (escalas-painel-ciclo › perguntarSaida), Mudar a saída
     (escalas-painel-linha-menu › mudarSaida) e Mudar a entrada
     (escalas-painel-mudar-entrada › perguntar);
   - na hora, com o Desfazer: Cancelar a saída da guarnição, Cancelar a
     entrada na guarnição (escalas-painel-mudar-entrada › cancelar), Cancelar a
     folga e Desfazer a mudança (escalas-painel-linha-menu, os mesmos do
     painel; uma linha riscada por folga e por mudança de dia), o
     pontual que sai sem pergunta e a mudança de dia ainda no rascunho;
   - o Cancelar a troca da linha riscada e da linha de quem entrou por
     troca, na caixa 2 dele (escalas-celula-cancelar-troca.js: o Qual
     troca, com mais de uma, e os dias da troca, sem botão: o clique
     fora põe o cancelamento no rascunho das trocas, o X e o Esc fecham
     sem cancelar; e o Mudar só alguns dias);
   - o Adicionar afastamento e o Adicionar autorização de viagem do
     nome (quem é da unidade) e do Fora da escala: os do pelotão, já
     com ele, sem a pergunta Militar;
   - o painel do dia, já na tela do item: Registrar troca, o Remover
     deste dia de quem entrou de mais de um jeito ou por troca (também o
     Tirar do dia do remanejado nesses casos) e o painel;
   - o Editar a extrajornada de quem está de extra no dia: os quatro
     itens da caixa da extra (escalas-celula-extra.js);
   - o pelotão (o menu do dia, o mesmo molde e os mesmos itens do
     Editar o dia do painel, escalas-painel-editar › menuDoDia):
     Adicionar neste dia (escolhido o nome, ele já entra no
     dia, ao vivo, nas horas livres, e a linha dele aparece na célula na
     hora; a caixa continua com o horário e o banco de horas, com o
     Contabilizar marcado; o mesmo no nome em vermelho do Fora da
     escala, já com ele), Adicionar estagiário (o Estágio, o Militar e,
     escolhido ele, que entra na hora como no Adicionar neste dia, o
     Horário e o Posto, escalas-estagio-posto.js), Adicionar à guarnição
     (escalas-painel-adicionar › lerGuarnicao e desenharGuarnicao; o
     mesmo no nome em vermelho do Fora da escala, escalas-celula-fora.js),
     Adicionar extra neste dia (escalas-celula-extra.js), Trazer de
     outra unidade (escalas-painel-remanejar › criar, no Trazer, na
     caixa 2), Adicionar afastamento e Adicionar
     autorização de viagem (a caixa 2 da página Afastamentos,
     afastamentos-celula.js › adicionarNaEscala: o Militar primeiro e,
     escolhido ele, as outras perguntas, no rascunho dos afastamentos;
     o efetivo começa a ser lido quando a caixa 1 aparece), Registrar
     troca de serviço (o formulário da troca no painel do dia, sem
     militar, com o dia escolhido) e Abrir o painel do dia. O Oficial de Área do título (escalas-celula-
     oficial.js) usa o campo do Adicionar, o Remover e a pergunta, e o
     Pôr como Oficial de Área do nome vai para ele. A lista do campo de
     militar da caixa 2 mostra as faixas enquanto chega, e as do pelotão
     já começam a ser lidas quando a caixa 1 dele aparece. Trocar
     de item e o clique fora: o concluído fica (um passo do desfazer) e o
     que estava pela metade sai; o X e o Esc da caixa desistem do item
     aberto (o que ele fez sai do rascunho). Não cria HTML (clona os
     moldes) nem escreve estilo.
     RosterWork.escalasCelulaAcoes.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var conta = 0;   // nome único para os rádios e os campos de cada caixa

  function api() { return RW.escalasPainelEditar.sub; }
  function msg() { return RW.mensagens.escala; }
  function L() { return RW.mensagens.escala.linha; }
  function diaMes(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  /* o texto à vista do item (o título da folha do celular) */
  function textoDo(botao) { var s = botao && botao.querySelector('span'); return s ? (s.innerText || s.textContent).trim() : ''; }

  /* ---------- o ao vivo (o horário, o Remover do dia, a folga e a guarnição) ---------- */

  /* a resposta da caixa vai ao rascunho ao vivo; com o painel aberto no dia, a lista dele já mostra cada uma (daCelula).
     A caixa ao lado do menu da linha do painel (a.noPainel, escalas-painel-ao-lado-caixa.js): a lista se refaz só ao fechar */
  function vivo(a) { if (!a.vivo) { a.vivo = true; api().comecarVivo({ daCelula: !a.noPainel }); } }

  /* quem está entrando no dia pela caixa (o Adicionar neste dia e o Adicionar estagiário: o horário na mesma caixa) */
  function entrando(a) { return !!a && (a.acao === 'neste-dia' || a.acao === 'estagiario'); }

  /* a resposta está pela metade? (o horário fora de onde ele pode ficar, a pergunta do pontual sem resposta, a do
     Oficial de Área que vem de um pelotão, se sai de lá ou fica nas duas, escalas-celula-oficial.js, ou, nas perguntas do
     painel, o Mudar o dia, o Mudar de unidade e o Trazer, depois da primeira resposta, uma que falta ou a recusa do
     banco) */
  function pelaMetade(a) {
    if (a.acao === 'horario') {
      var c = a.sessao.calcular();
      return !c.ok || (c.pergunta && !a.sessao.est.banco);
    }
    if (a.perguntas) return a.perguntas.pelaMetade();
    /* o Posto do estagiário: Escolher os postos sem nenhum marcado */
    if (a.acao === 'estagiario' || a.acao === 'onde') return !!a.posto && a.posto.falta();
    /* quem veio de outro dia: sem nenhuma das três respostas */
    if (a.acao === 'mudanca') return !a.mudancaFazer;
    /* o remanejado: sem Devolver nem Tirar do dia, ou o Tirar do pontual sem resposta */
    if (a.acao === 'remanejado') return !a.remanFazer || (a.remanFazer === 'tirar' && !!a.remocao && a.remocao.tipo === 'pontual' && !a.escolha);
    return (!!a.remocao && a.remocao.tipo === 'pontual' && !a.escolha) || !!a.origemFalta
      || ((a.acao === 'remover' || a.acao === 'horario-folga') && !!a.horarioErrado);
  }

  /* o item termina: o que está concluído fica no rascunho (um passo do desfazer) e o dia é lido de novo com ele; o que
     ficou pela metade sai. modo 'guardar': fica, sem ler de novo (o painel vai abrir no dia); 'largar': sai tudo;
     'desistir' (o X e o Esc da caixa e, no celular, o Voltar da folha): o que o item fez sai, e o dia e as guarnições
     voltam a como estavam antes dele */
  function terminar(a, modo) {
    var acao = a.acao, tinha = a.vivo, desistir = modo === 'desistir';
    /* o Adicionar afastamento (ou autorização de viagem): o que foi respondido fica no rascunho dos afastamentos, e o novo
       em branco sai; o X e o Esc desistem (como na caixa da página Afastamentos) */
    if (acao === 'afastamento' && RW.afastamentosCelula) RW.afastamentosCelula.fechar(desistir);
    /* o Cancelar a troca: a troca escolhida entra no rascunho das trocas, para o Salvar (o X e o Esc não cancelam) */
    if (acao === 'cancelar-troca' && RW.escalasCelulaCancelarTroca) RW.escalasCelulaCancelarTroca.fechar(a, modo);
    /* a extra (o horário dela, pelo nome ou pelo Adicionar extra): o X e o Esc desistem do que mudou na caixa */
    if (acao === 'extra' && RW.escalasCelulaExtra) RW.escalasCelulaExtra.terminar(a, desistir);
    /* o Mudar o horário do sobreaviso: o X e o Esc desistem das horas escolhidas */
    if (acao === 'sobreaviso' && RW.escalasCelulaSobreavisoCaixa) RW.escalasCelulaSobreavisoCaixa.terminar(a, desistir);
    /* o Editar onde fica: o menu do horário fecha e o horário que se cruzava volta ao último que valia */
    if (acao === 'funcoes' && a.funcoes) { a.funcoes.fechar(modo); a.funcoes = null; }
    if (acao === 'remover-guarnicao' || acao === 'mudar-saida' || acao === 'mudar-guarnicao' || acao === 'mudar-entrada') {
      RW.escalasPainelCiclo.fecharPergunta(modo === 'largar' || desistir ? modo : 'guardar');
    }
    var metade = tinha && (desistir || ((acao === 'horario' || acao === 'remanejado' || acao === 'mudanca' || acao === 'horario-folga'
      || acao === 'estagiario' || acao === 'onde' || !!a.perguntas || !!a.remocao || !!a.origemFalta) && pelaMetade(a)));
    /* quem estava entrando pelo Adicionar neste dia (ou estagiário): a linha dele, posta na célula na hora, sai */
    if (desistir && entrando(a) && a.escolhido) RW.escalasDiaNaGrade.tirarNova(a.unidadeId, a.iso, a.escolhido.cpf);
    a.origemFalta = false;
    a.vivo = false;
    a.acao = null;
    if (!tinha || !api().diaAberto()) return;   // o dia da célula, ou o do painel aberto nele
    if (modo === 'largar') { api().largarVivo(); return; }
    if (metade) api().aoVivo(null, false);
    /* no painel, a lista ainda mostra o dia de antes da caixa: o desistir não a refaz (o menu da linha fica aberto) */
    if ((api().terminarVivo() && modo !== 'guardar') || (desistir && !a.noPainel)) api().redesenhar();
  }

  /* a caixa fecha (escalas-celula-editar.js › fecharTudo) */
  function fechar(a, modo) { if (a.acao) terminar(a, modo); }

  /* troca de item (ou, doVoltar, a folha que voltou ao menu): o item de antes termina (modo: o de terminar) e a caixa 2
     fecha */
  function encerrar(c, doVoltar, modo) {
    var a = c.a;
    if (!a) return;
    terminar(a, modo);
    a.sessao = null;
    a.remocao = null;
    a.perguntas = null;
    a.reman = null;
    a.remanFazer = null;
    a.mudanca = null;
    a.mudancaFazer = null;
    a.entrada = null;
    a.posto = null;
    a.funcoes = null;
    a.sairam = null;
    a.folgaHorario = null;
    a.escolha = a.escolhido = null;
    a.botao = null;
    a.sobreavisoItem = null;
    if (!doVoltar && a.caixa) a.caixa.fecharSegunda();
  }

  /* ---------- a caixa 2 do horário e do Remover do dia ---------- */

  /* a pergunta: a frase (vazia, só as respostas) e as duas respostas; naoPrimeiro: a folga (o Não descontar em cima, e o
     Motivo dela embaixo das respostas: cfg.motivo, de motivoDaFolga) */
  function pergunta(caixa, cfg, aoResponder) {
    var q = function (s) { return caixa.querySelector(s); };
    var texto = q('.escala-celula-pergunta-texto'), sim = q('.escala-celula-pergunta-sim'), nao = q('.escala-celula-pergunta-nao');
    texto.textContent = cfg.texto || '';
    texto.classList.toggle('oculto', !cfg.texto);
    if (cfg.motivo) RW.escalasPainelRemoverListas.campoMotivo(caixa, cfg.motivo.valor, cfg.motivo.aoMudar, cfg.motivo.aoEnter, true);
    sim.textContent = cfg.sim;
    nao.textContent = cfg.nao;
    var opSim = sim.closest('.geral-opcao'), opNao = nao.closest('.geral-opcao');
    if (cfg.naoPrimeiro) opSim.parentNode.insertBefore(opNao, opSim);
    else opNao.parentNode.insertBefore(opSim, opNao);
    var nome = 'escala-celula-pergunta-' + (++conta);
    [].forEach.call(caixa.querySelectorAll('input[type="radio"]'), function (r) {
      r.name = nome;
      r.checked = r.value === cfg.escolha;
      r.addEventListener('change', function () { if (r.checked) aoResponder(r.value); });
    });
    caixa.classList.remove('oculto');
  }

  /* o conteúdo da caixa 2: no horário, os campos e a pergunta do banco de horas, quando vale; no Remover do dia, só a
     pergunta */
  function desenhar(c) {
    var a = c.a, el = RW.tpl('tpl-escala-celula-cartao');
    if (!el || !a || !a.caixa) return;
    var q = function (s) { return el.querySelector(s); };
    var horario = q('.escala-celula-cartao-horario'), caixa = q('.escala-celula-pergunta');
    if (a.acao === 'horario-folga') {
      /* o Mudar o horário da folga: só o Horário; embaixo, a frase do horário errado ou o aviso da extra */
      var h = a.folgaHorario, extra = a.horarioErrado ? [] : h.extraFora(a.periodo);
      RW.escalasPainelRemoverListas.campoHorario(horario, h.servico, a.periodo, function (p) { mudouHorarioFolga(c, p); });
      var aviso = a.horarioErrado || extra.length ? RW.tpl('tpl-escala-nota') : null;
      if (aviso) {
        aviso.classList.add(a.horarioErrado ? 'nota--erro' : 'nota--alerta');
        aviso.querySelector('.nota-texto').textContent = a.horarioErrado ? L().folgaHorarioErrado : msg().cancelarFolgaExtra(extra);
        horario.insertAdjacentElement('afterend', aviso);
      }
    } else if (a.acao === 'remover') {
      /* o Dar folga num horário de serviço só: o Horário em cima da pergunta (errado: os campos vermelhos e a frase) */
      if (a.folgaBase) {
        RW.escalasPainelRemoverListas.campoHorario(horario, a.folgaBase.servico, a.periodo, function (p) { mudouFolga(c, p); });
        var nota = a.horarioErrado ? RW.tpl('tpl-escala-nota') : null;
        if (nota) {
          nota.classList.add('nota--erro');
          nota.querySelector('.nota-texto').textContent = L().folgaHorarioErrado;
          horario.insertAdjacentElement('afterend', nota);
        }
      } else horario.classList.add('oculto');
      pergunta(caixa, { texto: a.remocao.texto, sim: a.remocao.sim, nao: a.remocao.nao, naoPrimeiro: a.remocao.tipo === 'folga',
        escolha: a.escolha, motivo: a.remocao.tipo === 'folga' && !a.remocao.semMotivo && motivoDaFolga(c) },
        function (v) { responder(c, v); });
    } else {
      var s = a.sessao, calc = s.calcular();
      var campos = RW.horario.linha({
        hi: s.est.periodo.hi, hf: s.est.periodo.hf, opcoes: s.opcoes(), erro: !calc.ok, semAcoes: true,
        aoInicio: function (h) { s.est.periodo.hi = h; mudouHorario(c); },
        aoFim: function (h) { s.est.periodo.hf = h; mudouHorario(c); }
      });
      if (campos) horario.appendChild(campos);
      if (calc.pergunta) {
        pergunta(caixa, s.pontual
          ? { texto: '', sim: calc.sim, nao: calc.nao, naoPrimeiro: false, escolha: s.est.banco }
          : { texto: RW.escalasPainelRemoverListas.textoFolga(calc.folga.periodos, s.nome, calc.folga.horas, diaMes(a.iso)),
            sim: calc.sim, nao: L().naoDescontar, naoPrimeiro: true, escolha: s.est.banco, motivo: motivoDaFolga(c) }, function (v) { responder(c, v); });
      }
    }
    a.el2 = el;   // a pergunta que falta é marcada nela (mostrarFalta)
    a.caixa.segunda(a.botao, el, textoDo(a.botao));
  }

  /* o clique fora (ou no rodapé largo) pode fechar a caixa? Com a resposta pela metade, não: a pergunta que falta fica
     marcada e a frase aparece embaixo (escalas-celula-editar.js › aoClicarFora). O Cancelar do rodapé fecha (desiste) */
  function podeFechar(c, alvo) {
    var a = c.a;
    /* o Adicionar afastamento: o erro de uma pergunta dele segura o clique fora (afastamentos-celula.js) */
    if (a && a.acao === 'afastamento' && RW.afastamentosCelula) return RW.afastamentosCelula.podeFecharNaEscala(alvo);
    if (!a || !a.acao || !a.vivo || (alvo && alvo.closest && alvo.closest('.escala-painel-cancelar'))) return true;
    /* o Editar onde fica: enquanto o banco confere a função marcada, o clique fora espera */
    if (a.acao === 'funcoes') return !(a.funcoes && a.funcoes.ocupado());
    if (!pelaMetade(a)) return true;
    mostrarFalta(a);
    return false;
  }
  /* a pergunta que falta (a do banco de horas, ou a do Remover do dia; no remanejado, a última à vista) com a borda de
     erro; o horário fora de onde ele pode ficar já está em vermelho. Embaixo da caixa 2, a frase de responder ou fechar
     (as perguntas do painel marcam as delas) */
  function mostrarFalta(a) {
    if (a.perguntas) { a.perguntas.marcarFalta(); return; }
    var el = a.el2;
    if (!el || !el.isConnected) return;
    /* o Posto do estagiário sem nenhum posto marcado; nas outras, a última pergunta à vista */
    var ps = el.querySelectorAll('.escala-celula-pergunta:not(.oculto)'), p = a.posto && a.posto.falta() ? a.posto.el : ps[ps.length - 1];
    if (p) p.classList.add('escala-celula-pergunta--falta');
    if (el.querySelector('.escala-celula-falta')) return;
    var nota = RW.tpl('tpl-escala-nota');
    if (!nota) return;
    nota.classList.add('nota--erro', 'escala-celula-falta');
    nota.querySelector('.nota-texto').textContent = msg().responderOuDesistir;
    el.appendChild(nota);
  }
  /* a pergunta que faltava foi respondida (o Posto do estagiário): saem a marca e a frase */
  function limparFalta(a) {
    var el = a.el2;
    if (!el) return;
    [].forEach.call(el.querySelectorAll('.escala-celula-pergunta--falta'), function (p) { p.classList.remove('escala-celula-pergunta--falta'); });
    var nota = el.querySelector('.escala-celula-falta');
    if (nota) nota.remove();
  }

  /* o Motivo da folga (a do Remover do dia e as horas que viram folga no horário): ao rascunho a cada letra; o Enter fecha */
  function motivoDaFolga(c) {
    var a = c.a, s = a.acao === 'horario' ? a.sessao : null;
    return { valor: s ? s.est.motivo : a.motivo, aoEnter: function () { c.fecharTudo(); }, aoMudar: function (t) {
      if (s) { s.est.motivo = t; s.aplicar(); } else { a.motivo = t; aplicarRemocao(a, t); }
    } };
  }

  /* o horário mudou num campo: a mudança vai ao rascunho ao vivo, e a caixa 2 mostra a pergunta, quando vale */
  function mudouHorario(c) {
    var a = c.a;
    if (!a || a.acao !== 'horario') return;
    a.sessao.aplicar();
    desenhar(c);
  }

  /* a resposta da pergunta da caixa 2 */
  function responder(c, valor) {
    var a = c.a;
    if (!a) return;
    if (a.acao === 'horario') {
      a.sessao.est.banco = valor;
      mudouHorario(c);
      return;
    }
    if (a.acao !== 'remover') return;
    a.escolha = valor;
    aplicarRemocao(a, a.motivo);
    /* o pontual respondido sai do dia: não sobra nada para a caixa (o Oficial do título sai dele na hora) */
    if (a.remocao.tipo === 'pontual') { c.fecharTudo(); if (a.aoTirarDoDia) a.aoTirarDoDia(); return; }
    desenhar(c);
  }

  function horario(botao, c) {
    var a = c.a, R = RW.escalasPainelRemanejar, fora = !!(a.cfg && a.cfg.tipo === 'fora');
    /* a parte remanejada (o nome no destino; a linha riscada, fora, na origem): o Horário do Mudar de unidade, na caixa 2 */
    if (R && R.mudaParte(a.cpf, fora)) {
      perguntasDoPainel(botao, c, 'mudar-unidade', function (pendurar) { return R.criar({ cpf: a.cpf, parte: true, fora: fora }, pendurar); });
      return;
    }
    var sessao = RW.escalasPainelHorarioDia.criar(a.cpf);
    if (!sessao) { c.fecharTudo('guardar'); c.abrirPainel(a.cpf, { fazerAcao: 'horario-dia' }); return; }
    vivo(a);
    a.acao = 'horario';
    a.sessao = sessao;
    a.botao = botao;
    sessao.lerLivres(function () { if (c.a === a && a.acao === 'horario') desenhar(c); });
    desenhar(c);
  }

  /* Dar folga (o ciclo e a troca, que continua valendo; folga = true): sai de folga, com o Não descontar marcado. Remover
     deste dia: o pontual sai, ou antes responde se as horas saem do banco; o remanejado, a caixa dele (remanejado); quem
     entrou de mais de um jeito e a troca: a sub-tela do painel, já com ele */
  function remover(botao, c, folga) {
    var a = c.a, cpf = a.cpf;
    if (api().mudancaNoRascunho(cpf) === 'vem') {
      RW.escalasPainelLinhaMenu.largarMudanca(cpf, 'vem', function () {});
      c.fecharTudo();
      return;
    }
    if (!folga && RW.escalasPainelRemover.analisarRemanejado(cpf)) { remanejado(botao, c, false); return; }
    if (!folga && RW.escalasPainelRemover.analisarMudanca(cpf)) { mudanca(botao, c); return; }
    var mil = api().militarDoDia(cpf);
    var r = mil ? RW.escalasPainelRemover.analisarDoDia({ cpf: cpf, periodos: mil.janelas.map(copiar), folga: !!folga }) : null;
    if (!r) return;
    if (r.tipo === 'subtela') { c.fecharTudo('guardar'); c.abrirPainel(cpf, { fazerAcao: 'remover-dia' }); return; }
    if (r.tipo === 'sai') { api().mudar(r.aplicar); c.fecharTudo(); if (a.aoTirarDoDia) a.aoTirarDoDia(); return; }
    vivo(a);
    a.acao = 'remover';
    a.remocao = r;
    a.escolha = r.padrao;
    a.motivo = r.motivo || '';
    a.botao = botao;
    /* o Dar folga num horário de serviço só: o Horário dela, já com o serviço (folgaBase: a pergunta do serviço inteiro) */
    a.folgaBase = folga && r.tipo === 'folga' && r.servico && r.comHorario ? r : null;
    a.periodo = a.folgaBase ? copiar(r.servico) : null;
    a.horarioErrado = false;
    if (r.padrao) api().aoVivo(function () { r.aplicar(r.padrao, a.motivo); }, false);
    desenhar(c);
  }

  /* a resposta da folga ao rascunho ao vivo; com o horário errado, nada vai e o Salvar espera */
  function aplicarRemocao(a, motivo) {
    api().aoVivo(a.horarioErrado ? null : function () { a.remocao.aplicar(a.escolha, motivo); }, !!a.horarioErrado);
  }

  /* o Horário da folga mudou: a pergunta é refeita só naquele horário (frase e Descontar) e vai ao rascunho */
  function mudouFolga(c, p) {
    var a = c.a;
    if (!a || a.acao !== 'remover' || !a.folgaBase) return;
    a.periodo = p;
    a.horarioErrado = !RW.escalasPainelRemoverListas.horarioDentro(a.folgaBase.servico, p);
    if (!a.horarioErrado) a.remocao = a.folgaBase.comHorario(p);
    aplicarRemocao(a, a.motivo);
    desenhar(c);
  }

  /* ---------- a caixa 2 do Mudar o horário da folga ---------- */

  /* o Horário da folga da linha riscada (escalas-painel-remover-listas › horarioDaFolga, o mesmo do painel), já com o de
     agora: cada campo mudado vai ao rascunho ao vivo; fora do serviço dele, os campos vermelhos e a frase, e o Salvar
     espera; com extra dele nas horas que saem da folga, o aviso do Cancelar a folga */
  function horarioFolga(botao, c) {
    var a = c.a, h = RW.escalasPainelRemoverListas.horarioDaFolga(a.cfg && a.cfg.folga);
    if (!h) return;
    vivo(a);
    a.acao = 'horario-folga';
    a.folgaHorario = h;
    a.periodo = copiar(h.periodo);
    a.horarioErrado = false;
    a.botao = botao;
    desenhar(c);
  }

  /* o Horário da folga mudou num campo */
  function mudouHorarioFolga(c, p) {
    var a = c.a;
    if (!a || a.acao !== 'horario-folga') return;
    a.periodo = p;
    a.horarioErrado = !RW.escalasPainelRemoverListas.horarioDentro(a.folgaHorario.servico, p);
    api().aoVivo(a.horarioErrado ? null : function () { a.folgaHorario.aplicar(p); }, a.horarioErrado);
    desenhar(c);
  }

  /* ---------- a caixa 2 do remanejado ---------- */

  /* o remanejado (o Devolver de quem saiu daqui, devolver = true, e o Remover deste dia de quem veio de outra unidade):
     onde ele está e Devolver ou Tirar do dia (escalas-painel-remover › analisarRemanejado, o mesmo do painel). No
     Devolver, ele já vem marcado e vale; no Tirar do dia, a pergunta de sempre embaixo (a folga, com o Não descontar
     marcado, ou o pontual); por troca ou de mais de um jeito, o painel, já com ele */
  function remanejado(botao, c, devolver) {
    /* o Devolver vem da linha riscada (na unidade de origem, também a da parte remanejada) */
    var a = c.a, r = RW.escalasPainelRemover.analisarRemanejado(a.cpf, !!devolver);
    if (!r) return;
    vivo(a);
    a.acao = 'remanejado';
    a.botao = botao;
    a.reman = r;
    a.remanFazer = null;
    a.remocao = null;
    a.escolha = null;
    a.motivo = '';
    if (devolver) fazerRemanejado(c, 'devolver');
    else desenharRemanejado(c);
  }

  /* Devolver ou Tirar do dia: a resposta vai ao rascunho ao vivo (o Tirar do pontual, depois da pergunta dele) */
  function fazerRemanejado(c, valor) {
    var a = c.a, r = a.reman, t = r.tirar;
    a.remanFazer = valor;
    a.remocao = null;
    a.escolha = null;
    if (valor === 'devolver') {
      api().aoVivo(function () { r.devolver(); }, false);
      desenharRemanejado(c);
      return;
    }
    /* por troca ou de mais de um jeito: o painel, já com ele (o Devolver que estava no rascunho sai antes) */
    if (!t || t.tipo === 'subtela') {
      var cpf = a.cpf;
      api().aoVivo(null, false);
      c.fecharTudo('guardar');
      c.abrirPainel(cpf, { fazerAcao: 'remover-dia' });
      return;
    }
    /* o pontual sem pergunta: sai do dia, e não sobra nada para a caixa */
    if (t.tipo === 'sai') { api().aoVivo(function () { t.aplicar(); }, false); c.fecharTudo(); return; }
    a.remocao = t;
    a.escolha = t.padrao;
    a.motivo = t.motivo || '';
    api().aoVivo(t.padrao ? function () { t.aplicar(t.padrao, a.motivo); } : null, false);
    desenharRemanejado(c);
  }

  /* a resposta da pergunta do Tirar do dia (o banco de horas): a folga fica; o pontual sai do dia (a caixa fecha) */
  function responderRemanejado(c, valor) {
    var a = c.a, t = a.remocao;
    if (!t) return;
    a.escolha = valor;
    api().aoVivo(function () { t.aplicar(valor, a.motivo); }, false);
    if (t.tipo === 'pontual') { c.fecharTudo(); return; }
    desenharRemanejado(c);
  }

  /* a caixa 2: onde ele está, Devolver ou Tirar do dia e, no Tirar, a pergunta de sempre embaixo (com o Motivo da folga) */
  function desenharRemanejado(c) {
    var a = c.a, r = a.reman, el = RW.tpl('tpl-escala-celula-remanejado');
    if (!el || !a.caixa) return;
    var fazer = el.querySelector('.escala-celula-remanejado');
    fazer.querySelector('.escala-celula-pergunta-texto').textContent = r.texto;
    fazer.querySelector('.escala-celula-remanejado-devolver').textContent = r.devolverTexto;
    var nome = 'escala-celula-remanejado-' + (++conta);
    [].forEach.call(fazer.querySelectorAll('input[type="radio"]'), function (x) {
      x.name = nome;
      x.checked = x.value === a.remanFazer;
      x.addEventListener('change', function () { if (x.checked) fazerRemanejado(c, x.value); });
    });
    var t = a.remanFazer === 'tirar' ? a.remocao : null;
    if (t) {
      pergunta(el.querySelector('.escala-celula-remanejado-tirar'), { texto: t.texto, sim: t.sim, nao: t.nao, naoPrimeiro: t.tipo === 'folga',
        escolha: a.escolha, motivo: t.tipo === 'folga' && motivoDaFolga(c) }, function (v) { responderRemanejado(c, v); });
    }
    a.el2 = el;
    a.caixa.segunda(a.botao, el, textoDo(a.botao));
  }

  /* ---------- a caixa 2 de quem veio de outro dia ---------- */

  /* o Remover deste dia do pontual do dia novo (a mudança de dia): de onde ele veio e Fica de folga (a pergunta do banco de
     horas embaixo, com o Não descontar marcado), Muda para outra data (as perguntas do Mudar o dia embaixo) ou Volta ao
     serviço (escalas-painel-remover › analisarMudanca, as mesmas respostas do painel) */
  function mudanca(botao, c) {
    var a = c.a, m = RW.escalasPainelRemover.analisarMudanca(a.cpf);
    if (!m) return;
    vivo(a);
    a.acao = 'mudanca';
    a.botao = botao;
    a.mudanca = m;
    a.mudancaFazer = null;
    a.perguntas = null;
    a.escolha = null;
    desenharMudanca(c);
  }

  /* a resposta: Volta e Fica de folga vão ao rascunho ao vivo (a folga, com o Não descontar de começo); Muda para outra
     data abre as perguntas do Mudar o dia embaixo, que põem a resposta no rascunho sozinhas */
  function fazerMudanca(c, valor) {
    var a = c.a, m = a.mudanca;
    a.mudancaFazer = valor;
    a.perguntas = null;
    if (valor === 'devolver') api().aoVivo(function () { m.volta(); }, false);
    else if (valor === 'tirar') {
      a.escolha = a.escolha || m.folga.padrao;
      api().aoVivo(function () { m.folga.aplicar(a.escolha); }, false);
    } else api().aoVivo(null, true);
    desenharMudanca(c);
  }

  /* a resposta do banco de horas do Fica de folga */
  function responderMudanca(c, valor) {
    var a = c.a;
    a.escolha = valor;
    api().aoVivo(function () { a.mudanca.folga.aplicar(valor); }, false);
    desenharMudanca(c);
  }

  /* a caixa 2: de onde ele veio e as três respostas; embaixo, a do banco de horas (Fica de folga) ou as perguntas do Mudar
     o dia (Muda para outra data) */
  function desenharMudanca(c) {
    var a = c.a, m = a.mudanca, el = RW.tpl('tpl-escala-celula-mudanca');
    if (!el || !a.caixa) return;
    var q = function (s) { return el.querySelector(s); }, fazer = q('.escala-celula-mudanca');
    fazer.querySelector('.escala-celula-pergunta-texto').textContent = m.texto;
    q('.escala-celula-mudanca-tirar').textContent = m.folgaTexto;
    q('.escala-celula-mudanca-devolver').textContent = m.voltaTexto;
    var nome = 'escala-celula-mudanca-' + (++conta);
    [].forEach.call(fazer.querySelectorAll('input[type="radio"]'), function (x) {
      x.name = nome;
      x.checked = x.value === a.mudancaFazer;
      x.addEventListener('change', function () { if (x.checked) fazerMudanca(c, x.value); });
    });
    if (a.mudancaFazer === 'tirar') {
      pergunta(q('.escala-celula-mudanca-folga'), { texto: m.folga.texto, sim: m.folga.sim, nao: m.folga.nao, naoPrimeiro: true,
        escolha: a.escolha }, function (v) { responderMudanca(c, v); });
    }
    if (a.mudancaFazer === 'outra') {
      var outra = q('.escala-celula-mudanca-outra');
      outra.classList.remove('oculto');
      a.perguntas = m.outra(function (tela) { outra.appendChild(tela); });
    }
    a.el2 = el;
    a.caixa.segunda(a.botao, el, textoDo(a.botao));
  }

  /* ---------- a caixa 2 das perguntas do painel (a guarnição, a folga e a mudança) ---------- */

  /* Remover da guarnição, Mudar a saída, Mudar de guarnição e Mudar a entrada: a pergunta do painel (o Último serviço e,
     no Mudar de guarnição e no Mudar a entrada, o Quando entra), dentro da caixa 2 (o Cancelar dela volta e fecha a
     caixa 2). militar: quem não tem a linha do dia (o "Entra em" do Fora da escala, escalas-celula-fora.js) */
  function ultimoServico(botao, c, acao, militar) {
    var a = c.a, caixa = RW.tpl('tpl-escala-celula-perguntas');
    if (!caixa) return;
    a.acao = acao;
    a.botao = botao;
    var opcoes = { dentro: caixa };
    if (acao === 'mudar-saida') RW.escalasPainelLinhaMenu.mudarSaida(a.cfg, opcoes);
    else if (acao === 'mudar-guarnicao') RW.escalasPainelMudarGuarnicao.perguntar(a.cfg.militar, opcoes);
    else if (acao === 'mudar-entrada') RW.escalasPainelMudarEntrada.perguntar(militar || a.cfg.militar, opcoes);
    else RW.escalasPainelCiclo.perguntarSaida(a.cfg.militar, opcoes);
    a.caixa.segunda(botao, caixa, textoDo(botao));
  }

  /* as perguntas do painel na caixa 2 (o Mudar o dia, o Mudar de unidade e o Trazer): o mesmo código do painel, com cada
     resposta no rascunho ao vivo; criar(pendurar) monta a tela e a pendura na caixa 2 */
  function perguntasDoPainel(botao, c, acao, criar) {
    var a = c.a;
    vivo(a);
    a.acao = acao;
    a.botao = botao;
    a.perguntas = criar(function (el) {
      a.el2 = el;
      a.caixa.segunda(botao, el, textoDo(botao));
    });
  }

  /* Mudar o dia do serviço, já com ele (Para qual dia, Horário e Onde fica). Quem não muda o dia por aqui (o menu nem
     mostra o item) vai ao painel */
  function mudarDia(botao, c) {
    var M = RW.escalasPainelMudarDia, cpf = c.a.cpf;
    if (!M.podeMudar(cpf)) { painelNo('mudar-dia')(botao, c); return; }
    perguntasDoPainel(botao, c, 'mudar-dia', function (pendurar) { return M.criar({ cpf: cpf }, pendurar); });
  }

  /* a linha riscada da mudança de dia (pelo dia de antes): o Mudar o dia do serviço (a mudança vai para outra data: as
     perguntas do Mudar o dia, com ela) e o Dar folga neste dia (ele não trabalha em nenhum dos dois dias: a pergunta do
     banco de horas, com o Não descontar marcado e valendo); os mesmos do painel */
  function mudarMudanca(botao, c) {
    var M = RW.escalasPainelMudarDia, a = c.a;
    perguntasDoPainel(botao, c, 'mudar-dia', function (pendurar) {
      return M.criar({ cpf: a.cpf, mudanca: M.mudancaDaFolga(a.cfg.folga, api().iso()) }, pendurar);
    });
  }
  function folgaDaMudanca(botao, c) {
    var a = c.a, r = RW.escalasPainelRemover.analisarFolgaDaMudanca(a.cfg.folga);
    if (!r) return;
    vivo(a);
    a.acao = 'remover';
    a.remocao = r;
    a.escolha = r.padrao;
    a.motivo = '';
    a.botao = botao;
    api().aoVivo(function () { r.aplicar(r.padrao); }, false);
    desenhar(c);
  }

  /* Mudar de unidade neste dia (o Enviar), já com ele (Para qual unidade, Em troca, Na unidade de origem, Motivo e Onde
     fica). Quem não vai daqui por aqui (o menu nem mostra o item) vai ao painel */
  function mudarUnidade(botao, c) {
    var R = RW.escalasPainelRemanejar, cpf = c.a.cpf;
    if (!R.podeEnviar(cpf)) { painelNo('mudar-unidade')(botao, c); return; }
    perguntasDoPainel(botao, c, 'mudar-unidade', function (pendurar) { return R.criar({ cpf: cpf }, pendurar); });
  }

  /* Trazer de outra unidade (o pelotão): Quem vem e as mesmas perguntas do Enviar */
  function trazer(botao, c) {
    var R = RW.escalasPainelRemanejar;
    perguntasDoPainel(botao, c, 'trazer', function (pendurar) { return R.criar({ fazer: 'trazer' }, pendurar); });
  }

  /* ---------- a caixa 2 do Editar onde fica ---------- */

  /* o mesmo menu do painel (escalas-painel-funcoes.js › naCaixa): cada mudança vai na hora ao rascunho */
  function editarFuncoes(botao, c) {
    var a = c.a, F = RW.escalasPainelFuncoes;
    var f = F && a.cfg ? F.naCaixa(a.cfg) : null;
    if (!f) return;
    vivo(a);
    a.acao = 'funcoes';
    a.botao = botao;
    a.funcoes = f;
    a.el2 = f.el;
    a.caixa.segunda(botao, f.el, textoDo(botao));
    f.montar();
  }

  /* o Esc com o menu do horário do Editar onde fica aberto: fecha só ele (a caixa fica) */
  function escDentro(c) {
    var a = c.a;
    return !!a && a.acao === 'funcoes' && !!a.funcoes && a.funcoes.esc();
  }

  /* ---------- a caixa 2 do Mudar onde fica (o estagiário) ---------- */

  /* o Posto (o mesmo do Adicionar estagiário, escalas-estagio-posto.js), com a escolha dele no dia: o rodízio ou os
     postos escolhidos; a escolha vai na hora ao rascunho (sem nenhum posto marcado, a pergunta está pela metade) */
  function ondeFica(botao, c) {
    var a = c.a, el = RW.tpl('tpl-escala-celula-onde'), P = RW.escalasEstagioPosto;
    var dados = api().dados(), linhas = dados && dados.estagios && dados.estagios[a.cpf];
    if (!el || !linhas) return;
    vivo(a);
    a.acao = 'onde';
    a.botao = botao;
    a.el2 = el;
    a.posto = P.criar(el.querySelector('.escala-celula-onde-posto'), { linhas: linhas, dados: dados,
      inicial: P.inicial(a.cpf, linhas, dados),
      aoMudar: function (indices) {
        var falta = a.posto.falta();
        if (!falta) limparFalta(a);
        api().aoVivo(falta ? null : function () { P.aplicar(a.cpf, indices, linhas, dados); }, falta);
      } });
    a.caixa.segunda(botao, el, textoDo(botao));
  }

  /* ---------- os itens do nome ---------- */

  var ACOES = {
    'horario-dia': horario,
    'outra-funcao': editarFuncoes,
    'onde-estagio': ondeFica,
    'remover-dia': function (botao, c) { remover(botao, c, false); },
    'folga-dia': function (botao, c) { remover(botao, c, true); },
    'remover-guarnicao': function (botao, c) { ultimoServico(botao, c, 'remover-guarnicao'); },
    'mudar-guarnicao': function (botao, c) { ultimoServico(botao, c, 'mudar-guarnicao'); },
    'mudar-saida': function (botao, c) { ultimoServico(botao, c, 'mudar-saida'); },
    /* a folga e a mudança de dia da linha riscada, na hora (o Desfazer volta): os mesmos do painel */
    'cancelar-folga': function (botao, c) {
      RW.escalasPainelLinhaMenu.cancelarFolga(c.a.cfg);
      c.fecharTudo();
    },
    'horario-folga': horarioFolga,
    'desfazer-mudanca': function (botao, c) {
      RW.escalasPainelLinhaMenu.desfazerMudanca(c.a.cfg);
      c.fecharTudo();
    },
    'mudar-mudanca': mudarMudanca,
    'folga-mudanca': folgaDaMudanca,
    /* a saída marcada sai do rascunho, na hora (o Desfazer volta): o mesmo do painel */
    'cancelar-saida': function (botao, c) {
      RW.escalasPainelLinhaMenu.cancelarSaida(c.a.cfg);
      c.fecharTudo();
    },
    'mudar-entrada': function (botao, c) { ultimoServico(botao, c, 'mudar-entrada'); },
    'cancelar-entrada': function (botao, c) {
      RW.escalasPainelMudarEntrada.cancelar(c.a.cfg.militar);
      c.fecharTudo();
    },
    'mudar-dia': mudarDia,
    'mudar-unidade': mudarUnidade,
    'registrar-troca': painelNo('registrar-troca'),
    /* a linha riscada de quem saiu numa troca e a de quem entrou por troca: a caixa 2 do Cancelar a troca
       (escalas-celula-cancelar-troca.js) */
    'cancelar-troca': function (botao, c) { RW.escalasCelulaCancelarTroca.abrir(botao, c); },
    /* a caixa 2 com a pergunta se ele sai daqui ou fica nas duas (o cartão da célula, sem o horário); a resposta faz */
    'oficial-area': function (botao, c) {
      var a = c.a, el = RW.tpl('tpl-escala-celula-cartao');
      if (!el) return;
      a.acao = 'oficial-area';
      a.botao = botao;
      el.querySelector('.escala-celula-cartao-horario').classList.add('oculto');
      RW.escalasCelulaOficial.perguntarComo(el.querySelector('.escala-celula-pergunta'), a.cpf, function () { c.fecharTudo(); });
      a.caixa.segunda(botao, el, textoDo(botao));
    },
    devolver: function (botao, c) { remanejado(botao, c, true); },
    /* a extra dele no dia: os itens da caixa da extra (escalas-celula-extra.js) */
    'extra-horario': function (botao, c) { RW.escalasCelulaExtra.fazer('horario', botao, c); },
    'extra-outro': function (botao, c) { RW.escalasCelulaExtra.fazer('outro', botao, c); },
    'extra-unidade': function (botao, c) { RW.escalasCelulaExtra.fazer('unidade', botao, c); },
    'extra-remover': function (botao, c) { RW.escalasCelulaExtra.fazer('remover', botao, c); },
    /* os dois Adicionar do pelotão, já com ele */
    afastamento: function (botao, c) { adicionarAfastamento(botao, c, 'afastamento', c.a.cpf); },
    /* o Mudar para afastamento da linha da folga: o mesmo Adicionar afastamento, com ele */
    'afastamento-folga': function (botao, c) {
      var cfg = c.a.cfg || {};
      adicionarAfastamento(botao, c, 'afastamento', (cfg.militar && cfg.militar.cpf) || (cfg.folga && cfg.folga.cpf) || c.a.cpf);
    },
    viagem: function (botao, c) { adicionarAfastamento(botao, c, 'viagem', c.a.cpf); },
    /* só o painel do dia, na aba Funções: o menu dele abre pelo lápis, se a pessoa quiser */
    'abrir-painel': function (botao, c) { c.fecharTudo('guardar'); c.abrirPainel(null, { secao: 'distribuicao' }); }
  };

  /* o painel do dia, já na tela do item, com ele */
  function painelNo(acao) {
    return function (botao, c) { var cpf = c.a.cpf; c.fecharTudo('guardar'); c.abrirPainel(cpf, { fazerAcao: acao }); };
  }

  /* um item do menu do nome: o mesmo item de novo não faz nada; outro termina o de antes */
  function fazer(acao, botao, c) {
    var a = c.a;
    if (!a || !ACOES[acao] || !api().livre()) return;
    if (a.botao === botao && a.acao) return;
    encerrar(c);
    ACOES[acao](botao, c);
  }

  /* o sinal do Remover deste dia: a setinha quando ele abre a caixa 2 (o Dar folga sempre abre; o remanejado e quem veio
     de outro dia, a caixa deles), o ícone do painel quando vai ao painel (quem entrou de mais de um jeito e a troca) e
     nenhum quando sai na hora. Também no menu da linha do painel (escalas-painel-linha-menu.js) */
  function prepararMenu(c, menu) {
    var a = c.a;
    if (!a || !menu) return;
    sinais(menu, a.cpf);
  }
  function sinais(menu, cpf) {
    var mil = api().militarDoDia(cpf), P = RW.escalasPainelRemover;
    var reman = !!mil && !!P.analisarRemanejado(cpf);
    /* quem veio de outro dia: a caixa 2 das três respostas */
    var mud = !!mil && !reman && !!P.analisarMudanca(cpf);
    var r = mil && !reman && !mud ? P.analisarDoDia({ cpf: cpf, periodos: mil.janelas.map(copiar) }) : null;
    sinal(menu, 'remover-dia', reman || mud || (!!r && r.tipo !== 'sai' && r.tipo !== 'subtela'), !!r && r.tipo === 'subtela');
  }
  /* o sinal à direita do item: a setinha (abre a caixa) ou o ícone do painel */
  function sinal(menu, acao, seta, painel) {
    var s = menu.querySelector('[data-acao="' + acao + '"] .escala-edicao-opcoes-seta');
    var p = menu.querySelector('[data-acao="' + acao + '"] .escala-edicao-opcoes-painel');
    if (s) s.classList.toggle('oculto', !seta);
    if (p) p.classList.toggle('oculto', !painel);
  }

  /* o dia chegou de novo com a caixa 2 aberta: o horário e a pergunta se refazem com ele */
  function chegou(c) { var a = c.a; if (a && (a.acao === 'horario' || a.acao === 'remover')) desenhar(c); }

  /* ---------- o pelotão ---------- */

  /* a página Estágios (a página filtrada dos estagiários, RosterWork.paginaFiltrada): a caixa do pelotão só com o
     Adicionar estagiário e o Abrir o painel do dia */
  function soEstagiarios() {
    var pf = RW.paginaFiltrada && RW.paginaFiltrada();
    return !!pf && pf.situacao === 'estagio';
  }

  /* a caixa 1 do pelotão: o menu do dia, o mesmo molde e os mesmos itens do Editar o dia do painel
     (escalas-painel-editar.js › prepararMenuDoDia), com a letra da guarnição do dia */
  function menuDoPelotao(c) {
    var el = api().menuDoDia(soEstagiarios());
    if (!el) return null;
    /* o Adicionar extra neste dia: para o administrador da companhia, no mês lançado */
    var extra = el.querySelector('[data-acao="extra"]');
    if (extra && !extra.classList.contains('oculto')) RW.escalasCelulaExtra.prepararItem(extra, c.dia);
    /* as listas da caixa 2 dos itens à vista já começam a ser lidas (escalas-dados.js guarda): quase sempre chegam antes do
       clique no item */
    var aVista = function (s) { var b = el.querySelector(s); return !!b && !b.classList.contains('oculto'); };
    if (RW.escalasDados && c.a) {
      RW.escalasDados.adiantarListas(c.a.unidadeId, c.a.iso, { disponiveis: aVista('[data-acao="neste-dia"]') || aVista('[data-acao="estagiario"]'),
        guarnicao: aVista('[data-acao="guarnicao"]') });
    }
    /* o efetivo da unidade (o Militar do Adicionar afastamento) */
    if (c.a && RW.afastamentosCelula && (aVista('[data-acao="afastamento"]') || aVista('[data-acao="viagem"]'))) {
      RW.afastamentosCelula.adiantarEfetivo(c.a.unidadeId);
    }
    [].forEach.call(el.querySelectorAll('[data-acao]'), function (b) {
      b.addEventListener('click', function () { fazerNoPelotao(b.getAttribute('data-acao'), b, c); });
    });
    return el;
  }

  function fazerNoPelotao(acao, botao, c) {
    var a = c.a;
    if (!a || a.caixa === null || !api().livre()) return;
    if (a.botao === botao && a.acao) return;
    encerrar(c);
    if (acao === 'painel') { c.fecharTudo('guardar'); c.abrirPainel(null); }
    else if (acao === 'trazer') trazer(botao, c);
    else if (acao === 'neste-dia') nesteDia(botao, c);
    else if (acao === 'estagiario') adicionarEstagiario(botao, c);
    else if (acao === 'guarnicao') naGuarnicao(botao, c);
    else if (acao === 'extra') RW.escalasCelulaExtra.adicionar(botao, c);
    else if (acao === 'afastamento' || acao === 'viagem') adicionarAfastamento(botao, c, acao);
    /* o formulário da troca no painel do dia, sem militar, com o dia escolhido (o mesmo Registrar troca de serviço do nome) */
    else if (acao === 'registrar-troca') { c.fecharTudo('guardar'); c.abrirPainel(null, { fazerAcao: 'registrar-troca' }); }
  }

  /* o Adicionar afastamento e o Adicionar autorização de viagem: a caixa 2 da página Afastamentos (afastamentos-celula.js).
     cpf: o nome clicado (o do dia ou o do Fora da escala), que já vem escolhido, sem a pergunta Militar */
  function adicionarAfastamento(botao, c, acao, cpf) {
    var a = c.a;
    if (!RW.afastamentosCelula) return;
    a.acao = 'afastamento';
    a.botao = botao;
    RW.afastamentosCelula.adicionarNaEscala(a.caixa, botao,
      { unidadeId: a.unidadeId, iso: a.iso, unidadeNome: c.dia ? c.dia.unidadeNome : '' }, acao === 'viagem' ? 'viagem' : 'adicionar',
      cpf ? militarDe(c, cpf) : null);
  }
  /* o posto e o nome de quem já vem escolhido: o do dia ou, sem ele, o da linha dele na célula */
  function militarDe(c, cpf) {
    var mil = api().militarDoDia(cpf);
    if (mil) return { cpf: cpf, grad: mil.grad, nome: mil.nome };
    var cel = document.querySelector('.conteudo .pagina-corpo .escala-mes-celula[data-unidade-id="' + c.a.unidadeId + '"][data-iso="' + c.a.iso + '"]');
    var linha = cel && cel.querySelector('.linha-escalado[data-cpf="' + cpf + '"]');
    var g = linha && linha.querySelector('.linha-escalado-grad'), n = linha && linha.querySelector('.linha-escalado-nome');
    return { cpf: cpf, grad: g ? g.textContent.trim() : '', nome: n ? n.textContent.trim() : '' };
  }
  /* a página tem os dois Adicionar do afastamento? (os que a caixa do pelotão dela tem: a Escala, sim; os Estágios, não) */
  function temAfastamento() { return !!RW.afastamentosCelula && !soEstagiarios(); }
  /* o nome de serviço tem os dois Adicionar? (quem é da unidade, na página que tem) */
  function podeAfastar(cpf) {
    var mil = api().militarDoDia(cpf);
    return !!mil && mil.daUnidade && temAfastamento();
  }

  /* a lista do campo de militar da caixa 2 enquanto chega: o campo desligado e, se ela não chegou até a caixa 2 parar no
     lugar, o menu aberto com as faixas (a forma da caixa flutuante). Devolve quandoChegar(fn): fn põe a lista, com a caixa
     parada e quando as faixas que apareceram cumpriram o mínimo na tela (não piscam) */
  function faixasNaLista(combo, menu) {
    var esperando = true, em = null;
    combo.habilitar(false);
    combo.definir(RW.mensagens.geral.digiteOuSelecione, true);
    /* com a caixa 2 parada (o clique do item, que fecha os menus abertos, também já passou) */
    quandoParada(menu, function () {
      var forma = esperando && menu.isConnected && RW.tpl('tpl-caixa-flutuante-forma');
      if (!forma) return;
      menu.textContent = '';
      menu.appendChild(forma);
      combo.abrir();
      em = performance.now();
    });
    return function quandoChegar(fn) {
      esperando = false;
      quandoParada(menu, function () {
        var falta = em != null && RW.etapas ? RW.etapas.falta(em, null) : 0;
        if (falta > 0) setTimeout(fn, falta); else fn();
      });
    };
  }
  /* o menu do campo é fixo na tela: aberto enquanto a caixa 2 ainda entra (a animação mexe no transform dela), ele ficaria
     fora do lugar até ela parar; e aberto dentro do clique do item, o próprio clique o fecharia (geral-dropdown.js). fn roda
     no quadro seguinte, ou no primeiro em que ela já parou (no máximo uns 30 quadros) */
  function quandoParada(el, fn) {
    var caixa = el.closest('.caixa-flutuante'), quadros = 0;
    requestAnimationFrame(function ver() {
      if (!caixa || !caixa.isConnected || getComputedStyle(caixa).transform === 'none' || ++quadros > 30) { fn(); return; }
      requestAnimationFrame(ver);
    });
  }
  /* a lista não abre (a leitura falhou ou ninguém pode entrar; comItens: ele já vem escolhido, e a lista fica para trocar):
     o menu das faixas fecha (inp: o campo), e o menu que tem a caixa dentro fica (o Editar e o menu da linha do painel) */
  function fecharLista(combo, inp, comItens) {
    if (!comItens) combo.esvaziar();
    if (RW.fecharDropdowns) RW.fecharDropdowns(inp.closest('.caixa-flutuante') || undefined);
  }

  /* Adicionar neste dia: o campo, com quem tem horas livres no dia, por pelotão (o do bloco primeiro). oficial (o Oficial
     de Área do título, escalas-celula-oficial.js): { el, acao, aoEscolher }, só os subtenentes e oficiais. cpf: quem está
     fora da escala, clicado na grade (escalas-celula-fora.js), já vem escolhido; sem horas livres, o aviso */
  function nesteDia(botao, c, oficial, cpf) {
    var a = c.a, el = oficial ? oficial.el : RW.tpl('tpl-escala-celula-adicionar');
    if (!el) return;
    a.acao = oficial ? oficial.acao : 'neste-dia';
    a.botao = botao;
    var inp = el.querySelector('input'), menu = el.querySelector('.dropdown-menu');
    inp.id = 'escala-celula-adicionar-campo-' + (++conta);
    var combo = RW.comboMilitar.criar(inp, menu, {
      atual: function () { return a.escolhido || null; },
      aoEscolher: function (item) { if (oficial) oficial.aoEscolher(item); else escolherNaCaixa(item, c, el); },
      textos: { semNinguem: L().ninguemDisponivel, filtroVazio: msg().ninguemEncontrado }
    });
    a.caixa.segunda(botao, el, textoDo(botao));
    var quandoChegar = faixasNaLista(combo, menu);
    /* fora da escala sem horas livres no dia: o aviso, e a caixa 2 fecha */
    function semHoras() { RW.avisar({ tipo: 'aviso', mensagem: msg().foraSemHoras }); a.acao = null; a.botao = null; a.caixa.fecharSegunda(); }
    RW.escalasDados.disponiveis(a.unidadeId, a.iso, a.unidadeId, null, !!oficial).then(function (r) {
      quandoChegar(function () {
        if (c.a !== a || a.acao !== (oficial ? oficial.acao : 'neste-dia') || !el.isConnected) return;
        if (!r) { fecharLista(combo, inp); combo.definir(msg().falhaCarregar, true); RW.avisar({ tipo: 'erro', mensagem: RW.falha.frase(msg().falhaCarregar) }); return; }
        var Ls = RW.escalasPainelAdicionarListas, lista = [];
        /* quem seria estagiário fica fora: ele entra pelo Adicionar estagiário */
        Ls.unidadesDia(r).forEach(function (u) {
          var itens = Ls.dia(r, u.id).filter(function (it) { return oficial || !(it.m && it.m.estagio); });
          if (itens.length) lista = lista.concat([{ titulo: u.nome }], itens);
        });
        var dele = cpf ? lista.filter(function (x) { return x.cpf === cpf; })[0] : null;
        if (!combo.preencher(lista)) { fecharLista(combo, inp); if (cpf) semHoras(); return; }
        if (cpf && !dele) { fecharLista(combo, inp); semHoras(); return; }
        if (dele) { fecharLista(combo, inp, true); escolherNaCaixa(dele, c, el); combo.mostrarAtual(); return; }
        inp.focus(); combo.abrir();
      });
    });
  }

  /* ---------- quem entra pelo Adicionar neste dia (e pelo Adicionar estagiário): o horário na mesma caixa ---------- */

  /* escolhido o nome: ele já entra no dia, ao vivo, nas horas livres dele (sem elas, o dia todo; o sistema distribui o
     dia), com o Contabilizar marcado (o estagiário, sem pergunta: as horas dele são só registro, e o Posto no rodízio); a
     linha dele aparece na célula na hora (o estagiário, pela prévia do dia, no posto dele), e a caixa ganha o horário e a
     pergunta (o estagiário, o Posto). Outro nome no campo põe o novo no lugar */
  function escolherNaCaixa(item, c, el) {
    var a = c.a;
    if (!entrando(a)) return;
    if (a.escolhido && a.escolhido.cpf !== item.cpf) {
      a.sairam = (a.sairam || []).concat([a.escolhido.cpf]);
      RW.escalasDiaNaGrade.tirarNova(a.unidadeId, a.iso, a.escolhido.cpf);
    }
    a.escolhido = item;
    /* com autorização de viagem no dia: a nota vermelha (não impede) */
    RW.escalasPainelAdicionar.notaViagem(el.querySelector('.escala-celula-adicionar-viagem'), item.m);
    var livres = (item.m.livres || []).length ? item.m.livres.map(copiar) : [{ hi: '08:00', hf: '08:00' }];
    a.entrada = { livres: livres, periodos: livres.map(copiar), valido: livres.map(copiar), ok: true,
      banco: item.m.estagio ? null : 'sim' };
    if (a.acao === 'estagiario') postoDoEstagiario(c, el);
    vivo(a);
    aplicarEntrada(c);
    desenharEntrada(c, el);
  }

  /* o estagiário escolhido: o Horário e o Posto aparecem (o Posto de novo, no rodízio) */
  function postoDoEstagiario(c, el) {
    var a = c.a, item = a.escolhido, caixa = el.querySelector('.escala-celula-estagiario-posto');
    el.querySelector('.escala-celula-estagiario-horario').classList.remove('oculto');
    caixa.classList.remove('oculto');
    limparFalta(a);
    a.posto = RW.escalasEstagioPosto.criar(caixa.querySelector('.escala-celula-estagiario-posto-lugar'), {
      linhas: item.m.estagio_funcoes || [], dados: api().dados(), inicial: null,
      aoMudar: function () { if (!a.posto.falta()) limparFalta(a); aplicarEntrada(c); } });
  }

  /* cada horário cabe no seu pedaço de horas livres */
  function entradaOk(e) {
    var H = api().horas;
    return e.periodos.every(function (p, i) {
      var f = H.faixa(p), w = H.faixa(e.livres[i]);
      return f[1] > f[0] && f[0] >= w[0] && f[1] <= w[1];
    });
  }

  /* a entrada no rascunho, ao vivo, e a linha dele na célula; o horário fora das horas livres fica vermelho, o rascunho
     guarda o último que cabia e o Salvar fica desligado até resolver (ao fechar a caixa, vale o último que cabia). O
     estagiário, com o Posto: o rodízio ou os postos marcados (sem nenhum, o rodízio, e o Salvar desligado) */
  function aplicarEntrada(c) {
    var a = c.a, e = a.entrada, item = a.escolhido, posto = a.acao === 'estagiario' ? a.posto : null;
    e.ok = entradaOk(e);
    if (e.ok) e.valido = e.periodos.map(copiar);
    var periodos = e.valido.map(copiar), falta = !!posto && posto.falta(), indices = posto && !falta ? posto.indices() : null;
    api().aoVivo(function () {
      api().aplicarColocacao({ cpf: item.cpf, periodos: periodos, sistema: true, refazer: true, pontual: { contabilizar: e.banco === 'sim' } });
      if (posto) RW.escalasEstagioPosto.aplicar(item.cpf, indices, item.m.estagio_funcoes || [], api().dados());
    }, !e.ok || falta);
    /* o estagiário aparece pela prévia do dia, já no posto dele (a linha do pontual o esconderia na página Estágios) */
    if (a.acao === 'neste-dia') porNovaDe(a);
  }

  /* a linha dele na célula, com o horário do rascunho */
  function porNovaDe(a) {
    var item = a.escolhido;
    RW.escalasDiaNaGrade.porNova(a.unidadeId, a.iso, { cpf: item.cpf, grad: item.m.grad, nome: item.m.nome, rg: item.m.rg,
      periodos: a.entrada.valido.map(function (p) { return { inicio: p.hi, fim: p.hf }; }) });
  }

  /* a célula do dia foi refeita com a caixa do Adicionar aberta (a leitura pode ser de antes da última mudança): a linha
     de quem está entrando volta com o horário do rascunho, e a de quem foi trocado no campo sai */
  function reporNova(c) {
    var a = c.a;
    if (!a || a.acao !== 'neste-dia' || !a.entrada || !a.escolhido) return;
    (a.sairam || []).forEach(function (cpf) { if (cpf !== a.escolhido.cpf) RW.escalasDiaNaGrade.tirarNova(a.unidadeId, a.iso, cpf); });
    porNovaDe(a);
  }

  /* o horário (um campo por pedaço de horas livres) e a pergunta do banco de horas, embaixo do campo do nome */
  function desenharEntrada(c, el) {
    var a = c.a, e = a.entrada, H = api().horas;
    var lugar = el.querySelector('.escala-celula-adicionar-entrada'), cartao = RW.tpl('tpl-escala-celula-cartao');
    if (!lugar || !cartao) return;
    var horario = cartao.querySelector('.escala-celula-cartao-horario');
    e.periodos.forEach(function (p, i) {
      var linha = RW.horario.linha({ hi: p.hi, hf: p.hf, opcoes: H.opcoesHoras([e.livres[i]]), erro: !e.ok, semAcoes: true,
        aoInicio: function (h) { p.hi = h; mudouEntrada(c, el); },
        aoFim: function (h) { p.hf = h; mudouEntrada(c, el); } });
      if (linha) horario.appendChild(linha);
    });
    if (e.banco) {
      var minutos = H.uniao(e.valido.map(H.faixa)).reduce(function (t, f) { return t + f[1] - f[0]; }, 0);
      pergunta(cartao.querySelector('.escala-celula-pergunta'), { texto: '', sim: L().bancoSim(H.horasTexto(minutos)),
        nao: RW.mensagens.botoes.naoContabilizar, naoPrimeiro: false, escolha: e.banco }, function (v) { e.banco = v; mudouEntrada(c, el); });
    }
    lugar.textContent = '';
    lugar.appendChild(cartao);
    lugar.classList.remove('oculto');
  }

  function mudouEntrada(c, el) {
    var a = c.a;
    if (!entrando(a) || !a.entrada) return;
    aplicarEntrada(c);
    desenharEntrada(c, el);
  }

  /* Adicionar estagiário: o Estágio (as bolinhas, o primeiro marcado; um só, escrito), o Militar (quem participa do estágio
     escolhido e tem horas livres no dia) e, escolhido ele, que já entra no dia como no Adicionar neste dia (as horas, só
     registro), o Horário (os campos) e o Posto (o rodízio ou os postos escolhidos, escalas-estagio-posto.js); se o filtro
     da Escala esconde os estagiários, ele volta a mostrar */
  function adicionarEstagiario(botao, c) {
    var a = c.a, el = RW.tpl('tpl-escala-celula-estagiario');
    if (!el) return;
    a.acao = 'estagiario';
    a.botao = botao;
    a.el2 = el;   // a pergunta que falta (o Posto) é marcada nela
    var estagios = (api().dados() || {}).estagios_unidade || [], escolhido = estagios.length ? estagios[0].id : null;
    var inp = el.querySelector('input'), menu = el.querySelector('.dropdown-menu'), resposta = null;
    inp.id = 'escala-celula-estagiario-campo-' + (++conta);
    var combo = RW.comboMilitar.criar(inp, menu, {
      atual: function () { return a.escolhido || null; },
      aoEscolher: function (item) {
        if (RW.escalasFiltros && RW.escalasFiltros.mostrarSituacao) RW.escalasFiltros.mostrarSituacao('estagio');
        escolherNaCaixa(item, c, el);
      },
      textos: { semNinguem: L().ninguemDisponivel, filtroVazio: msg().ninguemEncontrado }
    });
    /* a lista do estágio escolhido, com o nome dele em cima */
    function preencher() {
      if (!resposta) return;
      var est = estagios.filter(function (e) { return e.id === escolhido; })[0];
      var itens = [];
      RW.escalasPainelAdicionarListas.unidadesDia(resposta).forEach(function (u) {
        itens = itens.concat(RW.escalasPainelAdicionarListas.dia(resposta, u.id)
          .filter(function (it) { return it.m && it.m.estagio && it.m.estagio_id === escolhido; }));
      });
      combo.preencher(itens.length ? [{ titulo: est ? est.nome : '' }].concat(itens) : []);
    }
    /* outro estágio: quem já estava escolhido sai (do dia e da célula), e o Horário e o Posto somem até o nome novo */
    function trocarEstagio(id) {
      escolhido = id;
      if (a.escolhido) {
        a.sairam = (a.sairam || []).concat([a.escolhido.cpf]);
        RW.escalasDiaNaGrade.tirarNova(a.unidadeId, a.iso, a.escolhido.cpf);
        a.escolhido = null;
        a.entrada = null;
        a.posto = null;
        api().aoVivo(null, false);
        el.querySelector('.escala-celula-estagiario-horario').classList.add('oculto');
        el.querySelector('.escala-celula-estagiario-posto').classList.add('oculto');
        RW.escalasPainelAdicionar.notaViagem(el.querySelector('.escala-celula-adicionar-viagem'), null);
        limparFalta(a);
      }
      inp.value = '';
      preencher();
      inp.focus(); combo.abrir();
    }
    RW.escalasEstagioPosto.estagio(el.querySelector('.escala-celula-estagiario-estagio'),
      { estagios: estagios, escolhido: escolhido, aoMudar: trocarEstagio });
    a.caixa.segunda(botao, el, textoDo(botao));
    var quandoChegar = faixasNaLista(combo, menu);
    RW.escalasDados.disponiveis(a.unidadeId, a.iso, a.unidadeId, null, false).then(function (r) {
      quandoChegar(function () {
        if (c.a !== a || a.acao !== 'estagiario' || !el.isConnected) return;
        if (!r) { fecharLista(combo, inp); combo.definir(msg().falhaCarregar, true); RW.avisar({ tipo: 'erro', mensagem: RW.falha.frase(msg().falhaCarregar) }); return; }
        resposta = r;
        preencher();
        inp.focus(); combo.abrir();
      });
    });
  }

  /* quem entra pelo Adicionar: nas horas livres dele (sem elas, o dia todo), e o sistema distribui o dia (como o Adicionar
     do painel), com as horas no banco (o estagiário, não: as horas dele são só registro) */
  function entrada(item) {
    var livres = item.m.livres || [];
    return { cpf: item.cpf, periodos: livres.length ? livres.map(copiar) : [{ hi: '08:00', hf: '08:00' }], sistema: true,
      refazer: true, pontual: { contabilizar: !item.m.estagio } };
  }

  /* Adicionar à guarnição: o campo de quem está fora da escala e, escolhido, a peça do Adicionar militar do painel (a frase
     de quando ele entra), no rascunho das guarnições, ao vivo */
  function naGuarnicao(botao, c, cpf) {
    var a = c.a, el = RW.tpl('tpl-escala-celula-guarnicao');
    if (!el) return;
    var q = function (s) { return el.querySelector(s); };
    var P = RW.escalasPainelAdicionar, letra = (api().dados() || {}).guarnicao || null;
    vivo(a);
    a.acao = 'guarnicao';
    a.botao = botao;
    var escolhido = null;
    var g = { uid: a.unidadeId, iso: a.iso, letra: letra, info: q('.escala-celula-guarnicao-info'), viagem: q('.escala-celula-guarnicao-viagem') };
    var inp = el.querySelector('input'), menu = el.querySelector('.dropdown-menu');
    inp.id = 'escala-celula-guarnicao-campo-' + (++conta);
    var combo = RW.comboMilitar.criar(inp, menu, {
      atual: function () { return escolhido; },
      aoEscolher: function (item) { escolhido = item; P.desenharGuarnicao(item.m, g); },
      textos: { semNinguem: L().ninguemDisponivel, filtroVazio: msg().ninguemEncontrado }
    });
    a.caixa.segunda(botao, el, textoDo(botao));
    var quandoChegar = faixasNaLista(combo, menu);
    P.lerGuarnicao(a.unidadeId, a.iso, letra).then(function (r) {
      quandoChegar(function () {
        if (c.a !== a || a.acao !== 'guarnicao' || !el.isConnected) return;
        if (!r) { fecharLista(combo, inp); combo.definir(msg().falhaCarregar, true); RW.avisar({ tipo: 'erro', mensagem: RW.falha.frase(msg().falhaCarregar) }); return; }
        if (!combo.preencher(r)) { fecharLista(combo, inp); return; }
        /* quem está fora da escala, clicado na grade (cpf, escalas-celula-fora.js): já vem escolhido */
        var dele = cpf && r.filter(function (x) { return x.cpf === cpf && !x.inativo; })[0];
        if (dele) { fecharLista(combo, inp, true); escolhido = dele; combo.mostrarAtual(); P.desenharGuarnicao(dele.m, g); return; }
        inp.focus(); combo.abrir();
      });
    });
  }

  RW.escalasCelulaAcoes = {
    fazer: fazer, menuDoPelotao: menuDoPelotao, prepararMenu: prepararMenu, sinais: sinais, chegou: chegou,
    /* os itens do pelotão no menu Editar do painel do dia e nos menus dos títulos da lista, ao lado deles
       (escalas-painel-ao-lado-caixa.js › fazerNoDia) */
    fazerNoPelotao: fazerNoPelotao,
    encerrar: encerrar, fechar: fechar, reporNova: reporNova, podeFechar: podeFechar, escDentro: escDentro,
    /* a página Estágios: a caixa do pelotão sem o Adicionar extra neste dia (escalas-celula-extra.js) */
    soEstagiarios: soEstagiarios,
    /* o Adicionar à guarnição do dia e o Adicionar neste dia, também com quem está fora da escala já escolhido
       (escalas-celula-fora.js) */
    naGuarnicao: naGuarnicao, nesteDia: nesteDia,
    /* o Mudar a entrada de quem tem a entrada marcada, na caixa 2 (o "Entra em" do Fora da escala) */
    mudarEntrada: function (botao, c, cpf) { ultimoServico(botao, c, 'mudar-entrada', { cpf: cpf }); },
    /* os dois Adicionar do afastamento: no nome de serviço, quem tem (escalas-painel-linha-menu.js); no Fora da escala, se a
       página tem e o item, já com ele */
    podeAfastar: podeAfastar, temAfastamento: temAfastamento, adicionarAfastamento: adicionarAfastamento,
    /* e o que o Oficial de Área do título usa (escalas-celula-oficial.js) */ entrada: entrada, pergunta: pergunta, vivo: vivo
  };
})();
