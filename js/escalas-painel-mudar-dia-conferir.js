/* ============================================================
   ESCALAS — Mudar o dia do serviço › a conferência do banco (as
   perguntas ficam em escalas-painel-mudar-dia.js). Com a resposta
   completa, meio segundo depois da última, o banco roda a mudança
   num ensaio (escala_previa): a prévia do dia de antes, com a
   recusa. Enquanto confere, a linha Conferindo a mudança; a recusa
   fica em vermelho (quem chama desliga o Salvar), e o dia de antes
   abaixo do mínimo avisa e deixa salvar.
   API: RosterWork.escalasPainelMudarDiaConferir.criar(cfg) devolve
     { resultado(chave) (o que o banco conferiu desta resposta, ou null),
       limpar(), mostrar(c) (o que o banco conferiu; c nulo, a
       espera), agendar(chave) };
   cfg = { el ({ conferindo, erro, minimo }), dados (a leitura do dia
     de antes), uid, data ("12/11", o dia de antes), vivo() (a
     sub-tela na tela), aoConferir() (redesenha) }
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var ESPERA_CONFERIR = 600;   // ms depois da última resposta, o banco confere a mudança

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function M() { return RosterWork.mensagens.escala.mudarDia; }
  function mostra(no, sim) { no.classList.toggle('oculto', !sim); }

  function criar(cfg) {
    var api = ed(), el = cfg.el, dados = cfg.dados, data = cfg.data;
    var conferido = null;    // o que o banco conferiu da resposta de agora: { chave, erro, dA }
    var pedido = 0, espera = null;

    /* ---------- o que o banco conferiu ---------- */

    /* c nulo: a conta ainda vem (fica o Conferindo a mudança); com a recusa, a nota vermelha; sem ela, os avisos */
    function mostrar(c) {
      mostra(el.conferindo, !c);
      if (!c) return;
      if (c.erro) { el.erro.querySelector('.nota-texto').textContent = c.erro; mostra(el.erro, true); return; }
      avisoMinimo(c);
    }

    /* o dia de antes que fica abaixo do mínimo sem ele (vermelho: dá para salvar, e o dia fica com o erro) */
    function avisoMinimo(c) {
      function minimos(d) {
        var r = {};
        ((d && d.problemas) || []).forEach(function (p) {
          var vale = (p.codigo === 'unidade_abaixo_minimo' || p.codigo === 'posto_fora') ? p.nivel === 1 : p.codigo === 'abaixo_minimo';
          if (vale) r[p.codigo + '|' + (p.posto_id || '') + '|' + p.hi + '|' + p.hf] = p;
        });
        return r;
      }
      var antes = minimos(dados), depois = minimos(c.dA);
      var novo = Object.keys(depois).filter(function (k) { return !antes[k] || depois[k].quantidade < antes[k].quantidade; })
        .map(function (k) { return depois[k]; })[0];
      if (!novo) return;
      var quem;
      if (novo.codigo === 'unidade_abaixo_minimo') {
        var u = (dados.picker || []).filter(function (x) { return x.editando; })[0];
        quem = M().quemUnidade(u ? u.unidade_nome : '');
      } else {
        var posto = api.acharPosto(novo.posto_id, novo.posto_id, c.dA);
        quem = M().quemPosto(novo.posto || (posto && posto.nome) || '', !!posto && (posto.tipo === 'viatura' || api.postoFeminino(posto)));
      }
      el.minimo.querySelector('.nota-texto').textContent =
        M().abaixoMinimo(quem, novo.quantidade, data, novo.limite, String(Number(data.split('/')[0])));
      mostra(el.minimo, true);
    }

    /* ---------- o banco confere ---------- */

    /* a resposta completa: meio segundo depois da última, o banco roda a mudança num ensaio (a prévia do dia de antes, com
       a recusa) */
    function agendar(chave) {
      if (espera) clearTimeout(espera);
      espera = setTimeout(function () { espera = null; conferir(chave); }, ESPERA_CONFERIR);
    }
    function conferir(chave) {
      var meu = ++pedido, D = RosterWork.escalasDados;
      var pA = D.lerPrevia('ler_distribuicao_dia', {});
      if (!pA) return;
      function vale() { return meu === pedido && cfg.vivo(); }
      pA.then(function (dA) {
        if (!vale()) return;
        conferido = dA && dA.erro_simulacao ? { chave: chave, erro: dA.erro_simulacao } : { chave: chave, dA: dA || null };
        cfg.aoConferir();
      });
    }

    return {
      resultado: function (chave) { return conferido && conferido.chave === chave ? conferido : null; },
      limpar: function () { conferido = null; },
      mostrar: mostrar,
      agendar: agendar
    };
  }

  window.RosterWork.escalasPainelMudarDiaConferir = { criar: criar };
})();
