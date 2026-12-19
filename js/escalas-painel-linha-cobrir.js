/* ============================================================
   ESCALAS — o Quem cobre da vaga sem ninguém (o Pôr um militar aqui
   do menu da linha; só admin), dentro do cartão ao lado do menu da
   linha (escalas-painel-linha.js). Cada pergunta numa caixa numerada, só
   as que valem e sem nada marcado:
   - a Unidade (as que têm alguém que pode, a do painel primeiro) e o
     Militar, só daquela unidade (escalas-painel-quem.js › itensCobrir:
     de serviço, aberto; de folga; não podem), sem título;
   - o Horário (o do cartão, escalas-painel-linha.js), dentro das
     horas que valem (janelas): de folga, as horas livres dele na
     vaga (o Horário começa nelas), as em que ele trabalha em outro
     lugar (ali só a função: ele acumula) e as da folga lançada (ela
     sai nessas horas, e as horas voltam ao banco); de serviço em
     outra unidade, só as do serviço dele lá dentro da vaga;
   - de folga no pelotão do painel, livre na vaga inteira: Folga em
     outro dia (sim, não, ou pela Extrajornada para quem pediu o
     dia); no sim, o Dia da folga (o calendário com os dias de
     serviço dele: o serviço desse dia passa para o da vaga, a
     mudança de dia com o "de"; o dia com alteração não salva no
     pelotão pede o Salvar antes); no não, o Banco de horas (o
     serviço a mais, como o Adicionar militar);
   - de folga em outra unidade, ou livre só numa parte da vaga: o
     Banco de horas das horas livres do Horário (sem elas, nenhuma
     pergunta);
   - de serviço em outra unidade: Na unidade de origem (fica só aqui
     ou nas duas, como o Remanejar), com o motivo escrito pelo
     sistema;
   - de serviço neste dia: o caminho de sempre do cartão (o Horário e
     a troca de lugar), que fica com o escalas-painel-linha.js.
   A resposta completa entra no rascunho ao vivo, pelo cartão, nas
   horas do Horário, com o mesmo código do Adicionar (aplicarColocacao),
   do Mudar o dia (mudarDia) e do Remanejar (cortarNaOrigem e remanejar).
   API: RosterWork.escalasPainelLinhaCobrir.criar(cfg) devolve { jeito(),
   candidato(), janelas(), inicio() (onde o Horário começa),
   horarioErrado() (a folga lançada ficaria em duas partes), desenhar(),
   pronto(), aplicar(), efeito(), escolher(item) };
   cfg = { q (o seletor do cartão), cfg (o da linha: posto, funcao), original
   (os horários da vaga), periodos() (o Horário escolhido), unidadeNome,
   aoDoDia(item) (quem está de serviço neste dia: o cartão segue), aoQuem()
   (mudou quem cobre: o Horário volta às janelas), aoMudar() (redesenha o
   cartão), sair() (a Extrajornada: o cartão fecha e a aba abre), escolhido e
   naTela (quem cobre já vem escolhido, sem os campos: escalas-painel-linha.js) };
   .ler(linha, periodos) lê a lista do banco de uma vaga e .lista(linha,
   periodos, resp, dados) a devolve como a tela mostra o dia;
   .adiantar(linha) começa a ler a lista quando o menu da linha vazia abre.
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var conta = 0;   // nome único para os rádios de cada cartão

  /* Chefe de Socorro e Oficial de Área: o sistema escolhe quem fica com a função */
  var PAPEL = /^(chefe de socorro|oficial de área)$/i;

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function Q() { return RosterWork.escalasPainelQuem; }
  function R() { return RosterWork.escalasPainelRemanejarListas; }
  function msg() { return RosterWork.mensagens.escala; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }
  function mostra(no, sim) { no.classList.toggle('oculto', !sim); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dataDeIso(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function diaMes(s) { var p = String(s || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
  function inicioDoMes(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }

  /* a vaga da linha no formato do banco (escala_dia_disponiveis › p_vaga): linha = a da linha (posto, funcao), periodos =
     os horários da vaga. A mesma no cartão e na leitura adiantada */
  function vagaDaLinha(linha, periodos) {
    return { viatura_id: linha.posto.tipo === 'viatura' ? linha.posto.id : null,
      instalacao_id: linha.posto.tipo === 'instalacao' ? linha.posto.id : null, funcao: linha.funcao,
      periodos: (periodos || []).map(function (p) { return { hi: p.hi, hf: p.hf }; }), cpf: null };
  }
  /* quem pode cobrir a vaga, do banco; no dia que o rascunho toca, vem do ensaio com ele (a mesma que o menu da linha começou
     a ler: adiantar) */
  function ler(linha, periodos) {
    var api = ed();
    return RosterWork.escalasDados.disponiveis(api.unidadeId(), api.iso(), api.unidadeId(), vagaDaLinha(linha, periodos));
  }
  /* essa lista com quem está aqui e onde, como a tela mostra o dia (dados: escalasPainelQuem.comoNaTela); quem está de
     folga e faz só o estágio não cobre vaga */
  function lista(linha, periodos, resp, dados) {
    return Q().comoNaTela(resp, vagaDaLinha(linha, periodos), dados).filter(function (c) { return !(c.so_estagio && c.grupo === 'folga'); });
  }
  /* o menu da linha vazia abriu: no dia que o rascunho toca, a lista do Pôr um militar aqui começa a ser lida (do ensaio
     com o rascunho, escalas-dados.js › comRascunho), para chegar junto com o clique; nos outros dias, o cartão lê ao abrir */
  function adiantar(linha) {
    var api = ed(), S = RosterWork.escalasPainelSalvar;
    if (!api.dados() || !linha || !linha.posto || !S || !S.tocaODia || !S.tocaODia(api.iso())) return;
    RosterWork.escalasDados.disponiveis(api.unidadeId(), api.iso(), api.unidadeId(), vagaDaLinha(linha, linha.periodos), false, true);
  }

  /* as bolinhas de uma caixa: cada escolha chama aoEscolher(valor); devolve marcar(valor) */
  function ligarRadios(caixa, aoEscolher) {
    var nome = 'escala-linha-cobrir-' + (++conta);
    var radios = caixa.querySelectorAll('input[type="radio"]');
    [].forEach.call(radios, function (r) {
      r.name = nome;
      r.addEventListener('change', function () { if (r.checked) aoEscolher(r.value); });
    });
    return function (valor) { [].forEach.call(radios, function (r) { r.checked = r.value === valor; }); };
  }

  function criar(cfg) {
    var api = ed(), H = api.horas, q = cfg.q, linha = cfg.cfg;
    var uid = String(api.unidadeId()), dia = api.iso(), hoje = iso(new Date());
    var el = {
      titulo: q('.escala-linha-militar-titulo'), lendo: q('.escala-linha-cobre-carregando'),
      unidadeCampo: q('.escala-linha-unidade-campo'), unidade: q('.escala-linha-unidade'), rotulo: q('.escala-linha-militar-rotulo'),
      folga: q('.escala-linha-folga'), folgaExtra: q('.escala-linha-folga-extra'),
      diaFolga: q('.escala-linha-dia-folga'), mes: q('.escala-linha-mes'), carregando: q('.escala-linha-mes-carregando'),
      anterior: q('.escala-linha-mes-anterior'), proximo: q('.escala-linha-mes-proximo'), calendario: q('.escala-linha-calendario'),
      banco: q('.escala-linha-banco'), contabilizar: q('.escala-linha-contabilizar'),
      origem: q('.escala-linha-origem'), origemPergunta: q('.escala-linha-origem-pergunta'),
      origemSim: q('.escala-linha-origem-sim'), origemNao: q('.escala-linha-origem-nao')
    };
    el.unidadeVazio = el.unidade.querySelector('.campo-selecao-texto').textContent;
    /* o dia da outra unidade, enquanto o banco busca: a frase com a barra (o mês do Dia da folga tem a barra no molde) */
    RosterWork.etapas.frase(el.lendo, 'escalaDiaOutra');
    /* resp = a lista do banco; unidade = a escolhida; item/c = quem cobre; jeito = 'folga' | 'dia' | 'outra'; folga = 'sim'
       | 'nao' | null; dia = o dia da folga; banco = 'sim' | 'nao' | null; origem = 'sai' | 'fica' | null; outra = o dia da
       unidade dele (de serviço em outra unidade) e o serviço dele lá; lendoOutra = esse dia ainda não chegou */
    var est = { resp: null, unidades: [], unidade: uid, item: null, c: null, jeito: null, folga: null, dia: null, banco: null,
      origem: null, outra: null, servicoOutra: null, lendoOutra: false, mes: inicioDoMes(dataDeIso(dia)), carregandoMes: false };
    var meses = {}, pedido = 0, pedidoMes = 0, combo = null;
    /* o cartão ainda está na tela (o já escolhido, pelo naTela de quem o pôs: fechado embaixo do nome, ele continua valendo) */
    function naTela() { return cfg.naTela ? cfg.naTela() : el.titulo.isConnected; }

    /* ---------- a Unidade e o Militar (sem título: os rótulos dos campos já dizem) ---------- */

    function montarCampos() {
      mostra(el.titulo, false);
      mostra(el.unidadeCampo, true);
      mostra(el.rotulo, true);
      var inp = q('.escala-linha-combo input');
      inp.id = 'escala-linha-cobrir-campo-' + (++conta);
      combo = RosterWork.comboMilitar.criar(inp, q('.escala-linha-combo .dropdown-menu'), {
        atual: function () { return est.item; },
        aoEscolher: escolher,
        textos: { semNinguem: L().ninguemPode, filtroVazio: msg().ninguemEncontrado }
      });
      combo.habilitar(false);
      combo.definir(L().carregando, true);
      ler(linha, cfg.original).then(function (resp) {
        if (!naTela()) return;
        if (!resp) { combo.definir(msg().falhaCarregar, true); RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.falha.frase(msg().falhaCarregar) }); return; }
        est.resp = lista(linha, cfg.original, resp);   // quem está aqui e onde, como o painel mostra o dia
        est.unidades = Q().unidadesCobrir(est.resp, uid, cfg.unidadeNome);
        if (!est.unidades.some(function (u) { return u.id === est.unidade; }) && est.unidades.length) est.unidade = est.unidades[0].id;
        montarUnidades();
        preencherLista();
      });
    }

    function nomeDaUnidade(id) { return ((est.unidades.filter(function (u) { return u.id === String(id); })[0]) || {}).nome || ''; }

    function montarUnidades() {
      var menu = el.unidade.querySelector('.dropdown-menu');
      menu.textContent = '';
      est.unidades.forEach(function (u) {
        var it = RosterWork.tpl('tpl-escala-unidade-item');
        if (!it) return;
        it.textContent = u.nome;
        it.addEventListener('click', function () {
          if (u.id === est.unidade) return;
          est.unidade = u.id;
          limparEscolha();
          montarUnidades();
          preencherLista();
          cfg.aoQuem();
        });
        menu.appendChild(it);
      });
      var t = el.unidade.querySelector('.campo-selecao-texto');
      var nome = nomeDaUnidade(est.unidade);
      t.textContent = nome || el.unidadeVazio;
      t.classList.toggle('campo-selecao-texto--vazio', !nome);
      el.unidade.querySelector('.campo-selecao').disabled = !est.unidades.length;
    }
    function preencherLista() {
      combo.preencher(Q().itensCobrir(est.resp, est.unidade, uid, nomeDaUnidade(est.unidade)));
    }

    /* já escolhido: sem os campos, com a unidade dele */
    if (cfg.escolhido) {
      est.resp = cfg.escolhido.lista;
      est.unidades = Q().unidadesCobrir(est.resp, uid, cfg.unidadeNome);
      est.unidade = Q().unidadeDe(cfg.escolhido.item.c, uid);
    } else montarCampos();

    /* ---------- a escolha e as perguntas ---------- */

    function limparEscolha() {
      est.item = null; est.c = null; est.jeito = null;
      limparRespostas();
    }
    function limparRespostas() {
      est.folga = null; est.dia = null; est.banco = null; est.origem = null; est.outra = null; est.servicoOutra = null;
      est.lendoOutra = false;
      marcarFolga(null); marcarBanco(null); marcarOrigem(null);
    }
    var marcarFolga = ligarRadios(el.folga, function (v) {
      est.folga = v; est.dia = null; est.banco = null;
      marcarBanco(null);
      if (v === 'extra') { cfg.sair(); return; }
      if (v === 'sim') { est.mes = inicioDoMes(dataDeIso(dia)); lerMes(); }
      cfg.aoMudar();
    });
    var marcarBanco = ligarRadios(el.banco, function (v) { est.banco = v; cfg.aoMudar(); });
    var marcarOrigem = ligarRadios(el.origem, function (v) { est.origem = v; cfg.aoMudar(); });

    /* quem cobre: o de serviço neste dia segue o cartão; o de folga e o de outra unidade, as perguntas daqui (e o
       Horário volta às horas que valem para ele) */
    function escolher(item) {
      est.item = item; est.c = item.c || null; est.jeito = item.situacao || null;
      limparRespostas();
      if (est.jeito === 'dia') { cfg.aoDoDia(item); return; }
      if (est.jeito === 'outra') lerOutra();
      cfg.aoQuem();
    }

    /* de serviço em outra unidade: o dia de lá (as colocações dele, que saem com ele, e se o serviço é extra), como o
       rascunho deixa no dia que ele toca (escalas-dados.js › lerDiaComRascunho; lido antes da escolha entrar nele) */
    function lerOutra() {
      var meu = ++pedido, cpf = est.item.cpf;
      est.lendoOutra = true;
      RosterWork.escalasDados.lerDiaComRascunho(est.unidade, dia).then(function (d) {
        if (meu !== pedido || !naTela() || !est.item || est.item.cpf !== cpf) return;
        est.lendoOutra = false;
        if (!d) { RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.falha.frase(msg().falhaCarregar) }); cfg.aoMudar(); return; }
        est.outra = d;
        est.servicoOutra = R().deServico(d).filter(function (i) { return i.cpf === cpf; })[0] || null;
        /* o serviço dele lá chegou: o Horário passa às horas dele dentro da vaga */
        cfg.aoQuem();
      });
    }
    function extraNaOutra() { return !!est.servicoOutra && R().temExtra(est.servicoOutra); }
    function noPelotao() { return est.unidade === uid; }

    /* ---------- o Dia da folga ---------- */

    function chaveMes(d) { return est.item.cpf + '|' + iso(d).slice(0, 7); }
    /* o dia dele, em qualquer mês já lido (o dia de outro mês das pontas vem na leitura do mês da tela) */
    function infoDoDia(diaIso) {
      if (!est.item) return null;
      var prefixo = est.item.cpf + '|';
      var chave = Object.keys(meses).filter(function (k) {
        return k.indexOf(prefixo) === 0 && meses[k].dias && meses[k].dias[diaIso];
      })[0];
      return chave ? meses[chave].dias[diaIso] : null;
    }
    /* o calendário do mês com os dias de outro mês das pontas (lido uma vez por mês e por militar) */
    function lerMes() {
      if (!est.item) return;
      var chave = chaveMes(est.mes);
      if (meses[chave]) { est.carregandoMes = false; desenharCalendario(); return; }
      var meu = ++pedidoMes, faixa = RosterWork.miniCalendario.periodo(est.mes);
      est.carregandoMes = true;
      desenharCalendario();
      RosterWork.escalasDados.diaDaFolgaDias(uid, est.item.cpf, dia, iso(faixa.inicio), iso(faixa.fim)).then(function (r) {
        if (meu !== pedidoMes || !naTela()) return;
        est.carregandoMes = false;
        if (!r || r.erro) { RosterWork.avisar({ tipo: 'erro', mensagem: (r && r.erro) || RosterWork.falha.frase(msg().falhaCarregar) }); desenharCalendario(); return; }
        meses[chave] = r;
        desenharCalendario();
      });
    }
    function trocarMes(passo) { est.mes = new Date(est.mes.getFullYear(), est.mes.getMonth() + passo, 1); lerMes(); }
    el.anterior.addEventListener('click', function () { trocarMes(-1); });
    el.proximo.addEventListener('click', function () { trocarMes(1); });

    function desenharCalendario() {
      if (!est.item || est.folga !== 'sim' || !el.calendario.isConnected) return;
      var r = meses[chaveMes(est.mes)];
      el.mes.textContent = msg().mudarDia.mes(MESES[est.mes.getMonth()], est.mes.getFullYear());
      mostra(el.carregando, est.carregandoMes);
      var limite = r && r.limite ? String(r.limite).slice(0, 10) : null, fim = r && r.fim ? String(r.fim).slice(0, 10) : null;
      el.anterior.disabled = !!limite && est.mes.getTime() <= inicioDoMes(dataDeIso(limite)).getTime();
      el.proximo.disabled = !!fim && est.mes.getTime() >= inicioDoMes(dataDeIso(fim)).getTime();
      RosterWork.miniCalendario.renderizar(el.calendario, {
        dataRef: est.mes,
        comDiasDeFora: true,
        aoDia: function (botao, diaIso) { pintarDia(botao, diaIso, r && r.dias ? r.dias[diaIso] : null); }
      });
    }

    /* um dia: o da vaga (tracejado), os dias de serviço dele (o clique escolhe a folga), as vagas sem ninguém (o número
       vermelho); os outros, apagados */
    function pintarDia(botao, diaIso, d) {
      var texto = botao.querySelector('.mini-calendario-texto'), numero = botao.querySelector('.mini-calendario-conta');
      if (diaIso === hoje) botao.classList.add('mini-calendario-dia--hoje');
      var servico = !!d && d.estado === 'servico';
      botao.disabled = !servico;
      if (d && d.faltas > 0) { numero.textContent = String(d.faltas); numero.classList.add('mini-calendario-conta--erro'); }
      if (d && d.estado === 'para') { botao.classList.add('mini-calendario-dia--origem'); texto.textContent = L().diaCobre; return; }
      if (!servico) { botao.classList.add('mini-calendario-dia--inativo'); return; }
      var escolhido = diaIso === est.dia;
      if (escolhido) botao.classList.add('mini-calendario-dia--selecionado');
      texto.textContent = escolhido ? L().diaFolga : L().diaServico;
      botao.addEventListener('click', function () { escolherDia(diaIso); });
    }
    /* o dia da folga escolhido. O dia com alteração não salva na mesma unidade (o rascunho de vários dias,
       escalas-rascunho-dias.js) não entra, como no Mudar o dia: as duas mudariam o mesmo dia, e ela é gravada antes */
    function escolherDia(diaIso) {
      var G = RosterWork.escalasRascunhoDias;
      if (G && G.porDia().some(function (d) { return String(d.unidadeId) === uid && d.iso === diaIso; })) {
        RosterWork.avisar({ tipo: 'aviso', mensagem: L().salveAntesFolga(diaMes(diaIso)) });
        return;
      }
      est.dia = diaIso;
      desenharCalendario();
      cfg.aoMudar();
    }

    /* ---------- desenho ---------- */

    function desenhar() {
      var folga = est.jeito === 'folga', perguntaFolga = perguntaOutroDia(), livre = folga ? partes().livre : [];
      mostra(el.lendo, est.jeito === 'outra' && est.lendoOutra);
      mostra(el.folga, perguntaFolga);
      mostra(el.folgaExtra, perguntaFolga && !!est.c && !!est.c.quer_extra && RosterWork.escalasPainelEditar.sub.podeAdicionarExtra());
      mostra(el.diaFolga, perguntaFolga && est.folga === 'sim');
      mostra(el.banco, folga && livre.length > 0 && (!perguntaFolga || est.folga === 'nao'));
      el.contabilizar.textContent = L().bancoSim(H.horasTexto(minutos(livre)));
      var perguntaOrigem = est.jeito === 'outra' && !!est.outra && !extraNaOutra();
      mostra(el.origem, perguntaOrigem);
      if (perguntaOrigem) {
        var nome = nomeDe(est.item), de = nomeDaUnidade(est.unidade), aqui = cfg.unidadeNome;
        el.origemPergunta.textContent = L().remanejarSai(nome, de);
        el.origemSim.textContent = L().remanejarSoNa(aqui);
        el.origemNao.textContent = L().remanejarNasDuas(de, aqui);
      }
      desenharCalendario();
    }

    /* a resposta está completa (a pergunta pela metade deixa o Salvar desligado) */
    function pronto() {
      if (est.jeito === 'folga') {
        if (perguntaOutroDia()) return est.folga === 'sim' ? !!est.dia : est.folga === 'nao' && !!est.banco;
        return !partes().livre.length || !!est.banco;
      }
      if (est.jeito === 'outra') return !!est.outra && (extraNaOutra() || !!est.origem);
      return false;
    }

    function copiar(p) { return { hi: p.hi, hf: p.hf }; }
    function minutos(fs) { return fs.reduce(function (s, f) { return s + f[1] - f[0]; }, 0); }
    /* as horas da vaga dentro de uma lista de horários ([{ hi, hf }]), em faixas (sem nenhuma, vazio) */
    function faixasNaVaga(lista) {
      var xs = [];
      (lista || []).forEach(function (j) {
        cfg.original.forEach(function (p) { var x = H.cruza(H.faixa(p), H.faixa(j)); if (x) xs.push(x); });
      });
      return H.uniao(xs);
    }
    /* as horas da vaga dentro das horas dele (sem nenhuma, as da vaga) */
    function horasNaVaga(janelas) {
      var xs = faixasNaVaga(janelas);
      return xs.length ? xs.map(H.periodo) : cfg.original.map(copiar);
    }
    /* de folga: as horas livres dele dentro da vaga */
    function livresNaVaga() { return est.jeito === 'folga' && est.c ? faixasNaVaga(est.c.livres) : []; }
    /* a Folga em outro dia (de folga no pelotão do painel e livre na vaga inteira: o serviço do outro dia vem inteiro) */
    function perguntaOutroDia() {
      return est.jeito === 'folga' && noPelotao() && minutos(livresNaVaga()) === minutos(H.uniao(cfg.original.map(H.faixa)));
    }
    /* as horas que o Horário pode ter: de folga, as livres, as em que ele trabalha em outro lugar e as da folga lançada,
       dentro da vaga; de serviço em outra unidade, só as do serviço dele lá dentro da vaga; senão, as da vaga */
    function janelas() {
      if (est.jeito === 'outra' && est.servicoOutra) return horasNaVaga(est.servicoOutra.janelas);
      if (est.jeito === 'folga' && est.c) return horasNaVaga((est.c.livres || []).concat(est.c.trabalha || [], est.c.folgas || []));
      return cfg.original.map(copiar);
    }
    /* onde o Horário começa: de folga, nas horas livres (sem nenhuma na vaga, nas que valem) */
    function inicio() {
      var livres = livresNaVaga();
      return livres.length ? livres.map(H.periodo) : janelas();
    }
    /* o Horário de quem está de folga, em partes: livre (o serviço a mais), as folgas lançadas que ele toca ({ id, hi, hf,
       horas, resto: o que fica dela }) e trabalho (as horas em que ele já trabalha: só a função) */
    function partes() {
      var horas = H.uniao(cfg.periodos().map(H.faixa)), c = est.c || {};
      function dentro(lista) {
        var xs = [];
        lista.forEach(function (j) { horas.forEach(function (f) { var x = H.cruza(f, j); if (x) xs.push(x); }); });
        return H.uniao(xs);
      }
      var livre = dentro(livresNaVaga()), usadas = livre.slice();
      var folgas = (c.folgas || []).map(function (f) {
        var fx = H.faixa(f);
        return { id: f.id, hi: f.hi, hf: f.hf, horas: dentro([fx]), resto: H.menos([fx], horas) };
      }).filter(function (f) { return f.horas.length > 0; });
      folgas.forEach(function (f) { usadas = usadas.concat(f.horas); });
      return { livre: livre, folgas: folgas, trabalho: H.menos(horas, H.uniao(usadas)) };
    }
    /* o Horário no meio de uma folga lançada: ela ficaria em duas partes (a folga muda de horário numa janela só) */
    function horarioErrado() {
      return est.jeito === 'folga' && partes().folgas.some(function (f) { return f.resto.length > 1; });
    }

    /* põe a resposta no rascunho (dentro do ao vivo do cartão), nas horas do Horário, com o código de cada caminho. No
       lugar aberto (o do Editar os militares ou o da viatura nova, linha.aberta), ele entra sem tirar ninguém, e o lugar
       deixa de ser aberto */
    function aplicar() {
      var cpf = est.item.cpf, horas = cfg.periodos().map(copiar);
      var naFuncao = { tipo: 'funcao', nome_funcao: linha.funcao, viatura_id: linha.posto.tipo === 'viatura' ? linha.posto.id : null,
        instalacao_id: linha.posto.tipo === 'instalacao' ? linha.posto.id : null };
      if (est.jeito === 'folga' && noPelotao() && est.folga === 'sim') {
        /* a folga em outro dia: o serviço do dia escolhido passa para o da vaga, nesta função (só nas horas do Horário,
           quando elas não são o serviço todo) */
        var d = infoDoDia(est.dia) || {}, j = H.faixa({ hi: d.hi || '08:00', hf: d.hf || '08:00' }), v = H.uniao(horas.map(H.faixa));
        if (!(v.length === 1 && v[0][0] === j[0] && v[0][1] === j[1])) naFuncao.periodos = horas;
        if (linha.aberta) api.tirarAberta(linha.posto, linha.funcao);
        api.mudarDia({ cpf: cpf, de: est.dia, para: dia, periodos: [], onde: naFuncao });
        return;
      }
      if (est.jeito === 'folga') {
        /* a folga lançada nas horas do Horário sai (inteira, ou o horário dela fica só com o resto, pelo Mudar o horário da
           folga); nas horas livres, o serviço a mais, como no Adicionar militar, com o banco de horas; nas em que ele já
           trabalha, só a função (ele acumula) */
        var p = partes();
        p.folgas.forEach(function (f) {
          if (!f.resto.length) api.cancelarFolga(f.id);
          else api.mudarHorarioFolga(f.id, cpf, H.periodo(f.resto[0]), { hi: f.hi, hf: f.hf });
        });
        api.aplicarColocacao({ cpf: cpf, posto: linha.posto, funcao: linha.funcao, periodos: horas, sistema: false,
          pontual: p.livre.length ? { contabilizar: est.banco === 'sim', periodos: p.livre.map(H.periodo) } : null,
          dados: api.dados(), aberta: !!linha.aberta });
        return;
      }
      /* de outra unidade: o remanejamento, como no Remanejar (Trazer para esta unidade), já na vaga */
      var fica = est.origem === 'fica' && !extraNaOutra();
      if (!fica) R().cortarNaOrigem(api.rascunho(), cpf, est.outra);
      api.aplicarColocacao({ cpf: cpf, posto: linha.posto, funcao: linha.funcao, periodos: horas,
        sistema: false, pontual: null, dados: api.dados(), aberta: !!linha.aberta });
      api.remanejar([{ cpf: cpf, origem: Number(est.unidade), destino: Number(uid), fica: fica,
        motivo: L().motivoCobrir(api.funcaoNoPosto(linha.funcao, linha.posto), diaMes(dia)) }]);
    }

    /* o que acontece, na nota do cartão: { texto, alerta, erro (o Horário que não pode entrar) } */
    function efeito() {
      if (!est.item) return null;
      var nome = nomeDe(est.item);
      if (est.jeito === 'folga' && noPelotao() && est.folga === 'sim' && est.dia) {
        var d = infoDoDia(est.dia) || {};
        return { texto: L().efeitoFolgaOutroDia(nome, diaMes(dia), diaMes(est.dia), L().ficamNoDia(d.fica || 0, d.minimo)),
          alerta: !!d.minimo && d.fica < d.minimo };
      }
      if (est.jeito === 'folga') {
        /* as horas em que ele já trabalha (não contam no banco) e a folga lançada que sai (as horas voltam ao banco) */
        if (horarioErrado()) return { texto: L().folgaDuasPartes(nome), erro: true };
        var p = partes(), notas = [];
        if (p.trabalho.length) notas.push(L().horasJaTrabalha(nome, H.textoPeriodos(p.trabalho.map(H.periodo))));
        var saem = [];
        p.folgas.forEach(function (f) { saem = saem.concat(f.horas); });
        if (saem.length) notas.push(L().folgaSai(nome, H.textoPeriodos(H.uniao(saem).map(H.periodo))));
        return notas.length ? { texto: notas.join(' '), alerta: false } : null;
      }
      if (est.jeito === 'outra' && est.outra && (extraNaOutra() || est.origem)) {
        /* a nota do Remanejar; quem sai da unidade dele deixa lá os lugares vazios */
        var de = nomeDaUnidade(est.unidade), nota = L().remanejarNota(cfg.unidadeNome, de);
        if (est.origem === 'fica' && !extraNaOutra()) return { texto: nota, alerta: false };
        /* o Chefe de Socorro e o Oficial de Área não ficam vazios: o sistema põe outro */
        var deixa = ((est.c && est.c.funcoes) || []).filter(function (f) { return !PAPEL.test(f.funcao); });
        var sai = L().efeitoCobrirSai(nome, Q().lugares(deixa), de);
        return { texto: sai + (extraNaOutra() ? ' ' + L().remanejarExtraContinua : '') + ' ' + nota, alerta: false };
      }
      return null;
    }

    return {
      escolher: escolher,
      jeito: function () { return est.jeito; },
      candidato: function () { return est.c; },
      janelas: janelas,
      inicio: inicio,
      horarioErrado: horarioErrado,
      desenhar: desenhar,
      pronto: pronto,
      aplicar: aplicar,
      efeito: efeito
    };
  }

  window.RosterWork.escalasPainelLinhaCobrir = { criar: criar, ler: ler, lista: lista, adiantar: adiantar };
})();
