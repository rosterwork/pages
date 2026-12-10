/* ============================================================
   TROCAS — o calendário do formulário da troca
   O mês em miniatura (geral-mini-calendario, com os dias de outro mês
   das pontas, que se marcam ali também) com os dias da troca:
   aceso = um militar da troca de serviço e outro livre (o banco diz,
   fn_trocas_varias_dias, de amanhã em diante; no Registrar, de 7 dias
   atrás em diante, e a seta volta até esse mês); marcado = verde, com
   quem trabalha em cima e quem folga embaixo, riscado.
   Clicar num dia aceso: com uma opção só em "Quem trabalha?" e em
   "Quem folga?", marca direto; senão abre o quadro do dia (um
   .dropdown: o botão do dia é o gatilho), com as duas perguntas em
   bolinhas e, no dia marcado, os pares com Tirar. Cada militar
   entra uma vez por dia. No Registrar (não no Editar), quem só está
   preso por outra troca no dia também aparece, com a nota "em outra
   troca", e o par leva a marca de conflito (o Registrar pergunta antes).
   O dia escolhido na Escala (est.escolhido, o Registrar troca de
   serviço do menu do nome) vem com a moldura do dia escolhido e, quando
   o outro militar está livre nele, já marcado (o outro trabalha, ele
   folga), uma vez só; marcar ou tirar um dia antes encerra a escolha.
   O do pelotão (sem militar) vem só com a moldura, até marcar ou tirar
   um dia.
   No Editar, o calendário é o de quem pode mudar (o militar, de
   amanhã em diante; o administrador de fora, de 7 dias atrás em
   diante), como se o registro não existisse; o dia do plano que já
   passou fica marcado, sem Tirar e sem as perguntas, e a seta volta
   até o mês dele. No Editar do militar (não o administrador de fora),
   ele mexe só nos dias em que está: o Tirar só nos pares dele (e não
   no último dele, porque ele fica em pelo menos um dia) e o par novo
   só com ele, trabalhando ou folgando.
   No Editar, o Cancelar a troca da barra do painel tira de uma vez
   todos os dias que ainda mudam (tirarTodos). No Editar a troca da
   Escala, os dias livres vêm com o rascunho da Escala
   (est.editar.escala.lerDias).
   Expõe RosterWork.trocasVariasCalendario.{ iniciar, recarregar, desenhar, travado, podeMexer, podeTirar, tirar,
     tirarTodos, temQueSai, encerrar }
     iniciar(est, aoMudar) — est = o estado do formulário (militares,
       pares, mes, editar, mesInicial: o mês em que abre, se não for o
       de hoje); aoMudar() avisa que os pares mudaram (o
       par novo vem sem horário: o serviço inteiro; tirar o par tira
       o horário junto)
     travado(dia) — no Editar, o dia já passou e não muda
     podeMexer(par) — o par muda (o lápis do resumo)
     podeTirar(pares) — os pares saem juntos (a lixeira do resumo, o
       Tirar do quadro e o Remover do militar)
     tirar(par) — tira o par (o Tirar do quadro e a lixeira do resumo)
     tirarTodos() — tira todos os dias que ainda mudam; temQueSai() — sobra algum
   ============================================================ */
