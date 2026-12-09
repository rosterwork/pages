/* ============================================================
   ESCALAS — Trazer de outra unidade (o remanejamento; só admin): o
   Editar o dia do painel e o pelotão da célula da grade, na caixa 2
   (escalas-celula-editar-acoes.js). Em quais unidades fica quem já
   está no dia muda pelo Editar em quais unidades fica
   (escalas-painel-unidades.js).
   Remanejar é levar o serviço do dia de um militar de uma unidade
   da companhia para outra, só naquele dia: aqui, de outra que você
   administra para esta. O serviço continua sendo dele, com a mesma
   origem (ciclo, troca, pontual ou extra): não é folga nem mexe no
   banco de horas; a extra muda de lugar pela Extrajornada (o
   relatório de ajustes). Em troca, alguém desta unidade faz o
   caminho contrário.
   Perguntas, uma depois da outra (Guia visual › Ações e perguntas), só
   as que valem e sem o que o sistema já sabe: Quem vem (quem está de
   serviço nas outras unidades, um grupo por unidade, com o ícone de
   origem e o serviço dele), o Horário (os dois campos, já com o serviço
   inteiro; mudados, só essa parte vem e o resto fica: só no serviço
   pela guarnição ou por troca, num horário só e sem extra), Em troca (no
   mesmo horário), Na unidade de origem (sem troca, sem extra e com o
   serviço inteiro: sai ou fica nas duas) e um Onde fica para cada
   militar que entra numa unidade, nas horas que vão
   (escalas-painel-onde.js, sem a nota do que acontece com quem está em
   volta: o dia é refeito ao salvar); embaixo, a linha Conferindo a
   mudança e a recusa (escalas-painel-remanejar-conferir.js: o banco
   confere numa prévia das duas unidades). O dia das outras unidades vem
   da mesma leitura do painel (ler_distribuicao_dia), com o rascunho no
   dia que ele toca, num ensaio só (escalas-dados.js ›
   lerDiasComRascunho). As listas ficam em
   escalas-painel-remanejar-listas.js. Sem botão próprio: com tudo
   respondido, o remanejamento entra no rascunho do Dia ao vivo
   (escalas-painel-editar.js › aoVivo); depois da primeira resposta, a
   resposta pela metade e a recusa desligam o Salvar. Depois de salvo,
   desfaz-se pelo Devolver (o lápis de quem foi para outra unidade, na
   aba Funções), pelo Remover do dia ou pelo Editar em quais unidades
   fica.
   API: RosterWork.escalasPainelRemanejar.criar(pendurar) (as
   perguntas: pendurar(tela) põe a tela na página; devolve
   { pelaMetade(), marcarFalta() }), podeTrazer() (você administra outra
   unidade da companhia), prepararUnidades() e unidadesProntas() (as
   unidades da companhia, lidas uma vez, para o menu da linha e a caixa
   da célula) e unidadesDaCompanhia(companhia) (as dela que você
   administra; vazia antes de lidas).
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var conta = 0;   // nome único para os rádios e os campos de cada abertura

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function msg() { return RosterWork.mensagens.escala; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }
  function mostra(no, sim) { no.classList.toggle('oculto', !sim); }

  function ligarRadios(caixa, aoEscolher) {
    var nome = 'escala-remanejar-' + (++conta);
    var radios = caixa.querySelectorAll('input[type="radio"]');
    [].forEach.call(radios, function (r) {
      r.name = nome;
      r.addEventListener('change', function () { if (r.checked) aoEscolher(r.value); });
    });
    return function marcar(valor) { [].forEach.call(radios, function (r) { r.checked = r.value === valor; }); };
  }

  /* as listas, as contas e o caminho de volta (escalas-painel-remanejar-listas.js) */
  function R() { return RosterWork.escalasPainelRemanejarListas; }

  var unidadesLidas = null;   // as unidades da companhia (uma leitura por sessão), para o menu da linha
  var lendoUnidades = null;   // a leitura em curso (várias linhas pedem ao mesmo tempo: uma leitura só)

  function prepararUnidades() {
    if (unidadesLidas) return Promise.resolve(unidadesLidas);
    if (!lendoUnidades) {
      lendoUnidades = R().lerUnidades().then(function (lista) { lendoUnidades = null; if (lista) unidadesLidas = lista; return lista; });
    }
    return lendoUnidades;
  }

  /* você administra outra unidade da companhia do dia (o Trazer de outra unidade do pelotão na célula da grade) */
  function podeTrazer() {
    var api = ed(), d = api.dados();
    return !!d && !!unidadesLidas && R().outrasDe(unidadesLidas, d.contexto_id, api.unidadeId()).length > 0;
  }

  /* as unidades da companhia que você administra, com a companhia (as caixas do Editar em quais unidades fica) */
  function unidadesDaCompanhia(companhia) { return R().outrasDe(unidadesLidas, companhia, null); }

  /* as perguntas numa tela; pendurar(tela) põe a tela na página (a caixa 2), antes da primeira resposta. Devolve o que a
     caixa usa: pelaMetade() (depois da primeira resposta, falta uma ou o banco recusa: a caixa segura o clique fora) e
     marcarFalta() */
  function criar(pendurar) {
    var api = ed(), H = api.horas;
    var dados = api.dados();
    if (!dados) return null;
    var uid = api.unidadeId(), iso = api.iso(), companhia = dados.contexto_id;
    /* origem: a unidade de quem vem; outraDados: a leitura do dia dela; item: quem vem; parte: o horário que vem ({ hi, hf };
       nulo, o serviço inteiro); troca: 'sim' | 'nao'; itemTroca: quem faz o caminho contrário; sai: 'sai' | 'fica' */
    var est = { origem: null, outraDados: null, item: null, parte: null, troca: null, itemTroca: null, sai: null };
    var diasOutras = {};       // a leitura do dia de cada outra unidade (unidade_id -> dados), para o Quem vem
    var respondeu = false;     // a pessoa já respondeu alguma pergunta (antes disso, nada fica pela metade)
    var metade = false, recusa = false;   // a resposta de agora: depois da primeira resposta, falta uma; o banco recusa
    var tela = null, el = {}, combo = null, comboTroca = null, ondes = {}, pedido = 0, aquiNome = '', outras = [], conf = null;
    var unidadesChegaram = false;   // as unidades da companhia já chegaram (antes disso, sem o aviso)

    function outra() { return est.origem; }

    /* ---------- o horário ---------- */

    /* o serviço de quem vem, num horário só ({ hi, hf }, ou null) */
    function servico() {
      if (!est.item) return null;
      var js = est.item.janelas;
      return js.length === 1 ? { hi: js[0].hi, hf: js[0].hf } : null;
    }

    /* o Horário vale para o serviço pela guarnição ou por troca, num horário só e sem extra (os outros vão inteiros) */
    function horarioVale() {
      var js = est.item ? est.item.janelas : [];
      return js.length === 1 && ['sistema', 'base', 'saida', 'troca'].indexOf(js[0].origem) >= 0;
    }

    /* a parte dentro do serviço dele, com o começo antes do fim */
    function parteOk() {
      if (!est.parte) return true;
      var s = servico();
      if (!s) return false;
      var f = H.faixa(est.parte), w = H.faixa(s);
      return f[1] > f[0] && f[0] >= w[0] && f[1] <= w[1];
    }

    /* um campo mudou: a parte que vem (o serviço inteiro de novo volta a ser nulo) */
    function mudarParte(hi, hf) {
      var s = servico();
      if (!s) return;
      respondeu = true;
      var p = est.parte || { hi: s.hi, hf: s.hf };
      p = { hi: hi || p.hi, hf: hf || p.hf };
      est.parte = p.hi === s.hi && p.hf === s.hf ? null : p;
      if (est.parte) est.sai = null;
      atualizar();
    }

    /* os dois campos, com as horas do serviço dele (em vermelho, a parte fora dele) */
    function montarHorario() {
      var s = servico();
      el.periodo.textContent = '';
      if (!s) return;
      var p = est.parte || s;
      var linha = RosterWork.horario.linha({ hi: p.hi, hf: p.hf, opcoes: H.opcoesHoras([s]), erro: !parteOk(), semAcoes: true,
        aoInicio: function (h) { mudarParte(h, null); }, aoFim: function (h) { mudarParte(null, h); } });
      if (linha) el.periodo.appendChild(linha);
    }

    /* ---------- leitura ---------- */

    /* o dia de cada outra unidade, lidos juntos, para o Quem vem (quem está de serviço lá, um grupo por unidade) */
    function lerOutras() {
      var meu = ++pedido;
      combo.esvaziar();
      combo.habilitar(false);
      combo.definir(L().carregando, true);
      var ids = outras.map(function (u) { return u.unidade_id; });
      RosterWork.escalasDados.lerDiasComRascunho(ids, iso).then(function (porUnidade) {
        if (meu !== pedido || !tela.isConnected) return;
        var ds = outras.map(function (u) { return porUnidade ? porUnidade[u.unidade_id] : null; });
        if (ds.some(function (d) { return !d; })) {
          RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.falha.frase(msg().falhaCarregar) });
          combo.definir(msg().falhaCarregar, true);
          return;
        }
        var lista = [];
        outras.forEach(function (u, i) {
          diasOutras[u.unidade_id] = ds[i];
          var itens = R().deServico(ds[i]).map(function (it) { it.unidade = u; return it; });
          if (itens.length) lista = lista.concat([{ titulo: u.nome }], itens);
        });
        combo.preencher(lista);
        atualizar();
      });
    }

    /* a lista do Em troca (quem faz o caminho contrário sai daqui), fora quem vem */
    function preencherTroca() {
      if (outra()) comboTroca.preencher(R().deServico(dados).filter(function (i) { return !est.item || i.cpf !== est.item.cpf; }));
      else comboTroca.esvaziar();
    }

    /* ---------- montagem ---------- */

    function criarCombo(caixa, cfg) {
      var inp = caixa.querySelector('input');
      inp.id = 'escala-remanejar-campo-' + (++conta);
      return RosterWork.comboMilitar.criar(inp, caixa.querySelector('.dropdown-menu'), cfg);
    }

    tela = RosterWork.tpl('tpl-escala-remanejar');
    if (!tela) return null;
    var q = function (s) { return tela.querySelector(s); };
    el = {
      vazio: q('.escala-remanejar-vazio'), quem: q('.escala-remanejar-quem'),
      combo: q('.escala-remanejar-combo'), servico: q('.escala-remanejar-servico'),
      horario: q('.escala-remanejar-horario'), periodo: q('.escala-remanejar-periodo'),
      troca: q('.escala-remanejar-troca'), trocaPergunta: q('.escala-remanejar-troca-pergunta'),
      trocaCampo: q('.escala-remanejar-troca-campo'), trocaCombo: q('.escala-remanejar-troca-combo'),
      sai: q('.escala-remanejar-sai'), saiPergunta: q('.escala-remanejar-sai-pergunta'),
      saiSim: q('.escala-remanejar-sai-sim'), saiNao: q('.escala-remanejar-sai-nao'),
      ondes: q('.escala-remanejar-ondes'),
      conferindo: q('.escala-remanejar-conferindo'), erro: q('.escala-remanejar-erro')
    };
    /* o banco confere (escalas-painel-remanejar-conferir.js) */
    conf = RosterWork.escalasPainelRemanejarConferir.criar({
      el: el, iso: iso, outra: outra,
      outraDados: function () { return est.outraDados; },
      vivo: function () { return tela.isConnected; },
      aoConferir: function () { atualizar(true); }
    });
    el.marcarTroca = ligarRadios(el.troca, function (v) {
      respondeu = true;
      est.troca = v;
      if (v === 'nao') est.itemTroca = null;
      if (v === 'sim') est.sai = null;
      atualizar();
    });
    el.marcarSai = ligarRadios(el.sai, function (v) { respondeu = true; est.sai = v; atualizar(); });
    combo = criarCombo(el.combo, {
      atual: function () { return est.item; },
      aoEscolher: escolherQuem,
      aoPerder: function () { est.item = null; },
      textos: { semNinguem: L().ninguemDisponivel, filtroVazio: msg().ninguemEncontrado }
    });
    comboTroca = criarCombo(el.trocaCombo, {
      atual: function () { return est.itemTroca; },
      aoEscolher: function (item) { respondeu = true; est.itemTroca = item; atualizar(); },
      aoPerder: function () { est.itemTroca = null; },
      textos: { semNinguem: L().ninguemNaUnidade, filtroVazio: msg().ninguemEncontrado }
    });

    /* ---------- as respostas ---------- */

    /* quem vem (a unidade dele passa a ser a origem); o que dependia dele recomeça */
    function escolherQuem(item) {
      respondeu = true;
      est.item = item;
      est.parte = null;
      est.itemTroca = null;
      est.sai = null;
      el.marcarSai(null);
      var outraUnidade = !est.origem || String(est.origem.unidade_id) !== String(item.unidade.unidade_id);
      est.origem = item.unidade;
      est.outraDados = diasOutras[item.unidade.unidade_id] || null;
      if (outraUnidade) { est.troca = null; el.marcarTroca(null); }
      preencherTroca();
      atualizar();
    }

    /* ---------- desenho ---------- */

    /* quem entra em cada unidade, cada um com o seu Onde fica: [{ chave, item, dados, unidade }] */
    function entradas() {
      var lista = [], outraNome = outra() ? outra().nome : '';
      var quemEntra = [[est.item, dados, aquiNome], [est.troca === 'sim' ? est.itemTroca : null, est.outraDados, outraNome]];
      quemEntra.forEach(function (x) {
        if (x[0] && x[1]) lista.push({ chave: x[0].cpf + '|' + x[2], item: x[0], dados: x[1], unidade: x[2] });
      });
      return lista;
    }

    /* as caixas Onde fica: uma por quem entra (a escolha de cada um fica enquanto ele continuar entrando ali) */
    function desenharOndes(lista) {
      Object.keys(ondes).forEach(function (k) {
        if (!lista.some(function (e) { return e.chave === k; })) { ondes[k].caixa.remove(); delete ondes[k]; }
      });
      lista.forEach(function (e) {
        var o = ondes[e.chave];
        if (!o) {
          var caixa = RosterWork.tpl('tpl-escala-onde-fica');
          if (!caixa) return;
          o = ondes[e.chave] = { caixa: caixa, e: e };
          o.comp = RosterWork.escalasPainelOnde.criar(caixa, {
            dados: function () { return o.e.dados; },
            /* as horas que vão: a parte, quando é só uma parte; senão, o serviço dele */
            periodos: function () {
              return est.parte ? [{ hi: est.parte.hi, hf: est.parte.hf }] : o.e.item.janelas.map(function (j) { return { hi: j.hi, hf: j.hf }; });
            },
            cpf: function () { return o.e.item.cpf; },
            refaz: true,   // o dia é refeito ao salvar: quem está em volta aparece na lista das alterações do rodapé largo
            aoMudar: atualizar
          });
        }
        o.e = e;
        el.ondes.appendChild(o.caixa);   // na ordem de quem entra
        mostra(o.caixa, true);
        o.comp.quem(L().ondeFicaQuem(nomeDe(e.item), e.unidade));
        o.comp.atualizar();
      });
    }

    /* o primeiro Onde fica à vista que está pela metade (a caixa), ou null */
    function ondeQueFalta() {
      var k = Object.keys(ondes).filter(function (x) { return ondes[x].caixa.isConnected && ondes[x].comp.falta(); })[0];
      return k ? ondes[k].caixa : null;
    }

    /* redesenha com as respostas de agora; manter: a conta do banco chegou (as listas abertas ficam abertas). Depois da
       primeira resposta, a resposta pela metade e a recusa do banco desligam o Salvar */
    function atualizar(manter) {
      if (!tela.isConnected) return;
      /* as listas abertas dos campos fecham (o menu da linha, quando a tela está ao lado dele, fica) */
      if (manter !== true && RosterWork.fecharDropdowns) RosterWork.fecharDropdowns(tela);
      ['quem', 'servico', 'horario', 'troca', 'trocaCampo', 'sai', 'conferindo', 'erro'].forEach(function (k) { mostra(el[k], false); });
      [el.horario, el.troca, el.sai].forEach(function (c) { c.classList.remove('grupo-caixa--erro'); });
      Object.keys(ondes).forEach(function (k) { ondes[k].caixa.classList.remove('grupo-caixa--erro'); });
      var semOutras = unidadesChegaram && !outras.length;
      mostra(el.vazio, semOutras);
      metade = false;
      recusa = false;
      var lista = [];
      /* falta resposta (true) até o Onde fica */
      var falta = (function () {
        if (semOutras) return true;
        mostra(el.quem, true);
        if (!est.item) return true;
        var deOnde = est.origem ? est.origem.nome : '';
        var servico = est.item.janelas.map(function (j) { return { hi: H.curta(j.hi), hf: H.curta(j.hf), origem: j.origem }; });
        el.servico.textContent = L().remanejarServico(servico, deOnde) + (R().temExtra(est.item) ? ' ' + L().remanejarExtraContinua : '');
        mostra(el.servico, true);
        if (!outra()) { metade = respondeu; return true; }
        if (!est.outraDados) return true;   // a leitura do dia da outra unidade ainda vem
        /* o horário: o serviço inteiro (de começo) ou só uma parte dele */
        if (horarioVale()) {
          mostra(el.horario, true);
          if (manter !== true || !el.periodo.firstChild) montarHorario();
          if (!parteOk()) { metade = true; return true; }
        } else est.parte = null;
        /* em troca: alguém da outra unidade faz o caminho contrário (no mesmo horário) */
        mostra(el.troca, true);
        el.trocaPergunta.textContent = L().remanejarTrocaTrazer(aquiNome, outra().nome);
        el.marcarTroca(est.troca);
        if (!est.troca) { metade = respondeu; return true; }
        mostra(el.trocaCampo, est.troca === 'sim');
        if (est.troca === 'sim' && !est.itemTroca) { metade = respondeu; return true; }
        /* na unidade de origem: sem troca, sem extra e com o serviço inteiro; com uma parte, ele sai de lá nesse horário */
        if (est.troca === 'nao' && !R().temExtra(est.item) && !est.parte) {
          mostra(el.sai, true);
          el.saiPergunta.textContent = L().remanejarSai(nomeDe(est.item), outra().nome);
          el.saiSim.textContent = L().remanejarSoNa(aquiNome);
          el.saiNao.textContent = L().remanejarNasDuas(outra().nome, aquiNome);
          el.marcarSai(est.sai);
          if (!est.sai) { metade = respondeu; return true; }
        }
        lista = entradas();
        return false;
      })();
      desenharOndes(lista);
      /* o Onde fica de cada um (a caixa nova já entra com a falta dela) */
      if (!falta && ondeQueFalta()) { falta = true; metade = respondeu; }
      if (falta) { api.aoVivo(null, metade); return; }
      /* tudo respondido: o remanejamento entra no rascunho e o banco confere esta resposta (a recusa desliga o Salvar);
         a conta vem meio segundo depois, e até lá fica o Conferindo a mudança */
      var chave = chaveDaResposta(lista), c = conf.resultado(chave);
      recusa = metade = !!c && !!c.erro;
      api.aoVivo(function () { noRascunho(lista); }, recusa);
      conf.mostrar(c);
      if (!c) conf.agendar(chave);
    }

    /* o clique fora com a resposta pela metade (a caixa da célula): a pergunta que falta fica marcada e, sem a recusa do
       banco na tela, a frase de responder ou fechar embaixo; a próxima resposta tira as duas */
    function marcarFalta() {
      if (!metade || !tela.isConnected) return;
      var falta = !parteOk() ? el.horario
        : !est.troca || (est.troca === 'sim' && !est.itemTroca) ? el.troca
        : !el.sai.classList.contains('oculto') && !est.sai ? el.sai
        : ondeQueFalta();
      if (falta) falta.classList.add('grupo-caixa--erro');
      if (recusa) return;
      el.erro.querySelector('.nota-texto').textContent = msg().responderOuDesistir;
      mostra(el.erro, true);
    }

    /* a resposta de agora: a conta do banco vale enquanto ela não muda */
    function chaveDaResposta(lista) {
      var u = outra();
      return JSON.stringify([u && u.unidade_id, est.item && est.item.cpf, est.parte, est.troca, est.itemTroca && est.itemTroca.cpf, est.sai,
        lista.map(function (e) { var comp = ondes[e.chave].comp; return [e.chave, comp.paraBanco(), comp.estado().marcadas]; })]);
    }

    /* ---------- no rascunho ---------- */

    /* os remanejamentos (quem vem e, em troca, quem faz o caminho contrário, no mesmo horário); quem sai perde as
       colocações manuais de onde saiu, só nas horas que vão (quem fica nas duas, não), e cada um que entra fica onde foi
       escolhido */
    function noRascunho(ent) {
      var u = outra(), itens = [];
      var fica = est.troca === 'nao' && !R().temExtra(est.item) && est.sai === 'fica';
      function item(i, origem, destino, dadosOrigem, ficaNasDuas) {
        itens.push({ cpf: i.cpf, origem: Number(origem), destino: Number(destino), fica: ficaNasDuas, dadosOrigem: dadosOrigem });
      }
      item(est.item, u.unidade_id, uid, est.outraDados, fica);
      if (est.troca === 'sim') item(est.itemTroca, uid, u.unidade_id, dados, false);
      var horas = est.parte ? [H.faixa(est.parte)] : null;
      itens.forEach(function (i) { if (!i.fica) R().cortarNaOrigem(api.rascunho(), i.cpf, i.dadosOrigem, horas); });
      ent.forEach(function (e) { ondes[e.chave].comp.aplicar(null); });
      api.remanejar(itens.map(function (i) {
        var x = { cpf: i.cpf, origem: i.origem, destino: i.destino, fica: i.fica };
        if (est.parte) x.periodos = [{ hi: est.parte.hi, hf: est.parte.hf }];
        return x;
      }));
    }

    /* ---------- começo ---------- */

    pendurar(tela);
    atualizar();
    /* as unidades da companhia (lidas uma vez) e o dia de cada uma, para o Quem vem */
    R().lerUnidades().then(function (lista) {
      if (!tela.isConnected) return;
      if (!lista) { RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.falha.frase(msg().falhaCarregar) }); return; }
      var aqui = lista.filter(function (u) { return String(u.unidade_id) === String(uid); })[0];
      aquiNome = aqui ? aqui.nome : '';
      outras = R().outrasDe(lista, companhia, uid);
      unidadesChegaram = true;
      lerOutras();
      atualizar();
    });
    return { pelaMetade: function () { return metade; }, marcarFalta: marcarFalta };
  }

  window.RosterWork.escalasPainelRemanejar = { criar: criar, podeTrazer: podeTrazer, unidadesDaCompanhia: unidadesDaCompanhia,
    prepararUnidades: prepararUnidades, unidadesProntas: function () { return !!unidadesLidas; } };
})();
