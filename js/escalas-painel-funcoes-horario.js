/* ============================================================
   ESCALAS — o menu do horário de uma função do Editar onde fica
   O clique no horário de uma função do menu Editar onde fica
   (escalas-painel-funcoes.js) abre este menu ao lado dele (do lado
   oposto ao do menu da linha, ou ao da caixa 1 da célula: à esquerda
   quando o das funções abriu à esquerda; do outro lado sem espaço; no
   celular, embaixo da função): o
   título é a função ("Condutor da AA-0020"), os campos do Horário
   (RosterWork.horario.linha: o início e o fim, o ✕ com mais de um
   horário e o Adicionar horário enquanto sobram horas do serviço dele)
   e, embaixo, o que acontece com o horário novo (a função de um lugar
   que fica vazia nas horas que ele deixa e o posto que fica abaixo do
   mínimo). Horários que se cruzam deixam os campos vermelhos. Cada
   mudança vai na hora ao menu das funções (aoMudar), que a leva ao
   rascunho; aumentar as horas nunca tira ninguém.
   Fecha pelo clique fora dele, também dentro do menu das funções e do
   menu da linha (o clique faz o que foi clicado; o horário que se
   cruzava volta ao último que valia) e pelo clique de novo no
   horário; o X do alto (no computador) e o Esc desistem só do horário
   (ele volta ao de quando o menu abriu), com o foco de volta no
   horário da função (Guia visual › Menu suspenso › O que abre ao lado).
   API: RosterWork.escalasPainelFuncoesHorario.abrir(cfg), fechar() (fecha
   como está: o menu das funções se refez ou fechou), fecharGuardando(),
   desistir(), aberto(), abertoEm(botao) e botao() (o horário que o abriu).
   cfg = { botao (o horário da função), linha (a função no menu das
   funções), caixa (o menu das funções, ou a caixa 2 da célula em que
   ele está), titulo, periodos, servico (as
   faixas do serviço dele), opcoes (as horas dos campos),
   efeito(periodos) (o texto do que acontece), aoMudar(periodos),
   relogio (as contas das horas de quem não usa o dia de serviço, das
   08h às 08h: a Operação Verão, no dia do calendário, com o fim
   depois do início, op-verao-onde-fica.js: { faixa(periodo),
   periodo(faixa), invalido(periodo) }; as faixas do servico também
   nele) }
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  /* o menu aberto: { cfg, el, periodos, inicio (os de quando abriu), valido (o último que não se cruzava), desligar } */
  var aberto = null;

  function H() { return RosterWork.horario; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function celular() { return document.documentElement.hasAttribute('data-celular'); }
  function minutos(fs) { return fs.reduce(function (s, f) { return s + f[1] - f[0]; }, 0); }
  /* as contas das horas: as do dia de serviço (desde as 08h) ou as do relógio de quem abriu (cfg.relogio) */
  function relogio(a) { return a.cfg.relogio || H(); }
  function faixas(a, periodos) { return H().uniao(periodos.map(relogio(a).faixa)); }
  /* os horários se cruzam entre si (no relógio de quem abriu, também o fim antes do início) */
  function sobrepostos(a, periodos) {
    var js = periodos.map(relogio(a).faixa), invalido = a.cfg.relogio && a.cfg.relogio.invalido;
    return minutos(H().uniao(js)) !== minutos(js) || (!!invalido && periodos.some(invalido));
  }
  /* as horas do serviço dele ainda fora do horário (onde cabe mais um) */
  function livres(a) { return H().menos(a.cfg.servico, faixas(a, a.periodos)); }

  /* a peça do menu que tinha o foco (o campo da hora, também pela lista dele, o ✕ ou o Adicionar horário), para voltar a
     ela depois de os campos se refazerem */
  function focaveis(a) { return [].slice.call(a.el.querySelectorAll('.dropdown-numeros-btn, .horario-remover, .horario-adicionar')); }
  function focoNoMenu(a) {
    var f = document.activeElement, dn = f && a.el.contains(f) ? f.closest('.dropdown-numeros') : null;
    return focaveis(a).indexOf(dn ? dn.querySelector('.dropdown-numeros-btn') : f);
  }
  function voltarFoco(a, i) {
    var fs = focaveis(a);
    if (i >= 0 && fs.length) fs[Math.min(i, fs.length - 1)].focus();
  }

  /* os campos do horário e o que acontece */
  function desenhar(a) {
    var lugar = a.el.querySelector('.escala-funcoes-horario-periodos');
    lugar.textContent = '';
    var erro = sobrepostos(a, a.periodos), sobra = livres(a).length > 0;
    var diaTodo = minutos(faixas(a, a.periodos)) >= 1440;
    a.periodos.forEach(function (per, i) {
      var linha = H().linha({
        hi: per.hi, hf: per.hf, opcoes: a.cfg.opcoes, erro: erro,
        aoInicio: function (h) { per.hi = h; mudou(a); },
        aoFim: function (h) { per.hf = h; mudou(a); },
        aoRemover: a.periodos.length > 1 ? function () { a.periodos.splice(i, 1); mudou(a); } : null,
        aoAdicionar: i === 0 && sobra ? function () { adicionar(a); } : null,
        adicionarDesligado: i === 0 && diaTodo ? L().diaTodoDica : null
      });
      if (linha) lugar.appendChild(linha);
    });
    var efeito = a.el.querySelector('.escala-funcoes-horario-efeito');
    var texto = a.cfg.efeito ? a.cfg.efeito(a.periodos) : '';
    efeito.textContent = texto;
    efeito.classList.toggle('oculto', !texto);
  }

  /* mais um horário: a primeira hora das que sobram depois do último (ou das primeiras que sobram) */
  function adicionar(a) {
    var sobra = livres(a);
    if (!sobra.length) return;
    var fimUltimo = relogio(a).faixa(a.periodos[a.periodos.length - 1])[1];
    var g = sobra.filter(function (x) { return x[0] >= fimUltimo; })[0] || sobra[0];
    a.periodos.push(relogio(a).periodo([g[0], Math.min(g[0] + 60, g[1])]));
    mudou(a);
  }

  /* o horário mudou: o menu das funções leva ao rascunho e os campos se refazem com o que acontece */
  function mudou(a) {
    if (aberto !== a) return;
    if (!sobrepostos(a, a.periodos)) a.valido = a.periodos.map(copiar);
    var foco = focoNoMenu(a);
    if (a.cfg.aoMudar) a.cfg.aoMudar(a.periodos.map(copiar));
    desenhar(a);
    voltarFoco(a, foco);
  }

  function abrir(cfg) {
    fechar();
    var el = RosterWork.tpl('tpl-escala-funcoes-horario');
    if (!el || !cfg || !cfg.botao || !cfg.linha) return;
    var a = { cfg: cfg, el: el, periodos: (cfg.periodos || []).map(copiar) };
    if (!a.periodos.length) a.periodos = [{ hi: '08:00', hf: '08:00' }];
    a.inicio = a.periodos.map(copiar);
    a.valido = a.periodos.map(copiar);
    aberto = a;
    el.querySelector('.escala-ao-lado-fechar').addEventListener('click', function () { if (aberto === a) desistir(); });
    el.querySelector('.escala-funcoes-horario-titulo').textContent = cfg.titulo || '';
    cfg.botao.setAttribute('aria-expanded', 'true');
    /* embaixo da função (no celular é ali que ele aparece; no computador, flutua ao lado do menu das funções) */
    cfg.linha.insertAdjacentElement('afterend', el);
    desenhar(a);
    /* no computador, colado no menu das funções (cobre 4px da borda), do mesmo lado em que ele abriu (longe do menu da
       linha ou da caixa 1; sem espaço, do outro), com os campos na altura da função */
    if (!celular() && RosterWork.flutuante) {
      var periodos = el.querySelector('.escala-funcoes-horario-periodos');
      var caixa = cfg.caixa || cfg.linha, moldura = caixa.closest('.flutuante');
      a.desligar = RosterWork.flutuante.ancorar(caixa, el, {
        lado: 'direita', distancia: -4, alinhar: cfg.linha,
        preferirEsquerda: function () { return !moldura || moldura.classList.contains('flutuante--esquerda'); },
        deslocar: function () { return -(periodos.offsetTop + el.clientTop); },
        aoSair: function () { if (aberto === a) fechar(); }
      });
    }
    document.addEventListener('click', aoClicarFora, true);
  }

  /* o clique fora dele (o menu das funções e o da linha também são fora): fecha guardando, e o clique segue para o que foi
     clicado. O clique no horário que o abriu fica com o menu das funções (fecha pelo abrirHorario); a janela de aviso não
     fecha nada */
  function aoClicarFora(ev) {
    var a = aberto, t = ev.target;
    if (!a || !t || !t.closest || !document.contains(t) || a.el.contains(t) || a.cfg.botao.contains(t) || t.closest('.modal-veu')) return;
    fecharGuardando();
  }

  /* fecha guardando o horário; o que se cruzava volta ao último que valia */
  function fecharGuardando() {
    var a = aberto;
    if (!a) return;
    if (sobrepostos(a, a.periodos) && a.cfg.aoMudar) a.cfg.aoMudar(a.valido.map(copiar));
    fechar();
  }

  /* o X e o Esc: o horário volta ao de quando o menu abriu, e o foco ao horário da função */
  function desistir() {
    var a = aberto;
    if (!a) return;
    var b = a.cfg.botao;
    if (JSON.stringify(a.periodos) !== JSON.stringify(a.inicio) && a.cfg.aoMudar) a.cfg.aoMudar(a.inicio.map(copiar));
    fechar();
    if (b && b.isConnected) b.focus();
  }

  /* fecha o menu (o horário já está no menu das funções e no rascunho) */
  function fechar() {
    var a = aberto;
    if (!a) return;
    aberto = null;
    document.removeEventListener('click', aoClicarFora, true);
    if (a.desligar) a.desligar();
    if (RosterWork.fecharDropdowns && a.cfg.linha.isConnected) RosterWork.fecharDropdowns(a.cfg.linha);
    a.el.remove();
    a.cfg.botao.setAttribute('aria-expanded', 'false');
  }

  window.RosterWork.escalasPainelFuncoesHorario = {
    abrir: abrir,
    fechar: fechar,
    fecharGuardando: fecharGuardando,
    desistir: desistir,
    aberto: function () { return !!aberto; },
    abertoEm: function (botao) { return !!aberto && aberto.cfg.botao === botao; },
    botao: function () { return aberto ? aberto.cfg.botao : null; }
  };
})();
