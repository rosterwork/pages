/* ============================================================
   ESCALAS — o sobreaviso na caixa da célula da grade
   O clique num nome do sobreaviso (na Escala e na página Sobreaviso),
   na linha do que falta ou, na página Sobreaviso, em qualquer lugar
   do dia abre, para quem mexe no sobreaviso (o administrador da
   companhia ou, no sobreaviso de cada pelotão, o do pelotão), a caixa
   ao lado, na edição da célula (escalas-celula-editar.js, a caixa do
   tipo 'sobreaviso'): no nome, ele no alto, Editar o sobreaviso e
   Mudar o horário (a caixa 2 ao lado), Remover do sobreaviso (na hora,
   com o Desfazer do rodapé) e Abrir o painel do dia; no dia, Editar o sobreaviso (sem
   ninguém, Adicionar ao sobreaviso) e Abrir o painel do dia. O Editar
   abre a lista de quem está no dia (geral-lista-dia): o campo de
   adicionar e, embaixo, cada um com o horário e a lixeira; ela continua
   aberta depois de cada mudança (a mesma do nome do título do bloco
   Sobreaviso do painel do dia; o Mudar o horário é o mesmo do lápis de
   cada um dele). O painel só abre pelo item dele. O que
   muda vai para o rascunho do bloco do painel
   (escalas-painel-sobreaviso.js › naCaixa), aparece na grade na hora
   e grava no Salvar do rodapé largo, mesmo com o painel fechado; na
   caixa 2, o clique fora guarda (um passo só do Desfazer) e o X e o
   Esc desistem de tudo o que foi feito nela.
   Não cria HTML (clona os moldes do escalas.html) nem escreve estilo.
   Na aba Militares da página Sobreaviso, o telefone abre a mesma caixa
   (abrirFora).
   RosterWork.escalasCelulaSobreavisoCaixa.{ alvo(evento, celula), menu(contexto), editar(botao, contexto), horario(botao, contexto), abrirFora(o), terminar(a, desistir) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};
  var conta = 0;   // o id de cada campo da caixa 2

  function P() { return RW.escalasPainelSobreaviso.naCaixa; }
  function api() { return RW.escalasPainelEditar.sub; }
  function msg() { return RW.mensagens.escala.sobreaviso; }
  function textoDo(botao) { var s = botao && botao.querySelector('span'); return s ? (s.innerText || s.textContent).trim() : ''; }

  /* o clique é do sobreaviso? { cpf (o nome clicado; null: o dia), linha (a peça do nome), falta (a linha do que falta: a
     peça do dia), pode (ele mexe no sobreaviso deste dia) }; null: não é (a célula segue como sempre; a linha tracejada
     de cima do grupo é do dia) */
  function alvo(evento, cel) {
    var campo = evento.target.closest && !evento.target.closest('.escala-grupo-linha') ? evento.target.closest('.escala-sobreaviso') : null;
    var naPagina = !!(RW.paginaSobreaviso && RW.paginaSobreaviso.ativa());
    if (!campo && !naPagina) return null;
    var linha = campo ? evento.target.closest('.linha-escalado--sobreaviso[data-cpf]') : null;
    var falta = campo && !linha ? evento.target.closest('.linha-escalado--sobreaviso-falta') : null;
    var s = RW.escalasCelulaSobreaviso.doDia(cel.dataset.unidadeId, cel.dataset.iso);
    var quem = s ? (s.unidade_id ? ['pelotao', s.unidade_id] : ['companhia', s.companhia_id]) : null;
    return { cpf: linha ? linha.getAttribute('data-cpf') : null, linha: linha, falta: falta,
      pode: !!quem && !!RW.sessao && RW.sessao.podeAdministrar(quem[0], quem[1]) };
  }

  /* a caixa 1, quando o dia chega à célula: a do nome (quem ainda está no rascunho) ou a do dia */
  function menu(c) {
    var a = c.a;
    if (!P().preparar((api().dados() || {}).sobreaviso, a.unidadeId, a.iso)) return null;
    var m = a.cpf ? P().militar(a.cpf) : null;
    var el = RW.tpl(m ? 'tpl-escala-celula-sobreaviso' : 'tpl-escala-celula-sobreaviso-dia');
    if (!el) return null;
    if (m) el.querySelector('.dropdown-cabecalho-nome').textContent = ((m.grad || '') + ' ' + (m.nome || '')).trim();
    else el.querySelector(P().linhas().length ? '[data-acao="editar"]' : '[data-acao="adicionar"]').classList.remove('oculto');
    [].forEach.call(el.querySelectorAll('[data-acao]'), function (b) {
      b.addEventListener('click', function () { fazer(b.getAttribute('data-acao'), b, c); });
    });
    return el;
  }

  function fazer(acao, botao, c) {
    var a = c.a;
    if (!a || !a.caixa || a.sobreavisoItem === botao) return;
    RW.escalasCelulaAcoes.fechar(a);   // a caixa 2 aberta termina, guardada
    a.caixa.fecharSegunda();
    a.sobreavisoItem = null;
    if (acao === 'painel') { P().pedirBloco(a.cpf); c.fecharTudo('guardar'); c.abrirPainel(null); return; }
    if (acao === 'remover') { P().remover(a.cpf); c.fecharTudo(); return; }
    if (acao === 'horario') { horario(botao, c); return; }
    editar(botao, c);
  }

  /* a caixa 2 abre: tudo o que se faz nela é um passo só, e ela termina como os outros itens da célula
     (escalas-celula-editar-acoes.js › terminar) */
  function abrirSegunda(botao, a, el) {
    a.sobreavisoItem = botao;
    a.botao = botao;
    a.acao = 'sobreaviso';
    P().comecar(botao);
    a.caixa.segunda(botao, el, textoDo(botao));
  }
  function terminar(a, desistir) {
    a.sobreavisoItem = null;
    P().terminar(desistir);
    itensDoNome(a);
  }

  /* o nome clicado saiu do dia (ou voltou): os itens dele na caixa 1 desligam (ou ligam) */
  function itensDoNome(a) {
    if (!a.cpf || !a.menu) return;
    var esta = !!P().militar(a.cpf);
    ['horario', 'remover'].forEach(function (acao) {
      var item = a.menu.querySelector('[data-acao="' + acao + '"]');
      if (item) item.disabled = !esta;
    });
  }

  /* os campos do horário de um deles: cada hora escolhida entra no rascunho */
  function camposDoHorario(cpf, aoMudar) {
    var m = P().militar(cpf);
    function escolheu(campo) { return function (v) { P().horario(cpf, campo, v); if (aoMudar) aoMudar(); }; }
    return m ? RW.horario.linha({ hi: m.horaInicio, hf: m.horaFim, semAcoes: true, aoInicio: escolheu('horaInicio'), aoFim: escolheu('horaFim') }) : null;
  }

  /* a caixa 2 do Editar o sobreaviso e do Adicionar: a lista de quem está no dia (geral-lista-dia), com o campo de
     adicionar no alto (a lista do banco; sem ninguém no dia, já aberta) */
  function editar(botao, c) {
    var a = c.a, M = msg(), el = RW.tpl('tpl-escala-celula-sobreaviso-campo'), candidatos = null;
    if (!el) return;
    var inp = el.querySelector('input');
    inp.id = 'escala-celula-sobreaviso-campo-' + (++conta);
    var combo = RW.comboMilitar.criar(inp, el.querySelector('.dropdown-menu'), {
      atual: function () { return null; },
      aoEscolher: function (item) { P().escolher(item); mudou(); },
      textos: { semNinguem: M.semNinguem, filtroVazio: M.filtroVazio, vazio: RW.mensagens.geral.listaDia.adicionar }
    });
    var lista = RW.listaDia.criar({ titulo: M.noDia, campo: el, linhas: P().linhas,
      aoRemover: function (cpf) { P().remover(cpf); mudou(); },
      aoHorario: function (cpf, lugar) {
        var campos = camposDoHorario(cpf, function () { lista.refazer(); });
        if (campos) lugar.appendChild(campos);
      } });
    if (!combo || !lista) return;
    /* a lista, o campo (quem entrou sai dele e quem saiu volta) e os itens do nome clicado */
    function mudou() {
      lista.refazer();
      if (candidatos) combo.preencher(P().lista(candidatos));
      itensDoNome(a);
    }
    combo.habilitar(false);
    combo.definir(M.carregando, true);
    abrirSegunda(botao, a, lista.el);
    RW.escalasDados.sobreavisoCandidatos(a.unidadeId, a.iso).then(function (r) {
      if (a.sobreavisoItem !== botao || !lista.el.isConnected) return;
      if (!r) { combo.definir(M.falhaLista, true); return; }
      candidatos = r;
      if (!combo.preencher(P().lista(r)) || P().linhas().length || RW.celular()) return;
      /* sem ninguém na lista, o cursor fica no campo e os nomes abrem no clique, ao digitar ou com a seta */
      RW.caixaFlutuante.quandoParada(lista.el, function () { if (a.sobreavisoItem === botao) inp.focus(); });
    });
  }

  /* a caixa 2 do Mudar o horário: o horário do site */
  function horario(botao, c) {
    var a = c.a, el = RW.tpl('tpl-escala-celula-cartao'), campos = camposDoHorario(a.cpf);
    if (!campos || !el) return;
    el.querySelector('.escala-celula-cartao-horario').appendChild(campos);
    abrirSegunda(botao, a, el);
  }

  /* a caixa fora da grade de células (a aba Militares da página Sobreaviso): o = { d (o dia: unidadeId, iso, unidadeNome,
     unidadeCidade), peca, cpf, titulo, pode }. Quem não mexe no sobreaviso: o painel do dia no bloco; o dia de mais de 7
     dias atrás: a caixa do aviso, com o Abrir o painel do dia. Com o painel aberto, a caixa abre do mesmo jeito e o painel
     vai junto para o dia (escalas-celula-editar.js › painelNoDia); no celular e no dia antigo, o painel vai para o dia */
  function abrirFora(o) {
    var E = RW.escalasCelulaEditar;
    function painel() { P().pedirBloco(o.cpf); RW.escalasPainel.abrirDia(o.d, null); }
    var painelAberto = !!(RW.painel && RW.painel.estaAberto());
    if (!o.pode || !E || (painelAberto && ((RW.celular && RW.celular()) || o.d.iso < E.limite()))) { painel(); return; }
    if (o.d.iso < E.limite()) {
      RW.caixaFlutuante.aviso({ peca: o.peca, texto: RW.mensagens.escala.diaAntigo, titulo: o.titulo, aoPainel: painel });
      return;
    }
    E.abrirSobreaviso(o.d, o.peca, o.cpf, o.titulo, [], true);
  }

  RW.escalasCelulaSobreavisoCaixa = { alvo: alvo, menu: menu, editar: editar, horario: horario, abrirFora: abrirFora, terminar: terminar };
})();
