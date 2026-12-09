/* ============================================================
   FLUTUANTE — posicionamento de painéis flutuantes (compartilhado)
   Coloca um painel ancorado num gatilho: abre no lado com mais espaço
   (flip), desliza para caber (shift), respeita o limite (o modal que
   contém o gatilho, ou a janela até o rodapé de salvar à mostra) e
   — opcionalmente — limita a altura ao espaço (o conteúdo rola por
   dentro). Mantém a posição ao rolar/redimensionar, quando o painel
   ou o gatilho mudam de tamanho, quando o gatilho muda de lugar (o
   conteúdo que chega acima dele) e quando o rodapé de salvar aparece
   ou some, e avisa (aoSair) se o gatilho sair da tela ou da página.

   Usado por geral-dropdown.js, geral-calendario.js e
   geral-caixa-flutuante.js. Cada componente cuida do próprio
   abrir/fechar; aqui é só a posição.

   Os lados (opcoes.lado):
   - 'baixo' (o padrão): embaixo do gatilho, ou em cima sem espaço,
     pela esquerda dele (alinharDireita: pela direita);
   - 'direita': ao lado, à direita (à esquerda sem espaço, ou de
     começo com preferirEsquerda), a opcoes.distancia do gatilho
     (negativa: cobre a borda dele); o alto na altura do
     opcoes.alinhar (ou do gatilho), mais o opcoes.deslocar (um
     número, ou uma função que recebe o retângulo do alinhar);
     opcoes.retangulo() troca o retângulo do gatilho (o tamanho
     final da peça que cresce);
   - 'sobre': por cima do gatilho, com o centro no dele;
   - 'ponto': o canto no opcoes.ponto ({ dx, dy } a partir do canto
     do gatilho), virando para o outro lado sem espaço.
   Fora o 'baixo', o painel cabe inteiro no limite (desliza para
   dentro) e marca .flutuante--esquerda quando abre à esquerda.
   No 'baixo', o painel com data-flutuante-medida (um seletor) toma a
   largura e a esquerda da peça de cima do gatilho que casa com ele
   (a lista do Militar na largura de Unidade e Militar juntos).

   API: RosterWork.flutuante.ancorar(gatilho, painel, opcoes) -> desligar()
        opcoes = { limitarAltura (padrão true), aoSair(), lado, distancia, alinhar, deslocar, retangulo, ponto,
                   preferirEsquerda (booleano ou função), alinharDireita }
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  /* só escreve a variável se mudou — evita disparos extras do ResizeObserver */
  function setVar(el, nome, valor) {
    if (el.style.getPropertyValue(nome) !== valor) el.style.setProperty(nome, valor);
  }

  /* o lugar do gatilho (e o da peça que alinha, no lado 'direita') e o fim do limite (o rodapé de salvar que aparece ou
     some) numa linha só, para comparar de um quadro ao outro */
  function lugarDe(gatilho, opcoes) {
    var r = gatilho.getBoundingClientRect();
    var a = opcoes.alinhar ? opcoes.alinhar.getBoundingClientRect() : r;
    return [r.top, r.left, r.width, r.height, a.top, a.left, obterLimite(gatilho).bottom].map(Math.round).join(',');
  }

  /* limite onde o painel pode aparecer: o modal que contém o gatilho, ou a janela até o alto do rodapé de salvar à
     mostra (o largo ou o do painel) que fica abaixo do gatilho: nada abre por baixo nem por cima dele. O que abre de
     dentro do próprio rodapé (o alto dele fica acima do gatilho) usa a janela inteira */
  function obterLimite(gatilho) {
    var modal = gatilho.closest('.modal');
    if (modal) {
      var r = modal.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
    }
    var doc = document.documentElement;
    var lim = { top: 0, bottom: doc.clientHeight, left: 0, right: doc.clientWidth };
    var alto = gatilho.getBoundingClientRect().top;
    var rodapes = document.querySelectorAll('.rodape--largo, .conteudo > .painel-rodape');
    for (var i = 0; i < rodapes.length; i++) {
      if (!rodapes[i].getClientRects().length) continue;   /* oculto: não ocupa lugar */
      var topo = rodapes[i].getBoundingClientRect().top;
      if (topo > alto && topo < lim.bottom) lim.bottom = topo;
    }
    return lim;
  }

  /* ao lado, por cima ou num ponto (ver o alto do arquivo) */
  function posicionarFora(gatilho, painel, opcoes) {
    var rect = opcoes.retangulo ? opcoes.retangulo() : gatilho.getBoundingClientRect();
    var lim = obterLimite(gatilho);
    var folga = 4;
    var largura = painel.offsetWidth, altura = painel.offsetHeight;
    var x, y, esquerda = false;
    setVar(painel, '--flutuante-w', rect.width + 'px');
    painel.classList.remove('flutuante--acima');
    if (opcoes.lado === 'sobre') {
      x = rect.left + (rect.width - largura) / 2;
      y = rect.top + (rect.height - altura) / 2;
    } else if (opcoes.lado === 'ponto') {
      var px = rect.left + opcoes.ponto.dx, py = rect.top + opcoes.ponto.dy;
      esquerda = px + largura > lim.right - folga;
      x = esquerda ? px - largura : px;
      y = py + altura > lim.bottom - folga ? py - altura : py;
    } else {
      var dist = opcoes.distancia != null ? opcoes.distancia : folga;
      var prefere = typeof opcoes.preferirEsquerda === 'function' ? opcoes.preferirEsquerda() : !!opcoes.preferirEsquerda;
      var cabeDireita = rect.right + dist + largura <= lim.right - folga;
      var cabeEsquerda = rect.left - dist - largura >= lim.left + folga;
      esquerda = prefere ? cabeEsquerda || !cabeDireita : !cabeDireita && cabeEsquerda;
      x = esquerda ? rect.left - dist - largura : rect.right + dist;
      var ref = opcoes.alinhar ? opcoes.alinhar.getBoundingClientRect() : rect;
      y = ref.top + (typeof opcoes.deslocar === 'function' ? opcoes.deslocar(ref) : (opcoes.deslocar || 0));
    }
    if (opcoes.lado !== 'sobre') {
      setVar(painel, '--flutuante-max-h', Math.round(lim.bottom - lim.top - 2 * folga) + 'px');
      if (x + largura > lim.right - folga) x = lim.right - largura - folga;
      if (x < lim.left + folga) x = lim.left + folga;
      if (y + altura > lim.bottom - folga) y = lim.bottom - altura - folga;
      if (y < lim.top + folga) y = lim.top + folga;
    }
    painel.classList.toggle('flutuante--esquerda', esquerda);
    setVar(painel, '--flutuante-x', Math.round(x) + 'px');
    setVar(painel, '--flutuante-top', Math.round(y) + 'px');
  }

  function posicionar(gatilho, painel, limitarAltura, opcoes) {
    if (opcoes && opcoes.lado && opcoes.lado !== 'baixo') { posicionarFora(gatilho, painel, opcoes); return; }
    var rect = gatilho.getBoundingClientRect();
    var lim = obterLimite(gatilho);
    var folga = 4;
    /* a medida da largura e da esquerda: o gatilho, ou a peça de cima dele do data-flutuante-medida */
    var medida = painel.getAttribute('data-flutuante-medida');
    var base = ((medida && gatilho.closest(medida)) || gatilho).getBoundingClientRect();

    /* a largura do gatilho fica disponível (campos de seleção a usam) */
    setVar(painel, '--flutuante-w', base.width + 'px');

    /* prefere ABAIXO; só abre para cima se não couber embaixo E couber melhor acima */
    var espacoAbaixo = lim.bottom - rect.bottom - folga;
    var espacoAcima = rect.top - lim.top - folga;
    var alturaDesejada = painel.scrollHeight;   /* altura natural do conteúdo (ignora o teto de rolagem) */
    /* abre para cima quando o conteúdo não cabe embaixo E há mais espaço em cima — vale com ou sem
       limite de altura */
    var acima = espacoAbaixo < alturaDesejada && espacoAcima > espacoAbaixo;

    /* altura máxima = espaço daquele lado (só quando o componente quer rolar por dentro) */
    if (limitarAltura) {
      var espaco = Math.max(80, Math.round(acima ? espacoAcima : espacoAbaixo));
      setVar(painel, '--flutuante-max-h', espaco + 'px');
    }

    /* horizontal: alinha pela esquerda do gatilho (ou pela direita, alinharDireita); desliza para caber no limite */
    var largura = painel.offsetWidth;
    var direita = !!(opcoes && opcoes.alinharDireita);
    var x = direita ? base.right - largura : base.left;
    painel.classList.toggle('flutuante--esquerda', direita);
    if (x + largura > lim.right - folga) x = lim.right - largura - folga;
    if (x < lim.left + folga) x = lim.left + folga;
    setVar(painel, '--flutuante-x', Math.round(x) + 'px');

    /* âncora vertical: colada ao gatilho, no lado escolhido */
    if (acima) {
      painel.classList.add('flutuante--acima');
      setVar(painel, '--flutuante-bottom', Math.round(window.innerHeight - rect.top + folga) + 'px');
    } else {
      painel.classList.remove('flutuante--acima');
      setVar(painel, '--flutuante-top', Math.round(rect.bottom + folga) + 'px');
    }
  }

  function ancorar(gatilho, painel, opcoes) {
    opcoes = opcoes || {};
    var limitarAltura = opcoes.limitarAltura !== false;   /* padrão: limita a altura */

    painel.classList.add('flutuante');
    posicionar(gatilho, painel, limitarAltura, opcoes);

    /* reposiciona ao rolar/redimensionar; fecha (aoSair) se o gatilho saiu da tela (ou da página) */
    function aoMexer(evento) {
      /* rolar dentro do próprio painel não mexe na posição */
      if (evento && evento.target && evento.target.closest && evento.target.closest('.flutuante') === painel) return;
      var rect = gatilho.getBoundingClientRect();
      var doc = document.documentElement;
      if (!gatilho.isConnected || rect.bottom < 0 || rect.top > doc.clientHeight) {
        if (typeof opcoes.aoSair === 'function') opcoes.aoSair();
        return;
      }
      posicionar(gatilho, painel, limitarAltura, opcoes);
    }

    document.addEventListener('scroll', aoMexer, true);
    window.addEventListener('resize', aoMexer);
    /* reposiciona no quadro seguinte: mexer na posição dentro do aviso do ResizeObserver faz o navegador acusar
       laço ("ResizeObserver loop"), e o aviso iria para os erros da tela */
    var quadro = 0;
    var observador = window.ResizeObserver
      ? new ResizeObserver(function () {
          if (quadro) return;
          quadro = requestAnimationFrame(function () {
            quadro = 0;
            if (gatilho.isConnected) posicionar(gatilho, painel, limitarAltura, opcoes);
          });
        })
      : null;
    /* o painel e o gatilho: o conteúdo que muda e a grade que se acomoda (o gatilho muda de tamanho) */
    if (observador) { observador.observe(painel); observador.observe(gatilho); }
    /* o gatilho que muda de lugar sem rolar nem mudar de tamanho (o conteúdo que chega acima dele empurra a linha):
       a cada quadro, enquanto aberto, confere o lugar dele e reposiciona quando mudou; fora da página, avisa e para */
    var lugar = lugarDe(gatilho, opcoes);
    var vigia = requestAnimationFrame(function conferir() {
      if (!gatilho.isConnected) { vigia = 0; aoMexer(); return; }
      vigia = requestAnimationFrame(conferir);
      var agora = lugarDe(gatilho, opcoes);
      if (agora !== lugar) { lugar = agora; aoMexer(); }
    });

    return function desligar() {
      document.removeEventListener('scroll', aoMexer, true);
      window.removeEventListener('resize', aoMexer);
      if (observador) observador.disconnect();
      if (quadro) { cancelAnimationFrame(quadro); quadro = 0; }
      if (vigia) { cancelAnimationFrame(vigia); vigia = 0; }
      painel.classList.remove('flutuante', 'flutuante--acima', 'flutuante--esquerda');
    };
  }

  window.RosterWork.flutuante = { ancorar: ancorar, posicionar: posicionar };
})();
