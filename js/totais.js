/* ============================================================
   TOTAIS — a página (só administrador)
   (RosterWork.paginas.totais)
   Os números de cada militar das unidades escolhidas que são da área
   do administrador (a árvore de unidades): o Total e os 12 meses de
   uma conta, a do Mostrar (totais-grade.js); as contas em
   totais-contas.js. No celular, a grade rola para o lado dentro da
   página: abre e volta, na troca do ano, com o mês de hoje à vista (em
   outro ano, dezembro), e a largura que se vê (--totais-visivel) deixa
   a trilha e o título do bloco parados. O Mostrar e a ordem pelo Total ficam
   guardados na sessão. Na barra, o ano (o seletor da Afastamentos,
   afastamentos-periodo.js), o Mostrar, os Filtros (Graus, os de
   Usuários), a busca e, depois do traço, a Ordem (a busca e a ordem
   vêm do usuarios-exibir.js; escolher uma desfaz a ordem pelo Total)
   e o Imprimir (totais-impressao.js). O clique no título do Total
   ordena por ele: o primeiro põe quem tem mais primeiro, o seguinte
   quem tem menos. O clique no militar abre o painel dele
   (totais-painel.js). O ano é lido uma vez (totais_ano_listar) e
   guardado enquanto a página está aberta. Quem não administra vê só
   a frase.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var metrica = 'horas';        // a conta do Mostrar
  var ordem = null;             // a ordem pelo Total: { sentido ('baixo' | 'cima') } ou null (a da Ordem)
  var ano = anoAtual();
  var dados = {};               // ano -> { cpf -> [12 linhas, uma por mês; a que falta, fora da área] }
  var cargas = {};              // ano -> a promessa da leitura em curso
  var falhou = {};              // ano -> true (a leitura falhou: a tela mostra o aviso)
  var visita = 0;               // cada abertura da página: a resposta de uma visita antiga é ignorada
  var filtros = null;
  var seletorAno = null;
  var arvore = null;
  var elContagem = null;
  var mostrar = null;           // o campo do Mostrar
  var contagem = 0;
  var termoBusca = '';
  var modoBusca = 'marcar';
  var aberto = { cpf: null, peca: null };   // o militar do painel aberto e a peça dele na grade (o realce)
  var siglas = {};              // cpf -> a sigla da unidade (ao lado do nome, no painel)
  var unidadesNaTela = [];      // as unidades do último desenho (as marcadas no começo do Imprimir)
  var passadaNaTela = [];
  var paginaEl = null;
  var rolarAoMes = false;       // no celular: na abertura e na troca do ano, a grade rola até o mês de hoje

  function M() { return RW.mensagens.totais; }
  function C() { return RW.totaisContas; }
  function TG() { return RW.totaisGrade; }
  function X() { return RW.usuariosExibir; }
  function anoAtual() { return new Date().getFullYear(); }
  function celular() { return !!(RW.celular && RW.celular()); }
  function naTela() { return !!arvore && document.contains(arvore); }
  function atualizar() { if (RW.arvoreUnidades && naTela()) RW.arvoreUnidades.atualizar(); }

  /* ---------- as escolhas, guardadas na sessão (rosterwork_preferencias.totais; some no login) ---------- */

  function lerPrefs() {
    try { return JSON.parse(sessionStorage.getItem('rosterwork_preferencias')) || {}; } catch (e) { return {}; }
  }
  function lerEscolha() {
    var e = lerPrefs().totais || {};
    metrica = C().MOSTRAR.indexOf(e.metrica) >= 0 ? e.metrica : 'horas';
    ordem = e.ordem && (e.ordem.sentido === 'baixo' || e.ordem.sentido === 'cima') ? { sentido: e.ordem.sentido } : null;
  }
  function guardarEscolha() {
    var p = lerPrefs();
    p.totais = { metrica: metrica, ordem: ordem };
    try { sessionStorage.setItem('rosterwork_preferencias', JSON.stringify(p)); } catch (_e) {}
  }

  /* ---------- o que aparece ---------- */

  /* as 12 linhas do militar no ano (as que faltam, vazias) */
  function linhas(pessoa, a) {
    var mapa = dados[a == null ? ano : a];
    var doMilitar = (mapa && mapa[String(pessoa.usuario_id)]) || [];
    var lista = [];
    for (var m = 0; m < 12; m++) lista.push(doMilitar[m]);
    return lista;
  }
  function lendo() { return !dados[ano] && !falhou[ano]; }

  /* a busca: 'marcar' · 'casa' · 'esconder' · '' (como na Afastamentos) */
  function busca(pessoa) {
    if (!termoBusca) return '';
    if (X().casaBusca(pessoa, termoBusca)) return modoBusca === 'marcar' ? 'marcar' : 'casa';
    return modoBusca === 'filtrar' ? 'esconder' : '';
  }
  function passa(pessoa) {
    if (busca(pessoa) === 'esconder') return false;
    return !filtros || filtros.passa('graus', pessoa.grau_nome);
  }

  /* a ordem da tela: a da Ordem (antiguidade ou alfabética) e, por cima, a do Total (quem não tem número vai para o
     fim; o empate fica na ordem de baixo) */
  function ordenar(pessoas) {
    var base = X().ordenar(pessoas);
    if (!ordem || lendo()) return base;
    var lista = base.map(function (p, i) { return { p: p, i: i, v: C().ordem(metrica, C().somar(linhas(p))) }; });
    lista.sort(function (a, b) {
      if (a.v == null && b.v == null) return a.i - b.i;
      if (a.v == null) return 1;
      if (b.v == null) return -1;
      if (a.v !== b.v) return ordem.sentido === 'baixo' ? b.v - a.v : a.v - b.v;
      return a.i - b.i;
    });
    return lista.map(function (x) { return x.p; });
  }

  /* o clique no título do Total: a primeira vez, quem tem mais primeiro; de novo, troca o sentido */
  function aoOrdenar() {
    ordem = { sentido: ordem && ordem.sentido === 'baixo' ? 'cima' : 'baixo' };
    guardarEscolha();
    atualizar();
  }

  /* ---------- o painel do militar e o realce da peça dele ---------- */

  function limparSelecao() {
    if (aberto.peca) aberto.peca.classList.remove('linha-militar--selecionada');
    aberto = { cpf: null, peca: null };
  }
  function marcar(el, pessoa) {
    if (aberto.cpf === null || String(pessoa.usuario_id) !== aberto.cpf) return;
    el.classList.add('linha-militar--selecionada');
    aberto.peca = el;
  }
  function pecaNaTela() {
    return !aberto.peca || (aberto.peca.isConnected && aberto.peca.getClientRects().length > 0);
  }
  /* abre o painel no mês de hoje (em outro ano, dezembro; o anterior fecha antes e tira o realce dele) e marca a peça
     clicada */
  function abrirPainel(el, pessoa) {
    RW.totaisPainel.abrir(pessoa, {
      ano: ano, mes: ano === anoAtual() ? new Date().getMonth() : 11,
      sigla: siglas[String(pessoa.usuario_id)] || '', lerAno: lerAno, aoFechar: limparSelecao
    });
    limparSelecao();
    aberto = { cpf: String(pessoa.usuario_id), peca: el || null };
    if (aberto.peca) aberto.peca.classList.add('linha-militar--selecionada');
    if (RW.painel) RW.painel.acompanharTela(pecaNaTela);
  }

  /* o que as grades usam daqui */
  function contexto() {
    return {
      ano: ano, metrica: metrica, ordem: ordem,
      lendo: lendo, busca: busca, marcar: marcar, abrirPainel: abrirPainel,
      contar: function () { contagem++; },
      aoOrdenar: aoOrdenar,
      linhas: function (p) { return linhas(p); },
      soma: function (p) { return C().somar(linhas(p)); },
      mesDe: function (p, m) { return C().somar([linhas(p)[m]]); }
    };
  }

  /* a unidade: a grade; sem ninguém pelos filtros, o aviso */
  function renderConteudo(container, unidade, pessoas) {
    passadaNaTela.push({ unidade_id: unidade.unidade_id, nome: unidade.nome });
    pessoas.forEach(function (p) { siglas[String(p.usuario_id)] = unidade.nome || ''; });
    var lista = ordenar(pessoas.filter(passa));
    var c = contexto();
    var n = TG().desenharGrade(container, lista, c);
    if (pessoas.length && !n) {
      var vazio = RW.tpl('tpl-totais-vazio');
      var bloquinho = RW.tpl('tpl-arvore-bloquinho');
      if (vazio && bloquinho) {
        bloquinho.appendChild(vazio);
        container.appendChild(bloquinho);
      }
    }
  }

  /* no celular: o mês de hoje (em outro ano, dezembro) na ponta direita da vista; o mês que já cabe não rola. Devolve
     false se a grade ainda não está na tela */
  function mostrarMesDeHoje() {
    var rolagem = arvore.closest('.pagina-corpo-rolagem');
    var cab = arvore.querySelector('.afastamentos-grade-cabecalho');
    if (!rolagem || !cab) return false;
    var meses = cab.querySelectorAll('.totais-mes');
    var alvo = cab.querySelector('.totais-mes--atual') || meses[meses.length - 1];
    if (!alvo) return false;
    var fim = rolagem.getBoundingClientRect().left + rolagem.clientWidth - parseFloat(getComputedStyle(rolagem).paddingRight);
    var sobra = alvo.getBoundingClientRect().right - fim;
    if (sobra > 0) rolagem.scrollLeft += sobra;
    return true;
  }

  /* no celular: a largura que se vê na página, para a trilha e o título do bloco ficarem parados ao rolar para o lado */
  function medirLargura() {
    var rolagem = arvore && arvore.closest('.pagina-corpo-rolagem');
    if (rolagem && rolagem.clientWidth) arvore.style.setProperty('--totais-visivel', rolagem.clientWidth + 'px');
  }

  /* depois de desenhar: os Graus de quem está nas unidades, a contagem do título e, no celular, o mês de hoje */
  function aoRenderizar(pessoas) {
    unidadesNaTela = passadaNaTela;
    passadaNaTela = [];
    if (filtros) filtros.definir('graus', X().arvoreDeGraus(pessoas || []));
    if (elContagem) elContagem.textContent = contagem === 1 ? '1 militar' : contagem + ' militares';
    contagem = 0;
    if (rolarAoMes && celular() && mostrarMesDeHoje()) rolarAoMes = false;
  }

  /* ---------- o Mostrar ---------- */

  /* a conta marcada no campo do Mostrar */
  function pintarMostrar() {
    if (!mostrar) return;
    Array.prototype.forEach.call(mostrar.querySelectorAll('.aba'), function (b) {
      var sim = b.getAttribute('data-metrica') === metrica;
      b.classList.toggle('aba--ativa', sim);
      b.setAttribute('aria-selected', sim ? 'true' : 'false');
    });
  }

  function trocarMetrica(nova) {
    if (nova === metrica || C().MOSTRAR.indexOf(nova) < 0) return;
    metrica = nova;
    guardarEscolha();
    pintarMostrar();
    atualizar();
  }

  /* ---------- carregar ---------- */

  /* as linhas do ano por militar: uma leitura por ano (a que está no ar é a mesma); null na falha */
  function lerAno(a) {
    if (dados[a]) return Promise.resolve(dados[a]);
    if (cargas[a]) return cargas[a];
    var minha = visita;
    var carga = RW.etapas.segurarDesde(performance.now(), RW.totaisDados.listarAno(a)).then(function (lista) {
      if (minha !== visita) return null;
      delete cargas[a];
      if (lista == null) return null;
      var mapa = {};
      lista.forEach(function (l) { (mapa[String(l.usuario_id)] = mapa[String(l.usuario_id)] || [])[l.mes - 1] = l; });
      dados[a] = mapa;
      delete falhou[a];
      return mapa;
    });
    cargas[a] = carga;
    return carga;
  }

  /* lê o ano da tela (se ainda não veio) e redesenha; a falha põe o aviso com o Tentar de novo antes da árvore */
  function carregar() {
    if (RW.falha) RW.falha.tirarAntes(arvore);
    delete falhou[ano];
    atualizar();   // os nomes já aparecem; os números chegam com a resposta
    if (dados[ano]) return;
    var esse = ano, minha = visita;
    lerAno(esse).then(function (mapa) {
      if (minha !== visita || !naTela() || esse !== ano) return;
      if (!mapa) {
        falhou[esse] = true;
        if (RW.falha) RW.falha.antes(arvore, M().falhaCarregar, carregar);
      }
      atualizar();
    });
  }

  /* ---------- o Imprimir ---------- */

  function anoPronto(a) { return lerAno(a).then(function (m) { return !!m; }); }

  /* a unidade na vista: a contagem do bloco e os militares que a tela mostra, na ordem da tela; null sem ela */
  function unidadeNaVista(id) {
    var c = RW.arvoreUnidades.conteudoDe(id);
    if (!c || !c.unidade) return null;
    return {
      unidade: c.unidade,
      contagem: c.itens.length === 1 ? '1 militar' : c.itens.length + ' militares',
      pessoas: ordenar(c.itens.filter(passa))
    };
  }

  /* os filtros ligados, como na linha "Filtros:" */
  function filtrosLigados() {
    if (!paginaEl) return [];
    return Array.prototype.map.call(paginaEl.querySelectorAll('.filtros-ativos:not(.oculto) .filtro-ativo'), function (e) {
      return e.querySelector('.filtro-ativo-tipo').textContent + ': ' + e.querySelector('.filtro-ativo-valor').textContent;
    });
  }

  function abrirImpressao() {
    if (!RW.totaisImpressao) return;
    var vista = { ano: ano, metrica: metrica };
    RW.totaisImpressao.abrir({
      ano: vista.ano, metrica: vista.metrica,
      naTela: unidadesNaTela.slice(),
      filtros: filtrosLigados(),
      pronto: function () { return anoPronto(vista.ano); },
      unidade: unidadeNaVista,
      linhas: function (p) { return linhas(p, vista.ano); }
    });
  }

  /* ---------- a página ---------- */

  function ligarBusca(conteudo) {
    var caixa = conteudo.querySelector('#totais-busca');
    if (!caixa || !RW.busca) return;
    RW.busca.criar({
      caixa: caixa,
      aoBuscar: function (termo, modo) {
        termoBusca = termo;
        modoBusca = modo;
        atualizar();
      }
    });
  }

  /* quem não administra (pelo endereço): só a frase */
  function soAdministrador(conteudo) {
    ['.pagina-subcabecalho', '.totais-corpo'].forEach(function (seletor) {
      var el = conteudo.querySelector(seletor);
      if (el) el.classList.add('oculto');
    });
    var frase = conteudo.querySelector('.totais-so-admin');
    if (frase) frase.classList.remove('oculto');
  }

  /* a navegação abriu a página: as escolhas, os Filtros, o ano, o Mostrar, a busca, a Ordem e a árvore */
  function iniciar(conteudo) {
    arvore = conteudo.querySelector('#arvore-totais');
    if (!arvore || !RW.arvoreUnidades || !RW.filtros || !X()) return Promise.resolve();
    if (!(RW.sessao && RW.sessao.temPapel && RW.sessao.temPapel('pelotao'))) {
      soAdministrador(conteudo);
      return Promise.resolve();
    }
    elContagem = conteudo.querySelector('.pagina-titulo-contagem');
    paginaEl = conteudo;
    visita++;
    dados = {};
    cargas = {};
    falhou = {};
    unidadesNaTela = [];
    passadaNaTela = [];
    ano = anoAtual();
    contagem = 0;
    termoBusca = '';
    modoBusca = 'marcar';
    aberto = { cpf: null, peca: null };
    siglas = {};
    rolarAoMes = true;
    lerEscolha();
    if (RW.totaisPainel) RW.totaisPainel.esquecer();

    var caixa = conteudo.querySelector('#totais-filtros');
    filtros = RW.filtros.criar(caixa, { aoMudar: atualizar, guardar: 'totais' });   // a escolha fica na sessão

    /* o ano, antes do Mostrar */
    mostrar = conteudo.querySelector('#totais-mostrar');
    seletorAno = RW.afastamentosPeriodo.seletorAno(ano, function (a) {
      ano = a;
      rolarAoMes = true;
      carregar();
    });
    if (seletorAno && mostrar) mostrar.before(seletorAno.el);
    if (RW.abas) RW.abas.ligar(mostrar, function (b) { trocarMetrica(b.getAttribute('data-metrica')); });

    ligarBusca(conteudo);
    X().ligarOrdem(conteudo, function () {
      ordem = null;
      guardarEscolha();
      atualizar();
    });
    var btnImprimir = conteudo.querySelector('#totais-imprimir');
    if (btnImprimir) btnImprimir.addEventListener('click', abrirImpressao);
    pintarMostrar();

    /* no celular, a largura que se vê, medida de novo quando a tela muda (ao virar o aparelho) */
    var rolagem = arvore.closest('.pagina-corpo-rolagem');
    if (celular() && rolagem && window.ResizeObserver) new ResizeObserver(medirLargura).observe(rolagem);

    /* a árvore (componente compartilhado) cuida das unidades e do efetivo; só as unidades da área do administrador */
    var pronto = RW.arvoreUnidades.montar(arvore, {
      renderConteudo: renderConteudo,
      aoRenderizar: aoRenderizar,
      mostrarUnidade: function (u) { return RW.sessao.podeAdministrar('pelotao', u.unidade_id); },
      etapas: 'usuariosAbrir'
    });
    carregar();
    return pronto;
  }

  window.RosterWork.paginas = window.RosterWork.paginas || {};
  window.RosterWork.paginas.totais = { iniciar: iniciar };
})();
