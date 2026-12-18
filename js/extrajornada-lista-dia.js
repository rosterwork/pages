/* ============================================================
   EXTRAJORNADA — a lista de quem está de extra no dia
   A caixa 2 do Editar a extra do dia e do Adicionar, no calendário,
   no painel do dia e na lista dos voluntários da Extrajornada
   (extrajornada-celula.js) e do Extrajornada do menu do dia da Escala
   (escalas-celula-extra.js), com a lista de marcar de quem está no dia
   (geral-lista-dia): no alto, o campo de adicionar (os grupos do painel
   do dia), para quantos forem; embaixo, cada um com a caixa de marcar
   e o nome com o horário, que abre a lista de horários embaixo dele.
   - O escolhido no campo entra na lista já com os horários abertos,
     sem nenhum marcado, e a extra dele só vale com a escolha. Vários
     podem esperar o horário ao mesmo tempo: o clique fora espera por
     todos (o primeiro sem horário abre, com a borda de erro).
   - Desmarcar tira do dia: quem já estava salvo fica riscado no mesmo
     lugar até salvar, e marcar (ou escolher no campo) o traz de volta
     com o horário que estava salvo; o nome dele abre os horários sem
     nenhum marcado, e o escolhido também o traz de volta; quem ainda não
     foi salvo some.
   - Com o pedido aberto, sem o campo: só dá para tirar e mudar.
   Tudo vai ao rascunho do mês (RosterWork.extrajornadaGrade); quem
   abre a caixa faz dela um passo só do Desfazer.
   Não cria HTML (clona moldes) nem escreve estilo (só classList).
   RosterWork.extrajornadaListaDia.criar(uid, k, textos) -> { el, refazer() (pelo rascunho de agora), podeFechar(alvo) (o
   clique fora) }; textos = { titulo, mensagem (a do campo) }, sem eles, os da página Extrajornada; e .temAlguem(uid, k)
   (o item do menu diz Editar; sem ninguém, Adicionar)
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
     grupo, quem ainda tem cota primeiro, depois o pelotão do bloco, depois o nome. fora: os que esperam o horário */
  function nomes(uid, k, fora) {
    var alocs = G().efetivas(), grupos = { querem: [], disp: [], naoQuerem: [] }, lista = [];
    G().voluntarios().forEach(function (m) {
      var g = RW.extrajornadaDia.grupoDe(m, uid, k).nome;
      if (grupos[g] && fora.indexOf(m.cpf) < 0) grupos[g].push({ cpf: m.cpf, grad: m.grad, nome: m.nome, grupo: g, m: m, usou: G().usadas(m.cpf, alocs) });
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

  function criar(uid, k, textos) {
    uid = +uid;
    textos = textos || { titulo: msg().noDia, mensagem: RW.mensagens.geral.listaDia.adicionar };
    var ordem = [];         // todos os que passaram pela lista, no lugar de cada um (ninguém se mexe ao marcar)
    var esperam = [];       // quem veio do campo e ainda não tem horário (o CPF)
    var horario = null;     // os horários abertos embaixo de alguém ({ el, refazer })
    var combo = null, noCampo = '';   // o campo e os nomes que estão nele

    /* ---------- quem está no dia ---------- */

    function temExtra(cpf) { return deExtra(uid, k).some(function (v) { return v.cpf === cpf; }); }
    /* a extra dele salva no dia neste pelotão, ou null */
    function salva(cpf) {
      var b = G().base(cpf, k);
      return b && G().naUnidade(b, uid) && G().blocos(b).length ? b : null;
    }
    /* volta com o horário que estava salvo */
    function voltar(m, b) { G().mudar(m, k, G().blocos(b), b.unidade, b.inicio || null, G().tambemDe(b)); }
    /* a linha de cada um, como a geral-lista-dia pede (v: a extra dele agora); quem não é mais voluntário, só para ler */
    function linhaDe(cpf, v) {
      var m = u().militar(cpf), h = v ? RW.extrajornadaHorarios.faixa(v) : null, sai = !v && esperam.indexOf(cpf) < 0;
      return { chave: cpf, grad: m ? m.grad : '', nome: m ? m.nome : cpf, novo: !salva(cpf), horas: h ? [h] : [],
        marcado: !sai, sai: sai, horarioFixo: !m || (sai && G().travado()), travado: !m,
        dica: sai && m ? RW.mensagens.geral.listaDia.escolherHorarioDe(m.grad + ' ' + m.nome) : '' };
    }
    /* quem está de extra, quem espera o horário e quem estava salvo e saiu no rascunho */
    function linhas() {
      var agora = {}, lista = [];
      function por(cpf, v) { if (!(cpf in agora)) { agora[cpf] = v; if (ordem.indexOf(cpf) < 0) ordem.push(cpf); } }
      deExtra(uid, k).forEach(function (v) { por(v.cpf, v); });
      G().doBloco(uid, k).forEach(function (v) { if (salva(v.cpf)) por(v.cpf, null); });
      esperam.forEach(function (cpf) { por(cpf, null); });
      ordem.forEach(function (cpf) { if (cpf in agora) lista.push(linhaDe(cpf, agora[cpf])); });
      return lista;
    }

    /* ---------- o campo ---------- */

    /* a lista do campo só se refaz quando ela muda (o que se digita nele fica) */
    function preencher() {
      if (!combo) return;
      var lista = nomes(uid, k, esperam);
      var agora = lista.map(function (x) { return x.titulo || x.cpf + x.info; }).join('|');
      if (agora === noCampo) return;
      noCampo = agora;
      combo.preencher(lista);
    }

    function entrar(x) {
      var m = u().militar(x.cpf), b = salva(x.cpf);
      if (!m) return;
      marcarFalta(false);
      noCampo = '';   // o campo volta à mensagem dele
      if (b) { voltar(m, b); refazer(); return; }
      if (esperam.indexOf(x.cpf) < 0) esperam.push(x.cpf);
      refazer();
      lista.abrir(x.cpf);
    }

    /* a caixa de marcar */
    function marcar(cpf, sim) {
      var m = u().militar(cpf), b = salva(cpf);
      if (sim && m && b) voltar(m, b);
      else if (!sim && temExtra(cpf)) C().tirar(uid, k, cpf);
      if (!sim) esperam = esperam.filter(function (x) { return x !== cpf; });
      refazer();
    }

    /* os horários embaixo do nome */
    function abrirHorario(cpf, lugar) {
      horario = C().montarHorario(cpf, uid, k, { naLista: true });
      if (horario) lugar.appendChild(horario.el);
    }

    /* ---------- a lista ---------- */

    function refazer() {
      esperam = esperam.filter(function (cpf) { return !temExtra(cpf); });
      marcarFalta(false);
      lista.refazer();
      if (horario && horario.el.isConnected) horario.refazer(); else horario = null;
      preencher();
    }

    /* o horário que falta escolher: a borda de erro nele e a frase embaixo da lista */
    function marcarFalta(sim) {
      [].forEach.call(lista.el.querySelectorAll('.lista-horarios--falta, .escala-celula-falta'), function (e) {
        if (e.classList.contains('escala-celula-falta')) e.remove(); else e.classList.remove('lista-horarios--falta');
      });
      var nota = sim ? RW.tpl('tpl-escala-nota') : null;
      if (!nota) return;
      if (horario) horario.el.querySelector('.lista-horarios').classList.add('lista-horarios--falta');
      nota.classList.add('nota--erro', 'escala-celula-falta');
      nota.querySelector('.nota-texto').textContent = RW.mensagens.escala.responderOuDesistir;
      lista.el.appendChild(nota);
    }

    /* o clique fora: com alguém sem horário, o primeiro deles abre (o que já está aberto fica) */
    function podeFechar(alvo) {
      if (!esperam.length || (alvo && alvo.closest && alvo.closest('#p3-cancelar, .escala-painel-cancelar'))) return true;
      marcarFalta(false);
      if (esperam.indexOf(lista.aberta()) < 0) lista.abrir(esperam[0]);
      marcarFalta(true);
      return false;
    }

    var campo = C().podePor(k) ? RW.tpl('tpl-extrajornada-adicionar') : null, inp = campo ? campo.querySelector('input') : null;
    if (campo) {
      combo = RW.comboMilitar.criar(inp, campo.querySelector('.dropdown-menu'), {
        atual: function () { return null; },
        aoEscolher: entrar,
        criarItem: item,
        textos: { semNinguem: msg().ninguemParaPor, filtroVazio: msg().ninguemEncontrado, vazio: textos.mensagem }
      });
    }
    var lista = RW.listaDia.criar({ titulo: textos.titulo, campo: campo, linhas: linhas, aoMarcar: marcar, aoHorario: abrirHorario });
    if (!lista) return null;
    preencher();
    /* sem ninguém no dia, o cursor fica no campo e os nomes abrem no clique, ao digitar ou com a seta (com a caixa na
       tela, que quem chamou põe agora; no celular, nada) */
    if (campo && !linhas().length && !RW.celular()) requestAnimationFrame(function () {
      RW.caixaFlutuante.quandoParada(lista.el, function () { if (inp.isConnected && !inp.disabled && !linhas().length) inp.focus(); });
    });
    return { el: lista.el, refazer: refazer, podeFechar: podeFechar };
  }

  RW.extrajornadaListaDia = { criar: criar, temAlguem: function (uid, k) { return deExtra(uid, k).length > 0; } };
})();
