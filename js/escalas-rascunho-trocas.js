/* ============================================================
   ESCALAS — o rascunho das trocas canceladas na Escala
   O Cancelar a troca da caixa ao lado da linha (escalas-celula-
   cancelar-troca.js) não grava na hora: quando a caixa fecha pelo
   clique fora, os dias marcados de um documento entram aqui, as
   telas mostram os dias sem eles (a prévia, escala_previa com
   p_trocas) e só o Salvar do rodapé largo grava (escalas-painel-
   salvar.js › escala_painel_salvar_dias, antes dos dias, pelo mesmo
   código da página Trocas). O Cancelar do rodapé tira todos.
   Cada documento: { id (o registro_id), cancelar (o que vai ao banco:
   [{ registro_id }] quando o documento sai inteiro; senão, uma por
   troca, [{ troca_id }] ou, num só dia da troca guardada em par,
   [{ troca_id, parte }]), marcados (as chaves 'troca_id|data' dos
   dias marcados, para a caixa abrir com eles), dias (as datas que
   saem), unidadeId (o pelotão em que foi cancelado), texto (a linha
   da lista do rodapé) }. O mesmo documento de novo entra no lugar do
   de antes. Cada mudança é um passo do Desfazer, na ordem dos passos
   da Escala (escalas-rascunho-dias.js), e avisa a Escala
   (rosterwork_escala_rascunho), que redesenha o rodapé e mostra a
   prévia.
   API: RosterWork.escalasRascunhoTrocas.{ por(documento, onde),
   tem(id), item(id) (o documento, ou null), contar(), pedido() (o
   p_trocas), frases(), dias(), marcado(unidadeId, iso), naCelula()
   (o dia da célula do último, para o rodapé), tirar(id) (o que o
   banco recusou: o registro_id ou o troca_id), limpar() (o
   Cancelar), esquecer() (gravou), marcarSalvando(sim), gaveta }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var lista = [];          // os documentos com dias cancelados, na ordem em que entraram
  var pilhaDesfazer = [];  // a lista de antes de cada passo (o Desfazer volta um)
  var pilhaRefazer = [];   // os passos desfeitos
  var onde = null;         // o dia da célula em que a última entrou: { unidadeId, iso, unidadeNome }
  var salvando = false;

  function idDe(t) { return t.id; }
  function copia() { return JSON.stringify(lista); }

  function avisar() {
    window.dispatchEvent(new CustomEvent('rosterwork_escala_rascunho', { detail: { parte: 'trocas' } }));
  }
  /* cada mudança é um passo, também na ordem dos passos da Escala */
  function passo() {
    pilhaDesfazer.push(copia());
    pilhaRefazer = [];
    if (RW.escalasRascunhoDias) RW.escalasRascunhoDias.passou('trocas', null);
  }

  function tem(id) { return lista.some(function (t) { return idDe(t) === id; }); }
  function item(id) {
    var t = lista.filter(function (x) { return idDe(x) === id; })[0];
    return t ? JSON.parse(JSON.stringify(t)) : null;
  }

  /* o documento entra (o mesmo de novo, no lugar do de antes; igual, nada muda) */
  function por(t, no) {
    if (!t) return;
    var antes = lista.filter(function (x) { return idDe(x) === idDe(t); })[0];
    if (antes && JSON.stringify(antes) === JSON.stringify(t)) return;
    passo();
    lista = lista.filter(function (x) { return idDe(x) !== idDe(t); });
    lista.push(t);
    if (no) onde = no;
    avisar();
  }
  /* o que o banco recusou (já cancelado por outro, ou com outra troca em cima): o documento sai, sem passo; id = o dele
     ou o de uma troca dele */
  function tirar(id) {
    var dele = function (x) {
      return idDe(x) === id || (x.cancelar || []).some(function (c) { return c.troca_id === id || c.registro_id === id; });
    };
    if (!lista.some(dele)) return;
    lista = lista.filter(function (x) { return !dele(x); });
    avisar();
  }

  function desfazer() {
    if (salvando || !pilhaDesfazer.length) return;
    pilhaRefazer.push(copia());
    lista = JSON.parse(pilhaDesfazer.pop());
    avisar();
  }
  function refazer() {
    if (salvando || !pilhaRefazer.length) return;
    pilhaDesfazer.push(copia());
    lista = JSON.parse(pilhaRefazer.pop());
    avisar();
  }
  function zerar() {
    lista = [];
    pilhaDesfazer = [];
    pilhaRefazer = [];
    onde = null;
  }

  /* os dias que as trocas mudam, sem repetir */
  function dias() {
    var r = [];
    lista.forEach(function (t) { (t.dias || []).forEach(function (iso) { if (r.indexOf(iso) < 0) r.push(iso); }); });
    return r;
  }

  RW.escalasRascunhoTrocas = {
    por: por, tem: tem, item: item, tirar: tirar, dias: dias,
    contar: function () { return lista.length; },
    pedido: function () { return [].concat.apply([], lista.map(function (t) { return t.cancelar || []; })); },
    frases: function () { return lista.map(function (t) { return t.texto; }); },
    /* a borda tracejada: os dias das trocas, no pelotão em que foram canceladas (sem a unidade, em qualquer uma) */
    marcado: function (unidadeId, iso) {
      return lista.some(function (t) {
        return (unidadeId == null || String(t.unidadeId) === String(unidadeId)) && (t.dias || []).indexOf(iso) >= 0;
      });
    },
    naCelula: function () { return lista.length ? onde : null; },
    limpar: function () { zerar(); avisar(); },
    esquecer: function () { zerar(); avisar(); },
    marcarSalvando: function (sim) { salvando = !!sim; },
    /* para a gaveta dos dias (escalas-rascunho-dias.js), que guarda a ordem dos passos da Escala: dá para andar, anda um
       passo e, com o passo de outra parte, o Refazer daqui zera */
    gaveta: {
      pode: function (item, voltar) { return !salvando && (voltar ? pilhaDesfazer.length > 0 : pilhaRefazer.length > 0); },
      andar: function (item, voltar) {
        if (salvando || !(voltar ? pilhaDesfazer.length : pilhaRefazer.length)) return false;
        if (voltar) desfazer(); else refazer();
        return true;
      },
      limparRefazer: function () { pilhaRefazer = []; }
    }
  };
})();