(function () {
  'use strict';
  var RW = window.RosterWork = window.RosterWork || {};

  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var est = null, aoMudar = null;
  var disp = {};      // iso -> { folga: [cpf], trabalha: [cpf] }
  var req = 0;        // token: só a resposta mais recente do banco vale

  function q(sel) { return est && est.raiz ? est.raiz.querySelector(sel) : null; }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function militar(cpf) { return est.militares.filter(function (m) { return m.cpf === cpf; })[0] || null; }
  function paresDoDia(dia) { return est.pares.filter(function (p) { return p.data === dia; }); }
  function mesAtual() { var h = new Date(); return new Date(h.getFullYear(), h.getMonth(), 1); }
  function mesDe(dia) { var p = dia.split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, 1); }
  /* no Editar, o dia antes do primeiro que ainda muda (já passou e não muda) */
  function travado(dia) { return !!(est && est.editar) && dia < est.editar.desde; }
  /* no Editar do militar (não o administrador de fora), ele mexe só nos dias em que está */
  function soDele() { return !!(est && est.editar && !est.editar.admin); }
  function ehDele(par) { var eu = RW.sessao.cpf(); return par.trabalha === eu || par.folga === eu; }
  /* o par muda: no Editar, o dia que já passou não muda; no Editar do militar, só os dias dele */
  function podeMexer(par) { return !!est && !travado(par.data) && (!soDele() || ehDele(par)); }
  /* os pares saem juntos: todos mudam e, no Editar do militar, ele continua em pelo menos um dia */
  function podeTirar(pares) {
    if (!est || !pares.every(podeMexer)) return false;
    return !soDele() || est.pares.some(function (p) { return pares.indexOf(p) < 0 && ehDele(p); });
  }
  /* o mês mais antigo das setas: o de hoje; no Registrar, o de 7 dias atrás; no Editar, o do primeiro dia
     que ainda muda ou o do dia mais antigo do plano */
  function mesMinimo() {
    if (est.editar) return mesDe(est.pares.map(function (p) { return p.data; }).concat(est.editar.desde).sort()[0]);
    if (!est.registrar) return mesAtual();
    var h = new Date();
    var d = new Date(h.getFullYear(), h.getMonth(), h.getDate() - 7);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  }

  /* no Registrar (não no Editar), quem só está preso por outra troca no dia: pode entrar, com a marca de conflito
     (o banco aceita e a escala mostra o aviso amarelo até cancelar ou mudar uma das trocas) */
  function emConflito(dia, papel, cpf) {
    if (!est.registrar || est.editar) return false;
    return ((disp[dia] || {})[papel + '_conflito'] || []).indexOf(cpf) >= 0;
  }

  /* quem ainda pode entrar num par novo do dia: tira quem já está num par dele (cada militar entra uma vez por dia) */
  function opcoesDoDia(dia) {
    var usados = [];
    paresDoDia(dia).forEach(function (p) { usados.push(p.trabalha, p.folga); });
    var d = disp[dia] || { folga: [], trabalha: [] };
    var livre = function (c) { return usados.indexOf(c) < 0 && !!militar(c); };
    var op = { trabalha: (d.trabalha || []).filter(livre), folga: (d.folga || []).filter(livre) };
    if (est.registrar && !est.editar) {
      op.trabalha = op.trabalha.concat((d.trabalha_conflito || []).filter(livre));
      op.folga = op.folga.concat((d.folga_conflito || []).filter(livre));
    }
    /* no Editar do militar, o par novo é com ele: ele folga (e trabalha um dos outros) ou trabalha (e folga um dos outros) */
    if (soDele()) {
      var eu = RW.sessao.cpf();
      if (op.folga.indexOf(eu) >= 0) op = { trabalha: op.trabalha, folga: [eu] };
      else if (op.trabalha.indexOf(eu) >= 0) op = { trabalha: [eu], folga: op.folga };
      else op = { trabalha: [], folga: [] };
    }
    return op;
  }

  /* ---------- os dias do mês, do banco ---------- */
  function recarregar() {
    if (!est) return;
    var meu = ++req;
    disp = {};
    var espera = q('#tv-dias-espera');
    if (espera) espera.classList.toggle('oculto', est.militares.length > 1);
    if (est.militares.length < 2) { desenhar(); return; }
    /* o período inteiro do calendário: os dias de outro mês das pontas também podem ser marcados ali */
    var faixa = RW.miniCalendario.periodo(est.mes), ini = faixa.inicio, fim = faixa.fim;
    /* o de 7 dias atrás: no Registrar e no Editar do administrador de fora; no Editar, como se o registro não existisse */
    var seteDias = est.registrar || !!(est.editar && est.editar.admin), registroId = est.editar ? est.editar.registroId : null;
    var ler = est.editar && est.editar.escala && est.editar.escala.lerDias ? est.editar.escala.lerDias : RW.trocasDados.variasDias;
    ler(est.militares.map(function (m) { return m.cpf; }), iso(ini), iso(fim), seteDias, registroId).then(function (r) {
      if (meu !== req || !est) return;
      if (!r || !r.ok) { if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: (r && r.erro) || RW.falha.frase(RW.mensagens.trocas.varias.falhaDias) }); }
      else (r.dias || []).forEach(function (d) { disp[String(d.data).slice(0, 10)] = d; });
      marcarEscolhido();
      desenhar();
    }).catch(function () {
      if (meu !== req || !est) return;
      if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: RW.mensagens.geral.semConexao });
      desenhar();
    });
  }

  /* ---------- o desenho do mês ---------- */
  function desenhar() {
    if (!est || !q('#tv-calendario')) return;
    q('#tv-mes-nome').textContent = RW.mensagens.trocas.imprimir.mes(MESES[est.mes.getMonth()], est.mes.getFullYear());
    q('#tv-mes-anterior').disabled = est.mes.getTime() <= mesMinimo().getTime();
    var dias = [];
    RW.miniCalendario.renderizar(q('#tv-calendario'), {
      dataRef: est.mes,
      comDiasDeFora: true,
      aoDia: function (botao, dia) {
        var pares = paresDoDia(dia), op = opcoesDoDia(dia);
        var aceso = pares.length > 0 || (!travado(dia) && op.trabalha.length > 0 && op.folga.length > 0);
        if (pares.length) botao.classList.add('mini-calendario-dia--quer');
        else if (est.escolhido && !est.escolhido.feito && dia === est.escolhido.dia) botao.classList.add('mini-calendario-dia--selecionado');
        else if (!aceso) botao.classList.add('mini-calendario-dia--inativo');
        botao.disabled = !aceso;
        pares.forEach(function (p) {
          var par = RW.tpl('tpl-troca-varias-par');
          par.querySelector('.trocas-dia-trabalha').textContent = militar(p.trabalha) ? militar(p.trabalha).nomeGuerra : '';
          par.querySelector('.trocas-dia-folga').textContent = militar(p.folga) ? militar(p.folga).nomeGuerra : '';
          botao.insertBefore(par, botao.querySelector('.mini-calendario-texto'));   // logo abaixo do número
        });
        if (aceso) dias.push({ botao: botao, dia: dia });
      }
    });
    /* cada dia aceso vira o gatilho do quadro dele */
    dias.forEach(function (x) {
      var ancora = RW.tpl('tpl-troca-varias-dia');
      x.botao.parentNode.insertBefore(ancora, x.botao);
      ancora.insertBefore(x.botao, ancora.firstChild);
      x.botao.addEventListener('click', function (ev) { aoClicarDia(ev, x.dia, ancora.querySelector('.dropdown-menu')); });
    });
  }

  /* o dia escolhido na Escala: com uma opção só de quem trabalha e ele podendo folgar, o par já vem marcado (uma vez); o
     do pelotão (sem militar) fica só com a moldura */
  function marcarEscolhido() {
    var e = est.escolhido;
    if (!e || e.feito || !e.cpf || paresDoDia(e.dia).length) return;
    var op = opcoesDoDia(e.dia);
    if (op.folga.indexOf(e.cpf) < 0 || op.trabalha.length !== 1) return;
    e.feito = true;
    est.pares.push(novoPar(e.dia, op.trabalha[0], e.cpf));
    if (aoMudar) aoMudar();
  }

  /* ---------- o clique no dia ---------- */
  /* o par novo; com quem já está em outra troca no dia, leva a marca de conflito (o banco confere) e quem é
     (conflitoDe, para a pergunta do Registrar) */
  function novoPar(dia, trabalha, folga) {
    var par = { data: dia, trabalha: trabalha, folga: folga };
    var quem = [trabalha, folga].filter(function (c, i) { return emConflito(dia, i === 0 ? 'trabalha' : 'folga', c); });
    if (quem.length) { par.conflito = true; par.conflitoDe = quem; }
    return par;
  }
  function marcar(dia, trabalha, folga) {
    if (RW.fecharDropdowns) RW.fecharDropdowns();
    if (est.escolhido) est.escolhido.feito = true;
    est.pares.push(novoPar(dia, trabalha, folga));
    desenhar();
    if (aoMudar) aoMudar();
  }
  function tirar(par) { tirarVarios([par]); }
  function tirarVarios(pares) {
    if (est.escolhido) est.escolhido.feito = true;
    est.pares = est.pares.filter(function (p) { return pares.indexOf(p) < 0; });
    desenhar();
    if (aoMudar) aoMudar();
  }
  /* o Cancelar a troca da barra (só de quem cancela a troca inteira): os dias que ainda mudam saem todos; os que já
     passaram ficam */
  function queSaem() { return est ? est.pares.filter(function (p) { return !travado(p.data); }) : []; }
  function tirarTodos() { var saem = queSaem(); if (saem.length) tirarVarios(saem); }
  function aoClicarDia(ev, dia, menu) {
    var pares = paresDoDia(dia), op = opcoesDoDia(dia);
    /* uma opção só em cada pergunta, no dia ainda sem par: marca direto (o quadro nem abre); quem está em outra troca
       abre o quadro, para a nota aparecer */
    if (!pares.length && op.trabalha.length === 1 && op.folga.length === 1
        && !emConflito(dia, 'trabalha', op.trabalha[0]) && !emConflito(dia, 'folga', op.folga[0])) {
      ev.stopPropagation();
      marcar(dia, op.trabalha[0], op.folga[0]);
      return;
    }
    montarQuadro(menu, dia, pares, op);   // o clique segue e o geral-dropdown abre o quadro
  }

  function montarQuadro(menu, dia, pares, op) {
    var c = RW.tpl('tpl-troca-varias-quadro'), passou = travado(dia);
    c.querySelector('.trocas-dia-quadro-data').textContent = RW.data.comDiaCurto(dia);
    var lista = c.querySelector('.trocas-dia-pares');
    pares.forEach(function (p) {
      var linha = RW.tpl('tpl-troca-varias-quadro-par');
      linha.querySelector('.trocas-dia-quadro-par-texto').textContent =
        RW.mensagens.trocas.varias.noLugarDe(militar(p.trabalha) ? militar(p.trabalha).nome : '', militar(p.folga) ? militar(p.folga).nome : '');
      /* o dia que já passou não muda; no Editar do militar, só os pares dele saem */
      if (!podeTirar([p])) linha.querySelector('.trocas-dia-tirar').remove();
      else linha.querySelector('.trocas-dia-tirar').addEventListener('click', function () { tirar(p); });
      lista.appendChild(linha);
    });
    var cabeNovo = !passou && op.trabalha.length > 0 && op.folga.length > 0;
    lista.classList.toggle('oculto', !pares.length);
    c.querySelector('.trocas-dia-quadro-divisor').classList.toggle('oculto', !pares.length || !(cabeNovo || passou));
    c.querySelector('.trocas-dia-novo').classList.toggle('oculto', !cabeNovo);
    c.querySelector('.trocas-dia-travado').classList.toggle('oculto', !passou);
    if (cabeNovo) {
      var escolha = { trabalha: null, folga: null };
      var nomeGrupo = 'tv-' + dia + '-' + Date.now();
      ['trabalha', 'folga'].forEach(function (papel) {
        var alvo = c.querySelector('.trocas-dia-opcoes[data-papel="' + papel + '"]');
        op[papel].forEach(function (cpf) {
          var o = RW.tpl('tpl-troca-varias-opcao');
          var inp = o.querySelector('input');
          inp.name = nomeGrupo + '-' + papel;
          o.querySelector('span').textContent = militar(cpf).nome;
          o.querySelector('.trocas-dia-opcao-conflito').classList.toggle('oculto', !emConflito(dia, papel, cpf));
          /* com uma opção só, ela já vem marcada e falta um clique na outra pergunta
             (com uma só nas duas, nenhuma vem marcada: o clique nas duas marca o par) */
          var outro = papel === 'trabalha' ? 'folga' : 'trabalha';
          if (op[papel].length === 1 && op[outro].length > 1) { inp.checked = true; escolha[papel] = cpf; }
          inp.addEventListener('change', function () {
            escolha[papel] = cpf;
            if (escolha.trabalha && escolha.folga) marcar(dia, escolha.trabalha, escolha.folga);
          });
          alvo.appendChild(o);
        });
      });
    }
    menu.textContent = '';
    menu.appendChild(c);
  }

  /* ---------- o mês: as setas (não volta antes do mês mínimo) ---------- */
  function mudarMes(delta) {
    est.mes = new Date(est.mes.getFullYear(), est.mes.getMonth() + delta, 1);
    if (est.mes.getTime() < mesMinimo().getTime()) est.mes = mesMinimo();
    recarregar();
  }

  function iniciar(estado, cb) {
    est = estado; aoMudar = cb;
    est.mes = mesAtual();
    /* no Editar, abre no mês do primeiro dia do plano que ainda muda; aberto de um dia (o painel do dia da Escala),
       no mês dele, se as setas chegam lá */
    var proximo = est.editar ? est.pares.map(function (p) { return p.data; }).filter(function (d) { return !travado(d); }).sort()[0] : null;
    if (proximo) est.mes = mesDe(proximo);
    else if (est.mesInicial && mesDe(est.mesInicial).getTime() >= mesMinimo().getTime()) est.mes = mesDe(est.mesInicial);
    q('#tv-mes-anterior').addEventListener('click', function () { mudarMes(-1); });
    q('#tv-mes-proximo').addEventListener('click', function () { mudarMes(1); });
    recarregar();
  }
  function encerrar() { est = null; aoMudar = null; disp = {}; req++; }

  RW.trocasVariasCalendario = {
    iniciar: iniciar, recarregar: recarregar, desenhar: desenhar, travado: travado,
    podeMexer: podeMexer, podeTirar: podeTirar, tirar: tirar, tirarTodos: tirarTodos,
    temQueSai: function () { return queSaem().length > 0; }, encerrar: encerrar
  };
})();
