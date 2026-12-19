/* ============================================================
   MENSAGENS — textos condicionais (erro, aviso, validação)
   Fonte única das mensagens que SÓ aparecem por comportamento
   (o JS é que as exibe). Rótulo fixo sempre visível fica no HTML
   (ver REGRAS-DE-CODIGO §3.1). Mudar a palavra aqui muda em todos
   os lugares que usam a mesma constante.
   Exposto em RosterWork.mensagens.
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  /* o artigo da unidade pelo ordinal do nome: "o 2ºPEL", "a 2ªCIBM" */
  function artigo(unidade) { return /ª/.test(unidade || '') ? 'a' : 'o'; }

  /* "A, B e C" */
  function juntarComE(lista) { return lista.length > 1 ? lista.slice(0, -1).join(', ') + ' e ' + lista[lista.length - 1] : (lista[0] || ''); }

  /* o afastamento na frase, pelo nome dele: { volta: "das férias", de: "de férias" }; o nome fora da lista vai entre
     parênteses ("do afastamento (Litoral)") */
  function doAfastamento(nome) {
    var conhecidos = { 'Férias': ['das férias', 'de férias'], 'Licença': ['da licença', 'de licença'], 'Dispensa': ['da dispensa', 'de dispensa'],
      'Atestado': ['do atestado', 'de atestado'], 'Recesso': ['do recesso', 'de recesso'] };
    var c = conhecidos[nome];
    return c ? { volta: c[0], de: c[1] } : { volta: 'do afastamento (' + nome + ')', de: 'de afastamento (' + nome + ')' };
  }

  /* a lista com a palavra antes de cada um: lista('no', [A, B]) = "no A e no B" */
  function lista(antes, itens) { return juntarComE(itens.map(function (x) { return antes + ' ' + x; })); }

  /* um lugar escrito como nas listas do painel do dia: "ABTR-14462 · Efetivo" (sem o posto, só a função) */
  function lugarNaLista(posto, funcao) { return (posto ? posto + ' · ' : '') + funcao; }

  /* "A extra de Sd. Fulano em 15/12 foi alterada" / "As extras de ... e ... foram alteradas": itens = [{ nome, dia }] */
  function extrasMudaram(itens) {
    var nomes = juntarComE(itens.map(function (x) { return x.nome + ' em ' + x.dia; }));
    return itens.length === 1 ? 'A extra de ' + nomes + ' foi alterada' : 'As extras de ' + nomes + ' foram alteradas';
  }

  window.RosterWork.mensagens = {

    /* meu perfil (e-mail e celular direto, pedido de correção do resto + troca de senha) */
    perfil: {
      falhaDados: 'Não foi possível salvar. Tente de novo.',
      solicitacaoEnviada: 'Solicitação enviada para aprovação.',
      /* a janela "Confira o seu cadastro", ao entrar */
      cadastroConferido: 'Cadastro conferido.',
      demaisParaAprovacao: 'As demais alterações foram enviadas para a aprovação do administrador.',
      /* o painel da pendência da CNH (index-cnh-painel.js) */
      tituloCnh: 'CNH',
      aguardando: function (n) {
        return n === 1
          ? '1 alteração aguardando a aprovação do administrador.'
          : n + ' alterações aguardando a aprovação do administrador.';
      },
      aEnviar: function (n) { return n === 1 ? '1 alteração a enviar' : n + ' alterações a enviar'; },
      qtdAlteracoes: function (n) { return n === 1 ? '1 alteração' : n + ' alterações'; },
      enviadaEm: function (dataBR) { return 'Enviada em ' + dataBR; },
      dataInvalida: 'Data inválida (use DD/MM/AAAA).',
      dataFutura: 'A data não pode ser futura.',
      celularInvalido: 'Informe o DDD e o número.',
      rgInvalido: 'O RG deve ter 8 ou 9 dígitos. Na carteira nova, o RG é o próprio CPF.',
      emailInvalido: 'Endereço de e-mail inválido.',
      nomeCurto: 'Nome muito curto.',
      semMinhas: 'Você ainda não pediu nenhuma correção.',
      senhaCurta: 'A senha precisa de ao menos 6 caracteres.',
      senhaNaoConfere: 'A confirmação não bate com a nova senha.',
      senhaIgual: 'A nova senha é igual à atual.',
      senhaAtualErrada: 'Senha atual incorreta.',
      senhaTrocada: 'Senha trocada com sucesso.',
      senhaTrocadaOutrosSairam: 'Senha trocada com sucesso. A sua conta saiu dos outros aparelhos.',
      falhaTrocaSenha: 'Não foi possível trocar a senha. Tente de novo.'
    },

    /* Pendências › correção de dados (as alterações que o militar pediu na ficha) */
    correcoes: {
      painelTitulo: 'Correção de dados',
      painelSituacao: 'Aguardando aprovação',
      caixaPedido: 'Alterações pedidas',
      frase: function (nome, n, data) { return nome + ' pediu ' + (n === 1 ? '1 alteração' : n + ' alterações') + ' em ' + data + '. Aprovar ou recusar vale para as marcadas.'; }
    },

    /* avisos (a página das duas abas: Para mim · Comunicados; os grupos do sino) */
    avisos: {
      semNotificacoes: 'Nada novo por aqui.',
      semAbertos: 'Nenhum aviso novo.',
      semComunicados: 'Nenhum comunicado.',
      falhaCarregar: 'Não foi possível carregar.',
      /* os comunicados: criar e remover (admin; js/avisos-comunicado.js) */
      confirmarRemoverAviso: 'Remover este comunicado? Ele deixa de aparecer para quem o recebeu.',
      descartarAviso: 'Descartar este comunicado não publicado?',
      falhaSalvarAviso: 'Não foi possível publicar o comunicado. Tente de novo.',
      falhaRemoverAviso: 'Não foi possível remover o comunicado. Tente de novo.'
    },

    /* links de acesso que o administrador gera (páginas standalone criar-conta e nova-senha):
       o que as duas telas dizem sobre o link e a conferência do CPF */
    linkAcesso: {
      conferindo: 'Conferindo o link…',
      cpfVazio: 'Digite o seu CPF',
      cpfInvalido: 'CPF inválido',
      cpfNaoConfere: 'Este CPF não confere com o link.',
      invalido: 'Este link não é mais válido. Peça um novo link ao administrador da sua unidade.',
      erroConexao: 'Erro de conexão. Tente novamente.',
      /* cadastro */
      semLinkCadastro: 'Para criar a sua conta, peça o link de cadastro ao administrador da sua unidade.',
      expiradoCadastro: function (data, hora) { return 'Este link de cadastro expirou em ' + data + ' às ' + hora + '. Peça um novo link ao administrador da sua unidade.'; },
      usadoCadastro: 'Este link já foi usado e a conta já foi criada. Entre com o seu CPF e a sua senha.',
      /* nova senha */
      semLinkSenha: 'Para criar uma nova senha, peça o link ao administrador da sua unidade.',
      expiradoSenha: function (data, hora) { return 'Este link de nova senha expirou em ' + data + ' às ' + hora + '. Peça um novo link ao administrador da sua unidade.'; },
      usadoSenha: 'Este link já foi usado. Entre com o seu CPF e a sua nova senha.'
    },

    /* criar conta (página standalone, aberta pelo link de cadastro) */
    criarConta: {
      contaCriada: 'Conta criada. Você já pode entrar com o seu CPF e a sua senha.',
      falha: 'Não foi possível criar a conta. Tente de novo.'
    },

    /* login (página standalone, antes da sessão) */
    login: {
      identificadorVazio: 'Digite seu CPF ou RG',
      identificadorInvalido: 'CPF ou RG inválido',
      senhaVazia: 'Digite sua senha',
      erroConexao: 'Erro de conexão',
      naoEncontrado: 'CPF ou RG não encontrado',
      senhaIncorreta: 'Senha incorreta',
      /* entrada pelo login lembrado (Manter-me conectado) */
      entrandoSemInternet: 'Sem conexão com a internet. Confira e tente de novo.',
      entrandoTenteDepois: 'Não foi possível entrar agora. Tente de novo em alguns minutos.',
      sessaoTerminou: 'Sua sessão terminou. Entre de novo com o seu CPF e a sua senha.'
    },

    /* nova senha (página standalone, aberta pelo link de nova senha que o administrador gera) */
    novaSenha: {
      senhaCurta: 'A senha precisa de ao menos 6 caracteres.',
      senhaNaoConfere: 'A confirmação não bate com a nova senha.',
      senhaIgual: 'A nova senha precisa ser diferente da senha atual.',
      redefinida: 'Senha redefinida com sucesso. Você já pode entrar.',
      falhaRedefinir: 'Não foi possível redefinir a senha. Tente de novo.'
    },

    /* termos de uso e privacidade (Criar conta, janela de ciência ao entrar e Meu perfil) */
    termos: {
      obrigatorio: 'Marque que leu os Termos de uso e privacidade.',
      falhaCiencia: 'Não foi possível registrar a ciência. Tente de novo.',
      pendente: 'Ciência pendente',
      ciente: function (versao, dataBR) { return 'Ciente da versão ' + versao + ' em ' + dataBR; }
    },

    /* fale conosco (modal de recado) */
    faleConosco: {
      assuntoVazio: 'Informe o assunto.',
      selecioneTipo: 'Selecione o tipo.',
      mensagemVazia: 'Escreva sua mensagem.',
      enviado: 'Recado enviado. Obrigado!',
      falha: 'Não foi possível enviar. Tente de novo.'
    },

    /* programador (mensagens: leitura/gestão dos recados) */
    programador: {
      vazioLista: 'Nenhuma mensagem por aqui.',
      vazioDetalhe: 'Selecione uma mensagem na lista para ver os detalhes.',
      assuntoVazio: 'Informe o assunto.',
      mensagemVazia: 'Escreva a mensagem.',
      falhaSalvar: 'Não foi possível salvar. Tente de novo.',
      tipos: { sugestao: 'Sugestão', problema: 'Problema', outro: 'Outro', lembrete: 'Lembrete' },
      status: { nao_lido: 'Não lido', lido: 'Lido', resolvido: 'Resolvido' },
      contexto: { pagina: 'Página', aba: 'Aba', unidades: 'Unidades', navegador: 'Navegador', tela: 'Tela', tema: 'Tema', url: 'Endereço' }
    },

    /* programador › bugs (registro e andamento dos bugs a corrigir) */
    programadorBugs: {
      vazioLista: 'Nenhum bug por aqui.',
      vazioDetalhe: 'Selecione um bug na lista para ver os detalhes.',
      carregando: 'Carregando…',
      falhaCarregar: 'Não foi possível carregar os bugs.',
      gravidades: { leve: 'Leve', moderado: 'Moderado', grave: 'Grave' },
      situacoes: { aberto: 'Aberto', em_correcao: 'Em correção', corrigido: 'Corrigido', descartado: 'Descartado' },
      passos: { aberto: 'Aberto por', assumido: 'Assumido por', devolvido: 'Devolvido por', corrigido: 'Corrigido por', descartado: 'Descartado por', reaberto: 'Reaberto por' },
      naoInformado: 'Não informado',
      ninguem: 'Ninguém',
      registro: function (autor, quando) { return 'Registrado por ' + autor + ' em ' + quando; },
      subtitulo: function (n) { return n ? (n === 1 ? '1 bug a corrigir' : n + ' bugs a corrigir') : 'Nenhum bug a corrigir'; },
      tituloVazio: 'Informe o título.',
      gravidadeVazia: 'Escolha a gravidade.',
      descricaoVazia: 'Descreva o problema.',
      motivoVazio: 'Escreva o motivo do descarte.',
      relatorNenhum: 'Nenhum militar encontrado.',
      nenhumAberto: 'Nenhum bug aberto ou em correção.',
      relatorFalha: 'Não foi possível carregar os militares.',
      confirmarCorrigido: 'Marcar este bug como corrigido? As mensagens ligadas passam para Resolvido e quem relatou recebe um aviso.',
      confirmarDescartar: 'Descartar este bug? Ele sai da lista de abertos e ninguém recebe aviso.',
      botaoCorrigido: 'Marcar corrigido',
      botaoDescartar: 'Descartar'
    },

    /* programador › erros (os erros de JavaScript gravados da tela das pessoas; programador-erros.js) */
    programadorErros: {
      vazioLista: 'Nenhum erro nos últimos 90 dias.',
      vazioDetalhe: 'Selecione um erro na lista para ver os detalhes.',
      carregando: 'Carregando…',
      falhaCarregar: 'Não foi possível carregar os erros.',
      falhaMarcar: 'Não foi possível marcar como visto. Tente de novo.',
      naoInformado: 'Não informado',
      aparelhos: { celular: 'no celular', computador: 'no computador' },
      subtitulo: function (n) { return n ? (n === 1 ? '1 erro novo' : n + ' erros novos') : 'Nenhum erro novo'; },
      ultimaVez: function (quando) { return 'Última vez em ' + quando; },
      vezes: function (n, novas) {
        return (n === 1 ? '1 vez' : n + ' vezes') + (novas && novas < n ? ', ' + (novas === 1 ? '1 nova' : novas + ' novas') : '');
      },
      pessoas: function (n) { return n === 1 ? '1 pessoa' : n + ' pessoas'; },
      /* a página e o aparelho de cada vez e, na chamada cortada por tempo, quanto ela esperou */
      ondeFoi: function (pagina, aparelho, segundos) {
        return [pagina, aparelho, segundos ? 'depois de ' + segundos + ' s' : ''].filter(Boolean).join(', ');
      },
      /* o texto do bug criado a partir do erro (o "O que acontece" do formulário) */
      descricaoBug: function (e) {
        return 'Erro gravado pelo sistema na tela das pessoas (Programador, aba Erros).\n' +
          'Erro: ' + e.mensagem + '\n' +
          'Arquivo e linha: ' + (e.onde || 'não informado') + '\n' +
          'Aconteceu ' + (e.vezes === 1 ? '1 vez' : e.vezes + ' vezes') + ' com ' + (e.pessoas === 1 ? '1 pessoa' : e.pessoas + ' pessoas') +
          (e.primeira === e.ultima ? ', em ' + e.ultima : ', de ' + e.primeira + ' a ' + e.ultima) + '.';
      }
    },

    /* cadastro de usuário (Novo usuário) */
    cadastro: {
      nomeVazio: 'Preencha o nome completo',
      nomeIncompleto: 'Digite o nome completo',
      cpfVazio: 'Preencha o CPF',
      cpfInvalido: 'CPF inválido',
      rgVazio: 'Preencha o RG',
      rgInvalido: 'O RG deve ter 8 ou 9 dígitos. Na carteira nova, o RG é o próprio CPF',
      rgDiferenteCpf: 'Na carteira nova, o RG é igual ao CPF. Confira o número',
      nascimentoVazio: 'Preencha a data de nascimento',
      dataInvalida: 'Data inválida (dd/mm/aaaa)',
      idadeMinima: 'Idade mínima de 18 anos',
      sexoVazio: 'Escolha o sexo',
      cnhVazia: 'Selecione a CNH',
      celularVazio: 'Preencha o celular',
      celularInvalido: 'Celular inválido',
      emailVazio: 'Preencha o email',
      emailInvalido: 'Email inválido',
      tipoVazio: 'Selecione o tipo',
      postoVazio: 'Selecione o posto',
      guerraVazio: 'Preencha o nome de guerra',
      inclusaoVazia: 'Preencha a data de inclusão',
      inclusaoAposNascimento: 'A data de inclusão deve ser após o nascimento',
      inclusaoDepoisPromocao: 'A data de inclusão não pode ser depois de uma promoção',
      inclusaoSd3: 'Soldado 3ª Classe só para quem foi incluído a partir de 01/11/2024',
      postoAntesInclusao: 'Preencha a data de inclusão antes',
      colocacaoVazia: 'Preencha a colocação',
      lotacaoVazia: 'Selecione a lotação',
      setorVazio: 'Selecione o setor',
      promocaoOrdem: 'Deve ser após a data anterior',
      promocaoAntesInclusao: 'A promoção não pode ser antes da data de inclusão',
      promocaoVazia: 'Preencha a data da promoção',
      colocacaoZero: 'Informe a sua colocação no curso',
      sucesso: 'Usuário cadastrado com sucesso.',
      falha: 'Não foi possível cadastrar o usuário.'
    },

    /* postos: a transferência do militar e o aviso ao mudar a CNH (painéis de Usuários) */
    postos: {
      transferenciaAPartir: 'Transferência para {unidade} a partir de {data}',
      confirmarCancelarMudanca: 'Cancelar a mudança marcada ({mudanca})? A escala é refeita a partir dessa data.',
      falhaCancelarMudanca: 'Não foi possível cancelar a mudança. Tente de novo.'
    },

    /* edição de posto (componente geral-posto-editar: painel do dia da Escala e painel de Postos) */
    postoEditar: {
      /* o prefixo da troca já está em outro posto naqueles dias (só avisa, não impede de salvar) */
      emUsoDia: '{prefixo} também está em uso em {unidade}, em {data}. Confira antes de salvar.',
      emUsoPeriodo: '{prefixo} também está em uso em {unidade}, de {inicio} a {fim}. Confira antes de salvar.',
      falhaSalvar: 'Não foi possível salvar o posto. Tente de novo.'
    },

    /* afastamentos — a página Afastamentos (a grade dos 12 meses ou dos dias do mês, o calendário do mês e a caixa da
       célula) e o painel do militar */
    afastamentos: {
      /* a lista padrão: o nome que aparece no dia; no Outro, o nome escrito (até 10 letras) */
      padroes: [
        { valor: 'ferias', rotulo: 'Férias' }, { valor: 'atestado', rotulo: 'Atestado' }, { valor: 'licenca', rotulo: 'Licença' },
        { valor: 'dispensa', rotulo: 'Dispensa' }, { valor: 'op_verao', rotulo: 'Op. Verão' }, { valor: 'op_verao_litoral', rotulo: 'Litoral' },
        { valor: 'forca_tarefa', rotulo: 'F. Tarefa' }
      ],
      outro: 'Outro',
      /* no filtro Afastamento, os nomes escritos no Outro */
      outros: 'Outros',
      meses: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
      /* o mês por extenso: o período da barra no Mês ("novembro 2026") e o título da caixa do mês ("Novembro") */
      mesesExtenso: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
      periodoMes: function (mes, ano) { return RosterWork.mensagens.afastamentos.mesesExtenso[mes] + ' ' + ano; },
      tituloMes: function (mes) { var m = RosterWork.mensagens.afastamentos.mesesExtenso[mes]; return m.charAt(0).toUpperCase() + m.slice(1); },
      /* filtro Situação no ano ou no mês e a contagem de cada unidade */
      comNoAno: 'Com afastamento no ano',
      semNoAno: 'Sem afastamento no ano',
      comNoMes: 'Com afastamento no mês',
      semNoMes: 'Sem afastamento no mês',
      contagem: function (n) { return n + ' com afastamento'; },
      contagemMes: function (n) { return n + ' com afastamento no mês'; },
      dias: function (n) { return n === 1 ? '1 dia' : n + ' dias'; },
      /* o selo cinza do militar na grade: os dias afastado no ano ou no mês */
      diasNoAno: function (n, ano) { return n + (n === 1 ? ' dia afastado em ' : ' dias afastado em ') + ano; },
      diasNoMes: function (n, mes) { return n + (n === 1 ? ' dia afastado em ' : ' dias afastado em ') + RosterWork.mensagens.afastamentos.mesesExtenso[mes]; },
      /* os dias do afastamento dentro do mês ("05 a 31" ou "17") e a dica do selo */
      diasDoMes: function (a, b) { return a === b ? a : a + ' a ' + b; },
      dicaSelo: function (nome, ini, fim) { return nome + ': ' + ini + ' a ' + fim; },
      /* embaixo da dica do afastamento (página Afastamentos e Escala): o que ele deixa nesses dias, uma linha por marca,
         marcada quando sai; m = { escala, gua, tro, ext, sob } */
      marcas: function (m) {
        return [['escala', 'Sai da escala'], ['gua', 'Sai da guarnição'], ['tro', 'Sai das trocas e do serviço avulso'],
                ['ext', 'Sai da extrajornada'], ['sob', 'Sai do sobreaviso']]
          .map(function (i) { return (m[i[0]] ? '☑ ' : '☐ ') + i[1]; }).join('\n');
      },
      /* a autorização de viagem (não é afastamento: só tira do sobreaviso; o Adicionar autorização de viagem, com os
         destinos): o nome do dia, a dica do selo, os destinos em frase, o título da caixa no painel e o destino que falta */
      viagem: {
        rotulo: 'Autorização de viagem',
        nome: 'Viagem',
        dica: function (ini, fim, destinos) {
          return 'Autorização de viagem: ' + ini + ' a ' + fim + '\n' + RosterWork.mensagens.afastamentos.viagem.destinos(destinos) +
            '\nSó sai do sobreaviso';
        },
        destinos: function (lista) { lista = lista || []; return (lista.length === 1 ? 'Destino: ' : 'Destinos: ') + juntarComE(lista); },
        titulo: function (situacao) { return 'Autorização de viagem (' + situacao + ')'; },
        situacao: { emCurso: 'em curso', marcado: 'marcada', encerrado: 'encerrada' },
        novo: 'Nova autorização de viagem',
        remover: 'Remover esta autorização de viagem',
        semDestino: 'Escreva pelo menos um destino.'
      },
      /* a situação do afastamento na ficha */
      emCurso: 'Em curso',
      marcado: 'Marcado',
      encerrado: 'Encerrado',
      novo: 'Novo afastamento',
      /* o resumo do ano na ficha */
      resumo: function (ano) { return 'Resumo de ' + ano; },
      doAno: function (ano) { return 'Afastamentos de ' + ano; },
      noAno: 'No ano',
      vazioAno: function (ano) { return 'Nenhum afastamento em ' + ano + '.'; },
      falhaCarregar: 'Não foi possível carregar os afastamentos.',
      /* o problema de um afastamento (a nota embaixo dos campos) */
      nomeVazio: 'Escolha o nome do afastamento.',
      datasVazias: 'Preencha as duas datas.',
      fimAntes: 'A data de fim deve ser igual ou depois do início.',
      cruza: function (nome, periodo) { return 'Cruza com outro afastamento de ' + nome + ': ' + periodo + '.'; },
      limite: function (data) { return 'Só dá para mudar o que vai de ' + data + ' em diante.'; },
      travado: 'Terminou há mais de uma semana, por isso não muda.',
      /* aviso antes de gravar: o que o militar já tem nos dias novos e se ele continua fora da escala */
      confirmarTem: 'Nos dias novos, já há:',
      confirmarSo: 'Confira antes de salvar:',
      deQuem: function (quem, texto) { return quem + ': ' + texto; },
      itemTroca: function (dia, com) { return 'Cobre o serviço ' + (com ? 'de ' + com + ' ' : '') + 'em ' + dia + '.'; },
      itemExtra: function (dia, unidade) { return 'Em ' + dia + (unidade ? ', n' + artigo(unidade) + ' ' + unidade : '') + '.'; },
      itemContinuaFora: function (data) { return 'Continua fora da escala desde ' + data + '. A volta é pelo Editar a guarnição do dia, na Escala.'; },
      /* sai da guarnição: a saída da escala, antes das trocas e folgas que ela cancela */
      itemSaiDaEscala: function (data) { return 'Sai da escala em ' + data + '. As extras dele continuam, e a Escala avisa a volta 5 dias antes, para escolher a guarnição.'; },
      notaConfirmar: 'Se você continuar, a troca e a extra não são desfeitas: o serviço fica em amarelo na escala.',
      /* a nota da caixa do afastamento: as folgas dos dias dele ("30/11 (concedida)"), que o Salvar cancela, com as horas
         que voltam ao saldo, e os pedidos de folga em aberto ("05/12"), cancelados também */
      notaFolgas: function (folgas, horas, pedidos) {
        var frases = [];
        if (folgas.length) {
          frases.push('Está de folga em ' + juntarComE(folgas) + '. Ao salvar, ' + (folgas.length > 1 ? 'as folgas são canceladas' : 'a folga é cancelada')
            + (horas ? ' e as ' + horas + ' voltam ao saldo' : '') + '.');
        }
        if (pedidos.length) {
          frases.push((pedidos.length > 1 ? 'Tem pedidos de folga em ' : 'Tem um pedido de folga em ') + juntarComE(pedidos) + '. Ao salvar, '
            + (pedidos.length > 1 ? 'os pedidos são cancelados.' : 'o pedido é cancelado.'));
        }
        return frases.join(' ');
      },
      /* o Imprimir da barra (afastamentos-impressao.js e -impressao-pdf.js): o título do painel no Ano e no Mês (o do
         Calendário é o das grades da Escala), o nome da grade (na nota, no alto da folha e no arquivo), o título da folha,
         o começo do nome do arquivo e a frase sem ninguém para imprimir */
      impressao: {
        titulos: { ano: 'Imprimir ano', mes: 'Imprimir mês' },
        nomes: { ano: 'Ano', mes: 'Mês' },
        titulo: 'Afastamentos',
        arquivo: 'Afastamentos',
        vazio: 'Nenhum militar para imprimir com os filtros da tela.'
      }
    },

    /* ajustes (a Distribuição e o ritmo, bloco 1 dela, ficam em mensagens.novaDistribuicao) */
    /* a página Op. Verão (op-verao*.js e escalas-*-op-verao*.js) */
    opVerao: {
      /* a página (op-verao.js), no mês sem nenhum dia da Operação Verão: o período de cada companhia, ou que ela não tem
         (para quem a administra, onde ligar); sem companhia nas unidades escolhidas, a frase geral */
      paginaVazia: 'As unidades escolhidas não têm Operação Verão neste mês.',
      periodo: function (companhia, inicio, fim) { return 'A Operação Verão da ' + companhia + ' vai de ' + inicio + ' a ' + fim + '.'; },
      semOp: 'A companhia não tem Operação Verão.',
      semOpVarias: 'As companhias escolhidas não têm Operação Verão.',
      ligar: 'Para ligar, marque Sim nos Ajustes, na aba Op. Verão.',
      impressao: { titulo: 'Op. Verão', arquivo: 'Op-Verao' },
      /* a célula e o título do dia (op-verao-celula.js; o Sem posto é o RosterWork.mensagens.escala.semPosto) */
      horas: function (inicio, fim) { return inicio + ' às ' + fim; },
      conflito: {
        afastado: function (nome, ate) { return 'Afastado no dia: ' + nome + ' até ' + ate + '.'; },
        servico: function (unidade, inicio, fim) { return 'De serviço na escala no mesmo horário: ' + unidade + ', ' + inicio + ' às ' + fim + '.'; }
      },
      /* em mais de um posto ao mesmo tempo (o administrador pode pôr; o amarelo, sem travar), um pedaço do dia por frase:
         na dica do nome na célula e no painel do dia e embaixo da caixa do Mudar o horário e onde fica
         (op-verao-celula.js › emVariosPostos) */
      emVariosPostos: function (inicio, fim, postos) { return 'Em mais de um posto das ' + inicio + ' às ' + fim + ': ' + juntarComE(postos) + '.'; },
      /* a lista de quem trabalha (op-verao-quem-trabalha.js): os grupos e o que ele é no dia; nas listas do extra e do
         Oficial de Praia, quem já trabalha o dia todo */
      grupos: { em_op: 'Em Op. Verão neste dia', civis: 'Guarda-vidas civis', outros: 'Outros militares da companhia',
        oficiais: 'Oficiais da companhia' },
      info: { servico: 'de serviço', oa: 'Oficial de Área no dia', oficial: 'Oficial de Praia no dia',
        diaTodo: 'já no dia o dia todo' },
      /* a lista de quem trabalha (op-verao-quem-trabalha.js), na do extra: a dica do horário travado de quem está em mais de
         um posto; na do extra e na do Oficial de Praia, a do turno que cruza com as outras linhas dele */
      variosPostos: 'Em mais de um posto neste dia. O horário muda pelo Mudar o horário e onde fica dele.',
      jaNoHorario: 'Já no dia neste horário.',
      /* a lista de quem trabalha (op-verao-quem-trabalha.js): o quadradinho de cada pessoa, que põe e tira (o nome para o
         leitor de tela e a dica), e o nome, que abre embaixo o Mudar o horário e onde fica (no extra e no Oficial de Praia, o
         horário); quem não está no dia só entra com a escolha */
      noDia: function (nome) { return nome + ' no dia'; },
      porNoDia: 'Pôr no dia',
      tirarDoDia: 'Tirar do dia',
      ondeFicaDe: function (nome) { return 'Mudar o horário e onde fica de ' + nome; },
      escolherOndeFicaDe: function (nome) { return 'Escolher o horário e onde fica de ' + nome; },
      semNinguem: 'Ninguém para escolher neste dia.',
      carregando: 'Carregando…',
      falhaLista: 'Não foi possível carregar a lista. Feche e tente de novo.',
      /* o turno extra do guarda-vidas civil: na dica do nome na célula (op-verao-celula.js) e, na aba Guarda-vidas
         (op-verao-militares.js), quantos ele fez no mês, embaixo do nome */
      extraDica: 'Turno extra',
      civilSubExtras: function (n) { return 'Guarda-vidas civil, ' + n + (n === 1 ? ' extra' : ' extras') + ' no mês'; },
      /* o Mudar o horário e onde fica (op-verao-onde-fica.js): o nome do horário do dia sem turno igual (também com mais de
         um horário; o Sem função do fim é o RosterWork.mensagens.escala.semFuncaoRotulo; o amarelo de dois postos ao mesmo
         tempo, o emVariosPostos) */
      personalizado: 'Personalizado',
      /* o rodapé (op-verao-rascunho.js) */
      descartar: function (n) { return n === 1 ? 'Descartar a alteração não salva?' : 'Descartar as ' + n + ' alterações não salvas?'; },
      /* a aba Guarda-vidas (op-verao-militares.js): os dois blocos de cada companhia */
      blocoMilitares: 'Militares',
      blocoCivis: 'Guarda-vidas civis',
      semMilitarMes: 'Nenhum militar na Operação Verão neste mês.',
      semCivil: 'Nenhum guarda-vidas civil cadastrado.',
      civilSub: 'Guarda-vidas civil',
      editarCivil: function (nome) { return 'Editar ' + nome; },
      oficialDica: 'Oficial de Praia',
      /* a função de cada um no dia (a conta do banco, _op_verao_funcoes; op-verao-funcoes.js › funcaoDe): o nome dela e, de
         quem muda de função no meio do dia, cada uma com o horário */
      funcoes: { coordenador: 'Coordenador de Setor', condutor: 'Condutor de Embarcação', guarda_vidas: 'Guarda-vidas' },
      funcaoNoHorario: function (nome, inicio, fim) { return nome + ', ' + inicio + ' às ' + fim; },
      /* o horário sem condutor no Condutor de Embarcação do painel do dia (escalas-painel-op-verao.js), em vermelho; o
         condutor de outra graduação que a pedida nos Ajustes, na dica do nome dele e na do nome da função (op-verao-funcoes.js) */
      semCondutor: 'Sem condutor de embarcação',
      condutorOutroGrau: 'Condutor de Embarcação de outra graduação que a pedida nos Ajustes.',
      /* o Condutor de Embarcação do Mudar o horário e onde fica (op-verao-onde-fica.js): o motivo em vermelho de quem não pode ser
         fixado e a dica do turno fora do dia dele */
      naoHabilitado: 'Não está marcado na ficha como condutor de embarcação.',
      foraDoDia: 'Fora do horário dele no dia.',
      /* o cadastro do guarda-vidas civil aberto pela Op. Verão (geral-guarda-vidas-civil.js): a página do resumo e o
         texto embaixo do título */
      civil: {
        pagina: 'Op. Verão',
        subtitulo: function (companhia) { return 'Op. Verão · ' + companhia; }
      }
    },

    /* o cadastro do guarda-vidas civil no painel direito (geral-guarda-vidas-civil.js), o mesmo na Op. Verão e na
       página Usuários */
    guardaVidasCivil: {
      tituloNovo: 'Novo guarda-vidas civil',
      tituloMudar: 'Guarda-vidas civil',
      removerConfirmar: function (nome) {
        return 'Remover ' + nome + ' do cadastro? Os dias em que ele já trabalhou continuam na escala.';
      }
    },

    /* a página Totais (totais*.js; só administrador): os números de cada militar no mês ou no ano */
    totais: {
      falhaCarregar: 'Não foi possível carregar os totais.',
      falhaDias: 'Não foi possível carregar o dia a dia.',
      /* as contas do Mostrar: o título e, embaixo, a unidade (no título do Total, no cartão das
         Trocas do painel e na impressão) */
      colunas: {
        servicos: { titulo: 'Serviços', sub: 'dias' },
        horas: { titulo: 'Horas de serviço', sub: 'horas' },
        extra: { titulo: 'Extra', sub: 'horas' },
        atendida: { titulo: 'Extra atendida', sub: '% do pedido' },
        op_verao: { titulo: 'Op. Verão', sub: 'horas' },
        trabalhadas: { titulo: 'Horas trabalhadas', sub: 'horas' },
        sobreaviso: { titulo: 'Sobreaviso', sub: 'vezes' },
        trocas: { titulo: 'Trocas', sub: 'cobriu · passou' },
        folga: { titulo: 'Folga', sub: 'horas' },
        afastado: { titulo: 'Afastado', sub: 'dias' }
      },
      /* a coluna Total: a soma dos meses; na Extra atendida, a porcentagem do ano */
      total: 'Total',
      subTotalAtendida: '% do ano',
      /* a dica do título da coluna (o clique ordena) */
      ordenar: function (titulo) { return 'Ordenar por ' + titulo + ', quem tem mais primeiro'; },
      ordenarMenos: function (titulo) { return 'Ordenar por ' + titulo + ', quem tem menos primeiro'; },
      /* a Extra atendida que não tem porcentagem */
      atendida: { nao_pediu: 'Não pediu', nao_quis: 'Não quis', sem_termo: 'Sem termo', nao_cabia: 'Não cabia' },
      /* no cartão do painel, embaixo da porcentagem: "8 de 10 cotas" e, quando cabia menos que o pedido, "cabiam 8" */
      cotas: function (recebeu, pediu, cabiam) {
        return recebeu + ' de ' + pediu + ' cotas' + (cabiam != null && cabiam < pediu ? ', cabiam ' + cabiam : '');
      },
      horas: function (texto) { return texto + ' h'; },
      /* o painel do militar: os cartões do mês e o dia a dia */
      servicos: function (n) { return n === 1 ? '1 serviço' : n + ' serviços'; },
      extras: function (n) { return n === 1 ? '1 extra' : n + ' extras'; },
      dias: function (n) { return n === 1 ? '1 dia' : n + ' dias'; },
      vezes: function (n) { return n === 1 ? '1 vez' : n + ' vezes'; },
      recebeu: function (texto) { return 'recebeu ' + texto; },
      tipos: {
        servico: 'Serviço', a_mais: 'Serviço a mais', cobriu: 'Serviço por troca', passou: 'Passou o serviço',
        extra: 'Extra', folga: 'Folga', op_verao: 'Op. Verão', sobreaviso: 'Sobreaviso', afastado: 'Afastado'
      },
      noLugarDe: function (nome) { return 'no lugar de ' + nome; },
      para: function (nome) { return 'para ' + nome; },
      horario: function (inicio, fim) { return inicio + ' às ' + fim; },
      afastamento: function (nome, inicio, fim) { return nome + ', ' + inicio + ' a ' + fim; },
      junto: function (a, b) { return a + ' · ' + b; },
      semDias: 'Nada neste mês.',
      /* o Imprimir (totais-impressao.js e -impressao-pdf.js): o título do painel, o título da folha, o começo do nome do
         arquivo e a frase sem ninguém para imprimir (o nome da conta, na nota, no alto da folha e no arquivo, é o das
         colunas) */
      impressao: {
        imprimir: 'Imprimir totais',
        titulo: 'Totais',
        arquivo: 'Totais',
        vazio: 'Nenhum militar para imprimir com os filtros da tela.'
      },
      /* as duas linhas do fim de cada unidade, na folha (na tela, escritas no totais.html) */
      somas: { total: 'Total da unidade', media: 'Média por militar' }
    },

    ajustes: {
      /* abas Horário de expediente e Feriados: o expediente dos administrativos */
      expediente: {
        motivos: { feriado: 'Feriado', recesso: 'Recesso', outro: 'Outro' },
        nacional: 'NACIONAL',
        horas: function (das, ate) { return das + ' às ' + ate; },
        /* o Horário: o nome do dia nas frases (domingo primeiro) e os erros da linha */
        dias: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'],
        horarioPreencha: function (dia) { return 'Preencha o início e o fim do expediente de ' + dia + '.'; },
        horarioFimAntes: function (dia) { return 'O fim do expediente de ' + dia + ' tem que ser depois do início.'; },
        agora: function (texto) { return 'Agora: ' + texto + '.'; },
        diaLongo: function (d) {
          var s = d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).replace('-feira', '');
          return s.charAt(0).toUpperCase() + s.slice(1);
        },
        travadoDia: function (origem) { return 'Este dia foi marcado por um administrador de nível acima do seu (' + origem + '). Só ele muda este dia.'; },
        /* os Feriados: o dia de parte do dia no calendário ("Recesso, 12h às 18h") e os erros do painel do dia */
        parteDia: function (nome, horas) { return nome + ', ' + horas; },
        nomeFeriado: 'Escreva o nome do feriado.',
        nomeOutro: 'Escreva o nome.',
        parteFimAntes: 'O fim tem que ser depois do início.',
        parteEncostada: 'A parte do dia tem que começar no início ou terminar no fim do expediente.',
        removerDia: function (nome, dia, unidades) {
          return 'Remover "' + nome + '" do dia ' + dia + '? A mudança vale para ' + juntarComE(unidades) + '.';
        }
      },
      /* aba Estágios (ajustes-estagios*.js): a lista, os títulos e as respostas dos cartões e o Salvar */
      estagios: {
        pagina: 'Ajustes',
        contagem: function (n) { return n === 1 ? '1 estágio' : n + ' estágios'; },
        estagioNovo: 'Estágio novo',
        tituloNome: 'Nome do estágio',
        tituloPeriodo: 'Período',
        tituloQuem: 'Quem participa',
        tituloComum: 'Escala comum',
        tituloEscala: 'Escala dos estagiários',
        tituloFuncoes: 'Funções e postos',
        tituloMaximo: 'Máximo do posto',
        tituloFora: 'Se o posto sair da escala',
        tituloSobra: 'Quando não couber nos postos',
        tituloAcumulos: 'Acúmulo de função',
        rotuloQuantos: 'Quantos',
        rotuloAcumula: 'Acumula',
        rotuloQuemEsta: 'Quem está em',
        periodoDesde: function (inicio) { return 'Desde ' + inicio + ', sem data de fim'; },
        periodoDe: function (inicio, fim) { return 'De ' + inicio + ' a ' + fim; },
        naCompanhia: function (n) { return n === 1 ? '1 militar da companhia nessas graduações hoje.' : n + ' militares da companhia nessas graduações hoje.'; },
        escolhidos: function (n) { return n === 1 ? '1 militar escolhido.' : n + ' militares escolhidos.'; },
        militarNinguem: 'Nenhum militar com esse nome.',
        militarInativo: 'Militar inativo',
        semUnidade: 'Sem unidade',
        modos: { junto: 'junto', no_lugar: 'no lugar' },
        funcaoLinha: function (funcao, modo, n) { return funcao + ' · ' + modo + ' · até ' + n; },
        /* o bloco da companhia: a frase ao lado do nome */
        vale: function (n) { return n === 1 ? 'Vale no pelotão' : 'Vale nos ' + n + ' pelotões'; },
        comum: { so_estagio: 'Fazem só o estágio', tambem: 'Também participam da escala comum' },
        escala: { administrador: 'Inseridos pelo administrador, dia a dia' },
        semPostos: 'Sem postos definidos. O administrador escolhe o posto ao adicionar.',
        maximo: { contam: 'Os que vão junto contam no máximo do posto', naoContam: 'Os que vão junto não contam no máximo do posto' },
        fora: { sem_funcao: 'Ficam sem função', outra_viatura: 'Vão para outro posto do estágio, se couber' },
        sobraVaoPara: function (funcao) { return 'Vão para ' + funcao; },
        acumuloLinha: function (acumula, quem) { return 'Acumula ' + acumula + ': quem está em ' + quem; },
        nenhumAcumulo: 'Nenhum acúmulo.',
        /* o Salvar de um estágio que já começou: o modal de data */
        salvarTitulo: 'Salvar os estágios',
        botaoSalvar: 'Salvar',
        nadaMudou: 'Não há alterações para salvar.'
      },
      /* aba Sobreaviso (ajustes-sobreaviso.js): o Salvar das quatro respostas, com o modal de data */
      sobreaviso: {
        pagina: 'Ajustes',
        salvarTitulo: 'Salvar o sobreaviso',
        botaoSalvar: 'Salvar'
      },
      /* aba Op. Verão (ajustes-op-verao.js): o Não com lançamentos e o Salvar */
      opVerao: {
        pagina: 'Ajustes',
        desligar: 'Com o Não, a página Op. Verão fica vazia. Os lançamentos ficam guardados e voltam se marcar Sim de novo.',
        botaoDesligar: 'Marcar Não',
        /* quem é o Condutor de Embarcação: a resposta do cartão fechado (o sentido e o aviso são os da Distribuição) */
        condutorCriterios: [
          'O praça mais antigo entre os guarda-vidas',
          'O praça mais moderno entre os guarda-vidas',
          'Um {grau} ou o mais próximo {sentido}',
          'Somente {grau} ou fica vazia'
        ]
      },
      /* aba Extrajornada (ajustes-extrajornada.js): o pelotão nas listas e os pesos da balança */
      extrajornada: {
        pagina: 'Ajustes',
        pelotao: function (nome, cidade) { return cidade ? nome + ', ' + cidade : nome; },
        sai: function (nome, cidade) { return 'Do ' + (cidade ? nome + ', ' + cidade : nome); },
        pesos: { pouco: 'Pouco', normal: 'Normal', muito: 'Muito' },
        subir: function (nome) { return 'Subir ' + nome; },
        descer: function (nome) { return 'Descer ' + nome; }
      },
      /* aba Pontuação (ajustes-pontuacao.js): o Salvar (o modal de data) e a prévia dos 14 dias */
      pontuacao: {
        pagina: 'Ajustes',
        salvarTitulo: 'Salvar a pontuação',
        salvarMensagem: 'A escala de todas as unidades muda.',
        botaoSalvar: 'Salvar',
        unidade: function (nome, dias) { return nome + ', ' + dias + (dias === 1 ? ' dia' : ' dias'); },
        semMudanca: function (nomes) { return nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] : nomes[0]; },
        nadaMuda: 'Nada muda.',
        /* "21/11, 3ºSgt. Meireles: Efetivo no ABTR-14462, das 20h às 08h. Antes: Efetivo na AA-0020, das 20h às 08h." */
        mudanca: function (data, quem, depois, antes) {
          return data + ', ' + quem + ': ' + (depois || 'fora da escala') + '. Antes: ' + (antes || 'fora da escala') + '.';
        },
        lugar: function (funcao, posto, horas) { return funcao + (posto ? ' (' + posto + ')' : '') + (horas ? ', ' + horas : ''); },
        /* a hora como na escala: 20h, 20h30 */
        horas: function (ini, fim) {
          function h(t) { var p = String(t || '').split(':'); return (p[0] || '') + 'h' + (p[1] && p[1] !== '00' ? p[1] : ''); }
          return ini === fim ? 'o dia todo' : 'das ' + h(ini) + ' às ' + h(fim);
        }
      }
    },

    /* extrajornada (extrajornada*.js): a Minha extra, o painel do pedido e o Organizar o mês */
    extrajornada: {
      /* os Relatórios do Organizar o mês (extrajornada-relatorio.js): as etapas do mês e a prévia do relatório de ajustes */
      relatorios: {
        solicitacoes: function (ini, fim, vol, nao, sem) {
          return ini + ' a ' + fim + '. ' + vol + (vol === 1 ? ' voluntário, ' : ' voluntários, ') + nao + (nao === 1 ? ' não voluntário, ' : ' não voluntários, ') + sem + ' sem resposta.';
        },
        termos: function (rec, pend, recebidas, repartidas) {
          return rec + (rec === 1 ? ' termo recebido e ' : ' termos recebidos e ') + pend + (pend === 1 ? ' pendente. ' : ' pendentes. ') + recebidas + ' cotas recebidas, ' + repartidas + ' repartidas.';
        },
        encerrado: function (em, por, automatico, ate, iniciado) {
          return (automatico ? 'Encerrada pelo sistema, na virada do mês, em ' + em + '.' : 'Encerrada em ' + em + (por ? ', pelo ' + por : '') + '.')
            + (iniciado ? '' : ' Até ' + ate + ' dá para reabrir; ao encerrar de novo, o relatório inicial é refeito.');
        },
        naoEncerrado: 'Ainda não encerrada. Sem encerrar, ela encerra sozinha na virada do mês, com todas as cotas nas datas.',
        ajustesQtd: function (n) { return n + ' até agora'; },
        relatorioDisponivel: function (dia) { return 'Fica disponível a partir de ' + dia + ' e não sai mais daqui. Até lá, a prévia ao lado mostra como está.'; },
        relatorioPronto: function (dia) { return 'Disponível desde ' + dia + ' e não sai mais daqui.'; },
        comparado: function (dia) { return 'comparado com o encerramento de ' + dia; },
        semEncerramento: 'A comparação começa quando a distribuição for encerrada.',
        semAjustes: 'Nenhuma extra mudou desde o encerramento.',
        retirada: 'retirada',
        nova: 'extra nova',
        mudouVezes: function (n) { return 'mudou ' + n + ' vezes'; },
        cotasIguais: 'Nenhuma. As cotas de cada militar continuam as do encerramento.',
        cotasMudaram: function (quem, de, para) { return quem + ': de ' + de + ' para ' + para + ' cotas.'; }
      },
      /* Relatórios › Imprimir: o painel Imprimir relatório (extrajornada-imprimir.js) */
      imprimir: {
        titulo: 'Imprimir relatório',
        /* o Imprimir da grade (extrajornada-imprimir-grade.js): o título do alto da folha, o começo do nome do arquivo e as
           opções do Exibir que entram na nota do painel */
        grade: { titulo: 'Escala de extrajornada', arquivo: 'Extrajornada', escalaCompleta: 'Escala completa', faltaDeGente: 'Falta de gente' },
        indisponivel: {
          pedidos: 'Libera quando os pedidos fecharem.',
          termos: 'Libera quando as cotas forem repartidas.',
          inicial: 'Libera depois do encerramento.',
          final: 'Libera no dia 1º do mês seguinte ao da extra.'
        },
        /* a nota do alto do painel ("Será impresso:"): "Relatório inicial de outubro de 2026, todos os pelotões,
           separados por pelotão." */
        resumo: {
          frase: function (relatorio, mes, unidade, modo) { return relatorio + ' de ' + mes + ', ' + unidade + (modo ? ', ' + modo : '') + '.'; },
          relatorios: { pedidos: 'Relatório de pedidos', termos: 'Relatório de termos e cotas', inicial: 'Relatório inicial', final: 'Relatório final' },
          todos: 'todos os pelotões',
          modos: { separar: 'separados por pelotão', unica: 'em lista única' }
        },
        /* a lista dos voluntários na folha seguinte ao calendário (Distribuição e Ajustes; extrajornada-imprimir-grade.js):
           o que entra na nota do painel, o título, os grupos e o vazio de cada um */
        lista: {
          resumo: 'a lista dos voluntários', titulo: 'Lista dos voluntários',
          grupos: { faltam: 'FALTAM', completos: 'COMPLETOS' },
          vazio: { faltam: 'Ninguém com cota faltando.', completos: 'Ninguém completou as cotas.' }
        },
        /* a cópia da tela da Minha extra, dos Pedidos e das Cotas (extrajornada-imprimir-tela.js e extrajornada-tela-pdf.js):
           o título do painel, a nota do alto ("Cópia da tela dos Pedidos de dezembro de 2026, lista Voluntários, todos os
           pelotões, em lista única.") e as folhas */
        tela: {
          titulos: { minha: 'Imprimir a minha extra', pedidos: 'Imprimir pedidos', cotas: 'Imprimir cotas' },
          resumo: function (tela, mes, detalhe) { return 'Cópia da tela ' + tela + ' de ' + mes + (detalhe ? ', ' + detalhe : '') + '.'; },
          telas: { minha: 'da Minha extra', pedidos: 'dos Pedidos', cotas: 'das Cotas' },
          listas: { vol: 'Voluntários', nao: 'Não querem', sem: 'Sem resposta' },
          daLista: function (lista, modo) { return 'lista ' + lista + ', todos os pelotões, ' + modo; },
          todos: 'todos os pelotões',
          folhas: { minha: 'MINHA EXTRA', pedidos: 'PEDIDOS DA EXTRAJORNADA', cotas: 'COTAS DA EXTRAJORNADA' },
          arquivos: { minha: 'extrajornada-minha-extra', pedidos: 'extrajornada-pedidos-tela', cotas: 'extrajornada-cotas-tela' },
          secoes: { vol: 'VOLUNTÁRIOS', nao: 'NÃO QUEREM', sem: 'SEM RESPOSTA', cotas: 'COTAS POR PELOTÃO', pedido: 'PEDIDO',
            reparticao: 'REPARTIÇÃO DAS COTAS', dias: 'OS SEUS DIAS' },
          colunas: { quer: 'Quer', naoQuer: 'Não quer', naoPode: 'Não pode', fila: 'Fila', pediu: 'Pediu', atendido: 'Atendido em 12 meses',
            sugestao: 'Sugestão', recebe: 'Recebe', naEscala: 'Na escala', data: 'Data', dia: 'Dia', horario: 'Horário' },
          campos: { responderam: 'Responderam', entregues: 'Entregues', sobram: 'Sobram', naEscala: 'Na escala', enviadoEm: 'Enviado em',
            cotasPedidas: 'Cotas pedidas', diasQuer: 'Dias que quer', diasNaoQuer: 'Dias que não quer', termo: 'Termo', recebeu: 'Recebeu',
            militar: 'Militar' },
          cotasDa: function (cia) { return 'Cotas da ' + cia; },
          responderam: function (n, total) { return n + ' de ' + total; },
          naoPode: function (periodo, motivo) { return periodo + ' (' + motivo.toLowerCase() + ')'; },
          do24h: ' (24 h)',
          primeiraVez: 'Primeira vez',
          noPelotao: function (recebeu, entregues, sobram) { return 'Recebeu ' + recebeu + '    Entregues ' + entregues + '    Sobram ' + sobram; },
          militar: function (grad, nome, unidade) { return grad + ' ' + nome + ', ' + unidade; },
          peloSistema: 'Pelo sistema',
          cotasPedidas: function (n, so24) { return n + (n === 1 ? ' cota' : ' cotas') + ' (' + (n * 6) + ' horas)' + (so24 ? ', só 24 h' : ''); },
          nenhum: 'Nenhum',
          termo: function (recebido, em) { return !recebido ? 'Pendente' : (em ? 'Recebido em ' + em : 'Recebido'); },
          recebeu: function (n, pediu) { return n + ' de ' + pediu + (pediu === 1 ? ' cota' : ' cotas') + ' (' + (n * 6) + ' horas)'; },
          semPedido: 'Nenhum pedido feito.',
          naoQuer: 'Não quer tirar extra neste mês.',
          semCotas: 'Sem cotas neste mês.',
          semExtra: 'Nenhuma extra neste mês.',
          diasDepois: 'Os dias de extra aparecem aqui depois da distribuição.',
          semana: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'],
          totalExtras: function (n) { return 'Total: ' + n + (n === 1 ? ' extra' : ' extras'); },
          ajudaTela: 'Na ordem da tela. A última linha de cada tabela é o total.',
          ajudaFila: 'Na ordem da fila, como na tela.',
          obs: {
            dias: 'Quer e Não quer: os dias do mês que o militar marcou no pedido.',
            naoPode: 'Não pode: férias, licença, dispensa ou litoral que já estão no sistema.',
            atendido: 'Atendido em 12 meses: as cotas recebidas das pedidas nos últimos 12 meses.',
            copia: 'Cópia da tela: sai como estava na tela na hora de imprimir, inclusive o que ainda não foi salvo.'
          }
        }
      },
      /* os quatro PDFs dos relatórios (extrajornada-relatorios-pdf.js), no padrão do registro RW das trocas */
      relatoriosPdf: {
        titulos: {
          pedidos: 'RELATÓRIO DE PEDIDOS DA EXTRAJORNADA', termos: 'RELATÓRIO DE TERMOS E COTAS DA EXTRAJORNADA',
          inicial: 'RELATÓRIO INICIAL DA EXTRAJORNADA', final: 'RELATÓRIO FINAL DA EXTRAJORNADA'
        },
        arquivos: { pedidos: 'extrajornada-pedidos', termos: 'extrajornada-termos-e-cotas', inicial: 'extrajornada-relatorio-inicial', final: 'extrajornada-relatorio-final' },
        arquivo: function (prefixo, mes, ano, unidade) { return prefixo + '-' + mes + '-' + ano + (unidade ? '-' + unidade : '') + '.pdf'; },
        rotuloMes: 'Mês', rotuloUnidade: 'Unidade', rotuloGerado: 'Gerado em', todos: 'Todos os pelotões',
        gerado: function (data, hora) { return data + ', ' + hora; },
        secoes: {
          resumo: 'RESUMO', pedidos: 'PEDIDOS', termos: 'TERMOS E COTAS', distribuidas: 'EXTRAS DISTRIBUÍDAS',
          comoFicou: 'COMO FICOU NO FIM DO MÊS', mudou: 'O QUE MUDOU DESDE O LANÇAMENTO'
        },
        ajudaOrdem: 'Em ordem de antiguidade. A última linha de cada tabela é o total.',
        ajudaMudou: 'Só quem mudou. Quem não aparece manteve as datas do encerramento.',
        colunas: {
          militar: 'Militar', cpf: 'CPF', pelotao: 'Pelotão', pedidoEm: 'Pedido em', peloSistema: 'Pelo sistema', cotasPedidas: 'Cotas pedidas', termo: 'Termo',
          pediu: 'Pediu', recebeu: 'Recebeu', data: 'Data', horario: 'Horário', cotas: 'Cotas', era: 'Era', ficou: 'Ficou',
          ajustadoPor: 'Ajustado por'
        },
        campos: {
          periodo: 'Período dos pedidos', voluntarios: 'Voluntários', cotasPedidas: 'Cotas pedidas', naoQuerem: 'Não querem extra',
          naoResponderam: 'Não responderam', recebidas: 'Cotas recebidas pela companhia', repartidas: 'Cotas repartidas',
          comTermo: 'Com termo', semTermo: 'Sem termo', encerradoEm: 'Encerrada em', encerradoPor: 'Encerrada por',
          comExtra: 'Voluntários com extra', distribuidas: 'Cotas distribuídas', noEncerramento: 'Cotas no encerramento',
          noFim: 'Cotas no fim do mês', ajustadas: 'Extras ajustadas'
        },
        periodo: function (abre, fecha) { return 'De ' + abre + ' a ' + fecha; },
        cotas: function (n) { return n + (n === 1 ? ' cota' : ' cotas') + ' (' + (n * 6) + ' horas)'; },
        militares: function (n) { return n + (n === 1 ? ' militar' : ' militares'); },
        voluntarios: function (n) { return n + (n === 1 ? ' voluntário' : ' voluntários'); },
        total: function (n) { return 'Total: ' + n + (n === 1 ? ' voluntário' : ' voluntários'); },
        totalAjustadas: function (n) { return 'Total: ' + n + (n === 1 ? ' extra ajustada' : ' extras ajustadas'); },
        horario: function (ini, fim) { return ini + ' às ' + fim; },
        /* o horário com o pelotão (ou os pelotões, a lista: "20h às 08h (1ºPEL e 2ºPEL)") */
        outraUnidade: function (horario, unidades) { return horario + ' (' + juntarComE([].concat(unidades)) + ')'; },
        sim: 'Sim', nao: 'Não', extraNova: 'Extra nova', retirada: 'Retirada',
        obs: {
          cota: 'Cada cota vale 6 horas de serviço.',
          reproduz: 'Este relatório reproduz os dados gravados no sistema e não substitui os documentos oficiais.',
          semTermo: 'Sem o termo entregue, o militar não recebe cota.',
          inicial: 'O relatório inicial é a distribuição como foi encerrada. As mudanças depois do encerramento ficam no relatório final.'
        }
      },
      titulo: function (mes, quem) { return quem + ' · ' + mes; },
      prazoAberto: function (n) { return n === 0 ? 'Último dia para pedir' : 'Faltam ' + n + (n === 1 ? ' dia' : ' dias') + ' para pedir'; },
      prazoAntes: function (abre) { return 'Abre em ' + abre; },
      prazoFechado: function (fecha) { return 'Fechou em ' + fecha; },
      semPedido: function (fecha) { return 'Aberto até ' + fecha + ', às 23h59. Diga se quer tirar extra, quantas cotas e os dias.'; },
      naoAbriu: function (abre) { return 'O pedido abre em ' + abre + '.'; },
      naoPediu: 'Nenhum pedido feito.',
      soPraca: 'A extra é só para praças.',
      /* quem: o militar do pedido feito em nome dele (sem ele, "Você") */
      semDiaLivre: function (mes) { return 'Você não tem dia livre para extra em ' + mes + ', por isso não pode fazer o pedido.'; },
      verCalendario: 'Ver o calendário',
      /* o pedido lançado pelo sistema (a carga da planilha) e o termo marcado pelo sistema ficam sem data; no lançado pelo
         sistema, os dias que quer só quando há algum */
      pediu: function (p) {
        return (p.pelo_sistema ? 'Pedido lançado pelo sistema: ' : 'Pedido enviado em ' + p.enviado_em + ': ')
          + p.cotas + (p.cotas === 1 ? ' cota' : ' cotas') + (p.so_24h ? ', só 24 h' : '')
          + (p.quer.length || !p.pelo_sistema ? ', ' + p.quer.length + (p.quer.length === 1 ? ' dia que quer' : ' dias que quer') : '')
          + (p.nao_posso.length ? ', ' + p.nao_posso.length + (p.nao_posso.length === 1 ? ' que não quer' : ' que não quer') : '')
          + '. Termo ' + (p.termo ? (p.termo_pelo_sistema ? 'recebido' : 'recebido em ' + p.termo_em) : 'pendente') + '.';
      },
      naoQuer: function (em) { return 'Respondeu que não quer extra (' + em + ').'; },
      naoQuerSistema: 'Pedido lançado pelo sistema: não quer extra.',
      /* o mês antes da escala no sistema: só quantas cotas pediu */
      pediuCotas: function (n) { return 'Pediu ' + n + (n === 1 ? ' cota.' : ' cotas.'); },
      fazer: 'Fazer o pedido',
      mudar: 'Mudar o pedido',
      ver: 'Ver o pedido',
      fechadoEm: function (fecha) { return 'Fechado em ' + fecha; },
      cotasDepois: function (fecha) { return 'Depois de ' + fecha + ' o administrador reparte as cotas. Quem foi menos atendido recebe primeiro.'; },
      concedidas: function (n) { return 'Recebeu ' + n + (n === 1 ? ' cota.' : ' cotas.'); },
      tituloPainel: function (mes) { return 'Pedido de extra de ' + mes; },
      prazoPainel: function (fecha) { return 'Aberto até ' + fecha + ', às 23h59'; },
      perguntaVol: function (mes) { return 'Quer tirar extra em ' + mes + '?'; },
      contaQuer: function (n) { return 'Quero: ' + n + (n === 1 ? ' dia' : ' dias'); },
      ajudaDias: function (min) { return 'Marque pelo menos ' + min + (min === 1 ? ' dia que você quer' : ' dias que você quer'); },
      contaNao: function (n) { return 'Não quero: ' + n + (n === 1 ? ' dia' : ' dias'); },
      quero: 'Quero',
      naoQuero: 'Não quero',
      motivos: { servico: 'Serviço', troca: 'Troca', folga: 'Folga', ferias: 'Férias', licenca: 'Licença', dispensa: 'Dispensa',
        litoral: 'Litoral', op_verao: 'Op. Verão' },
      expediente: 'Expediente',
      folga: 'Folga',
      desde: function (h) { return 'desde ' + h; },
      falta: function (n) { return (n === 1 ? 'falta ' : 'faltam ') + n; },
      querem: function (n) { return n + (n === 1 ? ' quer' : ' querem'); },
      termoPendente: 'Termo pendente. Mande o termo pelo eProtocolo. Sem o termo recebido, você não entra na repartição das cotas.',
      /* sem a data (o termo marcado pelo sistema), só que foi recebido */
      termoRecebido: function (em) { return em ? 'Termo recebido em ' + em + '.' : 'Termo recebido.'; },
      semDias: 'Os dias de extra aparecem aqui depois da distribuição.',
      aindaNaoLancado: 'Ainda não lançado na escala.',
      /* Organizar o mês, Calendário e a grade do passo 3 */
      org: {
        semDiaLivre: 'Sem dia livre',
        p1: function (abre, fecha, resp, total, vol, nao, sem) {
          return abre + ' a ' + fecha + ' · ' + resp + ' de ' + total + ' responderam · ' + vol + (vol === 1 ? ' voluntário' : ' voluntários') +
            ' · ' + nao + (nao === 1 ? ' não quer' : ' não querem') + ' · ' + sem + ' sem resposta';
        },
        /* o mês antes da escala no sistema (antes de outubro de 2026): o resumo dos Pedidos e o aviso da Distribuição, dos
           Ajustes e dos Relatórios */
        p1Antes: function (vol) { return vol + (vol === 1 ? ' voluntário' : ' voluntários'); },
        antesDaEscala: 'Mês antes da escala no sistema.',
        p2: function (rec, rep) { return rec + ' recebidas · ' + rep + ' repartidas'; },
        p2Depois: 'Depois do pedido',
        p3: function (g, c) { return g + ' de ' + c + ' cotas colocadas'; },
        p4Nao: 'Ainda não encerrada',
        p5: function (n) { return n + (n === 1 ? ' ajuste' : ' ajustes'); },
        cotas: function (n, so24) { return n + (so24 ? ' (24 h)' : ''); },
        dias: function (n) { return n ? n + (n === 1 ? ' dia' : ' dias') : 'nenhum'; },
        /* os dias do mês de uma lista de datas: "3, 15, 21"; sem datas, em branco */
        diasDoMes: function (datas) { return datas.map(function (d) { return +d.slice(8, 10); }).join(', '); },
        /* um período do mês: "27 a 30", ou só "2" quando é um dia */
        periodoDoMes: function (inicio, fim) { return inicio === fim ? String(inicio) : inicio + ' a ' + fim; },
        /* o rodapé do passo Pedidos: "Prazo, mínimo e 2 termos mudados, não salvos" */
        pedidosMudados: function (prazo, minimo, termos) {
          var partes = [];
          if (prazo) partes.push('prazo');
          if (minimo) partes.push('mínimo');
          if (termos) partes.push(termos + (termos === 1 ? ' termo' : ' termos'));
          var texto = partes.length > 1 ? partes.slice(0, -1).join(', ') + ' e ' + partes[partes.length - 1] : partes[0];
          var um = (prazo ? 1 : 0) + (minimo ? 1 : 0) + termos === 1;
          return texto.charAt(0).toUpperCase() + texto.slice(1) + (um ? ' mudado, não salvo' : ' mudados, não salvos');
        },
        /* o mínimo de dias Quero e as exceções */
        efetivoAdministrativo: 'Todo o efetivo administrativo',
        tituloGrupo: 'Grupo',
        tituloMilitares: 'Militares',
        ninguemEncontrado: 'Ninguém encontrado.',
        escolhaDias: 'Dias',
        excecoesResumo: function (prontas, metade) {
          var texto = prontas ? prontas + (prontas === 1 ? ' exceção' : ' exceções') : (metade ? '' : 'Nenhuma');
          return texto + (metade ? (texto ? ', ' : '') + metade + ' sem preencher' : '');
        },
        fila: function (n) { return n + 'º'; },
        porcento: function (n) { return n + '%'; },
        /* a dica da Sugestão quando ela para no que cabe nos dias livres dele */
        sugCabe: function (n) { return n ? 'Só cabem ' + n + (n === 1 ? ' cota' : ' cotas') + ' nos dias livres dele no mês.' : 'Sem dia livre no mês.'; },
        naoSalvo: 'Mudanças não salvas',
        c1ok: function (f) { return 'Pedidos fechados em ' + f; },
        c1aberto: function (f) { return 'O pedido ainda está aberto até ' + f; },
        c1texto: function (v, t) { return v + (v === 1 ? ' voluntário, ' : ' voluntários, ') + t + ' com o termo recebido.'; },
        c2: function (c, r) { return c + ' cotas repartidas de ' + r + ' recebidas'; },
        c3: function (g, c) { return g + ' de ' + c + ' cotas colocadas'; },
        c4: function (n) { return n + (n === 1 ? ' dia ainda com falta de gente' : ' dias ainda com falta de gente'); },
        c4ok: 'Nenhum dia com falta de gente',
        lancadoTitulo: function (em, por) { return 'Lançado em ' + em + (por ? ', por ' + por : ''); },
        aoLancar: 'Ao lançar',
        /* Distribuição › Lançar na escala (o título do painel) */
        lancarTitulo: 'Lançar na escala',
        /* Relatórios: o título da prévia do que mudou desde o lançamento */
        relPrevia: 'Prévia do relatório final',
        relFinal: 'Relatório final',
        /* Pedidos › Fechar os pedidos agora */
        confirmarFechar: 'Fechar os pedidos agora? Ninguém mais consegue fazer ou mudar o pedido.',
        fecharPedidos: 'Fechar os pedidos',
        fechadosEm: function (data, por) { return 'Pedidos fechados em ' + data + (por ? ' por ' + por : '') + '.'; },
        /* Distribuição › Encerrar a distribuição e Reabrir a distribuição, e a nota da Distribuição encerrada */
        confirmarEncerrar: function (mes) { return 'Encerrar a distribuição de ' + mes + '? Ela vira o relatório inicial, e as mudanças passam a ser feitas em Ajustes.'; },
        encerrar: 'Encerrar',
        confirmarReabrir: 'Reabrir a distribuição? A escala continua como está. Ao encerrar de novo, a distribuição desse momento vira o relatório inicial, e os ajustes feitos até aqui passam a fazer parte dele.',
        reabrir: 'Reabrir',
        distEncerrada: function (em, por, automatico) {
          return (automatico ? 'Distribuição encerrada pelo sistema, na virada do mês, em ' + em + '.' : 'Distribuição encerrada em ' + em + (por ? ' por ' + por : '') + '.')
            + ' As mudanças agora são feitas em Ajustes.';
        },
        /* a nota amarela da Distribuição: as cotas que ainda não estão nas datas, até 3 dias antes de o mês começar */
        faltamCotas: function (n) { return 'Faltam ' + n + (n === 1 ? ' cota' : ' cotas') + ' para colocar nas datas.'; },
        daParaLancar: 'Dá para lançar na escala assim.',
        paraEncerrar: 'Para encerrar, todas precisam estar nas datas.',
        mudouDesde: function (n) { return 'Depois do lançamento, ' + n + (n === 1 ? ' mudança ainda não está na escala:' : ' mudanças ainda não estão na escala:'); },
        nada: 'nada',
        tirado: 'tirado',
        lancarTexto: function (n) { return n + (n === 1 ? ' extra entra na escala.' : ' extras entram na escala.') + ' Depois disso, cada Salvar vai direto para a escala.'; },
        diaAntigo: 'Este dia é de mais de 7 dias atrás. A extra dele não pode mais mudar.',
        /* a caixa da célula na Distribuição já encerrada (extrajornada-celula.js) */
        encerradaNaoMuda: 'A distribuição já foi encerrada. Para mudar, use os Ajustes.',
        relAjustesPeriodo: function (ini, fim) { return ini + ' a ' + fim + '. Feitos em Ajustes.'; },
        colocadas: function (n, t) { return n + ' de ' + t + ' cotas colocadas'; },
        faltaGenteHoras: function (h) { return 'Ainda falta gente de ' + h + '.'; },
        faltaCondutorHoras: function (h, cnh) { return 'Ainda falta condutor de ' + h + (cnh ? ', CNH ' + cnh : '') + '.'; },
        faltaCoberta: 'As extras cobrem a falta deste dia.',
        grupos: { neste: 'Neste dia', querem: 'Querem este dia', disp: 'Sem preferência', naoQuerem: 'Não querem este dia', indisp: 'Indisponíveis' },
        /* o relatório do dia */
        /* a dica do cadeado da extra que o administrador pôs ou mudou (calendário, Agenda e Neste dia) */
        origemAdmin: 'Inserido pelo administrador',
        rdSistema: 'O sistema colocou',
        rdAdmin: function (quem) { return (quem || 'O administrador') + ' colocou'; },
        rdHoras: function (h, para) { return 'das ' + h + (para ? ', para ' + para : '') + '.'; },
        para: { condutorGente: 'cobrir a falta de condutor e de gente', condutor: 'cobrir a falta de condutor', gente: 'cobrir a falta de gente',
          chefe: 'liberar o chefe da direção', ideal: 'completar o efetivo ideal', menosGente: 'usar a cota que sobrou' },
        pref: { quer: 'Marcou Quero neste dia.', nao: 'Marcou Não quero neste dia.', sem: 'Sem preferência neste dia.' },
        /* a dica da bolinha do militar em foco, no bloco em que ele não tem extra */
        prefDia: { quer: 'Quer este dia', nao: 'Não quer este dia', sem: 'Sem preferência' },
        /* o campo do Adicionar militar na célula: a lista sem ninguém para pôr */
        ninguemParaPor: 'Ninguém mais pode neste dia',
        /* o título da lista de quem está de extra no dia (extrajornada-lista-dia.js; na Escala, escala.listasDoDia) */
        noDia: 'De extrajornada',
        aindaPodem: function (q, s) {
          var partes = [];
          if (q) partes.push(q + (q === 1 ? ' que quer o dia' : ' que querem o dia'));
          if (s) partes.push(s + ' sem preferência');
          return 'Ainda podem: ' + partes.join(' e ') + '.';
        },
        ninguemPode: function (nao, semCota, outros) {
          var partes = [];
          if (nao) partes.push(nao + (nao === 1 ? ' marcou Não quero' : ' marcaram Não quero'));
          if (semCota) partes.push(semCota + (semCota === 1 ? ' está sem cota' : ' estão sem cota'));
          if (outros) partes.push(outros + (outros === 1 ? ' está de serviço, de folga ou afastado' : ' estão de serviço, de folga ou afastados'));
          return 'Ninguém mais pode' + (partes.length ? ': ' + (partes.length > 1 ? partes.slice(0, -1).join(', ') + ' e ' + partes[partes.length - 1] : partes[0]) : '') + '.';
        },
        /* o Preencher pela sugestão: as extras que o banco recusou (ficaram de fora), e por que alguém ficou com cota */
        sugestaoRecusadas: function (n) {
          return n === 1 ? '1 extra da sugestão ficou de fora porque quebra regra; o militar está em Faltam, com o motivo.'
            : n + ' extras da sugestão ficaram de fora porque quebram regra; os militares estão em Faltam, com o motivo.';
        },
        /* a leitura que falhou (a mensagem técnica do banco fica no console) */
        falhaMes: 'Não foi possível ler o mês.',
        falhaEscala: 'Não foi possível ler a escala.',
        falhaSugestao: 'Não foi possível calcular a sugestão.',
        /* o Voltar do navegador (ou a troca de tela pelo sistema) durante o cálculo */
        sairDoCalculo: 'Sair e cancelar o cálculo?',
        foraMotivo: { solta: 'Sobrou 1 cota sozinha.', nao_quero: 'Só sobrou dia que ele não quer.', sem_dia: 'Sem falta nos dias livres dele.',
          administrativo: 'Administrativo: não coube sem quebrar em mais dias.' },
        /* a extra do administrativo que começa no fim do expediente (a quarta) e deixa falta que a bolinha cobriria */
        inicioFalta: function (ini, das, ate) { return 'Começando às ' + ini + ', fica falta de gente das ' + das + ' às ' + ate + '.'; },
        inicioIdeal: function (ini, das, ate) { return 'Começando às ' + ini + ', fica abaixo do ideal das ' + das + ' às ' + ate + '.'; },
        resultadoSugestao: function (c, v, a) {
          var partes = [];
          if (v) partes.push(v + (v === 1 ? ' dia com vermelho' : ' dias com vermelho'));
          if (a) partes.push(a + (v ? ' com amarelo' : (a === 1 ? ' dia com amarelo' : ' dias com amarelo')));
          return 'A sugestão colocou ' + c + (c === 1 ? ' cota. ' : ' cotas. ') + (partes.length ? 'Ficaram ' + partes.join(' e ') + '.' : 'Não ficou dia com erro.')
            + ' Clique no pelotão para ver o relatório do dia.';
        },
        sobramN: function (n) { return 'Sobram ' + n; },
        /* o repartido acima do recebido (a mesma frase do banco) */
        cotasPassaram: function (rep, rec) { return 'Foram repartidas ' + rep + ' cotas, mas a companhia recebeu ' + rec + '.'; },
        cotasPassaramUnidade: function (nome, rep, rec) { return nome + ': foram repartidas ' + rep + ' cotas, mas recebeu ' + rec + '.'; },
        extraEm: function (nome) { return 'Extra no ' + nome; },
        expedienteDiaTodo: 'Expediente o dia todo',
        /* o serviço de parte do dia (o pontual e o que sobra da folga de parte do dia) e o posto na Op. Verão, embaixo do
           nome no painel do dia: servico e praia = [['20h', '08h'], ...], um dos dois pode vir vazio */
        deServicoDas: function (servico, praia) {
          function das(faixas) { return faixas.map(function (f) { return 'das ' + f[0] + ' às ' + f[1]; }).join(' e '); }
          var partes = [];
          if (servico.length) partes.push('De serviço ' + das(servico));
          if (praia.length) partes.push((partes.length ? 'na' : 'Na') + ' Op. Verão ' + das(praia));
          return partes.join(' e ') + '. A extra só nas outras horas.';
        },
        /* o posto na Op. Verão no campo Adicionar militar da célula, depois do pelotão e das cotas: faixas = [['08h', '13h']].
           Com espaços que não quebram: sem lugar, a frase desce inteira para a linha de baixo */
        opVeraoCurto: function (faixas) {
          return ('Op. Verão ' + faixas.map(function (f) { return f[0] + ' às ' + f[1]; }).join(' e ')).replace(/ /g, '\u00a0');
        },
        /* a lista de horários da extra (extrajornada-horarios.js): a dica do horário apagado com o pedido aberto */
        soTirarHoras: 'Com o pedido aberto, só dá para tirar horas.',
        /* o painel do dia: a dica do horário escrito e a da linha de quem não tem extra no dia */
        mudarHorarioDe: function (nome) { return 'Mudar o horário da extrajornada de ' + nome; },
        adicionarExtraPara: function (nome) { return 'Adicionar extra para ' + nome; },
        /* a regra por militar não deixa nenhum posto do pelotão no dia (embaixo do nome no painel do dia) */
        regraSemPosto: 'Pela regra dele, não há posto para ele neste pelotão.',
        querEsteDia: function (motivo) { return motivo + ', quer este dia'; },
        deCotas: function (u, c) { return u + ' de ' + c; },
        /* a linha aberta do painel do dia: quem passou da cota (o Salvar grava assim, e o vermelho fica até acertar) */
        passouCota: function (n) { return 'Passou ' + n + (n === 1 ? ' cota.' : ' cotas.'); },
        /* a nota curta no cartão aberto na célula do calendário */
        passouCotaCurto: function (n) { return 'Passou ' + n + (n === 1 ? ' cota' : ' cotas'); },
        /* a nota da Distribuição: quem passou da cota não deixa encerrar */
        passouNome: function (nome, n) { return nome + ' passou ' + n + (n === 1 ? ' cota.' : ' cotas.'); },
        /* um dia de extra nas listas dos dias dele ("Sáb, 12/12") e a dica do clique (o dia sem horário: escolher) */
        outroDia: function (semana, dia) { return semana.charAt(0).toUpperCase() + semana.slice(1) + ', ' + dia; },
        mudarHorarioDoDia: function (dia) { return 'Mudar o horário do dia ' + dia; },
        escolherHorarioDoDia: function (dia) { return 'Escolher o horário do dia ' + dia; },
        outroAntigo: 'Mais de 7 dias atrás, não muda mais',
        outroFalta: 'Este dia fica com falta de gente',
        outroIdeal: 'Este dia fica abaixo do ideal',
        /* o Extrajornada do menu do dia da Escala, num mês que não é o da extrajornada aberta (escalas-celula-extra.js) */
        outraCompanhia: 'Esta unidade é de outra companhia.',
        salvarOutroMes: function (mes) { return 'Salve ou cancele as mudanças de ' + mes + ' antes de abrir outro mês.'; },
        so24: 'Só 24 h',
        /* as extras que saem ao salvar (termo desmarcado ou cota abaixo do que está na grade) */
        listaDias: function (dias) { return dias.length > 1 ? dias.slice(0, -1).join(', ') + ' e ' + dias[dias.length - 1] : dias[0]; },
        retiraTermo: function (dias, ajuste) {
          return 'Tem extra em ' + this.listaDias(dias) + '. Ao salvar, ' + (dias.length === 1 ? 'essa extra sai' : 'essas extras saem') + ' da distribuição'
            + (ajuste ? ' e ' + (dias.length === 1 ? 'entra' : 'entram') + ' como ajuste do mês.' : '.');
        },
        retiraCota: function (n, dias, ajuste) {
          return 'Com ' + n + (n === 1 ? ' cota, ' : ' cotas, ') + (dias.length === 1 ? 'a extra de ' : 'as extras de ') + this.listaDias(dias)
            + (dias.length === 1 ? ' sai' : ' saem') + ' ao salvar' + (ajuste ? ' e ' + (dias.length === 1 ? 'entra' : 'entram') + ' como ajuste do mês.' : '.');
        },
        naoSalvoRetira: function (k) { return 'Mudanças não salvas. As extras de ' + k + (k === 1 ? ' militar saem ao salvar.' : ' militares saem ao salvar.'); },
        pedidoAberto: function (fecha) { return 'O pedido está aberto até ' + fecha + '. A distribuição só pode ser salva depois que ele fecha.'; },
        /* passo 3: a lista dos voluntários e a trava das cotas (calendário, lista e painel do dia) */
        jaEmOutro: function (pel) { return 'Já está de extra no ' + pel + ' neste dia. Para pôr aqui, tire de lá antes.'; },
        saiAoSalvar: 'Sai ao salvar',
        faltaIdealHoras: function (h) { return 'Ainda falta gente para o ideal de ' + h + '.'; },
        chefeDirigeHoras: function (h, cnh) { return 'O chefe ainda dirige de ' + h + ' por falta de condutor' + (cnh ? ', CNH ' + cnh : '') + '.'; },
        ajusteTexto: function (n) { return n + (n === 1 ? ' ajuste não salvo.' : ' ajustes não salvos.'); },
        alteracoes: function (n) { return n + (n === 1 ? ' alteração não salva' : ' alterações não salvas'); },
        descartarRascunho: 'Descartar as alterações não salvas da distribuição?',
        /* a extra mexida no rascunho mudou depois que a tela leu (outra pessoa ou o sistema): itens = [{ nome, dia }]. Ao
           ler o mês de novo e no Salvar recusado; a mudança dela sai do rascunho */
        extraMudouAoLer: function (itens) {
          var um = itens.length === 1;
          return extrasMudaram(itens) + ' por outra pessoa ou pelo sistema enquanto você mexia. '
            + (um ? 'A sua alteração nela saiu' : 'As suas alterações nelas saíram') + ' e as outras continuam: confira e faça de novo.';
        },
        extraMudouAoSalvar: function (itens) {
          var um = itens.length === 1;
          return extrasMudaram(itens) + ' por outra pessoa ou pelo sistema. Nada foi salvo. '
            + (um ? 'A sua alteração nela saiu' : 'As suas alterações nelas saíram') + ' e as outras continuam: confira e salve de novo.';
        }
      }
    },

    /* escalas (painel da distribuição e grade do mês) */
    escala: {
      falhaCarregar: 'Não foi possível carregar.',
      falhaCarregarMes: 'Não foi possível carregar a escala.',
      /* a caixa da célula esperando o dia (escalas-celula-editar.js): em 1 s, na demora (10 s) e o aviso de falha (25 s) */
      carregandoDia: 'Carregando o dia…',
      caixaDemoraDia: 'Está demorando mais que o normal. A caixa abre sozinha assim que o dia chegar.',
      falhaCarregarDia: 'Não foi possível carregar o dia.',
      /* a página Estágios (estagios.js e escalas-militares.js): sem estágio em vigor; o estágio sem ninguém; o Imprimir */
      estagiarios: {
        nenhum: 'Nenhum estágio neste mês.',
        semEstagiario: 'Nenhum estagiário neste estágio.',
        /* ao lado do nome do estágio: quantos são (n), quem, o período (DD/MM/AAAA) e a escala comum */
        detalhe: function (n, graus, inicio, fim, escalaComum) {
          return (n ? [n === 1 ? '1 participante' : n + ' participantes'] : []).concat([graus || 'por nome',
            fim ? 'de ' + inicio + ' a ' + fim : 'desde ' + inicio, escalaComum ? 'também na escala comum' : 'só o estágio']).join(' · ');
        },
        semUnidade: 'Nenhum estágio nas unidades escolhidas. Escolha a unidade do estágio no seletor de unidades.',
        impressao: { titulo: 'Estágios', arquivo: 'Estagios' }
      },
      /* a dica da faixa da cobertura (escalas-celula.js): a hora e os militares; embaixo, os estagiários que não são
         efetivo */
      coberturaDica: {
        militares: function (hora, n) { return hora + ' · ' + n + (n === 1 ? ' militar' : ' militares'); },
        estagiarios: function (n) { return n + (n === 1 ? ' estagiário' : ' estagiários'); }
      },
      /* o erro com quem ele toca, na dica do gráfico e no relatório da Extrajornada ("Existe militar sem função: Sd.1ªCl.
         Tavares"; escalas-painel.js › linhasDoAviso com os nomes) */
      erroComNomes: function (texto, nomes) { return texto + ': ' + juntarComE(nomes); },
      /* o dia de mais de 7 dias atrás, para quem administra: a caixa da célula (escalas-celula-editar.js) e a nota no alto
         do painel do dia (escalas-painel-editar.js) */
      diaAntigo: 'Este dia é de mais de 7 dias atrás e não pode mais mudar.',
      /* a caixa da célula no dia que a fila do recálculo ainda vai refazer (escalas-celula-editar.js): vira o menu quando o
         dia fica pronto */
      diaAtualizandoCaixa: 'Atualizando este dia. O menu abre sozinho assim que ficar pronto.',
      /* o título do dia nas grades: o dia com escala e ninguém na função de Oficial de Área (escalas-celula.js); o horário de
         cada Oficial (e de cada pedaço sem ninguém) quando não é o dia todo, como o do Oficial de Praia ("08h às 20h") */
      semOficial: 'Sem Oficial de Área',
      oficialHoras: function (inicio, fim) { return inicio + ' às ' + fim; },
      /* o título da lista do Editar o Oficial de Área (escalas-celula-oficial-caixa.js) e, no alto do menu dele, embaixo do
         nome (escalas-celula-alto.js) */
      oficialNoDia: 'Oficial de Área',
      /* o menu do dia: o Quem trabalha no dia (escalas-celula-servico-caixa.js, escalas-celula-extra.js e
         escalas-celula-estagiario-caixa.js: o título de cada lista, a mensagem do campo e o motivo de quem não está no
         dia), o Adicionar à guarnição (-guarnicao-caixa.js) e as listas Afastados e Autorizações de viagem (o nome vai para
         quem ouve a tela) */
      listasDoDia: {
        servico: 'De serviço',
        extra: 'Extrajornada',
        estagiarios: 'Estagiários',
        adicionarMilitar: 'Adicionar militar neste dia',
        adicionarExtra: 'Adicionar na extrajornada',
        adicionarEstagiario: 'Adicionar estagiário',
        folga: 'Folga',
        folgaDas: function (horas) { return 'Folga ' + horas; },
        troca: 'Troca',
        foiPara: function (unidade) { return 'Foi para ' + artigo(unidade) + ' ' + unidade; },
        /* quem está no dia de mais de um jeito: "Pela guarnição e por troca" */
        jeitos: function (origens) {
          var J = { ciclo: 'pela guarnição', troca: 'por troca', pontual: 'adicionado neste dia', mudanca: 'mudou de dia' };
          var t = juntarComE(origens.map(function (o) { return J[o]; }).filter(function (x, i, l) { return x && l.indexOf(x) === i; }));
          return t.charAt(0).toUpperCase() + t.slice(1);
        },
        /* o nome do Fora da escala, só com as perguntas de quem entra */
        adicionarDia: 'Adicionar neste dia',
        guarnicao: function (letra, data) { return 'Guarnição ' + (letra || 'do dia') + ', de ' + data + ' em diante'; },
        /* Fora do serviço (escalas-celula-fora-lista.js): o título, o vazio e a dica do lápis de cada um */
        afastadosDia: function (data) { return 'Afastados em ' + data; },
        viagensDia: function (data) { return 'Autorizações de viagem em ' + data; },
        ninguemAfastado: function (data) { return 'Ninguém afastado em ' + data + '.'; },
        ninguemViagem: function (data) { return 'Ninguém com autorização de viagem em ' + data + '.'; },
        editarAfastamento: function (nome) { return 'Editar o afastamento do ' + nome; },
        editarViagem: function (nome) { return 'Editar a autorização de viagem do ' + nome; }
      },
      /* Minha escala: o mês sem serviço (o botão leva à aba Mês) */
      minhaSemServico: function (mes) { return 'Você não tem serviço em ' + mes + '. A escala de todos fica na aba Mês.'; },
      /* Minha escala: a guarnição dele hoje, em cima do mês (afastado, a data da volta: "Volta na guarnição B em 03/12") */
      minhaGuarnicao: function (letra) { return 'Você é da guarnição ' + letra; },
      minhaGuarnicaoVolta: function (letra, data) { return 'Volta na guarnição ' + letra + ' em ' + data; },
      /* a nota do alto do Militares e da Minha escala, com dia de borda amarela à vista (nas grades de célula, o gráfico
         cinza basta) */
      atualizando: function (unidades) {
        return 'Atualizando a escala (' + juntarComE(unidades) + '). Os dias em análise ainda podem mudar e se ajustam sozinhos em instantes.';
      },
      /* o painel do dia, enquanto a fila refaz os dias (as etapas dele: etapas.diaNaFrente) */
      diaConsulta: 'Este dia ainda está sendo atualizado e pode mudar. Por enquanto, ele abre só para consulta.',
      diaPodeMudar: 'Este dia ainda está sendo atualizado e pode mudar.',
      imprimirAtualizando: 'Atualizando a escala deste período. A impressão abre sozinha assim que ficar pronta.',
      imprimirAindaTitulo: 'A escala deste período ainda está sendo atualizada.',
      imprimirAindaDescricao: 'O PDF pode sair com dias que ainda vão mudar. Confira antes de usar.',
      selecioneUnidade: 'Selecione uma companhia ou pelotão no seletor de unidades.',
      falhaSalvar: 'Não foi possível salvar. Tente de novo.',
      /* abas Funções e Estagiários: a escala do dia mudou depois que a tela leu (outro administrador ou o sistema) */
      diaDesatualizado: 'A escala deste dia foi alterada por outra pessoa ou pelo sistema. A tela foi atualizada: confira e faça a mudança de novo.',
      /* o Salvar de vários dias: um deles mudou depois que a tela leu (só as alterações dele saem) */
      diaDesatualizadoDe: function (dia, unidade) {
        return 'A escala de ' + dia + (unidade ? ' (' + unidade + ')' : '') + ' foi alterada por outra pessoa ou pelo sistema. '
          + 'Nada foi salvo. As alterações desse dia saíram e as dos outros dias continuam: confira e faça a mudança de novo.';
      },
      /* o clique fora com a resposta pela metade (a caixa da grade e o cartão do lápis): embaixo da pergunta que falta */
      responderOuDesistir: 'Responda aqui ou feche para desistir.',
      /* catálogo de erros/avisos da distribuição na escala — o aviso-lista do topo mostra uma linha
         [ícone + texto] por item presente; nivel 'erro' (vermelho) ou 'alerta' (amarelo) */
      erros: {
        foraDisponibilidade: { texto: 'Funções fora da disponibilidade', icone: 'icone-alerta', nivel: 'erro' },
        semServico:          { texto: 'Militar sem serviço no dia',        icone: 'icone-alerta', nivel: 'erro' },
        /* o afastamento ainda no rascunho: ele continua na função até o Salvar refazer a escala (neutro, não é erro) */
        saiAoSalvar:         { texto: '{militar} sai da função ao salvar ({afastamento})', icone: 'icone-afastamentos', nivel: 'neutro' },
        /* dois militares no mesmo horário numa função de um lugar (o Editar os militares), sem o estagiário: vermelho; a
           linha do alto diz a função, o posto e quem (doisNaFuncao) */
        sobreposicao:        { texto: 'Dois militares no mesmo horário',    icone: 'icone-alerta', nivel: 'erro' },
        faltaModelo:         { texto: 'Falta modelo de distribuição',       icone: 'icone-alerta', nivel: 'erro' },
        distribuicaoTravada: { texto: 'Distribuição com erro, corrija a distribuição', icone: 'icone-alerta', nivel: 'erro' },
        /* lista do topo: uma linha por trecho, com a composição ("Modelo de distribuição com erro: 2ºPEL: 3 praças, 08h às 08h") */
        modeloComErro:       { texto: 'Modelo de distribuição com erro',    icone: 'icone-alerta', nivel: 'erro' },
        grauRebaixado:       { texto: 'Grau rebaixado por falta de efetivo',  icone: 'icone-alerta', nivel: 'alerta' },
        rodizioRepetido:     { texto: 'Rodízio repetido por falta de opção',   icone: 'icone-alerta', nivel: 'alerta' },
        resolvaEscala:       { texto: 'Sem solução automática, precisa de ação do administrador', icone: 'icone-alerta', nivel: 'erro' },
        /* posto travado (uma linha por posto): por regra, ou por falta de CNH para a direção */
        postoSemSolucao:     { texto: 'Sem solução automática, precisa de ação do administrador: {posto}', icone: 'icone-alerta', nivel: 'erro' },
        semCondutorHabilitado: { texto: 'Viatura sem condutor habilitado: {posto} (CNH {cnh})', icone: 'icone-alerta', nivel: 'erro' },
        chefeCondutor:       { texto: 'Chefe assumiu a direção por falta de condutor', icone: 'icone-alerta', nivel: 'alerta' },
        /* a regra por graduação da Distribuição não deixa, mas não havia outro militar que pudesse */
        regraGraduacao:      { texto: 'Função fora da regra por falta de gente', icone: 'icone-alerta', nivel: 'alerta' },
        /* a regra por graduação com "Se só houver [graduação], deixa vazio": a função ficou vazia; {funcao} = "Rancho · Rancheiro" */
        regraGraduacaoVazia: { texto: 'Função vazia pela regra por graduação: {funcao}', icone: 'icone-alerta', nivel: 'erro' },
        /* a Central sem Cabo de Dia (só para quem administra; a Distribuição escolhe se dá o erro amarelo) */
        semCaboDia:          { texto: 'Central sem Cabo de Dia: nenhum cabo ou soldado de serviço{faixas}', faixa: 'das {hi} às {hf}', icone: 'icone-alerta', nivel: 'alerta' },
        semCondutor:         { texto: 'Viatura sem condutor', icone: 'icone-alerta', nivel: 'erro' },
        /* a companhia sem Oficial de Área (só Sub.Ten. ou mais antigo pode); {faixas} quando é só parte do dia */
        semOficial:          { texto: 'Sem Oficial de Área{faixas}', faixa: 'das {hi} às {hf}', icone: 'icone-alerta', nivel: 'erro' },
        /* efetivo da unidade abaixo do mínimo (uma linha só); a cor vem do banco */
        unidadeAbaixoMinimo: { texto: 'Efetivo da unidade abaixo do mínimo: {pessoas} de {minimo}{faixas}', faixa: 'das {hi} às {hf}', icone: 'icone-alerta', nivel: 'erro' },
        /* efetivo do posto fora dos limites (uma linha por posto); {faixas} = ", das 20:00 às 08:00" quando é só parte do dia */
        abaixoMinimo:        { texto: 'Efetivo abaixo do mínimo: {posto} ({pessoas} de {minimo}){faixas}', faixa: 'das {hi} às {hf}', icone: 'icone-alerta', nivel: 'erro' },
        abaixoIdeal:         { texto: 'Efetivo abaixo do ideal: {posto} ({pessoas} de {ideal}){faixas}', faixa: 'das {hi} às {hf}', icone: 'icone-alerta', nivel: 'alerta' },
        acimaMaximo:         { texto: 'Efetivo acima do máximo: {posto} ({pessoas} de {maximo})', icone: 'icone-alerta', nivel: 'alerta' },
        /* militar de serviço sem função com modelo válido (o painel escolhe singular ou plural; o mesmo texto da análise de Trocas e Folgas) */
        semFuncao:           { texto: 'Existe militar sem função', textoPlural: 'Existem militares sem função', icone: 'icone-alerta', nivel: 'erro' },
        /* o estagiário sem lugar no estágio, ou com o posto fora da escala (Ajustes › Estágios), vermelho como o militar
           sem função; {militar} = grad + nome */
        estagioSemFuncao:    { texto: 'Estagiário sem função: {militar}', icone: 'icone-alerta', nivel: 'erro' },
        /* o estagiário com os postos escolhidos para ele (o Onde fica ou o fixado) fora da escala: sem vaga no estágio, ou
           na vaga que sobrou nele ({posto} = onde ele foi); o da linha (a dica e o Por que aqui?) sem os nomes */
        estagioFora:         { texto: 'Estagiário sem função: {militar}, porque o posto escolhido saiu da escala', icone: 'icone-alerta', nivel: 'erro' },
        estagioOutroPostoLista: { texto: 'Estagiário em outro posto: {militar} foi para {posto}, porque o posto escolhido saiu da escala', icone: 'icone-alerta', nivel: 'alerta' },
        estagioOutroPosto:   { texto: 'Em outro posto, porque o posto escolhido saiu da escala', icone: 'icone-alerta', nivel: 'alerta' },
        /* regras e habilitação, conferidas em toda colocação (automática ou manual); {militar} = grad + nome */
        cnhIncompativel:     { texto: 'Condutor sem a CNH exigida: {militar} em {posto}', icone: 'icone-alerta', nivel: 'erro' },
        regraProibida:       { texto: 'Função proibida pela regra: {militar} em {funcao}', icone: 'icone-alerta', nivel: 'alerta' },
        exclusivoFora:       { texto: 'Militar exclusivo fora da sua função: {militar} em {funcao}', icone: 'icone-alerta', nivel: 'alerta' },
        grauDiferente:       { texto: 'Grau diferente do ideal: {militar} em {funcao}', icone: 'icone-alerta', nivel: 'alerta' },
        /* o Chefe de Socorro posto de Condutor pelo administrador contra a regra "O Chefe de Socorro dirige" da Distribuição;
           {posto} = a viatura */
        chefeDirigeRegra:    { texto: 'Chefe de Socorro dirigindo contra a regra da Distribuição: {militar} na {posto}', icone: 'icone-alerta', nivel: 'alerta' },
        /* o mesmo militar em funções de duas unidades no mesmo horário; {unidades} = "2ºPEL e 1ºPEL" (a dele primeiro);
           {faixas} = ", das 08:00 às 20:00" quando é só parte do dia */
        duasUnidades:        { texto: '{militar} está em duas unidades diferentes ao mesmo tempo ({unidades}){faixas}', faixa: 'das {hi} às {hf}', icone: 'icone-alerta', nivel: 'erro' },
        /* o mesmo, quando foi o administrador que o pôs numa das duas: ele acumula (amarelo); {unidades} e {faixas} como acima */
        acumulaUnidades:     { texto: '{militar} está acumulando em mais de uma unidade ({unidades}){faixas}', faixa: 'das {hi} às {hf}', icone: 'icone-alerta', nivel: 'alerta' },
        /* o mesmo militar duas vezes no mesmo horário (duas linhas de serviço dele que se cruzam); {entradas} = "pela
           guarnição e pela extra" (as palavras em entradasDuasVezes); {faixas} = ", das 08h às 20h" quando é só parte do dia */
        duasVezes:           { texto: '{militar} está duas vezes no mesmo horário, {entradas}{faixas}', faixa: 'das {hi} às {hf}', icone: 'icone-alerta', nivel: 'erro' },
        /* de serviço num dia em que tem autorização de viagem (não impede nada); {destinos} = "Curitiba e Joinville" */
        viagem:              { texto: '{militar} de serviço com autorização de viagem ({destinos})', icone: 'icone-alerta', nivel: 'erro' },
        /* na escala num dia de afastamento que o tira daquele serviço (a extra, a troca ou a guarnição; não tira ninguém,
           só avisa); {afastado} = "Dispensa até 18/12" */
        afastadoServico:     { texto: '{militar} afastado ({afastado}), não vai assumir o serviço', icone: 'icone-alerta', nivel: 'erro' },
        /* o mesmo serviço trocado duas vezes (o administrador registrou uma troca em cima de outra; amarelo até cancelar
           ou mudar uma delas); {quem} = "Sd.1ªCl. Dal Pozzo e Sd.1ªCl. Vartha"; {faixas} = ", das 08h às 20h" quando é só parte do dia */
        trocaDupla:          { texto: 'O serviço de {militar} foi trocado duas vezes ({quem}){faixas}', faixa: 'das {hi} às {hf}', icone: 'icone-alerta', nivel: 'alerta' }
      },
      /* de onde vem cada linha do militar que está duas vezes no mesmo horário (o erro duasVezes; o banco manda
         "guarnicao+extra") */
      entradasDuasVezes: { guarnicao: 'pela guarnição', troca: 'por troca', mudanca: 'pela mudança de dia', pontual: 'como pontual', extra: 'pela extra' },
      /* detalhe por militar dos avisos amarelos (expansível sob cada linha do aviso):
         {pessoa} = grad + nome · {funcao} = nome da vaga · {motivo} = a razão (abaixo) */
      avisoDetalhe: {
        linha:           '{pessoa} está de {funcao}, {motivo}',
        motivoGrau:      'faltou {grau}',
        grauMaisAntigo:  '{grau} ou mais antigo',
        grauMaisModerno: '{grau} ou mais moderno',
        motivoRodizio:   'repetiu a função do último serviço',
        motivoRegraGraduacao: 'fora da regra por graduação, não havia outro militar que pudesse'
      },
      /* dica do ícone de regra na linha do militar (uma regra por linha, via \n) */
      regra: {
        exclusivo: 'Exclusivo: {funcao}',
        proibido:  'Proibido: {funcao}',
        /* as regras do militar, uma por linha, no escudo do painel do dia e na dica da linha da grade (regras = [{ tipo,
           alvo }]; o alvo vem escrito do banco: "Rádio Operador", "Condutor, em qualquer unidade") */
        texto: function (regras) {
          var r = RosterWork.mensagens.escala.regra;
          return (regras || []).map(function (x) {
            var alvo = x.alvo || x.funcao || '';
            return (x.tipo === 'exclusivo' ? r.exclusivo : r.proibido).replace(/\{funcao\}/g, function () { return alvo; });
          }).join('\n');
        },
        /* o motivo do militar exclusivo fora da função, na dica da linha dele ({alvo} = "AA-0020 · Condutor"; {quem} = grad + nome) */
        motivoFora: {
          fora: 'Só pode {alvo}, que não está na escala neste horário.',
          ocupada: 'Só pode {alvo}, que está com {quem}.',
          administrador: 'Só pode {alvo}. Colocado aqui pelo administrador.'
        }
      },
      /* o erro da unidade abaixo do mínimo aberto: os erros que ele causou. {posto} = "AA-0020"; {faixas} = ", das 20:00 às
         08:00" */
      falta: {
        semCondutor: 'Viatura sem condutor: {posto}{faixas}'
      },
      /* o subtítulo do painel do dia com a guarnição de serviço: "Terça-feira, 24 de novembro de 2026 · Guarnição C" */
      subtituloGuarnicao: function (data, letra) { return data + ' · Guarnição ' + letra; },
      /* a aba Guarnições do painel do dia (escalas-painel-guarnicoes.js, só para ver): os períodos, as marcas do que muda,
         a faixa dos afastados e o Fora da escala. letra = a letra da guarnição (nula quando
         a companhia ainda não tem o dia da guarnição A); grupos = [{ letra, nomes: [nome de guerra] }] */
      guarnicoes: {
        semLetra: 'A companhia ainda não tem o dia da guarnição A, então as guarnições aparecem sem letra e mudar ou pôr '
          + 'alguém numa guarnição fica para depois. Escolha o dia em Ajustes, no Ritmo da Distribuição.',
        periodo: function (inicio, fim) { return fim ? inicio + ' a ' + fim : 'A partir de ' + inicio; },
        /* quantos tem cada guarnição: ["A 7", "B 6", "C 4"] vira "A 7 · B 6 · C 4" */
        conta: function (letra, n) { return (letra ? letra + ' ' : '') + n; },
        contas: function (lista) { return lista.join(' · '); },
        colunaVazia: 'Ninguém',
        /* a marca embaixo do nome: o que mudou desde o período de antes (motivo = o nome do afastamento, transferencia
           ou saida; de e para = a guarnição de antes e a de depois) */
        marcaEntra: function (motivo) { return motivo === 'transferencia' ? 'chega por transferência' : 'entra'; },
        marcaVolta: function (motivo, de) {
          return 'volta' + (motivo ? ' ' + doAfastamento(motivo).volta : '') + (de ? ', vem da ' + de : '');
        },
        marcaVem: function (de) { return de ? 'vem da ' + de : 'vem de outra guarnição'; },
        marcaSai: function (motivo, para) {
          if (para) return 'vai para a ' + para;
          if (motivo === 'transferencia') return 'sai por transferência';
          if (motivo === 'saida') return 'sai da escala';
          return motivo ? 'sai ' + doAfastamento(motivo).de : 'vai para outra guarnição';
        },
        /* o que mudou no período, embaixo das datas: m = { entra, chega: grupos, volta: { motivo: grupos }, muda: [{ nome,
           de, para }], sai: { motivo: grupos } }. "Voltam das férias: Vinícius e Tavares na B; Deividi na C." O
           afastamento que não tira da guarnição não entra aqui: fica na faixa do período, com as datas */
        resumo: function (m) {
          function quantos(grupos) { return grupos.reduce(function (s, g) { return s + g.nomes.length; }, 0); }
          function na(grupos) { return grupos.map(function (g) { return juntarComE(g.nomes) + (g.letra ? ' na ' + g.letra : ''); }).join('; '); }
          function da(grupos) { return grupos.map(function (g) { return juntarComE(g.nomes) + (g.letra ? ', da ' + g.letra : ''); }).join('; '); }
          var frases = [];
          function frase(grupos, um, varios, juntar) { if (grupos && grupos.length) frases.push((quantos(grupos) > 1 ? varios : um) + juntar(grupos)); }
          frase(m.entra, 'Entra na escala: ', 'Entram na escala: ', na);
          frase(m.chega, 'Chega por transferência: ', 'Chegam por transferência: ', na);
          Object.keys(m.volta).forEach(function (motivo) {
            var volta = doAfastamento(motivo).volta;
            frase(m.volta[motivo], 'Volta ' + volta + ': ', 'Voltam ' + volta + ': ', na);
          });
          if (m.muda.length) {
            frases.push((m.muda.length > 1 ? 'Mudam de guarnição: ' : 'Muda de guarnição: ')
              + m.muda.map(function (x) { return x.de && x.para ? x.nome + ', da ' + x.de + ' para a ' + x.para : x.nome; }).join('; '));
          }
          Object.keys(m.sai).forEach(function (motivo) {
            if (motivo === 'transferencia' || motivo === 'saida') return;
            var de = doAfastamento(motivo).de;
            frase(m.sai[motivo], 'Sai ' + de + ': ', 'Saem ' + de + ': ', da);
          });
          frase(m.sai.transferencia, 'Sai por transferência: ', 'Saem por transferência: ', da);
          frase(m.sai.saida, 'Sai da escala: ', 'Saem da escala: ', da);
          return frases.length ? frases.join('. ') + '.' : '';
        },
        /* a faixa de quem está afastado no período (uma por motivo): blocos = [{ periodo, grupos }], o período inteiro
           de cada afastamento (afastadosPeriodo). "23/11 a 15/12, Deividi e Ulysses, da C, e Vinícius, da B; 03/12 a
           26/12, Oliveira, da C." */
        afastadosRotulo: { 'Férias': 'De férias:', 'Licença': 'De licença:', 'Atestado': 'De atestado:', 'Dispensa': 'De dispensa:' },
        afastadosPeriodo: function (desde, ate) { return desde === ate ? ate : desde + ' a ' + ate; },
        afastados: function (blocos) {
          return blocos.map(function (b) {
            var gs = b.grupos.map(function (g) { return juntarComE(g.nomes) + (g.letra ? ', da ' + g.letra : ''); });
            return b.periodo + ', ' + (gs.length > 1 ? gs.slice(0, -1).join(', ') + ', e ' + gs[gs.length - 1] : gs[0]);
          }).join('; ') + '.';
        },
        /* o Fora da escala do dia aberto (data = o dia aberto, "11/12"): cada um com o motivo de estar fora e a entrada
           marcada, quando há. "Férias de 23/11 a 15/12, entra na C em 18/12" */
        fora: function (data) { return 'Fora da escala em ' + data; },
        foraVazio: 'Todos os militares da unidade estão numa guarnição.',
        foraAfastado: function (motivo, desde, ate) { return motivo + (desde === ate ? ' em ' + ate : ' de ' + desde + ' a ' + ate); },
        foraEntra: function (letra, data) { return (letra ? 'entra na ' + letra : 'entra na escala') + ' em ' + data; },
        foraInfo: function (motivo, entra) { return entra ? motivo + ', ' + entra : motivo; },
        /* o motivo de quem está fora sem afastamento no dia: o mesmo da dica da grade (escalas-celula-dica.js ›
           motivoFora), sem o "Fora da escala:" na frente, que já está no título (também na caixa Fora da escala da aba
           Funções, escalas-painel-militares.js) */
        foraMotivo: {
          fora: 'Ainda sem guarnição',
          foraUltimo: function (data) { return 'Último serviço na guarnição em ' + data; },
          foraSaiu: function (data) { return 'Saiu da guarnição em ' + data; },
          foraVoltou: function (data, ferias) { return 'Voltou ' + (ferias ? 'de férias' : 'de afastamento') + ' em ' + data; },
          foraChegou: function (de, data) { return 'Chegou ' + (de ? 'd' + artigo(de) + ' ' + de + ' ' : '') + 'em ' + data; }
        }
      },
      /* a volta de férias ou de afastamento (escalas-painel-volta.js): a nota no alto da Escala e a vista do painel do dia
         da volta, com a sugestão de guarnição (escala_volta_sugestao) */
      volta: {
        /* a nota: "4 militares do 1ºPEL voltam de férias em 01/12." e "A sugestão de guarnição está pronta." */
        notaTitulo: function (n, unidade, data, ferias) {
          var de = ferias ? 'de férias' : 'de afastamento';
          return n === 1 ? '1 militar do ' + unidade + ' volta ' + de + ' em ' + data + '.'
            : n + ' militares do ' + unidade + ' voltam ' + de + ' em ' + data + '.';
        },
        notaTexto: 'A sugestão de guarnição está pronta.',
        titulo: function (ferias) { return ferias ? 'Volta de férias' : 'Volta de afastamento'; },
        subtitulo: function (unidade, data, n) { return unidade + ' · ' + (n === 1 ? 'volta em ' : 'voltam em ') + data; },
        vazio: 'Ninguém volta neste dia sem a guarnição escolhida.',
        guarnicao: function (letra) { return 'Guarnição ' + letra; },
        entraEm: function (data) { return 'entra em ' + data; },
        /* a marca embaixo do nome, nas guarnições: "volta das férias, entra em 03/12", "vem da A, entra em 06/12" e
           "vai para a C em 06/12" (os começos são os da aba Guarnições) */
        marcaVolta: function (motivo, data) {
          var volta = { 'Férias': 'volta das férias', 'Licença': 'volta da licença', 'Dispensa': 'volta da dispensa', 'Missão': 'volta da missão' }[motivo] || 'volta';
          return volta + ', entra em ' + data;
        },
        marcaVem: function (de, data) { return 'vem da ' + de + ', entra em ' + data; },
        marcaSai: function (para, data) { return 'vai para a ' + para + ' em ' + data; },
        /* a conta da guarnição por graduação: "2 Sgt · 1 Cb · 4 Sd" */
        contaGrad: function (sgt, cb, sd) { return sgt + ' Sgt · ' + cb + ' Cb · ' + sd + ' Sd'; },
        /* as mudanças de guarnição */
        nenhumaIgual: function (n, total, sgt) {
          var quantas = { 2: 'As duas', 3: 'As três', 4: 'As quatro', 5: 'As cinco', 6: 'As seis' }[n] || 'Todas';
          return 'Nenhuma. ' + quantas + ' ficam com ' + total + (total === 1 ? ' militar e ' : ' militares e ') + sgt
            + (sgt === 1 ? ' sargento.' : ' sargentos.');
        },
        nenhumaPerto: 'Nenhuma. A diferença entre as guarnições é de 1 militar no máximo.',
        nenhumaSemQuem: 'Nenhuma. Quem poderia mudar tem troca, folga, extra, entrada ou saída marcada nos próximos 30 dias.',
        /* o porquê: "Sem esta mudança, a A fica com 7 e a C com 5." (porque = { conta, de, para }) */
        porque: function (de, para, p) {
          var nomes = { sgt: ['sargento', 'sargentos'], cb: ['cabo', 'cabos'], sd: ['soldado', 'soldados'] }[p.conta];
          function qtd(n) { return nomes ? n + ' ' + nomes[n === 1 ? 0 : 1] : String(n); }
          return 'Sem esta mudança, a ' + de + ' fica com ' + qtd(p.de) + ' e a ' + para + ' com ' + qtd(p.para) + '.';
        },
        porqueVarias: 'Sem estas mudanças, uma guarnição fica com 2 ou mais a menos que outra.',
        mudanca: function (de, para, ultimo, entra) {
          return 'Da ' + de + ' para a ' + para + ': último serviço na ' + de + ' em ' + ultimo + ', primeiro na ' + para + ' em ' + entra + '.';
        },
        tirarMudanca: function (militar) { return 'Tirar a mudança do ' + militar; }
      },
      /* o Dia (a lista, a edição da linha, o Adicionar militar e a folga no dia) */
      deFolga: 'De folga',
      semFuncaoRotulo: 'Sem função',
      semUnidadeRotulo: 'Sem unidade',
      semNinguemTexto: 'Sem ninguém',
      /* os blocos só para ver, antes das instalações e das viaturas (painel e impressão): o que a Central exibe e os
         estagiários, que continuam no posto deles; o rótulo da função de cada estagiário no bloco */
      blocoEspeciais: 'Funções especiais',
      blocoExtra: 'Extrajornada',
      blocoEstagiarios: 'Estagiários',
      rotuloEstagiario: 'Estagiário',
      /* a Operação Verão do dia, no grupo dela, depois do Instalações e viaturas (escalas-painel-editar.js › caixaOpVerao) */
      blocoOpVerao: 'Operação Verão',
      /* a caixa da aba Funções depois do De folga: quem saiu da guarnição (a linha riscada, com o Cancelar a saída; o
         texto embaixo do nome também é a dica na grade) */
      blocoSaiuGuarnicao: 'Saiu da guarnição',
      saiuDaGuarnicao: function (data) { return 'Saiu da guarnição em ' + data; },
      /* a linha riscada de quem saiu à mão: o último serviço dele, a data que a pergunta do Mudar a saída usa */
      ultimoNaGuarnicao: function (data) { return 'Último serviço na guarnição em ' + data; },
      /* as caixas da aba Funções depois do Saiu da guarnição, com as linhas que a célula da grade também mostra
         (escalas-painel-militares.js): quem saiu numa troca e quem foi para outra unidade (riscados; embaixo do nome, quem
         entrou no lugar dele e o RW, militaresDia.noLugarDele, ou o Foi da dica da grade) e quem está fora da escala */
      blocoSaiuPorTroca: 'Saiu por troca',
      blocoEmOutraUnidade: 'Em outra unidade',
      blocoForaDaEscala: 'Fora da escala',
      /* a lista Militares do dia do painel (escalas-painel-militares.js): o título de cada grupo, na ordem dos grupos da
         célula da grade (o Sobreaviso tem o dele no molde), o jeito que cada um entrou, embaixo do nome, quando o grupo não
         diz tudo (o Veio, o Foi e o Também são os da dica da grade), e o vazio */
      militaresDia: {
        guarnicao: function (letra) { return letra ? 'Guarnição ' + letra : 'Guarnição'; },
        troca: 'Por troca',
        pontual: 'Adicionados neste dia',
        remanejado: 'Remanejados',
        extra: 'Extrajornada',
        estagio: 'Estagiários',
        noLugarDe: function (nome, rw) { return 'No lugar do ' + nome + (rw ? ', RW nº ' + rw : ''); },
        noLugarDele: function (nome, rw) { return nome + ' no lugar dele' + (rw ? ', RW nº ' + rw : ''); },
        daUnidade: function (unidade) { return 'D' + artigo(unidade) + ' ' + unidade; },
        vazio: 'Ninguém de serviço neste dia.'
      },
      /* o Cabo de Dia sem ninguém na Central (só para quem administra) */
      semCaboDia: 'Sem cabo ou soldado de serviço',
      /* a dica do cadeado do Fixado (a pessoa fixada ou a função vazia de propósito): quem fixou; na linha em que só
         uma parte do horário é fixada, as horas dela ("Fixado das 19h às 20h por 1ºSgt. Perecin") */
      fixadoPor: function (nome) { return 'Fixado por ' + nome; },
      fixadoPorHoras: function (horas, nome) { return 'Fixado ' + horas + (nome ? ' por ' + nome : ''); },
      /* a lista Quem da vaga: quem é o mais antigo (assume o papel sozinho) e o motivo de quem não pode */
      seletorAssume: { chefe_socorro: 'Vai assumir o Chefe de Socorro', oficial_area: 'Vai assumir o Oficial de Área' },
      /* a edição da linha (o lápis e o menu dela), o campo de militar, o Adicionar militar e o Remover do dia, a nota O
         que mudou e o automático do dia */
      linha: {
        /* o rótulo do lápis para o leitor de tela (a linha do militar e a vaga) */
        editar: function (militar) { return 'Editar ' + militar; },
        editarVaga: 'Editar esta vaga',
        /* o título da caixa do nome na célula e das outras caixas do dia ("Sd. Lima no dia 21/11") e o Ver, que troca de
           aba */
        noDia: function (militar, data) { return militar + ' no dia ' + data; },
        verFuncoesDe: function (militar) { return 'Ver as funções do ' + militar; },
        /* o Oficial de Área da companhia, no lápis da Central do pelotão */
        verDiaNa: function (unidade) { return 'Ver o dia na ' + unidade; },
        diaTodoDica: 'O horário já é o dia todo',
        /* o campo de militar */
        carregando: 'Carregando…',
        ninguemPode: 'Ninguém pode entrar nesta função',
        ninguemDisponivel: 'Ninguém disponível',
        grupoAqui: function (unidade) { return 'De serviço n' + artigo(unidade) + ' ' + unidade; },
        grupoOutra: 'De serviço em outra unidade',
        grupoFolga: 'De folga',
        grupoNaoPodem: 'Não podem',
        grupoFora: 'Fora da escala',
        infoSemFuncao: 'Sem função',
        infoLivre: 'Livre o dia todo',
        infoFora: 'Fora da escala',
        infoEntraEm: function (data) { return 'Entra na escala em ' + data; },
        infoAfastado: function (motivo, data) { return motivo + ' até ' + data; },
        /* o Pôr um militar aqui da vaga sem ninguém (o Quem cobre): o grupo de quem já está de serviço no dia, os dias do
           Dia da folga, a nota do que acontece e o motivo do remanejamento, que o sistema escreve */
        grupoNesteDia: 'De serviço neste dia',
        /* a dica do nome nessa lista: onde ele já está no dia, um lugar por linha */
        jaEstaEm: function (linhas) { return 'Já está em:\n' + linhas.join('\n'); },
        ficamNoDia: function (n, minimo) {
          var t = n === 0 ? 'não fica ninguém' : n === 1 ? 'fica 1' : 'ficam ' + n;
          if (!minimo) return t;
          return t + (n < minimo ? ', abaixo do mínimo de ' + minimo : n === minimo ? ', o mínimo' : ', acima do mínimo');
        },
        diaCobre: 'Cobre',
        diaServico: 'Serviço',
        diaFolga: 'Folga',
        /* o dia da folga com alteração não salva (o rascunho de vários dias): ela é gravada antes */
        salveAntesFolga: function (dia) { return 'Salve as alterações de ' + dia + ' antes de pôr a folga nesse dia.'; },
        efeitoFolgaOutroDia: function (militar, dia, folga, ficam) {
          return 'O ' + militar + ' trabalha em ' + dia + ' e folga em ' + folga + ', no lugar do serviço dele. O banco de horas não muda. Em '
            + folga + ' ' + ficam + '.';
        },
        efeitoCobrirSai: function (militar, lugares, origem) {
          if (!lugares.length) return 'O ' + militar + ' sai d' + artigo(origem) + ' ' + origem + ' neste dia.';
          return 'O ' + militar + ' sai ' + lista('do', lugares) + ' n' + artigo(origem) + ' ' + origem + (lugares.length > 1 ? ', que ficam vazios.' : ', que fica vazio.');
        },
        motivoCobrir: function (lugar, dia) { return 'Para cobrir o ' + lugar + ' em ' + dia; },
        bancoSim: function (horas) { return 'Contabilizar +' + horas; },
        /* o pontual já contabilizado que muda o total de horas: o banco de horas acompanha ou fica como estava */
        bancoCorrigir: function (horas) { return 'Corrigir para +' + horas; },
        bancoManter: function (horas) { return 'Manter +' + horas; },
        /* o Pôr um militar aqui de quem trabalha em outra unidade nas horas do Horário (o aviso amarelo): unidades = ["1ºPEL",
           "2ºPEL"] (a do painel primeiro); periodos = "das 08h às 20h" (vazio = o dia todo) */
        acumulando: function (militar, unidades, periodos) {
          return 'O ' + militar + ' está acumulando em mais de uma unidade (' + juntarComE(unidades) + ')' + (periodos ? ', ' + periodos : '') + '.';
        },
        /* de folga, nas horas do Horário em que ele já trabalha (a extra, o pontual, a troca): elas não contam no banco */
        horasJaTrabalha: function (militar, periodos) {
          return (periodos ? periodos.charAt(0).toUpperCase() + periodos.slice(1) + ', o ' + militar + ' já está de serviço'
            : 'O ' + militar + ' já está de serviço o dia todo') + ', e essas horas não contam no banco de horas.';
        },
        /* a folga lançada nas horas do Horário sai, e as horas dela voltam ao banco */
        folgaSai: function (militar, periodos) {
          return (periodos ? periodos.charAt(0).toUpperCase() + periodos.slice(1) + ', a folga' : 'A folga') + ' do ' + militar
            + ' sai, e as horas voltam ao banco de horas.';
        },
        /* o Horário no meio da folga lançada: ela ficaria em duas partes */
        folgaDuasPartes: function (militar) {
          return 'A folga do ' + militar + ' ficaria dividida em duas partes. Ponha o Horário no começo ou no fim dela.';
        },
        /* Onde ele já está: quem entra e já tem outra função no horário; os lugares vêm nas caixas de marcar, embaixo */
        deixaPergunta: function (militar, quantos) {
          return 'Nesse horário, o ' + militar + ' também está '
            + (quantos > 1 ? 'nestes lugares. Marque onde ele continua:' : 'neste lugar. Marque se ele continua:');
        },
        /* o lugar que ele deixa e fica abaixo do mínimo sem ele */
        deixaAbaixoMinimo: function (posto, feminino, pessoas, minimo) {
          return 'Sem ele, ' + (feminino ? 'a ' : 'o ') + posto + ' fica com ' + pessoas + ' de ' + minimo
            + (minimo === 1 ? ' militar' : ' militares') + ', abaixo do mínimo.';
        },
        /* Acúmulo: a cadeira leva uma função que o modelo acumula (o Rancheiro do Efetivo do ABTR); vazios = o posto da
           instalação ("Rancho") ou a função da viatura ("Condutor da ABT-41") */
        acumulaPergunta: function (funcoes) { return 'Esta posição acumula o ' + juntarComE(funcoes) + '.'; },
        acumulaSim: function (funcoes) { return 'Acumula o ' + juntarComE(funcoes); },
        acumulaNao: function (vazios) { return 'Deixa o ' + juntarComE(vazios) + ' vazio'; },
        papelJunto: function (militar, papel) { return 'O ' + militar + ' continua ' + papel + ', e o sistema refaz o dia em volta dele.'; },
        /* o pedaço que sai vira folga (troca: a folga de quem está por troca, que continua valendo) */
        folgaParte: function (periodos, militar, horas, troca) {
          return periodos.charAt(0).toUpperCase() + periodos.slice(1) + ', o ' + militar + ' fica de folga (' + horas + ').'
            + (troca ? ' A troca continua valendo.' : '') + ' No banco de horas:';
        },
        descontar: function (horas) { return 'Descontar ' + horas; },
        naoDescontar: 'Não descontar',
        /* Remover do dia */
        tirarFolga: function (militar, data, horas, troca) {
          return 'O ' + militar + ' fica de folga em ' + data + ' (' + horas + ').' + (troca ? ' A troca continua valendo.' : '') + ' No banco de horas:';
        },
        tirarPontualTexto: function (militar, horas) { return 'Este pontual somou +' + horas + ' ao banco de horas do ' + militar + '. No banco de horas:'; },
        tirarPontualSim: function (horas) { return 'Tirar as ' + horas; },
        tirarPontualNao: 'Manter as horas',
        /* a lista das alterações do rodapé largo: uma frase por militar */
        mudouEntrou: function (militar, depois) { return 'O ' + militar + ' entrou ' + lista('no', depois) + '.'; },
        mudouPassou: function (militar, antes, depois) { return 'O ' + militar + ' passou ' + lista('do', antes) + ' para ' + lista('o', depois) + '.'; },
        mudouSemFuncao: function (militar, antes) { return 'O ' + militar + ' saiu ' + lista('do', antes) + ' e ficou sem função.'; },
        mudouSaiu: function (militar, antes) { return 'O ' + militar + ' saiu ' + lista('do', antes) + '.'; },
        mudouDia: function (militar, para, horas) { return 'O ' + militar + ' mudou o dia de serviço para ' + para + (horas ? ', ' + horas : '') + '.'; },
        mudouEstagio: function (militar, para, horas) { return 'O ' + militar + ' mudou o dia de estágio para ' + para + (horas ? ', ' + horas : '') + '.'; },
        mudouUnidades: function (militar, unidades) {
          return 'O ' + militar + ' fica ' + juntarComE(unidades.map(function (u) {
            return 'n' + artigo(u.nome) + ' ' + u.nome + (u.horas ? ' ' + u.horas : '');
          })) + '.';
        },
        mudouHorario: function (militar, periodos) { return 'O ' + militar + ' continua nas mesmas funções, agora ' + (periodos || 'o dia todo') + '.'; },
        mudouDeixou: function (militar, deixou) { return 'O ' + militar + ' deixou ' + lista('o', deixou) + '.'; },
        mudouGanhou: function (militar, ganhou) { return 'O ' + militar + ' passou a fazer também ' + lista('o', ganhou) + '.'; },
        /* a dica do cadeado fechado do Editar onde fica */
        automaticoBotao: 'Voltar ao automático',
        /* a dica do selo Mudou: o lugar de antes (horas = "das 08h às 20h", quando só o horário mudou) */
        mudouDica: function (lugares, horas) {
          return 'Antes: ' + (lugares.length ? juntarComE(lugares) + (horas ? ', ' + horas : '') : 'sem função');
        },
        /* Adicionar militar na guarnição do dia, a partir dele (letra = a guarnição do dia; sem ela, a companhia ainda não
           tem o dia da guarnição A) */
        guarnicaoEntrar: function (letra, data) {
          return 'Ele entra na guarnição ' + (letra || 'deste dia') + ' a partir de ' + data + ' e segue nos serviços dela.';
        },
        /* o Mudar de guarnição (escalas-painel-mudar-guarnicao.js): a folga entre o último serviço na guarnição de agora e
           a entrada na nova (horas = "72 horas"; sem folga, a frase dela), e o dia digitado que não pode */
        mudarGuarnicaoFolga: function (horas, letra, sempre) {
          return (horas ? 'Folga de ' + horas + ' antes de entrar na ' : 'Sem folga antes de entrar na ') + letra
            + '. A de sempre é de ' + sempre + '.';
        },
        mudarGuarnicaoDiaErrado: 'Escolha um dia aceso no calendário: de outra guarnição, depois do último serviço.',
        /* o Mudar a entrada na guarnição (escalas-painel-mudar-entrada.js): o dia digitado que não pode, a nota da
           guarnição nova e o item Escala da lista do que acontece (a data em DD/MM) */
        mudarEntradaDiaErrado: 'Escolha um dia aceso no calendário.',
        entraNaGuarnicao: function (letra) { return 'Entra na guarnição ' + letra + '.'; },
        entradaEscalaMudar: function (letra, data) { return 'Entra na guarnição ' + (letra || 'do dia') + ' em ' + data + '.'; },
        /* o item Escala da lista do que acontece com quem muda de guarnição (a data em DD/MM) */
        guarnicaoEscalaMudar: function (letra, data) { return 'Passa para a guarnição ' + (letra || 'deste dia') + ' a partir de ' + data + '.'; },
        ninguemDeServico: 'Ninguém de serviço nesse horário',
        /* Editar onde fica: quem não pode na função marcada (o motivo do banco, embaixo dela) */
        naoPodeFuncao: function (militar, motivo) { return 'O ' + militar + ' não pode nesta função.' + (motivo ? ' ' + motivo + '.' : ''); },
        /* a linha com horário (escalas-painel-quem.js › linhaComHorario): a dica do nome com o horário, o botão que abre o
           horário (no desmarcado, ainda sem nenhum; o nome está no próprio botão, e o leitor de tela ouve os dois juntos) */
        funcoesHorarioDica: function (marcada) { return marcada ? 'Mudar o horário' : 'Escolher o horário'; },

        /* Editar em quais unidades fica: o vermelho das unidades demais */
        unidadesDemais: 'Escolha até três unidades ao mesmo tempo.',
        /* Editar onde fica: a dica da função especial (a caixa marcada e travada: não sai por ali) */
        funcoesEspecialMaisAntigo: 'Escolhido pelo sistema: o mais antigo de serviço',
        funcoesEspecialCabo: 'Escolhido pelo sistema: o cabo ou soldado mais antigo de serviço',
        /* Editar onde fica: a dica do cadeado aberto da função (o fechado é o Voltar ao automático); o leitor de tela ouve
           também a função */
        funcoesFixar: 'Fixar nesta função',
        funcoesImpedir: 'Não pôr nesta função',
        /* o cadeado do estagiário (só na função marcada): aberto, ele vai junto; fechado, fica com a vaga; travado na linha
           No lugar do estágio */
        funcoesVaga: 'Ficar com a vaga',
        funcoesJunto: 'Ficar junto, a mais',
        funcoesVagaEstagio: 'O estágio põe o estagiário no lugar nesta função',
        funcoesCadeado: function (acao, funcao) { return acao + ': ' + funcao; },
        /* Mudar o horário do serviço: o serviço dele, o que muda e o horário em que ele não está livre */
        horarioDiaServico: function (militar, data, origem, periodos) {
          return 'O ' + militar + ' está de serviço '
            + (origem === 'pontual' ? 'pontual em ' + data : 'em ' + data + (origem === 'troca' ? ' por troca' : ' pela guarnição')) + ', ' + periodos + '.';
        },
        horarioDiaFolga: function (periodos, militar, horas) {
          return periodos.charAt(0).toUpperCase() + periodos.slice(1) + ', o ' + militar + ' fica de folga (' + horas + ').';
        },
        horarioDiaPontual: function (militar, periodos, horas) { return 'O pontual do ' + militar + ' passa a ser ' + periodos + ' (' + horas + ').'; },
        horarioDiaOcupado: function (militar) { return 'O ' + militar + ' não está livre em todo esse horário. Escolha um horário dentro das horas livres dele.'; },
        /* Mudar o horário e onde fica: por que o Horário do dia não muda ali */
        horarioDiaTravado: {
          extra: 'De extra neste dia: aqui mudam só as funções.',
          mudanca: 'Veio de outro dia: aqui mudam só as funções.',
          remanejado: 'Remanejado neste dia: aqui mudam só as funções.',
          varios: 'Com mais de um serviço neste dia: aqui mudam só as funções.'
        },
        ficaVazioDas: function (funcao, periodos) { return 'O ' + funcao + ' fica vazio ' + periodos + '.'; },
        /* Remover do dia: a origem de cada parte ("Pelo ciclo, das 08h às 20h") e o botão da troca */
        parte: function (origem, periodos) {
          var nomes = { ciclo: 'Pela guarnição', pontual: 'Pontual', troca: 'Por troca', mudanca: 'Mudou de dia' };
          return (nomes[origem] || '') + ', ' + periodos;
        },
        /* Remover do dia de quem está no dia de mais de um jeito: a frase e cada opção (de qual lugar ou serviço ele sai);
           periodos vazio = o dia todo; noLugarDe = quem saiu na troca daquela parte */
        vezesNoDia: function (militar, n) {
          return 'O ' + militar + ' está neste dia ' + (n === 2 ? 'duas vezes' : n === 3 ? 'três vezes' : n + ' vezes') + '.';
        },
        parteTirar: function (origem, periodos, noLugarDe) {
          var horas = periodos ? ', ' + periodos : '';
          if (origem === 'troca') return (noLugarDe ? 'No lugar do ' + noLugarDe + ' (troca)' : 'Por troca') + horas;
          var nomes = { ciclo: 'O da guarnição dele', pontual: 'O pontual', mudanca: 'O que veio de outro dia' };
          return (nomes[origem] || '') + horas;
        },
        removerDoDia: function (militar) { return 'Remover o ' + militar + ' do dia'; },
        /* Remover do dia › o remanejado: volta só para a unidade de origem ou sai do dia */
        remanejadoTexto: function (militar, origem, destino, fica, automatico) {
          if (fica) return 'O ' + militar + ' está n' + artigo(origem) + ' ' + origem + ' e n' + artigo(destino) + ' ' + destino + ' neste dia, por remanejamento.';
          if (automatico) {
            return 'O ' + militar + ' foi remanejado d' + artigo(origem) + ' ' + origem + ' para ' + artigo(destino) + ' ' + destino
              + ' pelo sistema, porque não há oficial de serviço. Ao devolver, o Oficial de Área fica vazio.';
          }
          return 'O ' + militar + ' foi remanejado d' + artigo(origem) + ' ' + origem + ' para ' + artigo(destino) + ' ' + destino + ' neste dia.';
        },
        remanejadoPara: function (destino) { return 'Remanejado para ' + artigo(destino) + ' ' + destino; },
        /* a caixa da célula do remanejado (o Devolver e o Remover deste dia): onde ele está */
        remanejadoEsta: function (militar, destino) { return 'O ' + militar + ' está n' + artigo(destino) + ' ' + destino + ' neste dia.'; },
        /* o Horário do Dar folga neste dia fora do serviço dele (ou com o fim antes do começo) */
        folgaHorarioErrado: 'Escolha um horário dentro do serviço dele.',
        /* a parte remanejada (só um horário do serviço): onde e quando ele está ("das 08h às 20h") */
        remanejadoEstaParte: function (militar, destino, faixa) { return 'O ' + militar + ' está n' + artigo(destino) + ' ' + destino + ' ' + faixa + '.'; },
        remanejadoParaParte: function (destino, faixa) { return 'Remanejado para ' + artigo(destino) + ' ' + destino + ', ' + faixa; },
        devolverA: function (origem) { return 'Devolver ' + (artigo(origem) === 'a' ? 'à ' : 'ao ') + origem; },
        /* o Oficial de Área que vem de um pelotão (escalas-celula-oficial.js): o motivo do remanejamento (a pergunta se ele
           sai de lá ou fica nas duas usa as frases remanejarSai, remanejarSoNa e remanejarNasDuas) */
        motivoOficial: 'Oficial de Área',
        /* Remover do dia › quem veio de outro dia (mudança de dia): de onde veio e as três respostas, fica de folga no dia
           de antes (a pergunta do banco de horas vem depois), muda para outra data (o texto dela fica no molde) ou volta
           ao serviço de antes; as ajudas, só no painel */
        mudancaVeio: function (de) { return 'Mudou de dia: veio de ' + de + '.'; },
        ficaDeFolga: function (de) { return 'Fica de folga em ' + de; },
        voltaAoServico: function (de) { return 'Volta ao serviço de ' + de; },
        devolverParaAjuda: function (de, para) { return 'O serviço volta para ' + de + ' e sai de ' + para + '. O banco de horas não muda.'; },
        tirarMudancaAjuda: function (de) { return 'Ele sai deste dia e fica de folga em ' + de + '.'; },
        /* Remanejar militar: o serviço de quem foi escolhido ("Pela guarnição, das 08h às 08h."), quem já está
           remanejado na lista do Militar ("Do 1ºPEL, das 08h às 08h") e, no Quem cobre, as perguntas e a nota da
           distribuição */
        remanejadoDe: function (origem, horario) {
          return 'D' + artigo(origem) + ' ' + origem + ', ' + horario.charAt(0).toLowerCase() + horario.slice(1);
        },
        remanejarServico: function (lista, unidade) {
          var nomes = { pontual: 'Pontual', troca: 'Por troca', extra: 'De extra n' + artigo(unidade) + ' ' + unidade };
          return lista.map(function (p) { return (nomes[p.origem] || 'Pela guarnição') + ', das ' + p.hi + ' às ' + p.hf + '.'; }).join(' ');
        },
        remanejarExtraContinua: 'A extra continua dele; só muda o lugar.',
        remanejarSai: function (militar, origem) { return 'O ' + militar + ' sai d' + artigo(origem) + ' ' + origem + ' neste dia?'; },
        remanejarSoNa: function (destino) { return 'Sim, fica só n' + artigo(destino) + ' ' + destino; },
        remanejarNasDuas: function (origem, destino) { return 'Não, fica n' + artigo(origem) + ' ' + origem + ' e n' + artigo(destino) + ' ' + destino; },
        remanejarNota: function (a, b) {
          return 'A distribuição d' + artigo(a) + ' ' + a + ' e d' + artigo(b) + ' ' + b
            + ' é refeita neste dia e pode mudar outros militares de função. Quem foi fixado continua no lugar.';
        },
        /* Remover do dia › por troca: o documento (RW), os documentos alterados e o que acontece (Como fica) */
        trocaRw: function (numero, ano) { return numero ? 'RW nº ' + numero + '/' + ano : 'Troca'; },
        trocaNoLugar: function (cumpre, noLugarDe) { return cumpre + ' no lugar de ' + noLugarDe; },
        trocaDia: function (data, horas) { return data + ', ' + horas; },
        trocaDoc: function (numero, ano, parteNumero, parteAno) {
          return 'RW nº ' + numero + '/' + ano + (parteNumero ? ', Parte nº ' + parteNumero + '/' + parteAno : ', sem Parte');
        },
        trocaVolta: function (data, horas, militar) { return 'Em ' + data + (horas ? ', ' + horas : '') + ', o ' + militar + ' volta ao serviço.'; },
        trocaDeixa: function (data, sai, volta) { return 'Em ' + data + ', o ' + sai + ' sai do dia e o ' + volta + ' continua de folga.'; },
        trocaSaldo: function (deve, horas, a) { return 'O ' + deve + ' fica devendo ' + horas + ' ao ' + a + '.'; },
        trocaSemSaldo: 'Não fica saldo de horas entre eles.',
        trocaBanco: function (quem, horas, negativo) { return 'O banco de horas do ' + quem + ' perde ' + horas + (negativo ? ' e fica negativo.' : '.'); },
        trocaSemMudanca: 'A troca continua valendo, sem saldo e sem desconto.',
        /* quem sai está no dia duas vezes no mesmo horário: a folga do Banco de horas e do Nenhum o tiraria dos dois lugares
           (a mesma frase da recusa do banco) */
        trocaDuasVezes: function (militar) {
          return 'O ' + militar + ' está neste dia duas vezes no mesmo horário, e a folga tiraria ele dos dois lugares. Para tirar só desta troca, use o Saldo de horas.';
        },
        trocaConflito: function (tipo, quem, data) {
          var t = { ferias: 'está de férias', afastado: 'está de licença ou dispensa', duas_unidades: 'fica em duas unidades ao mesmo tempo',
            sobreposicao: 'fica com dois serviços no mesmo horário' };
          return 'O ' + quem + ' ' + (t[tipo] || 'tem outro compromisso') + ' em ' + data + '.';
        },
        escolhaFazer: 'Escolha o que fazer',
        escolhaTroca: 'Escolha a troca',
        escolhaHoras: 'Escolha para onde vão as horas',
        confirmarCancelamento: 'Confirmar cancelamento',
        erroRemover: 'O horário que sai precisa ficar dentro do serviço que ele tem no dia.',
        /* Cancelar a troca, a caixa 2 da linha riscada (escalas-celula-cancelar-troca.js): o RW e os militares, o Todos
           os dias, cada militar com os dias em que trabalha (com dois militares, no lugar de quem vai no título; com
           mais, em cada dia) e a nota quando o documento sai inteiro */
        cancelarTrocaCom: function (rw, nomes) { return rw + ', entre ' + lista('o', nomes) + '. Marque os dias que saem da troca.'; },
        cancelarTrocaTodos: 'Todos os dias',
        cancelarTrocaQuem: function (quem, noLugarDe) { return quem + ' trabalha' + (noLugarDe ? ' no lugar do ' + noLugarDe : ''); },
        cancelarTrocaDia: function (dia, noLugarDe, horas, este) {
          return dia + (noLugarDe ? ', no lugar do ' + noLugarDe : '') + (horas ? ', ' + horas : '') + (este ? ', este dia' : '');
        },
        cancelarTrocaPassou: 'Este dia já passou. Para mudar, use o Remover deste dia, no painel do dia.',
        cancelarTrocaSemSaldo: 'Sem as trocas deste documento, nenhuma hora fica a pagar por ele.',
        /* o Qual troca (mais de uma troca dele no dia): a frase de cima (entrou: ele está no dia por elas; senão, o
           serviço dele foi trocado) e uma bolinha por troca */
        cancelarTrocaVezes: function (militar, n, entrou) {
          var vezes = n === 2 ? 'duas' : n === 3 ? 'três' : String(n);
          return entrou ? 'O ' + militar + ' está neste dia por ' + vezes + ' trocas.'
            : 'O serviço do ' + militar + ' foi trocado ' + vezes + ' vezes neste dia.';
        },
        cancelarTrocaOpcao: function (outros, rw) { return 'Com ' + lista('o', outros) + ', ' + rw; },
        /* a linha do cancelamento na lista do rodapé (escalas-rascunho-trocas.js): a troca, as várias trocas do registro
           (o documento inteiro) ou só alguns dias dele; a do registro alterado no painel da troca (escalas-editar-troca.js) */
        alterarTrocasRodape: function (rw) { return 'Alterar as trocas do ' + rw; },
        cancelarTrocaRodape: function (a, b, rw) { return 'Cancelar a troca do ' + a + ' com o ' + b + ', ' + rw; },
        cancelarTrocasRodape: function (nomes, rw) { return 'Cancelar as trocas do ' + rw + ', entre ' + lista('o', nomes); },
        cancelarTrocaDiasRodape: function (dias, rw) {
          return dias.length === 1 ? 'Cancelar o dia ' + dias[0] + ' da troca do ' + rw
            : 'Cancelar ' + dias.length + ' dias da troca do ' + rw + ': ' + juntarComE(dias);
        },
        cancelarTrocaNaoVale: 'Esta troca não está mais valendo. Abra o painel do dia para ver como ele está.'
      },
      /* Mudar o dia do serviço (o menu Editar o dia; escalas-painel-mudar-dia.js): a lista Quem, o mês em miniatura, o
         horário, o Onde fica e os avisos */
      mudarDia: {
        /* o dia novo com alteração não salva (o rascunho de vários dias): ela é gravada antes; estagio = o Mudar o dia do
           estágio */
        salveAntes: function (dia, estagio) {
          return 'Salve as alterações de ' + dia + ' antes de mudar ' + (estagio ? 'o estágio' : 'o serviço') + ' para esse dia.';
        },
        grupoCiclo: 'De serviço pela guarnição',
        grupoTroca: 'Por troca',
        grupoNao: 'Não dá para mudar por aqui',
        ninguem: 'Ninguém de serviço pela guarnição ou por troca neste dia',
        /* quem não muda por aqui e o caminho certo */
        naoExtra: 'Está de extra. Mude pela Extrajornada.',
        naoPontual: 'É pontual. Tire pelo Remover deste dia e ponha no outro dia pelo Editar o serviço do dia.',
        naoRemanejado: 'Está remanejado neste dia. Devolva antes, pelo Remover deste dia.',
        naoMudou: function (de) { return 'Veio de ' + de + '. Para mudar de novo, use o lápis dele.'; },
        naoOutraUnidade: 'É de outra unidade neste dia.',
        /* o serviço que muda; veio = o dia de antes de quem já mudou de dia (o Muda para outra data) */
        servico: function (data, periodos, troca, veio) {
          return 'De serviço em ' + data + (veio ? ', que veio de ' + veio + ', ' : (troca ? ' por troca, ' : ' pela guarnição, ')) + periodos + '.';
        },
        /* o estágio que muda (o Mudar o dia do estágio): "Estágio de 18/12, das 08h às 08h." */
        estagio: function (data, periodos) { return 'Estágio de ' + data + ', ' + periodos + '.'; },
        mes: function (mes, ano) { return mes + ' de ' + ano; },
        /* embaixo do campo do Para qual dia: a situação dele no dia escolhido (a folga em volta, ou as horas seguidas sem
           ela) e as vagas sem ninguém no dia */
        diaPode: 'Pode, com folga antes e depois.',
        diaSeguidas: function (horas) { return 'Emenda com outro serviço: ' + horas + ' horas seguidas.'; },
        diaVagas: function (n) { return n === 1 ? '1 vaga sem ninguém no dia.' : n + ' vagas sem ninguém no dia.'; },
        parte: function (para, horas, de, resto) {
          return 'Em ' + para + ', ele entra no mesmo horário, ' + horas + '.' + (resto ? ' Em ' + de + ', continua de serviço ' + resto + '.' : '');
        },
        /* o que o banco conferiu: o dia de antes abaixo do mínimo ("o 2ºPEL", "a ABT-01") */
        quemUnidade: function (unidade) { return artigo(unidade) + ' ' + unidade; },
        quemPosto: function (posto, feminino) { return (feminino ? 'a ' : 'o ') + posto; },
        abaixoMinimo: function (quem, pessoas, data, minimo, dia) {
          return 'Sem ele, ' + quem + ' fica com ' + pessoas + ' em ' + data + ', abaixo do mínimo de ' + minimo
            + '. Dá para salvar, e o dia ' + dia + ' fica com o erro até alguém entrar.';
        }
      },
      seletorMotivo: {
        regra: function (alvo) { return 'Regra: não pode ' + alvo; },
        impedido: 'Não pode nesta função neste dia',
        cnh: function (cnh) { return 'Sem a CNH ' + cnh; }
      },
      /* dia sem ninguém de serviço na unidade */
      semDistribuicao: 'Sem distribuição neste dia.',
      alteracoesNaoSalvas: function (n) { return n === 1 ? '1 alteração não salva' : n + ' alterações não salvas'; },
      /* com o rascunho em mais de um dia, depois da conta: "5 alterações não salvas em 3 dias" */
      emDias: function (n) { return 'em ' + n + ' dias'; },
      /* a lista das alterações não salvas, no botão da conta do rodapé largo (escalas-rodape-alteracoes.js): o título de
         cada dia, a linha de cada parte com a conta e a do dia ainda sem as frases */
      rodapeLista: {
        dia: function (data, unidade) { return unidade ? data + ' · ' + unidade : data; },
        parte: function (nome, n) { return nome + ': ' + (n === 1 ? '1 alteração' : n + ' alterações'); },
        guarnicoes: 'Guarnições',
        sobreaviso: 'Sobreaviso',
        extrajornada: 'Extrajornada',
        afastamentos: 'Afastamentos',
        opVerao: 'Operação Verão',
        semMudarNinguem: function (n) { return (n === 1 ? '1 alteração' : n + ' alterações') + ', e todos continuam nas mesmas funções.'; },
        abrirDia: function (n) { return (n === 1 ? '1 alteração' : n + ' alterações') + '. Abra o dia para ver as mudanças.'; },
        diaAberto: function (n) { return (n === 1 ? '1 alteração' : n + ' alterações') + '. As mudanças aparecem aqui quando a lista do dia ficar pronta.'; }
      },
      /* o Salvar do rodapé largo (as três abas do painel do dia de uma vez): o Cancelar e a recusa */
      painelDescartar: function (n) { return n === 1 ? 'Descartar a alteração não salva?' : 'Descartar as ' + n + ' alterações não salvas?'; },
      painelRecusado: function (erro) { return 'Nada foi salvo. ' + erro; },
      /* o Registrar troca de serviço do menu Editar o dia grava na hora: com mudança não salva, o aviso */
      registrarSalveAntes: 'Salve as alterações antes de registrar a troca.',
      /* "Condutor da AA-01", "Rancheiro do Rancho" */
      funcaoNoPosto: function (funcao, posto, feminino) { return funcao + (feminino ? ' da ' : ' do ') + posto; },
      dasAs: function (hi, hf) { return 'das ' + hi + ' às ' + hf; },
      /* os horários juntos: "das 08h às 14h e das 20h às 08h" ([{ hi, hf }], já no formato curto) */
      dasAsVarios: function (periodos) { return juntarComE(periodos.map(function (p) { return 'das ' + p.hi + ' às ' + p.hf; })); },
      /* uma função do militar na lista do campo de militar do cartão da linha, uma por linha:
         "ABTR-14462 · Condutor, das 08h às 08h" */
      funcaoNaLista: function (posto, funcao, horas) { return lugarNaLista(posto, funcao) + ', ' + horas; },
      /* um lugar do militar nas caixas de marcar do Onde ele já está: "ABTR-14462 · Efetivo" */
      lugarNaLista: lugarNaLista,
      /* dois ou mais militares no mesmo horário numa função de um lugar (o vermelho da função): "Dois condutores no mesmo
         horário nesta viatura: Sub.Ten. Rezende e 2ºSgt. Sergio, das 20h às 08h". onde = nestePosto ou noPosto; sem os
         nomes, a frase acaba no lugar; horas vazias = o dia todo */
      doisNaFuncao: function (funcao, quantos, onde, nomes, horas) {
        var plural = { 'Condutor': 'condutores', 'Chefe de Socorro': 'chefes de socorro', 'Oficial de Área': 'oficiais de área',
          'Rádio Operador': 'rádio operadores', 'Rancheiro': 'rancheiros' }[funcao];
        var qt = ['', '', 'Dois', 'Três', 'Quatro', 'Cinco'][quantos] || String(quantos);
        return (plural ? qt + ' ' + plural : qt + ' militares como ' + funcao) + ' no mesmo horário ' + onde
          + (nomes && nomes.length ? ': ' + juntarComE(nomes) : '') + (horas ? ', ' + horas : '');
      },
      /* o lugar na dica do rótulo da função, pelo tipo do posto */
      nestePosto: { viatura: 'nesta viatura', instalacao: 'nesta instalação' },
      /* o lugar na linha do alto: "na ABTR-14462", "no Rancho" */
      noPosto: function (posto, feminino) { return (feminino ? 'na ' : 'no ') + posto; },
      formBotaoAplicar: 'Aplicar',
      ninguemEncontrado: 'Ninguém encontrado.',
      /* o efeito da escolha numa frase: "Sd. Godoy fica sem função das 14h às 20h, e o Sd. Tavares fica sem função das 08h às 14h." */
      avisoSemFuncao: function (militar, hi, hf) { return militar + ' fica sem função das ' + hi + ' às ' + hf; },
      avisoEfeito: function (partes) {
        var t = partes.length > 1 ? partes.slice(0, -1).join(', ') + ', e ' + partes[partes.length - 1] : partes[0];
        return t.charAt(0).toUpperCase() + t.slice(1) + '.';
      },
      /* Chefe de Socorro e Oficial de Área: o mais antigo assume sozinho */
      assumeChefe: function (militar, atual) {
        return militar + ' é a praça mais antiga do dia: assume o Chefe de Socorro automaticamente nesse horário.'
          + (atual ? ' ' + atual + ' deixa de ser o Chefe.' : '');
      },
      assumeOficial: function (militar, atual) {
        return militar + ' é o oficial mais antigo do dia: assume o Oficial de Área automaticamente nesse horário.'
          + (atual ? ' ' + atual + ' deixa de ser o Oficial de Área.' : '');
      },
      /* listas do Quem: o que já ocupa o dia de quem tem horas livres ("Extra das 08h às 02h") */
      ocupadoNoDia: function (lista) {
        var nome = { servico: 'serviço', extra: 'extra', pontual: 'pontual', troca: 'troca', folga: 'folga' };
        var partes = lista.map(function (p) { return (nome[p.tipo] || nome.servico) + ' das ' + p.hi + ' às ' + p.hf; });
        var t = partes.length > 1 ? partes.slice(0, -1).join(', ') + ' e ' + partes[partes.length - 1] : partes[0];
        return t.charAt(0).toUpperCase() + t.slice(1);
      },
      /* a extra por cima da folga (a página Folgas): faixas = [['08h', '08h'], ...] */
      cancelarFolgaExtra: function (faixas) {
        return 'Ele tem extra neste dia, ' + faixas.map(function (f) { return 'das ' + f[0] + ' às ' + f[1]; }).join(' e ') + ': fica de serviço e de extra no mesmo horário.';
      },
      /* de extra e na escala comum (ou num posto da Op. Verão) ao mesmo tempo: a dica da linha na célula e a nota vermelha
         embaixo da barra */
      extraServicoDica: 'De extra e na escala comum ao mesmo tempo',
      extraOpVeraoDica: 'De extra e na Op. Verão ao mesmo tempo',
      extraServico: {
        /* onde mais ele está: na escala comum, na Op. Verão ou, com os dois casos na nota, um ou outro */
        lugar: function (comum, opVerao) {
          return comum && opVerao ? 'na escala comum ou na Op. Verão' : opVerao ? 'na Op. Verão' : 'na escala comum';
        },
        um: function (nome, lugar) { return nome + ' está de extra e ' + lugar + ' ao mesmo tempo.'; },
        varios: function (nome, outros, lugar) { return nome + ' e mais ' + outros + (outros === 1 ? ' militar estão' : ' militares estão') + ' de extra e ' + lugar + ' ao mesmo tempo.'; },
        quando: function (dia, faixas, unidade) {
          return 'Em ' + dia + ', ' + faixas.map(function (f) { return 'das ' + f[0] + ' às ' + f[1]; }).join(' e ') + (unidade ? ', no ' + unidade : '') + '.';
        },
        dias: function (dias) { return 'Em ' + (dias.length > 1 ? dias.slice(0, -1).join(', ') + ' e ' + dias[dias.length - 1] : dias[0]) + '.'; },
        nomes: 'Os nomes estão em vermelho na escala.'
      },
      /* o sobreaviso da companhia: a dica do ícone na grade, o que falta, o porquê do nome em amarelo, o menu do lápis, a
         lista do Militar (os grupos e o que vai à direita de cada nome) e o título da linha aberta */
      sobreaviso: {
        dica: 'Sobreaviso',
        /* o título da caixa com quem está no dia */
        noDia: 'De sobreaviso',
        /* a página Sobreaviso sem nenhuma unidade com sobreaviso na tela; o Imprimir dela: o título do alto da folha e o
           começo do nome do arquivo */
        paginaVazia: 'As unidades escolhidas não têm sobreaviso.',
        impressao: { titulo: 'Sobreaviso', arquivo: 'Sobreaviso' },
        falta: function (n) { return n === 1 ? 'Falta 1 no sobreaviso' : 'Faltam ' + n + ' no sobreaviso'; },
        conflito: {
          servico: 'Sobreaviso, mas de serviço neste dia',
          ferias: 'Sobreaviso, mas de férias neste dia',
          licenca: 'Sobreaviso, mas de licença neste dia',
          dispensa: 'Sobreaviso, mas dispensado neste dia',
          missao: 'Sobreaviso, mas em missão neste dia',
          viagem: 'Sobreaviso, mas em viagem neste dia'
        },
        /* a dica do cadeado de quem o administrador pôs ou mudou (o sobreaviso não guarda quem foi) */
        fixado: 'Fixado pelo adm',
        /* os grupos da lista do Militar (podem: a companhia que não divide o sobreaviso entre antigos e modernos) */
        grupos: { antiga: 'Mais antigos', moderna: 'Mais modernos', podem: 'Podem neste dia', nao_podem: 'Não podem neste dia' },
        /* o último sobreaviso de quem pode entrar e quantos dias até o dia aberto */
        ultimo: function (dia, n) { return dia ? 'Último em ' + dia + ' (' + n + (n === 1 ? ' dia)' : ' dias)') : 'Nunca esteve de sobreaviso'; },
        /* a dica do nome na aba Militares da página Sobreaviso: a conta até hoje */
        contaMilitar: function (feitos, justo, desde) {
          return 'Fez ' + feitos + ' desde ' + desde + '; o justo é ' + String(justo).replace('.', ',') + '.';
        },
        motivo: {
          ja_esta: function () { return 'Já está de sobreaviso neste dia'; },
          servico: function () { return 'De serviço neste dia'; },
          ferias: function (ate) { return 'Férias até ' + ate; },
          licenca: function (ate) { return 'Licença até ' + ate; },
          dispensa: function (ate) { return 'Dispensa até ' + ate; },
          missao: function (ate) { return 'Missão até ' + ate; },
          viagem: function (ate) { return 'Viagem até ' + ate; }
        },
        carregando: 'Carregando…',
        semNinguem: 'Ninguém pode ficar de sobreaviso neste dia',
        filtroVazio: 'Ninguém encontrado.',
        falhaLista: 'Não foi possível carregar a lista. Feche e tente de novo.'
      },
      /* embaixo do prefixo, na troca de viatura com data */
      noLugarDe: 'No lugar da {prefixo} até {data}',
      /* a viatura no painel do dia (escalas-painel-viatura.js e -perguntas.js): o selo ao lado do nome, a linha embaixo
         dele, o motivo do item apagado do menu, os subtítulos das perguntas, as frases de erro e as da lista do rodapé */
      viatura: {
        seloTemporaria: 'Temporária até {data}',
        seloTemporariaDesde: 'Temporária desde {data}',
        seloFora: 'Fora da escala até {data}',
        seloForaDesde: 'Fora da escala desde {data}',
        noLugarDa: 'No lugar da {prefixo}',
        jaEntra: 'A {prefixo} já entra de {inicio} a {fim}',
        jaEntraDia: 'A {prefixo} já entra em {data}',
        jaEntraSem: 'A {prefixo} já entra em {inicio}, por tempo indeterminado',
        outraMudanca: 'A {viatura} tem outra mudança marcada em {data}',
        limite: 'Só dá para mudar a partir de {data}',
        comGente: 'Tire antes quem está nela',
        subPorNoLugar: 'No lugar da {viatura}.',
        subTirar: '{viatura}. Quem estaria nela vai para os outros postos.',
        subPeriodoTemporaria: '{prefixo} no lugar da {viatura}.',
        subPeriodoFora: '{viatura} fora da escala.',
        /* o Período sem o fim que não vale (outra mudança da viatura vem depois) */
        fimPreciso: 'Escolha o fim: a {viatura} tem outra mudança marcada em {data}.',
        subMudarTemporaria: 'No lugar da {viatura}, de {inicio} a {fim}.',
        subMudarTemporariaDia: 'No lugar da {viatura}, só em {data}.',
        subMudarTemporariaSem: 'No lugar da {viatura}, desde {inicio}, por tempo indeterminado.',
        subAdicionar: 'Só em {dia}. Ela começa com o Condutor e o Efetivo vazios, e você põe quem vai.',
        subPrefixoDia: 'Só em {dia}.',
        prefixoInvalido: 'Prefixo inválido (use LETRAS-NÚMERO, ex.: ABT-01).',
        mesmoPrefixo: 'Use outro prefixo: este é o da própria viatura.',
        dataInvalida: 'Escolha a data.',
        dataAntes: 'Escolha uma data a partir de {data}.',
        dataDepois: 'Escolha uma data antes de {data}.',
        /* a lista das alterações do rodapé largo */
        fraseTemporaria: '{prefixo} (CNH {cnh}) no lugar da {viatura}, {periodo}',
        fraseFora: '{viatura} fora da escala, {periodo}',
        fraseVoltaViatura: 'A {viatura} volta em {data}',
        fraseVoltaEscala: 'A {viatura} volta à escala em {data}',
        fraseCancelaTemporaria: 'A {prefixo} não entra mais no lugar da {viatura}',
        fraseCancelaFora: 'A {viatura} não sai mais da escala',
        fraseSoNesteDia: '{prefixo} (CNH {cnh}), só neste dia',
        fraseMudaPrefixo: 'A {viatura} passa a ser {prefixo} (CNH {cnh}), só neste dia',
        fraseRemovidaDia: 'A {prefixo} sai deste dia',
        periodoDia: 'só em {data}',
        periodoAte: 'de {inicio} a {fim}',
        periodoSem: 'desde {inicio}, por tempo indeterminado'
      },
      /* o título que abre o menu do bloco no painel do dia (escalas-painel.js › menuNoTitulo): o que o menu faz, na dica
         do nome e do lápis e no nome lido pelo leitor de tela */
      titulo: {
        viatura: function (nome) { return 'Editar a viatura ' + nome; },
        posto: function (nome) { return 'Editar o posto ' + nome; },
        sobreaviso: 'Editar o sobreaviso',
        opVerao: 'Editar a Operação Verão',
        observacoes: 'Editar as observações',
        extra: 'Editar a extrajornada',
        estagiarios: 'Editar os estagiários',
        /* os grupos da lista Militares do dia (escalas-painel-militares.js), os mesmos itens do Editar */
        guarnicao: function (letra) { return 'Adicionar militar à guarnição ' + (letra || 'do dia'); },
        troca: 'Registrar troca de serviço',
        pontual: 'Editar quem está de serviço',
        remanejado: 'Remanejar militar'
      },
      /* o nome da função no painel do dia, para quem edita (escalas-painel-editar.js › nomeQueEdita): a dica diz o que o
         clique faz (abrir o Editar os militares ou, na viatura nova, tirar o lugar vazio da função) */
      nomeFuncao: {
        editar: function (funcao) { return 'Editar o ' + funcao; },
        fecharVazio: function (funcao) { return 'Remover o lugar vazio do ' + funcao; }
      },
      /* o Editar os militares (escalas-painel-posto-militares.js): o campo de cada função */
      postoMilitares: {
        adicionar: function (funcao) { return 'Adicionar ' + funcao.toLowerCase(); }
      },
      /* linha da cadeira vazia (sem ninguém), no lugar do nome do militar */
      /* a cadeira vazia; 'aberta' = a função que o administrador abriu sem ninguém (em cinza, não é erro) */
      vagaVazia: function (motivo) { return motivo === 'aberta' ? 'Vazio' : motivo === 'trava' ? 'Sem solução automática' : (motivo === 'habilitado' ? 'Vazio por falta de habilitado' : 'Vazio por falta de efetivo'); },
      /* dica do ícone do militar de outra unidade: "Do 2ºPEL" / "Da 2ªCIBM" */
      deOutraUnidade: function (nome) { return (/ª/.test(nome || '') ? 'Da ' : 'Do ') + (nome || ''); },
      /* dica do ícone do militar remanejado: "Remanejado do 2ºPEL, só neste dia" */
      remanejadoDe: function (nome) { return 'Remanejado d' + artigo(nome) + ' ' + (nome || '') + ', só neste dia'; },
      /* dica do ícone da mudança de dia: "Mudou de dia: veio de 12/11" (o dia novo) e "Mudou de dia: foi para 13/11" (o
         de antes); e o texto que vai no lugar do horário em De folga */
      mudouDeDiaDe: function (de) { return 'Mudou de dia: veio de ' + de; },
      mudouDeDiaPara: function (para) { return 'Mudou de dia: foi para ' + para; },
      passouPara: function (para) { return 'Mudou para ' + para; },
      /* a dica do militar na grade (escalas-celula-dica.js): por que a linha está na escala, uma frase por linha da dica (a
         mudança de dia, a saída da guarnição e o serviço e a extra juntos usam as frases de cima) */
      dica: {
        guarnicao: function (letra) { return 'Guarnição' + (letra ? ' ' + letra : ''); },
        entrada: function (letra) { return 'Entrada na guarnição' + (letra ? ' ' + letra : ''); },
        ultimo: function (letra) { return 'Último serviço na guarnição' + (letra ? ' ' + letra : ''); },
        troca: function (com, parte, rw) {
          return 'Troca de serviço' + (com ? ' com ' + com : '') + (parte ? ', Parte nº ' + parte : '') + (rw ? ', RW nº ' + rw : '');
        },
        /* no alto do menu do nome (escalas-celula-alto.js): a troca numa frase só, de quem entrou e de quem saiu */
        trocaCom: function (com) { return com.length ? 'Troca com ' + juntarComE(com) : 'Troca de serviço'; },
        saiuPorTroca: function (com) { return 'Saiu por troca' + (com.length ? ' com ' + juntarComE(com) : ''); },
        folga: function (motivo) { return 'Folga' + (motivo ? ', motivo: ' + motivo : ''); },
        pontual: 'Adicionado somente nesse dia',
        /* o estagiário (Ajustes › Estágios) */
        estagio: 'Estágio, adicionado somente nesse dia',
        extra: 'Extrajornada',
        veio: function (de) { return de ? 'Veio d' + artigo(de) + ' ' + de + ' nesse dia' : 'Veio de outra unidade nesse dia'; },
        foi: function (para) { return para ? 'Foi para ' + artigo(para) + ' ' + para + ' nesse dia' : 'Foi para outra unidade nesse dia'; },
        /* só uma parte do serviço foi ou veio ("das 08h às 20h") */
        foiParte: function (para, faixa) { return (para ? 'Foi para ' + artigo(para) + ' ' + para : 'Foi para outra unidade') + ' ' + faixa; },
        veioParte: function (de, faixa) { return (de ? 'Veio d' + artigo(de) + ' ' + de : 'Veio de outra unidade') + ' ' + faixa; },
        /* quem fica nas duas unidades, na dele (antes de salvar, a outra ainda não tem nome) */
        tambem: function (para) { return para ? 'Também n' + artigo(para) + ' ' + para + ' nesse dia' : 'Também em outra unidade nesse dia'; },
        /* o militar do grupo Fora da escala (o operacional da unidade sem guarnição), com o motivo: a saída à mão, a volta de
           um afastamento (de férias ou de outro), a transferência para cá ("chegou do 1ºPEL em 10/11") ou ainda sem
           guarnição; e, embaixo, a entrada marcada */
        fora: 'Fora da escala: ainda sem guarnição',
        foraUltimo: function (data) { return 'Fora da escala: último serviço na guarnição em ' + data; },
        foraSaiu: function (data) { return 'Fora da escala: saiu da guarnição em ' + data; },
        foraVoltou: function (data, ferias) { return 'Fora da escala: voltou ' + (ferias ? 'de férias' : 'de afastamento') + ' em ' + data; },
        foraChegou: function (de, data) { return 'Fora da escala: chegou ' + (de ? 'd' + artigo(de) + ' ' + de + ' ' : '') + 'em ' + data; },
        entraNa: function (letra, data) { return (letra ? 'Entra na guarnição ' + letra : 'Entra na escala') + ' em ' + data; }
      },
      /* os grupos da célula da Escala (escalas-celula-grupos.js): a dica da linha tracejada diz o grupo de baixo */
      grupoCelula: { guarnicao: 'Guarnição', troca: 'Trocas', pontual: 'Pontual', remanejado: 'Remanejados', extra: 'Extrajornada',
        estagio: 'Estágio', sobreaviso: 'Sobreaviso', 'op-verao': 'Operação Verão', viagem: 'Autorização de viagem',
        fora: 'Fora da escala' },
      /* o título de quem não está em nenhum posto, com quantos (Op. Verão e Estágios, o .escala-mes-posto--sem) */
      semPosto: function (n) { return 'Sem posto (' + n + ')'; },
      /* no lugar do horário de quem está fora da escala: a entrada na guarnição já marcada; o amarelo (a volta de um
         afastamento ou a saída pelo Remover da guarnição há até 5 dias) e o vermelho sem a entrada marcada */
      entraEm: function (data) { return 'Entra em ' + data; },
      foraDaEscala: 'Fora da escala',
      /* a autorização de viagem na grade (o grupo dela, com o filtro): no lugar do horário, até quando; a dica, com os
         destinos; a nota vermelha de quem é escolhido para entrar num dia em que tem autorização de viagem (não impede) */
      viagemAte: function (data) { return 'Viagem até ' + data; },
      dicaViagem: function (data, destinos) {
        return 'Autorização de viagem até ' + data + '\n' + RosterWork.mensagens.afastamentos.viagem.destinos(destinos) + '\nSó sai do sobreaviso';
      },
      viagemNoDia: function (destinos) { return 'Está com autorização de viagem neste dia (' + juntarComE(destinos || []) + ').'; },
      listaDestinos: function (destinos) { return juntarComE(destinos || []); },
      /* o Adicionar neste dia de quem está fora da escala, sem horas livres no dia (escalas-celula-fora.js) */
      foraSemHoras: 'Este militar não tem horas livres neste dia.',
      /* o Horário e onde fica do estagiário que entra (escalas-estagio-onde-fica.js): o nome do horário do dia sem turno igual
         (também com mais de um horário) e a dica do turno fora das horas livres dele */
      horarioPersonalizado: 'Personalizado',
      foraDasHorasLivres: 'Fora das horas livres dele neste dia.',
      /* Observações do dia (notas do admin, trocas, folgas, outra unidade, remanejados) — o banco manda os dados, aqui vira texto */
      observacoesTitulo: 'Observações',
      /* o Copiar do título da caixa: a dica depois de copiar e o aviso quando o navegador não deixa */
      observacoesCopiado: 'Copiado',
      observacoesFalhaCopiar: 'Não foi possível copiar. Tente de novo.',
      /* os grupos, na ordem fixa em que aparecem */
      observacoesGrupos: { admin: 'Administração', troca: 'Trocas', folga: 'Folgas', outra_unidade: 'De outra unidade', remanejado: 'Remanejados',
        mudanca: 'Mudanças de dia' },
      observacaoLimite: 200,
      observacaoTexto: function (o) {
        function hh(t) { return t ? (String(t).slice(3) === '00' ? String(t).slice(0, 2) + 'h' : t) : ''; }
        function quem(g, n) { return ((g ? g + ' ' : '') + (n || '')).trim(); }
        /* "das 08h às 09h", "das 08h às 09h e das 10h às 11h", "das 08h às 09h, das 10h às 11h e das 14h às 15h" */
        function periodos(lista) {
          var t = lista.map(function (p) { return 'das ' + hh(p.hi) + ' às ' + hh(p.hf); });
          return t.length > 1 ? t.slice(0, -1).join(', ') + ' e ' + t[t.length - 1] : t[0];
        }
        if (o.classe === 'admin') return o.texto || '';
        if (o.classe === 'outra_unidade') {
          var de = (/ª/.test(o.de_unidade || '') ? 'da ' : 'do ') + (o.de_unidade || '');
          if (o.hi === o.hf) return quem(o.grad, o.nome) + ' veio ' + de + '.';
          return quem(o.grad, o.nome) + ' veio ' + de + ' das ' + hh(o.hi) + ' às ' + hh(o.hf) + '.';
        }
        if (o.classe === 'remanejado') {
          var noHorario = o.hi === o.hf ? '' : ', das ' + hh(o.hi) + ' às ' + hh(o.hf);
          if (o.fica) {
            return quem(o.grad, o.nome) + ' está n' + artigo(o.de_unidade) + ' ' + (o.de_unidade || '') + ' e n' + artigo(o.para_unidade) + ' '
              + (o.para_unidade || '') + noHorario + ', por remanejamento.';
          }
          return quem(o.grad, o.nome) + ' foi remanejado d' + artigo(o.de_unidade) + ' ' + (o.de_unidade || '') + ' para '
            + artigo(o.para_unidade) + ' ' + (o.para_unidade || '') + noHorario
            + (o.automatico ? ' pelo sistema, porque não há oficial de serviço.' : '.');
        }
        /* mudança de dia: aparece nos dois dias, com o horário quando é só uma parte do serviço */
        if (o.classe === 'mudanca') {
          return quem(o.grad, o.nome) + ' mudou o dia de serviço de ' + (o.de || '') + ' para ' + (o.para || '')
            + (o.hi === o.hf ? '' : ', das ' + hh(o.hi) + ' às ' + hh(o.hf)) + '.';
        }
        /* folga: com o motivo escrito no Dar folga, ele vem no fim ("Motivo: Dispensa.") */
        if (o.classe === 'folga') {
          var motivo = String(o.motivo || '').trim();
          var comMotivo = motivo ? ' Motivo: ' + motivo + (/[.!?]$/.test(motivo) ? '' : '.') : '';
          if (o.dia_inteiro || o.hi === o.hf) return quem(o.grad, o.nome) + ' está de folga o dia todo.' + comMotivo;
          return quem(o.grad, o.nome) + ' está de folga das ' + hh(o.hi) + ' às ' + hh(o.hf) + '.' + comMotivo;
        }
        /* troca: quem cumpre a escala de quem, os períodos (serviço inteiro: sem período) e a parte do E-protocolo
           (só quando a troca tem o número); cada dia é uma troca, sem citar outro dia */
        var todos = o.periodos || [];
        var comHora = todos.filter(function (p) { return p.hi && p.hf; });
        var inteiro = !comHora.length || comHora.length < todos.length;
        return quem(o.cobre_grad, o.cobre_nome) + ' cumpre a escala de serviço do ' + quem(o.saiu_grad, o.saiu_nome)
          + (inteiro ? '' : ', no período ' + periodos(comHora))
          + (o.parte_numero ? ', conforme a Parte nº ' + o.parte_numero + '/' + o.parte_ano : '') + '.';
      },
      /* Como a escala foi feita (o botão do painel do dia e o clique no nome da função; escalas-painel-como.js): as frases
         dos motivos que o banco manda (escala_como_foi_feita), só com os fatos da escala e das regras */
      como: {
        titulo: function (data) { return 'Como a escala de ' + data + ' foi feita'; },
        salveAntes: 'Salve as alterações antes de ver como a escala foi feita.',
        erro: 'Não foi possível ler como a escala foi feita. Tente de novo.',
        /* "08h"; "08:30" fica como está */
        hora: function (t) { return t ? (String(t).slice(3) === '00' ? String(t).slice(0, 2) + 'h' : String(t)) : ''; },
        horario: function (hi, hf) {
          var h = RosterWork.mensagens.escala.como.hora;
          return hi === hf ? 'o dia todo' : 'das ' + h(hi) + ' às ' + h(hf);
        },
        /* "Efetivo (ABTR-14462)"; vários: "Efetivo (ABTR-14462) e Rancheiro (Rancho)" */
        lugares: function (lista) {
          return (lista || []).map(function (o) { return o.funcao + ' (' + o.posto + ')'; }).join(' e ');
        },
        /* "Cb. Ulysses, Condutor (AA-0020); Sd.1ªCl. Rosso, Rádio Operador (Central de Operações)" */
        pessoasOnde: function (lista) {
          var L = RosterWork.mensagens.escala.como.lugares;
          return (lista || []).map(function (x) { return x.quem + ', ' + L(x.onde); }).join('; ');
        },
        servico: function (hi, hf, n) {
          var h = RosterWork.mensagens.escala.como.hora;
          return (hi === hf ? 'O dia todo' : 'Das ' + h(hi) + ' às ' + h(hf)) + ': ' + n + (n === 1 ? ' militar.' : ' militares.');
        },
        minimo: function (n) { return 'O mínimo da unidade é ' + n + '.'; },
        /* a frase de uma pessoa: na sub-tela com a função na frente ("Condutor (ABTR-14462): 2ºSgt. Bravo, das 08h às
           20h. ..."), na caixa da função sem ela, ou só com o nome da função quando o rótulo junta duas */
        pessoa: function (inicio, p, frases) {
          var C = RosterWork.mensagens.escala.como;
          return (inicio ? inicio + ': ' : '') + p.grad + ' ' + p.nome + ', ' + C.horario(p.hi, p.hf) + '.' + (frases ? ' ' + frases : '');
        },
        /* uma frase por motivo (o código do banco); null = sem frase (o Efetivo tem a regra fixa da caixa) */
        motivo: function (m) {
          var C = RosterWork.mensagens.escala.como;
          var h = C.hora;
          switch (m.codigo) {
            case 'mais_antigo': return 'O mais antigo de serviço.';
            case 'oficial_area': return 'O oficial de serviço da companhia.';
            case 'troca': return m.saiu ? 'Cumpre o serviço do ' + m.saiu + ', pela troca.' : 'Está no serviço por uma troca.';
            case 'extra': return 'De extrajornada.';
            case 'pontual': return 'Adicionado neste dia.';
            case 'de_unidade': return 'Vem de outra unidade' + (m.unidade ? ' (' + m.unidade + ')' : '') + '.';
            case 'fixado': return 'Colocado pelo administrador.';
            case 'so_pode': return 'Só pode esta função, pela regra dele.';
            case 'entra': return (m.ja_estava ? 'Assume' : 'Entra') + ' às ' + h(m.hora) + (m.no_lugar_de ? ', no lugar do ' + m.no_lugar_de : '') + '.';
            case 'sai': return 'Sai às ' + h(m.hora) + '.';
            case 'passa': return 'Às ' + h(m.hora) + ', passa para ' + C.lugares(m.para) + '.';
            case 'cnh': return 'Tem a CNH da viatura (' + m.cnh + ').';
            case 'chefe_dirige':
              return 'O Chefe de Socorro dirige só quando não há outro habilitado disponível.'
                + ((m.outros || []).length ? ' Os outros com a CNH estão em outras funções: ' + C.pessoasOnde(m.outros) + '.'
                                           : ' Ninguém mais de serviço tem a CNH.');
            case 'grau_funcao':
              /* com "o mais moderno" na linha (sem rodízio), entre os da graduação vem o mais moderno */
              return m.moderno ? 'A função pede o ' + m.grau + ' mais moderno.' : 'A função pede ' + m.grau + (/\.$/.test(m.grau || '') ? '' : '.');
            case 'repete':
              /* quem é de fora da guarnição (troca, Extrajornada, pontual) repete primeiro */
              return m.fora_guarnicao
                ? 'Repete a função do último serviço (' + m.data + '). No rodízio, quem é da guarnição vem primeiro.'
                : 'Repete a função do último serviço (' + m.data + '), por falta de opção.';
            case 'outros_repetiriam':
              return (m.quem || []).map(function (q) { return 'O ' + q.quem + ' fez esta função no último serviço (' + q.data + ').'; }).join(' ');
            case 'acumula':
              /* com a fila (função com rodízio), quem faz é dito pelo motivo da fila, não pela antiguidade */
              return 'Faz junto com o ' + C.lugares([m.cadeira]) + '.'
                + (m.fila ? '' : ((m.mais_modernos || []).length ? ' Os mais modernos: ' + C.pessoasOnde(m.mais_modernos) + '.' : ' É o mais moderno de serviço.'));
            case 'fila': {
              /* a fila da função com rodízio: vai para quem fez há mais tempo (30 dias); no empate, quem é de fora da
                 guarnição, depois o mais antigo ou o mais moderno, como a linha que escolheu pede */
              var nomeFila = m.funcao === 'Rancheiro' ? 'Rancho' : m.funcao;
              var outros = (m.outros || []).map(function (q) { return q.quem + ' em ' + q.data; });
              return 'Na fila do ' + nomeFila + ', era a sua vez: '
                + (m.data ? 'fez pela última vez em ' + m.data + '.' : 'não fez o ' + nomeFila + ' nos últimos 30 dias.')
                + (outros.length ? ' Os outros fizeram depois: ' + juntarComE(outros) + '.' : '')
                + (m.empate ? ' Empatou na fila com o ' + m.empate.quem + '. '
                     + (m.empate.fora ? 'Quem veio de fora da guarnição fica com o ' + nomeFila + '.'
                                      : (m.empate.moderno === false ? 'Fica com o mais antigo.' : 'Fica com o mais moderno.')) : '');
            }
            /* o Efetivo que gira com o rodízio da função que faz junto (o 1º Efetivo do ABTR com o Rancheiro) */
            case 'rodizio_junto': return 'Gira com o rodízio do ' + m.funcao + ', que faz junto.';
            case 'efetivo': return null;
            case 'criterio': return m.tipo === 1 ? 'O mais moderno.' : 'Pela antiguidade.';
            case 'aviso': {
              /* o aviso da linha, com o texto da lista de erros do painel ("rodizio_repetido" → erros.rodizioRepetido) */
              var chave = String(m.aviso || '').replace(/_([a-z])/g, function (x, l) { return l.toUpperCase(); });
              var def = (RosterWork.mensagens.escala.erros || {})[chave];
              return def && def.texto && def.texto.indexOf('{') < 0 ? def.texto + '.' : null;
            }
            default: return null;
          }
        }
      },
      /* Imprimir escala (painel → PDF; escalas-impressao.js e escalas-impressao-pdf.js) */
      impressao: {
        titulo: 'Imprimir escala',
        subtitulo: 'Arquivo em PDF, A4 retrato',
        dataInvalida: 'Data inválida.',
        fimAntesInicio: 'A data final não pode ser antes da inicial.',
        limiteDias: 'Escolha até 31 dias por arquivo.',
        /* a nota do alto ("Será impresso:"): "Escala de 21/10/2026, 2ªCIBM e 2ºPEL." */
        resumo: function (periodo, unidades) { return 'Escala de ' + periodo + ', ' + unidades + '.'; },
        /* "21/10/2026", "21/10 a 27/10/2026" ou, entre dois anos, "28/12/2026 a 03/01/2027" (de e ate em dd/mm/aaaa) */
        periodo: function (de, ate) {
          if (de === ate) return de;
          return de.slice(6) === ate.slice(6) ? de.slice(0, 5) + ' a ' + ate : de + ' a ' + ate;
        },
        /* aviso do painel quando algum dia do período tem erro grave (vermelho) */
        avisoTitulo: function (n) { return n === 1 ? 'Erro grave em 1 dia do período' : 'Erro grave em ' + n + ' dias do período'; },
        avisoDescricao: function (lista) { return lista + '. O PDF sai do jeito que está na escala.'; },
        /* dica do Imprimir do painel do dia desligado: o PDF sai do que está gravado */
        salveAntes: 'Salve as alterações antes de imprimir.',
        /* textos de dentro do PDF */
        pdf: {
          titulo: 'Escala de serviço',
          /* a escala do Dia, no formato dos relatórios (escalas-impressao-pdf.js) */
          tituloDia: 'ESCALA DE SERVIÇO',
          rotuloDia: 'Dia', rotuloUnidade: 'Unidade', rotuloDeServico: 'De serviço',
          militares: function (n) { return n + (n === 1 ? ' militar' : ' militares'); },
          horario: function (ini, fim) { return ini + ' às ' + fim; },
          gerado: function (data, hora) { return 'Gerado em ' + data + ', ' + hora; },
          /* as peças dos relatórios (geral-relatorio-pdf.js): a seção numerada e as Observações */
          secao: function (n, titulo) { return n + '. ' + titulo; },
          observacoes: 'OBSERVAÇÕES',
          semFuncao: 'Sem função definida',
          semDistribuicao: 'Sem distribuição neste dia.',
          continuacao: '(continuação)',
          site: 'www.rosterwork.com',
          pagina: function (n, total) { return 'Página ' + n + ' de ' + total; },
          arquivo: function (periodo, unidade) { return 'Escala ' + (unidade ? unidade + ' ' : '') + periodo + '.pdf'; }
        },
        /* painel e PDF das grades: Agenda, Calendário e Colunas (escalas-impressao-grade.js e -grade-pdf.js) */
        grade: {
          titulos: { agenda: 'Imprimir agenda', calendario: 'Imprimir calendário', 'colunas-dias': 'Imprimir colunas', 'colunas-unidades': 'Imprimir colunas' },
          nomes: { agenda: 'Agenda', calendario: 'Calendário', 'colunas-dias': 'Colunas', 'colunas-unidades': 'Colunas' },
          /* tamanho: a largura da página contínua ('A4', o padrão, ou, com as unidades lado a lado, 'A2', 'A1'...) */
          subtitulo: function (paisagem, continua, tamanho) {
            var lado = paisagem ? ' paisagem' : ' retrato';
            return continua ? 'PDF em página contínua, na largura da ' + (tamanho || 'A4') + lado : 'Arquivo em PDF, A4' + lado;
          },
          /* as datas: "4 a 10 de outubro", "1 a 3, 11 a 17 e 25 a 31 de outubro", "outubro de 2026" */
          trecho: function (inicio, fim) { return inicio === fim ? inicio : inicio + ' a ' + fim; },
          juntar: function (lista) { return lista.length > 1 ? lista.slice(0, -1).join(', ') + ' e ' + lista[lista.length - 1] : (lista[0] || ''); },
          doMes: function (dias, nomeMes) { return dias + ' de ' + nomeMes; },
          comAno: function (texto, ano) { return texto + ' de ' + ano; },
          /* a frase embaixo do período (só quando não sai o mês todo) e o nome de cada botão de semana */
          semanas: function (numeros, datas) {
            var lista = numeros.length > 1 ? numeros.slice(0, -1).join(', ') + ' e ' + numeros[numeros.length - 1] : numeros[0];
            return (numeros.length > 1 ? 'Semanas ' : 'Semana ') + lista + ': ' + datas + '.';
          },
          semanaRotulo: function (n, datas) { return 'Semana ' + n + ', ' + datas; },
          dias: function (n, datas) { return n + (n === 1 ? ' dia: ' : ' dias: ') + datas + '.'; },
          /* a nota do alto ("Será impresso:"): "Calendário de outubro de 2026, 2ªCIBM, 1ºPEL e 2ºPEL, sem filtros." */
          doMesDaTela: function (texto) { return 'de ' + texto; },
          daSemana: function (texto) { return 'da semana de ' + texto; },
          /* anexo: a folha a mais depois da grade, quando sai (a lista dos voluntários da Extrajornada) */
          resumo: function (grade, periodo, unidades, filtros, anexo) {
            var comFiltros = filtros.length ? (filtros.length > 1 ? 'com os filtros ' : 'com o filtro ') + filtros.join('; ') : 'sem filtros';
            return grade + ' ' + periodo + ', ' + unidades + ', ' + comFiltros + (anexo ? ', com ' + anexo : '') + '.';
          },
          longaDemais: 'A página contínua ficou longa demais para os leitores de PDF. Escolha Folhas A4 ou um período menor.',
          arquivo: function (nome, periodo, unidade, prefixo) { return (prefixo || 'Escala') + ' ' + nome.toLowerCase() + ' ' + (unidade ? unidade + ' ' : '') + periodo + '.pdf'; }
        }
      },
      /* Lançar no SYSBM: o bloco do painel do dia (escalas-sysbm.js) e o preenchedor da extensão do Firefox, na tela
         do SYSBM (extensao-sysbm/preencher.js, que leva uma cópia deste arquivo) */
      sysbm: {
        resumo: function (n) { return n === 1 ? '1 linha para lançar.' : n + ' linhas para lançar.'; },
        /* a linha amarela do bloco fechado */
        foraResumo: function (n) { return n === 1 ? '1 pessoa fica de fora do SYSBM.' : n + ' pessoas ficam de fora do SYSBM.'; },
        falhaLer: 'Não foi possível ler a escala. Clique em Enviar para tentar de novo.',
        /* no bloco, no lugar do Enviar: a leitura chegou sem nenhuma linha */
        nadaParaLancar: 'Este dia não tem nada para lançar no SYSBM.',
        juntar: juntarComE,
        comFuncao: function (militar, funcao) { return militar + ' (' + funcao + ')'; },
        semRg: function (nomes) { return 'Sem RG no cadastro, fica de fora: ' + nomes + '.'; },
        semPar: function (nomes) { return 'Função sem par no SYSBM, fica de fora: ' + nomes + '.'; },
        fora: function (nomes) { return 'Da companhia só vai a viatura do Oficial de Área. Fica de fora: ' + nomes + '.'; },
        semFuncao: function (nomes) { return 'Sem função, fica de fora: ' + nomes + '.'; },
        semPostoOpVerao: function (nomes) { return 'Sem posto na Op. Verão, fica de fora: ' + nomes + '.'; },
        enviar: 'Enviar',
        enviado: 'Enviado',
        /* no bloco, depois do Enviar (a extensão abriu a aba do SYSBM e preenche depois do login) */
        instrucao: 'A aba do SYSBM abriu. Faça seu login, se ele pedir, e a extensão preenche a tela de cadastro. Confira e clique em Salvar.',
        falhaEnviar: 'Não foi possível enviar. Tente de novo.',
        /* no bloco, fora do Firefox (o envio é só pela extensão do Firefox) */
        soFirefox: 'Essa funcionalidade está disponível apenas no navegador Mozilla Firefox.',
        /* o Enviar desligado: há mudança deste dia ainda não salva no painel */
        salveAntes: 'Salve as alterações do dia antes de lançar no SYSBM.',        /* no bloco, quando a extensão é instalada com o painel aberto (o Instalar vira o Enviar) */
        extensaoInstalada: 'Extensão instalada. Já pode enviar.',
        /* o termo de responsabilidade, na janela de confirmação antes do primeiro Enviar de cada administrador.
           versao muda JUNTO com o texto e com _sysbm_termo_versao() do banco (todos dão ciência de novo) */
        termo: {
          versao: 2,
          titulo: 'Termo de responsabilidade do envio ao SYSBM',
          itens: [
            'A extensão Roster Work é uma ferramenta de apoio do Roster Work. Ela não é um sistema oficial do CBMPR nem faz parte do SYSBM.',
            'O envio é para quem administra o pelotão no Roster Work e tem permissão para cadastrar a escala no SYSBM, sempre com o próprio login.',
            'A extensão só preenche a tela de cadastro e nunca salva. Você confere cada linha antes de clicar em Salvar e responde pelo que for salvo no SYSBM.',
            'No celular, o botão Salvar do SYSBM vira Voltar para RW e, depois do Salvar e Continuar, você volta ao Roster.',
            'A escala, com nomes, RG e horários, passa do Roster Work para o SYSBM dentro do seu navegador. A extensão não guarda esses dados nem os envia a outro lugar.',
            'Use o envio de acordo com as normas da corporação e do SYSBM. Se algo for preenchido errado, vale a sua conferência antes de salvar.'
          ],
          nota: 'Ao clicar em Concordo, a sua ciência fica registrada com data e hora.',
          concordo: 'Concordo',
          falha: 'Não foi possível registrar a sua ciência. Tente de novo.'
        },
        /* o preenchedor da extensão, na tela do SYSBM (nas janelas do próprio navegador) */
        extensao: {
          naoEhEscala: 'A escala enviada pelo Roster não pôde ser lida. No Roster, clique em Enviar no painel do dia de novo.',
          semMenu: 'O menu do SYSBM não mostrou o Cadastrar da escala. Confira o seu login e clique em Enviar no Roster de novo.',
          demorou: 'O SYSBM não abriu a tela de cadastro da escala. Confira se você ainda está logado e clique em Enviar no Roster de novo.',
          /* no celular (a aba do Roster foi para o SYSBM), o Salvar da tela de cadastro vira este botão */
          voltarRw: 'Voltar para RW',
          voltarConfirmar: 'Voltar para o Roster Work? O que não foi salvo no SYSBM se perde.',
          trocarDia: function (sysbm, roster) {
            return 'A tela de cadastro do SYSBM está no dia ' + sysbm + '. Pesquisar o dia ' + roster + '? O que não foi salvo nesta tela se perde.';
          },
          semAba: function (cidade) { return 'Esta tela do SYSBM não tem a aba de ' + cidade + '.'; },
          pelonumero: function (roster, sysbm) { return roster + ' na ' + sysbm; },
          /* n: { adicionados, ajustados, desmarcados, iguais, semPosto: [], semMilitar: [], pelonumero: [] } */
          resumo: function (aba, n) {
            var linhas = ['Aba ' + aba + ' preenchida.', '',
              'Adicionados: ' + n.adicionados, 'Ajustados: ' + n.ajustados,
              'Desmarcados: ' + n.desmarcados, 'Já estavam certos: ' + n.iguais];
            if (n.pelonumero.length) linhas.push('', 'Viatura com outro prefixo no SYSBM, lançada pelo número: ' + juntarComE(n.pelonumero) + '.');
            if (n.semPosto.length) linhas.push('', 'Viatura, seção ou PGV sem par no SYSBM, lance manualmente: ' + juntarComE(n.semPosto) + '.');
            if (n.semMilitar.length) linhas.push('', 'Pessoa não achada no SYSBM pelo RG, lance manualmente: ' + juntarComE(n.semMilitar) + '.');
            linhas.push('', 'Confira a aba e clique em Salvar.');
            return linhas.join('\n');
          }
        }
      }
    },

    /* distribuição: a escolha de unidade no painel de impressão */
    distribuicao: {
      selecioneUnidade: 'Selecione pelo menos uma CIA, uma CIBM ou um PEL.'
    },

    /* Distribuição (a aba dos Ajustes, ajustes.html; só administrador): as frases que mudam com a unidade e as respostas.
       {chave} = valor preenchido na hora; os textos fixos ficam em ajustes.html */
    novaDistribuicao: {
      pagina: 'Distribuição',
      contagem: '{n} de 8 prontos',
      soDeste: 'Só deste pelotão',
      compartilhado: 'Compartilhado com todos os pelotões',
      faltaResponder: 'Falta responder',
      nenhuma: 'Nenhuma',
      nenhum: 'Nenhum',
      escolha: 'Escolha',
      rotuloFuncao: 'Função',
      rotuloGrau: 'Grau',
      rotuloInicio: 'Quantos de serviço',
      /* bloco 1: ritmo */
      ritmoTitulo: 'Ritmo da escala',
      ritmoResposta: '{ritmo}, {servico} h de serviço e {folga} h de folga',
      ritmoTrava: 'O ritmo muda na distribuição em vigor.',
      /* bloco 1, na companhia: o dia da guarnição A (fechado, o dia; sem ele, as guarnições ficam sem letra) */
      guarnicaoTitulo: 'Dia da guarnição A',
      guarnicaoSem: 'Sem o dia, as guarnições ficam sem letra',
      guarnicaoTrava: 'O dia da guarnição A muda na distribuição em vigor.',
      /* bloco 2: postos (um cartão por posto, com o efetivo dele) */
      tituloInstalacoes: 'Instalações',
      tituloViaturas: 'Viaturas',
      semPrefixo: 'Viatura sem prefixo',
      prefixoInvalido: 'Prefixo inválido (use LETRAS-NÚMERO, ex.: ABT-01).',
      prefixoVazio: 'Digite o prefixo da viatura.',
      cnhEscolha: 'Escolha a CNH da viatura.',
      trocaMesmoPrefixo: 'Use outro prefixo: este é o da própria viatura.',
      trocaEscolhaCnh: 'Escolha a CNH.',
      trocaErroFim: 'Escolha a data de fim.',
      trocaLimite: 'Só dá para mudar a partir de {data}.',
      trocaUmaPorVez: 'A {viatura} já tem outra viatura no lugar.',
      exclusaoMarcada: 'A remoção da unidade já está marcada.',
      /* o efetivo do posto (no cartão do bloco 2) */
      tituloViatura: '{nome} · CNH {cnh}',
      viaturaSemCnh: '{nome} · CNH sem resposta',
      efetivoFalta: 'Efetivo: falta responder',
      reservaFrase: 'Vazia, fica fora da escala. Nunca dá erro nem aviso de efetivo.',
      /* a Central de Operações com efetivo 0 · 0 · 0 (no pelotão ela nunca sai: só o Rádio Operador) */
      centralSemRadio: 'Sem Rádio Operador. A Central exibe o Oficial de Área, o Chefe de Socorro, o Cabo de Dia e a Extrajornada.',
      travaPapel: 'Escolhido em Funções especiais',
      travaCompanhia: 'Vem da companhia',
      /* bloco 3: funções especiais */
      ondeFica: 'Onde fica o {papel}?',
      oficialArea: 'Oficial de Área',
      podeConduzir: 'O {papel} pode ser condutor?',
      condutor: ['Sim, sempre é o condutor da viatura dele', 'Sim, só se não houver outro habilitado', 'Não, nunca'],
      condutorComAviso: 'Erro amarelo na escala quando o {papel} for condutor',
      condutorSemAviso: 'Sem erro amarelo quando o {papel} for condutor',
      condutorNunca: 'Erro vermelho na escala se não houver condutor',
      mesmaPessoa: 'Nos postos marcados é a mesma pessoa: as funções acumulam (até 3 por pessoa).',
      travaOutra: 'Muda em {unidade}',
      grupoLinha: '{unidade}: {postos}',
      ciaFalta: 'Falta responder onde fica o Oficial de Área na {unidade}: escolha a {unidade} no seletor da barra.',
      /* o que a Central de Operações do pelotão exibe: na escala (os blocos Funções especiais e Extrajornada) e na Central
         do SYSBM (a resposta fechada: os nomes e, com o Cabo de Dia, o que fazer sem ninguém disponível, pela opção: 0 não
         aparece, 1 erro amarelo) */
      centralTitulo: 'Exibir na escala e na Central do SYSBM',
      centralNomes: { oficial: 'Oficial de Área', chefe: 'Chefe de Socorro', cabo: 'Cabo de Dia', extra: 'Extrajornada' },
      centralLinha: function (nomes) { return nomes.length ? juntarComE(nomes) : 'Nenhum'; },
      centralCaboAviso: [
        'Se não houver ninguém disponível, não aparece e não exibe erro.',
        'Se não houver ninguém disponível, aparece com erro amarelo.'
      ],
      /* bloco 4: acúmulos (Sempre e Se faltar); a frase do cartão fechado e os rótulos das linhas de quem */
      fraseSempre: 'Sempre, o {funcao} é o mesmo que {quem}',
      fraseFalta: 'Se faltar {funcao}, quem cobre é o {quem}',
      fraseReserva: 'Se ele faltar, o {quem}',
      rotuloMesmo: 'É o mesmo que',
      rotuloCobre: 'Quem cobre',
      rotuloSeFaltar: 'Se ele faltar',
      rotuloTambem: 'Se também faltar',
      ficaVazia: 'Fica vazia',
      semFuncao: 'Escolha a função',
      opcoesIncompletas: 'Escolha a função e quem.',
      opcoesVazias: 'Escolha quem.',
      automaticaSempre: 'Sempre, o {funcao} é o mesmo que {quem}.',
      /* a função de vários lugares no posto: todos os lugares (só no Sempre, o 1º com o 1º...) e quem cobre pela antiguidade */
      grupoNomes: { todos: '{funcao}, todos', antigo: '{funcao}, o mais antigo', moderno: '{funcao}, o mais moderno' },
      fraseTodos: 'Sempre, os {plural} {de} {posto} são os mesmos {de2} {quem}: {pares}',
      fraseReservaTodos: 'Se eles faltarem, os {de} {quem}',
      paresTodos: function (n) {
        var pares = [];
        for (var k = 1; k <= n; k++) pares.push('o ' + k + 'º com o ' + k + 'º');
        return juntarComE(pares);
      },
      daPosto: function (posto) { return /^(Rancho|Almoxarifado)( \d+)?$/.test(posto) ? 'do' : 'da'; },
      seFaltarUmLugar: 'Se faltar vale para um lugar só.',
      /* bloco 5: ordem de importância (cada linha, quem ela escolhe) */
      ordemMovida: 'Movida para a {n}ª posição.',
      papelFixo: 'Sempre o {perfil} mais antigo de serviço.',
      sentidos: ['mais antigo', 'mais moderno'],
      avisos: ['Sem aviso', 'Aviso amarelo', 'Erro vermelho'],
      avisoLinha: ['Sem aviso', 'Com aviso amarelo', 'Com erro vermelho'],
      comCarteira: 'Com a CNH',
      comRodizio: 'Com rodízio',
      /* a frase da linha: quem, o que faz se não houver a graduação, o rodízio junto, o que faz junto e quem cobre */
      linhaAntigo: 'O {quem} mais antigo sem função',
      linhaModerno: 'O {quem} mais moderno sem função',
      linhaProximo: 'Se não houver, o próximo {sentido}',
      linhaVazia: 'Se não houver, fica vazia',
      avisoSufixo: ['', ', com aviso amarelo', ', com erro vermelho'],
      rodizioJunto: 'com o rodízio do {funcao}',
      rodizioJuntoTrava: 'Gira com o rodízio do {funcao}, que vai junto com esta linha.',
      linhaFazJunto: 'Faz junto: {funcoes}',
      linhaQuemCobre: 'Se faltar, quem cobre é o {quem}',
      plurais: { 'Efetivo': 'Efetivos', 'Rádio Operador': 'Rádio Operadores', 'Rancheiro': 'Rancheiros', 'Almoxarife': 'Almoxarifes', 'Condutor': 'Condutores' },
      /* bloco 6: regras por militar */
      regraIncompleta: 'Escolha o militar, a regra, o posto e a função.',
      semMilitar: 'Escolha o militar',
      regraTexto: { proibido: 'Não pode {funcao}', exclusivo: 'Só pode {funcao}' },
      /* bloco 7: regras por graduação */
      graduacaoIncompleta: 'Escolha a graduação, a regra, o posto e a função.',
      semGraduacao: 'Escolha a graduação',
      graduacaoTitulo: { apenas: 'Apenas {grau}', mais_antigo: 'Igual ou mais antigo que {grau}', mais_moderno: 'Igual ou mais moderno que {grau}', entre: 'De {grau} a {ate}' },
      /* no Não pode: o que fazer se só houver a graduação da regra; {graduacao} = "Cb. ou mais antigo"; sem função ({funcao}
         vazio), a regra vale para qualquer função do posto */
      graduacaoFrase: { apenas: '{grau}', mais_antigo: '{grau} ou mais antigo', mais_moderno: '{grau} ou mais moderno', entre: 'de {grau} a {ate}' },
      seSoHouver: 'Se só houver {graduacao}',
      seSoHouverOpcoes: {
        poe: 'Põe um deles no {funcao}, com aviso amarelo', vazio: 'Deixa o {funcao} vazio, com erro vermelho',
        poePosto: 'Põe um deles, com aviso amarelo', vazioPosto: 'Deixa vazio, com erro vermelho'
      },
      seSoHouverFechado: {
        poe: 'Se só houver {graduacao}, põe um deles, com aviso amarelo', vazio: 'Se só houver {graduacao}, deixa o {funcao} vazio, com erro vermelho',
        vazioPosto: 'Se só houver {graduacao}, deixa vazio, com erro vermelho'
      },
      /* bloco 8: conferir */
      estados: { tem_gente: 'Com gente', acumula: 'Acumulada', coberta: 'Coberta', companhia: 'Da companhia', vazia: 'Vazia' },
      vaziaRegra: 'Vazia pela regra por graduação.',
      porQuem: '{estado} por {quem}',
      sobraUm: '1 militar fica sem função.',
      sobraVarios: '{n} militares ficam sem função.',
      consequencia: 'Vazia por falta de gente no {posto}.',
      dirige: 'O {papel} dirige a {posto}.',
      abaixoMinimo: '{posto} abaixo do mínimo: {pessoas} de {n} pessoas.',
      abaixoIdeal: '{posto} abaixo do ideal: {pessoas} de {n} pessoas.',
      semCondutor: '{posto} sem condutor.',
      postoPessoas: '{posto} ({pessoas} de {n})',
      membroCnh: '{nome} (CNH {cnh})',
      membroSemCnh: '{nome} (sem CNH)',
      /* as versões: o período da barra (a versão vista e a lista das datas) */
      versaoEmVigor: 'Em vigor, desde {data}',
      versaoMuda: 'Muda em {data}',
      versaoMudaLista: 'Muda em {data}: {lista}',
      mudaEm: 'Muda em {data}: {texto}',
      antes: 'Antes: {texto}',
      blocoMuda: 'Muda em {data}',
      blocoDiferente: 'Diferente da em vigor',
      blocoDiferenteAgendada: 'Diferente da mudança agendada para {data}',
      lista: { e: ' e ', virgula: ', ' },
      salvarTitulo: 'Salvar a distribuição',
      /* a em vigor que só começa no próximo serviço (salva hoje): o mínimo do Salvar */
      antesDoInicio: 'A distribuição em vigor começa em {data}. Escolha essa data ou uma depois.',
      /* vendo uma mudança agendada: o mínimo do Salvar é o começo dela */
      antesDaAgendada: 'A mudança agendada começa em {data}. Escolha essa data ou uma depois.',
      /* o resumo do Salvar, para a data escolhida */
      destinoJunta: 'Entra na mudança agendada para {data}',
      destinoNova: 'Vira uma mudança agendada nova para {data}',
      ateNadaMuda: 'Até {data}, nada muda.',
      vaiTitulo: 'Vai também para a mudança agendada para {data}:',
      vaiTituloVarias: 'Vai também para as mudanças agendadas para {datas}:',
      /* o campo que uma mudança agendada seguinte já muda do jeito dela fica o dela, porque ela vem depois */
      continuaComoEsta: 'Na mudança de {data} continua como está: {lista}.',
      mudarDataTitulo: 'Mudar a data da mudança agendada',
      mudarDataPergunta: 'A partir de quando vale a mudança agendada?',
      /* o mínimo do Mudar a data: o próximo serviço, ou o dia depois do começo da versão de antes */
      mudarDataAntesDoProximo: 'Escolha o próximo serviço ou um dia depois.',
      mudarDataDepoisDoInicio: 'A distribuição em vigor começa em {data}. Escolha um dia depois.',
      mudarDataDepoisDaAnterior: 'A mudança agendada de antes começa em {data}. Escolha um dia depois.',
      cancelarConfirmar: 'Cancelar a mudança agendada para {data}? A distribuição em vigor continua valendo.',
      cancelarConfirmarAgendada: 'Cancelar a mudança agendada para {data}? A mudança agendada para {antes} continua valendo.',
      cancelarSeguintes: 'O que ela mudava sai também das mudanças agendadas seguintes, menos o que cada uma mudou do seu jeito.',
      botaoCancelarMudanca: 'Cancelar a mudança',
      botaoManter: 'Manter',
      botaoSalvar: 'Salvar',
      erroInicio: 'Escolha a data de início.',
      erroOrdemDatas: 'O fim precisa vir depois do início.',
      corrigirAntes: 'Corrija os campos em vermelho antes de salvar.',
      /* a prévia do banco não achou mudança (o que foi mexido voltou ao que estava gravado) */
      nadaMudou: 'Não há alterações para salvar.'
    },

    /* saída do militar da escala (transferência, Tirar do ciclo, baixa, mudança de Setor e licença
       fora do fluxo): a lista do aviso, um item por troca, folga e extra que a saída cancela
       (montada em RosterWork.avisoSaida); as extras saem só na transferência e na baixa */
    saida: {
      tituloEscala: 'Escala',
      tituloTroca: 'Troca',
      tituloFolga: 'Folga',
      tituloExtra: 'Extra',
      tituloCotas: 'Cotas',
      escalaTransferencia: function (origem, destino) {
        return 'Sai da escala ' + (origem ? 'd' + artigo(origem) + ' ' + origem + ' ' : '') +
          'nessa data e fica disponível para ser escalado n' + artigo(destino) + ' ' + destino + '.';
      },
      escalaTirar: 'Deixa de aparecer na escala automática daqui em diante.',
      escalaBaixa: 'Fica inativo nessa data, sai da escala e pode ser readmitido depois.',
      escalaSetor: 'Sai da escala nessa data. As extras dele continuam.',
      /* a data da saída da escala de quem deixa de ser Operacional (modal de data) */
      setorData: 'Deixando de ser Operacional, o militar sai da escala.',
      /* os dias da troca, em ordem: "dia 30/10/2026" ou "dias 05/12/2026 e 11/12/2026" */
      diasTroca: function (lista) { return (lista.length > 1 ? 'dias ' : 'dia ') + lista.join(' e '); },
      /* "Com Sd. Sampaio, dia 30/10/2026 (aguardando aprovação): será cancelada." */
      trocaCancelada: function (com, dias, situacao) {
        return 'Com ' + com + ', ' + dias + (situacao ? ' (' + situacao + ')' : '') + ': será cancelada.';
      },
      /* um dia já aconteceu: só o outro sai, e fica o saldo */
      trocaParte: function (com, dias, diaParte, horas, devedor, credor) {
        return 'Com ' + com + ', ' + dias + ': o dia ' + diaParte + ' sai, e fica um saldo de ' + horas + ': o ' + devedor +
          ' deve ao ' + credor + '.';
      },
      /* troca de outros dois militares feita em cima de um serviço que sai (troca em cima de troca):
         "Entre Cb. Veloso e Cb. Mendes, dia 22/10/2026 (aprovada): será cancelada junto, porque foi feita sobre um serviço que sai." */
      trocaEmCima: function (entre, dias, situacao) {
        return 'Entre ' + entre + ', ' + dias + (situacao ? ' (' + situacao + ')' : '') +
          ': será cancelada junto, porque foi feita sobre um serviço que sai.';
      },
      /* troca de outros militares do mesmo pedido de várias trocas, ainda em aberto: cai junto com o registro */
      trocaRegistro: function (entre, dias, registro) {
        return 'Entre ' + entre + ', ' + dias + ': será cancelada junto, porque faz parte das trocas do ' + registro +
          ', que ainda não foram aprovadas.';
      },
      folgaCancelada: function (dia, situacao, horasDeVolta) {
        return 'De ' + dia + (situacao ? ' (' + situacao + ')' : '') + ': será cancelada' +
          (horasDeVolta ? ', e as ' + horasDeVolta + ' voltam ao saldo' : '') + '.';
      },
      extraSai: function (dia, unidade, cotasContinuam) {
        return 'De ' + dia + (unidade ? ' n' + artigo(unidade) + ' ' + unidade : '') + ': sai' +
          (cotasContinuam ? ', e as cotas dele continuam.' : '.');
      },
      cotasBaixa: function (mesAno) { return 'Se estiver disponível para extra, sai da divisão das cotas a partir de ' + mesAno + '.'; },
      notaTransferencia: 'As trocas, folgas e extras canceladas não voltam, mesmo que a transferência seja cancelada depois.',
      notaTirar: 'As trocas e folgas canceladas não voltam, mesmo que ele volte à escala depois.',
      notaBaixa: 'As trocas, folgas e extras canceladas não voltam, mesmo que ele seja readmitido depois.',
      notaSetor: 'As trocas e folgas canceladas não voltam, mesmo que ele volte a ser Operacional depois.',
      notaLicenca: 'As trocas e folgas canceladas não voltam, mesmo que o afastamento seja desfeito depois.',
      notaMissao: 'As trocas e folgas canceladas não voltam, mesmo que a missão seja desfeita depois.',
      /* a lista não carregou: sem ela, a saída não é feita */
      falhaLista: 'Não foi possível conferir as trocas, folgas e extras deste militar. Tente de novo.'
    },

    /* usuários (ficha do militar no painel lateral) */
    usuarios: {
      falhaFicha: 'Não foi possível carregar a ficha.',
      falhaCivis: 'Não foi possível carregar os guarda-vidas civis.',
      confirmarBaixa: 'Dar baixa em {pessoa} (CPF {cpf}) a partir de {data}? O que vai acontecer:',
      falhaBaixa: 'Não foi possível dar baixa. Tente de novo.',
      falhaSalvar: 'Não foi possível salvar. Tente de novo.',
      confirmarTransferencia: function (pessoa, origem, destino, data) {
        return 'Transferir ' + pessoa + (origem ? ' d' + artigo(origem) + ' ' + origem : '') +
          ' para ' + artigo(destino) + ' ' + destino + ' a partir de ' + data + '? O que vai acontecer:';
      },
      falhaTransferencia: 'Não foi possível transferir. Tente de novo.',
      confirmarSetor: function (pessoa, setor, data) {
        return 'Mudar o setor ' + (pessoa ? 'de ' + pessoa + ' ' : '') + 'para ' + setor + ' a partir de ' + data + '? O que vai acontecer:';
      },
      dataFutura: 'A data não pode ser futura.',
      /* o modal de data da CNH que mudou na ficha (ela alimenta a distribuição: o Condutor) */
      cnhData: 'A CNH muda quem pode ser Condutor.',
      confirmarPromocao: 'Promover {pessoa} a {grau} em {data}?',
      promocaoDataAnterior: 'A data deve ser posterior à última promoção (ou à data de inclusão).',
      /* a nota da sub-tela Promover: de quando a data tem que ser depois */
      promocaoDepoisUltima: function (data) { return 'A data precisa ser depois de ' + data + ', a última data gravada.'; },
      promocaoDepoisInclusao: function (data) { return 'A data precisa ser depois de ' + data + ', a data de inclusão.'; },
      topoCarreira: 'Já está no topo desta carreira.',
      promocaoTipoInvalida: 'Essa mudança de tipo rebaixaria o militar, não é uma promoção.',
      postoAtualDesconhecido: 'Não foi possível identificar o posto atual deste militar.',
      falhaPromocao: 'Não foi possível promover. Tente de novo.',
      confirmarReadmissao: 'Readmitir {pessoa} ao efetivo? Ele volta como ativo, fora da escala automática (você o põe numa guarnição pelo Editar a guarnição do dia, na Escala).',
      falhaReadmissao: 'Não foi possível readmitir. Tente de novo.',
      falhaAdministracao: 'Não foi possível salvar a administração. Tente de novo.',
      /* os avisos de cada administrador (aba Administradores) */
      avisos: {
        /* o resumo na linha: unidades e assuntos = os nomes marcados; null = todos */
        resumo: function (unidades, assuntos) {
          if ((unidades && !unidades.length) || (assuntos && !assuntos.length)) return 'Sem avisos';
          if (!unidades && !assuntos) return 'Todos os avisos';
          return 'Avisos: ' + (!unidades ? 'todas as unidades' : unidades.length > 2 ? unidades.length + ' unidades' : juntarComE(unidades)) +
            (!assuntos ? '' : ' · ' + (assuntos.length > 1 ? assuntos.length + ' assuntos' : assuntos[0]));
        },
        /* a nota amarela: faltas = [{ nome (a unidade), assuntos: [...] }], o que nenhum administrador da companhia recebe
           mais (os de BBM, de CRBM e o geral não contam); total = quantos assuntos existem */
        semNinguem: function (faltas, total) {
          var nomes = { troca: 'as trocas', folga: 'as folgas', dados: 'as correções de dados', fora_escala: 'os militares fora da escala',
            volta: 'as voltas de férias ou de afastamento', extra: 'a Extrajornada' };
          var iguais = faltas.every(function (f) { return f.assuntos.join() === faltas[0].assuntos.join(); });
          var oQue = !iguais ? 'alguns avisos' : faltas[0].assuntos.length === total ? 'os avisos' :
            juntarComE(faltas[0].assuntos.map(function (a) { return nomes[a]; }));
          var deOnde = faltas.length > 4 ? 'de ' + faltas.length + ' unidades' :
            juntarComE(faltas.map(function (f) { return 'd' + artigo(f.nome) + ' ' + f.nome; }));
          return 'Ninguém mais na companhia recebe ' + oQue + ' ' + deOnde + '. Esses avisos passam a chegar a todos os administradores dela.';
        }
      },
      /* selo único do card na lista (a situação do militar e, para o administrador, a da conta) */
      seloInativo: 'Inativo',
      seloInativoDesde: function (data) { return 'Inativo desde ' + data; },
      seloLinkCadastro: function (ate) { return 'Link de cadastro até ' + ate; },
      seloLinkSenha: function (ate) { return 'Link de nova senha até ' + ate; },
      seloSemConta: 'Sem conta',
      /* o guarda-vidas civil sem RG (usuarios-civis.js), só para quem administra a companhia: fica de fora do SYSBM */
      seloSemRg: 'Sem RG',
      /* seção "Acesso ao sistema" da ficha: o link que o administrador manda no privado do militar */
      acessoSemConta: 'Este militar ainda não tem conta. Gere o link de cadastro e envie a ele.',
      acessoComConta: 'Se o militar esqueceu a senha, confirme que o pedido é mesmo dele e gere o link de nova senha.',
      linkCadastroAtivo: 'Link de cadastro ativo até {ate}. Envie a mensagem no privado do militar, nunca em grupo. O link vale uma vez.',
      linkSenhaAtivo: 'Link de nova senha ativo até {ate}. Envie a mensagem no privado do militar, nunca em grupo. O link vale uma vez.',
      mensagemCadastro: function (nome, link, data, hora) {
        return 'Roster Work: link de cadastro para ' + nome + '.\n\n' +
          'Abra o link para criar a sua senha e conferir os seus dados:\n' + link + '\n\n' +
          'O link é pessoal, vale uma vez e expira em ' + data + ' às ' + hora + '. Não repasse.';
      },
      mensagemSenha: function (nome, link, data, hora) {
        return 'Roster Work: link de nova senha para ' + nome + '.\n\n' +
          'Abra o link para criar a sua nova senha:\n' + link + '\n\n' +
          'O link é pessoal, vale uma vez e expira em ' + data + ' às ' + hora + '. Não repasse.';
      },
      confirmarCancelarLink: 'Cancelar o link? Ele deixa de funcionar na hora.',
      falhaLink: 'Não foi possível gerar o link. Tente de novo.',
      falhaCancelarLink: 'Não foi possível cancelar o link. Tente de novo.',
      falhaCopiar: 'Não foi possível copiar. Selecione a mensagem e copie manualmente.'
    },

    /* as cotas que faltam distribuir: a nota da Escala e da Extrajornada (geral-cotas-aviso) e o que o rascunho faz com as
       cotas, no rodapé do Salvar */
    cotasAviso: {
      titulo: function (n, mes) { return 'Falta distribuir ' + n + (n === 1 ? ' cota' : ' cotas') + ' de ' + mes + '.'; },
      /* todos os militares fora da cota, com os números: "Acima da cota: 1ºSgt. Perecin (12 de 10). Abaixo da cota: ..."
         (itens = ['1ºSgt. Perecin (12 de 10)', ...], na ordem da antiguidade) */
      militar: function (nome, colocadas, recebidas) { return nome + ' (' + colocadas + ' de ' + recebidas + ')'; },
      acima: function (itens) { return 'Acima da cota: ' + juntarComE(itens) + '.'; },
      abaixo: function (itens) { return 'Abaixo da cota: ' + juntarComE(itens) + '.'; },
      comoFazer: 'Clique no nome na lista e marque os horários nos dias livres.',
      paraEncerrar: 'A distribuição só encerra com todas nas datas.',
      /* com alguém acima da cota (o administrador pode salvar assim; o vermelho fica até acertar) */
      tituloAcertar: function (mes) { return 'Cotas de ' + mes + ' para acertar.'; },
      comoAcertar: 'Clique no nome na lista e acerte os horários.',
      paraEncerrarCotas: 'A distribuição só encerra com cada um nas cotas que recebeu.',
      aoSalvarFica: function (nome, n, total) { return 'Ao salvar, ' + nome + ' fica com ' + n + ' de ' + total + (total === 1 ? ' cota.' : ' cotas.'); },
      aoSalvarFicam: function (n) { return 'Ao salvar, ' + n + ' militares ficam com cotas a menos.'; },
      aoSalvarCompletam: function (n) { return 'Ao salvar, ' + n + ' militares ficam com todas as cotas.'; }
    },

    /* a linha da Falta de gente embaixo do gráfico (componente geral-falta-gente; a Escala e a Extrajornada): o "1 de 2",
       o "+1" das extras a mais e a dica de cada horário, a mesma das casinhas iguais (quando: o horário delas, '08h às
       14h', '08h às 08h' ou '08h às 14h e das 02h às 08h'; h: a conta do horário, porHorario; so: quando falta só numa
       parte das horas, as vermelhas, 'das 07h às 08h') */
    faltaGente: {
      de: function (n, de) { return n + ' de ' + de; },
      mais: function (n) { return '+' + n; },
      dica: {
        falta: function (quando, h, so) {
          var resta = (h.falta === 1 ? 'falta 1' : 'faltam ' + h.falta) + (so ? ', só ' + so : '') + '.';
          return 'Das ' + quando + ', ' +
            (h.cobriu ? 'faltavam ' + h.antes + ' sem as extras. As extras cobriram ' + h.cobriu + ' e ainda ' + resta : resta);
        },
        coberta: function (quando, h) {
          return 'Das ' + quando + ', ' + (h.mais ? h.mais + (h.mais === 1 ? ' extra a mais' : ' extras a mais') + ' do que faltava.' : 'as extras cobriram a falta.');
        }
      }
    },

    /* análise de impacto na escala — componente compartilhado (geral-impacto), usado por Trocas e Folgas */
    /* a faixa "Esperando a sua resposta" (acima do título de todas as páginas; geral-chamada) */
    chamada: {
      /* o pedido de troca visto por quem responde: o dia que ele tira e o da devolução (o horário, quando é parte do serviço) */
      voceTira: function (dia, trecho) { return 'você tira o serviço em ' + dia + (trecho ? ', ' + trecho : ''); },
      devolucao: function (dia, trecho) { return ' e a devolução é em ' + dia + (trecho ? ', ' + trecho : ''); },
      servicoEm: function (dia, trecho) { return 'o serviço é em ' + dia + (trecho ? ', ' + trecho : ''); },
      /* as várias trocas: quantos serviços dele há no registro e o primeiro dia */
      varias: function (n, dia) { return (n === 1 ? '1 serviço seu' : n + ' serviços seus') + ', o primeiro em ' + dia; },
      aceitarVarias: function (quem) { return 'Aceitar as trocas com ' + quem; },
      /* a linha do administrador: só o urgente para aprovar */
      admPedidos: function (n) { return n === 1 ? '1 pedido urgente para aprovar' : n + ' pedidos urgentes para aprovar'; },
      admMeta: function (dia) { return 'o mais próximo com serviço em ' + dia; },
      /* o selo do prazo */
      faltam: function (n) { return n === 1 ? 'Falta 1 dia' : 'Faltam ' + n + ' dias'; },
      amanha: 'Amanhã',
      hoje: 'Hoje',
      naoAchou: 'Este pedido mudou enquanto você olhava. A faixa foi atualizada.'
    },

    /* Pendências (o que espera decisão: Para mim · Administração) */
    pendencias: {
      contagem: function (n) { return n === 1 ? '1 esperando você' : n + ' esperando você'; },
      /* o do administrador: "1 seu · 7 de administração" (o que é zero não aparece) */
      contagemBlocos: function (seus, adm) {
        return [seus ? seus + (seus === 1 ? ' seu' : ' seus') : '', adm ? adm + ' de administração' : ''].filter(Boolean).join(' · ');
      },
      /* o cartão de cada pedido: quem e o quê, e a linha de apoio */
      trocaAdmin: function (sol, par) { return sol + ' troca com ' + par; },
      trocaMinha: function (sol) { return sol + ' quer trocar com você'; },
      /* a alteração de uma troca aprovada (quem pediu pode ser o solicitado) */
      trocaAdminAlteracao: function (sol, par) { return 'Alteração da troca de ' + sol + ' com ' + par; },
      trocaMinhaAlteracao: function (quemPediu) { return quemPediu + ' quer alterar uma troca com você'; },
      /* a troca com o seu aceite faltando (aprovada sem ele, registrada pela administração ou alterada direto) */
      trocaAceitar: function (outro) { return 'Aceitar a troca com ' + outro; },
      faltaAceitar: 'Falta aceitar',
      folga: function (nome) { return nome + ' pediu folga'; },
      dados: function (nome) { return nome + ' pediu correção de dados'; },
      metaServico: function (data, trecho) { return 'Serviço de ' + data + ' · ' + trecho; },
      servicoInteiro: 'serviço inteiro',
      trechoHoras: function (hi, hf) { return 'das ' + hi + ' às ' + hf; },
      metaDados: function (n, data) { return (n === 1 ? '1 alteração' : n + ' alterações') + ' · pedido em ' + data; },
      /* o resumo do cartão que abre ali mesmo: quem trabalha no lugar de quem (com o horário, quando é parte do serviço)
         e o que passa dos dias mostrados */
      resumoNoLugar: function (quem, deQuem, trecho) { return quem + ' no lugar de ' + deQuem + (trecho ? ', ' + trecho : ''); },
      resumoMais: function (n) { return 'e mais ' + n + (n === 1 ? ' dia' : ' dias'); },
      resumoFalha: 'Não foi possível carregar o resumo. Veja em Ver detalhes.',
      /* a situação de cada alteração de dados (o resumo dos seus pedidos) */
      situacaoAlteracao: { pendente: 'Pendente', aprovada: 'Aprovada', recusada: 'Recusada' },
      /* Para mim › Seus pedidos: os seus pedidos em andamento e os resolvidos nos últimos 30 dias */
      trocaVoce: function (outro, resolvida) { return (resolvida ? 'Você quis trocar com ' : 'Você quer trocar com ') + outro; },
      trocaOutro: function (outro, resolvida) { return outro + (resolvida ? ' quis trocar com você' : ' quer trocar com você'); },
      trocaAlteracao: function (outro) { return 'Alteração da troca com ' + outro; },
      folgaVoce: 'Você pediu folga',
      dadosVoce: 'Você pediu correção de dados',
      situacaoDados: { pendente: 'Aguardando aprovação', aprovada: 'Aprovada', recusada: 'Recusada', parcial: 'Aprovada em parte' },
      /* o selo da volta de férias ou de afastamento (abre a sugestão de guarnição na Escala) */
      sugestaoPronta: 'Sugestão pronta',
      /* listas sem nada (página Pendências) */
      vazioFazer: 'Nenhum pedido esperando a sua resposta.',
      vazioCorrigir: 'Nada para corrigir.',
      vazioDecidir: 'Nenhum pedido para decidir.',
      /* listas sem nada (as abas Pendências da Trocas, da Folgas e da Usuários) */
      vazioTrocas: 'Nenhum pedido de troca esperando você.',
      vazioFolgas: 'Nenhum pedido de folga para aprovar.',
      vazioUsuarios: 'Nenhum pedido de correção para aprovar.',
      falhaCarregar: 'Não foi possível carregar as pendências.'
    },

    /* painel de decisão (Trocas e Folgas): a posição do pedido na fila da Pendências */
    decisao: {
      posicao: function (situacao, n, total) { return situacao + ' · ' + n + ' de ' + total; },
      /* o pelotão no espaço pequeno ao lado do título do painel ("- 2ºPEL", "- 1ºPEL e 2ºPEL") */
      tituloPelotao: function (lista) { return lista && lista.length ? '- ' + lista.join(' e ') : ''; },
      /* o "Como fica a escala" (seção que abre e fecha) */
      comoFicaEscala: 'Como fica a escala',
      diaTitulo: function (titulo, data, unidade) { return [titulo, data, unidade].filter(Boolean).join(' · '); },
      semEscala: 'Não há escala para mostrar neste dia.',
      falhaEscala: 'Não foi possível montar a escala. Feche e abra de novo para tentar outra vez.'
    },

    impacto: {
      okFrase: 'Sem impacto na escala.',
      /* o selo do resultado nos cartões da Pendências */
      seloOk: 'Sem impacto',
      seloAlerta: function (n) { return n === 1 ? '1 ponto de atenção' : n + ' pontos de atenção'; },
      seloProblema: function (n) { return n === 1 ? '1 problema' : n + ' problemas'; }
    },

    /* o painel de impressão comum (componente geral-impressao: Escala e Trocas) */
    impressao: {
      /* embaixo da prévia */
      folhas: function (n, continua, paisagem) {
        return continua ? 'Uma página contínua.' : (n === 1 ? '1 folha' : n + ' folhas') + ', A4 ' + (paisagem ? 'paisagem' : 'retrato') + '.';
      },
      falhaPrevia: 'Não foi possível montar a prévia. Tente de novo.',
      falhaGerar: 'Não foi possível gerar o PDF. Tente de novo.'
    },

    /* trocas (lista por abas, painel de detalhe + análise de impacto) */
    trocas: {
      falhaCarregar: 'Não foi possível carregar as trocas.',
      falhaAnalise: 'Não foi possível analisar o impacto desta troca.',
      semUnidade: 'Selecione uma unidade no topo para ver as trocas.',
      analiseVazia: 'Sem análise para esta troca.',
      /* vazio por aba (cada lista sem itens) */
      vazio: {
        'minhas': 'Você ainda não participa de nenhuma troca.',
        /* Todas (em cada unidade) e Minhas: nada no mês da barra */
        mes: 'Nenhuma troca neste mês.',
        'todas': 'Nenhuma troca registrada nesta unidade.',
        'pendentes': 'Nenhum saldo de horas.',
        /* Saldos com a busca filtrando e ninguém achado */
        saldosBusca: 'Nenhum saldo de horas com esse militar.'
      },
      /* a aba Calendário: as opções do Filtros (Situação); a última fica à parte, desmarcada */
      calendario: {
        aprovadas: 'Aprovadas',
        aguardando: 'Aguardando',
        naoValem: 'Incluir as que não valem mais'
      },
      /* selo de situação (por status da troca) */
      situacao: {
        pendente_confirmacao: 'Aguardando confirmação',
        pendente_aprovacao: 'Aguardando aprovação',
        aprovada: 'Aprovada',
        rejeitada_parceiro: 'Recusada',
        rejeitada_admin: 'Recusada pela administração',
        cancelada: 'Cancelada',
        substituida: 'Substituída',
        expirada: 'Expirada'
      },
      /* selo da alteração de uma troca aprovada (a aprovada vira a troca; a de antes fica "Substituída") */
      situacaoAlteracao: {
        pendente_confirmacao: 'Alteração aguardando confirmação',
        pendente_aprovacao: 'Alteração aguardando aprovação',
        rejeitada_parceiro: 'Alteração recusada',
        rejeitada_admin: 'Alteração recusada pela administração',
        cancelada: 'Alteração cancelada',
        expirada: 'Alteração expirada'
      },
      /* painel da troca (componente geral-decisao) */
      painelTitulo: 'Troca de serviço',
      caixaServico: 'Serviço',
      caixaDevolucao: 'Devolução',
      fraseNoLugar: function (quemTrabalha, quemFolga) { return quemTrabalha + ' trabalha no lugar do ' + quemFolga + '.'; },
      devolucaoNaoMarcada: 'Ainda não marcada.',
      /* a alteração: a caixa com a troca de antes, e o aviso na troca que tem uma alteração esperando */
      caixaAntes: 'Antes',
      antesDevolucao: function (dia, trecho) { return 'Devolução em ' + dia + ', ' + trecho + '.'; },
      antesDevolucaoPendente: 'Devolução pelo saldo de horas.',
      alteracaoAguardando: 'Esta troca tem uma alteração aguardando. Até ela ser aprovada, a troca continua como está.',
      /* a parte do E-protocolo que formaliza a troca (caixa Serviço do painel; sem número, a linha não aparece) */
      parteNumero: function (numero, ano) { return 'Parte nº ' + numero + '/' + ano; },
      /* o registro da troca: "RW nº 1/2026" na linha da lista e "Registro RW nº 1/2026" nas caixas do painel */
      registroNumero: function (numero, ano) { return 'RW nº ' + numero + '/' + ano; },
      registroCaixa: function (numero, ano) { return 'Registro RW nº ' + numero + '/' + ano; },
      /* a caixa "Aceites e aprovação" do painel: os dois militares, cada um com o aceite ou pendente, e a aprovação */
      caixaAceites: 'Aceites e aprovação',
      aceiteSolicitou: function (dia, hora) { return 'Solicitou em ' + dia + ', às ' + hora; },
      aceiteAceitou: function (dia, hora) { return 'Aceitou em ' + dia + ', às ' + hora; },
      aceitePendente: 'Ainda não aceitou',
      aceiteAprovou: function (dia, hora) { return 'Aprovou em ' + dia + ', às ' + hora; },
      aceiteRegistrou: function (dia, hora) { return 'Registrou e aprovou em ' + dia + ', às ' + hora; },
      aceiteAdministracao: 'Administração',
      aceiteAguardandoAprovacao: 'Aguardando aprovação',
      seloAceitou: 'Aceitou',
      seloAceitePendente: 'Pendente',
      /* o selo da linha da troca nas listas, que abre os aceites: quantos faltam */
      faltamAceites: function (n) { return n === 1 ? 'Falta 1 aceite' : 'Faltam ' + n + ' aceites'; },
      /* o militar sem conta no sistema: o aceite dele fica pendente (não tem como aceitar) */
      seloSemConta: 'Sem conta',
      seloAprovou: 'Aprovou',
      /* quem tem o aceite pendente: a nota no alto do painel e a confirmação do Aceitar */
      faltaAceiteAprovada: 'Falta você aceitar a troca. Ela já foi aprovada e vale na escala; o seu aceite fica no registro.',
      faltaAceite: 'Falta você aceitar a troca. O seu aceite fica no registro.',
      confirmarAceitarDepois: 'Aceitar esta troca? O seu aceite fica no registro e a escala não muda.',
      /* a troca que não vale mais (substituída, cancelada ou expirada): a nota do alto do painel */
      ocorrencia: {
        titulo: { substituicao: function (rw) { return 'Substituída pelo ' + rw + '.'; }, cancelamento: 'Cancelada.', expiracao: 'Expirada.' },
        substituicao: function (dia, hora, por) { return 'Em ' + dia + ', às ' + hora + (por ? ', com a aprovação de ' + por : '') + '.'; },
        cancelamento: function (dia, hora, por) { return 'Em ' + dia + ', às ' + hora + (por ? ', por ' + por : '') + '.'; },
        expiracao: function (dia) { return 'Em ' + dia + ', sem resposta até 7 dias depois do primeiro serviço. O pedido não chegou a valer.'; },
        motivo: function (motivo) { return 'Motivo: ' + motivo; },
        naoVale: { uma: 'Esta troca não vale mais.', varias: 'Estas trocas não valem mais.' },
        abrir: function (rw) { return 'Abrir o ' + rw; },
        falhaAbrir: 'Não foi possível abrir a troca que vale agora. Procure por ela na lista.'
      },
      /* o título do cancelamento da troca aprovada (o motivo, opcional, fica no registro e vai no aviso) */
      cancelarMotivo: { tituloUma: 'Cancelar a troca', tituloVarias: 'Cancelar as trocas' },
      /* o Desfazer da aprovação, no resumo logo depois de aprovar */
      motivoDesfazer: 'A aprovação foi desfeita logo depois.',
      /* o registro técnico (o PDF do botão Imprimir registro do rodapé do painel) */
      falhaRegistro: 'Não foi possível gerar o registro. Tente de novo.',
      registroPdf: {
        titulo: 'REGISTRO ELETRÔNICO DE TROCA DE SERVIÇO',
        rotuloRegistro: 'Registro',
        rotuloCodigo: 'Código verificador',
        rotuloGerado: 'Gerado em',
        numero: function (numero, ano) { return 'RW nº ' + numero + '/' + ano; },
        secao: function (n, titulo) { return n + '. ' + titulo; },
        secaoIdentificacao: 'IDENTIFICAÇÃO',
        secaoEscalas: 'ESCALAS TROCADAS',
        secaoSaldo: 'SALDO DE HORAS',
        secaoAcoes: 'REGISTRO DAS AÇÕES',
        secaoObservacoes: 'OBSERVAÇÕES',
        origem: 'Origem',
        origens: { pedido: 'Pedido do militar', administracao: 'Registrada pela administração' },
        situacao: 'Situação',
        altera: 'Altera',
        alteraRegistro: function (numero, ano) { return 'O registro RW nº ' + numero + '/' + ano; },
        unidade: 'Unidade',
        documentos: 'Documentos oficiais',
        parte: function (numero, ano) { return 'Parte nº ' + numero + '/' + ano + ' (eProtocolo)'; },
        semDocumento: 'Nenhum informado',
        escalasAjuda: 'Em ordem de data. Cada item é uma escala cumprida por outro militar.',
        itemDia: function (dia, semana, periodo) { return dia + ' (' + semana + '), ' + periodo; },
        servicoInteiro: 'serviço inteiro, das 08h às 08h',
        trecho: function (hi, hf) { return 'das ' + hi + ' às ' + hf; },
        itemFrase: function (cumpre, noLugarDe) { return cumpre + ' cumpre a escala de serviço do(a) ' + noLugarDe + '.'; },
        saldoFrase: function (deve, horas, a) { return deve + ' deve ' + horas + ' ao(à) ' + a + '.'; },
        acoesAjuda: 'Em ordem cronológica. Horário de Brasília.',
        colunas: ['Data e hora', 'Ação', 'Militar', 'CPF'],
        acoes: { solicitacao: 'Solicitação (vale como aceite)', aceite: 'Aceite', aprovacao: 'Aprovação',
                 registro_aprovacao: 'Registro e aprovação', recusa: 'Recusa da administração',
                 correcao: 'Correção', alteracao_pedido: 'Alteração do pedido', substituicao: 'Substituição',
                 cancelamento: 'Cancelamento', expiracao: 'Expiração (sem resposta)', aprovacao_alteracao: 'Aprovação da alteração' },
        motivoAcao: function (motivo) { return 'Motivo: ' + motivo; },
        motivoAlteracao: 'Motivo da alteração',
        canceladaEm: function (dia) { return 'Cancelada em ' + dia + '.'; },
        /* o registro que não vale mais: o quadro do alto e a marca d'água das folhas dele */
        encerramento: {
          titulo: { substituicao: function (numero, ano) { return 'SUBSTITUÍDO PELO RW nº ' + numero + '/' + ano; }, cancelamento: 'CANCELADO', expiracao: 'EXPIRADO' },
          marca: { substituicao: 'SUBSTITUÍDO', cancelamento: 'CANCELADO', expiracao: 'EXPIRADO' },
          porQuem: function (quando, militar) { return 'Em ' + quando + ', por ' + militar + '.'; },
          semQuem: function (quando) { return 'Em ' + quando + '.'; },
          pelaRotina: function (quando) { return 'Em ' + quando + ', pela rotina do sistema.'; },
          motivo: function (motivo) { return 'Motivo: ' + motivo; },
          fim: { substituicao: function (numero, ano) { return 'Este registro não vale mais. Vale o RW nº ' + numero + '/' + ano + '.'; },
                 cancelamento: 'Este registro não vale mais. A escala voltou a ser a de antes das trocas.',
                 expiracao: 'Este registro não chegou a valer.' }
        },
        pendente: 'Pendente',
        observacoes: [
          'Cada ação foi feita pelo próprio militar, com o seu acesso pessoal (CPF e senha) ao sistema Roster Work. O IP e o aparelho de cada ação ficam guardados no sistema.',
          'A solicitação vale como aceite de quem solicitou. Cada militar envolvido aceita uma vez o registro inteiro. O aceite dado depois da aprovação é só para registro e não muda a escala.',
          'Este registro reproduz os dados gravados no sistema e não substitui os documentos oficiais.'
        ],
        arquivo: function (numero, ano) { return 'Registro RW ' + numero + '-' + ano + '.pdf'; },
        arquivoVarios: function (mes, ano) { return 'Registros de trocas ' + mes + '-' + ano + '.pdf'; }
      },
      /* o mês da barra e o nome de cada mês do Calendário ("dezembro 2026", como nas outras telas) */
      periodoMes: function (mes, ano) { return mes + ' ' + ano; },
      /* o painel Imprimir trocas (o botão Imprimir da barra): as trocas do mês, o texto para a Parte e o PDF */
      imprimir: {
        titulo: 'Imprimir trocas',
        subtitulo: 'Texto para a Parte e PDF',
        mes: function (mes, ano) { return mes.charAt(0).toUpperCase() + mes.slice(1) + ' de ' + ano; },
        contagem: function (marcadas, total) { return marcadas + ' de ' + total + ' ' + (total === 1 ? 'troca' : 'trocas') + ' ' + (marcadas === 1 ? 'marcada.' : 'marcadas.'); },
        ajudaTexto: { informo: 'Informo conta o que já aconteceu (cumpriu).', solicito: 'Solicito pede autorização para o que vai acontecer (cumprirá).' },
        ajudaFormato: { lista: 'Uma linha por troca: os dias, a Parte, os aceites e a aprovação.',
                        registro: 'Uma folha por troca: os dados, a Parte, os aceites e a aprovação, com data e hora.',
                        alteracoes: 'As correções, substituições, cancelamentos e expirações das trocas do mês, com quem fez, quando e o motivo. Vale para todas as trocas do mês, marcadas ou não.' },
        vazio: 'Nenhuma troca neste mês.',
        nenhumaMarcada: 'Marque ao menos uma troca.',
        semAlteracoes: 'Nenhuma alteração nas trocas deste mês.',
        copiarTexto: 'Copiar texto',
        textoCopiado: 'Texto copiado',
        falhaCopiar: 'Não foi possível copiar. O texto ficou selecionado: copie manualmente.',
        falhaLista: 'Não foi possível carregar as trocas. Tente de novo.',
        /* a nota do alto do painel ("Será impresso:"): "Lista de outubro de 2026, 5 trocas." */
        resumo: {
          lista: function (mes, ano, n) { return 'Lista de ' + mes + ' de ' + ano + ', ' + n + (n === 1 ? ' troca.' : ' trocas.'); },
          registro: function (mes, ano, n) { return 'Registro técnico de ' + mes + ' de ' + ano + ', ' + n + (n === 1 ? ' troca.' : ' trocas.'); },
          alteracoes: function (mes, ano) { return 'Alterações das trocas de ' + mes + ' de ' + ano + '.'; }
        },
        /* o texto para a Parte, na norma de correspondência: subitens "a." que terminam em ";" e o último em "." */
        parte: {
          informoAbertura: function (nomes) { return 'Informo a V.S.ª que ' + nomes + ' trocaram suas escalas de serviço nas seguintes datas:'; },
          informoUma: function (frase) { return 'Informo a V.S.ª que ' + frase + '.'; },
          solicitoAbertura: function (umaTroca) { return 'Solicito a V.S.ª autorização para ' + (umaTroca ? 'a seguinte troca de serviço:' : 'as seguintes trocas de serviço:'); },
          solicitoUma: function (frase) { return 'Solicito a V.S.ª autorização para a seguinte troca de serviço: ' + frase + '.'; },
          verbo: { informo: 'cumpriu', solicito: 'cumprirá' },
          linha: function (cumpre, verbo, noLugarDe, dia, periodo) {
            return cumpre + ' ' + verbo + ' a escala de serviço do(a) ' + noLugarDe + ' no dia ' + dia + (periodo ? ', ' + periodo : '');
          },
          periodo: function (hi, hf) { return 'das ' + hi + ' às ' + hf; },
          e: ' e '
        },
        /* o PDF Lista (relatório): uma linha por troca, com os aceites e a aprovação */
        pdf: {
          titulo: 'Relatório de trocas de serviço',
          subtitulo: function (mes, n) { return mes + ' · ' + n + (n === 1 ? ' troca' : ' trocas'); },
          unidadeDetalhe: function (n) { return n === 1 ? '1 troca' : n + ' trocas'; },
          colunas: ['RW nº', 'Dias trocados', 'Parte', 'Aceites', 'Aprovação'],
          numero: function (numero, ano) { return numero + '/' + ano; },
          dia: function (dia, periodo) { return dia + ' · ' + periodo; },
          servicoInteiro: 'serviço inteiro',
          trecho: function (hi, hf) { return hi + ' às ' + hf; },
          noLugar: function (cumpre, noLugarDe) { return cumpre + ' no lugar do(a) ' + noLugarDe; },
          parte: function (numero, ano) { return numero + '/' + ano; },
          semParte: 'Sem parte',
          quando: function (dia, hora) { return dia + ', ' + hora; },
          pendente: 'Pendente',
          aguardando: 'Aguardando',
          registrou: 'Registrou a troca',
          recusou: 'Recusou a troca',
          nota: function (dia, hora) { return 'Gerado pelo sistema Roster Work em ' + dia + ', às ' + hora + '. Não substitui os documentos oficiais.'; },
          arquivo: function (mes, ano) { return 'Relatório de trocas ' + mes + '-' + ano + '.pdf'; }
        },
        /* o PDF Alterações: o livro de ocorrências das trocas do mês (o rótulo de cada alteração é o do registro técnico) */
        alteracoes: {
          titulo: 'Relatório de alterações das trocas de serviço',
          subtitulo: function (mes, n) { return mes + ' · ' + n + (n === 1 ? ' alteração' : ' alterações'); },
          unidadeDetalhe: function (n) { return n === 1 ? '1 alteração' : n + ' alterações'; },
          colunas: ['RW nº', 'Dias trocados', 'Alteração', 'Quem e quando'],
          rotina: 'Rotina do sistema',
          motivo: function (motivo) { return 'Motivo: ' + motivo; },
          arquivo: function (mes, ano) { return 'Alterações das trocas ' + mes + '-' + ano + '.pdf'; }
        }
      },
      /* meta da linha na lista */
      metaServico: function (dataCurta) { return 'Serviço ' + dataCurta; },
      meta24h: '24h',
      metaParcial: 'trecho',
      metaDevolve: function (dataCurta) { return 'devolve ' + dataCurta; },
      /* aba Pendências (saldo líquido de horas por par) */
      pendVoceDeve: 'Você deve',
      pendDevemVoce: 'Devem a você',
      pendHoras: function (h) { return h + 'h'; },
      /* confirmações antes de cada ação */
      confirmarAceitar: 'Aceitar esta troca? Ela seguirá para aprovação do administrador.',
      confirmarAprovar: 'Aprovar esta troca? A escala será atualizada na hora.',
      confirmarAprovarComProblema: 'A análise apontou problemas que podem quebrar a escala. Aprovar mesmo assim?',
      confirmarForcar: 'Aprovar com pendências? O solicitado ainda não aceitou. A troca é aplicada na escala na hora, e o aceite dele continua pendente.',
      confirmarCancelar: 'Cancelar esta troca?',
      confirmarCancelarAlteracao: 'Cancelar esta alteração? A troca continua como está.',
      confirmarAprovarAlteracao: 'Aprovar esta alteração? Ela entra no lugar da troca de antes e a escala é atualizada na hora.',
      confirmarEditar: 'Salvar a alteração? Ela entra no lugar da troca de antes e a escala é atualizada na hora.',
      confirmarEditarComProblema: 'A análise apontou problemas que podem quebrar a escala. Salvar mesmo assim?',
      confirmarRegistrar: 'Registrar esta troca? Ela já entra aprovada e a escala é atualizada na hora.',
      confirmarRegistrarComProblema: 'A análise apontou problemas que podem quebrar a escala. Registrar mesmo assim?',
      falhaAcao: 'Não foi possível concluir. Tente de novo.',
      /* título do painel lateral de solicitar e de registrar (só admin) */
      tituloPainel: 'Solicitar troca',
      tituloRegistrar: 'Registrar troca',
      tituloEditar: 'Editar troca',
      /* Nova troca — validações */
      novaParte: 'Informe o número da parte.',
      novaAno: 'Informe o ano com 4 números.',
      novaSolicitante: 'Selecione o solicitante.',
      novaDataRegistrar: 'Selecione o dia do serviço.',
      novaParceiro: 'Selecione o parceiro.',
      novaData: 'Selecione o dia do seu serviço.',
      novaMesmaPessoa: 'Você não pode trocar com você mesmo.',
      novaServicoVazio: 'O horário da troca precisa ficar dentro do serviço.',
      novaDevolucaoVazia: 'O horário da devolução precisa ficar dentro do serviço do parceiro.',
      /* estados dos campos */
      parceiroOcupado: 'já de serviço nesse horário',
      /* afastado no dia (a chave é o afastamento que o banco devolve) */
      parceiroAfastado: function (nome) { return 'afastado nesse dia (' + nome + ')'; },
      modalUnidadeAntes: 'Selecione a unidade antes',
      modalSolicitanteAntes: 'Escolha o solicitante antes',
      modalDiaAntes: 'Escolha o dia antes',
      modalParceiroAntes: 'Selecione o parceiro antes',
      modalEscolherDia: 'Escolher dia',
      modalCarregando: 'Carregando…',
      modalParceiroVazio: 'Nenhum militar disponível nesta unidade',
      modalFiltroVazio: 'Nenhum militar encontrado',
      modalCarregarFalha: 'Não foi possível carregar',
      modalSemServico: 'Você não tem serviço futuro para trocar',
      modalDevPendente: 'Deixar pendente',
      modalDevAjuda: 'Escolha um dia do parceiro, ou marque Saldo de horas.',
      /* aviso de saldo (quando as durações diferem) */
      saldoParceiroDeve: function (h) { return 'O parceiro fica devendo ' + h + 'h a você.'; },
      saldoVoceDeve: function (h) { return 'Você fica devendo ' + h + 'h ao parceiro.'; },
      saldoQuite: 'Com esta troca, vocês ficam sem dívida de horas.',
      /* aba Pendentes: dica do card + painel de extrato */
      pendResumo: function (n) { return n === 1 ? '1 troca entre vocês' : n + ' trocas entre vocês'; },
      pendenciaTitulo: 'Dívida de horas',
      pendenciaSubtitulo: function (devedor, horas, credor) { return devedor + ' deve ' + horas + ' a ' + credor; },
      extratoMais: 'Ver mais',
      extratoVazio: 'Sem trocas aprovadas entre vocês.',
      extratoFalha: 'Não foi possível carregar o histórico.',
      /* o formulário da troca, no Solicitar troca, no Registrar troca e no Editar do registro (trocas-varias.js,
         trocas-varias-calendario.js, trocas-varias-resumo.js e trocas-varias-registrar.js), e o registro nas listas e no painel */
      varias: {
        /* o resumo do formulário, dia a dia (trocas-varias-resumo.js): o horário e o lápis */
        horarioInteiro: function (hi, hf, horas) { return 'Serviço inteiro, ' + hi + ' às ' + hf + ' (' + horas + ')'; },
        horarioParte: function (hi, hf, horas) { return 'Parte do serviço, ' + hi + ' às ' + hf + ' (' + horas + ')'; },
        horarioEscolha: 'Escolha o horário da troca neste dia.',
        horarioInvalido: 'O fim do horário precisa vir depois do início, dentro do serviço.',
        editarHorario: function (dia) { return 'Editar o horário de ' + dia; },
        removerDia: function (dia) { return 'Remover o dia ' + dia; },
        fechadoAntes: 'A dívida de horas que já havia fecha. Ninguém fica devendo horas.',
        fechado: 'Ninguém fica devendo horas.',
        saldo: function (deve, horas, a) { return 'O ' + deve + ' fica devendo ' + horas + ' ao ' + a + '.'; },
        noLugarDe: function (trabalha, folga) { return trabalha + ' no lugar de ' + folga; },
        removerComDias: function (nome, n) { return 'Remover o ' + nome + ' tira também ' + (n === 1 ? '1 dia' : n + ' dias') + ' da troca.'; },
        /* o aviso ao leitor de tela quando escolher o militar o põe na troca */
        entrou: function (nome) { return nome + ' entrou na troca.'; },
        semDias: 'Marque pelo menos um dia no calendário.',
        /* o Salvar do Editar sem nenhum dia (o Cancelar a troca da barra deixa o calendário em branco): cancela a troca */
        confirmarCancelarSemDias: function (rw) { return 'Cancelar a troca ' + rw + '? Sem nenhum dia, ela é cancelada e a escala volta a como era antes dela.'; },
        falhaDias: 'Não foi possível carregar os dias.',
        falhaResumo: 'Não foi possível montar o resumo.',
        /* "Cb. Paixão, Cb. Lemos e Cb. Mendes": o espaço de dentro de cada nome não quebra a linha (o posto fica junto do nome) */
        nomes: function (lista) {
          var inteiros = lista.map(function (nome) { return String(nome).replace(/ /g, '\u00a0'); });
          return inteiros.length < 2 ? (inteiros[0] || '') : inteiros.slice(0, -1).join(', ') + ' e ' + inteiros[inteiros.length - 1];
        },
        /* a linha do registro nas listas Todas e Minhas */
        linhaMilitares: function (nomes) { return 'Trocas: ' + nomes; },
        linhaMeta: function (rw, n) { return rw + ' · ' + n + ' militares'; },
        /* o painel do registro */
        painelTitulo: 'Trocas',
        caixaEscalas: 'Escalas trocadas',
        escalaFrase: function (cumpre, noLugarDe) { return cumpre + ' cumpre a escala de serviço do(a) ' + noLugarDe + '.'; },
        escalaFraseHorario: function (cumpre, noLugarDe, hi, hf) { return cumpre + ' cumpre a escala de serviço do(a) ' + noLugarDe + ', das ' + hi + ' às ' + hf + '.'; },
        saldoRegistro: function (deve, horas, a) { return 'Saldo de horas: ' + deve + ' deve ' + horas + ' a ' + a + '.'; },
        /* a caixa "O que muda" da alteração: cada dia que muda, com o selo, e os dias que continuam iguais */
        caixaMuda: 'O que muda',
        mudaNoLugar: function (rw) { return 'No lugar do ' + rw; },
        mudaTrecho: function (hi, hf) { return hi === '08:00' && hf === '08:00' ? 'o serviço inteiro' : 'das ' + hi + ' às ' + hf; },
        mudaHorario: function (cumpre, noLugarDe, agora, antes) { return cumpre + ' no lugar de ' + noLugarDe + ', ' + agora + ' (era ' + antes + ')'; },
        mudaDia: function (cumpre, noLugarDe, trecho) { return cumpre + ' no lugar de ' + noLugarDe + (trecho ? ', ' + trecho : ''); },
        mudaSelo: { horario: 'Muda o horário', sai: 'Sai', entra: 'Entra' },
        mudaIguais: function (dias) {
          if (dias.length === 1) return 'O outro dia (' + dias[0] + ') continua igual.';
          return 'Os outros ' + dias.length + ' dias (' + dias.slice(0, -1).join(', ') + ' e ' + dias[dias.length - 1] + ') continuam iguais.';
        },
        faltaAceite: 'Falta você aceitar as trocas. O pedido vai para a administração quando todos aceitarem.',
        faltaAceiteAprovada: 'Falta você aceitar as trocas. Elas já foram aprovadas e valem na escala; o seu aceite fica no registro.',
        confirmarAceitar: function (rw) { return 'Aceitar as trocas do ' + rw + '? O pedido segue para a administração quando todos aceitarem.'; },
        confirmarAceitarDepois: function (rw) { return 'Aceitar as trocas do ' + rw + '? O seu aceite fica no registro e a escala não muda.'; },
        confirmarAprovar: function (rw) { return 'Aprovar as trocas do ' + rw + '? A escala é atualizada na hora, em todos os dias.'; },
        confirmarForcar: function (rw) { return 'Aprovar as trocas do ' + rw + ' com pendências? Ainda falta o aceite de algum militar. A escala é atualizada na hora, em todos os dias, e os aceites continuam pendentes.'; },
        confirmarCancelar: function (rw) { return 'Cancelar as trocas do ' + rw + '?'; },
        /* o Registrar troca (só admin): as trocas entram já aprovadas */
        confirmarRegistrar: 'Registrar estas trocas? Elas já entram aprovadas e a escala é atualizada na hora, em todos os dias.',
        /* o Registrar com quem já está em outra troca no dia (em cima de outra troca): itens = [{ nome, dias: ['28/11'] }] */
        confirmarConflito: function (itens) {
          var junta = function (l) { return l.length < 2 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]; };
          if (itens.length === 1) {
            return itens[0].nome + ' já está em outra troca em ' + junta(itens[0].dias) + '. Registrar mesmo assim? Fica em amarelo na escala até uma das trocas ser cancelada ou mudada.';
          }
          return junta(itens.map(function (i) { return i.nome + ' (' + junta(i.dias) + ')'; }))
            + ' já estão em outra troca nesses dias. Registrar mesmo assim? Ficam em amarelo na escala até uma das trocas ser cancelada ou mudada.';
        },
        /* o Editar do administrador de fora, nas trocas aprovadas */
        confirmarEditar: 'Salvar a alteração? Ela entra no lugar das trocas de antes e a escala é atualizada na hora, nos dias que mudam.',
        /* a alteração de outro registro: o aviso nas trocas que têm uma esperando, quem sai da troca nos aceites e as confirmações */
        alteracaoAguardando: 'Estas trocas têm uma alteração aguardando. Até ela ser aprovada, as trocas continuam como estão.',
        aceiteSaiuPendente: 'Sai da troca. Ainda não aceitou',
        aceiteSaiu: function (dia, hora) { return 'Sai da troca. Aceitou em ' + dia + ', às ' + hora; },
        confirmarCancelarAlteracao: 'Cancelar esta alteração? As trocas continuam como estão.',
        confirmarAprovarAlteracao: 'Aprovar esta alteração? Ela entra no lugar das trocas de antes e a escala é atualizada na hora, nos dias que mudam.',
        confirmarForcarAlteracao: 'Aprovar esta alteração com pendências? Ainda falta o aceite de algum militar. Ela entra no lugar das trocas de antes e a escala é atualizada na hora, nos dias que mudam; os aceites continuam pendentes.',
        /* os cartões das Pendências (na alteração, o RW das trocas de antes) */
        filaMinha: function (quem) { return quem + ' pediu trocas de serviço com você'; },
        filaAdmin: function (nomes) { return 'Trocas de serviço: ' + nomes; },
        filaMinhaAlteracao: function (quem, rw) { return quem + ' quer alterar as trocas do ' + rw; },
        filaAdminAlteracao: function (nomes) { return 'Alteração das trocas: ' + nomes; },
        filaAceitar: function (rw) { return 'Aceitar as trocas do ' + rw; },
        filaMeta: function (dia, n, rw) { return 'A partir de ' + dia + ' · ' + n + ' militares · ' + rw; },
        /* o extrato dos Saldos: a linha do acerto do documento (as dívidas dele numa conta só) */
        acertoDocumento: function (rw) { return 'Acerto do ' + rw + ': as dívidas do documento numa conta só'; }
      }
    },

    /* folgas (banco de horas: placar, solicitações, lançamentos e gaveta) */
    folgas: {
      semUnidade: 'Selecione uma unidade no topo para ver os saldos.',
      falhaCarregar: 'Não foi possível carregar as folgas.',
      falhaExtrato: 'Não foi possível carregar o extrato.',
      vazioSaldos: 'Nenhum militar nas unidades selecionadas.',
      vazioLancamentos: 'Nenhuma folga registrada no período.',
      extratoVazio: 'Sem lançamentos ainda.',
      /* a dica e o rótulo da lixeira da folga no extrato (só admin) */
      cancelarFolgaDe: function (dia) { return dia ? 'Cancelar a folga de ' + dia : 'Cancelar a folga'; },
      pickerVazio: 'Selecione unidades no topo para escolher o militar.',
      buscaVazia: 'Nenhum militar encontrado.',
      situacao: { pendente: 'Pendente', aprovada: 'Aprovada', concedida: 'Concedida', recusada: 'Recusada', cancelada: 'Cancelada' },
      origemAjuste: 'Ajuste do admin',
      origemPontual: 'Serviço a mais na escala',
      naoContabilizada: 'Não contabilizada',
      /* a 2ª linha da folga no extrato, quando ela não tem motivo */
      folgaSemDescontar: 'Folga dada sem descontar do seu saldo',
      folgaDoServico: 'Folga do serviço',
      /* modal do banco de horas ao conceder folga (Contabilizar · Não contabilizar · Cancelar) */
      contabilizarFolga: function (militar, data, periodo, horas, passado) {
        return 'Dar folga ao ' + militar + ' em ' + data + ', ' + periodo + '.'
          + (passado ? ' Esse dia já passou: a escala dele será refeita.' : '')
          + ' Contabilizar −' + horas + ' no banco de horas dele?';
      },
      periodoDas: function (hi, hf) { return 'das ' + hi + ' às ' + hf; },
      horasExtenso: function (h) { return h + (h === 1 ? ' hora' : ' horas'); },
      pendenteNaoConta: 'não conta no saldo até aprovar',
      diaInteiro: 'Dia inteiro',
      /* formulários (sub-tela): o saldo no alto, o serviço do dia, o consumo da folga e o saldo depois do ajuste */
      saldoAtual: function (saldo) { return 'Saldo atual: ' + saldo; },
      deServico: function (hi, hf) { return 'De serviço das ' + hi + ' às ' + hf; },
      consumoSaldo: function (horas, saldo) { return 'Consome ' + horas + ' do banco de horas. O saldo fica em ' + saldo + '.'; },
      saldoPassa: function (de, para) { return 'O saldo passa de ' + de + ' para ' + para + '.'; },
      porNome: function (nome) { return 'por ' + nome; },
      acaoSolicitar: 'Solicitar folga',
      acaoConceder: 'Conceder folga',
      acaoDar: 'Dar folga',
      acaoAjuste: 'Ajustar saldo',
      botaoSolicitar: 'Solicitar',
      botaoConceder: 'Conceder folga',
      botaoDar: 'Dar folga',
      botaoAjuste: 'Salvar ajuste',
      formMilitar: 'Selecione o militar.',
      formData: 'Escolha o dia da folga.',
      formPeriodo: 'O horário da folga precisa ficar dentro do serviço.',
      formHoras: 'Informe as horas do crédito.',
      formHorasInvalida: 'Horas inválidas.',
      confirmarAprovar: 'Aprovar esta folga? O saldo do militar será atualizado.',
      confirmarAprovarComProblema: 'A análise apontou problemas que podem quebrar a escala. Aprovar mesmo assim?',
      confirmarCancelar: 'Cancelar esta folga? O militar volta ao serviço na escala e, se ela foi contabilizada, as horas voltam ao saldo.',
      confirmarCancelarPendente: 'Cancelar esta solicitação de folga?',
      falhaAcao: 'Não foi possível concluir. Tente de novo.',
      /* painel de aprovação (componente geral-decisao) */
      painelFolga: 'Folga',
      painelPendente: 'Aguardando aprovação',
      caixaFolga: 'Folga',
      fraseFolgaInteira: function (nome) { return nome + ' folga no serviço inteiro.'; },
      fraseFolgaParte: function (nome, hi, hf) { return nome + ' folga das ' + hi + ' às ' + hf + '.'; },
      motivoPedido: function (motivo) { return 'Motivo: ' + motivo; },
      falhaAnalise: 'Não foi possível analisar o impacto.'
    },

    /* edição não salva */
    edicao: {
      sairSemSalvar: 'Você tem alterações não salvas. Se sair agora, elas serão perdidas.'
    },

    /* ajuda da tela (geral-guia): o passo em que a pessoa está no passo a passo */
    guia: {
      contador: function (passo, total) { return 'Passo ' + passo + ' de ' + total; },
      parado: 'O treino não pôde seguir neste passo. Recomece ou volte aos treinos.',
      avisoFora: 'Leia o aviso e use o botão que responde.'
    },

    /* modo treino (geral-treino.js) e a página Treinamento (treinamento.js) */
    treino: {
      naoGrava: 'No modo treino, nada é gravado.',
      /* o treino livre (geral-treino-livre.js): o Salvar, o que não passa pelo banco, o título do resumo e a marca do PDF */
      livreNaoSalvo: 'No treino, nada foi salvo. No sistema, isso seria gravado agora.',
      senhaNaoMuda: 'No treino, a senha não muda.',
      aparelhosContinuam: 'No treino, os aparelhos continuam conectados.',
      notificacoesNaoMudam: 'No treino, as notificações não mudam.',
      resumoTitulo: 'No treino, nada foi salvo',
      marcaPdf: 'TREINO',
      /* a página do treino; o bloco do administrador tem a contagem própria */
      pagina: function (onde) { return onde.grupo + (onde.area === 'admin' ? ', administrador' : ''); },
      seguinte: function (onde, titulo) { return this.pagina(onde) + ' · Treino ' + onde.numero + ' de ' + onde.total + ' · ' + titulo; },
      /* o dono do serviço da troca de exemplo, quando a unidade não tem quem sirva em outro dia */
      donoDaTroca: 'outro militar',
      mesFalhou: 'Não foi possível montar o mês de treino agora.'
    },

    /* notificações no celular (Meu perfil › Preferências): a ajuda quando não dá para ligar */
    notificacoesCelular: {
      ajuda: {
        bloqueado: 'As notificações estão bloqueadas neste aparelho. Para ligar, libere as notificações do Roster Work nas configurações do navegador ou do celular.',
        instalar: 'No iPhone, as notificações chegam só pelo app: no Safari, toque em Compartilhar e em Adicionar à Tela de Início, abra o app e ligue aqui.',
        indisponivel: 'Este navegador não recebe notificações.'
      },
      falhaAtivar: 'Não foi possível ligar as notificações. Tente de novo.',
      /* administradores: a ajuda do aparelho cita os pedidos; a escolha dos avisos de administração */
      ajudaAdmin: 'Avisa neste aparelho, mesmo com o app fechado, sobre as suas trocas, folgas, extras, os comunicados e os pedidos que esperam a sua aprovação.',
      falhaAdmin: 'Não foi possível salvar a escolha. Tente de novo.',
      /* a pergunta do app instalado no celular, uma vez por aparelho */
      pergunta: 'Receber no celular os avisos das suas trocas, folgas e extras? Você pode mudar quando quiser em Meu perfil.',
      ativar: 'Ativar',
      agoraNao: 'Agora não'
    },

    /* o botão das unidades nos calendários (geral-visao-grade.js): a dica diz o que o clique faz */
    visaoGrade: {
      mostrarLadoALado: 'Mostrar as unidades lado a lado',
      mostrarEmpilhadas: 'Mostrar as unidades uma embaixo da outra'
    },

    /* seletor de unidades (geral-seletor-unidades.js): o resumo sem unidade marcada */
    seletorUnidades: {
      selecione: 'Selecione uma unidade',
      falhaCarregar: 'Não foi possível carregar as unidades.'
    },

    /* sessão */
    sessao: {
      expirada: 'Sua sessão expirou. Entre novamente.',
      expiradaInatividade: 'Sua sessão expirou por inatividade. Entre novamente.',
      /* Meu perfil › Segurança › Aparelhos */
      sairTodosConfirmar: 'Sair de todos os aparelhos? A sua sessão será encerrada neste e em todos os outros aparelhos, inclusive no app do celular.',
      sairTodosErro: 'Não foi possível sair de todos os aparelhos. Tente de novo.'
    },

    /* app: a tela cheia, o passo a passo quando o navegador não abre a janela de instalação e o Atualizar da versão nova */
    aplicativo: {
      telaCheia: 'Tela cheia',
      sairTelaCheia: 'Sair da tela cheia',
      atualizarComAlteracoes: 'Salve ou cancele as suas alterações antes de atualizar.',
      instalarIphone: 'Para instalar no iPhone, abra o sistema no Safari, toque em Compartilhar e depois em Adicionar à Tela de Início.',
      instalarAndroid: 'Para instalar, toque no menu do navegador (os três pontos) e depois em Instalar app ou Adicionar à tela inicial. Se o app já estiver instalado, abra pelo ícone Roster Work na tela do celular.'
    },

    /* histórico (página de auditoria, admin) — rótulos legíveis das ações e tipos */
    historico: {
      acoes: {
        criacao: 'Criou',
        atualizacao: 'Editou',
        alteracao: 'Alterou',
        exclusao: 'Excluiu',
        adicao: 'Adicionou',
        remocao: 'Removeu',
        substituicao: 'Substituiu',
        restauracao: 'Restaurou',
        transferencia: 'Transferiu',
        promocao: 'Promoveu',
        aprovacao: 'Aprovou',
        recusa: 'Recusou',
        solicitacao: 'Solicitou',
        concessao: 'Concedeu',
        ajuste: 'Ajustou'
      },
      tipos: {
        instalacao: 'Instalação',
        viatura: 'Viatura',
        escala: 'Escala',
        usuario: 'Usuário',
        preferencias: 'Preferências',
        distribuicao: 'Distribuição',
        regra: 'Regra da distribuição',
        folga: 'Folga',
        extra_cota: 'Cotas (extrajornada)',
        extra_alocacao: 'Extra (escala do mês)',
        extra_disponibilidade: 'Pedido de extra',
        extra_prazos: 'Pedidos da extrajornada',
        extra_regras: 'Regras da extrajornada',
        pontuacao: 'Pontuação da escala',
        atestado: 'Atestado',
        ferias: 'Férias',
        licenca: 'Licença',
        dispensa: 'Dispensa',
        missao: 'Missão',
        unidade: 'Ajustes da unidade',
        antiguidade: 'Antiguidade'
      }
    },

    /* as etapas do carregando (geral-etapas.js): o que o sistema faz, na ordem real. Cada uma: { titulo, passos, pe } */
    etapas: {
      conta: function (n, total) { return n + ' de ' + total; },
      demoraLeitura: 'Está demorando mais que o normal. A tela abre sozinha assim que os dados chegarem.',
      demoraAcao: 'Está demorando mais que o normal. A gravação continua.',
      demoraCurta: 'Está demorando mais que o normal.',
      /* a caixa ao lado da peça esperando o conteúdo (geral-caixa-flutuante.js): em 1 s e na demora; a página pode dar as dela */
      caixaCarregando: 'Carregando…',
      caixaDemora: 'Está demorando mais que o normal. A caixa abre sozinha assim que os dados chegarem.',
      /* a prévia do rascunho */
      previaDia: { passos: ['Mostrando como o dia vai ficar'] },
      previaGuarnicoes: { passos: ['Mostrando como as guarnições vão ficar'] },
      previaPeriodo: { passos: ['Mostrando como a escala vai ficar'] },
      /* ao abrir */
      escalaAbrir: function (v) {
        return { titulo: 'Montando a escala de ' + v.mes, passos: ['Buscando a escala de ' + v.mes, 'Organizando os militares em cada dia', 'Desenhando a cobertura de cada hora'] };
      },
      escalaMilitares: { titulo: 'Montando a escala do período', passos: ['Buscando os militares do período', 'Montando a linha de cada militar'] },
      escalaMinha: function (v) {
        return { titulo: 'Montando a sua escala de ' + v.mes, passos: ['Buscando os seus serviços de ' + v.mes, 'Marcando os dias no calendário'] };
      },
      /* o painel do dia que a fila do recálculo ainda vai refazer: ele passa na frente dela (escalas-painel.js); de e ate =
         os dias (dd/mm) que a conta refaz */
      diaNaFrente: function (v) {
        var u = artigo(v.unidade) + ' ' + v.unidade;
        return { titulo: 'Calculando as funções d' + u, passos: ['Pondo ' + u + ' na frente da fila',
          'Calculando as funções ' + (v.de === v.ate ? 'de ' + v.ate : 'de ' + v.de + ' a ' + v.ate), 'Abrindo o dia ' + v.ate] };
      },
      extraAbrir: function (v) {
        return { titulo: 'Abrindo a extrajornada de ' + v.mes, passos: ['Buscando os pedidos e as cotas', 'Conferindo o que falta em cada dia', 'Montando a sua tela'] };
      },
      usuariosAbrir: { titulo: 'Buscando o efetivo', passos: ['Buscando os militares das unidades marcadas', 'Separando por unidade'] },
      trocasAbrir: { titulo: 'Buscando as trocas', passos: ['Buscando as trocas das unidades marcadas', 'Separando por unidade'] },
      trocasCalendario: { titulo: 'Buscando as trocas', passos: ['Buscando as trocas das unidades marcadas', 'Pondo as trocas nos dias'] },
      folgasAbrir: { titulo: 'Buscando as suas folgas', passos: ['Buscando o seu saldo e o seu extrato', 'Montando a lista'] },
      historicoAbrir: { titulo: 'Buscando o histórico', passos: ['Buscando as alterações do período', 'Separando por unidade'] },
      pendenciasAbrir: { titulo: 'Buscando as pendências', passos: ['Buscando o que espera por você', 'Organizando pelo prazo'] },
      avisosAbrir: { titulo: 'Buscando os avisos', passos: ['Buscando as notificações', 'Montando a lista'] },
      ajustesAbrir: function (v) {
        return { titulo: v.unidade ? 'Abrindo a distribuição do ' + v.unidade : 'Abrindo a distribuição', passos: ['Buscando a distribuição', 'Fazendo as contas de cada posto'] };
      },
      /* a conta de uma mudança na Distribuição, no rodapé */
      ajustesConta: { passos: ['Fazendo as contas'] },
      /* as leituras curtas dentro de um pedaço da tela (etapas.frase): a pergunta, a nota, a lista pequena */
      escalaDiaOutra: { passos: ['Buscando o dia da outra unidade'] },
      trocaDias: { passos: ['Buscando os dias da troca'] },
      trocaSaldoCancelar: { passos: ['Calculando o saldo'] },
      trocaOQueMuda: { passos: ['Conferindo o que muda'] },
      trocasMes: { passos: ['Buscando as trocas do mês'] },
      trocaSaldo: { passos: ['Buscando o saldo entre vocês'] },
      trocasResumo: { passos: ['Montando o resumo'] },
      filaTroca: { passos: ['Buscando a troca'] },
      filaPedido: { passos: ['Buscando o pedido'] },
      /* ao salvar na Escala */
      salvarDia: function (v) {
        var passos = ['Gravando as alterações de ' + v.dia];
        if (v.refaz) passos.push('Refazendo a distribuição do ' + v.unidade);
        passos.push('Atualizando o dia na grade');
        return { titulo: 'Salvando a escala de ' + v.dia, passos: passos };
      },
      /* o rascunho de vários dias (v.dias: as datas, 'DD/MM'; v.refaz: algum deles muda os dias seguintes, que vão para a fila) */
      salvarDias: function (v) {
        var um = v.dias.length === 1;
        var passos = ['Gravando as alterações de ' + (um ? v.dias[0] : 'cada dia')];
        if (v.refaz) passos.push('Pondo os dias seguintes na fila');
        passos.push('Atualizando os dias na grade');
        return { titulo: 'Salvando a escala de ' + (um ? v.dias[0] : v.dias.length + ' dias'), passos: passos,
          pe: v.refaz ? 'Os dias seguintes se ajustam sozinhos em seguida, com a borda amarela, e você pode seguir trabalhando.' : '' };
      },
      salvarCiclo: function (v) {
        return { titulo: 'Salvando a mudança nas guarnições', passos: ['Gravando a mudança nas guarnições', 'Pondo os dias seguintes do ' + v.unidade + ' na fila', 'Atualizando os dias na grade'],
          pe: 'Os dias seguintes se ajustam sozinhos em seguida, com a borda amarela, e você pode seguir trabalhando.' };
      },
      salvarExtra: { titulo: 'Salvando a extrajornada', passos: ['Gravando a mudança na extrajornada', 'Refazendo os dias da extra', 'Atualizando os dias na grade'],
        pe: 'Os dias seguintes se ajustam sozinhos em seguida, com a borda amarela, e você pode seguir trabalhando.' },
      salvarSobreaviso: { titulo: 'Salvando o sobreaviso', passos: ['Gravando o sobreaviso', 'Refazendo a fila dos dias seguintes', 'Atualizando os dias na grade'] },
      removerTroca: { titulo: 'Salvando a mudança na troca', passos: ['Gravando a mudança', 'Refazendo os dias da troca', 'Atualizando a grade'],
        pe: 'Os dias seguintes se ajustam sozinhos em seguida.' },
      /* folgas */
      folgaAprovar: function (v) {
        return { titulo: 'Aprovando a folga do ' + v.militar, passos: ['Gravando a aprovação', 'Tirando o militar do serviço de ' + v.dia, 'Refazendo o dia'],
          pe: 'Os dias seguintes se ajustam sozinhos em seguida.' };
      },
      folgaDar: function (v) {
        return { titulo: 'Dando a folga ao ' + v.militar, passos: ['Gravando a folga', 'Tirando o militar do serviço de ' + v.dia, 'Refazendo o dia'],
          pe: 'Os dias seguintes se ajustam sozinhos em seguida.' };
      },
      folgaCancelar: function (v) {
        return { titulo: 'Cancelando a folga', passos: ['Gravando o cancelamento', 'Devolvendo o militar ao serviço de ' + v.dia, 'Refazendo o dia'],
          pe: 'Os dias seguintes se ajustam sozinhos em seguida.' };
      },
      folgaAnalisar: { passos: ['Buscando o serviço do militar', 'Testando a folga na escala, sem gravar', 'Comparando o antes e o depois'] },
      /* trocas */
      trocaAnalisar: { passos: ['Buscando os serviços dos dois militares', 'Testando a troca na escala, sem gravar', 'Comparando o antes e o depois'] },
      trocaAprovar: { titulo: 'Aprovando a troca', passos: ['Gravando a aprovação', 'Refazendo os dias da troca', 'Atualizando a lista'],
        pe: 'Os dias seguintes se ajustam sozinhos em seguida.' },
      trocaCancelar: { titulo: 'Cancelando a troca', passos: ['Gravando o cancelamento', 'Refazendo os dias da troca', 'Atualizando a lista'],
        pe: 'Os dias seguintes se ajustam sozinhos em seguida.' },
      /* o Cancelar a troca da célula da Escala (escalas-celula-cancelar-troca.js) */
      trocaCancelarEscala: { titulo: 'Cancelando a troca', passos: ['Gravando o cancelamento', 'Refazendo os dias da troca', 'Atualizando a grade'],
        pe: 'Os dias seguintes se ajustam sozinhos em seguida.' },
      trocaRegistrar: { titulo: 'Registrando as trocas', passos: ['Gravando as trocas', 'Refazendo os dias das trocas', 'Atualizando a lista'],
        pe: 'Os dias seguintes se ajustam sozinhos em seguida.' },
      trocaEditar: { titulo: 'Salvando a alteração da troca', passos: ['Gravando a alteração', 'Refazendo os dias da troca', 'Atualizando a lista'],
        pe: 'Os dias seguintes se ajustam sozinhos em seguida.' },
      /* o Salvar da Escala com uma troca alterada no painel da troca (escalas-editar-troca.js) */
      trocaEditarEscala: { titulo: 'Salvando a alteração da troca', passos: ['Gravando a alteração', 'Refazendo os dias da troca', 'Atualizando a grade'],
        pe: 'Os dias seguintes se ajustam sozinhos em seguida.' },
      /* usuários */
      afastamento: function (v) {
        return { titulo: 'Salvando ' + v.oQue + ' do ' + v.militar, passos: ['Gravando ' + v.oQue, 'Pondo os dias da escala na fila', 'Atualizando a ficha'], pe: 'Os dias seguintes se ajustam sozinhos em seguida.' };
      },
      /* a página Afastamentos: o Refazendo só quando mudam os dias de quem está na escala (v.refaz) */
      afastamentosSalvar: function (v) {
        return v.refaz
          ? { titulo: 'Salvando os afastamentos', passos: ['Gravando os afastamentos', 'Pondo os dias da escala na fila', 'Atualizando a tela'], pe: 'Os dias seguintes se ajustam sozinhos em seguida.' }
          : { titulo: 'Salvando os afastamentos', passos: ['Gravando os afastamentos', 'Atualizando a tela'] };
      },
      promover: { titulo: 'Salvando a promoção', passos: ['Gravando a promoção', 'Pondo os dias da escala na fila', 'Atualizando a ficha'], pe: 'Os dias seguintes se ajustam sozinhos em seguida.' },
      transferir: { titulo: 'Salvando a transferência', passos: ['Gravando a transferência', 'Pondo os dias da escala na fila', 'Atualizando a ficha'], pe: 'Os dias seguintes se ajustam sozinhos em seguida.' },
      dadosMilitar: { titulo: 'Salvando os dados', passos: ['Gravando os dados', 'Pondo os dias da escala na fila', 'Atualizando a ficha'], pe: 'Os dias seguintes se ajustam sozinhos em seguida.' },
      correcao: { titulo: 'Aprovando a correção', passos: ['Gravando a aprovação', 'Pondo os dias da escala na fila', 'Atualizando a lista'], pe: 'Os dias seguintes se ajustam sozinhos em seguida.' },
      antiguidade: { titulo: 'Salvando a antiguidade', passos: ['Gravando a nova ordem', 'Pondo os dias da escala na fila', 'Atualizando a lista'], pe: 'Os dias seguintes se ajustam sozinhos em seguida.' },
      /* ajustes, extrajornada e impressão */
      ajustesSalvar: function (v) {
        return { titulo: 'Salvando a distribuição do ' + v.unidade, passos: ['Gravando a distribuição', 'Pondo os dias da escala na fila', 'Atualizando a tela'], pe: 'Os dias seguintes se ajustam sozinhos em seguida.' };
      },
      ajustesAgendadaData: { titulo: 'Mudando a data da mudança agendada', passos: ['Gravando a nova data', 'Pondo os dias da escala na fila', 'Atualizando a tela'], pe: 'Os dias seguintes se ajustam sozinhos em seguida.' },
      ajustesAgendadaCancelar: { titulo: 'Cancelando a mudança agendada', passos: ['Gravando o cancelamento', 'Pondo os dias da escala na fila', 'Atualizando a tela'], pe: 'Os dias seguintes se ajustam sozinhos em seguida.' },
      estagiosSalvar: function (v) {
        return { titulo: 'Salvando os estágios da ' + v.unidade, passos: ['Gravando os estágios', 'Pondo os dias da escala na fila', 'Atualizando a tela'], pe: 'Os dias seguintes se ajustam sozinhos em seguida.' };
      },
      /* soOnde: só o Onde aparece mudou (a fila não é refeita) */
      ajustesSobreaviso: function (v) {
        return { titulo: 'Salvando o sobreaviso', passos: v.soOnde ? ['Gravando as regras', 'Atualizando a tela']
          : ['Gravando as regras', 'Refazendo a fila dos dias seguintes', 'Atualizando a tela'] };
      },
      ajustesOpVerao: { titulo: 'Salvando a Operação Verão', passos: ['Gravando as respostas', 'Atualizando a tela'] },
      ajustesExtrajornada: { titulo: 'Salvando as regras da extrajornada', passos: ['Gravando as regras', 'Atualizando a tela'] },
      ajustesPontuacao: { titulo: 'Salvando a pontuação', passos: ['Gravando os pesos', 'Pondo os dias da escala na fila', 'Atualizando a tela'], pe: 'Os dias seguintes se ajustam sozinhos em seguida.' },
      /* a prévia da Pontuação: as duas contas de cada unidade (com os pesos que valem e com os da tela) */
      pontuacaoPrevia: function (v) {
        return { passos: v.unidades.map(function (u) { return 'Refazendo os próximos 14 dias ' + (/ª/.test(u) ? 'da ' : 'do ') + u; }) };
      },
      opVeraoSalvar: { titulo: 'Salvando a Operação Verão', passos: ['Gravando os dias', 'Atualizando a grade'] },
      guardaVidasCivil: function (v) {
        return { titulo: v.remover ? 'Removendo do cadastro' : 'Salvando o guarda-vidas civil', passos: ['Gravando o cadastro'] };
      },
      /* o que costuma ser rápido nos Ajustes: a caixa só aparece se demorar */
      ajustesPrevia: function (v) {
        var passos = ['Conferindo o que muda'];
        if (v.agendada) passos.push('Comparando com a mudança agendada de ' + v.agendada);
        if (v.varias) passos.push('Comparando com as mudanças agendadas');
        return { titulo: 'Conferindo a distribuição do ' + v.unidade, passos: passos };
      },
      ajustesGuarnicao: { titulo: 'Salvando o dia da guarnição A', passos: ['Gravando o dia', 'Atualizando a tela'] },
      /* hoje: true copia os postos de hoje, false começa em branco, null não se sabe antes (a companhia vista do pelotão) */
      ajustesComecar: function (v) {
        var passo = v.hoje === true ? 'Copiando os postos de hoje' : v.hoje === false ? 'Começando em branco' : 'Montando as primeiras respostas';
        return { titulo: 'Começando a distribuição do ' + v.unidade, passos: [passo, 'Atualizando a tela'] };
      },
      ajustesHorario: { titulo: 'Salvando o horário de expediente', passos: ['Gravando o horário', 'Atualizando a tela'] },
      ajustesFeriado: function (v) {
        return { titulo: (v.remover ? 'Removendo o dia ' : 'Salvando o dia ') + v.dia, passos: ['Gravando o dia', 'Atualizando o calendário'] };
      },
      /* as outras telas: os pontinhos no botão na hora e a caixa só se passar de 1,5 s */
      folgaSolicitar: { titulo: 'Solicitando a folga', passos: ['Gravando o pedido'] },
      folgaAjustar: { titulo: 'Ajustando o saldo de folgas', passos: ['Gravando o ajuste'] },
      folgaRecusar: { titulo: 'Recusando a folga', passos: ['Gravando a recusa'] },
      folgaCancelarPedido: { titulo: 'Cancelando o pedido de folga', passos: ['Gravando o cancelamento'] },
      trocaAceitar: { titulo: 'Aceitando a troca', passos: ['Gravando o aceite'] },
      trocaRecusar: { titulo: 'Recusando a troca', passos: ['Gravando a recusa'] },
      trocaCancelarAlteracao: { titulo: 'Cancelando a alteração', passos: ['Gravando o cancelamento'] },
      trocaCancelarPedido: { titulo: 'Cancelando o pedido de troca', passos: ['Gravando o cancelamento'] },
      trocaEditarRapido: { titulo: 'Salvando a alteração da troca', passos: ['Gravando a alteração'] },
      trocaSolicitarVarias: { titulo: 'Solicitando as trocas', passos: ['Gravando o pedido'] },
      trocaAbrir: { titulo: 'Abrindo a troca', passos: ['Buscando a troca'] },
      trocaRegistroPdf: { titulo: 'Preparando o PDF do registro', passos: ['Buscando o registro', 'Desenhando as páginas'] },
      administradoresSalvar: { titulo: 'Salvando os administradores', passos: ['Gravando os papéis'] },
      usuarioNovo: { titulo: 'Salvando o novo usuário', passos: ['Gravando o cadastro'] },
      linkCriar: { titulo: 'Criando o link de acesso', passos: ['Gravando o link'] },
      linkCancelar: { titulo: 'Cancelando o link de acesso', passos: ['Gravando o cancelamento'] },
      promocoesSalvar: { titulo: 'Salvando as datas de promoção', passos: ['Gravando as datas'] },
      correcaoDecidir: function (v) { return { titulo: v.aprovar ? 'Aprovando a correção' : 'Recusando a correção', passos: ['Gravando a decisão'] }; },
      dadosSalvar: { titulo: 'Salvando os dados', passos: ['Gravando os dados'] },
      pedidoEnviar: { titulo: 'Enviando o pedido', passos: ['Gravando o pedido'] },
      senhaTrocar: { titulo: 'Trocando a senha', passos: ['Conferindo a senha atual', 'Gravando a senha nova'] },
      sairTodos: { titulo: 'Saindo de todos os aparelhos', passos: ['Encerrando as sessões'] },
      cnhEnviar: { titulo: 'Enviando a CNH', passos: ['Gravando o pedido'] },
      cadastroConfirmar: { titulo: 'Confirmando o cadastro', passos: ['Gravando a conferência'] },
      mensagemEnviar: { titulo: 'Enviando a mensagem', passos: ['Gravando a mensagem'] },
      cienciaRegistrar: { titulo: 'Registrando a ciência', passos: ['Gravando a ciência'] },
      comunicadoPublicar: { titulo: 'Publicando o comunicado', passos: ['Gravando o comunicado'] },
      extraPedido: { titulo: 'Enviando o pedido de extra', passos: ['Gravando o pedido'] },
      extraPedidosMes: { titulo: 'Salvando os pedidos do mês', passos: ['Gravando o prazo e as regras'] },
      extraCotas: { titulo: 'Salvando as cotas', passos: ['Gravando as cotas'] },
      cotasSugestao: { passos: ['Calculando a sugestão'] },
      /* com o mês lançado, as extras mudadas vão para a escala, que é refeita do primeiro dia mudado em diante */
      extraDistribuicao: function (v) {
        return v.refaz
          ? { titulo: 'Salvando a distribuição da extrajornada', passos: ['Gravando as extras', 'Refazendo os dias das extras'],
              pe: 'Os dias seguintes se ajustam sozinhos em seguida.' }
          : { titulo: 'Salvando a distribuição da extrajornada', passos: ['Gravando as extras'] };
      },
      extraLancar: { titulo: 'Lançando a extrajornada', passos: ['Gravando o lançamento', 'Refazendo os dias das extras'],
        pe: 'Os dias seguintes se ajustam sozinhos em seguida.' },
      sysbmPreparar: function (v) { return { titulo: 'Preparando o envio ao SYSBM', passos: [v.termo ? 'Conferindo o termo' : 'Buscando a escala do dia'] }; },
      bugLigar: { titulo: 'Ligando a mensagem ao bug', passos: ['Gravando a ligação'] },
      bugSituacao: { titulo: 'Salvando o bug', passos: ['Gravando a situação'] },
      bugSalvar: { titulo: 'Salvando o bug', passos: ['Gravando o bug'] },
      erroVisto: { titulo: 'Marcando o erro como visto', passos: ['Gravando a marca'] },
      recadoSalvar: { titulo: 'Salvando a mensagem', passos: ['Gravando a mensagem'] },
      lembreteCriar: { titulo: 'Criando o lembrete', passos: ['Gravando o lembrete'] },
      pdfGerar: { titulo: 'Preparando o PDF', passos: ['Montando as páginas'] },
      /* o Preencher pela sugestão: a leitura, um nível do placar por etapa (extrajornada-otimizador.js) e a conferência */
      sugestao: { titulo: 'Calculando a melhor distribuição',
        passos: ['Lendo os voluntários, as cotas e os dias', 'Cobrindo a falta vermelha', 'Cobrindo primeiro onde falta mais', 'Cobrindo a falta amarela',
                 'Colocando todas as cotas', 'Evitando quebrar a extra fora da cidade da companhia', 'Deixando cada um no próprio pelotão',
                 'Escolhendo quem vai para outro pelotão', 'Evitando passar do necessário', 'Escolhendo quem fica com cada lugar',
                 'Pesando a balança', 'Conferindo as regras de cada extra'],
        pe: 'Isso pode levar alguns minutos. Não feche esta página.', demora: 'Está demorando mais que o normal. Não feche esta página.' },
      imprimir: function (v) {
        return { titulo: 'Preparando o PDF', passos: ['Buscando a escala do período: ' + v.feitos + ' de ' + v.total + ' dias', 'Desenhando as páginas'] };
      }
    },

    /* gerais (usadas em mais de uma tela) */
    geral: {
      camposCorrigir: 'Há campos a corrigir. Revise os destacados em vermelho.',
      /* o campo de digitar e escolher (geral-combo-militar.js), vazio: o mesmo texto em todas as telas */
      digiteOuSelecione: 'Digite ou selecione',
      /* a lista de quem está no dia (geral-lista-dia.js): o campo do alto e as dicas do horário e da lixeira */
      listaDia: {
        adicionar: 'Adicionar militar',
        pesquisar: 'Pesquisar militar',
        horario: 'Mudar o horário',
        horarioDe: function (nome) { return 'Mudar o horário de ' + nome; },
        /* quem está desmarcado na lista de marcar: o horário escolhido o põe no dia */
        escolherHorarioDe: function (nome) { return 'Escolher o horário de ' + nome; },
        remover: function (nome) { return 'Remover ' + nome; },
        /* a lista de marcar (o Quem trabalha no dia): as dicas da caixa e do nome que abre o menu */
        porNoDia: 'Pôr no dia',
        tirarDoDia: 'Tirar do dia',
        editar: function (nome) { return 'Editar ' + nome; }
      },
      /* a seta de voltar dos níveis da caixa 2 (geral-caixa-flutuante.js): o nome de para onde volta fica à vista */
      voltar: 'Voltar',
      voltarPara: function (texto) { return texto ? 'Voltar para ' + texto : 'Voltar'; },
      /* o selo dos dias do período em datas (início e fim) */
      dias: function (n) { return n === 1 ? '1 dia' : n + ' dias'; },
      erroConexao: 'Erro de conexão. Tente novamente.',
      /* o título; o que fazer vem do geral-falha.js (RosterWork.falha) */
      falhaCarregar: 'Não foi possível carregar.',
      /* a leitura que falhou mesmo depois de o sistema tentar de novo sozinho (geral-falha.js): o motivo e o que fazer,
         embaixo do título de cada tela ("Não foi possível carregar a escala."); falhaRascunho, com mudança esperando o
         Salvar */
      falhaInternet: 'Confira a sua conexão e tente de novo.',
      falhaDemorou: 'O sistema demorou para responder. Tente de novo em alguns segundos.',
      falhaErro: 'Tente de novo. Se continuar, avise pelo Fale conosco.',
      falhaRascunho: 'A sua mudança continua no rascunho; o Salvar grava.',
      /* a chamada cortada, para a aba Erros do Programador (geral-api.js); s = os segundos até o corte, de 10 em 10 */
      corteTempo: function (s) { return 'O banco cortou a chamada por tempo, depois de ' + s + ' s'; },
      corteServidor: function (status, s) { return 'O servidor do banco não respondeu (' + status + '), depois de ' + s + ' s'; },
      corteSemResposta: function (s) { return 'A chamada ficou sem resposta do servidor, depois de ' + s + ' s'; },
      corteBanco: function (codigo, s) { return 'O banco desistiu da chamada (' + codigo + '), depois de ' + s + ' s'; },
      /* salvar — três falhas distintas (sem conexão / servidor / banco rejeitou) */
      semConexao: 'Sem conexão. Nada foi salvo. Verifique sua internet e tente de novo.',
      falhaServidor: 'Não foi possível concluir a ação. Atualize a página e tente de novo.',
      /* o Supabase recusou a entrada por excesso de entradas do mesmo endereço de internet
         (login e conferência da senha atual na troca de senha) */
      muitasEntradas: 'Muitas entradas seguidas nesta rede. Aguarde alguns minutos e tente de novo.',
      /* confirmação no modal geral-resumo; {pagina} = nome da tela. O título depende
         da ação: exclusão tem texto próprio (senão diria "alterações salvas" para algo apagado) */
      alteracoesSalvas: 'Alterações em {pagina} salvas com sucesso',
      exclusaoConcluida: 'Exclusão em {pagina} concluída',
      /* linha do resumo para cada unidade cuja escala o salvar refez (data já em DD/MM/AAAA) */
      escalaRefeita: function (unidade, data) { return 'Escala d' + artigo(unidade) + ' ' + unidade + ' refeita a partir de ' + data; },
      /* linha do resumo para o que saiu junto com a troca (datas já em DD/MM) */
      folgaSaiuJunto: function (quem, data) { return 'A folga do ' + quem + ' em ' + data + ' saiu junto com a troca.'; },
      mudancaSaiuJunto: function (quem, de, para) { return 'A mudança do serviço do ' + quem + ' de ' + de + ' para ' + para + ' saiu junto com a troca.'; },
      /* modal de data (a pergunta "A partir de quando vale?" fica no HTML) */
      dataMuitoAntiga: 'A data não pode ser mais de uma semana no passado.',
      /* a configuração (sem data própria) vale do dia de serviço em curso em diante */
      dataAntesDoServico: 'Escolha o serviço de hoje ou um dia depois.',
      /* dica do botão de adicionar desativado quando o posto está cheio (modelo e Editar do dia) */
      efetivoMaximo: 'Efetivo máximo: {n}',
      /* afastamento com data-limite (selo da Usuários, linha da Escala): "Férias até 31/10" */
      afastadoAte: function (situacao, data) { return situacao + ' até ' + data; },
      /* o x da etiqueta da linha "Filtros:", para o leitor de tela: "Tirar o filtro Situação: Férias" */
      tirarFiltro: function (tipo, valor) { return 'Tirar o filtro ' + tipo + ': ' + valor; }
    },

    /* rótulos de botão de avisos e confirmações */
    botoes: {
      continuar: 'Continuar',
      continuarEditando: 'Continuar editando',
      descartar: 'Descartar',
      sairSemSalvar: 'Sair sem salvar',
      sairECancelar: 'Sair e cancelar',
      continuarOCalculo: 'Continuar o cálculo',
      tentarDeNovo: 'Tentar de novo',
      fechar: 'Fechar',
      irParaLogin: 'Ir para o login',
      sairDeTodos: 'Sair de todos',
      excluirModelo: 'Excluir modelo',
      excluirViatura: 'Excluir viatura',
      excluirInstalacao: 'Excluir instalação',
      cancelar: 'Cancelar',
      aprovar: 'Aprovar',
      transferir: 'Transferir',
      remover: 'Remover',
      cancelarMudanca: 'Cancelar mudança',
      cancelarTroca: 'Cancelar a troca',
      voltar: 'Voltar',
      manter: 'Manter',
      promover: 'Promover',
      readmitir: 'Readmitir',
      darBaixa: 'Dar baixa',
      copiarMensagem: 'Copiar mensagem',
      mensagemCopiada: 'Mensagem copiada',
      cancelarLink: 'Cancelar link',
      salvar: 'Salvar',
      /* modal do banco de horas (folga e pontual) */
      contabilizar: 'Contabilizar',
      naoContabilizar: 'Não contabilizar',
      /* modal de resumo — reverter a ação recém-aplicada (última chance) */
      desfazer: 'Desfazer',
      desfazendo: 'Desfazendo…',
      /* modal de resumo — abre e fecha a lista das mudanças (n = quantas) */
      verDetalhes: function (n) { return 'Ver detalhes (' + n + ')'; },
      esconderDetalhes: 'Esconder detalhes'
    }

  };

  /* o aviso da saída do militar da escala (transferência, Tirar do ciclo, baixa, mudança de Setor,
     afastamento que sai da guarnição): a lista do que vai acontecer, com o item da escala e um item
     por troca, folga e extra do plano que a análise (escala_ciclo_retirar_analisar ou o
     afastamentos_salvar) devolve; a nota só quando há o que cancelar.
     opcoes = { tipo: 'transferencia' | 'tirar' | 'baixa' | 'setor' | 'licenca' | 'missao', escala: texto do item
     da escala, cotas: texto do item das cotas (só na baixa) }. Devolve { itens: [{ titulo, texto }], nota } */
  window.RosterWork.avisoSaida = function (pendencias, opcoes) {
    var M = window.RosterWork.mensagens;
    var S = M.saida;
    var p = pendencias || {};
    var horas = window.RosterWork.tempo.horas;
    /* "DD/MM/AAAA" -> "AAAAMMDD", para pôr os dias da troca em ordem */
    var ordem = function (d) { return d.split('/').reverse().join(''); };
    var itens = [{ titulo: S.tituloEscala, texto: opcoes.escala }];
    (p.trocas || []).forEach(function (t) {
      var dias = [t.servico, t.devolucao].filter(Boolean).sort(function (a, b) { return ordem(a).localeCompare(ordem(b)); });
      var situacao = (M.trocas.situacao[t.status] || '').toLowerCase();
      if (t.acao === 'tirar_parte') {
        var curtos = dias.map(function (d) { return d.slice(0, 5); });
        var diaParte = (t.sai === 'devolucao' ? t.devolucao : t.servico) || '';
        itens.push({ titulo: S.tituloTroca, texto: S.trocaParte(t.com, S.diasTroca(curtos), diaParte.slice(0, 5), horas(t.minutos), t.devedor, t.credor) });
      } else if (t.acao === 'cancelar_registro') {
        itens.push({ titulo: S.tituloTroca, texto: S.trocaRegistro(t.entre, S.diasTroca(dias), t.registro) });
      } else if (t.acao === 'cancelar_em_cima') {
        itens.push({ titulo: S.tituloTroca, texto: S.trocaEmCima(t.entre, S.diasTroca(dias), situacao) });
      } else {
        itens.push({ titulo: S.tituloTroca, texto: S.trocaCancelada(t.com, S.diasTroca(dias), situacao) });
      }
    });
    (p.folgas || []).forEach(function (f) {
      var situacao = f.situacao === 'pendente' ? '' : (M.folgas.situacao[f.situacao] || '').toLowerCase();
      itens.push({ titulo: S.tituloFolga, texto: S.folgaCancelada(f.dia, situacao, f.volta_saldo ? horas(f.minutos) : '') });
    });
    (p.extras || []).forEach(function (e) {
      itens.push({ titulo: S.tituloExtra, texto: S.extraSai(e.dia, e.unidade, opcoes.tipo !== 'baixa') });
    });
    var cancela = itens.length > 1;
    if (opcoes.cotas) itens.push({ titulo: S.tituloCotas, texto: opcoes.cotas });
    var notas = { transferencia: S.notaTransferencia, tirar: S.notaTirar, baixa: S.notaBaixa, setor: S.notaSetor, licenca: S.notaLicenca, missao: S.notaMissao };
    return { itens: itens, nota: cancela ? (notas[opcoes.tipo] || '') : '' };
  };
})();
