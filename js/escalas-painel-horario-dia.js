/* ============================================================
   ESCALAS — Mudar o horário do serviço (o lápis da aba Funções; só
   admin)
   Sub-tela em caixas de pergunta (Guia visual › Ações e perguntas),
   já com ele escolhido: o Horário do serviço dele no dia (a lista de
   horários, geral-lista-horarios, com 24 horas e o Personalizado, que
   aceita mais de um horário; começa no de agora) e o Banco de horas,
   só quando o horário muda.
   - Pelo ciclo e por troca: o horário fica dentro do serviço dele; as
     horas que saem viram folga (como no Remover do dia com parte do
     serviço), com a pergunta de descontar ou não no banco de horas (o
     Não descontar vem primeiro e marcado); na troca, ela continua
     valendo nas horas que ele faz, e quem ele cobre segue de folga.
   - Pontual: o horário pode diminuir ou ir para as horas livres dele
     no dia (a mesma leitura do Adicionar militar, escala_dia_disponiveis).
     O banco de horas: o pontual ainda não gravado tem a pergunta do
     Adicionar (contabilizar ou não, começando na escolha de antes),
     sempre; o gravado e contabilizado, só quando o total de horas fica
     diferente do que ele tem no banco por este dia: Corrigir (marcado)
     ou Manter; o gravado sem contabilizar e o estagiário (as horas são
     só registro), nenhuma.
   A resposta completa entra no rascunho do Dia ao vivo
   (escalas-painel-editar.js › aoVivo) e grava no Salvar do rodapé
   largo; o horário escolhido fica só com as horas em que ele pode
   ficar, e a pergunta sem resposta desliga o Salvar.
   API: RosterWork.escalasPainelHorarioDia.abrir({ cpf }), pode(cpf) (o
   serviço dele no dia é só pelo ciclo, por uma troca ou pontual),
   criar(cpf, opcoes) (o cálculo, sem tela, que a célula da grade,
   escalas-celula-editar.js, também usa) e lista(cfg) (a lista de
   horários do serviço, também a de quem entra no dia).
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var conta = 0;   // nome único para os rádios de cada abertura

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function msg() { return RosterWork.mensagens.escala; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function R() { return RosterWork.escalasPainelRemoverListas; }
  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }
  function diaMes(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
  function mostra(no, sim) { no.classList.toggle('oculto', !sim); }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }

  /* o serviço dele no dia que muda por aqui: { mil, origem: 'ciclo' | 'troca' | 'pontual', periodos } (null: está no dia de
     mais de um jeito; a extra, a mudança de dia e o remanejado mudam pelos caminhos deles) */
  function servicoDe(cpf) {
    var api = ed(), mil = cpf && api.dados() ? api.militarDoDia(cpf) : null;
    if (!mil || mil.remanejado || !R()) return null;
    if (mil.janelas.some(function (j) { return ['extra', 'mudanca'].indexOf(j.origem) >= 0; })) return null;
    var partes = R().partesDe(mil);
    if (partes.length !== 1 || !partes[0].periodos.length) return null;
    var p = partes[0];
    if (p.origem !== 'ciclo' && p.origem !== 'troca' && p.origem !== 'pontual') return null;
    return { mil: mil, origem: p.origem, periodos: p.periodos.map(copiar) };
  }

  function pode(cpf) { return !!servicoDe(cpf); }

  function ligarRadios(caixa, aoEscolher) {
    var nome = 'escala-horario-dia-' + (++conta);
    var radios = caixa.querySelectorAll('input[type="radio"]');
    [].forEach.call(radios, function (r) {
      r.name = nome;
      r.addEventListener('change', function () { if (r.checked) aoEscolher(r.value); });
    });
    return function marcar(valor) { [].forEach.call(radios, function (r) { r.checked = r.value === valor; }); };
  }

  /* ---------- o cálculo, sem tela (a sub-tela daqui e a célula da grade, escalas-celula-editar.js, usam o mesmo) ---------- */

  /* criar(cpf, opcoes) devolve null (o serviço dele não muda por aqui) ou a sessão do horário dele no dia:
     { cpf, nome, pontual, servicos (os horários do serviço), est: { periodos (os escolhidos, como estão nos campos),
     livres (onde eles podem ficar; no pontual, também as horas livres, lidas), banco: 'sim' | 'nao', motivo (o Motivo da
     folga, pelo ciclo) }, lista(mudou) (a lista de horários dele: mudou(oQue), como na lista daqui),
     calcular(), resposta(c), aplicar(c), lerLivres(aoLer) }.
     calcular() devolve { ok, mudou, f (as faixas escolhidas), saem (as horas que viram folga), texto (a nota da sub-tela), pergunta (o banco de
     horas aparece), sim e nao (os textos das duas respostas), folga ({ periodos, horas } ou null) }; resposta(c) devolve a
     mudança { fn (muda o rascunho; null: nada muda), travado } e aplicar(c) a põe no rascunho ao vivo (o horário fora de
     onde ele pode ficar trava o Salvar).
     Pelo ciclo, o banco começa no Não descontar (ou na escolha da folga dele já no rascunho). No pontual (bancoPontual):
     'novo' (ainda não gravado) começa na escolha do Adicionar, e mudar só a resposta já muda o rascunho; 'corrigir'
     (gravado e contabilizado) começa no Corrigir (ou no Manter já no rascunho); null, sem pergunta.
     opcoes.estagiario: o estagiário que ainda não está na leitura do dia */
  function criar(cpf, opcoes) {
    opcoes = opcoes || {};
    var api = ed(), H = api.horas;
    var s = servicoDe(cpf);
    if (!s) return null;
    var mil = s.mil, nome = nomeDe(mil), pontual = s.origem === 'pontual', r0 = api.rascunho();
    /* pelo ciclo: as folgas dele já no rascunho voltam a ser serviço se o horário voltar (base = o serviço do ciclo) */
    var folgas = (r0.folgas || []).filter(function (f) { return f.cpf === cpf && f.hi && f.hf; });
    var folgasAntes = folgas.map(function (f) { return { hi: f.hi, hf: f.hf }; });
    var servico = H.uniao(s.periodos.map(H.faixa)), base = H.uniao(servico.concat(folgasAntes.map(H.faixa)));
    var pont = pontual ? (r0.pontuais || []).filter(function (x) { return x.cpf === cpf; })[0] : null;
    /* o banco de horas do pontual: o estagiário nunca (as horas dele são só registro) */
    var dd = api.dados() || {}, estagiario = !!(opcoes.estagiario || (dd.estagios && dd.estagios[cpf]));
    var gravado = pontual ? api.pontualGravado(cpf) : null;
    var bancoPontual = !pontual || estagiario ? null : !gravado ? 'novo' : gravado.contabilizado ? 'corrigir' : null;
    var est = { periodos: s.periodos.map(copiar), livres: pontual ? servico : base,
      banco: bancoPontual === 'corrigir' ? (pont && pont.manter_banco ? 'nao' : 'sim')
        : pontual ? (pont && pont.contabilizar ? 'sim' : 'nao') : (folgas[0] && folgas[0].contabilizar ? 'sim' : 'nao'),
      motivo: (folgas[0] && folgas[0].motivo) || '' };
    var bancoAntes = est.banco;

    function minutos(lista) { return lista.reduce(function (t, f) { return t + f[1] - f[0]; }, 0); }

    function calcular() {
      /* os horários escolhidos cabem em onde ele pode ficar */
      var f = H.uniao(est.periodos.map(H.faixa)), ok = f.length > 0 && !H.menos(f, est.livres).length;
      var saem = ok ? H.menos(base, f) : [];
      var mudou = ok && (pontual
        ? JSON.stringify(f) !== JSON.stringify(servico) || (bancoPontual === 'novo' && est.banco !== bancoAntes)
        : JSON.stringify(saem) !== JSON.stringify(H.uniao(folgasAntes.map(H.faixa))));
      var texto = '';
      if (mudou && !pontual && saem.length) texto = L().horarioDiaFolga(H.textoPeriodos(saem.map(H.periodo)), nome, H.horasTexto(minutos(saem)));
      if (mudou && pontual) texto = L().horarioDiaPontual(nome, textoDe(f.map(H.periodo)), H.horasTexto(minutos(f)));
      /* o banco de horas: pelo ciclo, só com horas de folga; no pontual novo, sempre; no gravado e contabilizado, só com o
         total de horas diferente do que ele tem no banco por este dia */
      var pergunta = ok && (bancoPontual === 'novo' ? true
        : bancoPontual === 'corrigir' ? mudou && minutos(f) !== gravado.minutos
        : !pontual && mudou && saem.length > 0);
      var sim = '', nao = '';
      if (pergunta && bancoPontual === 'novo') { sim = L().bancoSim(H.horasTexto(minutos(f))); nao = RosterWork.mensagens.botoes.naoContabilizar; }
      if (pergunta && bancoPontual === 'corrigir') { sim = L().bancoCorrigir(H.horasTexto(minutos(f))); nao = L().bancoManter(H.horasTexto(gravado.minutos)); }
      if (pergunta && !pontual) { sim = L().descontar(H.horasTexto(minutos(saem))); nao = L().naoDescontar; }
      var folga = mudou && !pontual && saem.length ? { periodos: saem.map(H.periodo), horas: H.horasTexto(minutos(saem)) } : null;
      return { ok: ok, mudou: mudou, f: f, saem: saem, texto: texto, pergunta: pergunta, sim: sim, nao: nao, folga: folga };
    }

    function resposta(c) {
      c = c || calcular();
      if (!c.ok || (c.mudou && c.pergunta && !est.banco)) return { fn: null, travado: true };
      if (!c.mudou) return { fn: null, travado: false };
      var contabilizar = est.banco === 'sim', f = c.f, saem = c.saem;
      /* o gravado e contabilizado: o Manter deixa o banco de horas como estava; sem a pergunta, ele acompanha as horas */
      var manter = bancoPontual === 'corrigir' && c.pergunta && est.banco === 'nao';
      if (bancoPontual === 'corrigir') contabilizar = true;
      return { travado: false, fn: pontual
        ? function () {
          api.aplicarColocacao({ cpf: cpf, periodos: f.map(H.periodo), sistema: true, pontual: { contabilizar: contabilizar, manter: manter } });
          api.cortarAjustes(cpf, H.menos(servico, f));
        }
        : function () {
          var r = api.rascunho();
          r.folgas = r.folgas.filter(function (x) { return x.cpf !== cpf; });
          if (saem.length) api.darFolga(cpf, contabilizar, saem.map(H.periodo), est.motivo);
        } };
    }
    function aplicar(c) {
      var r = resposta(c);
      api.aoVivo(r.fn, r.travado);
    }

    /* no pontual, as horas livres dele no dia (a leitura do Adicionar militar, com quem já está no dia: sem ela, quem já é
       pontual aqui, como o estagiário, não vem) somam onde o horário pode ficar */
    function lerLivres(aoLer) {
      if (!pontual) return;
      RosterWork.escalasDados.disponiveis(api.unidadeId(), api.iso(), api.unidadeId(), null, false, false, true).then(function (resp) {
        var m = (resp || []).filter(function (x) { return x.cpf === cpf; })[0];
        if (!m) return;
        var dele = (m.ocupado || []).filter(function (o) { return o.tipo === 'pontual'; });
        est.livres = H.uniao(servico.concat((m.livres || []).concat(dele).map(H.faixa)));
        if (aoLer) aoLer();
      });
    }

    function listaDele(mudou) {
      return lista({ periodos: est.periodos, livres: est.livres.map(H.periodo), todos: estagiario,
        fora: pontual ? msg().foraDasHorasLivres : L().folgaHorarioErrado,
        mudou: function (periodos, oQue) { est.periodos = periodos; mudou(oQue); } });
    }

    return { cpf: cpf, nome: nome, origem: s.origem, pontual: pontual, servicos: (pontual ? servico : base).map(H.periodo), est: est,
      lista: listaDele, calcular: calcular, resposta: resposta, aplicar: aplicar, lerLivres: lerLivres };
  }

  /* ---------- a lista de horários do serviço ---------- */

  /* 24 horas (o estagiário, também Dia e Noite) e o Personalizado com o Adicionar horário. cfg = { periodos (os de agora),
     livres (onde eles podem ficar: as horas dos campos; a opção que não cabe fica apagada), fora (a dica dela), todos (as
     três), mudou(periodos, oQue) (os escolhidos, só com as horas livres; oQue: 'campos', que já mostram o escolhido, ou
     'lista', que se desenha de novo) } */
  function lista(cfg) {
    var H = RosterWork.horario, LH = RosterWork.listaHorarios, livres = H.uniao(cfg.livres.map(H.faixa));
    return LH.criar({
      turnos: LH.turnosServico().filter(function (t) { return cfg.todos || t.inicio === t.fim; }),
      atual: { periodos: cfg.periodos }, varios: true, servico: true, campos: H.opcoesHoras(livres.map(H.periodo)),
      apagado: function (t) { return H.menos([H.faixa({ hi: t.inicio, hf: t.fim })], livres).length ? cfg.fora : ''; },
      aoTurno: function (t) { cfg.mudou([{ hi: t.inicio, hf: t.fim }], 'lista'); },
      aoPersonalizado: function (periodos) {
        var cabem = [];
        periodos.forEach(function (p) {
          livres.forEach(function (w) { var x = H.cruza(H.faixa(p), w); if (x) cabem.push(H.periodo(x)); });
        });
        if (cabem.length) cfg.mudou(cabem, JSON.stringify(cabem) === JSON.stringify(periodos) ? 'campos' : 'lista');
      }
    });
  }
  /* "das 08h às 12h e das 20h às 08h" */
  function textoDe(periodos) {
    var H = RosterWork.horario;
    return periodos.map(function (p) { return msg().dasAs(H.curta(p.hi), H.curta(p.hf)); }).join(' e ');
  }

  /* ---------- a sub-tela ---------- */

  /* opcoes = { cpf } */
  function abrir(opcoes) {
    var api = ed();
    var sessao = criar(opcoes && opcoes.cpf);
    if (!sessao) return;
    var est = sessao.est, el = {};

    function montarHora() {
      el.periodo.textContent = '';
      el.periodo.appendChild(sessao.lista(function (oQue) {
        if (oQue === 'lista') montarHora();
        atualizar();
      }));
    }

    function atualizar() {
      var c = sessao.calcular();
      mostra(el.erro, !c.ok);
      if (!c.ok) el.erro.querySelector('.nota-texto').textContent = L().horarioDiaOcupado(sessao.nome);
      mostra(el.efeito, !!c.texto);
      el.efeito.querySelector('.nota-texto').textContent = c.texto;
      mostra(el.banco, c.pergunta);
      mostra(el.desconta, !sessao.pontual);
      mostra(el.contabiliza, sessao.pontual);
      if (c.pergunta && !sessao.pontual) el.descontaSim.textContent = c.sim;
      if (c.pergunta && sessao.pontual) { el.contabilizaSim.textContent = c.sim; el.contabilizaNao.textContent = c.nao; }
      sessao.aplicar(c);
    }

    function montar(corpo) {
      var tela = RosterWork.tpl('tpl-escala-horario-dia');
      if (!tela) return;
      var q = function (x) { return tela.querySelector(x); };
      el = {
        servico: q('.escala-horario-dia-servico'), periodo: q('.escala-horario-dia-periodo'), efeito: q('.escala-horario-dia-efeito'),
        erro: q('.escala-horario-dia-erro'), banco: q('.escala-horario-dia-banco'), desconta: q('.escala-horario-dia-descontar'),
        contabiliza: q('.escala-horario-dia-contabilizar'), descontaSim: q('.escala-horario-dia-descontar-sim'),
        contabilizaSim: q('.escala-horario-dia-contabilizar-sim'), contabilizaNao: q('.escala-horario-dia-contabilizar-nao')
      };
      el.servico.textContent = L().horarioDiaServico(sessao.nome, diaMes(api.iso()), sessao.origem, textoDe(sessao.servicos));
      var marcarDesconta = ligarRadios(el.desconta, function (v) { est.banco = v; atualizar(); });
      /* pelo ciclo, o Motivo da folga, embaixo das respostas (a caixa do Descontar some no pontual) */
      R().campoMotivo(el.desconta, est.motivo, function (t) { est.motivo = t; sessao.aplicar(); });
      var marcarContabiliza = ligarRadios(el.contabiliza, function (v) { est.banco = v; atualizar(); });
      if (sessao.pontual) marcarContabiliza(est.banco);
      else marcarDesconta(est.banco);
      corpo.appendChild(tela);
      montarHora();
      atualizar();
      sessao.lerLivres(function () {
        if (!el.periodo || !el.periodo.isConnected) return;
        montarHora();
        atualizar();
      });
    }

    api.abrir(montar);
  }

  window.RosterWork.escalasPainelHorarioDia = { abrir: abrir, pode: pode, criar: criar, lista: lista };
})();
