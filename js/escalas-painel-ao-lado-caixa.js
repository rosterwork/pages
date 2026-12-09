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
   as listas do dia e o Trazer de outra unidade do menu Editar do painel
   e as listas dos menus dos títulos (o Sobreaviso, a Extrajornada e os
   Estagiários), ao lado do menu; e o Mudar o horário do lápis do
   Sobreaviso (a caixa 2 do nome do sobreaviso da grade). E os botões da
   lista Editar os militares do dia (escalas-painel-militares-dia.js):
   a caixa abre embaixo do botão, com o título na linha do X.
   API: RosterWork.escalasPainelAoLadoCaixa
     fazer(cfg, acao, item): o item do menu da linha (o clique de novo
       no mesmo item fecha)
     fazerNoDia(acao, item): o item do Editar e dos títulos (o mesmo)
     fazerNoSobreaviso(cpf, item): o Mudar o horário do lápis dele (o mesmo)
     naLista(botao, o, fazer): o botão da lista dos militares do dia. o
       = { militar ({ cpf, grad, nome, periodos }; sem ele, o botão é
       do dia), titulo (o da caixa, quando o conteúdo não traz o dele),
       depois (a peça da linha: no celular, a caixa entra depois dela),
       aoFechar(modo) }; fazer(c): o que o botão faz, no contexto c
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function ed() { return RW.escalasPainelEditar.sub; }
  function A() { return RW.escalasCelulaAcoes; }
  function AL() { return RW.escalasPainelAoLado; }

  /* a caixa mudou um rascunho que não é o do Dia: o da extra, o do sobreaviso, o dos afastamentos ou o das guarnições (o
     clique fora só fecha) */
  function mudou(a) {
    if (a.acao === 'extra') return !!RW.escalasCelulaExtra && RW.escalasCelulaExtra.mudou(a);
    if (a.acao === 'sobreaviso') return RW.escalasPainelSobreaviso.naCaixa.mudou();
    if (a.acao === 'afastamento') return !!RW.afastamentosRascunho && RW.afastamentosRascunho.caixaMudou();
    return !!RW.escalasPainelCiclo && RW.escalasPainelCiclo.perguntaMudou();
  }

  /* na lista dos militares do dia, o título da caixa (c.lista.titulo) no lugar do que o conteúdo tem; ele sobe para a linha
     do X */
  function titular(c, el) {
    if (!c.lista || !c.lista.titulo) return;
    var antes = el.querySelector('.caixa-flutuante-cabecalho'), titulo = RW.tpl('tpl-escala-militares-titulo');
    if (antes) antes.remove();
    el.classList.remove('caixa-flutuante-com-titulo');
    titulo.textContent = c.lista.titulo;
    el.insertBefore(titulo, el.firstChild);
  }

  /* o que a grade usa da caixa dela, no menu ao lado do painel. c = o contexto da ação (o mesmo da célula) */
  function caixaDe(c) {
    var host = null, item = null, fechada = false;
    return {
      segunda: function (botao, el) {
        if (fechada) return;
        titular(c, el);
        /* o mesmo item: só o conteúdo muda */
        if (host && item === botao && AL().abertoEm(botao)) { RW.caixaFlutuante.trocarConteudo(host, el); return; }
        var nova = RW.caixaFlutuante.solta(el);
        if (!nova) return;
        if (c.lista) nova.classList.add('escala-militares-caixa');
        var abriu = AL().abrir(botao, nova, {
          vivoProprio: true,
          embaixo: !!c.lista,
          depois: c.lista && c.lista.depois,
          alinhar: nova.querySelector('.caixa-flutuante-corpo'),
          /* o item termina: o concluído fica, o que está pela metade sai; 'desistir' (o X e o Esc), sai o que ele fez */
          aoFechar: function (modo) {
            fechada = true;
            host = null;
            A().fechar(c.a, modo);
            if (c.lista && c.lista.aoFechar) c.lista.aoFechar(modo);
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
    /* o que não cabe na caixa: a sub-tela do painel, já com ele (a caixa já fechou, guardando), ou a aba Extrajornada */
    c.abrirPainel = function (cpf, opcoes) {
      var pedido = opcoes && opcoes.fazerAcao;
      if (pedido && cfg) RW.escalasPainelLinhaMenu.naSubtela(cfg, pedido.acao || pedido, pedido.trocaId || null);
      else if (opcoes && opcoes.secao === 'extra') RW.escalasPainel.abrirAba('extra');
    };
    a.caixa = caixaDe(c);
    return c;
  }

  function fazer(cfg, acao, item) {
    var api = ed(), m = cfg.militar || cfg.folga || {};
    if (!comecar(item)) return;
    A().fazer(acao, item, contexto({ tipo: 'nome', unidadeId: api.unidadeId(), iso: api.iso(), cpf: m.cpf, cfg: cfg }, cfg));
  }

  /* o item do menu Editar do painel e dos menus dos títulos da lista (as listas do dia e o Trazer de outra unidade): a caixa
     2 do pelotão da grade, ao lado do menu (escalas-celula-editar-acoes.js › fazerNoPelotao) */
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

  /* um botão da lista dos militares do dia (o de novo no mesmo botão fecha) */
  function naLista(botao, o, fazer) {
    var api = ed(), m = o.militar || null;
    if (!comecar(botao)) return;
    var cfg = m ? { tipo: 'militar', militar: m, periodos: m.periodos || [] } : null;
    var c = contexto({ tipo: m ? 'nome' : 'pelotao', unidadeId: api.unidadeId(), iso: api.iso(), cpf: m ? m.cpf : null, cfg: cfg }, cfg);
    c.lista = o;
    fazer(c);
  }

  RW.escalasPainelAoLadoCaixa = { fazer: fazer, fazerNoDia: fazerNoDia, fazerNoSobreaviso: fazerNoSobreaviso, naLista: naLista };
})();
