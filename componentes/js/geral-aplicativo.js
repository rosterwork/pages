/* ============================================================
   APLICATIVO — o site instalado no celular (fonte única)
   Diz se o aparelho é celular (tela pequena e aparelho de dedo, a
   mesma conta que liga o modo celular), se a página está aberta
   como app instalado e guarda a janela de instalação do Android,
   que o navegador oferece uma vez só e o item "Instalar no celular"
   do menu abre. Também liga o armazém do app (service worker) e
   cuida da troca de versão. Roda síncrono no <head> (index.html e
   login.html). Manifesto: aplicativo.webmanifest · ícones:
   logos/aplicativo-*.png · armazém: aplicativo-armazem.js
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var pedidoInstalacao = null;   /* evento beforeinstallprompt do Android, guardado até o toque no menu */
  var foiInstalado = false;      /* instalado agora, nesta aba do navegador */

  /* celular é a tela pequena de um aparelho de dedo. O tamanho sozinho não basta: a escala do Windows
     e o zoom do Firefox encolhem o que o notebook informa (1920x1080 a 150% informa 1280x720) */
  function celular() {
    try {
      if (Math.min(screen.width, screen.height) >= 768) return false;   /* tela grande: tablet ou computador */
      if (/Mobi/.test(navigator.userAgent)) return true;                /* o navegador de celular se declara */
      /* sem a declaração: tablet pequeno (só toque) ou notebook (mouse ou touchpad como principal) */
      return navigator.maxTouchPoints > 0 && !window.matchMedia('(pointer: fine)').matches;
    } catch (e) { return false; }
  }

  function instalado() {
    try {
      return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    } catch (e) { return false; }
  }

  /* app instalado no celular: o Manter-me conectado vem marcado e dura 30 dias */
  function noCelularInstalado() {
    return celular() && instalado();
  }

  /* o item do menu aparece no celular, fora do app e enquanto não foi instalado nesta aba */
  function podeInstalar() {
    return celular() && !instalado() && !foiInstalado;
  }

  function iphone() {
    return /iPhone|iPad|iPod/.test(navigator.userAgent);
  }

  function avisarMudanca() {
    window.dispatchEvent(new Event('rosterwork_instalacao'));
  }

  window.addEventListener('beforeinstallprompt', function (evento) {
    evento.preventDefault();   /* a janela abre só pelo item do menu */
    pedidoInstalacao = evento;
    avisarMudanca();
  });

  window.addEventListener('appinstalled', function () {
    pedidoInstalacao = null;
    foiInstalado = true;
    avisarMudanca();
  });

  /* abre a janela de instalação do Android; resolve false quando o navegador não a ofereceu
     (iPhone, outro navegador ou app já instalado) e a tela mostra o passo a passo */
  function pedirInstalacao() {
    if (!pedidoInstalacao) return Promise.resolve(false);
    var pedido = pedidoInstalacao;
    pedidoInstalacao = null;   /* o navegador deixa usar uma vez só */
    pedido.prompt();
    return pedido.userChoice.then(function () { return true; }, function () { return true; });
  }

  /* ---------- armazém do app (o service worker aplicativo-armazem.js) ----------
     Registra o armazém (só em endereço seguro) e acompanha a versão nova: ela baixa em segundo
     plano e só entra numa troca de página (irPara), nunca no meio de uma tela aberta, para a
     versão velha e a nova não se misturarem. Nas telas sem nada em uso (o login vazio e a
     abertura do sistema, antes da 1ª tela), ela entra sozinha assim que chega (trocarSozinho);
     nas outras, o evento rosterwork_versao_nova mostra o Atualizar do cabeçalho.
     ARMAZEM_LIGADO = false é o botão de emergência (REGRAS §8.1): desliga o armazém e apaga o
     que ele guardou */
  var ARMAZEM_LIGADO = true;
  var TROCA_LIMITE_MS = 3000;   /* sem resposta do armazém na troca de versão, segue mesmo assim */
  var TROCA_GUARDA = 'rosterwork_troca_versao';   /* quando esta aba trocou sozinha (nunca em ciclo) */
  var TROCA_INTERVALO_MS = 60000;
  var CONFERIR_INTERVALO_MS = 30 * 60000;   /* com a aba à vista, pergunta de meia em meia hora se saiu versão nova */
  var registro = null;
  var trocando = false;
  var podeTrocarSozinho = null;   /* a condição da tela para a versão nova entrar sozinha */
  var versaoTrocou = false;       /* outra aba (ou o app) já ativou a versão nova: esta ainda tem o código velho */

  /* há versão nova baixada, esperando a próxima troca de página? Vale também na página aberta
     pelo Ctrl+Shift+R, que o armazém não controla: a próxima página ainda viria da versão velha; e
     na aba em que outra aba já ativou a versão nova (os arquivos da tela já viriam da nova) */
  function temVersaoNova() {
    return !!(registro && registro.waiting) || versaoTrocou;
  }

  /* com versão nova esperando, recarrega a página já nela; no máximo uma vez por minuto na aba, para
     nunca recarregar em ciclo se a troca falhar. Devolve true quando está trocando */
  function trocarSeChegou() {
    if (!temVersaoNova()) return false;
    try {
      if (Date.now() - (Number(sessionStorage.getItem(TROCA_GUARDA)) || 0) < TROCA_INTERVALO_MS) return false;
      sessionStorage.setItem(TROCA_GUARDA, String(Date.now()));
    } catch (e) { return false; }
    irPara(location.href);
    return true;
  }

  /* a versão nova chegou: entra já, se a tela deixa; senão, a tela mostra o Atualizar do cabeçalho. Na primeira
     instalação não havia versão antes (nada ativo ao lado da que chegou), e não há o que atualizar */
  function versaoChegou() {
    if (podeTrocarSozinho && podeTrocarSozinho() && trocarSeChegou()) return;
    if (versaoTrocou || (registro && registro.waiting && registro.active)) {
      window.dispatchEvent(new Event('rosterwork_versao_nova'));
    }
  }

  /* a versão que já espera e a que termina de baixar com a tela aberta */
  function acompanhar(r) {
    versaoChegou();
    r.addEventListener('updatefound', function () {
      var nova = r.installing;
      if (!nova) return;
      nova.addEventListener('statechange', function () { if (nova.state === 'installed') versaoChegou(); });
    });
  }

  /* a tela diz quando a versão nova pode entrar sozinha (condicao() verdadeira); null desliga */
  function trocarSozinho(condicao) {
    podeTrocarSozinho = condicao || null;
    if (registro) versaoChegou();
  }

  function ligarArmazem() {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
    if (!ARMAZEM_LIGADO) {
      navigator.serviceWorker.getRegistrations().then(function (lista) {
        lista.forEach(function (r) { r.unregister(); });
      });
      if (window.caches) {
        caches.keys().then(function (nomes) {
          nomes.forEach(function (nome) { if (nome.indexOf('rosterwork-') === 0) caches.delete(nome); });
        });
      }
      return;
    }
    navigator.serviceWorker.register('aplicativo-armazem.js').then(function (r) { registro = r; acompanhar(r); }).catch(function () {});
    /* a versão nova entrou por outra aba: a próxima troca de tela recarrega a página inteira, sem misturar as duas
       (na primeira instalação não havia versão antes, e nada mistura) */
    var controlador = navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (controlador && !trocando) { versaoTrocou = true; versaoChegou(); }
    });
    /* o app voltou do fundo, ou passou meia hora com a aba à vista: confere se saiu versão nova */
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') conferirVersao();
    });
    setInterval(function () {
      if (document.visibilityState === 'visible') conferirVersao();
    }, CONFERIR_INTERVALO_MS);
  }

  /* pergunta agora se saiu versão nova; ela baixa em segundo plano e segue as regras de sempre */
  function conferirVersao() {
    if (registro) registro.update().catch(function () {});
  }

  /* abre um endereço do sistema; com versão nova esperando, troca de versão antes (a página
     abre já toda na versão nova) */
  function irPara(destino) {
    if (trocando) return;
    /* sem versão esperando (ou a nova já ativa, por outra aba): só abre, e a página vem inteira da versão de agora */
    if (!(registro && registro.waiting)) { window.location.href = destino; return; }
    trocando = true;
    function seguir() { window.location.href = destino; }
    navigator.serviceWorker.addEventListener('controllerchange', seguir);
    setTimeout(seguir, TROCA_LIMITE_MS);
    registro.waiting.postMessage('ativar');
  }

  window.addEventListener('load', ligarArmazem);

  RW.aplicativo = {
    celular: celular,
    instalado: instalado,
    noCelularInstalado: noCelularInstalado,
    podeInstalar: podeInstalar,
    iphone: iphone,
    pedirInstalacao: pedirInstalacao,
    temVersaoNova: temVersaoNova,
    conferirVersao: conferirVersao,
    irPara: irPara,
    trocarSeChegou: trocarSeChegou,
    trocarSozinho: trocarSozinho
  };
})();
