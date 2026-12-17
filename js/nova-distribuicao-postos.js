/* ============================================================
   NOVA DISTRIBUIÇÃO — bloco 2 (Postos)
   Um cartão por posto: primeiro as instalações (a segunda do mesmo
   tipo com o número, "Central de Operações 2"), depois as viaturas,
   com o Nº seguindo de uma lista para a outra. Fechado: o Nº, o nome
   (a viatura com a CNH), Mín. · Ideal · Máx. e o selo Reserva
   (-efetivo) e, embaixo, as frases do efetivo, as mudanças com data e
   os erros; na viatura, as setas da ordem na escala ao lado da seta
   do cartão. Na viatura, a troca de nome marcada numa nota (fechado
   e aberto). Aberto: na viatura, o prefixo (vale ao sair do campo;
   fora do formato fica só no campo, em vermelho), a CNH e os Nomes
   da viatura (um por período, só para ver); as
   mudanças com data (-caixas; a caixa aberta toma o lugar do resto
   do cartão); o efetivo e as funções por nível (-efetivo); e os
   botões Substituir temporariamente (só a viatura), Tirar da escala
   temporariamente e Remover da unidade (vermelho). O posto gravado sai pela remoção com data (a
   caixa); o novo, ainda não salvo, só tem o Remover e sai da lista
   na hora; a Central de Operações do pelotão não tem nenhum.
   Embaixo de cada lista, Adicionar instalação (o menu dos tipos) e
   Adicionar viatura.
   ============================================================ */
