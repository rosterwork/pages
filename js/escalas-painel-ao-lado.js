/* ============================================================
   ESCALAS — o menu ao lado do menu da linha do Dia (só admin)
   O Editar funções (escalas-painel-funcoes.js) e o Mudar onde fica do
   estagiário (escalas-estagio-posto.js) abrem, no clique do item do
   menu da linha (escalas-painel-linha-menu.js), um menu ao lado dele,
   que fica aberto. Aqui mora o abrir e o fechar dos dois, com o mesmo
   código:
   - no computador, colado no menu da linha (cobre 4px da borda), com a
     primeira pergunta na altura do item, pelo geral-flutuante (à
     esquerda sem espaço); no celular, embaixo do item, dentro do menu
     (o CSS);
   - a resposta vai ao rascunho ao vivo (escalas-painel-editar.js ›
     comecarVivo e aoVivo); ao fechar, tudo vira um passo só do desfazer
     e a lista mostra o dia como vai ficar;
   - fecha pelo clique fora, guardando (com mudança, o clique só fecha,
     e o menu da linha fecha junto: o rodapé largo fecha e faz; enquanto
     o banco confere, o clique espera; no menu da linha, o item faz o
     que é dele e o resto do clique fecha este), pelo clique de novo no
     item e junto com o menu da linha. O X do alto (no computador) e o
     Esc desistem: o que foi feito nele sai e o dia volta a como estava
     quando ele abriu; o X fecha também o menu da linha, e o Esc só
     este (a lista aberta de um campo fecha antes; o foco volta ao
     item), como a caixa 2 da célula (Guia visual › Menu suspenso › O
     que abre ao lado).
   Um aberto por vez.
   API: RosterWork.escalasPainelAoLado
     abrir(item, el, opcoes) -> true quando abriu (item = o do menu da
       linha, el = o menu, do molde). opcoes = { alinhar (a peça que
       fica na altura do item), montar() (depois de el entrar na tela e
       o rascunho ao vivo começar), ocupado() (true enquanto o banco
       confere), esc() (true quando o Esc fechou algo de dentro dele),
       aoFechar(modo) (antes de o rascunho ao vivo terminar) }
     fechar(modo): sem modo, a mudança fica (um passo do desfazer) e a
       lista mostra o dia como vai ficar; 'guardar', fica sem redesenhar
       (quem chama redesenha); 'largar', sai sem guardar (depois de
       salvar ou descartar); 'desistir' (o X e o Esc), o dia volta a
       como estava quando ele abriu
     abertoEm(item)
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  /* o menu aberto: { item, el, dd (o menu da linha), op, desligar, observador } */
  var aberto = null;

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function celular() { return document.documentElement.hasAttribute('data-celular'); }

  function abrir(item, el, opcoes) {
    fechar();
    var api = ed(), dd = item && item.closest('.dropdown'), menu = item && item.closest('.dropdown-menu');
    if (!el || !dd || !menu || !api.livre() || api.carregando()) return false;
    /* o cartão de outra linha aberto (o Pôr um militar aqui) fecha antes pelo clique fora dele */
    if (RosterWork.escalasPainelLinha && RosterWork.escalasPainelLinha.aberta()) return false;
    var a = { item: item, el: el, dd: dd, op: opcoes || {} };
    aberto = a;
    item.setAttribute('aria-expanded', 'true');
    item.insertAdjacentElement('afterend', el);
    api.comecarVivo();
    if (a.op.montar) a.op.montar();
    /* o X do alto (o dele, não o do menu do horário que abre dentro): desiste e fecha também o menu da linha */
    var x = el.querySelector('.escala-ao-lado-cabeca .escala-ao-lado-fechar');
    if (x) x.addEventListener('click', function () {
      if (aberto !== a) return;
      fechar('desistir');
      if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns();
    });
    /* no computador, colado no menu da linha, com a primeira pergunta na altura do item; no celular, embaixo do item */
    if (!celular() && RosterWork.flutuante) {
      var alvo = a.op.alinhar || el;
      a.desligar = RosterWork.flutuante.ancorar(menu, el, {
        lado: 'direita', distancia: -4, alinhar: item,
        deslocar: function () { return alvo === el ? 0 : -(alvo.offsetTop + el.clientTop); },
        aoSair: function () { if (aberto === a) fechar(); }
      });
    }
    /* o menu da linha que fecha (o clique fora, o Esc dele, um redesenho) leva este junto */
    if (window.MutationObserver) {
      a.observador = new MutationObserver(function () { if (aberto === a && !dd.classList.contains('dropdown--aberto')) fechar(); });
      a.observador.observe(dd, { attributes: true, attributeFilter: ['class'] });
    }
    document.addEventListener('click', aoClicarFora, true);
    window.addEventListener('keydown', aoTeclar, true);
    return true;
  }

  function fechar(modo) {
    var a = aberto;
    if (!a) return;
    aberto = null;
    if (a.op.aoFechar) a.op.aoFechar(modo);
    if (a.desligar) a.desligar();
    if (a.observador) a.observador.disconnect();
    document.removeEventListener('click', aoClicarFora, true);
    window.removeEventListener('keydown', aoTeclar, true);
    /* as listas abertas dos campos fecham (o menu da linha fica) */
    if (RosterWork.fecharDropdowns && a.item.isConnected) RosterWork.fecharDropdowns(a.item);
    a.el.remove();
    a.item.setAttribute('aria-expanded', 'false');
    var api = ed();
    if (modo === 'largar') { api.largarVivo(); return; }
    /* desistir: o rascunho volta à foto de quando ele abriu; a lista ainda mostra esse dia (ela só se refaz ao fechar
       com mudança), então não se refaz */
    if (modo === 'desistir') { api.aoVivo(null, false); api.terminarVivo(); return; }
    if (api.terminarVivo() && modo !== 'guardar') api.redesenhar();
  }

  /* o clique fora deste menu: ele fecha, guardando. No menu da linha, o item faz o que é dele (escalas-painel-linha-menu.js
     › fazer) e o resto do clique fecha só este. Fora dos dois, com mudança, o clique só fecha, e o menu da linha fecha
     junto (o rodapé largo fecha e faz). Enquanto o banco confere, o clique espera; a janela de aviso não fecha nada */
  function aoClicarFora(ev) {
    var a = aberto, t = ev.target;
    if (!a || !t || !t.closest || !document.contains(t) || a.el.contains(t) || t.closest('.modal-veu')) return;
    var ocupado = !!(a.op.ocupado && a.op.ocupado());
    if (a.dd.contains(t)) { if (!t.closest('.dropdown-item') && !ocupado) fechar(); return; }
    if (ocupado) { ev.stopPropagation(); ev.preventDefault(); return; }
    var noRodape = !!t.closest('.rodape--largo'), mudou = ed().vivoMudou();
    fechar();
    if (!mudou || noRodape) return;
    if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns();
    ev.stopPropagation();
    ev.preventDefault();
  }

  /* o Esc: a lista aberta de um campo fecha primeiro (geral-dropdown); depois, o que o menu tem aberto dentro dele (o
     menu do horário do Editar funções, desistindo do horário); depois, este menu, desistindo, com o foco de volta no
     item. O menu da linha fica (o outro Esc fecha) */
  function aoTeclar(ev) {
    var a = aberto;
    if (ev.key !== 'Escape' || !a || document.querySelector('.modal-veu--aberto')) return;
    if (a.el.querySelector('.dropdown--aberto')) return;
    ev.stopPropagation();
    ev.preventDefault();
    if (a.op.esc && a.op.esc()) return;
    fechar('desistir');
    if (a.item.isConnected && a.dd.classList.contains('dropdown--aberto')) a.item.focus();
  }

  window.RosterWork.escalasPainelAoLado = {
    abrir: abrir,
    fechar: fechar,
    abertoEm: function (item) { return !!aberto && aberto.item === item; }
  };
})();
