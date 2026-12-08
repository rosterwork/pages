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
   extrajornada-dia-outros.js; o que muda nela é um passo só do
   Desfazer, e o X e o Esc desistem),
   Editar a extra do dia (na caixa 2, a lista de quem está de extra no
   dia, com o campo de adicionar, os horários e a lixeira,
   extrajornada-lista-dia.js; ela continua aberta depois de cada
   mudança e também é um passo só), Mudar de unidade (na Escala, Mudar
   a extrajornada de unidade: na caixa 2, Para qual unidade, os outros
   pelotões da companhia; a escolha leva a extra para lá na hora, com o
   mesmo horário), Remover deste dia (na hora, com o Desfazer: quem
   entrou no rascunho some, quem estava salvo fica em cinza até o
   Salvar, e os dois já ficam livres para outro lugar), na Escala o
   Abrir na Extrajornada, e Abrir o painel do dia. Na Extrajornada, o
   pelotão abre Editar a extra do dia (a mesma lista) e Abrir o painel do
   dia; o militar em foco abre já com a lista de horários. Tudo vai ao
   rascunho (RosterWork.extrajornadaGrade) e só o Salvar grava. O dia que não muda (a Distribuição lançada e o de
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
     de abrir), caixa, menu, acao ('horario', 'editar', 'unidade' ou 'adicionar': a caixa 2), botao, horario (a caixa 2 do
     horário: { el, refazer }), lista (a caixa 2 da lista do dia: extrajornada-lista-dia.js) } */
  var a = null;
  var conta = 0;   // nome único para as bolinhas de cada Para qual unidade
  var procurando = false;   // a peça nova é procurada no próximo quadro
  var depoisDeRedesenhar = [];   // quem também desenha a extra numa caixa (a Escala: o menu do nome e o Adicionar extra)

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
     do dia), reserva() (a peça que fica com a caixa quando o nome sai da tela com a lista do dia aberta; sem ela, o
     pelotão), muda (a peça muda de lugar com o rascunho: ela é trazida à vista), semCotas (no alto do menu, embaixo do
     nome, "Extrajornada" no lugar das cotas: a grade da Escala, que mostra de onde cada um veio) } */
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
      /* o clique fora ou a peça que saiu: o que está no rascunho fica; o X e o Esc desistem do que mudou na caixa 2 */
      aoFechar: function (como) {
        if (a === c) fechar(como === 'x' || como === 'esc');
      },
      /* o escolhido na lista do dia ainda sem horário: o clique fora espera */
      aoClicarFora: function (alvo) { return a !== c || !c.lista || c.lista.podeFechar(alvo); },
      /* no celular, o Voltar da folha desiste do que mudou, e o menu volta, já com os itens que valem agora (como se
         abrisse de novo) */
      aoVoltar: function () {
        if (a !== c) return;
        var mudava = umPassoSo(c);
        c.acao = null;
        c.botao = null;
        c.horario = null;
        c.lista = null;
        if (mudava) G().terminarCaixa(true);
        if (c.tipo === 'nome') prepararMenu(c);
      }
    });
    if (!c.caixa) a = null;
    soltar(antes);
    if (antes && antes !== c && umPassoSo(antes)) G().terminarCaixa(false);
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

  /* o que muda na caixa 2 (o horário e a lista do dia) é um passo só do Desfazer? */
  function umPassoSo(c) { return c.acao === 'horario' || c.acao === 'editar' || c.acao === 'adicionar'; }

  /* fecha a caixa (o que mudou nela fica no rascunho; desistir: o que mudou na caixa 2 sai) */
  function fechar(desistir) {
    var c = a;
    a = null;
    if (!c) return;
    if (c.caixa) c.caixa.fechar();
    soltar(c);
    if (umPassoSo(c)) G().terminarCaixa(desistir === true);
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

  /* o item passa a ser o da caixa 2 (o que mudou no que estava nela fica, como um passo do Desfazer) */
  function comecar(c, acao, botao) {
    if (umPassoSo(c)) G().terminarCaixa(false);
    c.acao = acao; c.botao = botao;
    c.horario = c.lista = null;
    if (umPassoSo(c)) comecarPasso(c);
  }
  /* o que mudar na caixa 2 é um passo só do Desfazer */
  function comecarPasso(c) { G().comecarCaixa(function () { return a === c && umPassoSo(c) && !!c.caixa && c.caixa.aberta(); }); }

  /* a lista de quem está de extra no dia, na caixa 2 */
  function abrirDia(c, acao, botao) {
    comecar(c, acao, botao);
    c.lista = RW.extrajornadaListaDia.criar(c.uid, c.k);
    if (c.lista) c.caixa.segunda(botao, c.lista.el, textoDo(botao));
  }

  var ACOES = {
    horario: function (c, botao) {
      comecar(c, 'horario', botao);
      desenharHorario(c);
    },
    editar: function (c, botao) { abrirDia(c, 'editar', botao); },
    /* Para qual unidade. O menu parado pode mostrar o item depois de ele sair do dia (o Desfazer): aí o menu se acerta e a
       caixa 2 não abre */
    unidade: function (c, botao) {
      if (!podeUnidade(c)) { prepararMenu(c); return; }
      comecar(c, 'unidade', botao);
      c.caixa.segunda(botao, caixaUnidade(c.uid, function (uid) { mudarDeUnidade(c, uid); }), textoDo(botao));
    },
    /* sai na hora (quem entrou no rascunho some; quem estava salvo fica em cinza até o Salvar); o Desfazer do rodapé volta */
    remover: function (c) { fechar(); tirar(c.uid, c.k, c.cpf); },
    painel: function (c) { var t = T(c), uid = c.uid, k = c.k; fechar(); t.painel(uid, k); },
    'abrir-extrajornada': function (c) { var t = T(c), uid = c.uid, k = c.k; fechar(); if (t.extrajornada) t.extrajornada(uid, k); },
    adicionar: function (c, botao) { abrirDia(c, 'adicionar', botao); }
  };

  function tirar(uid, k, cpf) {
    var m = u().militar(cpf);
    if (m) G().mudar(m, k, [], uid);
  }

  /* o menu do militar: o nome dele, os textos e os itens da tela dele e o clique de cada item */
  function menuDoNome(c) {
    var menu = RW.tpl('tpl-extrajornada-caixa-menu'), t = T(c), tela = t.textos || c.tela;
    menu.querySelector('.dropdown-cabecalho-nome').textContent = c.nome;
    menu.querySelector('.extrajornada-caixa-origem').classList.toggle('oculto', !t.semCotas);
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

  /* ele tem horário neste pelotão no dia (o Editar a extra do dia e o Remover valem) */
  function temHorario(c) {
    var v = c.pode ? G().vagaDe(c.cpf, c.k) : null;
    return !!v && +v.unidade === c.uid && G().blocos(v).length > 0;
  }
  /* os outros pelotões da companhia (para onde a extra dele pode ir no dia) */
  function outrasUnidades(uid) {
    return u().escolhidas().map(u().unidade).filter(function (un) { return !!un && un.pelotao !== false && un.id !== +uid; });
  }
  function podeUnidade(c) { return temHorario(c) && podePor(c.k) && outrasUnidades(c.uid).length > 0; }

  /* os itens que valem quando o menu abre (o menu fica o mesmo; só os itens aparecem ou somem, e não mudam enquanto a
     caixa 2 está aberta): o Mudar o horário, quando a extra se mexe ali; com horário neste pelotão, o Editar a extra do
     dia, o Mudar de unidade (sem o pedido aberto e com outro pelotão na companhia) e o Remover */
  function prepararMenu(c) {
    c.menu.querySelector('[data-acao="horario"]').classList.toggle('oculto', !c.pode);
    c.menu.querySelector('[data-acao="editar"]').classList.toggle('oculto', !temHorario(c));
    c.menu.querySelector('[data-acao="unidade"]').classList.toggle('oculto', !podeUnidade(c));
    c.menu.querySelector('[data-acao="remover"]').classList.toggle('oculto', !temHorario(c));
    ligarDoNome(c);
    preencherCotas(c);
  }

  /* os itens que são só dele: desligados enquanto ele está fora do dia com a lista aberta (tirado nela) */
  function ligarDoNome(c) {
    if (c.tipo !== 'nome') return;
    ['horario', 'unidade', 'remover'].forEach(function (acao) {
      c.menu.querySelector('[data-acao="' + acao + '"]').disabled = !!c.lista && !temHorario(c);
    });
  }

  /* no alto do menu, embaixo do nome, as cotas do mês dele (usou de recebeu, a conta do painel do dia; passou, o número em
     vermelho), quando a extra se mexe ali (no painel do dia da Escala, com o mês lido). O número se acerta a cada mudança, também com a
     caixa 2 aberta */
  function preencherCotas(c) {
    var linha = c.menu && !T(c).semCotas ? c.menu.querySelector('.extrajornada-caixa-cotas') : null;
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
     autorização de viagem, que não impede, e a Escala marca o dia com o erro vermelho; passou da cota). opcoes = { naLista
     (sem o dia e o pelotão: embaixo do nome, na lista do dia), outros (embaixo, os outros dias dele no mês) }.
     O refazer acerta tudo pelo rascunho de agora, sem trocar as listas */
  function montarHorario(cpf, uid, k, opcoes) {
    var m = u().militar(cpf), el = m ? RW.tpl('tpl-extrajornada-caixa-horario') : null;
    var lista = el ? RW.extrajornadaHorarios.criar(m, k, +uid) : null;
    if (!lista) return null;
    opcoes = opcoes || {};
    var cabecalho = el.querySelector('.caixa-flutuante-cabecalho'), notas = el.querySelector('.extrajornada-caixa-horario-notas');
    if (opcoes.naLista) cabecalho.remove();
    else {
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

  /* o que está na caixa 2 se acerta pelo rascunho de agora: o horário ou a lista do dia (e, no menu, as cotas e os itens
     dele) */
  function acertar(c) {
    if (c.acao === 'horario') desenharHorario(c);
    if (!c.lista) return;
    c.lista.refazer();
    ligarDoNome(c);
    preencherCotas(c);
  }

  function abrirHorario(c) { fazer(c, 'horario', c.menu.querySelector('[data-acao="horario"]')); }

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
    RW.listaDia.nomearItem(c.menu.querySelector('[data-acao="adicionar"]'), RW.extrajornadaListaDia.temAlguem(uid, k));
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

  /* a peça de agora (a tela é refeita a cada mudança): a caixa segue a peça nova e a caixa 2 se acerta; com a caixa 2
     aberta, o menu fica como abriu (os itens novos fariam a caixa 1 crescer e a caixa 2 andar). Quem foi tirado na lista do
     dia e saiu da tela: a caixa fica na peça de reserva */
  function acharPeca() {
    procurando = false;
    var c = a;
    if (!c) return;
    var peca = c.tipo === 'pelotao' ? blocoDe(c.uid, c.k) : T(c).peca(c.uid, c.k, c.cpf);
    var junto = c.tipo === 'pelotao' ? [] : T(c).junto(c.uid, c.k);
    if (!peca && c.lista) {
      peca = T(c).reserva ? T(c).reserva() : junto[0];
      junto = [];
    }
    if (!peca) { fechar(); return; }
    if (T(c).muda) peca.scrollIntoView({ block: 'nearest' });
    c.caixa.trocarPeca(peca, junto);
    if (c.tipo === 'nome' && c.pode && !c.acao) prepararMenu(c);
    acertar(c);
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
    var c = { tela: tela, tipo: 'horario', uid: +uid, k: k, cpf: cpf, foco: false, pode: true, acao: 'horario',
      horario: peca ? montarHorario(cpf, uid, k) : null };
    if (c.horario) abrirCaixa(c, peca, t.junto(uid, k), L().noDia(nome, diaMes(k)));
    if (a === c) comecarPasso(c);
  }

  function procurar() {
    if (procurando) return;
    procurando = true;
    requestAnimationFrame(acharPeca);
  }

  /* a célula do bloco (extrajornada-por-dia.js, depois das vagas e da bolinha do militar em foco): a marca de quem edita
     (a borda nos nomes, escalas-mes.css), o clique dos nomes e, sem horário no fim do bloco enquanto a caixa dele está
     aberta, quem ficou sem vaga nele (tirado na lista do dia, em cinza); a caixa aberta neste bloco acha a peça nova no
     próximo quadro. curto: o posto curto da célula pequena do Calendário */
  function decorar(cel, uid, k, curto) {
    var pode = editavel(k);
    cel.classList.toggle('escala-mes-celula--edita', pode);
    if (pode && a && a.tela === 'extrajornada' && a.tipo === 'nome' && a.uid === uid && a.k === k && !pecaDe(cel, a.cpf) && u().militar(a.cpf)) {
      var novo = u().vaga({ cpf: a.cpf, unidade: uid, data: k, blocos: [], origem: 'admin' }, uid, curto);
      novo.classList.toggle('extrajornada-vaga--sai', !!a.lista);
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
    /* o rascunho mudou (a Escala): o que está aberto numa caixa se acerta */
    redesenhar: function () {
      if (a) acertar(a);
      depoisDeRedesenhar.forEach(function (fn) { fn(); });
    },
    /* a caixa fecha, e o que mudou nela fica */
    fechar: function () { fechar(); },
    /* outro dia no painel, o Salvar, o Cancelar, a sugestão ou o Desfazer: a caixa fecha (quem chama refaz a tela) */
    esquecer: function () {
      var c = a;
      a = null;
      if (c && c.caixa) c.caixa.fechar();
      if (c && umPassoSo(c)) G().terminarCaixa(false);
    },
    /* ---------- para as outras telas (extrajornada-lista.js, extrajornada-dia-linha.js e escalas-celula-extra.js) ---------- */
    /* uma tela (o mesmo que TELAS guarda) */
    tela: function (nome, def) { TELAS[nome] = def; },
    abrirNome: abrirNome,
    abrirLista: abrirLista,
    editavel: editavel,
    podePor: podePor,
    /* a tela refez o dia: a caixa aberta nele (ou, no painel do dia e na lista, em qualquer dia) acha a peça nova */
    procurar: function (uid, k) { if (a && a.uid === +uid && a.k === k) procurar(); },
    procurarNa: function (tela) { if (a && a.tela === tela) procurar(); },
    montarHorario: montarHorario,
    caixaUnidade: caixaUnidade,
    /* o que se faz com a extra dele no pelotão e no dia, com o mês lido (os itens do menu do nome) */
    vale: function (uid, k, cpf) {
      var c = { uid: +uid, k: k, cpf: cpf, pode: editavel(k) && !!u().militar(cpf) };
      return { horario: temHorario(c), editar: temHorario(c), unidade: podeUnidade(c), remover: temHorario(c) };
    },
    levarPara: levarPara,
    tirar: tirar,
    aoRedesenhar: function (fn) { depoisDeRedesenhar.push(fn); }
  };
})();
