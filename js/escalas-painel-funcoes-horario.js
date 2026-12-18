/* ============================================================
   ESCALAS — o horário de uma função do Mudar o horário e onde fica
   O clique no nome de uma função da caixa Mudar o horário e onde fica
   (do estagiário, o Editar onde fica), que leva o horário dela
   (escalas-painel-funcoes.js; também o de uma unidade do
   Editar em quais unidades fica), troca o horário pelos campos baixos
   do Horário (RosterWork.horario.linha, .horario--baixo: o início e o
   fim, o ✕ com mais de um horário e o Adicionar horário enquanto sobram
   horas do serviço dele) na própria linha, no lugar dele e à direita, com o
   nome da função para o leitor de tela ("Condutor da AA-0020"); o que
   não cabe na linha abre embaixo dela, no bloco aberto com a função:
   os outros horários, alinhados à direita, e o que acontece com o
   horário novo (a função de um lugar que fica vazia nas horas que ele
   deixa e o posto que fica abaixo do mínimo). Horários que se cruzam deixam os campos vermelhos. Cada
   mudança vai na hora ao menu das funções (aoMudar), que a leva ao
   rascunho; aumentar as horas nunca tira ninguém.
   Abre com o foco no primeiro campo. Fecha pelo clique fora dos
   campos, também no resto da linha, no menu das funções e no menu da
   linha (o clique faz o que foi clicado; o horário que se cruzava
   volta ao último que valia); o Esc desiste só do horário (ele volta
   ao de quando abriu), com o foco de volta no nome da função (Guia
   visual › Menu suspenso › O que abre ao lado).
   API: RosterWork.escalasPainelFuncoesHorario.abrir(cfg), fechar() (fecha
   como está: o menu das funções se refez ou fechou), fecharGuardando(),
   desistir(), aberto(), abertoEm(botao) e botao() (o nome que abriu).
   cfg = { botao (o nome da função), horas (o horário dentro dele, que
   some enquanto os campos estão abertos), linha (a função no menu das
   funções), titulo (o nome dela, para o leitor de tela), periodos,
   servico (as faixas do serviço dele), opcoes (as horas dos campos),
   efeito(periodos) (o texto do que acontece), aoMudar(periodos) }. Na
   função desmarcada, que só o horário escolhido marca, também o
   aoDesistir() (o Esc depois da escolha: a função volta a como estava;
   sem ele, o aoMudar com o horário de quando abriu) e, nos campos que
   voltam a abrir depois de o banco conferir a escolha, escolhido (true) }
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  /* o horário aberto: { cfg, naLinha (o primeiro, na linha), el (embaixo da linha), periodos, inicio (os de quando abriu),
     valido (o último que não se cruzava), escolhido (um horário que vale já foi escolhido) } */
  var aberto = null;

  function H() { return RosterWork.horario; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function minutos(fs) { return fs.reduce(function (s, f) { return s + f[1] - f[0]; }, 0); }
  /* as contas das horas: as do dia de serviço (desde as 08h) */
  function faixas(periodos) { return H().uniao(periodos.map(H().faixa)); }
  /* os horários se cruzam entre si */
  function sobrepostos(periodos) {
    var js = periodos.map(H().faixa);
    return minutos(H().uniao(js)) !== minutos(js);
  }
  /* as horas do serviço dele ainda fora do horário (onde cabe mais um) */
  function livres(a) { return H().menos(a.cfg.servico, faixas(a.periodos)); }

  /* a peça que tinha o foco (o campo da hora, também pela lista dele, o ✕ ou o Adicionar horário), para voltar a ela
     depois de os campos se refazerem */
  var FOCAVEIS = '.dropdown-numeros-btn, .horario-remover, .horario-adicionar';
  function dentro(a, t) { return a.naLinha.contains(t) || a.el.contains(t); }
  function focaveis(a) { return [].slice.call(a.naLinha.querySelectorAll(FOCAVEIS)).concat([].slice.call(a.el.querySelectorAll(FOCAVEIS))); }
  function focoNoMenu(a) {
    var f = document.activeElement, dn = f && dentro(a, f) ? f.closest('.dropdown-numeros') : null;
    return focaveis(a).indexOf(dn ? dn.querySelector('.dropdown-numeros-btn') : f);
  }
  function voltarFoco(a, i) {
    var fs = focaveis(a);
    if (i >= 0 && fs.length) fs[Math.min(i, fs.length - 1)].focus();
  }

  /* os campos do horário (o primeiro na linha, os outros embaixo) e o que acontece; sem nada embaixo, o bloco some */
  function desenhar(a) {
    var lugar = a.el.querySelector('.escala-funcoes-horario-periodos');
    lugar.textContent = '';
    a.naLinha.textContent = '';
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
      if (!linha) return;
      linha.classList.add('horario--baixo');
      (i === 0 ? a.naLinha : lugar).appendChild(linha);
    });
    var efeito = a.el.querySelector('.escala-funcoes-horario-efeito');
    var texto = a.cfg.efeito ? a.cfg.efeito(a.periodos) : '';
    efeito.textContent = texto;
    efeito.classList.toggle('oculto', !texto);
    a.el.classList.toggle('oculto', a.periodos.length < 2 && !texto);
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
    if (!sobrepostos(a.periodos)) { a.valido = a.periodos.map(copiar); a.escolhido = true; }
    var foco = focoNoMenu(a);
    if (a.cfg.aoMudar) a.cfg.aoMudar(a.periodos.map(copiar));
    if (aberto !== a) return;
    desenhar(a);
    voltarFoco(a, foco);
  }

  function abrir(cfg) {
    fechar();
    var el = RosterWork.tpl('tpl-escala-funcoes-horario'), naLinha = RosterWork.tpl('tpl-escala-funcoes-horario-na-linha');
    if (!el || !naLinha || !cfg || !cfg.botao || !cfg.linha) return;
    var a = { cfg: cfg, el: el, naLinha: naLinha, periodos: (cfg.periodos || []).map(copiar) };
    if (!a.periodos.length) a.periodos = [{ hi: '08:00', hf: '08:00' }];
    a.inicio = a.periodos.map(copiar);
    a.valido = a.periodos.map(copiar);
    a.escolhido = !!cfg.escolhido;
    aberto = a;
    naLinha.setAttribute('aria-label', cfg.titulo || '');
    cfg.botao.setAttribute('aria-expanded', 'true');
    /* os campos no lugar do horário, que some enquanto eles estão abertos; o resto embaixo da função */
    cfg.horas.classList.add('oculto');
    cfg.botao.insertAdjacentElement('afterend', naLinha);
    cfg.linha.insertAdjacentElement('afterend', el);
    desenhar(a);
    var campo = naLinha.querySelector('.dropdown-numeros-btn');
    if (campo) campo.focus();
    document.addEventListener('click', aoClicarFora, true);
  }

  /* o clique fora dos campos (o resto da linha, o menu das funções e o da linha também são fora): fecha guardando, e o
     clique segue para o que foi clicado; a janela de aviso não fecha nada */
  function aoClicarFora(ev) {
    var a = aberto, t = ev.target;
    if (!a || !t || !t.closest || !document.contains(t) || dentro(a, t) || a.cfg.botao.contains(t) || t.closest('.modal-veu')) return;
    fecharGuardando();
  }

  /* fecha guardando o horário; o que se cruzava volta ao último que valia (na função desmarcada, sem nenhum, ela continua
     desmarcada) */
  function fecharGuardando() {
    var a = aberto;
    if (!a) return;
    if (sobrepostos(a.periodos) && a.cfg.aoMudar && (a.escolhido || !a.cfg.aoDesistir)) a.cfg.aoMudar(a.valido.map(copiar));
    fechar();
  }

  /* o Esc: o horário volta ao de quando abriu, e o foco ao nome da função */
  function desistir() {
    var a = aberto;
    if (!a) return;
    var b = a.cfg.botao;
    if (a.cfg.aoDesistir) { if (a.escolhido) a.cfg.aoDesistir(); }
    else if (JSON.stringify(a.periodos) !== JSON.stringify(a.inicio) && a.cfg.aoMudar) a.cfg.aoMudar(a.inicio.map(copiar));
    fechar();
    if (b && b.isConnected) b.focus();
  }

  /* fecha os campos, e o horário volta à linha (ele já está no menu das funções e no rascunho) */
  function fechar() {
    var a = aberto;
    if (!a) return;
    aberto = null;
    document.removeEventListener('click', aoClicarFora, true);
    if (RosterWork.fecharDropdowns && a.cfg.linha.isConnected) RosterWork.fecharDropdowns(a.cfg.linha);
    a.naLinha.remove();
    a.el.remove();
    a.cfg.horas.classList.remove('oculto');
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
