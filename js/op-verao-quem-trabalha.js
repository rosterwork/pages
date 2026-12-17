/* ============================================================
   OP. VERÃO — a lista de quem trabalha no dia (só admin)
   O Guarda-vidas, o Guarda-vidas civis e o Guarda-vidas civis extras do Quem trabalha no dia (o menu do título do
   quadro da Operação Verão do painel do dia e a caixa do clique no dia da página Op. Verão, op-verao-caixa.js) abrem,
   na caixa 2, quem pode trabalhar no dia (a lista do banco, op_verao_candidatos, no Dia todo), com o visual do Editar
   em quais unidades fica (os mesmos moldes da caixa de marcar):
   - Guarda-vidas: os militares, em dois grupos (o título abre e fecha):
     Em Op. Verão neste dia (aberto) e Outros militares da companhia
     (fechado; aberto quando tem alguém no dia). Guarda-vidas civis: os
     civis, sem o título do grupo. Quem está no dia e não veio na lista
     (o afastado) entra no primeiro grupo, para poder sair.
   - depois do nome, mais apagado: de serviço, Oficial de Área no dia
     ou, nos outros militares, a unidade; o Oficial de Praia do dia fica
     apagado, sem marcar, com o Oficial de Praia no dia.
   - marcado é quem está no dia. No Guarda-vidas e no Guarda-vidas civis, o quadradinho põe no Dia todo, sem posto
     (quem foi tirado e volta, como estava), e tira do dia (o selo Sai em quem estava); o nome, com o horário dele no dia
     (os pedaços juntos, como o Horário do dia), abre embaixo, no bloco aberto, o Mudar o horário e onde fica dele
     (op-verao-onde-fica.js, o mesmo da caixa do nome; o de quem não está no dia põe no dia antes), um aberto por vez, e
     o clique de novo fecha. O turno extra do civil fica de fora: ele muda pelo Guarda-vidas civis extras. Outra escolha
     na lista fecha o bloco aberto antes (o que ele fez fica, também dois postos no mesmo horário, com o amarelo). Em
     dois postos no mesmo horário, o nome em amarelo, com os postos e as horas na dica (a conta da célula).
   - Guarda-vidas civis extras: os civis, com os turnos extras (pagos à parte); o dia normal deles fica de fora. A caixa
     de marcar com o nome põe e tira; marcado é quem está de extra no dia: marcar põe no primeiro horário livre dele (o
     Dia todo ou, se ele já trabalha num turno, o outro), no posto da regra dos Ajustes (op-verao-extras.js); quem já
     trabalha o dia todo fica apagado, com o "já no dia o dia todo". O horário do marcado abre embaixo, no bloco aberto,
     a lista de horários (a do Mudar o horário: os turnos dos Ajustes e o Personalizado com os dois campos), uma aberta
     por vez; o turno muda e fecha, os campos mudam a cada horário que vale. O turno que cruza com o dia normal dele fica
     apagado, com a dica, e o horário mudado escolhe o posto de novo pela regra. Quem está em mais de um posto mostra
     cada pedaço, com o horário travado e a dica de mudar pelo Mudar o horário e onde fica.
   - Oficial de Praia (o Editar o Oficial de Praia e o Adicionar Oficial de Praia do título do dia, op-verao-caixa.js): os
     oficiais e o Sub.Ten. da companhia (a lista do banco com o oficial), do mais antigo ao mais moderno, sem o título do
     grupo; marcado é quem é Oficial de Praia no dia. O quadradinho põe no primeiro horário livre dele (o Dia todo ou, se
     ele já está no dia como guarda-vidas num turno, o outro; quem foi tirado e volta, como estava) e tira do dia (o selo
     Sai em quem estava); quem já está no dia o dia todo fica apagado, com o "já no dia o dia todo". O nome, com o
     horário, abre embaixo, no bloco aberto, a lista de horários (sem o reloginho: um horário só), com o turno que cruza
     com o dia dele como guarda-vidas apagado; o de quem não está no dia põe no dia antes.
   Cada clique vai na hora ao rascunho (aoMudar: as linhas do dia) e a
   lista fica aberta; a caixa que a abriu faz dela um passo só. Na
   página, nos civis, o Adicionar novo guarda-vidas civil no fim (cadastrar).
   Não cria HTML (clona os moldes) nem escreve estilo.
   API: RosterWork.opVeraoQuemTrabalha.criar(o) -> { el, fechar(), esc() } ou null (o esc, do Mudar o horário e onde fica
     aberto: o Esc fecha só a lista de horários dele)
     o = { cia, iso, s (o dia: os turnos e os postos dos Ajustes), civis (true: os guarda-vidas civis; senão, os
           militares), extras (true, com civis: os turnos extras dos civis), oficial (true: o Oficial de Praia),
           aoMudar(linhas), travar(sim) (o Salvar espera), cadastrar() (o Adicionar novo guarda-vidas civil; sem ele, o
           botão não aparece) }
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

  /* a linha do dia é da pessoa nesta lista: na do Oficial de Praia, só a de Oficial; nas outras, como guarda-vidas (na
     lista do extra, só os turnos extras, e nas outras, sem eles) */
  function dela(a, l, p) {
    if (a.o.oficial) return !!l.oficial && l.cpf === p.id;
    return !l.oficial && !!l.extra === !!a.o.extras && (p.civil ? l.civil_id === p.id : l.cpf === p.id);
  }
  function delas(a, dia, p) {
    return dia.filter(function (l) { return dela(a, l, p); }).sort(function (x, y) { return x.inicio < y.inicio ? -1 : 1; });
  }

  /* na lista do extra e na do Oficial de Praia: as outras linhas dele no dia (no extra, o dia normal do civil; no Oficial,
     o dia dele como guarda-vidas), se um horário cruza com elas e o primeiro horário livre (o Dia todo e depois os turnos
     dos Ajustes; null: ele já trabalha o dia todo) */
  function hora(t) { return String(t || '').slice(0, 5); }
  /* os minutos no relógio do dia (a Operação Verão: de 00h a 23h) e o dia dele: os pedaços das linhas, juntos */
  function emMin(t) { var x = hora(t || '00:00').split(':'); return parseInt(x[0], 10) * 60 + parseInt(x[1] || '0', 10); }
  function hhmm(m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); }
  function diaDe(ls) {
    return RW.horario.uniao(ls.map(function (l) { return [emMin(l.inicio), emMin(l.fim)]; })).map(function (f) {
      return { hi: hhmm(f[0]), hf: hhmm(f[1]) };
    });
  }
  function comOutras(a) { return !!(a.o.extras || a.o.oficial); }
  function outras(a, dia, p) {
    return dia.filter(function (l) {
      return a.o.oficial ? !l.oficial && l.cpf === p.id : !l.oficial && !l.extra && l.civil_id === p.id;
    });
  }
  function cruza(ls, inicio, fim) {
    return ls.some(function (l) { return hora(l.inicio) < hora(fim) && hora(inicio) < hora(l.fim); });
  }
  function livre(a, dia, p) {
    var n = outras(a, dia, p);
    return [K().horarioPadrao(a.o.s)].concat(a.o.s.turnos || []).filter(function (h) { return !cruza(n, h.inicio, h.fim); })[0] || null;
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
    K().candidatos({ cia: a.o.cia, iso: a.o.iso }, K().horarioPadrao(a.o.s), !!a.o.oficial).then(function (grupos) {
      if (meu !== a.pedido) return;
      if (!grupos) falhou(a);
      else montar(a, grupos);
    });
  }

  /* os grupos (dos militares, o Em Op. Verão neste dia e os Outros militares da companhia; dos civis e do Oficial de
     Praia, um só) com uma linha por pessoa */
  function montar(a, grupos) {
    var M = msg(), dia = linhas(a);
    var gs = (a.o.oficial ? ['oficiais'] : a.o.civis ? ['civis'] : ['em_op', 'outros']).map(function (id) {
      var g = grupos.filter(function (x) { return x.grupo === id; })[0];
      return { id: id, itens: ((g && g.itens) || []).slice(), pessoas: [] };
    });
    var veio = function (id) { return gs.some(function (g) { return g.itens.some(function (m) { return m.id === id; }); }); };
    dia.forEach(function (l) {
      var id = a.o.civis ? l.civil_id : l.cpf;
      if ((a.o.oficial ? !l.oficial : l.oficial || !!l.extra !== !!a.o.extras) || !id || veio(id)) return;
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
        return { civil: civil, id: m.id, m: m, grupo: g.id, oficial: !a.o.oficial && !civil && oficiais.indexOf(m.id) >= 0 };
      });
      var aberto = i === 0 || g.pessoas.some(function (p) { return delas(a, dia, p).length > 0; });
      var titulo = gs.length > 1 ? tituloDe(a, g, aberto) : null;
      if (titulo) a.lista.appendChild(titulo);
      g.pessoas.forEach(function (p) {
        var it = a.o.extras ? linhaDe(a, p, dia) : pessoaDe(a, p, dia);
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
      if (!abrir && g.pessoas.indexOf(a.aberta) >= 0) fecharEmbaixo(a);
      t.setAttribute('aria-expanded', abrir ? 'true' : 'false');
      g.pessoas.forEach(function (p) { if (p.el) p.el.classList.toggle('oculto', !abrir); });
    });
    return t;
  }

  /* o que ele é no dia, mais apagado, depois do nome (no extra e no Oficial de Praia, quem já trabalha o dia todo); sem
     nada, a peça sai */
  function sobre(p, info, onde, semLivre) {
    var I = msg().info;
    var texto = semLivre ? I.diaTodo : p.oficial ? I.oficial : p.m.oa ? I.oa : p.m.servico ? I.servico
      : p.grupo === 'outros' ? (p.m.unidade || '') : '';
    if (texto) { info.textContent = texto; onde.appendChild(info); }
    else info.remove();
  }
  function dica(el, texto) {
    if (texto) el.setAttribute('data-dica', texto);
    else el.removeAttribute('data-dica');
  }

  /* uma pessoa no Guarda-vidas, no Guarda-vidas civis e no Oficial de Praia: o quadradinho põe e tira; o nome, com o que
     ele é no dia e o horário dele, abre embaixo o Mudar o horário e onde fica (no Oficial de Praia, a lista de horários) */
  function pessoaDe(a, p, dia) {
    var it = RW.tpl('tpl-op-verao-quem-trabalha-pessoa');
    if (!it) return null;
    var texto = it.querySelector('.op-verao-quem-trabalha-texto');
    texto.textContent = nomeDe(p.m) + ' ';
    sobre(p, it.querySelector('.escala-remanejar-unidade-cidade'), texto, !!a.o.oficial && !delas(a, dia, p).length && !livre(a, dia, p));
    p.caixa = it.querySelector('.op-verao-quem-trabalha-marcar');
    p.caixa.setAttribute('aria-label', msg().noDia(nomeDe(p.m)));
    p.abre = it.querySelector('.op-verao-quem-trabalha-nome');
    p.hora = it.querySelector('.op-verao-quem-trabalha-hora');
    p.abaixo = it.querySelector('.escala-funcoes-abaixo');
    p.abaixo.id = 'op-verao-quem-trabalha-abaixo-' + (++conta);
    p.abre.setAttribute('aria-controls', p.abaixo.id);
    p.caixa.addEventListener('click', function () { marcarPelaCaixa(a, p); });
    p.abre.addEventListener('click', function () { abrirOnde(a, p); });
    /* quem estava no dia quando a lista abriu: desmarcado, o selo Sai */
    it.classList.toggle('escala-funcoes-item--dele', delas(a, a.antes, p).length > 0);
    p.el = it;
    pintar(a, p, dia);
    return it;
  }

  /* uma pessoa no Guarda-vidas civis extras: a caixa de marcar com o nome e o que ele é no dia, mais apagado (quem já
     trabalha o dia todo fica apagado), e o horário dele no dia, que abre embaixo a lista de horários */
  function linhaDe(a, p, dia) {
    var it = RW.tpl('tpl-op-verao-quem-trabalha-linha');
    if (!it) return null;
    var noDia = delas(a, dia, p).length > 0, semLivre = !noDia && !livre(a, dia, p);
    p.pintarCaixa = RW.escalasPainelQuem.marcar(it.querySelector('.escala-funcoes-caixa'),
      [{ texto: nomeDe(p.m) + ' ', marcado: noDia, desligado: (p.oficial && !noDia) || semLivre }], function (sim) { marcar(a, p, sim.length > 0); });
    sobre(p, it.querySelector('.escala-remanejar-unidade-cidade'), it.querySelector('.escala-marcar-texto'), semLivre);
    p.hora = p.abre = it.querySelector('.escala-funcoes-hora');
    p.abaixo = it.querySelector('.escala-funcoes-abaixo');
    p.abaixo.id = 'op-verao-quem-trabalha-abaixo-' + (++conta);
    p.hora.setAttribute('aria-controls', p.abaixo.id);
    /* o turno escolhido embaixo não é a escolha do menu em volta (no painel do dia, a caixa fica dentro do menu do
       título, que fecharia com ela): o clique para aqui e a lista continua aberta */
    p.abaixo.addEventListener('click', function (ev) { if (ev.target.closest('[role="menuitemradio"]')) ev.stopPropagation(); });
    p.hora.addEventListener('click', function () {
      var era = a.aberta;
      fecharEmbaixo(a);
      if (era !== p) abrirHorario(a, p);
    });
    /* quem estava no dia quando a lista abriu: desmarcado, o selo Sai */
    it.classList.toggle('escala-funcoes-item--dele', delas(a, a.antes, p).length > 0);
    p.el = it;
    pintar(a, p, dia);
    return it;
  }

  /* a marca e o horário da pessoa pelas linhas de agora */
  function pintar(a, p, dia) {
    if (a.o.extras) pintarLinha(a, p, dia);
    else pintarPessoa(a, p, dia);
  }
  /* no Guarda-vidas, no Guarda-vidas civis e no Oficial de Praia: o dia dele (os pedaços juntos) e as dicas do que o
     clique faz; fora do dia, apagado o Oficial de Praia do dia (nas listas dos guarda-vidas) e quem já trabalha o dia todo
     (na do Oficial); em dois postos no mesmo horário, o nome em amarelo e, na dica, as frases antes da ação (a conta da
     célula, emVariosPostos) */
  function pintarPessoa(a, p, dia) {
    var M = msg(), L = RW.mensagens.geral.listaDia, dele = delas(a, dia, p), marcado = dele.length > 0, nome = nomeDe(p.m);
    var desligado = !marcado && (p.oficial || (!!a.o.oficial && !livre(a, dia, p)));
    var acao = desligado ? '' : a.o.oficial ? (marcado ? L.horarioDe(nome) : M.porEHorario(nome))
      : marcado ? M.ondeFicaDe(nome) : M.porEOndeFica(nome);
    var varios = marcado && !a.o.oficial ? C().frasesVarios(C().emVariosPostos(dia, dele[0], a.o.s)) : [];
    var textos = varios.concat(acao ? [acao] : []);
    p.caixa.setAttribute('aria-checked', marcado ? 'true' : 'false');
    p.caixa.querySelector('.caixa-selecao').classList.toggle('caixa-selecao--marcada', marcado);
    p.caixa.disabled = p.abre.disabled = desligado;
    p.abre.classList.toggle('op-verao-quem-trabalha-nome--varios', varios.length > 0);
    dica(p.caixa, desligado ? '' : marcado ? M.tirarDoDia : M.porNoDia);
    dica(p.abre, textos.join('\n'));
    if (textos.length) p.abre.setAttribute('aria-label', textos.join(' '));
    else p.abre.removeAttribute('aria-label');
    p.hora.textContent = '';
    diaDe(dele).forEach(function (h) { var x = RW.escalasPainel.pecas.hora(h); if (x) p.hora.appendChild(x); });
  }
  /* no extra: em mais de um posto, o horário travado */
  function pintarLinha(a, p, dia) {
    var M = msg(), L = RW.mensagens.geral.listaDia, dele = delas(a, dia, p), marcado = dele.length > 0, travado = dele.length > 1;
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
    if (a.aberta === p && p.hora.disabled) fecharEmbaixo(a);
  }

  /* ---------- as escolhas ---------- */

  /* a mudança vai ao rascunho e a lista mostra como ficou */
  function mudar(a, novas) {
    a.o.aoMudar(novas);
    var dia = linhas(a);
    a.pessoas.forEach(function (p) { pintar(a, p, dia); });
  }

  /* marcar: no Dia todo, sem posto (quem foi tirado e volta, como estava); no extra, no primeiro horário livre dele, no
     posto da regra; no Oficial de Praia, no primeiro horário livre dele; desmarcar: sai do dia (no extra, só o turno
     extra; no Oficial, só a linha de Oficial) */
  function marcar(a, p, sim) {
    var novas = linhas(a);
    if (!sim) { mudar(a, novas.filter(function (l) { return !dela(a, l, p); })); return; }
    var voltam = R().copia(C().gravadas(a.o.cia, a.o.iso)).filter(function (l) {
      return dela(a, l, p) && !novas.some(function (x) { return x.chave === l.chave; })
        && !(comOutras(a) && cruza(outras(a, novas, p), l.inicio, l.fim));
    });
    if (!voltam.length) {
      var h = comOutras(a) ? livre(a, novas, p) : K().horarioPadrao(a.o.s);
      if (!h) { pintar(a, p, novas); return; }
      var nova = R().nova({ oficial: !!a.o.oficial, cpf: p.civil ? null : p.id, civil_id: p.civil ? p.id : null, grad: p.m.grad,
        nome: p.m.nome, nome_completo: p.m.nome_completo || null, inicio: h.inicio, fim: h.fim });
      if (a.o.extras) RW.opVeraoExtras.noPosto(a.o.s, novas, nova);
      voltam = [nova];
    }
    mudar(a, novas.concat(voltam));
  }

  /* o quadradinho (o Guarda-vidas, o Guarda-vidas civis e o Oficial de Praia): põe ou tira. O bloco aberto fecha antes (o
     dele mesmo também) */
  function marcarPelaCaixa(a, p) {
    var sim = p.caixa.getAttribute('aria-checked') !== 'true';
    fecharEmbaixo(a);
    marcar(a, p, sim);
  }

  /* o nome: embaixo, no bloco aberto, o Mudar o horário e onde fica dele (sem os turnos extras, que mudam pelo Guarda-vidas
     civis extras; no Oficial de Praia, que não tem posto, a lista de horários); quem não está no dia entra antes; o clique
     de novo fecha */
  function abrirOnde(a, p) {
    var era = a.aberta;
    fecharEmbaixo(a);
    if (era === p) return;
    if (!delas(a, linhas(a), p).length) marcar(a, p, true);
    if (a.o.oficial) { abrirHorario(a, p); return; }
    var dia = linhas(a), l = delas(a, dia, p)[0];
    if (!l || !RW.opVeraoOndeFica) return;
    p.onde = RW.opVeraoOndeFica.criar({ cia: a.o.cia, iso: a.o.iso, linhas: dia, chave: l.chave, s: a.o.s, semExtra: true,
      naLista: true, aoMudar: function (novas) { mudar(a, novas); }, travar: function (sim) { if (a.o.travar) a.o.travar(sim); } });
    if (!p.onde) return;
    p.abaixo.appendChild(p.onde.el);
    p.abaixo.classList.remove('oculto');
    p.abre.setAttribute('aria-expanded', 'true');
    a.aberta = p;
  }

  /* o horário dele no extra e no Oficial de Praia: a lista de horários embaixo, no bloco aberto (o turno que cruza com as
     outras linhas dele apagado, com a dica) */
  function abrirHorario(a, p) {
    var dia = linhas(a), l = delas(a, dia, p)[0], n = outras(a, dia, p);
    var el = l ? RW.listaHorarios.criar({ turnos: a.o.s.turnos, atual: { inicio: l.inicio, fim: l.fim },
      aoTurno: function (t) { fecharEmbaixo(a); novoHorario(a, p, t.inicio, t.fim); },
      aoPersonalizado: function (inicio, fim) { novoHorario(a, p, inicio, fim); },
      apagado: function (t) { return cruza(n, t.inicio, t.fim) ? msg().jaNoHorario : ''; } }) : null;
    if (!el) return;
    /* no Oficial de Praia (o molde da pessoa), o turno escolhido não é a escolha do menu em volta (no painel do dia, a
       caixa fica dentro do menu do título, que fecharia com ela): o clique para aqui, como no extra */
    if (a.o.oficial) el.addEventListener('click', function (ev) { if (ev.target.closest('[role="menuitemradio"]')) ev.stopPropagation(); });
    p.abaixo.appendChild(el);
    p.abaixo.classList.remove('oculto');
    p.abre.setAttribute('aria-expanded', 'true');
    a.aberta = p;
  }

  /* o que está aberto embaixo de uma pessoa fecha (do Mudar o horário e onde fica, o rascunho já tem a última escolha que
     valia, e o Salvar volta) */
  function fecharEmbaixo(a) {
    var p = a.aberta;
    a.aberta = null;
    if (!p) return;
    if (p.onde) {
      p.onde.fechar();
      p.onde = null;
      if (a.o.travar) a.o.travar(false);
    }
    p.abaixo.textContent = '';
    p.abaixo.classList.add('oculto');
    p.abre.setAttribute('aria-expanded', 'false');
  }
  function doAberto(a) { return a.aberta && a.aberta.onde; }
  /* o horário novo vale com o fim depois do início e, no extra e no Oficial de Praia, sem cruzar com as outras linhas dele
     (no extra, o posto de novo pela regra) */
  function novoHorario(a, p, inicio, fim) {
    var novas = linhas(a), dele = delas(a, novas, p);
    if (dele.length !== 1 || fim <= inicio || (comOutras(a) && cruza(outras(a, novas, p), inicio, fim))) return;
    dele[0].inicio = inicio;
    dele[0].fim = fim;
    if (a.o.extras) RW.opVeraoExtras.noPosto(a.o.s, novas, dele[0]);
    mudar(a, novas);
  }

  /* ---------- criar ---------- */

  function criar(o) {
    var el = RW.tpl('tpl-op-verao-quem-trabalha');
    if (!el || !o || !C() || !R() || !K()) return null;
    var a = { o: o, el: el, lista: el.querySelector('.escala-unidades-lista'), pessoas: [], aberta: null, pedido: 0 };
    a.antes = linhas(a);
    el.querySelector('.op-verao-quem-trabalha-titulo-militares').classList.toggle('oculto', !!o.civis || !!o.oficial);
    el.querySelector('.op-verao-quem-trabalha-titulo-oficial').classList.toggle('oculto', !o.oficial);
    el.querySelector('.op-verao-quem-trabalha-titulo-civis').classList.toggle('oculto', !o.civis || !!o.extras);
    el.querySelector('.op-verao-quem-trabalha-titulo-extras').classList.toggle('oculto', !o.extras);
    if (o.cadastrar) {
      el.querySelector('.op-verao-quem-trabalha-fim').classList.remove('oculto');
      el.querySelector('.op-verao-cadastrar').addEventListener('click', function () { o.cadastrar(); });
    }
    carregar(a);
    return {
      el: el,
      fechar: function () { a.pedido++; fecharEmbaixo(a); },
      esc: function () { var o = doAberto(a); return !!o && o.esc(); }
    };
  }

  RW.opVeraoQuemTrabalha = { criar: criar };
})();
