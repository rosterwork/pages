/* ============================================================
   TOTAIS — a folha
   (RosterWork.totaisImpressaoPdf.gerar)
   A grade da tela em A4 paisagem, no padrão dos PDFs da escala:
   "Totais" e, embaixo, a conta do Mostrar e o ano no alto; o site e
   "Página X de Y" no pé. Um bloco por unidade: o nome, a sigla e a
   cidade e a contagem no alto e a linha dos títulos (o Total e os
   meses); embaixo, uma linha por militar (posto, nome e CPF e os
   números, cada mês com a barra da tela) e, no fim, o Total da
   unidade e a Média por militar. O zero em cinza. O alto da unidade e
   a linha dos títulos repetem na folha seguinte e o militar nunca se
   parte entre folhas. Página contínua: uma página só.
   As peças (biblioteca, cores e desenho) são as do
   escalas-impressao-pdf.js; as contas, as do totais-contas.js. Desenhado com a biblioteca do PDF
   (exceção REGRAS §3/§4): medidas em pontos nas constantes abaixo,
   cores --impressao-* do tema.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  /* medidas em pontos */
  var A4 = { largura: 841.89, altura: 595.28 };   // paisagem
  var LADO = 28, TOPO = 60, BASE = 36;            // margens da folha
  var CONTINUA = { topo: 20, base: 20 };          // margens da página contínua (os títulos vão no conteúdo)
  var CABECALHO = { topo: 20, titulo: 15, subtitulo: 9.5 };
  var MILITAR = 150;                               // a coluna do militar
  var RESPIRO = { militar: 5, alto: 5, linha: 4, coluna: 2 };
  var LINHA = 0.5;
  var FONTE = { unidade: 9, sigla: 6.5, contagem: 6.5, titulo: 7, sub: 5.5, grad: 6.5, nome: 7.5, cpf: 5.5, valor: 7.5,
    estado: 6, soma: 7 };
  var BARRA = { largura: 28, altura: 2, raio: 1, acima: 2 };
  var ENTRE_UNIDADES = 12;

  function M() { return RW.mensagens.totais; }
  function C() { return RW.totaisContas; }
  function txt() { return RW.mensagens.escala.impressao.pdf; }

  /* as colunas da folha: o Total e os meses */
  function colunas(cfg) {
    var col = M().colunas[cfg.metrica];
    var lista = [{ titulo: M().total, sub: cfg.metrica === 'atendida' ? M().subTotalAtendida : col.sub, mes: null }];
    RW.mensagens.afastamentos.meses.forEach(function (nome, i) { lista.push({ titulo: nome, sub: '', mes: i }); });
    return lista;
  }

  /* a largura de dentro de cada coluna (a de fora menos o respiro dos lados e a linha) */
  function larguras(n) {
    var util = A4.largura - 2 * LADO;
    var coluna = (util - MILITAR - (n + 1) * LINHA) / n;
    var lista = [MILITAR - 2 * RESPIRO.militar];
    for (var i = 0; i < n; i++) lista.push(coluna - 2 * RESPIRO.coluna);
    return lista;
  }

  /* um número: o zero e a frase da Extra atendida em cinza; no mês, a barra embaixo, no meio da coluna (x = onde ela
     começa) */
  function celulaValor(v, parte, x, c) {
    var texto = { text: v.texto || ' ', fontSize: v.estado ? FONTE.estado : FONTE.valor, bold: !v.zero && !v.estado,
      color: v.zero || v.estado ? c.suave : c.forte, alignment: 'center' };
    if (parte == null) return { stack: [texto], margin: [0, RESPIRO.linha + 2, 0, 0] };
    return { stack: [texto, { canvas: [
      { type: 'rect', x: x, y: BARRA.acima, w: BARRA.largura, h: BARRA.altura, r: BARRA.raio, color: c.fundo },
      { type: 'rect', x: x, y: BARRA.acima, w: Math.max(0, BARRA.largura * parte), h: BARRA.altura, r: BARRA.raio, color: c.suave }
    ] }], margin: [0, RESPIRO.linha, 0, 0] };
  }

  function celulaMilitar(p, c) {
    var cpf = String(p.usuario_id || '');
    if (cpf.length === 11) cpf = cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    return { stack: [
      { text: [{ text: (p.grau_abreviacao || '') + ' ', fontSize: FONTE.grad, color: c.suave },
        { text: p.nome_de_guerra || '', bold: true, fontSize: FONTE.nome, color: c.forte }] },
      { text: cpf, fontSize: FONTE.cpf, color: c.suave, margin: [0, 1, 0, 0] }
    ], margin: [0, RESPIRO.linha, 0, RESPIRO.linha] };
  }

  /* a unidade: o alto e a linha dos títulos, que repetem em cada folha, uma linha por militar e as duas do fim */
  function tabelaUnidade(cfg, u, cols, c) {
    var n = cols.length;
    var xBarra = Math.max(0, (larguras(n)[1] - BARRA.largura) / 2);
    function vazias(k) { var l = []; for (var i = 0; i < k; i++) l.push({}); return l; }
    var corpo = [];
    corpo.push([{
      colSpan: n + 1,
      columns: [
        { stack: [
          { text: u.unidade.nome_completo || u.unidade.nome || '', bold: true, fontSize: FONTE.unidade, color: c.forte },
          { text: (u.unidade.nome || '') + (u.unidade.cidade ? ' · ' + u.unidade.cidade : ''), fontSize: FONTE.sigla, color: c.suave, margin: [0, 1, 0, 0] }
        ], width: '*' },
        { text: u.contagem || '', fontSize: FONTE.contagem, color: c.suave, width: 'auto', noWrap: true, margin: [0, 3, 0, 0] }
      ]
    }].concat(vazias(n)));
    corpo.push([{ text: '' }].concat(cols.map(function (col) {
      var pilha = [{ text: col.titulo, bold: true, fontSize: FONTE.titulo, color: c.forte }];
      if (col.sub) pilha.push({ text: col.sub, fontSize: FONTE.sub, color: c.suave, margin: [0, 1, 0, 0] });
      return { stack: pilha, alignment: 'center', margin: [0, RESPIRO.linha, 0, RESPIRO.linha] };
    })));

    /* a soma de cada militar no ano e a de cada mês */
    var itens = u.pessoas.map(function (item) {
      var meses = [];
      for (var m = 0; m < 12; m++) meses.push(C().somar([item.linhas[m]]));
      return { pessoa: item.pessoa, linhas: item.linhas, soma: C().somar(item.linhas), meses: meses };
    });
    var maior = 0;
    if (cfg.metrica === 'atendida') maior = 100;
    else if (cfg.metrica !== 'trocas') {
      itens.forEach(function (it) {
        it.meses.forEach(function (s) { var v = C().numero(cfg.metrica, s); if (v > maior) maior = v; });
      });
    }
    itens.forEach(function (it) {
      var linha = [celulaMilitar(it.pessoa, c)];
      cols.forEach(function (col) {
        var v = C().celula(cfg.metrica, col.mes == null ? it.soma : it.meses[col.mes]);
        var parte = col.mes != null && maior > 0 && v.numero ? v.numero / maior : null;   // o zero, sem barra
        linha.push(celulaValor(v, parte, xBarra, c));
      });
      corpo.push(linha);
    });

    /* o Total da unidade e a Média por militar */
    var todas = itens.reduce(function (l, it) { return l.concat(it.linhas); }, []);
    function soma(rotulo, conta) {
      return [{ text: rotulo, bold: true, fontSize: FONTE.soma, color: c.suave, margin: [0, RESPIRO.linha + 1, 0, RESPIRO.linha] }]
        .concat(cols.map(function (col) {
          var v = conta(col);
          return { text: v.texto || ' ', bold: !v.zero, fontSize: FONTE.soma, color: v.zero ? c.suave : c.texto,
            alignment: 'center', margin: [0, RESPIRO.linha + 1, 0, RESPIRO.linha] };
        }));
    }
    corpo.push(soma(M().somas.total, function (col) {
      if (col.mes == null) return C().total(cfg.metrica, C().somar(todas));
      return C().total(cfg.metrica, C().somar(itens.map(function (it) { return it.linhas[col.mes]; })));
    }));
    corpo.push(soma(M().somas.media, function (col) {
      if (col.mes == null) return C().media(cfg.metrica, itens.map(function (it) { return it.soma; }));
      return C().media(cfg.metrica, itens.map(function (it) { return it.meses[col.mes]; }));
    }));

    var ultima = corpo.length;
    return {
      table: { widths: larguras(n), headerRows: 2, keepWithHeaderRows: 1, dontBreakRows: true, body: corpo },
      layout: {
        hLineWidth: function (i) { return i >= 2 && i < ultima ? LINHA : 0; },
        vLineWidth: function (i) { return i === 0 || i === n + 1 ? 0 : LINHA; },
        hLineColor: function () { return c.borda; },
        vLineColor: function (i, no, linha) { return linha === 0 ? c.fundo : c.borda; },
        paddingLeft: function (i) { return i === 0 ? RESPIRO.militar : RESPIRO.coluna; },
        paddingRight: function (i) { return i === 0 ? RESPIRO.militar : RESPIRO.coluna; },
        paddingTop: function (i) { return i === 0 ? RESPIRO.alto : 0; },
        paddingBottom: function (i) { return i === 0 ? RESPIRO.alto : 0; },
        fillColor: function (i) { return i <= 1 || i >= ultima - 2 ? c.fundo : null; }
      },
      margin: [0, 0, 0, ENTRE_UNIDADES]
    };
  }

  /* o alto da folha: o título e, embaixo, a conta e o ano */
  function cabecalho(cfg, c) {
    return { stack: [
      { text: M().impressao.titulo, bold: true, fontSize: CABECALHO.titulo, color: c.forte },
      { text: cfg.nome + ' · ' + cfg.texto, fontSize: CABECALHO.subtitulo, color: c.suave, margin: [0, 2, 0, 0] }
    ] };
  }

  /* cfg: { ano, metrica, continua, nome (o nome da conta do Mostrar), texto (o ano), unidades: [{ unidade, contagem,
     pessoas: [{ pessoa, linhas }] }] } → { arquivo, folhas } */
  function gerar(cfg) {
    var pdf = RW.escalasImpressaoPdf;
    return pdf.preparar().then(function (c) {
      var cols = colunas(cfg);
      var conteudo = cfg.unidades.map(function (u) { return tabelaUnidade(cfg, u, cols, c); });
      var rodape = pdf.medidas.FONTE.rodape;
      var doc = {
        defaultStyle: { font: 'Montserrat', fontSize: 8, color: c.texto },
        info: { title: M().impressao.titulo + ' · ' + cfg.nome + ' · ' + cfg.texto, author: 'Roster Work', creator: 'Roster Work', producer: 'Roster Work' }
      };
      if (cfg.continua) {
        doc.pageSize = { width: A4.largura, height: 'auto' };
        doc.pageMargins = [LADO, CONTINUA.topo, LADO, CONTINUA.base];
        var topo = cabecalho(cfg, c);
        topo.margin = [0, 0, 0, 12];
        doc.content = [topo].concat(conteudo, [{ text: txt().site, fontSize: rodape, color: c.suave, margin: [0, 8, 0, 0] }]);
      } else {
        doc.pageSize = 'A4';
        doc.pageOrientation = 'landscape';
        doc.pageMargins = [LADO, TOPO, LADO, BASE];
        doc.header = function () {
          var topoFolha = cabecalho(cfg, c);
          topoFolha.margin = [LADO, CABECALHO.topo, LADO, 0];
          return topoFolha;
        };
        doc.footer = function (pagina, total) {
          return { columns: [{ text: txt().site }, { text: txt().pagina(pagina, total), alignment: 'right' }],
            fontSize: rodape, color: c.suave, margin: [LADO, 14, LADO, 0] };
        };
        doc.content = conteudo;
      }
      return pdf.desenhar(doc, c, []);
    }).then(function (d) {
      return { arquivo: d.arquivo, folhas: (d.caixas || []).length };
    });
  }

  RW.totaisImpressaoPdf = { gerar: gerar };
})();
