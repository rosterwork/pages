/* ============================================================
   ESCALAS — as trocas do dia, uma caixinha por troca
   O Editar as trocas da caixa do pelotão na grade
   (escalas-celula-servico-lista.js) e o bloco Por troca da lista
   Editar os militares do dia do painel (escalas-painel-militares-dia.js)
   usam o mesmo código: uma caixinha por troca que vale no dia (a de
   quem saiu da guarnição daqui e a de quem está aqui por troca), com o
   RW no alto e, à direita, o Editar a troca (só no registro de várias
   trocas: o painel da troca no Editar,
   escalas-celula-cancelar-troca.js › editar) e a lixeira (o Cancelar a
   troca, com os dias). Dentro, quem trabalha no dia por ela, "no lugar
   do" quem saiu, com o horário e o Dar folga (o componente
   geral-lista-dia, só as linhas; as linhas e os cliques vêm de quem
   usa). O RW chega com a lista das trocas da unidade
   (fn_trocas_listar), lida uma vez por leitura gravada do dia; até lá,
   "Troca". A troca nova que a prévia mostra (a mexida no painel da
   troca, ainda fora da lista) é a de antes, a do rascunho
   (escalas-rascunho-trocas.js › daLinha).
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasTrocasDoDia.{ doDia(), criar(opcoes) }
     doDia() -> [{ troca_id, cpf (quem saiu, quando é daqui), entra, saiu ({ cpf, grad, nome } ou null), militar (quem
       trabalha por ela, ou quem saiu: { cpf, grad, nome }) }]
     criar(opcoes) -> { el, refazer(), abrir(chave), fechar(), aberta() }
       opcoes = { linhas() (as do Por troca, como a geral-lista-dia pede, cada uma com cpf ou de.cpf), aoHorario,
       aoAbrirHorario, aoAcao, aoRemover (os da geral-lista-dia), aoEditar(esta) (o Editar a troca; esta: a da lista das
       trocas), aoCancelar(troca, botao, lugar) (a lixeira; troca: a do doDia, com o rw; lugar: o das perguntas, embaixo
       da caixinha) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  /* a lista das trocas da unidade: lida uma vez por leitura gravada do dia (de) */
  var lidas = { de: null, promessa: null, lista: null };

  function api() { return RW.escalasPainelEditar.sub; }
  function S() { return RW.escalasCelulaServicoCaixa; }
  function L() { return RW.mensagens.escala.linha; }
  function M() { return RW.mensagens.escala.listasDoDia; }
  function nomeDe(x) { return ((x.grad || '') + ' ' + (x.nome || '')).trim(); }

  /* ---------- as trocas do dia ---------- */

  function doDia() {
    var d = api().dados() || {}, lista = [], de = {};
    function por(id, saiu, entra) {
      if (!id) return;
      var t = de[id];
      if (!t) { t = de[id] = { troca_id: id, cpf: null, entra: null, saiu: null }; lista.push(t); }
      if (saiu && !t.saiu) { t.saiu = saiu; t.cpf = saiu.cpf; }
      if (entra && !t.entra) t.entra = entra;
    }
    (d.trocados || []).forEach(function (t) { por(t.troca_id, { cpf: t.cpf, grad: t.grad, nome: t.nome }, t.entra); });
    if (api().rascunho()) {
      S().servico().forEach(function (mil) {
        RW.escalasPainelRemoverListas.partesDe(mil).forEach(function (p) { if (p.origem === 'troca') por(p.trocaId, null, mil.cpf); });
      });
    }
    lista.forEach(function (t) {
      var m = t.entra ? api().militarDoDia(t.entra) : null;
      t.militar = m ? { cpf: m.cpf, grad: m.grad, nome: m.nome } : t.saiu;
    });
    return lista.filter(function (t) { return !!t.militar; });
  }

  /* a troca de quem trabalha por ela (ou está de folga no lugar dela) */
  function deQuem(cpf, trocas) {
    var t = trocas.filter(function (x) { return x.entra === cpf; })[0];
    return t ? t.troca_id : null;
  }

  function ler() {
    var g = api().gravado();
    if (lidas.de !== g || !lidas.promessa) {
      var uid = api().unidadeId();
      lidas = { de: g, promessa: null, lista: null };
      var estas = lidas;
      estas.promessa = RW.trocasDados.listar([uid]).then(function (r) {
        estas.lista = Array.isArray(r) ? r : [];
        return estas.lista;
      }, function () {
        estas.promessa = null;   // a próxima vez lê de novo; até lá, "Troca"
        return null;
      });
    }
    return lidas.promessa;
  }
  function daLista(id, t) {
    if (lidas.de !== api().gravado() || !lidas.lista) return null;
    var esta = lidas.lista.filter(function (x) { return x.troca_id === id; })[0];
    if (esta || !t || !RW.escalasRascunhoTrocas) return esta || null;
    var R = RW.escalasRascunhoTrocas, iso = api().iso(), doc = R.daLinha(iso, t.cpf || t.entra) || R.daLinha(iso, t.entra);
    return doc ? doc.troca : null;
  }

  /* ---------- as caixinhas ---------- */

  function criar(op) {
    var el = RW.tpl('tpl-escala-trocas-dia-lista'), caixinhas = {}, porTroca = {};
    if (!el) return null;

    function cada(fn) { Object.keys(caixinhas).forEach(function (id) { fn(caixinhas[id]); }); }
    /* o horário aberto numa caixinha fecha o das outras */
    function fecharOutras(k) { cada(function (x) { if (x !== k) x.lista.fechar(); }); }

    function nova(id) {
      var k = { id: id, el: RW.tpl('tpl-escala-troca-dia') };
      var q = function (s) { return k.el.querySelector(s); };
      k.rw = q('.escala-troca-dia-rw');
      k.editar = q('.escala-troca-dia-editar');
      k.cancelar = q('.escala-troca-dia-cancelar');
      k.pergunta = q('.escala-troca-dia-pergunta');
      k.lista = RW.listaDia.criar({
        soLinhas: true,
        linhas: function () { return porTroca[id] || []; },
        aoHorario: op.aoHorario && function (chave, lugar) { fecharOutras(k); op.aoHorario(chave, lugar); },
        aoAbrirHorario: op.aoAbrirHorario,
        aoRemover: op.aoRemover,
        aoAcao: op.aoAcao
      });
      k.el.insertBefore(k.lista.el, k.pergunta);
      k.editar.addEventListener('click', function () { var esta = daLista(id, k.t); if (esta) op.aoEditar(esta); });
      k.cancelar.addEventListener('click', function () { op.aoCancelar(k.t, k.cancelar, k.pergunta); });
      return k;
    }

    /* o RW, o Editar a troca e a dica da lixeira: pela lista das trocas, quando ela chega */
    function preencher(k) {
      var esta = daLista(k.id, k.t), rw = esta && esta.registro_numero ? L().trocaRw(esta.registro_numero, esta.registro_ano) : null;
      k.t.rw = rw;
      k.rw.textContent = rw || L().trocaRw(null);
      k.editar.classList.toggle('oculto', !RW.escalasCelulaCancelarTroca.podeEditar(esta));
      k.cancelar.setAttribute('data-dica', M().cancelarTroca(rw));
      k.cancelar.setAttribute('aria-label', M().cancelarTroca(rw));
    }

    /* as trocas do dia de novo: a caixinha de cada uma fica a mesma enquanto ela vale (as perguntas abertas continuam), e
       cada linha vai para a da troca dela, com o "no lugar do" */
    function refazer() {
      var trocas = doDia(), ficam = {}, daVez = el.firstElementChild;
      porTroca = {};
      trocas.forEach(function (t) { ficam[t.troca_id] = true; porTroca[t.troca_id] = []; });
      op.linhas().forEach(function (l) {
        var id = deQuem(l.cpf || (l.de && l.de.cpf), trocas) || (trocas[0] && trocas[0].troca_id);
        if (!id) return;
        var t = trocas.filter(function (x) { return x.troca_id === id; })[0];
        porTroca[id].push(t.saiu ? Object.assign({}, l, { detalhe: M().noLugarDo(nomeDe(t.saiu)) }) : l);
      });
      Object.keys(caixinhas).forEach(function (id) {
        if (ficam[id]) return;
        caixinhas[id].el.remove();
        delete caixinhas[id];
      });
      trocas.forEach(function (t) {
        var k = caixinhas[t.troca_id] || (caixinhas[t.troca_id] = nova(t.troca_id));
        k.t = t;
        preencher(k);
        if (k.el === daVez) daVez = daVez.nextElementSibling;
        else el.insertBefore(k.el, daVez);
        k.lista.refazer();
      });
      var p = ler();
      if (p) p.then(function () { if (el.isConnected) cada(preencher); });
    }

    refazer();
    return {
      el: el,
      refazer: refazer,
      abrir: function (chave) { cada(function (k) { k.lista.abrir(chave); }); },
      fechar: function () { cada(function (k) { k.lista.fechar(); }); },
      aberta: function () { var a = null; cada(function (k) { a = a || k.lista.aberta(); }); return a; }
    };
  }

  RW.escalasTrocasDoDia = { doDia: doDia, criar: criar };
})();
