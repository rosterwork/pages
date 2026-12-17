/* ============================================================
   NOVA DISTRIBUIÇÃO — dados (RPCs)
   Único lugar que fala com o banco nesta página. As contas moram
   no banco (nova_distribuicao_calcular); aqui só as chamadas.
   Cada chamada devolve o JSON da função, null quando o banco recusa
   e rejeita quando a rede cai (o chamador separa os dois avisos).
   ============================================================ */
(function () {
  'use strict';
  window.RosterWork = window.RosterWork || {};

  function rpc(nome, corpo) {
    return RosterWork.rpc(nome, corpo);
  }

  /* o Quem escolher por função e posto e os Acúmulos por função: com o quem_escolher, vai sem o critério de cada lugar, e
     com os acumulos, sem as linhas por lugar (sempre e cobre), que são o jeito de antes; o banco monta as de cada lugar a
     partir deles */
  function jeitoNovo(respostas) {
    if (!respostas) return respostas;
    var r = Object.assign({}, respostas);
    if (r.quem_escolher) delete r.criterios;
    if (r.acumulos) { delete r.sempre; delete r.cobre; }
    return r;
  }

  window.RosterWork.novaDistribuicaoDados = {
    /* a companhia e os pelotões, a distribuição em vigor, a mudança agendada e as substituições
       (sem unidade: a lotação do programador; com versaoId = a de uma mudança agendada, ela) */
    ler: function (unidadeId, versaoId) {
      return rpc('nova_distribuicao_ler', { p_unidade_id: unidadeId || null, p_periodo_id: versaoId || null });
    },
    /* as contas, sem gravar: respostas arrumadas, funções, blocos prontos, erros, pendências, a
       conferência (efetivos = [n, n+1...] para a tabela; simulacao = { grau: quantos } para simular)
       e, com comparar (as respostas da outra versão), as diferenças campo a campo */
    calcular: function (unidadeId, respostas, efetivos, simulacao, comparar) {
      return rpc('nova_distribuicao_calcular', {
        p_unidade_id: unidadeId, p_respostas: jeitoNovo(respostas), p_efetivos: efetivos || null,
        p_simulacao: simulacao || null, p_comparar: comparar || null
      });
    },
    /* a 1ª versão da unidade, com os postos e o modelo de hoje (sem nada hoje, em branco) */
    copiarHoje: function (unidadeId) {
      return rpc('nova_distribuicao_copiar_hoje', { p_unidade_id: unidadeId });
    },
    /* o ritmo de cada unidade e o dia da guarnição A da companhia dela ([{ unidade_id, ritmo, guarnicao_a_em }]), para o
       bloco Ritmo */
    ritmos: function () {
      return rpc('ajustes_ritmo_listar', {});
    },
    /* o dia da guarnição A da companhia da unidade (não refaz a escala); { success, log } */
    guarnicaoSalvar: function (unidadeId, data) {
      return rpc('ajustes_guarnicao_salvar', { p_unidade_id: unidadeId, p_data: data });
    },
    /* grava [{ periodo_id, respostas, renomeadas }] a partir de aPartirDe (sem ela, do próximo serviço ou do começo
       da mudança agendada vista); previa = só mostra, não grava;
       substituicoes = as substituições temporárias mudadas ([{ id, unidade_id, viatura, prefixo, cnh, inicio,
       fim }] ou [{ id, excluir }]); ritmo = o ritmo mudado ({ unidade_id, ritmo }), a partir da mesma data; tudo
       gravado junto, tudo ou nada */
    salvar: function (itens, aPartirDe, previa, substituicoes, ritmo) {
      var corpo = {
        p_itens: (itens || []).map(function (it) { return it && it.respostas ? Object.assign({}, it, { respostas: jeitoNovo(it.respostas) }) : it; }),
        p_a_partir_de: aPartirDe || null, p_previa: !!previa,
        p_substituicoes: substituicoes && substituicoes.length ? substituicoes : null
      };
      if (ritmo) corpo.p_ritmo = ritmo;   // só com ritmo: sem ele, a chamada é a mesma de antes
      return rpc('nova_distribuicao_salvar', corpo);
    },
    /* a mudança agendada periodoId (sem ela, a primeira): a data nova ou o cancelamento */
    agendadaData: function (unidadeId, inicio, periodoId) {
      return rpc('nova_distribuicao_agendada_data', { p_unidade_id: unidadeId, p_inicio: inicio, p_periodo_id: periodoId || null });
    },
    agendadaCancelar: function (unidadeId, periodoId) {
      return rpc('nova_distribuicao_agendada_cancelar', { p_unidade_id: unidadeId, p_periodo_id: periodoId || null });
    }
  };
})();
