/* ============================================================
   ESCALAS — o Horário do dia do Mudar o horário e onde fica do
   militar (só admin)
   A primeira linha da caixa do menu da linha do Dia
   (escalas-painel-funcoes.js), com o título na linha do X: o nome do
   horário (24 horas ou, sem ele, também com mais de um horário, o
   Personalizado) e as horas do serviço dele no dia. O clique abre
   embaixo, no bloco aberto, a lista de horários do serviço e a
   pergunta do banco de horas, com o Motivo da folga, quando vale: a
   conta, a lista e a pergunta são as do Mudar o horário do serviço da
   célula da grade (escalas-painel-horario-dia.js › criar e
   escalas-celula-editar-acoes.js › horarioNoCartao). Com a lista
   aberta, a linha não repete as horas. O clique em outro lugar da
   caixa fecha a lista, guardando; a pergunta do horário que mudou
   continua à vista.
   O dia e as funções vão juntos ao rascunho, num passo só: primeiro
   as funções, depois o dia, que corta delas as horas que saíram. A
   função em que o administrador não mexeu fica com o sistema: as
   horas dela são as que a prévia do dia disser (os pontinhos até ela
   chegar). A em que ele mexeu fica como ele deixou, só com as horas
   que continuam no dia; sem nenhuma, volta a ser do sistema. A função
   não aumenta o dia. O Esc volta o dia e as funções a como estavam
   quando a lista abriu.
   De extra, vindo de outro dia, em outra unidade ou com mais de um
   serviço no dia, o horário fica travado, com a dica do porquê, e só
   as funções mudam.
   API: RosterWork.escalasPainelFuncoesDia.{ criar(a) (a linha na caixa
   a, do escalas-painel-funcoes.js), resposta(a) (a mudança do dia
   para o rascunho: { fn, travado }), noDia(a, faixas) (só as horas que
   são do dia), esc(a) (true quando o Esc fechou a lista) }
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var conta = 0;   // o id do que abre embaixo da linha

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function C() { return RosterWork.escalasPainelFuncoesCadeado; }
  function acoes() { return RosterWork.escalasCelulaAcoes; }
  function msg() { return RosterWork.mensagens.escala; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }

  /* ---------- as horas ---------- */

  /* das faixas dadas, só as horas que são do dia dele */
  function noDia(a, faixas) {
    var H = ed().horas, r = [];
    faixas.forEach(function (f) { a.servico.forEach(function (w) { var x = H.cruza(f, w); if (x) r.push(x); }); });
    return H.uniao(r);
  }
  function periodosNoDia(a, periodos) {
    var H = ed().horas;
    return noDia(a, periodos.map(H.faixa)).map(H.periodo);
  }

  /* por que o horário do dia não muda aqui */
  function porque(cpf) {
    var mil = ed().militarDoDia(cpf), T = L().horarioDiaTravado;
    function tem(origem) { return !!mil && mil.janelas.some(function (j) { return j.origem === origem; }); }
    return tem('extra') ? T.extra : tem('mudanca') ? T.mudanca : mil && mil.remanejado ? T.remanejado : T.varios;
  }

  /* ---------- o desenho ---------- */

  function pintar(a) {
    var d = a.dia, H = ed().horas, periodos = a.servico.map(H.periodo);
    var inteiro = RosterWork.listaHorarios.turnosServico().filter(function (t) {
      return t.inicio === t.fim && JSON.stringify([H.faixa({ hi: t.inicio, hf: t.fim })]) === JSON.stringify(a.servico);
    })[0];
    d.texto.textContent = inteiro ? inteiro.nome : msg().horarioPersonalizado;
    d.horas.textContent = '';
    periodos.forEach(function (p) { var h = RosterWork.escalasPainel.pecas.hora(p); if (h) d.horas.appendChild(h); });
  }

  /* embaixo da linha: com a lista aberta, ela e a pergunta, quando vale; fechada, só a pergunta do horário que mudou.
     oQue: o que foi mudado na lista ('campos', que ficam como estão, ou 'lista') */
  function desenhar(a, oQue) {
    var d = a.dia, c = d.sessao.calcular(), aberta = !!d.foto, cartao = RosterWork.tpl('tpl-escala-celula-cartao');
    d.nome.setAttribute('aria-expanded', aberta ? 'true' : 'false');
    d.abaixo.classList.toggle('oculto', !cartao || !(aberta || (c.mudou && c.pergunta)));
    if (!cartao) return;
    acoes().horarioNoCartao(cartao, d.sessao, ed().iso(), function (que) { mudou(a, que); }, motivo(a));
    acoes().porCartao(d.abaixo, cartao, oQue);
    d.abaixo.querySelector('.escala-celula-cartao-horario').classList.toggle('oculto', !aberta);
  }
  function motivo(a) {
    var est = a.dia.sessao.est;
    return { valor: est.motivo, aoMudar: function (texto) { est.motivo = texto; a.aoRascunho(); }, aoEnter: function () {
      RosterWork.escalasPainelAoLado.fechar();
      if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns();
    } };
  }

  /* ---------- as escolhas ---------- */

  /* a caixa quando a lista abriu: o dia e as funções (o Esc volta a ela, e cada horário escolhido corta as funções dela) */
  function guardar(a) {
    var est = a.dia.sessao.est;
    return { servico: a.servico, periodos: est.periodos.map(copiar), banco: est.banco, motivo: est.motivo, refaz: a.refaz,
      grupos: a.grupos, linhas: a.linhas, presos: a.presos, estados: a.linhas.map(function (l) { return Object.assign({}, l); }) };
  }
  function voltarFuncoes(a) {
    var f = a.dia.foto;
    a.servico = f.servico;
    a.refaz = f.refaz;
    a.grupos = f.grupos;
    a.linhas = f.linhas;
    a.presos = f.presos;
    a.linhas.forEach(function (l, i) {
      Object.keys(l).forEach(function (k) { if (!(k in f.estados[i])) delete l[k]; });
      Object.assign(l, f.estados[i]);
    });
    /* a prévia pedida antes não vale mais */
    a.leitura++;
    a.esperandoDia = false;
  }

  /* mudou(a): a resposta da pergunta; com oQue, um horário da lista */
  function mudou(a, oQue) {
    var d = a.dia;
    if (!a.naTela()) return;
    if (!oQue) { a.aoRascunho(); return; }
    var c = d.sessao.calcular();
    voltarFuncoes(a);
    if (c.ok && JSON.stringify(c.f) !== JSON.stringify(a.servico)) {
      a.servico = c.f;
      a.refaz = true;
      a.esperandoDia = true;
      cortar(a);
    }
    pintar(a);
    desenhar(a, oQue);
    a.mudou();
  }

  /* as funções no dia novo. A que o administrador não mexeu espera a prévia, por enquanto só com as horas que continuam no
     dia (nada dela vai ao rascunho); a que ele mexeu continua como ele deixou, nessas horas, contada sobre a função de
     quando a caixa abriu */
  function cortar(a) {
    a.presos = a.presos.map(function (p) { return { posto: p.posto, faixas: noDia(a, p.faixas) }; });
    a.linhas.forEach(function (l) {
      if (l.papeis) l.papeis = l.papeis.map(function (p) { return { funcao: p.funcao, faixas: noDia(a, p.faixas) }; });
      if (l.fixa || !C().mexida(l, a.horaMudou)) { if (l.m || l.fixa) doSistema(a, l); return; }
      var antes = a.deAntes[C().chave(l)];
      if (antes && antes.length === 1) { l.m = antes[0].m; l.original = antes[0].original.map(copiar); }
      if (!l.marcada) return;
      var fica = periodosNoDia(a, l.valido);
      if (fica.length) { l.periodos = fica; l.valido = fica.map(copiar); return; }
      l.trava = '';
      l.mexeu = false;
      l.levada = false;
      doSistema(a, l);
    });
  }
  function doSistema(a, l) {
    l.original = periodosNoDia(a, l.original);
    l.periodos = l.original.map(copiar);
    l.valido = l.original.map(copiar);
    l.esperando = true;
    if (l.fixa) return;
    if (!l.original.length) l.m = null;
    l.marcada = !!l.m;
  }

  /* ---------- abrir e fechar a lista ---------- */

  function abrir(a) {
    if (a.conferindo || !a.naTela()) return;
    a.dia.foto = guardar(a);
    desenhar(a);
  }
  function fechar(a) {
    a.dia.foto = null;
    desenhar(a);
  }
  /* o Esc com a lista aberta fecha só ela: o dia e as funções voltam a como estavam quando ela abriu */
  function esc(a) {
    var d = a.dia, f = d && d.foto;
    if (!f) return false;
    var est = d.sessao.est, mexeu = JSON.stringify([f.periodos, f.banco, f.motivo]) !== JSON.stringify([est.periodos, est.banco, est.motivo]);
    est.periodos = f.periodos;
    est.banco = f.banco;
    est.motivo = f.motivo;
    if (mexeu) voltarFuncoes(a);
    fechar(a);
    if (mexeu) { pintar(a); a.mudou(); }
    d.nome.focus();
    return true;
  }

  function criar(a) {
    var el = a.el.querySelector('.escala-funcoes-dia');
    function peca(nome) { return el.querySelector('.escala-funcoes-' + nome); }
    var d = a.dia = { el: el, nome: peca('nome'), texto: peca('texto'), horas: peca('horas'), abaixo: peca('abaixo'),
      sessao: RosterWork.escalasPainelHorarioDia.criar(a.cpf), foto: null };
    a.el.classList.add('escala-funcoes--com-dia');
    el.classList.remove('oculto');
    a.el.querySelector('.escala-funcoes-titulo-dia').classList.remove('oculto');
    d.abaixo.id = 'escala-funcoes-dia-abaixo-' + (++conta);
    d.nome.setAttribute('aria-controls', d.abaixo.id);
    d.nome.disabled = !d.sessao;
    d.nome.setAttribute('data-dica', d.sessao ? L().funcoesHorarioDica(true) : porque(a.cpf));
    pintar(a);
    if (!d.sessao) return;
    d.nome.addEventListener('click', function () { if (d.foto) fechar(a); else abrir(a); });
    /* o horário escolhido embaixo não é a escolha do menu em volta, que fecharia com ela: o clique para aqui */
    d.abaixo.addEventListener('click', function (ev) { if (ev.target.closest('[role="menuitemradio"]')) ev.stopPropagation(); });
    /* o clique em outro lugar da caixa fecha a lista e segue para o que foi clicado */
    a.el.addEventListener('click', function (ev) { if (d.foto && !el.contains(ev.target)) fechar(a); }, true);
    /* as horas livres do pontual chegam com a lista à vista */
    d.sessao.lerLivres(function () { if (a.naTela() && d.foto) desenhar(a, 'lista'); });
  }

  function resposta(a) { return a.dia && a.dia.sessao ? a.dia.sessao.resposta() : { fn: null, travado: false }; }

  window.RosterWork.escalasPainelFuncoesDia = { criar: criar, resposta: resposta, noDia: noDia, esc: esc };
})();
