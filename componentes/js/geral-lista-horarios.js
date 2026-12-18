/* ============================================================
   COMPONENTE — a lista de horários
   A mesma em todo o site (a Op. Verão, a Extrajornada e o
   estagiário da Escala): um item por turno, com a bolinha (marcada no
   turno igual ao horário de agora da pessoa), o nome e, na ponta
   direita, as horas dele; e o Personalizado, com os campos no lugar
   das horas. Sem o Personalizado marcado, os campos repetem em cinza
   as horas do turno marcado; o clique num campo marca a bolinha dele.
   Com nada escolhido ainda (semEscolha), nenhuma bolinha vem marcada e
   os campos trazem, em cinza, as horas sugeridas: só a escolha vale.
   O turno que não pode fica apagado, com a dica do porquê. Onde a
   pessoa pode ter mais de um horário, os campos baixos e o Adicionar
   horário no primeiro (o reloginho): mais um horário embaixo,
   alinhado, cada um com o Remover este horário quando são mais de um.
   O relógio do dia é o da tela: de 00h a 23h (a Op. Verão, o fim
   depois do início no mesmo dia) ou o do dia de serviço da Escala, das
   08h às 08h do dia seguinte (o fim às 08h é o fim do dia).
   O que cada tela decide fica nela: quais turnos, o que fica apagado e
   o que acontece na escolha. Clona os moldes do index.html
   (#tpl-lista-horarios, -turno, -personalizado e -servico).
   API: RosterWork.listaHorarios
     criar(cfg) -> el (a lista pronta). cfg = { turnos ([{ nome, inicio,
       fim }]), atual ({ inicio, fim } ou, onde ela pode ter mais de um,
       { periodos: [{ hi, hf }] }), aoTurno(t, botao), aoPersonalizado
       (a cada horário que vale: (inicio, fim) ou, com varios, (periodos:
       um ou mais, sem se cruzar, na ordem do dia)), campos (as horas
       deles, { inicios, fins }; sem elas, o dia todo), varios,
       apagado(t) (o porquê de o turno não poder, ou vazio), servico (o
       relógio do dia de serviço), semEscolha (nada escolhido ainda: o
       atual são as horas sugeridas) }
     turnosServico() -> os turnos do dia de serviço ([{ nome, inicio, fim }]:
       24 horas, Dia e Noite, do molde #tpl-lista-horarios-servico)
     Para a tela que desenha a lista do seu jeito (a Extrajornada, com
     as horas de 6 em 6 e o fim que anda com o começo):
     lista() -> o lugar vazio; turno(t) -> o botão de um turno;
     personalizado() -> o Personalizado ({ el, campos (o lugar dos
     campos) }); bolinha(item, marcada); apagar(item, porque) (o
     turno ou o Personalizado apagado, com a dica; '' volta)
   Não cria HTML (clona os moldes) nem escreve estilo.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function H() { return RW.horario; }
  function hora(t) { return String(t || '').slice(0, 5); }
  function doisDigitos(h) { return ('0' + h).slice(-2); }

  /* ---------- o relógio do dia ---------- */

  /* minutos desde o começo do dia (00h, ou 08h no dia de serviço); o fim às 00h (às 08h) é o fim do dia */
  function emMin(t, servico, fim) {
    var p = String(t || '00:00').split(':'), m = parseInt(p[0], 10) * 60 + parseInt(p[1] || '0', 10);
    if (servico) m = (m - 480 + 1440) % 1440;
    return fim && m === 0 ? 1440 : m;
  }
  /* minutos desde o começo do dia -> "HH:MM" */
  function relogio(m, servico) {
    var t = ((servico ? m + 480 : m) % 1440 + 1440) % 1440;
    return doisDigitos(Math.floor(t / 60)) + ':' + doisDigitos(t % 60);
  }
  /* as horas cheias dos campos no dia todo: de 00h a 23h, ou as 24 do dia de serviço */
  function diaTodo(servico) {
    if (servico) return H().opcoesHoras();
    var lista = { inicios: [], fins: [] };
    for (var h = 0; h <= 23; h++) {
      if (h < 23) lista.inicios.push(doisDigitos(h));
      if (h > 0) lista.fins.push(doisDigitos(h));
    }
    return lista;
  }

  /* ---------- as peças ---------- */

  function lista() { return RW.tpl('tpl-lista-horarios'); }

  /* os turnos do dia de serviço (24 horas, Dia e Noite), pelo molde: [{ nome, inicio, fim }] */
  function turnosServico() {
    var el = RW.tpl('tpl-lista-horarios-servico');
    return el ? [].map.call(el.querySelectorAll('[data-inicio]'), function (x) {
      return { nome: x.textContent.trim(), inicio: x.getAttribute('data-inicio'), fim: x.getAttribute('data-fim') };
    }) : [];
  }

  /* o botão de um turno: o nome e as horas */
  function turno(t) {
    var b = RW.tpl('tpl-lista-horarios-turno');
    if (!b) return null;
    b.querySelector('.lista-horarios-nome').textContent = t.nome;
    b.querySelector('.lista-horarios-inicio').textContent = H().curta(t.inicio);
    b.querySelector('.lista-horarios-fim').textContent = H().curta(t.fim);
    return b;
  }

  /* o Personalizado, com o lugar dos campos */
  function personalizado() {
    var el = RW.tpl('tpl-lista-horarios-personalizado');
    return el ? { el: el, campos: el.querySelector('.lista-horarios-campos') } : null;
  }

  /* a bolinha de um item, marcada ou não */
  function bolinha(item, marcada) {
    item.querySelector('.geral-opcao-bolinha').classList.toggle('geral-opcao-bolinha--marcada', marcada);
    if (item.getAttribute('role') === 'menuitemradio') item.setAttribute('aria-checked', marcada ? 'true' : 'false');
  }

  /* o turno (o botão) ou o Personalizado apagado, com a dica do porquê; vazio, volta */
  function apagar(item, porque) {
    if (item.getAttribute('role') === 'menuitemradio') item.disabled = !!porque;
    else item.classList.toggle('lista-horarios-personalizado--desligado', !!porque);
    if (porque && porque !== true) item.setAttribute('data-dica', porque); else item.removeAttribute('data-dica');
  }

  /* ---------- a lista pronta ---------- */

  /* os horários de agora da pessoa, em HH:MM */
  function periodosDe(atual) {
    return (atual.periodos || [{ hi: atual.inicio, hf: atual.fim }]).map(function (p) { return { hi: hora(p.hi), hf: hora(p.hf) }; });
  }

  function criar(cfg) {
    var el = lista();
    if (!el) return null;
    var marcou = !!cfg.semEscolha, ps = cfg.atual ? periodosDe(cfg.atual) : [];
    (cfg.turnos || []).forEach(function (t) {
      var b = turno(t);
      if (!b) return;
      var igual = !marcou && ps.length === 1 && ps[0].hi === hora(t.inicio) && ps[0].hf === hora(t.fim);
      bolinha(b, igual);
      marcou = marcou || igual;
      if (!igual && cfg.apagado) apagar(b, cfg.apagado(t));
      b.addEventListener('click', function () { cfg.aoTurno(t, b); });
      el.appendChild(b);
    });
    var c = comCampos(ps, !marcou, cfg);
    if (c) el.appendChild(c);
    return el;
  }

  /* o Personalizado com os campos: cada horário que vale vai na hora */
  function comCampos(ps, marcado, cfg) {
    var p0 = personalizado();
    if (!p0) return null;
    var el = p0.el, o = el.querySelector('.geral-opcao-bolinha'), lugar = p0.campos;
    var servico = !!cfg.servico, varios = !!cfg.varios, opcoes = cfg.campos || diaTodo(servico);
    ps = (varios ? ps : ps.slice(0, 1)).map(function (p) { return { hi: p.hi, hf: p.hf }; });
    function faixa(p) { return [emMin(p.hi, servico), emMin(p.hf, servico, true)]; }
    o.classList.toggle('geral-opcao-bolinha--marcada', marcado);
    function marcar() {
      if (o.classList.contains('geral-opcao-bolinha--marcada')) return;
      if (el.parentNode) [].forEach.call(el.parentNode.querySelectorAll('[role="menuitemradio"]'), function (b) { bolinha(b, false); });
      o.classList.add('geral-opcao-bolinha--marcada');
    }
    /* cada horário com o fim depois do início, e nenhum cruzando outro */
    function valem() {
      return ps.every(function (p, i) {
        var f = faixa(p);
        return f[1] > f[0] && ps.every(function (q, j) { var g = faixa(q); return j <= i || f[1] <= g[0] || g[1] <= f[0]; });
      });
    }
    function escolheu() {
      marcar();
      if (!valem()) return;
      verAdicionar();
      if (varios) {
        cfg.aoPersonalizado(ps.slice().sort(function (x, y) { return faixa(x)[0] - faixa(y)[0]; })
          .map(function (p) { return { hi: p.hi, hf: p.hf }; }));
      } else cfg.aoPersonalizado(ps[0].hi, ps[0].hf);
    }
    /* as horas cheias (minutos desde o começo do dia) que nenhum horário usa, só as que os campos têm */
    function livres() {
      var ini = emMin(opcoes.inicios[0] + ':00', servico), fim = emMin(opcoes.fins[opcoes.fins.length - 1] + ':00', servico, true), r = [];
      for (var m = ini; m < fim; m += 60) {
        if (opcoes.inicios.indexOf(relogio(m, servico).slice(0, 2)) < 0) continue;
        if (!ps.some(function (p) { var f = faixa(p); return f[0] <= m && m < f[1]; })) r.push(m);
      }
      return r;
    }
    /* o Adicionar horário, só enquanto sobra hora (a conta muda com os campos, que ficam como estão) */
    function verAdicionar() {
      var b = lugar.querySelector('.horario-adicionar');
      if (b) b.classList.toggle('horario-acao--vazia', !livres().length);
    }
    /* mais um horário, de uma hora: a primeira livre depois do último (ou a primeira livre do dia) */
    function adicionar() {
      var r = livres(), depois = faixa(ps[ps.length - 1])[1];
      if (!r.length) return;
      var m = r.filter(function (x) { return x >= depois; })[0];
      if (m === undefined) m = r[0];
      ps.push({ hi: relogio(m, servico), hf: relogio(m + 60, servico) });
      desenhar(ps.length - 1);
      escolheu();
    }
    function remover(i) {
      ps.splice(i, 1);
      desenhar(0);
      escolheu();
    }
    /* os campos, um horário por linha; focar: o horário que fica com o cursor no primeiro campo */
    function desenhar(focar) {
      lugar.textContent = '';
      ps.forEach(function (p, i) {
        var linha = H().linha({ hi: p.hi, hf: p.hf, opcoes: opcoes, semAcoes: !varios,
          aoInicio: function (v) { p.hi = hora(v); escolheu(); },
          aoFim: function (v) { p.hf = hora(v); escolheu(); },
          aoRemover: varios && ps.length > 1 ? function () { remover(i); } : null,
          aoAdicionar: varios && i === 0 ? adicionar : null });
        if (!linha) return;
        if (varios) linha.classList.add('horario--baixo');
        lugar.appendChild(linha);
        if (i === focar) { var c = linha.querySelector('.dropdown-numeros-btn'); if (c) c.focus(); }
      });
      verAdicionar();
    }
    desenhar(-1);
    if (!cfg.semEscolha) lugar.addEventListener('focusin', marcar);
    return el;
  }

  RW.listaHorarios = { criar: criar, turnosServico: turnosServico, lista: lista, turno: turno, personalizado: personalizado,
    bolinha: bolinha, apagar: apagar };
})();
