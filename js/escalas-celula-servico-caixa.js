/* ============================================================
   ESCALAS — quem está de serviço no dia e o Adicionar neste dia
   - servico(), folgas(), naLista(mil), lugares(), blocoDe(mil),
     temNoBloco(bloco): quem está de serviço aqui no dia, as folgas
     dadas nele, o que se faz com cada um, o lugar de cada um e o bloco
     dele (a Guarnição, o Por troca ou o Só neste dia); também para as
     listas do serviço da grade (escalas-celula-servico-lista.js) e as
     trocas do dia (escalas-trocas-do-dia.js).
   - doDia(): quem está de serviço só neste dia, para a lista Editar os
     militares do dia do painel (escalas-painel-militares-dia.js), em
     três blocos: a Guarnição e o Por troca, com o horário e o Dar folga
     (a folga já dada também está aqui, com o Cancelar dela; a troca
     continua valendo, e ninguém sai da guarnição por aqui), e o Só
     neste dia (o adicionado no dia e quem veio de outra unidade), com a
     lixeira. Quem está no dia de mais de um jeito e quem veio de outro
     dia mudam pelo nome (sem o botão); o estagiário e a extra têm o
     bloco deles.
   - adicionar: o Adicionar neste dia dessa lista e o do nome do Fora da
     escala (já com ele), na caixa 2 (escalas-celula-lista.js): o campo
     com quem tem horas livres no dia, por unidade, e, escolhido, o
     horário e o banco de horas dele.
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasCelulaServicoCaixa.{ servico(), folgas(), naLista(mil), lugares(), blocoDe(mil), temNoBloco(bloco),
     doDia(), deFolga(linha), adicionar(botao, contexto, cpf) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var BLOCOS = ['guarnicao', 'troca', 'dia'];

  function api() { return RW.escalasPainelEditar.sub; }
  function CL() { return RW.escalasCelulaLista; }
  function LR() { return RW.escalasPainelRemoverListas; }
  function M() { return RW.mensagens.escala.listasDoDia; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function nomeDe(x) { return ((x.grad || '') + ' ' + (x.nome || '')).trim(); }

  /* ---------- quem está no dia ---------- */

  function estagiario(cpf) { return !!((api().dados() || {}).estagios || {})[cpf]; }
  /* ele veio de outra unidade para cá? */
  function veio(mil) { return !!mil.remanejado && String(mil.remanejado.de) !== String(api().unidadeId()); }

  /* quem está de serviço aqui no dia (quem foi para outra unidade, com o que ficou aqui, e o devolvido ficam de fora) */
  function servico() {
    var devolver = api().rascunho().devolver || [];
    return LR().itensQuem().map(function (x) { return x.mil.remanejado ? api().militarDoDia(x.cpf) : x.mil; }).filter(function (mil) {
      var rm = mil && mil.remanejado;
      return !!mil && !estagiario(mil.cpf) && LR().partesDe(mil).length > 0
        && (!rm || rm.fica || (veio(mil) && devolver.indexOf(mil.cpf) < 0));
    });
  }
  /* as folgas dadas no dia (a que veio da mudança de dia muda pelo nome), uma por lançamento, com o horário dela
     (periodos) */
  function folgas() {
    var H = api().horas, gravadas = api().folgasGravadas(), de = {}, lista = [];
    ((api().dados() || {}).folgas || []).forEach(function (f) {
      if (f.mudanca || estagiario(f.cpf)) return;
      var chave = 'dada|' + (f.lancamento_id || f.cpf);
      if (!de[chave]) {
        de[chave] = { dada: true, chave: chave, cpf: f.cpf, grad: f.grad, nome: f.nome, id: f.lancamento_id, faixas: [], extra: [],
          gravada: !!f.lancamento_id && gravadas.some(function (g) { return g.lancamento_id === f.lancamento_id; }) };
        lista.push(de[chave]);
      }
      if (f.hi && f.hf) de[chave].faixas.push(H.faixa(f));
      de[chave].extra = de[chave].extra.concat(f.extra || []);
    });
    lista.forEach(function (f) { f.periodos = H.uniao(f.faixas).map(H.periodo); });
    return lista;
  }

  /* o bloco de quem está de serviço: quem veio de outra unidade fica no Só neste dia */
  function blocoDe(mil) {
    var origens = LR().partesDe(mil).map(function (p) { return p.origem; });
    return veio(mil) ? 'dia' : origens.indexOf('ciclo') >= 0 ? 'guarnicao' : origens.indexOf('troca') >= 0 ? 'troca' : 'dia';
  }
  /* o da folga dada: o dele de serviço; sem ele, o Por troca de quem entrou numa troca, ou a Guarnição */
  function blocoDaFolga(f, quem) {
    var m = quem.filter(function (x) { return x.cpf === f.cpf; })[0];
    return m ? m.bloco || blocoDe(m) : ((api().dados() || {}).trocados || []).some(function (t) { return t.entra === f.cpf; }) ? 'troca' : 'guarnicao';
  }
  /* alguém no bloco, no dia? (o item do menu do pelotão) */
  function temNoBloco(bloco) {
    if (!api().dados() || !api().rascunho()) return false;
    var quem = servico();
    return quem.some(function (mil) { return blocoDe(mil) === bloco; })
      || folgas().some(function (f) { return blocoDaFolga(f, quem) === bloco; });
  }

  /* o militar do dia na lista: o bloco dele e o que se faz com ele (daFolga, a análise do Dar folga, com o Horário dela em
     comHorario; saida, a da lixeira; reman, a de quem veio de outra unidade; tirar: a lixeira vale) */
  function naLista(mil) {
    var m = CL().noDia(mil), cpf = mil.cpf, a = null;
    var aqui = { cpf: cpf, periodos: mil.janelas.map(copiar) }, R = RW.escalasPainelRemover;
    m.bloco = blocoDe(mil);
    if (veio(mil)) {
      m.reman = R.analisarRemanejado(cpf);
      m.tirar = !!m.reman;
      m.novo = (api().rascunho().remanejar || []).some(function (x) { return x.cpf === cpf; });
    } else if (m.bloco === 'dia') {
      a = R.analisarDoDia(aqui);
      m.saida = a && a.tipo !== 'subtela' ? a : null;
      m.tirar = !!m.saida;
    } else {
      m.novo = false;
      a = mil.remanejado ? R.analisarRemanejado(cpf).tirar : R.analisarDoDia(Object.assign(aqui, { folga: true }));
      m.daFolga = a && a.tipo === 'folga' ? a : null;
      m.comHorario = !mil.remanejado;
    }
    return m;
  }

  /* o lugar de cada um (por CPF) na leitura do dia; quem só está na do dia gravado (ficou de folga agora), logo depois do
     de antes dele lá: a folga não tira ninguém do lugar */
  function lugares() {
    var ordem = {}, ultimo = 0, anterior = 0;
    function cada(picker, fn) { picker.forEach(function (u) { (u.militares || []).forEach(function (m) { fn(m.cpf); }); }); }
    cada(api().dados().picker || [], function (cpf) { if (!(cpf in ordem)) ordem[cpf] = ++ultimo; });
    cada((api().gravado() || {}).picker || [], function (cpf) { if (!(cpf in ordem)) ordem[cpf] = anterior; anterior = ordem[cpf]; });
    return ordem;
  }

  /* as linhas, como a geral-lista-dia pede, na ordem dos blocos e, em cada um, na da leitura do dia. Cada uma leva também o
     bloco e o militar (ou a folga dada, dada: true), em de */
  function doDia() {
    var d = api().dados();
    if (!d || !api().rascunho()) return [];
    var ordem = lugares(), ultimo = Object.keys(ordem).length;
    var quem = servico().map(naLista).filter(function (m) { return m.periodos.length > 0; });
    quem = quem.concat(folgas().map(function (f) { f.bloco = blocoDaFolga(f, quem); return f; }));
    quem.forEach(function (x) { x.ordem = x.cpf in ordem ? ordem[x.cpf] : ++ultimo; });
    quem.sort(function (x, y) { return BLOCOS.indexOf(x.bloco) - BLOCOS.indexOf(y.bloco) || x.ordem - y.ordem; });
    return quem.map(function (x) {
      var l = { chave: x.chave, grad: x.grad, nome: x.nome, bloco: x.bloco, de: x };
      if (x.dada) return Object.assign(l, deFolga(x));
      return Object.assign(l, { novo: x.novo, horas: x.periodos, horarioFixo: !x.sessao, semTirar: !x.tirar,
        acao: x.daFolga ? { texto: M().darFolga, nome: M().darFolgaDe(nomeDe(x)) } : null });
    });
  }
  /* a linha de quem está de folga: o nome riscado e o Cancelar */
  function deFolga(x) {
    return { sai: true, situacao: { texto: M().deFolga }, horas: [],
      acao: { texto: M().cancelar, nome: M().cancelarFolgaDe(nomeDe(x)), dica: M().cancelarFolga } };
  }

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
      return o.nomesDe(Ls.unidadesDia(o.lidos).map(function (u) { return { titulo: u.nome, itens: Ls.dia(o.lidos, u.id) }; }));
    };
    CL().abrir(botao, c, 'neste-dia', o, cpf);
  }

  RW.escalasCelulaServicoCaixa = { servico: servico, folgas: folgas, naLista: naLista, lugares: lugares, blocoDe: blocoDe,
    temNoBloco: temNoBloco, doDia: doDia, deFolga: deFolga, adicionar: adicionar };
})();
