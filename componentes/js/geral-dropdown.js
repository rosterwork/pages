/* ============================================================
   DROPDOWN — comportamento compartilhado
   Abre/fecha o menu no clique do gatilho; o posicionamento (flutuante,
   flip, shift, limite do modal, reposicionar ao rolar e quando o
   gatilho muda de lugar) fica no helper
   geral-flutuante. Fecha ao clicar fora, ao clicar num item, no Esc,
   ou se o gatilho sair da tela (avisado pelo helper: fecha só ele, e
   o vigia da rolagem se desliga junto, também quando um redesenho
   tirou a lista aberta da página).
   Menu dentro de menu (um campo de seleção no menu ao lado, como o
   Posto do Mudar onde fica do estagiário, na Escala): abrir ou escolher no de dentro fecha só
   ele, e o de fora fica aberto; o item com .dropdown-item--ao-lado
   (o que abre outro menu ao lado) não fecha o menu onde está; o Esc
   fecha só o de dentro.
   ============================================================ */
(function () {
  'use strict';

  /* o gatilho é o 1º filho do .dropdown que não seja o menu; marca o estado p/ o leitor de tela */
  function gatilhoDe(dropdown) {
    var el = dropdown.firstElementChild;
    while (el && el.classList && el.classList.contains('dropdown-menu')) el = el.nextElementSibling;
    return el;
  }
  function marcarAberto(dropdown, aberto) {
    var g = gatilhoDe(dropdown);
    if (g) { g.setAttribute('aria-haspopup', 'true'); g.setAttribute('aria-expanded', aberto ? 'true' : 'false'); }
  }

  function fechar(dropdown) {
    dropdown.classList.remove('dropdown--aberto');
    marcarAberto(dropdown, false);
    if (dropdown._desligarFlutuante) {
      dropdown._desligarFlutuante();
      dropdown._desligarFlutuante = null;
    }
  }

  /* fecha os abertos, menos os que ficam (fica(dropdown) diz) */
  function fecharMenos(fica) {
    var abertos = document.querySelectorAll('.dropdown--aberto');
    for (var i = 0; i < abertos.length; i++) {
      if (!fica(abertos[i])) fechar(abertos[i]);
    }
  }

  /* fecha os abertos; com dentro (um elemento), ficam os que o têm dentro (o menu de fora de um campo que está nele). O
     campo que já saiu da página (o menu dele se redesenhou) não fecha nada */
  function fecharTodos(dentro) {
    if (dentro && !document.contains(dentro)) return;
    fecharMenos(function (d) { return !!dentro && d.contains(dentro); });
  }

  function abrir(dropdown) {
    var menu = dropdown.querySelector('.dropdown-menu');
    dropdown.classList.add('dropdown--aberto');   /* exibe antes de medir */
    marcarAberto(dropdown, true);
    if (menu && window.RosterWork.flutuante) {
      dropdown._desligarFlutuante = window.RosterWork.flutuante.ancorar(dropdown, menu, {
        limitarAltura: true,
        aoSair: function () { fechar(dropdown); }
      });
    }
  }

  /* o caminho do clique como ele era quando aconteceu (o item que se redesenha no clique já saiu da página quando o
     clique chega aqui) */
  function caminhoDe(evento) {
    if (evento.composedPath) return evento.composedPath();
    var r = [];
    for (var el = evento.target; el; el = el.parentNode) r.push(el);
    return r;
  }

  document.addEventListener('click', function (evento) {
    var caminho = caminhoDe(evento);
    /* o primeiro do caminho com a classe, antes de chegar em ate */
    function primeiro(classe, ate) {
      for (var i = 0; i < caminho.length && caminho[i] !== ate; i++) {
        if (caminho[i].classList && caminho[i].classList.contains(classe)) return caminho[i];
      }
      return null;
    }
    function noCaminho(d) { return caminho.indexOf(d) >= 0; }
    var dropdown = primeiro('dropdown');

    if (!dropdown) {
      fecharTodos(null);
      return;
    }

    /* dentro do menu deste dropdown: o item escolhido fecha este menu (e o que abriu dentro dele); o resto do clique fecha
       só o que está aberto fora do caminho. O menu de fora, que tem este dentro, fica */
    var menu = primeiro('dropdown-menu', dropdown);
    if (menu) {
      var item = primeiro('dropdown-item', menu);
      var escolheu = !!item && !item.classList.contains('dropdown-item--inativo') && !item.classList.contains('dropdown-item--ao-lado');
      fecharMenos(function (d) { return noCaminho(d) && !(escolheu && d === dropdown); });
      return;
    }

    /* o gatilho: abre ou fecha o menu dele; fecham os outros, menos os de fora que o têm dentro */
    var estaAberto = dropdown.classList.contains('dropdown--aberto');
    fecharMenos(function (d) { return noCaminho(d) && d !== dropdown; });
    if (!estaAberto) abrir(dropdown);
  });

  /* Esc fecha o dropdown aberto de dentro (o de fora fica) e impede o fechamento do modal/calendário juntos. O foco que
     estava dentro do menu volta ao botão que o abriu (senão ele se perde quando o menu some) */
  document.addEventListener('keydown', function (evento) {
    if (evento.key !== 'Escape') return;
    var abertos = Array.prototype.slice.call(document.querySelectorAll('.dropdown--aberto'));
    if (!abertos.length) return;
    var dentro = abertos.filter(function (d) {
      return !abertos.some(function (o) { return o !== d && d.contains(o); });
    });
    var comFoco = dentro.filter(function (d) { return d.contains(document.activeElement); })[0];
    var gatilho = comFoco ? gatilhoDe(comFoco) : null;
    dentro.forEach(fechar);
    if (gatilho && gatilho.focus) gatilho.focus();
    evento.stopImmediatePropagation();
  }, true);

  window.RosterWork = window.RosterWork || {};
  window.RosterWork.fecharDropdowns = fecharTodos;
  /* abrir um dropdown por código (para gatilhos cujo clique não chega ao ouvinte do document,
     ex.: dentro da grade da extra, que tem stopPropagation). Fecha os outros antes, menos os de fora que o têm dentro. */
  window.RosterWork.abrirDropdown = function (dropdown) {
    if (!dropdown) return;
    var aberto = dropdown.classList.contains('dropdown--aberto');
    fecharMenos(function (d) { return d !== dropdown && d.contains(dropdown); });
    if (!aberto) abrir(dropdown);
  };
})();
