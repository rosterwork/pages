/* ============================================================
   ESCALAS — o Adicionar militar do menu do dia
   O Adicionar militar do menu do dia (a caixa do pelotão e o Editar do
   painel) e o Adicionar neste dia do nome do Fora da escala (já com
   ele), na caixa 2 (escalas-celula-lista.js, soNovos): só as perguntas
   de quem entra, o campo com quem tem horas livres no dia, por unidade,
   e, escolhido, o horário e o banco de horas dele. Quem já está no dia
   se edita pelo nome.
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasCelulaServicoCaixa.{ adicionar(botao, contexto, cpf) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function api() { return RW.escalasPainelEditar.sub; }
  function CL() { return RW.escalasCelulaLista; }
  function M() { return RW.mensagens.escala.listasDoDia; }

  /* ---------- o Adicionar neste dia ---------- */

  /* cpf: o nome do Fora da escala, que já vem escolhido (sem a lixeira: o X desiste) */
  function adicionar(botao, c, cpf) {
    var o = { titulo: M().adicionarDia, soNovos: true, base: [] }, Ls = RW.escalasPainelAdicionarListas;
    if (!api().dados()) return;
    CL().doDia(o, {});
    o.linhas = function () {
      return o.entram.map(function (e) {
        return { chave: e.chave, grad: e.grad, nome: e.nome, novo: true, horas: e.valido, semTirar: !!cpf, abaixo: e.nota };
      });
    };
    o.nomes = function () {
      /* as unidades na ordem da árvore; a do dia começa aberta */
      return o.nomesDe(Ls.unidadesDia(o.lidos).map(function (u) {
        return { titulo: u.nome, itens: Ls.dia(o.lidos, u.id, true), aberto: String(u.id) === String(o.uid) };
      }));
    };
    CL().abrir(botao, c, 'neste-dia', o, cpf);
  }

  RW.escalasCelulaServicoCaixa = { adicionar: adicionar };
})();
