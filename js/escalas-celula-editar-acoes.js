/* ============================================================
   ESCALAS — o que cada item faz na caixa flutuante da célula da grade
   (escalas-celula-editar.js), no rascunho do Dia, com o mesmo código
   do painel (os itens do nome também abrem assim no menu da linha do
   painel do dia, e os do pelotão no menu Editar dele e nos menus dos
   títulos da lista, ao lado deles, a.noPainel:
   escalas-painel-ao-lado-caixa.js):
   - na caixa 2: Mudar o horário do serviço (escalas-painel-horario-dia
     › criar), Mudar o dia do serviço e Mudar o dia do estágio
     (escalas-painel-mudar-dia › criar), Editar em quais unidades fica (escalas-painel-unidades ›
     criar: as caixas das unidades, com o menu do horário ao lado da
     caixa 2; o Esc com ele aberto fecha só ele), o Editar onde fica do
     estagiário (o mesmo menu do painel, escalas-painel-funcoes.js ›
     naCaixa; só na página Estágios), Mudar o horário da folga da linha riscada (escalas-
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
   - o Editar a troca e o Cancelar a troca da linha riscada e da linha
     de quem entrou por troca (escalas-celula-cancelar-troca.js): o
     Editar abre o painel da troca (com mais de uma, antes o Qual troca
     na caixa 2); o Cancelar, na caixa 2 dele (o Qual troca, com mais de
     uma, e os dias da troca, sem botão: o clique fora põe o
     cancelamento no rascunho das trocas, o X e o Esc fecham sem
     cancelar);
   - o Adicionar afastamento e o Adicionar autorização de viagem do
     nome (quem é da unidade) e do Fora da escala: os do pelotão, já
     com ele, sem a pergunta Militar;
   - o painel do dia, já na tela do item: Registrar troca, o Remover
     deste dia de quem entrou de mais de um jeito ou por troca (também o
     Tirar do dia do remanejado nesses casos) e o painel;
   - o Editar a extrajornada de quem está de extra no dia: os quatro
     itens da caixa da extra (escalas-celula-extra.js);
   - o pelotão (o menu do dia, o mesmo molde e os mesmos itens do
     Editar o dia do painel, escalas-painel-editar › menuDoDia): em Quem
     trabalha no dia, as listas de quem está no dia, com a caixa de
     marcar e o campo de adicionar, De serviço (escalas-celula-servico-
     caixa.js), Extrajornada (escalas-celula-extra.js) e Estagiários
     (escalas-celula-estagiario-caixa.js); em Neste dia, Registrar troca
     de serviço (o formulário da troca no painel do dia, sem militar, com
     o dia escolhido) e Remanejar militar (escalas-painel-remanejar ›
     criar, na caixa 2); em Deste dia em diante, Adicionar militar à guarnição
     (escalas-celula-guarnicao-caixa.js; também no nome em vermelho do
     Fora da escala, já com ele, escalas-celula-fora.js), Adicionar
     afastamento e Adicionar autorização de viagem (a caixa 2 da página
     Afastamentos, afastamentos-celula.js › adicionarNaEscala: o Militar
     primeiro e, escolhido ele, as outras perguntas, no rascunho dos
     afastamentos; o efetivo começa a ser lido quando a caixa 1
     aparece); em Fora do serviço, Afastados e Autorizações de viagem
     (escalas-celula-fora-lista.js: a lista e, nela, o menu do
     afastamento de cada um); e Abrir o
     painel do dia. O Oficial de Área do título (escalas-celula-
     oficial.js) usa o Remover, o horário e a pergunta, e o
     Pôr como Oficial de Área do nome vai para ele. As listas do campo
     de militar já começam a ser lidas quando a caixa 1 do pelotão
     aparece. Trocar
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

  /* a resposta está pela metade? (o horário fora de onde ele pode ficar, a pergunta do pontual sem resposta, uma das
     listas de quem está no dia, o Editar em quais unidades fica com hora sem unidade ou, nas perguntas do painel, o Mudar o dia
     depois da primeira resposta, uma que falta ou a recusa do banco) */
  function pelaMetade(a) {
    if (a.lista) return a.lista.pelaMetade();
    if (a.acao === 'horario') {
      var c = a.sessao.calcular();
      return !c.ok || (c.pergunta && !a.sessao.est.banco);
    }
    if (a.perguntas) return a.perguntas.pelaMetade();
    if (a.acao === 'oficial') return RW.escalasCelulaOficialCaixa.pelaMetade(a);
    /* quem veio de outro dia: sem nenhuma das três respostas */
    if (a.acao === 'mudanca') return !a.mudancaFazer;
    /* o remanejado: sem Devolver nem Tirar do dia, ou o Tirar do pontual sem resposta */
    if (a.acao === 'remanejado') return !a.remanFazer || (a.remanFazer === 'tirar' && !!a.remocao && a.remocao.tipo === 'pontual' && !a.escolha);
    return (!!a.remocao && a.remocao.tipo === 'pontual' && !a.escolha)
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
    /* a extra (o horário e a lista do dia, pelo nome ou pelo menu do pelotão): o X e o Esc desistem do que mudou na caixa */
    if (acao === 'extra' && RW.escalasCelulaExtra) RW.escalasCelulaExtra.terminar(a, desistir);
    /* o sobreaviso (a lista do dia e o Mudar o horário): o X e o Esc desistem do que mudou na caixa */
    if (acao === 'sobreaviso' && RW.escalasCelulaSobreavisoCaixa) RW.escalasCelulaSobreavisoCaixa.terminar(a, desistir);
    /* a lista do Oficial de Área: só o que ficou sem resposta sai do rascunho, e o título volta no X e no Esc */
    if (acao === 'oficial' && RW.escalasCelulaOficialCaixa) RW.escalasCelulaOficialCaixa.terminar(a, modo);
    /* as listas do serviço, da guarnição e dos estagiários: o mesmo, e a célula volta no X e no Esc */
    if (a.lista) { a.lista.terminar(modo); a.lista = null; }
    /* o Editar em quais unidades fica: o menu do horário dele fecha e o horário que se cruzava volta ao último que valia */
    if (a.perguntas && a.perguntas.fechar) a.perguntas.fechar(modo);
    if (acao === 'remover-guarnicao' || acao === 'mudar-saida' || acao === 'mudar-guarnicao' || acao === 'mudar-entrada') {
      RW.escalasPainelCiclo.fecharPergunta(modo === 'largar' || desistir ? modo : 'guardar');
    }
    var metade = tinha && (desistir || ((acao === 'horario' || acao === 'remanejado' || acao === 'mudanca' || acao === 'horario-folga'
      || acao === 'onde' || !!a.perguntas || !!a.remocao) && pelaMetade(a)));
    a.vivo = false;
    a.acao = null;
    if (!api().diaAberto()) return;   // o dia da célula, ou o do painel aberto nele
    /* a lista que terminou com o menu de um nome por cima (escalas-celula-lista-menu.js): o dia se refaz quando a caixa
       fechar */
    var guardou = !!a.guardou && modo !== 'guardar';
    if (guardou) a.guardou = false;
    if (!tinha) { if (guardou) api().redesenhar(); return; }
    if (modo === 'largar') { api().largarVivo(); return; }
    if (metade) api().aoVivo(null, false);
    var mudou = api().terminarVivo();
    if (mudou && modo === 'guardar') a.guardou = true;
    /* no painel, a lista ainda mostra o dia de antes da caixa: o desistir não a refaz (o menu da linha fica aberto) */
    if ((mudou && modo !== 'guardar') || guardou || (desistir && !a.noPainel)) api().redesenhar();
  }

  /* a caixa fecha (escalas-celula-editar.js › fecharTudo) */
  function fechar(a, modo) { if (a.acao) terminar(a, modo); }

  /* troca de item (ou, doVoltar, a folha que voltou ao menu): o item de antes termina (modo: o de terminar) e a caixa 2
     fecha */
  function encerrar(c, doVoltar, modo) {
    var a = c.a;
    if (!a) return;
    if (!doVoltar) a.trocando = true;   // o menu ao lado não se refaz: outro item vai abrir
    terminar(a, modo);
    if (!doVoltar) {
      a.trocando = false;
      if (a.sairDoMenu) a.sairDoMenu();   // o menu de um nome no lugar da lista (escalas-celula-lista-menu.js)
    }
    a.sessao = null;
    a.remocao = null;
    a.perguntas = null;
    a.reman = null;
    a.remanFazer = null;
    a.mudanca = null;
    a.mudancaFazer = null;
    a.posto = null;
    a.folgaHorario = null;
    a.escolha = null;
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
  function desenhar(c, oQue) {
    var a = c.a, el = RW.tpl('tpl-escala-celula-cartao');
    if (!el || !a || !a.caixa) return;
    var q = function (s) { return el.querySelector(s); };
    var horario = q('.escala-celula-cartao-horario');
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
      folgaNoCartao(el, a, function (p) { mudouFolga(c, p); }, function (v) { responder(c, v); }, motivoDaFolga(c));
    } else {
      horarioNoCartao(el, a.sessao, a.iso, function (oQue) { mudouHorario(c, oQue); }, motivoDaFolga(c));
    }
    if (oQue === 'campos' && a.el2 && a.el2.isConnected) { soAPergunta(a.el2, el); limparFalta(a); return; }
    a.el2 = el;   // a pergunta que falta é marcada nela (mostrarFalta)
    a.caixa.segunda(a.botao, el, textoDo(a.botao));
    if (oQue === 'lista') focarTurno(el);
  }

  /* ---------- a folga (o Dar folga neste dia, o das listas do serviço da grade e o da lista dos militares do dia) ---------- */

  /* f (a caixa ou um nome da lista) guarda a folga: r, a análise dela (escalas-painel-remover.js); comHorario: num horário
     de serviço só, o Horário dela, já com o serviço (folgaBase: a pergunta do serviço inteiro) */
  function comecarFolga(f, r, comHorario) {
    f.remocao = r;
    f.escolha = r.padrao;
    f.motivo = r.motivo || '';
    f.folgaBase = comHorario && r.tipo === 'folga' && r.servico && r.comHorario ? r : null;
    f.periodo = f.folgaBase ? copiar(r.servico) : null;
    f.horarioErrado = false;
  }
  /* o Horário dela mudou: a pergunta é refeita só naquele horário (a frase e o Descontar) */
  function horarioDaFolga(f, p) {
    f.periodo = p;
    f.horarioErrado = !RW.escalasPainelRemoverListas.horarioDentro(f.folgaBase.servico, p);
    if (!f.horarioErrado) f.remocao = f.folgaBase.comHorario(p);
  }
  /* no cartão el: o Horário em cima da pergunta (errado: os campos vermelhos e a frase), as respostas e o Motivo */
  function folgaNoCartao(el, f, aoHorario, aoResponder, motivo) {
    var horario = el.querySelector('.escala-celula-cartao-horario'), folga = f.remocao.tipo === 'folga';
    if (f.folgaBase) {
      RW.escalasPainelRemoverListas.campoHorario(horario, f.folgaBase.servico, f.periodo, aoHorario);
      var nota = f.horarioErrado ? RW.tpl('tpl-escala-nota') : null;
      if (nota) {
        nota.classList.add('nota--erro');
        nota.querySelector('.nota-texto').textContent = L().folgaHorarioErrado;
        horario.insertAdjacentElement('afterend', nota);
      }
    } else horario.classList.add('oculto');
    pergunta(el.querySelector('.escala-celula-pergunta'), { texto: f.remocao.texto, sim: f.remocao.sim, nao: f.remocao.nao,
      naoPrimeiro: folga, escolha: f.escolha, motivo: folga && !f.remocao.semMotivo && motivo }, aoResponder);
  }

  /* o horário do serviço (s, a sessão do escalas-painel-horario-dia.js) no cartão el: a lista de horários e a pergunta do
     banco de horas, quando vale. mudou(oQue): um horário ('campos' ou 'lista') ou a resposta mudou na sessão; motivo: o
     Motivo da folga (campoMotivo) */
  function horarioNoCartao(el, s, iso, mudou, motivo) {
    var calc = s.calcular(), lista = s.lista(mudou);
    if (lista) el.querySelector('.escala-celula-cartao-horario').appendChild(lista);
    if (!calc.pergunta) return;
    pergunta(el.querySelector('.escala-celula-pergunta'), s.pontual
      ? { texto: '', sim: calc.sim, nao: calc.nao, naoPrimeiro: false, escolha: s.est.banco }
      : { texto: RW.escalasPainelRemoverListas.textoFolga(calc.folga.periodos, s.nome, calc.folga.horas, diaMes(iso)),
        sim: calc.sim, nao: L().naoDescontar, naoPrimeiro: true, escolha: s.est.banco, motivo: motivo },
    function (v) { s.est.banco = v; mudou(); });
  }

  /* o cartão refeito (novo) no lugar do de antes, embaixo do nome. oQue: 'campos', que ficam como estão, com o cursor (só a
     pergunta muda); 'lista', o cursor volta à opção escolhida */
  function porCartao(lugar, novo, oQue) {
    var antes = lugar.querySelector('.escala-celula-cartao');
    if (oQue === 'campos' && antes) { soAPergunta(antes, novo); return; }
    lugar.textContent = '';
    lugar.appendChild(novo);
    if (oQue === 'lista') focarTurno(novo);
  }
  function soAPergunta(antes, novo) {
    antes.querySelector('.escala-celula-pergunta').replaceWith(novo.querySelector('.escala-celula-pergunta'));
  }
  function focarTurno(cartao) {
    var turno = cartao.querySelector('.lista-horarios [aria-checked="true"]');
    if (turno) turno.focus();
  }

  /* o clique fora (ou no rodapé largo) pode fechar a caixa? Com a resposta pela metade, não: a pergunta que falta fica
     marcada e a frase aparece embaixo (escalas-celula-editar.js › aoClicarFora). O Cancelar do rodapé fecha (desiste) */
  function podeFechar(c, alvo) {
    var a = c.a;
    /* o Adicionar afastamento: o erro de uma pergunta dele segura o clique fora (afastamentos-celula.js) */
    if (a && a.acao === 'afastamento' && RW.afastamentosCelula) return RW.afastamentosCelula.podeFecharNaEscala(alvo);
    /* a lista do dia da extra: o escolhido sem horário segura o clique fora */
    if (a && a.acao === 'extra' && RW.escalasCelulaExtra) return RW.escalasCelulaExtra.podeFechar(a, alvo);
    if (!a || !a.acao || !a.vivo || (alvo && alvo.closest && alvo.closest('.escala-painel-cancelar'))) return true;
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
    /* nas listas de quem está no dia, o que falta e está fechado abre */
    if (a.lista) a.lista.abrirFalta();
    /* a última pergunta à vista (nas listas, as sem resposta) */
    var ps = [].slice.call(el.querySelectorAll('.escala-celula-pergunta:not(.oculto)'));
    if (a.acao === 'oficial' || a.lista) {
      ps = ps.filter(function (x) { return !x.querySelector('input:checked'); }).concat((a.lista && a.lista.postosEmFalta()) || []);
    } else ps = ps.slice(-1);
    ps.forEach(function (p) { p.classList.add('escala-celula-pergunta--falta'); });
    if (el.querySelector('.escala-celula-falta')) return;
    var nota = RW.tpl('tpl-escala-nota');
    if (!nota) return;
    nota.classList.add('nota--erro', 'escala-celula-falta');
    nota.querySelector('.nota-texto').textContent = msg().responderOuDesistir;
    el.appendChild(nota);
  }
  /* a pergunta que faltava foi respondida (o Posto da lista dos estagiários e a do Oficial de Área): saem a marca e a frase */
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
  function mudouHorario(c, oQue) {
    var a = c.a;
    if (!a || a.acao !== 'horario') return;
    a.sessao.aplicar();
    desenhar(c, oQue);
  }

  /* a resposta da pergunta da caixa 2 */
  function responder(c, valor) {
    var a = c.a;
    if (!a) return;
    if (a.acao !== 'remover') return;
    a.escolha = valor;
    aplicarRemocao(a, a.motivo);
    /* o pontual respondido sai do dia: não sobra nada para a caixa (o Oficial do título sai dele na hora) */
    if (a.remocao.tipo === 'pontual') { c.fecharTudo(); if (a.aoTirarDoDia) a.aoTirarDoDia(); return; }
    desenhar(c);
  }

  function horario(botao, c) {
    var a = c.a, sessao = RW.escalasPainelHorarioDia.criar(a.cpf);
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
    perguntarSaida(botao, c, r, folga);
  }
  /* as perguntas de quem sai (r, a análise; comHorario: a folga com o Horário dela): a folga já vale com o Não descontar */
  function perguntarSaida(botao, c, r, comHorario) {
    var a = c.a;
    vivo(a);
    a.acao = 'remover';
    a.botao = botao;
    comecarFolga(a, r, comHorario);
    if (r.padrao) api().aoVivo(function () { r.aplicar(r.padrao, a.motivo); }, false);
    desenhar(c);
  }

  /* a resposta da folga ao rascunho ao vivo; com o horário errado, nada vai e o Salvar espera */
  function aplicarRemocao(a, motivo) {
    api().aoVivo(a.horarioErrado ? null : function () { a.remocao.aplicar(a.escolha, motivo); }, !!a.horarioErrado);
  }

  /* o Horário da folga mudou: vai ao rascunho */
  function mudouFolga(c, p) {
    var a = c.a;
    if (!a || a.acao !== 'remover' || !a.folgaBase) return;
    horarioDaFolga(a, p);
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

  /* as perguntas do painel na caixa 2 (o Mudar o dia, o Editar em quais unidades fica e o Remanejar militar): o mesmo código do painel, com cada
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
  /* Mudar o dia do estágio, já com ele (só o Para qual dia): as mesmas perguntas, com o estágio inteiro */
  function mudarEstagio(botao, c) {
    var M = RW.escalasPainelMudarDia, cpf = c.a.cpf;
    perguntasDoPainel(botao, c, 'mudar-dia', function (pendurar) { return M.criar({ cpf: cpf, estagio: true }, pendurar); });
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

  /* Editar em quais unidades fica: em quais unidades da companhia ele fica e em que horas (escalas-painel-unidades.js) */
  function mudarUnidade(botao, c) {
    var U = RW.escalasPainelUnidades, cpf = c.a.cpf;
    if (!U || !U.pode(cpf)) return;
    perguntasDoPainel(botao, c, 'mudar-unidade', function (pendurar) { return U.criar(cpf, pendurar); });
  }

  /* Remanejar militar (o pelotão) */
  function trazer(botao, c) { perguntasDoPainel(botao, c, 'trazer', RW.escalasPainelRemanejar.criar); }

  /* o Esc com o menu do horário do Editar em quais unidades fica aberto: fecha só ele (a caixa fica) */
  function escDentro(c) {
    var a = c.a;
    /* o que está aberto dentro da caixa 2: as perguntas ou, numa lista do dia, o que abriu embaixo do nome */
    return !!a && [a.perguntas, a.lista].some(function (d) { return !!d && !!d.esc && d.esc(); });
  }

  /* ---------- a caixa 2 do Editar onde fica (o estagiário, na página Estágios) ---------- */

  /* o mesmo menu do painel (escalas-painel-funcoes.js › naCaixa), com as funções dele no dia; cada mudança vai na hora
     ao rascunho (o Esc com o menu do horário aberto fecha só ele) */
  function ondeFica(botao, c) {
    var a = c.a, F = RW.escalasPainelFuncoes;
    if (!F || !a.cfg || !a.cfg.militar) return;
    vivo(a);
    var cx = F.naCaixa(a.cfg);
    if (!cx) return;
    a.acao = 'onde';
    a.botao = botao;
    a.perguntas = cx;
    a.el2 = cx.el;
    a.caixa.segunda(botao, cx.el, textoDo(botao));
  }

  /* ---------- os itens do nome ---------- */

  var ACOES = {
    'horario-dia': horario,
    'horario-estagio': horario,
    'outra-funcao': ondeFica,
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
    'mudar-estagio': mudarEstagio,
    'mudar-unidade': mudarUnidade,
    'registrar-troca': painelNo('registrar-troca'),
    /* a linha riscada de quem saiu numa troca e a de quem entrou por troca: o Editar a troca (o painel da troca; com mais
       de uma, antes o Qual troca na caixa 2) e a caixa 2 do Cancelar a troca (escalas-celula-cancelar-troca.js) */
    'editar-troca': function (botao, c) { RW.escalasCelulaCancelarTroca.abrirEditar(botao, c); },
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

  /* um item do menu do nome que está no lugar da lista do dia (escalas-celula-lista-menu.js, que termina o de antes) */
  function fazerNoMenu(acao, botao, c) { if (ACOES[acao]) ACOES[acao](botao, c); }

  /* o sinal do Remover deste dia: a setinha quando ele abre a caixa 2 (o Dar folga sempre abre; o remanejado e quem veio
     de outro dia, a caixa deles), o ícone do painel quando vai ao painel (quem entrou de mais de um jeito e a troca) e
     nenhum quando sai na hora. O do Editar a troca (trocas: as da linha): com uma troca, o ícone do painel (o painel da
     troca); com mais, a setinha (o Qual troca, na caixa 2). Os dois também no menu da linha do painel
     (escalas-painel-linha-menu.js) */
  function prepararMenu(c, menu) {
    var a = c.a;
    if (!a || !menu) return;
    sinais(menu, a.cpf, (a.cfg && a.cfg.trocas) || []);
  }
  function sinais(menu, cpf, trocas) {
    var mil = api().militarDoDia(cpf), P = RW.escalasPainelRemover;
    var reman = !!mil && !!P.analisarRemanejado(cpf);
    /* quem veio de outro dia: a caixa 2 das três respostas */
    var mud = !!mil && !reman && !!P.analisarMudanca(cpf);
    var r = mil && !reman && !mud ? P.analisarDoDia({ cpf: cpf, periodos: mil.janelas.map(copiar) }) : null;
    sinal(menu, 'remover-dia', reman || mud || (!!r && r.tipo !== 'sai' && r.tipo !== 'subtela'), !!r && r.tipo === 'subtela');
    trocas = trocas || [];
    sinal(menu, 'editar-troca', trocas.length > 1, trocas.length === 1);
  }
  /* o sinal à direita do item: a setinha (abre a caixa) ou o ícone do painel */
  function sinal(menu, acao, seta, painel) {
    var s = menu.querySelector('[data-acao="' + acao + '"] .escala-edicao-opcoes-seta');
    var p = menu.querySelector('[data-acao="' + acao + '"] .escala-edicao-opcoes-painel');
    if (s) s.classList.toggle('oculto', !seta);
    if (p) p.classList.toggle('oculto', !painel);
  }

  /* o dia chegou de novo com a caixa 2 aberta: o horário e a pergunta se refazem com ele, e a lista do dia que esperava por
     ele abre (a.aoChegar, escalas-celula-lista-menu.js) */
  function chegou(c) {
    var a = c.a, esperava = a && a.aoChegar;
    if (esperava) { a.aoChegar = null; esperava(); return; }
    if (a && (a.acao === 'horario' || a.acao === 'remover')) desenhar(c);
  }

  /* ---------- o pelotão ---------- */

  /* a página Estágios (a página filtrada dos estagiários, RosterWork.paginaFiltrada): a caixa do pelotão só com o
     Estagiários e o Abrir o painel do dia */
  function soEstagiarios() {
    var pf = RW.paginaFiltrada && RW.paginaFiltrada();
    return !!pf && pf.situacao === 'estagio';
  }

  /* a caixa 1 do pelotão: o menu do dia, o mesmo molde e os mesmos itens do Editar o dia do painel
     (escalas-painel-editar.js › prepararMenuDoDia), com a letra da guarnição do dia */
  function menuDoPelotao(c) {
    var el = api().menuDoDia(soEstagiarios());
    if (!el) return null;
    /* as listas da caixa 2 dos itens à vista já começam a ser lidas (escalas-dados.js guarda): quase sempre chegam antes do
       clique no item */
    var aVista = function (s) { var b = el.querySelector(s); return !!b && !b.classList.contains('oculto'); };
    /* o Extrajornada: para o administrador da companhia, no mês lançado */
    var extra = el.querySelector('[data-acao="extra"]');
    if (extra && !extra.classList.contains('oculto')) RW.escalasCelulaExtra.prepararItem(extra, c.dia);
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
    /* Quem trabalha no dia: as listas de quem está no dia */
    else if (acao === 'neste-dia') RW.escalasCelulaServicoCaixa.abrir(botao, c);
    else if (acao === 'extra') RW.escalasCelulaExtra.abrirDia(botao, c);
    else if (acao === 'estagiario') RW.escalasCelulaEstagiarioCaixa.abrir(botao, c);
    else if (acao === 'trazer') trazer(botao, c);
    else if (acao === 'guarnicao') RW.escalasCelulaGuarnicaoCaixa.abrir(botao, c);
    else if (acao === 'sobreaviso') RW.escalasCelulaSobreavisoCaixa.editar(botao, c);
    else if (acao === 'afastamento' || acao === 'viagem') adicionarAfastamento(botao, c, acao);
    /* Fora do serviço: quem não aparece na grade (escalas-celula-fora-lista.js) */
    else if (acao === 'afastados' || acao === 'viagens') RW.escalasCelulaForaLista.abrir(botao, c, acao);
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

  /* ---------- quem entra no dia por uma lista: o horário e o banco de horas ---------- */

  /* a entrada de quem está de folga: nas horas livres dele (sem elas, o dia todo), com o Contabilizar marcado (quem entra
     pelo estágio, sem a pergunta). { livres, periodos (o que está nos campos), valido (as mesmas horas, juntas), banco } */
  function entradaDe(item, peloEstagio) {
    var livres = (item.m.livres || []).length ? item.m.livres.map(copiar) : [{ hi: '08:00', hf: '08:00' }];
    return { livres: livres, periodos: livres.map(copiar), valido: livres.map(copiar), banco: peloEstagio ? null : 'sim' };
  }

  /* o cartão da entrada: a lista de horários, nas horas livres dele, e a pergunta do banco de horas. mudou(oQue): um horário
     ('campos' ou 'lista') ou a resposta mudou na entrada */
  function cartaoDaEntrada(e, mudou) {
    var H = api().horas, cartao = RW.tpl('tpl-escala-celula-cartao');
    if (!cartao) return null;
    var horario = cartao.querySelector('.escala-celula-cartao-horario');
    var lista = RW.escalasPainelHorarioDia.lista({ periodos: e.periodos, livres: e.livres, fora: msg().foraDasHorasLivres,
      mudou: function (periodos, oQue) {
        e.periodos = periodos;
        e.valido = H.uniao(periodos.map(H.faixa)).map(H.periodo);
        mudou(oQue);
      } });
    if (lista) horario.appendChild(lista);
    if (e.banco) {
      var minutos = H.uniao(e.valido.map(H.faixa)).reduce(function (t, f) { return t + f[1] - f[0]; }, 0);
      pergunta(cartao.querySelector('.escala-celula-pergunta'), { texto: '', sim: L().bancoSim(H.horasTexto(minutos)),
        nao: RW.mensagens.botoes.naoContabilizar, naoPrimeiro: false, escolha: e.banco }, function (v) { e.banco = v; mudou(); });
    }
    return cartao;
  }

  RW.escalasCelulaAcoes = {
    fazer: fazer, fazerNoMenu: fazerNoMenu, menuDoPelotao: menuDoPelotao, prepararMenu: prepararMenu, sinais: sinais, chegou: chegou,
    /* os itens do pelotão no menu Editar do painel do dia e nos menus dos títulos da lista, ao lado deles
       (escalas-painel-ao-lado-caixa.js › fazerNoDia) */
    fazerNoPelotao: fazerNoPelotao,
    encerrar: encerrar, fechar: fechar, podeFechar: podeFechar, escDentro: escDentro,
    /* a página Estágios: a caixa do pelotão sem o Editar a extra do dia (escalas-celula-extra.js) */
    soEstagiarios: soEstagiarios,
    /* a célula do dia foi refeita com a lista do serviço aberta: as linhas de quem está entrando voltam */
    reporNova: function (c) { if (c.a && c.a.lista && c.a.lista.repor) c.a.lista.repor(); },
    /* o Mudar a entrada de quem tem a entrada marcada, na caixa 2 (o "Entra em" do Fora da escala) */
    mudarEntrada: function (botao, c, cpf) { ultimoServico(botao, c, 'mudar-entrada', { cpf: cpf }); },
    /* os dois Adicionar do afastamento: no nome de serviço, quem tem (escalas-painel-linha-menu.js); no Fora da escala, se a
       página tem e o item, já com ele */
    podeAfastar: podeAfastar, temAfastamento: temAfastamento, adicionarAfastamento: adicionarAfastamento,
    /* e o que as listas de quem está no dia usam (escalas-celula-oficial.js e -caixa.js e escalas-celula-lista.js) */
    pergunta: pergunta, vivo: vivo, limparFalta: limparFalta, entradaDe: entradaDe,
    cartaoDaEntrada: cartaoDaEntrada, horarioNoCartao: horarioNoCartao, porCartao: porCartao,
    /* a folga de quem é desmarcado na lista De serviço (escalas-celula-servico-sair.js) */
    comecarFolga: comecarFolga, horarioDaFolga: horarioDaFolga, folgaNoCartao: folgaNoCartao
  };
})();
