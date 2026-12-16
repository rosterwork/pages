/* ============================================================
   ESCALAS — o Adicionar estagiário, na caixa 2
   O Adicionar estagiário do menu do dia (a caixa do pelotão, o Editar
   do painel, o do dia vazio da aba Estagiários e o da página Estágios) e o do
   título Estagiários do painel abrem só as perguntas de quem entra
   (escalas-celula-lista.js, soNovos): o campo com quem tem horas livres
   no dia, separados por estágio, e, escolhido, o horário e o Posto (o
   rodízio ou as funções escolhidas, entre todas as dos postos do dia,
   escalas-estagio-posto.js); se o
   filtro da Escala esconde os estagiários, ele volta a mostrar. Quem
   já está no dia se edita pelo nome.
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasCelulaEstagiarioCaixa.{ adicionar(botao, contexto) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function api() { return RW.escalasPainelEditar.sub; }
  function CL() { return RW.escalasCelulaLista; }
  function EP() { return RW.escalasEstagioPosto; }

  /* todas as funções dos postos do dia (as do Editar onde fica), as viaturas que ele dirige e o Posto de agora
     (ondeInicial: null, o rodízio); o que muda na caixa fica em onde */
  function comPosto(x, dirige) {
    x.linhas = EP().funcoesDoDia(api().dados());
    x.dirige = dirige;
    x.ondeInicial = EP().inicial(x.cpf, x.linhas, api().dados());
    x.onde = undefined;
    return x;
  }

  /* Escolher os postos sem nenhum marcado */
  function semPosto(x) { return !!x.onde && !x.onde.length; }

  /* ---------- a caixa ---------- */

  /* o que abre no clique do horário: o Horário e o Posto */
  function desenhar(o, x, lugar, desenharHorario) {
    var el = RW.tpl('tpl-escala-celula-estagiario');
    if (!el) return;
    lugar.textContent = '';
    lugar.appendChild(el);
    desenharHorario(x, el.querySelector('.escala-celula-estagiario-horario-lugar'));
    EP().criar(el.querySelector('.escala-celula-estagiario-posto-lugar'), { linhas: x.linhas, dados: api().dados(), dirige: x.dirige,
      inicial: x.onde === undefined ? x.ondeInicial : x.onde, aoMudar: function (indices) { x.onde = indices; CL().mudou(o); } });
  }

  /* a lista o (titulo, soNovos e base vazia), com tudo o que ela faz */
  function preparar(o) {
    var Ls = RW.escalasPainelAdicionarListas;
    CL().doDia(o, {
      estagio: true,
      novo: function (e) { comPosto(e, e.item.m.dirige); },
      noHorario: function (x, lugar, desenharHorario) { desenhar(o, x, lugar, desenharHorario); },
      aoRascunho: function (x, fns) {
        if (x.onde === undefined) return false;
        if (semPosto(x)) return true;
        fns.push(function () { EP().aplicar(x.cpf, x.onde, x.linhas, api().dados()); });
        return false;
      }
    });
    var entrar = o.entrar, limpar = o.limpar;
    o.entrar = function (item) {
      if (RW.escalasFiltros && RW.escalasFiltros.mostrarSituacao) RW.escalasFiltros.mostrarSituacao('estagio');
      entrar(item);
    };
    o.limpar = function (desistir) {
      limpar(desistir);
      if (!desistir) o.base.concat(o.entram).forEach(function (x) { if (semPosto(x)) x.onde = undefined; });
    };
    o.postosEmFalta = function () {
      return o.base.concat(o.entram).some(function (x) { return x.chave === o.lista.aberta() && semPosto(x); })
        ? [].slice.call(o.lista.el.querySelectorAll('.escala-estagio-posto')) : [];
    };
    o.linhas = function () {
      return o.entram.map(function (e) {
        return { chave: e.chave, grad: e.grad, nome: e.nome, novo: true, horas: e.valido, abaixo: e.nota };
      });
    };
    o.nomes = function () {
      var itens = [];
      Ls.unidadesDia(o.lidos).forEach(function (u) { itens = itens.concat(Ls.dia(o.lidos, u.id, true)); });
      return o.nomesDe(((api().dados() || {}).estagios_unidade || []).map(function (e) {
        return { titulo: e.nome, itens: itens.filter(function (it) { return it.m && String(it.m.estagio_id) === String(e.id); }) };
      }));
    };
    return o;
  }

  function adicionar(botao, c) {
    if (!api().dados()) return;
    CL().abrir(botao, c, 'estagiario', preparar({ titulo: RW.mensagens.escala.listasDoDia.adicionarEstagiario, soNovos: true, base: [] }));
  }

  RW.escalasCelulaEstagiarioCaixa = { adicionar: adicionar };
})();
