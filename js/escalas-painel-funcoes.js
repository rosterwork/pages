/* ============================================================
   ESCALAS — o Editar onde fica do menu da linha do Dia (só admin)
   O item Editar onde fica do menu da linha (o militar numa função, o
   Chefe de Socorro e o Oficial de Área na cadeira deles e o Sem
   função; e toda outra linha de militar de serviço, os blocos só para
   ver, sempre no alto do menu, na parte do lugar;
   escalas-painel-linha-menu.js) abre, no clique, este
   menu ao lado do menu da linha, que fica aberto, com a linha do alto
   na altura do item (no celular, embaixo do item, dentro do
   menu). Só no painel: a grade não edita as funções. Todas as funções
   que dá para escolher, em grupos, cada uma com a caixa de marcar
   (o título do primeiro grupo vai na linha do alto, ao lado do X):
   - Funções especiais, no alto: as dele (o Chefe de Socorro, o Oficial
     de Área e o Cabo de Dia, que a Central exibe), só com o nome, a
     caixa marcada e travada, a dica do porquê e o horário travado: não
     saem por aqui. O lugar do Chefe de Socorro e do Oficial de Área é o
     Efetivo da viatura em que ele está, marcado no grupo dela:
     desmarcado, ele sai da viatura e continua com a função especial;
     marcada outra viatura, ele vai para ela, e a função especial junto;
   - um grupo por posto, na ordem do painel, com as funções dele (as
     mesmas do Pôr um militar aqui: sem o Chefe de Socorro e o Oficial
     de Área; a vaga nova, quando o posto ainda cabe gente), cada uma
     só com o nome. Onde ele já está, marcada e com o horário, que abre
     o menu do horário dela (escalas-painel-funcoes-horario.js); a
     mesma função em dois horários, com alguém no meio, vem duas vezes
     (os pedaços que se encostam, o fixado e o do sistema, numa só).
     As outras, desmarcadas e sem horário: marcada uma delas, o banco
     confere se ele pode (escala_dia_disponiveis, com os pontinhos no
     lugar do horário); se pode, ela fica marcada nas horas em que ele
     está sem função (sem nenhuma, no serviço todo); se não pode, volta
     desmarcada, com o motivo em vermelho embaixo dela. A que era dele,
     desmarcada, leva o selo Sai e o aviso do posto que fica abaixo do
     mínimo sem ele; a marcada agora, desmarcada, volta a ser só uma
     escolha. Na ponta de cada uma, o cadeado: fixa, impede ou volta ao
     automático (escalas-painel-funcoes-cadeado.js);
   - no fim, depois do traço, o Efetivo da viatura para onde vão as
     horas que o Condutor deixa e o Sem função, as horas do serviço
     sem nenhuma função, que acompanham cada mudança.
   Marcar nunca tira ninguém: na função de um lugar já ocupada, os
   dois ficam. Cada mudança entra no rascunho ao vivo
   (escalas-painel-editar.js › aoVivo; o que ela faz,
   escalas-painel-linha-aplicar.js › aplicarFuncoes). O abrir e o
   fechar (o clique fora, o X e o Esc, que desistem, o clique de novo
   no item, a mudança como um passo só do desfazer) são os do menu ao lado
   (escalas-painel-ao-lado.js); ao fechar, o horário que se cruzava
   volta ao último que valia.
   O estagiário (a.estagio) tem o mesmo menu, com as funções de todos
   os postos: o que ele marca vale como está (o sistema só confere), e
   vai ao rascunho na chave estagio_onde (escalas-estagio-posto.js ›
   aplicarFuncoes). Cada marcada vai junto, a mais; o cadeado, só na
   marcada, fecha para ele ficar com a vaga (na linha No lugar do
   estágio, fechado e travado). O Condutor da viatura que a CNH dele
   não dirige vem desligado, com a dica (as viaturas lidas ao abrir,
   escala_dia_disponiveis › dirige). Sem o Efetivo do Condutor e sem o
   aviso do mínimo na função em que ele ia junto.
   API: RosterWork.escalasPainelFuncoes.abrir(cfg, item) (cfg = o da
   linha, item = o Editar onde fica); o fechar é o do menu ao lado
   (RosterWork.escalasPainelAoLado.fechar). naCaixa(cfg) (a caixa 2 da
   célula da página Estágios, o mesmo menu) devolve { el, esc(),
   pelaMetade(), fechar(modo) }. nomesDoPosto(posto): as funções que
   dá para escolher no posto.
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  /* Chefe de Socorro e Oficial de Área: a função especial vai sempre com quem a tem (a caixa marcada e travada); o lugar
     dela na viatura é o Efetivo */
  var PAPEL = /^(chefe de socorro|oficial de área)$/i;
  /* as Funções especiais, na ordem do bloco */
  var ORDEM_ESPECIAL = [/^oficial de área$/i, /^chefe de socorro$/i, /^cabo de dia$/i];

  /* o menu aberto: { cfg, item, el, cpf, nome, grupos (os da lista: { especial, titulo, linhas }), linhas (as de todos
     os grupos), presos (o Chefe de Socorro e o Oficial de Área num posto sem Efetivo: { posto, faixas }), servico, pedido,
     conferindo, derivadas (as linhas só para ver do fim da lista), naTela(), mudou() e reler(dados) (o cadeado) } */
  var aberto = null;

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function A() { return RosterWork.escalasPainelLinhaAplicar; }
  function Q() { return RosterWork.escalasPainelQuem; }
  function FH() { return RosterWork.escalasPainelFuncoesHorario; }
  function AL() { return RosterWork.escalasPainelAoLado; }
  function C() { return RosterWork.escalasPainelFuncoesCadeado; }
  function EP() { return RosterWork.escalasEstagioPosto; }
  function P() { return RosterWork.escalasPainel.pecas; }
  function msg() { return RosterWork.mensagens.escala; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function mesmoPosto(a, b) { return !!a && !!b && a.tipo === b.tipo && String(a.id) === String(b.id); }
  /* "Central · Rádio Op.": o posto e a função com os nomes abreviados (escalas-painel.js) */
  function lugarCurto(posto, funcao) { return msg().lugarNaLista(P().abreviarPosto(posto.nome), P().abreviarFuncao(funcao)); }

  /* ---------- as horas ---------- */

  function faixas(periodos) { var H = ed().horas; return H.uniao((periodos || []).map(H.faixa)); }
  function minutos(fs) { return fs.reduce(function (s, f) { return s + f[1] - f[0]; }, 0); }
  /* os horários de uma função se cruzam entre si */
  function sobrepostos(periodos) {
    var H = ed().horas, js = periodos.map(H.faixa);
    return minutos(H.uniao(js)) !== minutos(js);
  }
  /* a linha da função que ele deixa (desmarcada) ou que muda de horário */
  function mudouHora(l) { return JSON.stringify(faixas(l.valido)) !== JSON.stringify(faixas(l.original)); }

  /* o Condutor da viatura que deixa horas em que não fica com nenhuma outra função vai, nelas, para o Efetivo dela
     (escalas-painel-linha-aplicar.js › mudarHorario): [{ posto, faixas }] */
  function efetivoDoCondutor(a) {
    var H = ed().horas, r = [];
    if (a.estagio) return r;
    a.linhas.forEach(function (l) {
      if (!l.m || !l.marcada || l.fixa || l.funcao !== 'Condutor' || l.posto.tipo !== 'viatura' || !mudouHora(l)) return;
      var deixa = H.menos(faixas(l.original), faixas(l.valido));
      var outras = [];
      a.linhas.forEach(function (x) { if (x !== l && x.m) outras = outras.concat(x.original.map(H.faixa)); });
      var horas = H.menos(deixa, H.uniao(outras));
      if (horas.length) r.push({ posto: l.posto, faixas: horas });
    });
    return r;
  }
  /* as horas do serviço dele sem nenhuma função (as marcadas, com o lugar da função especial, e o Efetivo do Condutor) */
  function semFuncao(a) {
    var H = ed().horas, ocupadas = [];
    a.linhas.forEach(function (l) { if (l.marcada && !l.fixa) ocupadas = ocupadas.concat(l.valido.map(H.faixa)); });
    a.presos.forEach(function (p) { ocupadas = ocupadas.concat(p.faixas); });
    efetivoDoCondutor(a).forEach(function (e) { ocupadas = ocupadas.concat(e.faixas); });
    return H.menos(a.servico, H.uniao(ocupadas));
  }
  /* as horas da função que entra: as sem função; sem nenhuma, o serviço todo. O Chefe de Socorro (ou o Oficial de Área) que
     vai para outra viatura, as do lugar dele */
  function horasNovas(a, l) {
    var H = ed().horas, horas = semFuncao(a);
    if (!horas.length && l.posto.tipo === 'viatura') {
      a.linhas.forEach(function (x) { if (x.papeis && x.marcada && !mesmoPosto(x.posto, l.posto)) horas = horas.concat(x.valido.map(H.faixa)); });
      if (horas.length) horas = H.uniao(horas);
    }
    return (horas.length ? horas : a.servico).map(H.periodo);
  }

  /* ---------- o lugar do Chefe de Socorro e do Oficial de Área ---------- */

  /* o lugar dele na viatura (o Efetivo dela, marcado; l.lugar = ele na função especial), sem mudança do administrador,
     acompanha as outras: as horas da função especial em que ele não faz outra coisa na mesma viatura, fora as da função
     nova que o leva para outra viatura. O Efetivo fixado ali também deixa de estar marcado quando ele vai para outra */
  function acertarLugar(a) {
    var H = ed().horas;
    function horas(quais) {
      var fs = [];
      a.linhas.forEach(function (x) { if (!x.fixa && x.marcada && quais(x)) fs = fs.concat(x.valido.map(H.faixa)); });
      return fs.length ? H.uniao(fs) : [];
    }
    function comPapel(posto) { return a.linhas.some(function (x) { return x.papeis && mesmoPosto(x.posto, posto); }); }
    a.linhas.forEach(function (l) {
      if (!l.papeis || l.mexeu) return;
      var leva = horas(function (x) { return !x.m && x.posto.tipo === 'viatura' && !comPapel(x.posto); });
      if (l.lugar) {
        var doPapel = H.uniao(l.papeis.reduce(function (fs, p) { return fs.concat(p.faixas); }, []));
        var dele = H.menos(doPapel, horas(function (x) { return x !== l && mesmoPosto(x.posto, l.posto); }));
        var fica = H.menos(dele, leva);
        l.m = dele.length ? l.lugar : null;
        l.original = dele.map(H.periodo);
        l.marcada = fica.length > 0;
        l.periodos = (fica.length ? fica : dele).map(H.periodo);
        l.valido = l.periodos.map(copiar);
        return;
      }
      var sai = l.original.some(function (p) { return leva.some(function (x) { return !!H.cruza(H.faixa(p), x); }); });
      if (sai === !!l.levada) return;
      l.levada = sai;
      l.marcada = !sai;
    });
  }

  /* ---------- o que acontece ---------- */

  /* as horas em que ele continua no posto da linha l por outra função (marcada, nova ou o papel) */
  function ficaNoPosto(a, l) {
    var H = ed().horas, fs = [];
    a.linhas.forEach(function (x) { if (x !== l && x.marcada && mesmoPosto(x.posto, l.posto)) fs = fs.concat(x.valido.map(H.faixa)); });
    a.presos.forEach(function (p) { if (mesmoPosto(p.posto, l.posto)) fs = fs.concat(p.faixas); });
    return H.uniao(fs);
  }
  /* o aviso do posto que fica abaixo do mínimo sem ele nas horas dadas (fora as em que ele continua lá) */
  function avisoMinimo(a, l, horas) {
    var resto = ed().horas.menos(horas, ficaNoPosto(a, l));
    var falta = resto.length ? A().abaixoDoMinimo(l.posto, resto, a.cpf) : null;
    return falta ? L().deixaAbaixoMinimo(l.posto.nome, P().postoFeminino(l.posto), falta.pessoas, falta.minimo) : '';
  }
  /* o efeito do horário novo de uma função dele (o menu do horário): a função de um lugar que fica vazia nas horas que
     ele deixa e o posto que fica abaixo do mínimo (o Condutor da viatura vai para o Efetivo dela: o posto não perde) */
  function efeitoDoHorario(a, l, periodos) {
    var api = ed(), H = api.horas;
    if (!l.m || sobrepostos(periodos) || (a.estagio && !l.vagaAntes)) return '';
    var deixa = H.menos(faixas(l.original), faixas(periodos));
    if (!deixa.length) return '';
    var partes = [];
    if (!P().variosLugares(l.funcao)) {
      var vazio = H.menos(deixa, api.trechosComOutros(l.posto, l.funcao, a.cpf, [0, 1440]));
      if (vazio.length) partes.push(L().ficaVazioDas(api.funcaoNoPosto(l.funcao, l.posto, a.cpf), H.textoPeriodos(vazio.map(H.periodo))));
    }
    if (!(l.funcao === 'Condutor' && l.posto.tipo === 'viatura')) {
      var aviso = avisoMinimo(a, l, deixa);
      if (aviso) partes.push(aviso);
    }
    return partes.join(' ');
  }

  /* ---------- o rascunho ---------- */

  /* o menu de agora vai ao rascunho (a foto de quando abriu e as funções como estão; a que nunca foi dele e está
     desmarcada, sem o cadeado, não vai); com horários que se cruzam, a função fica no último horário que valia e o Salvar
     espera */
  function aplicar(a) {
    if (a.estagio) { aplicarEstagio(a); return; }
    acertarLugar(a);
    var travado = a.linhas.some(function (l) { return l.marcada && !l.fixa && sobrepostos(l.periodos); });
    var linhas = a.linhas.filter(function (l) { return !l.fixa && (l.m || l.marcada || l.trava); }).map(function (l) {
      return { posto: l.posto, funcao: l.funcao, m: l.m, original: l.original.map(copiar), periodos: l.valido.map(copiar), marcada: l.marcada,
        trava: l.trava || '', livre: C().livre(a, l), papeis: l.papeis || [], lugar: !!l.lugar, automatica: !!l.lugar && !l.mexeu,
        levada: !!l.levada };
    });
    var papel = a.linhas.some(function (l) { return l.fixa && !l.exibida; }), soltos = C().soltos(a);
    ed().aoVivo(function () { A().aplicarFuncoes(a.cpf, linhas, papel, soltos); }, travado);
    C().depois(a);
  }
  /* o estagiário: as marcadas, cada uma com a vaga e as horas dela, são as funções dele (nenhuma: sem função) */
  function aplicarEstagio(a) {
    var travado = a.linhas.some(function (l) { return l.marcada && sobrepostos(l.periodos); });
    var funcoes = a.linhas.filter(function (l) { return l.marcada; }).map(function (l) {
      return { posto: l.posto, funcao: l.funcao, vaga: !!l.vaga, periodos: l.valido.map(copiar) };
    });
    ed().aoVivo(function () { EP().aplicarFuncoes(a.cpf, funcoes); }, travado);
  }

  /* ---------- o desenho ---------- */

  /* o foco que estava numa linha volta para a mesma peça dela depois de a lista se refazer */
  function focoNaLista(a) {
    var f = document.activeElement;
    var l = f && a.linhas.filter(function (x) { return x.el && x.el.contains(f); })[0];
    return l ? { l: l, peca: ['.escala-funcoes-hora', '.escala-funcoes-cadeado'].filter(function (p) { return f.closest(p); })[0] || '.escala-marcar' } : null;
  }
  /* a linha que a leitura nova trocou, pela função dela */
  function voltarFoco(a, foco) {
    if (!foco) return;
    var l = a.linhas.indexOf(foco.l) >= 0 || foco.l.fixa ? foco.l
      : a.linhas.filter(function (x) { return !x.fixa && C().chave(x) === C().chave(foco.l); })[0];
    var alvo = l && l.el && l.el.isConnected ? l.el.querySelector(foco.peca) : null;
    if (alvo && !alvo.disabled) alvo.focus();
  }

  /* o horário do botão da função (um ou mais "08h → 20h") */
  function pintarHora(botao, periodos) {
    botao.textContent = '';
    periodos.forEach(function (p) { var h = P().hora(p); if (h) botao.appendChild(h); });
  }

  /* os pontinhos no lugar do horário (a tela continua respondendo) */
  function esperarHora(botao) {
    var pontos = RosterWork.tpl('carregando-pontos');
    botao.textContent = '';
    if (pontos) botao.appendChild(pontos);
  }

  /* uma função: a caixa de marcar (o molde tpl-escala-marcar, pelo escalasPainelQuem.marcar), só com o nome (o posto é o
     título do grupo), o horário (vazio na que ele não tem; os pontinhos enquanto a prévia não diz onde ele ficou) e o
     cadeado. A função especial (l.fixa), "Chefe de Socorro", marcada e travada, com a dica do porquê, e o horário
     travado; o selo Sai só na que era dele */
  function montarLinha(a, l) {
    var it = RosterWork.tpl('tpl-escala-funcoes-linha');
    if (!it) return null;
    /* o estagiário vê a função pelo nome dela (o Efetivo, não "Estagiário") */
    var texto = !l.fixa ? P().abreviarFuncao(P().rotuloDaFuncao(l.posto, l.funcao, a.estagio ? null : a.cpf))
      : PAPEL.test(l.funcao) ? l.funcao : P().abreviarFuncao(l.funcao);
    var semCnh = semCarteira(a, l);
    var dica = semCnh ? (a.dirige ? msg().seletorMotivo.cnh(l.posto.cnh) : null)
      : !l.fixa ? null : /^cabo de dia$/i.test(l.funcao) ? L().funcoesEspecialCabo : L().funcoesEspecialMaisAntigo;
    Q().marcar(it.querySelector('.escala-funcoes-caixa'), [{ texto: texto, marcado: l.marcada, desligado: !!l.fixa || semCnh, dica: dica }], function (marcados) {
      marcar(a, l, marcados.length > 0);
    });
    var hora = it.querySelector('.escala-funcoes-hora');
    if (l.esperando) esperarHora(hora); else pintarHora(hora, l.periodos);
    /* desmarcada, o horário fica desligado e sem a dica (o clique não faz nada); na função especial, também */
    var muda = l.marcada && !l.fixa && !l.esperando;
    hora.setAttribute('aria-label', l.fixa ? texto : L().funcoesHorario(ed().funcaoNoPosto(l.funcao, l.posto, a.cpf)));
    if (muda) hora.setAttribute('data-dica', L().funcoesHorarioDica);
    hora.disabled = !muda;
    if (l.fixa) it.classList.add('escala-funcoes-item--travada');
    if (l.m) it.classList.add('escala-funcoes-item--dele');
    hora.addEventListener('click', function () { abrirHorario(a, l); });
    l.el = it;
    C().ligar(a, l);
    return it;
  }
  /* o Condutor que o estagiário não pode marcar: a viatura que a CNH dele não dirige (enquanto a leitura não chega,
     desligado, sem a dica; sem ela, o banco confere ao marcar). A que ele já tem fica livre para desmarcar */
  function semCarteira(a, l) {
    if (!a.estagio || l.marcada || l.funcao !== 'Condutor' || l.posto.tipo !== 'viatura') return false;
    if (a.dirige === undefined) return true;
    return !!a.dirige && EP().naoDirige(a.dirige, l.posto, l.funcao);
  }

  /* uma linha só para ver (o Efetivo do Condutor e o Sem função): o nome e o horário */
  function montarFixa(texto, periodos) {
    var it = RosterWork.tpl('tpl-escala-funcoes-fixa');
    if (!it) return null;
    it.querySelector('.escala-funcoes-fixa-texto').textContent = texto;
    var horas = it.querySelector('.escala-funcoes-fixa-horas');
    periodos.forEach(function (p) { var h = P().hora(p); if (h) horas.appendChild(h); });
    return it;
  }

  /* embaixo de cada função: o motivo de ele não poder na que foi marcada, em vermelho, ou o aviso do mínimo na que era
     dele e ficou desmarcada (um por posto, na primeira dele) */
  function pintarAvisos(a) {
    var feitos = {};
    a.linhas.forEach(function (l) {
      if (!l.el || l.fixa) return;
      var caixa = l.el.querySelector('.escala-funcoes-aviso'), texto = l.naoPode || '';
      var chave = l.posto.tipo + ':' + l.posto.id;
      if (!texto && !l.marcada && l.m && !feitos[chave] && (!a.estagio || l.vagaAntes)) {
        texto = avisoMinimo(a, l, faixas(l.original));
        if (texto) feitos[chave] = true;
      }
      caixa.textContent = texto;
      caixa.classList.toggle('oculto', !texto);
      caixa.classList.toggle('escala-funcoes-aviso--erro', !!l.naoPode);
      caixa.classList.toggle('escala-funcoes-aviso--alerta', !l.naoPode);
    });
  }

  /* o traço e o título de um grupo depois do primeiro; sem título, só o traço (antes das linhas só para ver) */
  function traco(titulo) {
    var it = RosterWork.tpl('tpl-escala-funcoes-grupo');
    if (!it) return null;
    var t = it.querySelector('.escala-funcoes-grupo-titulo');
    t.textContent = titulo || '';
    t.classList.toggle('oculto', !titulo);
    return it;
  }

  /* o título do primeiro grupo, na linha do alto, ao lado do X: o das Funções especiais (fixo) ou o nome do posto */
  function tituloDoAlto(a) {
    var g = a.grupos[0], cab = a.el.querySelector('.escala-ao-lado-cabeca');
    cab.querySelector('.escala-funcoes-titulo-especiais').classList.toggle('oculto', !(g && g.especial));
    cab.querySelector('.escala-funcoes-titulo-posto').textContent = g && !g.especial ? g.titulo : '';
  }

  /* o fim da lista, depois do traço: o Efetivo do Condutor e o Sem função, refeitos a cada mudança de horas */
  function desenharDerivadas(a) {
    var H = ed().horas, lista = a.el.querySelector('.escala-funcoes-lista');
    a.derivadas.forEach(function (e) { e.remove(); });
    a.derivadas = [];
    efetivoDoCondutor(a).forEach(function (e) {
      var it = montarFixa(lugarCurto(e.posto, P().rotuloDaFuncao(e.posto, 'Efetivo', a.cpf)), e.faixas.map(H.periodo));
      if (it) a.derivadas.push(it);
    });
    var sem = semFuncao(a);
    if (sem.length) {
      var it = montarFixa(msg().semFuncaoRotulo, sem.map(H.periodo));
      if (it) { it.classList.add('escala-funcoes-fixa--sem'); a.derivadas.push(it); }
    }
    if (a.derivadas.length && a.grupos.length) {
      var t = traco('');
      if (t) a.derivadas.unshift(t);
    }
    a.derivadas.forEach(function (e) { lista.appendChild(e); });
    pintarAvisos(a);
    C().pintar(a);
  }

  /* a lista inteira (a marca de uma função mudou); o menu do horário aberto fecha */
  function desenhar(a, focoAntes) {
    if (FH()) FH().fechar();
    var foco = focoAntes || focoNaLista(a);
    var lista = a.el.querySelector('.escala-funcoes-lista');
    lista.textContent = '';
    a.derivadas = [];
    a.grupos.forEach(function (g, i) {
      var t = i ? traco(g.titulo) : null;
      if (t) lista.appendChild(t);
      g.linhas.forEach(function (l) {
        var it = montarLinha(a, l);
        if (it) lista.appendChild(it);
      });
    });
    desenharDerivadas(a);
    voltarFoco(a, foco);
  }

  /* ---------- as escolhas ---------- */

  /* a caixa de uma função: desmarcada, ele sai dela (a marcada agora volta a ser só uma escolha, sem horário); marcada
     de novo, a que era dele volta, fixada; a que não era, o banco confere antes */
  function marcar(a, l, sim) {
    if (aberto !== a) return;
    l.naoPode = '';
    if (sim && !l.m) { conferir(a, l); return; }
    l.marcada = sim;
    /* o estagiário: a que era dele volta como estava (com a vaga ou junto) */
    if (a.estagio) l.vaga = sim && !!l.vagaAntes;
    C().mexeu(a, l);
    l.mexeu = !!l.m;
    l.levada = false;
    if (sim) l.trava = 'fixar';
    if (!sim && !l.m) { l.periodos = []; l.valido = []; }
    aplicar(a);
    desenhar(a);
  }

  /* a vaga no formato da leitura de quem pode entrar (escala_dia_disponiveis): ninguém sai */
  function vagaDe(posto, funcao, periodos) {
    return { viatura_id: posto.tipo === 'viatura' ? posto.id : null, instalacao_id: posto.tipo === 'instalacao' ? posto.id : null,
      funcao: funcao, periodos: periodos.map(copiar), cpf: null };
  }

  /* a função que não era dele, marcada: o banco confere se ele pode, nas horas em que ele está sem função (sem nenhuma,
     no serviço todo), com os pontinhos no lugar do horário; se pode, ela fica marcada; se não, volta desmarcada, com o
     motivo embaixo */
  function conferir(a, l) {
    var api = ed();
    var periodos = horasNovas(a, l), meu = ++a.pedido;
    var botao = l.el && l.el.querySelector('.escala-funcoes-hora');
    var unidadeNome = (((api.dados() || {}).picker || []).filter(function (u) { return u.editando; })[0] || {}).unidade_nome || '';
    a.conferindo = true;
    if (botao) RosterWork.iniciarCarregando(botao);
    var vaga = vagaDe(l.posto, l.funcao, periodos);
    RosterWork.escalasDados.disponiveis(api.unidadeId(), api.iso(), api.unidadeId(), vaga).then(function (resp) {
      if (botao) RosterWork.pararCarregando(botao);
      a.conferindo = false;
      if (aberto !== a || meu !== a.pedido) return;
      if (!resp) {
        RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.falha.frase(msg().falhaCarregar) });
        desenhar(a);
        return;
      }
      /* quem está aqui no dia, como o painel mostra (quem o rascunho pôs no dia também) */
      var item = Q().itensDaVaga(Q().comoNaTela(resp, vaga), null, unidadeNome, { soDoDia: true }).filter(function (i) { return i.cpf === a.cpf; })[0];
      if (!item || item.inativo || !item.c) {
        l.naoPode = L().naoPodeFuncao(a.nome, (item && item.info) || '');
        desenhar(a);
        return;
      }
      l.marcada = true;
      l.vaga = false;
      C().mexeu(a, l);
      l.mexeu = true;
      l.periodos = periodos;
      l.valido = periodos.map(copiar);
      aplicar(a);
      desenhar(a);
    });
  }

  /* o horário de uma função: o menu do horário ao lado (o clique de novo no horário fecha, guardando) */
  function abrirHorario(a, l) {
    var F = FH(), botao = l.el && l.el.querySelector('.escala-funcoes-hora');
    if (!F || !botao || aberto !== a) return;
    if (F.abertoEm(botao)) { F.fecharGuardando(); return; }
    var api = ed(), H = api.horas, mil = api.militarDoDia(a.cpf);
    F.abrir({
      botao: botao, linha: l.el, caixa: a.el,
      titulo: api.funcaoNoPosto(l.funcao, l.posto, a.cpf, true),
      periodos: l.periodos,
      servico: a.servico,
      opcoes: H.opcoesHoras(mil && mil.janelas.length ? mil.janelas : null),
      efeito: function (periodos) { return efeitoDoHorario(a, l, periodos); },
      aoMudar: function (periodos) {
        if (aberto !== a) return;
        l.periodos = periodos.map(copiar);
        if (!sobrepostos(periodos)) l.valido = periodos.map(copiar);
        if (l.lugar) l.mexeu = !l.m || l.trava === 'fixar' || mudouHora(l);
        C().mexeu(a, l, true);
        pintarHora(botao, l.periodos);
        aplicar(a);
        desenharDerivadas(a);
      }
    });
  }

  /* ---------- abrir e fechar (o menu ao lado: escalas-painel-ao-lado.js) ---------- */

  /* as funções que dá para escolher num posto, sem o Chefe de
     Socorro e o Oficial de Área; a vaga nova, quando o posto ainda cabe gente */
  function nomesDoPosto(po) {
    var nomes = [];
    (po.funcoes || []).forEach(function (f) { if (!PAPEL.test(f.nome) && nomes.indexOf(f.nome) < 0) nomes.push(f.nome); });
    var nova = po.adicionar && po.adicionar.nome_funcao;
    if (nova && !po.cheio && nomes.indexOf(nova) < 0) nomes.push(nova);
    return nomes;
  }

  function novo(cfg, item) {
    var api = ed(), m = cfg && cfg.militar, el = RosterWork.tpl('tpl-escala-funcoes');
    if (!m || !el) return null;
    var mil = api.militarDoDia(m.cpf), H = api.horas, dados = api.dados() || {};
    var servico = H.uniao(((mil && mil.janelas) || []).map(H.faixa));
    var a = { cfg: cfg, item: item, el: el, cpf: m.cpf, nome: nomeDe(m), grupos: [], linhas: [], presos: [], derivadas: [],
      servico: servico.length ? servico : [[0, 1440]], pedido: 0, conferindo: false,
      estagio: !!(dados.estagios && dados.estagios[m.cpf]),
      naTela: function () { return aberto === a; },
      mudou: function () { aplicar(a); desenhar(a); },
      reler: function (dados) { reler(a, dados); } };
    C().comecar(a);
    usarGrupos(a, gruposDe(a, dados));
    if (a.estagio) { marcarVagas(a); lerDirige(a); }
    return a;
  }

  /* o estagiário: com a vaga ou junto em cada função dele (a escolha do rascunho; a linha No lugar do estágio, sempre
     com a vaga) */
  function marcarVagas(a) {
    a.linhas.forEach(function (l) {
      l.noLugar = EP().noLugar(a.cpf, l.posto, l.funcao);
      l.vaga = !!l.m && EP().comVaga(a.cpf, l.posto, l.funcao);
      l.vagaAntes = !!l.m && (l.vaga || l.noLugar);
    });
  }
  /* as viaturas que a CNH do estagiário dirige (a leitura de quem pode entrar, com quem já está no dia); sem ela
     (falhou), nada se desliga e o banco confere ao marcar */
  function lerDirige(a) {
    var api = ed();
    RosterWork.escalasDados.disponiveis(api.unidadeId(), api.iso(), api.unidadeId(), null, false, false, true).then(function (resp) {
      var m = (resp || []).filter(function (x) { return x.cpf === a.cpf; })[0];
      a.dirige = m && Array.isArray(m.dirige) ? m.dirige : false;
      if (aberto === a && !a.conferindo && !(FH() && FH().aberto())) desenhar(a);
    });
  }

  /* os grupos no menu: as linhas de todos e o lugar do Chefe de Socorro de acordo com elas */
  function usarGrupos(a, grupos) {
    a.grupos = grupos;
    a.linhas = [];
    a.grupos.forEach(function (g) { a.linhas = a.linhas.concat(g.linhas); });
    acertarLugar(a);
  }

  /* o cadeado aberto refez o dia: o menu com as funções da leitura nova, e as que o administrador mexeu como ele deixou.
     Sem ela (a leitura falhou), ou com o horário de uma função aberto ou o banco conferindo, só os pontinhos saem (a
     próxima mudança lê de novo) */
  function reler(a, dados) {
    if (a.conferindo || (FH() && FH().aberto())) {
      a.linhas.forEach(function (l) {
        var hora = l.el && l.el.querySelector('.escala-funcoes-hora');
        if (hora && hora.querySelector('.carregando-pontos') && !hora.classList.contains('carregando-travado')) {
          pintarHora(hora, l.periodos);
          hora.disabled = !l.marcada || !!l.fixa;
        }
      });
      return;
    }
    var foco = focoNaLista(a);
    if (dados) usarGrupos(a, C().juntar(a, gruposDe(a, dados), mudouHora));
    tituloDoAlto(a);
    desenhar(a, foco);
  }

  /* as funções de um militar numa leitura do dia, em grupos: no alto, as Funções especiais (as dele e as que a Central exibe
     com ele, o Cabo de Dia), uma vez cada; depois, um grupo por posto, na ordem do painel, com as funções dele (cada
     linha da lista é uma, com os pedaços que se encostam juntos: a mesma função em dois horários, com alguém no meio, vem
     duas vezes) e as que ele não tem, desmarcadas. O Efetivo da viatura em que ele é o Chefe de Socorro ou o Oficial de
     Área é o lugar dele */
  function gruposDe(a, dados) {
    var api = ed(), H = api.horas, cpf = a.cpf, grupos = [];
    /* os pedaços dele na mesma função que se encostam (o fixado e o do sistema) numa linha só, com o horário inteiro
       (escalas-painel.js › juntarPedacos, o mesmo do painel) */
    var lugares = [], porChave = {}, dele = [];
    api.funcoesDoMilitar(cpf, dados).forEach(function (e) {
      var k = e.posto.tipo + ':' + e.posto.id + '|' + e.funcao;
      if (!porChave[k]) { porChave[k] = { posto: e.posto, funcao: e.funcao, ms: [] }; lugares.push(porChave[k]); }
      porChave[k].ms.push(e.m);
    });
    lugares.forEach(function (g) {
      P().juntarPedacos(g.ms).forEach(function (m) {
        var periodos = (m.periodos || []).map(copiar);
        dele.push({ posto: g.posto, funcao: g.funcao, m: m, original: periodos, periodos: periodos.map(copiar),
          valido: periodos.map(copiar), marcada: true, fixa: PAPEL.test(g.funcao) });
      });
    });
    var papeis = dele.filter(function (l) { return l.fixa; }), especiais = [];
    papeis.forEach(function (l) {
      var ja = especiais.filter(function (x) { return x.funcao === l.funcao; })[0];
      if (!ja) { especiais.push(Object.assign({}, l, { posto: null })); return; }
      var periodos = H.uniao(ja.original.concat(l.original).map(H.faixa)).map(H.periodo);
      ja.original = periodos; ja.periodos = periodos.map(copiar); ja.valido = periodos.map(copiar);
    });
    a.presos = papeis.filter(function (l) { return nomesDoPosto(l.posto).indexOf('Efetivo') < 0; })
      .map(function (l) { return { posto: l.posto, faixas: faixas(l.original) }; });
    var postos = dados.postos || [];
    postos.forEach(function (po) {
      (po.exibir || []).forEach(function (x) {
        var nome = P().abreviarFuncao(x.nome);
        if (x.depois || dele.concat(especiais).some(function (l) { return P().abreviarFuncao(l.funcao) === nome; })) return;
        (x.militares || []).forEach(function (em) {
          if (em.cpf !== cpf) return;
          var periodos = (em.periodos || []).map(copiar);
          especiais.push({ posto: null, funcao: x.nome, m: null, original: periodos, periodos: periodos.map(copiar),
            valido: periodos.map(copiar), marcada: true, fixa: true, exibida: true });
        });
      });
    });
    especiais.sort(function (x, y) { return ordemEspecial(x) - ordemEspecial(y); });
    if (especiais.length) grupos.push({ especial: true, titulo: '', linhas: especiais });
    var resto = dele.filter(function (l) { return !l.fixa; });
    function grupoDo(po) {
      var g = grupos.filter(function (x) { return !x.especial && mesmoPosto(x.posto, po); })[0];
      if (!g) { g = { especial: false, posto: po, titulo: po.nome, linhas: [] }; grupos.push(g); }
      return g;
    }
    postos.forEach(function (po) {
      nomesDoPosto(po).forEach(function (nm) {
        var minhas = resto.filter(function (l) { return mesmoPosto(l.posto, po) && l.funcao === nm; });
        var g = grupoDo(po), linhas = minhas.length ? minhas : [{ posto: po, funcao: nm, m: null, original: [], periodos: [],
          valido: [], marcada: false }];
        var doPapel = nm === 'Efetivo' ? papeis.filter(function (l) { return mesmoPosto(l.posto, po); }) : [];
        if (doPapel.length) {
          linhas.forEach(function (l) {
            l.papeis = doPapel.map(function (x) { return { funcao: x.funcao, faixas: faixas(x.original) }; });
            if (!minhas.length) l.lugar = doPapel[0].m;
          });
        }
        g.linhas = g.linhas.concat(linhas);
        resto = resto.filter(function (l) { return minhas.indexOf(l) < 0; });
      });
    });
    /* a função dele que o posto não oferece na lista fica no grupo do posto dela, no fim */
    resto.forEach(function (l) { grupoDo(l.posto).linhas.push(l); });
    return grupos;
  }

  /* a posição nas Funções especiais: a da função no bloco */
  function ordemEspecial(l) {
    for (var i = 0; i < ORDEM_ESPECIAL.length; i++) if (ORDEM_ESPECIAL[i].test(l.funcao)) return i;
    return ORDEM_ESPECIAL.length;
  }

  function abrir(cfg, item) {
    var a = item ? novo(cfg, item) : null;
    if (!a) return;
    /* a linha do alto na altura do item */
    AL().abrir(item, a.el, {
      alinhar: a.el.querySelector('.escala-ao-lado-cabeca'),
      montar: function () { montar(a); },
      ocupado: function () { return a.conferindo; },
      esc: function () { return escMenuHorario(); },
      aoFechar: function (modo) { aoFechar(a, modo); }
    });
  }

  function montar(a) {
    aberto = a;
    tituloDoAlto(a);
    desenhar(a);
  }

  /* ao fechar: o menu do horário fecha junto; o horário que se cruzava volta ao último que valia (fora o 'largar', que
     sai sem guardar, e o 'desistir', em que o dia volta a como estava quando ele abriu) */
  function aoFechar(a, modo) {
    if (FH()) FH().fechar();
    if (aberto === a) aberto = null;
    a.pedido++;
    if (modo === 'largar' || modo === 'desistir') return;
    var pela = a.linhas.filter(function (l) { return sobrepostos(l.periodos); });
    if (pela.length) {
      pela.forEach(function (l) { l.periodos = l.valido.map(copiar); });
      aplicar(a);
    }
  }

  /* o Esc com o menu do horário aberto fecha só ele, desistindo do horário (o foco volta ao horário da função) */
  function escMenuHorario() {
    if (!FH() || !FH().aberto()) return false;
    FH().desistir();
    return true;
  }

  /* a caixa 2 da célula da página Estágios (escalas-celula-editar-acoes.js › ondeFica): o mesmo menu, sem o X dele (a
     caixa tem o dela); quem abre e fecha é a caixa */
  function naCaixa(cfg) {
    var a = novo(cfg, null);
    if (!a) return null;
    a.el.querySelector('.escala-ao-lado-fechar').classList.add('oculto');
    montar(a);
    return { el: a.el, esc: escMenuHorario, pelaMetade: function () { return false; }, fechar: function (modo) { aoFechar(a, modo); } };
  }

  window.RosterWork.escalasPainelFuncoes = { abrir: abrir, naCaixa: naCaixa, nomesDoPosto: nomesDoPosto };
})();
