/* ============================================================
   ESCALAS — os dias que ainda podem mudar
   A grade sai na hora. Há dois tipos de dia: na fila (o recálculo
   ainda vai refazer) e já refeito (falta só a cópia guardada; o dado
   real já está certo). Nas grades de célula, quem está de serviço já
   vem certo (o banco lê agora o dia que mudou) e o dia fica em
   análise: o gráfico cinza respira (escalas-celula.js) e, no dia da
   fila, também o Oficial de Área do título e as linhas do sobreaviso,
   sem nota no alto. No Militares e na Minha escala, o dia da fila fica
   com a borda amarela e a nota no alto. Com dia em análise na tela, a
   conferência (RPC escala_dias_atualizando) volta de tempos em tempos e
   troca só as células que ficaram prontas, sem o círculo e sem mexer
   na rolagem. O dia na fila faz esperar o painel do dia
   (escalas-painel.js), a caixa da célula e o Imprimir; o dia que o
   painel ou a caixa espera passa na
   frente da fila (escala_dia_na_frente). O dia que o Salvar acabou de
   gravar fica certo na tela, fora da análise, enquanto a cópia dele é
   refeita (salvou e certos). Com a Falta de gente marcada, a
   conferência também traz o dia em que só falta a parte da cópia sem
   as extras (a grade já está certa): a linha da Falta dele espera
   (escalas-falta.js) e lê de novo quando ela fica pronta.
   API: RosterWork.escalaAtualizando.{ ligar, conferir, receberGrade,
   salvou, certos, atualizarCelula, pendente, certo, emAnalise,
   naFilaNoDia, soCopia, esperar, primeiroNaFila, soSemPendente,
   corrigir, aoImprimir, conferirImpressao }
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var CONFERIR_MS = 10000;            // de quanto em quanto confere, com dia amarelo na tela
  var CONFERIR_ESPERANDO_MS = 3000;   // com fila, ou com o painel do dia esperando
  var IMPRIMIR_LIMITE_MS = 30000;     // o Imprimir para de esperar e abre avisando

  var tela = null;           // o que a Escala dá: { conteudo, unidades, colunas, modo, data, naTela, redesenhar }
  var dias = {};             // 'unidade|dia': true = na fila; false = já refeito, falta a cópia guardada
  var corrigidos = {};       // os dias que já estão certos na tela (o banco os lista até a cópia ficar pronta)
  var soSem = {};            // 'unidade|dia': true, com a Falta de gente marcada, o dia em que só falta a parte sem as extras
  var esperas = [];          // [{ vale, resolver }]: o painel do dia esperando a fila
  var naFrente = null;       // o dia passando na frente da fila: { chave, quem: [{ ainda, aoAndar }] }
  var conferirToken = 0;     // latest-wins entre as conferências
  var conferirTimer = null;
  var esperaImpressao = 0;   // fechar o painel cancela a espera do Imprimir
  var vigia = null;          // marca as células de cada grade nova (os modos desenham depois de ler)
  var gradeParaReler = false;   // Militares e Minha escala: a fila acabou e a grade ainda vai ler de novo

  function ativa() { return !!tela && tela.naTela(); }
  function chave(unidadeId, iso) { return unidadeId + '|' + iso; }
  function temFila() { return Object.keys(dias).some(function (k) { return dias[k]; }); }

  function pendente(unidadeId, iso) { return ativa() && dias[chave(unidadeId, iso)] === true; }

  function soCopia(unidadeId, iso) {
    var k = chave(unidadeId, iso);
    return ativa() && dias[k] === false && !corrigidos[k];
  }

  /* o dia que o Salvar acabou de gravar fica certo na tela, com o dado real (a Falta de gente lê igual) */
  function certo(unidadeId, iso) { return ativa() && !!corrigidos[chave(unidadeId, iso)]; }
  /* o dia da célula em análise: ainda pode mudar e não está certo na tela (o gráfico cinza) */
  function emAnalise(unidadeId, iso) { var k = chave(unidadeId, iso); return ativa() && k in dias && !corrigidos[k]; }

  /* com a Falta de gente marcada, o dia em que só falta a parte sem as extras (a grade já está certa; a linha da Falta
     espera por ela) */
  function soSemPendente(unidadeId, iso) { return ativa() && !!soSem[chave(unidadeId, iso)]; }
  function faltaLigada() { return !!(RosterWork.escalasFalta && RosterWork.escalasFalta.ligada()); }

  function naFilaNoDia(iso) {
    return ativa() && Object.keys(dias).some(function (k) { return dias[k] && k.split('|')[1] === iso; });
  }

  /* o que a tela mostra: as unidades e o mês com folga nas pontas (a semana passa do mês). Na Minha escala,
     a unidade de quem abriu */
  function faixaDaTela() {
    var ref = tela.data();
    var ids = tela.colunas().map(function (c) { return c.id; });
    if (tela.modo() === 'minha') {
      var perfil = RosterWork.sessao && RosterWork.sessao.perfil();
      ids = perfil && perfil.lotacao_id != null ? [perfil.lotacao_id] : [];
    }
    var iso = RosterWork.data.paraIsoDeData;
    return { ids: ids, inicio: iso(new Date(ref.getFullYear(), ref.getMonth(), -13)), fim: iso(new Date(ref.getFullYear(), ref.getMonth() + 1, 21)) };
  }

  function corpoDaTela() { return tela && tela.conteudo.querySelector('.pagina-corpo'); }

  /* nas grades de célula, todo dia que ainda pode mudar fica em análise (o gráfico cinza respira; o que muda de estado
     é pintado de novo) e o da fila também com o Oficial de Área e o sobreaviso respirando; no Militares e na Minha escala,
     que leem o dado real, só o dia que a fila ainda vai refazer, com a borda amarela */
  function marcar() {
    var corpo = corpoDaTela();
    if (!corpo) return;
    corpo.querySelectorAll('.escala-mes-celula[data-iso]').forEach(function (cel) {
      var k = chave(cel.dataset.unidadeId, cel.dataset.iso);
      var antes = cel.classList.contains('escala-mes-celula--analise');
      var agora = k in dias && !corrigidos[k];
      cel.classList.toggle('escala-mes-celula--analise', agora);
      cel.classList.toggle('escala-mes-celula--fila', agora && dias[k] === true);
      if (antes !== agora && RosterWork.escalasCelula && RosterWork.escalasCelula.pintar) RosterWork.escalasCelula.pintar(cel);
    });
    corpo.querySelectorAll('.escala-oficial[data-iso]').forEach(function (o) {
      o.classList.toggle('escala-oficial--analisando', naFilaNoDia(o.dataset.iso));
    });
    corpo.querySelectorAll('.escala-mil-dia[data-iso]').forEach(function (cel) {
      cel.classList.toggle('escala-mil-dia--atualizando', naFilaNoDia(cel.dataset.iso));
    });
    corpo.querySelectorAll('.mini-calendario-dia[data-iso]').forEach(function (cel) {
      cel.classList.toggle('mini-calendario-dia--atualizando', naFilaNoDia(cel.dataset.iso));
    });
  }

  /* a nota do alto só existe no Militares e na Minha escala, com dia amarelo à vista, e diz as unidades desses dias. Nas
     grades de célula não aparece: o próprio dia mostra a análise (o gráfico cinza respira) */
  function mostrarNota() {
    var corpo = corpoDaTela();
    var nota = tela && tela.conteudo.querySelector('.escala-atualizando');
    if (!corpo || !nota) return;
    var porId = {}, nomes = [], vistos = {};
    (tela.unidades() || []).forEach(function (u) { porId[u.unidade_id] = u.nome; });
    function somar(id) { if (porId[id] && nomes.indexOf(porId[id]) < 0) nomes.push(porId[id]); }
    corpo.querySelectorAll('.escala-mil-dia--atualizando, .mini-calendario-dia--atualizando').forEach(function (cel) { vistos[cel.dataset.iso] = true; });
    Object.keys(dias).forEach(function (k) {
      var p = k.split('|');
      if (dias[k] && vistos[p[1]]) somar(p[0]);
    });
    nota.classList.toggle('oculto', !nomes.length);
    if (nomes.length) nota.querySelector('.escala-atualizando-texto').textContent = RosterWork.mensagens.escala.atualizando(nomes);
  }

  function ligarVigia() {
    if (vigia) vigia.disconnect();
    var corpo = corpoDaTela();
    if (!corpo || !window.MutationObserver) return;
    var pedido = false;
    vigia = new MutationObserver(function () {
      if (pedido || !Object.keys(dias).length) return;
      pedido = true;
      requestAnimationFrame(function () { pedido = false; marcar(); mostrarNota(); });
    });
    vigia.observe(corpo, { childList: true, subtree: true });
  }

  /* a célula de um dia na grade que estiver na tela, pela leitura dada (sem ela, lê o dado real) */
  function atualizarCelula(unidadeId, iso, leitura) {
    ['escalasMes', 'escalasSemana', 'escalasCalendario', 'escalasDia', 'escalasColunas'].forEach(function (nome) {
      var grade = window.RosterWork[nome];
      if (grade && grade.atualizarCelula) grade.atualizarCelula(String(unidadeId), iso, leitura);
    });
  }

  /* ler a grade de novo fecha o painel aberto (a grade refeita não tem mais a célula dele): espera ele fechar */
  function relerGrade() {
    if (!gradeParaReler || (RosterWork.painel && RosterWork.painel.estaAberto())) return;
    gradeParaReler = false;
    tela.redesenhar();
  }

  /* os dias que ficaram prontos: só as células deles mudam. O Militares e a Minha escala não têm célula para trocar: quando
     a fila acaba, leem de novo */
  function redesenharProntos(prontos, filaAcabou) {
    var corpo = corpoDaTela();
    if (!corpo) return;
    if (!corpo.querySelector('.escala-mes-celula[data-iso]')) {
      if (filaAcabou && (tela.modo() === 'militares' || tela.modo() === 'minha')) gradeParaReler = true;
      return;
    }
    var naTela = prontos.filter(function (k) {
      var p = k.split('|');
      return corpo.querySelector('.escala-mes-celula[data-unidade-id="' + p[0] + '"][data-iso="' + p[1] + '"]');
    });
    if (!naTela.length) return;
    var ids = {}, datas = [];
    naTela.forEach(function (k) { var p = k.split('|'); ids[p[0]] = true; datas.push(p[1]); });
    datas.sort();
    var leitura = RosterWork.escalasDados.carregar(Object.keys(ids), datas[0], datas[datas.length - 1], { daTela: true, semAviso: true });
    naTela.forEach(function (k) { var p = k.split('|'); atualizarCelula(p[0], p[1], leitura); });
  }

  function receberDias(lista) {
    var agora = {}, semAgora = {};
    lista.forEach(function (d) {
      if (d.so_sem) semAgora[chave(d.unidade, d.data)] = true;
      else agora[chave(d.unidade, d.data)] = !!d.fila;
    });
    /* a parte sem as extras: a linha da Falta de gente do dia que passou a esperar por ela fica cinza, e a do que ficou
       pronto lê a conta de novo (a célula não muda) */
    var semEsperam = Object.keys(semAgora).filter(function (k) { return !soSem[k]; });
    var semProntos = Object.keys(soSem).filter(function (k) { return !semAgora[k]; });
    soSem = semAgora;
    if ((semEsperam.length || semProntos.length) && RosterWork.escalasFalta && RosterWork.escalasFalta.semMudou) {
      RosterWork.escalasFalta.semMudou(semEsperam, semProntos);
    }
    var prontos = Object.keys(dias).filter(function (k) { return !(k in agora); });
    /* as leituras guardadas (a caixa da célula abre com elas) dos dias que mudaram sozinhos saem: os que entraram (alguém
       mudou o dia) e os que saíram da fila do recálculo (refeitos). A cópia que fica pronta não muda o dado real que a
       caixa lê, e as leituras dos outros dias ficam (escalas-dados.js) */
    var mudaram = Object.keys(agora).filter(function (k) { return !(k in dias); })
      .concat(Object.keys(dias).filter(function (k) { return dias[k] && agora[k] !== true; }));
    if (mudaram.length && RosterWork.escalasDados && RosterWork.escalasDados.esquecerDias) RosterWork.escalasDados.esquecerDias(mudaram);
    var tinhaFila = temFila();
    dias = agora;
    Object.keys(corrigidos).forEach(function (k) { if (!(k in agora)) delete corrigidos[k]; });
    var filaAcabou = tinhaFila && !temFila();
    /* a cópia dos dias salvos ficou pronta: eles voltam a ser lidos dela (escalas-dados.js) */
    if (prontos.length && RosterWork.escalasDados && RosterWork.escalasDados.esquecerCertos) RosterWork.escalasDados.esquecerCertos(prontos);
    /* e a Falta de gente desses dias, que veio da cópia de antes, é lida de novo com a célula refeita */
    if (prontos.length && RosterWork.escalasFalta) RosterWork.escalasFalta.esquecer(prontos);
    /* e os erros da dica do gráfico desses dias, também lidos da cópia de antes */
    if (prontos.length && RosterWork.escalasCelulaErros) RosterWork.escalasCelulaErros.esquecer(prontos);
    /* e a extrajornada do painel e da célula, lida da cópia de antes: o mês dela é lido de novo, e a nota da aba segue o
       dia (a cada conferência, com ou sem dia pronto) */
    if (RosterWork.escalasPainelExtra && RosterWork.escalasPainelExtra.esquecer) RosterWork.escalasPainelExtra.esquecer(prontos);
    if (prontos.length || filaAcabou) redesenharProntos(prontos, filaAcabou);
    relerGrade();
    marcar();
    mostrarNota();
    esperas = esperas.filter(function (e) { if (e.vale()) return true; e.resolver(); return false; });
    /* a fila o banco esvazia sozinho (a rotina de fundo, a cada 20 s): a tela só confere e mostra */
  }

  function agendar() {
    clearTimeout(conferirTimer);
    if (!Object.keys(dias).length && !Object.keys(soSem).length && !esperas.length && !gradeParaReler) return;
    if (document.visibilityState !== 'visible') return;   // volta pelo visibilitychange
    conferirTimer = setTimeout(conferir, (esperas.length || temFila()) ? CONFERIR_ESPERANDO_MS : CONFERIR_MS);
  }

  function conferir() {
    clearTimeout(conferirTimer);
    if (!ativa() || !RosterWork.escalasDados || !tela.data()) return;
    var faixa = faixaDaTela();
    if (!faixa.ids.length) return;
    var meu = ++conferirToken;
    RosterWork.escalasDados.lerDiasAtualizando(faixa.ids, faixa.inicio, faixa.fim, faltaLigada()).then(function (lista) {
      if (meu !== conferirToken || !ativa()) return;
      if (lista) receberDias(lista);   // sem a leitura (falha), fica como está e tenta de novo
      agendar();
    });
  }

  /* os dias que a grade leu da cópia vêm marcados na mesma leitura: entram na lista mesmo que a conferência já não os veja
     (a cópia pode ter ficado pronta logo depois da leitura) */
  function receberGrade(chaves) {
    if (!ativa() || !chaves || !chaves.length) return;
    chaves.forEach(function (k) {
      if (!(k in dias)) dias[k] = false;
      delete corrigidos[k];
    });
    marcar();
    mostrarNota();
    agendar();
  }

  /* o painel do dia e a caixa da célula: resolve quando o dia sai da fila. Com opcoes.ainda (enquanto quem espera ainda
     quer o dia), ele passa na frente da fila, e opcoes.aoAndar(n) diz a etapa do banco (1: refazendo; 2: pronto) */
  function esperar(unidadeId, iso, opcoes) {
    if (opcoes && opcoes.ainda) passarNaFrente(unidadeId, iso, opcoes);
    return new Promise(function (resolver) {
      esperas.push({ vale: function () { return pendente(unidadeId, iso); }, resolver: resolver });
      agendar();
    });
  }

  /* o dia esperado passa na frente da fila: o banco refaz agora os dias da unidade até ele, um pedaço por pedido
     (escala_dia_na_frente), enquanto alguém ainda espera por ele; pronto, a conferência vem na hora e a espera se
     cumpre. Um dia por vez: o pedido de outro dia toma o lugar. Parado (ninguém mais espera, outro dia tomou o lugar ou o
     pedido falhou), o resto fica para a rotina do banco, e a espera segue pela conferência */
  function passarNaFrente(unidadeId, iso, quem) {
    var k = chave(unidadeId, iso);
    if (naFrente && naFrente.chave === k) { naFrente.quem.push(quem); return; }
    var vez = naFrente = { chave: k, quem: [quem] };
    function andou(n) { vez.quem.forEach(function (q) { if (q.aoAndar) q.aoAndar(n); }); }
    (function pedir() {
      vez.quem = vez.quem.filter(function (q) { return q.ainda(); });
      if (naFrente !== vez || !ativa() || !vez.quem.length) { if (naFrente === vez) naFrente = null; return; }
      RosterWork.escalasDados.diaNaFrente(unidadeId, iso).then(function (r) {
        if (naFrente !== vez) return;
        if (!r) { naFrente = null; return; }
        andou(r.pronto ? 2 : 1);
        if (!r.pronto) { pedir(); return; }
        naFrente = null;
        if (ativa()) conferir();
      });
    })();
  }

  /* o primeiro dia da unidade que a fila ainda vai refazer, até iso (o que a conta do painel refaz primeiro) */
  function primeiroNaFila(unidadeId, iso) {
    var antes = iso;
    Object.keys(dias).forEach(function (k) {
      var p = k.split('|');
      if (dias[k] && p[0] === String(unidadeId) && p[1] < antes) antes = p[1];
    });
    return antes;
  }

  /* o painel abriu um dia já refeito: ele lê o dado real, e a célula fica igual ao painel */
  function corrigir(unidadeId, iso) {
    corrigidos[chave(unidadeId, iso)] = true;
    atualizarCelula(unidadeId, iso);
    marcar();
    mostrarNota();
  }

  /* o Salvar do painel: a célula lê o dado real (leitura, a do dia em todas as colunas) e não fica amarela enquanto a cópia
     dela é refeita */
  function salvou(unidadeId, iso, leitura) {
    if (ativa()) corrigidos[chave(unidadeId, iso)] = true;
    atualizarCelula(unidadeId, iso, leitura);
    if (!ativa()) return;
    marcar();
    mostrarNota();
  }

  /* o Salvar que relê a grade inteira: os dias salvos já vêm com o dado real (escalas-dados.js › lerCerto) e ficam
     certos na tela, sem a borda amarela, enquanto a cópia deles é refeita. chaves = ['unidade|dia'] */
  function certos(chaves) {
    if (!ativa()) return;
    (chaves || []).forEach(function (k) { corrigidos[k] = true; });
    marcar();
    mostrarNota();
  }

  /* ---------- o Imprimir ---------- */

  function filaAte(fila, fim) { return (fila || []).some(function (f) { return f.proxima_data <= fim; }); }

  /* com a fila ainda refazendo dias até o fim do período: o painel mostra a espera e a impressão abre sozinha quando ela
     termina; passando do limite, abre avisando (abrir(true)). O PDF lê o dado real: só a fila faz esperar */
  function aoImprimir(fim, titulo, abrir) {
    if (!RosterWork.lerFilaRecalculo) { abrir(false); return; }
    RosterWork.lerFilaRecalculo().then(function (fila) {
      if (!ativa()) return;
      if (filaAte(fila, fim)) esperarParaImprimir(fim, titulo, abrir);
      else abrir(false);
    });
  }

  function esperarParaImprimir(fim, titulo, abrir) {
    var meu = ++esperaImpressao;
    RosterWork.painel.abrir({ titulo: titulo, aoFechar: function () { if (meu === esperaImpressao) esperaImpressao++; } });
    var corpo = RosterWork.painel.corpo(), rodape = RosterWork.painel.rodape();
    corpo.textContent = '';
    corpo.appendChild(RosterWork.painel.criarAtualizando(RosterWork.mensagens.escala.imprimirAtualizando));
    if (rodape) { rodape.textContent = ''; rodape.classList.add('oculto'); }
    var limite = Date.now() + IMPRIMIR_LIMITE_MS;
    (function conferirFila() {
      setTimeout(function () {
        if (meu !== esperaImpressao || !ativa()) return;
        RosterWork.lerFilaRecalculo().then(function (fila) {
          if (meu !== esperaImpressao || !ativa()) return;
          if (!filaAte(fila, fim)) abrir(false);
          else if (Date.now() >= limite) abrir(true);
          else conferirFila();
        });
      }, CONFERIR_ESPERANDO_MS);
    })();
  }

  /* o aviso do painel de impressão aberto no limite: o erro grave da escala, se houver; senão, que o período ainda pode mudar */
  function conferirImpressao(escolhas, estado) {
    var m = RosterWork.mensagens.escala;
    var erros = RosterWork.escalasImpressao ? RosterWork.escalasImpressao.conferirErros(escolhas, estado) : null;
    return Promise.resolve(erros).then(function (aviso) {
      return aviso || { nivel: 'alerta', titulo: m.imprimirAindaTitulo, descricao: m.imprimirAindaDescricao };
    });
  }

  /* ---------- a página ---------- */

  /* a Escala chama isto a cada visita (o fragmento é novo) */
  function ligar(opcoes) {
    tela = opcoes;
    dias = {};
    corrigidos = {};
    soSem = {};
    esperas = [];
    naFrente = null;
    gradeParaReler = false;
    esperaImpressao++;
    clearTimeout(conferirTimer);
    ligarVigia();
  }

  /* a aba voltou a aparecer: confere na hora (escondida, não confere) */
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && ativa()) conferir();
  });

  window.RosterWork.escalaAtualizando = {
    ligar: ligar, conferir: conferir, receberGrade: receberGrade, salvou: salvou, certos: certos, atualizarCelula: atualizarCelula,
    pendente: pendente, certo: certo, emAnalise: emAnalise, naFilaNoDia: naFilaNoDia, soCopia: soCopia, esperar: esperar,
    primeiroNaFila: primeiroNaFila, soSemPendente: soSemPendente, corrigir: corrigir,
    aoImprimir: aoImprimir, conferirImpressao: conferirImpressao
  };
})();
