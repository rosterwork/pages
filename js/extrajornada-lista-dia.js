/* ============================================================
   EXTRAJORNADA — a lista de quem está de extra no dia
   A caixa 2 do Editar a extra do dia e do Adicionar, no calendário,
   no painel do dia e na lista dos voluntários da Extrajornada
   (extrajornada-celula.js) e na Escala (escalas-celula-extra.js), com
   a lista de quem está no dia (geral-lista-dia): no alto, o campo de
   adicionar (os grupos do painel do dia; sem ninguém no dia, já
   aberto); embaixo, cada um com o horário, que abre a lista de
   horários embaixo dele, e a lixeira.
   - O escolhido no campo entra na lista já com os horários abertos,
     sem nenhum marcado, e a extra dele só vale com a escolha: até lá,
     o clique fora espera (os horários ficam com a borda de erro), e
     escolher outro nome ou abrir o horário de outro o tira. Quem foi
     tirado e volta pelo campo volta com o horário que estava salvo.
   - Com o pedido aberto, sem o campo: só dá para tirar e mudar.
   - O Adicionar da lista Editar os militares do dia do painel da Escala
     (escalas-painel-militares-dia.js): só quem entra, um por vez, com os
     nomes à vista na caixa até escolher (soNovos).
   Tudo vai ao rascunho do mês (RosterWork.extrajornadaGrade); quem
   abre a caixa faz dela um passo só do Desfazer.
   Não cria HTML (clona moldes) nem escreve estilo (só classList).
   RosterWork.extrajornadaListaDia.criar(uid, k, soNovos) -> { el, refazer() (pelo rascunho de agora), podeFechar(alvo) (o
   clique fora) }, .temAlguem(uid, k) (o item do menu diz Editar; sem ninguém, Adicionar) e .linhas(uid, k) (as de quem
   está de extra, como a geral-lista-dia pede)
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function msg() { return RW.mensagens.extrajornada.org; }
  function u() { return RW.extrajornadaUtil; }
  function G() { return RW.extrajornadaGrade; }
  function C() { return RW.extrajornadaCelula; }

  /* um nome do campo: a bolinha do pedido, o posto e o nome; à direita, o pelotão, as cotas e o posto na Op. Verão */
  function item(x) {
    var el = RW.tpl('tpl-extrajornada-adicionar-item');
    var ponto = el.querySelector('.extrajornada-painel-ponto');
    if (x.grupo === 'querem') ponto.classList.add('extrajornada-painel-ponto--quer');
    if (x.grupo === 'naoQuerem') ponto.classList.add('extrajornada-painel-ponto--nao');
    el.querySelector('.combo-militar-grad').textContent = x.grad || '';
    el.querySelector('.combo-militar-guerra').textContent = x.nome || '';
    el.querySelector('.combo-militar-info').textContent = x.info;
    return el;
  }

  /* os nomes do campo: os grupos do painel do dia (quem já está no dia ou não pode fica fora), todos abertos; em cada
     grupo, quem ainda tem cota primeiro, depois o pelotão do bloco, depois o nome. fora: quem já está na lista */
  function nomes(uid, k, fora) {
    var alocs = G().efetivas(), grupos = { querem: [], disp: [], naoQuerem: [] }, lista = [];
    G().voluntarios().forEach(function (m) {
      var g = RW.extrajornadaDia.grupoDe(m, uid, k).nome;
      if (grupos[g] && m.cpf !== fora) grupos[g].push({ cpf: m.cpf, grad: m.grad, nome: m.nome, grupo: g, m: m, usou: G().usadas(m.cpf, alocs) });
    });
    ['querem', 'disp', 'naoQuerem'].forEach(function (g) {
      if (!grupos[g].length) return;
      grupos[g].sort(function (x, y) {
        var temX = x.usou < (x.m.concedidas || 0), temY = y.usou < (y.m.concedidas || 0);
        return (temY - temX) || ((y.m.unidade_id === uid) - (x.m.unidade_id === uid)) || x.nome.localeCompare(y.nome);
      });
      lista.push({ titulo: msg().grupos[g], aberto: true });
      grupos[g].forEach(function (x) {
        x.info = ((u().unidade(x.m.unidade_id) || {}).nome || '') + ' · ' + msg().deCotas(x.usou, x.m.concedidas || 0);
        /* o posto na Op. Verão no dia: a extra só fora desse horário */
        var praia = G().horasServico(x.m, k).filter(function (p) { return p.op; });
        if (praia.length) x.info += ' · ' + msg().opVeraoCurto(praia.map(function (p) { return [RW.horario.curta(p.hi), RW.horario.curta(p.hf)]; }));
        lista.push(x);
      });
    });
    return lista;
  }

  /* quem está de extra no pelotão no dia, pelo rascunho do mês lido */
  function deExtra(uid, k) { return G().doBloco(+uid, k).filter(function (v) { return G().blocos(v).length > 0; }); }

  /* a linha de cada um, como a geral-lista-dia pede; quem não é mais voluntário, só para ler */
  function linhaDe(uid, k, cpf, v) {
    var m = u().militar(cpf), b = G().base(cpf, k), h = v ? RW.extrajornadaHorarios.faixa(v) : null;
    return { chave: cpf, grad: m ? m.grad : '', nome: m ? m.nome : cpf, novo: !b || !G().naUnidade(b, uid), horas: h ? [h] : [],
      horarioFixo: !m, semTirar: !m };
  }
  function linhasDe(uid, k) { return deExtra(uid, k).map(function (v) { return linhaDe(uid, k, v.cpf, v); }); }

  function criar(uid, k, soNovos) {
    uid = +uid;
    var entraram = [];      // no Adicionar, quem entrou por ele (o CPF)
    var escolhido = null;   // quem veio do campo e ainda não tem horário (o CPF)
    var horario = null;     // os horários abertos embaixo de alguém ({ el, refazer })
    var combo = null, noCampo = '';   // o campo e os nomes que estão nele

    /* ---------- quem está no dia ---------- */

    function temExtra(cpf) { return deExtra(uid, k).some(function (v) { return v.cpf === cpf; }); }
    function linhas() {
      var l = linhasDe(uid, k).filter(function (x) { return !soNovos || entraram.indexOf(x.chave) >= 0; });
      return escolhido ? l.concat([linhaDe(uid, k, escolhido, null)]) : l;
    }

    /* ---------- o campo ---------- */

    /* a lista do campo só se refaz quando ela muda (o que se digita nele fica) */
    function preencher() {
      if (!combo) return;
      var lista = nomes(uid, k, escolhido);
      var agora = lista.map(function (x) { return x.titulo || x.cpf + x.info; }).join('|');
      if (agora === noCampo) return;
      noCampo = agora;
      combo.preencher(lista);
    }

    function entrar(x) {
      var m = u().militar(x.cpf), b = G().base(x.cpf, k);
      if (!m) return;
      marcarFalta(false);
      escolhido = null;
      entraram = [x.cpf];
      noCampo = '';   // o campo volta ao Adicionar militar
      if (b && G().naUnidade(b, uid) && G().blocos(b).length) { G().mudar(m, k, G().blocos(b), b.unidade, b.inicio || null, G().tambemDe(b)); refazer(); return; }
      escolhido = x.cpf;
      refazer();
      lista.abrir(x.cpf);
    }

    function tirar(cpf) {
      if (cpf === escolhido) escolhido = null;
      else C().tirar(uid, k, cpf);
      refazer();
    }

    /* os horários embaixo do nome; abrindo os de outro, o escolhido sem horário sai */
    function abrirHorario(cpf, lugar) {
      if (escolhido && escolhido !== cpf) { escolhido = null; refazer(); }
      horario = C().montarHorario(cpf, uid, k, { naLista: true });
      if (horario) lugar.appendChild(horario.el);
    }

    /* ---------- a lista ---------- */

    function refazer() {
      if (escolhido && temExtra(escolhido)) escolhido = null;
      if (!escolhido) marcarFalta(false);
      lista.refazer();
      if (horario && horario.el.isConnected) horario.refazer(); else horario = null;
      preencher();
    }

    /* o horário que falta escolher: a borda de erro nele e a frase embaixo da lista */
    function marcarFalta(sim) {
      [].forEach.call(lista.el.querySelectorAll('.extrajornada-horarios--falta, .escala-celula-falta'), function (e) {
        if (e.classList.contains('escala-celula-falta')) e.remove(); else e.classList.remove('extrajornada-horarios--falta');
      });
      var nota = sim ? RW.tpl('tpl-escala-nota') : null;
      if (!nota) return;
      if (horario) horario.el.querySelector('.extrajornada-horarios').classList.add('extrajornada-horarios--falta');
      nota.classList.add('nota--erro', 'escala-celula-falta');
      nota.querySelector('.nota-texto').textContent = RW.mensagens.escala.responderOuDesistir;
      lista.el.appendChild(nota);
    }

    function podeFechar(alvo) {
      if (!escolhido || (alvo && alvo.closest && alvo.closest('#p3-cancelar, .escala-painel-cancelar'))) return true;
      marcarFalta(true);
      return false;
    }

    var campo = C().podePor(k) ? RW.tpl('tpl-extrajornada-adicionar') : null, inp = campo ? campo.querySelector('input') : null;
    if (campo) {
      combo = RW.comboMilitar.criar(inp, campo.querySelector('.dropdown-menu'), {
        atual: function () { return null; },
        aoEscolher: entrar,
        criarItem: item,
        textos: { semNinguem: msg().ninguemParaPor, filtroVazio: msg().ninguemEncontrado, vazio: soNovos && !RW.celular() ? RW.mensagens.geral.listaDia.pesquisar : RW.mensagens.geral.listaDia.adicionar }
      });
    }
    var lista = RW.listaDia.criar({ titulo: soNovos ? msg().adicionarNoDia : msg().noDia, campo: campo, linhas: linhas, aoRemover: tirar,
      aoHorario: abrirHorario, umPorVez: !!soNovos });
    if (!lista) return null;
    preencher();
    /* sem ninguém no dia, o cursor fica no campo e os nomes abrem no clique, ao digitar ou com a seta (com a caixa na
       tela, que quem chamou põe agora; no celular, nada) */
    if (campo && !linhas().length && !RW.celular()) requestAnimationFrame(function () {
      RW.caixaFlutuante.quandoParada(lista.el, function () { if (inp.isConnected && !inp.disabled && !linhas().length) inp.focus(); });
    });
    return { el: lista.el, refazer: refazer, podeFechar: podeFechar };
  }

  RW.extrajornadaListaDia = { criar: criar, linhas: linhasDe, temAlguem: function (uid, k) { return deExtra(uid, k).length > 0; } };
})();
