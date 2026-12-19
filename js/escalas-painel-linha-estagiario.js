/* ============================================================
   ESCALAS — o Estagiário no lugar da viatura (o grupo dele no Editar
   os militares, escalas-painel-posto-militares.js, e o lugar vazio da
   viatura nova; só admin), dentro do cartão da linha
   (escalas-painel-linha.js), no lugar do Quem cobre
   (escalas-painel-linha-cobrir.js) e com a mesma API:
   - o Militar, sem a Unidade: só os estagiários dos estágios desta
     viatura (as Funções e postos do estágio no dia), os de serviço
     neste dia primeiro e os de folga depois (escalas-painel-quem.js ›
     itensCobrir);
   - de folga: o Horário (o da vaga), e ele entra como no Adicionar
     estagiário (sem o banco de horas: as horas são só registro), com
     o posto dele nesta viatura (escalas-estagio-posto.js);
   - de serviço neste dia: o cartão segue (aoDoDia), sem o Horário
     (ele fica nesta viatura no serviço todo) e com o Onde ele já
     está; colocar põe no posto dele esta viatura e os lugares
     marcados, e ele deixa os desmarcados.
   API: RosterWork.escalasPainelLinhaEstagiario
     linhasNaViatura(posto) -> [{ estagio, funcao }] (as linhas das Funções e postos dos estágios do dia nesta viatura)
     criar(cfg) -> { jeito(), candidato(), janelas(), desenhar(), pronto(), aplicar(), efeito(), escolher(item) } (cfg = a do
       Quem cobre)
     ler(linha, periodos), lista(linha, periodos, resp, dados) (as do Quem cobre, só com os estagiários da viatura)
     colocar(fa, c, ficam) (o de serviço neste dia, dentro do ao vivo do cartão)
     podeTirar(posto, cpf), tirar(posto, cpf) (a lixeira do Editar os militares: só o posto que o administrador escolheu)
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var conta = 0;   // nome único para o campo de cada cartão

  /* Chefe de Socorro e Oficial de Área: a função especial vai junto com quem a tem */
  var PAPEL = /^(chefe de socorro|oficial de área)$/i;

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function Q() { return RosterWork.escalasPainelQuem; }
  function P() { return RosterWork.escalasEstagioPosto; }
  function msg() { return RosterWork.mensagens.escala; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function mostra(no, sim) { no.classList.toggle('oculto', !sim); }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function mesmoPosto(a, b) { return !!a && !!b && a.tipo === b.tipo && String(a.id) === String(b.id); }

  /* as linhas das Funções e postos dos estágios da unidade no dia que caem nesta viatura: [{ estagio, funcao }] */
  function linhasNaViatura(posto) {
    var dados = ed().dados() || {}, r = [];
    (dados.estagios_unidade || []).forEach(function (e) {
      (e.funcoes || []).forEach(function (l) {
        if (l.funcao && mesmoPosto(ed().acharPosto(l.posto, l.posto, dados), posto)) r.push({ estagio: String(e.id), funcao: l.funcao });
      });
    });
    return r;
  }

  /* as linhas do estágio de quem está de serviço no dia (as dele na leitura do dia, ou as do estágio dele) */
  function linhasDe(cpf, dados) {
    var dele = (dados.estagios || {})[cpf];
    if (dele && dele.length) return dele;
    var id = String((dados.estagio_de || {})[cpf]);
    return ((dados.estagios_unidade || []).filter(function (e) { return String(e.id) === id; })[0] || {}).funcoes || [];
  }

  /* os índices do posto dele (escalasEstagioPosto.postos): o primeiro desta viatura e os lugares em que ele continua */
  function indicesDe(lista, posto, ficam) {
    var aqui = -1;
    lista.forEach(function (v, i) { if (aqui < 0 && mesmoPosto(v.posto, posto)) aqui = i; });
    return lista.map(function (v, i) { return i === aqui || (ficam || []).indexOf(v.chave) >= 0 ? i : -1; })
      .filter(function (i) { return i >= 0; });
  }

  /* quem pode entrar, do banco (como no Quem cobre) */
  function vagaDaLinha(linha, periodos) {
    return { viatura_id: linha.posto.id, instalacao_id: null, funcao: (linhasNaViatura(linha.posto)[0] || {}).funcao || null,
      periodos: (periodos || []).map(copiar), cpf: null };
  }
  function ler(linha, periodos) {
    var api = ed();
    return RosterWork.escalasDados.disponiveis(api.unidadeId(), api.iso(), api.unidadeId(), vagaDaLinha(linha, periodos));
  }
  /* essa lista como a tela mostra o dia (dados: escalasPainelQuem.comoNaTela), só com os estagiários dos estágios desta
     viatura */
  function lista(linha, periodos, resp, dados) {
    var ids = linhasNaViatura(linha.posto).map(function (l) { return l.estagio; });
    /* o de folga, pelo estágio dele; o de serviço, pelo da leitura do dia (quem já está nesta viatura e quem serve em outro
       pelotão ficam de fora) */
    function doEstagio(c) {
      if (c.grupo === 'folga') return !!c.estagio && ids.indexOf(String(c.estagio_id)) >= 0;
      if (c.grupo === 'posto' || c.grupo === 'outro_pelotao') return false;
      return ids.indexOf(String(((ed().dados() || {}).estagio_de || {})[c.cpf])) >= 0;
    }
    /* o de serviço fica nesta viatura nas horas do serviço dele: o serviço fora das horas da vaga não o impede */
    function noServicoDele(c) {
      return c.grupo !== 'folga' && c.motivo && c.motivo.codigo === 'horario' ? Object.assign({}, c, { pode: true, motivo: null }) : c;
    }
    return Q().comoNaTela(resp, vagaDaLinha(linha, periodos), dados).filter(doEstagio).map(noServicoDele);
  }

  function criar(cfg) {
    var api = ed(), q = cfg.q, linha = cfg.cfg;
    var uid = String(api.unidadeId());
    /* item/c = o estagiário escolhido; jeito = 'folga' | 'dia' (de serviço neste dia: o cartão segue) */
    var est = { item: null, c: null, jeito: null };

    /* o campo do Militar (o já escolhido, cfg.escolhido, entra sem ele) */
    function montarCampo() {
      var inp = q('.escala-linha-combo input');
      inp.id = 'escala-linha-estagiario-campo-' + (++conta);
      var combo = RosterWork.comboMilitar.criar(inp, q('.escala-linha-combo .dropdown-menu'), {
        atual: function () { return est.item; },
        aoEscolher: escolher,
        textos: { semNinguem: L().ninguemPode, filtroVazio: msg().ninguemEncontrado }
      });
      combo.habilitar(false);
      combo.definir(L().carregando, true);
      ler(linha, cfg.original).then(function (resp) {
        if (!inp.isConnected) return;
        if (!resp) { combo.definir(msg().falhaCarregar, true); RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.falha.frase(msg().falhaCarregar) }); return; }
        combo.preencher(Q().itensCobrir(lista(linha, cfg.original, resp), uid, uid, cfg.unidadeNome, { todas: true }));
      });
    }
    if (!cfg.escolhido) montarCampo();

    /* o de serviço neste dia segue o cartão; o de folga, o Horário daqui. O escolhido aparece na grade, mesmo com o filtro
       escondendo os estagiários (como no Adicionar estagiário) */
    function escolher(item) {
      est.item = item; est.c = item.c || null; est.jeito = item.situacao || null;
      if (RosterWork.escalasFiltros && RosterWork.escalasFiltros.mostrarSituacao) RosterWork.escalasFiltros.mostrarSituacao('estagio');
      if (est.jeito === 'dia') { cfg.aoDoDia(item); return; }
      cfg.aoQuem();
    }

    /* o Horário só para quem está de folga */
    function desenhar() { mostra(q('.escala-linha-horario'), est.jeito !== 'dia'); }

    /* de folga, ele entra nas horas da vaga (o Horário dentro delas) */
    function janelas() { return cfg.original.map(copiar); }

    /* de folga: entra como no Adicionar estagiário, nas horas do Horário, com o posto dele nesta viatura; o lugar deixa
       de ser aberto */
    function aplicar() {
      var dados = api.dados(), c = est.c, linhas = c.estagio_funcoes || [];
      api.aplicarColocacao({ cpf: c.cpf, periodos: cfg.periodos().map(copiar), sistema: true, refazer: true,
        pontual: { contabilizar: false, estagio_id: c.estagio_id } });
      P().aplicar(c.cpf, indicesDe(P().postos(linhas, dados), linha.posto, []), linhas, dados);
      api.tirarAberta(linha.posto, linha.funcao);
    }

    return {
      escolher: escolher,
      jeito: function () { return est.jeito; },
      candidato: function () { return est.c; },
      janelas: janelas,
      desenhar: desenhar,
      pronto: function () { return est.jeito === 'folga'; },
      aplicar: aplicar,
      efeito: function () { return null; }
    };
  }

  /* o de serviço neste dia (dentro do ao vivo do cartão): no posto dele, esta viatura e os lugares marcados do Onde ele já
     está (ficam); dos desmarcados fora dos postos do estágio, ele sai. O lugar deixa de ser aberto */
  function colocar(fa, c, ficam) {
    var api = ed(), dados = api.dados() || {}, linhas = linhasDe(c.cpf, dados), lista = P().postos(linhas, dados);
    ficam = ficam || [];
    api.funcoesDoMilitar(c.cpf).forEach(function (e) {
      var chave = Q().chaveLugar(e.posto.tipo, e.posto.id, e.funcao);
      if (PAPEL.test(e.funcao) || ficam.indexOf(chave) >= 0 || lista.some(function (v) { return v.chave === chave; })) return;
      (e.periodos.length ? e.periodos : [{ hi: '08:00', hf: '08:00' }]).forEach(function (per) { api.deixarFuncao(c.cpf, e.posto, e.funcao, per); });
    });
    P().aplicar(c.cpf, indicesDe(lista, fa.posto, ficam), linhas, dados);
    api.tirarAberta(fa.posto, fa.funcao);
  }

  /* a lixeira do Editar os militares: só de quem o administrador pôs nesta viatura (quem está nela pelo rodízio muda de
     posto pelo Mudar onde fica). Ele fica nos outros postos escolhidos para ele; sem outro, volta ao rodízio, e quem entrou
     no dia de folga e ainda não foi salvo sai do dia */
  function podeTirar(posto, cpf) {
    var onde = (ed().rascunho().estagio_onde || {})[cpf] || [];
    return onde.some(function (o) { return String(o.posto) === String(posto.id); });
  }
  function tirar(posto, cpf) {
    var dados = ed().dados() || {}, linhas = linhasDe(cpf, dados), lista = P().postos(linhas, dados);
    var ficam = (P().inicial(cpf, linhas, dados) || []).filter(function (i) { return !mesmoPosto(lista[i].posto, posto); });
    P().aplicar(cpf, ficam, linhas, dados);
    var api = ed(), entrou = api.rascunho().pontuais.some(function (x) { return x.cpf === cpf; });
    if (!ficam.length && entrou && !api.pontualSalvo(cpf)) api.tirarPontual(cpf);
  }

  window.RosterWork.escalasPainelLinhaEstagiario = { linhasNaViatura: linhasNaViatura, criar: criar, ler: ler, lista: lista,
    colocar: colocar, podeTirar: podeTirar, tirar: tirar };
})();
