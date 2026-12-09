/* ============================================================
   ESCALAS — as listas de quem está no dia, na caixa 2
   O que elas têm em comum: as do serviço do dia da grade
   (escalas-celula-servico-lista.js), o Adicionar neste dia
   (escalas-celula-servico-caixa.js), os estagiários
   (escalas-celula-estagiario-caixa.js) e a guarnição
   (escalas-celula-guarnicao-caixa.js), as três no componente
   geral-lista-dia, com o campo de adicionar no alto, na grade e ao lado
   do menu do painel do dia. A caixa fica aberta depois de cada mudança:
   o rascunho volta a como estava ao abrir e recebe tudo o que foi feito
   nela (um passo só do Desfazer); com pergunta sem resposta, o Salvar
   fica desligado e o clique fora não fecha; o X e o Esc desistem de
   tudo.
   - abrir: a caixa 2 com a lista e o campo; abrirUm: só o que abre no
     horário de um deles. Cada lista é um objeto o: { titulo, soNovos
     (o Adicionar: só quem entra, um por vez, com os nomes à vista até
     escolher), semCampo (só a lista), criarLista() (a lista no lugar da
     geral-lista-dia: { el, refazer, abrir, aberta }), base (quem estava
     ao abrir), entram, leitura() (a Promise dos nomes do campo),
     nomes(), entrar(item), linhas(), tirar(chave), horario(chave,
     lugar), agir(chave) (o botão escrito), passos() (o que vai ao
     rascunho: { fns, travado }), pelaMetade(), abrirFalta(),
     postosEmFalta(), limpar(desistir) (o que ficou sem resposta sai),
     repor() (as linhas de quem entra na célula), aoTerminar(modo) (a
     caixa termina) }.
   - doDia: o que o serviço e os estagiários fazem igual (quem entra nas
     horas livres, quem sai, o horário embaixo do nome).
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasCelulaLista.{ abrir, abrirUm, doDia, noDia, mudou, aplicar, viagem }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var conta = 0;         // o id do campo de cada abertura
  var entraram = {};     // quem entrou por uma das listas, pelo dia e pelo CPF: o item do campo

  function api() { return RW.escalasPainelEditar.sub; }
  function A() { return RW.escalasCelulaAcoes; }
  function msg() { return RW.mensagens.escala; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function textoDo(botao) { var s = botao && botao.querySelector('span'); return s ? (s.innerText || s.textContent).trim() : ''; }
  function achar(lista, chave) { return lista.filter(function (x) { return x.chave === chave; })[0] || null; }

  /* ---------- a caixa ---------- */

  /* a caixa 2 com a lista o. cpf: quem já vem escolhido (o nome do Fora da escala); sem ele nos nomes do campo, o aviso */
  function abrir(botao, c, acao, o, cpf) {
    var a = c.a, campo = o.semCampo ? null : RW.tpl('tpl-escala-celula-campo');
    if (o.semCampo) {
      o.a = a;
      o.c = c;
      o.lista = o.criarLista ? o.criarLista()
        : RW.listaDia.criar({ titulo: o.titulo, linhas: o.linhas, aoRemover: o.tirar, aoHorario: o.horario, aoAcao: o.agir });
      if (o.lista) naCaixa(botao, c, acao, o);
      return;
    }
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
    o.lista = RW.listaDia.criar({ titulo: o.titulo, campo: campo, linhas: o.linhas, aoRemover: o.tirar, aoHorario: o.horario, aoAcao: o.agir,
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

  /* só o que abre no horário de um deles (chave), sem o campo e sem os outros */
  function abrirUm(botao, c, acao, o, chave) {
    var el = RW.tpl('tpl-escala-celula-perguntas');
    if (!el) return;
    o.a = c.a;
    o.c = c;
    o.lista = { el: el, refazer: function () {}, abrir: function () {}, aberta: function () { return chave; } };
    naCaixa(botao, c, acao, o);
    o.horario(chave, el);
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
    if (o.aoTerminar) o.aoTerminar(modo);
    if (modo === 'largar' || !o.a.vivo) return;
    o.limpar(modo === 'desistir');
    if (modo !== 'desistir') aplicar(o);
  }

  /* ---------- quem está de serviço no dia (o serviço e os estagiários) ---------- */

  /* a linha de mil (militarDoDia) na lista, como o dia está ao abrir, com tudo o que ela faz já pronto (a leitura muda com
     a caixa aberta): o horário (sessao, escalas-painel-horario-dia.js; inicial: para voltar a ele) */
  function noDia(mil, opcoes) {
    var H = api().horas, sessao = RW.escalasPainelHorarioDia.criar(mil.cpf, opcoes);
    return { chave: mil.cpf, cpf: mil.cpf, grad: mil.grad, nome: mil.nome, novo: mil.pontual && !api().pontualGravado(mil.cpf),
      periodos: H.uniao(mil.janelas.filter(function (j) { return j.origem !== 'extra'; }).map(H.faixa)).map(H.periodo), sessao: sessao,
      inicial: sessao ? { periodo: copiar(sessao.est.periodo), banco: sessao.est.banco, motivo: sessao.est.motivo } : null,
      hora: null, sai: null };
  }

  /* o que as duas listas fazem igual, no o de cada uma. cfg = { estagio (só os estagiários, ou só os outros), novo(e) (quem
     entra ganha o que é da lista), noHorario(x, lugar, desenhar) (o que abre no clique do horário), aoRascunho(x, fns)
     (os passos a mais de cada um; devolve true quando falta resposta), sair(m) (a lixeira de quem estava; false: a do
     pontual) } */
  function doDia(o, cfg) {
    o.uid = api().unidadeId();
    o.iso = api().iso();
    o.saem = [];      // quem tinha entrado e saiu na caixa: a linha dele fica fora da célula
    o.leitura = function () { return RW.escalasDados.disponiveis(o.uid, o.iso, o.uid, null, false); };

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
    function chaveDe(cpf) { return o.uid + '|' + o.iso + '|' + cpf; }
    /* quem já entrou pela lista e a leitura do dia ainda não traz (a caixa aberta de novo em seguida), pelo rascunho */
    o.entram = (o.soNovos ? [] : api().rascunho().pontuais || []).filter(function (p) {
      var item = entraram[chaveDe(p.cpf)], mil = api().militarDoDia(p.cpf);
      return !!item && !!item.m.estagio === !!cfg.estagio && !(mil && mil.janelas.some(function (j) { return j.origem === 'pontual'; }));
    }).map(function (p) {
      var e = novo(entraram[chaveDe(p.cpf)]);
      if (e.livres.length !== p.periodos.length) e.livres = p.periodos.map(copiar);
      e.periodos = p.periodos.map(copiar);
      e.valido = p.periodos.map(copiar);
      if (e.banco) e.banco = p.contabilizar ? 'sim' : 'nao';
      e.antes = true;
      return e;
    });
    o.entrar = function (item) {
      var m = o.base.filter(function (x) { return x.cpf === item.cpf && x.sai; })[0];
      if (m) { m.sai = null; mudou(o); return; }
      var e = novo(item);
      entraram[chaveDe(item.cpf)] = item;
      o.saem = o.saem.filter(function (cpf) { return cpf !== item.cpf; });
      o.entram.push(e);
      mudou(o);
      o.lista.abrir(e.chave);
    };

    /* a lixeira */
    o.tirar = function (chave) {
      var e = achar(o.entram, chave), m = e ? null : achar(o.base, chave);
      if (e) {
        o.entram.splice(o.entram.indexOf(e), 1);
        o.saem.push(e.cpf);
      } else if (m) {
        m.hora = null;
        if (!cfg.sair || !cfg.sair(m)) sair(m);
      }
      mudou(o);
    };
    /* o pontual (m.saida, a análise do Remover deste dia): sai, ou antes responde se as horas saem do banco */
    function sair(m) {
      var r = m.saida;
      if (r.tipo !== 'pontual') { m.sai = { aplicar: r.aplicar }; return; }
      var s = m.sai = { falta: true, pergunta: RW.tpl('tpl-escala-celula-pergunta') };
      A().pergunta(s.pergunta, { texto: r.texto, sim: r.sim, nao: r.nao, naoPrimeiro: false, escolha: null }, function (v) {
        s.falta = false;
        s.aplicar = function () { r.aplicar(v); };
        mudou(o);
      });
    }

    /* o horário embaixo do nome: o de quem entra (os campos e o banco de horas) ou o do serviço de quem está (o do Mudar o
       horário do serviço) */
    o.horario = function (chave, lugar) {
      var e = achar(o.entram, chave), x = e || achar(o.base, chave);
      if (!x) return;
      if (cfg.noHorario) cfg.noHorario(x, lugar, desenharHorario); else desenharHorario(x, lugar);
    };
    function desenharHorario(x, lugar) {
      var h = null;
      if (!x.item) {
        if (!x.sessao) return;
        h = x.hora || comecarHora(x);
      }
      function desenhar() {
        var cartao = h ? RW.tpl('tpl-escala-celula-cartao') : A().cartaoDaEntrada(x, mudouHora);
        if (!cartao) return;
        if (h) {
          A().horarioNoCartao(cartao, x.sessao, o.iso, mudouHora, { valor: x.sessao.est.motivo, aoEnter: function () { o.c.fecharTudo(); },
            aoMudar: function (t) { x.sessao.est.motivo = t; aplicar(o); } });
        }
        lugar.textContent = '';
        lugar.appendChild(cartao);
      }
      function mudouHora() {
        if (!h) A().conferirEntrada(x);
        else {
          x.hora = h;
          if (x.sessao.calcular().ok) h.valido = copiar(x.sessao.est.periodo);
        }
        mudou(o);
        desenhar();
      }
      /* as horas livres chegam com os campos à vista */
      if (h && !x.livres) {
        x.livres = true;
        x.sessao.lerLivres(function () { if (o.lista.aberta() === x.chave && lugar.isConnected) desenhar(); });
      }
      desenhar();
    }
    /* o horário dele, como estava ao abrir a caixa */
    function comecarHora(x) {
      var i = x.inicial;
      x.sessao.est.periodo = copiar(i.periodo);
      x.sessao.est.banco = i.banco;
      x.sessao.est.motivo = i.motivo;
      return { valido: copiar(i.periodo) };
    }

    /* ---------- o rascunho ---------- */

    o.passos = function () {
      var fns = [], travado = false, r = api().rascunho;
      o.saem.forEach(function (cpf) {
        fns.push(function () { r().pontuais = r().pontuais.filter(function (p) { return p.cpf !== cpf; }); });
      });
      o.base.forEach(function (m) {
        if (m.sai) {
          if (m.sai.falta) travado = true; else fns.push(m.sai.aplicar);
          return;
        }
        if (m.hora) {
          var resp = m.sessao.resposta();
          if (resp.travado) travado = true;
          if (resp.fn) fns.push(resp.fn);
        }
        if (cfg.aoRascunho && cfg.aoRascunho(m, fns)) travado = true;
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

    /* falta responder alguma coisa? (o horário de quem está, fora de onde ele pode ficar; o de quem entra vale o último que
       cabia) */
    function faltaEm(x) {
      return !!(x.sai && x.sai.falta) || (!!x.hora && !x.sai && x.sessao.resposta().travado) || !!(cfg.aoRascunho && !x.sai && cfg.aoRascunho(x, []));
    }
    o.pelaMetade = function () { return o.base.concat(o.entram).some(faltaEm); };
    o.postosEmFalta = function () { return []; };
    /* o que falta e está fechado embaixo de um nome abre (a pergunta de quem sai já está à vista) */
    o.abrirFalta = function () {
      var x = o.base.concat(o.entram).filter(function (y) { return faltaEm(y) && !y.sai; })[0];
      if (x && o.lista.aberta() !== (x.chaveAberta || x.chave)) o.lista.abrir(x.chaveAberta || x.chave);
    };
    o.limpar = function (desistir) {
      if (desistir) {
        if (!cfg.estagio) o.entram.forEach(function (e) { if (!e.antes) RW.escalasDiaNaGrade.tirarNova(o.uid, o.iso, e.cpf); });
        return;
      }
      o.base.forEach(function (m) {
        if (m.sai && m.sai.falta) m.sai = null;
        if (m.hora && m.sessao.resposta().travado) m.hora = null;
      });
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

    /* os nomes do campo: quem saiu na caixa, que volta como estava, e os que têm horas livres no dia, nos grupos dados
       ([{ titulo, itens }]) */
    o.nomesDe = function (grupos) {
      var lista = o.base.filter(function (m) { return m.sai; }).map(function (m) { return { cpf: m.cpf, grad: m.grad, nome: m.nome, info: '' }; });
      grupos.forEach(function (g) {
        var itens = g.itens.filter(function (it) {
          return !!it.m && !!it.m.estagio === !!cfg.estagio && !o.entram.some(function (e) { return e.cpf === it.cpf; })
            && !o.base.some(function (m) { return m.cpf === it.cpf && m.sai; });
        });
        if (itens.length) lista = lista.concat([{ titulo: g.titulo }], itens);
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

  RW.escalasCelulaLista = { abrir: abrir, abrirUm: abrirUm, doDia: doDia, noDia: noDia, mudou: mudou, aplicar: aplicar, viagem: viagem };
})();
