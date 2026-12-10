/* ============================================================
   TROCAS — o resumo do formulário da troca, dia a dia
   O banco monta os dias (fn_trocas_varias_montar) e o saldo; aqui,
   uma lista só, pela data, uma linha por dia: a data, quem trabalha
   no lugar de quem, o horário sempre à vista, o lápis, que abre ali mesmo
   os dois campos do horário (geral-horario › periodoServico), um dia
   por vez, com o Pronto, e a lixeira, que tira o dia (o mesmo Tirar
   do calendário). No Editar, o dia que já passou fica sem os dois; no
   Editar do militar, só os dias dele têm o lápis e a lixeira, e o
   último dele fica sem a lixeira (podeMexer e podeTirar do
   calendário). O horário mora no par do dia (inicio e fim; o serviço
   inteiro = o horário do serviço, vazio quando é 24h) e vai ao
   banco junto com os dias. Mudar o horário refaz só as horas e as
   notas, sem fechar a linha aberta; mudar os dias refaz tudo. No
   Editar a troca da Escala, o horário mudado (depois da pausa da
   montagem) avisa est.editar.aoMudarHorario, que o põe no rascunho.
   As notas: a dívida de cada par no fim, somando a que já havia
   (saldos_final); sem dívida, a nota verde. No Cobrar, o primeiro
   dia em que o devedor trabalha no lugar de quem cobra já vem com
   as horas da dívida, do começo do serviço.
   Expõe RosterWork.trocasVariasResumo.{ iniciar, agendar, encerrar, notasDoSaldo }
     iniciar(est) — est = o estado do formulário (pares, editar, ensaio, cobrar)
     agendar() — os dias mudaram: refaz o resumo inteiro
     notasDoSaldo(lugar, r) — as notas do saldo da montagem r (também a caixa do Cancelar a troca da Escala)
   ============================================================ */
