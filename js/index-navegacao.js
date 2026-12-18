(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};
  /* cada página registra aqui um objeto com .iniciar(conteudo); a navegação o
     chama toda vez que a página é exibida (carrega seus dados / monta a tela) */
  window.RosterWork.paginas = window.RosterWork.paginas || {};

  /* manifesto: cada página declara seu fragmento e os arquivos que carrega.
     Páginas fora do manifesto ficam inertes (o item de menu não navega). */
  var manifesto = {
    pendencias: { html: 'paginas/pendencias.html', css: ['css/pendencias.css', 'css/escalas-painel.css', 'css/escalas-painel-edicao.css'], js: ['js/escalas-dados.js', 'js/escalas-painel.js', 'js/escalas-painel-editar.js', 'js/trocas-dados.js', 'js/trocas-painel-situacao.js', 'js/trocas-painel.js', 'js/trocas-painel-varias.js', 'js/escalas-impressao-pdf.js', 'js/trocas-registro-pdf.js', 'js/folgas-dados.js', 'js/folgas-aprovacao-painel.js', 'js/usuarios-correcao-painel.js', 'js/pendencias.js'] },   /* os painéis de decisão da Trocas, da Folga e da correção de dados vêm junto */
    perfil: { html: 'paginas/perfil.html', cobrirAteOsDados: true, css: [], js: ['js/perfil-dados-promocoes.js', 'js/perfil-dados.js', 'js/perfil-senha.js'] },   /* index-perfil.js já vem no shell (liga o botão do cabeçalho) */
    manual: { html: 'paginas/manual.html', css: ['css/manual.css'], js: [] },   /* index-manual.js já vem no shell (liga o botão + registra a página) */
    avisos: { html: 'paginas/avisos.html', css: ['css/avisos.css'], js: ['js/avisos-comunicado.js', 'js/avisos-notificacoes.js', 'js/avisos.js'] },
    escalas: { html: 'paginas/escalas.html', css: ['css/escalas-controles.css', 'css/escalas-mes.css', 'css/escalas-semana.css', 'css/escalas-dia.css', 'css/escalas-colunas.css', 'css/escalas-calendario.css', 'css/escalas-militares.css', 'css/escalas-painel.css', 'css/escalas-painel-guarnicoes.css', 'css/escalas-painel-volta.css', 'css/escalas-painel-edicao.css', 'css/escalas-celula-editar.css', 'css/escalas-minha.css', 'css/trocas-formulario.css', 'css/extrajornada-dia.css', 'css/afastamentos.css', 'css/op-verao.css'], js: ['js/escalas-dados.js', 'js/trocas-dados.js', 'js/escalas-celula.js', 'js/escalas-celula-erros.js', 'js/escalas-celula-grupos.js', 'js/escalas-celula-dica.js', 'js/escalas-celula-alto.js', 'js/escalas-celula-sobreaviso.js', 'js/escalas-celula-fora.js', 'js/escalas-celula-fora-lista.js', 'js/op-verao-celula.js', 'js/op-verao-funcoes.js', 'js/op-verao-rascunho.js', 'js/op-verao-onde-fica.js', 'js/op-verao-quem-trabalha.js', 'js/op-verao-extras.js', 'js/op-verao-caixa.js', 'js/escalas-mes.js', 'js/escalas-semana.js', 'js/escalas-dia.js', 'js/escalas-minha.js', 'js/escalas-colunas.js', 'js/escalas-calendario.js', 'js/escalas-militares-dias.js', 'js/escalas-militares.js', 'js/escalas-militares-sobreaviso.js', 'js/escalas-militares-painel.js', 'js/escalas-painel.js', 'js/escalas-rascunho-dias.js', 'js/escalas-rascunho-trocas.js', 'js/escalas-painel-editar.js', 'js/escalas-painel-como.js', 'js/escalas-painel-militares.js', 'js/escalas-painel-quem.js', 'js/escalas-painel-sobreaviso.js', 'js/escalas-painel-op-verao.js', 'js/escalas-painel-ciclo.js', 'js/escalas-painel-mudar-guarnicao.js', 'js/escalas-painel-mudar-entrada.js', 'js/escalas-painel-salvar.js', 'js/escalas-rodape-alteracoes.js', 'js/escalas-painel-remover-listas.js', 'js/escalas-painel-remover.js', 'js/escalas-painel-remover-troca.js', 'js/escalas-painel-linha-aplicar.js', 'js/escalas-painel-linha.js', 'js/escalas-painel-linha-cobrir.js', 'js/escalas-painel-linha-estagiario.js', 'js/escalas-painel-linha-menu.js', 'js/escalas-painel-ao-lado.js', 'js/escalas-painel-posto-militares.js', 'js/escalas-painel-automatico.js', 'js/escalas-painel-funcoes-horario.js', 'js/escalas-painel-funcoes-cadeado.js', 'js/escalas-painel-funcoes-dia.js', 'js/escalas-painel-funcoes.js', 'js/escalas-painel-unidades.js', 'js/escalas-painel-adicionar-listas.js', 'js/escalas-estagio-posto.js', 'js/escalas-estagio-onde-fica.js', 'js/escalas-painel-adicionar.js', 'js/escalas-painel-remanejar-listas.js', 'js/escalas-painel-remanejar.js', 'js/escalas-painel-mudar-dia-conferir.js', 'js/escalas-painel-mudar-dia.js', 'js/escalas-painel-horario-dia.js', 'js/escalas-painel-viatura.js', 'js/escalas-painel-viatura-perguntas.js', 'js/trocas-solicitar-campos.js', 'js/trocas-solicitar-militar.js', 'js/trocas-varias-calendario.js', 'js/trocas-varias-registrar.js', 'js/trocas-varias-resumo.js', 'js/trocas-varias.js', 'js/trocas-varias-editar.js', 'js/trocas-solicitar.js', 'js/trocas-painel-situacao.js', 'js/trocas-painel.js', 'js/trocas-painel-varias.js', 'js/escalas-painel-troca.js', 'js/escalas-painel-guarnicoes.js', 'js/escalas-painel-volta.js', 'js/extrajornada-util.js', 'js/extrajornada-falta.js', 'js/extrajornada-grade.js', 'js/extrajornada-dia-outros.js', 'js/extrajornada-dia.js', 'js/escalas-painel-extra.js', 'js/escalas-legenda.js', 'js/escalas-impressao-pdf.js', 'js/escalas-impressao-legenda.js', 'js/escalas-impressao.js', 'js/escalas-impressao-grade-celula.js', 'js/escalas-impressao-grade-pdf.js', 'js/escalas-impressao-grade.js', 'js/escalas-sysbm.js', 'js/escalas-filtros.js', 'js/escalas-falta.js', 'js/escalas-atualizando.js', 'js/escalas-extra-servico.js', 'js/escalas-dia-na-grade.js', 'js/escalas-esqueleto.js', 'js/extrajornada-horarios.js', 'js/extrajornada-celula.js', 'js/extrajornada-lista-dia.js', 'js/escalas-celula-extra.js', 'js/extrajornada-dia-linha.js', 'js/escalas-celula-oficial.js', 'js/escalas-celula-oficial-caixa.js', 'js/escalas-celula-lista.js', 'js/escalas-celula-servico-dia.js', 'js/escalas-celula-servico-sair.js', 'js/escalas-celula-servico-caixa.js', 'js/escalas-celula-lista-menu.js', 'js/escalas-celula-guarnicao-caixa.js', 'js/escalas-celula-estagiario-caixa.js', 'js/afastamentos-dados.js', 'js/afastamentos-rascunho.js', 'js/afastamentos-campos.js', 'js/afastamentos-celula.js', 'js/escalas-celula-cancelar-troca.js', 'js/escalas-editar-troca.js', 'js/escalas-celula-editar-acoes.js', 'js/escalas-painel-ao-lado-caixa.js', 'js/escalas-celula-sobreaviso-caixa.js', 'js/escalas-celula-editar.js', 'js/escalas-celula-adiantar.js', 'js/escalas.js'] },
    usuarios: { html: 'paginas/usuarios.html', css: ['css/usuarios-cards.css', 'css/usuarios-antiguidade.css', 'css/usuarios-administradores.css', 'css/usuarios-painel.css'], js: ['js/usuarios-exibir.js', 'js/usuarios-painel.js', 'js/usuarios-painel-leitura.js', 'js/usuarios-painel-editar.js', 'js/usuarios-painel-datas.js', 'js/usuarios-painel-transferir.js', 'js/usuarios-painel-promover.js', 'js/usuarios-painel-baixa.js', 'js/usuarios-painel-acesso.js', 'js/usuarios-novo-usuario-dados.js', 'js/usuarios-novo-usuario-envio.js', 'js/usuarios-novo-usuario.js', 'js/usuarios-correcao-painel.js', 'js/usuarios-antiguidade.js', 'js/usuarios-administradores-avisos.js', 'js/usuarios-administradores.js', 'js/usuarios-civis.js', 'js/usuarios.js'] },
    /* os Afastamentos (o menu "Afastamentos"): a grade dos Militares, a caixa da célula e o calendário vêm da Escala; o
       bloco e a linha de leitura do painel, a busca, a Ordem e os Graus, de Usuários */
    afastamentos: { html: 'paginas/afastamentos.html', css: ['css/escalas-militares.css', 'css/escalas-celula-editar.css', 'css/escalas-mes.css', 'css/escalas-calendario.css', 'css/usuarios-painel.css', 'css/afastamentos.css'], js: ['js/usuarios-exibir.js', 'js/usuarios-painel-leitura.js', 'js/afastamentos-dados.js', 'js/afastamentos-rascunho.js', 'js/afastamentos-campos.js', 'js/afastamentos-periodo.js', 'js/afastamentos-grade.js', 'js/afastamentos-calendario.js', 'js/afastamentos-celula.js', 'js/afastamentos-painel.js', 'js/escalas-impressao-pdf.js', 'js/escalas-impressao-grade-celula.js', 'js/escalas-impressao-grade-pdf.js', 'js/escalas-impressao-grade.js', 'js/afastamentos-impressao-pdf.js', 'js/afastamentos-impressao.js', 'js/afastamentos.js'] },
    trocas: { html: 'paginas/trocas.html', css: ['css/trocas.css', 'css/trocas-formulario.css', 'css/escalas-painel.css', 'css/escalas-painel-edicao.css', 'css/escalas-controles.css', 'css/escalas-mes.css', 'css/escalas-calendario.css', 'css/trocas-calendario.css'], js: ['js/escalas-dados.js', 'js/escalas-celula.js', 'js/escalas-painel.js', 'js/escalas-painel-editar.js', 'js/trocas-dados.js', 'js/trocas-painel-situacao.js', 'js/trocas-painel.js', 'js/trocas-painel-varias.js', 'js/escalas-impressao-pdf.js', 'js/trocas-registro-pdf.js', 'js/trocas-relatorio-pdf.js', 'js/trocas-imprimir-alteracoes.js', 'js/trocas-imprimir.js', 'js/trocas-pendencia-painel.js', 'js/trocas-solicitar-campos.js', 'js/trocas-solicitar-militar.js', 'js/trocas-varias-calendario.js', 'js/trocas-varias-registrar.js', 'js/trocas-varias-resumo.js', 'js/trocas-varias.js', 'js/trocas-varias-editar.js', 'js/trocas-solicitar.js', 'js/trocas-editar.js', 'js/trocas-calendario.js', 'js/trocas.js'] },
    folgas: { html: 'paginas/folgas.html', css: ['css/folgas.css', 'css/folgas-painel.css', 'css/escalas-painel.css', 'css/escalas-painel-edicao.css'], js: ['js/escalas-dados.js', 'js/escalas-painel.js', 'js/escalas-painel-editar.js', 'js/folgas-dados.js', 'js/folgas-minhas.js', 'js/folgas-saldos.js', 'js/folgas-listas.js', 'js/folgas-painel.js', 'js/folgas-aprovacao-painel.js', 'js/folgas.js'] },
    historico: { html: 'paginas/historico.html', css: ['css/historico.css'], js: ['js/historico.js'] },
    /* os Totais (só administrador): a grade dos Militares e a árvore vêm da Escala e da Afastamentos (a coluna do militar,
       o período e o bloco do celular); a busca, a Ordem e os Graus, de Usuários; o bloco do painel, da ficha; o PDF, da
       Escala */
    totais: { html: 'paginas/totais.html', css: ['css/escalas-militares.css', 'css/usuarios-painel.css', 'css/afastamentos.css', 'css/totais.css'], js: ['js/usuarios-exibir.js', 'js/afastamentos-periodo.js', 'js/afastamentos-grade.js', 'js/totais-dados.js', 'js/totais-contas.js', 'js/totais-grade.js', 'js/totais-painel.js', 'js/escalas-impressao-pdf.js', 'js/totais-impressao-pdf.js', 'js/totais-impressao.js', 'js/totais.js'] },
    /* o Treinamento (para todos): a lista dos roteiros do passo a passo; o modo treino e os roteiros vêm no shell
       (geral-treino.js, geral-guia*.js e os <template data-roteiro> do index.html) */
    treinamento: { html: 'paginas/treinamento.html', css: ['css/treinamento.css'], js: ['js/treinamento.js'] },
    /* os Ajustes (só administrador): a Distribuição (o ritmo, os postos, o efetivo e como a escala se
       monta), o Horário de expediente e os Feriados */
    ajustes: { html: 'paginas/ajustes.html', css: ['css/nova-distribuicao.css', 'css/ajustes.css', 'css/ajustes-estagios.css'], js: ['js/nova-distribuicao-pecas.js', 'js/nova-distribuicao-dados.js', 'js/nova-distribuicao-caixas.js', 'js/nova-distribuicao-ritmo.js', 'js/nova-distribuicao-postos.js', 'js/nova-distribuicao-efetivo.js', 'js/nova-distribuicao-funcoes.js', 'js/nova-distribuicao-acumulos.js', 'js/nova-distribuicao-blocos.js', 'js/nova-distribuicao-militares.js', 'js/nova-distribuicao-graduacao.js', 'js/nova-distribuicao-conferir.js', 'js/nova-distribuicao-versoes.js', 'js/nova-distribuicao-conta.js', 'js/nova-distribuicao-historico.js', 'js/nova-distribuicao.js', 'js/ajustes-horario.js', 'js/ajustes-feriados.js', 'js/ajustes-estagios-cartoes.js', 'js/ajustes-estagios.js', 'js/ajustes-sobreaviso.js', 'js/ajustes-op-verao.js', 'js/ajustes-extrajornada.js', 'js/ajustes-pontuacao.js', 'js/ajustes.js'] },
    programador: { html: 'paginas/programador.html', cobrirAteOsDados: true, css: ['css/programador.css', 'css/programador-guia.css'], js: ['js/programador-telas.js', 'js/programador-bugs-formulario.js', 'js/programador-bugs.js', 'js/programador-bug-ligado.js', 'js/programador-erros.js', 'js/programador-guia.js', 'js/programador.js'] },
    extrajornada: { html: 'paginas/extrajornada.html', css: ['css/escalas-mes.css', 'css/escalas-calendario.css', 'css/escalas-painel.css', 'css/escalas-painel-edicao.css', 'css/escalas-controles.css', 'css/escalas-celula-editar.css', 'css/extrajornada-dia.css', 'css/extrajornada-cotas.css', 'css/extrajornada.css'], js: ['js/escalas-dados.js', 'js/escalas-celula.js', 'js/escalas-celula-erros.js', 'js/escalas-celula-grupos.js', 'js/escalas-esqueleto.js', 'js/escalas-impressao-pdf.js', 'js/escalas-impressao-legenda.js', 'js/escalas-impressao-grade-celula.js', 'js/escalas-impressao-grade-pdf.js', 'js/escalas-impressao-grade.js', 'js/extrajornada-util.js', 'js/extrajornada-pedido.js', 'js/extrajornada-minimo.js', 'js/extrajornada-atualizando.js', 'js/extrajornada-organizar.js', 'js/extrajornada-acoes.js', 'js/extrajornada-cotas.js', 'js/extrajornada-otimizador-niveis.js', 'js/extrajornada-otimizador.js', 'js/extrajornada-falta.js', 'js/extrajornada-grade.js', 'js/extrajornada-montar.js', 'js/extrajornada-por-dia.js', 'js/extrajornada-horarios.js', 'js/extrajornada-celula.js', 'js/extrajornada-lista-dia.js', 'js/extrajornada-dia-outros.js', 'js/escalas-painel.js', 'js/escalas-painel-editar.js', 'js/escalas-painel-sobreaviso.js', 'js/escalas-painel-op-verao.js', 'js/extrajornada-dia-linha.js', 'js/extrajornada-dia.js', 'js/extrajornada-dia-funcoes.js', 'js/extrajornada-lista.js', 'js/extrajornada-filtros.js', 'js/extrajornada-relatorios-pdf.js', 'js/extrajornada-tela-pdf.js', 'js/extrajornada-imprimir.js', 'js/extrajornada-imprimir-grade.js', 'js/extrajornada-imprimir-tela.js', 'js/extrajornada-relatorio.js', 'js/extrajornada.js'] }   /* a Extrajornada (o menu "Extrajornada"); as barras, o bloco do calendário, o desenho do painel do dia, a aba Funções dele (a lista do painel do dia da Escala, só para ver), os erros da dica do gráfico, o menu na caixa da célula, a Legenda e o Imprimir da grade vêm da Escala */
  };
  /* o Sobreaviso: a mesma Escala (o mesmo fragmento e os mesmos arquivos), só com quem está de sobreaviso; o que muda
     mora no sobreaviso.js e no sobreaviso.css */
  manifesto.sobreaviso = { html: manifesto.escalas.html, css: manifesto.escalas.css.concat(['css/sobreaviso.css']),
    js: manifesto.escalas.js.concat(['js/sobreaviso.js']) };
  /* os Estágios: a mesma Escala, só com os estagiários; o que muda mora no estagios.js e no estagios.css */
  manifesto.estagios = { html: manifesto.escalas.html, css: manifesto.escalas.css.concat(['css/estagios.css']),
    js: manifesto.escalas.js.concat(['js/estagios.js']) };
  /* a Op. Verão: a mesma Escala, só com os guarda-vidas da Operação Verão; o que muda mora nos op-verao*.js e no
     op-verao.css (o op-verao.css, a célula, o rascunho e as caixas vêm com a Escala: o grupo da Operação Verão da grade
     e o quadro dela no painel do dia, que edita com as mesmas caixas) */
  manifesto['op-verao'] = { html: manifesto.escalas.html, css: manifesto.escalas.css,
    js: manifesto.escalas.js.concat(['js/op-verao-militares.js', 'js/op-verao.js']) };

  var conteudo;
  var itens = [];
  var jsCarregados = {};   /* src → promessa da carga: quem pedir de novo enquanto baixa espera a mesma (o arquivo roda uma vez só) */
  var cssCarregados = {};

  /* senha de navegação (latest-wins): cada clique/rota incrementa; depois de cada
     espera (baixar o fragmento, carregar os scripts) a navegação confere se ainda é
     a mais recente e, se outra assumiu, aborta em silêncio. Sem isto, dois cliques
     rápidos deixam duas navegações escrevendo na mesma tela (menu numa página,
     conteúdo em outra). O AbortController ainda cancela o download abandonado. */
  var navToken = 0;
  var navAbort = null;
  var paginaAtual = null;   /* a tela da navegação mais recente */
  var navegacaoNoAr = true; /* a troca de tela ainda não terminou (o passo a passo espera; RosterWork.navegando) */

  /* a casca da página (#casca-pagina): até CASCA_MS a tela antiga fica, sem responder; passando disso, a casca no lugar
     dela (o mesmo tempo da forma, geral-etapas.js). A casca que apareceu fica o mínimo na tela, e o cartão da abertura o
     dele: a tela nova entra por baixo e aparece quando ela sai */
  var CASCA_MS = 500;
  var relogioCasca = 0, relogioTirar = 0;
  var cascaEm = 0;   // quando a casca apareceu (a da abertura está na tela desde o começo)

  function cascaNaTela() {
    var casca = document.getElementById('casca-pagina');
    return !!casca && !casca.classList.contains('oculto');
  }

  function mostrarCasca(sim) {
    var casca = document.getElementById('casca-pagina');
    if (sim && casca && casca.classList.contains('oculto')) cascaEm = performance.now();
    if (casca) casca.classList.toggle('oculto', !sim);
    /* o cartão é só da abertura do sistema */
    var cartao = !sim && document.getElementById('abertura-cartao');
    if (cartao) cartao.remove();
  }

  /* a casca sai quando cumpriu o mínimo dela (e o do cartão da abertura, se ele apareceu: index-carregar.js) */
  function tirarCasca() {
    clearTimeout(relogioCasca);
    clearTimeout(relogioTirar);
    var abertura = window.RosterWork.abertura;
    var cartaoEm = document.getElementById('abertura-cartao') && abertura ? abertura.cartaoEm : null;
    var resta = cascaNaTela() && window.RosterWork.etapas ? window.RosterWork.etapas.falta(cascaEm, cartaoEm) : 0;
    if (resta > 0) relogioTirar = setTimeout(function () { mostrarCasca(false); }, resta);
    else mostrarCasca(false);
  }

  function marcarAtivo(pagina) {
    for (var i = 0; i < itens.length; i++) {
      itens[i].classList.toggle('menu-item--selecionado', itens[i].getAttribute('data-pagina') === pagina);
    }
  }

  /* a promessa se cumpre com o estilo pronto (a tela nova só entra com ele); com falha também. Diz se chegou (true) ou não
     (false) */
  function carregarCss(href) {
    if (cssCarregados[href]) return cssCarregados[href];
    cssCarregados[href] = new Promise(function (resolver) {
      var link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.onload = function () { resolver(true); };
      link.onerror = function () { delete cssCarregados[href]; resolver(false); };
      document.head.appendChild(link);
    });
    return cssCarregados[href];
  }

  /* async = false: os arquivos pedidos juntos baixam ao mesmo tempo e rodam na ordem em que
     foram pedidos (a do manifesto). Diz se chegou (true) ou não (false). Falhou: esquece, para a
     próxima navegação tentar de novo */
  function carregarJs(src) {
    if (jsCarregados[src]) return jsCarregados[src];
    jsCarregados[src] = new Promise(function (resolver) {
      var script = document.createElement('script');
      script.src = src;
      script.async = false;
      script.onload = function () { resolver(true); };
      script.onerror = function () { delete jsCarregados[src]; resolver(false); };
      document.body.appendChild(script);
    });
    return jsCarregados[src];
  }

  /* tira a página que sai, preservando o véu de carregamento, a casca, a camada do cartão das etapas, o painel lateral e o
     rodapé dele (o rodapé único da página, fora do painel no computador) — vivem no shell */
  function limparConteudo() {
    var filhos = Array.prototype.slice.call(conteudo.children);
    for (var i = 0; i < filhos.length; i++) {
      if (!filhos[i].classList.contains('carregando-veu') &&
          !filhos[i].classList.contains('casca-pagina') &&
          !filhos[i].classList.contains('etapas-camada') &&
          !filhos[i].classList.contains('painel-lateral') &&
          !filhos[i].classList.contains('painel-rodape')) conteudo.removeChild(filhos[i]);
    }
  }

  /* insere um fragmento de HTML já escrito à mão no container de conteúdo;
     o roteador apenas posiciona o arquivo — não inventa estrutura */
  function inserirFragmento(html) {
    limparConteudo();   /* troca a página, preservando um eventual véu de carregamento já exibido */
    var faixa = document.createRange();
    var fragmento = faixa.createContextualFragment(html);
    if (window.RosterWork.limparComentarios) window.RosterWork.limparComentarios(fragmento);   // tira os comentários HTML antes de entrar no DOM
    conteudo.insertBefore(fragmento, conteudo.firstChild);
  }

  /* aba pedida por quem mandou navegar (um aviso, uma pendência): guardada até a
     página montar. Vale uma vez só. */
  var abaPedida = null;
  var referenciaPedida = null;

  /* clica na aba escolhida depois que a página montou — o resto acontece pelo
     mesmo caminho de sempre (o ouvinte de .aba avisa a página) */
  function abrirAbaPedida(pagina) {
    if (!abaPedida || abaPedida.pagina !== pagina) return;
    var alvo = conteudo.querySelector('.abas .aba[data-aba="' + abaPedida.aba + '"]');
    abaPedida = null;
    if (alvo && !alvo.classList.contains('oculto')) alvo.click();
  }

  /* telas que não existem no celular: o item do menu diz (data-lugar-celular="fora") */
  function foraDoCelular(pagina) {
    if (!(window.RosterWork.celular && window.RosterWork.celular())) return false;
    return !!document.querySelector('.menu-item[data-pagina="' + pagina + '"][data-lugar-celular="fora"]');
  }

  /* um aviso no lugar da tela, com o nome dela tirado do item do menu (a tela fora do menu, como Meu perfil, Manual e
     Avisos: o nome marcado com data-nome-da-tela no botão que a abre): "Esta tela só funciona no
     computador." (molde #tpl-pagina-so-computador; no celular, quem chega a uma dessas telas por um aviso,
     um link ou o endereço; o CSS e o JS da tela nem carregam), o bloqueio de manutenção (#tpl-pagina-manutencao)
     ou a tela que não abriu (#tpl-pagina-nao-chegou e #tpl-pagina-erro). Devolve o aviso posto */
  /* a aba do navegador diz a tela ("Escala · Roster Work", o nome do item do menu) e, na troca pelo clique, o foco vai
     ao título da tela nova, para o leitor de tela anunciar onde a pessoa está */
  var tituloBase = document.title;
  function anunciarTela(pagina, comFoco) {
    var nome = document.querySelector('.menu-item[data-pagina="' + pagina + '"] .menu-item-label') ||
      document.querySelector('[data-nome-da-tela="' + pagina + '"]');
    document.title = nome && nome.textContent.trim() ? nome.textContent.trim() + ' · ' + tituloBase : tituloBase;
    var titulo = comFoco && conteudo ? conteudo.querySelector('h1') : null;
    if (!titulo) return;
    if (!titulo.hasAttribute('tabindex')) titulo.setAttribute('tabindex', '-1');
    titulo.focus({ preventScroll: true });
  }

  function mostrarNoLugarDaTela(molde, pagina) {
    var tela = window.RosterWork.tpl ? window.RosterWork.tpl(molde) : null;
    if (!tela) return null;
    var nome = document.querySelector('.menu-item[data-pagina="' + pagina + '"] .menu-item-label') ||
      document.querySelector('[data-nome-da-tela="' + pagina + '"]');
    tela.querySelector('h1').textContent = nome ? nome.textContent : '';
    limparConteudo();
    conteudo.insertBefore(tela, conteudo.firstChild);
    return tela;
  }

  async function navegar(pagina, empurrar) {
    var def = manifesto[pagina];
    if (!def) return;

    /* versão nova do app esperando (geral-aplicativo.js): a troca de tela recarrega já na versão
       nova, sem misturar a velha com a nova; com aba ou registro pedido, ou edição não salva,
       fica para a próxima troca */
    var app = window.RosterWork.aplicativo;
    var guarda = window.RosterWork.guardaSaida;
    if (app && app.temVersaoNova() && !abaPedida && !referenciaPedida && !(guarda && guarda.temPendencia())) {
      app.irPara(pagina);
      return;
    }
    if (app) app.conferirVersao();   /* cada troca de tela também pergunta se saiu versão nova */

    var meu = ++navToken;   /* esta navegação assume; qualquer anterior fica obsoleta */
    /* cancela o download da navegação anterior que ainda esteja no ar */
    if (navAbort) navAbort.abort();
    navAbort = ('AbortController' in window) ? new AbortController() : null;
    paginaAtual = pagina;
    navegacaoNoAr = true;

    var manutencao = window.RosterWork.manutencao;
    if (manutencao) manutencao.parar();

    /* o menu marca na hora; a tela antiga fica, sem responder, enquanto a nova não chega */
    marcarAtivo(pagina);
    if (window.RosterWork.fecharDropdowns) window.RosterWork.fecharDropdowns();
    conteudo.inert = true;
    clearTimeout(relogioCasca);
    clearTimeout(relogioTirar);   /* a casca ainda na tela (o mínimo da troca anterior) fica para esta */
    relogioCasca = setTimeout(function () { mostrarCasca(true); }, CASCA_MS);

    /* a tela nova entra: o painel e a camada aberta (o painel ou a folha "Mais", no celular) saem junto com a antiga; a
       entrada da camada no histórico vira a da página nova, sem voltar antes */
    var trocarEntrada = false;
    function tirarATelaAntiga() {
      trocarEntrada = !!camada;
      camada = null;
      if (window.RosterWork.painel) window.RosterWork.painel.fechar();
      conteudo.inert = false;
    }
    function registrarEndereco() {
      if (!empurrar) return;
      if (trocarEntrada) history.replaceState({ pagina: pagina }, '', enderecoDaTela(pagina));
      else history.pushState({ pagina: pagina }, '', enderecoDaTela(pagina));
    }
    function terminar() {
      if (meu !== navToken) return;
      tirarCasca();
      if (window.RosterWork.etapas) window.RosterWork.etapas.abrindoDaCasca(null);
      navegacaoNoAr = false;
      anunciarTela(pagina, empurrar);
    }
    /* a tela não abriu: o aviso no lugar dela, com o Tentar de novo, que abre a mesma tela outra vez pelo caminho do menu
       (o guarda de saída e a navegação); o menu e o endereço ficam nela */
    function avisoNoLugar(molde) {
      var tela = mostrarNoLugarDaTela(molde, pagina);
      var tentar = tela && tela.querySelector('.pagina-nao-abriu-tentar');
      if (tentar) {
        tentar.addEventListener('click', function () {
          podeNavegar().then(function (ok) { if (ok) navegar(pagina, false); });
        });
      }
      if (window.RosterWork.chamada) window.RosterWork.chamada.porNaPagina();
      terminar();
    }
    /* a página, um estilo ou um código da tela não chegou (sem internet): o aviso "não chegou" */
    function naoChegou() {
      if (meu !== navToken) return;
      tirarATelaAntiga();
      avisoNoLugar('tpl-pagina-nao-chegou');
      registrarEndereco();
    }
    /* o código da tela deu erro ao abrir (na hora, depois, ou ela nem se registrou): o aviso "erro", e o erro vai para a
       aba Erros do Programador (geral-erros.js); a faixa da manutenção, se a tela tem, fica acima do título */
    function deuErro(erro) {
      if (meu !== navToken) return;
      if (erro != null) {
        console.error(erro);
        if (window.RosterWork.erros) window.RosterWork.erros.registrar(erro);
      }
      avisoNoLugar('tpl-pagina-erro');
      if (aviso) manutencao.porFaixa(aviso);
    }

    if (foraDoCelular(pagina)) {
      tirarATelaAntiga();
      mostrarNoLugarDaTela('tpl-pagina-so-computador', pagina);
      if (window.RosterWork.chamada) window.RosterWork.chamada.porNaPagina();
      terminar();
      registrarEndereco();
      return;
    }

    /* na abertura do sistema, a barra acompanha a página e o código desta tela (index-carregar.js) */
    var abrindo = !!document.getElementById('abertura-cartao') && !!window.RosterWork.abertura;
    var arquivos = def.js || [], aChegar = arquivos.length + 1, feitos = 0;
    if (abrindo) window.RosterWork.abertura.etapa(2);
    function chegouUm(valor) {
      feitos++;
      if (abrindo) window.RosterWork.abertura.telaChegando(feitos, aChegar);
      return valor;
    }

    /* tudo o que a tela nova precisa chega junto: a página, os estilos, o código e o aviso de manutenção (geral-manutencao.js).
       O download pode falhar no começo (fetch) ou no meio da leitura (text): cancelado por uma navegação mais nova, sai quieto */
    var chegou;
    try {
      chegou = await Promise.all([
        fetch(def.html, navAbort ? { signal: navAbort.signal } : undefined).then(function (r) { return r.ok ? r.text() : null; }).then(chegouUm),
        manutencao ? manutencao.ler(pagina) : Promise.resolve(null),
        Promise.all((def.css || []).map(carregarCss)),
        Promise.all(arquivos.map(function (src) { return carregarJs(src).then(chegouUm); }))
      ]);
    } catch (e) {
      naoChegou();
      return;
    }
    if (meu !== navToken) return;                 /* outra navegação assumiu enquanto a tela chegava */
    var html = chegou[0], aviso = chegou[1];

    /* tela em manutenção: o bloqueio entra no lugar dela, que só abre quando liberar; a faixa fica acima do título */
    if (aviso && aviso.nivel === 'bloqueio') {
      tirarATelaAntiga();
      mostrarNoLugarDaTela('tpl-pagina-manutencao', pagina);
      if (window.RosterWork.chamada) window.RosterWork.chamada.porNaPagina();
      manutencao.vigiarBloqueio(pagina, function () { navegar(pagina, false); });
      terminar();
      registrarEndereco();
      return;
    }

    /* faltou a página, um estilo ou um código da tela */
    if (html === null || chegou[2].indexOf(false) >= 0 || chegou[3].indexOf(false) >= 0) { naoChegou(); return; }

    /* a tela nova entra montada: a página e o iniciar rodam juntos, sem pintar no meio (o iniciar esconde o que não é de
       quem está vendo). Quem só faz sentido com os dados (Meu perfil, Programador, a tela aberta numa aba pedida) fica
       coberto pela casca até eles chegarem */
    var cobrir = !!def.cobrirAteOsDados || !!(abaPedida && abaPedida.pagina === pagina);
    tirarATelaAntiga();
    if (cobrir) { clearTimeout(relogioCasca); mostrarCasca(true); }
    /* a tela que sai da casca: enquanto ela abre, a forma entra na hora (sem um vazio depois da casca) */
    if (cascaNaTela() && window.RosterWork.etapas) window.RosterWork.etapas.abrindoDaCasca(cascaEm);
    inserirFragmento(html);
    /* a faixa "Esperando a sua resposta" entra acima do título da página nova (geral-chamada.js) */
    if (window.RosterWork.chamada) window.RosterWork.chamada.porNaPagina();
    if (aviso) manutencao.porFaixa(aviso);

    /* a tela que não se registrou (o código dela deu erro ao rodar, e o geral-erros.js já o mandou) ou que deu erro ao
       abrir, na hora ou depois: o aviso "erro" no lugar dela */
    var registro = window.RosterWork.paginas[pagina];
    if (!(registro && registro.iniciar)) {
      deuErro(null);
      registrarEndereco();
      return;
    }
    var pronto = null;
    try {
      pronto = registro.iniciar(conteudo);
    } catch (erro) {
      deuErro(erro);
      registrarEndereco();
      return;
    }
    if (!cobrir) tirarCasca();
    registrarEndereco();

    /* só a navegação vigente conclui (o iniciar pode ser assíncrono) */
    Promise.resolve(pronto).then(function () {
      if (meu !== navToken) return;
      abrirAbaPedida(pagina);
      terminar();
    }, deuErro);
  }

  /* a tela do endereço (/estagios ou o ?pagina= antigo): RosterWork.paginaDoEndereco, no index-carregar.js */
  function rotaDaUrl() {
    return window.RosterWork.paginaDoEndereco();
  }

  /* o endereço que a barra mostra para a tela: /estagios no site; aberto do arquivo do computador, que não tem o
     estagios.html (as cópias nascem na publicação), o index.html?pagina=estagios, que abre com o F5 e em aba nova */
  function enderecoDaTela(pagina, resto) {
    if (location.protocol === 'file:') return 'index.html?pagina=' + encodeURIComponent(pagina) + (resto ? '&' + resto : '');
    return pagina + (resto ? '?' + resto : '');
  }

  /* a tela segurada (RosterWork.voltar.segurar, o cálculo da Extrajornada): a pergunta dela; sair chama o aoSair e segue,
     ficar não muda nada */
  function perguntarSaida(seguir, ficar) {
    var pergunta = segura;
    window.RosterWork.confirmar({
      tipo: 'aviso',
      mensagem: pergunta.mensagem,
      textoConfirmar: pergunta.textoSair,
      textoCancelar: pergunta.textoFicar,
      aoConfirmar: function () { segura = null; pergunta.aoSair(); seguir(); },
      aoCancelar: ficar
    });
  }

  /* guarda de saída ao trocar de página: se há edição não salva, confirma com o nosso modal (com a tela segurada, a
     pergunta dela). Devolve uma Promise que resolve true (pode sair) ou false (continuar na página). */
  function podeNavegar() {
    if (segura) {
      return new Promise(function (resolver) {
        perguntarSaida(function () { resolver(true); }, function () { resolver(false); });
      });
    }
    var g = window.RosterWork.guardaSaida;
    if (!(g && g.temPendencia && g.temPendencia())) return Promise.resolve(true);
    return new Promise(function (resolver) {
      if (!window.RosterWork.confirmar) { resolver(true); return; }
      window.RosterWork.confirmar({
        tipo: 'aviso',
        mensagem: window.RosterWork.mensagens.edicao.sairSemSalvar,
        textoConfirmar: window.RosterWork.mensagens.botoes.sairSemSalvar,
        textoCancelar: window.RosterWork.mensagens.botoes.continuarEditando,
        aoConfirmar: function () { resolver(true); },
        aoCancelar: function () { resolver(false); }
      });
    });
  }

  function inicializar() {
    conteudo = document.querySelector('.conteudo');
    if (!conteudo) return;
    /* o Pular para o conteúdo leva o foco ao main sem mudar o endereço (o # entraria no histórico do roteador) */
    var pular = document.querySelector('.pular-conteudo');
    if (pular) pular.addEventListener('click', function (e) { e.preventDefault(); conteudo.focus({ preventScroll: true }); });

    itens = Array.prototype.slice.call(document.querySelectorAll('.menu-item[data-pagina]'));
    for (var i = 0; i < itens.length; i++) {
      (function (item) {
        item.addEventListener('click', function () {
          var pagina = item.getAttribute('data-pagina');
          if (!manifesto[pagina]) return;   /* inerte: sem página ainda */
          podeNavegar().then(function (ok) { if (ok) navegar(pagina, true); });
        });
      })(itens[i]);
    }

    window.addEventListener('popstate', function (evento) {
      if (popsIgnorados) { popsIgnorados--; return; }    /* volta feita pelo sistema ao tirar a entrada de uma camada */
      /* no treino com passo a passo, o Voltar do navegador não muda nada: a entrada de agora volta para o alto do histórico */
      if (window.RosterWork.treino && window.RosterWork.treino.ligado() && !window.RosterWork.treino.livre()) {
        history.pushState(camada ? { pagina: paginaAtual, camada: true } : { pagina: paginaAtual }, '', enderecoDaTela(paginaAtual));
        return;
      }
      /* a tela segurada (o cálculo da Extrajornada): a entrada de agora volta para o alto do histórico e a pergunta decide;
         saindo, o navegador volta de novo, para onde a pessoa ia */
      if (segura) {
        history.pushState({ pagina: paginaAtual }, '', enderecoDaTela(paginaAtual));
        perguntarSaida(function () { history.back(); });
        return;
      }
      if (camada) {                                        /* o voltar fecha a camada aberta; a tela fica */
        var aoVoltar = camada;
        camada = null;
        aoVoltar();
        return;
      }
      var pagina = (evento.state && evento.state.pagina) || rotaDaUrl();
      /* entrada de uma camada que já fechou (ex.: o avançar depois de fechar o painel), na mesma tela: pula */
      if (evento.state && evento.state.camada && pagina === paginaAtual) {
        popsIgnorados++;
        history.back();
        return;
      }
      if (pagina && manifesto[pagina]) navegar(pagina, false);
    });

    /* recarregou na entrada de uma camada: a camada não existe mais, volta à entrada da tela */
    if (history.state && history.state.camada) {
      popsIgnorados++;
      history.back();
    }

    /* rota inicial = a do endereço; sem ela (ex.: logo após o login, que abre index.html, ou F5 na raiz) cai na
       Escala — a rota padrão */
    var inicial = rotaDaUrl();
    /* o endereço da antiga tela Distribuição abre os Ajustes (a Distribuição é a 1ª aba) */
    if (inicial === 'distribuicao') inicial = 'ajustes';
    /* o endereço antigo da Extrajornada abre a Extrajornada */
    if (inicial === 'nova-extra') inicial = 'extrajornada';
    /* sem página, ou com uma que não existe (favorito antigo, link errado): a Escala */
    if (!inicial || !manifesto[inicial]) inicial = 'escalas';
    /* a barra de endereço diz a tela aberta (/escalas, /estagios...): o index.html, a raiz, o ?pagina= antigo e o
       endereço errado viram o da tela, para ninguém copiar e mandar adiante o que não é dela; o resto da busca (o
       ?aviso= da notificação) fica */
    var busca = new URLSearchParams(location.search);
    busca.delete('pagina');
    var resto = busca.toString();
    history.replaceState(history.state && history.state.camada ? history.state : { pagina: inicial }, '',
      enderecoDaTela(inicial, resto));
    navegar(inicial, false);
  }

  /* os arquivos de outra página, sem abrir a página (ex.: a faixa "Esperando a sua resposta" usa os painéis
     da troca da Pendências em qualquer tela); os já carregados não baixam de novo */
  window.RosterWork.carregarPecas = function (pagina) {
    var def = manifesto[pagina];
    if (!def) return Promise.resolve();
    return Promise.all((def.css || []).map(carregarCss).concat((def.js || []).map(carregarJs)));
  };

  /* navegação programática (ex.: "Ver todos" do sino → página de avisos) —
     respeita o guarda de saída e marca o menu; páginas sem item de menu funcionam */
  /* aba: opcional — abre a página já na aba pedida (ex.: um aviso de correção
     leva a Usuários › Correções, não à página inteira) */
  /* referencia (opcional): o registro que a página deve abrir ao chegar (ex.: o aviso de pedido
     de nova senha leva o CPF, e Usuários abre a ficha); a página lê uma vez por referenciaPedida */
  window.RosterWork.irParaPagina = function (pagina, aba, referencia) {
    if (pagina === 'nova-extra') pagina = 'extrajornada';   /* o nome antigo da página, que ainda vem nas notificações antigas do celular */
    if (!manifesto[pagina]) return;
    podeNavegar().then(function (ok) {
      if (!ok) return;
      abaPedida = aba ? { pagina: pagina, aba: aba } : null;
      referenciaPedida = referencia ? { pagina: pagina, valor: String(referencia) } : null;
      navegar(pagina, true);
    });
  };

  /* ---------- voltar do navegador: fecha a camada aberta (celular) ----------
     A camada que cobre a tela no celular (o painel, a folha "Mais") ganha uma entrada no
     histórico, no mesmo endereço: o voltar (o do Android) gasta essa entrada e a camada fecha,
     em vez de a tela trocar. empilhar(aoVoltar): cria a entrada (uma só por vez; reabrir só
     troca quem atende). desempilhar(aoVoltar): a camada fechou por outro caminho (X, Salvar,
     tocar fora): tira a entrada, sem trocar de tela (a volta que isso causa é ignorada).
     segurar(pergunta) / soltar(): a tela que não pode ser deixada agora (o cálculo da Extrajornada): o Voltar e o Avançar
     do navegador e a troca de tela pelo sistema perguntam antes. pergunta = { mensagem, textoSair, textoFicar, aoSair } */
  var camada = null;        /* quem atende o voltar agora */
  var popsIgnorados = 0;    /* voltas feitas pelo próprio sistema */
  var segura = null;        /* a pergunta da tela segurada */

  window.RosterWork.voltar = {
    empilhar: function (aoVoltar) {
      if (!camada) history.pushState(Object.assign({}, history.state, { camada: true }), '');
      camada = aoVoltar;
    },
    desempilhar: function (aoVoltar) {
      if (!camada || camada !== aoVoltar) return;
      camada = null;
      popsIgnorados++;
      history.back();
    },
    segurar: function (pergunta) { segura = pergunta; },
    soltar: function () { segura = null; }
  };

  /* a tela da navegação mais recente (o passo a passo segue de uma tela para outra por ela) */
  window.RosterWork.paginaAtual = function () { return paginaAtual; };
  /* a troca de tela ainda não terminou */
  window.RosterWork.navegando = function () { return navegacaoNoAr; };

  /* entrega à página a referência pedida por quem mandou navegar (vale uma vez só) */
  window.RosterWork.referenciaPedida = function (pagina) {
    if (!referenciaPedida || referenciaPedida.pagina !== pagina) return null;
    var valor = referenciaPedida.valor;
    referenciaPedida = null;
    return valor;
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializar);
  } else {
    inicializar();
  }
})();
