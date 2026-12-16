/* ============================================================
   TOTAIS — o Imprimir da barra
   (RosterWork.totaisImpressao.abrir)
   Abre o painel de impressão ("Imprimir totais"), no painel comum
   (componentes/js/geral-impressao.js,
   com as caixas do molde #tpl-escala-impressao do index.html, marca
   afastamentos, a mesma da Afastamentos): as Unidades (começam com as
   da tela), o Formato (Folhas A4 ou Página contínua) e a Prévia; a
   folha é a do totais-impressao-pdf.js, em A4 paisagem.
   O que sai é o que a tela mostra: o ano e a conta do Mostrar de
   quando o painel abriu, os filtros, a busca e a ordem. A unidade marcada no painel que não
   está na tela sai com as mesmas regras. Com o ano ainda chegando do
   banco, a prévia espera.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var form = null;   // o painel aberto: a vista da tela e o formato

  function M() { return RW.mensagens.totais; }
  function T() { return RW.mensagens.totais.impressao; }
  function G() { return RW.mensagens.escala.impressao.grade; }

  /* o período do nome do arquivo ("01-01 a 31-12-2026") */
  function periodoDoArquivo(o) { return '01-01 a 31-12-' + o.ano; }

  /* as unidades pedidas, cada uma com os militares que a tela mostra (na ordem da tela), depois que o ano chegou; sem o
     ano (a leitura falhou), a frase da falha */
  function unidadesProntas(o, ids) {
    return o.pronto().then(function (ok) {
      if (!ok) throw { mensagem: M().falhaCarregar };
      return ids.map(o.unidade).filter(Boolean);
    });
  }

  /* o estado das escolhas para o painel comum: o resumo ("Horas de serviço de 2026, ...") e o arquivo (o mesmo pedido
     não monta de novo); o nome é a conta do Mostrar */
  function estado(escolhas) {
    var o = form.o, continua = form.continua;
    var texto = String(o.ano);
    var ids = escolhas.ids.slice();
    var nome = M().colunas[o.metrica].titulo;
    return {
      resumo: G().resumo(nome, G().doMesDaTela(texto), G().juntar(escolhas.unidades.map(function (u) { return u.nome; })), o.filtros),
      chave: [ids.join(','), o.metrica, continua, texto].join('|'),
      montar: function () {
        return unidadesProntas(o, ids).then(function (unidades) {
          unidades = unidades.filter(function (u) { return u.pessoas.length; });
          if (!unidades.length) throw { mensagem: T().vazio };
          return RW.totaisImpressaoPdf.gerar({
            ano: o.ano, metrica: o.metrica, continua: continua, nome: nome, texto: texto,
            unidades: unidades.map(function (u) {
              return { unidade: u.unidade, contagem: u.contagem,
                pessoas: u.pessoas.map(function (p) { return { pessoa: p, linhas: o.linhas(p) }; }) };
            })
          });
        }).then(function (r) {
          return {
            arquivo: r.arquivo,
            nome: G().arquivo(nome, periodoDoArquivo(o), escolhas.unidades.length === 1 ? escolhas.unidades[0].nome : '', T().arquivo),
            folhas: RW.mensagens.impressao.folhas(r.folhas, continua, true)
          };
        });
      }
    };
  }

  /* o = { ano, metrica (a conta do Mostrar), naTela ([{ unidade_id, nome }]: as unidades da tela, marcadas no começo),
     filtros (os ligados, em texto), pronto() (promessa: true quando o ano chegou), unidade(id) ({ unidade, contagem,
     pessoas } com os militares que a tela mostraria, ou null) e linhas(pessoa) (as 12 do ano) } */
  function abrir(o) {
    if (!RW.painel || !RW.impressao || !RW.totaisImpressaoPdf) return;
    RW.painel.abrir({ titulo: T().imprimir, subtitulo: G().subtitulo(true, false),
      aoFechar: function () { RW.impressao.esquecer(); form = null; } });
    form = { o: o, continua: false };
    var meu = form;
    RW.impressao.montar(RW.painel.corpo(), RW.painel.rodape(), {
      molde: 'tpl-escala-impressao',
      marcas: ['afastamentos'],
      conferir: null,
      ids: o.naTela.map(function (u) { return u.unidade_id; }),
      mostrar: {},
      aoSair: function () { RW.painel.fechar(); },
      ligar: function (peca) {
        /* formato: Folhas A4 ou Página contínua */
        RW.abas.ligar(peca('formato'), function (aba) {
          form.continua = aba.getAttribute('data-formato') === 'continua';
          RW.painel.definirTitulos(null, G().subtitulo(true, form.continua));
          RW.impressao.atualizar();
        });
      },
      estado: function (escolhas) { return form === meu ? estado(escolhas) : { erro: ' ' }; }
    });
  }

  RW.totaisImpressao = { abrir: abrir };
})();
