/* ============================================================
   ESCALAS — a célula no PDF das grades (unidade × dia)
   O bloquinho branco de uma unidade num dia, como na tela: o nome da
   unidade (só no calendário), o gráfico de cobertura (24 barras, na
   cor do estado) com, quando a tela mostra a Falta de gente, a linha
   dela embaixo (uma casinha por horário de 6 h, as do
   geral-falta-gente; sem o gráfico, ela sai no lugar dele), e uma
   linha por militar com os ícones de origem, a
   graduação (no calendário, o posto curto), o nome (riscado na folga,
   na troca, no remanejado e na mudança de dia; sem caber, cortado com
   "…", como na tela) e o horário. O "Mostrar" do painel liga e
   desliga o gráfico e os ícones. As origens, a situação e a hora vêm
   do escalas-celula.js (a mesma fonte da tela). Também diz quem
   aparece no dia (pelos filtros da tela) e que ícones e casinhas saem
   no arquivo (para a legenda do pé da folha, que desenha a casinha de
   exemplo com a daqui). A leitura da Op. Verão traz também o título
   de cada função especial e de cada posto (o Sem posto em amarelo,
   a função em amarelo ou vermelho, a linha tracejada entre eles), o
   horário sem condutor, a frase do dia sem ninguém e o Oficial de
   Praia do título do dia em linhas prontas.
   Desenhado com a biblioteca do PDF (exceção REGRAS §3/§4):
   medidas em pontos nas constantes abaixo, cores --impressao-* do tema.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  /* medidas em pontos */
  var FONTE = { unidade: 6, posto: 6, grad: 6, nome: 7, hora: 6 };
  var ESPACAMENTO_CAIXA_ALTA = 0.4;        // entre letras do nome da unidade e do posto (caixa alta)
  var BLOQUINHO = { lado: 2.5, topo: 2.5, linha: 0.6, base: 3 };
  var ICONE = 7;                           // ícone de origem
  var ENTRE_ICONES = 1;                    // entre os ícones de uma linha
  var SETA = 4.5;                          // seta do horário (largura)
  var ENTRE_HORA = 1.5;                    // início · seta · fim
  var ENTRE_COLUNAS = 2.5;                 // ícones · nome · horário
  var FOLGA_CORTE = 1;                     // sobra na conta do corte do nome (a medida do canvas × a da biblioteca)
  var MARGEM = { icone: [0, 0.8, 0, 0], hora: [0, 0.9, 0, 0], seta: [0, 0.6, 0, 0] };   // alinham ao nome
  var GRAFICO = { altura: 10, vao: 0.6, linha: 1, minima: 1.2, corpo: 0.3, corpoProblema: 0.4, raio: 1 };
  /* a casinha da Falta de gente: altura, vão entre elas, letras (o número, o "+1"), o certo, o canto e o fundo claro
     (a transparência da cor; a vazia, da cor suave) */
  var FALTA = { altura: 7, entre: 1.5, numero: 5.5, mais: 4, certo: 4.5, raio: 1, fundo: 0.16, vazia: 0.1 };

  var FONTE_MEDIDA = 'Montserrat PDF';     // a fonte do PDF, para medir o nome
  var medidor = null;                      // o canvas fora da tela que mede o texto (sem ele, o nome não é cortado)
  var fontesMedida = null;                 // a promessa da carga da fonte de medida (uma vez)

  function escalasCelula() { return RW.escalasCelula || {}; }

  /* ---------- o corte do nome com "…" ---------- */
  /* a fonte de medida: os mesmos arquivos da fonte do PDF (já carregados pelo escalas-impressao-pdf.js), para a conta
     sair igual à da biblioteca; sem o canvas fora da tela ou a carga, fica sem medidor */
  function carregarFontesMedida() {
    if (fontesMedida) return fontesMedida;
    var pdfMake = window.pdfMake || {};
    var familia = (pdfMake.fonts || {}).Montserrat;
    if (!familia || !pdfMake.vfs || !window.OffscreenCanvas || !window.FontFace || !document.fonts) return Promise.resolve();
    function carregar(arquivo, peso) {
      var binario = atob(pdfMake.vfs[arquivo] || ''), bytes = new Uint8Array(binario.length);
      for (var i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
      return new FontFace(FONTE_MEDIDA, bytes.buffer, { weight: peso }).load().then(function (fonte) { document.fonts.add(fonte); });
    }
    fontesMedida = Promise.all([carregar(familia.normal, '400'), carregar(familia.bold, '600')]).then(function () {
      medidor = new OffscreenCanvas(1, 1).getContext('2d');
    }, function () { fontesMedida = null; });
    return fontesMedida;
  }

  /* a largura (pt) do texto no tamanho da fonte do PDF (medida em 100 e proporcional) */
  function larguraTexto(texto, tamanho, negrito) {
    medidor.font = (negrito ? '600' : '400') + ' 100px "' + FONTE_MEDIDA + '"';
    return medidor.measureText(texto).width * tamanho / 100;
  }

  /* o nome que cabe no espaço livre da linha depois da graduação: inteiro ou cortado com "…" (a graduação nunca) */
  function nomeQueCabe(grad, nome, livre, negrito) {
    if (!medidor || !nome) return nome;
    var limite = livre - FOLGA_CORTE - larguraTexto(grad + ' ', FONTE.grad, false);
    if (larguraTexto(nome, FONTE.nome, negrito) <= limite) return nome;
    for (var n = nome.length - 1; n > 0; n--) {
      var cortado = nome.slice(0, n).replace(/\s+$/, '') + '…';
      if (larguraTexto(cortado, FONTE.nome, negrito) <= limite) return cortado;
    }
    return '…';
  }

  /* a largura (pt) de um texto na fonte do PDF, para quem arruma linhas (a legenda do pé e as barras da folha dos
     Afastamentos); sem o medidor, null */
  function medirTexto(texto, tamanho, negrito) { return medidor ? larguraTexto(texto, tamanho, !!negrito) : null; }

  /* as cores das grades, os ícones de origem (e o cadeado e o escudo), no traço do tema, o certo da Falta de gente (verde) e
     a fonte de medida; uma vez por PDF */
  function preparar(c) {
    var pdf = RW.escalasImpressaoPdf;
    c.sucesso = pdf.cor('--impressao-sucesso');
    c.alerta = pdf.cor('--impressao-alerta');
    c.erro = pdf.cor('--impressao-erro');
    var nomes = escalasCelula().iconesDasOrigens ? escalasCelula().iconesDasOrigens() : [];
    ['icone-cadeado', 'icone-regra'].forEach(function (n) { if (nomes.indexOf(n) < 0) nomes.push(n); });
    return Promise.all([Promise.all(nomes.map(pdf.buscarIcone)), pdf.buscarIcone('icone-check'), carregarFontesMedida()]).then(function (r) {
      c.icones = {};
      nomes.forEach(function (nome, i) { c.icones[nome] = pdf.svgDeTraco(r[0][i], c.suave); });
      c.certoFalta = pdf.svgDeTraco(r[1], c.sucesso);
      return c;
    });
  }

  /* a hora com erro vermelho (1); o 2 é a ressalva amarela */
  function vermelho(marca) { return !!marca && marca !== 2 && marca !== '2'; }

  /* o gráfico de cobertura: 24 barras (uma por hora, a partir das 08h), corpo claro e a linha forte no topo; a hora sem
     ninguém de serviço não tem barra, e com erro vermelho (a companhia sem Oficial de Área) tem a barra baixinha */
  function grafico(cobertura, erro, max, largura, c) {
    var passo = (largura + GRAFICO.vao) / 24;
    /* a linha invisível no pé dá ao gráfico a altura inteira, mesmo num dia sem ninguém */
    var formas = [{ type: 'line', x1: 0, y1: GRAFICO.altura, x2: largura, y2: GRAFICO.altura, lineWidth: 0.1, lineColor: c.papel, strokeOpacity: 0 }];
    for (var h = 0; h < 24; h++) {
      var n = Number(cobertura[h]) || 0;
      var marca = erro && erro[h];
      if (n <= 0 && !vermelho(marca)) continue;
      var altura = n > 0 ? Math.max(GRAFICO.minima, Math.min(n, max) / max * (GRAFICO.altura - 0.5)) : GRAFICO.minima;
      var problema = marca === 1 || marca === 2 || marca === '1' || marca === '2';
      var corBarra = (marca === 2 || marca === '2') ? c.alerta : (marca ? c.erro : c.sucesso);
      var x = h * passo, w = passo - GRAFICO.vao, y = GRAFICO.altura - altura;
      formas.push({ type: 'rect', x: x, y: y, w: w, h: altura, r: GRAFICO.raio, color: corBarra, fillOpacity: problema ? GRAFICO.corpoProblema : GRAFICO.corpo });
      formas.push({ type: 'rect', x: x, y: y, w: w, h: Math.min(GRAFICO.linha, altura), color: corBarra });
    }
    return { canvas: formas, margin: [0, 0, 0, 2] };
  }

  /* a célula tem o gráfico na tela (e a linha da Falta de gente embaixo dele): a cobertura do dia e alguém de serviço no
     período (sem ninguém, só com erro vermelho, como na tela). No papel, o gráfico ainda pede o Mostrar dele; a linha da
     falta, não */
  function comCobertura(cobertura, erro, max) {
    return !!(cobertura && (max > 0 || (erro || []).some(vermelho)));
  }

  /* uma casinha da Falta de gente (h = um horário da conta do geral-falta-gente), como na tela: vermelha com quantos ainda
     faltam ("1 de 2" quando as extras cobriram parte); verde com o certo e, no canto direito, o "+1" das extras a mais; sem
     nada, clara. O fundo é desenhado e o texto vai por cima dele */
  function casinha(h, largura, c) {
    var cor = h.estado === 'falta' ? c.erro : h.estado === 'coberta' ? c.sucesso : c.suave;
    var r = RW.faltaGente.rotulos(h);
    var fundo = { canvas: [{ type: 'rect', x: 0, y: 0, w: largura, h: FALTA.altura, r: FALTA.raio, color: cor, fillOpacity: h.estado ? FALTA.fundo : FALTA.vazia }] };
    var dentro;
    if (h.estado === 'coberta') {
      dentro = { columns: [
        { width: '*', text: '', fontSize: FALTA.mais },
        { svg: c.certoFalta, width: FALTA.certo, height: FALTA.certo, margin: [0, (FALTA.altura - FALTA.certo) / 2, 0, 0] },
        { width: '*', text: r.mais, fontSize: FALTA.mais, bold: true, color: cor, alignment: 'right', margin: [0, 0.4, 1, 0] }
      ], columnGap: 0, margin: [0, -FALTA.altura, 0, 0] };
    } else {
      dentro = { text: r.numero || ' ', fontSize: FALTA.numero, bold: true, color: cor, alignment: 'center', margin: [0, 0.6 - FALTA.altura, 0, 0] };
    }
    return { width: largura, stack: [fundo, dentro] };
  }

  /* a linha da Falta de gente embaixo do gráfico: as 4 casinhas, cada uma embaixo das suas 6 barras, como na tela (o
     horário sem nada com a casinha vazia, e a linha mesmo sem nada no dia); sem a conta do dia, null */
  function faixaDaFalta(horarios, largura, c) {
    if (!horarios) return null;
    var w = (largura - 3 * FALTA.entre) / 4;
    return { columns: horarios.map(function (h) { return casinha(h, w, c); }), columnGap: FALTA.entre };
  }

  /* as casinhas que saem no arquivo ({ falta, coberta, mais }: o vermelho, o certo e o certo com o "+1"), para a legenda do
     pé da folha; nenhuma, null. cfg: o do escalas-impressao-grade-pdf.js */
  function faltaDoArquivo(cfg) {
    var tipos = {}, alguma = false;
    cfg.dias.forEach(function (d) {
      if (d.fora) return;
      var dia = RW.data.paraIsoDeData(d.data);
      cfg.unidades.forEach(function (u) {
        var uid = u.unidade_id, horarios = ((cfg.dados.falta || {})[uid] || {})[dia];
        if (!horarios || !comCobertura((cfg.dados.cobertura[uid] || {})[dia], (cfg.dados.erro[uid] || {})[dia], cfg.max[uid])) return;
        horarios.forEach(function (h) {
          if (!h.estado) return;
          tipos[h.estado === 'falta' ? 'falta' : h.mais ? 'mais' : 'coberta'] = true;
          alguma = true;
        });
      });
    });
    return alguma ? tipos : null;
  }

  function soHora(h) { return escalasCelula().soHora ? escalasCelula().soHora(h) : (h || ''); }
  function comInicio(p) { return (p.periodos || []).filter(function (per) { return per.inicio; }); }

  /* afastado (com o filtro Afastamentos): "Férias até DD/MM" no lugar do horário; a autorização de viagem (com o filtro
     dela): "Viagem até DD/MM" */
  function textoAfastado(p) {
    if (p.origem === 'viagem') return RW.mensagens.escala.viagemAte(RW.data.isoParaBR(p.ate).slice(0, 5));
    return RW.mensagens.geral.afastadoAte(p.afastamento || '', RW.data.isoParaBR(p.ate).slice(0, 5));
  }
  /* a linha riscada na guarnição do afastado que fica nela leva o horário, como a folga */
  function semHorario(p) { return (p.origem === 'afastamento' && !p.fica_na_guarnicao) || p.origem === 'viagem'; }

  /* quem está fora da escala, no lugar do horário, como na tela (escalas-celula-fora.js): "Fora da escala" no amarelo (a
     volta de um afastamento ou a saída pelo Remover da guarnição há até 5 dias); "Entra em DD/MM", a entrada marcada; sem ela, "Fora da escala" no vermelho */
  function textoFora(p) {
    var E = RW.mensagens.escala, br = function (iso) { return RW.data.isoParaBR(iso).slice(0, 5); };
    return p.aviso ? E.foraDaEscala : p.entra_em ? E.entraEm(br(p.entra_em)) : p.vermelho ? E.foraDaEscala : '';
  }

  function horarios(p, c) {
    if (semHorario(p)) {
      return { text: textoAfastado(p), fontSize: FONTE.hora, color: c.texto, width: 'auto', margin: MARGEM.hora };
    }
    if (p.origem === 'fora') {
      return { text: textoFora(p), fontSize: FONTE.hora, color: c.texto, width: 'auto', margin: MARGEM.hora };
    }
    return {
      stack: comInicio(p).map(function (per) {
        var partes = [{ text: soHora(per.inicio), width: 'auto' }];
        if (per.fim) partes.push({ svg: c.seta, width: SETA, margin: MARGEM.seta }, { text: soHora(per.fim), width: 'auto' });
        return { columns: partes, columnGap: ENTRE_HORA };
      }),
      fontSize: FONTE.hora, color: c.texto, width: 'auto', margin: MARGEM.hora
    };
  }

  /* a largura (pt) da coluna do horário: o par mais largo (ou o texto do afastado) */
  function larguraHorarios(p) {
    if (semHorario(p)) return larguraTexto(textoAfastado(p), FONTE.hora, false);
    if (p.origem === 'fora') return textoFora(p) ? larguraTexto(textoFora(p), FONTE.hora, false) : 0;
    var maior = 0;
    comInicio(p).forEach(function (per) {
      var w = larguraTexto(soHora(per.inicio), FONTE.hora, false);
      if (per.fim) w += 2 * ENTRE_HORA + SETA + larguraTexto(soHora(per.fim), FONTE.hora, false);
      maior = Math.max(maior, w);
    });
    return maior;
  }

  /* os ícones de uma pessoa na célula, como na tela: a origem de base (por baixo de uma troca), a origem (a extra do
     sistema, na Extrajornada, fica sem), o cadeado (só no sobreaviso fixado), o escudo de quem tem regra no dia
     (pessoasDoDia) e o remanejado */
  function iconesDaPessoa(p) {
    var nomes = [];
    if (p.origem_base) nomes.push(escalasCelula().iconeDaOrigem(p.origem_base));
    nomes.push(escalasCelula().iconeDaOrigem(escalasCelula().origemDoIcone(p)));
    if (p.fixado && p.origem === 'sobreaviso') nomes.push('icone-cadeado');
    if (p.regra) nomes.push('icone-regra');
    if (p.remanejado) nomes.push('icone-remanejado');
    return nomes.filter(Boolean);
  }

  /* quem aparece no dia, nos grupos da tela (escalas-celula-grupos.js): os de serviço, o sobreaviso da companhia e a
     Operação Verão, no lugar em que eles aparecem (comSobreaviso: só a folha da Escala, a única tela que os mostra; a
     Operação Verão com o filtro dela), a autorização de viagem (com o filtro dela), o Fora da escala e os afastados (com o
     filtro Incluir afastados, cada tipo no seu grupo), pelos filtros da tela; a leitura que já vem filtrada pela tela dela
     (jaFiltrada: a página Afastamentos) entra inteira */
  function pessoasDoDia(dados, uid, dia, comSobreaviso) {
    var passa = dados.jaFiltrada ? function () { return true; }
      : (RW.escalasFiltros ? RW.escalasFiltros.passaPessoa : function (p) { return !semHorario(p); });
    function noGrupo(lista, grupo) { return lista.map(function (p) { return Object.assign({}, p, { grupo: grupo }); }); }
    var sobreaviso = comSobreaviso && RW.escalasCelulaSobreaviso ? RW.escalasCelulaSobreaviso.pessoas(uid, dia) : [];
    var opVerao = comSobreaviso && RW.opVeraoCelula ? RW.opVeraoCelula.naFolha(uid, dia) : [];
    var lista = ((dados.militares[uid] || {})[dia] || []).concat(noGrupo(sobreaviso, 'sobreaviso'), opVerao,
      fimDaCelula(((dados.fora || {})[uid] || {})[dia] || [], noGrupo));
    /* quem tem regra no dia leva o escudo, como na tela (escalas-celula.js) */
    var C = escalasCelula();
    return lista.filter(passa).map(function (p) {
      return C.regrasDaLinha && C.regrasDaLinha(p, dia) ? Object.assign({}, p, { regra: true }) : p;
    });
  }

  /* o fim da célula nos grupos da tela (escalas-celula-fora.js › separar): a autorização de viagem, o Fora da escala e os
     afastados, cada tipo no seu grupo (a linha tracejada entre eles). Onde a tela da Escala não está (a página Afastamentos
     não manda o fim da célula), a viagem e o resto */
  function fimDaCelula(fora, noGrupo) {
    var F = RW.escalasCelulaFora;
    var grupos = F ? F.separar(fora) : [
      { grupo: 'viagem', lista: fora.filter(function (p) { return p.origem === 'viagem'; }) },
      { grupo: 'fora', lista: fora.filter(function (p) { return p.origem !== 'viagem'; }) }];
    return [].concat.apply([], grupos.map(function (g) { return noGrupo(g.lista, g.tipo != null ? 'afastamento-' + g.tipo : g.grupo); }));
  }

  /* a linha da célula é de uma pessoa (não o título de um posto nem a frase do dia sem ninguém, da Op. Verão) */
  function ehPessoa(p) { return p.titulo == null && p.frase == null; }

  /* o título de um posto ou de uma função especial (a Op. Verão), como na tela: caixa alta; o Sem posto e o aviso do
     condutor de outra graduação, em amarelo (sem); o horário sem condutor e o aviso mais forte, em vermelho (erro) */
  function tituloPosto(p, c) {
    return { text: p.titulo.toLocaleUpperCase('pt-BR'), fontSize: FONTE.posto, bold: true, characterSpacing: ESPACAMENTO_CAIXA_ALTA,
      color: p.erro ? c.erro : p.sem ? c.alerta : c.suave };
  }

  /* a frase do dia sem ninguém (a Op. Verão) e, em vermelho, o horário sem condutor de embarcação (erro) */
  function frase(p, c) { return { text: p.frase, fontSize: FONTE.nome, color: p.erro ? c.erro : c.suave }; }

  /* a linha tracejada entre dois grupos da célula (a mesma da tela) */
  function separador(largura, c) {
    return { canvas: [{ type: 'line', x1: 0, y1: 0, x2: largura, y2: 0, lineWidth: 0.5, dash: { length: 1.5, space: 1 }, lineColor: c.borda }],
      margin: [0, 1, 0, 1] };
  }

  /* os ícones que aparecem no arquivo ({ icone: true }), para a legenda do pé da folha: as pessoas dos dias do período
     (os de fora do mês saem vazios), em cada unidade. cfg: o do escalas-impressao-grade-pdf.js */
  function iconesDoArquivo(cfg) {
    var usados = {};
    cfg.dias.forEach(function (d) {
      if (d.fora) return;
      var dia = RW.data.paraIsoDeData(d.data);
      cfg.unidades.forEach(function (u) {
        pessoasDoDia(cfg.dados, u.unidade_id, dia, cfg.comSobreaviso).forEach(function (p) {
          if (!ehPessoa(p)) return;
          iconesDaPessoa(p).forEach(function (n) { usados[n] = true; });
        });
      });
    });
    return usados;
  }

  /* uma linha de militar: ícones · graduação e nome · horário. curto: o posto curto (calendário);
     o nome que não cabe no meio sai cortado com "…", numa linha só. O afastado sai riscado, menos o que vem marcado
     semRisco (o calendário da página Afastamentos, que não risca) */
  function linha(p, largura, mostrar, c, curto) {
    var riscada = p.origem === 'folga' || p.origem === 'troca_saida' || p.origem === 'remanejado_saida' || p.origem === 'mudanca_saida' || p.origem === 'saida_guarnicao'
      || (p.origem === 'afastamento' && !p.semRisco);
    var colunas = [];
    var livre = largura;
    var icones = mostrar.icones ? iconesDaPessoa(p) : [];
    if (icones.length) {
      colunas.push({ columns: icones.map(function (n) { return { svg: c.icones[n], width: ICONE, height: ICONE }; }), columnGap: ENTRE_ICONES, width: 'auto', margin: MARGEM.icone });
      livre -= icones.length * ICONE + (icones.length - 1) * ENTRE_ICONES + ENTRE_COLUNAS;
    }
    var grad = curto && escalasCelula().postoCurto ? escalasCelula().postoCurto(p.grad) : (p.grad || '');
    if (medidor) livre -= larguraHorarios(p) + ENTRE_COLUNAS;
    colunas.push({ text: [
      { text: grad + ' ', fontSize: FONTE.grad, color: c.suave },
      { text: nomeQueCabe(grad, p.nome || '', livre, !riscada), fontSize: FONTE.nome, bold: !riscada,
        color: riscada ? c.suave : (p.vermelho ? c.erro : p.aviso ? c.alerta : c.forte), decoration: riscada ? 'lineThrough' : undefined }
    ], width: '*' });
    colunas.push(horarios(p, c));
    return { columns: colunas, columnGap: ENTRE_COLUNAS };
  }

  /* o Oficial de Área do dia no título (as linhas da tela, escalas-celula.js › linhasDoOficial): uma linha por Oficial, o
     posto e o nome e, quando não é o dia todo, o horário; o dia com escala e ninguém na função, e cada pedaço do dia sem
     ninguém, "Sem Oficial de Área" em vermelho; sem a chave (o dia sem escala), null. A leitura que já traz as linhas
     prontas (a Op. Verão: { pessoa, hora, vermelho, sem }, o Oficial de Praia) sai como veio */
  function oficial(oficiais, dia, c, tamanho) {
    if (!oficiais || !Object.prototype.hasOwnProperty.call(oficiais, dia)) return null;
    var linhas = Array.isArray(oficiais[dia]) ? oficiais[dia]
      : RW.escalasCelula ? RW.escalasCelula.linhasDoOficial(oficiais[dia]) : [{ pessoa: oficiais[dia], hora: '' }];
    var partes = [];
    linhas.forEach(function (l, i) {
      if (i) partes.push({ text: '\n', fontSize: tamanho });
      if (l.pessoa) {
        partes.push({ text: (l.pessoa.grad || '') + ' ', color: c.suave, fontSize: tamanho },
          { text: l.pessoa.nome || '', bold: true, color: l.vermelho ? c.erro : c.forte, fontSize: tamanho });
      } else partes.push({ text: l.sem || RW.mensagens.escala.semOficial, bold: true, color: c.erro, fontSize: tamanho });
      if (l.hora) partes.push({ text: '  ' + l.hora, color: l.pessoa ? c.suave : c.erro, fontSize: tamanho });
    });
    return partes;
  }

  /* o bloquinho branco: tabela de uma coluna sem linhas; o branco quadrado só quando "preencher"
     (o desenho de cantos retos, que também é a medida dos cantos arredondados) */
  function layoutBloquinho(c, preencher) {
    return {
      hLineWidth: function () { return 0; },
      vLineWidth: function () { return 0; },
      paddingLeft: function () { return BLOQUINHO.lado; },
      paddingRight: function () { return BLOQUINHO.lado; },
      paddingTop: function (i) { return i === 0 ? BLOQUINHO.topo : BLOQUINHO.linha; },
      paddingBottom: function (i, no) { return i === no.table.body.length - 1 ? BLOQUINHO.base : BLOQUINHO.linha; },
      fillColor: function () { return preencher ? c.papel : null; }
    };
  }

  /* o bloquinho de uma unidade num dia. o = { largura, unidade (nome, só no calendário), cobertura, erro, falta (os
     horários da Falta de gente, quando a tela a mostra), max, pessoas, postoCurto (só no calendário), centro (o nome da
     unidade no centro: as unidades lado a lado), mostrar, c, preencher } */
  function bloco(o) {
    var interna = o.largura - 2 * BLOQUINHO.lado;
    var corpo = [];
    if (o.unidade) {
      corpo.push([{ text: o.unidade.toLocaleUpperCase('pt-BR'), alignment: o.centro ? 'center' : undefined, fontSize: FONTE.unidade, bold: true,
        characterSpacing: ESPACAMENTO_CAIXA_ALTA, color: o.c.suave }]);
    }
    /* a unidade sem ninguém de serviço no período: o gráfico só com erro vermelho, na régua de 1 (como na tela); embaixo
       dele, a linha da Falta de gente, que sai também com o gráfico desmarcado no Mostrar, no lugar dele */
    if (comCobertura(o.cobertura, o.erro, o.max)) {
      var g = o.mostrar.grafico ? grafico(o.cobertura, o.erro, o.max > 0 ? o.max : 1, interna, o.c) : null;
      var pecas = [g, faixaDaFalta(o.falta, interna, o.c)].filter(Boolean);
      if (pecas.length) corpo.push([pecas.length > 1 ? { stack: pecas } : pecas[0]]);
    }
    /* um grupo novo depois de outro: a linha tracejada entre eles */
    var antes = null;
    (o.pessoas || []).forEach(function (p) {
      if (antes && p.grupo && antes.grupo && p.grupo !== antes.grupo) corpo.push([separador(interna, o.c)]);
      corpo.push([p.titulo != null ? tituloPosto(p, o.c) : p.frase != null ? frase(p, o.c) : linha(p, interna, o.mostrar, o.c, o.postoCurto)]);
      antes = p;
    });
    if (!corpo.length) corpo.push([{ text: ' ', fontSize: FONTE.nome }]);
    return { table: { widths: [interna], body: corpo, dontBreakRows: true }, layout: layoutBloquinho(o.c, o.preencher) };
  }

  RW.escalasImpressaoGradeCelula = { preparar: preparar, bloco: bloco, pessoasDoDia: pessoasDoDia, iconesDoArquivo: iconesDoArquivo, oficial: oficial,
    faltaDoArquivo: faltaDoArquivo, casinhaFalta: casinha, alturaFalta: FALTA.altura, medirTexto: medirTexto };
})();
