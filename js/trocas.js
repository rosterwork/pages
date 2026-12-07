/* ============================================================
   TROCAS — orquestrador da página
   Cinco visões: Todas (árvore de unidades — a troca fica na unidade
   de quem solicitou), Minhas (as trocas em que eu entro), Calendário
   (as trocas em cada dia do mês; trocas-calendario.js), as três no mês
   da barra (as que aguardam confirmação ou aprovação ficam no alto de
   Todas e de Minhas em todos os meses), Saldos
   (as dívidas de horas) e Pendências (a fila do que espera decisão:
   a troca que pediram a você e, para o administrador, as trocas para
   aprovar; componente geral-fila, a mesma da página Pendências).
   "Solicitar" é o botão da barra. As ações (aceitar / aprovar /
   aprovar com pendências / recusar / cancelar) ficam no painel,
   conforme o papel de quem olha. Na lista, a troca aprovada com
   aceite faltando mostra o Pendente (abre a lista dos aceites) antes
   do Aprovada.
   Registra RosterWork.paginas.trocas = { iniciar, recarregar }.
   ============================================================ */
(function () {
  'use strict';
  var RW = window.RosterWork = window.RosterWork || {};
  RW.paginas = RW.paginas || {};

  var estado = { aba: 'todas' };
  var conteudo = null;
  var contexto = null;
  var itemSelecionado = null;
  var ouvindoUnidades = false;
  var arvoreMontada = false;
  var reqSeq = 0;   // token de requisição das listas (ignora resposta antiga ao trocar de aba/unidade)
  var esperaDaLista = null;   // a leitura da lista aberta (Minhas, Saldos ou Pendências)
  var filaPendencias = null;   // a fila da aba Pendências (geral-fila)
  var busca = { termo: '', modo: 'marcar' };   // a busca de Todas e Saldos (a do Calendário é do trocas-calendario.js)
  var saldos = null;   // as linhas da aba Saldos já lidas: a busca as redesenha sem ler de novo
  var minhas = null;   // as trocas em que eu entro já lidas, de todas as datas: o mês as redesenha sem ler de novo

  function unidades() {
    try { var p = JSON.parse(sessionStorage.getItem('rosterwork_preferencias')); return p && Array.isArray(p.unidades_selecionadas) ? p.unidades_selecionadas : []; } catch (e) { return []; }
  }
  function fmt() { return RW.trocasFormato; }

  function limparSelecao() {
    if (itemSelecionado) { itemSelecionado.classList.remove('troca-item--selecionada', 'troca-pendente--selecionada'); itemSelecionado = null; }
  }

  function abrirTroca(item, troca) {
    /* abre primeiro: reabrir por cima dispara o aoFechar (limparSelecao) da troca anterior,
       que apagaria o destaque novo se marcássemos antes */
    if (RW.trocasPainel) RW.trocasPainel.abrir(troca, contexto);
    if (itemSelecionado) itemSelecionado.classList.remove('troca-item--selecionada', 'troca-pendente--selecionada');
    itemSelecionado = item;
    item.classList.add('troca-item--selecionada');
  }

  /* as várias trocas de um registro viram uma linha só: a primeira troca dele (pelo dia e pelo id) */
  function agruparRegistros(trocas) {
    var primeira = {};
    trocas.forEach(function (t) {
      if (!t.registro_varias) return;
      var p = primeira[t.registro_id];
      if (!p || t.data_servico_solicitante < p.data_servico_solicitante || (t.data_servico_solicitante === p.data_servico_solicitante && t.troca_id < p.troca_id)) primeira[t.registro_id] = t;
    });
    return trocas.filter(function (t) { return !t.registro_varias || primeira[t.registro_id] === t; });
  }

  /* as linhas do mês da barra (Todas e Minhas): as que aguardam confirmação ou aprovação, sempre e no alto, e as que têm
     um dia nele (no registro de várias trocas, um dia de qualquer uma delas) */
  function linhasDoMes(trocas) {
    var cal = RW.trocasCalendario, comDia = {};
    function chave(t) { return t.registro_varias ? t.registro_id : t.troca_id; }
    function aguarda(t) { return cal.situacao(t) === 'aguardando'; }
    trocas.forEach(function (t) { if (cal.noMes(t)) comDia[chave(t)] = true; });
    var linhas = agruparRegistros(trocas);
    return linhas.filter(aguarda).concat(linhas.filter(function (t) { return !aguarda(t) && comDia[chave(t)]; }));
  }

  /* uma linha de troca (compartilhada por Todas e Minhas); o registro de várias trocas: os militares e o RW nº */
  function montarItemTroca(troca) {
    var varias = !!troca.registro_varias;
    var tpl = document.getElementById(varias ? 'tpl-troca-item-varias' : 'tpl-troca-item');
    if (!tpl) return null;
    var item = tpl.content.cloneNode(true).firstElementChild;
    item.dataset.troca = troca.troca_id;   // o passo a passo acha a linha pelo id (o exemplo do treino)
    if (varias) {
      var mv = RW.mensagens.trocas.varias, nomes = (troca.aceites || []).map(function (a) { return a.titulo || ''; });
      item.querySelector('.troca-item-a').textContent = mv.linhaMilitares(mv.nomes(nomes));
      item.querySelector('.troca-item-meta').textContent = mv.linhaMeta(RW.mensagens.trocas.registroNumero(troca.registro_numero, troca.registro_ano), nomes.length);
    } else {
      item.querySelector('.troca-item-a').textContent = fmt().nomeMilitar(troca.solicitante_grau, troca.solicitante_nome);
      item.querySelector('.troca-item-b').textContent = fmt().nomeMilitar(troca.parceiro_grau, troca.parceiro_nome);
      item.querySelector('.troca-item-meta').textContent = fmt().metaLista(troca);
    }
    var selo = item.querySelector('.troca-item-situacao');
    /* a alteração: a da troca de uma (substitui_troca_id) ou a do registro de várias (original) */
    var info = fmt().situacao(troca.status, !!troca.substitui_troca_id || (varias && !!troca.original));
    selo.textContent = info.texto;
    selo.classList.add(info.classe);
    /* aprovada com aceite faltando (de quem precisa aceitar): o Pendente antes do Aprovada, que abre a lista dos aceites
       (o clique nele não abre o painel) */
    var aceitam = fmt().quemAceita(troca.aceites);
    if (troca.status === 'aprovada' && aceitam.some(function (a) { return !a.aceito_em; })) {
      var pendente = RW.filaResumo.seloAceites(aceitam);
      if (pendente) selo.parentNode.insertBefore(pendente, selo);
    }
    item.addEventListener('click', function (e) { if (e.target.closest('.aceites-pendente')) return; abrirTroca(item, troca); });
    return item;
  }

  function mostrarVazio(lista, msg) {
    lista.textContent = '';
    var tpl = document.getElementById('tpl-troca-vazio');
    if (!tpl) return;
    var el = tpl.content.cloneNode(true).firstElementChild;
    el.textContent = msg || '';
    lista.appendChild(el);
  }

  /* a leitura que não veio: o aviso com o Tentar de novo (geral-falha.js); tentar = o que lê a lista de novo */
  function falhaEm(lista, tentar) {
    lista.textContent = '';
    var aviso = RW.falha.bloco(RW.mensagens.trocas.falhaCarregar, tentar);
    if (aviso) lista.appendChild(aviso);
  }
  /* a leitura de uma lista: o que está nela fica até a nova chegar; vazia, passando de 0,3 s, a forma dos cartões e, de 1 s,
     as etapas (geral-etapas.js). Uma por vez */
  function esperarLista(lista) {
    pararLista();
    esperaDaLista = RW.etapas.area(lista, lista.children.length ? {} : { forma: 'tpl-esqueleto-cartoes', etapas: 'trocasAbrir' });
    return esperaDaLista;
  }
  function pararLista() {
    if (esperaDaLista) esperaDaLista.parar();
    esperaDaLista = null;
  }

  /* ---------- a busca de Todas e Saldos: pelos nomes ("Cb. Veloso"); marcar inverte o nome achado, filtrar deixa só o
     que casa; o que casa leva o .busca-achado, que o Enter percorre (geral-busca.js) ---------- */
  function casa(nome) { return !!busca.termo && RW.busca.casaTexto(busca.termo, RW.busca.chave({ nome: nome })); }
  function filtradas(lista, casaFn) { return busca.termo && busca.modo === 'filtrar' ? lista.filter(casaFn) : lista; }
  /* marca as peças do nome que casa; a linha casa se alguma casar */
  function marcarNomes(el, pecas) {
    var alguma = false;
    pecas.forEach(function (p) {
      var sim = !!p.el && p.nomes.some(casa);
      if (sim) alguma = true;
      if (p.el) p.el.classList.toggle('troca-nome--busca', sim && busca.modo === 'marcar');
    });
    el.classList.toggle('busca-achado', alguma);
  }
  function nomesDaTroca(t) {
    if (t.registro_varias) return [(t.aceites || []).map(function (a) { return a.titulo || ''; })];
    return [[fmt().nomeMilitar(t.solicitante_grau, t.solicitante_nome)], [fmt().nomeMilitar(t.parceiro_grau, t.parceiro_nome)]];
  }
  function trocaCasa(t) { return nomesDaTroca(t).some(function (n) { return n.some(casa); }); }
  function saldoCasa(p) { return casa(fmt().nomeMilitar(p.devedor_grau, p.devedor_nome)) || casa(fmt().nomeMilitar(p.credor_grau, p.credor_nome)); }

  /* ---------- Todas: árvore de unidades (as trocas da unidade num bloquinho branco) ---------- */
  function renderTrocasNaUnidade(container, unidade, trocas) {
    var doMes = linhasDoMes(trocas);
    if (!doMes.length) { mostrarVazio(container, RW.mensagens.trocas.vazio.mes); return; }
    var lista = filtradas(doMes, trocaCasa);
    var bloquinho = lista.length ? RW.tpl('tpl-arvore-bloquinho') : null;
    if (!bloquinho) return;
    lista.forEach(function (t) {
      var el = montarItemTroca(t);
      if (!el) return;
      var nomes = nomesDaTroca(t);
      marcarNomes(el, [{ el: el.querySelector('.troca-item-a'), nomes: nomes[0] }, { el: el.querySelector('.troca-item-b'), nomes: nomes[1] || [] }]);
      bloquinho.appendChild(el);
    });
    container.appendChild(bloquinho);
  }
  function contagemTrocas(trocas) { var n = filtradas(linhasDoMes(trocas), trocaCasa).length; return n === 1 ? '1 troca' : n + ' trocas'; }

  function montarArvoreTodas() {
    var alvo = conteudo.querySelector('#trocas-arvore');
    if (!alvo || !RW.arvoreUnidades) return;
    limparSelecao();
    arvoreMontada = true;
    RW.arvoreUnidades.montar(alvo, {
      rpcConteudo: 'fn_trocas_listar',
      chaveUnidade: 'solicitante_lotacao',
      corpoRpc: function () { return { p_contexto_ids: unidades() }; },
      textoContagem: contagemTrocas,
      renderConteudo: renderTrocasNaUnidade,
      etapas: 'trocasAbrir'
    });
  }

  /* ---------- Minhas: lista das trocas em que eu entro ---------- */
  function desenharMinhas(lista) {
    var linhas = linhasDoMes(minhas), vazio = RW.mensagens.trocas.vazio;
    if (!linhas.length) { mostrarVazio(lista, minhas.length ? vazio.mes : vazio.minhas); return; }
    lista.textContent = '';
    linhas.forEach(function (t) { var el = montarItemTroca(t); if (el) lista.appendChild(el); });
  }
  function carregarMinhas() {
    var lista = conteudo.querySelector('#trocas-minhas-lista');
    if (!lista) return;
    var espera = esperarLista(lista);
    var req = ++reqSeq;
    espera.segurar(RW.trocasDados.listar(unidades())).then(function (todas) {
      if (!document.contains(lista) || req !== reqSeq) return;
      pararLista();
      minhas = null;
      if (!Array.isArray(todas)) { falhaEm(lista, carregarMinhas); return; }   // null = falha (Postgres devolve [] p/ vazio)
      var cpf = RosterWork.sessao.cpf();
      /* as trocas em que eu entro e, nas várias trocas, os registros de que participo (uma linha por registro) */
      minhas = todas.filter(function (t) {
        return t.solicitante_cpf === cpf || t.parceiro_cpf === cpf
          || (t.registro_varias && (t.aceites || []).some(function (a) { return a.cpf === cpf; }));
      });
      desenharMinhas(lista);
    }).catch(function () {
      if (!document.contains(lista) || req !== reqSeq) return;
      pararLista();
      minhas = null;
      falhaEm(lista, carregarMinhas);
    });
  }

  /* o mês da barra mudou: Todas e Minhas se redesenham com o que já leram */
  function aoMudarMes() {
    if (arvoreMontada && RW.arvoreUnidades) RW.arvoreUnidades.atualizar();
    var lista = conteudo.querySelector('#trocas-minhas-lista');
    if (minhas && lista) desenharMinhas(lista);
  }

  /* ---------- Pendentes: dívidas de devolução (cards) ---------- */
  function montarPendente(p) {
    var tpl = document.getElementById('tpl-troca-pendente');
    if (!tpl) return null;
    var el = tpl.content.cloneNode(true).firstElementChild;
    el.querySelector('.troca-pendente-devedor').textContent = fmt().nomeMilitar(p.devedor_grau, p.devedor_nome);
    el.querySelector('.troca-pendente-credor').textContent = fmt().nomeMilitar(p.credor_grau, p.credor_nome);
    el.querySelector('.troca-pendente-horas').textContent = RW.mensagens.trocas.pendHoras(Math.round((p.minutos || 0) / 60));
    el.querySelector('.troca-pendente-resumo').textContent = RW.mensagens.trocas.pendResumo(p.total_trocas || 0);
    el.addEventListener('click', function () { abrirPendencia(el, p); });
    return el;
  }

  /* abre o extrato da pendência no painel (destaca o card, como na lista de trocas) */
  function abrirPendencia(item, p) {
    if (RW.trocasPendenciaPainel) RW.trocasPendenciaPainel.abrir(p, contexto);
    if (itemSelecionado) itemSelecionado.classList.remove('troca-item--selecionada', 'troca-pendente--selecionada');
    itemSelecionado = item;
    item.classList.add('troca-pendente--selecionada');
  }
  /* os saldos lidos, com a busca: no filtrar, só os de quem casa (sem nenhum, o vazio da busca) */
  function desenharSaldos(lista) {
    var linhas = filtradas(saldos || [], saldoCasa);
    if (!linhas.length) { mostrarVazio(lista, (saldos || []).length ? RW.mensagens.trocas.vazio.saldosBusca : RW.mensagens.trocas.vazio.pendentes); return; }
    lista.textContent = '';
    linhas.forEach(function (p) {
      var el = montarPendente(p);
      if (!el) return;
      marcarNomes(el, [{ el: el.querySelector('.troca-pendente-devedor'), nomes: [fmt().nomeMilitar(p.devedor_grau, p.devedor_nome)] },
        { el: el.querySelector('.troca-pendente-credor'), nomes: [fmt().nomeMilitar(p.credor_grau, p.credor_nome)] }]);
      lista.appendChild(el);
    });
  }
  /* a busca de Todas e Saldos mudou: a aba aberta se redesenha com o que já leu */
  function aoBuscar(termo, modo) {
    busca.termo = termo || '';
    busca.modo = modo;
    if (estado.aba === 'todas' && arvoreMontada && RW.arvoreUnidades) RW.arvoreUnidades.atualizar();
    else if (estado.aba === 'saldos' && saldos) {
      var lista = conteudo.querySelector('#trocas-pendentes-lista');
      if (lista) desenharSaldos(lista);
    }
  }
  function carregarPendentes() {
    var lista = conteudo.querySelector('#trocas-pendentes-lista');
    if (!lista) return;
    var espera = esperarLista(lista);
    var req = ++reqSeq;
    espera.segurar(RW.trocasDados.pendencias()).then(function (linhas) {
      if (!document.contains(lista) || req !== reqSeq) return;
      pararLista();
      if (!Array.isArray(linhas)) { falhaEm(lista, carregarPendentes); return; }   // null = falha
      saldos = linhas;
      desenharSaldos(lista);
    }).catch(function () {
      if (!document.contains(lista) || req !== reqSeq) return;
      pararLista();
      falhaEm(lista, carregarPendentes);
    });
  }

  /* ---------- troca de vista ---------- */
  /* mostra o que é da aba (o corpo e as peças da barra; a peça de mais de uma aba tem as abas separadas por espaço);
     saindo do Calendário, a escolha se desfaz */
  function mostrarVista(nome) {
    var paineis = conteudo.querySelectorAll('[data-aba-painel]');
    for (var i = 0; i < paineis.length; i++) {
      paineis[i].classList.toggle('oculto', paineis[i].getAttribute('data-aba-painel').split(' ').indexOf(nome) < 0);
    }
    if (nome !== 'calendario' && RW.trocasCalendario) RW.trocasCalendario.sair();
  }

  function carregarAba(nome) {
    if (nome === 'todas') { if (arvoreMontada && RW.arvoreUnidades) RW.arvoreUnidades.recarregar(); else montarArvoreTodas(); }
    else if (nome === 'minhas') carregarMinhas();
    else if (nome === 'calendario') { if (RW.trocasCalendario) RW.trocasCalendario.carregar(); }
    else if (nome === 'saldos') carregarPendentes();
    else if (nome === 'pendencias') carregarPendencias();
  }

  /* ---------- Pendências: a fila do que espera decisão (o número vai no selo da aba) ---------- */
  function escreverSeloPendencias(n) {
    var s = conteudo.querySelector('#trocas-pendencias-contagem');
    if (!s) return;
    s.textContent = n ? String(n) : '';
    s.classList.toggle('oculto', !n);
  }
  function carregarPendencias() {
    if (!filaPendencias || !RW.fila) return Promise.resolve();
    var espera = esperarLista(conteudo.querySelector('#trocas-pendencias'));
    return espera.segurar(RW.fila.ler()).then(function (r) {
      /* só a espera desta lista (outra aba pode ter aberto a dela enquanto esta segurava) */
      espera.parar();
      if (esperaDaLista === espera) esperaDaLista = null;
      if (!r || !document.contains(conteudo)) return;
      /* as suas e, do administrador, as para aprovar, juntas pelo prazo (o banco só manda as de administração ao admin) */
      var trocas = RW.fila.doTipo(r.fazer, ['troca', 'troca_aceite']);
      filaPendencias.definir(trocas);
      escreverSeloPendencias(trocas.length);
    });
  }

  function aoTrocarAba(aba) {
    var nome = aba.getAttribute('data-aba');
    estado.aba = nome;
    mostrarVista(nome);
    carregarAba(nome);
  }

  /* vai para uma aba pelo código (após solicitar/cancelar) e ativa o botão */
  function irParaAba(nome) {
    estado.aba = nome;
    var abas = conteudo.querySelector('#trocas-abas');
    if (abas) {
      var botoes = abas.querySelectorAll('.aba');
      for (var i = 0; i < botoes.length; i++) botoes[i].classList.toggle('aba--ativa', botoes[i].getAttribute('data-aba') === nome);
    }
    mostrarVista(nome);
    carregarAba(nome);
  }

  /* recarrega a vista atual (após uma ação no painel ou troca de unidades) */
  function recarregar() {
    carregarAba(estado.aba);
  }

  /* um pedido decidido fora da página (a faixa "Esperando a sua resposta"): relê a vista atual, se a página está na tela */
  function recarregarNaTela() {
    if (conteudo && conteudo.querySelector('#trocas-abas')) recarregar();
  }

  /* Solicitar e Registrar (só admin): os botões da barra abrem o formulário no painel lateral;
     o Registrar fica no grupo Administração, que no celular é um menu (fecha antes de abrir) */
  function abrirSolicitar() {
    if (RW.trocasSolicitar) RW.trocasSolicitar.abrir();
  }
  function abrirRegistrar() {
    if (RW.fecharDropdowns) RW.fecharDropdowns();
    if (RW.trocasSolicitar) RW.trocasSolicitar.abrir({ registrar: true });
  }

  function iniciar(conteudoEl) {
    conteudo = conteudoEl;
    estado.aba = 'todas';
    arvoreMontada = false;
    itemSelecionado = null;
    busca = { termo: '', modo: 'marcar' };
    saldos = null;
    minhas = null;
    /* ehAdmin: tem algum papel (aprovar e registrar); cada troca ainda confere a área no painel e no banco */
    contexto = { cpf: RosterWork.sessao.cpf(), ehAdmin: RosterWork.sessao.temPapel('pelotao'), aoMudar: recarregar, aoFechar: limparSelecao };

    var abas = conteudo.querySelector('#trocas-abas');
    if (RW.abas && abas) RW.abas.ligar(abas, aoTrocarAba);

    /* a aba Pendências: para todos a troca que pediram a você; para o administrador, também as trocas para aprovar */
    var m = RW.mensagens.pendencias;
    filaPendencias = RW.fila ? RW.fila.criar(conteudo.querySelector('#trocas-pendencias'), { vazio: m.vazioTrocas, recarregar: carregarPendencias }) : null;
    if (RW.fila) RW.fila.contar().then(function (c) {
      escreverSeloPendencias((c.meus.troca || 0) + (c.meus.troca_aceite || 0) + (contexto.ehAdmin ? (c.adm.troca || 0) : 0));
    });

    var btn = conteudo.querySelector('#btn-solicitar-troca');
    if (btn) btn.addEventListener('click', abrirSolicitar);
    var grupoAdmin = conteudo.querySelector('.acoes-admin');
    if (grupoAdmin) grupoAdmin.classList.toggle('oculto', !contexto.ehAdmin);
    var btnRegistrar = conteudo.querySelector('#btn-registrar-troca');
    if (btnRegistrar) btnRegistrar.addEventListener('click', abrirRegistrar);
    var btnImprimir = conteudo.querySelector('#btn-imprimir-trocas');
    if (btnImprimir && RW.trocasImprimir) btnImprimir.addEventListener('click', RW.trocasImprimir.abrir);

    if (RW.trocasSolicitar) RW.trocasSolicitar.ligar({
      aoSolicitar: function () { irParaAba('minhas'); },
      aoMudar: recarregar
    });

    if (!ouvindoUnidades) { window.addEventListener('rosterwork_units_changed', recarregar); ouvindoUnidades = true; }

    /* o mês da barra e a aba Calendário: o Filtros, a busca e a Legenda (o painel da troca usa o mesmo contexto das listas) */
    if (RW.trocasCalendario) RW.trocasCalendario.iniciar(conteudo, { contexto: contexto, unidades: unidades, aoMudarMes: aoMudarMes });
    /* a busca de Todas e Saldos (o componente geral: marcar ou filtrar, a espera da digitação, o limpar e o Enter) */
    var caixaBusca = conteudo.querySelector('#trocas-busca');
    if (caixaBusca && RW.busca) RW.busca.criar({ caixa: caixaBusca, aoBuscar: aoBuscar });

    mostrarVista('todas');
    montarArvoreTodas();

    /* quem chega pedindo o Solicitar troca (referência 'solicitar') abre com ele aberto */
    if (RW.referenciaPedida && RW.referenciaPedida('trocas') === 'solicitar') abrirSolicitar();
  }

  RW.paginas.trocas = { iniciar: iniciar, recarregar: recarregarNaTela };
})();
