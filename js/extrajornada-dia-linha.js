/* ============================================================
   EXTRAJORNADA — painel do dia: a linha do militar
   O mesmo no painel da Distribuição e dos Ajustes e na aba Extrajornada
   do painel da Escala. O horário escrito à direita:
   - quem tem extra no dia: o clique no horário abre a caixa da extra
     dele (extrajornada-celula.js, as telas 'painel-extrajornada' e
     'painel-escala'), já no Mudar o horário; o lápis e o resto da linha
     abrem a mesma caixa, no menu;
   - quem não tem (menos os Indisponíveis): o clique na linha abre a
     lista de horários, para pôr;
   - nos outros dias dele (o clique nas cotas, extrajornada-dia-outros.js),
     cada dia abre a caixa daquele dia, também no Mudar o horário; o que
     ficou sem horário abre a lista.
   O dia que não muda mais: só o horário, para ler. Quem desenha a linha
   é o painel (extrajornada-dia.js). Tudo vai ao rascunho do mês
   (RosterWork.extrajornadaGrade), e só o Salvar do rodapé largo grava.
   Não cria HTML (clona moldes) nem escreve estilo (só classList).
   RosterWork.extrajornadaDiaLinha.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};
  /* o grupo da linha clicada: o militar pode ter duas linhas no dia (a do grupo dele e a cinza, no Neste dia), e a caixa
     fica na clicada */
  var grupoClicado = '';

  function C() { return RW.extrajornadaCelula; }
  function G() { return RW.extrajornadaGrade; }
  function u() { return RW.extrajornadaUtil; }
  function msg() { return RW.mensagens.extrajornada.org; }
  function L() { return RW.mensagens.escala.linha; }
  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }
  function grupoDe(el) { var g = el.closest('.extrajornada-grupo'); return g ? g.getAttribute('data-grupo') : ''; }

  /* o dia que está aberto no painel */
  function noPainel(uid, k) {
    var a = RW.extrajornadaDia.aberto();
    return !!a && +a.uid === +uid && a.data === k;
  }

  /* a peça da caixa: a linha dele no dia aberto, ou a do outro dia, embaixo dela (a do grupo clicado primeiro) */
  function peca(uid, k, cpf) {
    var corpo = RW.painel.corpo();
    var seletor = noPainel(uid, k) ? '.extrajornada-painel-militar[data-cpf="' + cpf + '"]'
      : '.extrajornada-outro[data-cpf="' + cpf + '"][data-dia="' + k + '"] > .extrajornada-outro-linha';
    var lista = corpo ? [].filter.call(corpo.querySelectorAll(seletor), function (e) { return e.getClientRects().length > 0; }) : [];
    return lista.filter(function (e) { return grupoDe(e) === grupoClicado; })[0] || lista[0] || null;
  }

  /* as duas telas da caixa; o Abrir o painel do dia, só no outro dia dele (o dia da linha já está aberto) */
  function semJunto() { return []; }
  C().tela('painel-extrajornada', {
    textos: 'extrajornada', topo: 0, peca: peca, junto: semJunto, semPainel: noPainel,
    painel: function (uid, k) { RW.extrajornadaDia.abrir(uid, k); }
  });
  C().tela('painel-escala', {
    textos: 'escala', topo: 0, peca: peca, junto: semJunto, semPainel: noPainel,
    painel: function (uid, k) {
      var un = u().unidade(uid) || {};
      RW.escalasPainel.abrirDia({ unidadeId: uid, iso: k, unidadeNome: un.nome || '', unidadeCidade: un.cidade || '' }, 'extra');
    },
    extrajornada: function (uid, k) { if (RW.irParaPagina) RW.irParaPagina('extrajornada', 'organizar', k + '|' + uid); }
  });

  function tela() { return RW.extrajornadaDia.naEscala() ? 'painel-escala' : 'painel-extrajornada'; }

  /* a caixa dele no dia: a da extra (noHorario: já no Mudar o horário) ou, sem extra, a lista de horários */
  function abrir(el, m, uid, k, temExtra, noHorario) {
    grupoClicado = grupoDe(el);
    if (temExtra) C().abrirNome(tela(), uid, k, m.cpf, nomeDe(m), null, noHorario);
    else C().abrirLista(tela(), uid, k, m.cpf, nomeDe(m));
  }

  /* o horário escrito ("20h → 08h"); com o que fazer, é o botão que abre a edição dele */
  function hora(v, m, aoClicar) {
    var h = RW.extrajornadaHorarios.escrito(v), el = h ? RW.tpl(aoClicar ? 'tpl-extrajornada-painel-hora' : 'tpl-escala-distribuicao-hora') : null;
    if (!el) return null;
    el.classList.add('extrajornada-painel-hora');
    el.querySelector('.escala-distribuicao-hora-ini').textContent = h.ini;
    el.querySelector('.escala-distribuicao-hora-fim').textContent = h.fim;
    if (aoClicar) {
      el.setAttribute('data-dica', msg().mudarHorarioDe(nomeDe(m)));
      el.addEventListener('click', aoClicar);
    }
    return el;
  }

  /* o clique na linha, fora dos botões e dos outros dias dele; sem botão próprio (quem não tem extra), o Enter e o espaço
     também */
  function clicavel(el, fazer, teclado) {
    el.classList.add('extrajornada-escolhivel');
    el.addEventListener('click', function (ev) { if (!ev.target.closest('button, .extrajornada-painel-outros')) fazer(); });
    if (!teclado) return;
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.addEventListener('keydown', function (ev) {
      if (ev.target === el && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); fazer(); }
    });
  }

  function temHoras(v, uid) { return !!v && G().naUnidade(v, uid) && G().blocos(v).length > 0; }

  /* a linha do militar no dia aberto (extrajornada-dia.js › linhaMilitar). sai: a linha em cinza de quem sai ao salvar,
     que já tem a dica dela */
  function linha(lin, m, uid, k, sai) {
    var v = G().vagaDe(m.cpf, k), tem = temHoras(v, uid), pode = C().editavel(k);
    lin.setAttribute('data-cpf', m.cpf);
    function menu() { abrir(lin, m, uid, k, true, false); }
    function por() { abrir(lin, m, uid, k, false); }
    var nome = lin.querySelector('.escala-distribuicao-nome'), cotas = lin.querySelector('.extrajornada-painel-cotas');
    if (tem) {
      var h = hora(v, m, pode ? function () { abrir(lin, m, uid, k, true, true); } : null);
      if (h) lin.insertBefore(h, cotas);
    }
    if (!pode || (!tem && G().travado())) return;
    if (!tem) {
      clicavel(lin, por, true);
      if (!sai) nome.setAttribute('data-dica', msg().adicionarExtraPara(nomeDe(m)));
      return;
    }
    var lapis = RW.tpl('tpl-extrajornada-painel-lapis'), dica = L().editar(nomeDe(m));
    lapis.setAttribute('aria-label', dica);
    lapis.setAttribute('data-dica', dica);
    lapis.addEventListener('click', menu);
    lin.insertBefore(lapis, cotas.nextSibling);
    nome.setAttribute('data-dica', dica);
    clicavel(lin, menu);
  }

  RW.extrajornadaDiaLinha = {
    linha: linha,
    /* um outro dia dele (extrajornada-dia-outros.js): a caixa daquele dia, já no horário */
    abrirDia: function (el, m, uid, k, temExtra) { abrir(el, m, uid, k, temExtra, true); },
    /* o painel se refez: a caixa aberta numa linha acha a linha nova */
    procurar: function () { C().procurarNa(tela()); }
  };
})();
