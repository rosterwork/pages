/* ============================================================
   ESCALAS — o rascunho das trocas canceladas ou alteradas na Escala
   O Cancelar a troca da caixa ao lado da linha (escalas-celula-
   cancelar-troca.js) e o painel da troca aberto pelo Editar a troca
   (escalas-editar-troca.js) não gravam na hora: os dias marcados na
   caixa, quando ela fecha pelo clique fora, e cada mudança no painel
   entram aqui, as telas mostram os dias como vão ficar (a prévia,
   escala_previa com p_trocas) e só o Salvar do rodapé largo grava
   (escalas-painel-salvar.js › escala_painel_salvar_dias, antes dos
   dias, pelo mesmo código da página Trocas). O Cancelar do rodapé
   tira todos.
   Cada documento: { id (o registro_id), cancelar (o que vai ao banco,
   o p_trocas dele: [{ registro_id }] quando o documento sai inteiro;
   senão, uma por troca, [{ troca_id }] ou, num só dia da troca
   guardada em par, [{ troca_id, parte }]; do painel, [{ registro_id,
   motivo }] sem nenhum dia, ou a troca alterada, [{ registro_id, dias,
   parte_numero, parte_ano, motivo }]), marcados (as chaves
   'troca_id|data' dos dias marcados, para a caixa abrir com eles),
   pares (da caixa: os dias marcados, { data, trabalha, folga }, para
   o painel abrir sem eles), estado (do painel: o formulário, { pares,
   parte, motivo, militares }, para ele abrir com ele), troca (do
   painel: a troca da lista das trocas, para reabrir o painel), dias
   (as datas que mudam), unidadeId (o pelotão em que foi mexido),
   texto (a linha da lista do rodapé) }. O mesmo documento de novo
   entra no lugar do de antes. Cada mudança é um passo do Desfazer, na
   ordem dos passos da Escala (escalas-rascunho-dias.js), e avisa a
   Escala (rosterwork_escala_rascunho), que redesenha o rodapé e
   mostra a prévia; o aviso do Salvar que gravou leva gravou ({ docs,
   trocas: [{ registro_id, novo }], do banco }), para o painel da
   troca reabrir no que ficou.
   API: RosterWork.escalasRascunhoTrocas.{ por(documento, onde),
   sair(id) (o documento sai, num passo: o painel voltou a como era),
   tem(id), item(id) (o documento, ou null), daLinha(iso, cpf) (o
   documento do painel com um dia de cpf em iso, ou null), contar(),
   pedido(semId) (o p_trocas; sem o documento semId), alterando() (há
   troca alterada), frases(), dias(), marcado(unidadeId, iso),
   naCelula() (o dia da célula do último, para o rodapé), tirar(id) (o
   que o banco recusou: o registro_id ou o troca_id), limpar() (o
   Cancelar), esquecer(trocas) (gravou), marcarSalvando(sim), gaveta }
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

  function avisar(mais) {
    window.dispatchEvent(new CustomEvent('rosterwork_escala_rascunho', { detail: Object.assign({ parte: 'trocas' }, mais || {}) }));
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
  /* o documento sai, num passo (o painel da troca voltou a como era) */
  function sair(id) {
    if (!tem(id)) return;
    passo();
    lista = lista.filter(function (x) { return idDe(x) !== id; });
    avisar();
  }
  /* o documento do painel (o que tem o plano novo) com um dia de cpf em iso: a linha que a prévia mostra com a troca nova
     (ainda sem número, fora da lista das trocas) é dele */
  function daLinha(iso, cpf) {
    var t = lista.filter(function (x) {
      return !!x.estado && (x.estado.pares || []).some(function (p) { return p.data === iso && (p.trabalha === cpf || p.folga === cpf); });
    })[0];
    return t ? JSON.parse(JSON.stringify(t)) : null;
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
    por: por, sair: sair, tem: tem, item: item, daLinha: daLinha, tirar: tirar, dias: dias,
    contar: function () { return lista.length; },
    pedido: function (semId) {
      return [].concat.apply([], lista.filter(function (t) { return idDe(t) !== semId; }).map(function (t) { return t.cancelar || []; }));
    },
    alterando: function () {
      return lista.some(function (t) { return (t.cancelar || []).some(function (c) { return Array.isArray(c.dias); }); });
    },
    frases: function () { return lista.map(function (t) { return t.texto; }); },
    /* a borda tracejada: os dias das trocas, no pelotão em que foram canceladas (sem a unidade, em qualquer uma) */
    marcado: function (unidadeId, iso) {
      return lista.some(function (t) {
        return (unidadeId == null || String(t.unidadeId) === String(unidadeId)) && (t.dias || []).indexOf(iso) >= 0;
      });
    },
    naCelula: function () { return lista.length ? onde : null; },
    limpar: function () { zerar(); avisar(); },
    /* gravou: o aviso leva os documentos gravados e o que o banco devolveu das alteradas (o registro novo de cada uma) */
    esquecer: function (trocas) { var docs = lista; zerar(); avisar({ gravou: { docs: docs, trocas: trocas || [] } }); },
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
