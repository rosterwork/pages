/* ============================================================
   TOTAIS — a grade de cada unidade
   (RosterWork.totaisGrade)
   Dentro do bloco de cada unidade da árvore, a grade da Afastamentos:
   a coluna do militar (presa à esquerda; o clique abre o painel dele) e
   o cabeçalho preso no alto ao rolar. O Total (o clique no título
   ordena por ele; a seta diz o sentido) e os 12 meses da conta do
   Mostrar (o de hoje escuro; não clicam), cada mês com a barra (a parte
   do maior mês da unidade; na Extra atendida, de 100%; nas Trocas e no
   zero, sem barra). No fim de cada unidade, o Total da unidade e a
   Média por militar. O zero em cinza; enquanto o ano chega, a forma no
   lugar dos números. No celular, a mesma grade, rolando para o lado
   (o militar e o Total presos à esquerda; css/totais.css).
   As contas são as do totais-contas.js.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function M() { return RW.mensagens.totais; }
  function C() { return RW.totaisContas; }
  function G() { return RW.afastamentosGrade; }
  function meses() { return RW.mensagens.afastamentos.meses; }

  /* o mês de hoje no ano da tela (0 a 11), ou -1 em outro ano */
  function mesAtual(ano) {
    var hoje = new Date();
    return hoje.getFullYear() === ano ? hoje.getMonth() : -1;
  }

  /* ---------- as peças ---------- */

  /* o título do Total, que ordena: o nome, a unidade embaixo e a seta quando ordenado; a dica diz o que o clique faz */
  function cabecalho(titulo, sub, c) {
    var el = RW.tpl('tpl-totais-cabecalho');
    if (!el) return null;
    var botao = el.querySelector('.totais-cabecalho-botao');
    el.querySelector('.totais-cabecalho-nome').textContent = titulo;
    el.querySelector('.totais-cabecalho-sub').textContent = sub;
    var ordenada = c.ordem ? c.ordem.sentido : null;
    var seta = el.querySelector('.totais-cabecalho-seta');
    seta.classList.toggle('oculto', !ordenada);
    seta.classList.toggle('totais-cabecalho-seta--cima', ordenada === 'cima');
    botao.setAttribute('data-dica', ordenada === 'baixo' ? M().ordenarMenos(titulo) : M().ordenar(titulo));
    botao.addEventListener('click', function () { c.aoOrdenar(); });
    return el;
  }

  /* o número do militar: a forma enquanto lê; o zero e a frase da Extra atendida em cinza; a barra, quando vem a parte */
  function celula(v, c, parte) {
    var el = RW.tpl('tpl-totais-celula');
    if (!el) return null;
    var valor = el.querySelector('.totais-valor');
    if (c.lendo()) {
      var forma = RW.tpl('tpl-totais-forma');
      if (forma) valor.appendChild(forma);
      return el;
    }
    valor.textContent = v.texto || '';
    el.classList.toggle('totais-celula--zero', !!v.zero);
    el.classList.toggle('totais-celula--estado', !!v.estado);
    if (parte != null) {
      var barra = el.querySelector('.totais-barra');
      barra.value = parte;
      barra.classList.remove('oculto');
    }
    return el;
  }

  /* as duas linhas do fim da unidade: valores = [{ texto, zero }] na ordem das colunas */
  function linhaSoma(molde, valores) {
    var linha = RW.tpl(molde);
    if (!linha) return null;
    valores.forEach(function (v) {
      var el = RW.tpl('tpl-totais-soma-valor');
      if (!el) return;
      el.textContent = v.texto || '';
      el.classList.toggle('totais-soma-valor--zero', !!v.zero);
      linha.appendChild(el);
    });
    return linha;
  }

  /* a coluna do militar (a da Afastamentos, sem o selo dos dias) */
  function linhaDoMilitar(p, c) {
    return G().linhaDoMilitar(p, c, 0, '');
  }

  /* ---------- a grade ---------- */

  /* c = { ano, metrica (a conta do Mostrar), linhas(pessoa) (as 12 do ano), soma(pessoa) (a do ano), mesDe(pessoa, m)
     (a do mês), lendo(), ordem ({ sentido } ou null), aoOrdenar(), busca(pessoa), abrirPainel(el, pessoa),
     marcar(el, pessoa), contar() }. Devolve quantos entraram */
  function desenharGrade(container, pessoas, c) {
    var grade = RW.tpl('tpl-totais-grade');
    if (!grade || !pessoas.length) return 0;
    var cab = grade.querySelector('.afastamentos-grade-cabecalho');
    var col = M().colunas[c.metrica];
    var total = cabecalho(M().total, c.metrica === 'atendida' ? M().subTotalAtendida : col.sub, c);
    if (total) cab.appendChild(total);
    var atual = mesAtual(c.ano);
    meses().forEach(function (nome, i) {
      var mes = RW.tpl('tpl-totais-mes');
      if (!mes) return;
      mes.querySelector('.totais-mes-nome').textContent = nome;
      if (i === atual) mes.classList.add('totais-mes--atual');
      cab.appendChild(mes);
    });

    /* a barra: a parte do maior mês da unidade (na Extra atendida, de 100%; nas Trocas, sem barra) */
    var maior = 0;
    if (c.metrica === 'atendida') maior = 100;
    else if (c.metrica !== 'trocas') {
      pessoas.forEach(function (p) {
        for (var m = 0; m < 12; m++) {
          var n = C().numero(c.metrica, c.mesDe(p, m));
          if (n > maior) maior = n;
        }
      });
    }

    var somasAno = [], somasMes = [];
    for (var k = 0; k < 12; k++) somasMes.push([]);
    pessoas.forEach(function (p) {
      var linha = linhaDoMilitar(p, c);
      if (!linha) return;
      var s = c.soma(p);
      somasAno.push(s);
      var t = celula(C().celula(c.metrica, s), c, null);
      if (t) {
        t.classList.add('totais-celula--total');
        linha.appendChild(t);
      }
      for (var m = 0; m < 12; m++) {
        var sm = c.mesDe(p, m);
        somasMes[m].push(sm);
        var v = C().celula(c.metrica, sm);
        var parte = maior > 0 && v.numero ? v.numero / maior : null;   // o zero, sem barra
        var el = celula(v, c, parte);
        if (!el) continue;
        if (m === atual) el.classList.add('totais-celula--atual');
        linha.appendChild(el);
      }
      grade.appendChild(linha);
      c.contar();
    });

    if (!c.lendo()) {
      var todas = pessoas.reduce(function (lista, p) { return lista.concat(c.linhas(p)); }, []);
      var totais = [C().total(c.metrica, C().somar(todas))];
      var medias = [C().media(c.metrica, somasAno)];
      for (var mm = 0; mm < 12; mm++) {
        totais.push(C().total(c.metrica, C().somar(pessoas.map(function (p) { return c.linhas(p)[mm]; }))));
        medias.push(C().media(c.metrica, somasMes[mm]));
      }
      grade.appendChild(linhaSoma('tpl-totais-linha-total', totais));
      grade.appendChild(linhaSoma('tpl-totais-linha-media', medias));
    }
    container.appendChild(grade);
    return pessoas.length;
  }

  window.RosterWork.totaisGrade = { desenharGrade: desenharGrade };
})();
