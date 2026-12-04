/* ============================================================
   ESCALAS — a caixa 2 da grade ao lado do menu da linha do Dia (só
   admin)
   Os itens do menu da linha (escalas-painel-linha-menu.js) que a
   célula da grade abre na caixa 2 abrem também no painel do dia, ao
   lado do menu da linha, com o mesmo código da grade
   (escalas-celula-editar-acoes.js) e a mesma caixa 2
   (geral-caixa-flutuante.js › solta), pelo menu ao lado
   (escalas-painel-ao-lado.js): o clique fora guarda (com a resposta
   pela metade, ele espera e a pergunta que falta fica marcada), e o X
   e o Esc desistem. Aqui, o que a grade pede da caixa dela vira o
   menu ao lado:
   - a caixa 2 (segunda) abre ao lado do item, ou troca o conteúdo
     quando é o mesmo item;
   - o fechar de tudo fecha a caixa e o menu da linha;
   - o painel do dia (o que não cabe na caixa: o Remover deste dia
     da troca, quem entrou de mais de um jeito) vira a sub-tela do
     painel, já com ele (escalas-painel-linha-menu.js › naSubtela).
   A resposta vai ao rascunho do Dia ao vivo, sem refazer a lista (ela
   se refaz ao fechar com mudança).
   API: RosterWork.escalasPainelAoLadoCaixa
     fazer(cfg, acao, item): o item do menu da linha (o clique de novo
       no mesmo item fecha)
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function ed() { return RW.escalasPainelEditar.sub; }
  function A() { return RW.escalasCelulaAcoes; }
  function AL() { return RW.escalasPainelAoLado; }

  /* o que a grade usa da caixa dela, no menu ao lado do painel. c = o contexto da ação (o mesmo da célula) */
  function caixaDe(c) {
    var host = null, item = null, fechada = false;
    return {
      segunda: function (botao, el) {
        if (fechada) return;
        /* o mesmo item: só o conteúdo muda */
        if (host && item === botao && AL().abertoEm(botao)) { RW.caixaFlutuante.trocarConteudo(host, el); return; }
        var nova = RW.caixaFlutuante.solta(el);
        if (!nova) return;
        var abriu = AL().abrir(botao, nova, {
          vivoProprio: true,
          alinhar: nova.querySelector('.caixa-flutuante-corpo'),
          /* o item termina: o concluído fica, o que está pela metade sai; 'desistir' (o X e o Esc), sai o que ele fez */
          aoFechar: function (modo) {
            fechada = true;
            host = null;
            A().fechar(c.a, modo);
          },
          podeFechar: function (alvo) { return A().podeFechar(c, alvo); },
          /* o erro de uma pergunta do Adicionar afastamento segura também o X e o Esc (como na grade) */
          podeDesistir: function (alvo) { return c.a.acao !== 'afastamento' || A().podeFechar(c, alvo); }
        });
        if (!abriu) { fechada = true; A().fechar(c.a); return; }
        host = nova;
        item = botao;
      },
      /* a pergunta que se cancela sozinha (o Cancelar das guarnições): a caixa fecha, o item já terminou */
      fecharSegunda: function () { if (host && AL().abertoEm(item)) AL().fechar(); },
      aberta: function () { return !fechada; },
      fechar: function () { if (host && AL().abertoEm(item)) AL().fechar(); }
    };
  }

  /* fecha a caixa (modo: o mesmo da grade) e o menu da linha; sem a caixa aberta, só o item termina */
  function fecharTudo(c, modo) {
    if (c.a.caixa.aberta() && AL().abertoEm(c.a.botao)) AL().fechar(modo);
    else A().fechar(c.a, modo);
    if (RW.fecharDropdowns) RW.fecharDropdowns();
  }

  function fazer(cfg, acao, item) {
    var api = ed(), m = cfg.militar || cfg.folga || {};
    if (!A() || !api.livre()) return;
    /* o clique de novo no mesmo item fecha; outro item aberto ao lado fecha antes, guardando */
    if (AL().abertoEm(item)) { AL().fechar(); return; }
    /* o de antes fecha guardando o que foi respondido, e o menu da linha fica (escalas-painel-ao-lado.js › trocar) */
    AL().trocar();
    if (!item.isConnected) return;
    var p =RW.escalasPainel.contexto() || {};
    var a = { tipo: 'nome', noPainel: true, unidadeId: api.unidadeId(), iso: api.iso(), cpf: m.cpf, cfg: cfg };
    var c = { a: a, dia: { unidadeId: a.unidadeId, iso: a.iso, unidadeNome: p.unidadeNome || '', unidadeCidade: p.unidadeCidade || '' } };
    c.fecharTudo = function (modo) { fecharTudo(c, modo); };
    /* o que não cabe na caixa: a sub-tela do painel, já com ele (a caixa já fechou, guardando) */
    c.abrirPainel = function (cpf, opcoes) {
      var pedido = opcoes && opcoes.fazerAcao;
      if (pedido) RW.escalasPainelLinhaMenu.naSubtela(cfg, pedido.acao || pedido, pedido.trocaId || null);
      else if (opcoes && opcoes.secao === 'extra') RW.escalasPainel.abrirAba('extra');
    };
    a.caixa = caixaDe(c);
    A().fazer(acao, item, c);
  }

  RW.escalasPainelAoLadoCaixa = { fazer: fazer };
})();
