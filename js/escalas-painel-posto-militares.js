/* ============================================================
   ESCALAS — o Editar os militares do painel do dia (só admin)
   Quem fica em cada função de um posto, numa caixa só, ao lado do item
   do menu do nome do posto (todas as funções dele) ou do nome da função
   (só ela): a caixa 2 da célula da grade, pelo escalas-painel-ao-lado.js
   (o clique fora guarda; o X e o Esc desistem). Uma lista de quem está
   no dia (geral-lista-dia) por função, uma embaixo da outra:
   - o campo Adicionar (geral-combo-militar), lido no primeiro clique
     nele: quem saiu na caixa, quem está de serviço, os de folga, os de
     serviço em outra unidade e quem não pode (escalas-painel-quem.js ›
     itensCobrir). Quem entra fica junto com quem já está (ninguém sai),
     no lugar vermelho sem ninguém, se a função tem um; as perguntas
     dele são as do cartão da linha (escalas-painel-linha.js › criar),
     embaixo do nome, e no Estagiário as do estagiário;
   - o horário abre o cartão embaixo do nome: o de quem está, só o
     Horário; o de quem entra, com as perguntas dele;
   - a lixeira tira só daquela função.
   Cada mudança volta o rascunho a como estava ao abrir e põe nele tudo o
   que foi feito na caixa (um passo só do Desfazer), e a prévia do dia
   mostra nela quem o sistema mudou. Com pergunta pela metade, o clique
   fora não fecha, e ela fica marcada.
   API: RosterWork.escalasPainelPostoMilitares.abrir({ posto, funcoes (os
   nomes da tela), item, depois (fora de um menu: a caixa entra depois
   dele) })
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var conta = 0;   // o id do campo de cada função

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function A() { return RosterWork.escalasPainelLinhaAplicar; }
  function E() { return RosterWork.escalasPainelLinhaEstagiario; }
  function Q() { return RosterWork.escalasPainelQuem; }
  function C() { return RosterWork.escalasPainelLinha; }
  function msg() { return RosterWork.mensagens.escala; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function diaTodo() { return [{ hi: '08:00', hf: '08:00' }]; }
  function juntar(periodos) { var H = ed().horas; return H.uniao(periodos.map(H.faixa)).map(H.periodo); }

  /* ---------- quem está em cada função ---------- */

  /* as entradas da função g no posto da caixa, numa leitura do dia */
  function entradas(cx, g, dados) {
    var viatura = cx.posto.tipo === 'viatura';
    var po = ed().acharPosto(viatura ? cx.posto.id : null, viatura ? null : cx.posto.id, dados);
    return ((po && po.funcoes) || []).filter(function (f) { return f.nome === g.funcao; });
  }
  /* quem está nela, um por pessoa, com as horas juntas (no Efetivo, o estagiário é do grupo dele) */
  function pessoas(cx, g, dados) {
    var porCpf = {}, lista = [];
    entradas(cx, g, dados).forEach(function (f) {
      (f.militares || []).forEach(function (m) {
        if (g.funcao === 'Efetivo' && !!m.estagio !== g.estagiario) return;
        var p = porCpf[m.cpf], horas = (m.periodos || []).length ? m.periodos : diaTodo();
        if (!p) { p = porCpf[m.cpf] = Object.assign({}, m, { periodos: [] }); lista.push(p); }
        p.periodos = juntar(p.periodos.concat(horas));
        p.fixado = !!p.fixado && !!m.fixado;
      });
    });
    return lista;
  }
  function achar(lista, cpf) { return lista.filter(function (x) { return x.cpf === cpf; })[0] || null; }
  /* o dia como vai ficar (a última prévia); antes dela, o do painel */
  function vista(cx) { return cx.vista || ed().dados(); }
  /* as horas em que a função tem um lugar vermelho sem ninguém (quem entra fica nelas); sem ele, o dia todo */
  function horasDaVaga(cx, g) {
    var horas = [];
    if (!g.estagiario) entradas(cx, g, vista(cx)).forEach(function (f) {
      if (f.vazio && f.vazio_motivo !== 'aberta') horas = horas.concat(f.vazio_periodos || diaTodo());
      horas = horas.concat(f.vao || []);
    });
    return horas.length ? juntar(horas) : diaTodo();
  }

  /* as linhas da lista: quem está (com o que foi mexido na caixa) e quem entra por ela. Novo = quem não está na função no
     dia gravado, também quem o sistema pôs */
  function linhas(cx, g) {
    var gravadas = pessoas(cx, g, ed().gravado()), ja = {}, r = [];
    function por(p, horas, op) {
      ja[p.cpf] = true;
      r.push(Object.assign({ chave: p.cpf, grad: p.grad, nome: p.nome, novo: !achar(gravadas, p.cpf), horas: horas }, op));
    }
    /* a lixeira do estagiário: só de quem o administrador pôs na viatura (o que o rodízio pôs de volta fica sem ela) */
    function op(cpf) { return { semTirar: g.estagiario && (!g.tiraveis[cpf] || !!(g.mexidos[cpf] || {}).sai) }; }
    g.entram.forEach(function (e) { ja[e.cpf] = true; });
    pessoas(cx, g, vista(cx)).forEach(function (p) {
      var x = g.mexidos[p.cpf];
      /* o estagiário que o rodízio pôs de volta aparece */
      if (ja[p.cpf] || (x && x.sai && !(g.estagiario && cx.emDia))) return;
      por(p, x && mudouHora(x) ? x.cartao.periodos() : p.periodos, op(p.cpf));
    });
    Object.keys(g.mexidos).forEach(function (cpf) {
      var x = g.mexidos[cpf];
      if (!ja[cpf] && mudouHora(x)) por(x.m, x.cartao.periodos(), op(cpf));
    });
    g.entram.forEach(function (e) { por(e, e.cartao.periodos(), { novo: true, horarioFixo: !perguntas(e).length }); });
    return r;
  }
  /* o horário dele mudou na caixa (ou ficou pela metade)? */
  function mudouHora(x) {
    var r = x.cartao ? x.cartao.resposta() : null;
    return !!r && (!!r.fn || r.travado);
  }
  /* as perguntas à vista no cartão de quem entra (o Horário também é uma) */
  function perguntas(e) { return [].slice.call(e.cartao.el.querySelectorAll('.subtela-pergunta:not(.oculto)')); }

  /* ---------- o campo Adicionar ---------- */

  /* de onde vêm os nomes: os estagiários da viatura ou quem cobre a vaga */
  function fonte(g) { return g.estagiario ? E() : RosterWork.escalasPainelLinhaCobrir; }
  function linhaDe(cx, g) {
    return { tipo: 'vaga', posto: cx.posto, funcao: g.tela, militar: null, aberta: true, estagiario: g.estagiario };
  }

  /* o clique no campo: os nomes já lidos (para as horas da vaga de agora), de novo; senão, a leitura, com as faixas na
     lista */
  function preparar(cx, g) {
    if (!cx.aberta || g.dropdown.classList.contains('dropdown--aberto')) return;
    var horas = horasDaVaga(cx, g), chave = JSON.stringify(horas);
    if (g.lendo === chave) return;
    if (g.lidos && g.lidos.chave === chave) { encher(cx, g); return; }
    ler(cx, g, horas, chave);
  }
  function ler(cx, g, horas, chave) {
    var forma = RosterWork.tpl('tpl-caixa-flutuante-forma'), desde = performance.now();
    g.lendo = chave;
    g.lidos = null;
    g.combo.esvaziar();
    if (forma) g.menu.appendChild(forma);
    fonte(g).ler(linhaDe(cx, g), horas).then(function (resp) {
      setTimeout(function () {
        if (!cx.aberta || g.lendo !== chave) return;
        g.lendo = '';
        var aberto = g.dropdown.classList.contains('dropdown--aberto');
        /* a lista aberta com as faixas fecha e abre de novo, para se acertar ao tamanho dela */
        if (aberto) RosterWork.fecharDropdowns(g.dropdown.parentNode);
        if (!resp) {
          g.combo.esvaziar();
          RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.falha.frase(msg().falhaCarregar) });
          return;
        }
        g.lidos = { chave: chave, horas: horas, resp: resp };
        var inp = g.dropdown.querySelector('input'), digitado = inp.value;
        encher(cx, g);
        if (!aberto) return;
        g.combo.abrir();
        /* o que já estava digitado continua filtrando */
        if (digitado) { inp.value = digitado; inp.dispatchEvent(new Event('input')); }
      }, Math.max(RosterWork.etapas.faltaCaixa(desde), 0));
    });
  }
  function encher(cx, g) { g.combo.preencher(nomes(cx, g)); }

  /* os nomes: quem saiu na caixa, que volta como estava, e os que podem entrar; fora quem já está na função e quem entra de
     folga ou de outra unidade por outra função da caixa */
  function nomes(cx, g) {
    var uid = String(ed().unidadeId()), fora = {};
    var saem = Object.keys(g.mexidos).filter(function (cpf) { return g.mexidos[cpf].sai; });
    linhas(cx, g).forEach(function (x) { fora[x.chave] = true; });
    cx.grupos.forEach(function (o) {
      o.entram.forEach(function (e) { if (o !== g && e.item.situacao !== 'dia') fora[e.cpf] = true; });
    });
    var voltam = saem.filter(function (cpf) { return !fora[cpf]; }).map(function (cpf) {
      var m = g.mexidos[cpf].m;
      fora[cpf] = true;
      return { cpf: cpf, grad: m.grad, nome: m.nome };
    });
    g.podem = fonte(g).lista(linhaDe(cx, g), g.lidos.horas, g.lidos.resp, cx.vista);
    var itens = Q().itensCobrir(g.podem, uid, uid, cx.unidadeNome, { todas: g.estagiario, separar: !g.estagiario, dados: cx.vista });
    return voltam.concat(itens.filter(function (x) { return x.titulo || !fora[x.cpf]; }));
  }

  /* ---------- as mudanças ---------- */

  /* quem entra, com o cartão dele; com pergunta além do Horário (ou sem estar de serviço neste dia), ele abre embaixo do nome */
  function entrar(cx, g, item) {
    var x = g.mexidos[item.cpf];
    if (x && x.sai) { delete g.mexidos[item.cpf]; mudou(cx); return; }
    var e = { cpf: item.cpf, grad: item.grad, nome: item.nome, item: item, marcadas: [], nota: null };
    function vale() { return cx.aberta && g.entram.indexOf(e) >= 0; }
    e.cartao = C().criar(Object.assign(linhaDe(cx, g), { modo: 'quem', periodos: g.lidos.horas.map(copiar) }), {
      escolhido: { item: item, lista: g.podem },
      naTela: vale,
      deixou: function (f) { return deixou(cx, item.cpf, f); },
      aoMudar: function () { if (vale() && e.pronto) mudou(cx); },
      sair: function () { irParaExtra(cx, g, e); }
    });
    if (!e.cartao) return;
    g.entram.push(e);
    e.cartao.montar();
    e.pronto = true;
    mudou(cx);
    if (item.situacao !== 'dia' || perguntas(e).length > 1) g.lista.abrir(e.cpf);
  }
  /* o lugar que ele deixou na própria caixa (a lixeira) */
  function deixou(cx, cpf, f) {
    if ((cx.posto.tipo === 'viatura' ? f.viatura_id : f.instalacao_id) !== cx.posto.id) return false;
    return cx.grupos.some(function (g) { return g.funcao === f.funcao && !!g.mexidos[cpf] && !!g.mexidos[cpf].sai; });
  }
  /* de folga, entra pela Extrajornada (pediu o dia): ele sai da caixa, ela fecha, e o Adicionar extrajornada do Editar
     abre ao lado do menu */
  function irParaExtra(cx, g, e) {
    g.entram.splice(g.entram.indexOf(e), 1);
    mudou(cx);
    RosterWork.escalasPainelAoLado.fechar();
    RosterWork.escalasPainelEditar.sub.adicionarExtra();
  }

  /* a lixeira */
  function tirar(cx, g, cpf) {
    var e = achar(g.entram, cpf);
    if (e) g.entram.splice(g.entram.indexOf(e), 1);
    else g.mexidos[cpf] = { sai: true, m: achar(pessoas(cx, g, vista(cx)), cpf) || g.mexidos[cpf].m };
    mudou(cx);
  }

  /* o clique no horário: o cartão dele embaixo do nome (um aberto por vez na caixa) */
  function horario(cx, g, cpf, lugar) {
    cx.grupos.forEach(function (o) { if (o !== g) o.lista.fechar(); });
    var x = achar(g.entram, cpf) || cartaoDeQuemEsta(cx, g, cpf);
    if (!x) return;
    lugar.appendChild(x.cartao.el);
    x.cartao.desenhar();
  }
  function cartaoDeQuemEsta(cx, g, cpf) {
    var x = g.mexidos[cpf], m = achar(pessoas(cx, g, vista(cx)), cpf);
    if (x && mudouHora(x)) return x;
    if (!m) return null;
    x = { m: m, marcadas: [], nota: null };
    x.cartao = C().criar({ modo: 'horario', tipo: 'funcao', posto: cx.posto, funcao: g.funcao, militar: m, periodos: m.periodos },
      { aoMudar: function () { if (cx.aberta && g.mexidos[cpf] === x) mudou(cx); } });
    if (!x.cartao) return null;
    x.cartao.montar();
    g.mexidos[cpf] = x;
    return x;
  }

  function cadaMexido(cx, fn) {
    cx.grupos.forEach(function (g) { Object.keys(g.mexidos).forEach(function (cpf) { fn(g, g.mexidos[cpf], cpf); }); });
  }
  function cadaEntrada(cx, fn) { cx.grupos.forEach(function (g) { g.entram.slice().forEach(function (e) { fn(g, e); }); }); }

  /* cada mudança: o rascunho, as listas, os campos e a prévia */
  function mudou(cx) {
    cadaEntrada(cx, function (g, e) { e.cartao.desenhar(); C().limparFalta(e); });
    cadaMexido(cx, function (g, x) { if (x.cartao) C().limparFalta(x); });
    aplicar(cx);
    refazer(cx);
    cx.grupos.forEach(function (g) { if (g.lidos) encher(cx, g); });
    verComoFica(cx);
  }
  function refazer(cx) { cx.grupos.forEach(function (g) { g.lista.refazer(); }); }

  /* o rascunho volta a como estava ao abrir e recebe tudo o que foi feito na caixa: quem sai, os horários e quem entra */
  function aplicar(cx) {
    var fns = [], travado = false;
    cadaMexido(cx, function (g, x, cpf) {
      if (x.sai) { fns.push(function () { tirarDaFuncao(cx, g, x.m); }); return; }
      var r = x.cartao.resposta();
      if (r.travado) travado = true;
      if (r.fn) fns.push(g.estagiario ? r.fn : function () { naFuncao(cx, g, x.m, x.cartao.periodos()); });
    });
    cadaEntrada(cx, function (g, e) {
      var r = e.cartao.resposta();
      if (r.travado) travado = true;
      if (!r.fn) return;
      fns.push(function () {
        if (!g.estagiario) A().voltar(e.cpf, { posto: cx.posto, funcao: g.funcao, periodos: e.cartao.periodos() });
        r.fn();
      });
    });
    ed().aoVivo(fns.length ? function () { fns.forEach(function (fn) { fn(); }); } : null, travado);
  }
  /* quem está na função sai dela, ou muda de horário (periodos), pelo mesmo código do Editar onde fica. Quem só a prévia
     tem nela perde antes o que o administrador fez com ele ali */
  function naFuncao(cx, g, m, periodos) {
    var noPainel = !!achar(pessoas(cx, g, ed().dados()), m.cpf), lugar = { posto: cx.posto, funcao: g.funcao };
    A().aplicarFuncoes(m.cpf, [Object.assign({ m: m, original: m.periodos, periodos: periodos || [], marcada: !!periodos }, lugar)],
      false, noPainel ? [] : [lugar]);
  }
  function tirarDaFuncao(cx, g, m) {
    if (g.estagiario) E().tirar(cx.posto, m.cpf);
    else naFuncao(cx, g, m, null);
  }

  /* a prévia do dia (o mesmo ensaio da grade, uma vez só; sem mudança, o dia gravado): a caixa mostra quem o sistema mudou.
     Só vale a última pedida */
  function verComoFica(cx) {
    var marca = JSON.stringify(ed().rascunho());
    if (marca === cx.marca) return;
    cx.marca = marca;
    cx.emDia = false;
    var meu = ++cx.leitura;
    Promise.resolve(RosterWork.escalasDados.lerPrevia('ler_distribuicao_dia', {}) || ed().gravado()).then(function (dados) {
      if (!cx.aberta || meu !== cx.leitura || !dados || !dados.postos || dados.erro_simulacao) return;
      cx.vista = dados;
      cx.emDia = true;
      refazer(cx);
    });
  }

  /* ---------- fechar ---------- */

  /* a primeira pergunta pela metade: { g, cpf, x, pergunta }, ou null */
  function faltando(cx) {
    var r = null;
    function ver(g, x, cpf) {
      var pergunta = !r && x.cartao ? x.cartao.falta() : null;
      if (pergunta) r = { g: g, cpf: cpf, x: x, pergunta: pergunta };
    }
    cadaMexido(cx, ver);
    cadaEntrada(cx, function (g, e) { ver(g, e, e.cpf); });
    return r;
  }
  /* o clique fora com a resposta pela metade: ela abre embaixo do nome e fica marcada (o Cancelar do rodapé fecha) */
  function podeFechar(cx, alvo) {
    if (!cx.aberta || (alvo && alvo.closest && alvo.closest('.escala-painel-cancelar'))) return true;
    var f = faltando(cx);
    if (!f) return true;
    if (f.g.lista.aberta() !== f.cpf) f.g.lista.abrir(f.cpf);
    C().marcarFalta(f.x, f.pergunta);
    f.pergunta.scrollIntoView({ block: 'nearest' });
    return false;
  }
  /* a caixa fecha guardando (o rascunho é do escalas-painel-ao-lado.js): o que ficou pela metade sai */
  function aoFechar(cx, modo) {
    if (modo !== 'largar' && modo !== 'desistir') {
      for (var f = faltando(cx), tinha = !!f; f; f = faltando(cx)) {
        var i = f.g.entram.indexOf(f.x);
        if (i >= 0) f.g.entram.splice(i, 1); else delete f.g.mexidos[f.cpf];
      }
      if (tinha) aplicar(cx);
    }
    cx.aberta = false;
  }

  /* ---------- abrir ---------- */

  /* uma função: o campo Adicionar e quem está nela */
  function novoGrupo(cx, nome) {
    var estagiario = nome === msg().rotuloEstagiario;
    /* tela = o nome à vista; funcao = o guardado (o estagiário fica no Efetivo); mexidos = o que a caixa mudou em quem está,
       pelo CPF ({ sai, m } ou { cartao, m }: o horário); entram = quem entra por ela; tiraveis = os estagiários com a lixeira;
       lidos = a resposta do banco para o campo (podem = ela como a tela mostra o dia); lendo = a leitura em curso */
    var g = { tela: nome, funcao: estagiario ? 'Efetivo' : nome, estagiario: estagiario, mexidos: {}, entram: [], tiraveis: {},
      lidos: null, podem: [], lendo: '' };
    var campo = RosterWork.tpl('tpl-escala-celula-campo'), inp = campo && campo.querySelector('input');
    if (!inp) return null;
    if (estagiario) pessoas(cx, g, ed().dados()).forEach(function (p) { g.tiraveis[p.cpf] = E().podeTirar(cx.posto, p.cpf); });
    g.dropdown = campo;
    g.menu = campo.querySelector('.dropdown-menu');
    inp.id = 'escala-posto-militares-campo-' + (++conta);
    inp.setAttribute('aria-label', msg().postoMilitares.adicionar(nome));
    /* antes do campo (o clique na seta e o Tab também contam): a lista se prepara e depois abre */
    campo.addEventListener('mousedown', function (ev) { if (!g.menu.contains(ev.target)) preparar(cx, g); });
    inp.addEventListener('focus', function () { preparar(cx, g); });
    g.combo = RosterWork.comboMilitar.criar(inp, g.menu, {
      atual: function () { return null; },
      aoEscolher: function (item) { entrar(cx, g, item); },
      textos: { semNinguem: msg().linha.ninguemPode, filtroVazio: msg().ninguemEncontrado, vazio: msg().postoMilitares.adicionar(nome) }
    });
    g.combo.mostrarAtual();
    g.lista = RosterWork.listaDia.criar({ titulo: nome, campo: campo, linhas: function () { return linhas(cx, g); },
      aoRemover: function (cpf) { tirar(cx, g, cpf); }, aoHorario: function (cpf, lugar) { horario(cx, g, cpf, lugar); } });
    return g.lista ? g : null;
  }

  function abrir(cfg) {
    var AL = RosterWork.escalasPainelAoLado, api = ed();
    if (!AL || !cfg.item || !cfg.posto) return;
    if (AL.abertoEm(cfg.item)) { AL.fechar(); return; }
    AL.trocar();
    var el = api.dados() && RosterWork.tpl('tpl-escala-posto-militares');
    if (!el) return;
    /* vista = a última prévia do dia (emDia: já a do rascunho de agora); leitura e marca = o pedido dela */
    var cx = { posto: cfg.posto, grupos: [], aberta: true, vista: null, emDia: true, leitura: 0, marca: '',
      unidadeNome: ((api.dados().picker || []).filter(function (u) { return u.editando; })[0] || {}).unidade_nome || '' };
    cfg.funcoes.forEach(function (nome) {
      var g = novoGrupo(cx, nome);
      if (!g) return;
      /* o título da primeira vai para a linha do alto da caixa */
      if (cx.grupos.length) g.lista.el.querySelector('.lista-dia-titulo').classList.remove('caixa-flutuante-cabecalho');
      cx.grupos.push(g);
      el.appendChild(g.lista.el);
    });
    var caixa = cx.grupos.length ? RosterWork.caixaFlutuante.solta(el) : null;
    if (!caixa) return;
    AL.abrir(cfg.item, caixa, {
      depois: cfg.depois || null,
      alinhar: caixa.querySelector('.lista-dia-titulo'),
      montar: function () {
        if (!api.emDia()) verComoFica(cx); else cx.marca = JSON.stringify(api.rascunho());
        /* uma função só: os nomes dela já começam a ser lidos */
        if (cx.grupos.length === 1) preparar(cx, cx.grupos[0]);
      },
      podeFechar: function (alvo) { return podeFechar(cx, alvo); },
      aoFechar: function (modo) { aoFechar(cx, modo); }
    });
  }

  window.RosterWork.escalasPainelPostoMilitares = { abrir: abrir };
})();
