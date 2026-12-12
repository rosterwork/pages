/* ============================================================
   ESCALAS — o quadro da Operação Verão do painel do dia
   No grupo Operação Verão da aba Funções do painel do dia (depois do
   Instalações e viaturas; escalas-painel-editar.js › renderLista), o
   quadro do dia da companhia (ler_distribuicao_dia › op_verao: só na
   unidade marcada no Ajustes › Op. Verão › Onde aparece): os Oficiais
   de Praia e cada posto, na ordem da célula da grade (os postos na
   ordem dos Ajustes e o Sem posto por último), com o nome e o horário
   de cada um; no dia do período sem ninguém, "Ninguém neste dia.".
   Para quem administra a companhia, na Escala, até 7 dias atrás, o
   quadro edita com as mesmas caixas da página Op. Verão
   (op-verao-caixa.js), ao lado do menu (escalas-painel-ao-lado-caixa.js
   › fazerNaOpVerao):
   - o nome do título (Editar a Operação Verão): o Adicionar no dia,
     com os turnos dos Ajustes e o Horário personalizado (o campo de
     quem trabalha ao lado) e, sem Oficial de Praia no dia, depois do
     traço, o Adicionar Oficial de Praia;
   - o lápis do guarda-vidas: Mudar onde fica, Mudar o horário e
     Remover do dia;
   - o lápis do Oficial de Praia: Editar o Oficial de Praia (a lista do
     dia), Mudar o horário e Remover do dia.
   O que se escolhe vai ao rascunho da Operação Verão
   (op-verao-rascunho.js), que entra no rodapé largo da Escala (conta,
   desfaz, refaz, cancela e salva junto com o resto); a linha nova leva
   o "Novo" e a mudada, a barra. Com a caixa aberta ao lado, o quadro
   espera ela fechar para se refazer. Sem o Adicionar guarda-vidas civil
   (só na página Op. Verão: ele abre no lugar do painel do dia). Fora
   disso (quem não administra a companhia, o dia antigo, a Extrajornada
   e as páginas Sobreaviso e Estágios), só para ver.
   Não cria HTML (clona os moldes) nem escreve estilo.
   API: RosterWork.escalasPainelOpVerao.montar(destino, dados, ctx) -> o quadro, ou null fora do período
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var tela = null;             // o quadro na tela: { caixa, op, cia, iso, editavel, menu (o do título), nos (o que o desenho pôs), marca }
  var lidos = new WeakSet();   // os dias do painel já guardados na célula (op-verao-celula.js › guardarDia)
  var ocupado = false;         // uma caixa do quadro está aberta ao lado do menu: o quadro espera ela fechar para se refazer

  function C() { return RW.opVeraoCelula || null; }
  function R() { return RW.opVeraoRascunho || null; }
  function K() { return RW.opVeraoCaixa || null; }
  function ed() { return RW.escalasPainelEditar.sub; }
  function msg() { return RW.mensagens.escala; }
  function nomeDa(l) { return ((l.grad || '') + ' ' + (l.nome || '')).trim(); }

  /* o quadro edita na Escala (não na Extrajornada, nem nas páginas Sobreaviso e Estágios), para quem administra a
     companhia, até 7 dias atrás (o mesmo limite da página Op. Verão) */
  function edita(op, ctx) {
    return !!ctx.admin && !ctx.comparar && !!C() && !!K() && !!R() && R().naEscala() && !!RW.escalasPainelAoLadoCaixa
      && !(RW.paginaFiltrada && RW.paginaFiltrada()) && C().pode(op.companhia_id) && ctx.iso >= C().limite();
  }

  /* ---------- as linhas ---------- */

  /* as linhas do dia: as de agora, com o rascunho da Operação Verão (sem a célula, na Extrajornada, as lidas) */
  function linhasDe(t) { return C() ? C().linhasDoDia(t.cia, t.iso) : (t.op.linhas || []); }

  /* o que o quadro mostra, para saber se ele muda */
  function marcaDe(t) {
    return JSON.stringify(linhasDe(t).map(function (l) { return [l.chave, l.id, l.oficial, l.posto_id, l.inicio, l.fim]; }));
  }

  /* os grupos, na ordem da célula da grade: os Oficiais de Praia, os postos na ordem dos Ajustes (um posto que saiu dos
     Ajustes, depois) e o Sem posto, cada um na ordem do horário (op-verao-celula.js › postosDoDia); sem a célula, na
     Extrajornada, na ordem do banco, que é a mesma */
  function grupos(op, linhas) {
    var oficiais = linhas.filter(function (l) { return l.oficial; });
    var lista = oficiais.length ? [{ nome: RW.mensagens.opVerao.oficialDica, linhas: oficiais, oficial: true }] : [];
    if (C()) return lista.concat(C().postosDoDia(op, linhas));
    var de = {}, semPosto = linhas.filter(function (l) { return !l.oficial && !l.posto_id; }).length;
    linhas.forEach(function (l) {
      if (l.oficial) return;
      var nome = l.posto_id ? (l.posto_nome || '') : msg().semPosto(semPosto);
      if (!de[nome]) { de[nome] = { nome: nome, linhas: [] }; lista.push(de[nome]); }
      de[nome].linhas.push(l);
    });
    return lista;
  }

  /* ---------- o desenho ---------- */

  function desenhar(t) {
    t.nos.forEach(function (n) { n.remove(); });
    t.nos = [];
    var linhas = linhasDe(t), gravadas = C() ? C().gravadas(t.cia, t.iso) : linhas;
    t.marca = marcaDe(t);
    grupos(t.op, linhas).forEach(function (g) {
      var grupo = ed().lista.novoGrupo([g.nome], null);
      if (!grupo) return;
      g.linhas.forEach(function (l) {
        var el = linhaDe(t, l, gravadas, !!g.oficial);
        if (el) grupo.linhas.appendChild(el);
      });
      t.nos.push(grupo.el);
    });
    /* o dia do período sem ninguém */
    if (!t.nos.length) {
      var vazio = RW.tpl('tpl-escala-op-verao-vazio');
      if (vazio) t.nos.push(vazio);
    }
    t.nos.forEach(function (n) { t.caixa.appendChild(n); });
    if (t.menu) menuDoTitulo(t, linhas);
  }

  /* o quadro se refaz quando o que ele mostra mudou (e nenhuma caixa dele está aberta ao lado) */
  function refazer() {
    if (!ocupado && tela && tela.caixa.isConnected && marcaDe(tela) !== tela.marca) desenhar(tela);
  }

  /* uma pessoa do quadro: o nome e o horário (a linha nova com o "Novo"; a de posto ou horário mudado, com a barra) e,
     para quem edita, o lápis */
  function linhaDe(t, l, gravadas, oficial) {
    var g = l.id ? gravadas.filter(function (x) { return x.id === l.id; })[0] : null;
    var mudou = !!g && (g.inicio !== l.inicio || g.fim !== l.fim || (g.posto_id || null) !== (l.posto_id || null));
    var el = ed().lista.linhaMilitar({ cpf: l.cpf || null, grad: l.grad, nome: l.nome, nome_completo: l.nome_completo,
      origem: 'op-verao', periodos: [{ hi: l.inicio, hf: l.fim }] }, { novo: !g, alterada: mudou });
    if (el && t.editavel) lapis(t, el, l, oficial);
    return el;
  }

  /* o item que abre ao lado do menu: a setinha */
  function aoLado(b) {
    b.classList.add('dropdown-item--ao-lado');
    b.setAttribute('aria-haspopup', 'true');
    b.setAttribute('aria-expanded', 'false');
  }

  /* o lápis: o menu com o nome no alto e os itens da caixa do nome da página Op. Verão (os do guarda-vidas ou os do
     Oficial de Praia); a dica do que o clique faz no lápis e no nome, a mesma das linhas do Dia */
  function lapis(t, el, l, oficial) {
    var dd = RW.tpl('tpl-escala-op-verao-opcoes'), itens = RW.tpl(oficial ? 'tpl-op-verao-caixa-oficial' : 'tpl-op-verao-caixa-nome');
    if (!dd || !itens) return;
    var nome = nomeDa(l), menu = dd.querySelector('.dropdown-menu');
    dd.querySelector('.dropdown-cabecalho-nome').textContent = nome;
    Array.prototype.slice.call(itens.querySelectorAll('[data-acao]')).forEach(function (b) {
      var acao = b.getAttribute('data-acao');
      if (b.querySelector('.escala-edicao-opcoes-seta')) aoLado(b);
      b.addEventListener('click', function () {
        if (acao === 'remover') remover(t, l.chave);
        else abrir(acao, b, { chave: l.chave, menu: oficial ? menu : null });
      });
      menu.appendChild(b);
    });
    el.querySelector('.escala-edicao-acoes').appendChild(dd);
    menuNaLinha(el, dd);
    var dica = msg().linha.editar(nome), botao = dd.querySelector('.escala-edicao-lapis');
    botao.setAttribute('aria-label', dica);
    if (RW.escalasPainelLinhaMenu) RW.escalasPainelLinhaMenu.dica(el, botao, dica);
  }

  /* a linha toda abre o menu dela, como a do Dia (o cinza da .escala-edicao-linha--menu); o clique não segue para o
     document, que fecharia o menu em seguida. O clique no menu, não: pelo caminho de quando ele aconteceu */
  function menuNaLinha(el, dd) {
    el.classList.add('escala-edicao-linha--menu');
    el.addEventListener('click', function (ev) {
      if (ev.composedPath().some(function (n) { return n.classList && n.classList.contains('dropdown'); })) return;
      ev.stopPropagation();
      if (RW.abrirDropdown) RW.abrirDropdown(dd);
    });
  }

  /* o nome do título (Editar a Operação Verão): o Adicionar no dia, com os turnos dos Ajustes e o Horário personalizado,
     e, sem Oficial de Praia no dia, depois do traço, o Adicionar Oficial de Praia; cada item abre ao lado do menu */
  function menuDoTitulo(t, linhas) {
    var menu = t.menu, dia = RW.tpl('tpl-op-verao-caixa-dia');
    if (!dia || !K()) return;
    menu.textContent = '';
    menu.appendChild(dia.querySelector('.dropdown-titulo'));
    K().turnos(menu, t.op, function (turno, b) { abrir('turno', b, { turno: turno }); }, function (b) { abrir('personalizado', b); });
    if (!linhas.some(function (l) { return l.oficial; })) {
      var traco = RW.tpl('tpl-escala-funcoes-grupo'), oficial = RW.tpl('tpl-op-verao-caixa-titulo');
      if (traco) { traco.querySelector('.escala-funcoes-grupo-titulo').classList.add('oculto'); menu.appendChild(traco); }
      Array.prototype.slice.call(oficial ? oficial.querySelectorAll('[data-acao]') : []).forEach(function (b) {
        b.addEventListener('click', function () { abrir(b.getAttribute('data-acao'), b); });
        menu.appendChild(b);
      });
    }
    Array.prototype.forEach.call(menu.querySelectorAll('.dropdown-item'), aoLado);
  }

  /* ---------- as ações ---------- */

  /* o item que abre ao lado do menu: a caixa 2 da página Op. Verão (op-verao-caixa.js › noPainel). O dia do painel fica
     como o da mudança (o rodapé largo, com o painel fechado) */
  function abrir(acao, item, extra) {
    var t = tela;
    if (!t || !RW.escalasPainelAoLadoCaixa) return;
    R().marcarOnde(RW.escalasPainel.contexto());
    var o = Object.assign({ cia: t.cia, iso: t.iso, s: t.op, fechou: fechou }, extra || {});
    ocupado = RW.escalasPainelAoLadoCaixa.fazerNaOpVerao(acao, item, o);
  }

  /* a caixa ao lado fechou: o quadro se refaz, se mudou (na troca por outro item do mesmo menu, 'guardar', só depois de
     ver se o outro abriu: aberto, ele espera esse fechar) */
  function fechou(modo) {
    ocupado = false;
    if (modo === 'guardar') Promise.resolve().then(refazer);
    else refazer();
  }

  /* o Remover do dia: sai na hora (o Desfazer volta) */
  function remover(t, chave) {
    if (!ed().livre()) return;
    R().marcarOnde(RW.escalasPainel.contexto());
    K().removerNoPainel({ cia: t.cia, iso: t.iso, chave: chave });
  }

  /* ---------- o quadro ---------- */

  /* o quadro no grupo Operação Verão (escalas-painel-editar.js › renderLista); o dia lido fica com a célula da grade, que
     guarda o rascunho dele. Devolve o quadro, ou null fora do período */
  function montar(destino, dados, ctx) {
    tela = null;
    var op = dados && dados.op_verao;
    if (!op || !destino || ctx.comparar) return null;
    if (C() && !lidos.has(op)) { lidos.add(op); C().guardarDia(ctx.unidadeId, ctx.iso, op); }
    var caixa = RW.painel.criarCaixa(msg().blocoOpVerao);
    if (!caixa) return null;
    var t = { caixa: caixa, op: op, cia: String(op.companhia_id), iso: ctx.iso, editavel: edita(op, ctx), menu: null, nos: [], marca: '' };
    var P = RW.escalasPainel && RW.escalasPainel.pecas;
    if (t.editavel && P) t.menu = P.menuNoTitulo(caixa, null, msg().titulo.opVerao);
    if (!RW.escalasPainelAoLado || !RW.escalasPainelAoLado.aberto()) ocupado = false;
    tela = t;
    destino.appendChild(caixa);
    desenhar(t);
    return caixa;
  }

  /* o rascunho da Operação Verão mudou (uma escolha, o Desfazer, o Refazer, o Cancelar, o Salvar): o quadro se refaz, se
     mudou; com a caixa aberta ao lado, quando ela fechar */
  window.addEventListener('rosterwork_escala_rascunho', function (e) {
    if (!e.detail || e.detail.parte !== 'op-verao') return;
    refazer();
  });

  RW.escalasPainelOpVerao = { montar: montar };
})();
