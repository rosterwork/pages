/* ============================================================
   ESCALAS — a lista do serviço do dia (a caixa 2 do menu do dia)
   O Editar o serviço do dia da caixa do pelotão (sem ninguém de
   serviço, Adicionar militar neste dia), o do Editar do painel e o
   Adicionar do nome do Fora da escala (já com ele) abrem quem está de
   serviço só neste dia (escalas-celula-lista.js), em três grupos:
   - a Guarnição e o Por troca: o horário (o do Mudar o horário do
     serviço) e o Dar folga, que risca o nome e abre embaixo as
     perguntas da folga (o horário, o banco de horas e o motivo); o
     Cancelar volta. A folga já dada também está aqui, com o Cancelar
     dela. A troca continua valendo, e ninguém sai da guarnição por
     aqui;
   - Só neste dia: o adicionado no dia e quem veio de outra unidade, com
     a lixeira (a pergunta embaixo do nome, quando vale: o banco de
     horas do pontual, ou Devolver e Tirar do dia de quem veio de outra
     unidade).
   O campo adiciona quem tem horas livres no dia, por unidade: ele entra
   no Só neste dia, com o horário e o banco de horas abertos. Quem está
   no dia de mais de um jeito e quem veio de outro dia mudam pelo nome
   (sem o botão); o estagiário e a extra têm a lista deles.
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasCelulaServicoCaixa.{ abrir(botao, contexto, cpf), temAlguem() }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var GRUPOS = ['guarnicao', 'troca', 'dia'];
  var conta = 0;   // o nome dos rádios de cada pergunta

  function api() { return RW.escalasPainelEditar.sub; }
  function A() { return RW.escalasCelulaAcoes; }
  function CL() { return RW.escalasCelulaLista; }
  function LR() { return RW.escalasPainelRemoverListas; }
  function M() { return RW.mensagens.escala.listasDoDia; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function diaMes(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
  function nomeDe(x) { return ((x.grad || '') + ' ' + (x.nome || '')).trim(); }

  /* ---------- quem está no dia ---------- */

  function estagiario(cpf) { return !!((api().dados() || {}).estagios || {})[cpf]; }
  /* ele veio de outra unidade para cá? */
  function veio(mil) { return !!mil.remanejado && String(mil.remanejado.para) === String(api().unidadeId()); }

  /* quem está de serviço aqui no dia (quem foi para outra unidade, com o que ficou aqui, e o devolvido ficam de fora) */
  function servico() {
    var devolver = api().rascunho().devolver || [];
    return LR().itensQuem().map(function (x) { return x.mil.remanejado ? api().militarDoDia(x.cpf) : x.mil; }).filter(function (mil) {
      var rm = mil && mil.remanejado;
      return !!mil && !estagiario(mil.cpf) && LR().partesDe(mil).length > 0
        && (!rm || rm.fica || (veio(mil) && devolver.indexOf(mil.cpf) < 0));
    });
  }
  /* as folgas dadas no dia (a que veio da mudança de dia muda pelo nome), uma por lançamento */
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
  function temAlguem() { return !!api().dados() && !!api().rascunho() && (servico().length > 0 || folgas().length > 0); }

  /* a lista como o dia está ao abrir: o grupo de cada um e o que se faz com ele (daFolga, a análise do Dar folga; saida, a
     da lixeira; reman, a de quem veio de outra unidade) */
  function tirarBase(o) {
    var H = api().horas, d = api().dados(), r = api().rascunho(), R = RW.escalasPainelRemover, ordem = {}, ultimo = 0;
    (d.picker || []).forEach(function (u) { (u.militares || []).forEach(function (m) { if (!(m.cpf in ordem)) ordem[m.cpf] = ++ultimo; }); });
    function lugar(x) { x.ordem = ordem[x.cpf] || ++ultimo; }
    o.base = servico().map(function (mil) {
      var m = CL().noDia(mil), origens = LR().partesDe(mil).map(function (p) { return p.origem; }), cpf = mil.cpf;
      var aqui = { cpf: cpf, periodos: mil.janelas.map(copiar) }, a = null;
      m.grupo = veio(mil) ? 'dia' : origens.indexOf('ciclo') >= 0 ? 'guarnicao' : origens.indexOf('troca') >= 0 ? 'troca' : 'dia';
      if (veio(mil)) {
        m.reman = R.analisarRemanejado(cpf);
        m.novo = (r.remanejar || []).some(function (x) { return x.cpf === cpf; });
      } else if (m.grupo === 'dia') {
        a = R.analisarDoDia(aqui);
        m.saida = a && a.tipo !== 'subtela' ? a : null;
      } else {
        m.novo = false;
        a = mil.remanejado ? R.analisarRemanejado(cpf).tirar : R.analisarDoDia(Object.assign(aqui, { folga: true }));
        m.daFolga = a && a.tipo === 'folga' ? a : null;
        m.comHorario = !mil.remanejado;
      }
      lugar(m);
      return m;
    });
    o.folgas = folgas();
    /* a folga que está só no rascunho e a leitura ainda não traz (a caixa aberta de novo em seguida) */
    (r.folgas || []).forEach(function (f) {
      var m = o.base.filter(function (x) { return x.cpf === f.cpf; })[0];
      if (!m || o.folgas.some(function (x) { return x.cpf === f.cpf && !x.gravada; })) return;
      var inteiro = m.periodos.map(H.faixa), dele = (r.folgas || []).filter(function (x) { return x.cpf === f.cpf && x.hi && x.hf; });
      var sai = dele.length ? H.uniao(dele.map(H.faixa)) : inteiro;
      o.folgas.push({ dada: true, chave: 'dada|' + f.cpf, cpf: f.cpf, grad: m.grad, nome: m.nome, grupo: m.grupo, periodos: sai.map(H.periodo) });
      m.periodos = H.menos(inteiro, sai).map(H.periodo);
    });
    o.base = o.base.filter(function (m) { return m.periodos.length > 0; });
    o.folgas.forEach(function (f) {
      var m = o.base.filter(function (x) { return x.cpf === f.cpf; })[0];
      f.grupo = f.grupo || (m ? m.grupo : (d.trocados || []).some(function (t) { return t.entra === f.cpf; }) ? 'troca' : 'guarnicao');
      f.antes = f.cancelada = !!f.id && (r.folgas_cancelar || []).indexOf(f.id) >= 0;
      lugar(f);
    });
  }

  /* ---------- as linhas ---------- */

  function canceladas(o, cpf) { return o.folgas.filter(function (f) { return f.cpf === cpf && f.cancelada; }); }
  function botaoDarFolga(x) { return { texto: M().darFolga, nome: M().darFolgaDe(nomeDe(x)) }; }
  function botaoCancelar(x) { return { texto: M().cancelar, nome: M().cancelarFolgaDe(nomeDe(x)), dica: M().cancelarFolga }; }

  /* quem está de serviço; de folga pela caixa, o horário que fica (num pedaço só do serviço) e a linha riscada */
  function linhasDe(o, m) {
    var H = api().horas, voltam = canceladas(o, m.cpf), horas = m.hora ? [m.hora.valido] : m.periodos;
    if (m.sai && !m.sai.falta && !m.sai.aVista) return [];
    var x = { chave: m.chave, grad: m.grad, nome: m.nome, novo: m.novo };
    if (m.sai) return [Object.assign(x, { sai: true, abaixo: m.sai.pergunta })];
    if (m.folga) {
      var ficam = H.menos(H.uniao(m.periodos.map(H.faixa)), m.folga.valido ? [H.faixa(m.folga.valido)] : m.periodos.map(H.faixa));
      var l = ficam.length ? [Object.assign(x, { horas: ficam.map(H.periodo), horarioFixo: true, semTirar: true })] : [];
      return l.concat([{ chave: 'folga|' + m.cpf, grad: m.grad, nome: m.nome, sai: true,
        situacao: { texto: M().deFolga, dica: M().mudarFolga }, acao: botaoCancelar(m) }]);
    }
    voltam.forEach(function (f) { horas = horas.concat(f.periodos); });
    return [Object.assign(x, { horas: H.uniao(horas.map(H.faixa)).map(H.periodo), horarioFixo: !m.sessao || voltam.length > 0,
      acao: m.daFolga || voltam.length ? botaoDarFolga(m) : null, semTirar: !m.saida && !m.reman })];
  }
  /* a folga já dada; cancelada na caixa, ele volta com o horário dela (na linha de serviço dele, quando há) */
  function linhasDaFolga(o, f) {
    var x = { chave: f.chave, grad: f.grad, nome: f.nome };
    if (!f.cancelada) return [Object.assign(x, { sai: true, situacao: { texto: M().deFolga }, acao: botaoCancelar(f) })];
    if (o.base.some(function (m) { return m.cpf === f.cpf; })) return [];
    return [Object.assign(x, { horas: f.periodos, horarioFixo: true, acao: botaoDarFolga(f) })];
  }
  function linhas(o) {
    var titulos = { guarnicao: M().grupoGuarnicao(o.letra), troca: M().grupoTroca, dia: M().grupoDia }, todas = [];
    GRUPOS.forEach(function (g) {
      var dele = [];
      o.base.concat(o.folgas).filter(function (x) { return x.grupo === g; }).sort(function (x, y) { return x.ordem - y.ordem; })
        .forEach(function (x) { dele = dele.concat(x.dada ? linhasDaFolga(o, x) : linhasDe(o, x)); });
      if (g === 'dia') {
        dele = dele.concat(o.entram.map(function (e) {
          return { chave: e.chave, grad: e.grad, nome: e.nome, novo: true, horas: e.valido, abaixo: e.nota };
        }));
      }
      dele.forEach(function (l) { l.grupo = titulos[g]; });
      todas = todas.concat(dele);
    });
    return todas;
  }

  /* ---------- a folga ---------- */

  function daFolga(o, chave) {
    return chave.indexOf('folga|') ? null : o.base.filter(function (m) { return m.folga && 'folga|' + m.cpf === chave; })[0] || null;
  }

  /* o botão da linha: Dar folga (ou desfazer o Cancelar dela) e Cancelar */
  function agir(o, chave) {
    var f = o.folgas.filter(function (x) { return x.chave === chave; })[0], m = daFolga(o, chave);
    if (f) { trocar(o, f); return; }
    if (m) { m.folga = null; m.chaveAberta = null; CL().mudou(o); return; }
    m = o.base.filter(function (x) { return x.chave === chave; })[0];
    if (!m) return;
    var voltam = canceladas(o, m.cpf);
    if (voltam.length) { voltam.forEach(function (x) { x.cancelada = false; }); CL().mudou(o); return; }
    m.hora = null;
    m.folga = {};
    m.chaveAberta = 'folga|' + m.cpf;
    A().comecarFolga(m.folga, m.daFolga, m.comHorario);
    m.folga.valido = m.folga.periodo;
    CL().mudou(o);
    o.lista.abrir(m.chaveAberta);
  }
  /* a folga já dada: cancela (com a extra dele por cima dela, confirma antes) ou volta a valer */
  function trocar(o, f) {
    function fazer() { if (o.a.lista === o) { f.cancelada = !f.cancelada; CL().mudou(o); } }
    if (f.cancelada || !f.gravada) fazer();
    else RW.escalasPainelLinhaMenu.confirmarCancelarFolga({ lancamento_id: f.id, extra: f.extra }, fazer);
  }
  /* no rascunho: o Cancelar da folga gravada e o da que está só nele; a cancelada antes de a caixa abrir, que volta a valer */
  function folgaNoRascunho(f, fns) {
    var r = api().rascunho;
    if (f.cancelada === f.antes) return;
    fns.push(function () {
      if (f.antes) r().folgas_cancelar = r().folgas_cancelar.filter(function (id) { return id !== f.id; });
      else if (f.gravada) api().cancelarFolga(f.id);
      else r().folgas = r().folgas.filter(function (x) { return x.cpf !== f.cpf; });
    });
  }

  /* as perguntas embaixo do nome riscado: o horário dela, o banco de horas e o motivo */
  function desenharFolga(o, m, lugar) {
    var el = RW.tpl('tpl-escala-celula-cartao');
    if (!el) return;
    function mudou() {
      CL().mudou(o);
      if (lugar.isConnected) desenharFolga(o, m, lugar);
    }
    A().folgaNoCartao(el, m.folga, function (p) {
      A().horarioDaFolga(m.folga, p);
      if (!m.folga.horarioErrado) m.folga.valido = p;
      mudou();
    }, function (v) { m.folga.escolha = v; mudou(); }, {
      valor: m.folga.motivo, aoEnter: function () { o.c.fecharTudo(); }, aoMudar: function (t) { m.folga.motivo = t; CL().aplicar(o); }
    });
    lugar.textContent = '';
    lugar.appendChild(el);
  }

  /* ---------- quem veio de outra unidade ---------- */

  /* a lixeira dele: embaixo do nome riscado, onde ele está e Devolver ou Tirar do dia (as respostas do Remover deste dia);
     a resposta fica à vista, para mudar */
  function perguntarRemanejado(o, m) {
    var r = m.reman, t = r.tirar && r.tirar.tipo !== 'subtela' ? r.tirar : null, el = RW.tpl('tpl-escala-celula-remanejado');
    var s = m.sai = { falta: true, aVista: true, pergunta: el }, montada = false;
    var fazer = el.querySelector('.escala-celula-remanejado'), caixa = el.querySelector('.escala-celula-remanejado-tirar');
    fazer.querySelector('.escala-celula-pergunta-texto').textContent = r.texto;
    fazer.querySelector('.escala-celula-remanejado-devolver').textContent = r.devolverTexto;
    var nome = 'escala-celula-servico-remanejado-' + (++conta);
    function tirar() {
      s.falta = t.tipo === 'pontual' && !s.escolha;
      s.aplicar = function () { t.aplicar(s.escolha, s.motivo); };
    }
    [].forEach.call(fazer.querySelectorAll('input[type="radio"]'), function (x) {
      x.name = nome;
      if (x.value === 'tirar' && !t) x.closest('.geral-opcao').classList.add('oculto');
      x.addEventListener('change', function () {
        if (!x.checked) return;
        var sai = x.value === 'tirar';
        if (sai && t.tipo !== 'sai' && !montada) {
          montada = true;
          s.escolha = t.padrao;
          s.motivo = t.motivo || '';
          A().pergunta(caixa, { texto: t.texto, sim: t.sim, nao: t.nao, naoPrimeiro: t.tipo === 'folga', escolha: s.escolha,
            motivo: t.tipo === 'folga' && { valor: s.motivo, aoEnter: function () { o.c.fecharTudo(); },
              aoMudar: function (texto) { s.motivo = texto; CL().aplicar(o); } } },
          function (v) { s.escolha = v; tirar(); CL().mudou(o); });
        }
        caixa.classList.toggle('oculto', !sai || t.tipo === 'sai');
        if (sai) tirar();
        else { s.falta = false; s.aplicar = r.devolver; }
        CL().mudou(o);
      });
    });
  }

  /* ---------- a caixa ---------- */

  /* cpf: o nome do Fora da escala, que já vem escolhido */
  function abrir(botao, c, cpf) {
    var o = {}, Ls = RW.escalasPainelAdicionarListas;
    if (!api().dados()) return;
    o.letra = api().dados().guarnicao || null;
    o.titulo = M().servico(diaMes(api().iso()));
    tirarBase(o);
    CL().doDia(o, {
      aoRascunho: function (x, fns) {
        if (!x.folga) return false;
        if (x.folga.horarioErrado) return true;
        fns.push(function () { x.folga.remocao.aplicar(x.folga.escolha, x.folga.motivo); });
        return false;
      },
      sair: function (m) { if (m.reman) perguntarRemanejado(o, m); return !!m.reman; }
    });
    var passos = o.passos, horario = o.horario, limpar = o.limpar;
    o.passos = function () {
      var p = passos();
      o.folgas.forEach(function (f) { folgaNoRascunho(f, p.fns); });
      return p;
    };
    o.horario = function (chave, lugar) {
      var m = daFolga(o, chave);
      if (m) desenharFolga(o, m, lugar); else horario(chave, lugar);
    };
    o.limpar = function (desistir) {
      limpar(desistir);
      if (!desistir) o.base.forEach(function (m) { if (m.folga && m.folga.horarioErrado) m.folga = null; });
    };
    o.agir = function (chave) { agir(o, chave); };
    o.linhas = function () { return linhas(o); };
    o.nomes = function () {
      return o.nomesDe(Ls.unidadesDia(o.lidos).map(function (u) { return { titulo: u.nome, itens: Ls.dia(o.lidos, u.id) }; }));
    };
    CL().abrir(botao, c, 'neste-dia', o, cpf);
  }

  RW.escalasCelulaServicoCaixa = { abrir: abrir, temAlguem: temAlguem };
})();
