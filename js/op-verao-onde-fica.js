/* ============================================================
   OP. VERÃO — o Mudar onde fica do guarda-vidas (só admin)
   O item do menu do nome do guarda-vidas (op-verao-caixa.js: na caixa
   da célula da página Op. Verão e no lápis da linha do quadro da
   Operação Verão do painel do dia da Escala) abre, na caixa 2, a mesma
   caixa do Editar em quais unidades fica (escalas-painel-unidades.js,
   os mesmos moldes e o mesmo visual): do militar, no alto, as Funções
   especiais, como as do Editar onde fica da Escala (a conta é do
   op-verao-funcoes.js, a prévia do dia como vai ficar):
   - o Coordenador de Setor, só quando ele é o coordenador em algum
     horário: marcado e travado, com a dica do porquê (sempre o praça
     mais antigo de serviço);
   - o Condutor de Embarcação, com a caixa de marcar, o horário dele na
     função e o cadeado (o mesmo da Escala): marcar fixa ele como
     condutor; desmarcar não o deixa ser; o cadeado fechado volta ao
     automático e o aberto fixa ou não deixa, pela caixa. Só quem está
     marcado na ficha como condutor de embarcação: o outro volta
     desmarcado, com o motivo em vermelho. O Coordenador de Setor
     também se marca: fica com as duas funções (a conta sozinha nunca
     o põe de condutor).
     Enquanto a prévia não chega, os pontinhos no lugar do horário.
   Depois do traço, os Postos (do guarda-vidas civil, só eles, com o
   título Onde fica): os postos dos Ajustes, cada um com a caixa de
   marcar e o horário dele ali. Já vem marcado onde ele está.
   Marcar põe ele no posto, nas horas do dia dele que ainda não têm
   posto; sem nenhuma, no dia todo dele, junto com os outros (dois
   postos no mesmo horário: o vermelho). Desmarcar tira (o selo Sai no
   que era dele); sem nenhum marcado, ele fica no Sem posto. O horário
   do marcado abre embaixo, no bloco aberto, a mesma lista de horários
   do Quem trabalha no dia (op-verao-caixa.js › turnos: os turnos que
   cabem no dia dele e o Personalizado com os campos nas horas do dia
   dele; no relógio do dia, a Operação Verão vai de 00h a 23h, com o
   fim depois do início), que muda as horas só daquele posto; um aberto
   por vez, o turno escolhido fecha a lista, o clique de novo no
   horário também, e o Esc desiste só do horário. No fim, as horas do dia dele sem posto (Sem posto, mais
   apagado, como o Sem função do Editar onde fica).
   Dois postos no mesmo horário: o aviso em vermelho embaixo, e o Salvar
   e o clique fora esperam até corrigir (o X e o Esc desistem). Cada
   escolha que vale vai na hora ao rascunho (aoMudar: as linhas do dia,
   cada uma aproveitando uma linha dele, que guarda o lançamento); a
   caixa que a abriu faz dela um passo só.
   Não cria HTML (clona os moldes) nem escreve estilo.
   API: RosterWork.opVeraoOndeFica.criar(o) -> { el, pelaMetade(), marcarFalta(), esc(), fechar() } ou null
     o = { cia, iso, linhas (as do dia, com o rascunho), chave (a linha dele clicada), s (o dia: os postos dos Ajustes),
           aoMudar(linhas), travar(sim) (o Salvar espera) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function H() { return RW.horario; }
  function K() { return RW.opVeraoCaixa; }
  function L() { return RW.mensagens.escala.linha; }
  function msg() { return RW.mensagens.opVerao; }
  function F() { return RW.opVeraoFuncoes; }
  function C() { return RW.opVeraoCelula; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function minutos(fs) { return fs.reduce(function (s, f) { return s + f[1] - f[0]; }, 0); }
  var conta = 0;   // os ids do que abre embaixo de cada posto

  /* ---------- o relógio do dia (a Operação Verão: de 00h a 23h, o fim depois do início) ---------- */

  function emMin(t) { var p = String(t || '00:00').split(':'); return parseInt(p[0], 10) * 60 + parseInt(p[1] || '0', 10); }
  function hhmm(m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); }
  var relogio = {
    faixa: function (p) { return [emMin(p.hi), emMin(p.hf)]; },
    periodo: function (f) { return { hi: hhmm(f[0]), hf: hhmm(f[1]) }; },
    invalido: function (p) { return emMin(p.hf) <= emMin(p.hi); }
  };
  /* as faixas dos horários que valem, juntas */
  function faixas(periodos) {
    return H().uniao((periodos || []).filter(function (p) { return !relogio.invalido(p); }).map(relogio.faixa));
  }
  /* os horários se cruzam entre si, ou um tem o fim antes do início */
  function sobrepostos(periodos) {
    var js = periodos.map(relogio.faixa);
    return periodos.some(relogio.invalido) || minutos(H().uniao(js)) !== minutos(js);
  }
  /* as horas cheias dos campos, na ordem do dia: as do dia dele (o início nunca na última hora, o fim nunca na primeira) */
  function opcoes(servico) {
    var inicios = [], fins = [];
    servico.forEach(function (f) {
      for (var m = Math.ceil(f[0] / 60) * 60; m <= f[1]; m += 60) {
        var h = hhmm(m).slice(0, 2);
        if (m < f[1] && inicios.indexOf(h) < 0) inicios.push(h);
        if (m > f[0] && fins.indexOf(h) < 0) fins.push(h);
      }
    });
    return { inicios: inicios.sort(), fins: fins.sort() };
  }
  function periodoDa(l) { return { hi: String(l.inicio || '').slice(0, 5), hf: String(l.fim || '').slice(0, 5) }; }

  /* a mesma pessoa: o militar pelo CPF, o guarda-vidas civil pelo cadastro (a linha de Oficial de Praia fica de fora) */
  function daPessoa(l, p) { return !l.oficial && (p.cpf ? l.cpf === p.cpf : !!p.civil_id && l.civil_id === p.civil_id); }

  /* ---------- as contas ---------- */

  function marcados(a) { return a.postos.filter(function (p) { return p.marcado; }); }
  /* as horas dele no posto, dentro do dia dele (o último horário do posto que valia) */
  function horasDo(a, p) {
    var r = [];
    faixas(p.valido).forEach(function (f) {
      a.servico.forEach(function (s) { var x = H().cruza(f, s); if (x) r.push(x); });
    });
    return r;
  }
  /* as horas do dia dele sem posto */
  function semPosto(a) {
    var fs = [];
    marcados(a).forEach(function (p) { fs = fs.concat(horasDo(a, p)); });
    return H().menos(a.servico, H().uniao(fs));
  }
  /* dois postos no mesmo horário, em algum momento */
  function cruzam(a) {
    var das = marcados(a).map(function (p) { return horasDo(a, p); });
    return das.some(function (fs, i) {
      return das.some(function (outras, j) {
        return j > i && fs.some(function (f) { return outras.some(function (x) { return !!H().cruza(f, x); }); });
      });
    });
  }

  /* ---------- as linhas do dia ---------- */

  /* a linha dele que serve para o posto (null: o Sem posto) e as horas f: a igual, a do mesmo posto, a clicada ou qualquer
     uma, na ordem */
  var ESCOLHAS = [
    function (a, l, posto, f) { return (l.posto_id || null) === posto && emMin(l.inicio) === f[0] && emMin(l.fim) === f[1]; },
    function (a, l, posto) { return (l.posto_id || null) === posto; },
    function (a, l) { return l.chave === a.chave; },
    function () { return true; }
  ];
  function primeira(a, lista, teste, posto, f) {
    for (var i = 0; i < lista.length; i++) { if (teste(a, lista[i], posto, f)) return lista[i]; }
    return null;
  }

  /* as linhas do dia com a escolha de agora: as dele saem e entram as dos postos marcados e as das horas sem posto; cada
     uma aproveita uma linha dele, que guarda o lançamento (sem nenhuma, a linha nova) */
  function linhasNovas(a) {
    var sobra = a.dele.slice(), novas = [];
    function pegar(posto, f) {
      for (var i = 0; i < ESCOLHAS.length; i++) {
        var achou = primeira(a, sobra, ESCOLHAS[i], posto, f);
        if (achou) { sobra.splice(sobra.indexOf(achou), 1); return Object.assign({}, achou); }
      }
      /* a linha nova é extra se a dele nessas horas era (o turno extra do guarda-vidas civil) */
      return RW.opVeraoRascunho.nova({ cpf: a.pessoa.cpf || null, civil_id: a.pessoa.civil_id || null, grad: a.pessoa.grad,
        nome: a.pessoa.nome, nome_completo: a.pessoa.nome_completo,
        extra: a.dele.some(function (l) { return l.extra && emMin(l.inicio) < f[1] && f[0] < emMin(l.fim); }) });
    }
    function por(p, f) {
      var l = pegar(p ? p.id : null, f);
      l.posto_id = p ? p.id : null;
      l.posto_nome = p ? p.nome : null;
      if (!l.inicio || emMin(l.inicio) !== f[0]) l.inicio = hhmm(f[0]);
      if (!l.fim || emMin(l.fim) !== f[1]) l.fim = hhmm(f[1]);
      novas.push(l);
    }
    marcados(a).forEach(function (p) { horasDo(a, p).forEach(function (f) { por(p, f); }); });
    semPosto(a).forEach(function (f) { por(null, f); });
    /* o cadeado do Condutor de Embarcação, em todas as linhas dele */
    if (a.cond) novas.forEach(function (l) { l.condutor = a.cond.trava; });
    return a.outras.concat(novas);
  }

  /* a escolha de agora vai ao rascunho; dois postos no mesmo horário não vão (fica a última que valia), e o Salvar espera,
     também com um horário pela metade no menu do horário */
  function aplicar(a) {
    var dois = cruzam(a);
    a.o.travar(dois || marcados(a).some(function (p) { return sobrepostos(p.periodos); }));
    if (!dois) a.o.aoMudar(linhasNovas(a));
  }

  /* ---------- as Funções especiais (do militar guarda-vidas) ---------- */

  /* o cadeado dele no dia: fixado em alguma linha, senão "não pôr" em alguma, senão o automático (null) */
  function travaDe(linhas) {
    return linhas.some(function (l) { return l.condutor === 'fixar'; }) ? 'fixar'
      : linhas.some(function (l) { return l.condutor === 'impedir'; }) ? 'impedir' : null;
  }

  /* as horas dele numa função especial (as linhas de agora, com a conta do dia: a gravada ou a prévia) */
  function horasNa(a, funcao) {
    var fs = [];
    C().linhasDoDia(a.o.cia, a.o.iso).forEach(function (l) {
      if (!daPessoa(l, a.pessoa)) return;
      F().daLinha(a.o.cia, a.o.iso, l).forEach(function (f) { if (f.funcao === funcao) fs.push(relogio.faixa({ hi: f.inicio, hf: f.fim })); });
    });
    return H().uniao(fs);
  }

  /* uma função especial: a caixa de marcar, o horário (os pontinhos enquanto a prévia não chega) e o cadeado (na travada,
     só o lugar dele); embaixo, o motivo em vermelho */
  function linhaEspecial(a, e) {
    var it = RW.tpl('tpl-escala-funcoes-linha');
    if (!it) return null;
    RW.escalasPainelQuem.marcar(it.querySelector('.escala-funcoes-caixa'), [{ texto: e.texto, marcado: e.marcado,
      desligado: e.travada, dica: e.dica }], function (sim) { marcarCondutor(a, sim.length > 0); });
    var hora = it.querySelector('.escala-funcoes-hora');
    if (e.esperando) {
      var pontos = RW.tpl('carregando-pontos');
      hora.textContent = '';
      if (pontos) hora.appendChild(pontos);
    } else pintarHora(hora, e.horas.map(relogio.periodo));
    hora.setAttribute('aria-label', e.texto);
    hora.disabled = true;
    var cad = it.querySelector('.escala-funcoes-cadeado');
    if (e.cadeado) {
      var fechado = !!a.cond.trava, dica = fechado ? L().automaticoBotao : e.marcado ? L().funcoesFixar : L().funcoesImpedir;
      cad.classList.toggle('escala-funcoes-cadeado--fechado', fechado);
      cad.querySelector('.escala-funcoes-cadeado-preso').classList.toggle('oculto', !fechado);
      cad.querySelector('.escala-funcoes-cadeado-solto').classList.toggle('oculto', fechado);
      cad.setAttribute('aria-pressed', fechado ? 'true' : 'false');
      cad.setAttribute('data-dica', dica);
      cad.setAttribute('aria-label', L().funcoesCadeado(dica, e.texto));
      cad.addEventListener('click', function () { cadeadoCondutor(a, e.marcado); });
    } else {
      cad.classList.add('escala-funcoes-cadeado--lugar');
      cad.disabled = true;
    }
    /* a função especial: o horário é da conta, na cor normal (não abre o menu do horário) */
    it.classList.add('escala-funcoes-item--travada');
    var aviso = it.querySelector('.escala-funcoes-aviso');
    aviso.textContent = e.naoPode || '';
    aviso.classList.toggle('oculto', !e.naoPode);
    aviso.classList.toggle('escala-funcoes-aviso--erro', !!e.naoPode);
    aviso.classList.toggle('escala-funcoes-aviso--alerta', !e.naoPode);
    return it;
  }

  /* as Funções especiais no alto: o Coordenador de Setor (só quando ele é o coordenador em algum horário) e o Condutor de
     Embarcação, marcado quando fixado ou quando a conta o pôs (o Coordenador também, e fica com as duas) */
  function desenharEspeciais(a) {
    if (!a.cond) return;
    var M = msg(), dia = F().doDia(a.o.cia, a.o.iso) || {}, coord = horasNa(a, 'coordenador'), cond = horasNa(a, 'condutor');
    var marcado = a.cond.trava === 'fixar' || (a.cond.trava !== 'impedir' && cond.length > 0);
    a.especiais.textContent = '';
    [coord.length ? { texto: M.funcoes.coordenador, marcado: true, travada: true, dica: L().funcoesEspecialMaisAntigo, horas: coord,
      esperando: dia.esperando } : null,
     { texto: M.funcoes.condutor, marcado: marcado, travada: false, horas: marcado ? cond : [], esperando: dia.esperando,
       cadeado: true, naoPode: a.cond.naoPode }
    ].filter(Boolean).forEach(function (e) { var it = linhaEspecial(a, e); if (it) a.especiais.appendChild(it); });
  }

  /* a caixa do Condutor: marcar fixa (só quem está marcado na ficha); desmarcar não o deixa ser */
  function marcarCondutor(a, sim) {
    a.cond.naoPode = '';
    if (sim && !F().habilitado(a.o.cia, a.o.iso, a.pessoa.cpf)) a.cond.naoPode = msg().naoHabilitado;
    else a.cond.trava = sim ? 'fixar' : 'impedir';
    if (!a.cond.naoPode) aplicar(a);
    desenharEspeciais(a);
  }

  /* o cadeado do Condutor: fechado, volta ao automático; aberto, fixa ou não deixa, pela caixa */
  function cadeadoCondutor(a, marcado) {
    a.cond.naoPode = '';
    a.cond.trava = a.cond.trava ? null : marcado ? 'fixar' : 'impedir';
    aplicar(a);
    desenharEspeciais(a);
  }

  /* ---------- o desenho ---------- */

  function pintarHora(botao, periodos) {
    botao.textContent = '';
    periodos.forEach(function (p) { var h = RW.escalasPainel.pecas.hora(p); if (h) botao.appendChild(h); });
  }

  /* um posto: a caixa de marcar com o nome e o horário (vazio no que ele não tem; no que era dele e foi desmarcado, o de
     antes, apagado) */
  function montarLinha(a, p) {
    var it = RW.tpl('tpl-op-verao-onde-fica-linha');
    if (!it) return null;
    RW.escalasPainelQuem.marcar(it.querySelector('.escala-funcoes-caixa'), [{ texto: p.nome, marcado: p.marcado }], function (sim) {
      marcar(a, p, sim.length > 0);
    });
    var hora = it.querySelector('.escala-funcoes-hora'), abaixo = it.querySelector('.escala-funcoes-abaixo');
    pintarHora(hora, p.periodos);
    hora.setAttribute('aria-label', L().unidadesHorario(p.nome));
    if (p.marcado) hora.setAttribute('data-dica', L().funcoesHorarioDica);
    hora.disabled = !p.marcado;
    abaixo.id = 'op-verao-onde-fica-abaixo-' + (++conta);
    hora.setAttribute('aria-controls', abaixo.id);
    hora.addEventListener('click', function () { abrirHorario(a, p); });
    /* o turno escolhido embaixo não é a escolha do menu em volta (no painel do dia, a caixa fica dentro do menu do nome,
       que fecharia com ela): o clique para aqui */
    abaixo.addEventListener('click', function (ev) { if (ev.target.closest('[role="menuitemradio"]')) ev.stopPropagation(); });
    p.hora = hora;
    p.abaixo = abaixo;
    it.querySelector('.escala-funcoes-cadeado--lugar').classList.toggle('oculto', !a.cond);
    it.classList.toggle('escala-funcoes-item--dele', p.original.length > 0);
    p.el = it;
    return it;
  }

  /* o fim da lista: depois do traço, as horas sem posto (mais apagado); embaixo, em vermelho, os dois postos no mesmo
     horário */
  function desenharFim(a) {
    var sem = semPosto(a), aviso = a.el.querySelector('.escala-unidades-aviso');
    a.fim.forEach(function (e) { e.remove(); });
    a.fim = [];
    if (sem.length) {
      var traco = RW.tpl('tpl-escala-funcoes-grupo'), it = RW.tpl('tpl-escala-funcoes-fixa');
      if (traco) { traco.querySelector('.escala-funcoes-grupo-titulo').classList.add('oculto'); a.fim.push(traco); }
      if (it) {
        it.classList.add('escala-funcoes-fixa--sem');
        it.querySelector('.escala-funcoes-fixa-texto').textContent = msg().semPostoRotulo;
        /* com as Funções especiais, o lugar do cadeado, como nos postos */
        if (a.cond) it.querySelector('.escala-funcoes-cadeado-lugar').className = 'escala-funcoes-cadeado escala-funcoes-cadeado--lugar';
        pintarHora(it.querySelector('.escala-funcoes-fixa-horas'), sem.map(relogio.periodo));
        a.fim.push(it);
      }
    }
    a.fim.forEach(function (e) { a.lista.appendChild(e); });
    var dois = cruzam(a);
    aviso.textContent = dois ? msg().doisPostos : '';
    aviso.classList.toggle('oculto', !dois);
    if (a.nota && !dois) { a.nota.remove(); a.nota = null; }
  }

  /* a lista inteira; o horário aberto fecha e o foco volta ao mesmo posto */
  function desenhar(a) {
    a.aberta = null;
    var foco = a.postos.filter(function (p) { return p.el && p.el.contains(document.activeElement); })[0];
    a.lista.textContent = '';
    a.fim = [];
    a.postos.forEach(function (p) {
      var it = montarLinha(a, p);
      if (it) a.lista.appendChild(it);
    });
    desenharFim(a);
    if (foco && foco.el) foco.el.querySelector('.escala-marcar').focus();
  }

  /* ---------- as escolhas ---------- */

  /* marcado: as horas do dia dele que ainda não têm posto; sem nenhuma, o dia todo dele. Desmarcado: o que era dele mostra o
     horário de antes, apagado */
  function marcar(a, p, sim) {
    var sobra = sim ? semPosto(a) : [];
    p.marcado = sim;
    p.periodos = sim ? (sobra.length ? sobra : a.servico).map(relogio.periodo) : p.original.map(copiar);
    p.valido = p.periodos.map(copiar);
    aplicar(a);
    desenhar(a);
  }

  /* o horário de um posto: embaixo dele, a lista de horários, com os turnos que cabem no dia dele e o Personalizado nas
     horas do dia dele (o clique de novo no horário fecha; cada escolha já está no rascunho) */
  function abrirHorario(a, p) {
    var era = a.aberta, el = RW.tpl('tpl-op-verao-lista');
    fecharHorario(a);
    if (era === p || !el || !K() || !p.periodos.length) return;
    var dia = { turnos: ((a.o.s || {}).turnos || []).filter(function (t) { return cabeNoDia(a, t); }) };
    p.antes = p.periodos.map(copiar);
    K().turnos(el, dia, function (t) { fecharHorario(a); novoHorario(a, p, t.inicio, t.fim); p.hora.focus(); }, function (inicio, fim) {
      novoHorario(a, p, inicio, fim);
    }, true, { inicio: p.periodos[0].hi, fim: p.periodos[p.periodos.length - 1].hf }, opcoes(a.servico));
    p.abaixo.appendChild(el);
    p.abaixo.classList.remove('oculto');
    p.hora.setAttribute('aria-expanded', 'true');
    a.aberta = p;
  }
  function fecharHorario(a) {
    var p = a.aberta;
    a.aberta = null;
    if (!p) return;
    p.abaixo.textContent = '';
    p.abaixo.classList.add('oculto');
    p.hora.setAttribute('aria-expanded', 'false');
  }
  /* o turno inteiro dentro do dia dele (sem mudar as horas dele no dia: só onde ele fica) */
  function cabeNoDia(a, t) {
    var f = relogio.faixa({ hi: t.inicio, hf: t.fim });
    return f[1] > f[0] && a.servico.some(function (s) { return s[0] <= f[0] && f[1] <= s[1]; });
  }
  /* o horário novo do posto, um só (o fim depois do início) */
  function novoHorario(a, p, inicio, fim) {
    var per = { hi: String(inicio).slice(0, 5), hf: String(fim).slice(0, 5) };
    if (relogio.invalido(per)) return;
    mudarHorario(a, p, [per]);
  }
  function mudarHorario(a, p, periodos) {
    p.periodos = periodos.map(copiar);
    if (!sobrepostos(periodos)) p.valido = periodos.map(copiar);
    pintarHora(p.hora, p.periodos);
    aplicar(a);
    desenharFim(a);
  }

  /* ---------- abrir e fechar ---------- */

  function criar(o) {
    var el = RW.tpl('tpl-op-verao-onde-fica'), linhas = (o && o.linhas) || [];
    var clicada = linhas.filter(function (l) { return l.chave === o.chave; })[0];
    if (!el || !clicada || clicada.oficial) return null;
    var deles = linhas.filter(function (l) { return daPessoa(l, clicada); });
    var a = { el: el, lista: el.querySelector('.escala-unidades-lista'), o: o, chave: o.chave, pessoa: clicada, dele: deles,
      outras: linhas.filter(function (l) { return deles.indexOf(l) < 0; }), servico: faixas(deles.map(periodoDa)),
      postos: [], fim: [], nota: null, aberta: null, especiais: el.querySelector('.op-verao-onde-fica-especiais'),
      /* do militar guarda-vidas, o Condutor de Embarcação: o cadeado (fixar, impedir ou null) e o motivo em vermelho */
      cond: clicada.cpf && F() && C() ? { trava: travaDe(deles), naoPode: '' } : null };
    [el.querySelector('.op-verao-onde-fica-titulo-especiais'), a.especiais, el.querySelector('.op-verao-onde-fica-postos')]
      .forEach(function (n) { n.classList.toggle('oculto', !a.cond); });
    el.querySelector('.op-verao-onde-fica-titulo-onde').classList.toggle('oculto', !!a.cond);
    /* os postos dos Ajustes, na ordem deles, e um posto que saiu dos Ajustes e ainda tem ele no dia */
    var postos = ((o.s || {}).postos || []).map(function (p) { return { id: p.id, nome: p.nome || '' }; });
    deles.forEach(function (l) {
      if (l.posto_id && !postos.some(function (p) { return p.id === l.posto_id; })) postos.push({ id: l.posto_id, nome: l.posto_nome || '' });
    });
    a.postos = postos.map(function (p) {
      var periodos = faixas(deles.filter(function (l) { return l.posto_id === p.id; }).map(periodoDa)).map(relogio.periodo);
      return { id: p.id, nome: p.nome, marcado: periodos.length > 0, original: periodos, periodos: periodos.map(copiar),
        valido: periodos.map(copiar) };
    });
    desenhar(a);
    desenharEspeciais(a);
    /* a prévia das funções chegou: o Coordenador e o Condutor de novo */
    a.aoChegar = function (ev) { if (ev.detail.cia === String(o.cia) && ev.detail.iso === o.iso && el.isConnected) desenharEspeciais(a); };
    if (a.cond) window.addEventListener('rosterwork_op_verao_funcoes', a.aoChegar);
    return {
      el: el,
      pelaMetade: function () { return cruzam(a); },
      marcarFalta: function () { marcarFalta(a); },
      esc: function () { return escHorario(a); },
      /* a caixa fechou: o horário aberto fecha junto (o rascunho já tem a última escolha) */
      fechar: function () {
        window.removeEventListener('rosterwork_op_verao_funcoes', a.aoChegar);
        fecharHorario(a);
      }
    };
  }

  /* o clique fora com o vermelho na tela: a frase de responder ou fechar embaixo (sai quando o vermelho sai) */
  function marcarFalta(a) {
    if (a.nota || !cruzam(a)) return;
    a.nota = RW.tpl('tpl-escala-nota');
    if (!a.nota) return;
    a.nota.classList.add('nota--erro');
    a.nota.querySelector('.nota-texto').textContent = RW.mensagens.escala.responderOuDesistir;
    a.el.appendChild(a.nota);
  }

  /* o Esc com o horário aberto fecha só ele, e o horário do posto volta ao de quando abriu (o foco, ao horário) */
  function escHorario(a) {
    var p = a.aberta;
    if (!p) return false;
    fecharHorario(a);
    if (JSON.stringify(p.periodos) !== JSON.stringify(p.antes)) mudarHorario(a, p, p.antes);
    if (p.hora.isConnected) p.hora.focus();
    return true;
  }

  RW.opVeraoOndeFica = { criar: criar };
})();
