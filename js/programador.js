/* ============================================================
   PROGRAMADOR — MENSAGENS (só programador)
   Liga as abas da página (Mensagens · Bugs · Erros · Guia visual; a
   aba Bugs mora em programador-bugs.js, a Erros em programador-erros.js
   e o Guia visual em programador-guia.js). Lista os recados (recados_listar), filtra
   por status, mostra o detalhe com o contexto e o bug ligado (no
   celular, em tela própria), permite mudar o status, editar/salvar
   assunto+mensagem, criar lembretes e criar um bug a partir da
   mensagem. Atualiza o selo do menu (RosterWork.recadosSelo).
   ============================================================ */
(function () {
  'use strict';
  window.RosterWork = window.RosterWork || {};
  window.RosterWork.paginas = window.RosterWork.paginas || {};

  var raiz = null;
  var recados = [];
  var filtro = 'todos';
  var selecionadoId = null;
  var abaAtual = 'mensagens';
  var tela = null;           /* as duas telas do celular (programador-telas.js) */
  var registroMudou = null;  /* o que está no corpo tem texto não salvo? (a função é de quem abriu) */
  var guardaLigada = false;  /* a guarda de saída conhece as Mensagens (uma vez só) */

  var SELO_STATUS = { nao_lido: 'selo--alerta', lido: '', resolvido: 'selo--sucesso' };

  function M() { return RosterWork.mensagens.programador; }
  function labelTipo(t) { return (M().tipos && M().tipos[t]) || t; }
  function labelStatus(s) { return (M().status && M().status[s]) || s; }
  function autorDe(rec) { return ((rec.autor_grad ? rec.autor_grad + ' ' : '') + (rec.autor_nome || '')).trim(); }

  /* ---------- carga ---------- */
  function iniciar(conteudo) {
    raiz = conteudo;
    filtro = 'todos';
    selecionadoId = null;
    abaAtual = 'mensagens';
    tela = RosterWork.programadorTelas.ligar(raiz.querySelector('[data-aba-painel="mensagens"]'), raiz.querySelector('#programador-voltar'), voltarALista);
    if (!guardaLigada && RosterWork.guardaSaida) { RosterWork.guardaSaida.registrar(textoNaoSalvo); guardaLigada = true; }
    ligarAbas();
    ligarFiltro();
    ligarNovo();
    if (RosterWork.programadorBugs) {
      RosterWork.programadorBugs.iniciar(conteudo, {
        aoMudarRecados: recarregarRecados,
        aoAbrirMensagem: abrirMensagem,
        aoMudarSubtitulo: atualizarSubtitulo
      });
    }
    if (RosterWork.programadorErros) RosterWork.programadorErros.iniciar(conteudo, { irParaAba: irParaAba, aoMudarSubtitulo: atualizarSubtitulo });
    if (RosterWork.programadorGuia) RosterWork.programadorGuia.iniciar(conteudo);
    return carregar();
  }

  /* ---------- abas da página ---------- */
  function ligarAbas() {
    var trilho = raiz.querySelector('#programador-abas');
    if (!trilho || !RosterWork.abas) return;
    RosterWork.abas.ligar(trilho, function (aba) {
      abaAtual = aba.getAttribute('data-aba') || 'mensagens';
      var paineis = raiz.querySelectorAll('[data-aba-painel]');
      for (var i = 0; i < paineis.length; i++) {
        paineis[i].classList.toggle('oculto', paineis[i].getAttribute('data-aba-painel') !== abaAtual);
      }
      if (abaAtual === 'guia' && RosterWork.programadorGuia) RosterWork.programadorGuia.mostrar();
      atualizarSubtitulo();
      RosterWork.programadorTelas.aoTrocarDeAba();
    });
  }

  /* troca de aba por código: o clique passa pelo mesmo caminho do mouse */
  function irParaAba(nome) {
    var botao = raiz.querySelector('#programador-abas .aba[data-aba="' + nome + '"]');
    if (botao && !botao.classList.contains('aba--ativa')) botao.click();
  }

  function carregar() {
    mostrarVazioDetalhe();
    return RosterWork.rpc('recados_listar').then(function (r) {
      recados = Array.isArray(r) ? r : [];
      renderLista();
      atualizarSubtitulo();
    }).catch(function () {
      recados = [];
      renderLista();
    });
  }

  function naoResolvidas() { return recados.filter(function (r) { return r.status !== 'resolvido'; }).length; }

  /* o número de cada aba é o do subtítulo dela (some no zero); o menu soma só Mensagens e Erros */
  function escreverContagem(id, n) {
    var s = raiz.querySelector(id);
    if (!s) return;
    s.textContent = n ? String(n) : '';
    s.classList.toggle('oculto', !n);
  }

  /* o subtítulo diz a aba aberta; os números das abas vão junto, a cada mudança */
  function atualizarSubtitulo() {
    escreverContagem('#programador-contagem-mensagens', naoResolvidas());
    if (RosterWork.programadorBugs) escreverContagem('#programador-contagem-bugs', RosterWork.programadorBugs.aCorrigir());
    if (RosterWork.programadorErros) escreverContagem('#programador-contagem-erros', RosterWork.programadorErros.novos());
    var sub = raiz.querySelector('.pagina-titulo-contagem');
    if (!sub) return;
    if (abaAtual === 'guia') { sub.textContent = ''; return; }
    if (abaAtual === 'bugs' && RosterWork.programadorBugs) {
      sub.textContent = RosterWork.programadorBugs.subtitulo();
      return;
    }
    if (abaAtual === 'erros' && RosterWork.programadorErros) { sub.textContent = RosterWork.programadorErros.subtitulo(); return; }
    var n = naoResolvidas();
    sub.textContent = n ? (n === 1 ? '1 não resolvida' : n + ' não resolvidas') : 'Tudo resolvido';
  }

  /* ---------- lista ---------- */
  function filtrados() {
    if (filtro === 'todos') return recados;
    return recados.filter(function (r) { return r.status === filtro; });
  }

  function renderLista() {
    var lista = raiz.querySelector('#programador-lista');
    if (!lista) return;
    lista.textContent = '';
    var itens = filtrados();
    if (!itens.length) {
      var vazio = RosterWork.tpl('tpl-programador-vazio');
      if (vazio) {
        var sp = vazio.querySelector('span');
        if (sp) sp.textContent = M().vazioLista;
        lista.appendChild(vazio);
      }
      return;
    }
    itens.forEach(function (rec) {
      var item = RosterWork.tpl('tpl-programador-item');
      if (!item) return;
      item.querySelector('.programador-item-assunto').textContent = rec.assunto || '';
      var selo = item.querySelector('.programador-item-selo');
      selo.textContent = labelStatus(rec.status);
      if (SELO_STATUS[rec.status]) selo.classList.add(SELO_STATUS[rec.status]);
      item.querySelector('.programador-item-tipo').textContent = labelTipo(rec.tipo);
      item.querySelector('.programador-item-autor').textContent = autorDe(rec);
      if (rec.id === selecionadoId) item.classList.add('lista-item--ativo');
      item.addEventListener('click', function () {
        if (rec.id === selecionadoId) return;   /* já aberta no detalhe */
        pedirTroca(function () { selecionar(rec.id); });
      });
      lista.appendChild(item);
    });
  }

  function recadoPorId(id) {
    for (var i = 0; i < recados.length; i++) if (recados[i].id === id) return recados[i];
    return null;
  }

  /* ---------- detalhe ---------- */
  function selecionar(id) {
    selecionadoId = id;
    renderLista();
    var rec = recadoPorId(id);
    var alvo = raiz.querySelector('#programador-detalhe');
    if (!alvo || !rec) return;
    alvo.textContent = '';
    var no = RosterWork.tpl('tpl-programador-detalhe');
    if (!no) return;

    var seloTipo = no.querySelector('.programador-detalhe-tipo');
    seloTipo.textContent = labelTipo(rec.tipo);
    if (rec.tipo === 'problema') seloTipo.classList.add('selo--alerta');
    else if (rec.tipo === 'lembrete') seloTipo.classList.add('selo--escuro');

    no.querySelector('.programador-detalhe-quando').textContent =
      (RosterWork.resumo && RosterWork.resumo.formatarQuando) ? RosterWork.resumo.formatarQuando(rec.criado_em) : '';
    no.querySelector('.programador-detalhe-autor').textContent = autorDe(rec);

    var inAssunto = no.querySelector('#programador-det-assunto');
    var inMensagem = no.querySelector('#programador-det-mensagem');
    inAssunto.value = rec.assunto || '';
    inMensagem.value = rec.mensagem || '';

    var trilho = no.querySelector('#programador-det-status');
    var abasStatus = trilho.querySelectorAll('.aba');
    abasStatus.forEach(function (b) {
      b.classList.toggle('aba--ativa', b.getAttribute('data-status') === rec.status);
      b.addEventListener('click', function () { mudarStatus(rec.id, b.getAttribute('data-status')); });
    });

    montarContexto(no, rec);
    montarBugLigado(no, rec);   /* a seção ainda no molde, antes de ir para a tela */

    var btnSalvar = no.querySelector('#programador-det-salvar');
    registroMudou = function () {
      return inAssunto.value.trim() !== (rec.assunto || '') || inMensagem.value.trim() !== (rec.mensagem || '').trim();
    };
    function revisar() {
      btnSalvar.disabled = !registroMudou() || !inAssunto.value.trim() || !inMensagem.value.trim();
    }
    inAssunto.addEventListener('input', revisar);
    inMensagem.addEventListener('input', revisar);
    btnSalvar.addEventListener('click', function () {
      salvarEdicao(rec, inAssunto.value.trim(), inMensagem.value.trim(), btnSalvar);
    });
    revisar();

    alvo.appendChild(no);
    tela.abrir(id);
  }

  function montarContexto(no, rec) {
    var sec = no.querySelector('.programador-detalhe-contexto');
    var lista = no.querySelector('#programador-det-contexto');
    var ctx = rec.contexto;
    if (!ctx || typeof ctx !== 'object') { sec.classList.add('oculto'); return; }
    lista.textContent = '';
    var rot = M().contexto || {};
    ['pagina', 'aba', 'unidades', 'tela', 'tema', 'navegador', 'url'].forEach(function (k) {
      var v = ctx[k];
      if (v == null || v === '') return;
      if (k === 'unidades') {
        v = Array.isArray(v) ? (v.length + (v.length === 1 ? ' unidade' : ' unidades')) : String(v);
      }
      var linha = RosterWork.tpl('tpl-programador-contexto-linha');
      if (!linha) return;
      linha.querySelector('.linha-info-rotulo').textContent = rot[k] || k;
      linha.querySelector('.linha-info-valor').textContent = String(v);
      lista.appendChild(linha);
    });
    sec.classList.remove('oculto');
  }

  /* seção "Bug ligado" (programador-bug-ligado.js): criar, ligar, desligar, abrir o bug */
  function montarBugLigado(no, rec) {
    var vaga = no.querySelector('.programador-bug-ligado-vaga');
    if (!vaga || !RosterWork.programadorBugLigado) return;
    RosterWork.programadorBugLigado.montarSecao(vaga, rec, {
      irParaAba: irParaAba,
      aoMudar: function () {
        recarregarRecados();
        if (RosterWork.programadorBugs) RosterWork.programadorBugs.recarregar();
      }
    });
  }

  /* recados mudaram por outro caminho (bug ligado, resolvido, reaberto): relê sem perder
     o que estiver sendo editado; com edição pendente, refaz só a seção Bug ligado */
  function recarregarRecados() {
    return RosterWork.rpc('recados_listar').then(function (r) {
      if (!Array.isArray(r)) return;
      recados = r;
      renderLista();
      atualizarSubtitulo();
      var rec = selecionadoId ? recadoPorId(selecionadoId) : null;
      var detalhe = raiz.querySelector('#programador-detalhe');
      var salvar = raiz.querySelector('#programador-det-salvar');
      if (rec && salvar && !salvar.disabled) montarBugLigado(detalhe, rec);
      else if (rec) selecionar(selecionadoId);
      if (RosterWork.recadosSelo) RosterWork.recadosSelo.atualizar();
    }).catch(function () {});
  }

  /* vinda da aba Bugs (mensagem ligada): mostra a mensagem, mesmo fora do filtro atual */
  function abrirMensagem(id) {
    irParaAba('mensagens');
    pedirTroca(function () {
      var rec = recadoPorId(id);
      if (rec && filtro !== 'todos' && rec.status !== filtro) marcarFiltro('todos');
      selecionar(id);
    });
  }

  /* o registro aberto tem texto não salvo? A troca de registro e a saída da tela (guarda de saída) perguntam antes */
  function textoNaoSalvo() { return !!registroMudou && !!raiz.querySelector('#programador-detalhe') && registroMudou(); }
  function pedirTroca(continuar) { RosterWork.programadorTelas.pedirTroca(textoNaoSalvo, continuar); }

  /* o Voltar à lista, o voltar do Android e o Cancelar do Novo lembrete */
  function voltarALista() {
    pedirTroca(function () {
      selecionadoId = null;
      renderLista();
      mostrarVazioDetalhe();
      tela.fechar();
    });
  }

  function mudarStatus(id, status) {
    RosterWork.rpc('recado_status', { p_id: id, p_status: status }).then(function (r) {
      if (r && r.success) {
        var rec = recadoPorId(id);
        if (rec) rec.status = status;
        var trilho = raiz.querySelector('#programador-det-status');
        if (trilho) trilho.querySelectorAll('.aba').forEach(function (b) {
          b.classList.toggle('aba--ativa', b.getAttribute('data-status') === status);
        });
        renderLista();
        atualizarSubtitulo();
        if (RosterWork.recadosSelo) RosterWork.recadosSelo.atualizar();
      } else if (RosterWork.avisar) {
        RosterWork.avisar({ tipo: 'erro', mensagem: (r && r.error) || M().falhaSalvar });
      }
    }).catch(function () {
      if (RosterWork.avisar) RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.mensagens.geral.semConexao });
    });
  }

  function salvarEdicao(rec, assunto, mensagem, btn) {
    if (!assunto || !mensagem) return;
    /* os pontinhos no botão na hora e o cartão das etapas só se passar de 1,5 s */
    var espera = RosterWork.etapas.acao('recadoSalvar', null, { doServidor: 1, botao: btn, atraso: true });
    RosterWork.rpc('recado_salvar', { p_id: rec.id, p_assunto: assunto, p_mensagem: mensagem }).then(function (r) {
      espera.parar();
      if (r && r.success) {
        rec.assunto = assunto.slice(0, 50);
        rec.mensagem = mensagem;
        renderLista();
        btn.disabled = true;
      } else if (RosterWork.avisar) {
        RosterWork.avisar({ tipo: 'erro', mensagem: (r && r.error) || M().falhaSalvar });
      }
    }).catch(function () {
      espera.parar();
      if (RosterWork.avisar) RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.mensagens.geral.semConexao });
    });
  }

  /* ---------- filtro + novo ---------- */
  function ligarFiltro() {
    var trilho = raiz.querySelector('#programador-filtro');
    if (!trilho) return;
    trilho.querySelectorAll('.aba').forEach(function (b) {
      b.addEventListener('click', function () {
        marcarFiltro(b.getAttribute('data-filtro') || 'todos');
        renderLista();
      });
    });
  }

  function marcarFiltro(nome) {
    filtro = nome;
    var trilho = raiz.querySelector('#programador-filtro');
    if (!trilho) return;
    trilho.querySelectorAll('.aba').forEach(function (x) {
      var ativa = x.getAttribute('data-filtro') === nome;
      x.classList.toggle('aba--ativa', ativa);
      if (x.hasAttribute('aria-selected')) x.setAttribute('aria-selected', ativa ? 'true' : 'false');
    });
  }

  function ligarNovo() {
    var btn = raiz.querySelector('#programador-novo');
    if (btn) btn.addEventListener('click', function () { pedirTroca(abrirNovo); });
  }

  function abrirNovo() {
    selecionadoId = null;
    renderLista();
    var alvo = raiz.querySelector('#programador-detalhe');
    if (!alvo) return;
    alvo.textContent = '';
    var no = RosterWork.tpl('tpl-programador-novo');
    if (!no) return;
    var inA = no.querySelector('#programador-novo-assunto');
    var inM = no.querySelector('#programador-novo-mensagem');
    var btnSalvar = no.querySelector('#programador-novo-salvar');
    var btnCancelar = no.querySelector('#programador-novo-cancelar');
    registroMudou = function () { return !!inA.value.trim() || !!inM.value.trim(); };

    var campos = RosterWork.campos;
    inA.addEventListener('input', function () { campos.limparErro(inA); });
    inM.addEventListener('input', function () { campos.limparErro(inM); });
    btnCancelar.addEventListener('click', voltarALista);
    btnSalvar.addEventListener('click', function () {
      campos.limparErro(inA); campos.limparErro(inM);
      var a = inA.value.trim(), m = inM.value.trim();
      if (!a) { campos.marcarErro(inA, M().assuntoVazio); return; }
      if (!m) { campos.marcarErro(inM, M().mensagemVazia); return; }
      var criando = RosterWork.etapas.acao('lembreteCriar', null, { doServidor: 1, botao: btnSalvar, atraso: true });
      RosterWork.rpc('recado_criar_lembrete', { p_assunto: a, p_mensagem: m }).then(function (r) {
        criando.parar();
        if (r && r.success) {
          var novoId = r.id;
          carregar().then(function () {
            if (novoId) selecionar(novoId);
            if (RosterWork.recadosSelo) RosterWork.recadosSelo.atualizar();
          });
        } else if (RosterWork.avisar) {
          RosterWork.avisar({ tipo: 'erro', mensagem: (r && r.error) || M().falhaSalvar });
        }
      }).catch(function () {
        criando.parar();
        if (RosterWork.avisar) RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.mensagens.geral.semConexao });
      });
    });
    alvo.appendChild(no);
    tela.abrir();
  }

  function mostrarVazioDetalhe() {
    registroMudou = null;
    var alvo = raiz.querySelector('#programador-detalhe');
    if (!alvo) return;
    alvo.textContent = '';
    var no = RosterWork.tpl('tpl-programador-detalhe-vazio');
    if (no) {
      var sp = no.querySelector('span');
      if (sp) sp.textContent = M().vazioDetalhe;
      alvo.appendChild(no);
    }
  }

  window.RosterWork.paginas.programador = { iniciar: iniciar };
})();
