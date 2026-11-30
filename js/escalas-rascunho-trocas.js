/* ============================================================
   ESCALAS — o rascunho das trocas canceladas na Escala
   O Cancelar a troca da caixa ao lado da linha (escalas-celula-
   cancelar-troca.js) não grava na hora: a troca entra aqui, as telas
   já mostram os dias sem ela (a prévia, escala_previa com p_trocas)
   e só o Salvar do rodapé largo grava (escalas-painel-salvar.js ›
   escala_painel_salvar_dias, antes dos dias, pelo mesmo código da
   página Trocas). O Cancelar do rodapé tira todas.
   Cada troca: { troca_id, registro_id (só no registro de várias
   trocas, que sai inteiro), dias (as datas que ela muda), unidadeId
   (o pelotão em que foi cancelada), texto (a linha da lista do
   rodapé) }. Cada mudança é um passo do Desfazer, na ordem dos passos
   da Escala (escalas-rascunho-dias.js), e avisa a Escala
   (rosterwork_escala_rascunho), que redesenha o rodapé e mostra a
   prévia.
   API: RosterWork.escalasRascunhoTrocas.{ por(troca, onde), trocar(
   deId, troca, onde) (a resposta do Qual troca mudou: um passo só),
   tem(id), contar(), pedido() (o p_trocas), frases(), dias(),
   marcado(unidadeId, iso), naCelula() (o dia da célula da última,
   para o rodapé), foto() e voltarA(foto) (o X e o Esc da caixa
   desistem do que ela fez), tirar(id) (a que o banco recusou),
   limpar() (o Cancelar), esquecer() (gravou), marcarSalvando(sim),
   gaveta } (id = o registro_id, no registro de várias trocas, ou o
   troca_id)
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var lista = [];          // as trocas canceladas, na ordem em que entraram
  var pilhaDesfazer = [];  // a lista de antes de cada passo (o Desfazer volta um)
  var pilhaRefazer = [];   // os passos desfeitos
  var onde = null;         // o dia da célula em que a última entrou: { unidadeId, iso, unidadeNome }
  var salvando = false;

  function idDe(t) { return t.registro_id || t.troca_id; }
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

  function por(t, no) {
    if (!t || tem(idDe(t))) return;
    passo();
    lista.push(t);
    if (no) onde = no;
    avisar();
  }
  function trocar(deId, t, no) {
    if (!t || deId === idDe(t)) return;
    passo();
    lista = lista.filter(function (x) { return idDe(x) !== deId; });
    if (!tem(idDe(t))) lista.push(t);
    if (no) onde = no;
    avisar();
  }
  /* a que o banco recusou (já cancelada por outro, ou com outra troca em cima): sai sem passo */
  function tirar(id) {
    if (!tem(id)) return;
    lista = lista.filter(function (x) { return idDe(x) !== id; });
    avisar();
  }

  /* o X e o Esc da caixa: a lista volta à de quando ela abriu, e os passos dela saem da ordem da Escala */
  function foto() { return { lista: copia(), passos: pilhaDesfazer.length }; }
  function voltarA(f) {
    if (!f || copia() === f.lista) return;
    var n = Math.max(0, pilhaDesfazer.length - f.passos);
    pilhaDesfazer.length = Math.min(pilhaDesfazer.length, f.passos);
    pilhaRefazer = [];
    lista = JSON.parse(f.lista);
    if (n && RW.escalasRascunhoDias) RW.escalasRascunhoDias.largou('trocas', null, n);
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
    por: por, trocar: trocar, tem: tem, tirar: tirar, foto: foto, voltarA: voltarA, dias: dias,
    contar: function () { return lista.length; },
    pedido: function () { return lista.map(function (t) { return t.registro_id ? { registro_id: t.registro_id } : { troca_id: t.troca_id }; }); },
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
