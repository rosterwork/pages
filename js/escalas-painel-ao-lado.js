/* ============================================================
   ESCALAS — o menu ao lado do menu da linha do Dia (só admin)
   O Editar onde fica (escalas-painel-funcoes.js), o Mudar onde fica do
   estagiário (escalas-estagio-posto.js), as perguntas da caixa 2 da
   célula da grade (escalas-painel-ao-lado-caixa.js) e o cartão do Pôr
   um militar aqui e do horário do estagiário (escalas-painel-linha.js)
   abrem, no clique do item do menu da linha
   (escalas-painel-linha-menu.js), ao lado dele, que fica aberto; o
   mesmo nos menus do nome do posto e do Editar (o Editar os militares,
   escalas-painel-posto-militares.js, e as perguntas da viatura,
   escalas-painel-viatura-perguntas.js). Fora de um menu (o clique no
   nome da função, o Editar os militares só com ela), a caixa abre
   sozinha, ao lado do nome (à esquerda dele, fora do painel); no
   celular, embaixo do bloco da função. Os botões da lista Editar os
   militares do dia (escalas-painel-militares-dia.js) abrem a caixa
   embaixo deles (embaixo). Aqui mora o abrir e o fechar
   de todos, com o mesmo código:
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
     que é dele, e o outro item que abre ao lado troca este, com o menu
     da linha aberto: trocar; o resto do clique fecha este), pelo clique
     de novo no item e junto com o menu da linha. O X do alto (no computador) e o
     Esc desistem: o que foi feito nele sai e o dia volta a como estava
     quando ele abriu; o X fecha também o menu da linha, e o Esc só
     este (a lista aberta de um campo fecha antes; o foco volta ao
     item), como a caixa 2 da célula (Guia visual › Menu suspenso › O
     que abre ao lado).
   Um aberto por vez.
   API: RosterWork.escalasPainelAoLado
     abrir(item, el, opcoes) -> true quando abriu (item = o do menu, ou
       o nome da função ou o botão, fora de um menu; el = o menu, do
       molde, ou a caixa 2). opcoes = { depois (fora de um menu: el
       entra depois dele; sem ele, depois do item), embaixo (abre
       embaixo do item, pela direita dele), alinhar (a peça que
       fica na altura do item), montar() (depois de el entrar na tela e
       o rascunho ao vivo começar), ocupado() (true enquanto o banco
       confere), esc() (true quando o Esc fechou algo de dentro dele),
       aoFechar(modo) (antes de o rascunho ao vivo terminar),
       vivoProprio (o rascunho ao vivo é de quem abriu: aqui ele não
       começa nem termina; aoFechar(modo) faz), podeFechar(alvo) (false:
       a resposta pela metade, o clique fora espera), mudou() (true: ele
       mudou outro rascunho, como o da extra, e o clique fora só fecha) }
     fechar(modo): sem modo, a mudança fica (um passo do desfazer) e a
       lista mostra o dia como vai ficar; 'guardar', fica sem redesenhar
       (quem chama redesenha); 'largar', sai sem guardar (depois de
       salvar ou descartar); 'desistir' (o X e o Esc), o dia volta a
       como estava quando ele abriu
     trocar(): fecha o aberto para outro item do mesmo menu da linha
       abrir (o abrir já faz): o que foi respondido fica no rascunho, o
       menu da linha fica, e a lista se refaz quando o de agora fecha
       mostrando o dia ou quando o menu da linha fecha (como na caixa
       da célula, onde a caixa 1 fica)
     aberto(), abertoEm(item)
   Com ele aberto, a lista do painel não se refaz com a prévia que chega:
   ela espera ele fechar (escalas-painel-editar.js › perguntaFechou).
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  /* o menu aberto: { item, el, dd (o menu da linha; nulo fora de um menu), op, desligar, observador } */
  var aberto = null;
  /* a troca de item no mesmo menu da linha (como na caixa da célula, onde a caixa 1 fica): a mudança do de antes fica no
     rascunho sem refazer a lista, que se refaz quando o de agora fecha mostrando o dia ou quando o menu da linha fecha.
     { dd, observador } */
  var pendente = null;

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function celular() { return document.documentElement.hasAttribute('data-celular'); }

  /* o aberto fecha para outro item do mesmo menu abrir: o que foi respondido fica, e o menu da linha também */
  function trocar() {
    var a = aberto;
    if (!a) return;
    var mudou = !!pendente || ed().vivoMudou();
    fechar('guardar');
    if (mudou && a.dd && a.dd.isConnected) guardarPendente(a.dd);
  }
  function guardarPendente(dd) {
    largarPendente();
    var p = { dd: dd };
    if (window.MutationObserver) {
      p.observador = new MutationObserver(function () { if (!aberto && !dd.classList.contains('dropdown--aberto')) refazerPendente(); });
      p.observador.observe(dd, { attributes: true, attributeFilter: ['class'] });
    }
    pendente = p;
  }
  function largarPendente() {
    if (pendente && pendente.observador) pendente.observador.disconnect();
    pendente = null;
  }
  /* a lista mostra a mudança guardada (se ainda não se refez) */
  function refazerPendente() {
    if (!pendente) return;
    var dd = pendente.dd;
    largarPendente();
    if (dd.isConnected) ed().redesenhar();
  }

  function abrir(item, el, opcoes) {
    trocar();
    var api = ed(), dd = item && item.isConnected ? item.closest('.dropdown') : null, menu = dd && item.closest('.dropdown-menu');
    if (!el || !item || !item.isConnected || !api.livre() || api.carregando()) return false;
    var a = { item: item, el: el, dd: menu ? dd : null, op: opcoes || {} };
    aberto = a;
    item.setAttribute('aria-expanded', 'true');
    (a.dd ? item : a.op.depois || item).insertAdjacentElement('afterend', el);
    if (!a.op.vivoProprio) api.comecarVivo();
    if (a.op.montar) a.op.montar();
    /* o X do alto (o dele, não o do menu do horário que abre dentro; na caixa 2, o da caixa): desiste e fecha também o
       menu da linha */
    var x = el.querySelector('.escala-ao-lado-cabeca .escala-ao-lado-fechar, .caixa-flutuante-cabeca .caixa-flutuante-fechar');
    if (x) x.addEventListener('click', function () {
      if (aberto !== a) return;
      fechar('desistir');
      if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns();
    });
    /* no computador, colado no menu da linha, com a primeira pergunta na altura do item (fora de um menu, à esquerda do
       item, a 8px); no celular, embaixo do item (fora de um menu, do bloco dele, pelo CSS) */
    if (!celular() && RosterWork.flutuante && a.op.embaixo) {
      a.desligar = RosterWork.flutuante.ancorar(item, el, { alinharDireita: true, aoSair: function () { if (aberto === a) fechar(); } });
    } else if (!celular() && RosterWork.flutuante) {
      var alvo = a.op.alinhar || el;
      a.desligar = RosterWork.flutuante.ancorar(a.dd ? menu : item, el, {
        lado: 'direita', distancia: a.dd ? -4 : 8, preferirEsquerda: !a.dd, alinhar: item,
        deslocar: function () { return alvo === el ? 0 : -(alvo.offsetTop + el.clientTop); },
        aoSair: function () { if (aberto === a) fechar(); }
      });
    }
    /* o menu da linha que fecha (o clique fora, o Esc dele, um redesenho) leva este junto */
    if (a.dd && window.MutationObserver) {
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
    if (!a.op.vivoProprio) terminarVivo(modo);   // senão, o rascunho é de quem abriu (aoFechar)
    /* a mudança de um item de antes: a lista se refaz agora (se este não a refez); no desistir, o menu da linha fica, e
       ela se refaz quando ele fechar; 'guardar' e 'largar': quem chama refaz */
    if (modo === 'guardar' || modo === 'largar') largarPendente();
    else if (modo !== 'desistir') refazerPendente();
    /* a prévia que chegou com ele aberto (a lista esperou) */
    ed().perguntaFechou();
  }
  function terminarVivo(modo) {
    var api = ed();
    if (modo === 'largar') { api.largarVivo(); return; }
    /* desistir: o rascunho volta à foto de quando ele abriu; a lista ainda mostra esse dia (ela só se refaz ao fechar
       com mudança), então não se refaz */
    if (modo === 'desistir') { api.aoVivo(null, false); api.terminarVivo(); return; }
    if (api.terminarVivo() && modo !== 'guardar') api.redesenhar();
  }

  /* o clique fora deste menu: ele fecha, guardando. No item que o abriu, o item faz o que é dele (o clique de novo fecha);
     no resto do menu da linha, o item faz o que é dele (escalas-painel-linha-menu.js › fazer) e o resto do clique fecha
     só este. Fora dos dois, com mudança, o clique só fecha, e o menu da linha fecha
     junto (o rodapé largo fecha e faz). Enquanto o banco confere, o clique espera; a janela de aviso não fecha nada */
  function aoClicarFora(ev) {
    var a = aberto, t = ev.target;
    if (!a || !t || !t.closest || !document.contains(t) || a.el.contains(t) || a.item.contains(t) || t.closest('.modal-veu')) return;
    var ocupado = !!(a.op.ocupado && a.op.ocupado());
    if (a.dd && a.dd.contains(t)) { if (!t.closest('.dropdown-item') && !ocupado && podeFechar(a, t)) fechar(); return; }
    if (ocupado || !podeFechar(a, t)) { ev.stopPropagation(); ev.preventDefault(); return; }
    var noRodape = !!t.closest('.rodape--largo'), mudou = ed().vivoMudou(true) || !!(a.op.mudou && a.op.mudou());
    fechar();
    if (!mudou || noRodape) return;
    if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns();
    ev.stopPropagation();
    ev.preventDefault();
  }

  /* o Esc: a lista aberta de um campo fecha primeiro (geral-dropdown; não a que está à vista na própria caixa); depois, o que o menu tem aberto dentro dele (o
     menu do horário do Editar onde fica, desistindo do horário); depois, este menu, desistindo, com o foco de volta no
     item. O menu da linha fica (o outro Esc fecha) */
  function aoTeclar(ev) {
    var a = aberto;
    if (ev.key !== 'Escape' || !a || document.querySelector('.modal-veu--aberto')) return;
    var campo = a.el.querySelector('.dropdown--aberto');
    if (campo && !campo.closest('.lista-dia--escolher')) return;
    ev.stopPropagation();
    ev.preventDefault();
    if (a.op.esc && a.op.esc()) return;
    fechar('desistir');
    if (a.item.isConnected && (!a.dd || a.dd.classList.contains('dropdown--aberto'))) a.item.focus();
  }

  /* a resposta pela metade segura o clique fora (a pergunta que falta fica marcada): quem abriu decide (opcoes.podeFechar) */
  function podeFechar(a, alvo) { return !a.op.podeFechar || a.op.podeFechar(alvo); }

  window.RosterWork.escalasPainelAoLado = {
    abrir: abrir,
    fechar: fechar,
    trocar: trocar,
    aberto: function () { return !!aberto; },
    abertoEm: function (item) { return !!aberto && aberto.item === item; }
  };
})();
