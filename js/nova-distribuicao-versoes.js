/* ============================================================
   NOVA DISTRIBUIÇÃO — as versões: a em vigor e a mudança agendada
   O aviso do topo ("Mudança agendada para 10/11/2026" ou "Você está
   vendo a mudança agendada"), com Ver a mudança / Voltar para a em
   vigor, Mudar a data (o modal padrão de data, já com a data dela)
   e Cancelar a mudança (confirma). O Salvar (as substituições e o
   ritmo vão junto): na mudança agendada, ou só com substituições,
   grava direto; na em vigor, ou com o ritmo, pede a prévia ao banco
   (o que muda, o que vai para a agendada e os conflitos), abre o
   modal de data com esse resumo e uma caixa de marcar por conflito,
   e grava a partir da data escolhida. O dia da guarnição A (não
   refaz a escala) grava depois do resto, com o resumo junto; sozinho,
   grava direto. E o começo da unidade (com os dados de hoje ou em
   branco). Quem chama passa o contexto: { dados, unidadeId,
   vendoAgendada, itens(), substituicoes(), ritmo(), guarnicao(),
   carregar(versaoId), confirmar(seguir), falha(r), semConexao() }.
   ============================================================ */
(function () {
  'use strict';
  window.RosterWork = window.RosterWork || {};

  function M() { return RosterWork.mensagens.novaDistribuicao; }
  function D() { return RosterWork.novaDistribuicaoDados; }
  function P() { return RosterWork.novaDistribuicaoPecas; }
  function br(iso) { return RosterWork.data.isoParaBR(iso); }

  /* "a, b e c" */
  function juntar(itens) {
    var L = M().lista;
    if (itens.length < 2) return itens[0] || '';
    return itens.slice(0, -1).join(L.virgula) + L.e + itens[itens.length - 1];
  }

  /* a gravação que refaz a escala: o cartão das etapas sobre a tela, com o clique travado (geral-etapas.js); gravar e
     refazer acontecem no banco, e o "Atualizando a tela" é a leitura de novo */
  function gravando(chave, valores) { return RosterWork.etapas.acao(chave, valores, { doServidor: 2 }); }

  /* o que costuma ser rápido (a prévia, a gravação que não refaz a escala): os pontinhos no botão na hora e o cartão só
     se passar de 1,5 s */
  function rapido(chave, valores, noBanco, botao) {
    return RosterWork.etapas.acao(chave, valores, { doServidor: noBanco, atraso: true, botao: botao });
  }

  /* gravou: a tela lê de novo com o cartão na frente (o que está na tela fica até o novo chegar) e, no fim, o resumo. A
     unidade ligada tem a escala refeita em blocos: o resto termina em segundo plano (o cartão, ao sair, marca e esvazia a
     fila). O dia da guarnição A que não gravou depois do resto avisa depois do resumo. Sem etapas: a gravação que não
     refaz a escala (os pontinhos no botão) */
  function aposGravar(c, r, versaoId, etapas) {
    if (!r || !r.success) { if (etapas) etapas.parar(); c.falha(r); return; }
    if (etapas) etapas.ultima();
    function fim() {
      if (etapas) etapas.parar();
      if (r.log) RosterWork.resumo.abrirModal(r.log, { pagina: M().pagina });
      if (r.falhaGuarnicao) c.falha(r.falhaGuarnicao);
    }
    /* só substituições: fica na versão vista */
    Promise.resolve(c.carregar(versaoId || (c.vendoAgendada ? c.dados.atual.id : null), true)).then(fim, fim);
  }

  /* dois registros num resumo só: as mudanças dos dois, com o autor e a hora do primeiro */
  function juntarLogs(a, b) {
    if (!a || !b) return a || b || null;
    var log = JSON.parse(JSON.stringify(a));
    log.resumo.alvos = (log.resumo.alvos || []).concat((b.resumo && b.resumo.alvos) || []);
    return log;
  }

  /* o dia da guarnição A, depois do resto gravado (r; ele não refaz a escala): o resumo dele vai junto com o do resto */
  function gravarGuarnicao(c, r) {
    var g = c.guarnicao ? c.guarnicao() : null;
    if (!g || !r || !r.success) return Promise.resolve(r);
    return D().guarnicaoSalvar(g.unidade_id, g.data).then(function (rg) {
      if (!rg || !rg.success) return r.log ? Object.assign({}, r, { falhaGuarnicao: rg }) : rg;
      return Object.assign({}, r, { log: juntarLogs(r.log, rg.log) });
    });
  }
  function semRede(c, etapas) { etapas.parar(); c.semConexao(); }

  /* ---------- o aviso do topo ---------- */

  /* Ver a mudança: abre a mudança agendada (o do aviso do topo e o da troca de nome marcada no cartão da viatura) */
  function verAgendada(c) {
    var ag = c.dados && c.dados.agendada;
    if (ag) c.confirmar(function () { c.carregar(ag.id); });
  }

  function aviso(conteudo, c) {
    var ag = c.dados && c.dados.agendada;
    if (!ag) return;
    var no = P().tpl('agendada');
    var data = br(ag.inicio);
    var vendo = !!c.vendoAgendada;
    no.querySelector('.nova-distribuicao-aviso-titulo').textContent = P().texto(vendo ? M().vendoTitulo : M().avisoTitulo, { data: data });
    no.querySelector('.nova-distribuicao-aviso-texto').textContent = vendo ? M().vendoTexto
      : (ag.mudancas || []).length ? P().texto(M().avisoTexto, { lista: juntar(ag.mudancas) }) : M().avisoTextoGeral;
    var ver = no.querySelector('.nova-distribuicao-aviso-ver');
    var voltar = no.querySelector('.nova-distribuicao-aviso-voltar');
    ver.classList.toggle('oculto', vendo);
    voltar.classList.toggle('oculto', !vendo);
    ver.addEventListener('click', function () { verAgendada(c); });
    voltar.addEventListener('click', function () { c.confirmar(function () { c.carregar(null); }); });
    no.querySelector('.nova-distribuicao-aviso-data').addEventListener('click', function () { mudarData(c, ag); });
    no.querySelector('.nova-distribuicao-aviso-cancelar').addEventListener('click', function () { cancelar(c, ag); });
    conteudo.appendChild(no);
  }

  /* o começo da em vigor (AAAA-MM-DD); sem nada em vigor, o banco manda a própria agendada como em vigor: aí, nenhum */
  function inicioEmVigor(c) {
    var vigor = c.dados && c.dados.em_vigor;
    var agendada = c.dados && c.dados.agendada;
    return vigor && !(agendada && agendada.id === vigor.id) ? vigor.inicio : null;
  }

  /* a mudança agendada vai do próximo serviço em diante e começa depois da em vigor (o mesmo que o banco confere); a
     data dela já vem marcada */
  function mudarData(c, ag) {
    c.confirmar(function () {
      var Dt = RosterWork.data;
      var dia = Dt.diaDeServico();
      dia.setDate(dia.getDate() + 1);
      var minimo = Dt.paraIsoDeData(dia);
      var mensagemMinimo = M().mudarDataAntesDoProximo;
      var inicio = inicioEmVigor(c);
      if (inicio && inicio >= minimo) {
        dia = Dt.paraData(br(inicio));
        dia.setDate(dia.getDate() + 1);
        minimo = Dt.paraIsoDeData(dia);
        mensagemMinimo = P().texto(M().mudarDataDepoisDoInicio, { data: br(inicio) });
      }
      RosterWork.pedirData({
        titulo: M().mudarDataTitulo, pergunta: M().mudarDataPergunta, data: ag.inicio,
        minimo: minimo, mensagemMinimo: mensagemMinimo, textoConfirmar: M().botaoSalvar,
        aoConfirmar: function (iso) {
          var etapas = gravando('ajustesAgendadaData');
          D().agendadaData(c.unidadeId, iso).then(function (r) {
            aposGravar(c, r, c.vendoAgendada && r ? r.periodo_id : null, etapas);
          }, function () { semRede(c, etapas); });
        }
      });
    });
  }

  function cancelar(c, ag) {
    c.confirmar(function () {
      RosterWork.confirmar({
        tipo: 'aviso', mensagem: P().texto(M().cancelarConfirmar, { data: br(ag.inicio) }),
        textoConfirmar: M().botaoCancelarMudanca, textoCancelar: M().botaoManter,
        aoConfirmar: function () {
          var etapas = gravando('ajustesAgendadaCancelar');
          D().agendadaCancelar(c.unidadeId).then(function (r) { aposGravar(c, r, null, etapas); }, function () { semRede(c, etapas); });
        }
      });
    });
  }

  /* ---------- o Salvar ---------- */

  /* o resumo dentro do modal de data: o que muda (também as substituições e o ritmo), o que vai para a agendada e
     os conflitos para escolher (a escolha fica em escolhidos, como "versão|chave") */
  function montarResumo(itens, escolhidos, substituicoes, ritmo) {
    var no = P().tpl('salvar');
    var varias = itens.length > 1;
    var lista = no.querySelector('.nova-distribuicao-salvar-lista');
    var vaiLista = no.querySelector('.nova-distribuicao-salvar-vai-lista');
    var conflitos = no.querySelector('.nova-distribuicao-salvar-conflitos-lista');
    var agendada = null;
    var outras = (substituicoes || []).concat(ritmo ? [ritmo] : []);   // as mudanças fora das respostas
    function linha(destino, unidade, frase) {
      var p = P().tpl('salvar-item');
      p.textContent = varias ? unidade + ': ' + frase : frase;
      destino.appendChild(p);
    }
    if (!itens.length) outras.forEach(function (frase) { linha(lista, '', frase); });
    itens.forEach(function (it) {
      (it.mudancas || []).forEach(function (m) { linha(lista, it.unidade, m.rotulo); });
      if (it === itens[0]) outras.forEach(function (frase) { linha(lista, it.unidade, frase); });
      (it.vai || []).forEach(function (frase) { linha(vaiLista, it.unidade, frase); });
      if (it.agendada) agendada = it.agendada;
      (it.conflitos || []).forEach(function (cf) {
        var botao = P().tpl('conflito');
        var chave = it.periodo_id + '|' + cf.chave;
        botao.querySelector('.nova-distribuicao-conflito-rotulo').textContent = varias ? it.unidade + ': ' + cf.rotulo : cf.rotulo;
        botao.querySelector('.nova-distribuicao-conflito-conserto').textContent = cf.conserto;
        botao.querySelector('.nova-distribuicao-conflito-agendada').textContent = cf.agendada;
        botao.addEventListener('click', function () {
          var marcado = botao.getAttribute('aria-checked') !== 'true';
          botao.setAttribute('aria-checked', marcado ? 'true' : 'false');
          botao.querySelector('.caixa-selecao').classList.toggle('caixa-selecao--marcada', marcado);
          var i = escolhidos.indexOf(chave);
          if (marcado && i < 0) escolhidos.push(chave);
          if (!marcado && i >= 0) escolhidos.splice(i, 1);
        });
        conflitos.appendChild(botao);
      });
    });
    var vai = no.querySelector('.nova-distribuicao-salvar-vai');
    vai.classList.toggle('oculto', !vaiLista.children.length);
    if (agendada) no.querySelector('.nova-distribuicao-salvar-vai-titulo').textContent = P().texto(M().vaiTitulo, { data: br(agendada) });
    no.querySelector('.nova-distribuicao-salvar-conflitos').classList.toggle('oculto', !conflitos.children.length);
    return no;
  }

  function salvar(c, botao) {
    var itens = c.itens();
    var subs = c.substituicoes();
    var ritmo = c.ritmo();
    var guarnicao = c.guarnicao ? c.guarnicao() : null;
    if (!itens.length && !subs.length && !ritmo && !guarnicao) return;
    /* só o dia da guarnição A: grava direto (não refaz a escala: os pontinhos e o cartão só se demorar) */
    if (!itens.length && !subs.length && !ritmo) {
      var soGuarnicao = rapido('ajustesGuarnicao', null, 1, botao);
      gravarGuarnicao(c, { success: true, log: null }).then(function (r) {
        aposGravar(c, r, null, soGuarnicao);
      }, function () { semRede(c, soGuarnicao); });
      return;
    }
    var valores = { unidade: c.dados.unidade.nome };
    if (c.vendoAgendada || (!itens.length && !ritmo)) {
      /* a mudança agendada já tem a data dela, e as substituições têm as delas: grava direto (refaz a escala: o cartão) */
      var direto = gravando('ajustesSalvar', valores);
      D().salvar(itens, null, null, false, subs).then(function (r) { return gravarGuarnicao(c, r); }).then(function (r) {
        aposGravar(c, r, r && r.periodo_id, direto);
      }, function () { semRede(c, direto); });
      return;
    }
    /* a prévia (o que muda, o que vai para a mudança agendada e a data) costuma ser rápida: os pontinhos no Salvar e o
       cartão só se demorar, e a janela da data abre depois que ele sai; a gravação refaz a escala: o cartão na hora */
    var agendada = c.dados.agendada ? br(c.dados.agendada.inicio).slice(0, 5) : null;
    var conferindo = rapido('ajustesPrevia', { unidade: valores.unidade, agendada: agendada }, agendada ? 2 : 1, botao);
    D().salvar(itens, null, null, true, subs, ritmo).then(function (previa) {
      return conferindo.parar().then(function () { mostrarPrevia(previa); });
    }, function () { conferindo.parar().then(c.semConexao); });

    function mostrarPrevia(previa) {
      if (!previa || !previa.success) { c.falha(previa); return; }
      /* o banco não achou o que gravar (o que foi mexido voltou ao que estava gravado): avisa e volta ao gravado */
      if (!(previa.itens || []).length && !(previa.substituicoes || []).length && !previa.ritmo) {
        RosterWork.avisar({ tipo: 'aviso', mensagem: M().nadaMudou });
        c.carregar(null);
        return;
      }
      var escolhidos = [];
      /* a primeira data que pode ser escolhida: o dia de serviço em curso, ou o começo da em vigor, quando ela só começa
         no próximo serviço (o banco recusa antes dele) */
      var inicio = inicioEmVigor(c);
      RosterWork.pedirData({
        titulo: M().salvarTitulo,
        minimo: inicio, mensagemMinimo: inicio ? P().texto(M().antesDoInicio, { data: br(inicio) }) : '',
        textoConfirmar: M().botaoSalvar, conteudo: montarResumo(previa.itens || [], escolhidos, previa.substituicoes, previa.ritmo),
        aoConfirmar: function (iso) {
          var etapas = gravando('ajustesSalvar', valores);
          D().salvar(itens, iso, escolhidos, false, subs, ritmo).then(function (r) { return gravarGuarnicao(c, r); })
            .then(function (r) { aposGravar(c, r, null, etapas); }, function () { semRede(c, etapas); });
        }
      });
    }
  }

  /* ---------- o começo da unidade: com os dados de hoje (postos e modelo) ou em branco ---------- */

  /* a unidade da tela sabe se tem postos hoje (copia ou começa em branco); a companhia vista do pelotão, não */
  function comecar(c, unidadeId, botao) {
    c.confirmar(function () {
      var daTela = String(unidadeId) === String(c.unidadeId);
      var u = (c.dados.unidades || []).filter(function (x) { return String(x.id) === String(unidadeId); })[0];
      var etapas = rapido('ajustesComecar', { unidade: u ? u.nome : c.dados.unidade.nome, hoje: daTela ? !!c.dados.tem_dados_hoje : null }, 1, botao);
      D().copiarHoje(unidadeId).then(function (r) {
        if (!r || !r.success) { etapas.parar(); c.falha(r); return; }
        etapas.ultima();
        function fim() {
          etapas.parar();
          RosterWork.resumo.abrirModal(r.log, { pagina: M().pagina });
        }
        Promise.resolve(c.carregar(null, true)).then(fim, fim);
      }, function () { semRede(c, etapas); });
    });
  }

  /* a unidade ainda sem respostas: o convite para começar (com os dados de hoje ou em branco) */
  function semRespostas(c, vazio) {
    var hoje = !!c.dados.tem_dados_hoje;
    vazio.querySelectorAll('.nova-distribuicao-sem-respostas-copiar').forEach(function (n) { n.classList.toggle('oculto', !hoje); });
    vazio.querySelectorAll('.nova-distribuicao-sem-respostas-branco').forEach(function (n) { n.classList.toggle('oculto', hoje); });
    vazio.querySelector('.nova-distribuicao-copiar').addEventListener('click', function () { comecar(c, c.unidadeId, this); });
  }

  window.RosterWork.novaDistribuicaoVersoes = {
    aviso: aviso, verAgendada: verAgendada, salvar: salvar, comecar: comecar, semRespostas: semRespostas
  };
})();
