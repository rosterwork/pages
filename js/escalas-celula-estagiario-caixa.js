/* ============================================================
   ESCALAS — o Adicionar estagiário, na caixa 2
   O Adicionar estagiário do menu do dia (a caixa do pelotão, o Editar
   do painel, o do dia vazio da aba Estagiários e o da página Estágios) e o do
   título Estagiários do painel abrem só as perguntas de quem entra
   (escalas-celula-lista.js, soNovos): o campo com quem tem horas livres
   no dia, separados por estágio, e, escolhido, embaixo do nome, o
   Horário e onde fica dele (escalas-estagio-onde-fica.js: o Horário do
   dia e os Postos, o rodízio ou as funções escolhidas, entre todas as
   dos postos do dia, cada uma com o horário dele ali, e o Sem função).
   O horário do dia vai ao rascunho como o de quem entra (o
   aplicarColocacao, pelos passos da lista); as funções escolhidas, pelo
   escalasEstagioPosto.aplicarFuncoes; o rodízio não guarda nada. O
   Escolher sem nenhuma marcada é a pergunta pela metade. Se o filtro da
   Escala esconde os estagiários, ele volta a mostrar. Quem já está no
   dia se edita pelo nome.
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasCelulaEstagiarioCaixa.{ adicionar(botao, contexto) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function api() { return RW.escalasPainelEditar.sub; }
  function CL() { return RW.escalasCelulaLista; }
  function EP() { return RW.escalasEstagioPosto; }
  function EO() { return RW.escalasEstagioOndeFica; }

  /* todas as funções dos postos do dia (as do Editar onde fica) e as viaturas que ele dirige; o que muda na caixa fica no
     estado dele (o Horário e onde fica começa nele na primeira vez) */
  function comPosto(x, dirige) {
    x.linhas = EP().funcoesDoDia(api().dados());
    x.dirige = dirige;
    x.estado = {};
    return x;
  }

  /* ---------- a caixa ---------- */

  /* o que abre no clique do horário: o Horário e onde fica dele; cada escolha muda o horário de quem entra e vai ao
     rascunho */
  function desenhar(o, x, lugar) {
    x.caixa = EO().criar(lugar, { estado: x.estado, livres: x.livres, linhas: x.linhas, dados: api().dados(), dirige: x.dirige,
      aoMudar: function () {
        var dia = EO().periodos(x.estado);
        if (!dia || !dia.length) return;
        x.periodos = dia.map(copiar);
        x.valido = dia.map(copiar);
        x.ok = true;
        CL().mudou(o);
      } });
  }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }

  /* a lista o (titulo, soNovos e base vazia), com tudo o que ela faz */
  function preparar(o) {
    var Ls = RW.escalasPainelAdicionarListas;
    CL().doDia(o, {
      estagio: true,
      novo: function (e) { comPosto(e, e.item.m.dirige); },
      noHorario: function (x, lugar) { desenhar(o, x, lugar); },
      aoRascunho: function (x, fns) {
        var funcoes = EO().funcoes(x.estado);
        if (!funcoes) return false;
        if (!funcoes.length) return true;
        fns.push(function () { EP().aplicarFuncoes(x.cpf, funcoes, x.valido); });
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
      if (!desistir) o.base.concat(o.entram).forEach(function (x) { if (x.estado) EO().desistirDoEscolher(x.estado); });
    };
    o.postosEmFalta = function () {
      return o.base.concat(o.entram).some(function (x) { return x.chave === o.lista.aberta() && x.estado && EO().falta(x.estado); })
        ? [].slice.call(o.lista.el.querySelectorAll('.escala-estagio-posto')) : [];
    };
    /* o Esc com a lista de horários aberta embaixo do nome desiste só dela */
    o.esc = function () {
      var x = o.entram.filter(function (e) { return e.chave === o.lista.aberta(); })[0];
      return !!(x && x.caixa && x.caixa.el.isConnected && x.caixa.esc());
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
