/* ============================================================
   OP. VERÃO — as caixas do clique na grade
   Na página Op. Verão, o clique na célula e no título do dia nunca
   abre o painel do dia (a Escala, escalas-painel.js, pergunta aqui
   antes). Para o administrador da companhia, abre a caixa flutuante
   ao lado (componente geral-caixa-flutuante; no celular, a folha):
   - no dia: Quem trabalha no dia, com o Guarda-vidas e o Guarda-vidas
     civis: a caixa 2 traz a lista de quem pode trabalhar, com a caixa
     de marcar (op-verao-quem-trabalha.js: marcar põe no dia e
     desmarcar tira, e o horário abre embaixo) e, nos civis, o
     Adicionar guarda-vidas civil no fim (o painel direito; cadastrado,
     ele entra no Dia todo); e Adicionar extra, com os turnos dos
     Ajustes e o Horário personalizado: a caixa 2 traz o campo com os
     guarda-vidas civis (a lista do banco, op_verao_candidatos) e o
     Adicionar guarda-vidas civil; o turno extra dele (pago à parte),
     no posto da regra dos Ajustes (op-verao-extras.js), sem perguntar;
   - no nome (o do posto e o do Coordenador de Setor e do Condutor de
     Embarcação, no alto da célula): Mudar onde fica (os postos dos
     Ajustes com as caixas de
     marcar e o horário de cada um, op-verao-onde-fica.js), Mudar o
     horário (a lista de horários, como a da Extrajornada: a bolinha
     marcada no de agora e, no Personalizado, os dois campos) e Remover
     do dia;
   - no título: no nome do Oficial de Praia, Editar o Oficial de Praia,
     Mudar o horário e Remover do dia; no "Sem Oficial de Praia",
     Adicionar Oficial de Praia. O Editar e o Adicionar abrem a lista
     dos Oficiais de Praia do dia (geral-lista-dia): o campo com os
     oficiais da companhia e, embaixo, cada um com o horário (a mesma
     lista de horários) e a lixeira; quem entra fica no Dia
     todo, e ela continua aberta depois de cada mudança.
   O que se escolhe entra no rascunho (op-verao-rascunho.js) e aparece
   na hora; só o Salvar do rodapé largo grava. Nas listas (a de quem
   trabalha e a do Oficial de Praia), no Mudar o horário e no Mudar
   onde fica, o clique fora
   guarda (um passo só do Desfazer; com dois postos no mesmo horário,
   ele espera) e o X e o Esc (no celular, o Voltar da folha) desistem.
   O dia de mais de 7 dias atrás não muda (a caixa ao lado com o aviso,
   como na Escala). O nome leva o pelotão marcado junto, e no Calendário
   a peça do dia é o bloquinho inteiro.
   No painel do dia da Escala, o quadro da Operação Verão
   (escalas-painel-op-verao.js) abre as mesmas caixas 2, ao lado do
   menu do título e do lápis de cada linha
   (escalas-painel-ao-lado-caixa.js › fazerNaOpVerao, noPainel), sem o
   Adicionar guarda-vidas civil (ele abre no lugar do painel do dia).
   Na grade da Escala, o nome do grupo da Operação Verão abre a mesma
   caixa do nome (o guarda-vidas e o Oficial de Praia), para quem
   administra a companhia (abrirNaEscala, pelo clique da célula,
   escalas-celula-editar.js).
   Não cria HTML (clona os moldes do escalas.html) nem escreve estilo.
   RosterWork.opVeraoCaixa.{ clique(evento), fechar(), turnos, horarioPadrao, candidatos, noPainel, removerNoPainel,
   terminouNoPainel, escDentro, podeFechar, mudouNaCaixa, podeNaEscala, abrirNaEscala, abertaNaEscala, reancorar,
   fecharNaEscala }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var TOPO_DIA = 8;   // a caixa do dia abre com o topo 8px abaixo do topo do pelotão
  var aberta = null;  // { caixa, peca, cia, iso, chave, s (o dia), nome (da companhia), onde (o Mudar onde fica aberto),
                      //   quem (a lista de quem trabalha aberta), painel }
  var conta = 0;      // o id de cada campo da caixa 2

  function C() { return RW.opVeraoCelula; }
  function R() { return RW.opVeraoRascunho; }
  function msg() { return RW.mensagens.opVerao; }
  function curta(t) { return RW.horario.curta(t); }
  function diaMes(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
  function textoDo(b) { var s = b && b.querySelector('span'); return s ? s.textContent.trim() : ''; }
  function nomeDa(l) { return ((l.grad || '') + ' ' + (l.nome || '')).trim(); }

  /* as horas do personalizado, no mesmo dia (como os turnos dos Ajustes): o início de 00 a 22 e o fim de 01 a 23 */
  function horas() {
    var lista = { inicios: [], fins: [] };
    for (var h = 0; h <= 23; h++) {
      var t = ('0' + h).slice(-2);
      if (h < 23) lista.inicios.push(t);
      if (h > 0) lista.fins.push(t);
    }
    return lista;
  }

  /* as linhas de agora do dia aberto e a de uma chave */
  function linhas(a) { return R().copia(C().linhasDoDia(a.cia, a.iso)); }
  function daChave(lista, chave) { return lista.filter(function (l) { return l.chave === chave; })[0] || null; }

  /* ---------- abrir e fechar ---------- */

  function fechar() {
    var a = aberta;
    aberta = null;
    if (a) terminarOnde(a);
    R().terminar(false);
    if (a && a.caixa) a.caixa.fechar();
  }

  /* o Mudar onde fica ou a lista de quem trabalha aberta na caixa 2 termina (o rascunho já tem a última escolha que
     valia) e o Salvar volta */
  function terminarOnde(a) {
    if (a.onde) { a.onde.fechar(); a.onde = null; }
    if (a.quem) { a.quem.fechar(); a.quem = null; }
    R().travar(false);
  }

  /* o pelotão do dia na grade: o bloquinho inteiro no Calendário, ou a célula (como a Escala, escalas-celula-editar.js) */
  function pecaDoPelotao(cel) { return cel.closest('.escala-calendario-unidade') || cel; }

  /* o que fica marcado com a peça: o nome leva o pelotão junto (a borda forte nos dois, como na Escala) */
  function juntoDa(peca) {
    var cel = peca && peca.classList.contains('linha-escalado') ? peca.closest('.escala-mes-celula') : null;
    return cel ? [pecaDoPelotao(cel)] : [];
  }

  /* a peça escolhida depois que a grade refez a célula ou o título (o nome tem a mesma chave; no título, sem ele, a
     primeira linha da companhia) */
  function acharDeNovo() {
    var a = aberta;
    if (!a) return;
    var nova = (a.seletor && document.querySelector(a.seletor)) || (a.reserva && document.querySelector(a.reserva));
    if (nova) { a.peca = nova; a.caixa.trocarPeca(nova, juntoDa(nova)); }
  }

  /* uma mudança do dia: o rascunho (a grade mostra) e a caixa fecha, ou fica com a peça nova (fica: o horário em edição) */
  function mudar(a, lista, fica) {
    R().mudar(a.cia, a.iso, lista);
    if (fica) acharDeNovo();
    else fechar();
  }

  function abrir(a, conteudo, titulo, topo) {
    fechar();
    a.caixa = RW.caixaFlutuante.abrir({ peca: a.peca, junto: juntoDa(a.peca), titulo: titulo, topo: topo, conteudo: conteudo,
      aoFechar: function (como) {
        if (aberta !== a) return;
        aberta = null;
        terminarOnde(a);
        R().terminar(como === 'x' || como === 'esc');
      },
      /* no celular, o Voltar da folha desiste do que mudou na caixa 2, e o menu volta */
      aoVoltar: function () {
        if (aberta !== a) return;
        terminarOnde(a);
        R().terminar(true);
        acharDeNovo();
        itensDoNome(a);
      },
      /* o Mudar onde fica com dois postos no mesmo horário: o clique fora espera, com a frase de responder ou fechar */
      aoClicarFora: function (alvo) { return aberta !== a || podeFechar(alvo); },
      /* o Esc com o menu do horário do Mudar onde fica aberto fecha só ele */
      aoTentarFechar: function (alvo) { return !(aberta === a && !alvo && escDentro()); } });
    if (a.caixa) aberta = a;
  }

  /* ---------- os turnos (o Adicionar extra, o Mudar o horário e as listas) ---------- */

  /* um item por turno dos Ajustes e o Horário personalizado; semSeta: o item faz na hora (sem caixa depois); atual: o
     horário de agora da pessoa (o Mudar o horário), que faz a lista de horários, como a da Extrajornada: a bolinha
     (marcada no turno igual a ele; em nenhum, no Personalizado), as horas e o nome à direita, e no Personalizado os dois
     campos, que chamam aoPersonalizado(inicio, fim) a cada horário que vale (o fim depois do início); campos: as horas
     deles (sem ela, o dia todo da Operação Verão) */
  function turnos(lugar, s, aoTurno, aoPersonalizado, semSeta, atual, campos) {
    var marcou = false;
    (s.turnos || []).forEach(function (t) {
      var b = RW.tpl(atual ? 'tpl-op-verao-item-horario' : 'tpl-op-verao-item-turno');
      if (!b) return;
      if (atual) {
        b.querySelector('.op-verao-item-inicio').textContent = curta(t.inicio);
        b.querySelector('.op-verao-item-fim').textContent = curta(t.fim);
        b.querySelector('.op-verao-item-nome').textContent = t.nome;
        var igual = !marcou && hora(t.inicio) === hora(atual.inicio) && hora(t.fim) === hora(atual.fim);
        bolinha(b, igual);
        marcou = marcou || igual;
      } else {
        b.querySelector('.op-verao-item-texto').textContent = msg().turno(t.nome, curta(t.inicio), curta(t.fim));
        if (semSeta) b.querySelector('.escala-edicao-opcoes-seta').classList.add('oculto');
      }
      b.addEventListener('click', function () { aoTurno(t, b); });
      lugar.appendChild(b);
    });
    if (atual) {
      var c = comCampos(atual, !marcou, aoPersonalizado, campos);
      if (c) lugar.appendChild(c);
      return;
    }
    var p = RW.tpl('tpl-op-verao-item-personalizado');
    if (!p) return;
    p.addEventListener('click', function () { aoPersonalizado(p); });
    lugar.appendChild(p);
  }

  /* a bolinha de um horário da lista, marcada ou não */
  function bolinha(b, marcada) {
    b.querySelector('.geral-opcao-bolinha').classList.toggle('geral-opcao-bolinha--marcada', marcada);
    b.setAttribute('aria-checked', marcada ? 'true' : 'false');
  }
  function hora(t) { return String(t || '').slice(0, 5); }

  /* o Personalizado com os dois campos no lugar das horas (como o da Extrajornada): sem ele marcado, os campos repetem em
     cinza as horas do turno marcado; o clique num campo marca a bolinha dele, e cada horário que vale vai na hora */
  function comCampos(atual, marcado, aoHorario, campos) {
    var el = RW.tpl('tpl-op-verao-item-campos');
    if (!el) return null;
    var o = el.querySelector('.geral-opcao-bolinha'), lugar = el.querySelector('.op-verao-item-campos-horario');
    var h = { inicio: atual.inicio, fim: atual.fim };
    o.classList.toggle('geral-opcao-bolinha--marcada', marcado);
    function marcar() {
      if (o.classList.contains('geral-opcao-bolinha--marcada')) return;
      if (el.parentNode) [].forEach.call(el.parentNode.querySelectorAll('[role="menuitemradio"]'), function (b) { bolinha(b, false); });
      o.classList.add('geral-opcao-bolinha--marcada');
    }
    function escolheu() { marcar(); if (h.fim > h.inicio) aoHorario(h.inicio, h.fim); }
    var linha = RW.horario.linha({ hi: h.inicio, hf: h.fim, opcoes: campos || horas(), semAcoes: true,
      aoInicio: function (v) { h.inicio = v; escolheu(); },
      aoFim: function (v) { h.fim = v; escolheu(); } });
    if (linha) lugar.appendChild(linha);
    lugar.addEventListener('focusin', marcar);
    return el;
  }

  /* o Dia todo (ou o primeiro turno): o começo do personalizado e o horário de quem entra pelas listas */
  function horarioPadrao(s) {
    var t = (s.turnos || []).filter(function (x) { return x.chave === 'dia'; })[0] || (s.turnos || [])[0];
    return t ? { inicio: t.inicio, fim: t.fim } : { inicio: '08:00', fim: '19:00' };
  }

  /* ---------- a caixa 2 do Adicionar extra ---------- */

  /* o = { item (o da caixa 1), inicio, fim, personalizado, extra (o Adicionar extra: só os guarda-vidas civis) } */
  function quem(a, o) {
    var el = RW.tpl('tpl-op-verao-quem');
    if (!el) return;
    var M = msg(), h = { inicio: o.inicio, fim: o.fim }, pedido = 0;
    var inp = el.querySelector('input'), menu = el.querySelector('.dropdown-menu');
    inp.id = 'op-verao-quem-' + (++conta);
    var combo = RW.comboMilitar.criar(inp, menu, {
      atual: function () { return null; },
      aoEscolher: function (item) { escolher(a, item, h, o.extra); },
      textos: { semNinguem: o.extra ? M.semCivil : M.semNinguem, filtroVazio: M.filtroVazio }
    });
    if (!combo) return;
    if (o.personalizado) {
      var lugar = el.querySelector('.op-verao-quem-horario');
      lugar.classList.remove('oculto');
      var linhaH = RW.horario.linha({ hi: h.inicio, hf: h.fim, opcoes: horas(), semAcoes: true,
        aoInicio: function (v) { h.inicio = v; carregar(); }, aoFim: function (v) { h.fim = v; carregar(); } });
      if (linhaH) lugar.appendChild(linhaH);
    }
    /* no painel do dia, sem o Adicionar guarda-vidas civil (ele abre no lugar do painel) */
    var cad = el.querySelector('.op-verao-cadastrar');
    if (a.painel) cad.classList.add('oculto');
    else cad.addEventListener('click', function () { cadastrar(a, h, o.extra); });
    /* a lista do banco para o horário de agora (a última pedida vale) */
    function carregar() {
      var meu = ++pedido;
      combo.habilitar(false);
      if (h.fim <= h.inicio) { combo.definir(M.fimAntes, true); return; }
      combo.definir(M.carregando, true);
      candidatos(a, h, false).then(function (grupos) {
        if (meu !== pedido || aberta !== a || !el.isConnected) return;
        if (!grupos) { combo.definir(M.falhaLista, true); return; }
        if (o.extra) grupos = grupos.filter(function (g) { return g.grupo === 'civis'; });
        /* a lista não abre sozinha: aberta, ela cobriria o Adicionar guarda-vidas civil */
        if (combo.preencher(itens(a, grupos, [h])) && !o.personalizado) inp.focus();
      });
    }
    a.caixa.segunda(o.item, el, textoDo(o.item));
    carregar();
  }

  /* quem pode trabalhar no dia (a lista do banco), por grupo; null na falha */
  function candidatos(a, h, oficial) {
    return RW.rpc('op_verao_candidatos', { p_unidade: Number(a.cia), p_dia: a.iso, p_inicio: h.inicio, p_fim: h.fim, p_oficial: oficial })
      .then(function (r) { return r && r.ok ? r.grupos || [] : null; }, function () { return null; });
  }

  /* a lista do campo: um título por grupo com gente e, em cada um, quem pode, com o primeiro dos horários em que ele não
     está no dia (nenhum: ele fica apagado) */
  function itens(a, grupos, horarios) {
    var M = msg(), dia = linhas(a), lista = [];
    grupos.forEach(function (g) {
      if (!(g.itens || []).length) return;
      lista.push({ titulo: M.grupos[g.grupo] || '', aberto: !lista.length });
      g.itens.forEach(function (m) {
        var civil = m.tipo === 'civil';
        var livre = horarios.filter(function (h) {
          return !dia.some(function (l) { return (civil ? l.civil_id === m.id : l.cpf === m.id) && l.inicio < h.fim && h.inicio < l.fim; });
        })[0];
        lista.push({ cpf: (civil ? 'civil:' : '') + m.id, tipo: m.tipo, id: m.id, grad: m.grad, nome: m.nome,
          nome_completo: m.nome_completo || null, inativo: !livre, horario: livre,
          info: !livre ? M.info.noDia : m.oa ? M.info.oa : m.servico ? M.info.servico : g.grupo === 'outros' ? (m.unidade || '') : '' });
      });
    });
    return lista;
  }

  /* escolhido o nome: ele entra no dia (o extra, no posto da regra dos Ajustes) */
  function escolher(a, item, h, extra) {
    var lista = linhas(a), nova = novaLinha(item, h, false);
    if (extra) {
      var p = RW.opVeraoExtras.posto(a.s, lista, h);
      nova.extra = true;
      nova.posto_id = p ? p.id : null;
      nova.posto_nome = p ? p.nome : null;
    }
    lista.push(nova);
    mudar(a, lista);
  }
  function novaLinha(item, h, oficial) {
    return R().nova({ oficial: oficial, cpf: item.tipo === 'civil' ? null : item.id, civil_id: item.tipo === 'civil' ? item.id : null,
      grad: item.grad, nome: item.nome, nome_completo: item.nome_completo, inicio: h.inicio, fim: h.fim });
  }

  /* o Adicionar guarda-vidas civil: o painel direito; cadastrado, ele entra no dia no horário escolhido (no Adicionar
     extra, como extra) */
  function cadastrar(a, h, extra) {
    var hora = { inicio: h.inicio, fim: h.fim };
    fechar();
    RW.guardaVidasCivil.abrir({
      unidade: Number(a.cia), nome: a.nome, subtitulo: msg().civil.subtitulo(a.nome), pagina: msg().civil.pagina,
      aoMudar: function (id) {
        if (!id) return;
        RW.rpc('guarda_vidas_civis_listar', { p_unidade: Number(a.cia) }).then(function (r) {
          var c = r && r.ok ? (r.civis || []).filter(function (x) { return x.id === id; })[0] : null;
          if (!c || !C().ativa() || hora.fim <= hora.inicio) return;
          escolher(a, { tipo: 'civil', id: id, grad: 'GVC', nome: c.nome, nome_completo: c.nome_completo }, hora, extra);
        });
      }
    });
  }

  /* ---------- a lista de quem trabalha ---------- */

  /* o Guarda-vidas e o Guarda-vidas civis: quem pode trabalhar no dia, com a caixa de marcar (op-verao-quem-trabalha.js);
     cada clique vai na hora ao rascunho e a caixa fica, e tudo o que se faz nela é um passo só. Na página, nos civis, o
     Adicionar guarda-vidas civil no fim (no painel do dia, não: ele abre no lugar do painel) */
  function quemTrabalha(a, item, civis) {
    R().comecar(a.cia, a.iso);
    a.quem = RW.opVeraoQuemTrabalha ? RW.opVeraoQuemTrabalha.criar({ cia: a.cia, iso: a.iso, s: a.s, civis: civis,
      aoMudar: function (novas) { mudar(a, novas, true); },
      cadastrar: civis && !a.painel ? function () { cadastrar(a, horarioPadrao(a.s), false); } : null }) : null;
    if (!a.quem) { R().terminar(false); return; }
    a.caixa.segunda(item, a.quem.el, textoDo(item));
  }

  /* ---------- a lista do Oficial de Praia ---------- */

  /* a caixa 2 do Editar o Oficial de Praia e do Adicionar: os Oficiais de Praia do dia, com o campo dos oficiais da
     companhia no alto (sem ninguém no dia, já aberto). Tudo o que se faz nela é um passo só */
  function listaDoOficial(a, item) {
    var M = msg(), campo = RW.tpl('tpl-op-verao-oficial-campo'), grupos = null;
    if (!campo) return;
    var diaTodo = horarioPadrao(a.s), horarios = [diaTodo].concat(a.s.turnos || []);
    var inp = campo.querySelector('input');
    inp.id = 'op-verao-oficial-' + (++conta);
    var combo = RW.comboMilitar.criar(inp, campo.querySelector('.dropdown-menu'), {
      atual: function () { return null; },
      aoEscolher: entrar,
      textos: { semNinguem: M.semNinguem, filtroVazio: M.filtroVazio, vazio: RW.mensagens.geral.listaDia.adicionar }
    });
    var lista = RW.listaDia.criar({ titulo: M.oficialDica, campo: campo, aoRemover: tirar, aoHorario: horarioDele,
      linhas: function () {
        return linhas(a).filter(function (l) { return l.oficial; }).map(function (l) {
          return { chave: l.chave, grad: l.grad, nome: l.nome, novo: !l.id, horas: [{ hi: l.inicio, hf: l.fim }] };
        });
      } });
    if (!combo || !lista) return;
    function mudou(novas) {
      mudar(a, novas, true);
      lista.refazer();
      if (grupos) combo.preencher(itens(a, grupos, horarios));
      itensDoNome(a);
    }
    /* no Dia todo (já no dia num horário, no primeiro turno livre); quem foi tirado e volta, como estava */
    function entrar(x) {
      var novas = linhas(a), antes = R().copia(C().gravadas(a.cia, a.iso)).filter(function (l) {
        return l.oficial && l.cpf === x.id && !daChave(novas, l.chave);
      })[0];
      mudou(novas.concat([antes || novaLinha(x, x.horario, true)]));
    }
    function tirar(chave) { mudou(linhas(a).filter(function (l) { return l.chave !== chave; })); }
    function porHorario(chave, inicio, fim) {
      var novas = linhas(a), l = daChave(novas, chave);
      if (!l || fim <= inicio) return;
      l.inicio = inicio;
      l.fim = fim;
      mudou(novas);
    }
    /* embaixo do nome: a lista de horários (os turnos e o Personalizado com os dois campos) */
    function horarioDele(chave, lugar) {
      var el = RW.tpl('tpl-op-verao-lista'), agora = daChave(linhas(a), chave);
      if (!el || !agora) return;
      turnos(el, a.s, function (t) { lista.fechar(); porHorario(chave, t.inicio, t.fim); }, function (inicio, fim) {
        porHorario(chave, inicio, fim);
      }, true, { inicio: agora.inicio, fim: agora.fim });
      /* o turno escolhido não é a escolha do menu em volta (no painel do dia, a caixa fica dentro do menu do título,
         que fecharia com ela): o clique para aqui, como no Quem trabalha no dia */
      el.addEventListener('click', function (ev) { if (ev.target.closest('[role="menuitemradio"]')) ev.stopPropagation(); });
      lugar.appendChild(el);
    }
    R().comecar(a.cia, a.iso);
    combo.habilitar(false);
    combo.definir(M.carregando, true);
    a.caixa.segunda(item, lista.el, textoDo(item));
    candidatos(a, diaTodo, true).then(function (r) {
      if (aberta !== a || !lista.el.isConnected) return;
      if (!r) { combo.definir(M.falhaLista, true); return; }
      grupos = r;
      if (!combo.preencher(itens(a, grupos, horarios)) || linhas(a).some(function (l) { return l.oficial; }) || RW.celular()) return;
      /* sem ninguém na lista, o cursor fica no campo e os nomes abrem no clique, ao digitar ou com a seta */
      RW.caixaFlutuante.quandoParada(lista.el, function () { if (aberta === a && lista.el.isConnected) inp.focus(); });
    });
  }

  /* o Oficial clicado saiu do dia pela lista (ou voltou): os itens dele na caixa 1 desligam (ou ligam) */
  function itensDoNome(a) {
    if (!a.menu) return;
    var esta = !!daChave(linhas(a), a.chave);
    ['horario', 'remover'].forEach(function (acao) { a.menu.querySelector('[data-acao="' + acao + '"]').disabled = !esta; });
  }

  /* ---------- as caixas 2 do nome ---------- */

  /* Mudar onde fica: os postos dos Ajustes com as caixas de marcar e o horário de cada um (op-verao-onde-fica.js); cada
     escolha que vale vai na hora ao rascunho, e tudo o que se faz nela é um passo só */
  function ondeFica(a, item) {
    R().comecar(a.cia, a.iso);
    a.onde = RW.opVeraoOndeFica ? RW.opVeraoOndeFica.criar({ cia: a.cia, iso: a.iso, linhas: linhas(a), chave: a.chave, s: a.s,
      aoMudar: function (novas) { mudar(a, novas, true); },
      travar: function (sim) { R().travar(sim); } }) : null;
    if (!a.onde) { R().terminar(false); return; }
    a.caixa.segunda(item, a.onde.el, textoDo(item));
  }

  /* Mudar o horário: os turnos valem na hora (a caixa fecha); os campos do Personalizado mudam a cada horário que vale e
     a caixa fica (tudo nela é um passo só: o clique fora guarda, o X e o Esc desistem) */
  function mudarHorario(a, item) {
    var el = RW.tpl('tpl-op-verao-lista'), agora = daChave(linhas(a), a.chave);
    if (!el || !agora) return;
    R().comecar(a.cia, a.iso);
    turnos(el, a.s, function (t) { novoHorario(a, t.inicio, t.fim, false); }, function (inicio, fim) {
      novoHorario(a, inicio, fim, true);
    }, true, { inicio: agora.inicio, fim: agora.fim });
    a.caixa.segunda(item, el, textoDo(item));
  }
  function novoHorario(a, inicio, fim, fica) {
    var lista = linhas(a), l = daChave(lista, a.chave);
    if (!l) { fechar(); return; }
    l.inicio = inicio;
    l.fim = fim;
    mudar(a, lista, fica);
  }

  function remover(a) {
    mudar(a, linhas(a).filter(function (l) { return l.chave !== a.chave; }));
  }

  /* ---------- as caixas 1 ---------- */

  /* os itens da caixa 1 (o que mudava na caixa 2 termina antes, guardado) */
  function ligarAcoes(el, fazer) {
    [].forEach.call(el.querySelectorAll('[data-acao]'), function (b) {
      b.addEventListener('click', function () {
        if (aberta) terminarOnde(aberta);
        R().terminar(false);
        fazer(b.getAttribute('data-acao'), b);
      });
    });
  }

  /* o dia: Quem trabalha no dia (o Guarda-vidas e o Guarda-vidas civis, a lista ao lado) e Adicionar extra (os turnos; a
     caixa 2 com os guarda-vidas civis) */
  function caixaDia(a) {
    var el = RW.tpl('tpl-op-verao-caixa-dia');
    if (!el) return;
    ligarAcoes(el.querySelector('.op-verao-caixa-itens'), function (acao, b) { quemTrabalha(a, b, acao === 'civis'); });
    turnos(el.querySelector('.op-verao-caixa-extras'), a.s, function (t, b) {
      quem(a, { item: b, inicio: t.inicio, fim: t.fim, extra: true });
    }, function (b) {
      var h = horarioPadrao(a.s);
      quem(a, { item: b, inicio: h.inicio, fim: h.fim, personalizado: true, extra: true });
    });
    abrir(a, el, RW.mensagens.escala.linha.noDia(a.nome, diaMes(a.iso)), TOPO_DIA);
  }

  /* o nome do guarda-vidas na célula */
  function caixaNome(a) {
    var el = RW.tpl('tpl-op-verao-caixa-nome'), l = daChave(linhas(a), a.chave);
    if (!el || !l) return;
    ligarAcoes(el, function (acao, b) {
      if (acao === 'onde') ondeFica(a, b);
      else if (acao === 'horario') mudarHorario(a, b);
      else remover(a);
    });
    abrir(a, el, RW.mensagens.escala.linha.noDia(nomeDa(l), diaMes(a.iso)));
  }

  /* o título do dia: o "Sem Oficial de Praia" ou o nome de um Oficial de Praia; também o nome dele no grupo da Escala
     (a.titulo: o nome, no título da folha do celular) */
  function caixaTitulo(a) {
    var l = a.chave ? daChave(linhas(a), a.chave) : null;
    var el = RW.tpl(l ? 'tpl-op-verao-caixa-oficial' : 'tpl-op-verao-caixa-titulo');
    if (!el) return;
    if (l) a.menu = el;
    ligarAcoes(el, function (acao, b) {
      if (acao === 'horario') mudarHorario(a, b);
      else if (acao === 'remover') remover(a);
      else listaDoOficial(a, b);
    });
    abrir(a, el, RW.mensagens.escala.linha.noDia(a.titulo || a.peca.textContent.trim(), diaMes(a.iso)));
  }

  /* ---------- o clique ---------- */

  /* o dia de mais de 7 dias atrás não muda: a caixa ao lado com o aviso, a mesma da Escala (sem o Abrir o painel do dia,
     que esta página não tem); peca: o pelotão ou o Oficial de Praia clicado */
  function antigo(iso, peca, titulo, topo) {
    if (iso >= C().limite()) return false;
    fechar();
    RW.caixaFlutuante.aviso({ peca: peca, topo: topo, titulo: titulo, texto: RW.mensagens.escala.diaAntigo });
    return true;
  }

  /* o clique delegado da grade (escalas-painel.js › ligar): true quando é da Op. Verão (a célula e o título; o painel do
     dia não abre nesta página) */
  function clique(ev) {
    if (!C() || !C().ativa() || !ev.target.closest) return false;
    var t = ev.target;
    var of = t.closest('.op-verao-oficial[data-companhia]');
    if (of) {
      var ciaT = of.getAttribute('data-companhia'), isoT = of.getAttribute('data-iso');
      if (!C().pode(ciaT)) return true;
      if (aberta && aberta.peca === of) { fechar(); return true; }
      if (antigo(isoT, of, RW.mensagens.escala.linha.noDia(of.textContent.trim(), diaMes(isoT)))) return true;
      var sT = diaDaCompanhia(ciaT, isoT);
      if (!sT) return true;
      var chaveT = of.getAttribute('data-op-verao');
      caixaTitulo({ peca: of, cia: ciaT, iso: isoT, s: sT, nome: '', chave: chaveT,
        seletor: chaveT ? '.conteudo .op-verao-oficial[data-op-verao="' + chaveT + '"]' : null,
        reserva: '.conteudo .op-verao-oficial[data-companhia="' + ciaT + '"][data-iso="' + isoT + '"]' });
      return true;
    }
    var alvo = t.closest('.escala-mes-celula, .escala-calendario-unidade');
    var cel = alvo && alvo.classList.contains('escala-calendario-unidade') ? alvo.querySelector('.escala-mes-celula') : alvo;
    if (!cel || !cel.dataset.iso) return false;
    var iso = cel.dataset.iso, s = C().doDia(cel.dataset.unidadeId, iso);
    if (!s || !C().pode(s.companhia_id)) return true;
    var lin = t.closest('.linha-escalado[data-op-verao]');
    var peca = lin || pecaDoPelotao(cel);
    if (aberta && aberta.peca === peca) { fechar(); return true; }
    var nome = cel.dataset.unidadeNome || '';
    if (antigo(iso, pecaDoPelotao(cel), RW.mensagens.escala.linha.noDia(nome, diaMes(iso)), TOPO_DIA)) return true;
    var a = { peca: peca, cia: String(s.companhia_id), iso: iso, s: s, nome: nome };
    if (lin) {
      a.chave = lin.getAttribute('data-op-verao');
      /* o nome no Coordenador de Setor ou no Condutor de Embarcação (op-verao-celula.js › funcoesEspeciais) tem a mesma
         chave do nome no posto: a marca da função separa os dois; se ele sai da função com a mudança, a caixa vai para o
         nome dele no posto */
      var base = '.conteudo .escala-mes-celula[data-unidade-id="' + cel.dataset.unidadeId + '"][data-iso="' + iso
        + '"] [data-op-verao="' + a.chave + '"]', funcao = lin.getAttribute('data-op-verao-funcao');
      a.seletor = funcao ? base + '[data-op-verao-funcao="' + funcao + '"]' : base + ':not([data-op-verao-funcao])';
      if (funcao) a.reserva = base + ':not([data-op-verao-funcao])';
      caixaNome(a);
    } else caixaDia(a);
    return true;
  }

  /* o dia da companhia de uma unidade da grade (o título é do dia, não de uma unidade) */
  function diaDaCompanhia(cia, iso) {
    var cels = document.querySelectorAll('.conteudo .escala-mes-celula[data-iso="' + iso + '"]');
    for (var i = 0; i < cels.length; i++) {
      var s = C().doDia(cels[i].dataset.unidadeId, iso);
      if (s && String(s.companhia_id) === String(cia)) return s;
    }
    return null;
  }

  /* ---------- na grade da Escala (escalas-celula-editar.js) ---------- */

  /* o grupo da Operação Verão da célula (op-verao-celula.js › grupo) mexe para quem administra a companhia, de hoje − 7
     em diante, com o rascunho ligado na Escala */
  function podeNaEscala(cel) {
    var s = C() && R() && R().naEscala() ? C().doDia(cel.dataset.unidadeId, cel.dataset.iso) : null;
    return !!s && C().pode(s.companhia_id) && cel.dataset.iso >= C().limite();
  }

  /* o nome do grupo da Operação Verão: o menu do nome, o mesmo desta página e do lápis do quadro dela no painel do dia (o
     guarda-vidas: Mudar onde fica, Mudar o horário e Remover do dia; o Oficial de Praia: Editar o Oficial de Praia, Mudar
     o horário e Remover do dia), ao lado do nome, com o pelotão marcado junto. A mudança entra no rascunho da Escala,
     com o dia da célula no rodapé largo. Devolve se abriu */
  function abrirNaEscala(cel, linha) {
    if (!podeNaEscala(cel)) return false;
    var uid = cel.dataset.unidadeId, iso = cel.dataset.iso, s = C().doDia(uid, iso), chave = linha.getAttribute('data-op-verao');
    var a = { peca: linha, cia: String(s.companhia_id), iso: iso, s: s, nome: cel.dataset.unidadeNome || '', chave: chave, escala: true,
      seletor: '.conteudo .escala-mes-celula[data-unidade-id="' + uid + '"][data-iso="' + iso + '"] [data-op-verao="' + chave + '"]' };
    var l = daChave(linhas(a), chave);
    if (!l) return false;
    R().marcarOnde({ unidadeId: uid, iso: iso, unidadeNome: a.nome });
    if (l.oficial) { a.titulo = nomeDa(l); caixaTitulo(a); } else caixaNome(a);
    return aberta === a;
  }

  /* a caixa do nome está aberta na Escala (com a célula refeita pela grade, o reancorar a põe no nome novo) */
  function abertaNaEscala() { return !!aberta && !!aberta.escala; }

  /* a célula abriu outra caixa ou o rodapé largo fecha a dela (escalas-celula-editar.js › fecharTudo): o que foi feito fica */
  function fecharNaEscala() { if (abertaNaEscala()) fechar(); }

  /* ---------- no painel do dia da Escala (escalas-painel-op-verao.js) ---------- */

  /* o item do menu do título ou do lápis de uma linha do quadro da Operação Verão: a mesma caixa 2 da grade, ao lado do
     menu (escalas-painel-ao-lado-caixa.js › fazerNaOpVerao, que dá a caixa); acao: militares ou civis (o Guarda-vidas e
     o Guarda-vidas civis do título), onde, horario, editar ou adicionar. o = { cia, iso, s (o dia), chave (a linha do
     lápis), menu (o do lápis do Oficial de Praia) } */
  function noPainel(acao, item, caixa, o) {
    fechar();
    var a = { painel: true, caixa: caixa, peca: null, cia: String(o.cia), iso: o.iso, s: o.s, chave: o.chave || null, nome: '',
      menu: o.menu || null };
    aberta = a;
    if (acao === 'militares' || acao === 'civis') quemTrabalha(a, item, acao === 'civis');
    else if (acao === 'onde') ondeFica(a, item);
    else if (acao === 'horario') mudarHorario(a, item);
    else listaDoOficial(a, item);
  }

  /* o Remover do dia do lápis: sai na hora (o que estava aberto ao lado termina antes, guardado) */
  function removerNoPainel(o) {
    fechar();
    var cia = String(o.cia);
    R().mudar(cia, o.iso, R().copia(C().linhasDoDia(cia, o.iso)).filter(function (l) { return l.chave !== o.chave; }));
  }

  /* a caixa ao lado do menu fechou: o que foi feito nela fica, como um passo só (desistir: o X e o Esc, o dia volta a como
     estava quando ela abriu) */
  function terminouNoPainel(desistir) {
    var a = aberta;
    if (!a || !a.painel) return;
    aberta = null;
    terminarOnde(a);
    R().terminar(desistir);
  }

  /* o Esc com o menu do horário do Mudar onde fica aberto fecha só ele */
  function escDentro() { var a = aberta; return !!a && !!a.onde && a.onde.esc(); }

  /* o Mudar onde fica com dois postos no mesmo horário segura o clique fora (fora o Cancelar do rodapé), com a frase de
     responder ou fechar embaixo */
  function podeFechar(alvo) {
    var a = aberta;
    if (!a || !a.onde || (alvo && alvo.closest && alvo.closest('.escala-painel-cancelar, .op-verao-cancelar'))) return true;
    if (!a.onde.pelaMetade()) return true;
    a.onde.marcarFalta();
    return false;
  }

  /* a caixa aberta já mudou o dia (o clique fora dela só fecha) */
  function mudouNaCaixa() { return R().caixaMudou(); }

  /* a prévia das funções chegou e a grade refez a célula (op-verao-celula.js, que ouve antes): a caixa aberta fica com a
     peça nova */
  window.addEventListener('rosterwork_op_verao_funcoes', function () { acharDeNovo(); });

  RW.opVeraoCaixa = { clique: clique, fechar: fechar, turnos: turnos, horarioPadrao: horarioPadrao, candidatos: candidatos,
    noPainel: noPainel, removerNoPainel: removerNoPainel,
    terminouNoPainel: terminouNoPainel, escDentro: escDentro, podeFechar: podeFechar, mudouNaCaixa: mudouNaCaixa,
    podeNaEscala: podeNaEscala, abrirNaEscala: abrirNaEscala, abertaNaEscala: abertaNaEscala, reancorar: acharDeNovo,
    fecharNaEscala: fecharNaEscala };
})();
