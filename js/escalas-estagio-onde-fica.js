/* ============================================================
   ESCALAS — o Horário e onde fica do estagiário no dia
   Embaixo do nome, na lista Estagiários do menu do dia
   (escalas-celula-estagiario-caixa.js), de quem entra e de quem já está
   no dia, a caixa única do horário e do onde fica dele, com o visual do Mudar o horário e onde fica da
   Operação Verão (op-verao-onde-fica.js, as mesmas classes), de cima
   para baixo:
   - o Horário do dia: o nome do turno igual a ele (sem nenhum, também
     com mais de um horário, o Personalizado) e o horário, um embaixo do
     outro, um botão só, que abre embaixo, no bloco aberto, a lista de horários
     (geral-lista-horarios.js: 24 horas, Dia e Noite e o Personalizado
     com o Adicionar horário, no relógio do dia de serviço, das 08h às
     08h); o turno fora das horas livres dele fica apagado, com a dica;
     os campos só têm as horas livres dele. Quem entra começa nas horas
     livres; quem já está, no horário dele;
   - os Postos (escalas-estagio-posto.js › postos, o mesmo molde): O
     sistema distribui pelo rodízio (o começo de quem entra) ou Escolher os postos e,
     só embaixo deste, uma linha por função dos postos do dia (a
     instalação, só o nome da função; a viatura, o prefixo e a função),
     cada uma na linha com horário (escalas-painel-quem.js ›
     linhaComHorario): só o quadradinho marca e desmarca; o nome com o
     horário dele ali abre embaixo a mesma lista de horários (na
     desmarcada, sem nada escolhido: abrir não marca, e o horário
     escolhido marca na hora); o Condutor da viatura que a CNH
     dele não dirige, desligado, com a dica. Com uma função só, o nome
     escrito, sem escolha (o sistema distribui pelo estágio). No
     pelotão sem postos no estágio dele (Ajustes › Estágios), não há
     rodízio: só as linhas das funções e, sem nenhuma marcada, ele
     fica sem função;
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
   o clique de novo no nome também, e o Esc desiste só dela (o dia e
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
       vaga, periodos }]; null, o rodízio), semRodizio (o pelotão sem postos no estágio dele), linhas (as funções dos postos
       do dia), dados, dirige (as viaturas que ele dirige), aoMudar() }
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
  var conta = 0;   // o id do que abre embaixo do horário do dia e o nome das bolinhas dos Postos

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
  /* as horas do posto que entra: as do dia dele que ainda não têm posto; sem nenhuma, o dia todo dele */
  function horasNovas(e) { var sobra = semPosto(e); return periodosDe(sobra.length ? sobra : diaDele(e)); }

  /* ---------- o estado dele ---------- */

  /* na primeira vez: o dia dele (o de quem entra, nas horas livres) e as funções dos postos do dia, com as escolhidas
     marcadas (nenhuma: o rodízio) */
  function iniciar(e, cfg) {
    if (e.postos) return;
    e.livres = faixas(cfg.livres);
    e.base = cfg.dia ? faixas(cfg.dia) : e.livres.slice();
    e.semRodizio = !!cfg.semRodizio;
    e.escolher = !!cfg.escolhidas || e.semRodizio;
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
    d.pecas.texto.textContent = t ? t.nome : msg().horarioPersonalizado;
    pintarHora(d.pecas.horas, periodosDe(dia));
  }

  /* a linha do Horário do dia (no molde da caixa): ela toda abre embaixo a lista de horários do dia */
  function montarDia(a) {
    var it = a.el.querySelector('.escala-celula-estagiario-dia');
    var d = { dia: true, pecas: { el: it, nome: it.querySelector('.escala-funcoes-nome'), texto: it.querySelector('.escala-funcoes-texto'),
      horas: it.querySelector('.escala-funcoes-horas'), abaixo: it.querySelector('.escala-funcoes-abaixo') } };
    d.pecas.nome.setAttribute('data-dica', L().funcoesHorarioDica(true));
    d.pecas.abaixo.id = 'escala-estagio-onde-fica-abaixo-' + (++conta);
    d.pecas.nome.setAttribute('aria-controls', d.pecas.abaixo.id);
    d.pecas.nome.addEventListener('click', function () { abrirHorario(a, d); });
    /* o turno escolhido embaixo não é a escolha do menu em volta (no painel do dia, a caixa fica dentro do menu): o clique
       para aqui */
    d.pecas.abaixo.addEventListener('click', function (ev) { if (ev.target.closest('[role="menuitemradio"]')) ev.stopPropagation(); });
    a.linhaDia = d;
    pintarDia(a);
  }

  /* uma função: o quadradinho e o nome com o horário (vazio na que ele não tem) */
  function montarLinha(a, p) {
    p.pecas = RW.escalasPainelQuem.linhaComHorario({ texto: p.texto, abreEmbaixo: true,
      aoMarcar: function (sim) { marcar(a, p, sim); }, aoAbrir: function () { abrirHorario(a, p); } });
    if (!p.pecas) return null;
    pintarLinha(p);
    return p.pecas.el;
  }
  /* a marca, o horário e a dica de agora (na desligada, o porquê) */
  function pintarLinha(p) {
    p.pecas.pintar({ marcado: p.marcado, travado: p.desligado, dica: p.desligado ? p.dica : L().funcoesHorarioDica(p.marcado) });
    pintarHora(p.pecas.horas, p.marcado ? p.periodos : []);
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

  /* as funções (só com o Escolher) e o fim; o horário aberto de um posto fecha (o do dia fica) e o foco volta à mesma parte
     da mesma função */
  function desenhar(a) {
    if (!a.caixas) return;
    if (a.aberta !== a.linhaDia) a.aberta = null;
    var foco = a.e.postos.filter(function (p) { return p.pecas && p.pecas.el.contains(document.activeElement); })[0];
    var parte = foco && foco.pecas.caixa.contains(document.activeElement) ? 'caixa' : 'nome';
    a.caixas.textContent = '';
    a.caixas.classList.toggle('oculto', !a.e.escolher);
    a.fim = [];
    a.e.postos.forEach(function (p) { p.pecas = null; });
    if (!a.e.escolher) return;
    a.e.postos.forEach(function (p) {
      var it = montarLinha(a, p);
      if (it) a.caixas.appendChild(it);
    });
    desenharFim(a);
    if (foco && foco.pecas) foco.pecas[parte].focus();
  }

  /* os Postos (o molde do escalasEstagioPosto): com uma função só, o nome escrito; senão, o rodízio ou o Escolher; sem
     rodízio, só as funções */
  function montarPostos(a) {
    var el = RW.tpl('tpl-escala-estagio-posto'), lugar = a.el.querySelector('.escala-celula-estagiario-posto-lugar');
    if (!el || !lugar) return;
    lugar.appendChild(el);
    var escrito = el.querySelector('.escala-estagio-escrito'), opcoes = el.querySelector('.escala-estagio-posto-opcoes');
    var uma = a.e.postos.length <= 1 && !a.e.semRodizio;
    el.classList.toggle('escala-estagio-posto--sem-rodizio', a.e.semRodizio);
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
    var novas = sim ? horasNovas(a.e) : [];
    p.marcado = sim;
    p.periodos = novas;
    aplicar(a);
    pintarDia(a);
    desenhar(a);
  }

  /* o horário do dia ou de uma função: embaixo dele, a lista de horários (24 horas, Dia, Noite e o Personalizado com o
     Adicionar horário, nas horas livres dele; o turno fora delas, apagado). Na função desmarcada, nada vem escolhido: abrir
     não marca, e a escolha marca na hora. O clique de novo no nome fecha; cada escolha já foi para a tela */
  function abrirHorario(a, x) {
    var era = a.aberta;
    fecharHorario(a);
    var escolhido = x.dia || x.marcado;
    var agora = x.dia ? periodosDe(diaDele(a.e)) : x.marcado ? x.periodos : horasNovas(a.e);
    if (era === x || !agora.length) return;
    var el = LH().criar({ turnos: LH().turnosServico(), atual: { periodos: agora }, varios: true, servico: true, semEscolha: !escolhido,
      campos: H().opcoesHoras(periodosDe(a.e.livres)),
      apagado: function (t) {
        return H().menos([H().faixa({ hi: t.inicio, hf: t.fim })], a.e.livres).length ? msg().foraDasHorasLivres : '';
      },
      aoTurno: function (t) {
        fecharHorario(a);
        escolher(a, x, [{ hi: t.inicio, hf: t.fim }]);
        x.pecas.nome.focus();
      },
      aoPersonalizado: function (periodos) { escolher(a, x, periodos); } });
    if (!el) return;
    x.antes = guardar(a);
    x.pecas.abaixo.appendChild(el);
    x.pecas.abaixo.classList.remove('oculto');
    x.pecas.nome.setAttribute('aria-expanded', 'true');
    a.aberta = x;
  }
  function fecharHorario(a) {
    var x = a.aberta;
    a.aberta = null;
    if (!x) return;
    x.pecas.abaixo.textContent = '';
    x.pecas.abaixo.classList.add('oculto');
    x.pecas.nome.setAttribute('aria-expanded', 'false');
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
  /* o horário novo da função, que marca a desmarcada: fora do dia, o dia aumenta junto */
  function mudarHorario(a, p, fs) {
    p.marcado = true;
    p.periodos = periodosDe(fs);
    pintarLinha(p);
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
    if (x.pecas.nome.isConnected) x.pecas.nome.focus();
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
       escolhido, e segue para o que foi clicado; o clique no nome dela fica com ele (fecha) */
    el.addEventListener('click', function (ev) {
      var x = a.aberta;
      if (x && !x.pecas.abaixo.contains(ev.target) && !x.pecas.nome.contains(ev.target)) fecharHorario(a);
    }, true);
    return { el: el, esc: function () { return escHorario(a); } };
  }

  RW.escalasEstagioOndeFica = {
    criar: criar,
    periodos: function (e) { return e.postos ? periodosDe(diaDele(e)) : null; },
    funcoes: function (e) {
      if (!e.postos || !e.escolher || (e.semRodizio && !marcados(e).length)) return null;
      return marcados(e).map(function (p) { return { posto: p.posto, funcao: p.funcao, vaga: p.vaga, periodos: p.periodos.map(copiar) }; });
    },
    falta: function (e) { return !!e.postos && e.escolher && !e.semRodizio && !marcados(e).length; },
    desistirDoEscolher: function (e) {
      if (!e.postos || !e.escolher || e.semRodizio || marcados(e).length) return;
      e.escolher = false;
    }
  };
})();
