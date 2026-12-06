/* ============================================================
   DISTRIBUIÇÃO (nova-distribuicao) — o Desfazer e o Refazer
   Os botões do rodapé largo, à esquerda do Cancelar, e o Ctrl+Z e
   o Ctrl+Y (no campo que se digita, ficam com o campo), no jeito
   dos Estágios: antes de cada mudança do rascunho, a página guarda
   a foto dele (guardar); o Desfazer volta à foto de antes e o
   Refazer, à de depois. A digitação seguida num campo é um passo
   só. A foto e a volta a ela são da página (nova-distribuicao.js):
   as respostas, as mudanças com data e o ritmo. Uma leitura nova
   (outra unidade, o Salvar ou o Cancelar) começa sem passos.
   ============================================================ */
(function () {
  'use strict';
  window.RosterWork = window.RosterWork || {};

  var antes = [];        // as fotos do Desfazer
  var depois = [];       // as do Refazer
  var juntando = null;   // o campo que está sendo digitado
  var pagina = null;     // { foto(), voltarA(foto), aMostra() } da nova-distribuicao.js
  var teclasLigadas = false;

  function el(id) { return document.getElementById(id); }

  /* antes de uma mudança: guarda a foto de agora (campo = a digitação seguida dele vira um passo só) */
  function guardar(campo) {
    if (!pagina) return;
    if (!campo || juntando !== campo) { antes.push(pagina.foto()); depois = []; }
    juntando = campo || null;
  }

  function desfazer() {
    if (!antes.length) return;
    depois.push(pagina.foto());
    juntando = null;
    pagina.voltarA(antes.pop());
  }

  function refazer() {
    if (!depois.length) return;
    antes.push(pagina.foto());
    juntando = null;
    pagina.voltarA(depois.pop());
  }

  function limpar() { antes = []; depois = []; juntando = null; }

  /* os botões do rodapé: ligados só com o que desfazer ou refazer */
  function atualizar() {
    var d = el('nova-distribuicao-desfazer'), r = el('nova-distribuicao-refazer');
    if (d) d.disabled = !antes.length;
    if (r) r.disabled = !depois.length;
  }

  /* Ctrl+Z e Ctrl+Y com a Distribuição à mostra (no campo que se digita, ficam com o campo) */
  function teclas(ev) {
    if (!pagina || !pagina.aMostra()) return;
    if (!(ev.ctrlKey || ev.metaKey) || ev.altKey) return;
    var alvo = ev.target;
    if (alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'TEXTAREA')) return;
    if (document.querySelector('.modal-veu--aberto')) return;
    var tecla = ev.key.toLowerCase();
    if (tecla === 'z' && !ev.shiftKey) { ev.preventDefault(); desfazer(); }
    else if (tecla === 'y' || (tecla === 'z' && ev.shiftKey)) { ev.preventDefault(); refazer(); }
  }

  /* a página liga (a cada visita: o fragmento vem novo, os botões também) */
  function ligar(op) {
    pagina = op;
    var d = el('nova-distribuicao-desfazer'), r = el('nova-distribuicao-refazer');
    if (d && !d.dataset.ligado) { d.dataset.ligado = '1'; d.addEventListener('click', desfazer); }
    if (r && !r.dataset.ligado) { r.dataset.ligado = '1'; r.addEventListener('click', refazer); }
    if (!teclasLigadas) { teclasLigadas = true; document.addEventListener('keydown', teclas); }
  }

  window.RosterWork.novaDistribuicaoHistorico = {
    ligar: ligar,
    guardar: guardar,
    limpar: limpar,
    atualizar: atualizar,
    temRefazer: function () { return depois.length > 0; }
  };
})();