(function () {
  'use strict';
  var RW = window.RosterWork = window.RosterWork || {};

  var est = null;          // o estado do formulário aberto
  var timer = null;
  var req = 0;             // token: só a montagem mais recente vale
  var linhas = {};         // chave do dia -> { li, dia } (o dia como a montagem devolveu)
  var aberta = null;       // a linha em edição: { chave, periodo }

  function M() { return RW.mensagens.trocas.varias; }
  function Reg() { return RW.trocasVariasRegistrar; }
  function Cal() { return RW.trocasVariasCalendario; }
  function q(sel) { return est && est.raiz ? est.raiz.querySelector(sel) : null; }
  function chave(d) { return String(d.data).slice(0, 10) + '|' + d.trabalha + '|' + d.folga; }
  function parDe(d) { var c = chave(d); return est.pares.filter(function (p) { return chave(p) === c; })[0] || null; }
  /* os dias da montagem (das duplas, das rodas e os sem devolução), numa lista só, pela data */
  function diasDe(r) {
    var dias = [];
    (r.duplas || []).forEach(function (d) { dias.push(d.servico, d.devolucao); });
    (r.rodas || []).forEach(function (roda) { dias = dias.concat(roda); });
    return dias.concat(r.sem_devolucao || []).sort(function (a, b) {
      return String(a.data).slice(0, 10).localeCompare(String(b.data).slice(0, 10));
    });
  }

  /* ---------- montar: os dias mudaram (tudo) ou só o horário (as horas e as notas) ---------- */
  function agendar() { aberta = null; programar(true); }
  function agendarHoras() { programar(false); }
  function programar(tudo) {
    if (!est) return;
    if (est.ensaio) Reg().agendarAnalise();   // no Registrar e no Editar do administrador de fora, a Análise acompanha
    if (timer) clearTimeout(timer);
    req++;
    if (!est.pares.length) { desenhar(null); return; }
    if (tudo) {
      limpar();
      var carregando = q('#tv-resumo-carregando');
      RW.etapas.frase(carregando, 'trocasResumo');
      carregando.classList.remove('oculto');
    }
    timer = setTimeout(function () {
      montar(tudo);
      if (!tudo && est.editar && est.editar.aoMudarHorario) est.editar.aoMudarHorario();
    }, 300);
  }
  function montar(tudo) {
    var meu = ++req;
    RW.trocasDados.variasMontar(est.pares, est.editar ? est.editar.registroId : null).then(function (r) {
      if (!est || meu !== req) return;
      if (!r || r.erro) {
        if (tudo) desenhar(null);
        if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: (r && r.erro) || RW.falha.frase(M().falhaResumo) });
        return;
      }
      if (aplicarCobranca(r)) { montar(tudo); return; }   // as horas da dívida entraram: monta de novo
      if (tudo) desenhar(r); else atualizar(r);
    }).catch(function () {
      if (!est || meu !== req) return;
      if (tudo) desenhar(null);
      if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: RW.falha.frase(M().falhaResumo) });
    });
  }

  /* ---------- o desenho: uma linha por dia e as notas ---------- */
  function limpar() {
    q('#tv-resumo-dias').classList.add('oculto');
    q('#tv-resumo-dias').textContent = '';
    q('#tv-notas').textContent = '';
    q('#tv-resumo-vazio').classList.add('oculto');
    q('#tv-resumo-carregando').classList.add('oculto');
    linhas = {};
    aberta = null;
  }
  function desenhar(r) {
    limpar();
    if (!r || !est.pares.length) { q('#tv-resumo-vazio').classList.remove('oculto'); return; }
    var dias = diasDe(r), lista = q('#tv-resumo-dias');
    dias.forEach(function (d) { linha(lista, d, r); });
    lista.classList.toggle('oculto', !dias.length);
    notas(r);
  }
  function linha(lista, d, r) {
    var li = RW.tpl('tpl-troca-varias-linha'), dia = String(d.data).slice(0, 10), c = chave(d);
    var nome = function (cpf) { return (r.nomes && r.nomes[cpf]) || ''; };
    li.querySelector('.trocas-varias-linha-numero').textContent = RW.data.isoParaBR(dia).slice(0, 5);
    li.querySelector('.trocas-varias-linha-semana').textContent = RW.data.comDiaSemana(dia).split(',')[0];
    li.querySelector('.trocas-varias-linha-trabalha').textContent = nome(d.trabalha);
    li.querySelector('.trocas-varias-linha-folga').textContent = nome(d.folga);
    var editar = li.querySelector('.trocas-varias-linha-editar'), remover = li.querySelector('.trocas-varias-linha-remover');
    var par = parDe(d), data = RW.data.isoParaBR(dia).slice(0, 5);
    /* o lápis: o dia que muda (no Editar, o que já passou não; no Editar do militar, só os dias dele) */
    if (!par || !Cal().podeMexer(par)) editar.remove();
    else {
      editar.setAttribute('aria-label', M().editarHorario(data));
      editar.addEventListener('click', function () { abrir(c); });
    }
    /* a lixeira: o mesmo Tirar do calendário (no Editar do militar, ele fica em pelo menos um dia) */
    if (!par || !Cal().podeTirar([par])) remover.remove();
    else {
      remover.setAttribute('aria-label', M().removerDia(data));
      remover.addEventListener('click', function () { Cal().tirar(par); });
    }
    li.querySelector('.trocas-varias-linha-pronto').addEventListener('click', pronto);
    linhas[c] = { li: li, dia: d };
    horario(li, d);
    lista.appendChild(li);
  }
  /* "Serviço inteiro, 08:00 às 08:00 (24h)" ou, em destaque, "Parte do serviço, 08:00 às 20:00 (12h)" */
  function horario(li, d) {
    var hi = d.inicio || '08:00', hf = d.fim || '08:00', horas = RW.tempo.horas(d.minutos);
    var el = li.querySelector('.trocas-varias-linha-horario');
    el.textContent = d.parte ? M().horarioParte(hi, hf, horas) : M().horarioInteiro(hi, hf, horas);
    el.classList.toggle('trocas-varias-linha-horario--parte', !!d.parte);
  }
  /* só o horário mudou: as horas de cada linha (menos a aberta) e as notas; se os dias não batem, refaz tudo */
  function atualizar(r) {
    var dias = diasDe(r);
    if (dias.length !== Object.keys(linhas).length || dias.some(function (d) { return !linhas[chave(d)]; })) { desenhar(r); return; }
    dias.forEach(function (d) {
      var c = chave(d);
      linhas[c].dia = d;
      if (!aberta || aberta.chave !== c) horario(linhas[c].li, d);
    });
    q('#tv-notas').textContent = '';
    notas(r);
  }
  /* as notas do saldo da montagem r, em lugar (o resumo e a caixa do Cancelar a troca da Escala): a dívida de cada par no
     fim (a que já havia somada), "O Cb. A fica devendo 12h ao Cb. B."; sem dívida, a nota verde */
  function notasDoSaldo(lugar, r) {
    var nome = function (cpf) { return (r.nomes && r.nomes[cpf]) || ''; };
    var nota = function (molde, texto) { var n = RW.tpl(molde); n.querySelector('.nota-texto').textContent = texto; lugar.appendChild(n); };
    var finais = r.saldos_final || [], antes = r.saldos_antes || [];
    if (!finais.length) {
      nota('tpl-troca-varias-nota-ok', antes.length ? M().fechadoAntes : M().fechado);
      return;
    }
    finais.forEach(function (s) { nota('tpl-troca-varias-nota-saldo', M().saldo(nome(s.deve), RW.tempo.horas(s.minutos), nome(s.a))); });
  }
  function notas(r) { notasDoSaldo(q('#tv-notas'), r); }

  /* ---------- o lápis: o horário do dia, ali mesmo ---------- */
  function abrir(c) {
    fechar();
    var x = linhas[c], par = x ? parDe(x.dia) : null;
    if (!x || !par) return;
    var li = x.li, d = x.dia;
    li.classList.add('trocas-varias-linha--editando');
    li.querySelector('.trocas-varias-linha-botoes').classList.add('oculto');
    li.querySelector('.trocas-varias-linha-horario').textContent = M().horarioEscolha;
    li.querySelector('.trocas-varias-linha-horario').classList.remove('trocas-varias-linha-horario--parte');
    li.querySelector('.trocas-varias-linha-editor').classList.remove('oculto');
    var periodo = RW.horario.periodoServico(li.querySelector('.trocas-varias-linha-periodo'), {
      /* o serviço inteiro guarda o horário do serviço (vazio quando é 24h), como a montagem devolve */
      aoMudar: function (v) {
        if (!v || !v.valido) return;   // o trecho que não fecha não vale (o Pronto avisa)
        par.inicio = v.total ? (d.servico_inicio || null) : v.hi;
        par.fim = v.total ? (d.servico_fim || null) : v.hf;
        agendarHoras();
      }
    });
    periodo.definirServico({ hi: d.servico_inicio || '08:00', hf: d.servico_fim || '08:00' });
    if (d.parte) periodo.definirParte(d.inicio, d.fim);
    aberta = { chave: c, periodo: periodo };
    var campo = li.querySelector('.trocas-varias-linha-periodo .dropdown-numeros-btn');
    if (campo) campo.focus();
  }
  /* fecha a linha aberta; o horário volta a ser o texto (o da última montagem) */
  function fechar() {
    if (!aberta) return;
    var x = linhas[aberta.chave];
    aberta = null;
    if (!x) return;
    x.li.classList.remove('trocas-varias-linha--editando');
    x.li.querySelector('.trocas-varias-linha-editor').classList.add('oculto');
    x.li.querySelector('.trocas-varias-linha-periodo').textContent = '';
    x.li.querySelector('.trocas-varias-linha-botoes').classList.remove('oculto');
    horario(x.li, x.dia);
    x.li.querySelector('.trocas-varias-linha-editar').focus();
  }
  function pronto() {
    if (!aberta) return;
    var v = aberta.periodo.valor();
    if (v && !v.valido) { if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: M().horarioInvalido }); return; }
    fechar();
  }

  /* ---------- o Cobrar: o primeiro dia em que o devedor trabalha no lugar de quem cobra leva as horas da dívida ---------- */
  function aplicarCobranca(r) {
    var cob = est.cobrar;
    if (!cob || cob.aplicada || !(cob.minutos > 0)) return false;
    var eu = RW.sessao.cpf();
    var d = diasDe(r).filter(function (x) { return x.trabalha === cob.cpf && x.folga === eu; })[0];
    if (!d) return false;
    cob.aplicada = true;
    var par = parDe(d);
    if (!par || d.parte || cob.minutos >= d.minutos) return false;   // a dívida cobre o serviço inteiro: fica como está
    var H = RW.horario, inicio = d.servico_inicio || '08:00';
    par.inicio = inicio;
    par.fim = H.hhmm(H.emMin(inicio) + cob.minutos);
    return true;
  }

  function iniciar(estado) { est = estado; linhas = {}; aberta = null; }
  function encerrar() { if (timer) clearTimeout(timer); req++; est = null; linhas = {}; aberta = null; }

  RW.trocasVariasResumo = { iniciar: iniciar, agendar: agendar, encerrar: encerrar, notasDoSaldo: notasDoSaldo };
})();
