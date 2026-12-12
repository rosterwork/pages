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
   Também os itens do pelotão (a caixa 2 da caixa do pelotão da grade):
   os Adicionar, o Remanejar militar e as listas Afastados e
   Autorizações de viagem do menu Editar do painel, com os níveis da
   caixa 2 (o menu do afastado no lugar da lista, com a seta de voltar,
   geral-caixa-flutuante.js), e os itens dos menus dos títulos (o
   Sobreaviso, a Extrajornada e os Estagiários), ao lado do menu; e o
   Mudar o horário do lápis do Sobreaviso (a caixa 2 do nome do
   sobreaviso da grade); e os itens do quadro da Operação Verão (o
   menu do título e o lápis de cada linha, escalas-painel-op-verao.js),
   com as caixas 2 da página Op. Verão (op-verao-caixa.js › noPainel).
   API: RosterWork.escalasPainelAoLadoCaixa
     fazer(cfg, acao, item): o item do menu da linha (o clique de novo
       no mesmo item fecha)
     fazerNoDia(acao, item): o item do Editar e dos títulos (o mesmo)
     fazerNoSobreaviso(cpf, item): o Mudar o horário do lápis dele (o mesmo)
     fazerNoFora(cpf, saida, acao, item): o item do lápis de quem está fora da escala (o mesmo da caixa do nome dele na
       grade)
     fazerNaOpVerao(acao, item, o): o item do quadro da Operação Verão (o = o dia e a linha, op-verao-caixa.js ›
       noPainel; o.fechou(modo), quando a caixa fecha). Devolve se abriu ao lado
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function ed() { return RW.escalasPainelEditar.sub; }
  function A() { return RW.escalasCelulaAcoes; }
  function AL() { return RW.escalasPainelAoLado; }

  /* a caixa mudou um rascunho que não é o do Dia: o da extra, o do sobreaviso, o dos afastamentos, o das trocas (os dias
     marcados no Cancelar a troca, que entram quando ela fecha) ou o das guarnições (o clique fora só fecha) */
  function mudou(a) {
    if (a.acao === 'extra') return !!RW.escalasCelulaExtra && RW.escalasCelulaExtra.mudou(a);
    if (a.acao === 'cancelar-troca') return !!a.trocaEscolhida;
    if (a.acao === 'sobreaviso') return RW.escalasPainelSobreaviso.naCaixa.mudou();
    if (a.acao === 'afastamento') return !!RW.afastamentosRascunho && RW.afastamentosRascunho.caixaMudou();
    return !!RW.escalasPainelCiclo && RW.escalasPainelCiclo.perguntaMudou();
  }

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
          /* o menu do horário do Editar em quais unidades fica: o Esc fecha só ele */
          esc: function () { return A().escDentro(c); },
          podeFechar: function (alvo) { return A().podeFechar(c, alvo); },
          mudou: function () { return mudou(c.a); }
        });
        if (!abriu) { fechada = true; A().fechar(c.a); return; }
        host = nova;
        item = botao;
      },
      /* o item já terminou: a caixa fecha */
      fecharSegunda: function () { if (host && AL().abertoEm(item)) AL().fechar(); },
      /* os níveis da caixa 2 (o menu do afastado no lugar da lista) */
      aprofundar: function (el, volta) { if (host) RW.caixaFlutuante.aprofundar(host, el, volta); },
      noNivel: function (el) { if (host) RW.caixaFlutuante.noNivel(host, el); },
      voltarNivel: function () { return !!host && RW.caixaFlutuante.voltarNivel(host); },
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

  /* o clique no item: o de novo no mesmo item fecha; outro item aberto ao lado fecha antes, guardando o que foi
     respondido, e o menu fica (escalas-painel-ao-lado.js › trocar). Devolve se o item abre */
  function comecar(item) {
    if (!A() || !ed().livre()) return false;
    if (AL().abertoEm(item)) { AL().fechar(); return false; }
    AL().trocar();
    return item.isConnected;
  }

  /* o contexto da ação, o mesmo da célula (a = { tipo, unidadeId, iso, ... }; cfg: a linha, no menu da linha) */
  function contexto(a, cfg) {
    var p = RW.escalasPainel.contexto() || {};
    var c = { a: a, dia: { unidadeId: a.unidadeId, iso: a.iso, unidadeNome: p.unidadeNome || '', unidadeCidade: p.unidadeCidade || '' } };
    a.noPainel = true;
    c.fecharTudo = function (modo) { fecharTudo(c, modo); };
    /* o que não cabe na caixa: a sub-tela do painel, já com ele (a caixa já fechou, guardando) */
    c.abrirPainel = function (cpf, opcoes) {
      var pedido = opcoes && opcoes.fazerAcao;
      if (pedido && cfg) RW.escalasPainelLinhaMenu.naSubtela(cfg, pedido.acao || pedido, pedido.trocaId || null);
    };
    a.caixa = caixaDe(c);
    return c;
  }

  function fazer(cfg, acao, item) {
    var api = ed(), m = cfg.militar || cfg.folga || {};
    if (!comecar(item)) return;
    A().fazer(acao, item, contexto({ tipo: 'nome', unidadeId: api.unidadeId(), iso: api.iso(), cpf: m.cpf, cfg: cfg }, cfg));
  }

  /* o item do menu Editar do painel e dos menus dos títulos da lista (os Adicionar, o Remanejar militar e as listas
     Afastados e Autorizações de viagem): a caixa 2 do pelotão da grade, ao lado do menu
     (escalas-celula-editar-acoes.js › fazerNoPelotao) */
  function fazerNoDia(acao, item) {
    var api = ed();
    if (!comecar(item)) return;
    A().fazerNoPelotao(acao, item, contexto({ tipo: 'pelotao', unidadeId: api.unidadeId(), iso: api.iso() }, null));
  }

  /* o Mudar o horário do lápis de quem está de sobreaviso (escalas-celula-sobreaviso-caixa.js) */
  function fazerNoSobreaviso(cpf, item) {
    var api = ed();
    if (!comecar(item)) return;
    RW.escalasCelulaSobreavisoCaixa.horario(item, contexto({ tipo: 'sobreaviso', unidadeId: api.unidadeId(), iso: api.iso(), cpf: cpf }, null));
  }

  /* o item do lápis de quem está fora da escala (a caixa Fora da escala da aba Funções; saida: a data da saída à mão): o
     mesmo da caixa do nome do Fora da escala da grade (escalas-celula-fora.js › fazer) */
  function fazerNoFora(cpf, saida, acao, item) {
    var api = ed();
    if (!comecar(item)) return;
    RW.escalasCelulaFora.fazer(acao, item, contexto({ tipo: 'nome', linha: 'fora-escala', unidadeId: api.unidadeId(), iso: api.iso(),
      cpf: cpf, saida: saida }, null));
  }

  /* o item do menu do título e do lápis do quadro da Operação Verão: a caixa 2 da página Op. Verão ao lado do menu; o
     clique fora guarda (com dois postos no mesmo horário no Mudar onde fica, ele espera), e o X e o Esc desistem */
  function fazerNaOpVerao(acao, item, o) {
    var K = RW.opVeraoCaixa;
    if (!K || !comecar(item)) return false;
    var host = null, de = null, fechada = false;
    K.noPainel(acao, item, {
      segunda: function (botao, el) {
        if (fechada) return;
        /* o mesmo item (o Horário personalizado do Mudar o horário): só o conteúdo muda */
        if (host && de === botao && AL().abertoEm(botao)) { RW.caixaFlutuante.trocarConteudo(host, el); return; }
        var nova = RW.caixaFlutuante.solta(el);
        if (!nova) return;
        var abriu = AL().abrir(botao, nova, {
          vivoProprio: true,
          alinhar: nova.querySelector('.caixa-flutuante-corpo'),
          aoFechar: function (modo) {
            fechada = true;
            host = null;
            K.terminouNoPainel(modo === 'desistir');
            if (o.fechou) o.fechou(modo);
          },
          esc: function () { return K.escDentro(); },
          podeFechar: function (alvo) { return K.podeFechar(alvo); },
          mudou: function () { return K.mudouNaCaixa(); }
        });
        if (!abriu) { fechada = true; K.terminouNoPainel(false); return; }
        host = nova;
        de = botao;
      },
      /* o item terminou (escolheu um nome ou um turno): a caixa e o menu fecham */
      fechar: function () {
        if (host && AL().abertoEm(de)) AL().fechar();
        if (RW.fecharDropdowns) RW.fecharDropdowns();
      },
      trocarPeca: function () {}
    }, o);
    return AL().abertoEm(item);
  }

  RW.escalasPainelAoLadoCaixa = { fazer: fazer, fazerNoDia: fazerNoDia, fazerNoSobreaviso: fazerNoSobreaviso, fazerNoFora: fazerNoFora,
    fazerNaOpVerao: fazerNaOpVerao };
})();
