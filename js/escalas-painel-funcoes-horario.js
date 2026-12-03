/* ============================================================
   ESCALAS — o menu do horário de uma função do Editar funções
   O clique no horário de uma função do menu Editar funções
   (escalas-painel-funcoes.js) abre este menu ao lado dele (à
   esquerda; à direita sem espaço; no celular, embaixo da função): o
   título é a função ("Condutor da AA-0020"), os campos do Horário
   (RosterWork.horario.linha: o início e o fim, o ✕ com mais de um
   horário e o Adicionar horário enquanto sobram horas do serviço dele)
   e, embaixo, o que acontece com o horário novo (a função de um lugar
   que fica vazia nas horas que ele deixa e o posto que fica abaixo do
   mínimo). Horários que se cruzam deixam os campos vermelhos. Cada
   mudança vai na hora ao menu das funções (aoMudar), que a leva ao
   rascunho; aumentar as horas nunca tira ninguém.
   API: RosterWork.escalasPainelFuncoesHorario.abrir(cfg), fechar(),
   aberto(), abertoEm(botao) e botao() (o horário que o abriu).
   cfg = { botao (o horário da função), linha (a função no menu das
   funções), caixa (o menu das funções), titulo, periodos, servico (as
   faixas do serviço dele), opcoes (as horas dos campos),
   efeito(periodos) (o texto do que acontece), aoMudar(periodos) }
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  /* o menu aberto: { cfg, el, periodos, desligar } */
  var aberto = null;

  function H() { return RosterWork.horario; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function celular() { return document.documentElement.hasAttribute('data-celular'); }
  function minutos(fs) { return fs.reduce(function (s, f) { return s + f[1] - f[0]; }, 0); }
  function faixas(periodos) { return H().uniao(periodos.map(H().faixa)); }
  /* os horários se cruzam entre si */
  function sobrepostos(periodos) {
    var js = periodos.map(H().faixa);
    return minutos(H().uniao(js)) !== minutos(js);
  }
  /* as horas do serviço dele ainda fora do horário (onde cabe mais um) */
  function livres(a) { return H().menos(a.cfg.servico, faixas(a.periodos)); }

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
    var erro = sobrepostos(a.periodos), sobra = livres(a).length > 0;
    var diaTodo = minutos(faixas(a.periodos)) >= 1440;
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
    var fimUltimo = H().faixa(a.periodos[a.periodos.length - 1])[1];
    var g = sobra.filter(function (x) { return x[0] >= fimUltimo; })[0] || sobra[0];
    a.periodos.push(H().periodo([g[0], Math.min(g[0] + 60, g[1])]));
    mudou(a);
  }

  /* o horário mudou: o menu das funções leva ao rascunho e os campos se refazem com o que acontece */
  function mudou(a) {
    if (aberto !== a) return;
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
    aberto = a;
    el.querySelector('.escala-funcoes-horario-titulo').textContent = cfg.titulo || '';
    cfg.botao.setAttribute('aria-expanded', 'true');
    /* embaixo da função (no celular é ali que ele aparece; no computador, flutua ao lado do menu das funções) */
    cfg.linha.insertAdjacentElement('afterend', el);
    desenhar(a);
    /* no computador, colado no menu das funções (cobre 4px da borda), à esquerda dele (à direita sem espaço), com os
       campos na altura da função */
    if (!celular() && RosterWork.flutuante) {
      var periodos = el.querySelector('.escala-funcoes-horario-periodos');
      a.desligar = RosterWork.flutuante.ancorar(cfg.caixa || cfg.linha, el, {
        lado: 'direita', preferirEsquerda: true, distancia: -4, alinhar: cfg.linha,
        deslocar: function () { return -(periodos.offsetTop + el.clientTop); },
        aoSair: function () { if (aberto === a) fechar(); }
      });
    }
  }

  /* fecha o menu (o horário já está no menu das funções e no rascunho) */
  function fechar() {
    var a = aberto;
    if (!a) return;
    aberto = null;
    if (a.desligar) a.desligar();
    if (RosterWork.fecharDropdowns && a.cfg.linha.isConnected) RosterWork.fecharDropdowns(a.cfg.linha);
    a.el.remove();
    a.cfg.botao.setAttribute('aria-expanded', 'false');
  }

  window.RosterWork.escalasPainelFuncoesHorario = {
    abrir: abrir,
    fechar: fechar,
    aberto: function () { return !!aberto; },
    abertoEm: function (botao) { return !!aberto && aberto.cfg.botao === botao; },
    botao: function () { return aberto ? aberto.cfg.botao : null; }
  };
})();
