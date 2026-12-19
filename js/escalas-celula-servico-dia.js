/* ============================================================
   ESCALAS — quem trabalha no dia (as listas do menu do dia)
   Quem está em cada lista do Quem trabalha no dia, pela leitura do dia
   com o rascunho: a conta de cada item do menu (contar) e, na lista
   De serviço (escalas-celula-servico-caixa.js), cada pessoa com o grupo
   dela, o que a caixa de marcar faz e o que o nome abre (pessoas):
   - Guarnição, sempre inteira: quem está de serviço (daFolga: desmarcar
     dá a folga) e quem não está: de folga (folgas: marcar cancela) e,
     com a caixa travada e o motivo, quem saiu numa troca, mudou para
     outro dia, foi para outra unidade ou está afastado;
   - Por troca: quem entrou por uma (daFolga: desmarcar dá a folga dele, e
     a troca continua valendo); o nome abre o menu dele, com o que é da
     troca (soMenu);
   - Adicionados neste dia: o pontual (saida) e quem veio de outro dia
     (mudanca: três respostas);
   - Remanejados: quem veio de outra unidade (reman: Devolver ou Tirar do
     dia).
   Quem está no dia de mais de um jeito fica travado. O nome abre o
   horário dele (sessao) ou, sem ele, o menu dele (menu()). Quem estava
   gravado e saiu no rascunho continua na lista, riscado, até salvar
   (voltar() o traz de volta). A ordem é a da célula da grade (guardar, a
   cada leitura dela, escalas-dados.js): o rascunho não muda ninguém de
   lugar.
   Não cria HTML nem escreve estilo.
   RosterWork.escalasCelulaServicoDia.{ contar(), pessoas(),
     pontuaisQueSairam(estagio), emOrdem(lista), guardar(grade) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function api() { return RW.escalasPainelEditar.sub; }
  function LM() { return RW.escalasPainelLinhaMenu; }
  function M() { return RW.mensagens.escala.listasDoDia; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function diaMes(iso) { var p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
  function deServico(j) { return j.origem !== 'extra'; }
  function tem(lista, cpf) { return (lista || []).some(function (x) { return x.cpf === cpf; }); }

  /* ---------- quem está no dia ---------- */

  function estagiario(cpf) { return !!((api().dados() || {}).estagios || {})[cpf]; }
  /* ele veio de outra unidade para cá? */
  function veio(mil) { return !!mil.remanejado && String(mil.remanejado.de) !== String(api().unidadeId()); }
  function noDia() { return RW.escalasPainelMilitares.pessoasDoDia(api().dados()); }
  /* de serviço aqui (fora só a extra, os estagiários e quem já foi devolvido no rascunho) */
  function servico() {
    var devolver = api().rascunho().devolver || [];
    return noDia().filter(function (mil) {
      return !estagiario(mil.cpf) && mil.janelas.some(deServico) && !(veio(mil) && devolver.indexOf(mil.cpf) >= 0);
    });
  }

  /* quantos há em cada lista */
  function contar() {
    if (!api().dados() || !api().rascunho()) return { servico: 0, extra: 0, estagiarios: 0 };
    var todos = noDia();
    return { servico: servico().length,
      extra: todos.filter(function (mil) { return mil.janelas.some(function (j) { return !deServico(j); }); }).length,
      estagiarios: todos.filter(function (mil) { return estagiario(mil.cpf); }).length };
  }

  /* ---------- o menu do nome ---------- */

  /* o que o menu precisa saber de quem está no dia (a mesma montagem do nome na célula, escalas-celula-editar.js › cfgDe),
     com de onde ele veio (deOnde, escalas-celula-lista-menu.js) */
  function menuDe(cpf, deOnde) {
    var mil = api().militarDoDia(cpf), periodos = mil ? (mil.janelas || []).map(copiar) : [];
    return mil && { tipo: 'militar', militar: { cpf: cpf, grad: mil.grad, nome: mil.nome, periodos: periodos }, periodos: periodos,
      trocas: LM().trocasDeQuemEntrou(cpf), deOnde: deOnde };
  }
  function menuDaFolga(f) {
    return { tipo: 'folga', militar: { cpf: f.cpf, grad: f.grad, nome: f.nome, periodos: [] }, folga: f,
      deOnde: f.mudanca ? { origem: 'mudanca_saida', mudanca_para: diaMes(f.mudanca.para_iso) || f.mudanca.para } : { origem: 'folga' } };
  }
  /* de onde veio quem está de serviço: m, a linha dele; partes, o serviço dele aqui (escalas-painel-remover-listas.js) */
  function deOndeVeio(m, mil, partes) {
    var p = mil.janelas.filter(deServico), mudou = p.filter(function (j) { return j.origem === 'mudanca'; })[0];
    if (veio(mil)) return { remanejado: true, horaInicio: p.length === 1 ? p[0].hi : '', horaFim: p.length === 1 ? p[0].hf : '' };
    if (partes.length > 1) return { jeitos: M().jeitos(partes.map(function (x) { return x.origem; })) };
    if (mudou) return { origem: 'mudanca', mudanca_de: mudou.mudanca_de };
    return { origem: { guarnicao: 'sistema', troca: 'troca', dia: 'pontual' }[m.grupo] };
  }

  /* ---------- quem está de serviço ---------- */

  function travar(m, detalhe) { m.travado = true; m.detalhe = detalhe || ''; }

  function linhaDoServico(mil) {
    var R = RW.escalasPainelRemover, cpf = mil.cpf, m = RW.escalasCelulaLista.noDia(mil), a = null;
    var partes = RW.escalasPainelRemoverListas.partesDe(mil), origens = partes.map(function (p) { return p.origem; });
    var aqui = { cpf: cpf, periodos: mil.janelas.filter(deServico).map(copiar) };
    m.menu = function () { return menuDe(cpf, deOndeVeio(m, mil, partes)); };
    m.grupo = veio(mil) ? 'remanejado' : origens.indexOf('ciclo') >= 0 ? 'guarnicao' : origens.indexOf('troca') >= 0 ? 'troca' : 'dia';
    if (m.grupo !== 'dia') m.novo = false;
    if (veio(mil)) {
      m.reman = R.analisarRemanejado(cpf);
      m.novo = tem(api().rascunho().remanejar, cpf);
      if (m.novo) m.largar = function () { api().devolverRemanejado(cpf); };
      else if (!m.reman) travar(m);
    } else if (api().mudancaNoRascunho(cpf) === 'vem') {
      /* a mudança de dia ainda não salva: sair é largá-la */
      m.novo = true;
      m.largar = function () { api().largarMudancaDia(cpf); };
    } else if (partes.length !== 1) travar(m, M().jeitos(origens));
    else if (m.grupo === 'guarnicao' || m.grupo === 'troca') {
      a = mil.remanejado ? (R.analisarRemanejado(cpf) || {}).tirar : R.analisarDoDia(Object.assign(aqui, { folga: true }));
      m.daFolga = a && a.tipo === 'folga' ? a : null;
      m.comHorario = !mil.remanejado;
      m.soMenu = m.grupo === 'troca';
      if (!m.daFolga) travar(m);
    } else if ((m.mudanca = R.analisarMudanca(cpf))) m.detalhe = RW.mensagens.escala.mudouDeDiaDe(m.mudanca.de);
    else {
      a = R.analisarDoDia(aqui);
      m.saida = a && a.tipo !== 'subtela' ? a : null;
      if (!m.saida) travar(m);
    }
    return m;
  }

  /* ---------- as folgas do dia ---------- */

  /* por CPF, uma por lançamento: { id, gravada, extra, periodos, linha (a da leitura), cancelada e antes (o Cancelar dela já
     no rascunho ao abrir) } */
  function folgas() {
    var H = api().horas, canceladas = api().rascunho().folgas_cancelar || [], gravadas = api().folgasGravadas(), de = {}, porLancamento = {};
    ((api().dados() || {}).folgas || []).forEach(function (f) {
      if (f.mudanca || estagiario(f.cpf)) return;
      var chave = f.cpf + '|' + (f.lancamento_id || ''), x = porLancamento[chave];
      if (!x) {
        x = porLancamento[chave] = { id: f.lancamento_id, linha: f, faixas: [], extra: [],
          gravada: !!f.lancamento_id && gravadas.some(function (g) { return g.lancamento_id === f.lancamento_id; }) };
        x.antes = x.cancelada = x.gravada && canceladas.indexOf(x.id) >= 0;
        (de[f.cpf] = de[f.cpf] || []).push(x);
      }
      if (f.hi && f.hf) x.faixas.push(H.faixa(f));
      x.extra = x.extra.concat(f.extra || []);
    });
    Object.keys(porLancamento).forEach(function (k) { porLancamento[k].periodos = H.uniao(porLancamento[k].faixas).map(H.periodo); });
    return de;
  }
  /* a folga que está só no rascunho e a leitura ainda não traz (a caixa aberta de novo em seguida): sai do serviço dele */
  function folgaPorLer(m) {
    var H = api().horas, dele = (api().rascunho().folgas || []).filter(function (f) { return f.cpf === m.cpf; });
    if (!dele.length || (m.folgas || []).some(function (f) { return !f.gravada; })) return;
    var inteiro = m.periodos.map(H.faixa), comHora = dele.filter(function (f) { return f.hi && f.hf; });
    var sai = comHora.length ? H.uniao(comHora.map(H.faixa)) : inteiro;
    m.folgas = (m.folgas || []).concat([{ id: null, gravada: false, extra: [], periodos: sai.map(H.periodo), linha: null }]);
    m.periodos = H.menos(inteiro, sai).map(H.periodo);
    m.horarioFixo = true;
  }

  /* ---------- quem estava gravado e saiu no rascunho ---------- */

  function saiu(pm, grupo, periodos, voltar) {
    var H = api().horas;
    return { chave: 'saiu|' + pm.cpf, cpf: pm.cpf, grad: pm.grad || '', nome: pm.nome || '', grupo: grupo, sessao: null, hora: null,
      periodos: H.uniao(periodos.map(H.faixa)).map(H.periodo), sai: {}, voltar: voltar, horarioFixo: true };
  }
  /* cada militar de serviço na leitura gravada do dia, uma vez */
  function cadaGravado(fn) {
    var visto = {};
    ((api().gravado() || {}).picker || []).forEach(function (u) {
      (u.militares || []).forEach(function (pm) {
        if (visto[pm.cpf] || !(pm.disp || []).length) return;
        visto[pm.cpf] = true;
        fn(pm);
      });
    });
  }
  /* os pontuais gravados que o rascunho tirou (estagio: só os estagiários, ou só os outros); de volta, como estão
     gravados, com o que estava fixado dele */
  function pontuaisQueSairam(estagio) {
    var r = api().rascunho(), gravado = api().gravado() || {}, estagios = gravado.estagios || {}, lista = [];
    cadaGravado(function (pm) {
      var g = api().pontualGravado(pm.cpf);
      if (!g || !!estagios[pm.cpf] !== !!estagio || tem(r.pontuais, pm.cpf) || tem(r.mudar_estagio, pm.cpf)) return;
      lista.push(saiu(pm, 'dia', g.periodos, function () {
        var agora = api().rascunho();
        function outros(x) { return x.cpf !== pm.cpf; }
        function dele(lista) { return JSON.parse(JSON.stringify((lista || []).filter(function (x) { return x.cpf === pm.cpf; }))); }
        agora.pontuais = agora.pontuais.filter(outros)
          .concat(dele(gravado.pontuais).map(function (x) { return { cpf: x.cpf, periodos: x.periodos || [], estagio_id: x.estagio_id || null }; }));
        agora.ajustes = agora.ajustes.filter(outros).concat(dele(gravado.ajustes_salvos));
        agora.estornar = agora.estornar.filter(function (cpf) { return cpf !== pm.cpf; });
      }));
    });
    return lista;
  }
  /* quem veio de outra unidade e foi devolvido, e quem veio de outro dia e saiu (de folga, para outra data ou de volta) */
  function outrosQueSairam() {
    var DA_MUDANCA = ['tirar_mudanca', 'desfazer_mudanca', 'remarcar_mudanca'];
    var r = api().rascunho(), uid = String(api().unidadeId()), lista = [];
    cadaGravado(function (pm) {
      if (pm.remanejado && String(pm.remanejado.de) !== uid && (r.devolver || []).indexOf(pm.cpf) >= 0) {
        lista.push(saiu(pm, 'remanejado', pm.disp.filter(deServico), function () { api().largarRemanejado(pm.cpf); }));
        return;
      }
      var ids = [], saem = pm.disp.filter(function (j) {
        var sai = j.origem === 'mudanca' && !!j.mudanca_id
          && DA_MUDANCA.some(function (k) { return (r[k] || []).some(function (x) { return x.id === j.mudanca_id; }); });
        if (sai) ids.push(j.mudanca_id);
        return sai;
      });
      if (!saem.length) return;
      lista.push(saiu(pm, 'dia', saem, function () {
        var agora = api().rascunho();
        DA_MUDANCA.forEach(function (k) { agora[k] = (agora[k] || []).filter(function (x) { return ids.indexOf(x.id) < 0; }); });
      }));
    });
    return lista;
  }

  /* ---------- a lista ---------- */

  function comOrigem(cfg, origem) { return cfg && Object.assign({}, cfg, { deOnde: { origem: origem } }); }
  /* quem é da guarnição e não está no dia, com o motivo à direita e o menu dele */
  function deFora(x, situacao, menu) {
    return { chave: 'fora|' + x.cpf, cpf: x.cpf, grad: x.grad || '', nome: x.nome || '', grupo: 'guarnicao', periodos: [], sessao: null,
      hora: null, sai: null, travado: true, situacao: situacao, menu: menu };
  }

  /* a ordem dos militares na célula de cada dia: { "unidade|dia": [cpf] }. Quem saiu da célula (o estagiário desmarcado)
     continua depois de quem vinha antes dele */
  var naGrade = {};
  function guardar(grade) {
    Object.keys(grade || {}).forEach(function (uid) {
      Object.keys(grade[uid] || {}).forEach(function (iso) {
        var chave = uid + '|' + iso, antes = naGrade[chave] || [];
        var agora = ((grade[uid][iso] || {}).militares || []).map(function (m) { return m.cpf; });
        antes.forEach(function (cpf, i) {
          if (agora.indexOf(cpf) < 0) agora.splice(i ? agora.indexOf(antes[i - 1]) + 1 : 0, 0, cpf);
        });
        naGrade[chave] = agora;
      });
    });
  }

  /* na ordem da célula da grade; quem não está nela, na da lista de militares do dia (a unidade e a antiguidade) */
  function emOrdem(lista) {
    var ordem = {}, ultimo = 0;
    function entra(cpf) { if (!(cpf in ordem)) ordem[cpf] = ++ultimo; }
    (naGrade[api().unidadeId() + '|' + api().iso()] || []).forEach(entra);
    ((api().dados() || {}).picker || []).forEach(function (u) { (u.militares || []).forEach(function (pm) { entra(pm.cpf); }); });
    lista.forEach(function (m) { m.ordem = ordem[m.cpf] || ++ultimo; });
    return lista.sort(function (a, b) { return a.ordem - b.ordem; });
  }

  /* todos, como o dia está */
  function pessoas() {
    var d = api().dados(), uid = String(api().unidadeId()), dasFolgas = folgas();
    var sairam = pontuaisQueSairam(false).concat(outrosQueSairam());
    var lista = servico().filter(function (mil) { return !tem(sairam, mil.cpf); }).map(linhaDoServico);
    /* a linha dele na Guarnição ou no Por troca (uma por pessoa) */
    function aqui(cpf) { return lista.filter(function (m) { return m.cpf === cpf && (m.grupo === 'guarnicao' || m.grupo === 'troca'); })[0]; }
    function por(x, situacao, menu) { if (!aqui(x.cpf)) lista.push(deFora(x, situacao, menu)); }

    Object.keys(dasFolgas).forEach(function (cpf) {
      var f = dasFolgas[cpf][0].linha, m = aqui(cpf);
      if (!m) {
        m = deFora(f, '', function () { return menuDaFolga(f); });
        m.travado = false;
        if ((d.trocados || []).some(function (t) { return t.entra === cpf; })) m.grupo = 'troca';
        lista.push(m);
      }
      m.folgas = dasFolgas[cpf];
    });
    lista.forEach(function (m) { if (m.daFolga) folgaPorLer(m); });
    (d.trocados || []).forEach(function (t) {
      if (t.guarnicao) por(t, M().troca, function () { return comOrigem(LM().linhaDoTrocado(t.cpf), 'troca_saida'); });
    });
    (d.folgas || []).forEach(function (f) {
      if (!f.mudanca || estagiario(f.cpf)) return;
      por(f, RW.mensagens.escala.passouPara(diaMes(f.mudanca.para_iso) || f.mudanca.para), function () { return menuDaFolga(f); });
    });
    (d.picker || []).forEach(function (u) {
      (u.militares || []).forEach(function (pm) {
        var rm = pm.remanejado;
        if (!rm || rm.fica || rm.parte || String(rm.de) !== uid || estagiario(pm.cpf)) return;
        por(pm, M().foiPara(rm.para_nome || ''), function () { return comOrigem(LM().linhaDoRemanejado(pm.cpf), 'remanejado_saida'); });
      });
    });
    (d.afastados_guarnicao || []).forEach(function (x) {
      var texto = RW.mensagens.geral.afastadoAte(x.afastamento || '', diaMes(x.ate));
      por(x, texto, function () {
        return { afastado: { cpf: x.cpf, grad: x.grad, nome: x.nome, viagem: false, ate: String(x.ate || '').slice(0, 10), detalhe: texto } };
      });
    });
    return emOrdem(lista.concat(sairam));
  }

  RW.escalasCelulaServicoDia = { contar: contar, pessoas: pessoas, pontuaisQueSairam: pontuaisQueSairam, emOrdem: emOrdem,
    guardar: guardar };
})();
