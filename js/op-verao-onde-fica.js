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
   o clique de novo no nome também, e o Esc desiste só dela (o dia e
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
   ficam como estão e mudam pelo Guarda-vidas civis extras. Quem ainda
   não está no dia (foraDoDia) vem com nada escolhido: o Horário do dia
   sugerido, apagado, e tudo desmarcado; ele entra com a primeira
   escolha, e o Esc que volta ao começo o tira de novo.
   Não cria HTML (clona os moldes) nem escreve estilo.
   API: RosterWork.opVeraoOndeFica.criar(o) -> { el, esc(), fechar() } ou null
     o = { cia, iso, linhas (as do dia, com o rascunho), chave (a linha dele clicada), s (o dia: os turnos e os postos dos
           Ajustes), aoMudar(linhas), travar(sim) (o Salvar espera), naLista (true: embaixo do nome, na lista de quem
           trabalha), semExtra (true: sem os turnos extras dele), foraDoDia (true: as linhas dele são as com que ele
           entraria, e ele ainda não está no dia) }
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
  var conta = 0;   // o id do que abre embaixo do horário do dia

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
  /* as horas do posto que entra: as do dia dele que ainda não têm posto; sem nenhuma, o dia todo dele */
  function horasNovas(a) { var sobra = semPosto(a); return (sobra.length ? sobra : diaDele(a)).map(relogio.periodo); }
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
    a.fora = false;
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
    /* quem ainda não está no dia não tem o que travar: só o lugar dele */
    cad.classList.toggle('escala-funcoes-cadeado--lugar', a.fora);
    cad.disabled = a.fora;
    cad.classList.toggle('escala-funcoes-cadeado--fechado', fechado);
    cad.querySelector('.escala-funcoes-cadeado-preso').classList.toggle('oculto', !fechado);
    cad.querySelector('.escala-funcoes-cadeado-solto').classList.toggle('oculto', fechado);
    cad.setAttribute('aria-pressed', fechado ? 'true' : 'false');
    cad.setAttribute('data-dica', dica);
    cad.setAttribute('aria-label', L().funcoesCadeado(dica, e.texto));
  }

  /* uma função especial: o quadradinho, o nome com o horário e o cadeado (na travada, só o lugar dele); embaixo, o lugar da
     lista de horários, que o nome do Condutor abre, e o motivo em vermelho (a.linhaCond guarda as peças de agora dele) */
  function linhaEspecial(a, e) {
    var p = RW.escalasPainelQuem.linhaComHorario({ texto: e.texto, cadeado: e.travada ? 'lugar' : true, abreEmbaixo: !e.travada,
      aoMarcar: function (sim) { marcarCondutor(a, sim); }, aoAbrir: function () { abrirHorario(a, a.linhaCond); } });
    if (!p) return null;
    if (!e.travada) {
      a.linhaCond.pecas = p;
      p.cadeado.addEventListener('click', function () { cadeadoCondutor(a); });
    }
    /* a função especial: o horário é da conta, na cor normal */
    p.el.classList.add('escala-funcoes-item--travada');
    pintarLinhaEspecial(a, p, e);
    p.aviso.textContent = e.naoPode || '';
    p.aviso.classList.toggle('oculto', !e.naoPode);
    p.aviso.classList.toggle('escala-funcoes-aviso--erro', !!e.naoPode);
    p.aviso.classList.toggle('escala-funcoes-aviso--alerta', !e.naoPode);
    return p.el;
  }
  /* a marca, o horário, as dicas e o cadeado de agora */
  function pintarLinhaEspecial(a, p, e) {
    p.pintar({ marcado: e.marcado, travado: e.travada, dica: e.travada ? e.dica : L().funcoesHorarioDica(e.marcado) });
    pintarEspecial(p.horas, e);
    if (!e.travada) pintarCadeado(a, p.cadeado, e);
  }

  /* as Funções especiais no alto: o Coordenador de Setor (só quando ele é o coordenador em algum horário) e o Condutor de
     Embarcação, marcado quando fixado ou quando a conta o pôs (o Coordenador também, e fica com as duas). Com a lista de
     horários do Condutor aberta, só a linha dele muda (a lista fica, com o que está sendo escolhido); o foco numa parte da
     linha do Condutor (o quadradinho, o nome ou o cadeado) fica na mesma parte da linha nova */
  function desenharEspeciais(a) {
    if (!a.cond) return;
    var M = msg(), dia = F().doDia(a.o.cia, a.o.iso) || {}, coord = horasNa(a, 'coordenador'), cond = horasNa(a, 'condutor');
    var marcado = a.cond.trava === 'fixar' || (a.cond.trava !== 'impedir' && cond.length > 0);
    var e = { texto: M.funcoes.condutor, marcado: marcado, travada: false, horas: marcado ? cond : [],
      esperando: dia.esperando, naoPode: a.cond.naoPode };
    var lc = a.linhaCond, antes = lc.pecas;
    a.cond.marcado = marcado;
    if (a.aberta === lc && antes.el.isConnected) { pintarLinhaEspecial(a, antes, e); return; }
    var ativo = document.activeElement, foco = ['caixa', 'nome', 'cadeado'].filter(function (k) { return antes && antes[k].contains(ativo); })[0];
    a.especiais.textContent = '';
    [coord.length ? { texto: M.funcoes.coordenador, marcado: true, travada: true, dica: L().funcoesEspecialMaisAntigo, horas: coord,
      esperando: dia.esperando } : null, e
    ].filter(Boolean).forEach(function (x) { var it = linhaEspecial(a, x); if (it) a.especiais.appendChild(it); });
    if (foco) lc.pecas[foco].focus();
  }

  /* ele está marcado na ficha como condutor? De quem ainda não está no dia, a resposta vem da leitura pedida quando a caixa
     abriu (a.ficha), e a escolha espera por ela */
  function saberFicha(a, fazer) {
    var pode = F().habilitado(a.o.cia, a.o.iso, a.pessoa.cpf);
    if (pode || !a.ficha) { fazer(pode); return; }
    a.ficha.then(function (sim) { if (a.el.isConnected) fazer(sim); });
  }
  function naoHabilitado(a) {
    a.cond.naoPode = msg().naoHabilitado;
    if (a.aberta === a.linhaCond) fecharHorario(a);
    desenharEspeciais(a);
  }

  /* o que a escolha do Condutor muda vai ao rascunho (quem ainda não estava no dia entra com ela) */
  function aplicarCondutor(a, trava, p) {
    var entra = a.fora;
    a.cond.naoPode = '';
    a.cond.trava = trava;
    a.cond.inicio = p ? p.hi : null;
    a.cond.fim = p ? p.hf : null;
    aplicar(a);
    if (entra) { pintarDia(a); desenharFim(a); }
    desenharEspeciais(a);
  }

  /* o quadradinho do Condutor: marcar fixa no dia todo dele (só quem está marcado na ficha); desmarcar não o deixa ser */
  function marcarCondutor(a, sim) {
    if (!sim) { aplicarCondutor(a, 'impedir'); return; }
    saberFicha(a, function (pode) { if (pode) aplicarCondutor(a, 'fixar'); else naoHabilitado(a); });
  }

  /* o cadeado do Condutor: fechado, volta ao automático (o dia todo dele para o sistema); aberto, fixa no dia todo dele ou
     não deixa, pelo quadradinho */
  function cadeadoCondutor(a) {
    aplicarCondutor(a, a.cond.trava ? null : a.cond.marcado ? 'fixar' : 'impedir');
  }

  /* o horário escolhido para o Condutor fixa ele nesse horário (o quadradinho marca e o cadeado fecha; só quem está marcado
     na ficha); fora dele, o sistema escolhe. O que não tem nada do dia dele não vale */
  function mudarCondutor(a, p) {
    if (!dentro(relogio.faixa(p), diaDele(a)).length) return;
    if (a.cond.marcado) { aplicarCondutor(a, 'fixar', p); return; }
    saberFicha(a, function (pode) { if (pode) aplicarCondutor(a, 'fixar', p); else naoHabilitado(a); });
  }

  /* ---------- o desenho ---------- */

  function pintarHora(botao, periodos) {
    botao.textContent = '';
    periodos.forEach(function (p) { var h = RW.escalasPainel.pecas.hora(p); if (h) botao.appendChild(h); });
  }

  /* o Horário do dia: o nome do turno igual a ele (sem nenhum, também com mais de um horário, o Personalizado) e o
     horário, um embaixo do outro; de quem ainda não está no dia, apagado (o sugerido) */
  function pintarDia(a) {
    var dia = diaDele(a), d = a.linhaDia;
    var t = dia.length === 1 ? ((a.o.s || {}).turnos || []).filter(function (x) {
      var f = relogio.faixa({ hi: x.inicio, hf: x.fim });
      return f[0] === dia[0][0] && f[1] === dia[0][1];
    })[0] : null;
    d.pecas.texto.textContent = t ? t.nome : msg().personalizado;
    d.pecas.el.classList.toggle('escala-funcoes-item--sugerido', a.fora);
    d.pecas.nome.setAttribute('data-dica', L().funcoesHorarioDica(!a.fora));
    pintarHora(d.pecas.horas, dia.map(relogio.periodo));
  }

  /* a linha do Horário do dia (no molde da caixa): ela toda abre embaixo a lista de horários do dia */
  function montarDia(a) {
    var it = a.el.querySelector('.op-verao-onde-fica-dia');
    var d = { dia: true, pecas: { el: it, nome: it.querySelector('.escala-funcoes-nome'), texto: it.querySelector('.escala-funcoes-texto'),
      horas: it.querySelector('.escala-funcoes-horas'), abaixo: it.querySelector('.escala-funcoes-abaixo') } };
    d.pecas.abaixo.id = 'op-verao-onde-fica-abaixo-' + (++conta);
    d.pecas.nome.setAttribute('aria-controls', d.pecas.abaixo.id);
    d.pecas.nome.addEventListener('click', function () { abrirHorario(a, d); });
    /* o turno escolhido embaixo não é a escolha do menu em volta (no painel do dia, a caixa fica dentro do menu do nome,
       que fecharia com ela): o clique para aqui */
    d.pecas.abaixo.addEventListener('click', function (ev) { if (ev.target.closest('[role="menuitemradio"]')) ev.stopPropagation(); });
    /* com as Funções especiais, o lugar do cadeado, para o horário ficar na coluna dos postos */
    it.querySelector('.escala-funcoes-cadeado').classList.toggle('oculto', !a.cond);
    a.linhaDia = d;
    pintarDia(a);
  }

  /* um posto: o quadradinho e o nome com o horário (vazio no que ele não tem; no que era dele e foi desmarcado, o de antes,
     apagado); com as Funções especiais, o lugar do cadeado delas, para o horário ficar na mesma coluna */
  function montarLinha(a, p) {
    p.pecas = RW.escalasPainelQuem.linhaComHorario({ texto: p.nome, cadeado: a.cond ? 'lugar' : null, abreEmbaixo: true,
      aoMarcar: function (sim) { marcar(a, p, sim); }, aoAbrir: function () { abrirHorario(a, p); } });
    if (!p.pecas) return null;
    p.pecas.el.classList.toggle('escala-funcoes-item--dele', p.original.length > 0);
    pintarLinha(p);
    return p.pecas.el;
  }
  /* a marca, o horário e as dicas de agora do posto */
  function pintarLinha(p) {
    p.pecas.pintar({ marcado: p.marcado, dica: L().funcoesHorarioDica(p.marcado) });
    pintarHora(p.pecas.horas, p.periodos);
  }

  /* o fim da lista: depois do traço, as horas sem posto (o Sem função, em amarelo; de quem ainda não está no dia, nada);
     embaixo da lista, a frase amarela de quem fica em mais de um posto ao mesmo tempo */
  function desenharFim(a) {
    var sem = a.fora ? [] : semPosto(a);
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

  /* os postos e o fim; o horário aberto de um posto fecha (o do dia fica) e o foco volta à mesma parte do mesmo posto */
  function desenhar(a) {
    if (a.aberta !== a.linhaDia && a.aberta !== a.linhaCond) a.aberta = null;
    var foco = a.postos.filter(function (p) { return p.pecas && p.pecas.el.contains(document.activeElement); })[0];
    var parte = foco && foco.pecas.caixa.contains(document.activeElement) ? 'caixa' : 'nome';
    a.lista.textContent = '';
    a.fim = [];
    a.postos.forEach(function (p) {
      var it = montarLinha(a, p);
      if (it) a.lista.appendChild(it);
    });
    desenharFim(a);
    if (foco && foco.pecas) foco.pecas[parte].focus();
  }

  /* ---------- as escolhas ---------- */

  /* marcado: as horas do dia dele que ainda não têm posto; sem nenhuma, o dia todo dele. Desmarcado: o que era dele mostra o
     horário de antes, apagado (as horas ficam no Sem função; as que o posto pôs a mais no dia saem com ele) */
  function marcar(a, p, sim) {
    var novas = sim ? horasNovas(a) : p.original;
    p.marcado = sim;
    p.periodos = novas.map(copiar);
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
     com o Adicionar horário; no Condutor, um horário só, nas horas do dia dele (o turno que sai do dia dele, apagado). No
     posto e no Condutor desmarcados (e no dia de quem ainda não está nele), nada vem escolhido: abrir não marca, e a escolha
     marca na hora. O clique de novo no nome fecha; cada escolha já está no rascunho */
  function abrirHorario(a, x) {
    var era = a.aberta, dia = diaDele(a), cond = x.cond ? condAgora(a) : null;
    fecharHorario(a);
    var escolhido = x.dia ? !a.fora : x.cond ? a.cond.marcado : x.marcado;
    var agora = x.dia ? dia.map(relogio.periodo) : x.cond ? (cond ? [relogio.periodo(cond)] : []) : x.marcado ? x.periodos : horasNovas(a);
    if (era === x || !agora.length) return;
    var el = RW.listaHorarios.criar({ turnos: (a.o.s || {}).turnos, atual: { periodos: agora }, varios: !x.cond, semEscolha: !escolhido,
      campos: x.cond ? horasDoDia(dia) : null,
      apagado: x.cond ? function (t) {
        return H().menos([relogio.faixa({ hi: hora(t.inicio), hf: hora(t.fim) })], dia).length ? msg().foraDoDia : '';
      } : null,
      aoTurno: function (t) {
        fecharHorario(a);
        escolher(a, x, [{ hi: hora(t.inicio), hf: hora(t.fim) }]);
        x.pecas.nome.focus();
      },
      aoPersonalizado: function (periodos, fim) { escolher(a, x, x.cond ? [{ hi: hora(periodos), hf: hora(fim) }] : periodos); } });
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
  /* o horário novo do posto, que marca o desmarcado: fora do dia, o dia aumenta junto. O dia só sugerido de quem ainda não
     está nele não conta: ele entra com o horário do posto */
  function mudarHorario(a, p, periodos) {
    if (a.fora) a.base = faixas(periodos);
    p.marcado = true;
    p.periodos = periodos.map(copiar);
    p.valido = periodos.map(copiar);
    pintarLinha(p);
    aplicar(a);
    pintarDia(a);
    desenharFim(a);
  }

  /* o dia, os postos e o Condutor de agora (o Esc da lista de horários volta a eles) */
  function guardar(a) {
    return { fora: a.fora, base: a.base.map(function (f) { return f.slice(); }), postos: a.postos.map(function (p) {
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
    /* quem ainda não estava no dia sai dele de novo */
    if (g.fora) { a.fora = true; a.o.travar(false); a.o.aoMudar(a.outras); }
    else aplicar(a);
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
    var a = { el: el, lista: el.querySelector('.escala-unidades-lista'), o: o, chave: o.chave, pessoa: clicada, dele: deles, fora: !!o.foraDoDia,
      outras: linhas.filter(function (l) { return deles.indexOf(l) < 0; }), base: faixas(deles.map(periodoDa)),
      postos: [], fim: [], nota: null, aberta: null, especiais: el.querySelector('.op-verao-onde-fica-especiais'),
      /* do militar guarda-vidas, o Condutor de Embarcação: o cadeado (fixar, impedir ou null), o horário do fixado (null:
         o dia todo dele), se ele está marcado agora e o motivo em vermelho; a linhaCond, com as peças da linha dele */
      cond: clicada.cpf && F() && C() ? condDe(o.foraDoDia ? [] : deles) : null,
      linhaCond: { cond: true, pecas: null }, ficha: null };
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
      if (a.fora) periodos = [];
      return { id: p.id, nome: p.nome, marcado: periodos.length > 0, original: periodos, periodos: periodos.map(copiar),
        valido: periodos.map(copiar) };
    });
    /* de quem ainda não está no dia, a ficha (se ele pode ser o condutor) é lida já, para a escolha não esperar */
    if (a.cond && a.fora && !F().habilitado(o.cia, o.iso, clicada.cpf)) a.ficha = F().lerHabilitado(o.cia, clicada);
    montarDia(a);
    desenhar(a);
    desenharEspeciais(a);
    /* a prévia das funções chegou: o Coordenador e o Condutor de novo */
    a.aoChegar = function (ev) { if (ev.detail.cia === String(o.cia) && ev.detail.iso === o.iso && el.isConnected) desenharEspeciais(a); };
    if (a.cond) window.addEventListener('rosterwork_op_verao_funcoes', a.aoChegar);
    /* o clique em outro lugar da caixa (um título, outro posto, as Funções especiais) fecha a lista de horários aberta,
       guardando o que já foi escolhido, e segue para o que foi clicado; o clique no nome dela fica com ele (fecha) */
    el.addEventListener('click', function (ev) {
      var x = a.aberta;
      if (x && !x.pecas.abaixo.contains(ev.target) && !x.pecas.nome.contains(ev.target)) fecharHorario(a);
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
     abriu (o foco, ao nome; no posto e no Condutor, o desenho refeito já pôs nele o botão novo) */
  function escHorario(a) {
    var x = a.aberta;
    if (!x) return false;
    fecharHorario(a);
    if (JSON.stringify(guardar(a)) !== JSON.stringify(x.antes)) voltar(a, x.antes);
    if (x.pecas.nome.isConnected) x.pecas.nome.focus();
    return true;
  }

  RW.opVeraoOndeFica = { criar: criar };
})();
