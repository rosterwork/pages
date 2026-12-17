/* ============================================================
   NOVA DISTRIBUIÇÃO — as mudanças dos postos com data
   Substituir temporariamente (só a viatura: a viatura temporária,
   com o prefixo e a CNH dela), Tirar da escala temporariamente (o posto fica fora
   da escala de uma data até outra; as duas, sem o fim, por tempo
   indeterminado) e Remover
   da unidade (o posto sai a partir da data; até lá, continua na
   lista com o aviso). Os mesmos nomes do menu do posto no painel
   do dia da Escala. Cada uma abre numa caixa no cartão do posto,
   no lugar do resto dele, no jeito da caixa ao lado da Escala: o
   que ela é e o X no alto, as perguntas embaixo (a Viatura que
   entra e o Período, início e fim com os dias). O que se digita já
   fica no rascunho, como o resto da página: vai no Salvar e sai no
   Cancelar do rodapé. O clique fora da caixa guarda e fecha (pela
   metade, ela fica, com as frases do que falta); o X e o Esc
   desistem. No cartão, as fechadas em notas (no aberto, com editar
   e excluir), só até o último dia delas. Só do posto gravado (com
   o código); a viatura temporária, uma por viatura enquanto não
   terminou; a remoção, uma por posto. Cada mudança é um passo do
   Desfazer (api.passo; a digitação seguida num campo, um só).
   ============================================================ */
