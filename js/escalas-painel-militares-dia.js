/* ============================================================
   ESCALAS — o Editar os militares do dia, no painel do dia (só admin)
   A lista de quem está no dia, no lugar das funções
   (escalas-painel-editar.js › mostrarMilitares), com o Voltar para as
   funções no alto e um bloco por grupo, só os que valem no dia: a
   Guarnição, o Por troca, o Só neste dia (os três do
   escalas-celula-servico-caixa.js), a Extrajornada
   (escalas-celula-extra.js) e os Estagiários
   (escalas-celula-estagiario-caixa.js). Cada nome com o horário e o Dar
   folga ou a lixeira (componente geral-lista-dia), e o Adicionar no
   título do bloco. O Por troca fica sempre à vista: uma caixinha por
   troca, a mesma do Editar as trocas da grade (escalas-trocas-do-dia.js),
   com o Editar a troca e a lixeira (o Cancelar a troca, na caixa
   embaixo dela); o Adicionar dele é o Registrar troca de serviço (o
   formulário da troca, ali mesmo).
   - O horário, o Dar folga, o Adicionar e a lixeira (quando há
     pergunta) abrem a caixa 2 da célula da grade, com o mesmo código,
     embaixo do botão (escalas-painel-ao-lado-caixa.js › naLista): o
     clique fora guarda, o X e o Esc desistem, e cada caixa é um passo
     do Desfazer. A lixeira sem pergunta tira na hora.
   - Com a folga aberta, o nome já aparece riscado, e o botão vira
     Cancelar, que desiste dela; o da folga já dada a cancela.
   - A extra de quem não pode mexer nela: só os nomes.
   A lista se refaz com a leitura do dia, como as funções; o bloco da
   extra, também quando o mês dela chega ou muda.
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasPainelMilitaresDia.montar(corpo)
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  /* a lista na tela: { el (o Voltar), blocos (por nome: { el, lista, linhas, adicionar }), emFolga (a chave de quem está com
     a caixa da folga aberta) } */
  var tela = null;

  function ed() { return RW.escalasPainelEditar.sub; }
  function A() { return RW.escalasCelulaAcoes; }
  function S() { return RW.escalasCelulaServicoCaixa; }
  function E() { return RW.escalasCelulaEstagiarioCaixa; }
  function X() { return RW.escalasCelulaExtra; }
  function M() { return RW.mensagens.escala.listasDoDia; }
  function nomeDe(x) { return ((x.grad || '') + ' ' + (x.nome || '')).trim(); }
  function dia() { return { unidadeId: ed().unidadeId(), iso: ed().iso() }; }

  /* ---------- o que cada bloco tem ---------- */

  /* { titulo, linhas, vale (aparece), adicionar (o botão do título: { titulo, fazer(botao, c) }) } */
  var BLOCOS = {
    guarnicao: function () { return doServico('guarnicao', M().grupoGuarnicao((ed().dados() || {}).guarnicao)); },
    troca: function () {
      var b = doServico('troca', M().grupoTroca);
      b.vale = true;
      b.adicionar = { titulo: M().registrarTroca, direto: function () { ed().registrarTroca(); } };
      return b;
    },
    dia: function () {
      var b = doServico('dia', M().grupoDia);
      b.vale = true;
      b.adicionar = { titulo: M().adicionarDia, fazer: function (botao, c) { S().adicionar(botao, c); } };
      return b;
    },
    extra: function () {
      var x = X().doDia(dia(), ed().dados());
      return { titulo: RW.mensagens.escala.blocoExtra, linhas: x.linhas, vale: x.linhas.length > 0 || x.adiciona,
        adicionar: x.adiciona ? { titulo: RW.mensagens.extrajornada.org.adicionarNoDia, fazer: function (botao, c) { X().adicionarUm(botao, c); } } : null };
    },
    estagiarios: function () {
      var linhas = E().linhas(), estagio = ((ed().dados() || {}).estagios_unidade || []).length > 0;
      return { titulo: RW.mensagens.escala.blocoEstagiarios, linhas: linhas, vale: linhas.length > 0 || estagio,
        adicionar: estagio ? { titulo: M().adicionarEstagiario, fazer: function (botao, c) { E().adicionar(botao, c); } } : null };
    }
  };
  function doServico(nome, titulo) {
    var linhas = S().doDia().filter(function (l) { return l.bloco === nome; });
    return { titulo: titulo, linhas: linhas, vale: linhas.length > 0 };
  }

  /* ---------- os cliques ---------- */

  function achar(b, chave) { return b.linhas.filter(function (l) { return l.chave === chave; })[0] || null; }
  function linhaDo(botao) { return botao.closest('.lista-dia-linha'); }
  /* a caixa embaixo do botão de um nome */
  function abrir(botao, l, titulo, fazer, aoFechar) {
    var cpf = l.de ? l.de.cpf : l.chave;
    RW.escalasPainelAoLadoCaixa.naLista(botao, { militar: { cpf: cpf, grad: l.grad, nome: l.nome, periodos: l.horas }, titulo: titulo,
      depois: linhaDo(botao), aoFechar: aoFechar }, fazer);
  }

  function horario(nome, l, botao) {
    abrir(botao, l, M().horarioDo(nomeDe(l)), function (c) {
      if (nome === 'estagiarios') E().horario(botao, c, l.de.cpf);
      else A().fazer(nome === 'extra' ? 'extra-horario' : 'horario-dia', botao, c);
    });
  }
  function remover(nome, l, botao) {
    abrir(botao, l, RW.mensagens.geral.listaDia.remover(nomeDe(l)), function (c) {
      A().fazer(nome === 'extra' ? 'extra-remover' : 'remover-dia', botao, c);
    });
  }

  /* o botão escrito: o Dar folga, com a caixa dela aberta o Cancelar (desiste), e o Cancelar da folga já dada */
  function folga(b, l, botao) {
    var t = tela, AL = RW.escalasPainelAoLado;
    if (t.emFolga === l.chave) { if (AL.abertoEm(botao)) AL.fechar('desistir'); return; }
    if (l.de.dada) { cancelarFolga(l.de); return; }
    abrir(botao, l, M().folgaDo(nomeDe(l)), function (c) {
      A().perguntarSaida(botao, c, l.de.daFolga, l.de.comHorario);
      if (!AL.abertoEm(botao)) return;
      t.emFolga = l.chave;
      b.lista.refazer();
    }, function (modo) {
      t.emFolga = null;
      if (modo === 'desistir') b.lista.refazer();   // senão, a lista toda se refaz com o dia como vai ficar
    });
  }
  /* a lixeira da caixinha de uma troca: o Cancelar a troca, na caixa embaixo dela (com o título dela, na linha do X) */
  function cancelarTroca(t, botao) {
    var m = t.militar;
    RW.escalasPainelAoLadoCaixa.naLista(botao, { militar: { cpf: m.cpf, grad: m.grad, nome: m.nome, periodos: [] },
      depois: botao.closest('.escala-troca-dia-cabeca') },
    function (c) { RW.escalasCelulaCancelarTroca.abrir(botao, c, { trocas: [t], militar: m, semEditar: true }); });
  }

  /* a gravada (com a extra dele por cima dela, confirma antes) ou a que está só no rascunho */
  function cancelarFolga(f) {
    if (!f.gravada) {
      ed().mudar(function () { var r = ed().rascunho(); r.folgas = r.folgas.filter(function (x) { return x.cpf !== f.cpf; }); });
      return;
    }
    RW.escalasPainelLinhaMenu.confirmarCancelarFolga({ lancamento_id: f.id, extra: f.extra }, function () {
      ed().mudar(function () { ed().cancelarFolga(f.id); });
    });
  }

  /* ---------- a lista ---------- */

  function criarBloco(t, nome) {
    var b = { el: RW.tpl('tpl-escala-militares-bloco'), linhas: [], adicionar: null };
    var botao = b.el.querySelector('.escala-militares-adicionar');
    function comLinha(fazer) {
      return function (chave, clicado) { var l = achar(b, chave); if (l && ed().livre() && !ed().carregando()) fazer(l, clicado); };
    }
    botao.addEventListener('click', function () {
      if (!b.adicionar || !ed().livre() || ed().carregando()) return;
      if (b.adicionar.direto) { b.adicionar.direto(); return; }
      RW.escalasPainelAoLadoCaixa.naLista(botao, { depois: b.el.querySelector('.escala-militares-cabeca') },
        function (c) { b.adicionar.fazer(botao, c); });
    });
    var op = {
      soLinhas: true,
      /* com a caixa da folga aberta, o nome dele já riscado, com o Cancelar */
      linhas: function () {
        return b.linhas.map(function (l) { return t.emFolga === l.chave ? Object.assign({}, l, S().deFolga(l)) : l; });
      },
      aoAbrirHorario: comLinha(function (l, clicado) { horario(nome, l, clicado); }),
      aoRemover: comLinha(function (l, clicado) { remover(nome, l, clicado); }),
      aoAcao: comLinha(function (l, clicado) { folga(b, l, clicado); })
    };
    /* o Por troca: as caixinhas das trocas (o Registrar troca abre o formulário, sem caixa) */
    if (nome === 'troca') {
      botao.removeAttribute('aria-haspopup');
      botao.removeAttribute('aria-expanded');
      op.aoEditar = function (esta) { if (ed().livre() && !ed().carregando()) RW.escalasCelulaCancelarTroca.editar(esta); };
      op.aoCancelar = function (troca, clicado) { if (ed().livre() && !ed().carregando()) cancelarTroca(troca, clicado); };
      b.lista = RW.escalasTrocasDoDia.criar(op);
    } else b.lista = RW.listaDia.criar(op);
    b.el.appendChild(b.lista.el);
    /* o bloco, pelo dia (ou pelo mês da extra) de agora */
    b.refazer = function () {
      var x = BLOCOS[nome]();
      b.linhas = x.linhas;
      b.adicionar = x.adicionar || null;
      b.el.classList.toggle('oculto', !x.vale);
      b.el.querySelector('.rotulo-secao').textContent = x.titulo;
      botao.classList.toggle('oculto', !b.adicionar);
      if (b.adicionar) botao.setAttribute('aria-label', b.adicionar.titulo);
      b.lista.refazer();
    };
    b.refazer();
    return b;
  }

  function montar(corpo) {
    var t = tela = { el: RW.tpl('tpl-escala-militares-voltar'), blocos: {}, emFolga: null }, d = dia();
    t.el.addEventListener('click', function () { ed().militares(false); });
    corpo.appendChild(t.el);
    Object.keys(BLOCOS).forEach(function (nome) {
      t.blocos[nome] = criarBloco(t, nome);
      corpo.appendChild(t.blocos[nome].el);
    });
    /* os nomes do Adicionar e o mês da extra já começam a ser lidos (o que já foi lido fica) */
    RW.escalasDados.adiantarListas(d.unidadeId, d.iso, { disponiveis: true });
    X().adiantar(d).then(refazerExtra);
  }

  /* o mês da extra chegou ou o rascunho dele mudou */
  function refazerExtra() {
    if (tela && tela.el.isConnected && ed().livre()) tela.blocos.extra.refazer();
  }
  RW.extrajornadaCelula.aoRedesenhar(refazerExtra);

  RW.escalasPainelMilitaresDia = { montar: montar };
})();
