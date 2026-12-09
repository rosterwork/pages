/* ============================================================
   ESCALAS — as listas do serviço do dia, na caixa 2 da grade
   Os itens de Neste dia da caixa do pelotão
   (escalas-celula-editar-acoes.js › fazerNoPelotao) abrem quem está de
   serviço só neste dia (escalas-celula-lista.js), cada um com o seu
   bloco (escalas-celula-servico-caixa.js diz de qual cada um é):
   - Editar a guarnição C: quem é da guarnição no dia, com o horário (o
     do Mudar o horário do serviço) e o Dar folga, que risca o nome e
     abre embaixo as perguntas da folga (o horário, o banco de horas e o
     motivo); o Cancelar volta. A folga já dada também está aqui, com o
     Cancelar dela. Sem o campo: ninguém entra nem sai da guarnição por
     aqui;
   - Editar as trocas: o mesmo, numa caixinha por troca
     (escalas-trocas-do-dia.js), com o Registrar troca de serviço no alto
     (o formulário da troca no painel do dia). A lixeira da caixinha abre
     embaixo dela o Cancelar a troca (escalas-celula-cancelar-troca.js; de
     novo, fecha e desiste); a troca escolhida entra no rascunho das
     trocas quando a caixa fecha, menos no X e no Esc;
   - Editar os adicionados (sem ninguém, Adicionar militar): o campo,
     com quem tem horas livres no dia, por unidade (ele entra com o
     horário e o banco de horas abertos), e o adicionado no dia e quem
     veio de outra unidade, com a lixeira (a pergunta embaixo do nome,
     quando vale: o banco de horas do pontual, ou Devolver e Tirar do
     dia de quem veio de outra unidade).
   Quem está no dia de mais de um jeito e quem veio de outro dia mudam
   pelo nome (sem o botão); o estagiário e a extra têm a lista deles.
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasCelulaServicoLista.{ abrir(botao, c, bloco), temAlguem(bloco) }
     bloco: 'guarnicao', 'troca' ou 'dia'
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var conta = 0;   // o nome dos rádios de cada pergunta

  function api() { return RW.escalasPainelEditar.sub; }
  function A() { return RW.escalasCelulaAcoes; }
  function CL() { return RW.escalasCelulaLista; }
  function S() { return RW.escalasCelulaServicoCaixa; }
  function CT() { return RW.escalasCelulaCancelarTroca; }
  function M() { return RW.mensagens.escala.listasDoDia; }
  function diaMes(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
  function nomeDe(x) { return ((x.grad || '') + ' ' + (x.nome || '')).trim(); }

  /* alguém no bloco, no dia? (o item do menu: a guarnição só aparece com alguém dela; as trocas, com troca no dia; os
     adicionados dizem Editar ou Adicionar) */
  function temAlguem(bloco) {
    if (bloco === 'troca') return !!api().dados() && RW.escalasTrocasDoDia.doDia().length > 0;
    return S().temNoBloco(bloco);
  }

  /* ---------- quem está no dia ---------- */

  /* a lista como o dia está ao abrir: o bloco de cada um e o que se faz com ele (escalas-celula-servico-caixa.js ›
     naLista), e as folgas dadas, no lugar de cada um */
  function tirarBase(o) {
    var H = api().horas, d = api().dados(), r = api().rascunho(), ordem = S().lugares(), ultimo = Object.keys(ordem).length;
    function lugar(x) { x.ordem = x.cpf in ordem ? ordem[x.cpf] : ++ultimo; }
    o.base = S().servico().map(function (mil) {
      var m = S().naLista(mil);
      m.grupo = m.bloco;
      lugar(m);
      return m;
    });
    o.folgas = S().folgas();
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
    var x = { chave: m.chave, cpf: m.cpf, grad: m.grad, nome: m.nome, novo: m.novo };
    if (m.sai) return [Object.assign(x, { sai: true, abaixo: m.sai.pergunta })];
    if (m.folga) {
      var ficam = H.menos(H.uniao(m.periodos.map(H.faixa)), m.folga.valido ? [H.faixa(m.folga.valido)] : m.periodos.map(H.faixa));
      var l = ficam.length ? [Object.assign(x, { horas: ficam.map(H.periodo), horarioFixo: true, semTirar: true })] : [];
      return l.concat([{ chave: 'folga|' + m.cpf, cpf: m.cpf, grad: m.grad, nome: m.nome, sai: true,
        situacao: { texto: M().deFolga, dica: M().mudarFolga }, acao: botaoCancelar(m) }]);
    }
    voltam.forEach(function (f) { horas = horas.concat(f.periodos); });
    return [Object.assign(x, { horas: H.uniao(horas.map(H.faixa)).map(H.periodo), horarioFixo: !m.sessao || voltam.length > 0,
      acao: m.daFolga || voltam.length ? botaoDarFolga(m) : null, semTirar: !m.saida && !m.reman })];
  }
  /* a folga já dada; cancelada na caixa, ele volta com o horário dela (na linha de serviço dele, quando há) */
  function linhasDaFolga(o, f) {
    var x = { chave: f.chave, cpf: f.cpf, grad: f.grad, nome: f.nome };
    if (!f.cancelada) return [Object.assign(x, { sai: true, situacao: { texto: M().deFolga }, acao: botaoCancelar(f) })];
    if (o.base.some(function (m) { return m.cpf === f.cpf; })) return [];
    return [Object.assign(x, { horas: f.periodos, horarioFixo: true, acao: botaoDarFolga(f) })];
  }
  /* as do bloco da lista, no lugar de cada um; nos adicionados, também quem entra pela caixa */
  function linhas(o) {
    var todas = [];
    o.base.concat(o.folgas).filter(function (x) { return x.grupo === o.bloco; }).sort(function (x, y) { return x.ordem - y.ordem; })
      .forEach(function (x) { todas = todas.concat(x.dada ? linhasDaFolga(o, x) : linhasDe(o, x)); });
    if (o.bloco !== 'dia') return todas;
    return todas.concat(o.entram.map(function (e) {
      return { chave: e.chave, cpf: e.cpf, grad: e.grad, nome: e.nome, novo: true, horas: e.valido, abaixo: e.nota };
    }));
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

  /* ---------- as trocas ---------- */

  /* a caixa do Editar as trocas: o título, o Registrar troca de serviço no alto e as caixinhas */
  function listaDasTrocas(o) {
    var el = RW.tpl('tpl-escala-trocas-dia');
    if (!el) return null;
    var l = RW.escalasTrocasDoDia.criar({
      linhas: function () { return linhas(o); },
      aoHorario: o.horario,
      aoAcao: o.agir,
      aoRemover: o.tirar,
      aoEditar: function (esta) { o.c.fecharTudo('guardar'); CT().editar(esta); },
      aoCancelar: function (t, botao, lugar) { cancelar(o, t, botao, lugar); }
    });
    if (!l) return null;
    el.querySelector('.escala-trocas-dia-titulo').textContent = o.titulo;
    el.querySelector('.escala-trocas-dia-registrar').addEventListener('click', function () {
      o.c.fecharTudo('guardar');
      o.c.abrirPainel(null, { fazerAcao: 'registrar-troca' });
    });
    el.appendChild(l.el);
    return { el: el, refazer: l.refazer, abrir: l.abrir, fechar: l.fechar, aberta: l.aberta };
  }

  /* a lixeira da caixinha: o Cancelar a troca embaixo dela; de novo, ele fecha e a troca escolhida nele sai */
  function cancelar(o, t, botao, lugar) {
    var id = t.troca_id;
    if (id in o.cancelar) {
      delete o.cancelar[id];
      lugar.textContent = '';
      lugar.classList.add('oculto');
      botao.setAttribute('aria-expanded', 'false');
      return;
    }
    o.cancelar[id] = null;
    botao.setAttribute('aria-expanded', 'true');
    CT().abrir(botao, o.c, { trocas: [t], militar: t.militar, lugar: lugar, semEditar: true,
      aoEscolher: function (x) { if (id in o.cancelar) o.cancelar[id] = x; } });
  }

  /* ---------- a caixa ---------- */

  function abrir(botao, c, bloco) {
    var o = { bloco: bloco }, Ls = RW.escalasPainelAdicionarListas, d = api().dados(), data = diaMes(api().iso());
    if (!d) return;
    o.titulo = bloco === 'guarnicao' ? M().guarnicaoDia(d.guarnicao || null, data) : bloco === 'troca' ? M().trocasDia(data) : M().adicionadosDia(data);
    o.semCampo = bloco !== 'dia';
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
    if (bloco === 'dia') {
      o.nomes = function () {
        return o.nomesDe(Ls.unidadesDia(o.lidos).map(function (u) { return { titulo: u.nome, itens: Ls.dia(o.lidos, u.id) }; }));
      };
    }
    /* as trocas: as caixinhas no lugar da lista; a troca escolhida no Cancelar a troca de cada uma vai ao rascunho das
       trocas quando a caixa fecha (o X e o Esc desistem) */
    if (bloco === 'troca') {
      o.cancelar = {};
      o.criarLista = function () { return listaDasTrocas(o); };
      o.aoTerminar = function (modo) {
        var escolhidas = o.cancelar;
        o.cancelar = {};
        if (modo === 'desistir' || modo === 'largar') return;
        Object.keys(escolhidas).forEach(function (id) { CT().por(escolhidas[id]); });
      };
    }
    CL().abrir(botao, c, 'neste-dia', o);
  }

  RW.escalasCelulaServicoLista = { abrir: abrir, temAlguem: temAlguem };
})();
