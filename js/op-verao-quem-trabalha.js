/* ============================================================
   OP. VERÃO — a lista de quem trabalha no dia (só admin)
   O Oficial de Praia, o Guarda-vidas, o Guarda-vidas civis e o Guarda-vidas civis extras do Quem trabalha no dia (o
   menu do título do quadro da Operação Verão do painel do dia e a caixa do clique no dia da página Op. Verão,
   op-verao-caixa.js) abrem,
   na caixa 2, quem pode trabalhar no dia (a lista do banco, op_verao_candidatos, no Dia todo), com o visual do Editar
   em quais unidades fica (a linha com horário, #tpl-escala-funcoes-linha, sem o cadeado):
   - Guarda-vidas: os militares, em dois grupos (o título abre e fecha):
     Em Op. Verão neste dia (aberto) e Outros militares da companhia
     (fechado; aberto quando tem alguém no dia). Guarda-vidas civis: os
     civis, sem o título do grupo. Quem está no dia e não veio na lista
     (o afastado) entra no primeiro grupo, para poder sair.
   - depois do nome, mais apagado: de serviço, Oficial de Área no dia
     ou, nos outros militares, a unidade; o Oficial de Praia do dia fica
     apagado, sem marcar, com o Oficial de Praia no dia.
   - marcado é quem está no dia. Só o quadradinho põe e tira; o nome, com o horário dele no dia, é um botão só, que abre
     embaixo, no bloco aberto, o horário dele, um aberto por vez; o clique de novo e o clique em outro lugar da caixa
     fecham (blocoAberto, geral-caixa-flutuante.js). Abrir o de quem não está no
     dia não o põe: ele entra quando o horário ou o posto é escolhido, e o quadradinho marca na hora.
   - No Guarda-vidas e no Guarda-vidas civis, o quadradinho põe no Dia todo, sem posto (quem foi tirado e volta, como
     estava), e tira do dia (o selo Sai em quem estava); o nome, com os pedaços do dia juntos, como o Horário do dia,
     abre o Mudar o horário e onde fica dele (op-verao-onde-fica.js, o mesmo da caixa do nome). O turno extra do civil
     fica de fora: ele muda pelo Guarda-vidas civis extras. Outra escolha
     na lista fecha o bloco aberto antes (o que ele fez fica, também dois postos no mesmo horário, com o amarelo). Em
     dois postos no mesmo horário, o nome em amarelo, com os postos e as horas na dica (a conta da célula).
   - Guarda-vidas civis extras: os civis, com os turnos extras (pagos à parte); o dia normal deles fica de fora. Marcado
     é quem está de extra no dia: o quadradinho põe no primeiro horário livre dele (o
     Dia todo ou, se ele já trabalha num turno, o outro), no posto da regra dos Ajustes (op-verao-extras.js); quem já
     trabalha o dia todo fica apagado, com o "já no dia o dia todo". O nome abre
     a lista de horários (a do Mudar o horário: os turnos dos Ajustes e o Personalizado com os dois campos);
     o turno muda e fecha, os campos mudam a cada horário que vale. O turno que cruza com o dia normal dele fica
     apagado, com a dica, e o horário mudado escolhe o posto de novo pela regra. Quem está em mais de um posto mostra
     cada pedaço, com o nome travado e a dica de mudar pelo Mudar o horário e onde fica.
   - Oficial de Praia (também o Editar o Oficial de Praia e o Adicionar Oficial de Praia do título do dia, op-verao-caixa.js): os
     oficiais e o Sub.Ten. da companhia (a lista do banco com o oficial), do mais antigo ao mais moderno, sem o título do
     grupo; marcado é quem é Oficial de Praia no dia. O quadradinho põe no primeiro horário livre dele (o Dia todo ou, se
     ele já está no dia como guarda-vidas num turno, o outro; quem foi tirado e volta, como estava) e tira do dia (o selo
     Sai em quem estava); quem já está no dia o dia todo fica apagado, com o "já no dia o dia todo". O nome abre a lista
     de horários (sem o reloginho: um horário só), com o turno que cruza com o dia dele como guarda-vidas apagado.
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
        var it = pessoaDe(a, p, dia);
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
      g.pessoas.forEach(function (p) { if (p.pecas) p.pecas.el.classList.toggle('oculto', !abrir); });
    });
    return t;
  }

  /* o que ele é no dia, mais apagado, depois do nome (no extra e no Oficial de Praia, quem já trabalha o dia todo) */
  function sobre(p, semLivre) {
    var I = msg().info;
    return semLivre ? I.diaTodo : p.oficial ? I.oficial : p.m.oa ? I.oa : p.m.servico ? I.servico
      : p.grupo === 'outros' ? (p.m.unidade || '') : '';
  }

  /* uma pessoa da lista: o quadradinho põe e tira; o nome, com o que ela é no dia e o horário dela, abre embaixo o Mudar o
     horário e onde fica (no extra e no Oficial de Praia, a lista de horários) */
  function pessoaDe(a, p, dia) {
    var semLivre = comOutras(a) && !delas(a, dia, p).length && !livre(a, dia, p);
    p.pecas = RW.escalasPainelQuem.linhaComHorario({ texto: nomeDe(p.m), detalhe: sobre(p, semLivre), rotulo: msg().noDia(nomeDe(p.m)),
      abreEmbaixo: true, aoMarcar: function (sim) { fecharEmbaixo(a); marcar(a, p, sim); }, aoAbrir: function () { abrir(a, p); } });
    if (!p.pecas) return null;
    p.pecas.el.classList.add('op-verao-quem-trabalha-pessoa');
    /* quem estava no dia quando a lista abriu: desmarcado, o selo Sai */
    p.pecas.el.classList.toggle('escala-funcoes-item--dele', delas(a, a.antes, p).length > 0);
    pintar(a, p, dia);
    return p.pecas.el;
  }

  /* a marca, o horário (os pedaços do dia juntos; no extra, cada turno) e as dicas do que o clique faz, pelas linhas de
     agora; fora do dia, apagado o Oficial de Praia do dia (nas listas dos guarda-vidas) e quem já trabalha o dia todo (no
     extra e no Oficial); no extra em mais de um posto, o nome travado; em dois postos no mesmo horário, o nome em amarelo
     e, na dica, as frases antes da ação (a conta da célula, emVariosPostos) */
  function pintar(a, p, dia) {
    var M = msg(), L = RW.mensagens.geral.listaDia, dele = delas(a, dia, p), marcado = dele.length > 0, nome = nomeDe(p.m);
    var desligado = !marcado && (p.oficial || (comOutras(a) && !livre(a, dia, p))), travado = !!a.o.extras && dele.length > 1;
    var acao = desligado ? '' : travado ? M.variosPostos : comOutras(a) ? (marcado ? L.horarioDe(nome) : L.escolherHorarioDe(nome))
      : marcado ? M.ondeFicaDe(nome) : M.escolherOndeFicaDe(nome);
    var varios = marcado && !comOutras(a) ? C().frasesVarios(C().emVariosPostos(dia, dele[0], a.o.s)) : [];
    var textos = varios.concat(acao ? [acao] : []), x = p.pecas;
    x.pintar({ marcado: marcado, travado: desligado, parado: travado, dica: textos.join('\n'), fala: textos.join(' '),
      dicaDaCaixa: marcado ? M.tirarDoDia : M.porNoDia });
    x.nome.classList.toggle('op-verao-quem-trabalha-nome--varios', varios.length > 0);
    x.el.classList.toggle('escala-funcoes-item--travada', travado);
    x.horas.textContent = '';
    (a.o.extras ? dele.map(function (l) { return { hi: l.inicio, hf: l.fim }; }) : diaDe(dele)).forEach(function (h) {
      var t = RW.escalasPainel.pecas.hora(h);
      if (t) x.horas.appendChild(t);
    });
    if (a.aberta === p && x.nome.disabled) fecharEmbaixo(a);
  }

  /* ---------- as escolhas ---------- */

  /* a mudança vai ao rascunho e a lista mostra como ficou */
  function mudar(a, novas) {
    a.o.aoMudar(novas);
    var dia = linhas(a);
    a.pessoas.forEach(function (p) { pintar(a, p, dia); });
  }

  /* as linhas com que a pessoa entra no dia (dia: as de agora): no Dia todo, sem posto (quem foi tirado e volta, como
     estava); no extra, no primeiro horário livre dela, no posto da regra; no Oficial de Praia, no primeiro horário livre
     dela. Sem horário livre, nenhuma */
  function entrada(a, p, dia) {
    var voltam = R().copia(C().gravadas(a.o.cia, a.o.iso)).filter(function (l) {
      return dela(a, l, p) && !dia.some(function (x) { return x.chave === l.chave; })
        && !(comOutras(a) && cruza(outras(a, dia, p), l.inicio, l.fim));
    });
    if (voltam.length) return voltam;
    var h = comOutras(a) ? livre(a, dia, p) : K().horarioPadrao(a.o.s);
    if (!h) return [];
    var nova = R().nova({ oficial: !!a.o.oficial, cpf: p.civil ? null : p.id, civil_id: p.civil ? p.id : null, grad: p.m.grad,
      nome: p.m.nome, nome_completo: p.m.nome_completo || null, inicio: h.inicio, fim: h.fim });
    if (a.o.extras) RW.opVeraoExtras.noPosto(a.o.s, dia, nova);
    return [nova];
  }

  /* o quadradinho: marcar põe no dia; desmarcar tira (no extra, só o turno extra; no Oficial, só a linha de Oficial) */
  function marcar(a, p, sim) {
    var dia = linhas(a), novas = sim ? entrada(a, p, dia) : [];
    if (sim && !novas.length) { pintar(a, p, dia); return; }
    mudar(a, sim ? dia.concat(novas) : dia.filter(function (l) { return !dela(a, l, p); }));
  }

  /* o nome: embaixo, no bloco aberto, o Mudar o horário e onde fica (sem os turnos extras, que mudam pelo Guarda-vidas
     civis extras) ou, no extra e no Oficial de Praia, a lista de horários; o clique de novo fecha */
  function abrir(a, p) {
    var era = a.aberta;
    fecharEmbaixo(a);
    if (era === p) return;
    var el = comOutras(a) ? horariosDe(a, p) : ondeDe(a, p);
    if (!el) return;
    p.pecas.abaixo.appendChild(el);
    p.pecas.abaixo.classList.remove('oculto');
    p.pecas.nome.setAttribute('aria-expanded', 'true');
    a.aberta = p;
    a.desligar = RW.caixaFlutuante.blocoAberto(p.pecas.el, function () { fecharEmbaixo(a); });
  }

  /* o Mudar o horário e onde fica dele; quem não está no dia vai com as linhas com que entraria, sem nada escolhido */
  function ondeDe(a, p) {
    var dia = linhas(a), dele = delas(a, dia, p), fora = !dele.length;
    if (fora) { dele = entrada(a, p, dia); dia = dia.concat(dele); }
    if (!dele.length || !RW.opVeraoOndeFica) return null;
    p.onde = RW.opVeraoOndeFica.criar({ cia: a.o.cia, iso: a.o.iso, linhas: dia, chave: dele[0].chave, s: a.o.s, semExtra: true,
      naLista: true, foraDoDia: fora, aoMudar: function (novas) { mudar(a, novas); },
      travar: function (sim) { if (a.o.travar) a.o.travar(sim); } });
    return p.onde && p.onde.el;
  }

  /* a lista de horários do extra e do Oficial de Praia (o turno que cruza com as outras linhas dele apagado, com a dica);
     quem não está no dia, sem nada escolhido, com o primeiro horário livre dele nos campos */
  function horariosDe(a, p) {
    var dia = linhas(a), l = delas(a, dia, p)[0], n = outras(a, dia, p), h = l || livre(a, dia, p);
    return h ? RW.listaHorarios.criar({ turnos: a.o.s.turnos, atual: { inicio: h.inicio, fim: h.fim }, semEscolha: !l,
      aoTurno: function (t) { fecharEmbaixo(a); novoHorario(a, p, t.inicio, t.fim); },
      aoPersonalizado: function (inicio, fim) { novoHorario(a, p, inicio, fim); },
      apagado: function (t) { return cruza(n, t.inicio, t.fim) ? msg().jaNoHorario : ''; } }) : null;
  }

  /* o que está aberto embaixo de uma pessoa fecha (do Mudar o horário e onde fica, o rascunho já tem a última escolha que
     valia, e o Salvar volta) */
  function fecharEmbaixo(a) {
    var p = a.aberta;
    a.aberta = null;
    if (!p) return;
    a.desligar();
    if (p.onde) {
      p.onde.fechar();
      p.onde = null;
      if (a.o.travar) a.o.travar(false);
    }
    p.pecas.abaixo.textContent = '';
    p.pecas.abaixo.classList.add('oculto');
    p.pecas.nome.setAttribute('aria-expanded', 'false');
  }
  function doAberto(a) { return a.aberta && a.aberta.onde; }
  /* o horário novo do extra e do Oficial de Praia vale com o fim depois do início e sem cruzar com as outras linhas dele
     (no extra, o posto de novo pela regra); quem não está no dia entra com ele */
  function novoHorario(a, p, inicio, fim) {
    var novas = linhas(a), dele = delas(a, novas, p);
    if (dele.length > 1 || fim <= inicio || cruza(outras(a, novas, p), inicio, fim)) return;
    if (!dele.length) {
      dele = entrada(a, p, novas).slice(0, 1);
      if (!dele.length) return;
      novas = novas.concat(dele);
    }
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
