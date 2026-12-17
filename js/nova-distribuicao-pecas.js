/* ============================================================
   NOVA DISTRIBUIÇÃO — as peças comuns dos blocos
   Moldes da Distribuição (ajustes.html) montados com os dados: o bloco
   cinza da unidade, o cartão que abre (resposta embaixo) e o sempre
   aberto, a caixa de marcar, a bolinha, os campos de seleção (os de
   função em Posto | Função, alinhados), o número, as setas, a trava,
   o erro no campo e o que muda na mudança agendada (a borda escura e
   a frase com o calendário). Também os nomes: uma função é sempre
   "Função · Posto"; na tela vira "Posto · Função", com a Central de
   Operações curta nas listas de escolha (o nome inteiro na dica).
   ============================================================ */
(function () {
  'use strict';
  window.RosterWork = window.RosterWork || {};

  var FORMATO_PREFIXO = /^[A-Z]+-[0-9]+$/;
  var CURTOS = { 'Central de Operações': 'Central' };

  function M() { return RosterWork.mensagens.novaDistribuicao; }
  function tpl(nome) { return RosterWork.tpl('tpl-nova-distribuicao-' + nome); }

  function texto(modelo, valores) {
    return Object.keys(valores || {}).reduce(function (t, k) { return t.split('{' + k + '}').join(valores[k]); }, modelo || '');
  }

  function mover(arr, i, passo) {
    var j = i + passo;
    if (j < 0 || j >= arr.length) return;
    var guardado = arr[i];
    arr[i] = arr[j];
    arr[j] = guardado;
  }

  /* ---------- nomes ---------- */

  /* "Efetivo 2 · ABT-14935" → { funcao: 'Efetivo 2', posto: 'ABT-14935' } */
  function partes(nome) {
    var i = (nome || '').indexOf(' · ');
    return i < 0 ? { funcao: nome || '', posto: '' } : { funcao: nome.slice(0, i), posto: nome.slice(i + 3) };
  }

  function postoCurto(posto) { return CURTOS[posto] || posto; }

  /* a função de vários lugares no posto, nos Acúmulos: todos os lugares ("Efetivo:todos · ABT-41") e quem cobre pela
     antiguidade ("Efetivo:antigo · ABT-41", "Efetivo:moderno · ABT-41") → { base, qual, posto }; um lugar, null */
  function grupoDe(nome) {
    var m = /^([^·:]+):(todos|antigo|moderno) · (.+)$/.exec(nome || '');
    return m ? { base: m[1], qual: m[2], posto: m[3] } : null;
  }

  function funcaoDe(ctx, nome) {
    return ((ctx.calc && ctx.calc.funcoes) || []).filter(function (f) { return f.nome === nome; })[0] || null;
  }

  /* a função como aparece: o nome da tela que o banco manda, sem número e igual em todos os blocos ("Chefe de Socorro",
     "Condutor", "1º Efetivo", "2º Rádio Operador"; o ordinal só no posto com dois ou mais desses lugares). Sem ele, o
     rótulo pelo lugar (inteiro na Ordem de importância). O nome guardado ("Efetivo 3 · ABT-14935") não muda */
  function rotulo(ctx, nome, inteiro) {
    var g = grupoDe(nome);
    if (g) return texto(M().grupoNomes[g.qual], { funcao: g.base });
    var f = funcaoDe(ctx, nome);
    if (f && f.tela) return f.tela;
    if (f && f.rotulo) return inteiro ? f.rotulo : (f.curto || f.rotulo);
    var p = partes(nome);
    return f && f.papel ? p.funcao + ' · ' + f.papel : p.funcao;
  }

  /* "Posto · Função" (o posto curto) */
  function completo(ctx, nome, inteiro) {
    if (!nome) return '';
    return postoCurto(partes(nome).posto) + ' · ' + rotulo(ctx, nome, inteiro);
  }

  function papel(ctx) { return (ctx.calc && ctx.calc.papel) || ''; }
  function proprias(ctx) { return (papel(ctx) ? [papel(ctx)] : []).concat((ctx.resp && ctx.resp.ordem) || []); }

  /* ---------- erros e pendências do banco ---------- */

  function erros(ctx, chave) {
    return ((ctx.calc && ctx.calc.erros) || []).filter(function (e) { return e.chave === chave; }).map(function (e) { return e.texto; });
  }
  function pendente(ctx, chave) { return ((ctx.calc && ctx.calc.pendencias) || []).indexOf(chave) >= 0; }

  function erroCampo(destino, frase) {
    var p = tpl('erro-campo');
    p.textContent = frase;
    destino.appendChild(p);
    return p;
  }

  /* ---------- o que muda na mudança agendada (as diferenças do banco) ---------- */

  function diferenca(ctx, chave) {
    return ((ctx.calc && ctx.calc.diferencas) || []).filter(function (d) { return d.chave === chave; })[0] || null;
  }

  /* vendo a em vigor: "Muda em 10/11/2026: ..."; vendo a mudança agendada: "Antes: ..." */
  function fraseMuda(ctx, d) {
    return ctx.agenda && ctx.agenda.vendo ? texto(M().antes, { texto: d.la })
                                          : texto(M().mudaEm, { data: ctx.agenda ? ctx.agenda.data : '', texto: d.la });
  }

  /* na função com pessoa própria, a linha da ordem compara só o que ela escolhe: o banco manda o de antes de cada lugar
     com exceção (nulo, não mudou) e o dos demais. lugar = o 1º, o 2º... da linha (nulo, a função de um lugar só, que
     segue a regra); sem lugar, ou sem a conta por lugar, a função inteira */
  function doLugar(d, lugar) {
    if (!d || lugar === undefined || !d.lugares) return d;
    var la = lugar != null && Object.prototype.hasOwnProperty.call(d.lugares, String(lugar)) ? d.lugares[String(lugar)] : d.demais;
    return la == null ? null : { la: la };
  }

  /* a frase embaixo do que muda, em destino; com cartao, também a borda escura nele; lugar, o da linha (doLugar).
     Devolve se mudou */
  function marcarMuda(destino, ctx, chave, cartao, lugar) {
    var d = doLugar(diferenca(ctx, chave), lugar);
    if (!d) return false;
    var linha = tpl('muda');
    linha.querySelector('.nova-distribuicao-muda-texto').textContent = fraseMuda(ctx, d);
    destino.appendChild(linha);
    if (cartao) cartao.classList.add('nova-distribuicao-cartao--muda');
    return true;
  }

  /* a marca pequena (na linha da ordem): o calendário, com a frase na dica */
  function marcaMuda(ctx, chave) {
    var d = diferenca(ctx, chave);
    if (!d) return null;
    var marca = tpl('muda-marca');
    marca.setAttribute('data-dica', fraseMuda(ctx, d));
    return marca;
  }

  /* troca o corpo da página por um molde (carregando, falha, vazio); frase = o texto dele */
  function mostrarNoCorpo(molde, frase) {
    var corpo = document.getElementById('nova-distribuicao-corpo');
    if (!corpo) return null;
    corpo.textContent = '';
    var no = tpl(molde);
    if (no && frase) no.textContent = frase;
    if (no) corpo.appendChild(no);
    return no;
  }

  /* o resumo dos erros no alto da página (frases) */
  function resumoErros(conteudo, frases) {
    if (!frases.length) return;
    var nota = tpl('erros');
    frases.forEach(function (frase) {
      var linha = tpl('erro');
      linha.textContent = frase;
      nota.querySelector('.nova-distribuicao-erros-lista').appendChild(linha);
    });
    conteudo.appendChild(nota);
  }

  /* ---------- estrutura ---------- */

  /* o bloco cinza da unidade, com o título dentro; devolve onde vão os cartões. alcance = a frase ao lado do nome,
     quando não é a de sempre (o ritmo da companhia não é compartilhado: '') */
  function unidade(corpo, ctx, alcance) {
    var bloco = tpl('unidade-bloco');
    bloco.querySelector('.nova-distribuicao-unidade-nome').textContent = ctx.nome;
    bloco.querySelector('.nova-distribuicao-unidade-alcance').textContent = alcance != null ? alcance : (ctx.ehCia ? M().compartilhado : M().soDeste);
    corpo.appendChild(bloco);
    return bloco.querySelector('.nova-distribuicao-unidade-corpo');
  }

  /* as linhas da resposta: textos, ou { texto, falta, dica } */
  function respostas(lugar, linhas) {
    lugar.textContent = '';
    linhas.forEach(function (l) {
      var item = typeof l === 'string' ? { texto: l } : l;
      var p = tpl('resposta-linha');
      p.textContent = item.texto;
      if (item.falta) p.classList.add('nova-distribuicao-resposta-linha--falta');
      lugar.appendChild(p);
    });
  }

  /* cartão fechado com a resposta embaixo; ao clicar, abre as opções (montar).
     extra = { numeros, reserva, muda, aberto }: os números do efetivo ([mín., ideal, máx.] ou uma frase) e o selo
     Reserva no cabeçalho; muda = a chave
     (ou as chaves) da diferença que marca o cartão, fechado e aberto; aberto = fica aberto (a caixa de uma
     mudança com data aberta dentro dele) */
  function cartao(destino, api, ctx, id, titulo, linhas, montar, comErro, extra) {
    var caixa = tpl('cartao');
    var cab = caixa.querySelector('.nova-distribuicao-cartao-cabecalho');
    var aberto = !!(extra && extra.aberto) || api.aberto() === ctx.lado + ':' + id;
    caixa.querySelector('.nova-distribuicao-cartao-titulo').textContent = titulo;
    var numeros = caixa.querySelector('.nova-distribuicao-cartao-numeros');
    var valores = extra && extra.numeros;
    if (Array.isArray(valores)) {
      var colunas = tpl('numeros');
      colunas.querySelectorAll('[data-numero]').forEach(function (el) { el.textContent = String(valores[Number(el.getAttribute('data-numero'))]); });
      numeros.appendChild(colunas);
    } else numeros.textContent = valores || '';
    caixa.querySelector('.nova-distribuicao-cartao-reserva').classList.toggle('oculto', !(extra && extra.reserva));
    caixa.classList.toggle('nova-distribuicao-cartao--erro', !!comErro);
    var res = caixa.querySelector('.nova-distribuicao-cartao-resposta');
    respostas(res, linhas);
    cab.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    cab.addEventListener('click', function () { api.abrir(ctx.lado + ':' + id); });
    if (aberto) {
      var opcoes = caixa.querySelector('.nova-distribuicao-cartao-opcoes');
      opcoes.classList.remove('oculto');
      res.classList.add('oculto');
      montar(opcoes);
    }
    [].concat((extra && extra.muda) || []).forEach(function (chave) { marcarMuda(caixa, ctx, chave, caixa); });
    destino.appendChild(caixa);
    return caixa;
  }

  /* cartão sempre aberto; ctx e muda (a chave da diferença) marcam o que muda */
  function fixo(destino, titulo, montar, ctx, muda) {
    var caixa = tpl('cartao-fixo');
    var tit = caixa.querySelector('.nova-distribuicao-cartao-titulo');
    if (titulo) tit.textContent = titulo; else tit.classList.add('oculto');
    montar(caixa.querySelector('.nova-distribuicao-cartao-conteudo'));
    if (ctx && muda) marcarMuda(caixa, ctx, muda, caixa);
    destino.appendChild(caixa);
    return caixa;
  }

  function trava(destino, frase) {
    var t = tpl('trava');
    t.querySelector('.nova-distribuicao-trava-texto').textContent = frase;
    destino.appendChild(t);
    return t;
  }

  /* bloqueio = { sobe, desce }: o motivo de a seta ficar inativa (vira a dica dela) */
  function setas(linha, indice, total, aoMover, travado, bloqueio) {
    var subir = linha.querySelector('.nova-distribuicao-subir');
    var descer = linha.querySelector('.nova-distribuicao-descer');
    var motivos = bloqueio || {};
    subir.disabled = !!travado || indice === 0 || !!motivos.sobe;
    descer.disabled = !!travado || indice === total - 1 || !!motivos.desce;
    if (motivos.sobe && indice > 0) subir.setAttribute('data-dica', motivos.sobe);
    if (motivos.desce && indice < total - 1) descer.setAttribute('data-dica', motivos.desce);
    subir.addEventListener('click', function () { aoMover(-1); });
    descer.addEventListener('click', function () { aoMover(1); });
  }

  /* ---------- escolhas ---------- */

  /* caixa de marcar (botão role=checkbox com a .caixa-selecao dentro) */
  function marcar(botao, marcado, aoMudar, travado) {
    botao.setAttribute('aria-checked', marcado ? 'true' : 'false');
    botao.querySelector('.caixa-selecao').classList.toggle('caixa-selecao--marcada', !!marcado);
    botao.disabled = !!travado;
    if (aoMudar) botao.addEventListener('click', function () { aoMudar(!marcado); });
    return botao;
  }

  /* bolinhas do molde: marca a atual e avisa a escolhida */
  function bolinhas(caixa, nomeGrupo, marcado, aoMudar, travado) {
    caixa.querySelectorAll('input[type="radio"][data-valor]').forEach(function (inp) {
      var valor = inp.getAttribute('data-valor');
      inp.name = nomeGrupo;
      inp.checked = marcado(valor);
      inp.disabled = !!travado;
      inp.addEventListener('change', function () { aoMudar(valor); });
    });
    return caixa;
  }

  function prepararGatilho(caixa, textoAtual, vazio, rotuloCampo, travado, comErro) {
    var gatilho = caixa.querySelector('.campo-selecao');
    var alvo = gatilho.querySelector('.campo-selecao-texto');
    if (rotuloCampo) gatilho.setAttribute('aria-label', rotuloCampo);
    alvo.textContent = textoAtual || vazio || M().escolha;
    alvo.classList.toggle('campo-selecao-texto--vazio', !textoAtual);
    gatilho.disabled = !!travado;
    caixa.classList.toggle('nova-distribuicao-espaco--erro', !!comErro);
    return gatilho;
  }

  /* seleção com opções dos dados: itens = [{ valor, texto }]; op = { vazio, rotulo, travado, erro } */
  function selecao(itens, atual, aoEscolher, op) {
    op = op || {};
    var caixa = tpl('selecao');
    var menu = caixa.querySelector('.dropdown-menu');
    var escolhido = itens.filter(function (o) { return o.valor === atual; })[0];
    prepararGatilho(caixa, escolhido ? escolhido.texto : '', op.vazio, op.rotulo, op.travado, op.erro);
    itens.forEach(function (o) {
      var item = tpl('selecao-item');
      item.textContent = o.texto;
      if (o.valor === atual) item.classList.add('dropdown-item--ativo');
      item.addEventListener('click', function () { if (o.valor !== atual) aoEscolher(o.valor); });
      menu.appendChild(item);
    });
    return caixa;
  }

  /* seleção de função: a lista agrupada por posto, na ordem das funções do banco (os postos na ordem do
     bloco Postos e, dentro de cada um, o lugar); o título do posto com o nome inteiro e, embaixo, as funções */
  function selecaoFuncoes(ctx, nomes, atual, aoEscolher, op) {
    op = op || {};
    var caixa = tpl('selecao');
    var menu = caixa.querySelector('.dropdown-menu');
    menu.classList.add('nova-distribuicao-selecao-menu--funcoes');
    var gatilho = prepararGatilho(caixa, atual && nomes.indexOf(atual) >= 0 ? completo(ctx, atual) : '', op.vazio, op.rotulo, op.travado, op.erro);
    var cheio = partes(atual).posto;
    if (atual && CURTOS[cheio]) gatilho.setAttribute('data-dica', cheio);
    var funcoes = (ctx.calc && ctx.calc.funcoes) || [];
    var ordem = funcoes.map(function (f) { return f.nome; });
    /* o grupo ("Efetivo, todos", "o mais antigo", "o mais moderno") logo depois do último lugar da função no posto */
    var depois = { todos: 0.1, antigo: 0.2, moderno: 0.3 };
    var lugar = function (nome) {
      var g = grupoDe(nome);
      if (!g) { var k = ordem.indexOf(nome); return k < 0 ? ordem.length : k; }
      var ultimo = ordem.length;
      funcoes.forEach(function (f, i) { if (!f.papel && f.posto === g.posto && f.funcao.replace(/ \d+$/, '') === g.base) ultimo = i; });
      return ultimo + depois[g.qual];
    };
    var postoAnterior = null;
    nomes.slice().sort(function (a, b) { return lugar(a) - lugar(b); }).forEach(function (nome) {
      var posto = partes(nome).posto;
      if (posto !== postoAnterior) {
        var titulo = tpl('selecao-posto');
        titulo.textContent = posto;
        menu.appendChild(titulo);
        postoAnterior = posto;
      }
      var item = tpl('selecao-funcao');
      item.textContent = rotulo(ctx, nome);
      if (nome === atual) item.classList.add('dropdown-item--ativo');
      item.addEventListener('click', function () { if (nome !== atual) aoEscolher(nome); });
      menu.appendChild(item);
    });
    return caixa;
  }

  /* seleção com as opções escritas no molde (praça/oficial, sentido, aviso); preparar (opcional) acrescenta ou esconde
     opções antes de ligar (as unidades e os postos das regras) */
  function selecaoFixa(nome, atual, aoEscolher, travado, comErro, preparar) {
    var caixa = tpl(nome);
    if (preparar) preparar(caixa);
    var gatilho = caixa.querySelector('.campo-selecao');
    var alvo = gatilho.querySelector('.campo-selecao-texto');
    gatilho.disabled = !!travado;
    caixa.classList.toggle('nova-distribuicao-espaco--erro', !!comErro);
    caixa.querySelectorAll('.dropdown-item').forEach(function (item) {
      var valor = item.getAttribute('data-valor');
      if (atual != null && valor === String(atual)) {
        item.classList.add('dropdown-item--ativo');
        alvo.textContent = item.textContent;
        alvo.classList.remove('campo-selecao-texto--vazio');
      }
      item.addEventListener('click', function () { if (valor !== String(atual)) aoEscolher(valor); });
    });
    return caixa;
  }

  /* número (geral-dropdown-numeros) */
  function numero(de, ate, atual, aoEscolher, rotuloCampo, travado) {
    var caixa = tpl('numero');
    var opcoes = [];
    for (var n = de; n <= ate; n++) opcoes.push(n);
    prepararGatilho(caixa, String(atual), '', rotuloCampo, travado, false);
    RosterWork.dropdownNumeros.preencher(caixa.querySelector('.dropdown-menu'), {
      opcoes: opcoes, valor: atual, aoEscolher: function (v) { if (v !== atual) aoEscolher(v); }
    });
    return caixa;
  }

  window.RosterWork.novaDistribuicaoPecas = {
    FORMATO_PREFIXO: FORMATO_PREFIXO,
    tpl: tpl, texto: texto, mover: mover,
    partes: partes, postoCurto: postoCurto, grupoDe: grupoDe, funcaoDe: funcaoDe, rotulo: rotulo, completo: completo,
    papel: papel, proprias: proprias,
    erros: erros, pendente: pendente, erroCampo: erroCampo, resumoErros: resumoErros, mostrarNoCorpo: mostrarNoCorpo,
    diferenca: diferenca, marcarMuda: marcarMuda, marcaMuda: marcaMuda,
    unidade: unidade, respostas: respostas, cartao: cartao, fixo: fixo, trava: trava, setas: setas,
    marcar: marcar, bolinhas: bolinhas, selecao: selecao, selecaoFuncoes: selecaoFuncoes,
    selecaoFixa: selecaoFixa, numero: numero
  };
})();
