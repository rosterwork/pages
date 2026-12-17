/* ============================================================
   OP. VERÃO — o Mudar o horário e onde fica do guarda-vidas (só admin)
   O item do menu do nome do guarda-vidas (op-verao-caixa.js: na caixa
   da célula da página Op. Verão e no lápis da linha do quadro da
   Operação Verão do painel do dia da Escala) abre, na caixa 2, a caixa
   única do horário e do onde fica dele no dia, com o visual do Editar
   em quais unidades fica (escalas-painel-unidades.js, os mesmos moldes),
   de cima para baixo:
   - o Horário do dia (o título na linha do X): o nome do turno igual a
     ele (sem nenhum, também com mais de um horário, o Personalizado) e
     o horário, um embaixo do outro, que abre embaixo, no bloco aberto,
     a lista de horários (geral-lista-horarios.js: todos os turnos dos
     Ajustes e o Personalizado com os campos baixos e o Adicionar
     horário; no relógio do dia, a Operação Verão vai de 00h a 23h, com
     o fim depois do início). Um turno deixa um horário só;
   - do militar, as Funções especiais, como as do Editar onde fica da
     Escala (a conta é do op-verao-funcoes.js, a prévia do dia como vai
     ficar): o Coordenador de Setor, só quando ele é o coordenador em
     algum horário, marcado e travado, com a dica do porquê (sempre o
     praça mais antigo de serviço); o Condutor de Embarcação, com a
     caixa de marcar, o horário dele na função e o cadeado (o mesmo da
     Escala): marcar fixa ele como condutor no dia todo dele; desmarcar
     não o deixa ser; o cadeado fechado volta ao automático e o aberto
     fixa ou não deixa, pela caixa. Marcado, o horário abre embaixo, no
     bloco aberto, a mesma lista de horários, de um horário só (os
     turnos fora do dia dele apagados; os campos, nas horas do dia
     dele): o escolhido fixa ele nesse horário (o cadeado fecha), e fora
     dele o sistema escolhe o condutor pela regra dos Ajustes. O horário
     fica dentro do dia dele: o dia que muda corta o que sobra, e sem
     nada dentro (ou com o dia todo) volta ao dia todo. Só quem está
     marcado na ficha como condutor de embarcação: o outro volta
     desmarcado, com o motivo em vermelho. O Coordenador de Setor também
     se marca: fica com as duas funções (a conta sozinha nunca o põe de
     condutor). Enquanto a prévia não chega, os pontinhos no lugar do
     horário;
   - os Postos dos Ajustes, cada um com a caixa de marcar e o horário
     dele ali, que abre embaixo a mesma lista de horários (só daquele
     posto). Já vem marcado onde ele está;
   - no fim, depois do traço, o Sem função, em amarelo: as horas do dia
     dele sem posto.
   Um manda no outro, na hora: o dia que aumenta põe as horas novas no
   Sem função; o que diminui tira as horas dos postos, e o posto que
   fica sem nenhuma sai (desmarcado, o selo Sai no que era dele); o
   horário de um posto fora do dia aumenta o dia junto (e o dia volta
   quando o posto volta). Marcar um posto pega as horas do Sem função;
   sem nenhuma, o dia todo dele, junto com os outros. Desmarcar tira (o
   selo Sai no que era dele); as horas dele ficam no Sem função. As
   horas a mais entram como turno comum (a linha nova só é extra nas
   horas em que a dele era).
   Uma lista de horários aberta por vez; o turno escolhido fecha a lista,
   o clique de novo no horário também, e o Esc desiste só dela (o dia e
   os postos voltam a como estavam quando ela abriu); o clique em outro
   lugar da caixa fecha a lista, guardando, e faz o que foi clicado.
   Dois postos no mesmo horário: o administrador pode pôr, nada trava;
   embaixo da lista, a frase amarela, uma por pedaço do dia (a mesma
   conta do amarelo do nome na célula, op-verao-celula.js ›
   emVariosPostos). Cada
   escolha que vale vai na hora ao rascunho (aoMudar: as linhas do dia,
   cada uma aproveitando uma linha dele, que guarda o lançamento); a
   caixa que a abriu faz dela um passo só.
   A mesma caixa abre embaixo do nome, no bloco aberto, na lista do
   Guarda-vidas e do Guarda-vidas civis do Quem trabalha no dia
   (op-verao-quem-trabalha.js), sem os turnos extras do civil: eles
   ficam como estão e mudam pelo Guarda-vidas civis extras.
   Não cria HTML (clona os moldes) nem escreve estilo.
   API: RosterWork.opVeraoOndeFica.criar(o) -> { el, esc(), fechar() } ou null
     o = { cia, iso, linhas (as do dia, com o rascunho), chave (a linha dele clicada), s (o dia: os turnos e os postos dos
           Ajustes), aoMudar(linhas), travar(sim) (o Salvar espera), naLista (true: embaixo do nome, na lista de quem
           trabalha), semExtra (true: sem os turnos extras dele) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function H() { return RW.horario; }
  function L() { return RW.mensagens.escala.linha; }
  function msg() { return RW.mensagens.opVerao; }
  function F() { return RW.opVeraoFuncoes; }
  function C() { return RW.opVeraoCelula; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function hora(t) { return String(t || '').slice(0, 5); }
  function minutos(fs) { return fs.reduce(function (s, f) { return s + f[1] - f[0]; }, 0); }
  var conta = 0;   // os ids do que abre embaixo do horário do dia e de cada posto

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
  function periodoDa(l) { return { hi: hora(l.inicio), hf: hora(l.fim) }; }

  /* a mesma pessoa: o militar pelo CPF, o guarda-vidas civil pelo cadastro (a linha de Oficial de Praia fica de fora) */
  function daPessoa(l, p) { return !l.oficial && (p.cpf ? l.cpf === p.cpf : !!p.civil_id && l.civil_id === p.civil_id); }

  /* ---------- as contas ---------- */

  function marcados(a) { return a.postos.filter(function (p) { return p.marcado; }); }
  /* as horas dele no posto (o último horário do posto que valia) */
  function horasDo(a, p) { return faixas(p.valido); }
  /* as horas dos postos marcados, juntas */
  function nosPostos(a) {
    var fs = [];
    marcados(a).forEach(function (p) { fs = fs.concat(horasDo(a, p)); });
    return H().uniao(fs);
  }
  /* o dia dele: o horário do dia (a.base, o da linha de cima) junto com as horas dos postos (o posto fora do dia o aumenta) */
  function diaDele(a) { return H().uniao(a.base.concat(nosPostos(a))); }
  /* as horas do dia dele sem posto (o Sem função) */
  function semPosto(a) { return H().menos(diaDele(a), nosPostos(a)); }
  /* as horas de f dentro das faixas fs */
  function dentro(f, fs) {
    var r = [];
    fs.forEach(function (s) { var x = H().cruza(f, s); if (x) r.push(x); });
    return r;
  }
  /* as frases dos pedaços do dia em mais de um posto ao mesmo tempo, pelos postos marcados agora (a conta da célula) */
  function variosPostos(a) {
    var pedacos = [];
    marcados(a).forEach(function (p) {
      horasDo(a, p).forEach(function (f) {
        pedacos.push({ cpf: a.pessoa.cpf || null, civil_id: a.pessoa.civil_id || null, posto_id: p.id, posto_nome: p.nome,
          inicio: hhmm(f[0]), fim: hhmm(f[1]) });
      });
    });
    return C() ? C().frasesVarios(C().emVariosPostos(pedacos, a.pessoa, a.o.s)) : [];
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
    /* o cadeado do Condutor de Embarcação e o horário do fixado (vazio: o dia todo dele), em todas as linhas dele */
    if (a.cond) {
      var r = faixaCond(a);
      novas.forEach(function (l) {
        l.condutor = a.cond.trava;
        l.condutor_inicio = r ? hhmm(r[0]) : null;
        l.condutor_fim = r ? hhmm(r[1]) : null;
      });
    }
    return a.outras.concat(novas);
  }

  /* a escolha de agora vai ao rascunho, também com dois postos no mesmo horário (o administrador pode pôr; fica o
     amarelo); o Salvar espera só com um horário pela metade no menu do horário */
  function aplicar(a) {
    a.o.travar(marcados(a).some(function (p) { return sobrepostos(p.periodos); }));
    a.o.aoMudar(linhasNovas(a));
  }

  /* ---------- as Funções especiais (do militar guarda-vidas) ---------- */

  /* o cadeado dele no dia: fixado em alguma linha, senão "não pôr" em alguma, senão o automático (null) */
  function travaDe(linhas) {
    return linhas.some(function (l) { return l.condutor === 'fixar'; }) ? 'fixar'
      : linhas.some(function (l) { return l.condutor === 'impedir'; }) ? 'impedir' : null;
  }
  /* o Condutor dele no dia: o cadeado e o horário do fixado (o da linha fixada que tem horário; sem nenhum, o dia todo) */
  function condDe(linhas) {
    var com = linhas.filter(function (l) { return l.condutor === 'fixar' && l.condutor_inicio && l.condutor_fim; })[0];
    return { trava: travaDe(linhas), naoPode: '', inicio: com ? hora(com.condutor_inicio) : null, fim: com ? hora(com.condutor_fim) : null };
  }

  /* o horário em que o fixado conduz, dentro do dia dele: [início, fim] em minutos, ou null (o dia todo dele: sem horário
     escolhido, com o escolhido cobrindo o dia ou sem nada dele dentro do dia) */
  function faixaCond(a) {
    var dia = diaDele(a);
    if (!a.cond || a.cond.trava !== 'fixar' || !a.cond.inicio || !dia.length) return null;
    var de = dia[0][0], ate = dia[dia.length - 1][1];
    var f = [Math.max(emMin(a.cond.inicio), de), Math.min(emMin(a.cond.fim), ate)];
    return f[1] <= f[0] || (f[0] === de && f[1] === ate) || !dentro(f, dia).length ? null : f;
  }
  /* o horário do Condutor na lista de horários (a bolinha): o do fixado ou, sem ele, o dia todo dele (do começo ao fim) */
  function condAgora(a) {
    var dia = diaDele(a);
    return faixaCond(a) || (dia.length ? [dia[0][0], dia[dia.length - 1][1]] : null);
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

  /* o horário de uma função especial: os pontinhos enquanto a prévia não chega; depois, as horas dele nela */
  function pintarEspecial(hora, e) {
    if (e.esperando) {
      var pontos = RW.tpl('carregando-pontos');
      hora.textContent = '';
      if (pontos) hora.appendChild(pontos);
    } else pintarHora(hora, e.horas.map(relogio.periodo));
  }

  /* o cadeado do Condutor: fechado (fixado ou "não pôr") ou aberto (o automático), com a dica do que o clique faz */
  function pintarCadeado(a, cad, e) {
    var fechado = !!a.cond.trava, dica = fechado ? L().automaticoBotao : e.marcado ? L().funcoesFixar : L().funcoesImpedir;
    cad.classList.toggle('escala-funcoes-cadeado--fechado', fechado);
    cad.querySelector('.escala-funcoes-cadeado-preso').classList.toggle('oculto', !fechado);
    cad.querySelector('.escala-funcoes-cadeado-solto').classList.toggle('oculto', fechado);
    cad.setAttribute('aria-pressed', fechado ? 'true' : 'false');
    cad.setAttribute('data-dica', dica);
    cad.setAttribute('aria-label', L().funcoesCadeado(dica, e.texto));
  }

  /* uma função especial: a caixa de marcar, o horário e o cadeado (na travada, só o lugar dele); embaixo, o lugar da lista
     de horários e o motivo em vermelho. O horário do Condutor marcado abre embaixo a lista de horários (a.linhaCond guarda
     o horário e o lugar de agora) */
  function linhaEspecial(a, e) {
    var it = RW.tpl('tpl-escala-funcoes-linha');
    if (!it) return null;
    RW.escalasPainelQuem.marcar(it.querySelector('.escala-funcoes-caixa'), [{ texto: e.texto, marcado: e.marcado,
      desligado: e.travada, dica: e.dica }], function (sim) { marcarCondutor(a, sim.length > 0); });
    var hora = it.querySelector('.escala-funcoes-hora'), abaixo = it.querySelector('.escala-funcoes-abaixo');
    var muda = !!e.cadeado && e.marcado;
    pintarEspecial(hora, e);
    hora.setAttribute('aria-label', muda ? msg().condutorHorario : e.texto);
    if (muda) hora.setAttribute('data-dica', msg().condutorHorario);
    hora.disabled = !muda;
    if (e.cadeado) {
      abaixo.id = 'op-verao-onde-fica-abaixo-' + (++conta);
      hora.setAttribute('aria-controls', abaixo.id);
      hora.addEventListener('click', function () { abrirHorario(a, a.linhaCond); });
      /* o turno escolhido embaixo não é a escolha do menu em volta (no painel do dia, a caixa fica dentro do menu do nome,
         que fecharia com ela): o clique para aqui */
      abaixo.addEventListener('click', function (ev) { if (ev.target.closest('[role="menuitemradio"]')) ev.stopPropagation(); });
      a.linhaCond.hora = hora;
      a.linhaCond.abaixo = abaixo;
    }
    var cad = it.querySelector('.escala-funcoes-cadeado');
    if (e.cadeado) {
      pintarCadeado(a, cad, e);
      a.linhaCond.cadeado = cad;
      a.linhaCond.caixa = it.querySelector('.escala-funcoes-caixa');
      cad.addEventListener('click', function () { cadeadoCondutor(a, e.marcado); });
    } else {
      cad.classList.add('escala-funcoes-cadeado--lugar');
      cad.disabled = true;
    }
    /* a função especial: o horário é da conta, na cor normal */
    it.classList.add('escala-funcoes-item--travada');
    var aviso = it.querySelector('.escala-funcoes-aviso');
    aviso.textContent = e.naoPode || '';
    aviso.classList.toggle('oculto', !e.naoPode);
    aviso.classList.toggle('escala-funcoes-aviso--erro', !!e.naoPode);
    aviso.classList.toggle('escala-funcoes-aviso--alerta', !e.naoPode);
    return it;
  }

  /* as Funções especiais no alto: o Coordenador de Setor (só quando ele é o coordenador em algum horário) e o Condutor de
     Embarcação, marcado quando fixado ou quando a conta o pôs (o Coordenador também, e fica com as duas). Com a lista de
     horários do Condutor aberta, só o horário e o cadeado dele mudam (a lista fica, com o que está sendo escolhido); o
     foco numa parte da linha do Condutor (a caixa, o horário ou o cadeado) fica na mesma parte da linha nova */
  function desenharEspeciais(a) {
    if (!a.cond) return;
    var M = msg(), dia = F().doDia(a.o.cia, a.o.iso) || {}, coord = horasNa(a, 'coordenador'), cond = horasNa(a, 'condutor');
    var marcado = a.cond.trava === 'fixar' || (a.cond.trava !== 'impedir' && cond.length > 0);
    var e = { texto: M.funcoes.condutor, marcado: marcado, travada: false, horas: marcado ? cond : [], esperando: dia.esperando,
      cadeado: true, naoPode: a.cond.naoPode };
    var lc = a.linhaCond;
    if (a.aberta === lc && lc.hora.isConnected) { pintarEspecial(lc.hora, e); pintarCadeado(a, lc.cadeado, e); return; }
    var ativo = document.activeElement, foco = ['caixa', 'hora', 'cadeado'].filter(function (k) { return lc[k] && lc[k].contains(ativo); })[0];
    a.especiais.textContent = '';
    [coord.length ? { texto: M.funcoes.coordenador, marcado: true, travada: true, dica: L().funcoesEspecialMaisAntigo, horas: coord,
      esperando: dia.esperando } : null, e
    ].filter(Boolean).forEach(function (x) { var it = linhaEspecial(a, x); if (it) a.especiais.appendChild(it); });
    if (foco === 'caixa') { var marca = lc.caixa.querySelector('.escala-marcar'); if (marca) marca.focus(); }
    else if (foco) lc[foco].focus();
  }

  /* a caixa do Condutor: marcar fixa no dia todo dele (só quem está marcado na ficha); desmarcar não o deixa ser */
  function marcarCondutor(a, sim) {
    a.cond.naoPode = '';
    if (sim && !F().habilitado(a.o.cia, a.o.iso, a.pessoa.cpf)) a.cond.naoPode = msg().naoHabilitado;
    else { a.cond.trava = sim ? 'fixar' : 'impedir'; a.cond.inicio = a.cond.fim = null; }
    if (!a.cond.naoPode) aplicar(a);
    desenharEspeciais(a);
  }

  /* o cadeado do Condutor: fechado, volta ao automático (o dia todo dele para o sistema); aberto, fixa no dia todo dele ou
     não deixa, pela caixa */
  function cadeadoCondutor(a, marcado) {
    a.cond.naoPode = '';
    a.cond.trava = a.cond.trava ? null : marcado ? 'fixar' : 'impedir';
    a.cond.inicio = a.cond.fim = null;
    aplicar(a);
    desenharEspeciais(a);
  }

  /* o horário escolhido para o Condutor fixa ele nesse horário (o cadeado fecha); fora dele, o sistema escolhe. O que não
     tem nada do dia dele não vale */
  function mudarCondutor(a, p) {
    if (!dentro(relogio.faixa(p), diaDele(a)).length) return;
    a.cond.naoPode = '';
    a.cond.trava = 'fixar';
    a.cond.inicio = p.hi;
    a.cond.fim = p.hf;
    aplicar(a);
    desenharEspeciais(a);
  }

  /* ---------- o desenho ---------- */

  function pintarHora(botao, periodos) {
    botao.textContent = '';
    periodos.forEach(function (p) { var h = RW.escalasPainel.pecas.hora(p); if (h) botao.appendChild(h); });
  }

  /* o Horário do dia: o nome do turno igual a ele (sem nenhum, também com mais de um horário, o Personalizado) e o
     horário, um embaixo do outro */
  function pintarDia(a) {
    var dia = diaDele(a), d = a.linhaDia;
    var t = dia.length === 1 ? ((a.o.s || {}).turnos || []).filter(function (x) {
      var f = relogio.faixa({ hi: x.inicio, hf: x.fim });
      return f[0] === dia[0][0] && f[1] === dia[0][1];
    })[0] : null;
    d.texto.textContent = t ? t.nome : msg().personalizado;
    pintarHora(d.hora, dia.map(relogio.periodo));
  }

  /* a linha do Horário do dia (no molde da caixa): o horário abre embaixo a lista de horários do dia */
  function montarDia(a) {
    var it = a.el.querySelector('.op-verao-onde-fica-dia');
    var d = { dia: true, el: it, texto: it.querySelector('.escala-funcoes-fixa-texto'), hora: it.querySelector('.escala-funcoes-hora'),
      abaixo: it.querySelector('.escala-funcoes-abaixo') };
    d.hora.setAttribute('aria-label', msg().horarioDoDia);
    d.hora.setAttribute('data-dica', L().funcoesHorarioDica);
    d.abaixo.id = 'op-verao-onde-fica-abaixo-' + (++conta);
    d.hora.setAttribute('aria-controls', d.abaixo.id);
    d.hora.addEventListener('click', function () { abrirHorario(a, d); });
    /* o turno escolhido embaixo não é a escolha do menu em volta (no painel do dia, a caixa fica dentro do menu do nome,
       que fecharia com ela): o clique para aqui */
    d.abaixo.addEventListener('click', function (ev) { if (ev.target.closest('[role="menuitemradio"]')) ev.stopPropagation(); });
    /* com as Funções especiais, o lugar do cadeado, como nos postos */
    it.querySelector('.escala-funcoes-cadeado--lugar').classList.toggle('oculto', !a.cond);
    a.linhaDia = d;
    pintarDia(a);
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

  /* o fim da lista: depois do traço, as horas sem posto (o Sem função, em amarelo); embaixo da lista, a frase amarela de
     quem fica em mais de um posto ao mesmo tempo */
  function desenharFim(a) {
    var sem = semPosto(a);
    a.fim.forEach(function (e) { e.remove(); });
    a.fim = [];
    if (sem.length) {
      var traco = RW.tpl('tpl-escala-funcoes-grupo'), it = RW.tpl('tpl-escala-funcoes-fixa');
      if (traco) { traco.querySelector('.escala-funcoes-grupo-titulo').classList.add('oculto'); a.fim.push(traco); }
      if (it) {
        it.classList.add('escala-funcoes-fixa--alerta');
        it.querySelector('.escala-funcoes-fixa-texto').textContent = RW.mensagens.escala.semFuncaoRotulo;
        /* com as Funções especiais, o lugar do cadeado, como nos postos */
        if (a.cond) it.querySelector('.escala-funcoes-cadeado-lugar').className = 'escala-funcoes-cadeado escala-funcoes-cadeado--lugar';
        pintarHora(it.querySelector('.escala-funcoes-fixa-horas'), sem.map(relogio.periodo));
        a.fim.push(it);
      }
    }
    a.fim.forEach(function (e) { a.lista.appendChild(e); });
    var frases = variosPostos(a);
    if (a.nota) { a.nota.remove(); a.nota = null; }
    if (!frases.length) return;
    a.nota = RW.tpl('tpl-escala-nota');
    if (!a.nota) return;
    a.nota.classList.add('nota--alerta');
    a.nota.querySelector('.nota-texto').textContent = frases.join(' ');
    a.lista.insertAdjacentElement('afterend', a.nota);
  }

  /* os postos e o fim; o horário aberto de um posto fecha (o do dia fica) e o foco volta ao mesmo posto */
  function desenhar(a) {
    if (a.aberta !== a.linhaDia && a.aberta !== a.linhaCond) a.aberta = null;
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
     horário de antes, apagado (as horas ficam no Sem função; as que o posto pôs a mais no dia saem com ele) */
  function marcar(a, p, sim) {
    var sobra = sim ? semPosto(a) : [], dia = diaDele(a);
    p.marcado = sim;
    p.periodos = sim ? (sobra.length ? sobra : dia).map(relogio.periodo) : p.original.map(copiar);
    p.valido = p.periodos.map(copiar);
    aplicar(a);
    pintarDia(a);
    desenhar(a);
  }

  /* as horas cheias dos campos do Condutor: as do dia dele, do começo ao fim (sem nenhuma inteira, as do dia todo) */
  function horasDoDia(dia) {
    var r = { inicios: [], fins: [] }, de = Math.ceil(dia[0][0] / 60), ate = Math.floor(dia[dia.length - 1][1] / 60);
    for (var h = de; h <= ate; h++) {
      if (h < ate) r.inicios.push(('0' + h).slice(-2));
      if (h > de) r.fins.push(('0' + h).slice(-2));
    }
    return r.inicios.length ? r : null;
  }

  /* o horário do dia, de um posto ou do Condutor: embaixo dele, a lista de horários, com todos os turnos e o Personalizado
     com o Adicionar horário; no Condutor, um horário só, nas horas do dia dele (o turno que sai do dia dele, apagado). O
     clique de novo no horário fecha; cada escolha já está no rascunho */
  function abrirHorario(a, x) {
    var era = a.aberta, dia = diaDele(a), cond = x.cond ? condAgora(a) : null;
    fecharHorario(a);
    var agora = x.dia ? dia.map(relogio.periodo) : x.cond ? (cond ? [relogio.periodo(cond)] : []) : x.periodos;
    if (era === x || !agora.length) return;
    var el = RW.listaHorarios.criar({ turnos: (a.o.s || {}).turnos, atual: { periodos: agora }, varios: !x.cond,
      campos: x.cond ? horasDoDia(dia) : null,
      apagado: x.cond ? function (t) {
        return H().menos([relogio.faixa({ hi: hora(t.inicio), hf: hora(t.fim) })], dia).length ? msg().foraDoDia : '';
      } : null,
      aoTurno: function (t) {
        fecharHorario(a);
        escolher(a, x, [{ hi: hora(t.inicio), hf: hora(t.fim) }]);
        x.hora.focus();
      },
      aoPersonalizado: function (periodos, fim) { escolher(a, x, x.cond ? [{ hi: hora(periodos), hf: hora(fim) }] : periodos); } });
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
  /* o horário escolhido (um ou mais, o fim depois do início, sem se cruzar) vale no dia, no posto ou no Condutor */
  function escolher(a, x, periodos) {
    if (!periodos.length || sobrepostos(periodos)) return;
    if (x.dia) mudarDia(a, periodos);
    else if (x.cond) mudarCondutor(a, periodos[0]);
    else mudarHorario(a, x, periodos);
  }
  /* o horário do dia mudou: as horas novas ficam no Sem função; os postos perdem as que saíram, e o que fica sem nenhuma
     sai (desmarcado, o selo Sai no que era dele) */
  function mudarDia(a, periodos) {
    a.base = faixas(periodos);
    marcados(a).forEach(function (p) {
      var ficam = [];
      horasDo(a, p).forEach(function (f) { ficam = ficam.concat(dentro(f, a.base)); });
      if (!ficam.length) p.marcado = false;
      p.periodos = ficam.length ? ficam.map(relogio.periodo) : p.original.map(copiar);
      p.valido = p.periodos.map(copiar);
    });
    aplicar(a);
    pintarDia(a);
    desenhar(a);
  }
  /* o horário novo do posto: fora do dia, o dia aumenta junto */
  function mudarHorario(a, p, periodos) {
    p.periodos = periodos.map(copiar);
    p.valido = periodos.map(copiar);
    pintarHora(p.hora, p.periodos);
    aplicar(a);
    pintarDia(a);
    desenharFim(a);
  }

  /* o dia, os postos e o Condutor de agora (o Esc da lista de horários volta a eles) */
  function guardar(a) {
    return { base: a.base.map(function (f) { return f.slice(); }), postos: a.postos.map(function (p) {
      return { marcado: p.marcado, periodos: p.periodos.map(copiar), valido: p.valido.map(copiar) };
    }), cond: a.cond ? { trava: a.cond.trava, inicio: a.cond.inicio, fim: a.cond.fim } : null };
  }
  function voltar(a, g) {
    a.base = g.base;
    a.postos.forEach(function (p, i) {
      p.marcado = g.postos[i].marcado;
      p.periodos = g.postos[i].periodos;
      p.valido = g.postos[i].valido;
    });
    if (a.cond && g.cond) Object.assign(a.cond, g.cond, { naoPode: '' });
    aplicar(a);
    pintarDia(a);
    desenhar(a);
    desenharEspeciais(a);
  }

  /* ---------- abrir e fechar ---------- */

  function criar(o) {
    var el = RW.tpl('tpl-op-verao-onde-fica'), linhas = (o && o.linhas) || [];
    var clicada = linhas.filter(function (l) { return l.chave === o.chave; })[0];
    if (!el || !clicada || clicada.oficial) return null;
    var deles = linhas.filter(function (l) { return daPessoa(l, clicada) && !(o.semExtra && l.extra); });
    var a = { el: el, lista: el.querySelector('.escala-unidades-lista'), o: o, chave: o.chave, pessoa: clicada, dele: deles,
      outras: linhas.filter(function (l) { return deles.indexOf(l) < 0; }), base: faixas(deles.map(periodoDa)),
      postos: [], fim: [], nota: null, aberta: null, especiais: el.querySelector('.op-verao-onde-fica-especiais'),
      /* do militar guarda-vidas, o Condutor de Embarcação: o cadeado (fixar, impedir ou null), o horário do fixado (null:
         o dia todo dele) e o motivo em vermelho; a linhaCond, as partes da linha dele (a caixa, o horário, o lugar embaixo,
         da lista de horários, e o cadeado) */
      cond: clicada.cpf && F() && C() ? condDe(deles) : null,
      linhaCond: { cond: true, caixa: null, hora: null, abaixo: null, cadeado: null } };
    [el.querySelector('.op-verao-onde-fica-titulo-especiais'), a.especiais].forEach(function (n) { n.classList.toggle('oculto', !a.cond); });
    /* com as Funções especiais, o lugar do cadeado na direita (a lista de horários acompanha a coluna); na lista de quem
       trabalha, dentro do bloco aberto do nome */
    el.classList.toggle('op-verao-onde-fica--cadeado', !!a.cond);
    el.classList.toggle('op-verao-onde-fica--na-lista', !!o.naLista);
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
    montarDia(a);
    desenhar(a);
    desenharEspeciais(a);
    /* a prévia das funções chegou: o Coordenador e o Condutor de novo */
    a.aoChegar = function (ev) { if (ev.detail.cia === String(o.cia) && ev.detail.iso === o.iso && el.isConnected) desenharEspeciais(a); };
    if (a.cond) window.addEventListener('rosterwork_op_verao_funcoes', a.aoChegar);
    /* o clique em outro lugar da caixa (um título, outro posto, as Funções especiais) fecha a lista de horários aberta,
       guardando o que já foi escolhido, e segue para o que foi clicado; o clique no horário dela fica com ele (fecha) */
    el.addEventListener('click', function (ev) {
      var x = a.aberta;
      if (x && !x.abaixo.contains(ev.target) && !x.hora.contains(ev.target)) fecharHorario(a);
    }, true);
    return {
      el: el,
      esc: function () { return escHorario(a); },
      /* a caixa fechou: o horário aberto fecha junto (o rascunho já tem a última escolha) */
      fechar: function () {
        window.removeEventListener('rosterwork_op_verao_funcoes', a.aoChegar);
        fecharHorario(a);
      }
    };
  }

  /* o Esc com uma lista de horários aberta fecha só ela, e o dia, os postos e o Condutor voltam a como estavam quando ela
     abriu (o foco, ao horário; no posto e no Condutor, o desenho refeito já pôs nele o botão novo) */
  function escHorario(a) {
    var x = a.aberta;
    if (!x) return false;
    fecharHorario(a);
    if (JSON.stringify(guardar(a)) !== JSON.stringify(x.antes)) voltar(a, x.antes);
    if (x.hora.isConnected) x.hora.focus();
    return true;
  }

  RW.opVeraoOndeFica = { criar: criar };
})();
