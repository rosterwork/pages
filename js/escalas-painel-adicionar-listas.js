/* ============================================================
   ESCALAS — as listas do Adicionar militar (escalas-painel-adicionar.js)
   Os itens do campo de militar (geral-combo-militar), com os títulos
   dos grupos: quem entra no dia (horas livres, na unidade escolhida,
   e as unidades que têm alguém) e na guarnição do dia.
   RosterWork.escalasPainelAdicionarListas.
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function msg() { return RosterWork.mensagens.escala; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function diaMes(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }

  /* no dia: as unidades com alguém de horas livres, na ordem do banco (a do painel primeiro): [{ id, nome }] */
  function unidadesDia(resp) {
    var ja = {}, lista = [];
    (resp || []).forEach(function (m) {
      if (ja[m.unidade_id]) return;
      ja[m.unidade_id] = true;
      lista.push({ id: m.unidade_id, nome: m.unidade || '' });
    });
    return lista;
  }

  /* no dia: quem tem horas livres na unidade escolhida, fora quem já entrou como pontual. comApagados (a leitura com o
     ocupados, o Adicionar do menu do dia): também, apagados (inativo), quem não tem hora livre e quem já é pontual aqui */
  function dia(resp, unidadeId, comApagados) {
    var api = ed(), H = api.horas, ja = {}, lista = [];
    (api.rascunho().pontuais || []).forEach(function (x) { ja[x.cpf] = true; });
    (resp || []).forEach(function (m) {
      if (String(m.unidade_id) !== String(unidadeId)) return;
      var apagado = ja[m.cpf] || (comApagados && (!!m.aqui || !(m.livres || []).length));
      if (apagado && !comApagados) return;
      var ocupado = (m.ocupado || []).map(function (o) { return { hi: H.curta(o.hi), hf: H.curta(o.hf), tipo: o.tipo }; });
      /* nas listas do menu do dia, só o que avisa alguma coisa (livre o dia todo, sem o texto) */
      var livre = comApagados ? '' : L().infoLivre;
      var item = { cpf: m.cpf, grad: m.grad, nome: m.nome, info: ocupado.length ? msg().ocupadoNoDia(ocupado) : livre, m: m };
      if (apagado) item.inativo = true;
      lista.push(item);
    });
    return lista;
  }

  /* na guarnição do dia: só quem está fora da escala (clicável) e, apagados, o afastado e quem já tem a entrada marcada.
     Quem já está numa guarnição não entra: muda pelo nome dele, no Mudar de guarnição */
  function guarnicao(militares) {
    var fora = [], naoPodem = [];
    (militares || []).forEach(function (m) {
      if (m.estado !== 'fora') return;
      var item = { cpf: m.cpf, grad: m.grad, nome: m.nome, m: m };
      if (m.afastamento) { item.inativo = true; item.info = L().infoAfastado(m.afastamento.motivo, diaMes(m.afastamento.ate)); naoPodem.push(item); return; }
      if (m.entra_em) { item.inativo = true; item.info = L().infoEntraEm(diaMes(m.entra_em)); naoPodem.push(item); return; }
      item.info = L().infoFora;
      if (!m.serve_hoje) item.situacao = 'fora';
      fora.push(item);
    });
    var lista = [];
    function grupo(titulo, itens) { if (itens.length) lista = lista.concat([{ titulo: titulo }], itens); }
    grupo(L().grupoFora, fora);
    grupo(L().grupoNaoPodem, naoPodem);
    return lista;
  }

  window.RosterWork.escalasPainelAdicionarListas = { unidadesDia: unidadesDia, dia: dia, guarnicao: guarnicao };
})();