(function () {
  'use strict';
  window.RosterWork = window.RosterWork || {};

  /* as mudanças mudadas e ainda não salvas (vão no Salvar da página), uma entrada por mudança:
     { chave, tipo (substituicao, fora ou exclusao), id (nulo = nova), posto_id, posto, prefixo, cnh, inicio,
     fim (dd/mm/aaaa), comecou_antes, excluir, original (a gravada), antes (os campos quando a caixa abriu),
     concluida (a nova já concluída), erros } */
  var rascunho = [];
  var novas = 0;
  var aberta = null;   /* a chave da mudança aberta na caixa (uma por vez) */
  var apiAberta = null;   /* o api da página da caixa aberta (o clique fora e o Esc) */
  var ligado = false;
  var CAMPOS = { substituicao: ['prefixo', 'cnh', 'inicio', 'fim'], fora: ['inicio', 'fim'], exclusao: ['inicio'] };

  function M() { return RosterWork.mensagens.novaDistribuicao; }
  function P() { return RosterWork.novaDistribuicaoPecas; }
  function br(iso) { return iso ? RosterWork.data.isoParaBR(iso) : ''; }
  function vazio(x) { return x == null || x === ''; }

  /* as gravadas do posto, lidas do banco, como entradas (vão para o rascunho quando abrem ou saem); a que terminou antes
     de hoje some da tela (a dos últimos 7 dias muda pelo Mudar o período do painel do dia da Escala) */
  function gravadas(dados, postoId) {
    var d = dados || {};
    var hoje = d.hoje;
    function vale(x) { return !x.fim || !hoje || x.fim >= hoje; }
    return (d.substituicoes || []).filter(vale).map(function (s) {
      return { tipo: 'substituicao', id: s.id, posto_id: s.posto_id, posto: s.viatura, prefixo: s.prefixo, cnh: s.cnh,
               inicio: br(s.inicio), fim: br(s.fim), comecou_antes: !!s.comecou_antes, original: s };
    }).concat((d.fora || []).filter(vale).map(function (f) {
      return { tipo: 'fora', id: f.id, posto_id: f.posto_id, posto: f.posto, inicio: br(f.inicio), fim: br(f.fim),
               comecou_antes: !!f.comecou_antes, original: f };
    })).concat((d.exclusoes || []).map(function (x) {
      return { tipo: 'exclusao', id: x.id, posto_id: x.posto_id, posto: x.posto, inicio: br(x.data), fim: '',
               comecou_antes: !!x.comecou_antes, original: x };
    })).filter(function (e) { return e.posto_id === postoId; }).map(function (e) {
      e.chave = e.id;
      e.excluir = false;
      e.erros = {};
      return rascunho.filter(function (r) { return r.id === e.id; })[0] || e;
    });
  }
  function entrar(e) {
    if (rascunho.indexOf(e) < 0) rascunho.push(e);
    return e;
  }

  /* mudou em relação à gravada (a nova, quando tem algo digitado) */
  function mudou(e) {
    if (e.excluir) return true;
    var campos = CAMPOS[e.tipo];
    if (!e.id) return campos.some(function (c) { return !vazio(e[c]); });
    var o = { prefixo: e.original.prefixo, cnh: e.original.cnh, inicio: br(e.original.inicio || e.original.data), fim: br(e.original.fim) };
    return campos.some(function (c) { return (e[c] || '') !== (o[c] || ''); });
  }

  /* a nota da mudança fechada: o ícone e a frase do tipo, com os valores (o que falta, "?") */
  function nota(e) {
    var no = P().tpl('troca');
    var frase = e.tipo !== 'exclusao' && !e.fim ? e.tipo + '-sem-fim' : e.tipo;
    no.querySelectorAll('[data-icone]').forEach(function (x) { x.classList.toggle('oculto', x.getAttribute('data-icone') !== e.tipo); });
    no.querySelectorAll('[data-frase]').forEach(function (x) { x.classList.toggle('oculto', x.getAttribute('data-frase') !== frase); });
    no.querySelectorAll('[data-campo]').forEach(function (x) { x.textContent = e[x.getAttribute('data-campo')] || '?'; });
    return no;
  }

  /* os campos de agora, para saber se mexeu desde que a caixa abriu */
  function mexeu(e) {
    return Object.keys(e.antes || {}).some(function (c) { return (e[c] || '') !== (e.antes[c] || ''); });
  }

  /* abre uma por vez (a que estava aberta sem mudança sai do rascunho); guarda os campos de agora para o X */
  function abrirCaixa(api, e) {
    rascunho = rascunho.filter(function (x) { return x === e || mudou(x); });
    entrar(e);
    e.antes = { prefixo: e.prefixo, cnh: e.cnh, inicio: e.inicio, fim: e.fim };
    aberta = e.chave;
    api.focarDepois(e.tipo === 'substituicao' ? '#nova-distribuicao-troca-prefixo' : '.nova-distribuicao-troca-inicio');
    api.redesenhar();
  }

  /* o X e o Esc: desfaz o que foi digitado desde que a caixa abriu (a nova ainda não guardada sai) e fecha */
  function desistir(api, e) {
    if (mexeu(e)) api.passo();
    if (!e.id && !e.concluida) rascunho = rascunho.filter(function (x) { return x !== e; });
    else Object.keys(e.antes).forEach(function (c) { e[c] = e.antes[c]; });
    e.erros = {};
    aberta = null;
    rascunho = rascunho.filter(mudou);
    api.redesenhar();
  }

  /* o clique fora: sem mexer, só fecha (e o clique segue); com a resposta completa, guarda e fecha; pela metade, as frases
     do que falta aparecem e a caixa fica. Devolve se o clique segue para onde foi */
  function fecharFora(api, e) {
    if (!mexeu(e)) {
      e.erros = {};
      aberta = null;
      rascunho = rascunho.filter(mudou);
      api.redesenhar();
      return true;
    }
    e.erros = errosDe(e, api.dados().limite);
    if (!Object.keys(e.erros).length) {
      e.concluida = true;
      aberta = null;
      rascunho = rascunho.filter(mudou);
    }
    api.redesenhar();
    return false;
  }

  /* o clique fora da caixa e o Esc (ligados uma vez): só com a caixa à mostra. Fora, é o que a página tem embaixo dos
     blocos e do conteúdo (o rodapé, as abas e a unidade seguem sem mexer na caixa: o Salvar confere e o Cancelar pergunta) */
  function caixaAberta() {
    var no = document.querySelector('#nova-distribuicao-corpo .nova-distribuicao-troca-caixa');
    var e = rascunho.filter(function (x) { return x.chave === aberta; })[0];
    return no && e && apiAberta && no.offsetParent ? { no: no, e: e } : null;
  }
  function ligarFora() {
    if (ligado) return;
    ligado = true;
    document.addEventListener('click', function (ev) {
      var c = caixaAberta(), t = ev.target;
      if (!c || !t || !t.closest || !document.contains(t) || c.no.contains(t)) return;
      if (!t.closest('#nova-distribuicao-layout') || t.closest('.modal-veu, .rodape--largo')) return;
      if (fecharFora(apiAberta, c.e)) return;
      ev.stopPropagation();
      ev.preventDefault();
    }, true);
    document.addEventListener('keydown', function (ev) {
      var c = caixaAberta();
      if (ev.key !== 'Escape' || !c || document.querySelector('.modal-veu--aberto, .dropdown--aberto')) return;
      ev.preventDefault();
      desistir(apiAberta, c.e);
    });
  }

  /* a lixeira (só na linha fechada): a nova sai do rascunho; a gravada fica marcada e sai no Salvar */
  function excluirLinha(api, e) {
    api.passo();
    if (e.id) entrar(e).excluir = true;
    else rascunho = rascunho.filter(function (x) { return x !== e; });
    if (aberta === e.chave) aberta = null;
    api.redesenhar();
  }

  /* as frases de uma mudança, por campo; edições voltam no máximo até o limite; a viatura temporária e o fora da escala
     sem o fim = por tempo indeterminado */
  function errosDe(f, limite) {
    var e = {};
    var trava = P().texto(M().trocaLimite, { data: br(limite) });
    var de = RosterWork.data.paraISO(f.inicio);
    var ate = RosterWork.data.paraISO(f.fim);
    if (f.tipo === 'substituicao') {
      if (!P().FORMATO_PREFIXO.test(f.prefixo || '')) e.prefixo = f.prefixo ? M().prefixoInvalido : M().prefixoVazio;
      else if (f.prefixo === f.posto) e.prefixo = M().trocaMesmoPrefixo;
      if (!f.cnh) e.cnh = M().trocaEscolhaCnh;
    }
    if (!de) e.inicio = M().erroInicio;
    else if (de < limite && !f.comecou_antes) e.inicio = trava;
    if (f.tipo === 'exclusao' || !f.fim) return e;
    if (!ate) e.fim = M().trocaErroFim;
    else if (de && ate < de) e.fim = M().erroOrdemDatas;
    else if (ate < limite) e.fim = trava;
    return e;
  }

  /* a caixa no cartão do posto (o nome do posto está no cartão): o que ela é e o X no alto, as perguntas embaixo (a
     viatura temporária com a viatura que entra e a CNH; o período com os dias; a remoção só com a data); as frases de
     erro no fim (somem do campo que muda) */
  function caixa(destino, api, ctx, f) {
    var no = P().tpl('troca-caixa');
    var tipo = f.tipo;
    apiAberta = api;
    ligarFora();
    no.querySelector('.nova-distribuicao-troca-tipo-gravada').classList.toggle('oculto', tipo !== 'substituicao' || !f.id);
    no.querySelector('.nova-distribuicao-troca-tipo-nova').classList.toggle('oculto', tipo !== 'substituicao' || !!f.id);
    no.querySelector('.nova-distribuicao-troca-tipo-fora').classList.toggle('oculto', tipo !== 'fora' || !f.id);
    no.querySelector('.nova-distribuicao-troca-tipo-fora-nova').classList.toggle('oculto', tipo !== 'fora' || !!f.id);
    no.querySelector('.nova-distribuicao-troca-tipo-exclusao').classList.toggle('oculto', tipo !== 'exclusao');
    no.querySelectorAll('.nova-distribuicao-troca-so-substituicao').forEach(function (x) { x.classList.toggle('oculto', tipo !== 'substituicao'); });
    no.querySelectorAll('.nova-distribuicao-troca-com-fim').forEach(function (x) { x.classList.toggle('oculto', tipo === 'exclusao'); });
    no.querySelector('.nova-distribuicao-troca-rotulo-desde').classList.toggle('oculto', tipo !== 'exclusao');
    no.querySelectorAll('[data-ajuda]').forEach(function (x) { x.classList.toggle('oculto', x.getAttribute('data-ajuda') !== tipo); });
    var campos = {
      prefixo: no.querySelector('.nova-distribuicao-troca-prefixo'),
      cnh: no.querySelector('.nova-distribuicao-troca-cnh'),
      inicio: no.querySelector('.nova-distribuicao-troca-inicio'),
      fim: no.querySelector('.nova-distribuicao-troca-fim')
    };
    var lista = no.querySelector('.nova-distribuicao-troca-erros');
    var frases = {};
    CAMPOS[tipo].forEach(function (c) {
      campos[c].classList.toggle(c === 'cnh' ? 'nova-distribuicao-espaco--erro' : 'nova-distribuicao-entrada--erro', !!f.erros[c]);
      if (f.erros[c]) frases[c] = P().erroCampo(lista, f.erros[c]);
    });
    lista.classList.toggle('oculto', !lista.children.length);
    /* os dias do período (datas iguais = 1 dia), ao lado das datas */
    var selo = no.querySelector('.nova-distribuicao-troca-dias');
    function contarDias() {
      var n = tipo === 'exclusao' ? 0 : RosterWork.data.diasNoPeriodo(RosterWork.data.paraISO(f.inicio), RosterWork.data.paraISO(f.fim));
      selo.textContent = n ? RosterWork.mensagens.geral.dias(n) : '';
      selo.classList.toggle('oculto', !n);
    }
    contarDias();
    /* mudou um campo: o rodapé mostra "Alterações não salvas" e a frase desse campo sai */
    function marcar(c) {
      if (c === 'inicio' || c === 'fim') contarDias();
      api.atualizarRodape();
      if (!f.erros[c]) return;
      delete f.erros[c];
      campos[c].classList.remove(c === 'cnh' ? 'nova-distribuicao-espaco--erro' : 'nova-distribuicao-entrada--erro');
      frases[c].remove();
      lista.classList.toggle('oculto', !lista.children.length);
    }

    campos.prefixo.value = f.prefixo || '';
    campos.prefixo.disabled = ctx.soLeitura;
    campos.prefixo.addEventListener('input', function () {
      var pos = campos.prefixo.selectionStart;
      campos.prefixo.value = campos.prefixo.value.toUpperCase();
      try { campos.prefixo.setSelectionRange(pos, pos); } catch (e) {}
      api.passo('caixa:' + f.chave + ':prefixo');
      f.prefixo = campos.prefixo.value.trim();
      marcar('prefixo');
    });
    var campoCnh = campos.cnh.querySelector('.campo-selecao');
    RosterWork.campos.mostrarSelecao(campoCnh, f.cnh);
    campoCnh.disabled = ctx.soLeitura;
    RosterWork.campos.ligarSelecao(campoCnh, function (valor) {
      if (valor === f.cnh) return;
      api.passo();
      f.cnh = valor;
      RosterWork.campos.mostrarSelecao(campoCnh, f.cnh);
      marcar('cnh');
    });
    ['inicio', 'fim'].forEach(function (c) {
      campos[c].value = f[c] || '';
      campos[c].disabled = ctx.soLeitura;
      RosterWork.campos.ligarData(campos[c]);
      campos[c].addEventListener('input', function () {
        if (campos[c].value === (f[c] || '')) return;
        api.passo('caixa:' + f.chave + ':' + c);
        f[c] = campos[c].value;
        marcar(c);
      });
    });
    if (f.comecou_antes) campos.inicio.disabled = true;   /* a que começou antes do limite dos 7 dias só muda o fim */

    no.querySelector('.nova-distribuicao-troca-fechar').addEventListener('click', function () { desistir(api, f); });
    destino.appendChild(no);
  }

  /* no cartão aberto do posto: as mudanças dele (as gravadas e as do rascunho) em notas fechadas e a aberta na caixa.
     posto = { id, nome, cnh }; devolve se há uma caixa aberta (ela toma o lugar do resto do cartão), se há uma
     viatura temporária que não terminou e se a remoção já está marcada */
  function listar(destino, api, ctx, posto) {
    var hoje = api.dados().hoje;
    var todas = gravadas(api.dados(), posto.id)
      .concat(rascunho.filter(function (e) { return !e.id && e.posto_id === posto.id; }));
    var vivas = todas.filter(function (e) { return !e.excluir; });
    var aberto = vivas.filter(function (e) { return e.chave === aberta; })[0];
    if (aberto) caixa(destino, api, ctx, aberto);
    vivas.forEach(function (e) {
      if (e === aberto) return;
      var lt = nota(e);
      var editar = lt.querySelector('.nova-distribuicao-editar');
      var tirar = lt.querySelector('.nova-distribuicao-remover');
      editar.disabled = ctx.soLeitura;
      tirar.disabled = ctx.soLeitura || e.comecou_antes;
      editar.addEventListener('click', function () { abrirCaixa(api, e); });
      tirar.addEventListener('click', function () { excluirLinha(api, e); });
      destino.appendChild(lt);
    });
    return {
      aberta: !!aberto,
      substituindo: vivas.some(function (e) {
        var fim = RosterWork.data.paraISO(e.fim);
        return e.tipo === 'substituicao' && (!fim || fim >= hoje);
      }),
      excluindo: vivas.some(function (e) { return e.tipo === 'exclusao'; })
    };
  }

  /* uma nova, aberta na caixa: posto = { id, nome } */
  function nova(api, tipo, posto) {
    abrirCaixa(api, {
      chave: 'nova:' + (++novas), tipo: tipo, id: null, posto_id: posto.id, posto: posto.nome,
      prefixo: '', cnh: null, inicio: '', fim: '', comecou_antes: false, excluir: false, erros: {}
    });
  }

  /* antes do Salvar: confere as mudadas (as frases ficam em cada uma e a 1ª com erro abre) */
  function conferir(dados) {
    var primeira = null;
    rascunho.forEach(function (f) {
      f.erros = mudou(f) && !f.excluir ? errosDe(f, dados.limite) : {};
      if (!primeira && Object.keys(f.erros).length) primeira = f;
    });
    if (primeira) aberta = primeira.chave;
    return !primeira;
  }

  /* o que vai para o banco no Salvar */
  function operacoes() {
    return rascunho.filter(mudou).map(function (e) {
      if (e.excluir) return { tipo: e.tipo, id: e.id, excluir: true };
      return {
        tipo: e.tipo, id: e.id, posto_id: e.posto_id, prefixo: e.tipo === 'substituicao' ? e.prefixo : null,
        cnh: e.tipo === 'substituicao' ? e.cnh : null,
        inicio: RosterWork.data.paraISO(e.inicio), fim: e.tipo === 'exclusao' || !e.fim ? null : RosterWork.data.paraISO(e.fim)
      };
    });
  }

  /* as notas das mudanças do posto no cartão fechado, sem o editar e a lixeira (sem as que vão sair no Salvar); devolve
     quantas */
  function notas(destino, api, posto) {
    var lista = gravadas(api.dados(), posto.id).concat(rascunho.filter(function (e) { return !e.id && e.posto_id === posto.id; }))
      .filter(function (e) { return !e.excluir; });
    lista.forEach(function (e) {
      var no = nota(e);
      no.querySelector('.nova-distribuicao-viatura-acoes').remove();
      destino.appendChild(no);
    });
    return lista.length;
  }

  window.RosterWork.novaDistribuicaoCaixas = {
    listar: listar,
    nova: nova,
    notas: notas,
    /* o posto (id) da mudança aberta na caixa, ou nulo: o cartão dele fica aberto */
    postoAberto: function () {
      var e = rascunho.filter(function (x) { return x.chave === aberta; })[0];
      return e ? e.posto_id : null;
    },
    /* as mudanças ainda não salvas: se há, o que vai para o banco, a conferência antes do Salvar e o descarte
       (Salvar, Cancelar, outra unidade ou outra versão) */
    temRascunho: function () { return rascunho.some(mudou); },
    operacoes: operacoes,
    conferir: conferir,
    descartar: function () { rascunho = []; aberta = null; },
    /* a foto para o Desfazer e a volta a ela (nova-distribuicao-historico.js, pela página) */
    estado: function () { return { r: rascunho, a: aberta }; },
    voltar: function (o) { rascunho = o.r; aberta = o.a; }
  };
})();
