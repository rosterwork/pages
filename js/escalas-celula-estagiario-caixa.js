/* ============================================================
   ESCALAS — a lista dos estagiários do dia, na caixa 2
   O Editar os estagiários da página Estágios (sem nenhum no dia,
   Adicionar estagiário) e, no painel do dia, o do Editar da aba
   Estagiários e o do título Estagiários abrem os estagiários de serviço
   no dia (escalas-celula-lista.js), cada um com o horário e a lixeira. O
   clique no horário abre embaixo o Horário e o Posto (o rodízio ou os
   postos escolhidos, escalas-estagio-posto.js). O campo adiciona quem
   tem horas livres no dia, separados por estágio; se o filtro da Escala
   esconde os estagiários, ele volta a mostrar. Na lista Editar os
   militares do dia do painel (escalas-painel-militares-dia.js), as
   linhas são as mesmas, e cada coisa abre sozinha: o Adicionar e o
   Horário e o Posto de um deles.
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasCelulaEstagiarioCaixa.{ abrir(botao, contexto), temAlguem(), linhas(), adicionar(botao, contexto),
   horario(botao, contexto, cpf) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function api() { return RW.escalasPainelEditar.sub; }
  function CL() { return RW.escalasCelulaLista; }
  function EP() { return RW.escalasEstagioPosto; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }

  /* ---------- quem está no dia ---------- */

  function linhasDoEstagio(cpf) { return ((api().dados() || {}).estagios || {})[cpf] || null; }
  function doDia() {
    return RW.escalasPainelRemoverListas.itensQuem().map(function (x) { return x.mil; }).filter(function (mil) { return !!linhasDoEstagio(mil.cpf); });
  }
  function temAlguem() { return !!api().dados() && !!api().rascunho() && doDia().length > 0; }

  /* os postos do estágio dele e o Posto de agora (ondeInicial: null, o rodízio); o que muda na caixa fica em onde */
  function comPosto(x, linhas) {
    x.linhas = linhas || [];
    x.ondeInicial = EP().inicial(x.cpf, x.linhas, api().dados());
    x.onde = undefined;
    return x;
  }
  function daBase() {
    return doDia().map(function (mil) {
      var a = RW.escalasPainelRemover.analisarDoDia({ cpf: mil.cpf, periodos: mil.janelas.map(copiar) });
      var m = comPosto(CL().noDia(mil, { estagiario: true }), linhasDoEstagio(mil.cpf));
      m.saida = a && (a.tipo === 'sai' || a.tipo === 'pontual') ? a : null;
      return m;
    });
  }

  /* a linha de quem está no dia, como a geral-lista-dia pede */
  function linhaDe(m) {
    return { chave: m.chave, grad: m.grad, nome: m.nome, novo: m.novo, horas: m.hora ? [m.hora.valido] : m.periodos,
      horarioFixo: !m.sessao && m.linhas.length < 2, semTirar: !m.saida };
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
    if (x.item || x.sessao) desenharHorario(x, el.querySelector('.escala-celula-estagiario-horario-lugar'));
    else el.querySelector('.escala-celula-estagiario-horario').classList.add('oculto');
    EP().criar(el.querySelector('.escala-celula-estagiario-posto-lugar'), { linhas: x.linhas, dados: api().dados(),
      inicial: x.onde === undefined ? x.ondeInicial : x.onde, aoMudar: function (indices) { x.onde = indices; CL().mudou(o); } });
  }

  /* a lista o (titulo e base; soNovos no Adicionar), com tudo o que ela faz */
  function preparar(o) {
    var Ls = RW.escalasPainelAdicionarListas;
    CL().doDia(o, {
      estagio: true,
      novo: function (e) { comPosto(e, e.item.m.estagio_funcoes); },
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
      return o.base.filter(function (m) { return !m.sai || m.sai.falta; }).map(function (m) {
        return Object.assign(linhaDe(m), { sai: !!m.sai, abaixo: m.sai && m.sai.pergunta });
      }).concat(o.entram.map(function (e) {
        return { chave: e.chave, grad: e.grad, nome: e.nome, novo: true, horas: e.valido, abaixo: e.nota };
      }));
    };
    o.nomes = function () {
      var itens = [];
      Ls.unidadesDia(o.lidos).forEach(function (u) { itens = itens.concat(Ls.dia(o.lidos, u.id)); });
      return o.nomesDe(((api().dados() || {}).estagios_unidade || []).map(function (e) {
        return { titulo: e.nome, itens: itens.filter(function (it) { return it.m && String(it.m.estagio_id) === String(e.id); }) };
      }));
    };
    return o;
  }

  function abrir(botao, c) {
    if (!api().dados()) return;
    CL().abrir(botao, c, 'estagiario', preparar({ titulo: RW.mensagens.escala.listasDoDia.estagiarios, base: daBase() }));
  }

  /* ---------- na lista Editar os militares do dia do painel ---------- */

  function linhas() { return api().dados() && api().rascunho() ? daBase().map(function (m) { return Object.assign(linhaDe(m), { de: m }); }) : []; }

  function adicionar(botao, c) {
    if (!api().dados()) return;
    CL().abrir(botao, c, 'estagiario', preparar({ titulo: RW.mensagens.escala.listasDoDia.adicionarEstagiario, soNovos: true, base: [] }));
  }

  /* o Horário e o Posto de um deles */
  function horario(botao, c, cpf) {
    var dele = daBase().filter(function (m) { return m.cpf === cpf; });
    if (dele.length) CL().abrirUm(botao, c, 'estagiario', preparar({ soNovos: true, base: dele }), cpf);
  }

  RW.escalasCelulaEstagiarioCaixa = { abrir: abrir, temAlguem: temAlguem, linhas: linhas, adicionar: adicionar, horario: horario };
})();
