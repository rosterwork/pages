/* ============================================================
   ESCALAS — o Editar a troca na Escala: o painel da troca com o
   rascunho da Escala
   O Editar a troca (o menu da linha riscada e da linha de quem entrou
   por troca, a caixinha de cada troca do dia e, com a troca já mexida
   no painel, o Cancelar a troca da célula; escalas-celula-cancelar-
   troca.js) abre aqui o painel da troca. O registro de várias trocas
   que pode ser editado abre direto no Editar (trocas-painel-varias.js
   com ctx.soEditar e ctx.escala), sem rodapé próprio: o rodapé largo
   da Escala (a conta, o Desfazer, o Refazer, o Cancelar e o Salvar)
   fica à vista. O formulário abre com o que está no rascunho das
   trocas (escalas-rascunho-trocas.js): o do painel ou, com o Cancelar
   a troca da caixa da célula, o plano de hoje sem os dias marcados
   nela. Cada mudança (um dia, o horário, a Parte e o Motivo quando sai
   do campo, o militar que sai, o Cancelar a troca da barra) põe o
   documento da troca no rascunho, num passo do Desfazer; a grade
   mostra como fica (a prévia) e só o Salvar da Escala grava. Voltou a
   como era, o documento sai. Sem nenhum dia, o documento cancela a
   troca inteira (com o Motivo). O Desfazer, o Refazer e o Cancelar da
   Escala mudam o formulário junto; a mudança de outra parte do
   rascunho lê de novo os dias livres do calendário (com o rascunho,
   escalas-dados.js › trocaDias). Clicar em outro lugar, abrir o painel
   do dia ou fechar o painel não perde nada: reabrir a troca mostra o
   rascunho.
   Depois do Salvar, o painel continua aberto: a troca alterada abre
   de novo no Editar, na versão nova (o registro novo que o banco
   devolve); a cancelada, na leitura, sem ações. A troca que não abre
   no Editar (a de uma troca só, ou com uma alteração esperando) abre
   na leitura, sem rodapé.
   Não cria HTML nem escreve estilo.
   API: RosterWork.escalasEditarTroca.{ abrir(esta, onde), aberto() }
     esta = a troca da lista das trocas (fn_trocas_listar); onde = o
     dia em que foi aberta ({ unidadeId, iso, unidadeNome }: o pelotão
     da marca do rascunho e o dia da prévia)
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var aberto = null;      // o painel aberto: { esta, onde, editar (no Editar), plano, ultimo (o documento, como foi visto) }
  var proprio = false;    // o aviso do rascunho que veio daqui (não volta para o formulário)
  var esperaDias = null;  // a pausa antes de ler de novo os dias livres

  function T() { return RW.escalasRascunhoTrocas; }
  function L() { return RW.mensagens.escala.linha; }

  /* ---------- o plano e o que muda ---------- */
  function copiaPar(p) {
    return { data: String(p.data).slice(0, 10), trabalha: p.trabalha, folga: p.folga, inicio: p.inicio || null, fim: p.fim || null };
  }
  function paresDoPlano(plano) { return (plano.dias || []).map(copiaPar); }
  function parteDoPlano(plano) { return plano.parte && plano.parte.numero ? { numero: Number(plano.parte.numero), ano: Number(plano.parte.ano) } : null; }
  function chaveParte(parte) { return parte ? parte.numero + '/' + parte.ano : ''; }
  /* as datas em que os pares mudam (a marca da grade e os dias que a prévia lê) */
  function diasQueMudam(antes, depois) {
    var datas = [];
    var doDia = function (lista, d) {
      return lista.filter(function (p) { return p.data === d; })
        .map(function (p) { return [p.trabalha, p.folga, p.inicio || '', p.fim || ''].join('|'); }).sort().join(',');
    };
    antes.concat(depois).forEach(function (p) { if (datas.indexOf(p.data) < 0) datas.push(p.data); });
    return datas.filter(function (d) { return doDia(antes, d) !== doDia(depois, d); }).sort();
  }
  /* o formulário como o plano de hoje (os dias e a Parte; o Motivo sozinho não é mudança) */
  function comoOPlano(e, plano) {
    return !diasQueMudam(paresDoPlano(plano), e.pares).length && chaveParte(e.parte) === chaveParte(parteDoPlano(plano));
  }
  /* o documento da troca no rascunho, como foi visto (para saber quando ele mudou fora daqui) */
  function marca(id) { var doc = T().item(id); return doc ? JSON.stringify(doc) : null; }

  /* o formulário pelo rascunho: o do painel; com o Cancelar a troca da caixa da célula, o plano de hoje sem os dias
     marcados nela; sem nada, null (o plano de hoje) */
  function doRascunho(plano) {
    var doc = aberto ? T().item(aberto.esta.registro_id) : null;
    if (!doc) return null;
    if (doc.estado) return doc.estado;
    var saem = doc.pares || [];
    return {
      pares: paresDoPlano(plano).filter(function (p) {
        return !saem.some(function (s) { return s.data === p.data && s.trabalha === p.trabalha && s.folga === p.folga; });
      }),
      parte: parteDoPlano(plano), militares: null, motivo: null
    };
  }
  function doPlano(plano) { return { pares: paresDoPlano(plano), parte: parteDoPlano(plano), militares: null, motivo: null }; }

  /* o documento para o rascunho: sem nenhum dia, cancela a troca inteira; senão, a troca alterada (o mesmo Editar da
     página Trocas) */
  function documento(e, plano) {
    var esta = aberto.esta, rw = L().trocaRw(esta.registro_numero, esta.registro_ano), item;
    if (!e.pares.length) item = { registro_id: esta.registro_id, motivo: e.motivo || null };
    else {
      item = { registro_id: esta.registro_id, dias: e.pares, parte_numero: e.parte ? e.parte.numero : null,
               parte_ano: e.parte ? e.parte.ano : null, motivo: e.motivo || null };
    }
    return {
      id: esta.registro_id, cancelar: [item], estado: e, troca: esta, marcados: [],
      dias: diasQueMudam(paresDoPlano(plano), e.pares), unidadeId: String(aberto.onde.unidadeId),
      texto: e.pares.length ? L().alterarTrocasRodape(rw)
        : L().cancelarTrocasRodape((e.militares || []).map(function (m) { return m.nome; }), rw)
    };
  }

  /* ---------- o formulário e o rascunho ---------- */
  /* cada mudança do formulário: o documento entra no rascunho (ou sai, quando voltou a como era) */
  function mudou(e, plano) {
    if (!aberto || !aberto.editar) return;
    var id = aberto.esta.registro_id;
    proprio = true;
    try {
      if (comoOPlano(e, plano)) T().sair(id);
      else T().por(documento(e, plano), aberto.onde);
    } finally { proprio = false; }
    aberto.ultimo = marca(id);
  }
  /* o que o Editar da troca pede à Escala (trocas-varias-editar.js › opcoes.escala) */
  var ponte = {
    estado: function (plano) {
      if (!aberto) return null;
      aberto.plano = plano;
      aberto.ultimo = marca(aberto.esta.registro_id);
      return doRascunho(plano);
    },
    aoMudar: mudou,
    lerDias: function (cpfs, inicio, fim, registrar, registroId) { return RW.escalasDados.trocaDias(cpfs, inicio, fim, registrar, registroId); }
  };

  /* o rascunho mudou fora daqui: o Salvar que gravou reabre o painel; o documento da troca mudado (o Desfazer, o Refazer,
     o Cancelar, a caixa da célula ou o banco que recusou) muda o formulário junto; o resto lê de novo os dias livres */
  window.addEventListener('rosterwork_escala_rascunho', function (ev) {
    var d = ev.detail || {};
    if (!aberto || proprio) return;
    if (d.gravou) { depoisDoSalvar(d.gravou); return; }
    if (!aberto.editar || !aberto.plano) return;
    var agora = marca(aberto.esta.registro_id);
    if (agora !== aberto.ultimo) {
      aberto.ultimo = agora;
      RW.trocasVariasEditar.aplicar(doRascunho(aberto.plano) || doPlano(aberto.plano));
      return;
    }
    if (esperaDias) clearTimeout(esperaDias);
    esperaDias = setTimeout(function () {
      esperaDias = null;
      if (aberto && aberto.editar && RW.trocasVariasCalendario) RW.trocasVariasCalendario.recarregar();
    }, 400);
  });

  /* ---------- o Salvar da Escala gravou ---------- */
  /* a troca deste painel foi gravada: a versão que vale agora abre no Editar (a alterada, o registro novo); a cancelada,
     na leitura; o que está na tela fica até ela chegar */
  function depoisDoSalvar(g) {
    var meu = aberto, esta = meu.esta, id = esta.registro_id;
    var doc = (g.docs || []).filter(function (x) { return x.id === id; })[0];
    meu.ultimo = null;
    if (!doc) return;
    var feita = (g.trocas || []).filter(function (x) { return x.registro_id === id; })[0];
    var vale = feita && feita.novo ? feita.novo : id;
    RW.trocasDados.listar([meu.onde.unidadeId]).then(function (lista) {
      if (aberto !== meu) return;
      var todas = Array.isArray(lista) ? lista : [];
      var nova = todas.filter(function (x) { return x.registro_id === vale && x.status === 'aprovada'; })[0];
      var antes = todas.filter(function (x) { return x.troca_id === esta.troca_id; })[0];
      if (nova || antes) abrir(nova || antes, meu.onde); else RW.painel.fechar();
    }, function () {
      if (aberto === meu) RW.painel.fechar();
    });
  }

  /* ---------- abrir ---------- */
  function abrir(esta, onde) {
    if (!esta || !RW.trocasPainel) return;
    var meu = { esta: esta, onde: onde || {}, editar: false, plano: null, ultimo: null };
    var ctx = {
      cpf: RW.sessao.cpf(), ehAdmin: RW.sessao.temPapel('pelotao'),
      aoMudar: function () { RW.escalasDiaNaGrade.relerPeriodo(); },
      aoFechar: function () { if (aberto === meu) aberto = null; }
    };
    meu.editar = !!esta.registro_varias && !!RW.trocasPainelVarias && !!RW.trocasVariasEditar && esta.status === 'aprovada'
      && !!RW.trocasPainelVarias.acoesDe(esta, ctx).editar;
    if (meu.editar) { ctx.soEditar = true; ctx.escala = ponte; } else ctx.semRodape = true;
    RW.trocasPainel.abrir(esta, ctx);
    aberto = meu;
  }

  RW.escalasEditarTroca = {
    abrir: abrir,
    /* o painel da troca aberto por aqui (o Desfazer e o Refazer da Escala andam nos passos de todos) */
    aberto: function () { return !!aberto && !!RW.painel && RW.painel.estaAberto(); }
  };
})();
