/* ============================================================
   ESCALAS — a parte Fora do serviço do menu do dia: Afastados e
   Autorizações de viagem
   Os dois itens do menu do dia (o molde tpl-escala-edicao-acoes: a
   caixa do pelotão na grade e o Editar do painel do dia) mostram quantos
   há no dia e abrem, na caixa 2, quem não aparece na grade: os
   afastados (também quem continua na guarnição) e quem tem autorização
   de viagem, cada um com até quando ("Férias até 28/12"), na ordem da
   célula. Os dois vêm do fim da célula do dia (escalas-celula-fora.js ›
   doDia), sem outra leitura: com o rascunho, como a grade. A linha
   toda abre, no lugar da lista, o menu do afastamento da pessoa, o
   mesmo da página Afastamentos (afastamentos-celula.js › abrirNaLista),
   com a seta de voltar para a lista (os níveis da caixa 2,
   geral-caixa-flutuante.js). O Adicionar dos dois fica no próprio menu
   do dia, em Deste dia em diante.
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasCelulaForaLista.{ contar(unidadeId, iso), abrir(botao, c, tipo) }
     contar -> { afastados, viagens } (null: o dia não está na grade)
     tipo: 'afastados' ou 'viagens'
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function M() { return RW.mensagens.escala.listasDoDia; }
  function diaMes(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
  function nomeDe(p) { return ((p.grad || '') + ' ' + (p.nome || '')).trim(); }
  /* o texto à vista do item (o nome de para onde a seta volta e o título da folha do celular) */
  function textoDo(botao) { var s = botao && botao.querySelector('span'); return s ? (s.innerText || s.textContent).trim() : ''; }

  /* quem do tipo está no fim da célula do dia, na ordem dela; null: o dia não está na grade */
  function doDia(unidadeId, iso, tipo) {
    var fora = RW.escalasCelulaFora ? RW.escalasCelulaFora.doDia(unidadeId, iso) : null;
    if (!fora) return null;
    var lista = [];
    RW.escalasCelulaFora.separar(fora).forEach(function (g) {
      if (g.grupo === (tipo === 'viagens' ? 'viagem' : 'afastamento')) lista = lista.concat(g.lista);
    });
    return lista;
  }

  function contar(unidadeId, iso) {
    var afastados = doDia(unidadeId, iso, 'afastados');
    return afastados ? { afastados: afastados.length, viagens: doDia(unidadeId, iso, 'viagens').length } : null;
  }

  /* até quando, embaixo do nome: o do afastamento ("Férias até 28/12") ou o da autorização ("Viagem até 28/12") */
  function detalheDe(p, tipo) {
    var ate = RW.data.isoParaBR(p.ate).slice(0, 5);
    return tipo === 'viagens' ? RW.mensagens.escala.viagemAte(ate) : RW.mensagens.geral.afastadoAte(p.afastamento || '', ate);
  }

  function abrir(botao, c, tipo) {
    var a = c.a, data = diaMes(a.iso), viagens = tipo === 'viagens';
    var linhas = (doDia(a.unidadeId, a.iso, tipo) || []).map(function (p, i) {
      return { chave: String(i), p: p, grad: p.grad, nome: p.nome, detalhe: detalheDe(p, tipo), semTirar: true,
        editar: viagens ? M().editarViagem(nomeDe(p)) : M().editarAfastamento(nomeDe(p)) };
    });
    var lista = RW.listaDia.criar({
      titulo: viagens ? M().viagensDia(data) : M().afastadosDia(data),
      vazio: viagens ? M().ninguemViagem(data) : M().ninguemAfastado(data),
      linhas: function () { return linhas; },
      aoEditar: function (chave) { entrar(c, botao, linhas[Number(chave)], viagens); }
    });
    if (!lista) return;
    /* o que a caixa faz é do afastamento (o fechar, o clique fora e o mudou do painel) */
    a.acao = 'afastamento';
    a.botao = botao;
    a.caixa.segunda(botao, lista.el, textoDo(botao));
  }

  /* a linha clicada: o menu do afastamento dela, no lugar da lista */
  function entrar(c, botao, l, viagens) {
    var a = c.a;
    if (!l || !RW.afastamentosCelula || !a.caixa.aprofundar || a.botao !== botao) return;
    RW.afastamentosCelula.abrirNaLista(a.caixa,
      { cpf: l.p.cpf, grad: l.p.grad, nome: l.p.nome, viagem: viagens, ate: l.p.ate, detalhe: l.detalhe },
      { unidadeId: a.unidadeId, iso: a.iso, unidadeNome: c.dia ? c.dia.unidadeNome : '' },
      { texto: textoDo(botao), aoRemover: function () { c.fecharTudo(); } });
  }

  RW.escalasCelulaForaLista = { contar: contar, abrir: abrir };
})();
