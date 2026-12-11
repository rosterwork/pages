/* ============================================================
   ESCALAS — os Adicionar do menu do dia, na caixa 2
   O que eles têm em comum: o Adicionar militar
   (escalas-celula-servico-caixa.js), o Adicionar estagiário
   (escalas-celula-estagiario-caixa.js) e o Adicionar militar à
   guarnição (escalas-celula-guarnicao-caixa.js), os três no componente
   geral-lista-dia, com o campo de adicionar no alto e só quem entra, um
   por vez, com os nomes à vista até escolher, na grade e ao lado do
   menu do painel do dia. A caixa fica aberta depois de cada mudança:
   o rascunho volta a como estava ao abrir e recebe tudo o que foi feito
   nela (um passo só do Desfazer); com pergunta sem resposta, o Salvar
   fica desligado e o clique fora não fecha; o X e o Esc desistem de
   tudo.
   - abrir: a caixa 2 com a lista e o campo. Cada lista é um objeto o:
     { titulo, soNovos, base (quem estava ao abrir), entram, leitura()
     (a Promise dos nomes do campo), nomes(), entrar(item), linhas(),
     tirar(chave), horario(chave, lugar), passos() (o que vai ao
     rascunho: { fns, travado }), pelaMetade(), abrirFalta(),
     postosEmFalta(), limpar(desistir) (o que ficou sem resposta sai),
     repor() (as linhas de quem entra na célula) }.
   - doDia: o que o Adicionar militar e o Adicionar estagiário fazem
     igual (quem entra nas horas livres, o horário embaixo do nome).
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasCelulaLista.{ abrir, doDia, mudou, aplicar, viagem }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var conta = 0;         // o id do campo de cada abertura

  function api() { return RW.escalasPainelEditar.sub; }
  function A() { return RW.escalasCelulaAcoes; }
  function msg() { return RW.mensagens.escala; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function textoDo(botao) { var s = botao && botao.querySelector('span'); return s ? (s.innerText || s.textContent).trim() : ''; }
  function achar(lista, chave) { return lista.filter(function (x) { return x.chave === chave; })[0] || null; }

  /* ---------- a caixa ---------- */

  /* a caixa 2 com a lista o. cpf: quem já vem escolhido (o nome do Fora da escala); sem ele nos nomes do campo, o aviso */
  function abrir(botao, c, acao, o, cpf) {
    var a = c.a, campo = RW.tpl('tpl-escala-celula-campo');
    if (!campo) return;
    var inp = campo.querySelector('input'), textos = RW.mensagens.geral.listaDia;
    inp.id = 'escala-celula-lista-campo-' + (++conta);
    o.a = a;
    o.c = c;
    o.combo = RW.comboMilitar.criar(inp, campo.querySelector('.dropdown-menu'), {
      atual: function () { return null; },
      aoEscolher: o.entrar,
      textos: { semNinguem: msg().linha.ninguemDisponivel, filtroVazio: msg().ninguemEncontrado, vazio: o.soNovos && !RW.celular() ? textos.pesquisar : textos.adicionar }
    });
    o.lista = RW.listaDia.criar({ titulo: o.titulo, campo: campo, linhas: o.linhas, aoRemover: o.tirar, aoHorario: o.horario,
      umPorVez: !!o.soNovos });
    if (!o.combo || !o.lista) return;
    o.combo.habilitar(false);
    o.combo.definir(msg().sobreaviso.carregando, true);
    naCaixa(botao, c, acao, o);
    o.leitura().then(function (r) {
      if (a.lista !== o) return;
      if (!r) { o.combo.definir(msg().falhaCarregar, true); RW.avisar({ tipo: 'erro', mensagem: RW.falha.frase(msg().falhaCarregar) }); return; }
      o.lidos = r;
      var nomes = o.nomes(), dele = cpf ? nomes.filter(function (x) { return x.cpf === cpf && !x.inativo; })[0] : null;
      var tem = o.combo.preencher(nomes);
      if (cpf && !dele && acao === 'neste-dia') { semHoras(a); return; }
      if (dele) { o.entrar(dele); return; }
      if (!tem || o.linhas().length || RW.celular()) return;
      /* sem ninguém na lista, o cursor fica no campo e os nomes abrem no clique, ao digitar ou com a seta */
      RW.caixaFlutuante.quandoParada(o.lista.el, function () { if (a.lista === o) inp.focus(); });
    });
  }

  /* a lista o na caixa 2 */
  function naCaixa(botao, c, acao, o) {
    var a = c.a;
    o.terminar = function (modo) { terminar(o, modo); };
    a.acao = acao;
    a.botao = botao;
    a.lista = o;
    a.el2 = o.lista.el;   // a pergunta que falta é marcada nela
    a.caixa.segunda(botao, o.lista.el, textoDo(botao));
  }

  /* o nome do Fora da escala não pode entrar (sem horas livres no dia): o aviso, e a caixa 2 fecha */
  function semHoras(a) {
    RW.avisar({ tipo: 'aviso', mensagem: msg().foraSemHoras });
    a.acao = null;
    a.botao = null;
    a.lista = null;
    a.caixa.fecharSegunda();
  }

  /* o que foi feito na caixa, no rascunho ao vivo, e as linhas de quem entra na célula */
  function aplicar(o) {
    var p = o.passos();
    A().vivo(o.a);
    api().aoVivo(function () { p.fns.forEach(function (fn) { fn(); }); }, p.travado);
    if (o.repor) o.repor();
  }

  /* cada mudança: o rascunho, a lista e o campo (quem entrou sai dele e quem saiu volta) */
  function mudou(o) {
    aplicar(o);
    A().limparFalta(o.a);
    o.lista.refazer();
    if (o.lidos) o.combo.preencher(o.nomes());
  }

  /* a caixa termina (escalas-celula-editar-acoes.js › terminar, que cuida do rascunho): o que ficou sem resposta sai */
  function terminar(o, modo) {
    if (modo === 'largar' || !o.a.vivo) return;
    o.limpar(modo === 'desistir');
    if (modo !== 'desistir') aplicar(o);
  }

  /* ---------- quem entra no dia (o serviço e os estagiários) ---------- */

  /* o que as duas listas fazem igual, no o de cada uma (base vazia: só quem entra). cfg = { estagio (só os estagiários, ou
     só os outros), novo(e) (quem entra ganha o que é da lista), noHorario(x, lugar, desenhar) (o que abre no clique do
     horário), aoRascunho(x, fns) (os passos a mais de cada um; devolve true quando falta resposta) } */
  function doDia(o, cfg) {
    o.uid = api().unidadeId();
    o.iso = api().iso();
    o.saem = [];      // quem tinha entrado e saiu na caixa: a linha dele fica fora da célula
    o.leitura = function () { return RW.escalasDados.disponiveis(o.uid, o.iso, o.uid, null, false, false, true); };

    /* quem entra: nas horas livres dele, com o Contabilizar marcado, e o horário aberto embaixo */
    function novo(item) {
      var e = A().entradaDe(item);
      e.item = item;
      e.chave = 'novo|' + item.cpf;
      e.cpf = item.cpf;
      e.grad = item.grad;
      e.nome = item.nome;
      e.nota = viagem(item.m);
      if (cfg.novo) cfg.novo(e);
      return e;
    }
    o.entram = [];
    o.entrar = function (item) {
      var e = novo(item);
      o.saem = o.saem.filter(function (cpf) { return cpf !== item.cpf; });
      o.entram.push(e);
      mudou(o);
      o.lista.abrir(e.chave);
    };

    /* a lixeira */
    o.tirar = function (chave) {
      var e = achar(o.entram, chave);
      if (e) {
        o.entram.splice(o.entram.indexOf(e), 1);
        o.saem.push(e.cpf);
      }
      mudou(o);
    };

    /* o horário embaixo do nome: os campos e o banco de horas */
    o.horario = function (chave, lugar) {
      var e = achar(o.entram, chave);
      if (!e) return;
      if (cfg.noHorario) cfg.noHorario(e, lugar, desenharHorario); else desenharHorario(e, lugar);
    };
    function desenharHorario(x, lugar) {
      function desenhar() {
        var cartao = A().cartaoDaEntrada(x, mudouHora);
        if (!cartao) return;
        lugar.textContent = '';
        lugar.appendChild(cartao);
      }
      function mudouHora() {
        A().conferirEntrada(x);
        mudou(o);
        desenhar();
      }
      desenhar();
    }

    /* ---------- o rascunho ---------- */

    o.passos = function () {
      var fns = [], travado = false, r = api().rascunho;
      o.saem.forEach(function (cpf) {
        fns.push(function () { r().pontuais = r().pontuais.filter(function (p) { return p.cpf !== cpf; }); });
      });
      o.entram.forEach(function (e) {
        if (!e.ok) travado = true;
        fns.push(function () {
          api().aplicarColocacao({ cpf: e.cpf, periodos: e.valido.map(copiar), sistema: true, refazer: true, pontual: { contabilizar: e.banco === 'sim' } });
        });
        if (cfg.aoRascunho && cfg.aoRascunho(e, fns)) travado = true;
      });
      return { fns: fns, travado: travado };
    };

    /* falta responder alguma coisa? (o horário de quem entra vale o último que cabia) */
    function faltaEm(x) { return !!(cfg.aoRascunho && cfg.aoRascunho(x, [])); }
    o.pelaMetade = function () { return o.entram.some(faltaEm); };
    o.postosEmFalta = function () { return []; };
    /* o que falta e está fechado embaixo de um nome abre */
    o.abrirFalta = function () {
      var x = o.entram.filter(faltaEm)[0];
      if (x && o.lista.aberta() !== x.chave) o.lista.abrir(x.chave);
    };
    /* o X e o Esc: quem entrou sai da célula */
    o.limpar = function (desistir) {
      if (desistir && !cfg.estagio) o.entram.forEach(function (e) { RW.escalasDiaNaGrade.tirarNova(o.uid, o.iso, e.cpf); });
    };
    /* a linha de quem entra na célula, com o horário do rascunho, até a leitura chegar (o estagiário aparece pela prévia do
       dia, já no posto dele) */
    if (!cfg.estagio) o.repor = function () {
      o.saem.forEach(function (cpf) { RW.escalasDiaNaGrade.tirarNova(o.uid, o.iso, cpf); });
      o.entram.forEach(function (e) {
        RW.escalasDiaNaGrade.porNova(o.uid, o.iso, { cpf: e.cpf, grad: e.grad, nome: e.nome, rg: e.item.m.rg,
          periodos: e.valido.map(function (p) { return { inicio: p.hi, fim: p.hf }; }) });
      });
    };

    /* os nomes do campo, nos grupos dados ([{ titulo, itens, aberto }]): quem pode entrar e, no fim do grupo, apagados,
       quem não pode (as 24 h ocupadas ou já adicionado aqui); o número do grupo conta só quem pode */
    o.nomesDe = function (grupos) {
      var lista = [];
      grupos.forEach(function (g) {
        var itens = g.itens.filter(function (it) {
          return !!it.m && !!it.m.estagio === !!cfg.estagio && !o.entram.some(function (e) { return e.cpf === it.cpf; });
        });
        var podem = itens.filter(function (it) { return !it.inativo; });
        var titulo = { titulo: g.titulo, conta: podem.length };
        if (typeof g.aberto === 'boolean') titulo.aberto = g.aberto;
        if (itens.length) lista = lista.concat([titulo], podem, itens.filter(function (it) { return it.inativo; }));
      });
      return lista;
    };
  }

  /* a nota vermelha de quem tem autorização de viagem no dia (não impede) */
  function viagem(m) {
    var nota = m && m.viagem ? RW.tpl('tpl-escala-nota') : null;
    if (!nota) return null;
    nota.classList.add('nota--erro');
    nota.querySelector('.nota-texto').textContent = msg().viagemNoDia(m.viagem.destinos);
    return nota;
  }

  RW.escalasCelulaLista = { abrir: abrir, doDia: doDia, mudou: mudou, aplicar: aplicar, viagem: viagem };
})();
