/* ============================================================
   NOVA DISTRIBUIÇÃO — bloco 5 do questionário
   Ordem de importância: cada linha é uma pessoa, num cartão como os
   dos Postos (o Nº, "Posto · Função", as setas e quem ela escolhe,
   numa frase). A de cima escolhe primeiro. Aberta, a linha pergunta
   quem (o mais antigo ou o mais moderno sem função), a graduação, o
   que fazer se não houver, o aviso e o rodízio. Os acúmulos moram em
   nova-distribuicao-acumulos.js; aqui eles só aparecem.
   Toda mudança passa pelo api.mudar (nova-distribuicao.js).
   ============================================================ */
(function () {
  'use strict';
  window.RosterWork = window.RosterWork || {};

  /* a linha movida por último na ordem ({ lado, nome, passo }): a seta clicada fica marcada no desenho seguinte
     da ordem, depois some */
  var movida = null;

  function M() { return RosterWork.mensagens.novaDistribuicao; }
  function P() { return RosterWork.novaDistribuicaoPecas; }
  function A() { return RosterWork.novaDistribuicaoAcumulos; }

  /* ---------- 5. Ordem de importância ---------- */

  /* as funções de quem está na linha: a própria e as que vão sempre com ela (o Sempre como o banco montou do
     rascunho; sem a conta, o lido) */
  function daPessoa(ctx, nome) {
    var lista = [nome];
    var sempre = (ctx.calc && ctx.calc.respostas && ctx.calc.respostas.sempre) || ctx.resp.sempre || [];
    A().automaticas(ctx, 'sempre').concat(sempre).forEach(function (s) {
      if (s[1] === nome && s[0] && lista.indexOf(s[0]) < 0) lista.push(s[0]);
    });
    return lista;
  }

  /* a linha movida: a borda na seta clicada (fica nela mesmo se ficou inativa), o foco na mesma seta (se ela
     ficou inativa, na outra; a página rola até ela) e o aviso ao leitor de tela */
  function mostrarMovida(linha, numero, passo, api) {
    var subir = linha.querySelector('.nova-distribuicao-subir');
    var descer = linha.querySelector('.nova-distribuicao-descer');
    var seta = passo < 0 ? (subir.disabled ? descer : subir) : (descer.disabled ? subir : descer);
    (passo < 0 ? subir : descer).classList.add('nova-distribuicao-seta--clicada');
    if (!seta.disabled) {
      seta.id = 'nova-distribuicao-ordem-foco';
      api.focarDepois('#nova-distribuicao-ordem-foco');
    }
    var anuncio = document.getElementById('nova-distribuicao-anuncio');
    if (anuncio) anuncio.textContent = P().texto(M().ordemMovida, { n: numero });
  }

  /* a linha da ordem cuja posição muda na mudança agendada: o calendário no Nº, com a frase na dica */
  function marcarLinha(linha, ctx, nome) {
    var marca = P().marcaMuda(ctx, 'ordem:' + nome);
    if (marca) linha.querySelector('.nova-distribuicao-linha-ordem').appendChild(marca);
  }

  /* ---------- quem cada linha escolhe ---------- */
  /* guardado por função e posto (Efetivo · ABTR-14462), do jeito de antes: a regra de todos os lugares e a exceção de um
     lugar (o 1º, o 2º...). Vem do rascunho (quem_escolher) ou, sem ele, da conta do banco; mexer copia o da conta para o
     rascunho, e a tela manda só o quem_escolher (nova-distribuicao-dados.js tira o critério de cada lugar). A tela mostra e
     muda linha por linha: mexer numa linha muda a exceção do lugar dela (a função de um lugar só, a regra); a exceção igual
     à regra sai e, com todos os lugares iguais, vira a regra de todos */

  /* as funções com pessoa própria, por função e posto, na sequência da Ordem de importância:
     [{ grupo: 'Efetivo · ABTR-14462', base, posto, lugares: [{ nome, k, rotulo }] }]; k = o 1º, o 2º... na ordem do lugar
     (o mesmo dos nomes da tela e do banco) */
  function grupos(ctx) {
    var porNome = {};
    var contas = {};
    ((ctx.calc && ctx.calc.funcoes) || []).forEach(function (f) {
      if (f.papel) return;
      var base = f.funcao.replace(/ \d+$/, '');
      var chave = f.posto + '|' + base;
      contas[chave] = (contas[chave] || 0) + 1;   // as funções vêm na ordem do lugar dentro do posto
      porNome[f.nome] = { base: base, posto: f.posto, k: contas[chave], rotulo: f.tela || f.funcao };
    });
    var lista = [];
    var vistos = {};
    ((ctx.calc && ctx.calc.respostas && ctx.calc.respostas.ordem) || ctx.resp.ordem || []).forEach(function (nome) {
      var f = porNome[nome];
      if (!f) return;
      var grupo = f.base + ' · ' + f.posto;
      if (!vistos[grupo]) {
        vistos[grupo] = { grupo: grupo, base: f.base, posto: f.posto, lugares: [] };
        lista.push(vistos[grupo]);
      }
      vistos[grupo].lugares.push({ nome: nome, k: f.k, rotulo: f.rotulo });
    });
    lista.forEach(function (g) { g.lugares.sort(function (a, b) { return a.k - b.k; }); });
    return lista;
  }

  function quemDaConta(ctx) { return (ctx.calc && ctx.calc.respostas && ctx.calc.respostas.quem_escolher) || {}; }

  /* o Quem escolher de um grupo: o do rascunho ou, sem ele, o da conta */
  function quemDe(ctx, grupo) {
    var q = (ctx.resp.quem_escolher || quemDaConta(ctx))[grupo] || {};
    return { regra: q.regra || {}, excecoes: q.excecoes || [] };
  }

  /* muda o Quem escolher de um grupo no rascunho; na primeira vez, copia o da conta (o jeito novo) */
  function mudarQuem(ctx, api, grupo, fn) {
    api.mudar(ctx.lado, function (x) {
      if (!x.quem_escolher) x.quem_escolher = JSON.parse(JSON.stringify(quemDaConta(ctx)));
      var q = x.quem_escolher[grupo] = x.quem_escolher[grupo] || {};
      q.regra = q.regra || {};
      q.excecoes = q.excecoes || [];
      fn(q);
    });
  }

  /* só o que vale na forma escolhida, como o banco guarda: sem graduação, praça ou oficial; com ela, a graduação, o
     aviso, o próximo (com "o próximo") e o mais moderno */
  function criterioLimpo(c) {
    var r = { tipo: c.tipo == null ? null : c.tipo, rodizio: !!c.rodizio };
    if (c.tipo == null) return r;
    if (c.tipo <= 1) {
      r.perfil = c.perfil || null;
      return r;
    }
    r.grau = c.grau || null;
    r.aviso = c.aviso == null ? null : c.aviso;
    r.sentido = c.tipo === 2 && c.sentido != null ? c.sentido : null;
    r.moderno = c.escolha === 'moderno';
    return r;
  }

  function mesmoCriterio(a, b) { return JSON.stringify(criterioLimpo(a)) === JSON.stringify(criterioLimpo(b)); }

  /* o critério de uma linha: a exceção do lugar dela ou, sem ela, a regra de todos */
  function criterioDaLinha(q, g, k) {
    var e = g.lugares.length > 1 ? q.excecoes.filter(function (x) { return x.lugar === k; })[0] : null;
    return e || q.regra;
  }

  function mudarLinha(ctx, api, g, k, fn) {
    mudarQuem(ctx, api, g.grupo, function (q) {
      if (g.lugares.length < 2) { fn(q.regra); return; }
      var e = q.excecoes.filter(function (x) { return x.lugar === k; })[0];
      if (!e) {
        e = Object.assign(JSON.parse(JSON.stringify(q.regra)), { lugar: k });
        q.excecoes.push(e);
      }
      fn(e);
      var todos = g.lugares.map(function (l) { return criterioDaLinha(q, g, l.k); });
      if (todos.every(function (c) { return mesmoCriterio(c, todos[0]); })) {
        var regra = JSON.parse(JSON.stringify(todos[0]));
        delete regra.lugar;
        q.regra = regra;
      }
      q.excecoes = q.excecoes.filter(function (x) { return !mesmoCriterio(x, q.regra); });
    });
  }

  /* o rodízio junto, como o motor: em cada acúmulo de uma função com rodízio (o Sempre e depois o Se faltar; os
     automáticos, com as opções do administrador, e os dele), a linha mais acima na Ordem entre as que podem levá-lo gira
     com a fila dessa função ("Efetivo:moderno · ABTR-14462": os Efetivos do posto). Volta { nome da linha: função } */
  function juntas(ctx, lugares) {
    var calc = ctx.calc || {};
    var conta = calc.acumulos_conta || calc.respostas || {};
    var auto = calc.automaticas || {};
    var linhas = ctx.resp.ordem || [];
    var acumulos = [];
    ['sempre', 'cobre'].forEach(function (tipo) {
      var doAdm = (conta[tipo] || []).filter(function (e) { return e && e[0]; });
      var autos = auto[tipo] || [];
      autos.forEach(function (a) { acumulos.push(doAdm.filter(function (e) { return e[0] === a[0]; })[0] || a); });
      doAdm.forEach(function (e) { if (!autos.some(function (a) { return a[0] === e[0]; })) acumulos.push(e); });
    });
    var r = {};
    acumulos.forEach(function (ac) {
      var dono = lugares[ac[0]];
      if (!dono || !criterioDaLinha(quemDe(ctx, dono.g.grupo), dono.g, dono.k).rodizio) return;
      var melhor = -1;
      ac.slice(1).forEach(function (op) {
        var g = P().grupoDe(op);
        var nomes = g ? (calc.funcoes || []).filter(function (f) {
          return !f.papel && !f.condutor && f.posto === g.posto && f.funcao.replace(/ \d+$/, '') === g.base;
        }).map(function (f) { return f.nome; }) : [op];
        nomes.forEach(function (nome) {
          var i = linhas.indexOf(nome);
          if (i >= 0 && (melhor < 0 || i < melhor)) melhor = i;
        });
      });
      if (melhor >= 0 && !r[linhas[melhor]]) r[linhas[melhor]] = P().partes(ac[0]).funcao.replace(/ \d+$/, '');
    });
    return r;
  }

  /* o Se faltar dos Acúmulos, à vista na linha da própria função (muda só no bloco Acúmulos): o automático e, por cima,
     o do administrador. Volta { função: [quem cobre, se ele faltar...] } */
  function quemCobre(ctx) {
    var r = {};
    A().automaticas(ctx, 'cobre').forEach(function (a) { if (a[0]) r[a[0]] = a.slice(1); });
    ((ctx.resp && ctx.resp.acumulos) || (ctx.calc && ctx.calc.respostas && ctx.calc.respostas.acumulos) || []).forEach(function (e) {
      if (e.regra === 'se_faltar' && e.funcao) r[e.funcao] = (e.opcoes || []).filter(Boolean);
    });
    return r;
  }

  /* ---------- o cartão da linha ---------- */

  function minuscula(t) { return t ? t.charAt(0).toLowerCase() + t.slice(1) : ''; }

  /* o resumo do cartão fechado: quem (com a CNH e o rodízio na mesma frase) e o que faz se não houver a graduação, com o
     aviso */
  function resumoDaLinha(k, base, junto) {
    var linhas = [];
    if (!k || k.tipo == null) return linhas;
    var comGrau = k.tipo >= 2;
    var moderno = k.tipo === 1 || (comGrau && k.escolha === 'moderno');
    var juntos = [P().texto(moderno ? M().linhaModerno : M().linhaAntigo, { quem: comGrau ? (k.grau || '') : (k.perfil || '') }).replace(/ {2,}/g, ' ')];
    if (base === 'Condutor') juntos.push(minuscula(M().comCarteira));
    if (junto) juntos.push(P().texto(M().rodizioJunto, { funcao: junto }));
    else if (k.rodizio) juntos.push(minuscula(M().comRodizio));
    linhas.push(juntos.join(', '));
    if (k.tipo === 3) linhas.push(M().linhaVazia + (M().avisoSufixo[k.aviso] || ''));
    else if (k.tipo === 2 && k.sentido != null) linhas.push(P().texto(M().linhaProximo, { sentido: M().sentidos[k.sentido] }) + (M().avisoSufixo[k.aviso] || ''));
    return linhas;
  }

  /* as perguntas da linha (o cartão aberto): Quem, Graduação, Se não houver e Aviso (só com uma graduação) e o Rodízio
     (na linha do rodízio junto, a trava) */
  function perguntasDaLinha(lugar, ctx, k, mudar, falta, nome, junto) {
    var graus = (ctx.calc && ctx.calc.graus) || {};
    var listaGraus = ctx.ehCia ? (graus['praça'] || []).concat(graus.oficial || []) : (graus['praça'] || []);
    var caixa = P().tpl('linha-quem');
    var temResposta = k.tipo != null;
    var comGrau = k.tipo >= 2;
    var moderno = k.tipo === 1 || (comGrau && k.escolha === 'moderno');
    P().bolinhas(caixa.querySelector('.nova-distribuicao-linha-quem'), nome + '-quem', function (v) {
      return temResposta && (v === 'moderno') === moderno;
    }, function (v) {
      mudar(function (c) {
        var paraModerno = v === 'moderno';
        if (c.tipo == null || c.tipo <= 1) {
          c.tipo = paraModerno ? 1 : 0;
          if (!c.perfil && !ctx.ehCia) c.perfil = 'praça';
        } else if (paraModerno) c.escolha = 'moderno';
        else delete c.escolha;
      });
    }, ctx.soLeitura);
    var graduacao = caixa.querySelector('.nova-distribuicao-linha-graduacao');
    P().bolinhas(graduacao, nome + '-graduacao', function (v) { return temResposta && (v === 'apenas') === comGrau; }, function (v) {
      mudar(function (c) {
        var eraModerno = c.tipo === 1 || (c.tipo >= 2 && c.escolha === 'moderno');
        if (v === 'apenas') {
          if (!(c.tipo >= 2)) c.tipo = 2;
          if (eraModerno) c.escolha = 'moderno';
        } else {
          c.tipo = eraModerno ? 1 : 0;
          delete c.escolha;
          if (!c.perfil && !ctx.ehCia) c.perfil = 'praça';
        }
      });
    }, ctx.soLeitura);
    graduacao.querySelector('[data-espaco="perfil"]').appendChild(P().selecaoFixa('perfil', k.perfil, function (v) {
      mudar(function (c) { c.perfil = v; });
    }, ctx.soLeitura, falta && !comGrau && !k.perfil));
    graduacao.querySelector('[data-espaco="grau"]').appendChild(P().selecao(listaGraus.map(function (g) { return { valor: g, texto: g }; }), k.grau, function (v) {
      mudar(function (c) { c.grau = v; c.perfil = (graus.oficial || []).indexOf(v) >= 0 ? 'oficial' : 'praça'; });
    }, { rotulo: M().rotuloGrau, travado: ctx.soLeitura, erro: falta && comGrau && !k.grau }));
    var seNao = caixa.querySelector('.nova-distribuicao-linha-se-nao');
    seNao.classList.toggle('oculto', !comGrau);
    P().bolinhas(seNao, nome + '-se-nao', function (v) {
      return v === 'vazia' ? k.tipo === 3 : (k.tipo === 2 && k.sentido != null && String(k.sentido) === v);
    }, function (v) {
      mudar(function (c) {
        if (v === 'vazia') c.tipo = 3;
        else { c.tipo = 2; c.sentido = Number(v); }
      });
    }, ctx.soLeitura);
    var linhaAviso = caixa.querySelector('.nova-distribuicao-linha-aviso');
    linhaAviso.classList.toggle('oculto', !comGrau);
    linhaAviso.querySelector('[data-espaco="aviso"]').appendChild(P().selecaoFixa('aviso', k.aviso, function (v) {
      mudar(function (c) { c.aviso = Number(v); });
    }, ctx.soLeitura, falta && comGrau && k.aviso == null));
    var rodizio = caixa.querySelector('.nova-distribuicao-linha-rodizio');
    if (junto) {
      rodizio.querySelector('.nova-distribuicao-rodizio').classList.add('oculto');
      P().trava(rodizio, P().texto(M().rodizioJuntoTrava, { funcao: junto }));
    } else {
      P().marcar(rodizio.querySelector('.nova-distribuicao-rodizio'), !!k.rodizio, function (marcado) {
        mudar(function (c) { c.rodizio = marcado; });
      }, ctx.soLeitura);
    }
    lugar.appendChild(caixa);
  }

  /* o cartão de uma linha (o do posto): o Nº, "Posto · Função" e a seta do cartão no botão; fora dele, as setas da ordem;
     muda = { chave, lugar }, a marca do que muda só desta linha */
  function cartaoLinha(destino, api, ctx, id, numero, titulo, linhas, montar, comErro, setasLinha, muda) {
    var caixa = P().tpl('cartao-posto');
    var cab = caixa.querySelector('.nova-distribuicao-cartao-cabecalho');
    var aberto = api.aberto() === ctx.lado + ':' + id;
    caixa.querySelector('.nova-distribuicao-linha-ordem').textContent = numero;
    caixa.querySelector('.nova-distribuicao-cartao-titulo').textContent = titulo;
    caixa.classList.toggle('nova-distribuicao-cartao--erro', !!comErro);
    setasLinha(caixa.querySelector('.nova-distribuicao-cartao-setas'));
    var res = caixa.querySelector('.nova-distribuicao-cartao-resposta');
    P().respostas(res, linhas);
    res.classList.toggle('oculto', aberto || !linhas.length);
    cab.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    cab.addEventListener('click', function () { api.abrir(ctx.lado + ':' + id); });
    if (aberto) {
      var opcoes = caixa.querySelector('.nova-distribuicao-cartao-opcoes');
      opcoes.classList.remove('oculto');
      montar(opcoes);
    }
    if (muda) P().marcarMuda(caixa, ctx, muda.chave, caixa, muda.lugar);
    destino.appendChild(caixa);
    return caixa;
  }

  /* "Faz junto: ABT-41 · Condutor, ABS-11794 · Condutor" (as funções que vão sempre com a linha) ou nada */
  function fazJunto(ctx, nome) {
    var outras = daPessoa(ctx, nome).slice(1);
    return outras.length ? P().texto(M().linhaFazJunto, { funcoes: outras.map(function (o) { return P().completo(ctx, o, true); }).join(', ') }) : '';
  }

  function ordem(corpo, ctx, api) {
    corpo.appendChild(P().tpl('nota-ordem'));
    var u = P().unidade(corpo, ctx);
    var papel = P().papel(ctx);
    var n = 0;
    /* a 1ª linha, travada: o Chefe de Socorro (na companhia, o Oficial de Área) */
    if (papel) {
      var fixa = P().tpl('linha-fixa');
      var conteudo = fixa.querySelector('.nova-distribuicao-cartao-conteudo');
      fixa.querySelector('.nova-distribuicao-linha-ordem').textContent = (++n) + 'º';
      fixa.querySelector('.nova-distribuicao-cartao-titulo').textContent = P().completo(ctx, papel, true);
      P().respostas(conteudo, [fazJunto(ctx, papel)].filter(Boolean));
      P().trava(conteudo, P().texto(M().papelFixo, { perfil: ctx.ehCia ? 'oficial' : 'praça' }));
      marcarLinha(fixa, ctx, papel);
      u.appendChild(fixa);
    }
    var lista = ctx.resp.ordem || [];
    var marcada = movida && movida.lado === ctx.lado ? movida : null;
    movida = null;
    /* dentro do mesmo posto a ordem segue o lugar: o banco diz que seta não anda e por quê */
    var setasDe = {};
    ((ctx.calc && ctx.calc.ordem_setas) || []).forEach(function (s) { setasDe[s.nome] = s; });
    var lugares = {};
    grupos(ctx).forEach(function (g) { g.lugares.forEach(function (l) { lugares[l.nome] = { g: g, k: l.k }; }); });
    var junto = juntas(ctx, lugares);
    var cobre = quemCobre(ctx);
    lista.forEach(function (nome, i) {
      var s = setasDe[nome] || {};
      var numero = (++n) + 'º';
      var dono = lugares[nome];
      var q = dono ? quemDe(ctx, dono.g.grupo) : { regra: {}, excecoes: [] };
      var k = dono ? criterioDaLinha(q, dono.g, dono.k) : {};
      var chave = dono ? 'criterio:' + dono.g.grupo + (dono.g.lugares.length > 1 && k !== q.regra ? ':' + dono.k : '') : '';
      var falta = !!dono && P().pendente(ctx, chave);
      var comErro = falta || (!!dono && P().erros(ctx, 'criterio:' + dono.g.grupo).length > 0);
      var linhas = resumoDaLinha(k, dono ? dono.g.base : '', junto[nome]);
      var juntoCom = fazJunto(ctx, nome);
      if (juntoCom) linhas.unshift(juntoCom);
      var quem = (cobre[nome] || []).filter(Boolean);
      if (quem.length) {
        linhas.push(P().texto(M().linhaQuemCobre, { quem: P().completo(ctx, quem[0]) }));
        quem.slice(1).forEach(function (x) { linhas.push(P().texto(M().fraseReserva, { quem: P().completo(ctx, x) })); });
      }
      if (falta) linhas.push({ texto: M().faltaResponder, falta: true });
      var caixa = cartaoLinha(u, api, ctx, 'linha-' + nome, numero, P().completo(ctx, nome, true), linhas, function (lugar) {
        if (!dono) return;
        perguntasDaLinha(lugar, ctx, k, function (fn) { mudarLinha(ctx, api, dono.g, dono.k, fn); }, falta, 'nova-distribuicao-linha-' + nome, junto[nome]);
        P().erros(ctx, 'criterio:' + dono.g.grupo).forEach(function (frase) { P().erroCampo(lugar, frase); });
      }, comErro, function (setas) {
        P().setas(setas, i, lista.length, function (passo) {
          movida = { lado: ctx.lado, nome: nome, passo: passo };
          api.mudar(ctx.lado, function (x) { P().mover(x.ordem, i, passo); });
        }, ctx.soLeitura, { sobe: s.sobe === false ? s.sobe_motivo : null, desce: s.desce === false ? s.desce_motivo : null });
      }, dono ? { chave: 'quem:' + dono.g.grupo, lugar: dono.g.lugares.length > 1 ? dono.k : null } : null);
      marcarLinha(caixa, ctx, nome);
      if (marcada && marcada.nome === nome) mostrarMovida(caixa, n, marcada.passo, api);
    });
    /* a ordem inteira que muda na mudança agendada: a frase no fim (cada linha que muda de lugar já tem o calendário) */
    P().marcarMuda(u, ctx, 'ordem');
    P().erros(ctx, 'ordem').forEach(function (e) { P().erroCampo(u, e); });
  }

  window.RosterWork.novaDistribuicaoBlocos = {
    ordem: ordem
  };
})();