(function () {
  'use strict';
  window.RosterWork = window.RosterWork || {};

  var TIPOS = ['Central de Operações', 'Rancho', 'Almoxarifado'];

  function M() { return RosterWork.mensagens.novaDistribuicao; }
  function P() { return RosterWork.novaDistribuicaoPecas; }
  function K() { return RosterWork.novaDistribuicaoCaixas; }
  function Ef() { return RosterWork.novaDistribuicaoEfetivo; }

  /* o nome da instalação nova do tipo: o tipo, ou o tipo com o primeiro número livre (2, 3...) */
  function nomeNovo(tipo, nomes) {
    if (nomes.indexOf(tipo) < 0) return tipo;
    var n = 2;
    while (nomes.indexOf(tipo + ' ' + n) >= 0) n++;
    return tipo + ' ' + n;
  }

  /* o id do cartão: o código do posto gravado (o mesmo quando ele sobe ou desce); o novo, pela posição na lista */
  function idCartao(posto, tipo, i) { return 'posto-' + (posto.id || tipo + '-novo-' + i); }

  /* as mudanças com data do posto gravado, em notas no fim do cartão fechado (só no lado da unidade); devolve quantas */
  function notasDe(ctx, api, id) {
    return function (onde) { return id && ctx.lado === 'unidade' ? K().notas(onde, api, { id: id }) : 0; };
  }

  function comFalta(linhas) { return linhas.some(function (l) { return l && l.falta; }); }

  /* o cartão do posto: como o P().cartao, com o Nº na frente do nome e as setas da ordem fora do botão do cabeçalho.
     extra = { numeros ([mín., ideal, máx.] ou uma frase), reserva, muda (as chaves da diferença), aberto,
     setas ({ i, total, mover }; sem elas, o lugar delas fica vazio), notas (as mudanças com data no cartão fechado) } */
  function cartao(destino, api, ctx, id, numero, titulo, linhas, montar, comErro, extra) {
    var caixa = P().tpl('cartao-posto');
    var cab = caixa.querySelector('.nova-distribuicao-cartao-cabecalho');
    var aberto = !!extra.aberto || api.aberto() === ctx.lado + ':' + id;
    caixa.querySelector('.nova-distribuicao-linha-ordem').textContent = numero;
    caixa.querySelector('.nova-distribuicao-cartao-titulo').textContent = titulo;
    var numeros = caixa.querySelector('.nova-distribuicao-cartao-numeros');
    if (Array.isArray(extra.numeros)) {
      var colunas = P().tpl('numeros');
      colunas.querySelectorAll('[data-numero]').forEach(function (el) { el.textContent = String(extra.numeros[Number(el.getAttribute('data-numero'))]); });
      numeros.appendChild(colunas);
    } else numeros.textContent = extra.numeros;
    caixa.querySelector('.nova-distribuicao-cartao-reserva').classList.toggle('oculto', !extra.reserva);
    caixa.classList.toggle('nova-distribuicao-cartao--erro', !!comErro);
    var setas = caixa.querySelector('.nova-distribuicao-cartao-setas');
    if (extra.setas) P().setas(setas, extra.setas.i, extra.setas.total, extra.setas.mover, ctx.soLeitura);
    else setas.classList.add('nova-distribuicao-cartao-setas--vazia');
    var res = caixa.querySelector('.nova-distribuicao-cartao-resposta');
    P().respostas(res, linhas);
    var notas = aberto ? 0 : extra.notas(res);
    res.classList.toggle('oculto', aberto || !(linhas.length + notas));
    cab.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    cab.addEventListener('click', function () { api.abrir(ctx.lado + ':' + id); });
    if (aberto) {
      var opcoes = caixa.querySelector('.nova-distribuicao-cartao-opcoes');
      opcoes.classList.remove('oculto');
      montar(opcoes);
    }
    extra.muda.forEach(function (chave) { P().marcarMuda(caixa, ctx, chave, caixa); });
    destino.appendChild(caixa);
  }

  /* o cartão aberto: as mudanças com data (a caixa aberta fica sozinha, no lugar do resto), o efetivo e os botões.
     antes(lugar) = o que vem antes das mudanças (o prefixo e a CNH da viatura); tirar() = o posto novo sai da lista */
  function montarPosto(lugar, ctx, api, posto, d, mudarPosto, op) {
    var mudancas = P().tpl('posto-mudancas');
    var marcas = posto.id && ctx.lado === 'unidade' ? K().listar(mudancas, api, ctx, posto) : {};
    if (marcas.aberta) { lugar.appendChild(mudancas); return; }
    if (op.antes) op.antes(lugar);
    if (mudancas.children.length) lugar.appendChild(mudancas);
    Ef().montar(lugar, ctx, d, mudarPosto);
    if (op.semAcoes) return;
    var botoes = P().tpl('posto-botoes');
    var gravado = !!posto.id && ctx.lado === 'unidade';
    var trocar = botoes.querySelector('.nova-distribuicao-posto-trocar');
    var fora = botoes.querySelector('.nova-distribuicao-posto-fora');
    var remover = botoes.querySelector('.nova-distribuicao-posto-remover');
    trocar.classList.toggle('oculto', !op.viatura || !gravado);
    trocar.disabled = ctx.soLeitura || op.digitado || !!marcas.substituindo;
    if (marcas.substituindo) trocar.setAttribute('data-dica', P().texto(M().trocaUmaPorVez, { viatura: posto.nome }));
    trocar.addEventListener('click', function () { K().nova(api, 'substituicao', posto); });
    fora.classList.toggle('oculto', !gravado);
    fora.disabled = ctx.soLeitura;
    fora.addEventListener('click', function () { K().nova(api, 'fora', posto); });
    remover.disabled = ctx.soLeitura || (!!posto.id && (!gravado || !!marcas.excluindo));
    if (marcas.excluindo) remover.setAttribute('data-dica', M().exclusaoMarcada);
    remover.addEventListener('click', function () {
      if (posto.id) K().nova(api, 'exclusao', posto);
      else op.tirar();
    });
    lugar.appendChild(botoes);
  }

  /* ---------- instalações ---------- */

  function cartaoInstalacao(u, ctx, api, inst, i, postoCaixa) {
    var d = Ef().dados(ctx, inst, 'i');
    var posto = { id: inst.id, nome: inst.nome, cnh: null };
    var erros = P().erros(ctx, 'instalacao:' + i);
    var linhas = d.frases
      .concat(erros.concat(d.erros).map(function (e) { return { texto: e, falta: true }; }));
    /* a Central de Operações do pelotão nunca sai, nem por um tempo (é ela que exibe as funções especiais): sem Rádio
       Operador, o efetivo dela fica 0 · 0 · 0 */
    var centralFixa = !ctx.ehCia && inst.nome === 'Central de Operações';
    cartao(u, api, ctx, idCartao(inst, 'i', i), (i + 1) + 'º', inst.nome, linhas, function (lugar) {
      montarPosto(lugar, ctx, api, posto, d, function (fn) {
        api.mudar(ctx.lado, function (x) { if (x.instalacoes[i]) fn(x.instalacoes[i]); });
      }, {
        semAcoes: centralFixa,
        antes: function (onde) { erros.forEach(function (e) { P().erroCampo(onde, e); }); },
        tirar: function () { api.mudar(ctx.lado, function (x) { x.instalacoes.splice(i, 1); }); }
      });
    }, comFalta(linhas) || !d.completo, {
      numeros: d.completo ? d.efetivo : M().efetivoFalta, reserva: d.reserva, aberto: !!inst.id && postoCaixa === inst.id,
      muda: ['instalacao:' + inst.nome, 'efetivo:' + inst.nome], notas: notasDe(ctx, api, inst.id)
    });
  }

  /* Adicionar instalação: o botão abre o menu dos tipos; a nova entra na ordem dos tipos */
  function novaInstalacao(u, ctx, api, insts) {
    var nova = P().tpl('nova-instalacao');
    nova.querySelector('.botao').disabled = ctx.soLeitura;
    var nomes = insts.map(function (o) { return o.nome; });
    nova.querySelectorAll('.dropdown-item[data-valor]').forEach(function (item) {
      item.addEventListener('click', function () {
        var nome = nomeNovo(item.getAttribute('data-valor'), nomes);
        api.mudar(ctx.lado, function (x) {
          x.instalacoes.push({ nome: nome, efetivo: [null, null, null] });
          x.instalacoes.sort(function (a, b) {
            var ta = TIPOS.indexOf(a.nome.replace(/ \d+$/, '')), tb = TIPOS.indexOf(b.nome.replace(/ \d+$/, ''));
            return ta - tb || (Number((a.nome.match(/ (\d+)$/) || [0, 1])[1]) - Number((b.nome.match(/ (\d+)$/) || [0, 1])[1]));
          });
        });
      });
    });
    u.appendChild(nova);
  }

  /* ---------- viaturas ---------- */

  /* o que a viatura acusa: o prefixo digitado fora do formato ou vazio (a nova sem prefixo só acusa quando o campo
     fica vazio ao sair, ou no Salvar), os erros do banco e a falta da CNH (desta viatura: com prefixo repetido, a
     outra não acende) */
  function avisosViatura(ctx, api, v, i) {
    var digitado = api.invalido(ctx.lado + ':viatura:' + i);
    return {
      digitado: digitado,
      erros: digitado != null ? [digitado ? M().prefixoInvalido : M().prefixoVazio] : (v.nome ? P().erros(ctx, 'viatura:' + i) : []),
      faltaCnh: !!v.nome && !v.cnh && P().pendente(ctx, 'carteira:' + v.nome)
    };
  }

  /* o prefixo e a CNH no cartão aberto, com os erros embaixo */
  function camposViatura(lugar, ctx, api, v, i, a) {
    var chave = ctx.lado + ':viatura:' + i;
    var campos = P().tpl('posto-viatura');
    var erros = campos.querySelector('.nova-distribuicao-posto-erros');
    var inp = campos.querySelector('.nova-distribuicao-prefixo');
    inp.id = 'nova-distribuicao-prefixo-' + ctx.lado + '-' + i;
    inp.value = a.digitado != null ? a.digitado : v.nome;
    inp.disabled = ctx.soLeitura;
    inp.classList.toggle('nova-distribuicao-entrada--erro', a.erros.length > 0);
    inp.addEventListener('input', function () {
      var pos = inp.selectionStart;
      inp.value = inp.value.toUpperCase();
      try { inp.setSelectionRange(pos, pos); } catch (e) {}
    });
    inp.addEventListener('change', function () {
      var novo = inp.value.trim().toUpperCase();
      if (novo && novo === v.nome) { api.invalido(chave, null); api.redesenhar(); return; }
      if (!P().FORMATO_PREFIXO.test(novo)) { api.invalido(chave, inp.value.trim()); api.redesenhar(); return; }
      api.invalido(chave, null);
      api.renomear(ctx.lado, i, v.nome, novo);
    });
    /* saiu do campo vazio sem digitar: acusa só aqui, sem redesenhar (o clique que tirou o foco não se perde); o campo
       tirado da tela por um redesenho não acusa */
    inp.addEventListener('blur', function () {
      setTimeout(function () {
        if (!inp.isConnected || v.nome || inp.value.trim() || api.invalido(chave) != null) return;
        api.invalido(chave, '');
        inp.classList.add('nova-distribuicao-entrada--erro');
        P().erroCampo(erros, M().prefixoVazio);
        erros.classList.remove('oculto');
      }, 0);
    });

    var cnh = campos.querySelector('.nova-distribuicao-cnh');
    var campoCnh = cnh.querySelector('.campo-selecao');
    RosterWork.campos.mostrarSelecao(campoCnh, v.cnh);
    campoCnh.disabled = ctx.soLeitura;
    cnh.classList.toggle('nova-distribuicao-espaco--erro', a.faltaCnh);
    RosterWork.campos.ligarSelecao(campoCnh, function (c) {
      if (c !== v.cnh) api.mudar(ctx.lado, function (x) { x.viaturas[i].cnh = c; });
    });

    a.erros.forEach(function (e) { P().erroCampo(erros, e); });
    if (a.faltaCnh) P().erroCampo(erros, M().cnhEscolha);
    erros.classList.toggle('oculto', !erros.children.length);
    lugar.appendChild(campos);
    avisoNome(lugar, ctx, api, v, i);
    listaNomes(lugar, ctx, api, v);
  }

  /* ---------- os nomes da viatura (o histórico do prefixo; do banco, em prefixos) ---------- */

  function br(iso) { return iso ? RosterWork.data.isoParaBR(iso) : ''; }

  /* os nomes da viatura gravada, um por período, do mais antigo ao mais novo (só no lado da unidade) */
  function nomesDe(ctx, api, v) {
    var d = api.dados() || {};
    if (!v.id || ctx.lado !== 'unidade') return [];
    return (d.prefixos || []).filter(function (p) { return p.posto_id === v.id; });
  }

  /* a troca de nome marcada que o cartão mostra (o primeiro nome que começa depois de hoje, com o de antes): "muda" com
     o nome de antes no cartão (a troca vem na mudança agendada), "continua" com o nome novo; nenhuma com o prefixo ou a
     CNH mudados no rascunho */
  function nomeMarcado(ctx, api, v) {
    var d = api.dados() || {};
    var gravada = ((d.atual && d.atual.respostas && d.atual.respostas.viaturas) || []).filter(function (x) { return x.id === v.id; })[0];
    if (!gravada || gravada.nome !== v.nome || gravada.cnh !== v.cnh) return null;
    var nomes = nomesDe(ctx, api, v);
    for (var k = 1; k < nomes.length; k++) {
      var antes = nomes[k - 1];
      var novo = nomes[k];
      if (novo.inicio <= d.hoje) continue;
      if (v.nome === antes.prefixo && v.cnh === antes.cnh) {
        return { frase: 'muda', prefixo: novo.prefixo, cnh: novo.cnh, data: br(novo.inicio), inicio: novo.inicio };
      }
      if (v.nome === novo.prefixo && v.cnh === novo.cnh) {
        return { frase: 'continua', prefixo: antes.prefixo, cnh: antes.cnh, data: br(antes.fim) };
      }
    }
    return null;
  }

  /* a nota da troca de nome marcada, no cartão fechado e no aberto: Ver a mudança (abre a mudança agendada do dia da
     troca, vendo outra versão) ou Voltar ao nome de antes (o prefixo e a CNH de antes no rascunho, um passo do Desfazer); devolve se pôs */
  function avisoNome(lugar, ctx, api, v, i) {
    var m = nomeMarcado(ctx, api, v);
    if (!m) return false;
    var d = api.dados() || {};
    var no = P().tpl('nome-marcado');
    no.querySelectorAll('[data-frase]').forEach(function (x) { x.classList.toggle('oculto', x.getAttribute('data-frase') !== m.frase); });
    no.querySelectorAll('[data-campo]').forEach(function (x) { x.textContent = m[x.getAttribute('data-campo')] || ''; });
    var ver = no.querySelector('.nova-distribuicao-nome-ver');
    var voltar = no.querySelector('.nova-distribuicao-nome-voltar');
    var naData = (d.agendadas || []).filter(function (a) { return a.inicio === m.inicio; })[0];
    ver.classList.toggle('oculto', m.frase !== 'muda' || !naData || !!(d.atual && d.atual.id === naData.id));
    ver.addEventListener('click', function () { api.verMudanca(m.inicio); });
    voltar.classList.toggle('oculto', m.frase !== 'continua');
    voltar.disabled = ctx.soLeitura;
    voltar.addEventListener('click', function () { api.renomear(ctx.lado, i, v.nome, m.prefixo, m.cnh); });
    lugar.appendChild(no);
    return true;
  }

  /* os nomes da viatura no cartão aberto, do mais novo ao mais antigo, só para ver: o de hoje e o que ainda vai começar
     com o selo */
  function listaNomes(lugar, ctx, api, v) {
    var nomes = nomesDe(ctx, api, v);
    if (!nomes.length) return;
    var hoje = (api.dados() || {}).hoje;
    var bloco = P().tpl('nomes');
    var lista = bloco.querySelector('.nova-distribuicao-nomes-lista');
    nomes.slice().reverse().forEach(function (p) {
      var linha = P().tpl('nome');
      var valores = { prefixo: p.prefixo, cnh: p.cnh, inicio: br(p.inicio), fim: br(p.fim) };
      var frase = p.fim ? 'entre' : 'desde';
      linha.querySelectorAll('[data-frase]').forEach(function (x) { x.classList.toggle('oculto', x.getAttribute('data-frase') !== frase); });
      linha.querySelectorAll('[data-campo]').forEach(function (x) { x.textContent = valores[x.getAttribute('data-campo')] || ''; });
      linha.querySelector('.nova-distribuicao-nome-hoje').classList.toggle('oculto', !(p.inicio <= hoje && (!p.fim || p.fim >= hoje)));
      linha.querySelector('.nova-distribuicao-nome-marcada').classList.toggle('oculto', !(p.inicio > hoje));
      lista.appendChild(linha);
    });
    lugar.appendChild(bloco);
  }

  /* base = quantas instalações vêm antes (o Nº da viatura continua a contagem delas) */
  function cartaoViatura(u, ctx, api, v, i, total, base, postoCaixa) {
    var d = Ef().dados(ctx, v, 'v');
    var a = avisosViatura(ctx, api, v, i);
    var posto = { id: v.id, nome: v.nome, cnh: v.cnh };
    var titulo = !v.nome ? M().semPrefixo : P().texto(v.cnh ? M().tituloViatura : M().viaturaSemCnh, { nome: v.nome, cnh: v.cnh });
    var linhas = d.frases
      .concat(a.erros.concat(d.erros).map(function (e) { return { texto: e, falta: true }; }));
    cartao(u, api, ctx, idCartao(v, 'v', i), (base + i + 1) + 'º', titulo, linhas, function (lugar) {
      montarPosto(lugar, ctx, api, posto, d, function (fn) {
        api.mudar(ctx.lado, function (x) { if (x.viaturas[i]) fn(x.viaturas[i]); });
      }, {
        viatura: true,
        digitado: a.digitado != null,
        antes: function (onde) { camposViatura(onde, ctx, api, v, i, a); },
        tirar: function () {
          api.esquecerInvalidos(ctx.lado);
          api.mudar(ctx.lado, function (x) { x.viaturas.splice(i, 1); });
        }
      });
    }, !v.nome || !v.cnh || comFalta(linhas) || !d.completo, {
      numeros: d.completo ? d.efetivo : M().efetivoFalta, reserva: d.reserva, aberto: !!v.id && postoCaixa === v.id,
      muda: v.nome ? ['viatura:' + v.nome, 'efetivo:' + v.nome] : [],
      notas: function (onde) { return (avisoNome(onde, ctx, api, v, i) ? 1 : 0) + notasDe(ctx, api, v.id)(onde); },
      setas: {
        i: i, total: total, mover: function (passo) {
          api.esquecerInvalidos(ctx.lado);
          api.mudar(ctx.lado, function (x) { P().mover(x.viaturas, i, passo); });
        }
      }
    });
  }

  /* Adicionar viatura: a nova entra no fim, com o cartão aberto e o cursor no prefixo */
  function novaViatura(u, ctx, api, vtrs) {
    var nova = P().tpl('nova-viatura');
    nova.disabled = ctx.soLeitura;
    nova.addEventListener('click', function () {
      var i = vtrs.length;
      if (api.aberto() !== ctx.lado + ':' + idCartao({}, 'v', i)) api.abrir(ctx.lado + ':' + idCartao({}, 'v', i));
      api.focarDepois('#nova-distribuicao-prefixo-' + ctx.lado + '-' + i);
      api.mudar(ctx.lado, function (x) { x.viaturas.push({ nome: '', cnh: null, efetivo: [null, null, null] }); });
    });
    u.appendChild(nova);
  }

  /* ---------- o bloco ---------- */

  /* o título de uma lista e, embaixo, o que muda nela na mudança agendada (entrou, saiu ou mudou de ordem) */
  function tituloLista(u, ctx, texto, chave) {
    var t = P().tpl('grupo-titulo');
    t.textContent = texto;
    u.appendChild(t);
    P().marcarMuda(u, ctx, chave);
  }

  function postos(corpo, ctx, api) {
    var r = ctx.resp;
    var insts = r.instalacoes || [];
    var vtrs = r.viaturas || [];
    corpo.appendChild(P().tpl('nota-postos'));
    var u = P().unidade(corpo, ctx);
    /* a caixa de uma mudança com data aberta deixa o cartão do posto dela aberto */
    var postoCaixa = ctx.lado === 'unidade' ? K().postoAberto() : null;

    tituloLista(u, ctx, M().tituloInstalacoes, 'instalacoes');
    if (!insts.length) P().respostas(u, [M().nenhuma]);
    insts.forEach(function (inst, i) { cartaoInstalacao(u, ctx, api, inst, i, postoCaixa); });
    novaInstalacao(u, ctx, api, insts);

    tituloLista(u, ctx, M().tituloViaturas, 'viaturas');
    if (!vtrs.length) P().respostas(u, [M().nenhuma]);
    vtrs.forEach(function (v, i) { cartaoViatura(u, ctx, api, v, i, vtrs.length, insts.length, postoCaixa); });
    novaViatura(u, ctx, api, vtrs);
  }

  window.RosterWork.novaDistribuicaoPostos = {
    postos: postos,
    /* o id do cartão de uma viatura (o pedido da Escala abre o dela) */
    idCartao: idCartao,
    /* as viaturas ainda sem prefixo da unidade e da companhia, na chave dos digitados ('lado:viatura:i') */
    semPrefixo: function (resp, respCia) {
      return [['unidade', resp], ['companhia', respCia]].reduce(function (lista, par) {
        return lista.concat(((par[1] && par[1].viaturas) || []).map(function (v, i) { return v.nome ? null : par[0] + ':viatura:' + i; }));
      }, []).filter(Boolean);
    }
  };
})();
