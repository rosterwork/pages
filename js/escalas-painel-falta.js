/* ============================================================
   ESCALA — o Qual erro fica do painel do dia
   O erro da unidade abaixo do mínimo abre os erros que ele causou
   (escalas-painel.js › montarAvisoCausados). No que dá para trocar,
   o Mudar abre embaixo da linha a pergunta: o posto fora da escala
   (o automático) ou o posto na escala, abaixo do mínimo, com quem
   está nele. A resposta vai para o rascunho do dia (postos_mantidos,
   os postos que o administrador manteve na escala no horário) num
   passo só, com o Desfazer, e a tela mostra o dia como vai ficar; só
   o Salvar do rodapé grava. O Cancelar fecha sem mudar nada.
   ============================================================ */
(function () {
  'use strict';
  window.RosterWork = window.RosterWork || {};

  function M() { return RosterWork.mensagens.escala.falta; }
  function api() { return RosterWork.escalasPainelEditar && RosterWork.escalasPainelEditar.sub; }
  function preencher(t, d) { return String(t || '').replace(/\{(\w+)\}/g, function (_, k) { return d && d[k] != null ? d[k] : ''; }); }

  var aberta = null;   // a pergunta aberta (uma por vez)
  var vez = 0;         // o nome das bolinhas de cada pergunta
  function fechar() {
    if (aberta && aberta.parentNode) aberta.parentNode.removeChild(aberta);
    aberta = null;
  }

  /* o mantido do rascunho que cruza algum horário do erro, no mesmo posto */
  function cruzaAlgum(m, c) {
    var H = RosterWork.horario, f = H.faixa(m);
    return m.posto_id === c.posto_id && c.periodos.some(function (p) { return !!H.cruza(f, H.faixa(p)); });
  }

  /* a resposta: manter = o posto fica na escala nos horários do erro; senão, os desses horários saem (o automático) */
  function responder(c, manter) {
    var A = api();
    if (!A || !A.livre()) return;
    fechar();
    A.mudar(function () {
      var r = A.rascunho();
      var lista = (r.postos_mantidos || []).filter(function (m) { return !cruzaAlgum(m, c); });
      if (manter) c.periodos.forEach(function (p) { lista.push({ posto_id: c.posto_id, hi: p.hi, hf: p.hf }); });
      r.postos_mantidos = lista;
    });
  }

  /* abre a pergunta embaixo da linha do erro causado (c = { codigo, posto, posto_id, quantidade, limite, mudar, periodos });
     o Mudar de novo fecha */
  function perguntar(linha, c) {
    var A = api();
    if (!A || !A.livre() || !linha || !linha.parentNode) return;
    var mesma = !!aberta && aberta.previousSibling === linha;
    fechar();
    if (mesma) return;
    var caixa = RosterWork.tpl('tpl-escala-falta-escolha');
    if (!caixa) return;
    var erros = RosterWork.mensagens.escala.erros || {};
    var molde = erros.postoFora ? erros.postoFora.faixa : '';
    var faixa = c.periodos.map(function (p) { return preencher(molde, p); }).join(' e ');
    var dados = { posto: c.posto || '', minimo: c.limite, pessoas: c.quantidade, faixa: faixa };
    var mantida = c.mudar === 'voltar';
    caixa.querySelector('.escala-falta-titulo').textContent = preencher(M().titulo, dados);
    caixa.querySelector('.escala-falta-ajuda').textContent = preencher(M().ajuda, dados);
    caixa.querySelector('.escala-falta-fora').textContent = preencher(M().fora, dados);
    caixa.querySelector('.escala-falta-manter').textContent = preencher(mantida ? M().mantida : M().manter, dados);
    var fora = caixa.querySelector('input[value="fora"]'), manter = caixa.querySelector('input[value="manter"]');
    vez++;
    fora.name = manter.name = 'escala-falta-' + vez;
    fora.checked = !mantida;
    manter.checked = mantida;
    fora.addEventListener('change', function () { if (fora.checked && mantida) responder(c, false); });
    manter.addEventListener('change', function () { if (manter.checked && !mantida) responder(c, true); });
    caixa.querySelector('.escala-falta-cancelar').addEventListener('click', fechar);
    linha.parentNode.insertBefore(caixa, linha.nextSibling);
    aberta = caixa;
  }

  window.RosterWork.escalasPainelFalta = { perguntar: perguntar, fechar: fechar };
})();
