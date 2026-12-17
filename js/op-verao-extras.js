/* ============================================================
   OP. VERÃO — o posto do turno extra do guarda-vidas civil
   A regra dos Ajustes (Op. Verão › Extras dos guarda-vidas civis): o
   extra completa primeiro o posto com menos gente no turno (no mesmo
   horário, militares e civis, fora o Oficial de Praia); empatando, o
   de número maior. Assim, se faltar, quem fica com um a menos é o 1,
   depois o 2, e assim por diante, na ordem dos Postos. O Guarda-vidas
   civis extras da caixa do dia (op-verao-quem-trabalha.js) e o
   Adicionar novo guarda-vidas civil dele (op-verao-caixa.js) põem o extra
   no posto que ela dá, sem perguntar, e o horário mudado ali escolhe
   o posto de novo; só sem posto nenhum ele fica no Sem posto. Depois,
   o Mudar o horário e onde fica muda como em qualquer um.
   Não cria HTML nem escreve estilo.
   RosterWork.opVeraoExtras.{ posto(s, linhas, h), noPosto(s, linhas, linha) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  /* o posto do extra novo no horário h ({ inicio, fim }), entre as linhas do dia s: o com menos gente no horário,
     contado do último posto para o primeiro (no empate, fica o de número maior); { id, nome } ou null (sem posto) */
  function posto(s, linhas, h) {
    var postos = s.postos || [], escolhido = null, menos = Infinity;
    for (var i = postos.length - 1; i >= 0; i--) {
      var p = postos[i];
      var gente = linhas.filter(function (l) { return !l.oficial && l.posto_id === p.id && l.inicio < h.fim && h.inicio < l.fim; }).length;
      if (gente < menos) { menos = gente; escolhido = p; }
    }
    return escolhido ? { id: escolhido.id, nome: escolhido.nome } : null;
  }

  /* a linha vira turno extra, no posto da regra para o horário dela (contadas as outras linhas do dia s) */
  function noPosto(s, linhas, linha) {
    var p = posto(s, linhas.filter(function (l) { return l !== linha && l.chave !== linha.chave; }), { inicio: linha.inicio, fim: linha.fim });
    linha.extra = true;
    linha.posto_id = p ? p.id : null;
    linha.posto_nome = p ? p.nome : null;
    return linha;
  }

  RW.opVeraoExtras = { posto: posto, noPosto: noPosto };
})();
