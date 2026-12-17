/* ============================================================
   USUÁRIOS — os guarda-vidas civis na aba Efetivo (RosterWork.usuariosCivis)
   O guarda-vidas civil não tem login: fica na lista. Os de cada
   companhia vão num bloquinho com título, depois dos militares do
   bloco da companhia (guarda_vidas_civis_efetivo; o RG, o CPF e os
   removidos do cadastro só vêm para quem administra a companhia). A
   linha é a mesma dos militares (o usuarios.js empresta: os filtros, a
   busca, o Exibir e a marca da linha aberta, no ctx); o removido
   aparece só com o Incluir inativos, sem abrir nada. Para quem
   administra a companhia, o nome abre o cadastro no painel direito
   (geral-guarda-vidas-civil.js, o mesmo da Op. Verão), o civil sem RG
   leva o selo amarelo Sem RG (o SYSBM não o acha), e o Adicionar
   guarda-vidas civil da barra cadastra na companhia da tela ou na dos
   pelotões da tela (com mais de uma, o painel pergunta qual).
   Não cria HTML (clona os moldes do usuarios.html) nem escreve estilo.
   RosterWork.usuariosCivis.{ ligar, carregar, montar, contagem, fimDaPassada }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var COMPANHIAS = ['CIA', 'CIBM'];   // os tipos de unidade que têm guarda-vidas civis

  var ctx = null;            // o que o usuarios.js empresta: { linha, passaSituacao, inativos, exibir, selecionar, limpar, atualizar }
  var raiz = null;           // o conteúdo da página Usuários
  var porUnidade = {};       // companhia -> os civis dela
  var falhou = false;        // a leitura não veio: o aviso com o Tentar de novo no bloco de cada companhia
  var token = 0;             // latest-wins: a resposta de uma leitura antiga é ignorada
  var recolhidos = {};       // companhia -> o bloquinho recolhido
  var passada = { contagem: 0, ha: false, companhias: [] };   // o que a passada da árvore desenhou
  var companhiasDaTela = []; // as companhias da tela que quem está logado administra: [{ id, nome }]

  function M() { return RW.mensagens.usuarios; }

  /* ---------- a leitura ---------- */
  function carregar() {
    var meu = ++token;
    return Promise.resolve(RW.rpc('guarda_vidas_civis_efetivo', {})).then(function (r) {
      if (meu !== token) return;
      porUnidade = {};
      falhou = !(r && r.ok);
      ((r && r.civis) || []).forEach(function (c) { (porUnidade[c.unidade_id] = porUnidade[c.unidade_id] || []).push(c); });
    }, function () {
      if (meu !== token) return;
      porUnidade = {};
      falhou = true;
    });
  }

  function recarregar() { return carregar().then(function () { if (ctx) ctx.atualizar(); }); }

  /* ---------- o cadastro no painel ---------- */
  function abrirCadastro(item, unidade, c) {
    var chave = 'civil:' + c.id;
    RW.guardaVidasCivil.abrir({
      unidade: unidade.unidade_id, nome: unidade.nome, subtitulo: unidade.nome, pagina: 'Usuários',
      civil: { id: c.id, nome_completo: c.nome_completo, rg: c.rg, cpf: c.cpf },
      aoMudar: recarregar,
      aoFechar: function () { ctx.limpar(chave); }
    });
    ctx.selecionar(item, chave);
  }

  /* o Adicionar novo guarda-vidas civil da barra: a companhia da tela (com mais de uma, o painel pergunta) */
  function adicionar() {
    var lista = companhiasDaTela;
    if (!lista.length) return;
    var uma = lista.length === 1 ? lista[0] : null;
    RW.guardaVidasCivil.abrir({
      unidade: uma ? uma.id : null, nome: uma ? uma.nome : '', subtitulo: uma ? uma.nome : '', pagina: 'Usuários',
      companhias: lista, aoMudar: recarregar
    });
  }

  /* ---------- a lista ---------- */
  /* a pessoa da linha (a mesma forma dos militares: o grau GVC, o nome da grade e o CPF no lugar do identificador) */
  function pessoaDe(c) {
    return { civil_id: c.id, grau_abreviacao: 'GVC', grau_nome: 'Guarda-vidas civil', nome_de_guerra: c.nome,
      nome_completo: c.nome_completo, rg: c.rg, usuario_id: c.cpf || '', situacao: c.ativo ? 'Ativo' : 'Inativo' };
  }

  /* a companhia que o Adicionar novo guarda-vidas civil oferece (a do bloco ou a de cima do pelotão), uma vez só, se quem está
     logado a administra */
  function oferecer(companhia) {
    if (!companhia || COMPANHIAS.indexOf(companhia.tipo) < 0) return;
    if (!RW.sessao.podeAdministrar('companhia', companhia.unidade_id)) return;
    if (passada.companhias.some(function (c) { return String(c.id) === String(companhia.unidade_id); })) return;
    passada.companhias.push({ id: companhia.unidade_id, nome: companhia.nome });
  }

  /* o bloco de uma unidade: na companhia, o bloquinho dos civis depois dos militares; no pelotão, só a companhia dele
     para o Adicionar */
  function montar(container, unidade) {
    var companhia = COMPANHIAS.indexOf(unidade.tipo) >= 0;
    oferecer(companhia ? unidade : (RW.arvoreUnidades ? RW.arvoreUnidades.pai(unidade.unidade_id) : null));
    if (!companhia) return;
    if (falhou) {
      var aviso = RW.falha.bloco(M().falhaCivis, recarregar);
      if (aviso) container.appendChild(aviso);
      return;
    }
    var civis = (porUnidade[unidade.unidade_id] || []).filter(function (c) { return c.ativo || ctx.inativos(); });
    if (!civis.length) return;
    passada.ha = true;

    var ex = ctx.exibir();
    var nomeDe = function (c) { return ex.nome === 'completo' ? c.nome_completo : c.nome; };
    civis.sort(function (a, b) { var r = nomeDe(a).localeCompare(nomeDe(b), 'pt-BR'); return ex.ordem === 'za' ? -r : r; });

    var bloco = RW.tpl('tpl-usuario-civis');
    var lista = bloco.querySelector('[data-civis-lista]');
    var tpl = document.getElementById('tpl-usuario-item');
    var pode = RW.sessao.podeAdministrar('companhia', unidade.unidade_id);
    civis.forEach(function (c) {
      var pessoa = pessoaDe(c);
      if (c.ativo && !ctx.passaSituacao(pessoa)) return;
      var item = ctx.linha(tpl, pessoa);
      if (!item) return;
      if (pode && c.ativo) {
        item.classList.add('linha-militar--clicavel');
        item.addEventListener('click', function () { abrirCadastro(item, unidade, c); });
        /* sem o RG, o SYSBM não acha o guarda-vidas: o selo amarelo, para quem administra corrigir */
        var selo = item.querySelector('.usuario-item-selo');
        if (!c.rg && selo) {
          selo.textContent = M().seloSemRg;
          selo.classList.remove('oculto');
          selo.classList.add('selo--alerta');
        }
      } else {
        item.removeAttribute('role');
        item.removeAttribute('tabindex');
      }
      lista.appendChild(item);
      passada.contagem++;
    });
    if (!lista.children.length) return;

    var titulo = bloco.querySelector('.bloquinho-titulo');
    var recolher = function (sim) {
      bloco.classList.toggle('bloquinho--recolhido', sim);
      titulo.setAttribute('aria-expanded', sim ? 'false' : 'true');
      recolhidos[unidade.unidade_id] = sim;
    };
    recolher(!!recolhidos[unidade.unidade_id]);
    titulo.addEventListener('click', function () { recolher(!bloco.classList.contains('bloquinho--recolhido')); });
    container.appendChild(bloco);
  }

  /* os civis ativos da companhia, para a contagem do título do bloco */
  function contagem(unidade) {
    return (porUnidade[unidade.unidade_id] || []).filter(function (c) { return c.ativo; }).length;
  }

  /* fim da passada da árvore: o que ela desenhou (a contagem do título da página e se há civis para o filtro de Graus)
     e o Adicionar novo guarda-vidas civil à vista só com uma companhia que quem está logado administra na tela (ela ou um
     pelotão dela) */
  function fimDaPassada() {
    var feita = passada;
    passada = { contagem: 0, ha: false, companhias: [] };
    companhiasDaTela = feita.companhias;
    var botao = raiz && raiz.querySelector('#btn-novo-civil');
    if (botao) botao.classList.toggle('oculto', !companhiasDaTela.length);
    return feita;
  }

  /* cada abertura da página começa do zero */
  function ligar(conteudo, emprestado) {
    raiz = conteudo;
    ctx = emprestado;
    porUnidade = {};
    falhou = false;
    recolhidos = {};
    passada = { contagem: 0, ha: false, companhias: [] };
    companhiasDaTela = [];
    var botao = raiz.querySelector('#btn-novo-civil');
    if (botao) botao.addEventListener('click', adicionar);
  }

  RW.usuariosCivis = { ligar: ligar, carregar: carregar, montar: montar, contagem: contagem, fimDaPassada: fimDaPassada };
})();
