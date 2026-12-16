/* ============================================================
   TOTAIS — acesso ao banco
   (RosterWork.totaisDados)
   Camada única da página Totais: os números do ano de cada militar das
   unidades da área do administrador, um por mês (totais_ano_listar) e
   o dia a dia de um militar num mês (totais_dias_listar, o painel). Só
   leitura. A UI não fala com o banco.
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  function ler(funcao, corpo) {
    return RosterWork.apiFetch('/rest/v1/rpc/' + funcao, { metodo: 'POST', corpo: corpo })
      .then(function (resp) { if (!resp.ok) return null; return resp.json(); })
      .then(function (lista) { return Array.isArray(lista) ? lista : null; })
      .catch(function () { return null; });
  }

  /* os 12 meses de cada militar no ano. Falha resolve null (não confundir com lista vazia) */
  function listarAno(ano) { return ler('totais_ano_listar', { p_ano: ano }); }

  /* o dia a dia do militar no mês (mes de 0 a 11). Falha resolve null */
  function listarDias(cpf, ano, mes) {
    return ler('totais_dias_listar', { p_usuario_id: String(cpf), p_ano: ano, p_mes: mes + 1 });
  }

  window.RosterWork.totaisDados = { listarAno: listarAno, listarDias: listarDias };
})();
