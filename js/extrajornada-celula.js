/* ============================================================
   EXTRAJORNADA — a edição rápida da extra na célula do calendário, na
   caixa flutuante (o mesmo jeito da célula da Escala; componente
   geral-caixa-flutuante). Vale nas duas telas: no Calendário e na
   Agenda da Distribuição e dos Ajustes da Extrajornada (aqui), na
   lista dos voluntários deles (extrajornada-lista.js), na grade da
   Escala (escalas-celula-extra.js) e no painel do dia das duas
   (extrajornada-dia-linha.js), que registram as telas delas.
   O nome abre a caixa dele (no alto, o nome e as cotas do mês): Mudar
   o horário (na caixa 2, o dia e o pelotão no alto, a lista de
   horários, extrajornada-horarios.js, e a nota de quem passou da cota;
   no calendário da Extrajornada, embaixo, os outros dias dele,
   extrajornada-dia-outros.js; o X e o Esc desistem do que mudou nela),
   Pôr outro no lugar dele (o escolhido fica com o
   horário), Mudar de unidade (na Escala, Mudar a extrajornada de
   unidade: na caixa 2, Para qual unidade, os outros pelotões da
   companhia; a escolha leva a extra para lá na hora, com o mesmo
   horário), Remover deste dia (na hora, com o Desfazer: quem entrou
   no rascunho some, quem estava salvo fica em cinza até o Salvar, e
   os dois já ficam livres para outro lugar), na Escala o
   Abrir na Extrajornada, e Abrir o painel do dia. Na Extrajornada, o
   pelotão abre Adicionar neste dia (o campo de militar com os grupos
   do painel; escolhido, ele entra no bloco e a caixa passa para ele,
   com a lista de horários sem nenhum marcado) e Abrir o painel do dia;
   o militar em foco abre já com a lista. Tudo vai ao rascunho (RosterWork.extrajornadaGrade) e
   só o Salvar grava. O dia que não muda (a Distribuição lançada e o de
   mais de 7 dias atrás) abre a caixa com o aviso, e o painel só abre
   por ela; com o painel aberto ou o pedido aberto, o pelotão abre o
   painel. Não cria HTML nem escreve estilo. RosterWork.extrajornadaCelula.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};
  var TOPO_PELOTAO = 8;   // a caixa do pelotão abre com o topo 8px abaixo do topo dele

  /* a caixa aberta: { tela, tipo: 'nome' | 'pelotao' | 'horario' (a lista de horários na caixa 1, sem menu: quem não tem
     extra no dia, no painel do dia), uid, k, cpf, nome (o posto e o nome), foco (o militar em foco), pode (false: só os itens
     de abrir), caixa (null: o escolhido no Adicionar, à espera da peça), menu, acao ('horario', 'outro', 'unidade' ou
     'adicionar': a caixa 2), botao, horario (a caixa 2 do horário: { el, refazer }), passo (os passos do Desfazer quando
     ela abriu: o X e o Esc voltam a eles) } */
  var a = null;
  var conta = 0;   // nome único para as bolinhas de cada Para qual unidade
  var procurando = false;   // a peça nova é procurada no próximo quadro
  var depoisDeRedesenhar = [];   // quem também desenha o horário da extra numa caixa (a Escala: o Adicionar extra)

  function msg() { return RW.mensagens.extrajornada.org; }
  function L() { return RW.mensagens.escala.linha; }
  function u() { return RW.extrajornadaUtil; }
  function G() { return RW.extrajornadaGrade; }
  function dia() { return RW.extrajornadaDia; }
  function porDia() { return RW.extrajornadaPorDia; }
  function diaMes(k) { return k.slice(8, 10) + '/' + k.slice(5, 7); }
  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }
  /* o texto à vista do item (o título da folha do celular) */
  function textoDo(botao) {
    var s = [].filter.call(botao.querySelectorAll('span'), function (x) { return !x.classList.contains('oculto'); })[0];
    return s ? s.textContent.trim() : '';
  }

  /* pela célula: tirar e mudar o horário; pôr, só sem o pedido aberto */
  function editavel(k) { return !G().soLeitura() && !G().antigo(k); }
  function podePor(k) { return editavel(k) && !G().travado(); }

  /* o clique e o Enter (ou o espaço) num nome ou numa bolinha */
  function ligarClique(el, fazer) {
    el.classList.add('extrajornada-escolhivel');
    el.setAttribute('role', 'button');
    el.setAttribute('tabindex', '0');
    el.addEventListener('click', fazer);
    el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fazer(); } });
  }

  /* ---------- as telas: onde está a peça de cada militar e o que os itens de abrir fazem ---------- */

  /* o bloco do pelotão no dia da Extrajornada e a peça do militar nele (a vaga, ou a bolinha do militar em foco) */
  function blocoDe(uid, k) { return document.querySelector('#p3-cal [data-uid="' + uid + '"][data-dia="' + k + '"]'); }
  function pecaDe(bloco, cpf) {
    return bloco ? bloco.querySelector('.extrajornada-vaga[data-cpf="' + cpf + '"], .extrajornada-foco-ponto[data-cpf="' + cpf + '"]') : null;
  }

  /* cada tela: { peca(uid, k, cpf), junto(uid, k) (o pelotão do nome), painel(uid, k), extrajornada(uid, k) (só na
     Escala), textos (a tela de quem vêm os textos dos itens; sem ele, os dela), topo (a caixa abre com o topo a essa
     distância do topo da peça; sem ele, com o primeiro item na altura do nome), semPainel(uid, k) (sem o Abrir o painel
     do dia) } */
  var TELAS = {
    extrajornada: {
      peca: function (uid, k, cpf) { return pecaDe(blocoDe(uid, k), cpf); },
      junto: function (uid, k) { var b = blocoDe(uid, k); return b ? [b] : []; },
      painel: function (uid, k) { dia().abrir(uid, k); }
    }
  };
  function T(c) { return TELAS[c.tela]; }

  /* ---------- a caixa ---------- */

  /* abre a caixa da peça (a de antes fecha; titulo: o da folha do celular; junto: o pelotão do nome). Com espera (a Escala
     lendo o mês), a caixa aparece com o menu quando a leitura chega (até lá, passando de 0,2 s, as faixas, que ficam o
     mínimo na tela). Na lista de horários sem menu, a caixa 1 é a dos campos, com o X */
  function abrirCaixa(c, peca, junto, titulo, espera) {
    var antes = a, topo = T(c).topo;
    a = c;
    c.caixa = RW.caixaFlutuante.abrir({
      peca: peca, junto: junto, titulo: titulo, conteudo: espera ? null : c.menu || c.horario.el, esperar: !!espera,
      campos: c.tipo === 'horario', topo: c.tipo === 'pelotao' ? TOPO_PELOTAO : topo != null ? topo : null,
      /* o clique fora ou a peça que saiu: o que está no rascunho fica; o X e o Esc desistem do horário mudado na caixa 2 */
      aoFechar: function (como) {
        if (a !== c) return;
        fechar();
        if (c.acao === 'horario' && (como === 'x' || como === 'esc')) G().voltarAoPasso(c.passo);
      },
      /* no celular, o Voltar da folha desiste do horário mudado, e o menu volta, já com os itens que valem agora (como se
         abrisse de novo) */
      aoVoltar: function () {
        if (a !== c) return;
        var passo = c.acao === 'horario' ? c.passo : null;
        c.acao = null;
        c.botao = null;
        c.horario = null;
        G().voltarAoPasso(passo);
        if (c.tipo === 'nome') prepararMenu(c);
      }
    });
    if (!c.caixa) a = null;
    soltar(antes);
    if (a !== c) return;
    /* o militar em foco mostra o nome enquanto a caixa dele está aberta */
    if (c.foco) porDia().atualizarDia(c.k);
    if (!espera) return;
    espera.then(function (pode) {
      if (a !== c || !c.caixa) return;
      c.pode = !!pode;
      prepararMenu(c);
      var falta = c.caixa.faltaForma();
      if (!falta) { c.caixa.conteudo(c.menu); return; }
      setTimeout(function () { if (a === c && c.caixa) c.caixa.conteudo(c.menu); }, falta);
    });
  }

  /* fecha a caixa (o que está no rascunho fica) */
  function fechar() {
    var c = a;
    a = null;
    if (!c) return;
    if (c.caixa) c.caixa.fechar();
    soltar(c);
  }

  /* a caixa que deixou de ser a aberta: na Extrajornada, quem ficou no bloco só pela caixa (sem vaga nele) sai,
     e a bolinha do militar em foco esconde o nome */
  function soltar(c) {
    if (!c || c === a) return;
    if (c.tela === 'extrajornada' && (c.foco || (c.tipo === 'nome' && !temVaga(c.cpf, c.uid, c.k)))) porDia().atualizarDia(c.k);
  }

  /* o militar tem vaga no bloco (com horário, ou a salva que sai ao salvar, em cinza) */
  function temVaga(cpf, uid, k) { return G().doBloco(uid, k).some(function (v) { return v.cpf === cpf; }); }

  /* um item do menu: o mesmo item de novo não faz nada */
  function fazer(c, acao, botao) {
    if (a !== c || !ACOES[acao]) return;
    if (c.botao === botao && c.acao) return;
    ACOES[acao](c, botao);
  }

  var ACOES = {
    horario: function (c, botao) {
      c.acao = 'horario'; c.botao = botao; c.horario = null; c.passo = G().passos();
      desenharHorario(c);
    },
    /* o menu parado pode mostrar o item depois de ele sair do dia (o Desfazer): aí o menu se acerta e a lista não abre */
    outro: function (c, botao) {
      if (!podeOutro(c)) { prepararMenu(c); return; }
      c.acao = 'outro'; c.botao = botao;
      c.caixa.segunda(botao, campo(c.uid, c.k, function (x) { porOutro(c, x.cpf); }), textoDo(botao));
    },
    /* Para qual unidade (o menu parado se acerta como no Pôr outro) */
    unidade: function (c, botao) {
      if (!podeUnidade(c)) { prepararMenu(c); return; }
      c.acao = 'unidade'; c.botao = botao;
      c.caixa.segunda(botao, caixaUnidade(c.uid, function (uid) { mudarDeUnidade(c, uid); }), textoDo(botao));
    },
    /* sai na hora (quem entrou no rascunho some; quem estava salvo fica em cinza até o Salvar); o Desfazer do rodapé volta */
    remover: function (c) { fechar(); tirar(c.uid, c.k, c.cpf); },
    painel: function (c) { var t = T(c), uid = c.uid, k = c.k; fechar(); t.painel(uid, k); },
    'abrir-extrajornada': function (c) { var t = T(c), uid = c.uid, k = c.k; fechar(); if (t.extrajornada) t.extrajornada(uid, k); },
    adicionar: function (c, botao) {
      c.acao = 'adicionar'; c.botao = botao;
      c.caixa.segunda(botao, campo(c.uid, c.k, function (x) { abrirNovo(c.uid, c.k, x.cpf); }), textoDo(botao));
    }
  };

  function tirar(uid, k, cpf) {
    var m = u().militar(cpf);
    if (m) G().mudar(m, k, [], uid);
  }

  /* o menu do militar: o nome dele, os textos e os itens da tela dele e o clique de cada item */
  function menuDoNome(c) {
    var menu = RW.tpl('tpl-extrajornada-caixa-menu'), t = T(c), tela = t.textos || c.tela;
    menu.querySelector('.dropdown-cabecalho-nome').textContent = c.nome;
    [].forEach.call(menu.querySelectorAll('[data-tela]'), function (e) { e.classList.toggle('oculto', e.getAttribute('data-tela') !== tela); });
    menu.querySelector('[data-acao="painel"]').classList.toggle('oculto', !!t.semPainel && t.semPainel(c.uid, c.k));
    ligarItens(c, menu);
    return menu;
  }

  function ligarItens(c, menu) {
    [].forEach.call(menu.querySelectorAll('[data-acao]'), function (b) {
      b.addEventListener('click', function () { fazer(c, b.getAttribute('data-acao'), b); });
    });
  }

  /* ele tem horário neste pelotão no dia (o Remover vale; o Pôr outro também, sem o pedido aberto) */
  function temHorario(c) {
    var v = c.pode ? G().vagaDe(c.cpf, c.k) : null;
    return !!v && +v.unidade === c.uid && G().blocos(v).length > 0;
  }
  function podeOutro(c) { return temHorario(c) && podePor(c.k); }
  /* os outros pelotões da companhia (para onde a extra dele pode ir no dia) */
  function outrasUnidades(uid) {
    return u().escolhidas().map(u().unidade).filter(function (un) { return !!un && un.pelotao !== false && un.id !== +uid; });
  }
  function podeUnidade(c) { return podeOutro(c) && outrasUnidades(c.uid).length > 0; }

  /* os itens que valem quando o menu abre (o menu fica o mesmo; só os itens aparecem ou somem, e não mudam enquanto a
     caixa 2 está aberta): o Mudar o horário, quando a extra se mexe ali; com horário neste pelotão, o Pôr outro e o
     Mudar de unidade (sem o pedido aberto; o Mudar de unidade, com outro pelotão na companhia) e o Remover */
  function prepararMenu(c) {
    c.menu.querySelector('[data-acao="horario"]').classList.toggle('oculto', !c.pode);
    c.menu.querySelector('[data-acao="outro"]').classList.toggle('oculto', !podeOutro(c));
    c.menu.querySelector('[data-acao="unidade"]').classList.toggle('oculto', !podeUnidade(c));
    c.menu.querySelector('[data-acao="remover"]').classList.toggle('oculto', !temHorario(c));
    preencherCotas(c);
  }

  /* no alto do menu, embaixo do nome, as cotas do mês dele (usou de recebeu, a conta do painel do dia; passou, o número em
     vermelho), quando a extra se mexe ali (na Escala, com o mês lido). O número se acerta a cada mudança, também com a
     caixa 2 aberta */
  function preencherCotas(c) {
    var linha = c.menu ? c.menu.querySelector('.extrajornada-caixa-cotas') : null;
    if (!linha) return;
    var m = c.pode ? u().militar(c.cpf) : null;
    linha.classList.toggle('oculto', !m);
    if (!m) return;
    var usou = G().usadas(m.cpf), recebe = m.concedidas || 0;
    var valor = linha.querySelector('.extrajornada-caixa-cotas-valor');
    valor.textContent = msg().deCotas(usou, recebe);
    valor.classList.toggle('extrajornada-caixa-cotas-valor--erro', usou > recebe);
  }

  /* uma nota da caixa do horário (erro: a vermelha) */
  function notaDoHorario(lugar, texto, erro) {
    var nota = RW.tpl('tpl-escala-nota');
    nota.classList.toggle('nota--erro', !!erro);
    nota.querySelector('.nota-texto').textContent = texto;
    lugar.appendChild(nota);
  }

  /* o horário da extra de um militar num dia, para uma caixa: { el, refazer() }. O dia e o pelotão (que a caixa 2 põe na
     linha do alto), a lista de horários e as notas (já de extra em outro pelotão no dia, com a lista apagada; a
     autorização de viagem, que não impede, e a Escala marca o dia com o erro vermelho; passou da cota). opcoes = { titulo
     (o título no lugar do dia: a caixa que já tem outra pergunta em cima), outros (embaixo, os outros dias dele no mês) }.
     O refazer acerta tudo pelo rascunho de agora, sem trocar as listas */
  function montarHorario(cpf, uid, k, opcoes) {
    var m = u().militar(cpf), el = m ? RW.tpl('tpl-extrajornada-caixa-horario') : null;
    var lista = el ? RW.extrajornadaHorarios.criar(m, k, +uid) : null;
    if (!lista) return null;
    opcoes = opcoes || {};
    var cabecalho = el.querySelector('.caixa-flutuante-cabecalho'), notas = el.querySelector('.extrajornada-caixa-horario-notas');
    if (opcoes.titulo) cabecalho.remove();
    else {
      el.querySelector('.extrajornada-caixa-horario-titulo').remove();
      cabecalho.querySelector('.dropdown-cabecalho-nome').textContent = G().dataLonga(k);
      cabecalho.querySelector('.dropdown-cabecalho-detalhe').textContent = (u().unidade(uid) || {}).nome || '';
    }
    el.insertBefore(lista.el, notas);
    var outros = opcoes.outros ? RW.extrajornadaDiaOutros.naCaixa(m, k) : null;
    if (outros) el.appendChild(outros.el);
    function refazer() {
      var v = G().vagaDe(cpf, k), outro = !!v && +v.unidade !== +uid && G().blocos(v).length > 0;
      var viagem = G().viagemDe(cpf, k), passou = outro ? 0 : G().usadas(cpf) - ((u().militar(cpf) || m).concedidas || 0);
      lista.desenhar(outro);
      notas.textContent = '';
      if (outro) notaDoHorario(notas, msg().jaEmOutro((u().unidade(v.unidade) || {}).nome || ''));
      if (viagem) notaDoHorario(notas, RW.mensagens.escala.viagemNoDia(viagem.destinos), true);
      RW.extrajornadaDiaOutros.notaDaCota(notas, passou, true);
      if (outros) outros.refazer();
    }
    refazer();
    return { el: el, refazer: refazer };
  }

  /* a caixa 2 do Mudar o horário, que continua a mesma enquanto está aberta (e as cotas do menu, que mudam com ela) */
  function desenharHorario(c) {
    if (c.horario && c.horario.el.isConnected) c.horario.refazer();
    else {
      c.horario = c.caixa ? montarHorario(c.cpf, c.uid, c.k, { outros: c.tela === 'extrajornada' }) : null;
      if (c.horario) c.caixa.segunda(c.botao, c.horario.el, textoDo(c.botao));
    }
    preencherCotas(c);
  }

  function abrirHorario(c) { fazer(c, 'horario', c.menu.querySelector('[data-acao="horario"]')); }

  /* ---------- o campo de militar (o Adicionar neste dia e o Pôr outro no lugar dele) ---------- */

  /* um nome da lista: a bolinha do pedido, o posto e o nome; à direita, o pelotão, as cotas e o posto na Op. Verão */
  function item(x) {
    var el = RW.tpl('tpl-extrajornada-adicionar-item');
    var ponto = el.querySelector('.extrajornada-painel-ponto');
    if (x.grupo === 'querem') ponto.classList.add('extrajornada-painel-ponto--quer');
    if (x.grupo === 'naoQuerem') ponto.classList.add('extrajornada-painel-ponto--nao');
    el.querySelector('.combo-militar-grad').textContent = x.grad || '';
    el.querySelector('.combo-militar-guerra').textContent = x.nome || '';
    el.querySelector('.combo-militar-info').textContent = x.info;
    return el;
  }

  /* os grupos do painel do dia (quem já está no dia ou não pode fica fora), todos abertos; em cada grupo, quem ainda tem
     cota primeiro, depois o pelotão do bloco, depois o nome. O campo abre com a lista. atual: o escolhido, que fica
     escrito no campo (a Escala) */
  function campo(uid, k, aoEscolher, atual) {
    var caixa = RW.tpl('tpl-extrajornada-adicionar');
    var inp = caixa.querySelector('input'), menu = caixa.querySelector('.dropdown-menu');
    var alocs = G().efetivas(), grupos = { querem: [], disp: [], naoQuerem: [] }, lista = [];
    uid = +uid;
    G().voluntarios().forEach(function (m) {
      var g = dia().grupoDe(m, uid, k).nome;
      if (grupos[g]) grupos[g].push({ cpf: m.cpf, grad: m.grad, nome: m.nome, grupo: g, m: m, usou: G().usadas(m.cpf, alocs) });
    });
    ['querem', 'disp', 'naoQuerem'].forEach(function (g) {
      if (!grupos[g].length) return;
      grupos[g].sort(function (x, y) {
        var temX = x.usou < (x.m.concedidas || 0), temY = y.usou < (y.m.concedidas || 0);
        return (temY - temX) || ((y.m.unidade_id === uid) - (x.m.unidade_id === uid)) || x.nome.localeCompare(y.nome);
      });
      lista.push({ titulo: msg().grupos[g], aberto: true });
      grupos[g].forEach(function (x) {
        x.info = ((u().unidade(x.m.unidade_id) || {}).nome || '') + ' · ' + msg().deCotas(x.usou, x.m.concedidas || 0);
        /* o posto na Op. Verão no dia: a extra só fora desse horário */
        var praia = G().horasServico(x.m, k).filter(function (p) { return p.op; });
        if (praia.length) x.info += ' · ' + msg().opVeraoCurto(praia.map(function (p) { return [RW.horario.curta(p.hi), RW.horario.curta(p.hf)]; }));
        lista.push(x);
      });
    });
    var combo = RW.comboMilitar.criar(inp, menu, {
      atual: atual || function () { return null; },
      aoEscolher: aoEscolher,
      criarItem: item,
      textos: { semNinguem: msg().ninguemParaPor, filtroVazio: msg().ninguemEncontrado }
    });
    combo.preencher(lista);
    requestAnimationFrame(function () { if (!inp.isConnected || inp.disabled) return; inp.focus(); combo.abrir(); });
    return caixa;
  }

  /* Pôr outro no lugar dele: o escolhido fica com o horário do outro, que sai (um passo do Desfazer) */
  function porOutro(c, cpf) {
    if (a !== c) return;
    fechar();
    trocarPor(c.uid, c.k, c.cpf, cpf);
  }
  function trocarPor(uid, k, cpf, outro) {
    var de = u().militar(cpf), para = u().militar(outro);
    if (de && para) G().porNoLugar(de, para, k, uid);
  }

  /* ---------- o Mudar de unidade ---------- */

  /* a caixa 2: uma bolinha por outro pelotão da companhia (o nome e a cidade), nenhuma marcada */
  function caixaUnidade(uid, aoEscolher) {
    var el = RW.tpl('tpl-extrajornada-caixa-unidade'), lista = el.querySelector('.escala-remanejar-unidades');
    var nome = 'extrajornada-unidade-' + (++conta);
    outrasUnidades(uid).forEach(function (un) {
      var op = RW.tpl('tpl-escala-remanejar-unidade'), radio = op.querySelector('input');
      radio.name = nome;
      radio.value = String(un.id);
      op.querySelector('.escala-remanejar-unidade-nome').textContent = un.nome || '';
      op.querySelector('.escala-remanejar-unidade-cidade').textContent = un.cidade || '';
      radio.addEventListener('change', function () { if (radio.checked) aoEscolher(un.id); });
      lista.appendChild(op);
    });
    return el;
  }

  /* a extra dele vai para o pelotão escolhido, com o mesmo horário e o mesmo começo (um passo do Desfazer); a de antes,
     se estava salva, fica em cinza no pelotão de onde saiu até o Salvar */
  function mudarDeUnidade(c, uid) {
    if (a !== c) return;
    fechar();
    levarPara(uid, c.k, c.cpf);
  }
  function levarPara(uid, k, cpf) {
    var m = u().militar(cpf), v = G().vagaDe(cpf, k);
    if (m && v) G().mudar(m, k, G().blocos(v), uid, v.inicio || null);
  }

  /* escolhido no Adicionar neste dia: ele entra no fim do bloco, sem horário, e a caixa passa para ele já com a lista de
     horários; nada muda até a escolha */
  function abrirNovo(uid, k, cpf) {
    a = { tela: 'extrajornada', tipo: 'nome', uid: uid, k: k, cpf: cpf, foco: false, pode: true, caixa: null };
    porDia().atualizarDia(k);
  }

  /* ---------- os cliques na grade da Extrajornada ---------- */

  /* o nome (a vaga, ou a bolinha do militar em foco): a caixa dele; com o painel do dia aberto, o painel vai para o dia */
  function cliqueNoNome(uid, k, cpf) {
    if (dia().aberto()) { fechar(); dia().abrir(uid, k); return; }
    if (a && a.tipo === 'nome' && a.caixa && a.uid === uid && a.k === k && a.cpf === cpf) return;
    var bloco = blocoDe(uid, k), peca = pecaDe(bloco, cpf), m = u().militar(cpf);
    if (!peca || !m) return;
    var c = { tela: 'extrajornada', tipo: 'nome', uid: uid, k: k, cpf: cpf, nome: nomeDe(m), foco: RW.extrajornadaLista.foco() === cpf,
      pode: true };
    c.menu = menuDoNome(c);
    prepararMenu(c);
    abrirCaixa(c, peca, [bloco], L().noDia(c.nome, diaMes(k)));
    if (a === c && c.foco) abrirHorario(c);
  }

  /* o pelotão, fora dos nomes: a caixa dele. Com o painel do dia aberto, ele troca de dia; sem nada a pôr na célula,
     abre o painel. Com um militar em foco, o pelotão é a peça dele naquele bloco */
  function cliqueNoBloco(uid, k) {
    if (dia().aberto()) { fechar(); dia().abrir(uid, k); return; }
    if (!editavel(k)) { avisar(uid, k); return; }
    if (!podePor(k)) { fechar(); dia().abrir(uid, k); return; }
    var foco = RW.extrajornadaLista.foco(), bloco = blocoDe(uid, k);
    if (foco) { if (pecaDe(bloco, foco)) cliqueNoNome(uid, k, foco); return; }
    if (!bloco || (a && a.tipo === 'pelotao' && a.caixa && a.uid === uid && a.k === k)) return;
    var c = { tela: 'extrajornada', tipo: 'pelotao', uid: uid, k: k };
    c.menu = RW.tpl('tpl-extrajornada-caixa-pelotao');
    ligarItens(c, c.menu);
    abrirCaixa(c, bloco, [], L().noDia((u().unidade(uid) || {}).nome || '', diaMes(k)));
  }

  /* o dia que não muda (lançada ou de mais de 7 dias atrás): a caixa do pelotão com o aviso; o painel só abre por ela */
  function avisar(uid, k) {
    var bloco = blocoDe(uid, k);
    if (!bloco) return; fechar();
    RW.caixaFlutuante.aviso({ peca: bloco, topo: TOPO_PELOTAO, texto: G().soLeitura() ? msg().encerradaNaoMuda : msg().diaAntigo,
      titulo: L().noDia((u().unidade(uid) || {}).nome || '', diaMes(k)), aoPainel: function () { dia().abrir(uid, k); } });
  }

  /* ---------- a tela refeita ---------- */

  /* a peça de agora (a tela é refeita a cada mudança): a caixa segue a peça nova e a caixa 2 do horário se refaz; com a
     caixa 2 aberta, o menu fica como abriu (os itens novos fariam a caixa 1 crescer e a caixa 2 andar); o escolhido no
     Adicionar ganha a caixa quando aparece, já com a lista de horários */
  function acharPeca() {
    procurando = false;
    var c = a;
    if (!c) return;
    var peca = c.tipo === 'pelotao' ? blocoDe(c.uid, c.k) : T(c).peca(c.uid, c.k, c.cpf);
    var junto = c.tipo === 'pelotao' ? [] : T(c).junto(c.uid, c.k);
    if (!c.caixa) {
      var m = u().militar(c.cpf);
      if (!peca || !m) { a = null; return; }
      c.nome = nomeDe(m);
      c.menu = menuDoNome(c);
      prepararMenu(c);
      abrirCaixa(c, peca, junto, L().noDia(c.nome, diaMes(c.k)));
      if (a === c) abrirHorario(c);
      return;
    }
    if (!peca) { fechar(); return; }
    c.caixa.trocarPeca(peca, junto);
    if (c.tipo === 'nome' && c.pode && !c.acao) prepararMenu(c);
    if (c.acao === 'horario') desenharHorario(c);
  }

  /* a caixa do nome numa tela registrada (nome: o posto e o nome dele); espera: a Promise da leitura do mês (true: a extra
     se mexe ali); sem ela, o mês já está lido. noHorario: já abre no Mudar o horário */
  function abrirNome(tela, uid, k, cpf, nome, espera, noHorario) {
    var t = TELAS[tela], peca = t ? t.peca(uid, k, cpf) : null;
    if (!peca) return;
    var c = { tela: tela, tipo: 'nome', uid: +uid, k: k, cpf: cpf, nome: nome, foco: false, pode: !espera && editavel(k) };
    c.menu = menuDoNome(c);
    if (!espera) prepararMenu(c);
    abrirCaixa(c, peca, t.junto(uid, k), L().noDia(nome, diaMes(k)), espera);
    if (a === c && noHorario && c.pode) abrirHorario(c);
  }

  /* a lista de horários de quem não tem extra no dia, numa tela registrada: a escolha põe a extra */
  function abrirLista(tela, uid, k, cpf, nome) {
    var t = TELAS[tela], peca = t ? t.peca(uid, k, cpf) : null;
    var c = { tela: tela, tipo: 'horario', uid: +uid, k: k, cpf: cpf, foco: false, pode: true, acao: 'horario', passo: G().passos(),
      horario: peca ? montarHorario(cpf, uid, k) : null };
    if (c.horario) abrirCaixa(c, peca, t.junto(uid, k), L().noDia(nome, diaMes(k)));
  }

  function procurar() {
    if (procurando) return;
    procurando = true;
    requestAnimationFrame(acharPeca);
  }

  /* a célula do bloco (extrajornada-por-dia.js, depois das vagas e da bolinha do militar em foco): a marca de quem edita
     (a borda nos nomes, escalas-mes.css), o clique dos nomes e, sem horário no fim do bloco enquanto a caixa dele está
     aberta, quem não tem vaga nele (o escolhido no Adicionar, ou quem ficou sem horário no dia); a caixa aberta
     neste bloco acha a peça nova no próximo quadro. curto: o posto curto da célula pequena do Calendário */
  function decorar(cel, uid, k, curto) {
    var pode = editavel(k);
    cel.classList.toggle('escala-mes-celula--edita', pode);
    if (pode && a && a.tela === 'extrajornada' && a.tipo === 'nome' && a.uid === uid && a.k === k && !pecaDe(cel, a.cpf) && u().militar(a.cpf)) {
      var novo = u().vaga({ cpf: a.cpf, unidade: uid, data: k, blocos: [], origem: 'admin' }, uid, curto);
      novo.classList.remove('extrajornada-vaga--sai');
      novo.removeAttribute('data-dica');
      novo.setAttribute('data-cpf', a.cpf);
      cel.appendChild(novo);
    }
    if (pode) {
      [].forEach.call(cel.querySelectorAll('.extrajornada-vaga[data-cpf], .extrajornada-foco-ponto[data-cpf]'), function (el) {
        var cpf = el.getAttribute('data-cpf');
        if (u().militar(cpf)) ligarClique(el, function () { cliqueNoNome(uid, k, cpf); });
      });
    }
    if (a && a.uid === uid && a.k === k) procurar();
  }

  RW.extrajornadaCelula = {
    decorar: decorar,
    cliqueNoBloco: cliqueNoBloco,
    /* a caixa aberta é a deste militar neste bloco? (a bolinha do militar em foco mostra o nome) */
    estaAberto: function (uid, k, cpf) { return !!a && a.tela === 'extrajornada' && a.tipo === 'nome' && a.uid === uid && a.k === k && a.cpf === cpf; },
    /* o bloco da caixa aberta no calendário, que fica à vista quando cresce, e o dia que o rascunho refaz
       (extrajornada-por-dia.js e extrajornada-montar.js) */
    ativo: function () { return a && a.tela === 'extrajornada' ? { uid: a.uid, data: a.k } : null; },
    /* o rascunho mudou (a Escala): o horário aberto numa caixa se acerta */
    redesenhar: function () {
      if (a && a.acao === 'horario') desenharHorario(a);
      depoisDeRedesenhar.forEach(function (fn) { fn(); });
    },
    /* outro dia no painel, o Salvar, o Cancelar, a sugestão ou o Desfazer: a caixa fecha (quem chama refaz a tela) */
    esquecer: function () { var c = a; a = null; if (c && c.caixa) c.caixa.fechar(); },
    /* ---------- para as outras telas (extrajornada-lista.js, extrajornada-dia-linha.js e escalas-celula-extra.js) ---------- */
    /* uma tela (o mesmo que TELAS guarda) */
    tela: function (nome, def) { TELAS[nome] = def; },
    abrirNome: abrirNome,
    abrirLista: abrirLista,
    editavel: editavel,
    /* a tela refez o dia: a caixa aberta nele (ou, no painel do dia e na lista, em qualquer dia) acha a peça nova */
    procurar: function (uid, k) { if (a && a.uid === +uid && a.k === k) procurar(); },
    procurarNa: function (tela) { if (a && a.tela === tela) procurar(); },
    campo: campo,
    montarHorario: montarHorario,
    caixaUnidade: caixaUnidade,
    /* o que se faz com a extra dele no pelotão e no dia, com o mês lido (os itens do menu do nome) */
    vale: function (uid, k, cpf) {
      var c = { uid: +uid, k: k, cpf: cpf, pode: editavel(k) && !!u().militar(cpf) };
      return { horario: temHorario(c), outro: podeOutro(c), unidade: podeUnidade(c), remover: temHorario(c) };
    },
    trocarPor: trocarPor,
    levarPara: levarPara,
    tirar: tirar,
    aoRedesenhar: function (fn) { depoisDeRedesenhar.push(fn); }
  };
})();
