/* ============================================================
   OP. VERÃO — a lista de quem trabalha no dia (só admin)
   O Guarda-vidas e o Guarda-vidas civis do Quem trabalha no dia (o menu
   do título do quadro da Operação Verão do painel do dia e a caixa do
   clique no dia da página Op. Verão, op-verao-caixa.js) abrem, na caixa
   2, quem pode trabalhar no dia (a lista do banco, op_verao_candidatos,
   no Dia todo), com o visual do Editar em quais unidades fica (os
   mesmos moldes da caixa de marcar):
   - Guarda-vidas: os militares, em dois grupos (o título abre e fecha):
     Em Op. Verão neste dia (aberto) e Outros militares da companhia
     (fechado; aberto quando tem alguém no dia). Guarda-vidas civis: os
     civis, sem o título do grupo. Quem está no dia e não veio na lista
     (o afastado) entra no primeiro grupo, para poder sair.
   - depois do nome, mais apagado: de serviço, Oficial de Área no dia
     ou, nos outros militares, a unidade; o Oficial de Praia do dia fica
     apagado, sem marcar, com o Oficial de Praia no dia.
   - marcado é quem está no dia: marcar põe no Dia todo, sem posto (quem
     foi tirado e volta, como estava); desmarcar tira do dia (o selo Sai
     em quem estava). O turno extra do civil fica de fora: ele muda pelo
     Adicionar extra.
   - o horário do marcado abre embaixo, no bloco aberto, a lista de
     horários (a do Mudar o horário: os turnos dos Ajustes e o
     Personalizado com os dois campos), uma aberta por vez; o turno muda
     e fecha, os campos mudam a cada horário que vale. Quem está em mais
     de um posto mostra cada pedaço, com o horário travado e a dica de
     mudar pelo Mudar onde fica.
   Cada clique vai na hora ao rascunho (aoMudar: as linhas do dia) e a
   lista fica aberta; a caixa que a abriu faz dela um passo só. Na
   página, nos civis, o Adicionar guarda-vidas civil no fim (cadastrar).
   Não cria HTML (clona os moldes) nem escreve estilo.
   API: RosterWork.opVeraoQuemTrabalha.criar(o) -> { el, fechar() } ou null
     o = { cia, iso, s (o dia: os turnos dos Ajustes), civis (true: os guarda-vidas civis; senão, os militares),
           aoMudar(linhas), cadastrar() (o Adicionar guarda-vidas civil; sem ele, o botão não aparece) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var conta = 0;   // o id de cada lugar que abre embaixo de uma pessoa (o horário diz ao leitor de tela qual ele abre)

  function C() { return RW.opVeraoCelula; }
  function R() { return RW.opVeraoRascunho; }
  function K() { return RW.opVeraoCaixa; }
  function msg() { return RW.mensagens.opVerao; }
  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }

  /* as linhas de agora do dia (com o rascunho), copiadas */
  function linhas(a) { return R().copia(C().linhasDoDia(a.o.cia, a.o.iso)); }

  /* a linha do dia é da pessoa como guarda-vidas (sem a de Oficial de Praia e sem o turno extra) */
  function dela(l, p) { return !l.oficial && !l.extra && (p.civil ? l.civil_id === p.id : l.cpf === p.id); }
  function delas(dia, p) {
    return dia.filter(function (l) { return dela(l, p); }).sort(function (x, y) { return x.inicio < y.inicio ? -1 : 1; });
  }

  /* ---------- a lista ---------- */

  /* a frase no lugar da lista: o carregando e o sem ninguém */
  function frase(a, texto) {
    var f = RW.tpl('tpl-combo-militar-vazio');
    a.lista.textContent = '';
    if (!f) return;
    f.textContent = texto;
    a.lista.appendChild(f);
  }

  /* a leitura que falhou: o aviso com o Tentar de novo */
  function falhou(a) {
    var aviso = RW.falha && RW.falha.bloco(RW.mensagens.geral.falhaCarregar, function () { carregar(a); });
    if (!aviso) { frase(a, msg().falhaLista); return; }
    aviso.classList.add('falha-leitura--na-caixa');
    a.lista.textContent = '';
    a.lista.appendChild(aviso);
  }

  /* quem pode trabalhar no dia, no Dia todo (a última pedida vale) */
  function carregar(a) {
    var meu = ++a.pedido;
    frase(a, msg().carregando);
    K().candidatos({ cia: a.o.cia, iso: a.o.iso }, K().horarioPadrao(a.o.s), false).then(function (grupos) {
      if (meu !== a.pedido) return;
      if (!grupos) falhou(a);
      else montar(a, grupos);
    });
  }

  /* os grupos (dos militares, o Em Op. Verão neste dia e os Outros militares da companhia; dos civis, um só) com uma linha
     por pessoa */
  function montar(a, grupos) {
    var M = msg(), dia = linhas(a);
    var gs = (a.o.civis ? ['civis'] : ['em_op', 'outros']).map(function (id) {
      var g = grupos.filter(function (x) { return x.grupo === id; })[0];
      return { id: id, itens: ((g && g.itens) || []).slice(), pessoas: [] };
    });
    var veio = function (id) { return gs.some(function (g) { return g.itens.some(function (m) { return m.id === id; }); }); };
    dia.forEach(function (l) {
      var id = a.o.civis ? l.civil_id : l.cpf;
      if (l.oficial || l.extra || !id || veio(id)) return;
      gs[0].itens.push({ tipo: a.o.civis ? 'civil' : 'militar', id: id, grad: l.grad, nome: l.nome, nome_completo: l.nome_completo });
    });
    gs = gs.filter(function (g) { return g.itens.length; });
    a.pessoas = [];
    if (!gs.length) { frase(a, a.o.civis ? M.semCivil : M.semNinguem); return; }
    a.lista.textContent = '';
    var oficiais = dia.filter(function (l) { return l.oficial && l.cpf; }).map(function (l) { return l.cpf; });
    gs.forEach(function (g, i) {
      g.pessoas = g.itens.map(function (m) {
        var civil = m.tipo === 'civil';
        return { civil: civil, id: m.id, m: m, grupo: g.id, oficial: !civil && oficiais.indexOf(m.id) >= 0 };
      });
      var aberto = i === 0 || g.pessoas.some(function (p) { return delas(dia, p).length > 0; });
      var titulo = gs.length > 1 ? tituloDe(a, g, aberto) : null;
      if (titulo) a.lista.appendChild(titulo);
      g.pessoas.forEach(function (p) {
        var it = linhaDe(a, p, dia);
        if (!it) return;
        it.classList.toggle('oculto', !aberto);
        a.lista.appendChild(it);
        a.pessoas.push(p);
      });
    });
  }

  /* o título do grupo, com quantos tem, que abre e fecha as linhas dele */
  function tituloDe(a, g, aberto) {
    var t = RW.tpl('tpl-combo-militar-titulo');
    if (!t) return null;
    t.querySelector('.combo-militar-titulo-nome').textContent = msg().grupos[g.id] || '';
    t.querySelector('.combo-militar-titulo-conta').textContent = '(' + g.itens.length + ')';
    t.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    t.addEventListener('click', function () {
      var abrir = t.getAttribute('aria-expanded') !== 'true';
      t.setAttribute('aria-expanded', abrir ? 'true' : 'false');
      if (!abrir && g.pessoas.indexOf(a.aberta) >= 0) fecharHorario(a);
      g.pessoas.forEach(function (p) { if (p.el) p.el.classList.toggle('oculto', !abrir); });
    });
    return t;
  }

  /* uma pessoa: a caixa de marcar com o nome e o que ele é no dia, mais apagado, e o horário dele no dia */
  function linhaDe(a, p, dia) {
    var it = RW.tpl('tpl-op-verao-quem-trabalha-linha');
    if (!it) return null;
    var M = msg(), noDia = delas(dia, p).length > 0;
    p.pintarCaixa = RW.escalasPainelQuem.marcar(it.querySelector('.escala-funcoes-caixa'),
      [{ texto: nomeDe(p.m) + ' ', marcado: noDia, desligado: p.oficial && !noDia }], function (sim) { marcar(a, p, sim.length > 0); });
    var info = it.querySelector('.escala-remanejar-unidade-cidade');
    var texto = p.oficial ? M.info.oficial : p.m.oa ? M.info.oa : p.m.servico ? M.info.servico : p.grupo === 'outros' ? (p.m.unidade || '') : '';
    if (texto) { info.textContent = texto; it.querySelector('.escala-marcar-texto').appendChild(info); }
    else info.remove();
    p.hora = it.querySelector('.escala-funcoes-hora');
    p.abaixo = it.querySelector('.escala-funcoes-abaixo');
    p.abaixo.id = 'op-verao-quem-trabalha-abaixo-' + (++conta);
    p.hora.setAttribute('aria-controls', p.abaixo.id);
    /* o turno escolhido embaixo não é a escolha do menu em volta (no painel do dia, a caixa fica dentro do menu do
       título, que fecharia com ela): o clique para aqui e a lista continua aberta */
    p.abaixo.addEventListener('click', function (ev) { if (ev.target.closest('[role="menuitemradio"]')) ev.stopPropagation(); });
    p.hora.addEventListener('click', function () {
      var era = a.aberta;
      fecharHorario(a);
      if (era !== p) abrirHorario(a, p);
    });
    /* quem estava no dia quando a lista abriu: desmarcado, o selo Sai */
    it.classList.toggle('escala-funcoes-item--dele', delas(a.antes, p).length > 0);
    p.el = it;
    pintar(a, p, dia);
    return it;
  }

  /* a marca e o horário da pessoa pelas linhas de agora; em mais de um posto, o horário travado */
  function pintar(a, p, dia) {
    var M = msg(), L = RW.mensagens.geral.listaDia, dele = delas(dia, p), marcado = dele.length > 0, travado = dele.length > 1;
    p.pintarCaixa(marcado ? [0] : []);
    p.hora.textContent = '';
    dele.forEach(function (l) { var h = RW.escalasPainel.pecas.hora({ hi: l.inicio, hf: l.fim }); if (h) p.hora.appendChild(h); });
    p.hora.disabled = !marcado || travado;
    p.el.classList.toggle('escala-funcoes-item--travada', travado);
    if (travado) p.hora.setAttribute('data-dica', M.variosPostos);
    else if (marcado) p.hora.setAttribute('data-dica', L.horario);
    else p.hora.removeAttribute('data-dica');
    if (marcado && !travado) p.hora.setAttribute('aria-label', L.horarioDe(nomeDe(p.m)));
    else p.hora.removeAttribute('aria-label');
    if (a.aberta === p && p.hora.disabled) fecharHorario(a);
  }

  /* ---------- as escolhas ---------- */

  /* a mudança vai ao rascunho e a lista mostra como ficou */
  function mudar(a, novas) {
    a.o.aoMudar(novas);
    var dia = linhas(a);
    a.pessoas.forEach(function (p) { pintar(a, p, dia); });
  }

  /* marcar: no Dia todo, sem posto (quem foi tirado e volta, como estava); desmarcar: sai do dia */
  function marcar(a, p, sim) {
    var novas = linhas(a);
    if (!sim) { mudar(a, novas.filter(function (l) { return !dela(l, p); })); return; }
    var voltam = R().copia(C().gravadas(a.o.cia, a.o.iso)).filter(function (l) {
      return dela(l, p) && !novas.some(function (x) { return x.chave === l.chave; });
    });
    if (!voltam.length) {
      var h = K().horarioPadrao(a.o.s);
      voltam = [R().nova({ oficial: false, cpf: p.civil ? null : p.id, civil_id: p.civil ? p.id : null, grad: p.m.grad,
        nome: p.m.nome, nome_completo: p.m.nome_completo || null, inicio: h.inicio, fim: h.fim })];
    }
    mudar(a, novas.concat(voltam));
  }

  /* o horário dele: a lista de horários embaixo, no bloco aberto */
  function abrirHorario(a, p) {
    var l = delas(linhas(a), p)[0], el = RW.tpl('tpl-op-verao-lista');
    if (!l || !el) return;
    K().turnos(el, a.o.s, function (t) { fecharHorario(a); novoHorario(a, p, t.inicio, t.fim); }, function (inicio, fim) {
      novoHorario(a, p, inicio, fim);
    }, true, { inicio: l.inicio, fim: l.fim });
    p.abaixo.appendChild(el);
    p.abaixo.classList.remove('oculto');
    p.hora.setAttribute('aria-expanded', 'true');
    a.aberta = p;
  }
  function fecharHorario(a) {
    var p = a.aberta;
    a.aberta = null;
    if (!p) return;
    p.abaixo.textContent = '';
    p.abaixo.classList.add('oculto');
    p.hora.setAttribute('aria-expanded', 'false');
  }
  function novoHorario(a, p, inicio, fim) {
    var novas = linhas(a), dele = delas(novas, p);
    if (dele.length !== 1 || fim <= inicio) return;
    dele[0].inicio = inicio;
    dele[0].fim = fim;
    mudar(a, novas);
  }

  /* ---------- criar ---------- */

  function criar(o) {
    var el = RW.tpl('tpl-op-verao-quem-trabalha');
    if (!el || !o || !C() || !R() || !K()) return null;
    var a = { o: o, el: el, lista: el.querySelector('.escala-unidades-lista'), pessoas: [], aberta: null, pedido: 0 };
    a.antes = linhas(a);
    el.querySelector('.op-verao-quem-trabalha-titulo-militares').classList.toggle('oculto', !!o.civis);
    el.querySelector('.op-verao-quem-trabalha-titulo-civis').classList.toggle('oculto', !o.civis);
    if (o.cadastrar) {
      el.querySelector('.op-verao-quem-trabalha-fim').classList.remove('oculto');
      el.querySelector('.op-verao-cadastrar').addEventListener('click', function () { o.cadastrar(); });
    }
    carregar(a);
    return { el: el, fechar: function () { a.pedido++; fecharHorario(a); } };
  }

  RW.opVeraoQuemTrabalha = { criar: criar };
})();
