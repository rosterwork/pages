/* ============================================================
   ESCALAS — o quadro da Operação Verão do painel do dia
   No grupo Operação Verão da aba Funções do painel do dia (depois do
   Instalações e viaturas; escalas-painel-editar.js › renderLista), o
   quadro do dia da companhia (ler_distribuicao_dia › op_verao: só na
   unidade marcada no Ajustes › Op. Verão › Onde aparece): os Oficiais
   de Praia e cada posto, na ordem da célula da grade (os postos na
   ordem dos Ajustes e o Sem posto por último), com o nome e o horário
   de cada um (em cada posto, os militares, depois os civis e por
   último os turnos extras: a ordem, que também serve à célula e à
   folha); no dia do período sem ninguém, "Ninguém neste dia.".
   Depois do Oficial de Praia, as funções especiais, como as da Escala
   (o nome da função à esquerda e quem está nela em cada horário): o
   Coordenador de Setor e o Condutor de Embarcação (op-verao-funcoes.js:
   no dia com mudança ainda não salva, a prévia, e o quadro se refaz
   quando ela chega), com o horário sem condutor em vermelho, o
   cadeado na linha de quem foi fixado como condutor (no horário em que
   ele foi fixado; fora dele, o sistema escolhe) e, no condutor de
   outra graduação que a pedida nos Ajustes, o nome da função em
   amarelo ou vermelho (o aviso dos Ajustes), com o porquê na dica. Para
   quem edita, cada pessoa delas tem o lápis do posto dela (o mesmo
   menu), e o horário sem condutor fica sem lápis.
   Para quem administra a companhia, na Escala, até 7 dias atrás, o
   quadro edita com as mesmas caixas da página Op. Verão
   (op-verao-caixa.js), ao lado do menu (escalas-painel-ao-lado-caixa.js
   › fazerNaOpVerao):
   - o nome do título (Editar a Operação Verão): Quem trabalha no dia,
     com o Guarda-vidas, o Guarda-vidas civis e o Guarda-vidas civis
     extras (ao lado, a lista com a caixa de marcar: marcar põe no dia e
     desmarcar tira, op-verao-quem-trabalha.js) e, sem Oficial de Praia
     no dia, depois do traço, o Adicionar Oficial de Praia;
   - o lápis do guarda-vidas: Mudar o horário e onde fica e Remover do
     dia;
   - o lápis do Oficial de Praia: Editar o Oficial de Praia (a lista com
     a caixa de marcar dos oficiais e do Sub.Ten., a mesma do Adicionar),
     Mudar o horário e Remover do dia.
   O que se escolhe vai ao rascunho da Operação Verão
   (op-verao-rascunho.js), que entra no rodapé largo da Escala (conta,
   desfaz, refaz, cancela e salva junto com o resto); a linha nova leva
   o "Novo" e a mudada, a barra. Com a caixa aberta ao lado, o quadro
   espera ela fechar para se refazer. Sem o Adicionar novo guarda-vidas civil
   (só na página Op. Verão: ele abre no lugar do painel do dia). Fora
   disso (quem não administra a companhia, o dia antigo, a Extrajornada
   e as páginas Sobreaviso e Estágios), só para ver.
   A conta das funções especiais (especiais) e as funções do dia lido
   (lidas) servem também à célula e à folha da página Op. Verão
   (op-verao-celula.js), que as mostra iguais.
   Não cria HTML (clona os moldes) nem escreve estilo.
   API: RosterWork.escalasPainelOpVerao.montar(destino, dados, ctx) -> o quadro, ou null fora do período;
   .especiais(linhas, funcoes) -> as funções especiais do dia; .lidas(op) -> as funções do dia lido;
   .ordem(linhas) -> os guarda-vidas na ordem deles
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var tela = null;             // o quadro na tela: { caixa, op, cia, iso, editavel, menu (o do título), nos (o que o desenho pôs), marca }
  var lidos = new WeakSet();   // os dias do painel já guardados na célula (op-verao-celula.js › guardarDia)
  var ocupado = false;         // uma caixa do quadro está aberta ao lado do menu: o quadro espera ela fechar para se refazer

  function C() { return RW.opVeraoCelula || null; }
  function F() { return C() ? RW.opVeraoFuncoes || null : null; }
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

  /* o que o quadro mostra, para saber se ele muda: as linhas e as funções do dia */
  function marcaDe(t) {
    var d = funcoesDoDia(t);
    return JSON.stringify([d.funcoes, d.sem].concat(linhasDe(t).map(function (l) {
      return [l.chave, l.id, l.oficial, l.posto_id, l.inicio, l.fim, l.condutor || null, l.condutor_inicio || null, l.condutor_fim || null];
    })));
  }

  /* a ordem dos guarda-vidas: primeiro os militares, depois os guarda-vidas civis e, por último, os turnos extras; em
     cada parte, pelo horário e, no mesmo horário, o militar mais antigo primeiro (a antiguidade da graduação, que o banco
     manda) e o civil pelo nome. Em cada posto da célula, da folha e do painel do dia (op-verao-celula.js › postosDoDia;
     sem a célula, na Extrajornada, aqui) e na lista toda do grupo da Escala (op-verao-celula.js › naEscala) */
  function ordem(lista) {
    function parte(l) { return l.extra ? 2 : l.civil_id ? 1 : 0; }
    function antiga(l) { return l.antiguidade == null ? 99 : l.antiguidade; }
    return lista.slice().sort(function (a, b) {
      return parte(a) - parte(b) || (a.inicio < b.inicio ? -1 : a.inicio > b.inicio ? 1 : 0)
        || antiga(a) - antiga(b) || String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR');
    });
  }

  /* os grupos, na ordem da célula da grade: os Oficiais de Praia, os postos na ordem dos Ajustes (um posto que saiu dos
     Ajustes, depois) e o Sem posto, cada um na ordem dos guarda-vidas (ordem; op-verao-celula.js › postosDoDia); sem a
     célula, na Extrajornada, os postos na ordem do banco, que é a mesma */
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
    lista.forEach(function (g) { if (!g.oficial) g.linhas = ordem(g.linhas); });
    return lista;
  }

  /* ---------- o desenho ---------- */

  function desenhar(t) {
    t.nos.forEach(function (n) { n.remove(); });
    t.nos = [];
    var linhas = linhasDe(t), gravadas = C() ? C().gravadas(t.cia, t.iso) : linhas;
    t.marca = marcaDe(t);
    var gs = grupos(t.op, linhas);
    gs.forEach(function (g) {
      var grupo = ed().lista.novoGrupo([g.nome], null);
      if (!grupo) return;
      g.linhas.forEach(function (l) {
        var el = linhaDe(t, l, gravadas, !!g.oficial);
        if (el) grupo.linhas.appendChild(el);
      });
      t.nos.push(grupo.el);
    });
    /* as funções especiais logo depois do Oficial de Praia (sem ele, no alto) */
    var aqui = gs.length && gs[0].oficial ? 1 : 0;
    especiais(linhas, funcoesDoDia(t)).map(function (f) { return grupoEspecial(t, f); }).filter(Boolean).reverse().forEach(function (el) { t.nos.splice(aqui, 0, el); });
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

  /* ---------- as funções especiais ---------- */

  /* as funções do dia lido op (a leitura do dia ou a da folha da página Op. Verão): { funcoes: { chave: [...] }, sem } */
  function lidas(op) {
    var funcoes = {};
    (op.linhas || []).forEach(function (l) { if (l.funcoes) funcoes[l.chave || l.id] = l.funcoes; });
    return { funcoes: funcoes, sem: op.sem_condutor || [] };
  }

  /* as funções do dia: { funcoes: { chave: [...] }, sem } (op-verao-funcoes.js › doDia; sem a célula, na Extrajornada,
     as do dia lido) */
  function funcoesDoDia(t) {
    var d = F() ? F().doDia(t.cia, t.iso) : null;
    return d || lidas(t.op);
  }

  /* as funções especiais do dia, como as da Escala (escalas-painel-editar.js › linhasExibida): o Coordenador de Setor e o
     Condutor de Embarcação, cada um com quem está nele em cada horário (o pedaço do dia da função, não o lançamento
     inteiro) e, no Condutor, os horários sem ninguém. A função sem ninguém o dia todo não aparece. O nível do nome: o
     vermelho do horário sem condutor; senão, o aviso do condutor de outra graduação (1 amarelo, 2 vermelho). A mesma conta
     serve à célula e à folha da página Op. Verão (op-verao-celula.js). linhas: as do dia; d: as funções do dia.
     [{ chave ('coordenador' ou 'condutor'), nome, itens: [{ l, hi, hf } ou { sem: true, hi, hf }], nivel, dica }] */
  function especiais(linhas, d) {
    var M = RW.mensagens.opVerao;
    return ['coordenador', 'condutor'].map(function (chave) {
      var itens = [], aviso = 0;
      linhas.forEach(function (l) {
        if (l.oficial) return;
        (d.funcoes[l.chave || l.id] || []).forEach(function (f) {
          if (f.funcao !== chave) return;
          itens.push({ l: l, hi: f.inicio, hf: f.fim });
          aviso = Math.max(aviso, f.aviso || 0);
        });
      });
      var sem = chave === 'condutor' ? d.sem : [];
      sem.forEach(function (h) { itens.push({ sem: true, hi: h.inicio, hf: h.fim }); });
      itens.sort(function (a, b) { return a.hi < b.hi ? -1 : a.hi > b.hi ? 1 : 0; });
      return { chave: chave, nome: M.funcoes[chave], itens: itens, nivel: sem.length ? 'erro' : aviso === 2 ? 'erro' : aviso === 1 ? 'alerta' : null,
        dica: !sem.length && aviso ? M.condutorOutroGrau : '' };
    }).filter(function (f) { return f.itens.length; });
  }

  /* uma função especial no quadro: o nome dela à esquerda (no nível dela, com o porquê na dica) e, à direita, cada pessoa
     com o horário dela na função (o cadeado no fixado como condutor), ou o "Sem condutor de embarcação" em vermelho; para
     quem edita, o lápis da pessoa, o mesmo do posto dela (o "Sem condutor de embarcação" fica sem lápis) */
  function grupoEspecial(t, f) {
    var P = ed().lista, grupo = P.novoGrupo([f.nome], f.nivel);
    if (!grupo) return null;
    if (f.dica) grupo.el.querySelector('.escala-edicao-funcao').setAttribute('data-dica', f.dica);
    f.itens.forEach(function (x) {
      var linha;
      if (x.sem) {
        linha = P.novaLinha();
        var vazio = RW.tpl('tpl-escala-edicao-vazio-leitura'), h = RW.escalasPainel.pecas.hora({ hi: x.hi, hf: x.hf });
        if (!linha || !vazio) return;
        var pessoa = linha.querySelector('.escala-edicao-pessoa');
        pessoa.textContent = '';
        vazio.textContent = RW.mensagens.opVerao.semCondutor;
        pessoa.appendChild(vazio);
        if (h) linha.querySelector('.escala-distribuicao-horas').appendChild(h);
      } else {
        /* o cadeado no fixado como condutor: no horário dele (sem horário, o dia todo); fora dele, o sistema escolheu */
        var fixado = f.nome === RW.mensagens.opVerao.funcoes.condutor && x.l.condutor === 'fixar'
          && (!x.l.condutor_inicio || (x.hi < x.l.condutor_fim && x.l.condutor_inicio < x.hf));
        linha = P.linhaMilitar({ cpf: x.l.cpf || null, grad: x.l.grad, nome: x.l.nome, nome_completo: x.l.nome_completo,
          origem: 'op-verao', periodos: [{ hi: x.hi, hf: x.hf }], fixado: fixado, fixado_por: fixado ? x.l.condutor_por || null : null }, {});
        if (linha && t.editavel) lapis(t, linha, x.l, false);
      }
      if (linha) grupo.linhas.appendChild(linha);
    });
    return grupo.linhas.children.length ? grupo.el : null;
  }

  /* uma pessoa do quadro: o nome e o horário (a linha nova com o "Novo"; a de posto ou horário mudado, com a barra; quem
     está em mais de um posto ao mesmo tempo, em amarelo, com os postos e as horas na dica, em cima do que o clique faz) e,
     para quem edita, o lápis */
  function linhaDe(t, l, gravadas, oficial) {
    var g = l.id ? gravadas.filter(function (x) { return x.id === l.id; })[0] : null;
    var mudou = !!g && (g.inicio !== l.inicio || g.fim !== l.fim || (g.posto_id || null) !== (l.posto_id || null)
      || (g.condutor || null) !== (l.condutor || null) || (g.condutor_inicio || null) !== (l.condutor_inicio || null)
      || (g.condutor_fim || null) !== (l.condutor_fim || null));
    var el = ed().lista.linhaMilitar({ cpf: l.cpf || null, grad: l.grad, nome: l.nome, nome_completo: l.nome_completo,
      origem: 'op-verao', periodos: [{ hi: l.inicio, hf: l.fim }] }, { novo: !g, alterada: mudou });
    var varios = el && !oficial && C() ? C().variosDaLinha(linhasDe(t), l, t.op) : [];
    if (varios.length) {
      var antes = el.getAttribute('data-dica');
      el.classList.add('escala-edicao-linha--alerta');
      el.setAttribute('data-dica', (antes ? antes + '\n' : '') + varios.join('\n'));
    }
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

  /* o nome do título (Editar a Operação Verão): Quem trabalha no dia, com o Guarda-vidas e o Guarda-vidas civis (os
     itens da caixa do dia da página Op. Verão), e, sem Oficial de Praia no dia, depois do traço, o Adicionar Oficial de
     Praia; cada item abre ao lado do menu */
  function menuDoTitulo(t, linhas) {
    var menu = t.menu, dia = RW.tpl('tpl-op-verao-caixa-dia');
    if (!dia || !K()) return;
    menu.textContent = '';
    menu.appendChild(dia.querySelector('.dropdown-titulo'));
    Array.prototype.slice.call(dia.querySelectorAll('.op-verao-caixa-itens [data-acao]')).forEach(function (b) {
      b.addEventListener('click', function () { abrir(b.getAttribute('data-acao'), b); });
      menu.appendChild(b);
    });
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

  /* a prévia das funções do dia chegou (op-verao-funcoes.js) */
  window.addEventListener('rosterwork_op_verao_funcoes', function (e) {
    if (tela && e.detail.cia === tela.cia && e.detail.iso === tela.iso) refazer();
  });

  RW.escalasPainelOpVerao = { montar: montar, especiais: especiais, lidas: lidas, ordem: ordem };
})();
