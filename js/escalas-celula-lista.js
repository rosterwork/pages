/* ============================================================
   ESCALAS — as listas do menu do dia, na caixa 2
   O que elas têm em comum: De serviço (escalas-celula-servico-caixa.js),
   Estagiários (escalas-celula-estagiario-caixa.js), o Adicionar neste
   dia do Fora da escala (o mesmo arquivo do De serviço) e o Adicionar
   militar à guarnição (escalas-celula-guarnicao-caixa.js), no
   componente geral-lista-dia, com o campo de adicionar no alto, na
   grade e ao lado do menu do painel do dia. As duas primeiras mostram
   quem está no dia, com a caixa de marcar, e recebem vários; as outras
   duas, só quem entra, um por vez, com os nomes à vista até escolher
   (soNovos). A caixa fica aberta depois de cada mudança:
   o rascunho volta a como estava ao abrir e recebe tudo o que foi feito
   nela (um passo só do Desfazer); com pergunta sem resposta, o Salvar
   fica desligado e o clique fora não fecha; o X e o Esc desistem de
   tudo.
   - abrir: a caixa 2 com a lista e o campo. Cada lista é um objeto o:
     { titulo, soNovos, mensagem (a do campo), base (quem estava ao
     abrir), entram, leitura() (a Promise dos nomes do campo), nomes(),
     entrar(item), linhas(), tirar(chave), marcar(chave, sim) e
     menu(chave) (a lista de marcar: a caixa e o nome de quem tem o
     menu), horario(chave, lugar), passos() (o que vai ao rascunho:
     { fns, travado }), pelaMetade(), abrirFalta(), postosEmFalta(),
     limpar(desistir) (o que ficou sem resposta sai), repor() (as linhas
     de quem entra na célula) }.
   - doDia: o que De serviço e Estagiários fazem igual (quem entra nas
     horas livres, quem está e sai, o horário embaixo do nome); noDia, a
     linha de quem já está no dia.
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasCelulaLista.{ abrir, doDia, noDia, mudou, aplicar, viagem }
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
    var a = c.a, campo = RW.tpl('tpl-escala-celula-campo');
    if (!campo) return;
    var inp = campo.querySelector('input'), textos = RW.mensagens.geral.listaDia;
    inp.id = 'escala-celula-lista-campo-' + (++conta);
    o.a = a;
    o.c = c;
    o.combo = RW.comboMilitar.criar(inp, campo.querySelector('.dropdown-menu'), {
      atual: function () { return null; },
      aoEscolher: o.entrar,
      textos: { semNinguem: msg().linha.ninguemDisponivel, filtroVazio: msg().ninguemEncontrado, vazio: o.mensagem || (o.soNovos && !RW.celular() ? textos.pesquisar : textos.adicionar) }
    });
    o.lista = RW.listaDia.criar({ titulo: o.titulo, campo: campo, linhas: o.linhas, aoRemover: o.tirar, aoHorario: o.horario,
      umPorVez: !!o.soNovos, aoMarcar: o.marcar, aoMenu: o.menu });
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

  /* ---------- quem está e quem entra no dia (o serviço e os estagiários) ---------- */

  /* a linha de mil (militarDoDia) na lista, como o dia está ao abrir, com tudo o que ela faz já pronto (a leitura muda com
     a caixa aberta): o horário (sessao, escalas-painel-horario-dia.js; inicial: para voltar a ele) */
  function noDia(mil, opcoes) {
    var H = api().horas, sessao = RW.escalasPainelHorarioDia.criar(mil.cpf, opcoes);
    return { chave: mil.cpf, cpf: mil.cpf, grad: mil.grad, nome: mil.nome, novo: mil.pontual && !api().pontualGravado(mil.cpf),
      periodos: H.uniao(mil.janelas.filter(function (j) { return j.origem !== 'extra'; }).map(H.faixa)).map(H.periodo), sessao: sessao,
      inicial: sessao ? { periodos: sessao.est.periodos.map(copiar), banco: sessao.est.banco, motivo: sessao.est.motivo } : null,
      hora: null, sai: null };
  }

  /* o que as duas listas fazem igual, no o de cada uma (base vazia: só quem entra). cfg = { estagio (só os estagiários, ou
     só os outros), novo(e) (quem entra ganha o que é da lista), noHorario(x, lugar, desenhar) (o que abre no clique do
     nome), aoRascunho(x, fns) (os passos a mais de cada um; devolve true quando falta resposta), sair(m) (desmarcar quem
     estava; false: o do pontual) } */
  function doDia(o, cfg) {
    o.uid = api().unidadeId();
    o.iso = api().iso();
    o.saem = [];      // quem tinha entrado e saiu na caixa: a linha dele fica fora da célula
    o.leitura = function () { return RW.escalasDados.disponiveis(o.uid, o.iso, o.uid, null, false, false, true); };

    /* quem entra: nas horas livres dele, com o Contabilizar marcado, e o horário aberto embaixo */
    function novo(item) {
      var e = A().entradaDe(item, !!cfg.estagio);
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
    /* na lista de marcar, quem já entrou por ela e a leitura do dia ainda não traz (a caixa aberta de novo em seguida), pelo
       rascunho */
    o.entram = !o.marcar ? [] : (api().rascunho().pontuais || []).filter(function (p) {
      var item = entraram[chaveDe(p.cpf)], mil = api().militarDoDia(p.cpf);
      return !!item && !!p.estagio_id === !!cfg.estagio && !(mil && mil.janelas.some(function (j) { return j.origem === 'pontual'; }));
    }).map(function (p) {
      var e = novo(entraram[chaveDe(p.cpf)]);
      e.periodos = p.periodos.map(copiar);
      e.valido = p.periodos.map(copiar);
      if (e.banco) e.banco = p.contabilizar ? 'sim' : 'nao';
      e.antes = true;
      return e;
    });
    /* quem tinha saído na caixa volta como estava */
    function voltar(item) {
      var m = o.base.filter(function (x) { return x.cpf === item.cpf && x.sai; })[0];
      if (m) m.sai = null;
      return !!m;
    }
    o.entrar = function (item) {
      if (voltar(item)) { mudou(o); return; }
      var e = novo(item);
      entraram[chaveDe(item.cpf)] = item;
      o.saem = o.saem.filter(function (cpf) { return cpf !== item.cpf; });
      o.entram.push(e);
      mudou(o);
      o.lista.abrir(e.chave);
    };

    /* tirar: quem entrou some; quem estava sai (a lixeira ou a caixa desmarcada) */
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
      /* com pergunta, ela abre embaixo do nome */
      if (m && m.sai && m.sai.desenhar) o.lista.abrir(m.chave);
      else if (m && o.lista.aberta() === m.chave) o.lista.fechar();
    };
    /* o pontual (m.saida, a análise do Remover deste dia): sai, ou antes responde se as horas saem do banco */
    function sair(m) {
      var r = m.saida;
      if (!r) return;
      if (r.tipo !== 'pontual') { m.sai = { aplicar: r.aplicar }; return; }
      var s = m.sai = { falta: true, escolha: r.padrao || null, desenhar: function (lugar) {
        var el = RW.tpl('tpl-escala-celula-pergunta');
        if (!el) return;
        A().pergunta(el, { texto: r.texto, sim: r.sim, nao: r.nao, naoPrimeiro: false, escolha: s.escolha }, function (v) {
          s.falta = false;
          s.escolha = v;
          s.aplicar = function () { r.aplicar(v); };
          mudou(o);
        });
        lugar.textContent = '';
        lugar.appendChild(el);
      } };
    }

    /* o que abre embaixo do nome: a pergunta de quem sai, o horário de quem entra (os campos e o banco de horas) ou o do
       serviço de quem está (o do Mudar o horário do serviço) */
    o.horario = function (chave, lugar) {
      var x = achar(o.entram, chave) || achar(o.base, chave);
      if (!x) return;
      if (x.sai) { if (x.sai.desenhar) x.sai.desenhar(lugar); return; }
      if (cfg.noHorario) cfg.noHorario(x, lugar, desenharHorario); else desenharHorario(x, lugar);
    };
    function desenharHorario(x, lugar) {
      var h = null;
      if (!x.item) {
        if (!x.sessao) return;
        h = x.hora || comecarHora(x);
      }
      function desenhar(oQue) {
        var cartao = h ? RW.tpl('tpl-escala-celula-cartao') : A().cartaoDaEntrada(x, mudouHora);
        if (!cartao) return;
        if (h) {
          A().horarioNoCartao(cartao, x.sessao, o.iso, mudouHora, { valor: x.sessao.est.motivo, aoEnter: function () { o.c.fecharTudo(); },
            aoMudar: function (t) { x.sessao.est.motivo = t; aplicar(o); } });
        }
        A().porCartao(lugar, cartao, oQue);
      }
      function mudouHora(oQue) {
        if (h) {
          x.hora = h;
          if (x.sessao.calcular().ok) h.valido = x.sessao.est.periodos.map(copiar);
        }
        mudou(o);
        desenhar(oQue);
      }
      /* as horas livres chegam com a lista à vista */
      if (h && !x.lidas) {
        x.lidas = true;
        x.sessao.lerLivres(function () { if (o.lista.aberta() === x.chave && lugar.isConnected) desenhar(); });
      }
      desenhar();
    }
    /* o horário dele, como estava ao abrir a caixa */
    function comecarHora(x) {
      var i = x.inicial;
      x.sessao.est.periodos = i.periodos.map(copiar);
      x.sessao.est.banco = i.banco;
      x.sessao.est.motivo = i.motivo;
      return { valido: i.periodos.map(copiar) };
    }

    /* ---------- o rascunho ---------- */

    o.passos = function () {
      var fns = [], travado = false, r = api().rascunho;
      o.saem.forEach(function (cpf) {
        fns.push(function () { r().pontuais = r().pontuais.filter(function (p) { return p.cpf !== cpf; }); });
      });
      o.base.forEach(function (m) {
        if (m.sai) {
          if (m.sai.falta) travado = true;
          if (m.sai.aplicar) fns.push(m.sai.aplicar);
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
        fns.push(function () {
          api().aplicarColocacao({ cpf: e.cpf, periodos: e.valido.map(copiar), sistema: true, refazer: true,
            pontual: { contabilizar: e.banco === 'sim', estagio_id: cfg.estagio ? e.item.m.estagio_id : null } });
        });
        if (cfg.aoRascunho && cfg.aoRascunho(e, fns)) travado = true;
      });
      return { fns: fns, travado: travado };
    };

    /* falta responder alguma coisa? (a pergunta de quem sai; a do horário de quem está) */
    function faltaEm(x) {
      if (x.sai) return !!x.sai.falta;
      return (!!x.hora && x.sessao.resposta().travado) || !!(cfg.aoRascunho && cfg.aoRascunho(x, []));
    }
    o.pelaMetade = function () { return o.base.concat(o.entram).some(faltaEm); };
    o.postosEmFalta = function () { return []; };
    /* o que falta e está fechado embaixo de um nome abre */
    o.abrirFalta = function () {
      var todos = o.base.concat(o.entram).filter(faltaEm);
      if (todos.length && !todos.some(function (x) { return x.chave === o.lista.aberta(); })) o.lista.abrir(todos[0].chave);
    };
    /* o X e o Esc: quem entrou sai da célula; ao fechar, o que ficou sem resposta volta a como estava */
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

    /* quem já entrou pela caixa sai do campo */
    function naLista(cpf) { return o.entram.some(function (e) { return e.cpf === cpf; }); }
    /* os nomes do campo, nos grupos dados ([{ titulo, itens, aberto }]): nos estagiários, só quem participa de um estágio;
       nas outras, todos, menos quem faz só o estágio (so_estagio, Ajustes › Estágios). Quem pode entrar e, no fim do grupo,
       apagados, quem não pode (as 24 h ocupadas ou já adicionado aqui); o número do grupo conta só quem pode */
    o.nomesDe = function (grupos) {
      var lista = [];
      grupos.forEach(function (g) {
        var itens = g.itens.filter(function (it) {
          return !!it.m && (cfg.estagio ? !!it.m.estagio : !it.m.so_estagio) && !naLista(it.cpf);
        }).map(function (it) {
          var saiu = it.inativo && o.base.some(function (m) { return m.cpf === it.cpf && m.novo && m.sai; });
          return saiu ? Object.assign({}, it, { inativo: false }) : it;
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

  RW.escalasCelulaLista = { abrir: abrir, doDia: doDia, noDia: noDia, mudou: mudou, aplicar: aplicar, viagem: viagem };
})();
