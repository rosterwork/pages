/* ============================================================
   ESCALA — o Pôr na escala e o Remover da escala do painel do dia
   O posto fora da escala por falta de gente (o automático) pode ficar
   na escala, abaixo do mínimo (Pôr na escala); o que o administrador
   manteve na escala volta ao automático (Remover da escala). O mesmo
   botão vai no erro do alto da lista (escalas-painel.js) e na nota do
   cartão do posto, embaixo do nome, com a frase do erro dele
   (escalas-painel-editar.js › caixaPosto). O clique põe a mudança no
   rascunho do dia (postos_mantidos, os postos mantidos na escala no
   horário) num passo só, com o Desfazer, e a tela mostra o dia como
   vai ficar; só o Salvar do rodapé grava.
   ============================================================ */
(function () {
  'use strict';
  window.RosterWork = window.RosterWork || {};

  function M() { return RosterWork.mensagens.escala.falta; }
  function api() { return RosterWork.escalasPainelEditar && RosterWork.escalasPainelEditar.sub; }
  function preencher(t, d) { return String(t || '').replace(/\{(\w+)\}/g, function (_, k) { return d && d[k] != null ? d[k] : ''; }); }

  /* o mantido do rascunho que cruza algum horário do erro, no mesmo posto */
  function cruzaAlgum(m, c) {
    var H = RosterWork.horario, f = H.faixa(m);
    return m.posto_id === c.posto_id && c.periodos.some(function (p) { return !!H.cruza(f, H.faixa(p)); });
  }

  /* manter = o posto fica na escala nos horários do erro; senão, os mantidos desses horários saem (o automático) */
  function responder(c, manter) {
    var A = api();
    if (!A || !A.livre()) return;
    A.mudar(function () {
      var r = A.rascunho();
      var lista = (r.postos_mantidos || []).filter(function (m) { return !cruzaAlgum(m, c); });
      if (manter) c.periodos.forEach(function (p) { lista.push({ posto_id: c.posto_id, hi: p.hi, hf: p.hf }); });
      r.postos_mantidos = lista;
    });
  }

  /* o botão do que dá para mudar no posto (c = { posto_id, mudar, periodos }), só para quem edita o dia: o Pôr na escala
     (manter) ou o Remover da escala (voltar); o mesmo no erro do alto da lista e na nota do cartão */
  function botao(c) {
    var A = api();
    if (!c || !c.mudar || !(c.periodos || []).length || !A || !A.diaAberto()) return null;
    var b = RosterWork.tpl(c.mudar === 'manter' ? 'tpl-escala-falta-por' : 'tpl-escala-falta-remover');
    if (b) b.addEventListener('click', function () { responder(c, c.mudar === 'manter'); });
    return b;
  }

  /* os horários juntos (os pedaços que se encostam viram um) */
  function juntar(periodos) {
    var H = RosterWork.horario;
    return H.uniao(periodos.map(function (p) { return H.faixa(p); })).map(H.periodo);
  }
  /* " das 20:00 às 08:00" (vazio no dia todo) */
  function textoFaixas(periodos) {
    if (periodos.length === 1 && periodos[0].hi === '08:00' && periodos[0].hf === '08:00') return '';
    var molde = ((RosterWork.mensagens.escala.erros || {}).postoFora || {}).faixa || '';
    return ' ' + periodos.map(function (p) { return preencher(molde, p); }).join(' e ');
  }
  /* a unidade do dia, sem o caminho ("1ºPEL") */
  function unidadeDoDia() {
    var P = RosterWork.escalasPainel, c = P && P.contexto ? P.contexto() : null;
    return ((c && c.unidadeNome) || '').split('/').pop().trim();
  }

  /* o que dá para mudar no posto no dia, dos erros (o do próprio posto e os que o da unidade abaixo do mínimo causou) e dos
     postos mantidos do rascunho: o fora por falta de gente na unidade, o fora pelas regras da Distribuição e o mantido na
     escala (no mínimo, sem erro: só o botão), cada um com os horários de todos os pedaços */
  function doPosto(posto, problemas, mantidos) {
    var id = posto && posto.id, r = {};
    function juntarEm(tipo, p, mudar, unidade) {
      var n = r[tipo] = r[tipo] || { mudar: mudar, nivel: Number(p.nivel) || 1, periodos: [], pessoas: null, minimo: p.limite, unidade: null };
      n.periodos.push({ hi: p.hi, hf: p.hf });
      if (p.quantidade != null) n.pessoas = n.pessoas == null ? Number(p.quantidade) : Math.min(n.pessoas, Number(p.quantidade));
      if (unidade) n.unidade = n.unidade ? { pessoas: Math.min(n.unidade.pessoas, unidade.pessoas), total: n.unidade.total } : unidade;
      if (p.limite != null && n.minimo == null) n.minimo = p.limite;
    }
    (problemas || []).forEach(function (p) {
      if (p.codigo === 'unidade_abaixo_minimo') {
        (p.causados || []).forEach(function (c) {
          if (c.posto_id !== id || !c.mudar) return;
          juntarEm(c.mudar === 'manter' ? 'foraUnidade' : 'mantida', c, c.mudar, { pessoas: Number(p.quantidade), total: p.limite });
        });
      } else if (p.posto_id === id && p.mudar) {
        juntarEm(p.mudar === 'manter' ? 'foraRegras' : 'mantida', p, p.mudar);
      }
    });
    if (!r.mantida) (mantidos || []).forEach(function (m) {
      if (m.posto_id === id) juntarEm('mantida', { hi: m.hi, hf: m.hf }, 'voltar');
    });
    return r;
  }

  /* a frase da nota: o fora diz o horário e por que falta gente; o mantido, quantos tem (no mínimo, nenhuma) */
  function frase(tipo, n, posto) {
    var m = M();
    if (tipo === 'foraUnidade') return m.foraUnidade(textoFaixas(n.periodos), unidadeDoDia(), n.unidade.pessoas, n.unidade.total, n.minimo);
    if (tipo === 'foraRegras') return preencher(m.foraRegras, { faixas: textoFaixas(n.periodos), minimo: n.minimo });
    if (n.pessoas == null) return '';
    if (!n.pessoas) return preencher(m.mantidaVazia, { minimo: n.minimo });
    return preencher(posto.sem_condutor ? m.mantidaSemCondutor : m.mantidaAbaixo, { pessoas: n.pessoas, minimo: n.minimo });
  }

  /* a nota do cartão do posto, embaixo do nome: uma linha do aviso do alto da lista por erro, na cor dele, com o botão para
     quem edita o dia (o mantido no mínimo: só o botão). Sem nada, null */
  var ORDEM = ['foraUnidade', 'foraRegras', 'mantida'];
  function nota(posto, problemas, mantidos) {
    var r = doPosto(posto, problemas, mantidos), caixa = null;
    ORDEM.forEach(function (tipo) {
      var n = r[tipo];
      if (!n) return;
      n.periodos = juntar(n.periodos);
      var texto = frase(tipo, n, posto);
      var b = botao({ posto_id: posto.id, mudar: n.mudar, periodos: n.periodos });
      if (!texto && !b) return;
      var linha = RosterWork.tpl('tpl-escala-distribuicao-aviso-item');
      caixa = caixa || RosterWork.tpl('tpl-escala-posto-nota');
      if (!linha || !caixa) return;
      if (n.nivel === 2) linha.classList.add('escala-distribuicao-aviso-item--alerta');
      if (texto) linha.querySelector('span').textContent = texto;
      else linha.textContent = '';
      if (b) linha.appendChild(b);
      caixa.appendChild(linha);
    });
    return caixa && caixa.children.length ? caixa : null;
  }

  window.RosterWork.escalasPainelFalta = { botao: botao, nota: nota };
})();
