(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};
  window.RosterWork.paginas = window.RosterWork.paginas || {};

  /* tipos de unidade que viram subgrupo na régua (companhias e pelotões) */
  var TIPOS_UNIDADE = { CIA: true, CIBM: true, PEL: true };

  /* rótulos de data em pt-BR (a semana começa no domingo) */
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var MESES_ABREV = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var DIAS_ABREV = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

  var unidades = null;          // cache da hierarquia (lista plana), buscada uma vez
  var unidadesFalharam = false; // a última leitura das unidades falhou: a espera mostra o erro no lugar da forma da grade
  var conteudo = null;          // o fragmento da página atual (recriado a cada visita)
  var refData = null;           // data de referência da navegação de período
  var ouvinteRegistrado = false;

  /* senha compartilhada dos modos de grade (latest-wins): cada render (trocar de
     aba, navegar período, aplicar unidades) incrementa; a resposta atrasada de um
     modo confere se ainda é a vigente antes de pintar. Sem isto, a busca do Mês
     que volta tarde sobrescreve a tela da Semana (todos escrevem no mesmo corpo). */
  var renderToken = 0;

  function obterToken() {
    try {
      var sessao = JSON.parse(sessionStorage.getItem('rosterwork_session'));
      return sessao && sessao.access_token ? sessao.access_token : null;
    } catch (e) { return null; }
  }

  /* preferências da sessão (o login grava o que vem do banco: tema, menu, unidades, visão da Escala) */
  function lerPreferencias() {
    try {
      return JSON.parse(sessionStorage.getItem('rosterwork_preferencias')) || {};
    } catch (e) { return {}; }
  }

  /* ids das unidades aplicadas (a fonte da verdade é o sessionStorage, como no resto do site) */
  function idsAplicados() {
    var prefs = lerPreferencias();
    return Array.isArray(prefs.unidades_selecionadas) ? prefs.unidades_selecionadas : [];
  }

  /* liga/desliga a classe .oculto de um elemento do sub-cabeçalho */
  function mostrar(seletor, condicao) {
    var el = conteudo.querySelector(seletor);
    if (el) el.classList.toggle('oculto', !condicao);
  }

  /* ---------- abas de modo e subgrupos ---------- */

  /* os modos ficam em três grupos ([Minha escala], [Dia] e as demais visões) dentro de #escala-modos */
  function modoAtual() {
    var ativo = conteudo.querySelector('#escala-modos .aba--ativa');
    return ativo ? ativo.getAttribute('data-modo') : 'mes';
  }

  /* marca, entre as abas de `trilhos`, a que tem `atributo` = valor (e desmarca as demais);
     valor que não existe na tela é ignorado */
  function marcarAba(trilhos, atributo, valor) {
    var abas = conteudo.querySelectorAll(trilhos + ' .aba');
    var alvo = null;
    for (var i = 0; i < abas.length; i++) {
      if (abas[i].getAttribute(atributo) === String(valor)) alvo = abas[i];
    }
    if (!alvo) return;
    for (var j = 0; j < abas.length; j++) {
      var ativa = abas[j] === alvo;
      abas[j].classList.toggle('aba--ativa', ativa);
      abas[j].setAttribute('aria-selected', ativa ? 'true' : 'false');
    }
  }

  /* a página filtrada aberta: o Sobreaviso, os Estágios ou a Op. Verão, a mesma Escala só com uma situação (sobreaviso.js,
     estagios.js e op-verao.js se registram em RosterWork.paginasFiltradas: { situacao, militares, colunas(lista),
     impressao(), imprimir(unidades) (só a Op. Verão), semColunas }); null na Escala */
  function paginaFiltrada() {
    var atual = RosterWork.paginaAtual && RosterWork.paginaAtual();
    return (RosterWork.paginasFiltradas || {})[atual] || null;
  }
  RosterWork.paginaFiltrada = paginaFiltrada;

  /* os dois grupos de modo valem como uma escolha só: a aba clicada fica marcada e a do outro grupo se desmarca */
  function trocarModo(aba) {
    marcarAba('#escala-modos', 'data-modo', aba.getAttribute('data-modo'));
    aplicarModo();
    salvarVisao();
  }

  /* ---------- última visão usada (lembrada no banco por usuário, como o tema) ---------- */

  /* reabre a Escala na última visão (modo + escolhas do subgrupo); sem nada salvo, o Mês (Agenda).
     Agenda | Calendário é a escolha do tipo de aparelho, a mesma da Extrajornada (geral-visao-grade).
     A data não é lembrada: a Escala sempre abre em hoje. O Dia e a Semana estão ocultos: quem os usava abre no Mês */
  function restaurarVisao() {
    if (!RosterWork.visaoGrade) return;
    var modo = RosterWork.visaoGrade.modo();
    var oculto = !modo || modo === 'dia' || modo === 'semana';
    /* a página filtrada (o Sobreaviso e os Estágios) só tem o Mês, o Militares e o Colunas (a mesma visão da Escala); a Op.
       Verão, sem o Colunas */
    var pf = paginaFiltrada();
    if (pf && modo !== 'militares' && (modo !== 'colunas' || pf.semColunas)) oculto = true;
    marcarAba('#escala-modos', 'data-modo', oculto ? 'mes' : modo);
    marcarAba('#escala-sub-mes', 'data-mes', RosterWork.visaoGrade.agendaOuCalendario());
    marcarAba('#escala-colunas-tipo', 'data-colunas-tipo', RosterWork.visaoGrade.ler().colunas_tipo);
    caberNoCelular();
  }

  /* Colunas › Dias: no celular cabem 2 colunas por tela, e a quantidade fica em 2 ou 3; cada tipo de aparelho lembra a
     sua (geral-visao-grade). O celular pode girar e passar do corte: o resize chama de novo */
  function caberNoCelular() {
    var celular = !!(RosterWork.celular && RosterWork.celular());
    Array.prototype.forEach.call(conteudo.querySelectorAll('#escala-colunas-qtd [data-colunas="4"], #escala-colunas-qtd [data-colunas="5"]'), function (aba) {
      aba.classList.toggle('oculto', celular);
    });
    if (RosterWork.visaoGrade) marcarAba('#escala-colunas-qtd', 'data-colunas', RosterWork.visaoGrade.quantasColunas());
  }

  /* guarda a visão atual na sessão e no banco (só quando a pessoa troca). O modo, a Agenda | Calendário e a quantidade de
     colunas vão para a escolha do tipo de aparelho em uso (geral-visao-grade) */
  function salvarVisao() {
    if (!RosterWork.visaoGrade) return;
    RosterWork.visaoGrade.gravar({ modo: modoAtual(), agendaOuCalendario: subMesAtual(),
      colunas_tipo: tipoColunasAtual(), colunas_qtd: quantidadeColunas() });
  }

  /* subgrupo do modo Mês: 'agenda' ou 'calendario' */
  function subMesAtual() {
    var ativo = conteudo.querySelector('#escala-sub-mes .aba--ativa');
    return ativo ? ativo.getAttribute('data-mes') : 'agenda';
  }

  function tipoColunasAtual() {
    var ativo = conteudo.querySelector('#escala-colunas-tipo .aba--ativa');
    return ativo ? ativo.getAttribute('data-colunas-tipo') : 'dias';
  }

  function quantidadeColunas() {
    var ativo = conteudo.querySelector('#escala-colunas-qtd .aba--ativa');
    return ativo ? parseInt(ativo.getAttribute('data-colunas'), 10) : 3;
  }

  /* modos que mostram o mês inteiro (período = mês, setas ±1 mês): Minha escala, Mês, Militares e Colunas → Dias */
  function periodoMensal() {
    var modo = modoAtual();
    return modo === 'minha' || modo === 'mes' || modo === 'militares' || (modo === 'colunas' && tipoColunasAtual() === 'dias');
  }

  /* dentro de Colunas: "Dias" mostra a quantidade (2–5); "Unidades" mostra as unidades */
  function aplicarTipoColunas() {
    var tipo = tipoColunasAtual();
    mostrar('#escala-colunas-qtd', tipo === 'dias');
    mostrar('#escala-sub-unidades', tipo === 'unidades');
    atualizarPeriodo();
  }

  /* mostra os subgrupos do modo ativo (Minha escala, Dia e Militares não têm subgrupo); a Minha escala não
     tem o Imprimir nem o traço (sem busca e filtros antes dele, a Legenda fica sozinha à direita). Com semDesenhar, quem
     chamou desenha logo depois (um desenho só) */
  function aplicarModo(semDesenhar) {
    var modo = modoAtual();
    mostrar('#escala-sub-mes', modo === 'mes');
    mostrar('#escala-sub-colunas', modo === 'colunas');
    mostrar('#escala-sub-militares', modo === 'militares');
    mostrar('#escala-imprimir', modo !== 'minha');
    mostrar('.pagina-subcabecalho-divisor', modo !== 'minha');
    /* a busca vale fora do Militares (que usa a sua própria); os filtros, só nas grades (escalas-filtros.js) */
    if (RosterWork.escalasFiltros) RosterWork.escalasFiltros.aplicarModo(modo);
    /* a legenda do sub-cabeçalho acompanha o modo */
    if (RosterWork.escalasLegenda) RosterWork.escalasLegenda.atualizar(conteudo, modo);
    if (modo === 'colunas') {
      aplicarTipoColunas();
    } else {
      /* Semana não tem filtro de unidade: as linhas são as unidades aplicadas no seletor.
         O #escala-sub-unidades fica só para Colunas → Unidades (revelado em aplicarTipoColunas) */
      mostrar('#escala-sub-unidades', false);
      atualizarPeriodo();
    }
    if (!semDesenhar) renderizarCorpo();
  }

  /* ---------- abas de unidade (multi-seleção pelo geral-abas: trilho com data-abas-multi) ---------- */

  /* monta uma aba por unidade aplicada (CIA/CIBM/PEL), todas marcadas; sem unidades = esconde o trilho */
  function montarUnidades() {
    if (!conteudo || !document.contains(conteudo)) return;
    var trilho = conteudo.querySelector('#escala-unidades-abas');
    if (!trilho) return;

    var ids = idsAplicados();
    var lista = [];
    if (unidades) {
      var porId = {};
      unidades.forEach(function (u) { porId[u.unidade_id] = u; });
      ids.forEach(function (id) {
        var u = porId[id];
        if (u && TIPOS_UNIDADE[u.tipo]) lista.push(u);
      });
    }

    trilho.textContent = '';
    var tpl = document.getElementById('tpl-escala-aba-unidade');
    if (tpl) {
      lista.forEach(function (u) {
        var aba = tpl.content.cloneNode(true).firstElementChild;
        aba.textContent = u.nome;
        aba.setAttribute('data-unidade', u.unidade_id);
        aba.classList.add('aba--ativa');
        trilho.appendChild(aba);
      });
    }
    trilho.classList.toggle('oculto', lista.length === 0);
    renderizarCorpo();
  }

  /* ---------- corpo da grade ---------- */

  /* unidades que viram coluna: as aplicadas no seletor que são CIA/CIBM/PEL (ordem da hierarquia) */
  function unidadesColuna() {
    var ids = idsAplicados();
    var lista = [];
    if (unidades) {
      var porId = {};
      unidades.forEach(function (u) { porId[u.unidade_id] = u; });
      unidades.forEach(function (u) {
        if (ids.indexOf(u.unidade_id) !== -1 && TIPOS_UNIDADE[u.tipo]) {
          /* no painel, o pelotão mostra a companhia acima: "1ªCIBM / 2ºPEL" */
          var nomePainel = u.nome;
          var pai = u.unidade_pai_id && porId[u.unidade_pai_id];
          if (u.tipo === 'PEL' && pai) nomePainel = pai.nome + ' / ' + u.nome;
          lista.push({ id: u.unidade_id, nome: u.nome, nomeCompleto: u.nome_completo || u.nome, cidade: u.cidade, nomePainel: nomePainel });
        }
      });
    }
    return lista;
  }

  /* Colunas → Unidades: as unidades ligadas nas abas de unidade (subconjunto das aplicadas) */
  function colunasUnidadesLigadas() {
    var ligadas = {};
    if (conteudo) {
      var abas = conteudo.querySelectorAll('#escala-unidades-abas .aba--ativa');
      Array.prototype.forEach.call(abas, function (a) { ligadas[a.getAttribute('data-unidade')] = true; });
    }
    return unidadesColuna().filter(function (c) { return ligadas[String(c.id)]; });
  }

  /* estado simples no corpo (vazio), clonando o molde */
  function mostrarEstado(corpo, texto) {
    corpo.textContent = '';
    var tpl = document.getElementById('tpl-escala-estado');
    if (!tpl) return;
    var no = tpl.content.cloneNode(true).firstElementChild;
    no.textContent = texto;
    corpo.appendChild(no);
  }

  /* as unidades ainda não chegaram: a forma do modo, sem os nomes (escalas-esqueleto.js), com as etapas de abrir a
     escala, que dizem quando demora; a leitura que falhou mostra o aviso com o Tentar de novo no lugar da forma */
  /* as unidades não vieram: o Tentar de novo lê de novo, com a forma da grade enquanto espera */
  function falhaDasUnidades(corpo) {
    RosterWork.escalasDados.mostrarFalha(corpo, null, function () {
      carregarUnidades();
      esperarUnidades(corpo);
    });
  }

  function esperarUnidades(corpo) {
    if (unidadesFalharam) { falhaDasUnidades(corpo); return; }
    var E = RosterWork.escalasEsqueleto;
    var modo = modoAtual(), tipoColunas = tipoColunasAtual(), subMes = subMesAtual();
    var provisorias = idsAplicados().map(function (id) { return { id: id, nome: '' }; });
    var etapas = modo === 'militares' ? { etapas: 'escalaMilitares' } : { etapas: 'escalaAbrir', valores: { mes: E.nomeDoMes(refData) } };
    /* com a Falta de gente marcada, a forma já tem as casinhas embaixo do gráfico (escalas-falta.js) */
    var falta = !!(RosterWork.escalasFalta && RosterWork.escalasFalta.ligada());
    E.comecar(corpo, { etapas: etapas.etapas, valores: etapas.valores, forma: function (lugar) {
      if (modo === 'militares') E.militares(lugar, provisorias, RosterWork.escalasMilitares.diasDoMes(refData));
      else if (modo === 'colunas' && tipoColunas === 'unidades') E.colunas(lugar, provisorias, refData, falta);
      else if (modo === 'mes' && subMes !== 'calendario') E.agenda(lugar, provisorias, refData, undefined, falta);
      else E.calendario(lugar, provisorias, refData, modo === 'colunas' ? quantidadeColunas() : undefined, undefined, falta);
    } });
  }

  /* desenha o corpo conforme o modo ativo; no Mês, a promessa se cumpre com o mês desenhado (o deslize do mês
     espera por ela) */
  /* a página aberta ainda é a Escala? (o .conteudo é do shell e fica; um aviso atrasado, como a prévia do painel do dia
     descartado ao sair, não pode desenhar a grade na página que entrou) */
  function naEscala() { return !!conteudo && !!conteudo.querySelector('#escala-modos'); }

  function renderizarCorpo() {
    if (!naEscala()) return;
    /* a grade sai na hora; a conferência diz quais dias dela ainda podem mudar (escalas-atualizando.js) */
    if (window.RosterWork.escalaAtualizando) RosterWork.escalaAtualizando.conferir();
    /* a nota da volta de férias acompanha o modo e as unidades da tela (escalas-painel-volta.js) */
    if (window.RosterWork.escalasPainelVolta) RosterWork.escalasPainelVolta.atualizar();
    return renderizarCorpoAgora();
  }

  function renderizarCorpoAgora() {
    if (!naEscala()) return;
    var corpo = conteudo.querySelector('.pagina-corpo');
    if (!corpo) return;
    /* esta renderização assume a senha; o modo confere vigente() antes de pintar (latest-wins) */
    var token = ++renderToken;
    function vigente() { return token === renderToken; }
    /* a espera do desenho anterior acaba aqui; data-relendo (a grade na tela ainda vai mudar; escalas-dia-na-grade.js) só
       sai quando o desenho mais novo termina */
    if (RosterWork.escalasEsqueleto) RosterWork.escalasEsqueleto.parar();
    corpo.removeAttribute('data-relendo');
    var desenho = desenharModo(corpo, vigente);
    function terminou() { if (vigente()) corpo.removeAttribute('data-relendo'); }
    Promise.resolve(desenho).then(terminou, terminou);
    return desenho;
  }

  /* o botão das unidades lado a lado ou uma embaixo da outra: só nos calendários (Mês › Calendário e Colunas › Dias) e
     no computador (no celular, as unidades ficam sempre uma embaixo da outra; geral-visao-grade.js). O do tamanho, nos
     mesmos calendários, também no celular (geral-calendario-tamanho.js) */
  function mostrarDisposicao() {
    var celular = !!(RosterWork.celular && RosterWork.celular());
    var modo = modoAtual();
    var calendario = (modo === 'mes' && subMesAtual() === 'calendario') || (modo === 'colunas' && tipoColunasAtual() === 'dias');
    mostrar('#escala-disposicao', calendario && !celular);
    mostrar('#escala-tamanho', calendario);
  }

  function desenharModo(corpo, vigente) {
    /* o Dia usa a árvore de unidades (corpo em camada, como Postos); a Minha escala, o corpo comum, que rola;
       os demais, o corpo colado */
    var ehDia = modoAtual() === 'dia', ehMinha = modoAtual() === 'minha';
    corpo.classList.toggle('pagina-corpo--camada', ehDia);
    corpo.classList.toggle('pagina-corpo--colado', !ehDia && !ehMinha);
    /* celular, Mês › Agenda: uma unidade por tela, trocada pelo seletor de unidade (geral-seletor-unidade.js);
       fora disso o seletor some (o Calendário mostra todas as unidades no dia, como no computador) */
    var agendaNoCelular = !!(RosterWork.celular && RosterWork.celular()) && modoAtual() === 'mes' && subMesAtual() !== 'calendario';
    if (RosterWork.seletorUnidade) RosterWork.seletorUnidade.mostrar(agendaNoCelular ? unidadesColuna() : null);
    var aplicarSeletor = (agendaNoCelular && RosterWork.seletorUnidade) ? RosterWork.seletorUnidade.aplicar : null;
    mostrarDisposicao();
    /* Minha escala: o seu mês e a escala do dia escolhido (escalas-minha.js) */
    if (ehMinha) {
      if (!window.RosterWork.escalasMinha) { mostrarEstado(corpo, 'Em construção.'); return; }
      return window.RosterWork.escalasMinha.renderizar(corpo, { dataRef: refData, vigente: vigente });
    }
    /* as grades abrem roladas em hoje quando o período contém hoje (rolarHoje; geral-periodo.js) */
    /* Mês → Calendário: escala do mês em cada dia do calendário (mesma célula do Mês → Agenda) */
    if (modoAtual() === 'mes' && subMesAtual() === 'calendario') {
      if (!window.RosterWork.escalasCalendario) { mostrarEstado(corpo, 'Em construção.'); return; }
      if (!unidades && idsAplicados().length) { esperarUnidades(corpo); return; }
      return window.RosterWork.escalasCalendario.renderizar(corpo, { colunas: unidadesColuna(), dataRef: refData, vigente: vigente, rolarHoje: true });
    }
    /* modo Militares: grade militares × dias do mês (navegação por mês); na página filtrada, a grade dela (o
       Sobreaviso, a fila; os Estágios, os estagiários por estágio) */
    if (modoAtual() === 'militares') {
      if (!window.RosterWork.escalasMilitares) { mostrarEstado(corpo, 'Em construção.'); return; }
      if (!unidades && idsAplicados().length) { esperarUnidades(corpo); return; }
      var pfMil = paginaFiltrada();
      return window.RosterWork.escalasMilitares.renderizar(corpo, { colunas: unidadesColuna(), dataRef: refData, vigente: vigente, rolarHoje: true,
        estagiarios: !!pfMil && pfMil.militares === 'estagiarios', sobreaviso: !!pfMil && pfMil.militares === 'sobreaviso',
        opVerao: !!pfMil && pfMil.militares === 'op-verao' });
    }
    /* modo Semana: grade unidades × 7 dias (visão por unidade) */
    if (modoAtual() === 'semana') {
      if (!window.RosterWork.escalasSemana) { mostrarEstado(corpo, 'Em construção.'); return; }
      if (!unidades && idsAplicados().length) { esperarUnidades(corpo); return; }
      window.RosterWork.escalasSemana.renderizar(corpo, { colunas: unidadesColuna(), dataRef: refData, vigente: vigente, rolarHoje: true });
      return;
    }
    /* modo Dia: árvore de unidades com a distribuição por posto/função */
    if (modoAtual() === 'dia') {
      if (!window.RosterWork.escalasDia) { mostrarEstado(corpo, 'Em construção.'); return; }
      window.RosterWork.escalasDia.renderizar(corpo, { dataRef: refData });
      return;
    }
    /* modo Colunas: Dias = o calendário do mês em N colunas contínuas (mesma montagem do Mês → Calendário);
       Unidades = grade 7 dias × unidades ligadas */
    if (modoAtual() === 'colunas') {
      if (!unidades && idsAplicados().length) { esperarUnidades(corpo); return; }
      if (tipoColunasAtual() === 'unidades') {
        if (!window.RosterWork.escalasColunas) { mostrarEstado(corpo, 'Em construção.'); return; }
        return window.RosterWork.escalasColunas.renderizar(corpo, { colunas: colunasUnidadesLigadas(), dataRef: refData, vigente: vigente, rolarHoje: true });
      }
      if (!window.RosterWork.escalasCalendario) { mostrarEstado(corpo, 'Em construção.'); return; }
      return window.RosterWork.escalasCalendario.renderizar(corpo, { colunas: unidadesColuna(), dataRef: refData, diasPorLinha: quantidadeColunas(), vigente: vigente, rolarHoje: true });
    }
    if (modoAtual() !== 'mes' || subMesAtual() !== 'agenda' || !window.RosterWork.escalasMes) {
      mostrarEstado(corpo, 'Em construção.');
      return;
    }
    /* unidades ainda carregando: evita piscar "selecione" quando há seleção aplicada */
    if (!unidades && idsAplicados().length) {
      esperarUnidades(corpo);
      return;
    }
    return window.RosterWork.escalasMes.renderizar(corpo, { colunas: unidadesColuna(), dataRef: refData, vigente: vigente, rolarHoje: true, aoTerminar: aplicarSeletor });
  }

  /* ---------- navegação de período (datas reais; semana de domingo a sábado) ---------- */

  function inicioSemana(d) {
    var x = new Date(d);
    x.setDate(x.getDate() - x.getDay());   /* getDay: 0 = domingo */
    return x;
  }

  function formatarDia(d) {
    return DIAS_ABREV[d.getDay()] + ', ' + d.getDate() + ' ' + MESES_ABREV[d.getMonth()] + ' ' + d.getFullYear();
  }

  function formatarMes(d) {
    return MESES[d.getMonth()] + ' ' + d.getFullYear();
  }

  function formatarIntervalo(ini, fim) {
    if (ini.getFullYear() !== fim.getFullYear()) {
      return ini.getDate() + ' ' + MESES_ABREV[ini.getMonth()] + ' ' + ini.getFullYear() + ' – ' + fim.getDate() + ' ' + MESES_ABREV[fim.getMonth()] + ' ' + fim.getFullYear();
    }
    if (ini.getMonth() !== fim.getMonth()) {
      return ini.getDate() + ' ' + MESES_ABREV[ini.getMonth()] + ' – ' + fim.getDate() + ' ' + MESES_ABREV[fim.getMonth()] + ' ' + fim.getFullYear();
    }
    return ini.getDate() + ' – ' + fim.getDate() + ' ' + MESES_ABREV[fim.getMonth()] + ' ' + fim.getFullYear();
  }

  function textoPeriodo() {
    var modo = modoAtual();
    if (modo === 'dia') return formatarDia(refData);
    if (periodoMensal()) return formatarMes(refData);
    /* semana e colunas→unidades: a semana de domingo a sábado */
    var dom = inicioSemana(refData);
    var sab = new Date(dom);
    sab.setDate(sab.getDate() + 6);
    return formatarIntervalo(dom, sab);
  }

  /* os dias que a tela mostra (sem a hora): no Dia, o dia; no Mês, no Militares e no Colunas → Dias, o mês;
     na Semana e no Colunas → Unidades, a semana de domingo a sábado */
  function intervaloExibido() {
    var modo = modoAtual();
    if (modo === 'dia') {
      var dia = new Date(refData.getFullYear(), refData.getMonth(), refData.getDate());
      return { inicio: dia, fim: dia };
    }
    if (periodoMensal()) {
      return { inicio: new Date(refData.getFullYear(), refData.getMonth(), 1), fim: new Date(refData.getFullYear(), refData.getMonth() + 1, 0) };
    }
    var dom = inicioSemana(refData);
    var inicio = new Date(dom.getFullYear(), dom.getMonth(), dom.getDate());
    var fim = new Date(inicio);
    fim.setDate(fim.getDate() + 6);
    return { inicio: inicio, fim: fim };
  }

  function hojeSemHora() {
    var agora = new Date();
    return new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  }

  function periodoContemHoje() {
    var periodo = intervaloExibido();
    var hoje = hojeSemHora();
    return hoje >= periodo.inicio && hoje <= periodo.fim;
  }

  /* data padrão da impressão: no Dia, o dia exibido; nos outros modos, hoje se aparece na tela,
     senão o primeiro dia exibido */
  function dataPadraoImpressao() {
    return periodoContemHoje() ? hojeSemHora() : intervaloExibido().inicio;
  }

  /* o PDF das grades conforme a tela (null = o PDF do Dia, que vale no Dia e no Militares) */
  function formatoImpressao() {
    var modo = modoAtual();
    if (modo === 'mes') return subMesAtual() === 'calendario' ? 'calendario' : 'agenda';
    if (modo === 'colunas') return tipoColunasAtual() === 'unidades' ? 'colunas-unidades' : 'colunas-dias';
    return null;
  }

  /* Imprimir: as grades abrem o painel delas, que imprime o que está na tela (o mês ou a semana, as unidades
     na ordem da tela, as colunas e os filtros ligados); o Dia e o Militares, o "Imprimir escala" com a data
     padrão do que está na tela */
  function abrirImpressao() {
    if (!RosterWork.escalaAtualizando) { abrirImpressaoAgora(false); return; }
    var formato = formatoImpressao();
    var textos = RosterWork.mensagens.escala.impressao;
    /* com a fila ainda refazendo dias do período, o painel espera (o mês da tela; a semana, com folga) */
    var fim = periodoMensal() ? new Date(refData.getFullYear(), refData.getMonth() + 1, 0) : new Date(refData.getFullYear(), refData.getMonth(), refData.getDate() + 21);
    RosterWork.escalaAtualizando.aoImprimir(dataISO(fim), formato ? textos.grade.titulos[formato] : textos.titulo, abrirImpressaoAgora);
  }

  /* comAviso: a fila não terminou no limite da espera; o painel de impressão avisa que o período ainda pode mudar */
  function abrirImpressaoAgora(comAviso) {
    var formato = formatoImpressao();
    var aviso = comAviso ? { conferir: RosterWork.escalaAtualizando.conferirImpressao } : {};
    if (formato && RosterWork.escalasImpressaoGrade) {
      var daTela = formato === 'colunas-unidades' ? colunasUnidadesLigadas() : unidadesColuna();
      /* na página filtrada (o Sobreaviso e os Estágios), só as unidades dela, com o título dela, sem o Oficial de Área, a
         faixa da cobertura e a conferência da escala */
      var pf = paginaFiltrada();
      if (pf) daTela = pf.colunas(daTela);
      var M = pf ? pf.impressao() : null;
      var unidades = daTela.map(function (u) { return { unidade_id: u.id, nome: u.nome }; });
      /* a Op. Verão ainda manda o que é só dela (pf.imprimir: as companhias, a leitura e o Oficial de Praia) */
      RosterWork.escalasImpressaoGrade.abrir(Object.assign({
        formato: formato,
        data: new Date(refData.getFullYear(), refData.getMonth(), refData.getDate()),
        unidades: unidades,
        diasPorLinha: quantidadeColunas(),
        filtros: RosterWork.escalasFiltros ? RosterWork.escalasFiltros.resumo() : [],
        /* a Falta de gente sai como na tela: só com ela marcada nos Filtros */
        falta: !pf && !!(RosterWork.escalasFiltros && RosterWork.escalasFiltros.faltaDeGente())
      }, pf ? { titulo: M.titulo, prefixo: M.arquivo, semOficial: true, conferir: null,
        mostrar: { grafico: false, icones: true } } : {}, pf && pf.imprimir ? pf.imprimir(unidades) : {}, aviso));
      return;
    }
    if (RosterWork.escalasImpressao) RosterWork.escalasImpressao.abrir(Object.assign({ data: dataPadraoImpressao() }, aviso));
  }

  /* os meses da nota das cotas: os do período na tela (a semana pode pegar dois); a Minha escala não tem a nota */
  function mesesDaTela() {
    if (modoAtual() === 'minha') return [];
    var periodo = intervaloExibido();
    return [periodo.inicio, periodo.fim].map(function (d) {
      return dataISO(new Date(d.getFullYear(), d.getMonth(), 1));
    }).filter(function (mes, i, lista) { return lista.indexOf(mes) === i; });
  }

  /* o rótulo do período e o "Hoje", que só aparece quando o período da tela não contém hoje; a nota das cotas acompanha */
  function atualizarPeriodo() {
    var el = conteudo.querySelector('#escala-periodo-nome');
    if (el) el.textContent = textoPeriodo();
    mostrar('#escala-periodo-hoje', !periodoContemHoje());
    if (RosterWork.cotasAviso) RosterWork.cotasAviso.atualizar();
    if (RosterWork.escalaExtraServico) RosterWork.escalaExtraServico.atualizar();
  }

  /* "Hoje": volta ao período atual; a grade abre rolada em hoje */
  function voltarParaHoje() {
    refData = new Date();
    atualizarPeriodo();
    renderizarCorpo();
  }

  /* o 1º dia do mês vizinho do da tela (o deslize do mês: o nome e a leitura antecipada) */
  function mesVizinho(direcao) { return new Date(refData.getFullYear(), refData.getMonth() + direcao, 1); }

  function dataISO(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function navegar(direcao) {
    var modo = modoAtual();
    if (modo === 'dia') {
      refData.setDate(refData.getDate() + direcao);
    } else if (periodoMensal()) {
      /* navega por mês inteiro sem transbordar: em dia 29-31, setMonth sozinho pularia para o mês seguinte */
      var diaMes = refData.getDate();
      refData.setDate(1);
      refData.setMonth(refData.getMonth() + direcao);
      var ultimoDiaMes = new Date(refData.getFullYear(), refData.getMonth() + 1, 0).getDate();
      refData.setDate(Math.min(diaMes, ultimoDiaMes));
    } else {
      refData.setDate(refData.getDate() + direcao * 7);
    }
    atualizarPeriodo();
    return renderizarCorpo();
  }

  /* ---------- dados das unidades ---------- */

  async function carregarUnidades() {
    if (unidades) { montarUnidades(); return; }
    if (!obterToken()) return;
    unidadesFalharam = false;
    var falhou = false;
    try {
      var resp = await RosterWork.apiFetch('/rest/v1/rpc/buscar_unidades_ordenadas', {
        metodo: 'POST',
        corpo: {}
      });
      if (!resp.ok) { falhou = true; }
      else {
        var lista = await resp.json();
        if (Array.isArray(lista)) unidades = lista;
      }
    } catch (e) { falhou = true; }
    /* falha na leitura das unidades: para a forma da grade (desenhada depois, ela cobriria o aviso e travaria a área) e
       mostra o aviso; trocar de aba depois disso mostra o mesmo aviso (esperarUnidades) */
    if (falhou && !unidades) {
      unidadesFalharam = true;
      if (!naEscala()) return;
      if (RosterWork.escalasEsqueleto) RosterWork.escalasEsqueleto.parar();
      var corpo = conteudo.querySelector('.pagina-corpo');
      if (corpo) falhaDasUnidades(corpo);
      return;
    }
    montarUnidades();
  }

  /* busca do modo Militares pelo componente geral (espera da digitação, limpar e Enter): filtra as linhas da
     grade (o filtro em si vive no escalas-militares.js) */
  function ligarBuscaMilitares() {
    var caixa = conteudo.querySelector('#escala-busca-militares');
    /* a caixa de busca volta vazia a cada visita: zera o filtro que persiste no módulo, senão a grade abre filtrada com a busca em branco */
    if (window.RosterWork.escalasMilitares) RosterWork.escalasMilitares.filtrar('');
    if (!caixa || !window.RosterWork.busca) return;
    RosterWork.busca.criar({
      caixa: caixa,
      aoBuscar: function (termo) {
        if (window.RosterWork.escalasMilitares) RosterWork.escalasMilitares.filtrar(termo);
      }
    });
  }

  /* a navegação chama isto toda vez que a página de escalas é exibida */
  function iniciar(fragmento) {
    conteudo = fragmento;
    /* no treino da extra com passo a passo, a Escala abre no mês de treino, o mesmo da Extrajornada (geral-treino-extra.js);
       no treino livre, no mês de hoje */
    var mesDoTreino = !(RosterWork.treino && RosterWork.treino.livre()) && RosterWork.treinoExtra && RosterWork.treinoExtra.mes();
    refData = mesDoTreino ? new Date(mesDoTreino) : new Date();

    RosterWork.abas.ligar(conteudo.querySelector('#escala-modo-minha'), trocarModo);
    RosterWork.abas.ligar(conteudo.querySelector('#escala-modo-principal'), trocarModo);
    RosterWork.abas.ligar(conteudo.querySelector('#escala-modo-visoes'), trocarModo);
    RosterWork.abas.ligar(conteudo.querySelector('#escala-sub-mes'), function () { renderizarCorpo(); salvarVisao(); });
    RosterWork.abas.ligar(conteudo.querySelector('#escala-colunas-tipo'), function () { aplicarTipoColunas(); renderizarCorpo(); salvarVisao(); });
    RosterWork.abas.ligar(conteudo.querySelector('#escala-colunas-qtd'), function () { atualizarPeriodo(); renderizarCorpo(); salvarVisao(); });
    /* reabre na última visão usada antes de montar (sem piscar o Dia) */
    restaurarVisao();
    /* a volta de férias pedida pela Pendências: a Escala abre no mês dela, num modo com a grade, e o painel da volta abre
       quando a nota a lê (escalas-painel-volta.js) */
    var volta = RosterWork.escalasPainelVolta && RosterWork.referenciaPedida
      ? RosterWork.escalasPainelVolta.pedida(RosterWork.referenciaPedida('escalas')) : null;
    if (volta) {
      refData = volta.data;
      if (modoAtual() === 'minha') marcarAba('#escala-modos', 'data-modo', 'mes');
    }
    /* Colunas → Unidades: ligar/desligar uma unidade muda as colunas → re-renderiza; o painel do dia da unidade
       desligada fecha (geral-painel) */
    RosterWork.abas.ligar(conteudo.querySelector('#escala-unidades-abas'), function () {
      renderizarCorpo();
      if (RosterWork.painel) RosterWork.painel.conferirTela();
    });

    /* clicar numa célula da grade abre a gaveta de detalhes (ou, para quem administra o dia, a edição na própria célula,
       que começa limpa a cada entrada na Escala) */
    if (window.RosterWork.escalasCelulaEditar) RosterWork.escalasCelulaEditar.largar();
    /* o rascunho da Operação Verão do painel do dia também começa limpo, sem o rodapé próprio (op-verao-rascunho.js; na
       página Op. Verão, o op-verao.js já o ligou com o rodapé dela) */
    if (window.RosterWork.opVeraoRascunho && !RosterWork.opVeraoCelula.ativa()) {
      RosterWork.opVeraoRascunho.ligar(conteudo.querySelector('.pagina'), { naEscala: true });
    }
    if (window.RosterWork.escalasPainel) RosterWork.escalasPainel.ligar(conteudo);

    /* celular: o seletor de unidade da Agenda (componente geral-seletor-unidade.js) */
    if (window.RosterWork.seletorUnidade) RosterWork.seletorUnidade.iniciar(conteudo);

    /* celular, Minha escala e Mês (Agenda e Calendário): puxar o calendário ou a grade para o lado troca de mês,
       deslizando; as setas também (geral-deslizar.js) */
    var deslize = window.RosterWork.deslizar ? RosterWork.deslizar.ligar(conteudo.querySelector('.pagina-corpo'), {
      area: '.escala-mes, .geral-calendario-mes, .escala-minha-calendario',
      /* com mudança não salva na célula da grade, o mês não troca pelo dedo (as setas perguntam antes) */
      ativo: function () {
        return !!(RosterWork.celular && RosterWork.celular()) && (modoAtual() === 'mes' || modoAtual() === 'minha')
          && !(RosterWork.escalasCelulaEditar && RosterWork.escalasCelulaEditar.pendente());
      },
      destino: function (direcao) { return RosterWork.deslizar.nomeMes(mesVizinho(direcao), refData); },
      antecipar: function (direcao) {
        var mes = mesVizinho(direcao);
        if (modoAtual() === 'minha') {
          if (RosterWork.escalasMinha) RosterWork.escalasMinha.antecipar(mes);
          return;
        }
        /* o mesmo período que a tela vai pedir: no Calendário, a grade inteira (com os dias de outro mês das pontas) */
        var faixa = subMesAtual() === 'calendario' && RosterWork.geralCalendarioMes ? RosterWork.geralCalendarioMes.periodo(mes)
          : { inicio: mes, fim: new Date(mes.getFullYear(), mes.getMonth() + 1, 0) };
        if (RosterWork.escalasDados) RosterWork.escalasDados.antecipar(unidadesColuna().map(function (c) { return c.id; }),
          dataISO(faixa.inicio), dataISO(faixa.fim));
      },
      ir: function (direcao) { return Promise.resolve(navegar(direcao)); }
    }) : null;
    /* a troca de período pelas setas, pelo Hoje e pelo calendário: o painel aberto é do período antigo e fecha antes;
       com mudança não salva, o aviso de sempre e o período só muda no Descartar (geral-painel) */
    function trocarPeriodo(trocar) {
      function seguir() {
        if (RosterWork.painel) RosterWork.painel.antesDeMudarTela(trocar);
        else trocar();
      }
      /* o dia mexido na célula da grade é do período de agora: com mudança não salva, o mesmo aviso antes */
      if (RosterWork.escalasCelulaEditar) RosterWork.escalasCelulaEditar.antesDeMudar(seguir);
      else seguir();
    }
    function irPelaSeta(direcao) { trocarPeriodo(function () { if (!deslize || !deslize.ir(direcao)) navegar(direcao); }); }
    /* o dia da volta de férias à vista (o Simular a escala): fora do período da tela, ele passa a ser o do dia, como pelo
       calendário; depois(), com a grade nova */
    function irParaDia(iso, depois) {
      var p = String(iso).split('-'), d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])), atual = intervaloExibido();
      if (d >= atual.inicio && d <= atual.fim) { depois(); return; }
      trocarPeriodo(function () {
        refData = d;
        atualizarPeriodo();
        Promise.resolve(renderizarCorpo()).then(depois, depois);
      });
    }

    /* busca do modo Militares; filtros e busca da grade (escalas-filtros.js); o botão Legenda (molde geral) */
    ligarBuscaMilitares();
    if (window.RosterWork.escalasFiltros) RosterWork.escalasFiltros.iniciar(conteudo, modoAtual);
    if (window.RosterWork.legenda) RosterWork.legenda.montar(conteudo.querySelector('#escala-legenda-grade'));

    var btnAnterior = conteudo.querySelector('#escala-periodo-anterior');
    var btnProximo = conteudo.querySelector('#escala-periodo-proximo');
    var btnHoje = conteudo.querySelector('#escala-periodo-hoje');
    if (btnAnterior) btnAnterior.addEventListener('click', function () { irPelaSeta(-1); });
    if (btnProximo) btnProximo.addEventListener('click', function () { irPelaSeta(1); });
    if (btnHoje) {
      btnHoje.addEventListener('click', function () {
        trocarPeriodo(function () {
          voltarParaHoje();
          /* o botão some: o foco continua no período (quem usa o teclado não volta ao começo da página) */
          if (document.activeElement === btnHoje) {
            var nome = conteudo.querySelector('#escala-periodo-nome');
            if (nome) nome.focus();
          }
        });
      });
    }

    /* Imprimir: abre o painel conforme a aba (abrirImpressao) */
    var btnImprimir = conteudo.querySelector('#escala-imprimir');
    if (btnImprimir) btnImprimir.addEventListener('click', abrirImpressao);

    /* as unidades lado a lado ou uma embaixo da outra: o clique troca, grava a escolha e redesenha o calendário */
    if (RosterWork.visaoGrade) RosterWork.visaoGrade.ligarDisposicao(conteudo.querySelector('#escala-disposicao'), renderizarCorpo);

    /* o tamanho dos calendários: o botão da barra e o Ctrl e a roda do mouse em cima do calendário (geral-calendario-tamanho.js) */
    if (RosterWork.calendarioTamanho) {
      RosterWork.calendarioTamanho.montar(conteudo.querySelector('#escala-tamanho'));
      RosterWork.calendarioTamanho.ligar(conteudo);
    }

    /* clicar no rótulo do período abre o calendário; o dia escolhido vira a referência */
    var rotuloPeriodo = conteudo.querySelector('#escala-periodo-nome');
    if (rotuloPeriodo && window.RosterWork.calendario) {
      window.RosterWork.calendario.ligar(rotuloPeriodo, {
        ancora: conteudo.querySelector('.geral-periodo'),
        obterModo: function () {
          var modo = modoAtual();
          if (periodoMensal()) return 'mes';
          if (modo === 'semana' || modo === 'colunas') return 'semana';
          return 'dia';
        },
        obterData: function () { return refData; },
        aoEscolher: function (data) {
          trocarPeriodo(function () {
            refData = data;
            atualizarPeriodo();
            renderizarCorpo();
          });
        }
      });
    }

    /* re-monta as abas de unidade quando o seletor aplica uma nova seleção */
    if (!ouvinteRegistrado) {
      ouvinteRegistrado = true;
      window.addEventListener('rosterwork_units_changed', montarUnidades);
      /* salvou no painel → atualiza só a célula afetada na grade ativa (Mês ou Semana);
         cada grade só age se estiver na tela naquele momento. O Salvar só do Dia já lê o dia em todas as colunas
         (soDoDia; escalas-dia-na-grade.js), e o que relê a grade inteira com os dias salvos já certos não lê o dia à
         parte (certos; escalas-painel-salvar.js) */
      window.addEventListener('rosterwork_escala_salva', function (e) {
        var d = e.detail || {};
        if (d.unidadeId == null || !d.iso || d.soDoDia || d.certos) return;
        if (window.RosterWork.escalaAtualizando) RosterWork.escalaAtualizando.salvou(d.unidadeId, d.iso);
      });
      /* mudança de ciclo (Contínuos) afeta muitos dias → re-renderiza a grade inteira; aoTerminar: a grade nova na tela */
      window.addEventListener('rosterwork_escala_recarregar', function (e) {
        var fim = Promise.resolve(renderizarCorpo());
        if (e.detail && e.detail.aoTerminar) fim.then(e.detail.aoTerminar, e.detail.aoTerminar);
      });
      /* o rascunho do painel do dia mudou (ou foi descartado): a tela lê de novo, com a prévia enquanto há mudança. Mudou
         um dia só: só ele lê de novo (escalas-dia-na-grade.js); senão, o período, com a grade na tela e o rodapé avisando */
      var previaDaGrade = 0;
      window.addEventListener('rosterwork_escala_previa', function (e) {
        if (!naEscala()) return;
        var dia = RosterWork.escalasDiaNaGrade;
        if (dia && dia.previa(e.detail && e.detail.dias)) return;
        var salvar = RosterWork.escalasPainelSalvar, minha = ++previaDaGrade;
        if (salvar) salvar.mostrarRelendo(true);
        /* a grade nova: o dia aberto no painel volta a ficar selecionado depois de desenhada (a prévia pode demorar) */
        function desenhada() {
          if (RosterWork.escalasPainel && RosterWork.escalasPainel.remarcar) RosterWork.escalasPainel.remarcar();
          if (salvar && minha === previaDaGrade) salvar.mostrarRelendo(false);
        }
        Promise.resolve(renderizarCorpo()).then(desenhada, desenhada);
      });
      /* o celular girou e passou do corte (ou voltou): a visão e a faixa se refazem para a largura nova */
      var eraCelular = !!(RosterWork.celular && RosterWork.celular());
      window.addEventListener('resize', function () {
        var ehCelular = !!(RosterWork.celular && RosterWork.celular());
        if (ehCelular === eraCelular) return;
        eraCelular = ehCelular;
        if (!naEscala()) return;
        caberNoCelular();
        aplicarModo();
      });
    }

    /* a Escala sai na hora para QUALQUER pessoa, com a borda amarela nos dias que ainda podem mudar (escalas-atualizando.js) */
    if (window.RosterWork.escalaAtualizando) {
      RosterWork.escalaAtualizando.ligar({
        conteudo: conteudo, colunas: unidadesColuna, modo: modoAtual, naTela: naEscala, redesenhar: renderizarCorpoAgora,
        unidades: function () { return unidades; },
        data: function () { return refData; }
      });
    }
    /* as cotas que faltam distribuir, embaixo da barra, com o botão e o X */
    if (RosterWork.cotasAviso) RosterWork.cotasAviso.ligar(conteudo.querySelector('#escala-cotas-aviso'), mesesDaTela, { acoes: true });
    /* quem está de serviço e de extra no mesmo horário, embaixo da nota das cotas (no Mês e no Colunas) */
    if (RosterWork.escalaExtraServico) {
      RosterWork.escalaExtraServico.ligar(conteudo.querySelector('#escala-extra-servico-aviso'), {
        visivel: function () { var modo = modoAtual(); return modo === 'mes' || modo === 'colunas'; },
        unidades: unidadesColuna,
        periodo: function () { var p = intervaloExibido(); return { inicio: dataISO(p.inicio), fim: dataISO(p.fim) }; },
        nomeUnidade: function (id) { var u = (unidades || []).filter(function (x) { return +x.unidade_id === +id; })[0]; return u ? u.nome : ''; }
      });
    }
    /* a lista das alterações não salvas do rodapé largo: o pelotão no título de cada dia */
    if (RosterWork.escalasRodapeAlteracoes) {
      RosterWork.escalasRodapeAlteracoes.ligar({
        nomeUnidade: function (id) { var u = (unidades || []).filter(function (x) { return +x.unidade_id === +id; })[0]; return u ? u.nome : ''; }
      });
    }
    /* a volta de férias ou de afastamento sem guarnição, no alto: a nota amarela com o Simular a escala (no Mês, no
       Militares e no Colunas; não nas páginas filtradas) */
    if (RosterWork.escalasPainelVolta) {
      RosterWork.escalasPainelVolta.ligar(conteudo.querySelector('#escala-volta-aviso'), {
        visivel: function () { return modoAtual() !== 'minha' && !paginaFiltrada(); },
        unidades: unidadesColuna,
        irPara: irParaDia
      });
    }
    /* estado inicial (a última visão usada, ou o Dia do HTML) + preenche o período; com as unidades já lidas, quem
       desenha é o carregarUnidades logo abaixo (montarUnidades), para a grade ser lida uma vez só */
    aplicarModo(!!unidades);
    carregarUnidades();   // popula as abas de unidade em segundo plano
  }

  /* a companhia de uma unidade (o pai do pelotão, ou ela mesma), da hierarquia já lida: { id, nome, cidade }; null fora
     de companhia ou antes da leitura (o lápis do Oficial de Área na Central do pelotão; escalas-painel-editar.js) */
  function companhiaDe(unidadeId) {
    if (!unidades) return null;
    var porId = {};
    unidades.forEach(function (u) { porId[String(u.unidade_id)] = u; });
    var u = porId[String(unidadeId)];
    var cia = u && (u.tipo === 'PEL' ? porId[String(u.unidade_pai_id)] : u);
    return cia && (cia.tipo === 'CIA' || cia.tipo === 'CIBM') ? { id: cia.unidade_id, nome: cia.nome, cidade: cia.cidade || '' } : null;
  }

  window.RosterWork.paginas.escalas = { iniciar: iniciar, companhiaDe: companhiaDe };
})();
