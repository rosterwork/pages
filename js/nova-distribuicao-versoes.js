/* ============================================================
   NOVA DISTRIBUIÇÃO — as versões: a em vigor e as mudanças agendadas
   Na barra, o período da versão vista ("Em vigor, desde 17/12/2026"
   ou "Muda em 19/12/2026"): as setas passam de uma a outra, o nome
   abre a lista das datas e o Em vigor volta a ela; vendo uma mudança
   agendada, Mudar a data (o modal padrão de data, já com a data
   dela) e Cancelar a mudança (confirma). O Salvar (as substituições
   e o ritmo vão junto): só com substituições, grava direto; senão,
   pede a prévia ao banco (o que muda, para onde vai, o que vai para
   as mudanças agendadas seguintes e o que continua como está nelas),
   abre o modal de data com esse resumo, que muda com a data
   escolhida, e grava a partir da data escolhida. O dia
   da guarnição A (não refaz a escala) grava depois do resto, com o
   resumo junto; sozinho, grava direto. E o começo da unidade (com
   os dados de hoje ou em branco). Quem chama passa o contexto:
   { dados, unidadeId, vendoAgendada, itens(), substituicoes(),
   ritmo(), guarnicao(), carregar(versaoId), confirmar(seguir),
   falha(r), semConexao() }.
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

  /* ---------- a versão vista, na barra ---------- */

  /* o contexto do último desenho: os cliques da barra (ligada uma vez por visita) usam o de agora */
  var ctxBarra = null;

  function el(id) { return document.getElementById(id); }

  /* as versões em ordem: a em vigor (sem id: o banco abre ela sem id) e as mudanças agendadas, com o que cada uma muda */
  function versoes(c) {
    var d = (c && c.dados) || {};
    if (!d.atual || !d.em_vigor) return [];
    return [{ id: null, inicio: d.em_vigor.inicio, vigor: true }].concat((d.agendadas || []).map(function (a) {
      return { id: a.id, inicio: a.inicio, mudancas: a.mudancas || [] };
    }));
  }

  /* a posição da versão vista na lista (0: a em vigor) */
  function posicao(c, lista) {
    var id = c.vendoAgendada && c.dados.atual ? c.dados.atual.id : null;
    for (var i = 1; id && i < lista.length; i++) if (lista[i].id === id) return i;
    return 0;
  }

  function nomeDa(v) { return P().texto(v.vigor ? M().versaoEmVigor : M().versaoMuda, { data: br(v.inicio) }); }

  /* abre outra versão (com edição não salva, pergunta antes) */
  function ir(v) {
    var c = ctxBarra;
    if (!c || !v) return;
    c.confirmar(function () { c.carregar(v.id); });
  }

  function ligarBarra() {
    var periodo = el('nova-distribuicao-periodo');
    if (periodo.dataset.ligado) return;
    periodo.dataset.ligado = '1';
    function passo(delta) {
      var lista = versoes(ctxBarra);
      ir(lista[posicao(ctxBarra, lista) + delta]);
    }
    el('nova-distribuicao-versao-anterior').addEventListener('click', function () { passo(-1); });
    el('nova-distribuicao-versao-proxima').addEventListener('click', function () { passo(1); });
    el('nova-distribuicao-mudar-data').addEventListener('click', function () { mudarData(ctxBarra); });
    el('nova-distribuicao-cancelar-mudanca').addEventListener('click', function () { cancelar(ctxBarra); });
  }

  /* o período (as setas passam de uma versão a outra e o nome abre a lista das datas com o que muda em cada uma; sem
     mudança agendada, as setas apagadas) e, vendo uma mudança agendada, o Mudar a data e o Cancelar a mudança dela.
     Sem respostas, nada disso */
  function barra(c) {
    var periodo = el('nova-distribuicao-periodo');
    if (!periodo) return;
    ctxBarra = c;
    ligarBarra();
    var lista = versoes(c);
    var i = posicao(c, lista);
    var vista = lista[i];
    var agendada = !!vista && !vista.vigor;
    periodo.classList.toggle('oculto', !vista);
    el('nova-distribuicao-mudar-data').classList.toggle('oculto', !agendada);
    el('nova-distribuicao-cancelar-mudanca').classList.toggle('oculto', !agendada);
    if (!vista) return;
    el('nova-distribuicao-versao-nome').textContent = nomeDa(vista);
    el('nova-distribuicao-versao-anterior').disabled = i === 0;
    el('nova-distribuicao-versao-proxima').disabled = i >= lista.length - 1;
    var menu = el('nova-distribuicao-versoes');
    menu.textContent = '';
    lista.forEach(function (v, j) {
      var item = P().tpl('versao');
      item.textContent = v.vigor || !v.mudancas.length ? nomeDa(v)
        : P().texto(M().versaoMudaLista, { data: br(v.inicio), lista: juntar(v.mudancas) });
      item.classList.toggle('dropdown-item--ativo', j === i);
      if (j !== i) item.addEventListener('click', function () { ir(v); });
      menu.appendChild(item);
    });
  }

  /* Ver a mudança da troca de nome marcada no cartão da viatura: abre a mudança agendada que começa nesse dia */
  function verMudanca(c, inicio) {
    var v = versoes(c).filter(function (x) { return !x.vigor && x.inicio === inicio; })[0];
    if (v) c.confirmar(function () { c.carregar(v.id); });
  }

  /* ---------- Mudar a data e Cancelar a mudança (da mudança agendada vista) ---------- */

  /* a versão de antes e a de depois da vista */
  function vizinhas(c) {
    var lista = versoes(c);
    var i = posicao(c, lista);
    return { vista: lista[i], antes: lista[i - 1] || null, depois: lista[i + 1] || null };
  }

  /* a mudança agendada vai do próximo serviço em diante, depois do começo da versão de antes e antes do começo da
     seguinte (o mesmo que o banco confere); a data dela já vem marcada */
  function mudarData(c) {
    var vz = vizinhas(c);
    if (!vz.vista || vz.vista.vigor) return;
    c.confirmar(function () {
      var Dt = RosterWork.data;
      var dia = Dt.diaDeServico();
      dia.setDate(dia.getDate() + 1);
      var minimo = Dt.paraIsoDeData(dia);
      var mensagemMinimo = M().mudarDataAntesDoProximo;
      var inicio = vz.antes ? vz.antes.inicio : null;
      if (inicio && inicio >= minimo) {
        dia = Dt.paraData(br(inicio));
        dia.setDate(dia.getDate() + 1);
        minimo = Dt.paraIsoDeData(dia);
        mensagemMinimo = P().texto(vz.antes.vigor ? M().mudarDataDepoisDoInicio : M().mudarDataDepoisDaAnterior, { data: br(inicio) });
      }
      RosterWork.pedirData({
        titulo: M().mudarDataTitulo, pergunta: M().mudarDataPergunta, data: vz.vista.inicio,
        minimo: minimo, mensagemMinimo: mensagemMinimo, textoConfirmar: M().botaoSalvar,
        aoConfirmar: function (iso) {
          var etapas = gravando('ajustesAgendadaData');
          D().agendadaData(c.unidadeId, iso, vz.vista.id).then(function (r) {
            aposGravar(c, r, r ? r.periodo_id : null, etapas);
          }, function () { semRede(c, etapas); });
        }
      });
    });
  }

  /* cancela a mudança agendada vista: a versão de antes continua valendo até a seguinte, que perde também o que a
     cancelada mudava; a tela abre a versão de antes */
  function cancelar(c) {
    var vz = vizinhas(c);
    if (!vz.vista || vz.vista.vigor) return;
    c.confirmar(function () {
      var mensagem = vz.antes && !vz.antes.vigor
        ? P().texto(M().cancelarConfirmarAgendada, { data: br(vz.vista.inicio), antes: br(vz.antes.inicio) })
        : P().texto(M().cancelarConfirmar, { data: br(vz.vista.inicio) });
      if (vz.depois) mensagem += ' ' + M().cancelarSeguintes;
      RosterWork.confirmar({
        tipo: 'aviso', mensagem: mensagem,
        textoConfirmar: M().botaoCancelarMudanca, textoCancelar: M().botaoManter,
        aoConfirmar: function () {
          var etapas = gravando('ajustesAgendadaCancelar');
          D().agendadaCancelar(c.unidadeId, vz.vista.id).then(function (r) {
            aposGravar(c, r, r ? r.periodo_id : null, etapas);
          }, function () { semRede(c, etapas); });
        }
      });
    });
  }

  /* ---------- o Salvar ---------- */

  /* o resumo dentro do modal de data, para a data escolhida: o que muda (também as substituições e o ritmo), para onde
     vai (a mudança agendada daquele dia, que já existe ou nasce), o que vai também para as mudanças agendadas seguintes
     e o que continua como está nelas (o campo que cada uma já muda do jeito dela) */
  function montarResumo(itens, substituicoes, ritmo) {
    var no = P().tpl('salvar');
    var varias = itens.length > 1;
    var lista = no.querySelector('.nova-distribuicao-salvar-lista');
    var destino = no.querySelector('.nova-distribuicao-salvar-destino');
    var vai = no.querySelector('.nova-distribuicao-salvar-vai');
    var fica = no.querySelector('.nova-distribuicao-salvar-fica');
    var outras = (substituicoes || []).concat(ritmo ? [ritmo] : []);   // as mudanças fora das respostas
    var grupos = [];       // o que vai também para as seguintes: { frases, datas }, juntas as que recebem o mesmo
    function prefixo(unidade) { return varias ? unidade + ': ' : ''; }
    function linha(onde, texto) {
      var p = P().tpl('salvar-item');
      p.textContent = texto;
      onde.appendChild(p);
    }
    function titulo(onde, texto) {
      var p = P().tpl('salvar-titulo');
      p.textContent = texto;
      onde.appendChild(p);
    }
    if (!itens.length) outras.forEach(function (frase) { linha(lista, frase); });
    itens.forEach(function (it) {
      (it.mudancas || []).forEach(function (m) { linha(lista, prefixo(it.unidade) + m.rotulo); });
      if (it === itens[0]) outras.forEach(function (frase) { linha(lista, prefixo(it.unidade) + frase); });
      var dest = it.destino || {};
      /* entra numa mudança agendada (a que já existe naquele dia ou a que nasce): até a véspera, nada muda */
      if (dest.tipo === 'junta' || dest.tipo === 'nova') {
        titulo(destino, prefixo(it.unidade) + P().texto(dest.tipo === 'junta' ? M().destinoJunta : M().destinoNova, { data: br(dest.data) }));
        var vespera = RosterWork.data.paraData(br(dest.data));
        vespera.setDate(vespera.getDate() - 1);
        linha(destino, P().texto(M().ateNadaMuda, { data: br(RosterWork.data.paraIsoDeData(vespera)) }));
      }
      (it.agendadas || []).forEach(function (ag) {
        if (ag.inicio > dest.data && (ag.foram || []).length) {
          var frases = ag.foram.map(function (f) { return prefixo(it.unidade) + f; });
          var chave = frases.join('\n');
          var g = grupos.filter(function (x) { return x.chave === chave; })[0];
          if (g) g.datas.push(br(ag.inicio));
          else grupos.push({ chave: chave, frases: frases, datas: [br(ag.inicio)] });
        }
        if ((ag.ficaram || []).length) {
          linha(fica, prefixo(it.unidade) + P().texto(M().continuaComoEsta, { data: br(ag.inicio), lista: juntar(ag.ficaram) }));
        }
      });
    });
    grupos.forEach(function (g) {
      titulo(vai, g.datas.length > 1 ? P().texto(M().vaiTituloVarias, { datas: juntar(g.datas) }) : P().texto(M().vaiTitulo, { data: g.datas[0] }));
      g.frases.forEach(function (f) { linha(vai, f); });
    });
    destino.classList.toggle('oculto', !destino.children.length);
    vai.classList.toggle('oculto', !grupos.length);
    fica.classList.toggle('oculto', !fica.children.length);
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
    if (!itens.length && !ritmo) {
      /* só as substituições, que têm as datas delas: grava direto (refaz a escala: o cartão) */
      var direto = gravando('ajustesSalvar', valores);
      D().salvar(itens, null, false, subs).then(function (r) { return gravarGuarnicao(c, r); }).then(function (r) {
        aposGravar(c, r, r && r.periodo_id, direto);
      }, function () { semRede(c, direto); });
      return;
    }
    /* a prévia (o que muda, para onde vai e o que vai para as mudanças agendadas) costuma ser rápida: os pontinhos no
       Salvar e o cartão só se demorar, e a janela da data abre depois que ele sai; mudando a data na janela, a prévia
       daquela data (os pontinhos no Confirmar); a gravação refaz a escala: o cartão na hora */
    var ags = (c.dados.agendadas || []).filter(function (a) { return !c.vendoAgendada || a.inicio > c.dados.atual.inicio; });
    var etapaPrevia = { unidade: valores.unidade, agendada: ags.length === 1 ? br(ags[0].inicio).slice(0, 5) : null, varias: ags.length > 1 };
    var noBanco = ags.length ? 2 : 1;
    var conferindo = rapido('ajustesPrevia', etapaPrevia, noBanco, botao);
    D().salvar(itens, null, true, subs, ritmo).then(function (previa) {
      return conferindo.parar().then(function () { mostrarPrevia(previa); });
    }, function () { conferindo.parar().then(c.semConexao); });

    function mostrarPrevia(previa) {
      if (!previa || !previa.success) { c.falha(previa); return; }
      /* o banco não achou o que gravar (o que foi mexido voltou ao que estava gravado): avisa e volta ao gravado */
      if (!(previa.itens || []).length && !(previa.substituicoes || []).length && !previa.ritmo) {
        RosterWork.avisar({ tipo: 'aviso', mensagem: M().nadaMudou });
        c.carregar(c.vendoAgendada ? c.dados.atual.id : null);
        return;
      }
      /* a primeira data que pode ser escolhida: vendo uma mudança agendada, o começo dela (já vem marcado); vendo a em
         vigor, o dia de serviço em curso, ou o começo dela, quando ela só começa no próximo serviço (o banco recusa
         antes) */
      var inicio = c.vendoAgendada ? c.dados.atual.inicio : inicioEmVigor(c);
      var primeiro = (previa.itens || [])[0];
      RosterWork.pedirData({
        titulo: M().salvarTitulo,
        minimo: inicio, mensagemMinimo: inicio ? P().texto(c.vendoAgendada ? M().antesDaAgendada : M().antesDoInicio, { data: br(inicio) }) : '',
        marcada: c.vendoAgendada ? inicio : null,
        dataDoConteudo: primeiro && primeiro.destino ? primeiro.destino.data : null,
        textoConfirmar: M().botaoSalvar, conteudo: montarResumo(previa.itens || [], previa.substituicoes, previa.ritmo),
        /* a data mudou: o resumo daquela data */
        aoMudarData: function (iso, botaoConfirmar) {
          var refazendo = rapido('ajustesPrevia', etapaPrevia, noBanco, botaoConfirmar);
          return D().salvar(itens, iso, true, subs, ritmo).then(function (r) {
            return refazendo.parar().then(function () {
              if (!r || !r.success) return null;
              return montarResumo(r.itens || [], r.substituicoes, r.ritmo);
            });
          }, function () { return refazendo.parar().then(function () { return null; }); });
        },
        aoConfirmar: function (iso) {
          var etapas = gravando('ajustesSalvar', valores);
          D().salvar(itens, iso, false, subs, ritmo).then(function (r) { return gravarGuarnicao(c, r); })
            .then(function (r) { aposGravar(c, r, r && r.periodo_id, etapas); }, function () { semRede(c, etapas); });
        }
      });
    }
  }

  /* o começo da em vigor (AAAA-MM-DD): o mínimo do Salvar só sobe quando ela começa depois do serviço de hoje */
  function inicioEmVigor(c) {
    var vigor = c.dados && c.dados.em_vigor;
    return vigor ? vigor.inicio : null;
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
    barra: barra, verMudanca: verMudanca, salvar: salvar, comecar: comecar, semRespostas: semRespostas
  };
})();
