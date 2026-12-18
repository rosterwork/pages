/* ============================================================
   OP. VERÃO — as funções do dia (Coordenador de Setor, Condutor de
   Embarcação e Guarda-vidas)
   A conta é do banco (_op_verao_funcoes; no dia que já começou, a foto
   do dia). No dia sem mudança não salva, a do dia lido (cada linha com
   "funcoes" e o dia com "sem_condutor"); no dia com ela (também a já
   gravada, até a leitura nova chegar), a prévia das linhas de agora
   (op_verao_funcoes_previa), pedida de novo só quando o que a conta usa
   muda (quem, o horário, o cadeado do condutor e o horário do fixado;
   só vale a última).
   Enquanto a prévia não chega, fica na tela a de antes (no começo, a do
   dia lido), com "esperando"; quando ela chega, o aviso
   rosterwork_op_verao_funcoes { cia, iso }, e a célula, o quadro do
   painel do dia e o Mudar o horário e onde fica se refazem.
   Não cria HTML nem escreve estilo.
   RosterWork.opVeraoFuncoes.{ doDia, funcaoDe, daLinha, habilitado,
   lerHabilitado }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var previas = {};   // 'companhia|dia' -> { marca, funcoes, sem, habilitados, esperando, pedido }
  var pedidos = 0;

  function C() { return RW.opVeraoCelula; }
  function msg() { return RW.mensagens.opVerao; }
  function curta(t) { return RW.horario.curta(t); }

  /* o que a conta usa de uma linha */
  function daConta(l) {
    return { chave: String(l.chave), cpf: l.cpf || null, oficial: !!l.oficial, inicio: l.inicio, fim: l.fim,
      condutor: l.condutor || null, condutor_inicio: l.condutor_inicio || null, condutor_fim: l.condutor_fim || null };
  }

  /* as funções do dia lido: { funcoes: { chave: [...] }, sem } */
  function gravado(cia, iso) {
    var s = C().daCompanhia(cia, iso), funcoes = {};
    ((s && s.linhas) || []).forEach(function (l) { if (l.funcoes) funcoes[l.chave] = l.funcoes; });
    return { funcoes: funcoes, sem: (s && s.sem_condutor) || [] };
  }

  /* a prévia das linhas de agora; a de antes fica até ela chegar */
  function pedir(cia, iso, linhas, marca) {
    var k = cia + '|' + iso, antes = previas[k] || gravado(cia, iso), meu = ++pedidos;
    previas[k] = { marca: marca, funcoes: antes.funcoes, sem: antes.sem, habilitados: antes.habilitados || [], esperando: true, pedido: meu };
    function chegou(r) {
      var p = previas[k];
      if (!p || p.pedido !== meu) return;
      p.esperando = false;
      if (r && r.ok) { p.funcoes = r.funcoes || {}; p.sem = r.sem_condutor || []; p.habilitados = r.habilitados || []; }
      window.dispatchEvent(new CustomEvent('rosterwork_op_verao_funcoes', { detail: { cia: String(cia), iso: iso } }));
    }
    RW.rpc('op_verao_funcoes_previa', { p_unidade: Number(cia), p_linhas: linhas.map(daConta) }).then(chegou, function () { chegou(null); });
  }

  /* as funções do dia da companhia: { funcoes: { chave: [{ inicio, fim, funcao, aviso? }] }, sem: [{ inicio, fim }],
     esperando }; sem a célula (a Extrajornada), null */
  function doDia(cia, iso) {
    if (!C()) return null;
    var k = cia + '|' + iso;
    if (!C().mostraRascunho(cia, iso)) {
      delete previas[k];
      return gravado(cia, iso);
    }
    var linhas = C().linhasDoDia(cia, iso), marca = JSON.stringify(linhas.map(daConta));
    if (!previas[k] || previas[k].marca !== marca) pedir(cia, iso, linhas, marca);
    var p = previas[k];
    return { funcoes: p.funcoes, sem: p.sem, esperando: p.esperando };
  }

  /* as funções de uma linha no dia: [{ inicio, fim, funcao, aviso? }] (o Oficial de Praia, nenhuma) */
  function daLinha(cia, iso, l) {
    var d = doDia(cia, iso);
    return (!l.oficial && d && d.funcoes[l.chave]) || [];
  }

  /* a função do guarda-vidas no dia, para a dica: o nome dela ou, de quem muda de função no meio do dia, cada uma com o
     horário; o condutor de outra graduação que a pedida nos Ajustes, também o aviso. [textos] */
  function funcaoDe(cia, iso, l) {
    var fs = daLinha(cia, iso, l), M = msg();
    if (!fs.length) return [];
    var textos = fs.length === 1 ? [M.funcoes[fs[0].funcao] || '']
      : fs.map(function (f) { return M.funcaoNoHorario(M.funcoes[f.funcao] || '', curta(f.inicio), curta(f.fim)); });
    if (fs.some(function (f) { return f.aviso; })) textos.push(M.condutorOutroGrau);
    return textos;
  }

  /* o militar está marcado na ficha como condutor de embarcação: a linha lida diz; a que entrou agora, a prévia */
  function habilitado(cia, iso, cpf) {
    var p = previas[cia + '|' + iso];
    return !!cpf && (C().linhasDoDia(cia, iso).concat(C().gravadas(cia, iso)).some(function (l) { return l.cpf === cpf && l.habilitado; })
      || (!!p && p.habilitados.indexOf(cpf) >= 0));
  }

  /* quem ainda não está no dia (l: a linha com que ele entraria): a prévia só dela diz se ele está marcado na ficha */
  function lerHabilitado(cia, l) {
    return RW.rpc('op_verao_funcoes_previa', { p_unidade: Number(cia), p_linhas: [daConta(l)] }).then(function (r) {
      return !!(r && r.ok && (r.habilitados || []).indexOf(l.cpf) >= 0);
    }, function () { return false; });
  }

  RW.opVeraoFuncoes = { doDia: doDia, daLinha: daLinha, funcaoDe: funcaoDe, habilitado: habilitado, lerHabilitado: lerHabilitado };
})();
