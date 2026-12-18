/* ============================================================
   ESCALAS — o menu de um nome no lugar da lista do dia
   O clique no nome de quem não muda pela lista De serviço (a troca, a
   folga, quem foi para outra unidade, quem mudou de dia, quem está no
   dia de mais de um jeito): o menu dele, o mesmo do nome na grade
   (escalas-painel-linha-menu.js › menuDaCelula), com de onde ele veio no
   dia embaixo do nome, abre num nível da caixa 2, no lugar da lista, com
   a seta de voltar; o que cada item pergunta,
   num nível abaixo dele (geral-caixa-flutuante.js). O afastado abre o
   menu do afastamento dele (afastamentos-celula.js › abrirNaLista).
   Enquanto nada é escolhido, a lista fica como estava e a seta volta a
   ela. Escolhido um item, o que foi feito na lista fica no rascunho (um
   passo do desfazer) e a seta volta à lista lida de novo.
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasCelulaListaMenu.entrar(o, cfg, reabrir)
     o = a lista (escalas-celula-lista.js); cfg = o do menu, com
     deOnde, de onde ele veio no dia: a origem, como a da linha da grade
     (escalas-celula-dica.js), ou { jeitos }, a frase de quem está de
     mais de um (ou { afastado }); reabrir(botao, c) abre a lista
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var NO_MENU = 'menu-da-lista';   // a ação da caixa com o menu à vista (o menu do dia, ao lado, não se refaz)

  function A() { return RW.escalasCelulaAcoes; }
  function api() { return RW.escalasPainelEditar.sub; }
  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }
  /* o texto à vista do item do menu do dia (o nome de para onde a seta volta) */
  function textoDo(botao) { var s = botao && botao.querySelector('span'); return s ? (s.innerText || s.textContent).trim() : ''; }

  function entrar(o, cfg, reabrir) {
    var a = o.a, c = o.c, botao = a.botao, caixa = a.caixa, terminou = false;
    /* com pergunta sem resposta na lista, ela fica (a que falta abre, marcada) */
    if (!cfg || !caixa.aprofundar || !api().livre() || !A().podeFechar(c)) return;

    /* a lista termina: o que foi feito nela fica. No painel, a lista do dia só se refaz quando a caixa fechar */
    function terminarLista() {
      if (terminou) return;
      terminou = true;
      a.trocando = true;
      A().fechar(a, a.noPainel ? 'guardar' : undefined);
      a.trocando = false;
      a.acao = NO_MENU;
      a.botao = botao;
      a.sairDoMenu = function () {
        a.caixa = caixa;
        a.cfg = a.cpf = a.aoChegar = a.sairDoMenu = null;
      };
    }
    /* o dia que ainda está sendo lido de novo: as faixas, até ele chegar */
    function voltarALista() {
      if (!terminou) return;
      a.acao = NO_MENU;
      if (api().carregando()) {
        caixa.noNivel(RW.tpl('tpl-caixa-flutuante-forma'));
        a.aoChegar = voltarALista;
        return;
      }
      a.sairDoMenu();
      a.acao = null;
      reabrir(botao, c);
    }
    /* o item escolhido no menu: a lista termina e ele abre (ou faz) como no menu do nome */
    function escolher(acao, item) {
      if (!api().livre()) return;
      terminarLista();
      a.cpf = cfg.militar.cpf;
      a.cfg = cfg;
      a.caixa = umNivelAbaixo();
      var dele = Object.create(c);
      /* a caixa 2 é a do item do menu do dia */
      dele.fecharTudo = function (modo) { a.botao = botao; c.fecharTudo(modo); };
      A().fazerNoMenu(acao, item, dele);
    }
    /* a caixa que o item usa: o conteúdo dele entra num nível abaixo do menu; a seta volta ao menu e desiste do item */
    function umNivelAbaixo() {
      var n = Object.create(caixa), dentro = false;
      n.segunda = function (item, el, titulo) {
        if (dentro) { caixa.noNivel(el); return; }
        dentro = true;
        caixa.aprofundar(el, { texto: nome, titulo: titulo, aoVoltar: function () {
          var guardou = a.guardou;
          dentro = false;
          a.guardou = false;
          a.trocando = true;
          A().encerrar(c, true, 'desistir');
          a.trocando = false;
          a.guardou = guardou;
          a.acao = NO_MENU;
          a.botao = botao;
        } });
      };
      n.fecharSegunda = function () { if (dentro) caixa.voltarNivel(); };
      return n;
    }
    /* o menu do afastamento: a seta do primeiro nível desiste do que ele fez e volta à lista */
    function afastamento(p) {
      var n = Object.create(caixa), primeiro = true;
      terminarLista();
      a.acao = 'afastamento';
      n.aprofundar = function (el, volta) {
        if (!primeiro) { caixa.aprofundar(el, volta); return; }
        primeiro = false;
        caixa.aprofundar(el, Object.assign({}, volta, { aoVoltar: function () {
          if (volta.aoVoltar) volta.aoVoltar();
          voltarALista();
        } }));
      };
      RW.afastamentosCelula.abrirNaLista(n, p, { unidadeId: a.unidadeId, iso: a.iso, unidadeNome: c.dia ? c.dia.unidadeNome : '' },
        { texto: textoDo(botao), aoRemover: function () { c.fecharTudo(); } });
    }

    if (cfg.afastado) { if (RW.afastamentosCelula) afastamento(cfg.afastado); return; }
    var nome = nomeDe(cfg.militar), menu = RW.escalasPainelLinhaMenu.menuDaCelula(cfg, escolher);
    if (!menu) return;
    if (cfg.deOnde.jeitos) RW.escalasCelulaAlto.escrever(menu, nome, cfg.deOnde.jeitos);
    else RW.escalasCelulaDica.noMenu(menu, nome, Object.assign({ cpf: cfg.militar.cpf }, cfg.deOnde), a.iso, a.unidadeId);
    A().sinais(menu, cfg.militar.cpf, cfg.trocas || []);
    caixa.aprofundar(menu, { texto: textoDo(botao), titulo: nome, aoVoltar: voltarALista });
  }

  RW.escalasCelulaListaMenu = { entrar: entrar };
})();
