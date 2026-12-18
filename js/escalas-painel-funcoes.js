/* ============================================================
   ESCALAS — o Mudar o horário e onde fica do menu da linha do Dia (só
   admin; do estagiário, o Editar onde fica)
   O item Mudar o horário e onde fica do menu da linha (o militar numa
   função, o Chefe de Socorro e o Oficial de Área na cadeira deles e o
   Sem função; e toda outra linha de militar de serviço, os blocos só
   para ver, o primeiro do Neste dia; escalas-painel-linha-menu.js)
   abre, no clique, esta caixa ao lado do menu da linha, que fica
   aberto, com a linha do alto na altura do item (no celular, embaixo
   do item, dentro do menu). Só no painel: a grade não edita as
   funções. No alto, o Horário do dia (escalas-painel-funcoes-dia.js):
   o horário do serviço dele no dia, com a pergunta do banco de horas;
   o dia que diminui tira as horas das funções, e a função não aumenta
   o dia. Embaixo, todas as funções que dá para escolher, em grupos, cada uma na linha com horário
   (escalas-painel-quem.js › linhaComHorario: só o quadradinho marca e
   desmarca; o nome com o horário, um botão só, abre o horário), com o
   traço e o título em cada grupo:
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
     só com o nome. Onde ele já está, marcada e com o horário; o clique
     no nome troca o horário pelos campos, na própria linha
     (escalas-painel-funcoes-horario.js); a
     mesma função em dois horários, com alguém no meio, vem duas vezes
     (os pedaços que se encostam, o fixado e o do sistema, numa só).
     As outras, desmarcadas e sem horário: marcada uma delas, o banco
     confere se ele pode (escala_dia_disponiveis, com os pontinhos no
     lugar do horário); se pode, ela fica marcada nas horas em que ele
     está sem função (sem nenhuma, no serviço todo); se não pode, volta
     desmarcada, com o motivo em vermelho embaixo dela. O nome da
     desmarcada também abre os campos, com essas horas, sem marcar; o
     horário escolhido neles marca, com a mesma conferência (os campos
     voltam a abrir depois dela), e o Esc desfaz a marca. A que era dele,
     desmarcada, leva o selo Sai e o aviso do posto que fica abaixo do
     mínimo sem ele; a marcada agora, desmarcada, volta a ser só uma
     escolha. Na ponta de cada uma, o cadeado: fixa, impede ou volta ao
     automático (escalas-painel-funcoes-cadeado.js);
   - no fim, depois do traço, o Efetivo da viatura para onde vão as
     horas que o Condutor deixa e, em vermelho, o Sem função, as horas
     do serviço sem nenhuma função, que acompanham cada mudança.
   Marcar nunca tira ninguém: na função de um lugar já ocupada, os
   dois ficam. Cada mudança entra no rascunho ao vivo
   (escalas-painel-editar.js › aoVivo; o que ela faz,
   escalas-painel-linha-aplicar.js › aplicarFuncoes; o dia vai no mesmo
   passo, depois delas). O abrir e o
   fechar (o clique fora, o X e o Esc, que desistem, o clique de novo
   no item, a mudança como um passo só do desfazer) são os do menu ao lado
   (escalas-painel-ao-lado.js); ao fechar, o horário que se cruzava
   volta ao último que valia.
   O estagiário (a.estagio) tem o mesmo menu, sem o Horário do dia (o
   título do primeiro grupo na linha do alto e o Sem função em cinza),
   com as funções de todos os postos: o que ele marca vale como está (o sistema só confere), e
   vai ao rascunho na chave estagio_onde (escalas-estagio-posto.js ›
   aplicarFuncoes). Cada marcada vai junto, a mais; o cadeado, só na
   marcada, fecha para ele ficar com a vaga (na linha No lugar do
   estágio, fechado e travado). O Condutor da viatura que a CNH dele
   não dirige vem desligado, com a dica (as viaturas lidas ao abrir,
   escala_dia_disponiveis › dirige). Sem o Efetivo do Condutor e sem o
   aviso do mínimo na função em que ele ia junto.
   API: RosterWork.escalasPainelFuncoes.abrir(cfg, item) (cfg = o da
   linha, item = o do menu); o fechar é o do menu ao lado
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
     os grupos), presos (o Chefe de Socorro e o Oficial de Área num posto sem Efetivo: { posto, faixas }), servico (as
     faixas do serviço dele no dia, como a caixa mostra), pedido, conferindo, derivadas (as linhas só para ver do fim da
     lista), naTela(), mudou() e reler(dados) (o cadeado), dia (o Horário do dia, nulo no estagiário), esperandoDia (o
     horário do dia mudou e a prévia ainda não disse onde ele fica), deAntes (as funções dele de quando a caixa abriu, por
     função: [{ m, original }]), aoRascunho() e horaMudou(l) } */
  var aberto = null;

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function A() { return RosterWork.escalasPainelLinhaAplicar; }
  function Q() { return RosterWork.escalasPainelQuem; }
  function FH() { return RosterWork.escalasPainelFuncoesHorario; }
  function AL() { return RosterWork.escalasPainelAoLado; }
  function C() { return RosterWork.escalasPainelFuncoesCadeado; }
  function D() { return RosterWork.escalasPainelFuncoesDia; }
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
      var horas = D().noDia(a, H.menos(deixa, H.uniao(outras)));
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
  /* as horas dele só como Chefe de Socorro ou Oficial de Área na viatura em que o Efetivo é dele em outras horas (a linha do
     Efetivo mostra só as dela) */
  function soNaEspecial(a) {
    var fs = [];
    a.linhas.forEach(function (l) { if (l.papeis && !l.lugar) l.papeis.forEach(function (p) { fs = fs.concat(p.faixas); }); });
    return fs;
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
    var resto = D().noDia(a, ed().horas.menos(horas, ficaNoPosto(a, l)));
    var falta = resto.length ? A().abaixoDoMinimo(l.posto, resto, a.cpf) : null;
    return falta ? L().deixaAbaixoMinimo(l.posto.nome, P().postoFeminino(l.posto), falta.pessoas, falta.minimo) : '';
  }
  /* o efeito do horário novo de uma função dele (o menu do horário): a função de um lugar que fica vazia nas horas que
     ele deixa e o posto que fica abaixo do mínimo (o Condutor da viatura vai para o Efetivo dela: o posto não perde) */
  function efeitoDoHorario(a, l, periodos) {
    var api = ed(), H = api.horas;
    if (!l.m || sobrepostos(periodos) || (a.estagio && !l.vagaAntes)) return '';
    var deixa = D().noDia(a, H.menos(faixas(l.original), faixas(periodos)));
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
    aoRascunho(a);
    C().depois(a);
  }
  /* as funções e, por último, o horário do dia, que corta delas as horas que saíram dele */
  function aoRascunho(a) {
    acertarLugar(a);
    var travado = a.linhas.some(function (l) { return l.marcada && !l.fixa && sobrepostos(l.periodos); });
    var linhas = a.linhas.filter(function (l) { return !l.fixa && (l.m || l.marcada || l.trava); }).map(function (l) {
      return { posto: l.posto, funcao: l.funcao, m: l.m, original: l.original.map(copiar), periodos: l.valido.map(copiar), marcada: l.marcada,
        trava: l.trava || '', livre: C().livre(a, l), papeis: l.papeis || [], lugar: !!l.lugar, automatica: !!l.lugar && !l.mexeu,
        levada: !!l.levada };
    });
    var papel = a.linhas.some(function (l) { return l.fixa && !l.exibida; }), soltos = C().soltos(a), dia = D().resposta(a);
    ed().aoVivo(function () {
      A().aplicarFuncoes(a.cpf, linhas, papel, soltos);
      if (dia.fn) dia.fn();
    }, travado || dia.travado);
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
    return l ? { l: l, peca: ['caixa', 'cadeado'].filter(function (p) { return l.pecas[p].contains(f); })[0] || 'nome' } : null;
  }
  /* a linha que a leitura nova trocou, pela função dela */
  function voltarFoco(a, foco) {
    if (!foco) return;
    var l = a.linhas.indexOf(foco.l) >= 0 || foco.l.fixa ? foco.l
      : a.linhas.filter(function (x) { return !x.fixa && C().chave(x) === C().chave(foco.l); })[0];
    var alvo = l && l.el && l.el.isConnected ? l.pecas[foco.peca] : null;
    if (alvo && !alvo.disabled) alvo.focus();
  }

  /* o horário da função (um ou mais "08h → 20h") */
  function pintarHora(lugar, periodos) {
    lugar.textContent = '';
    periodos.forEach(function (p) { var h = P().hora(p); if (h) lugar.appendChild(h); });
  }

  /* os pontinhos no lugar do horário (a tela continua respondendo) */
  function esperarHora(lugar) {
    var pontos = RosterWork.tpl('carregando-pontos');
    lugar.textContent = '';
    if (pontos) lugar.appendChild(pontos);
  }

  /* uma função: o quadradinho, só com o nome (o posto é o título do grupo) e o horário, e o cadeado. A função especial
     (l.fixa), "Chefe de Socorro", toda travada */
  function montarLinha(a, l) {
    /* o estagiário vê a função pelo nome dela (o Efetivo, não "Estagiário") */
    var texto = !l.fixa ? P().abreviarFuncao(P().rotuloDaFuncao(l.posto, l.funcao, a.estagio ? null : a.cpf))
      : PAPEL.test(l.funcao) ? l.funcao : P().abreviarFuncao(l.funcao);
    l.pecas = Q().linhaComHorario({ texto: texto, cadeado: true, aoMarcar: function (sim) { marcar(a, l, sim); },
      aoAbrir: function () { abrirHorario(a, l); } });
    l.el = l.pecas && l.pecas.el;
    if (!l.el) return null;
    pintarLinha(a, l);
    C().ligar(a, l);
    return l.el;
  }
  /* a marca, o horário (vazio na que ele não tem; os pontinhos enquanto a prévia não diz onde ele ficou) e as dicas de
     agora: a do que o clique no nome faz ou, na travada, o porquê; o selo Sai só na que era dele */
  function pintarLinha(a, l) {
    var semCnh = semCarteira(a, l);
    var dica = semCnh ? (a.dirige ? msg().seletorMotivo.cnh(l.posto.cnh) : '')
      : l.fixa ? (/^cabo de dia$/i.test(l.funcao) ? L().funcoesEspecialCabo : L().funcoesEspecialMaisAntigo)
      : l.esperando ? '' : L().funcoesHorarioDica(l.marcada);
    l.pecas.pintar({ marcado: l.marcada, travado: !!l.fixa || semCnh, parado: l.esperando, dica: dica });
    if (l.esperando) esperarHora(l.pecas.horas); else pintarHora(l.pecas.horas, l.periodos);
    l.el.classList.toggle('escala-funcoes-item--travada', !!l.fixa);
    l.el.classList.toggle('escala-funcoes-item--dele', !!l.m);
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

  /* no estagiário, o título do primeiro grupo na linha do alto, ao lado do X: o das Funções especiais (fixo) ou o nome do
     posto; no militar, ela é do Horário do dia */
  function tituloDoAlto(a) {
    var g = a.grupos[0], cab = a.el.querySelector('.escala-ao-lado-cabeca');
    if (a.dia) return;
    cab.querySelector('.escala-funcoes-titulo-especiais').classList.toggle('oculto', !(g && g.especial));
    cab.querySelector('.escala-funcoes-titulo-posto').textContent = g && !g.especial ? g.titulo : '';
  }

  /* o fim da lista, depois do traço: o Efetivo do Condutor e o Sem função (em vermelho no militar), refeitos a cada mudança
     de horas; com o horário do dia mudado, o Sem função espera a prévia */
  function desenharDerivadas(a) {
    var H = ed().horas, lista = a.el.querySelector('.escala-funcoes-lista');
    a.derivadas.forEach(function (e) { e.remove(); });
    a.derivadas = [];
    efetivoDoCondutor(a).forEach(function (e) {
      var it = montarFixa(lugarCurto(e.posto, P().rotuloDaFuncao(e.posto, 'Efetivo', a.cpf)), e.faixas.map(H.periodo));
      if (it) a.derivadas.push(it);
    });
    var sem = a.esperandoDia ? [] : ed().horas.menos(semFuncao(a), soNaEspecial(a));
    if (sem.length) {
      var it = montarFixa(msg().semFuncaoRotulo, sem.map(H.periodo));
      if (it) { it.classList.add(a.estagio ? 'escala-funcoes-fixa--sem' : 'escala-funcoes-fixa--erro'); a.derivadas.push(it); }
    }
    if (a.derivadas.length && a.grupos.length) {
      var t = traco('');
      if (t) a.derivadas.unshift(t);
    }
    a.derivadas.forEach(function (e) { lista.appendChild(e); });
    pintarAvisos(a);
    C().pintar(a);
  }

  /* a lista inteira (a marca de uma função mudou); o horário aberto fecha */
  function desenhar(a, focoAntes) {
    if (FH()) FH().fechar();
    var foco = focoAntes || focoNaLista(a);
    var lista = a.el.querySelector('.escala-funcoes-lista');
    lista.textContent = '';
    a.derivadas = [];
    a.grupos.forEach(function (g, i) {
      var t = i || a.dia ? traco(g.especial ? msg().blocoEspeciais : g.titulo) : null;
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
    if (sim && !l.m) { conferir(a, l, horasNovas(a, l)); return; }
    marcarJa(a, l, sim);
    aplicar(a);
    desenhar(a);
  }
  /* a marca da função, sem conferir (a que era dele ou a que sai) */
  function marcarJa(a, l, sim) {
    l.marcada = sim;
    /* o estagiário: a que era dele volta como estava (com a vaga ou junto) */
    if (a.estagio) l.vaga = sim && !!l.vagaAntes;
    C().mexeu(a, l);
    l.mexeu = !!l.m;
    l.levada = false;
    if (sim) l.trava = 'fixar';
    if (!sim && !l.m) { l.periodos = []; l.valido = []; }
  }

  /* a vaga no formato da leitura de quem pode entrar (escala_dia_disponiveis): ninguém sai */
  function vagaDe(posto, funcao, periodos) {
    return { viatura_id: posto.tipo === 'viatura' ? posto.id : null, instalacao_id: posto.tipo === 'instalacao' ? posto.id : null,
      funcao: funcao, periodos: periodos.map(copiar), cpf: null };
  }

  /* a função que não era dele, marcada: o banco confere se ele pode, nas horas pedidas (as em que ele está sem função ou
     as escolhidas nos campos), com os pontinhos no lugar do horário; se pode, ela fica marcada (a marcada pelos campos,
     com eles abertos de novo; antes = as linhas de quando eles abriram); se não, volta desmarcada, com o motivo embaixo */
  function conferir(a, l, periodos, antes) {
    var api = ed(), meu = ++a.pedido;
    var lugar = l.pecas && l.pecas.horas;
    var unidadeNome = (((api.dados() || {}).picker || []).filter(function (u) { return u.editando; })[0] || {}).unidade_nome || '';
    a.conferindo = true;
    if (lugar) { l.pecas.marcar(true); RosterWork.iniciarCarregando(lugar); }
    var vaga = vagaDe(l.posto, l.funcao, periodos), foco = antes ? { l: l, peca: 'nome' } : null;
    RosterWork.escalasDados.disponiveis(api.unidadeId(), api.iso(), api.unidadeId(), vaga).then(function (resp) {
      if (lugar) RosterWork.pararCarregando(lugar);
      a.conferindo = false;
      if (aberto !== a || meu !== a.pedido) return;
      if (!resp) {
        RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.falha.frase(msg().falhaCarregar) });
        desenhar(a, foco);
        return;
      }
      /* quem está aqui no dia, como o painel mostra (quem o rascunho pôs no dia também) */
      var item = Q().itensDaVaga(Q().comoNaTela(resp, vaga), null, unidadeNome, { soDoDia: true }).filter(function (i) { return i.cpf === a.cpf; })[0];
      if (!item || item.inativo || !item.c) {
        l.naoPode = L().naoPodeFuncao(a.nome, (item && item.info) || '');
        desenhar(a, foco);
        return;
      }
      l.marcada = true;
      l.vaga = false;
      C().mexeu(a, l);
      l.mexeu = true;
      l.periodos = periodos;
      l.valido = periodos.map(copiar);
      aplicar(a);
      desenhar(a, foco);
      if (antes) abrirHorario(a, l, antes);
    });
  }

  /* o horário de uma função: os campos na própria linha (escalas-painel-funcoes-horario.js). Na desmarcada, com as horas
     com que ela entraria, sem marcar; o primeiro horário escolhido marca (antes = as linhas de quando os campos abriram, do
     que volta a abrir depois de conferir) */
  function abrirHorario(a, l, antes) {
    var F = FH(), botao = l.pecas && l.pecas.nome;
    if (!F || !botao || aberto !== a) return;
    if (F.abertoEm(botao)) { F.fecharGuardando(); return; }
    var api = ed(), H = api.horas;
    var foto = antes || (l.marcada ? null : guardar(a));
    F.abrir({
      botao: botao, horas: l.pecas.horas, linha: l.el,
      titulo: api.funcaoNoPosto(l.funcao, l.posto, a.cpf, true),
      periodos: l.periodos.length ? l.periodos : horasNovas(a, l),
      servico: a.servico,
      opcoes: H.opcoesHoras(a.servico.map(H.periodo)),
      escolhido: !!antes,
      efeito: function (periodos) { return efeitoDoHorario(a, l, periodos); },
      aoMudar: function (periodos) {
        if (aberto !== a) return;
        if (!l.marcada) { escolherHorario(a, l, periodos, foto); return; }
        porHorario(a, l, periodos);
      },
      aoDesistir: foto ? function () { voltar(a, foto, l); } : null
    });
  }
  /* o horário novo da função marcada; no militar, só as horas que são do dia dele */
  function porHorario(a, l, periodos) {
    if (a.dia && !sobrepostos(periodos)) periodos = horasDoDia(a, periodos);
    l.periodos = periodos.map(copiar);
    if (!sobrepostos(periodos)) l.valido = periodos.map(copiar);
    if (l.lugar) l.mexeu = !l.m || l.trava === 'fixar' || mudouHora(l);
    C().mexeu(a, l, true);
    aplicar(a);
    a.linhas.forEach(function (x) { if (x.pecas) pintarLinha(a, x); });
    desenharDerivadas(a);
  }
  /* o primeiro horário escolhido na desmarcada a marca: a que era dele, na hora; a que não era, o banco confere antes, com
     os campos fechados (o que se cruza não marca) */
  function escolherHorario(a, l, periodos, foto) {
    if (sobrepostos(periodos)) return;
    l.naoPode = '';
    if (!l.m) { FH().fechar(); conferir(a, l, a.dia ? horasDoDia(a, periodos) : periodos, foto); return; }
    marcarJa(a, l, true);
    porHorario(a, l, periodos);
  }

  function horasDoDia(a, periodos) {
    var fica = D().noDia(a, faixas(periodos)).map(ed().horas.periodo);
    return fica.length ? fica : periodos;
  }

  /* o que muda numa função, para o Esc do horário que a marcou voltar a como estava quando os campos abriram */
  var ESTADO = ['m', 'original', 'marcada', 'periodos', 'valido', 'trava', 'mexeu', 'levada', 'vaga', 'esperando', 'naoPode'];
  function guardar(a) {
    return { livres: Object.assign({}, a.livres), linhas: a.linhas.map(function (l) {
      var x = {};
      ESTADO.forEach(function (k) { x[k] = l[k]; });
      return x;
    }) };
  }
  function voltar(a, foto, l) {
    a.livres = foto.livres;
    a.linhas.forEach(function (x, i) { Object.assign(x, foto.linhas[i]); });
    aplicar(a);
    desenhar(a, { l: l, peca: 'nome' });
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
      reler: function (dados) { reler(a, dados); },
      dia: null, esperandoDia: false, deAntes: {}, aoRascunho: function () { aoRascunho(a); }, horaMudou: mudouHora };
    C().comecar(a);
    usarGrupos(a, gruposDe(a, dados));
    if (a.estagio) { marcarVagas(a); lerDirige(a); return a; }
    a.linhas.forEach(function (l) {
      if (l.fixa || l.lugar || !l.m) return;
      var k = C().chave(l);
      (a.deAntes[k] = a.deAntes[k] || []).push({ m: l.m, original: l.original.map(copiar) });
    });
    D().criar(a);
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

  /* o cadeado aberto ou o horário do dia refez o dia: o menu com as funções da leitura nova, e as que o administrador mexeu como ele deixou.
     Sem ela (a leitura falhou), ou com o horário de uma função aberto ou o banco conferindo, só os pontinhos saem (a
     próxima mudança lê de novo) */
  function reler(a, dados) {
    var esperava = a.esperandoDia;
    a.esperandoDia = false;
    if (a.conferindo || (FH() && FH().aberto())) {
      a.linhas.forEach(function (l) {
        var horas = l.pecas && l.pecas.horas;
        if (horas && horas.querySelector('.carregando-pontos') && !horas.classList.contains('carregando-travado')) pintarLinha(a, l);
      });
      if (esperava) desenharDerivadas(a);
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
      esc: function () { return D().esc(a) || escMenuHorario(); },
      aoFechar: function (modo) { aoFechar(a, modo); }
    });
  }

  function montar(a) {
    aberto = a;
    tituloDoAlto(a);
    desenhar(a);
  }

  /* ao fechar: o horário aberto fecha junto; o que se cruzava volta ao último que valia (fora o 'largar', que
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

  /* o Esc com o horário aberto fecha só ele, desistindo do horário (o foco volta ao nome da função) */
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
