/* ============================================================
   ESCALAS — a Falta de gente (a última opção dos Filtros)
   Marcada, embaixo do gráfico de cada unidade nas grades (Mês, Semana
   e Colunas), a linha dos horários de 6 h, a mesma da Extrajornada
   (o componente geral-falta-gente): quantos ainda faltam para o
   mínimo ("1 de 2" quando as extras cobriram parte), o certo quando
   não falta ninguém e o "+1" das extras a mais. Os números vêm do
   banco (escala_falta_mes: a falta sem as extras que já estão na
   escala e com elas), lidos só com a opção marcada, numa leitura só
   para as unidades e os dias da tela, e guardados aqui; a célula
   refeita com o gráfico diferente (a escala mudou) lê de novo. Como a
   grade, o dia que mudou e ainda não foi refeito vem da cópia de antes
   (a célula está com a borda amarela) e é lido de novo quando a cópia
   fica pronta; o dia que o Salvar acabou de gravar (certo na tela) vem
   do dado real, numa leitura à parte. A grade sai como sempre e, na
   célula que espera a conta, a linha já entra cinza, respirando
   (RosterWork.faltaGente.carregando), até os números chegarem. O dia
   com mudança no rascunho (a conta do banco lê o dia gravado, e os
   números dele podem estar errados) fica com a linha cinza desde a
   mudança até o Salvar, sem pedir a conta; com o Cancelar ou o
   Desfazer, os números voltam. Sem a
   leitura (o banco falhou), a linha sai. A folha das grades (o
   Imprimir, com a opção marcada) pede a mesma conta por
   paraImpressao, com o dado real, como a leitura da impressão.
   Não cria HTML (o componente clona o molde) nem escreve estilo.
   RosterWork.escalasFalta.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var dados = {};          // 'unidade|dia' -> { sem, com, marca } (marca: o gráfico da célula quando a conta foi pedida)
  var pendentes = {};      // 'unidade|dia' -> a marca do gráfico, à espera da leitura
  var lendo = {};          // 'unidade|dia' -> a marca do gráfico, com a leitura no ar
  var mexidos = {};        // 'unidade|dia' -> true: a linha ficou cinza pelo rascunho (o Salvar esquece a conta guardada dele)
  var agendada = false;
  var SELETOR = '.escala-mes-celula[data-iso][data-unidade-id]';

  function ligada() { return !!(RW.escalasFiltros && RW.escalasFiltros.faltaDeGente && RW.escalasFiltros.faltaDeGente()); }
  function chave(cel) { return cel.dataset.unidadeId + '|' + cel.dataset.iso; }
  function marca(g) { return (g.dataset.cob || '') + '/' + (g.dataset.erro || ''); }
  function celulas() { return document.querySelectorAll(SELETOR); }

  /* as extras de cada horário de 6 h (1 a 4): quantos de extra no dia cobrem o horário inteiro */
  function extrasDe(pessoas) {
    var e = { 1: 0, 2: 0, 3: 0, 4: 0 };
    (pessoas || []).forEach(function (p) {
      if (p.origem !== 'extra') return;
      var horas = {};
      (p.periodos || []).forEach(function (per) {
        if (!per.inicio || !per.fim) return;
        var f = RW.horario.faixa({ hi: per.inicio, hf: per.fim });
        for (var m = f[0]; m < Math.min(f[1], 1440); m += 60) horas[Math.floor(m / 60)] = true;
      });
      [1, 2, 3, 4].forEach(function (b) {
        for (var h = (b - 1) * 6; h < b * 6; h++) if (!horas[h]) return;
        e[b]++;
      });
    });
    return e;
  }

  /* o dia em que só falta a parte da cópia sem as extras (escalas-atualizando.js): a conta dele ainda vai mudar */
  function semPendente(cel) {
    var A = RW.escalaAtualizando;
    return !!(A && A.soSemPendente && A.soSemPendente(cel.dataset.unidadeId, cel.dataset.iso));
  }

  /* o dia da célula tem mudança no rascunho: no Dia (todas as unidades do dia: o remanejamento mexe em duas), na
     guarnição do Ciclo (a unidade, daquele dia em diante), nos afastamentos mexidos na grade (a unidade de cada um, nos
     dias dele) ou nas trocas canceladas. Os números dele podem estar errados até o Salvar */
  function noRascunho(cel) {
    var iso = cel.dataset.iso, uid = String(cel.dataset.unidadeId);
    var D = RW.escalasRascunhoDias, A = RW.afastamentosRascunho, T = RW.escalasRascunhoTrocas;
    if (D && D.porDia().some(function (d) {
      return (d.dia && d.iso === iso) || (d.ciclo && iso >= d.iso && String(d.unidadeId) === uid);
    })) return true;
    if (A && A.naEscala && A.naEscala() && A.mexidos().some(function (m) {
      return iso >= m.inicio && iso <= m.fim && (!m.unidadeId || String(m.unidadeId) === uid);
    })) return true;
    return !!T && T.dias().indexOf(iso) >= 0;
  }

  /* a linha de uma célula: tira a que estiver e, marcada a opção, desenha a do gráfico de agora; com a conta dele ainda
     pedida (à espera ou no ar), esperando a parte sem as extras ou com o dia mudado no rascunho, as casinhas cinzas no
     lugar */
  function desenhar(cel) {
    var velha = cel.querySelector('.falta-gente');
    if (velha) velha.parentNode.removeChild(velha);
    var g = cel.querySelector('.escala-mes-grafico'), k = chave(cel), d = dados[k];
    if (!ligada() || !g) return;
    if (noRascunho(cel)) { mexidos[k] = true; RW.faltaGente.carregando(g); return; }
    if (d && d.marca === marca(g) && !semPendente(cel)) {
      var x = (cel.dataset.faltaExtras || '0,0,0,0').split(',').map(Number);
      RW.faltaGente.linha(g, RW.faltaGente.porHorario(d.sem, d.com, { 1: x[0], 2: x[1], 3: x[2], 4: x[3] }, g.dataset.erro));
    } else if (pendentes[k] === marca(g) || lendo[k] === marca(g) || semPendente(cel)) RW.faltaGente.carregando(g);
  }

  /* a célula pede a conta do banco (as que pedirem juntas vão numa leitura só); até ela chegar, as casinhas cinzas */
  function pedir(cel) {
    var g = cel.querySelector('.escala-mes-grafico');
    if (!g) return;
    /* o dia mudado no rascunho não pede a conta (ela viria do dia gravado): fica cinza até o Salvar */
    if (noRascunho(cel)) { desenhar(cel); return; }
    var d = dados[chave(cel)];
    /* a conta já chegou, ou a do mesmo gráfico já está no ar (a célula foi refeita igual) */
    if ((d && d.marca === marca(g)) || lendo[chave(cel)] === marca(g)) { desenhar(cel); return; }
    pendentes[chave(cel)] = marca(g);
    desenhar(cel);
    if (agendada) return;
    agendada = true;
    setTimeout(ler, 0);
  }

  /* lê a conta das células que esperam: as dos dias certos na tela (o Salvar acabou de gravar) com o dado real, as outras
     aceitando a cópia de antes, como a grade */
  function ler() {
    agendada = false;
    var marcas = pendentes, chaves = Object.keys(marcas);
    pendentes = {};
    if (!chaves.length || !ligada()) return;
    chaves.forEach(function (k) { lendo[k] = marcas[k]; });
    var at = RW.escalaAtualizando;
    var certas = chaves.filter(function (k) { var p = k.split('|'); return !!(at && at.certo(p[0], p[1])); });
    lerGrupo(chaves.filter(function (k) { return certas.indexOf(k) < 0; }), marcas, true);
    lerGrupo(certas, marcas, false);
  }

  /* uma leitura: as unidades das células, do primeiro ao último dia */
  function lerGrupo(chaves, marcas, copia) {
    if (!chaves.length) return;
    var unidades = [], ini = null, fim = null;
    chaves.forEach(function (k) {
      var p = k.split('|'), uid = +p[0], dia = p[1];
      if (unidades.indexOf(uid) < 0) unidades.push(uid);
      if (!ini || dia < ini) ini = dia;
      if (!fim || dia > fim) fim = dia;
    });
    var corpo = { p_unidade_ids: unidades, p_inicio: ini, p_fim: fim };
    /* o modo treino não pede a cópia (escalas-dados.js › carregar) */
    if (copia && !(RW.treino && RW.treino.ligado())) corpo.p_aceita_copia = true;
    RW.rpc('escala_falta_mes', corpo).then(function (r) {
      if (!r) { console.error('[Escala] Falta de gente: a leitura escala_falta_mes não veio'); chegou(chaves, marcas); return; }
      chaves.forEach(function (k) {
        var p = k.split('|');
        dados[k] = { sem: ((r.sem || {})[p[0]] || {})[p[1]] || {}, com: ((r.com || {})[p[0]] || {})[p[1]] || {}, marca: marcas[k] };
      });
      chegou(chaves, marcas);
    }).catch(function (e) { console.error('[Escala] Falta de gente: a leitura escala_falta_mes falhou', e); chegou(chaves, marcas); });
  }

  /* a leitura voltou (com a conta ou sem ela): as células dela trocam as casinhas cinzas pelos números ou, sem a conta,
     ficam sem a linha. A que foi pedida de novo nesse meio tempo (o gráfico mudou) continua esperando a dela */
  function chegou(chaves, marcas) {
    chaves.forEach(function (k) { if (lendo[k] === marcas[k]) delete lendo[k]; });
    Array.prototype.forEach.call(celulas(), function (cel) { if (chaves.indexOf(chave(cel)) >= 0) desenhar(cel); });
  }

  /* a célula acabou de ser feita (escalas-celula.js › preencherCelula): guarda as extras do dia (para quando a opção for
     marcada) e, marcada, desenha ou pede a conta */
  function decorar(cel, pessoas) {
    if (!cel.dataset.iso || !cel.dataset.unidadeId) return;
    var e = extrasDe(pessoas);
    cel.dataset.faltaExtras = [e[1], e[2], e[3], e[4]].join(',');
    if (ligada()) pedir(cel);
  }

  /* a opção mudou: marcada, as células da tela desenham ou pedem a conta, e a conferência dos dias que ainda podem mudar
     passa a trazer os que esperam a parte sem as extras; desmarcada, as linhas somem */
  function atualizar() {
    var sim = ligada();
    Array.prototype.forEach.call(celulas(), function (cel) { if (sim) pedir(cel); else desenhar(cel); });
    if (sim && RW.escalaAtualizando) RW.escalaAtualizando.conferir();
  }

  /* a conta para a folha das grades (escalas-impressao-grade.js): a falta das unidades e dos dias que saem, lida no banco
     com o dado real, as extras de cada horário e a cor de cada hora do gráfico da folha. dados = a leitura da escala da
     impressão. Devolve a promessa de { unidade: { dia: os horários (geral-falta-gente) } }; a leitura que falha rejeita
     (a prévia mostra o aviso dela) */
  function paraImpressao(ids, inicio, fim, dados) {
    return RW.rpc('escala_falta_mes', { p_unidade_ids: ids, p_inicio: inicio, p_fim: fim }).then(function (r) {
      if (!r) throw new Error('falha');
      var falta = {};
      ids.forEach(function (uid) {
        var sem = (r.sem || {})[uid] || {}, com = (r.com || {})[uid] || {};
        falta[uid] = {};
        /* os dias com gráfico (a linha fica embaixo dele) */
        Object.keys((dados.cobertura || {})[uid] || {}).forEach(function (dia) {
          falta[uid][dia] = RW.faltaGente.porHorario(sem[dia] || {}, com[dia] || {}, extrasDe(((dados.militares || {})[uid] || {})[dia]),
            ((dados.erro || {})[uid] || {})[dia] || null);
        });
      });
      return falta;
    });
  }

  /* o rascunho mudou (qualquer parte): na hora, sem esperar a prévia, a linha do dia mudado fica cinza e a do dia que
     voltou ao gravado mostra os números guardados (a célula refeita depois pede a conta, se precisar) */
  window.addEventListener('rosterwork_escala_rascunho', function () {
    if (ligada()) Array.prototype.forEach.call(celulas(), desenhar);
  });
  /* o Salvar gravou (o aviso vem antes de a grade ler de novo): a conta guardada dos dias que ficaram cinza e a do dia
     salvo saem, e a célula refeita pede a conta certa (o gráfico pode voltar igual mesmo com os números mudados) */
  window.addEventListener('rosterwork_escala_salva', function (e) {
    var iso = e && e.detail && e.detail.iso;
    Object.keys(dados).forEach(function (k) { if (mexidos[k] || (iso && k.split('|')[1] === iso)) delete dados[k]; });
    mexidos = {};
  });

  RW.escalasFalta = {
    /* a opção marcada: a forma da grade que espera os dados já tem as casinhas (escalas-esqueleto.js) */
    ligada: ligada,
    decorar: decorar,
    atualizar: atualizar,
    paraImpressao: paraImpressao,
    /* a cópia dos dias ficou pronta (escalas-atualizando.js): a célula refeita lê a conta de novo. chaves = ['unidade|dia'] */
    esquecer: function (chaves) { (chaves || []).forEach(function (k) { delete dados[k]; }); },
    /* a parte sem as extras dos dias (escalas-atualizando.js): a linha do que passou a esperar por ela fica cinza, e a do
       que ficou pronto lê a conta de novo (a célula não muda). esperam e prontos = ['unidade|dia'] */
    semMudou: function (esperam, prontos) {
      prontos.forEach(function (k) { delete dados[k]; });
      if (!ligada()) return;
      Array.prototype.forEach.call(celulas(), function (cel) {
        var k = chave(cel);
        if (prontos.indexOf(k) >= 0) pedir(cel);
        else if (esperam.indexOf(k) >= 0) desenhar(cel);
      });
    },
    /* a página é nova (a visita): esquece a conta guardada e confere a opção */
    reiniciar: function () { dados = {}; pendentes = {}; lendo = {}; mexidos = {}; atualizar(); }
  };
})();
