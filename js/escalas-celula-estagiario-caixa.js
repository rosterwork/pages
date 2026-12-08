/* ============================================================
   ESCALAS — a lista dos estagiários do dia (a caixa 2 do menu do dia)
   O Editar os estagiários da caixa do pelotão (sem nenhum no dia,
   Adicionar estagiário), o do Editar e o do título Estagiários do
   painel, também na página Estágios, abrem os estagiários de serviço no
   dia (escalas-celula-lista.js), cada um com o horário e a lixeira. O
   clique no horário abre embaixo o Horário e o Posto (o rodízio ou os
   postos escolhidos, escalas-estagio-posto.js). O campo adiciona quem
   tem horas livres no dia, separados por estágio; se o filtro da Escala
   esconde os estagiários, ele volta a mostrar.
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasCelulaEstagiarioCaixa.{ abrir(botao, contexto), temAlguem() }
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
  function tirarBase(o) {
    o.base = doDia().map(function (mil) {
      var a = RW.escalasPainelRemover.analisarDoDia({ cpf: mil.cpf, periodos: mil.janelas.map(copiar) });
      var m = comPosto(CL().noDia(mil, { estagiario: true }), linhasDoEstagio(mil.cpf));
      m.saida = a && (a.tipo === 'sai' || a.tipo === 'pontual') ? a : null;
      return m;
    });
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

  function abrir(botao, c) {
    var o = {}, Ls = RW.escalasPainelAdicionarListas;
    if (!api().dados()) return;
    o.titulo = RW.mensagens.escala.listasDoDia.estagiarios;
    tirarBase(o);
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
        return { chave: m.chave, grad: m.grad, nome: m.nome, novo: m.novo, horas: m.hora ? [m.hora.valido] : m.periodos,
          horarioFixo: !m.sessao && m.linhas.length < 2, semTirar: !m.saida, sai: !!m.sai, abaixo: m.sai && m.sai.pergunta };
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
    CL().abrir(botao, c, 'estagiario', o);
  }

  RW.escalasCelulaEstagiarioCaixa = { abrir: abrir, temAlguem: temAlguem };
})();
