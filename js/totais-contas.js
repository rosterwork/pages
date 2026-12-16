/* ============================================================
   TOTAIS — as contas
   (RosterWork.totaisContas)
   O que cada número soma e como ele aparece, a partir das linhas do
   banco (uma por militar e mês, totais_ano_listar): a soma de um mês
   ou do ano de um militar e a da unidade, o valor de cada conta (o
   texto, o zero, a Extra atendida sem porcentagem), o Total da
   unidade (sem Trocas; na Extra atendida, a porcentagem da unidade),
   a Média por militar (na Extra atendida, a média das porcentagens) e
   o valor de ordenar pela coluna. Usado pela grade, pelo painel e
   pela impressão.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  /* as contas, na ordem do Mostrar */
  var MOSTRAR = ['horas', 'servicos', 'extra', 'atendida', 'op_verao', 'trabalhadas', 'sobreaviso', 'trocas', 'folga', 'afastado'];

  var CAMPOS = ['servicos', 'min_servico', 'extras', 'min_extra', 'min_folga', 'cobriu', 'passou', 'sobreavisos',
    'dias_op_verao', 'min_op_verao', 'dias_afastado'];
  /* a Extra atendida sem porcentagem: o que vale primeiro quando os meses diferem */
  var ESTADOS = ['nao_cabia', 'sem_termo', 'nao_quis', 'nao_pediu'];

  function M() { return RW.mensagens.totais; }

  /* "228", "12,5", "1.234" */
  function formatar(n) {
    return Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  }
  function horas(minutos) { return minutos / 60; }

  /* a soma das linhas (os meses de um militar, ou de vários): os campos, e da Extra atendida só os meses atendidos */
  function somar(linhas) {
    var s = { meses: 0, recebidas: 0, dava: 0, pedidas: 0, cabiam: 0, estados: {} };
    CAMPOS.forEach(function (c) { s[c] = 0; });
    (linhas || []).forEach(function (l) {
      if (!l) return;
      s.meses++;
      CAMPOS.forEach(function (c) { s[c] += Number(l[c]) || 0; });
      if (l.extra_estado === 'atendida') {
        s.recebidas += Number(l.extra_recebidas) || 0;
        s.dava += Number(l.extra_dava) || 0;
        s.pedidas += Number(l.extra_pedidas) || 0;
        s.cabiam += l.extra_cabiam == null ? (Number(l.extra_pedidas) || 0) : Number(l.extra_cabiam);
      }
      if (l.extra_estado) s.estados[l.extra_estado] = true;
    });
    return s;
  }

  /* a porcentagem da Extra atendida (null sem nenhum mês atendido) */
  function porcentagem(s) { return s.dava > 0 ? s.recebidas / s.dava * 100 : null; }
  function textoPorcentagem(p) { return Math.round(p) + '%'; }
  /* sem porcentagem: o estado que vale (null para quem não tira extra, o oficial) */
  function estadoDa(s) {
    for (var i = 0; i < ESTADOS.length; i++) if (s.estados[ESTADOS[i]]) return ESTADOS[i];
    return null;
  }

  /* o número de uma conta (null na Extra atendida sem porcentagem e nas Trocas, que são dois números) */
  function numero(chave, s) {
    switch (chave) {
      case 'servicos': return s.servicos;
      case 'horas': return horas(s.min_servico);
      case 'extra': return horas(s.min_extra);
      case 'op_verao': return horas(s.min_op_verao);
      case 'trabalhadas': return horas(s.min_servico + s.min_extra + s.min_op_verao);
      case 'sobreaviso': return s.sobreavisos;
      case 'folga': return horas(s.min_folga);
      case 'afastado': return s.dias_afastado;
      case 'atendida': return porcentagem(s);
      default: return null;
    }
  }

  /* o valor da célula do militar: { texto, zero, estado (a frase da Extra atendida), numero (a barra), vazio (o mês fora
     da área do administrador) } */
  function celula(chave, s) {
    if (!s || !s.meses) return { texto: '', vazio: true, numero: null };
    if (chave === 'trocas') {
      return { texto: s.cobriu + ' · ' + s.passou, zero: !s.cobriu && !s.passou, numero: null };
    }
    if (chave === 'atendida') {
      var p = porcentagem(s);
      if (p != null) return { texto: textoPorcentagem(p), zero: p === 0, numero: p };
      var e = estadoDa(s);
      return { texto: e ? M().atendida[e] : '', estado: !!e, numero: null };
    }
    var n = numero(chave, s);
    return { texto: formatar(n), zero: n === 0, numero: n };
  }

  /* o Total da unidade: a soma (s = a soma de todos); sem Trocas; na Extra atendida, a porcentagem da unidade */
  function total(chave, s) {
    if (!s || !s.meses || chave === 'trocas') return { texto: '' };
    if (chave === 'atendida') {
      var p = porcentagem(s);
      return p == null ? { texto: '' } : { texto: textoPorcentagem(p), zero: p === 0 };
    }
    var n = numero(chave, s);
    return { texto: formatar(n), zero: n === 0 };
  }

  /* a Média por militar (somas = a de cada militar): a conta dividida pelos militares; na Extra atendida, a média das
     porcentagens de quem tem; sem Trocas */
  function media(chave, somas) {
    if (chave === 'trocas') return { texto: '' };
    var lista = (somas || []).filter(function (s) { return s && s.meses; });
    if (chave === 'atendida') {
      var ps = lista.map(porcentagem).filter(function (p) { return p != null; });
      if (!ps.length) return { texto: '' };
      var m = ps.reduce(function (a, b) { return a + b; }, 0) / ps.length;
      return { texto: textoPorcentagem(m), zero: m === 0 };
    }
    if (!lista.length) return { texto: '' };
    var soma = lista.reduce(function (a, s) { return a + numero(chave, s); }, 0) / lista.length;
    return { texto: formatar(soma), zero: soma === 0 };
  }

  /* o valor de ordenar pela coluna (null vai sempre para o fim): nas Trocas, quem cobriu mais e, empatado, quem passou */
  function ordem(chave, s) {
    if (!s || !s.meses) return null;
    if (chave === 'trocas') return s.cobriu * 1000 + s.passou;
    return numero(chave, s);
  }

  window.RosterWork.totaisContas = {
    MOSTRAR: MOSTRAR,
    somar: somar, celula: celula, total: total, media: media, ordem: ordem, numero: numero,
    porcentagem: porcentagem, estadoDa: estadoDa, formatar: formatar, horas: horas
  };
})();
