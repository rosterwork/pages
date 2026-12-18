/* ============================================================
   ESCALAS — o Horário e onde fica do estagiário no dia
   Embaixo do nome, na lista Estagiários do menu do dia
   (escalas-celula-estagiario-caixa.js), de quem entra e de quem já está
   no dia, a caixa única do horário e do onde fica dele, com o visual do Mudar o horário e onde fica da
   Operação Verão (op-verao-onde-fica.js, as mesmas classes), de cima
   para baixo:
   - o Horário do dia: o nome do turno igual a ele (sem nenhum, também
     com mais de um horário, o Personalizado) e o horário, um embaixo do
     outro, que abre embaixo, no bloco aberto, a lista de horários
     (geral-lista-horarios.js: 24 horas, Dia e Noite e o Personalizado
     com o Adicionar horário, no relógio do dia de serviço, das 08h às
     08h); o turno fora das horas livres dele fica apagado, com a dica;
     os campos só têm as horas livres dele. Quem entra começa nas horas
     livres; quem já está, no horário dele;
   - os Postos (escalas-estagio-posto.js › postos, o mesmo molde): O
     sistema distribui pelo rodízio (o começo de quem entra) ou Escolher os postos e,
     só embaixo deste, uma linha por função dos postos do dia (a
     instalação, só o nome da função; a viatura, o prefixo e a função),
     cada uma com a caixa de marcar e o horário dele ali, que abre
     embaixo a mesma lista de horários; o Condutor da viatura que a CNH
     dele não dirige, desligado, com a dica. Com uma função só, o nome
     escrito, sem escolha (o sistema distribui pelo estágio);
   - no fim, com o Escolher, o Sem função, em amarelo: as horas do dia
     dele sem posto.
   Um manda no outro, na hora: o dia que aumenta põe as horas novas no
   Sem função; o que diminui tira as horas dos postos, e o posto que fica
   sem nenhuma sai (desmarcado); o horário de um posto fora do dia
   aumenta o dia junto, só nas horas livres dele (e o dia volta quando o
   posto volta). Marcar um posto pega as
   horas do Sem função; sem nenhuma, o dia todo dele. Dois postos no
   mesmo horário valem (o estágio deixa ficar em todos ao mesmo tempo),
   sem aviso. O Escolher sem nenhum marcado é a pergunta pela metade.
   Uma lista de horários aberta por vez; o turno escolhido fecha a lista,
   o clique de novo no horário também, e o Esc desiste só dela (o dia e
   os postos voltam a como estavam quando ela abriu); o clique em outro
   lugar da caixa fecha a lista, guardando, e faz o que foi clicado.
   O que muda fica no estado dele (a caixa que fecha e abre de
   novo volta igual) e cada escolha avisa a tela (aoMudar), que leva ao
   rascunho: o horário do dia pelo aplicarColocacao e as funções
   escolhidas pelo escalasEstagioPosto.aplicarFuncoes (o rodízio não
   guarda nada).
   Não cria HTML (clona os moldes) nem escreve estilo.
   API: RosterWork.escalasEstagioOndeFica
     criar(lugar, cfg) -> { el, esc() } ou null. cfg = { estado ({} na
       primeira vez), livres ([{ hi, hf }], as horas livres dele e as do
       estágio de quem já está), dia (o horário de quem já está),
       escolhidas (as funções dele já escolhidas: [{ posto (o id), funcao,
       vaga, periodos }]; null, o rodízio), linhas (as funções dos postos do dia), dados, dirige (as
       viaturas que ele dirige), aoMudar() }
     periodos(estado) (o horário do dia), funcoes(estado) (as funções
     escolhidas: [{ posto, funcao, vaga, periodos }], ou null no rodízio),
     falta(estado) (o Escolher sem nenhum marcado), desistirDoEscolher
     (estado) (o que ficou pela metade volta ao rodízio)
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function H() { return RW.horario; }
  function LH() { return RW.listaHorarios; }
  function EP() { return RW.escalasEstagioPosto; }
  function msg() { return RW.mensagens.escala; }
  function L() { return RW.mensagens.escala.linha; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  var conta = 0;   // os ids do que abre embaixo do horário do dia e de cada posto

  /* ---------- as contas (minutos desde as 08h, as faixas do geral-horario) ---------- */

  function faixas(periodos) { return H().uniao((periodos || []).map(H().faixa)); }
  function periodosDe(fs) { return fs.map(H().periodo); }
  /* as horas de fs dentro das faixas de dentro */
  function dentro(fs, de) {
    var r = [];
    fs.forEach(function (f) { de.forEach(function (s) { var x = H().cruza(f, s); if (x) r.push(x); }); });
    return H().uniao(r);
  }

  function marcados(e) { return e.escolher ? e.postos.filter(function (p) { return p.marcado; }) : []; }
  /* as horas dos postos marcados, juntas */
  function nosPostos(e) {
    var fs = [];
    marcados(e).forEach(function (p) { fs = fs.concat(faixas(p.periodos)); });
    return H().uniao(fs);
  }
  /* o dia dele: o horário do dia junto com as horas dos postos (o posto fora do dia o aumenta) */
  function diaDele(e) { return H().uniao(e.base.concat(nosPostos(e))); }
  /* as horas do dia dele sem posto (o Sem função) */
  function semPosto(e) { return e.escolher ? H().menos(diaDele(e), nosPostos(e)) : []; }

  /* ---------- o estado dele ---------- */

  /* na primeira vez: o dia dele (o de quem entra, nas horas livres) e as funções dos postos do dia, com as escolhidas
     marcadas (nenhuma: o rodízio) */
  function iniciar(e, cfg) {
    if (e.postos) return;
    e.livres = faixas(cfg.livres);
    e.base = cfg.dia ? faixas(cfg.dia) : e.livres.slice();
    e.escolher = !!cfg.escolhidas;
    e.postos = (EP().postos(cfg.linhas, cfg.dados) || []).map(function (v) {
      var semCnh = EP().naoDirige(cfg.dirige, v.posto, v.funcao);
      var ja = (cfg.escolhidas || []).filter(function (x) { return String(x.posto) === String(v.posto.id) && x.funcao === v.funcao; })[0];
      return { posto: v.posto, funcao: v.funcao, texto: v.texto, desligado: semCnh && !ja,
        dica: semCnh ? msg().seletorMotivo.cnh(v.posto.cnh) : null, marcado: !!ja, vaga: !!ja && !!ja.vaga,
        periodos: ja ? ja.periodos.map(copiar) : [] };
    });
  }

  /* ---------- o desenho ---------- */

  function pintarHora(botao, periodos) {
    botao.textContent = '';
    periodos.forEach(function (p) { var h = RW.escalasPainel.pecas.hora(p); if (h) botao.appendChild(h); });
  }

  /* o Horário do dia: o nome do turno igual a ele (sem nenhum, o Personalizado) e o horário, um embaixo do outro */
  function pintarDia(a) {
    var dia = diaDele(a.e), d = a.linhaDia;
    var t = dia.length === 1 ? LH().turnosServico().filter(function (x) {
      var f = H().faixa({ hi: x.inicio, hf: x.fim });
      return f[0] === dia[0][0] && f[1] === dia[0][1];
    })[0] : null;
    d.texto.textContent = t ? t.nome : msg().horarioPersonalizado;
    pintarHora(d.hora, periodosDe(dia));
  }

  /* o que abre embaixo do horário (o dia ou um posto): o botão e o lugar ligados; o turno escolhido embaixo não é a escolha
     do menu em volta (no painel do dia, a caixa fica dentro do menu), então o clique para aqui */
  function ligarAbaixo(a, x) {
    x.abaixo.id = 'escala-estagio-onde-fica-abaixo-' + (++conta);
    x.hora.setAttribute('aria-controls', x.abaixo.id);
    x.hora.addEventListener('click', function () { abrirHorario(a, x); });
    x.abaixo.addEventListener('click', function (ev) { if (ev.target.closest('[role="menuitemradio"]')) ev.stopPropagation(); });
  }

  /* a linha do Horário do dia (no molde da caixa) */
  function montarDia(a) {
    var it = a.el.querySelector('.escala-celula-estagiario-dia');
    var d = { dia: true, texto: it.querySelector('.escala-funcoes-fixa-texto'), hora: it.querySelector('.escala-funcoes-hora'),
      abaixo: it.querySelector('.escala-funcoes-abaixo') };
    d.hora.setAttribute('aria-label', msg().horarioDoDia);
    d.hora.setAttribute('data-dica', L().funcoesHorarioDica);
    ligarAbaixo(a, d);
    a.linhaDia = d;
    pintarDia(a);
  }

  /* uma função: a caixa de marcar com o nome e o horário (vazio na que ele não tem) */
  function montarLinha(a, p) {
    var it = RW.tpl('tpl-escala-estagio-onde-fica-linha');
    if (!it) return null;
    RW.escalasPainelQuem.marcar(it.querySelector('.escala-funcoes-caixa'), [{ texto: p.texto, marcado: p.marcado,
      desligado: p.desligado, dica: p.dica }], function (sim) { marcar(a, p, sim.length > 0); });
    p.hora = it.querySelector('.escala-funcoes-hora');
    p.abaixo = it.querySelector('.escala-funcoes-abaixo');
    pintarHora(p.hora, p.marcado ? p.periodos : []);
    p.hora.setAttribute('aria-label', L().funcoesHorario(p.texto));
    if (p.marcado) p.hora.setAttribute('data-dica', L().funcoesHorarioDica);
    p.hora.disabled = !p.marcado;
    ligarAbaixo(a, p);
    p.el = it;
    return it;
  }

  /* o fim da lista: depois do traço, as horas sem posto (o Sem função, em amarelo) */
  function desenharFim(a) {
    a.fim.forEach(function (n) { n.remove(); });
    a.fim = [];
    var sem = semPosto(a.e);
    if (!sem.length || !a.caixas) return;
    var traco = RW.tpl('tpl-escala-funcoes-grupo'), it = RW.tpl('tpl-escala-funcoes-fixa');
    if (traco) { traco.querySelector('.escala-funcoes-grupo-titulo').classList.add('oculto'); a.fim.push(traco); }
    if (it) {
      it.classList.add('escala-funcoes-fixa--alerta');
      it.querySelector('.escala-funcoes-fixa-texto').textContent = msg().semFuncaoRotulo;
      pintarHora(it.querySelector('.escala-funcoes-fixa-horas'), periodosDe(sem));
      a.fim.push(it);
    }
    a.fim.forEach(function (n) { a.caixas.appendChild(n); });
  }

  /* as funções (só com o Escolher) e o fim; o horário aberto de um posto fecha (o do dia fica) e o foco volta à mesma */
  function desenhar(a) {
    if (!a.caixas) return;
    if (a.aberta !== a.linhaDia) a.aberta = null;
    var foco = a.e.postos.filter(function (p) { return p.el && p.el.contains(document.activeElement); })[0];
    a.caixas.textContent = '';
    a.caixas.classList.toggle('oculto', !a.e.escolher);
    a.fim = [];
    a.e.postos.forEach(function (p) { p.el = null; });
    if (!a.e.escolher) return;
    a.e.postos.forEach(function (p) {
      var it = montarLinha(a, p);
      if (it) a.caixas.appendChild(it);
    });
    desenharFim(a);
    if (foco && foco.el) foco.el.querySelector('.escala-marcar').focus();
  }

  /* os Postos (o molde do escalasEstagioPosto): com uma função só, o nome escrito; senão, o rodízio ou o Escolher */
  function montarPostos(a) {
    var el = RW.tpl('tpl-escala-estagio-posto'), lugar = a.el.querySelector('.escala-celula-estagiario-posto-lugar');
    if (!el || !lugar) return;
    lugar.appendChild(el);
    var escrito = el.querySelector('.escala-estagio-escrito'), opcoes = el.querySelector('.escala-estagio-posto-opcoes');
    var uma = a.e.postos.length <= 1;
    escrito.classList.toggle('oculto', !uma);
    opcoes.classList.toggle('oculto', uma);
    if (uma) { escrito.textContent = a.e.postos.length ? a.e.postos[0].texto : ''; return; }
    a.caixas = el.querySelector('.escala-estagio-posto-lista');
    var nome = 'escala-estagio-onde-fica-' + (++conta);
    [].forEach.call(opcoes.querySelectorAll('input[type="radio"]'), function (r) {
      r.name = nome;
      r.checked = r.value === (a.e.escolher ? 'escolher' : 'rodizio');
      r.addEventListener('change', function () {
        if (!r.checked) return;
        a.e.escolher = r.value === 'escolher';
        a.e.postos.forEach(function (p) { p.marcado = false; p.periodos = []; });
        aplicar(a);
        pintarDia(a);
        desenhar(a);
      });
    });
    desenhar(a);
  }

  /* ---------- as escolhas ---------- */

  /* a escolha de agora: a tela leva ao rascunho */
  function aplicar(a) {
    if (a.cfg.aoMudar) a.cfg.aoMudar();
  }

  /* marcado: as horas do dia dele que ainda não têm posto; sem nenhuma, o dia todo dele. Desmarcado: as horas ficam no Sem
     função */
  function marcar(a, p, sim) {
    var sobra = sim ? semPosto(a.e) : [];
    p.marcado = sim;
    p.periodos = sim ? periodosDe(sobra.length ? sobra : diaDele(a.e)) : [];
    aplicar(a);
    pintarDia(a);
    desenhar(a);
  }

  /* o horário do dia ou de uma função: embaixo dele, a lista de horários (24 horas, Dia, Noite e o Personalizado com o
     Adicionar horário, nas horas livres dele; o turno fora delas, apagado). O clique de novo no horário fecha; cada escolha
     já foi para a tela */
  function abrirHorario(a, x) {
    var era = a.aberta;
    fecharHorario(a);
    var agora = x.dia ? periodosDe(diaDele(a.e)) : x.periodos;
    if (era === x || !agora.length) return;
    var el = LH().criar({ turnos: LH().turnosServico(), atual: { periodos: agora }, varios: true, servico: true,
      campos: H().opcoesHoras(periodosDe(a.e.livres)),
      apagado: function (t) {
        return H().menos([H().faixa({ hi: t.inicio, hf: t.fim })], a.e.livres).length ? msg().foraDasHorasLivres : '';
      },
      aoTurno: function (t) {
        fecharHorario(a);
        escolher(a, x, [{ hi: t.inicio, hf: t.fim }]);
        x.hora.focus();
      },
      aoPersonalizado: function (periodos) { escolher(a, x, periodos); } });
    if (!el) return;
    x.antes = guardar(a);
    x.abaixo.appendChild(el);
    x.abaixo.classList.remove('oculto');
    x.hora.setAttribute('aria-expanded', 'true');
    a.aberta = x;
  }
  function fecharHorario(a) {
    var x = a.aberta;
    a.aberta = null;
    if (!x) return;
    x.abaixo.textContent = '';
    x.abaixo.classList.add('oculto');
    x.hora.setAttribute('aria-expanded', 'false');
  }
  /* o horário escolhido vale no dia ou na função, só nas horas livres dele */
  function escolher(a, x, periodos) {
    var fs = dentro(faixas(periodos), a.e.livres);
    if (!fs.length) return;
    if (x.dia) mudarDia(a, fs);
    else mudarHorario(a, x, fs);
  }
  /* o horário do dia mudou: as horas novas ficam no Sem função; os postos perdem as que saíram, e o que fica sem nenhuma
     sai (desmarcado) */
  function mudarDia(a, fs) {
    a.e.base = fs;
    marcados(a.e).forEach(function (p) {
      var ficam = dentro(faixas(p.periodos), fs);
      p.marcado = ficam.length > 0;
      p.periodos = periodosDe(ficam);
    });
    aplicar(a);
    pintarDia(a);
    desenhar(a);
  }
  /* o horário novo da função: fora do dia, o dia aumenta junto */
  function mudarHorario(a, p, fs) {
    p.periodos = periodosDe(fs);
    pintarHora(p.hora, p.periodos);
    aplicar(a);
    pintarDia(a);
    desenharFim(a);
  }

  /* o dia e os postos de agora (o Esc da lista de horários volta a eles) */
  function guardar(a) {
    return { base: a.e.base.map(function (f) { return f.slice(); }), postos: a.e.postos.map(function (p) {
      return { marcado: p.marcado, periodos: p.periodos.map(copiar) };
    }) };
  }
  function voltar(a, g) {
    a.e.base = g.base;
    a.e.postos.forEach(function (p, i) {
      p.marcado = g.postos[i].marcado;
      p.periodos = g.postos[i].periodos;
    });
    aplicar(a);
    pintarDia(a);
    desenhar(a);
  }

  /* o Esc com uma lista de horários aberta fecha só ela, e o dia e os postos voltam a como estavam quando ela abriu */
  function escHorario(a) {
    var x = a.aberta;
    if (!x) return false;
    fecharHorario(a);
    if (JSON.stringify(guardar(a)) !== JSON.stringify(x.antes)) voltar(a, x.antes);
    if (x.hora.isConnected) x.hora.focus();
    return true;
  }

  /* ---------- abrir ---------- */

  function criar(lugar, cfg) {
    var el = RW.tpl('tpl-escala-celula-estagiario');
    if (!el || !lugar || !cfg.estado) return null;
    iniciar(cfg.estado, cfg);
    var a = { el: el, e: cfg.estado, cfg: cfg, caixas: null, fim: [], aberta: null, linhaDia: null };
    lugar.textContent = '';
    lugar.appendChild(el);
    montarDia(a);
    montarPostos(a);
    /* o clique em outro lugar da caixa (o rodízio, outro posto) fecha a lista de horários aberta, guardando o que já foi
       escolhido, e segue para o que foi clicado; o clique no horário dela fica com ele (fecha) */
    el.addEventListener('click', function (ev) {
      var x = a.aberta;
      if (x && !x.abaixo.contains(ev.target) && !x.hora.contains(ev.target)) fecharHorario(a);
    }, true);
    return { el: el, esc: function () { return escHorario(a); } };
  }

  RW.escalasEstagioOndeFica = {
    criar: criar,
    periodos: function (e) { return e.postos ? periodosDe(diaDele(e)) : null; },
    funcoes: function (e) {
      if (!e.postos || !e.escolher) return null;
      return marcados(e).map(function (p) { return { posto: p.posto, funcao: p.funcao, vaga: p.vaga, periodos: p.periodos.map(copiar) }; });
    },
    falta: function (e) { return !!e.postos && e.escolher && !marcados(e).length; },
    desistirDoEscolher: function (e) {
      if (!e.postos || !e.escolher || marcados(e).length) return;
      e.escolher = false;
    }
  };
})();
