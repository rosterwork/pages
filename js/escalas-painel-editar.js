/* ============================================================
   ESCALAS — o Dia do painel (aba Funções): a lista do dia, a mesma para
   todos, só de leitura, por posto e função; para o admin, na aba
   Militares, a lista por pessoa e pelo jeito que cada um entrou
   (escalas-painel-militares.js, com as peças daqui, .sub.lista, que
   também monta a caixa Saiu da guarnição da Funções). As duas abas
   usam o mesmo dia lido, o mesmo rascunho e o mesmo desfazer: trocar
   de uma para a outra só refaz a lista (ctx.militares). O admin edita
   a partir dela: o menu Editar
   (só o que é do dia todo, o mesmo molde da caixa do pelotão na
   grade, prepararMenuDoDia: o Quem trabalha no dia, com De serviço,
   Extrajornada e Estagiários, Registrar troca de serviço,
   Remanejar militar, Adicionar viatura, Adicionar
   militar à guarnição, Adicionar afastamento, Adicionar autorização de
   viagem, Adicionar viatura na Distribuição e as listas Afastados e
   Autorizações de viagem; as viaturas só no painel, à esquerda)
   fica no subcabeçalho, com a linha do Automático embaixo
   (escalas-painel-automatico.js: a caixa Automático, o Soltar fixados
   e o Calcular automático); na aba Militares, só o Editar, sem o selo
   ADM; o nome do posto
   abre o menu dele (Neste dia; na viatura, o Temporariamente e, na da
   unidade, o Para sempre, que leva à Distribuição;
   escalas-painel-viatura.js, que também põe as viaturas fora da
   escala, numa caixa fechada, no fim das viaturas);
   cada linha que ele edita tem o lápis, que abre o menu da linha
   (escalas-painel-linha-menu.js: na Funções, o que é do lugar e o dia
   da pessoa; na aba Militares, o dia da pessoa), e a linha inteira também abre; quem o
   admin fixou ganha o selo Fixado; as observações também se editam
   aqui.
   Quem não é admin só lê (os postos mudam na Distribuição). Na
   Escala, o subcabeçalho tem para todos o Imprimir, à direita (antes
   do desfazer/refazer), que abre a sub-tela de impressão
   (escalas-impressao.js), e o Solicitar troca, à esquerda (à direita
   do menu Editar o dia, para o admin). O Solicitar troca e o
   Registrar troca de serviço abrem ali o formulário da troca
   (escalas-painel-troca.js); o Registrar grava na hora, fora do
   rascunho: só sem mudança não salva.
   Cada mudança vai para o rascunho do dia, e a lista mostra o dia
   como vai ficar (a prévia, escala_previa, já com o Ciclo que
   espera o Salvar); a prévia mostrada fica guardada com o rascunho
   (vista), e a lista das alterações do rodapé largo
   (escalas-rodape-alteracoes.js, pela gaveta.frases) compara com ela
   o dia gravado. Depois da troca que deixa alguém sem função, o
   atalho de pô-lo no lugar que o outro deixou fica no topo da lista.
   O desfazer/refazer anda no rascunho. Nada grava até
   o Salvar do rodapé do painel (escalas-painel-salvar.js), que grava
   junto com o Ciclo. O rascunho fica ao trocar de
   aba e de dia: o do dia de antes fica guardado na gaveta
   (escalas-rascunho-dias.js) e volta quando ele é aberto de novo, e
   o Salvar grava todos os dias (fechar o painel pergunta antes). Rascunho:
   { ajustes, pontuais, estornar, folgas, folgas_cancelar,
   folgas_horario ([{ id, cpf, hi, hf }]: o horário novo de uma folga
   gravada no dia, o Mudar o horário da folga), observacoes, abertas (as funções abertas sem ninguém, só na
   prévia: salvas vazias, somem), remanejar, devolver, unidades
   ([{ cpf, nome, lista }]: em quais unidades ele fica neste dia e em
   que horas, o Editar em quais unidades fica), mudar_dia
   ([{ cpf, de, para, periodos, onde }]: o serviço pelo ciclo passa
   daqui para outro dia ou, com "de", de outro dia para este (a Folga
   em outro dia do Quem cobre da vaga); a prévia e o Salvar mudam os
   dois dias),
   desfazer_mudanca ([{ id, dia }]: volta ao dia de antes; dia = o
   outro dia da mudança), tirar_mudanca ([{ id, contabilizar, dia }]:
   sai do dia novo e o de antes vira folga), remarcar_mudanca ([{ id,
   para, onde, dia }]: o Muda para outra data, no dia novo; dia = o de
   antes, que continua com a mesma marca), mudar_estagio ([{ cpf, para,
   periodos }]: o Mudar o dia do estágio; o estagiário sai daqui inteiro
   e o banco o põe no dia novo, no mesmo horário; periodos, só para a
   frase), automatico (o
   sistema decide o dia de novo, sem devolver cada um ao lugar de
   antes: o Soltar fixados com a caixa Automático marcada e o Adicionar
   com O sistema distribui), dia_automatico (a caixa Automático do dia,
   quando muda: true, marcada, o sistema arruma as funções; false,
   desmarcada, ele não põe nem tira ninguém; null, a gravada), linhas
   (com ela desmarcada, as funções de que o dia parte: as da tela quando
   ela foi desmarcada, calculada ou solta), calcular e calculado (o
   Calcular automático: pedido; já nas linhas), postos (as mudanças das
   viaturas: o Temporariamente e a viatura só deste dia, no formato das
   mudanças dos postos da Distribuição; escalas-painel-viatura.js) }.
   O menu da linha e o cartão embaixo dela, o Adicionar militar, o
   Remover do dia, o Mudar o horário do
   serviço e o Mudar o dia do serviço (sub-telas), o Remanejar
   militar, o Editar em quais unidades fica e a folga no dia
   (sub-tela) ficam em
   escalas-painel-linha-menu.js, -linha.js, -adicionar.js,
   -remover.js, -horario-dia.js, -mudar-dia.js, -remanejar.js,
   -unidades.js e -militar.js e usam a API daqui (.sub). Não têm
   botão próprio: enquanto se responde, a mudança entra no rascunho
   ao vivo (.sub.aoVivo, sobre a foto de quando a sub-tela ou o
   cartão abriu) e as telas mostram como fica; o Voltar ao dia e o X
   do cartão guardam o que foi respondido como um passo do desfazer,
   e o Salvar do rodapé grava tudo.
   A célula da grade (escalas-celula-editar.js) usa o mesmo rascunho
   com o painel fechado: montar sem o corpo, com opcoes.semLista; o
   dia é lido e a prévia refeita como no painel, sem a lista, só
   quando uma mudança pendente toca o dia (precisaPrevia); no dia
   que ela não toca, a caixa fica com o dia gravado, o mesmo da grade.
   O dia que vai mostrar a prévia já a pede junto com a leitura dele
   (pedirPrevia). opcoes.aoMostrar(dados) recebe cada leitura (null: falhou). O
   painel que abre no mesmo dia continua o rascunho. Com o painel
   aberto no dia, a caixa da célula trabalha no rascunho dele: ela
   pede as leituras com sub.ouvir(fn), e o que muda numa aparece na
   outra. Com a resposta ainda aberta na caixa, a lista já mostra o
   dia como vai ficar: a prévia que a grade pede para o dia traz a
   lista junto (escalas-dados.js › previaJunta), e a pergunta da
   caixa fica como está; ao fechar, a lista que já mostra a resposta
   não se refaz.
   O "Como fica a escala" do painel de decisão (Trocas e Folgas) também,
   no modo comparação (opção comparar): só leitura, com quem saiu
   riscado na função de onde saiu, quem entra pelo pedido com o "Novo"
   e quem o sistema remanejou só com a barra cinza (as marcas vêm do
   banco, pedido_escala_comparar).
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var ctx = null;       // { corpo, rodape, unidadeId, iso, admin, comparar, dados, chaveDados, emSub, comHistorico,
                        //   historico (o bloco das Alterações manuais, no fim do corpo), salvando,
                        //   sugestao, atalho (a sugestão da linha que acabou de mudar, que a lista mostra no topo),
                        //   semLista (o dia da célula, com o painel fechado), aoMostrar (a célula recebe cada leitura) }
  var base = null;      // o dia gravado (a última leitura): { dados, ajustes, pontuais }
  var rasc = null;      // a mudança em andamento, sobre o dia gravado
  var vista = null;     // a última prévia mostrada do rascunho: { marca (o rascunho dela), dados }; vai para a gaveta
                        //   com o dia
  var vivo = null;      // a sub-tela ou o lápis aberto: { foto (o rascunho do Dia quando abriu), ciclo (o do Ciclo),
                        //   mudou (o Dia mudou ao vivo), travado (pergunta pela metade ou conflito: o Salvar desliga) }
  var pilhaDesfazer = [];  // os rascunhos de antes de cada mudança ainda não salva (o Desfazer volta um passo)
  var pilhaRefazer = [];   // os rascunhos desfeitos
  var carregado = null;    // o rascunho de agora, enquanto as contas rodam com o de um dia guardado (comEstado)
  var vezUnidades = 0;     // a ordem das mudanças de unidade (rasc.vez: cpf -> a vez da dele)
  var dono = '';        // o dia do rascunho (unidade|dia): voltar de outra aba ao mesmo dia o encontra
  var pedido = 0;       // só a última leitura, prévia ou gravação pedida desenha
  var listaApagada = null;   // a lista esperando a prévia: { corpo, caixa, frase (as etapas da linha) }

  /* Chefe de Socorro e Oficial de Área são automáticos por normativa (o mais antigo do dia) */
  var BLOQUEADAS = /^(chefe de socorro|oficial de área)$/i;

  function msg() { return RosterWork.mensagens.escala; }
  function pecas() { return (RosterWork.escalasPainel && RosterWork.escalasPainel.pecas) || {}; }
  function copiar(o) { return JSON.parse(JSON.stringify(o)); }
  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }
  /* a gaveta dos dias (escalas-rascunho-dias.js; só na Escala) */
  function G() { return RosterWork.escalasRascunhoDias || null; }
  /* a unidade e o dia do rascunho (dono = unidade|dia) */
  function donoUnidade() { return dono ? dono.split('|')[0] : ''; }
  function donoIso() { return dono ? dono.split('|')[1] : ''; }

  /* ---------- o rascunho de outro dia (guardado na gaveta) ---------- */

  function exportar() { return { base: base, rasc: rasc, pilhaDesfazer: pilhaDesfazer, pilhaRefazer: pilhaRefazer, dono: dono, vista: vista }; }
  function importar(est) {
    base = est.base; rasc = est.rasc; pilhaDesfazer = est.pilhaDesfazer; pilhaRefazer = est.pilhaRefazer; dono = est.dono;
    vista = est.vista || null;
  }
  /* o rascunho de agora, com mudança ou passo, vai para a gaveta (antes de outro dia entrar) */
  function guardarAgora() {
    if (!G() || !base || !rasc || !dono || !(haMudanca() || pilhaDesfazer.length || pilhaRefazer.length)) return;
    fecharLinha('guardar');
    terminarVivo();
    G().guardar('dia', { chave: dono, unidadeId: donoUnidade(), iso: donoIso(), estado: exportar() });
  }
  /* o dia guardado volta (com a guarnição no subtítulo do painel) */
  function trazerGuardado(chave) {
    var item = G() && G().tirar('dia', chave);
    if (!item) return;
    importar(item.estado);
    if (ctx && RosterWork.escalasPainel.mostrarGuarnicao) {
      RosterWork.escalasPainel.mostrarGuarnicao(ctx.unidadeId, ctx.iso, (base.dados || {}).guarnicao || null);
    }
  }
  /* fn roda com o rascunho de um dia guardado no lugar do de agora (as contas do Salvar e da prévia), sem desenhar nada */
  function comEstado(est, fn) {
    var agora = exportar(), vivoAgora = vivo, carregadoAntes = carregado;
    if (!carregado) carregado = agora;
    importar(est);
    vivo = null;
    try { return fn(); } finally { importar(agora); vivo = vivoAgora; carregado = carregadoAntes; }
  }
  /* os rascunhos das outras unidades neste mesmo dia (os guardados e, nas contas com um guardado, o de agora) */
  function dasOutrasUnidades() {
    var ests = carregado ? [carregado] : [];
    if (G()) ests = ests.concat(G().doDia('dia', donoIso()).map(function (item) { return item.estado; }));
    return ests.filter(function (e) { return e.rasc && e.dono && e.dono !== dono && e.dono.split('|')[1] === donoIso(); })
      .map(function (e) { return e.rasc; });
  }

  /* ---------- horas no dia de serviço (minutos desde as 08h): contas do componente geral-horario ---------- */

  var horario = RosterWork.horario;
  var emMin = horario.emMin, faixa = horario.faixa, hhmm = horario.hhmm, periodo = horario.periodo, curta = horario.curta,
    cruza = horario.cruza, menos = horario.menos, uniao = horario.uniao, regua = horario.regua, opcoesHoras = horario.opcoesHoras;

  /* 1440 -> "24 horas"; 90 -> "1h30" (texto dos modais do banco de horas e do total do formulário) */
  function horasTexto(min) {
    return (min % 60 === 0) ? RosterWork.mensagens.folgas.horasExtenso(min / 60) : RosterWork.tempo.horas(min);
  }
  /* "das 20h às 21h e das 00h às 08h" (vazio quando é o dia todo) */
  function textoPeriodos(periodos) {
    if (periodos.length === 1 && periodos[0].hi === periodos[0].hf) return '';
    return periodos.map(function (p) { return msg().dasAs(curta(p.hi), curta(p.hf)); }).join(' e ');
  }

  /* ---------- rascunho ---------- */

  function vidPosto(posto) { return posto.tipo === 'viatura' ? posto.id : null; }
  function iidPosto(posto) { return posto.tipo === 'instalacao' ? posto.id : null; }
  function noLocal(a, posto, nomeFuncao) {
    return a.nome_funcao === nomeFuncao
      && (a.viatura_id || null) === vidPosto(posto)
      && (a.instalacao_id || null) === iidPosto(posto);
  }
  /* "da AA-01", "do Rancho": viatura é feminino; instalação pelo nome (a regra é a do escalas-painel.js) */
  function postoFeminino(posto) { return pecas().postoFeminino(posto); }
  /* "Efetivo da ABTR-14462": a função com o nome da tela (com a pessoa, cpf, o estagiário no Efetivo é "Estagiário");
     curto, com os nomes abreviados ("Rádio Op. da Central"), no título do horário do Editar onde fica */
  function funcaoNoPosto(funcao, posto, cpf, curto) {
    var p = pecas(), f = p.rotuloDaFuncao(posto, funcao, cpf);
    return curto ? msg().funcaoNoPosto(p.abreviarFuncao(f), p.abreviarPosto(posto.nome), postoFeminino(posto))
      : msg().funcaoNoPosto(f, posto.nome, postoFeminino(posto));
  }

  /* chave de um ajuste (compara rascunho × salvo) */
  function chave(a) {
    return [a.acao, a.cpf, a.nome_funcao, a.viatura_id || '', a.instalacao_id || '', a.substitui || '',
      a.hi || '', a.hf || '', a.acumula === false ? 'deixa' : 'acumula'].join('|');
  }
  function contagem(lista) {
    var c = {};
    lista.forEach(function (a) { var k = chave(a); c[k] = (c[k] || 0) + 1; });
    return c;
  }
  function mesmosAjustes(a, b) {
    var ca = contagem(a), cb = contagem(b), ka = Object.keys(ca);
    return ka.length === Object.keys(cb).length && ka.every(function (k) { return ca[k] === cb[k]; });
  }

  function mapaPontuais(lista) {
    var m = {};
    (lista || []).forEach(function (x) { m[x.cpf] = JSON.stringify([x.periodos || [], x.estagio_id || null]); });
    return m;
  }
  function difPontuais() {
    var a = mapaPontuais(base.pontuais), b = mapaPontuais(rasc.pontuais), n = 0;
    Object.keys(b).forEach(function (k) { if (a[k] !== b[k]) n++; });
    Object.keys(a).forEach(function (k) { if (!(k in b)) n++; });
    return n;
  }

  /* o Onde fica dos estagiários: os que mudaram, {cpf: as linhas marcadas | null (o sistema distribui)} */
  function ondeMudou() {
    var a = base.estagio_onde || {}, b = rasc.estagio_onde || {}, r = {};
    Object.keys(a).concat(Object.keys(b)).forEach(function (k) {
      if (JSON.stringify(a[k] || null) !== JSON.stringify(b[k] || null)) r[k] = b[k] || null;
    });
    return r;
  }
  function difOnde() { return Object.keys(ondeMudou()).length; }

  /* a mudança de dia no rascunho (mudar, desfazer, tirar ou remarcar; ou o dia do estágio)? */
  function comMudancaDeDia() {
    return rasc.mudar_dia.length > 0 || rasc.desfazer_mudanca.length > 0 || rasc.tirar_mudanca.length > 0
      || rasc.remarcar_mudanca.length > 0 || rasc.mudar_estagio.length > 0;
  }

  /* o rascunho muda a escala do dia? (funções, pontuais, folgas dadas ou canceladas, funções abertas, remanejados ou
     devolvidos, as unidades do dia, a mudança de dia, a caixa Automático, o Soltar fixados ou o Calcular automático; as observações, não) */
  function mudaAEscala() {
    if (!rasc || !base) return false;
    return mexeNoAutomatico() || !mesmosAjustes(base.ajustes, rasc.ajustes) || difPontuais() > 0 || difOnde() > 0 || rasc.folgas.length > 0
      || rasc.folgas_cancelar.length > 0 || rasc.folgas_horario.length > 0 || rasc.abertas.length > 0 || rasc.remanejar.length > 0 || rasc.devolver.length > 0
      || rasc.unidades.length > 0 || comMudancaDeDia() || rasc.postos.length > 0;
  }
  /* o rascunho mudou o dia gravado? (a escala ou as observações) */
  function haMudanca() {
    if (!rasc || !base) return false;
    return mudaAEscala() || rasc.observacoes.adicionar.length > 0 || rasc.observacoes.remover.length > 0;
  }

  /* o rascunho recomeça do dia gravado */
  function novoRascunho() {
    rasc = { ajustes: copiar(base.ajustes), pontuais: copiar(base.pontuais), estagio_onde: copiar(base.estagio_onde || {}),
      estornar: [], folgas: [], folgas_cancelar: [], folgas_horario: [],
      observacoes: { adicionar: [], remover: [] }, abertas: [], remanejar: [], devolver: [], unidades: [], vez: {},
      mudar_dia: [], desfazer_mudanca: [], tirar_mudanca: [], remarcar_mudanca: [], mudar_estagio: [], postos: [],
      dia_automatico: null, linhas: null, calcular: false, calculado: false };
  }

  /* ---------- a caixa Automático do dia (a linha do painel, escalas-painel-automatico.js) ---------- */

  /* a caixa do dia, com o rascunho: marcada (o padrão), o sistema arruma as funções; desmarcada, ele não põe nem tira
     ninguém. dados = a leitura do dia de outra unidade (a caixa dela) */
  function automatico(dados) {
    if (dados) return dados.dia_automatico !== false;
    if (!base) return true;
    return rasc && rasc.dia_automatico !== null ? rasc.dia_automatico : base.dados.dia_automatico !== false;
  }
  /* o rascunho mexe na caixa, calcula ou solta? */
  function mexeNoAutomatico() { return !!rasc.automatico || rasc.dia_automatico !== null || rasc.calcular || !!rasc.linhas; }

  /* com a caixa desmarcada, ninguém sai do lugar sozinho: o fixado que o administrador tira da função sai dela de vez
     (o tirar), senão continuaria onde a escala o tem. x = o trecho; dados = a leitura do dia de outra unidade */
  function sairDoLugar(cpf, posto, nomeFuncao, x, dados) {
    if (automatico(dados)) return;
    var nele = rasc.linhas && (!dados || dados === ctx.dados)
      ? rasc.linhas.some(function (l) { return l.cpf === cpf && noLocal(l, posto, nomeFuncao) && !!cruza(faixa(l), x); })
      : funcoesDoMilitar(cpf, dados && dados !== ctx.dados ? dados : base.dados).some(function (e) {
        return e.posto.id === posto.id && e.funcao === nomeFuncao && e.periodos.some(function (per) { return !!cruza(faixa(per), x); });
      });
    if (!nele) return;
    var ja = rasc.ajustes.filter(function (a) { return a.acao === 'tirar' && a.cpf === cpf && noLocal(a, posto, nomeFuncao); }).map(faixa);
    menos([x], ja).forEach(function (f) {
      var pr = periodo(f);
      rasc.ajustes.push({ acao: 'tirar', cpf: cpf, nome_funcao: nomeFuncao, viatura_id: vidPosto(posto), instalacao_id: iidPosto(posto), hi: pr.hi, hf: pr.hf });
    });
  }

  /* o dia gravado (a leitura, ou o que o banco devolve ao gravar) vira a base */
  function aceitar(dados) {
    base = {
      dados: dados,
      ajustes: dados.ajustes_salvos || [],
      /* estagio_id: o estágio por que ele entrou (Adicionar estagiário); nulo, a escala comum */
      pontuais: (dados.pontuais || []).map(function (x) { return { cpf: x.cpf, periodos: x.periodos || [], estagio_id: x.estagio_id || null }; }),
      /* o Onde fica dos estagiários (os postos do estágio marcados para cada um; sem ele, o sistema distribui) */
      estagio_onde: dados.estagio_onde || {}
    };
    novoRascunho();
    vista = null;
    if (!ctx) return;
    dono = ctx.unidadeId + '|' + ctx.iso;
    ctx.dados = dados;
    ctx.chaveDados = JSON.stringify(paraPrevia());
    /* a guarnição de serviço no dia vai ao subtítulo do painel */
    if (RosterWork.escalasPainel.mostrarGuarnicao) RosterWork.escalasPainel.mostrarGuarnicao(ctx.unidadeId, ctx.iso, dados.guarnicao || null);
  }

  /* o que vai à prévia (o dia como vai ficar; as observações e o motivo do remanejamento não mudam a escala: escrever
     não refaz a prévia) */
  function paraPrevia() {
    var r = { ajustes: rasc.ajustes, folgas: rasc.folgas };
    if (difPontuais() > 0) r.pontuais = rasc.pontuais;
    if (difOnde() > 0) r.estagio_onde = ondeMudou();
    if (rasc.folgas_cancelar.length) r.folgas_cancelar = rasc.folgas_cancelar;
    if (rasc.folgas_horario.length) {
      r.folgas_horario = rasc.folgas_horario.map(function (x) { return { id: x.id, hi: x.hi, hf: x.hf }; });
    }
    if (rasc.abertas.length) r.abertas = rasc.abertas;
    var reman = rasc.remanejar.filter(valeUnidade), devol = rasc.devolver.filter(valeUnidade), unid = rasc.unidades.filter(valeUnidade);
    if (reman.length) {
      r.remanejar = reman.map(function (x) {
        var o = { cpf: x.cpf, origem: x.origem, destino: x.destino, fica: x.fica };
        if (x.periodos) o.periodos = copiar(x.periodos);
        return o;
      });
    }
    if (devol.length) r.devolver = devol;
    /* as unidades do dia, no formato do banco (os nomes ficam só aqui, para a lista das alterações) */
    if (unid.length) {
      r.unidades = unid.map(function (x) {
        return { cpf: x.cpf, lista: x.lista.map(function (u) { return { unidade: u.unidade, periodos: copiar(u.periodos) }; }) };
      });
    }
    /* a mudança de dia, no formato do banco (o outro dia de cada uma fica só aqui, para as telas) */
    if (rasc.mudar_dia.length) r.mudar_dia = copiar(rasc.mudar_dia);
    if (rasc.desfazer_mudanca.length) r.desfazer_mudanca = rasc.desfazer_mudanca.map(function (x) { return x.id; });
    if (rasc.tirar_mudanca.length) {
      r.tirar_mudanca = rasc.tirar_mudanca.map(function (x) { return { id: x.id, contabilizar: !!x.contabilizar }; });
    }
    if (rasc.remarcar_mudanca.length) {
      r.remarcar_mudanca = rasc.remarcar_mudanca.map(function (x) { return { id: x.id, para: x.para, onde: x.onde }; });
    }
    if (rasc.mudar_estagio.length) r.mudar_estagio = rasc.mudar_estagio.map(function (x) { return { cpf: x.cpf, para: x.para }; });
    /* a caixa Automático do dia; desmarcada, as funções de que o dia parte e o Calcular automático */
    if (rasc.dia_automatico !== null) r.dia_automatico = rasc.dia_automatico;
    if (automatico()) {
      if (rasc.automatico) r.automatico = true;
    } else {
      if (rasc.linhas) r.linhas = rasc.linhas;
      if (rasc.calcular) r.calcular = true;
      if (rasc.calculado) r.calculado = true;
    }
    if (rasc.postos.length) r.postos = copiar(rasc.postos);
    return r;
  }
  /* o rascunho só muda as viaturas (e abre os lugares da viatura nova)? Aí o Dia vai só com elas, sem o resto e sem o
     "antes": o banco grava só as viaturas */
  function soPostos() {
    return !!rasc && !!base && rasc.postos.length > 0 && !mexeNoAutomatico() && mesmosAjustes(base.ajustes, rasc.ajustes)
      && difPontuais() === 0 && difOnde() === 0 && !comMudancaDeDia() && !rasc.folgas.length
      && !rasc.folgas_cancelar.length && !rasc.folgas_horario.length && !rasc.remanejar.length && !rasc.devolver.length && !rasc.unidades.length
      && !rasc.estornar.length && !rasc.observacoes.adicionar.length && !rasc.observacoes.remover.length;
  }
  /* o que vai ao banco no Salvar (com o automatico, o sistema distribui o dia de novo; o remanejar, com o motivo); as
     funções abertas não vão: a que ficou vazia some */
  function paraSalvar() {
    var r = paraPrevia();
    delete r.abertas;
    if (r.remanejar) r.remanejar = copiar(rasc.remanejar.filter(valeUnidade));
    r.estornar = rasc.estornar;
    r.folgas_cancelar = rasc.folgas_cancelar;
    r.observacoes = rasc.observacoes;
    return r;
  }

  /* ---------- leitura da prévia ---------- */

  /* dados = a leitura do dia de outra unidade (o Remanejar); sem ela, a do painel */
  function acharPosto(vi, ii, dados) {
    var lista = ((dados || (ctx && ctx.dados)) || {}).postos || [];
    for (var i = 0; i < lista.length; i++) {
      var po = lista[i];
      if ((po.tipo === 'viatura' && po.id === vi) || (po.tipo === 'instalacao' && po.id === ii)) return po;
    }
    return null;
  }
  function acharFuncao(posto, nomeFuncao, dados) {
    var po = posto && acharPosto(vidPosto(posto), iidPosto(posto), dados);
    var fs = (po && po.funcoes) || [];
    for (var i = 0; i < fs.length; i++) if (fs[i].nome === nomeFuncao) return fs[i];
    return null;
  }
  /* as pessoas da função do posto (a de vários lugares vem em mais de uma entrada: a de quem está nela, as vagas sem
     ninguém e a dos estagiários que vão junto) */
  function pessoasDaFuncao(posto, nomeFuncao, dados) {
    var po = posto && acharPosto(vidPosto(posto), iidPosto(posto), dados), r = [];
    ((po && po.funcoes) || []).forEach(function (f) { if (f.nome === nomeFuncao) r = r.concat(f.militares || []); });
    return r;
  }

  /* as funções do militar no dia (prévia atual): [{ posto, funcao, periodos, fixado, bloqueado, m }] */
  function funcoesDoMilitar(cpf, dados) {
    var lista = [];
    (((dados || (ctx && ctx.dados)) || {}).postos || []).forEach(function (po) {
      (po.funcoes || []).forEach(function (f) {
        (f.militares || []).forEach(function (m) {
          if (m.cpf === cpf) lista.push({ posto: po, funcao: f.nome, periodos: m.periodos || [], fixado: !!m.fixado, bloqueado: !!m.bloqueado, m: m });
        });
      });
    });
    return lista;
  }

  /* o militar de serviço no dia: { cpf, grad, nome, janelas, unidade, daUnidade, origem, pontual, outraUnidade, remanejado,
     parteFora } (null se não está de serviço). janelas = os horários de serviço dele nesta unidade, cada um com a origem;
     outraUnidade = também serve em outra unidade no dia; remanejado = { de, para, de_nome, para_nome, fica, automatico,
     parte } (null sem remanejamento; parte = { hi, hf }, quando foi só uma parte do serviço). A parte remanejada vista da
     unidade de origem: o serviço dele aqui é o resto, sem a marca (remanejado nulo), e a parte fica em parteFora, para a
     linha riscada (o Devolver e o Mudar o horário) */
  function militarDoDia(cpf) {
    var d = (ctx && ctx.dados) || {};
    var mil = null;
    (d.picker || []).forEach(function (u) {
      (u.militares || []).forEach(function (m) {
        if (m.cpf !== cpf) return;
        var rm = m.remanejado || null;
        var fora = rm && rm.parte && !rm.fica && String(rm.de) === String(ctx && ctx.unidadeId) ? rm : null;
        mil = { cpf: cpf, grad: m.grad || '', nome: m.nome || '', janelas: m.disp || [], unidade: u.unidade_nome, daUnidade: !!u.editando, deFolga: false,
          outraUnidade: !!m.outra_unidade, remanejado: fora ? null : rm, parteFora: fora };
      });
    });
    if (!mil) return null;
    var fs = funcoesDoMilitar(cpf);
    var sf = (d.sem_funcao || []).filter(function (m) { return m.cpf === cpf; })[0];
    mil.origem = (fs[0] && fs[0].m.origem) || (sf && sf.origem) || 'sistema';
    mil.pontual = (rasc.pontuais || []).some(function (x) { return x.cpf === cpf; });
    return mil;
  }

  /* quem ocupa o Chefe de Socorro / Oficial de Área no dia: { "posto|função": { posto, funcao, por: { cpf: { nome, periodos } } } } */
  function papeis(dados) {
    var r = {};
    ((dados && dados.postos) || []).forEach(function (po) {
      (po.funcoes || []).forEach(function (f) {
        if (!BLOQUEADAS.test(f.nome)) return;
        var k = po.id + '|' + f.nome;
        r[k] = r[k] || { posto: po, funcao: f.nome, por: {} };
        /* o mesmo militar em mais de uma linha (outro no meio): os horários de todas */
        (f.militares || []).forEach(function (m) {
          var ja = r[k].por[m.cpf];
          r[k].por[m.cpf] = { nome: nomeDe(m), periodos: (ja ? ja.periodos : []).concat(m.periodos || []) };
        });
      });
    });
    return r;
  }

  /* ---------- operações (chamadas pela lista e pelas sub-telas) ---------- */

  function colocacao(c, f, substitui) {
    var pr = periodo(f);
    return { acao: 'colocar', cpf: c.cpf, nome_funcao: c.funcao, viatura_id: vidPosto(c.posto), instalacao_id: iidPosto(c.posto),
      substitui: substitui || null, hi: pr.hi, hf: pr.hf, acumula: true };
  }

  /* os trechos da janela w em que a função do posto já tem outra pessoa */
  function trechosComOutros(posto, nomeFuncao, cpf, w, dados) {
    var xs = [];
    pessoasDaFuncao(posto, nomeFuncao, dados).forEach(function (m) {
      if (m.cpf === cpf) return;
      (m.periodos || []).forEach(function (per) { var x = cruza(w, faixa(per)); if (x) xs.push(x); });
    });
    return xs.length ? uniao(xs) : [];
  }

  /* corta o trecho x das colocações manuais do militar que passam o filtro */
  function aparar(cpf, filtro, x) {
    var novos = [];
    rasc.ajustes.forEach(function (a) {
      if (a.acao !== 'colocar' || a.cpf !== cpf || !filtro(a) || !cruza(faixa(a), x)) { novos.push(a); return; }
      menos([faixa(a)], [x]).forEach(function (f) {
        var b = copiar(a), pr = periodo(f);
        b.hi = pr.hi; b.hf = pr.hf;
        novos.push(b);
      });
    });
    rasc.ajustes = novos;
  }

  /* põe o militar numa função nos horários escolhidos (formulário). Com a pessoa da linha (sai = o cpf dela, ou de quem
     ele substitui), só ela sai; sem ela, na função de um lugar, com a caixa Automático do dia marcada, quem estava lá sai
     dela naquele trecho (o automático é substituído só naquela parte; a colocação manual é cortada); com ela desmarcada, e
     na de vários lugares, ele entra junto com quem já está. No lugar aberto (aberta, o Editar os militares), ninguém sai, e o
     lugar deixa de ser aberto.
     c = { cpf, posto, funcao, periodos, sistema, refazer (o sistema refaz o dia do zero; o fixado fica), sai, aberta,
     pontual: { contabilizar, manter (o pontual gravado e contabilizado que muda as horas: o banco de horas fica como
     estava), periodos (o serviço a mais só nessas horas, as livres, quando ele já trabalha no resto), estagio_id (o estágio
     por que ele entra; sem ele, quem já está no dia continua como entrou e quem entra vai para a escala comum) } | null,
     dados (a leitura do dia da unidade do posto, quando não é a do painel) } */
  function aplicarColocacao(c) {
    if (c.pontual) {
      var ja = rasc.pontuais.filter(function (x) { return x.cpf === c.cpf; })[0];
      var entra = { cpf: c.cpf, periodos: c.pontual.periodos || c.periodos, contabilizar: !!c.pontual.contabilizar,
        estagio_id: c.pontual.estagio_id || (ja && ja.estagio_id) || null };
      if (c.pontual.manter) entra.manter_banco = true;
      rasc.pontuais = rasc.pontuais.filter(function (x) { return x.cpf !== c.cpf; }).concat([entra]);
      rasc.estornar = rasc.estornar.filter(function (x) { return x !== c.cpf; });
    }
    if (c.refazer) rasc.automatico = true;
    if (c.sistema) return;
    /* o cadeado que o impedia nesta função neste dia sai: o administrador o põe nela */
    rasc.ajustes = rasc.ajustes.filter(function (a) { return !(a.acao === 'impedir' && a.cpf === c.cpf && noLocal(a, c.posto, c.funcao)); });
    if (c.aberta) tirarAberta({ viatura_id: vidPosto(c.posto), instalacao_id: iidPosto(c.posto), nome_funcao: c.funcao });
    var janelas = c.periodos.map(faixa);
    var varios = pecas().variosLugares(c.funcao);
    var saem = c.aberta ? [] : pessoasDaFuncao(c.posto, c.funcao, c.dados).filter(function (m) {
      return c.sai ? m.cpf === c.sai : !varios && automatico(c.dados);
    });
    janelas.forEach(function (w) {
      var resto = [w];
      saem.forEach(function (m) {
        if (m.cpf === c.cpf) return;
        (m.periodos || []).forEach(function (per) {
          var x = cruza(w, faixa(per));
          if (!x) return;
          if (m.fixado) {
            aparar(m.cpf, function (a) { return noLocal(a, c.posto, c.funcao); }, x);
            sairDoLugar(m.cpf, c.posto, c.funcao, x, c.dados);
            rasc.ajustes.push(colocacao(c, x, m.substitui && m.substitui !== m.cpf ? m.substitui : null));
          } else {
            rasc.ajustes.push(colocacao(c, x, m.cpf));
          }
          resto = menos(resto, [x]);
        });
      });
      resto.forEach(function (x) { rasc.ajustes.push(colocacao(c, x, null)); });
    });
  }

  /* tira o militar de uma função num trecho (o seletor, na vaga vazia: quem entra deixa o que tinha): o trecho
     manual é cortado; o automático ganha o "tirar" */
  function deixarFuncao(cpf, posto, nomeFuncao, per) {
    var x = faixa(per);
    function tirar(f) {
      var pr = periodo(f);
      rasc.ajustes.push({ acao: 'tirar', cpf: cpf, nome_funcao: nomeFuncao, viatura_id: vidPosto(posto), instalacao_id: iidPosto(posto), hi: pr.hi, hf: pr.hf });
    }
    /* ele na função pode vir em pedaços (o fixado e o do sistema, um ao lado do outro): cada um sai do seu jeito */
    var ms = pessoasDaFuncao(posto, nomeFuncao).filter(function (o) { return o.cpf === cpf; });
    var fixos = ms.filter(function (o) { return o.fixado; });
    if (!fixos.length) { tirar(x); return; }
    aparar(cpf, function (a) { return noLocal(a, posto, nomeFuncao); }, x);
    if (!fixos[0].estagio) sairDoLugar(cpf, posto, nomeFuncao, x);
    var doSistema = [];
    ms.forEach(function (o) {
      if (o.fixado) return;
      (o.periodos || []).forEach(function (p) { var y = cruza(faixa(p), x); if (y) doSistema.push(y); });
    });
    if (doSistema.length) uniao(doSistema).forEach(tirar);
  }

  /* grava no rascunho o que mudou no militar no dia. abertura e linhas =
     [{ posto, funcao, hi, hf, manual, subst, acumula, intacta }]; só mexe nas funções que mudaram */
  function aplicarMilitar(cpf, abertura, linhas) {
    function chaveDe(l) { return l.posto.tipo + ':' + l.posto.id + '|' + l.funcao; }
    function cobertura(ls) { return JSON.stringify(uniao(ls.map(function (l) { return faixa(l); }))); }
    function manuais(ls) {
      return ls.filter(function (l) { return l.manual; })
        .map(function (l) { return l.hi + '-' + l.hf + '-' + (l.subst || ''); }).sort().join(',');
    }
    var refs = {};
    abertura.concat(linhas).forEach(function (l) { refs[chaveDe(l)] = l; });
    Object.keys(refs).forEach(function (k) {
      var ref = refs[k];
      var antes = abertura.filter(function (l) { return chaveDe(l) === k; });
      var depois = linhas.filter(function (l) { return chaveDe(l) === k; });
      /* a mesma cobertura com as mesmas colocações manuais (ex.: só dividiu, sem mudar as horas): nada muda */
      if (cobertura(antes) === cobertura(depois) && manuais(antes) === manuais(depois)) return;
      rasc.ajustes = rasc.ajustes.filter(function (a) {
        return !(a.acao === 'colocar' && a.cpf === cpf && noLocal(a, ref.posto, ref.funcao));
      });
      var mexidas = depois.filter(function (l) { return !l.intacta; });
      depois.forEach(function (l) {
        /* o automático intacto fica como está, a não ser que um trecho mexido passe por cima dele */
        var tocada = mexidas.some(function (x) { return x !== l && cruza(faixa(x), faixa(l)); });
        if (!l.manual && l.intacta && !tocada) return;
        rasc.ajustes.push({ acao: 'colocar', cpf: cpf, nome_funcao: ref.funcao, viatura_id: vidPosto(ref.posto), instalacao_id: iidPosto(ref.posto),
          substitui: l.subst || null, hi: l.hi, hf: l.hf, acumula: l.acumula !== false });
      });
      var cobertas = depois.map(function (l) { return faixa(l); });
      antes.filter(function (l) { return l.manual; }).forEach(function (l) {
        menos([faixa(l)], cobertas).forEach(function (f) { sairDoLugar(cpf, ref.posto, ref.funcao, f); });
      });
      antes.filter(function (l) { return !l.manual; }).forEach(function (l) {
        menos([faixa(l)], cobertas).forEach(function (f) {
          var pr = periodo(f);
          rasc.ajustes.push({ acao: 'tirar', cpf: cpf, nome_funcao: ref.funcao, viatura_id: vidPosto(ref.posto), instalacao_id: iidPosto(ref.posto), hi: pr.hi, hf: pr.hf });
        });
      });
    });
  }

  /* tira das colocações e dos cortes manuais do militar os trechos dados (o resto de cada um continua); a função em que
     ele não pode neste dia vale o dia todo e fica */
  function cortarAjustes(cpf, trechos) {
    var novos = [];
    rasc.ajustes.forEach(function (a) {
      if (a.cpf !== cpf || a.acao === 'impedir') { novos.push(a); return; }
      menos([faixa(a)], trechos).forEach(function (f) {
        var b = copiar(a), pr = periodo(f);
        b.hi = pr.hi; b.hf = pr.hf;
        novos.push(b);
      });
    });
    rasc.ajustes = novos;
  }

  /* Remover do dia (militar do ciclo): folga do dia inteiro e as colocações dele saem. Com periodos (quem também
     serve em outra unidade no dia), a folga e o corte valem só nesses horários: o serviço de lá não muda. motivo: o
     Motivo da folga (opcional; vazio não vai) */
  function darFolga(cpf, contabilizar, periodos, motivo) {
    var texto = String(motivo || '').trim();
    var folga = function (hi, hf) {
      var f = { cpf: cpf, hi: hi, hf: hf, contabilizar: !!contabilizar };
      if (texto) f.motivo = texto;
      return f;
    };
    rasc.folgas = rasc.folgas.filter(function (f) { return f.cpf !== cpf; });
    if (periodos && periodos.length) {
      periodos.forEach(function (p) { rasc.folgas.push(folga(p.hi, p.hf)); });
      cortarAjustes(cpf, periodos.map(faixa));
      return;
    }
    rasc.folgas.push(folga(null, null));
    rasc.ajustes = rasc.ajustes.filter(function (a) { return a.cpf !== cpf; });
  }

  /* Remover do dia (pontual): sai do dia; estornar = as horas que ele somou saem do banco de horas.
     Quem tem outro serviço aqui no dia (ex.: a extra) perde só os ajustes manuais das horas do pontual */
  function tirarPontual(cpf, estornar) {
    var mil = militarDoDia(cpf);
    var pont = rasc.pontuais.filter(function (x) { return x.cpf === cpf; })[0];
    var horas = ((pont && pont.periodos) || []).map(faixa);
    var outras = mil ? menos(mil.janelas.map(faixa), horas) : [];
    rasc.pontuais = rasc.pontuais.filter(function (x) { return x.cpf !== cpf; });
    if (outras.length) cortarAjustes(cpf, horas);
    else rasc.ajustes = rasc.ajustes.filter(function (a) { return a.cpf !== cpf; });
    if (estornar && rasc.estornar.indexOf(cpf) < 0) rasc.estornar.push(cpf);
  }

  /* Cancelar folga (a folga no dia): a folga sai e o militar volta ao serviço; o desfazer a dá de novo igual */
  function cancelarFolga(id) {
    if (rasc.folgas_cancelar.indexOf(id) < 0) rasc.folgas_cancelar.push(id);
  }

  /* Mudar o horário da folga (a folga gravada no dia, id = o lançamento dela): o horário novo (periodo); o gravado
     (gravado = { hi, hf }) tira a mudança. As colocações manuais dele nas horas da folga saem */
  function mudarHorarioFolga(id, cpf, periodo, gravado) {
    rasc.folgas_horario = rasc.folgas_horario.filter(function (x) { return x.id !== id; });
    if (gravado && gravado.hi === periodo.hi && gravado.hf === periodo.hf) return;
    rasc.folgas_horario.push({ id: id, cpf: cpf, hi: periodo.hi, hf: periodo.hf });
    cortarAjustes(cpf, [faixa(periodo)]);
  }
  /* o horário da folga no rascunho (null: o gravado) */
  function horarioFolgaNoRascunho(id) {
    var x = rasc && rasc.folgas_horario.filter(function (h) { return h.id === id; })[0];
    return x ? { hi: x.hi, hf: x.hf } : null;
  }

  /* os ajustes manuais do militar nos postos desta unidade (aqui = true) ou nos das outras (aqui = false) saem */
  function cortarAjustesDaUnidade(cpf, aqui) {
    rasc.ajustes = rasc.ajustes.filter(function (a) {
      return a.cpf !== cpf || !!acharPosto(a.viatura_id || null, a.instalacao_id || null) !== aqui;
    });
  }

  /* a mudança de unidade dele que ainda está no rascunho sai (o Remanejar militar, o Devolver e o Editar em quais unidades fica) */
  function largarUnidades(cpf) {
    rasc.vez[cpf] = ++vezUnidades;
    rasc.remanejar = rasc.remanejar.filter(function (x) { return x.cpf !== cpf; });
    rasc.devolver = rasc.devolver.filter(function (x) { return x !== cpf; });
    rasc.unidades = rasc.unidades.filter(function (x) { return x.cpf !== cpf; });
  }
  /* a mudança de unidade dele (x = o cpf ou a entrada do rascunho) vale? O Editar em quais unidades fica feito depois, pela
     célula ou pelo painel de outra unidade, fica no lugar dela */
  function valeUnidade(x) {
    var cpf = x.cpf || x;
    return !dasOutrasUnidades().some(function (r) {
      return r.vez[cpf] > (rasc.vez[cpf] || 0) && r.unidades.some(function (y) { return y.cpf === cpf; });
    });
  }
  /* o rascunho de outra unidade muda ele de unidade neste dia? */
  function mudadoNaOutra(cpf) {
    return dasOutrasUnidades().some(function (r) {
      return r.devolver.indexOf(cpf) >= 0 || r.remanejar.concat(r.unidades).some(function (y) { return y.cpf === cpf; });
    });
  }
  function remanejadoGravado(cpf) {
    return (base.dados.picker || []).some(function (u) {
      return (u.militares || []).some(function (m) { return m.cpf === cpf && !!m.remanejado; });
    });
  }

  /* Devolver (o Remover do remanejado): ele volta só para a unidade de origem (o gravado vai no devolver; o que ainda está
     no rascunho só sai dele, e o do rascunho de outra unidade dá lugar à de origem). As colocações manuais dele na unidade de destino saem (no painel do destino, as daqui; no da
     origem, as das outras) */
  function devolverRemanejado(cpf) {
    var mil = militarDoDia(cpf), rm = mil && (mil.remanejado || mil.parteFora);
    largarUnidades(cpf);
    if (rm && mudadoNaOutra(cpf)) {
      rasc.unidades.push({ cpf: cpf, nome: nomeDe(mil), lista: [{ unidade: rm.de, periodos: [{ hi: '08:00', hf: '08:00' }], nome: rm.de_nome, horas: '' }] });
    } else if (remanejadoGravado(cpf)) rasc.devolver.push(cpf);
    var daqui = !!(rm && String(rm.de) === String(ctx.unidadeId));
    cortarAjustesDaUnidade(cpf, !daqui);
  }

  /* Tirar do dia o remanejado: a folga desfaz o remanejamento gravado (no banco), então o rascunho só larga o devolver
     dele */
  function largarRemanejado(cpf) {
    rasc.devolver = rasc.devolver.filter(function (x) { return x !== cpf; });
  }

  /* o remanejamento (o Remanejar militar, o Oficial de Área e o Quem cobre): lista = [{ cpf, origem, destino, fica,
     motivo, periodos }] (periodos = só essa parte do serviço vai; o banco refaz as duas unidades no dia) */
  function remanejar(lista) {
    var cpfs = lista.map(function (x) { return x.cpf; });
    cpfs.forEach(function (cpf) { rasc.vez[cpf] = ++vezUnidades; });
    rasc.remanejar = rasc.remanejar.filter(function (x) { return cpfs.indexOf(x.cpf) < 0; }).concat(copiar(lista));
  }

  /* Editar em quais unidades fica: em quais unidades ele fica e em que horas, no lugar do que o rascunho tinha dele: lista =
     [{ unidade, periodos, nome, horas }] (nome e horas = a unidade e o horário na frase da lista das alterações; horas
     vazia, o serviço todo); igual = é como está gravado: só vai se o rascunho de outra unidade muda ele. As colocações
     manuais dele ficam só nas horas em que ele está na unidade do posto: nos postos daqui, as horas daqui; nos outros, as
     das outras unidades */
  function mudarUnidades(cpf, nome, lista, igual) {
    largarUnidades(cpf);
    if (igual && !mudadoNaOutra(cpf)) return;
    rasc.unidades.push({ cpf: cpf, nome: nome, lista: copiar(lista) });
    function foraDe(daqui) {
      var fs = [];
      lista.forEach(function (u) { if ((String(u.unidade) === String(ctx.unidadeId)) === daqui) fs = fs.concat(u.periodos.map(faixa)); });
      return menos([[0, 1440]], fs);
    }
    var corte = { daqui: foraDe(true), dasOutras: foraDe(false) }, novos = [];
    rasc.ajustes.forEach(function (a) {
      if (a.cpf !== cpf || a.acao === 'impedir') { novos.push(a); return; }
      menos([faixa(a)], acharPosto(a.viatura_id || null, a.instalacao_id || null) ? corte.daqui : corte.dasOutras).forEach(function (f) {
        var b = copiar(a), pr = periodo(f);
        b.hi = pr.hi; b.hf = pr.hf;
        novos.push(b);
      });
    });
    rasc.ajustes = novos;
  }

  /* Mudar o dia do serviço: x = { cpf, de (o dia de antes, quando não é este: a Folga em outro dia do Quem cobre da vaga
     traz para cá o serviço do dia escolhido), para (o dia novo, AAAA-MM-DD), periodos ([{ hi, hf }], as horas que mudam;
     vazio, o serviço inteiro), onde (o Onde fica do dia novo, no formato do banco) }. O serviço que sai daqui leva junto as colocações
     manuais dele nessas horas; o banco põe a marca no dia de antes e o serviço no dia novo */
  function mudarDia(x) {
    if (!x.de || x.de === ctx.iso) cortarAjustes(x.cpf, x.periodos.map(faixa));
    rasc.mudar_dia = rasc.mudar_dia.filter(function (m) { return m.cpf !== x.cpf; }).concat([copiar(x)]);
  }
  /* a mudança de dia dele ainda no rascunho (a prévia a mostra, mas ela só ganha número no banco ao salvar): 'sai' (o
     serviço daqui vai para outro dia), 'vem' (o de outro dia vem para este) ou null */
  function mudancaNoRascunho(cpf) {
    var x = rasc && rasc.mudar_dia.filter(function (m) { return m.cpf === cpf; })[0];
    if (!x) return null;
    return x.de && x.de !== ctx.iso ? 'vem' : 'sai';
  }
  /* larga a mudança de dia dele que ainda está no rascunho (o Remover do dia de quem vem e o Desfazer a mudança de quem
     sai, antes de salvar) */
  function largarMudancaDia(cpf) {
    rasc.mudar_dia = rasc.mudar_dia.filter(function (m) { return m.cpf !== cpf; });
  }

  /* desfazer a mudança de dia (o lápis da folga no dia de antes, ou o Devolver do Remover no dia novo): id = a mudança,
     dia = o outro dia dela (as telas o marcam e o leem de novo). No dia novo, as colocações manuais dele nas horas que
     saem (periodos) saem deste dia */
  function desfazerMudanca(id, dia, cpf, periodos) {
    if (cpf && periodos) cortarAjustes(cpf, periodos.map(faixa));
    rasc.desfazer_mudanca = rasc.desfazer_mudanca.filter(function (x) { return x.id !== id; }).concat([{ id: id, dia: dia }]);
  }

  /* tirar do dia novo quem mudou de dia (o Tirar do dia do Remover): ele sai daqui e o dia de antes vira folga, contada
     ou não no banco de horas */
  function tirarMudanca(id, contabilizar, dia, cpf, periodos) {
    if (cpf && periodos) cortarAjustes(cpf, periodos.map(faixa));
    rasc.tirar_mudanca = rasc.tirar_mudanca.filter(function (x) { return x.id !== id; })
      .concat([{ id: id, contabilizar: !!contabilizar, dia: dia }]);
  }

  /* o Muda para outra data de quem veio de outro dia (no dia novo): o serviço sai daqui e vai inteiro para "para" (onde =
     o Onde fica de lá, no formato do banco); dia = o dia de antes, que continua com a mesma marca (as telas o leem de novo:
     a dica dele passa a dizer o dia novo). As colocações manuais dele nas horas que saem (periodos) saem deste dia */
  function remarcarMudanca(id, para, onde, dia, cpf, periodos) {
    if (cpf && periodos) cortarAjustes(cpf, periodos.map(faixa));
    rasc.remarcar_mudanca = rasc.remarcar_mudanca.filter(function (x) { return x.id !== id; })
      .concat([{ id: id, para: para, onde: copiar(onde), dia: dia }]);
  }

  /* Mudar o dia do estágio: x = { cpf, para (o dia novo, AAAA-MM-DD), periodos (o estágio dele aqui, só para a frase) }.
     Ele sai daqui inteiro, como no Remover deste dia (o pontual e as colocações manuais), e com o Onde fica dele; o banco
     o põe no dia novo, no mesmo horário, e o sistema distribui */
  function mudarEstagio(x) {
    tirarPontual(x.cpf, false);
    delete rasc.estagio_onde[x.cpf];
    rasc.mudar_estagio = rasc.mudar_estagio.filter(function (m) { return m.cpf !== x.cpf; }).concat([copiar(x)]);
  }

  /* os outros dias que o rascunho do Dia muda (a mudança de dia mexe em dois dias): AAAA-MM-DD, sem repetir */
  function outrosDias() {
    if (!rasc) return [];
    var dias = [], iso = donoIso();
    rasc.mudar_dia.map(function (x) { return x.de && x.de !== iso ? x.de : x.para; })
      .concat(rasc.desfazer_mudanca.map(function (x) { return x.dia; }), rasc.tirar_mudanca.map(function (x) { return x.dia; }),
        rasc.remarcar_mudanca.map(function (x) { return x.dia; }), rasc.remarcar_mudanca.map(function (x) { return x.para; }),
        rasc.mudar_estagio.map(function (x) { return x.para; }))
      .forEach(function (d) { if (d && d !== iso && dias.indexOf(d) < 0) dias.push(d); });
    return dias;
  }

  /* quem passa o serviço (ou o estágio) daqui para outro dia no rascunho (a frase da lista do rodapé largo; quem vem de
     outro dia entra na frase de quem entrou numa função): { cpf: { para: 'DD/MM', horas, estagio } } */
  function mapaMudancas() {
    var r = {};
    function anotar(x, estagio) {
      var p = String(x.para || '').split('-');
      r[x.cpf] = { para: p.length === 3 ? p[2] + '/' + p[1] : '', horas: textoPeriodos(x.periodos || []), estagio: estagio };
    }
    ((rasc && rasc.mudar_dia) || []).forEach(function (x) { if (!x.de || x.de === donoIso()) anotar(x, false); });
    ((rasc && rasc.mudar_estagio) || []).forEach(function (x) { anotar(x, true); });
    return r;
  }

  function pontualSalvo(cpf) { return (base.pontuais || []).some(function (x) { return x.cpf === cpf; }); }
  /* o pontual gravado no dia, como a leitura do dia gravado traz: { periodos, contabilizado, minutos (as horas que ele
     tem no banco de horas por este dia; sem o número na leitura, as do horário) } ou null */
  function pontualGravado(cpf) {
    var x = base && ((base.dados || {}).pontuais || []).filter(function (p) { return p.cpf === cpf; })[0];
    if (!x) return null;
    var minutos = x.contabilizado_min != null ? Number(x.contabilizado_min)
      : uniao((x.periodos || []).map(faixa)).reduce(function (t, f) { return t + f[1] - f[0]; }, 0);
    return { periodos: x.periodos || [], contabilizado: !!x.contabilizado, minutos: minutos };
  }

  /* uma mudança da lista: o rascunho de antes entra no desfazer, o refazer zera, e a lista mostra a prévia; nada grava
     até o Salvar do rodapé. O lápis aberto guarda a mudança dele antes (um passo próprio) */
  function passo(antes) {
    pilhaDesfazer.push(antes);
    pilhaRefazer = [];
    if (G()) G().passou('dia', dono);   // a ordem dos passos de todos os dias (o Desfazer do rodapé)
  }
  function mudar(fn) { if (!rasc) return; fecharLinha('guardar'); terminarVivo(); passo(copiar(rasc)); fn(); desenhar(); }

  /* ---------- ao vivo (as sub-telas e o lápis) ---------- */

  /* o cartão da linha, o menu ao lado do menu da linha (o Editar onde fica, o Mudar onde fica do estagiário e a caixa 2)
     e a pergunta das guarnições aberta nele: 'guardar' (a mudança fica, sem redesenhar a lista), 'largar' (depois de
     salvar ou descartar) ou sem modo (fica e a lista mostra o dia como vai ficar) */
  function fecharLinha(modo) {
    if (RosterWork.escalasPainelLinha) RosterWork.escalasPainelLinha.fechar(modo);
    if (RosterWork.escalasPainelAoLado) RosterWork.escalasPainelAoLado.fechar(modo);
    if (RosterWork.escalasPainelCiclo && RosterWork.escalasPainelCiclo.fecharPergunta) RosterWork.escalasPainelCiclo.fecharPergunta(modo);
  }

  /* abre a mudança ao vivo: a foto do rascunho do Dia e do Ciclo de agora (o do Ciclo passa antes a ser o deste dia).
     opcoes.daCelula: a resposta é da caixa da célula (a lista do painel pode se refazer com ela aberta) */
  function comecarVivo(opcoes) {
    if (!rasc) return;
    var C = RosterWork.escalasPainelCiclo;
    if (C && C.irParaDia) C.irParaDia(donoUnidade(), donoIso());
    vivo = { foto: copiar(rasc), ciclo: C ? C.copia() : null, mudou: false, travado: false, daCelula: !!(opcoes && opcoes.daCelula) };
  }
  /* a resposta mudou: o rascunho volta à foto e fn põe nele a mudança de agora (fn nulo: pergunta sem resposta).
     travado = pergunta pela metade ou conflito: o Salvar do rodapé fica desligado até resolver */
  function aoVivo(fn, travado) {
    if (!vivo || !rasc) return;
    var C = RosterWork.escalasPainelCiclo;
    rasc = copiar(vivo.foto);
    if (C && vivo.ciclo) C.voltarA(vivo.ciclo);
    if (fn) fn();
    vivo.mudou = JSON.stringify(rasc) !== JSON.stringify(vivo.foto);
    vivo.travado = !!travado;
    avisarRascunho();
  }
  /* o Voltar ao dia e o X do lápis: o que foi respondido fica, como um passo do desfazer (o do Ciclo, como um passo
     dele, escalas-painel-ciclo.js › passoDaFoto). Devolve true quando o Dia mudou */
  function terminarVivo() {
    if (!vivo) return false;
    var v = vivo, C = RosterWork.escalasPainelCiclo;
    vivo = null;
    if (v.mudou) passo(v.foto);
    if (C && C.passoDaFoto && v.ciclo) C.passoDaFoto(v.ciclo);
    if (v.travado) avisarRascunho();   // o Salvar volta a ligar
    return v.mudou;
  }

  /* ---------- prévia e gravação ---------- */

  /* enquanto a lista carrega, o menu Editar o dia e o Imprimir esperam (a sub-tela abriria com o dia de antes) */
  function mostrarCarregando() {
    ctx.carregando = true;
    if (ctx.semLista) return;   // a célula mostra a espera dela
    ctx.listaNaTela = false;
    acenderLista();
    var menu = document.querySelector('.painel-lateral .escala-edicao-menu > .botao');
    if (menu) menu.disabled = true;
    pintarAutomatico();
    ctx.corpo.textContent = '';
    var no = RosterWork.painel.criarCarregando();
    if (no) ctx.corpo.appendChild(no);
  }
  /* a leitura que não veio: o aviso com o Tentar de novo (geral-falha.js); tentar = o que lê de novo */
  function mostrarFalha(tentar) {
    pronta();
    if (ctx.semLista) { avisarCelula(null); return; }
    ctx.listaNaTela = false;
    ctx.corpo.textContent = '';
    var no = RosterWork.falha.bloco(msg().falhaCarregar, tentar, { rascunho: !!(RosterWork.escalasPainelSalvar && RosterWork.escalasPainelSalvar.paraPrevia()) });
    if (no) ctx.corpo.appendChild(no);
    avisarCelula(null);   // a caixa da célula aberta no mesmo dia, sobre a lista do painel (sub.ouvir)
  }

  /* a lista que já está na tela espera a prévia: fica, apagada e sem responder, na mesma rolagem, com a frase por cima,
     sem empurrar nada */
  function apagarLista() {
    ctx.carregando = true;
    var menu = document.querySelector('.painel-lateral .escala-edicao-menu > .botao');
    if (menu) menu.disabled = true;
    pintarAutomatico();
    if (listaApagada) return;
    var corpo = ctx.corpo, caixa = RosterWork.tpl('tpl-painel-etapa');
    corpo.classList.add('painel-corpo--refazendo');
    corpo.inert = true;
    corpo.setAttribute('aria-busy', 'true');
    corpo.insertBefore(caixa, corpo.firstChild);
    listaApagada = { corpo: corpo, caixa: caixa, frase: RosterWork.etapas.linha(caixa.querySelector('.painel-etapa-caixa'), 'previaDia') };
  }
  function acenderLista() {
    if (!listaApagada) return;
    var apagada = listaApagada;
    listaApagada = null;
    apagada.frase.parar();
    apagada.caixa.remove();
    apagada.corpo.classList.remove('painel-corpo--refazendo');
    apagada.corpo.inert = false;
    apagada.corpo.removeAttribute('aria-busy');
  }

  /* (re)desenha a lista do dia: com mudança no rascunho, o dia como vai ficar (a prévia); sem mudança, o dia gravado.
     A 1ª vez lê o dia */
  function desenhar() {
    if (!ctx) return;
    /* a lista é refeita: o lápis aberto e a sub-tela guardam o que já foi respondido */
    fecharLinha('guardar');
    terminarVivo();
    var vinhaDaSub = ctx.emSub;
    ctx.emSub = false;
    /* de volta à lista: o rodapé próprio da sub-tela (o da troca) sai, e o Salvar do rodapé largo volta */
    if (ctx.rodape) { ctx.rodape.textContent = ''; ctx.rodape.classList.add('oculto'); }
    if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns();
    if (base) {
      if (!ctx.semLista) montarSubcabecalho();
      avisarRascunho();
      /* a caixa da célula fechou e a lista já mostra a resposta dela: fica, sem piscar */
      var S = RosterWork.escalasPainelSalvar, daCaixa = ctx.previaDaCaixa;
      ctx.previaDaCaixa = null;
      if (daCaixa && !vinhaDaSub && !ctx.carregando && S && S.marcaGeral && daCaixa === S.marcaGeral()) return;
      /* com mudança em qualquer aba, o dia como vai ficar; sem nenhuma, o dia gravado */
      if (precisaPrevia()) { mostrarPrevia(vinhaDaSub); return; }
      exibir(base.dados);
      return;
    }
    if (!ctx.semLista) montarSubcabecalho();
    mostrarCarregando();
    var meu = ++pedido, c = ctx;
    /* o dia que vai mostrar a prévia já a pede junto com a leitura dele, e não depois dela (a tela espera as duas) */
    var previa = editavel() && precisaPrevia() ? pedirPrevia() : null;
    /* o Lançar no SYSBM lê a escala do pelotão junto com o dia, e não depois dele (escalas-sysbm.js) */
    if (ctx.admin && !ctx.comparar && !ctx.semLista && RosterWork.escalasSysbm) RosterWork.escalasSysbm.preparar(ctx.unidadeId, ctx.iso);
    RosterWork.painel.segurar(RosterWork.escalasDados.lerDistribuicaoDia(ctx.unidadeId, ctx.iso)).then(function (dados) {
      if (ctx !== c || meu !== pedido) return;
      if (!dados) { mostrarFalha(desenhar); return; }
      comecar(dados, previa);
    });
  }

  /* o dia mostra a prévia (o dia como vai ficar)? Com mudança esperando o Salvar em algum dia; na caixa da célula, só
     quando uma delas toca este dia (escalas-painel-salvar.js › tocaODia): no dia que ela não toca, quem está de serviço é o
     do dia gravado, que é o que a grade mostra nele, e a caixa abre sem esperar a prévia. O painel mostra sempre a prévia */
  function precisaPrevia() {
    var S = RosterWork.escalasPainelSalvar;
    if (!S || !S.paraPrevia()) return false;
    return !ctx.semLista || S.tocaODia(ctx.iso);
  }

  /* o pedido da prévia do dia, com a marca do Salvar de quando ele saiu: { marca, pedido } (pedido nulo sem mudança) */
  function pedirPrevia() {
    var D = RosterWork.escalasDados;
    return { marca: D.marcaDoSalvar(), pedido: D.lerPrevia('ler_distribuicao_dia', {}) };
  }

  /* o dia lido: vira a base e desenha; previa: o pedido dela que já saiu junto com a leitura */
  function comecar(dados, previa) {
    aceitar(dados);
    /* com mudança esperando o Salvar (em outro dia ou na outra aba, o Ciclo), o dia já como vai ficar */
    if (editavel() && precisaPrevia()) { mostrarPrevia(false, previa); return; }
    pronta();
    if (ctx.semLista) { avisarCelula(dados); return; }
    renderLista(dados);
    avisarCelula(dados);   // a caixa da célula aberta no mesmo dia, sobre a lista do painel (sub.ouvir)
  }

  /* o rodapé do painel (escalas-painel-salvar.js) conta as mudanças das duas abas */
  function avisarRascunho() { window.dispatchEvent(new CustomEvent('rosterwork_escala_rascunho', { detail: { parte: 'dia' } })); }

  /* o dia da célula, sem a lista: a leitura (o gravado ou a prévia) vai para ela; null, a leitura falhou */
  function avisarCelula(dados) { if (ctx && ctx.aoMostrar) ctx.aoMostrar(dados); }

  /* a grade releu o período com a prévia (o rascunho dos afastamentos, da Extrajornada ou das guarnições mudou) e o
     mesmo ensaio trouxe este dia (escalas-dados.js › previaDoPeriodo): a lista (ou a caixa da célula) se refaz com ele,
     sem um ensaio a mais. Na sub-tela aberta, ela se refaz ao voltar ao dia; com a pergunta aberta ao lado, quando ela
     fecha (perguntaFechou) */
  window.addEventListener('rosterwork_escala_previa_dia', function (e) {
    var d = e.detail || {};
    if (!ctx || !base || ctx.emSub || String(ctx.unidadeId) !== String(d.unidadeId) || ctx.iso !== d.iso) return;
    if (!editavel() || !precisaPrevia() || !(ctx.semLista || (ctx.corpo && ctx.corpo.isConnected))) return;
    var S = RosterWork.escalasPainelSalvar, D = RosterWork.escalasDados;
    if (!ctx.semLista && perguntaAoLado()) {
      ctx.previaEsperando = { marca: D.marcaDoSalvar(), pedido: d.pedido, geral: S && S.marcaGeral ? S.marcaGeral() : '' };
      return;
    }
    /* a grade releu só este dia (escalas-dados.js › previaJunta): vale para a lista do painel com a resposta aberta na
       caixa da célula; o lápis e as perguntas da própria lista esperam fechar, e sem a lista a caixa fica como está */
    var daCaixa = !!d.daGrade;
    if (daCaixa && (ctx.semLista || !vivo || !vivo.daCelula)) return;
    /* a lista já mostra este rascunho (a grade só trocou de período): fica */
    if (!ctx.carregando && S && S.marcaGeral && ctx.marcaGeral === S.marcaGeral()) return;
    mostrarPrevia(false, { marca: D.marcaDoSalvar(), pedido: d.pedido.then(function (r) { return r || D.lerPrevia('ler_distribuicao_dia', {}); }) },
      daCaixa);
  });

  /* o rascunho ficou vazio (o Desfazer da extra, de um afastamento ou de uma troca, que mudam o dia de fora dele): a grade
     lê o gravado, sem a prévia, e a lista do painel volta ao dia gravado */
  window.addEventListener('rosterwork_escala_previa', function () {
    if (!ctx || !base || ctx.emSub || ctx.semLista || ctx.salvando || !ctx.corpo || !ctx.corpo.isConnected) return;
    if (!editavel() || precisaPrevia() || (!ctx.carregando && ctx.dados === base.dados)) return;
    if (perguntaAoLado()) { ctx.previaEsperando = { geral: null }; return; }
    pedido++;
    exibir(base.dados);
  });

  /* o dia como vai ficar com os rascunhos das duas abas (escala_previa: o Salvar num ensaio, nada é gravado). A mudança
     do Dia que a gravação recusaria (ex.: efetivo acima do máximo, a folga recusada) dá o aviso, e o rascunho do Dia volta
     um passo; a recusa do Ciclo só avisa (desmarca-se lá). Com a lista na tela, ela fica até a prévia chegar; quem volta da
     sub-tela vê o dia de antes até lá. previa: o pedido que já saiu junto com a leitura do dia (pedirPrevia).
     daCaixa: a resposta ainda aberta na caixa da célula; só a lista se refaz (a caixa não recebe o dia), e a recusa
     fica para quando a caixa fechar, como sempre */
  function mostrarPrevia(vinhaDaSub, previa, daCaixa) {
    var c = ctx, meu = ++pedido;
    if (vinhaDaSub && ctx.dados) renderLista(ctx.dados);
    if (ctx.listaNaTela) apagarLista();
    else mostrarCarregando();
    var D = RosterWork.escalasDados, p = previa || pedirPrevia(), marca = p.marca, pedidoPrevia = p.pedido;
    if (!pedidoPrevia) { exibir(base.dados); return; }
    RosterWork.painel.segurar(pedidoPrevia).then(function (dados) {
      if (ctx !== c || meu !== pedido) return;
      /* a resposta de antes do Salvar não desenha nem avisa; gravado, o dia gravado já está na tela; recusado, pede de novo */
      var depois = D.depoisDoSalvar(marca);
      if (depois) {
        depois.then(function () {
          if (ctx !== c || meu !== pedido || !c.carregando) return;
          if (base) mostrarPrevia(); else desenhar();
        });
        return;
      }
      /* com a caixa aberta, a falha e a recusa deixam a lista como estava (ao fechar, a prévia é pedida como sempre) */
      if (daCaixa && (!dados || dados.erro_simulacao)) { pronta(); return; }
      if (!dados) { mostrarFalha(function () { mostrarPrevia(); }); return; }
      if (dados.erro_simulacao) {
        RosterWork.avisar({ tipo: 'erro', mensagem: dados.erro_simulacao });
        if ((dados.erro_parte === 'dia' || dados.erro_parte === 'postos') && pilhaDesfazer.length) { rasc = pilhaDesfazer.pop(); desenhar(); return; }
      }
      if (c.semLista) { exibir(dados); return; }
      var rolagem = c.corpo.scrollTop;
      exibir(dados, daCaixa);
      c.corpo.scrollTop = rolagem;
    });
  }

  /* a pergunta aberta ao lado (escalas-painel-ao-lado.js: a do menu da linha, a do Editar e a do nome da função): a
     prévia que chega espera ela fechar. Com a lista apagada, a pergunta ficaria apagada, sem clique e coberta pelos
     blocos de baixo; refeita, a lista a fecharia */
  function perguntaAoLado() { var AL = RosterWork.escalasPainelAoLado; return !!AL && AL.aberto(); }
  /* a pergunta ao lado fechou: depois do clique que a fechou, a lista mostra o dia como vai ficar, com a prévia que
     esperou (se o rascunho é o mesmo) ou com outra. O outro item do mesmo menu, que abre no lugar dela, segura de novo */
  function perguntaFechou() {
    var c = ctx;
    if (!c || !c.previaEsperando) return;
    setTimeout(function () {
      var e = c.previaEsperando, S = RosterWork.escalasPainelSalvar, D = RosterWork.escalasDados;
      if (ctx !== c || !e || perguntaAoLado()) return;
      c.previaEsperando = null;
      var geral = S && S.marcaGeral ? S.marcaGeral() : '';
      /* a lista já mostra este rascunho (o X e o Esc voltam a como estava), ou outra leitura já vem */
      if (!base || c.emSub || c.carregando || c.salvando || !editavel() || c.marcaGeral === geral) return;
      if (!precisaPrevia()) { exibir(base.dados); return; }
      mostrarPrevia(false, geral !== e.geral ? null
        : { marca: e.marca, pedido: e.pedido.then(function (r) { return r || D.lerPrevia('ler_distribuicao_dia', {}); }) });
    }, 0);
  }

  /* a lista chegou: o menu Editar o dia volta a ligar */
  function pronta() {
    ctx.carregando = false;
    acenderLista();
    var menu = document.querySelector('.painel-lateral .escala-edicao-menu > .botao');
    if (menu) menu.disabled = !!ctx.salvando;
    pintarAutomatico();
  }
  /* a linha do Automático, se está na tela, segue o dia (escalas-painel-automatico.js) */
  function pintarAutomatico() { if (RosterWork.escalasPainelAutomatico) RosterWork.escalasPainelAutomatico.pintar(); }

  /* desenha o dia (o gravado ou a prévia); a prévia fica guardada com o rascunho (a lista do rodapé largo), e o atalho
     da linha que acabou de mudar vale só para a prévia que veio dela. daCaixa: a prévia da resposta aberta na caixa da
     célula; ela não recebe o dia, e a lista fica marcada para não se refazer quando a caixa fechar (desenhar) */
  function exibir(dados, daCaixa) {
    pronta();
    guardarCalculado(dados);
    var antes = ctx.dados, sugestao = ctx.sugestao || null;
    ctx.sugestao = null;
    ctx.atalho = antes && antes !== dados ? sugestao : null;
    guardarVista(dados);
    ctx.dados = dados;
    ctx.chaveDados = JSON.stringify(paraPrevia());
    /* o rascunho de todas as partes que esta leitura mostra (a grade que relê o período com o mesmo não refaz a lista) */
    var S = RosterWork.escalasPainelSalvar;
    ctx.marcaGeral = S && S.marcaGeral ? S.marcaGeral() : '';
    ctx.previaDaCaixa = daCaixa ? ctx.marcaGeral : null;
    /* a lista das alterações do rodapé largo, se estiver aberta, já com esta prévia */
    if (RosterWork.escalasRodapeAlteracoes) RosterWork.escalasRodapeAlteracoes.atualizar();
    if (ctx.semLista) { avisarCelula(dados); return; }
    renderLista(dados);
    if (!daCaixa) avisarCelula(dados);   // a caixa da célula aberta no mesmo dia, sobre a lista do painel (sub.ouvir)
  }

  /* a prévia mostrada do rascunho que muda a escala (sem mudança, nada) */
  function guardarVista(dados) {
    if (!base || !rasc || dados === base.dados || !mudaAEscala()) { vista = null; return; }
    vista = { marca: marcaDaVista(), dados: dados };
  }

  /* quem está sem serviço no dia só porque o afastamento dele ainda não foi salvo (a prévia não refaz a escala dos dias do
     afastamento: o Salvar refaz): a linha neutra "sai da função ao salvar" no lugar do vermelho
     (escalas-painel-salvar.js › afastadoNoRascunho) */
  function problemasComRascunho(problemas) {
    var S = RosterWork.escalasPainelSalvar;
    if (!S || !S.afastadoNoRascunho || !ctx) return problemas;
    return (problemas || []).map(function (p) {
      var nome = p.codigo === 'sem_servico' && p.cpf ? S.afastadoNoRascunho(p.cpf, ctx.iso) : '';
      return nome ? Object.assign({}, p, { codigo: 'sai_ao_salvar', afastamento: nome }) : p;
    });
  }

  /* a mesma troca na linha: quem está na função sem serviço só pelo afastamento do rascunho leva o nome dele
     (m.saiAoSalvar), e a linha fica sem o vermelho, com a dica (escalas-painel.js › marcarConflito) */
  function marcarSaiAoSalvar(dados) {
    var S = RosterWork.escalasPainelSalvar;
    ((dados && dados.postos) || []).forEach(function (po) {
      (po.funcoes || []).forEach(function (f) {
        (f.militares || []).forEach(function (m) {
          var nome = S && S.afastadoNoRascunho && ctx && m.incompativel && (!m.disp_hi || !m.disp_hf) ? S.afastadoNoRascunho(m.cpf, ctx.iso) : '';
          if (nome) m.saiAoSalvar = nome; else delete m.saiAoSalvar;
        });
      });
    });
  }

  /* a marca da prévia guardada: o rascunho do dia e o que muda o dia fora dele (a Extrajornada mexida nele e os
     afastamentos que o tocam, escalas-painel-salvar.js › marcaDeFora); com um deles mudado, ela já não é a de agora */
  function marcaDaVista() {
    var S = RosterWork.escalasPainelSalvar, p = String(dono || '').split('|');
    return JSON.stringify([paraPrevia(), S && S.marcaDeFora && p.length === 2 ? S.marcaDeFora(p[0], p[1]) : '']);
  }

  /* o que muda no dia, do dia gravado até a prévia vista (a lista do rodapé largo, escalas-rodape-alteracoes.js): a
     frase de cada militar que muda de função, de horário ou de dia ([] quando a escala não muda: só as observações).
     null: a prévia vista não é a do rascunho de agora (o Desfazer andou com o dia fechado, a sub-tela está aberta ou a
     prévia ainda não chegou) */
  function frasesDoDia() {
    if (!mudaAEscala()) return [];
    if (!vista || vista.marca !== marcaDaVista()) return null;
    var L = msg().linha, semFuncao = {}, mudancas = mapaMudancas(), frases = [];
    var antes = base.dados, depois = vista.dados;
    var leituras = [vista.dados, base.dados].filter(Boolean);
    ((vista.dados && vista.dados.sem_funcao) || []).forEach(function (m) { semFuncao[m.cpf] = true; });
    if (RosterWork.escalasPainelViatura) frases = frases.concat(RosterWork.escalasPainelViatura.frases());
    /* quem muda de unidade: a frase das unidades, também quando as funções dele aqui não mudam */
    var comUnidades = {};
    rasc.unidades.filter(valeUnidade).forEach(function (x) {
      comUnidades[x.cpf] = true;
      frases.push(L.mudouUnidades(x.nome, x.lista));
    });
    diferenca(antes, depois).forEach(function (x) {
      if (comUnidades[x.cpf]) return;
      /* quem passou o serviço (ou o estágio) daqui para outro dia: a frase da mudança de dia */
      var md = mudancas[x.cpf];
      var frase = md ? (md.estagio ? L.mudouEstagio : L.mudouDia)(x.nome, md.para, md.horas) : fraseMudou(x, leituras, semFuncao);
      if (frase) frases.push(frase);
    });
    return frases;
  }

  /* as funções e os horários de cada militar numa leitura do dia (ou em várias juntas, numa entrada
     só por militar); quem está sem função entra sem nada */
  function lugaresPorMilitar(leituras) {
    var r = {};
    [].concat(leituras || []).forEach(function (dados) {
      ((dados && dados.postos) || []).forEach(function (po) {
        (po.funcoes || []).forEach(function (f) {
          (f.militares || []).forEach(function (m) {
            var x = r[m.cpf] = r[m.cpf] || { nome: nomeDe(m), lista: [] };
            (m.periodos || []).forEach(function (pr) { x.lista.push({ funcao: f.nome, posto: po.nome, posto_id: po.id, hi: pr.hi, hf: pr.hf }); });
          });
        });
      });
      ((dados && dados.sem_funcao) || []).forEach(function (m) { r[m.cpf] = r[m.cpf] || { nome: nomeDe(m), lista: [] }; });
    });
    return r;
  }
  /* quem mudou de função ou de horário entre duas leituras (ou dois grupos de leituras):
     [{ cpf, nome, antes:[{funcao, posto, posto_id, hi, hf}], depois, sem_funcao (sem função depois) }] */
  function diferenca(antes, depois) {
    var a = lugaresPorMilitar(antes), d = lugaresPorMilitar(depois), cpfs = {}, sem = {};
    Object.keys(a).concat(Object.keys(d)).forEach(function (k) { cpfs[k] = true; });
    [].concat(depois || []).forEach(function (dd) { ((dd && dd.sem_funcao) || []).forEach(function (m) { sem[m.cpf] = true; }); });
    function marca(l) { return l.map(function (x) { return [x.funcao, x.posto_id || x.posto, x.hi, x.hf].join('|'); }).sort().join(';'); }
    return Object.keys(cpfs).map(function (cpf) {
      var x = a[cpf] || { lista: [] }, y = d[cpf] || { lista: [] };
      return { cpf: cpf, nome: y.nome || x.nome || '', antes: x.lista, depois: y.lista, sem_funcao: !!sem[cpf] };
    }).filter(function (m) { return marca(m.antes) !== marca(m.depois); });
  }

  function podeDesfazer() { return !!ctx && ctx.admin && !ctx.emSub && !!base && pilhaDesfazer.length > 0; }
  function podeRefazer() { return !!ctx && ctx.admin && !ctx.emSub && !!base && pilhaRefazer.length > 0; }

  /* um passo do Desfazer (ou do Refazer) num rascunho est = { rasc, pilhaDesfazer, pilhaRefazer }: o de agora ou o de um dia
     guardado na gaveta. false: sem passo */
  function andarEm(est, desfazer) {
    var de = desfazer ? est.pilhaDesfazer : est.pilhaRefazer, para = desfazer ? est.pilhaRefazer : est.pilhaDesfazer;
    if (!de.length) return false;
    para.push(copiar(est.rasc));
    est.rasc = de.pop();
    return true;
  }
  /* no rascunho de agora (a lista desenha de novo) */
  function andarAgora(desfazer) {
    var est = { rasc: rasc, pilhaDesfazer: pilhaDesfazer, pilhaRefazer: pilhaRefazer };
    var andou = andarEm(est, desfazer);
    rasc = est.rasc;
    return andou;
  }

  /* desfazer: o rascunho volta um passo (nada foi gravado) */
  function desfazerPasso() {
    if (!podeDesfazer()) return;
    fecharLinha('guardar');   // a mudança do lápis aberto vira o passo que se desfaz
    andarAgora(true);
    desenhar();
  }

  /* refazer: o passo desfeito volta ao rascunho */
  function refazerPasso() {
    if (!podeRefazer()) return;
    fecharLinha('guardar');   // a mudança do lápis aberto é um passo novo: o refazer some
    andarAgora(false);
    desenhar();
  }

  /* subcabeçalho do Dia (só na lista): para o admin, o menu Editar o dia; para todos, só na Escala (os moldes moram lá),
     o Solicitar troca, à esquerda (à direita do menu), e, à direita, o Como a escala foi feita e o Imprimir (o Desfazer e
     o Refazer ficam no rodapé largo, escalas-painel-salvar.js). Enquanto grava, os botões ficam desligados */
  function montarSubcabecalho() {
    var sub = RosterWork.painel.subcabecalho();
    if (!sub) return;
    sub.textContent = '';
    /* só para consulta (o dia ainda vai mudar): nenhuma ação */
    if (ctx.consulta) { sub.classList.add('oculto'); return; }
    /* na aba Militares (só quem edita o dia a vê): só o Editar, sem o selo ADM */
    var naListaMilitares = !!ctx.militares;
    var imprimir = !naListaMilitares && !ctx.emSub && !ctx.comparar && RosterWork.escalasImpressao
      ? RosterWork.escalasImpressao.botaoDoDia(abrirImpressao) : null;
    var como = !naListaMilitares && !ctx.emSub && !ctx.comparar && RosterWork.escalasPainelComo
      ? RosterWork.escalasPainelComo.botaoDoDia(abrirComo) : null;
    /* o Solicitar troca só de amanhã em diante: o pedido não aceita o dia de hoje nem os que já passaram */
    var solicitar = !naListaMilitares && !ctx.emSub && !ctx.comparar && ctx.iso > RosterWork.data.paraIsoDeData(new Date())
      && RosterWork.escalasPainelTroca ? RosterWork.tpl('tpl-escala-dia-solicitar') : null;
    var editar = ctx.admin;
    if (ctx.emSub || (!editar && !imprimir && !como && !solicitar)) { sub.classList.add('oculto'); return; }
    /* o menu Editar, só com o que é do dia todo (o mesmo molde da caixa do pelotão na grade): as listas do Quem
       trabalha no dia, os Adicionar, o Remanejar militar e as listas Afastados e Autorizações de viagem abrem ao lado do
       menu, as mesmas da caixa 2 do pelotão na grade (naCaixaDoDia); o Registrar troca de serviço abre o formulário da
       troca no painel. O que é de um militar fica no lápis dele, na parte do dia */
    var menu = editar ? RosterWork.tpl('tpl-escala-edicao-acoes') : null;
    if (menu) {
      var botaoMenu = menu.querySelector('.botao'), lista = menu.querySelector('.escala-edicao-menu-itens');
      if (naListaMilitares) menu.querySelector('.etiqueta-adm').classList.add('oculto');
      botaoMenu.disabled = !!ctx.salvando || !!ctx.carregando;
      prepararMenuDoDia(lista, 'painel');
      /* o clique no botão chega aqui antes do ouvinte do document, que abre o menu: os itens valem agora? */
      botaoMenu.addEventListener('click', function () {
        if (!menu.classList.contains('dropdown--aberto')) prepararMenuDoDia(lista, 'painel');
      });
      var acoes = {
        'neste-dia': naCaixaDoDia('neste-dia'),
        trazer: naCaixaDoDia('trazer'),
        'registrar-troca': function () { abrirTroca(true, null, true); },
        extra: naCaixaDoDia('extra'),
        estagiario: naCaixaDoDia('estagiario'),
        guarnicao: naCaixaDoDia('guarnicao'),
        afastamento: naCaixaDoDia('afastamento'),
        viagem: naCaixaDoDia('viagem'),
        afastados: naCaixaDoDia('afastados'),
        viagens: naCaixaDoDia('viagens'),
        'viatura-dia': function (b) { if (RosterWork.escalasPainelViaturaPerguntas) RosterWork.escalasPainelViaturaPerguntas.abrir('adicionar-dia', null, null, b); },
        'viatura-distribuicao': function () { abrirNaDistribuicao('nova', null); }
      };
      [].forEach.call(lista.querySelectorAll('[data-acao]'), function (b) {
        var fazer = acoes[b.getAttribute('data-acao')];
        b.addEventListener('click', function () { if (fazer && ctx && !ctx.salvando && !ctx.carregando) fazer(b); });
      });
      sub.appendChild(menu);
    }
    if (solicitar) {
      solicitar.disabled = !!ctx.salvando;
      solicitar.addEventListener('click', function () { if (ctx && !ctx.salvando) abrirTroca(false); });
      sub.appendChild(solicitar);
    }
    if (como) sub.appendChild(como);
    if (imprimir) sub.appendChild(imprimir);
    /* a linha do Automático, embaixo, só na lista das funções de quem edita o dia */
    if (editar && !naListaMilitares && !ctx.comparar && RosterWork.escalasPainelAutomatico) RosterWork.escalasPainelAutomatico.montar(sub);
    sub.classList.remove('oculto');
  }

  /* ---------- lista do dia ---------- */

  /* o período cabe em alguma janela de serviço do militar? Na colocação do administrador que acumula, as janelas
     dele em todas as unidades (disp_acumula, do banco): ali vale só o amarelo de acumular */
  function foraDaDisponibilidade(per, m) {
    var janelas = m.disp_acumula || m.disp || [];
    if (!janelas.length) return true;
    var f = faixa(per);
    return !janelas.some(function (j) { var g = faixa(j); return f[0] >= g[0] && f[1] <= g[1]; });
  }

  /* o bloco de uma função: o rótulo à esquerda, no meio da altura das linhas dela (dois empilhados quando o
     mesmo militar acumula), e o lugar das linhas. nivel 'alerta' = amarelo (ressalva), 'erro' = vermelho.
     Sem rótulos (Sem função, De folga), só alinha as linhas com as das funções. Devolve { el, linhas } */
  function novoGrupo(rotulos, nivel) {
    var el = RosterWork.tpl('tpl-escala-edicao-grupo');
    if (!el) return null;
    var fn = el.querySelector('.escala-edicao-funcao');
    (rotulos || []).forEach(function (nm) {
      var r = RosterWork.tpl('tpl-escala-edicao-funcao-rotulo');
      if (r) { r.textContent = pecas().abreviarFuncao(nm); fn.appendChild(r); }
    });
    if (nivel && rotulos && rotulos.length) fn.classList.add('escala-edicao-funcao--' + nivel);
    return { el: el, linhas: el.querySelector('.escala-edicao-linhas') };
  }

  /* a linha vazia do molde; quem só lê não tem o lápis (a coluna das ações dele fica só para o cadeado do Fixado) */
  function novaLinha() {
    var linha = RosterWork.tpl('tpl-escala-edicao-linha');
    if (linha && !ctx.admin) linha.classList.add('escala-edicao-linha--leitura');
    return linha;
  }

  /* o cadeado do Fixado, para quem edita e para quem lê: na ponta direita da linha, antes do lápis (na função vazia, o
     lápis já está lá), com quem fixou na dica, "Fixado por Fulano"; na linha em que só uma parte é fixada (parte = as
     horas dela), "Fixado das 19h às 20h por Fulano" */
  function porCadeado(linha, nome, parte) {
    var cad = RosterWork.tpl('tpl-escala-edicao-fixado');
    if (!cad) return;
    if (parte && parte.length) cad.setAttribute('data-dica', msg().fixadoPorHoras(textoPeriodos(parte), nome));
    else if (nome) cad.setAttribute('data-dica', msg().fixadoPor(nome));
    var acoes = linha.querySelector('.escala-edicao-acoes');
    acoes.insertBefore(cad, acoes.firstChild);
  }

  /* o Fixado da função vazia de propósito */
  function fixadoNoVazio(linha, fv) {
    if (linha && fv) porCadeado(linha, fv.por);
  }

  /* uma linha do dia: militar · horário · ações (a função fica no bloco dela; o lápis entra depois, menuNaLinha).
     op = { ghost, folga, icone, novo, alterada }: novo = o selo "Novo" e a barra cinza; alterada = só a barra */
  function linhaMilitar(m, op) {
    op = op || {};
    var p = pecas();
    var linha = novaLinha();
    if (!linha) return null;
    var icones = linha.querySelector('.escala-distribuicao-icones');
    /* op.semIcone: sem o ícone de origem (a lista Militares do dia, em que o grupo já diz) */
    var ic = op.semIcone ? null : p.iconeDaLinha(m, op.icone);
    if (ic) icones.appendChild(ic);
    /* a colocação manual: o cadeado do Fixado (na linha com "Novo", não) */
    if (m.fixado && !op.novo) porCadeado(linha, m.fixado_por, m.fixadoPeriodos);
    if (!op.ghost && !op.folga) { p.marcarRegras(linha, m); p.marcarOutraUnidade(linha, m); }
    linha.querySelector('.escala-distribuicao-grad').textContent = m.grad || '';
    linha.querySelector('.escala-distribuicao-nome').textContent = m.nome || '';
    if (op.novo) {
      var selo = RosterWork.tpl('tpl-escala-edicao-novo');
      if (selo) linha.querySelector('.escala-edicao-pessoa').appendChild(selo);
    }
    if (op.novo || op.alterada) linha.classList.add('escala-edicao-linha--alterada');
    var horas = linha.querySelector('.escala-distribuicao-horas');
    (m.periodos || []).forEach(function (per) { var h = p.hora(per); if (h) horas.appendChild(h); });
    if (op.ghost) linha.classList.add('escala-edicao-linha--original');
    if (op.folga) linha.classList.add('escala-edicao-linha--folga');
    if (!op.ghost && !op.folga) {
      p.marcarConflito(linha, m, null, null);
      p.marcarAviso(linha, m);
      p.marcarProblemas(linha, m);
    }
    dicasDaLinha(linha, m, op);
    return linha;
  }

  /* as dicas da linha: no nome, os erros (marcados acima na linha, que fica sem dica; para quem edita, o que o clique faz
     entra embaixo, escalas-painel-linha-menu.js › dicaDaAcao); no ícone de origem, por que ele está na escala, a mesma
     da grade (escalas-celula-dica.js, só na Escala). O porquê vai só na linha cujo ícone é o da origem dele (sem op.icone,
     fora da comparação): a folga, o remanejado para outra unidade, a saída e a lista Militares do dia já dizem o
     deles na própria linha; a mudança de dia e o remanejado para cá, no ícone deles */
  function dicasDaLinha(linha, m, op) {
    var erros = linha.getAttribute('data-dica') || '';
    linha.removeAttribute('data-dica');
    if (erros) linha.querySelector('.escala-edicao-pessoa').setAttribute('data-dica', erros);
    var D = RosterWork.escalasCelulaDica;
    var icone = linha.querySelector('.escala-origem-icone');
    if (D && icone && !op.icone && !op.ghost && !op.folga && !m.remanejado && m.origem) {
      var per = (m.periodos || [])[0] || {};
      D.icone(icone, { cpf: m.cpf, origem: m.origem, estagio: !!m.estagio, mudanca_de: m.mudanca_de,
        horaInicio: per.hi, horaFim: per.hf }, ctx.iso, ctx.unidadeId);
    }
  }

  /* a lista edita só no Dia do admin (não na comparação) */
  function editavel() { return ctx.admin && !ctx.comparar; }

  /* o lápis e o menu da linha (escalas-painel-linha-menu.js), só no Dia de quem edita. cfg = { tipo, grupo, posto, funcao,
     rotulo, militar, periodos, folga } */
  function menuNaLinha(linha, cfg) {
    if (linha && editavel() && RosterWork.escalasPainelLinhaMenu) RosterWork.escalasPainelLinhaMenu.na(linha, cfg);
    return linha;
  }

  /* horário sem ninguém na função ou cadeira vazia do motor (o banco só manda o que falta para o mínimo e a função
     obrigatória): o texto vermelho e, para o admin, o lápis (Pôr um militar aqui). O lugar aberto sem ninguém (o Condutor e
     o Efetivo da viatura nova, do Adicionar viatura neste dia): "Vazio", em cinza */
  function linhaVazia(posto, nomeFuncao, per, aberta) {
    var p = pecas();
    var linha = novaLinha();
    if (!linha) return null;
    var pessoa = linha.querySelector('.escala-edicao-pessoa');
    pessoa.textContent = '';
    var t = RosterWork.tpl('tpl-escala-edicao-vazio-leitura');
    if (t) {
      t.textContent = aberta ? msg().vagaVazia('aberta') : msg().semNinguemTexto;
      if (aberta) t.classList.add('escala-edicao-vazio-leitura--aberta');
      pessoa.appendChild(t);
    }
    /* a marca do horário sem ninguém (o passo a passo acha a linha por ela) */
    if (!aberta) linha.classList.add('escala-edicao-linha--vaga');
    var h = p.hora(per);
    if (h) linha.querySelector('.escala-distribuicao-horas').appendChild(h);
    menuNaLinha(linha, { tipo: 'vaga', posto: posto, funcao: nomeFuncao, militar: null, periodos: [{ hi: per.hi, hf: per.hf }],
      aberta: !!aberta, estagiario: nomeFuncao === msg().rotuloEstagiario });
    return linha;
  }

  /* o bloco de uma função: militares e os horários sem ninguém, com a função no meio da altura de todas as linhas
     (na comparação, também quem saiu, riscado). O grupo ("Efetivo", "Estagiário") junta as entradas com o mesmo nome na
     tela (f.partes, do mesclarFuncoes): as pessoas na ordem de antiguidade, cada linha com o lápis da pessoa na função
     dela, e as vagas sem ninguém no fim. No Chefe de Socorro com o Condutor (o mesmo militar), o menu é o do
     Condutor; o Chefe de Socorro e o Oficial de Área sozinhos têm o Mudar para outra função e a parte do dia (o papel
     é sempre do mais antigo do dia e vai junto com ele); o papel que já foi junto com ele para outra função do posto,
     só a parte do dia (o lugar dele muda pela linha dessa função) */
  function linhasFuncao(caixa, posto, f) {
    var partes = f.partes || [f];
    var p = pecas();
    var temErro = temVagaVermelha(partes);
    var rotulos = (f.nomes && f.nomes.length) ? f.nomes : [f.nome];
    var grupo = novoGrupo(rotulos, temErro ? 'erro' : p.nivelFuncao(f, posto));
    if (!grupo) return;
    /* o nome da função: para quem edita o dia, o clique abre ao lado o Editar os militares só com ela (nomeQueEdita; no
       Chefe de Socorro que dirige, o do Condutor); para quem só vê, o Como foi
       escolhido (a escala gravada; na comparação, não; a busca pelos nomes guardados dos lugares, o título com o nome da
       tela) */
    var elFuncao = grupo.el.querySelector('.escala-edicao-funcao');
    var condutor = rotulos.length > 1 ? rotulos[1] : null;
    if (editavel()) {
      nomeQueEdita(elFuncao, posto, condutor || rotulos[0]);
    } else if (RosterWork.escalasPainelComo && !ctx.comparar && !ctx.consulta) {
      RosterWork.escalasPainelComo.rotulo(elFuncao, { unidadeId: ctx.unidadeId, iso: ctx.iso, posto: posto.nome, rotulos: rotulos,
        funcoes: f.partes ? partes.map(function (pt) { return pt.nome; }) : rotulos });
    }
    /* o vermelho de dois no mesmo horário diz quem, na dica do nome da função (no botão, antes da dica dele, que fica
       embaixo; no do Como foi escolhido, data-dica-antes, escalas-painel-como.js › ligar) */
    var dicaSob = p.dicaSobreposicao(f, posto);
    if (dicaSob) {
      var comDica = elFuncao.querySelector('.escala-como-rotulo[data-dica], .escala-funcao-botao[data-dica]');
      if (comDica) {
        comDica.setAttribute('data-dica-antes', dicaSob);
        comDica.setAttribute('data-dica', dicaSob + '\n' + comDica.getAttribute('data-dica'));
      } else {
        elFuncao.setAttribute('data-dica', dicaSob);
      }
    }
    function por(linha) { if (linha) grupo.linhas.appendChild(linha); }
    /* quem está no mesmo horário que outro da mesma função no posto (sem o estagiário) */
    var sobrepostos = {};
    rotulos.forEach(function (nome) { Object.assign(sobrepostos, p.sobreposicaoNaFuncao(posto, nome).cpfs); });
    (f.militares || []).forEach(function (m) {
      var cfg = { tipo: 'funcao', posto: posto, funcao: m.funcaoDoLugar || f.nome, militar: m, periodos: m.periodos || [] };
      if (condutor) {
        var fc = acharFuncao(posto, condutor);
        var mc = ((fc && fc.militares) || []).filter(function (o) { return o.cpf === m.cpf; })[0] || m;
        /* as horas da linha: no Chefe que dirige só parte do dia, só as horas em que ele é os dois (escalas-painel.js ›
           separarChefeQueDirige); as que ele só dirige têm o lápis na linha do Condutor */
        cfg = { tipo: 'funcao', posto: posto, funcao: condutor, rotulo: rotulos.join(' e '), militar: mc, periodos: m.periodos || mc.periodos || [] };
      } else if (BLOQUEADAS.test(f.nome)) {
        cfg.tipo = 'papel';
        /* a linha do papel cortada pelas horas em que ele dirige (escalas-painel.js › separarChefeQueDirige): o lápis
           vale para o dia todo dele como Chefe */
        if (m.periodosDoPapel) cfg.periodos = m.periodosDoPapel;
        cfg.levado = (posto.funcoes || []).some(function (o) {
          return !BLOQUEADAS.test(o.nome) && (o.militares || []).some(function (x) { return x.cpf === m.cpf; });
        });
      } else if (f.partes) {
        /* o grupo: o cartão mostra o nome da tela; o estagiário, o menu dele (escalas-painel-linha-menu.js) */
        cfg.rotulo = rotulos[0];
        if (f.estagiario) cfg.estagiario = true;
      }
      /* na comparação, as marcas vêm do banco ("Novo" = quem entra pelo pedido; só a barra = quem o
         sistema remanejou); na edição não há marca, porque cada mudança já está gravada */
      var linha = menuNaLinha(linhaMilitar(m, { novo: !!(ctx.comparar && m.novo), alterada: ctx.comparar && !!m.mudou }), cfg);
      /* a linha toda (graduação, nome e horário) na cor do erro dela: vermelha fora da disponibilidade e com dois no
         mesmo horário na função de um lugar; senão a do militar (os problemas e os avisos dele) */
      var foraDisp = !m.saiAoSalvar && (m.periodos || []).some(function (per) { return foraDaDisponibilidade(per, m); });
      var nivelLinha = (foraDisp || sobrepostos[m.cpf]) ? 'erro' : p.nivelMilitar(m);
      if (linha && nivelLinha) linha.classList.add('escala-edicao-linha--' + nivelLinha);
      marcarMudou(linha, m, posto, rotulos.concat([f.nome, m.funcaoDoLugar]));
      por(linha);
    });
    /* riscados: na comparação, quem saiu */
    if (ctx.comparar) (f.ghosts || []).forEach(function (g) { por(linhaMilitar(g, { ghost: true })); });
    /* os lugares sem ninguém, cada um com o lápis dele; a linha vermelha da função obrigatória vazia de propósito leva o
       Fixado (com quem fez na dica) */
    partes.forEach(function (pt) {
      var aberta = pt.vazio_motivo === 'aberta';
      function fixar(l, cinza) { if (!cinza) fixadoNoVazio(l, pt.fixado_vazio); return l; }
      /* o lugar vazio da distribuição, nas horas em que ele faz falta (vazio_periodos, do banco); sem elas, o dia todo */
      if (pt.vazio) (pt.vazio_periodos || [{ hi: '08:00', hf: '08:00' }]).forEach(function (per) {
        por(fixar(linhaVazia(posto, pt.nome, per, aberta), aberta));
      });
      (pt.vao || []).forEach(function (v) { por(fixar(linhaVazia(posto, pt.nome, v, false), false)); });
    });
    if (grupo.linhas.children.length) caixa.appendChild(grupo.el);
  }

  /* o título do posto, para quem edita o dia: o nome abre o menu do posto (#tpl-escala-posto-menu): o Editar os
     militares, com todas as funções dele, até a que ainda não aparece na lista; na viatura, as partes dela
     (escalas-painel-viatura.js: o Temporariamente e, na da unidade, o Para sempre, que abre a Distribuição nela). O posto
     sem nenhuma função mostra ao lado o "Vazio, fora da escala"; na viatura, o selo ao lado do nome e, na temporária,
     "No lugar da ..." embaixo (para todos) */
  function montarTituloPosto(caixa, posto) {
    var ancora = caixa.querySelector('.rotulo-secao');
    var semFuncao = !(posto.funcoes || []).length;
    var funcoes = editavel() ? funcoesDoPosto(posto) : [];
    /* o menu no título, a mesma peça das outras caixas (escalas-painel.js › menuNoTitulo), na linha do posto */
    var dica = posto.tipo === 'viatura' ? msg().titulo.viatura(posto.nome) : msg().titulo.posto(posto.nome);
    var menu = ancora && funcoes.length ? pecas().menuNoTitulo(caixa, 'tpl-escala-posto-titulo', dica) : null;
    var partes = menu ? RosterWork.tpl('tpl-escala-posto-menu') : null;
    var V = RosterWork.escalasPainelViatura;
    if (partes) {
      var militares = partes.querySelector('.escala-posto-menu-militares');
      militares.addEventListener('click', function () { editarMilitares(posto, funcoes, militares); });
      if (posto.tipo === 'viatura' && V) V.partes(partes, posto);
      else {
        /* a instalação só tem o Editar os militares */
        [].forEach.call(partes.querySelectorAll('[data-acao], [data-parte="temporariamente"], [data-parte="sempre"], .escala-posto-menu-traco'),
          function (no) { no.remove(); });
      }
      while (partes.firstChild) menu.appendChild(partes.firstChild);
    } else if (ancora && editavel() && semFuncao) {
      var linha = RosterWork.tpl('tpl-escala-posto-titulo');
      if (linha) { caixa.insertBefore(linha, ancora); linha.insertBefore(ancora, linha.firstChild); }
    }
    var titulo = caixa.querySelector('.escala-posto-titulo');
    if (titulo) {
      if (!semFuncao) { var vazio = titulo.querySelector('.escala-posto-vazio'); if (vazio) vazio.remove(); }
      ancora = titulo;
    }
    if (posto.tipo === 'viatura' && V) { V.marcas(caixa, posto); return; }
    var noLugar = pecas().noLugar ? pecas().noLugar(posto) : null;
    if (noLugar && ancora) ancora.insertAdjacentElement('afterend', noLugar);
  }

  /* o Para sempre do posto e o Adicionar viatura na Distribuição do Editar: a Distribuição (Ajustes) da unidade do
     painel, no bloco Postos, com as viaturas abertas e, nelas, o que o clique pede (o prefixo da viatura, a caixa da
     exclusão dela ou a viatura nova; nova-distribuicao.js › irAoPedido). Com alteração não salva no painel, a troca de
     página pergunta antes */
  function abrirNaDistribuicao(acao, posto) {
    if (!ctx || ctx.salvando || ctx.carregando || !RosterWork.irParaPagina) return;
    if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns();
    RosterWork.irParaPagina('ajustes', null, JSON.stringify({
      distribuicao: { unidade: Number(ctx.unidadeId), viatura: posto ? String(posto.id) : null, acao: acao }
    }));
  }

  /* as funções do Editar os militares: todas, menos o Chefe de Socorro e o Oficial de Área (o sistema define);
     o Estagiário, só na viatura na escala que está nas Funções e postos de um estágio da unidade no dia */
  function editaFuncao(posto, nomeFuncao) {
    if (!nomeFuncao || BLOQUEADAS.test(nomeFuncao)) return false;
    if (nomeFuncao !== msg().rotuloEstagiario) return true;
    var E = RosterWork.escalasPainelLinhaEstagiario;
    return !!posto && posto.tipo === 'viatura' && (posto.funcoes || []).length > 0 && !!E && E.linhasNaViatura(posto).length > 0;
  }
  /* as funções do posto, para o menu do nome dele: na viatura, o Condutor, o Efetivo e, na do estágio, o Estagiário; na
     instalação, a função dela */
  function funcoesDoPosto(posto) {
    if (posto.tipo === 'viatura') {
      return ['Condutor', 'Efetivo', msg().rotuloEstagiario].filter(function (nome) { return editaFuncao(posto, nome); });
    }
    var nome = posto.adicionar && posto.adicionar.nome_funcao;
    return editaFuncao(posto, nome) ? [nome] : [];
  }
  /* o lugar aberto vazio da função no posto, no rascunho (um de cada vez) */
  function temAberta(posto, nomeFuncao) {
    return rasc.abertas.some(function (a) {
      return a.nome_funcao === nomeFuncao && a.viatura_id === vidPosto(posto) && a.instalacao_id === iidPosto(posto);
    });
  }
  /* a função tem um lugar vermelho sem ninguém (a cadeira vazia do motor ou o horário sem ninguém). partes = as entradas
     da função */
  function temVagaVermelha(partes) {
    return partes.some(function (pt) { return (!!pt.vazio && pt.vazio_motivo !== 'aberta') || (pt.vao || []).length > 0; });
  }

  /* o nome da função, para quem edita o dia: o clique abre ao lado o Editar os militares só com ela (a caixa à esquerda do
     nome, fora do painel, e o nome cinza enquanto ela está aberta) e, com ela aberta, fecha. Na viatura nova (o lugar
     aberto vazio da função, a linha "Vazio"), o clique tira o lugar; a dica diz qual dos dois. Na função que o sistema
     define, o nome fica como está, sem clique */
  function nomeQueEdita(el, posto, nomeFuncao) {
    if (!el || !editaFuncao(posto, nomeFuncao)) return null;
    var b = RosterWork.tpl('tpl-escala-funcao-botao');
    if (!b) return null;
    while (el.firstChild) b.appendChild(el.firstChild);
    el.appendChild(b);
    var d = msg().nomeFuncao;
    b.setAttribute('data-dica', temAberta(posto, nomeFuncao) ? d.fecharVazio(nomeFuncao) : d.editar(nomeFuncao));
    b.addEventListener('click', function () {
      if (temAberta(posto, nomeFuncao)) fecharLugar(posto, nomeFuncao);
      else editarMilitares(posto, [nomeFuncao], b, b.closest('.escala-edicao-grupo'));
    });
    return b;
  }

  /* tira do rascunho um lugar aberto da função no posto (fechado, ou com quem entrou nele) */
  function tirarAberta(alvo) {
    for (var i = 0; i < rasc.abertas.length; i++) {
      var a = rasc.abertas[i];
      if (a.nome_funcao === alvo.nome_funcao && a.viatura_id === alvo.viatura_id && a.instalacao_id === alvo.instalacao_id) {
        rasc.abertas.splice(i, 1);
        return;
      }
    }
  }

  /* o Editar os militares (o item do menu do nome do posto, com todas as funções dele, e o clique no nome da função, só com
     ela): a caixa com quem está em cada função, ao lado de quem pediu (item; fora de um menu, ela entra depois do bloco da
     função: depois). O clique de novo fecha (escalas-painel-posto-militares.js) */
  function editarMilitares(posto, funcoes, item, depois) {
    if (!ctx || ctx.salvando || !RosterWork.escalasPainelPostoMilitares) return;
    RosterWork.escalasPainelPostoMilitares.abrir({ posto: posto, funcoes: funcoes, item: item, depois: depois || null });
  }
  /* o clique no nome da função da viatura nova: o lugar aberto vazio dela sai (o Desfazer volta) */
  function fecharLugar(posto, nomeFuncao) {
    if (!ctx || ctx.salvando || !posto || !temAberta(posto, nomeFuncao)) return;
    mudar(function () { tirarAberta({ viatura_id: vidPosto(posto), instalacao_id: iidPosto(posto), nome_funcao: nomeFuncao }); });
  }

  function caixaPosto(posto) {
    var p = pecas();
    /* posto sem nenhuma função no dia (a reserva sem ninguém): só quem edita o dia vê, numa
       linha só, com o "Vazio, fora da escala" (montarTituloPosto); o Adicionar militar também chega nele pelo Onde */
    if (!(posto.funcoes || []).length && !editavel()) return null;
    var caixa = RosterWork.painel.criarCaixa(posto.nome);
    if (!caixa) return null;
    montarTituloPosto(caixa, posto);
    /* o posto sem ninguém fica na cor do que falta nele (a reserva, sem cor) */
    var np = p.nivelPosto(posto);
    if (!(posto.funcoes || []).length) {
      if (np) caixa.classList.add('grupo-caixa--posto-' + np);
      return caixa;
    }
    /* o vermelho (cadeira vazia ou horário sem ninguém abaixo do mínimo) vence o amarelo; a função aberta sem ninguém não
       é erro */
    if (np !== 'erro' && temVagaVermelha(posto.funcoes || [])) np = 'erro';
    if (np) caixa.classList.add('grupo-caixa--posto-' + np);
    p.mesclarFuncoes(posto).forEach(function (f) { linhasFuncao(caixa, posto, f); });
    return caixa;
  }

  /* os itens do Editar e dos títulos que abrem ao lado do menu (os Adicionar, o Remanejar militar e as listas Afastados e
     Autorizações de viagem): os da caixa 2 do pelotão na grade (escalas-painel-ao-lado-caixa.js › fazerNoDia). Devolve o
     que o clique no item faz */
  function naCaixaDoDia(acao) {
    return function (item) { if (RosterWork.escalasPainelAoLadoCaixa) RosterWork.escalasPainelAoLadoCaixa.fazerNoDia(acao, item); };
  }
  /* o item do menu do título que abre ao lado (o menu fica aberto, como no Editar; também o do Sobreaviso,
     escalas-painel-sobreaviso.js) */
  function itemAoLado(menu, molde, acao) {
    var item = menu ? RosterWork.tpl(molde) : null, fazer = naCaixaDoDia(acao);
    if (!item) return null;
    item.addEventListener('click', function () { if (ctx && !ctx.salvando && !ctx.carregando) fazer(item); });
    menu.appendChild(item);
    return item;
  }
  /* o nome do título da Extrajornada, para quem administra a companhia (a extra é dela): o Editar a extrajornada, a
     mesma lista do Editar. Devolve a caixa */
  function menuDaExtra(caixa) {
    if (caixa && podeAdicionarExtra()) {
      itemAoLado(pecas().menuNoTitulo(caixa, null, msg().titulo.extra), 'tpl-escala-titulo-extra', 'extra');
    }
    return caixa;
  }
  /* a extra é da companhia: o Extrajornada do Editar do painel, para quem administra a companhia do dia */
  function podeAdicionarExtra() { return !!ctx && editavel() && RosterWork.sessao.podeAdministrar('companhia', ctx.unidadeId); }
  /* o Pela Extrajornada (o Pôr um militar aqui e o Editar os militares, com ele de folga e querendo a extra): o menu Editar
     abre, com o Extrajornada ao lado dele, como o clique nele; depois do clique que pediu (ele ainda chega ao
     document, e o geral-dropdown fecharia o menu) */
  function adicionarExtra() {
    setTimeout(function () {
      var sub = RosterWork.painel.subcabecalho(), menu = sub && sub.querySelector('.escala-edicao-menu');
      var lista = menu && menu.querySelector('.escala-edicao-menu-itens'), item = lista && lista.querySelector('[data-acao="extra"]');
      if (!item || !podeAdicionarExtra() || ctx.emSub || ctx.salvando || ctx.carregando) return;
      prepararMenuDoDia(lista, 'painel');
      if (item.classList.contains('oculto')) return;
      RosterWork.abrirDropdown(menu);
      item.click();
    }, 0);
  }
  /* o nome do título dos Estagiários, para quem edita o dia da unidade com estágio: o Editar os estagiários, a mesma
     lista do Editar. Devolve a caixa */
  function menuDosEstagiarios(caixa, dados) {
    if (caixa && editavel() && ((dados && dados.estagios_unidade) || []).length) {
      itemAoLado(pecas().menuNoTitulo(caixa, null, msg().titulo.estagiarios), 'tpl-escala-titulo-estagiario', 'estagiario');
    }
    return caixa;
  }

  /* um bloco só para ver, no grupo Geral: as Funções especiais e a Extrajornada (o que a Central exibe) ou os
     Estagiários; cada pessoa continua no posto dela. Sem ninguém, o bloco não aparece */
  function caixaExibida(titulo, funcoes) {
    if (!funcoes.length) return null;
    var caixa = RosterWork.painel.criarCaixa(titulo);
    if (!caixa) return null;
    var antes = caixa.children.length;
    funcoes.forEach(function (f) { linhasExibida(caixa, f); });
    return caixa.children.length > antes ? caixa : null;
  }

  /* uma função de um bloco só para ver (o Oficial de Área, o Chefe de Socorro, o Cabo de Dia, a Extrajornada, o
     estagiário): a pessoa está no posto dela, onde a função muda, então quem serve nesta unidade no dia tem o lápis só
     com a parte do dia do menu; o Oficial de Área da companhia, para quem administra a companhia, traz o Ver o dia na
     companhia (o dia dele mora lá; a aba Funções de lá abre com o menu dele); o Cabo de Dia sem ninguém, só para quem
     administra, em amarelo */
  function linhasExibida(caixa, f) {
    var grupo = novoGrupo([f.nome], f.semNinguem.length ? 'alerta' : null);
    if (!grupo) return;
    var semFuncao = ((ctx.dados || {}).sem_funcao || []).map(function (m) { return m.cpf; });
    var E = RosterWork.paginas && RosterWork.paginas.escalas;
    var cia = /^(oficial de área|of\. área)$/i.test(f.nome || '') && RosterWork.sessao.temPapel('companhia') && E && E.companhiaDe
      ? E.companhiaDe(ctx.unidadeId) : null;
    var papel = /^(chefe de socorro|chef\. soc\.|oficial de área|of\. área)$/i.test(f.nome || '');
    f.militares.forEach(function (m) {
      var linha = linhaMilitar(m, {});
      if (linha && (funcoesDoMilitar(m.cpf).length || semFuncao.indexOf(m.cpf) >= 0)) {
        menuNaLinha(linha, { tipo: papel ? 'papel' : 'exibida', exibida: true, militar: m, periodos: m.periodos || [], lugar: f.nome });
      } else if (linha && cia && String(cia.id) !== String(ctx.unidadeId)) {
        menuNaLinha(linha, { tipo: 'companhia', militar: m, periodos: m.periodos || [], companhia: cia, lugar: f.nome });
      }
      if (linha) grupo.linhas.appendChild(linha);
    });
    f.semNinguem.forEach(function (per) {
      var linha = novaLinha();
      if (!linha) return;
      var pessoa = linha.querySelector('.escala-edicao-pessoa');
      pessoa.textContent = '';
      var t = RosterWork.tpl('tpl-escala-edicao-vazio-leitura');
      if (t) {
        t.textContent = msg().semCaboDia;
        t.classList.add('escala-edicao-vazio-leitura--alerta');
        pessoa.appendChild(t);
      }
      var h = pecas().hora(per);
      if (h) linha.querySelector('.escala-distribuicao-horas').appendChild(h);
      grupo.linhas.appendChild(linha);
    });
    if (grupo.linhas.children.length) caixa.appendChild(grupo.el);
  }

  /* Sem função: quem está de serviço sem função em algum horário (título vermelho, depois dos postos; só com o Chefe de
     Socorro ou o Oficial de Área que saiu da cadeira dele, m.papel, sem o vermelho: não é erro). Para o admin, o lápis
     de cada um abre o menu (Pôr numa função e a parte do dia, escalas-painel-linha-menu.js) */
  function caixaSemFuncao(sem) {
    if (!sem.length) return null;
    var caixa = RosterWork.painel.criarCaixa(msg().semFuncaoRotulo);
    if (!caixa) return null;
    caixa.classList.add('escala-edicao-sem-funcao');   // a classe nomeia a caixa para o passo a passo
    if (sem.some(function (m) { return !m.papel; })) caixa.classList.add('grupo-caixa--posto-erro');
    var grupo = novoGrupo([], null);
    if (!grupo) return caixa;
    sem.forEach(function (m) {
      var l = menuNaLinha(linhaMilitar(m, {}),
        { tipo: 'sem', rotulo: msg().semFuncaoRotulo, militar: m, periodos: m.periodos || [] });
      marcarMudou(l, m, null, []);
      if (l) grupo.linhas.appendChild(l);
    });
    caixa.appendChild(grupo.el);
    return caixa;
  }

  /* De folga: nome riscado, ícone de folga e o período; para o admin, o lápis abre o menu da folga (Cancelar a folga, ou
     Desfazer a mudança). A folga que veio da mudança de dia leva o ícone da mudança e, no lugar do período, o dia para
     onde o serviço passou */
  function caixaFolgas(folgas, afastados) {
    afastados = afastados || [];
    if (!folgas.length && !afastados.length) return null;
    var caixa = RosterWork.painel.criarCaixa(msg().deFolga);
    if (!caixa) return null;
    caixa.classList.add('escala-edicao-folgas');   // nomeia a caixa para o passo a passo
    var grupo = novoGrupo([], null);
    if (!grupo) return caixa;
    folgas.forEach(function (f) {
      var passou = f.mudanca && f.mudanca.para;
      var mil = { cpf: f.cpf, grad: f.grad, nome: f.nome, periodos: passou ? [] : [{ hi: f.hi, hf: f.hf }] };
      var linha = linhaMilitar(mil, { folga: true, icone: passou ? 'icone-origem-mudanca' : 'icone-folgas' });
      if (linha && passou) {
        var texto = RosterWork.tpl('tpl-escala-edicao-passou');
        if (texto) { texto.textContent = msg().passouPara(f.mudanca.para); linha.querySelector('.escala-distribuicao-horas').appendChild(texto); }
      }
      if (f.lancamento_id) menuNaLinha(linha, { tipo: 'folga', militar: mil, folga: f });
      if (linha) grupo.linhas.appendChild(linha);
    });
    /* quem está afastado de um afastamento que não tira da guarnição, no dia dela: riscado, com o ícone da guarnição e o
       de afastamento e, no lugar do horário, "Atestado até DD/MM" (sem lápis: o afastamento muda pela célula ou pela
       página Afastamentos) */
    afastados.forEach(function (a) {
      var mil = { cpf: a.cpf, grad: a.grad, nome: a.nome, periodos: [] };
      var linha = linhaMilitar(mil, { folga: true, icone: 'icone-origem-sistema' });
      if (!linha) return;
      var icone = pecas().iconeDaLinha(mil, 'icone-afastamentos');
      if (icone) linha.querySelector('.escala-distribuicao-icones').appendChild(icone);
      var texto = RosterWork.tpl('tpl-escala-edicao-passou');
      if (texto) {
        texto.textContent = RosterWork.mensagens.geral.afastadoAte(a.afastamento || '', RosterWork.data.isoParaBR(a.ate).slice(0, 5));
        linha.querySelector('.escala-distribuicao-horas').appendChild(texto);
      }
      grupo.linhas.appendChild(linha);
    });
    caixa.appendChild(grupo.el);
    return caixa;
  }

  /* Observações do dia: o admin escreve e tira as dele, e cada uma grava na hora */
  function caixaObservacoes(dados) {
    /* no Dia de quem edita, as do rascunho aparecem já: as tiradas saem e as novas entram no grupo Administração */
    var lista = dados.observacoes || [];
    if (editavel() && rasc) {
      lista = lista.filter(function (o) { return !(o.id && rasc.observacoes.remover.indexOf(o.id) >= 0); })
        .concat(rasc.observacoes.adicionar.map(function (t) { return { classe: 'admin', texto: t, id: null }; }));
    }
    return pecas().observacoes(lista, {
      editar: ctx.admin,
      aoAdicionar: function (texto) { mudar(function () { rasc.observacoes.adicionar.push(texto); }); },
      aoRemover: function (o) {
        mudar(function () {
          if (o.id) { rasc.observacoes.remover.push(o.id); return; }
          var i = rasc.observacoes.adicionar.indexOf(o.texto);
          if (i >= 0) rasc.observacoes.adicionar.splice(i, 1);
        });
      }
    });
  }

  /* há mudança deste dia ainda não salva, em qualquer aba (o Lançar no SYSBM espera o Salvar) */
  function diaComMudanca() {
    var C = RosterWork.escalasPainelCiclo;
    return haMudanca() || !!(C && C.doDia(ctx.unidadeId, ctx.iso).length);
  }

  /* o dia de mais de 7 dias atrás, para quem administra a unidade: a nota no alto da lista (a mesma frase da caixa da célula) */
  function notaAntigo(corpo) {
    var nota = RosterWork.tpl('tpl-escala-nota');
    if (!nota) return;
    nota.querySelector('.nota-texto').textContent = RosterWork.mensagens.escala.diaAntigo;
    corpo.appendChild(nota);
  }

  /* "Condutor da ABT-01" (o posto pelo id ou pelo nome, nas leituras do dia: a desta unidade e, com o remanejamento,
     as da outra; cpf = de quem é a função, para o "Estagiário") */
  function lugarTexto(x, leituras, cpf) {
    var po = null;
    leituras.some(function (d) {
      po = ((d && d.postos) || []).filter(function (o) { return x.posto_id ? o.id === x.posto_id : o.nome === x.posto; })[0] || null;
      return !!po;
    });
    return po ? funcaoNoPosto(x.funcao, po, cpf) : [x.funcao, x.posto].filter(Boolean).join(' ');
  }

  /* a frase de um militar na lista das alterações do rodapé largo: x = { cpf, nome, antes,
     depois, sem_funcao } (a diferenca); leituras = onde achar os postos; semFuncao = { cpf: true } de quem ficou
     sem função. Só o que mudou: as funções que ele deixou e as que ganhou (as que continuam ficam de fora); null quando,
     juntando as horas, nada mudou para ele */
  function fraseMudou(x, leituras, semFuncao) {
    var L = msg().linha;
    /* cada lugar com as horas juntas (o dia cortado em trechos repete a mesma função), pelo posto e pelo texto */
    function porLugar(lista) {
      var r = {};
      lista.forEach(function (l) {
        var texto = lugarTexto(l, leituras, x.cpf), k = (l.posto_id || l.posto) + '|' + texto;
        r[k] = r[k] || { texto: texto, faixas: [] };
        r[k].faixas.push(faixa(l));
      });
      Object.keys(r).forEach(function (k) { r[k].faixas = uniao(r[k].faixas); });
      return r;
    }
    function textos(r, chaves) {
      var t = chaves.map(function (k) { return r[k].texto; });
      return t.filter(function (n, i) { return t.indexOf(n) === i; });
    }
    var a = porLugar(x.antes || []), d = porLugar(x.depois || []);
    var antes = Object.keys(a), depois = Object.keys(d);
    var mesmos = antes.length === depois.length && antes.every(function (k) { return d[k]; });
    if (mesmos && antes.every(function (k) { return JSON.stringify(a[k].faixas) === JSON.stringify(d[k].faixas); })) return null;
    var horas = uniao([].concat.apply([], depois.map(function (k) { return d[k].faixas; }))).map(periodo);
    var deixou = antes.filter(function (k) { return !d[k]; }), ganhou = depois.filter(function (k) { return !a[k]; });
    var sem = x.sem_funcao || !!(semFuncao && semFuncao[x.cpf]);
    return !antes.length ? L.mudouEntrou(x.nome, textos(d, depois))
      : !depois.length ? (sem ? L.mudouSemFuncao(x.nome, textos(a, antes)) : L.mudouSaiu(x.nome, textos(a, antes)))
      : mesmos ? L.mudouHorario(x.nome, textoPeriodos(horas))
      : !ganhou.length ? L.mudouDeixou(x.nome, textos(a, deixou))
      : !deixou.length ? L.mudouGanhou(x.nome, textos(d, ganhou))
      : L.mudouPassou(x.nome, textos(a, deixou), textos(d, ganhou));
  }

  /* o atalho no topo da lista, depois da troca que deixou alguém sem função: pô-lo no lugar que o outro deixou (só na
     prévia que veio da troca) */
  function atalhoDaTroca(corpo) {
    var s = ctx.atalho;
    var semFuncao = !!s && ((ctx.dados && ctx.dados.sem_funcao) || []).some(function (m) { return m.cpf === s.cpf; });
    if (!semFuncao) return;
    var botao = RosterWork.tpl('tpl-escala-edicao-atalho');
    if (!botao) return;
    botao.textContent = s.texto;
    botao.addEventListener('click', function () {
      if (!ctx || ctx.salvando) return;
      mudar(function () {
        s.lugares.forEach(function (l) {
          var posto = acharPosto(vidPosto(l.posto), iidPosto(l.posto));
          if (posto) aplicarColocacao({ cpf: s.cpf, posto: posto, funcao: l.funcao, periodos: l.periodos, sistema: false, pontual: null });
        });
      });
    });
    corpo.appendChild(botao);
  }

  /* os ajustes manuais que caem nos postos desta unidade (o Soltar fixados tira só esses) */
  function ajustesDaUnidade(lista) {
    var postos = (ctx.dados && ctx.dados.postos) || [];
    return lista.filter(function (a) {
      return postos.some(function (po) { return (po.tipo === 'viatura' && po.id === a.viatura_id) || (po.tipo === 'instalacao' && po.id === a.instalacao_id); });
    });
  }
  /* os estagiários com as funções escolhidas num posto desta unidade (o Editar onde fica deles), ou sem função por
     escolha, os desta unidade: os cpfs */
  function escolhidosDaUnidade() {
    var postos = (ctx.dados && ctx.dados.postos) || [], onde = rasc.estagio_onde || {}, daqui = (ctx.dados && ctx.dados.estagios) || {};
    return Object.keys(onde).filter(function (cpf) {
      var linhas = onde[cpf] || [];
      if (!linhas.length) return Array.isArray(onde[cpf]) && !!daqui[cpf];
      return linhas.some(function (l) { return postos.some(function (po) { return po.id === l.posto; }); });
    });
  }

  /* o menu do dia (o molde tpl-escala-edicao-acoes): o Editar do painel (onde 'painel') e a caixa do pelotão na célula
     da grade (onde 'celula'), com as mesmas partes, na mesma ordem e com os mesmos nomes. Quem trabalha no dia: as listas de quem
     está no dia (De serviço, Extrajornada e Estagiários), com quantos há; Neste dia e Deste dia em diante, os Adicionar (as
     viaturas, só no painel); Fora do serviço, as listas de quem não aparece na grade, com quantos há no dia (sem o dia na
     grade, ela não aparece); e, na grade, o Abrir o painel do dia (sem ele com o painel já aberto neste dia).
     soEstagiarios: a página Estágios (só o Estagiários e o Abrir o painel do dia). Os títulos ficam só com duas partes com título à vista, e o traço só
     entre partes à vista */
  function prepararMenuDoDia(lista, onde, soEstagiarios) {
    var d = ctx.dados || {}, celula = onde === 'celula', R = RosterWork.escalasPainelRemanejar;
    var estagio = (d.estagios_unidade || []).length > 0, afastamentos = !!RosterWork.afastamentosCelula;
    var FL = RosterWork.escalasCelulaForaLista, fora = afastamentos && FL ? FL.contar(ctx.unidadeId, ctx.iso) : null;
    var SD = RosterWork.escalasCelulaServicoDia, quem = SD ? SD.contar() : {};
    /* a extra é da companhia: na grade, o item ainda se acerta pelo mês (escalas-celula-extra.js › prepararItem) */
    var extra = celula || podeAdicionarExtra();
    /* o Abrir o painel do dia: só na grade, e não com o painel já aberto neste dia */
    var painel = celula && !RosterWork.escalasPainel.abertoNoDia(ctx.unidadeId, ctx.iso);
    var vale = soEstagiarios ? { estagiario: estagio, painel: painel } : {
      'neste-dia': true,
      trazer: !!R && R.podeTrazer(),
      'registrar-troca': true,
      extra: extra,
      estagiario: estagio,
      'viatura-dia': !celula && !!RosterWork.escalasPainelViatura,
      guarnicao: true,
      afastamento: afastamentos,
      viagem: afastamentos,
      'viatura-distribuicao': !celula,
      afastados: !!fora,
      viagens: !!fora,
      painel: painel
    };
    var letra = d.guarnicao || null;
    [].forEach.call(lista.querySelectorAll('.escala-celula-letra'), function (s) { s.textContent = letra || ''; });
    [].forEach.call(lista.querySelectorAll('.escala-celula-sem-letra'), function (s) { s.classList.toggle('oculto', !!letra); });
    /* quantos há no dia, em cinza (sem ninguém, sem o número) */
    [['afastados', fora && fora.afastados], ['viagens', fora && fora.viagens], ['neste-dia', quem.servico], ['extra', quem.extra],
      ['estagiario', quem.estagiarios]].forEach(function (x) {
      var conta = lista.querySelector('[data-acao="' + x[0] + '"] .escala-edicao-menu-conta');
      if (!conta) return;
      conta.textContent = x[1] ? String(x[1]) : '';
      conta.classList.toggle('oculto', !x[1]);
    });
    var antes = false, aVista = {};
    [].forEach.call(lista.children, function (filho) {
      if (!filho.classList.contains('escala-edicao-menu-parte')) return;
      var algum = false;
      [].forEach.call(filho.querySelectorAll('[data-acao]'), function (b) {
        var sim = !!vale[b.getAttribute('data-acao')];
        b.classList.toggle('oculto', !sim);
        if (sim) algum = true;
      });
      filho.classList.toggle('oculto', !algum);
      aVista[filho.getAttribute('data-parte')] = algum;
      /* o traço antes da parte: só com ela à vista e outra à vista em cima */
      var traco = filho.previousElementSibling;
      if (traco && traco.classList.contains('escala-edicao-menu-traco')) traco.classList.toggle('oculto', !(algum && antes));
      if (algum) antes = true;
    });
    var titulos = ['quem', 'dia', 'em-diante', 'fora'].filter(function (parte) { return aVista[parte]; }).length > 1;
    [].forEach.call(lista.querySelectorAll('.escala-edicao-menu-titulo'), function (t) { t.classList.toggle('oculto', !titulos); });
    /* o Remanejar militar depende das unidades da companhia (lidas uma vez): chegando com o menu à vista, ele se refaz (a caixa do
       pelotão já espera por elas, escalas-celula-editar.js) */
    if (!celula && R && !R.unidadesProntas()) {
      R.prepararUnidades().then(function () { if (lista.isConnected && ctx) prepararMenuDoDia(lista, onde, soEstagiarios); });
    }
  }

  /* ---------- as ações da linha do Automático (escalas-painel-automatico.js) ---------- */

  /* o que vale agora: livre (dá para clicar), fixados (há o que soltar) e mudaria (calcular mudaria alguém: o dia da tela
     está diferente da conta do sistema, o banco diz; com a caixa marcada, nunca) */
  function situacaoDoAutomatico() {
    var livre = !!ctx && !!base && !!rasc && editavel() && !ctx.emSub && !ctx.salvando && !ctx.carregando && !!ctx.dados;
    return { livre: livre, marcado: automatico(),
      fixados: livre && (ajustesDaUnidade(rasc.ajustes).length > 0 || escolhidosDaUnidade().length > 0),
      mudaria: livre && !automatico() && !!ctx.dados.calcular_muda };
  }
  /* a caixa Automático: desmarcada, o dia parte das funções que a tela mostra; marcada, o sistema arruma já */
  function trocarAutomatico() {
    if (!situacaoDoAutomatico().livre) return;
    mudar(function () {
      var marcar = !automatico();
      rasc.dia_automatico = marcar === (base.dados.dia_automatico !== false) ? null : marcar;
      rasc.linhas = marcar ? null : RosterWork.escalasPainelAutomatico.linhasDe(ctx.dados);
      rasc.calcular = rasc.calculado = false;
    });
  }
  /* o Calcular automático: o sistema arruma os outros em volta dos fixados esta vez, e a caixa continua desmarcada */
  function calcularAutomatico() {
    if (!situacaoDoAutomatico().mudaria) return;
    mudar(function () {
      rasc.calcular = true;
      rasc.linhas = null;
    });
  }
  /* o dia calculado chegou: as funções dele viram as de que o dia parte, e o que mudar depois não calcula de novo */
  function guardarCalculado(dados) {
    if (!rasc || !rasc.calcular || !base || dados === base.dados || dados.erro_simulacao) return;
    rasc.calcular = false;
    rasc.calculado = true;
    rasc.linhas = RosterWork.escalasPainelAutomatico.linhasDe(dados);
  }
  /* o Soltar fixados: os ajustes manuais da unidade saem, e os estagiários com o posto escolhido voltam ao rodízio; com a
     caixa marcada, o sistema distribui tudo de novo; sem ela, cada um fica onde a tela mostra, só sem o cadeado (solto,
     na linha dele: foi o administrador que o pôs ali) */
  function soltarFixados() {
    if (!situacaoDoAutomatico().fixados) return;
    mudar(function () {
      var daqui = ajustesDaUnidade(rasc.ajustes), escolhidos = escolhidosDaUnidade();
      rasc.ajustes = rasc.ajustes.filter(function (a) { return daqui.indexOf(a) < 0; });
      escolhidos.forEach(function (cpf) { delete rasc.estagio_onde[cpf]; });
      if (automatico()) { rasc.automatico = true; return; }
      var soltos = {};
      escolhidos.forEach(function (cpf) { soltos[cpf] = true; });
      daqui.concat((rasc.linhas || []).filter(function (l) { return l.solto; })).forEach(function (x) { soltos[x.cpf] = true; });
      rasc.linhas = RosterWork.escalasPainelAutomatico.linhasDe(ctx.dados);
      rasc.linhas.forEach(function (l) { if (soltos[l.cpf]) l.solto = true; });
    });
  }

  /* quem o administrador mexeu neste rascunho: os outros que mudam de lugar são do sistema (o selo Mudou) */
  function mexidosNoRascunho() {
    var r = {}, salvos = contagem(base.ajustes), a = mapaPontuais(base.pontuais), b = mapaPontuais(rasc.pontuais);
    rasc.ajustes.forEach(function (x) { if (!salvos[chave(x)]) r[x.cpf] = true; });
    Object.keys(a).concat(Object.keys(b)).forEach(function (cpf) { if (a[cpf] !== b[cpf]) r[cpf] = true; });
    Object.keys(ondeMudou()).concat(rasc.devolver).forEach(function (cpf) { r[cpf] = true; });
    [rasc.folgas, rasc.folgas_horario, rasc.remanejar, rasc.unidades, rasc.mudar_dia, (rasc.linhas || []).filter(function (l) { return l.solto; })].forEach(function (lista) {
      lista.forEach(function (x) { r[x.cpf] = true; });
    });
    return r;
  }
  /* quem o sistema mudou de lugar, do dia gravado ao que a tela mostra (quem entra agora no dia não mudou) */
  function compararMudou(dados) {
    var A = RosterWork.escalasPainelAutomatico, mudou = [];
    if (!A) return;
    if (editavel() && base && rasc && dados !== base.dados) {
      var mexidos = mexidosNoRascunho(), sem = {};
      (base.dados.sem_funcao || []).forEach(function (m) { sem[m.cpf] = true; });
      mudou = diferenca(base.dados, dados).filter(function (x) { return !mexidos[x.cpf] && (x.antes.length > 0 || sem[x.cpf]); });
    }
    A.comparar(mudou);
  }
  function marcarMudou(linha, m, posto, funcoes) {
    var A = RosterWork.escalasPainelAutomatico;
    if (linha && A && editavel()) A.marcarMudou(linha, m, posto, funcoes);
  }

  /* a aba Militares (a lista por pessoa) ou a Funções, no mesmo dia: o rascunho, o Desfazer e o Salvar são os mesmos.
     Trocar de uma para a outra fecha o lápis e o menu abertos (guardando o que já foi respondido) e volta ao alto */
  function mostrarMilitares(sim) {
    var trocou = ctx.militares !== !!sim;
    if (trocou) {
      fecharLinha('guardar');
      if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns();
    }
    ctx.militares = !!sim;
    refazerLista();
    if (trocou && ctx.corpo) ctx.corpo.scrollTop = 0;
  }
  /* a lista de novo, com o dia que já está na tela; com a prévia para refazer (ou uma sub-tela aberta), o caminho de sempre */
  function refazerLista() {
    if (ctx.emSub || ctx.carregando || !ctx.dados || ctx.chaveDados !== JSON.stringify(paraPrevia())) { desenhar(); return; }
    montarSubcabecalho();
    renderLista(ctx.dados);
  }

  /* ---------- os grupos da lista: o Geral, o Instalações e viaturas, o Operação Verão e o Outros ----------
     Cada um abre e fecha pelo título (a seção que recolhe do painel; o clique é o do geral-painel.js). O que a pessoa
     fechou fica fechado quando a lista se refaz (o Salvar, o Desfazer, outro dia ou outra unidade) até ela sair da
     página: a .pagina do conteúdo é outra a cada tela que abre */
  var gruposFechados = new WeakMap();   // a .pagina → { geral, postos, 'op-verao', outros }: true no grupo fechado
  function fechadosNaPagina() {
    var pagina = document.querySelector('.conteudo .pagina') || document.body;
    if (!gruposFechados.has(pagina)) gruposFechados.set(pagina, {});
    return gruposFechados.get(pagina);
  }
  /* o grupo entra no fim da lista, aberto ou fechado como a pessoa deixou; devolve o corpo dele, onde vão as caixas */
  function porGrupo(lista, chave) {
    var secao = RosterWork.tpl('tpl-escala-painel-grupo-' + chave);
    if (!secao) return lista;
    var cabecalho = secao.querySelector('.painel-secao-cabecalho');
    cabecalho.setAttribute('aria-expanded', fechadosNaPagina()[chave] ? 'false' : 'true');
    /* este clique chega antes do que abre e fecha a seção (delegado no painel): "true" aqui = está fechando */
    cabecalho.addEventListener('click', function () {
      fechadosNaPagina()[chave] = cabecalho.getAttribute('aria-expanded') === 'true';
    });
    lista.appendChild(secao);
    return secao.querySelector('.painel-secao-corpo');
  }
  /* o grupo sem nenhuma caixa sai da lista */
  function tirarGruposVazios(lista) {
    Array.prototype.forEach.call(lista.querySelectorAll(':scope > [data-grupo-dia]'), function (secao) {
      if (!secao.querySelector('.painel-secao-corpo').children.length) lista.removeChild(secao);
    });
  }
  /* o que a grade pede para mostrar (o menu de alguém, o bloco Sobreaviso) dentro de um grupo fechado: o grupo abre, e
     fica aberto quando a lista se refaz */
  function abrirGrupoDe(el) {
    var secao = el && el.closest('[data-grupo-dia]');
    if (!secao) return;
    secao.querySelector('.painel-secao-cabecalho').setAttribute('aria-expanded', 'true');
    fechadosNaPagina()[secao.getAttribute('data-grupo-dia')] = false;
  }

  function renderLista(dados) {
    var p = pecas();
    var corpo = ctx.corpo;
    fecharLinha('guardar');
    corpo.textContent = '';
    p.anexarProblemas(dados);   // CNH, regra, exclusivo e grau de cada militar (do banco)
    marcarSaiAoSalvar(dados);   // sem serviço só pelo afastamento do rascunho: sem o vermelho na linha
    compararMudou(dados);       // quem o sistema mudou de lugar: o selo Mudou
    pintarAutomatico();
    if (ctx.antigo) notaAntigo(corpo);
    if (editavel()) atalhoDaTroca(corpo);
    /* a aba Militares: a lista por pessoa no lugar das funções (escalas-painel-militares.js) */
    var M = RosterWork.escalasPainelMilitares;
    if (ctx.militares && M) {
      M.doDia(corpo, dados, ctx);
      ctx.listaNaTela = true;
      abrirMenuPedido();
      return;
    }
    var problemas = problemasComRascunho(dados.problemas);
    var aviso = p.montarAvisoProblemas(problemas, dados.postos, dados.faltam_modelos, dados.modelos_com_erro, ctx.admin);
    if (aviso) corpo.appendChild(aviso);
    var alguem = false, destino = corpo;
    function por(caixa) { if (caixa) { destino.appendChild(caixa); alguem = true; } }
    /* o posto sem ninguém (só para quem edita) entra na lista, mas não tira o "Sem distribuição" do dia vazio */
    function porPosto(posto) {
      var caixa = caixaPosto(posto);
      if (caixa && !(posto.funcoes || []).length) destino.appendChild(caixa);
      else por(caixa);
    }
    /* a ordem: o grupo Geral (Funções especiais, Extrajornada, Estagiários e Sobreaviso), o grupo Instalações e viaturas
       (as instalações: Central, Rancho, Almoxarifado e as outras; depois as viaturas), o grupo Operação Verão (o quadro
       dela) e o grupo Outros (Sem função, De folga, Saiu da guarnição, Saiu por troca, Em outra unidade, Fora da escala,
       Observações e Lançar no SYSBM); as Alterações manuais, fora dos grupos, no fim */
    var blocos = p.blocosDoDia(dados.postos, ctx.admin);
    destino = porGrupo(corpo, 'geral');
    por(caixaExibida(msg().blocoEspeciais, blocos.especiais));
    por(menuDaExtra(caixaExibida(msg().blocoExtra, blocos.extra)));
    por(menuDosEstagiarios(caixaExibida(msg().blocoEstagiarios, blocos.estagiarios.length
      ? [{ nome: msg().rotuloEstagiario, militares: blocos.estagiarios, semNinguem: [] }] : []), dados));
    /* o sobreaviso da companhia (escalas-painel-sobreaviso.js) */
    if (RosterWork.escalasPainelSobreaviso && !ctx.comparar) RosterWork.escalasPainelSobreaviso.montar(destino, dados, ctx);
    destino = porGrupo(corpo, 'postos');
    blocos.instalacoes.forEach(porPosto);
    blocos.viaturas.forEach(porPosto);
    if (RosterWork.escalasPainelViatura) RosterWork.escalasPainelViatura.caixasFora(dados).forEach(function (c) { destino.appendChild(c); });
    /* o quadro da Operação Verão (escalas-painel-op-verao.js), que, como o sobreaviso, não tira o "Sem distribuição" do
       dia vazio */
    destino = porGrupo(corpo, 'op-verao');
    var grupoOpVerao = destino;
    if (RosterWork.escalasPainelOpVerao) RosterWork.escalasPainelOpVerao.montar(destino, dados, ctx);
    destino = porGrupo(corpo, 'outros');
    var outros = destino;
    por(caixaSemFuncao(dados.sem_funcao || []));
    por(caixaFolgas(dados.folgas || [], dados.afastados_guarnicao || []));
    /* quem saiu da guarnição, quem saiu numa troca e quem foi daqui para outra unidade (riscados) e quem está fora da
       escala, as mesmas linhas da célula da grade, com o menu dela no lápis (escalas-painel-militares.js); o Fora da
       escala, como a Operação Verão, não tira o "Sem distribuição" do dia vazio */
    if (M) {
      por(M.caixaSaidas(dados));
      por(M.caixaSaiuPorTroca(dados));
      por(M.caixaEmOutraUnidade(dados));
      var foraDaEscala = M.caixaForaDaEscala();
      if (foraDaEscala) destino.appendChild(foraDaEscala);
    }
    var obs = caixaObservacoes(dados);
    if (obs) destino.appendChild(obs);
    /* Lançar no SYSBM: o último bloco do Dia gravado, para quem administra o pelotão, no dia com escala (escalas-sysbm.js) */
    if (ctx.admin && !ctx.comparar && RosterWork.escalasSysbm) {
      RosterWork.escalasSysbm.montar(destino, ctx.unidadeId, ctx.iso, { desligado: diaComMudanca(), comEscala: alguem });
    }
    destino = corpo;
    tirarGruposVazios(corpo);
    /* dia sem ninguém: o estado vazio, nunca a tela em branco; fora dos grupos, logo depois do Instalações e viaturas
       (antes do Operação Verão ou do Outros; no fim, quando nenhum dos dois tem caixa) */
    if (!alguem) {
      var vazio = RosterWork.tpl('tpl-escala-distribuicao-estado');
      var seguinte = [grupoOpVerao, outros].map(function (c) { return c.closest('[data-grupo-dia]'); })
        .filter(function (g) { return g && g.parentNode === corpo; })[0] || null;
      if (vazio) {
        vazio.textContent = msg().semDistribuicao;
        corpo.insertBefore(vazio, seguinte);
      }
    }
    mostrarHistorico();
    ctx.listaNaTela = true;
    abrirMenuPedido();
  }

  /* o Ver as funções (da aba Militares): a aba Funções, com o traço junto, e, quando a lista dela chega, o menu da primeira
     linha dele */
  function verMilitar(cpf) {
    if (!ctx || !cpf) return;
    ctx.abrirMenuDe = cpf;
    RosterWork.escalasPainel.mostrarAba('distribuicao');
  }
  /* o menu abre depois do clique que o pediu: o clique no item ainda chega ao document, e o geral-dropdown fecharia o
     menu recém-aberto */
  function abrirMenuPedido() {
    var cpf = ctx.abrirMenuDe, corpo = ctx.corpo, acao = ctx.fazerAcao, adicionar = ctx.adicionar;
    ctx.abrirMenuDe = null;
    ctx.fazerAcao = null;
    ctx.adicionar = null;
    /* o dia vazio da grade dos estagiários: as perguntas de quem entra, já com ele (quem administra) */
    if (adicionar && ctx.admin && RosterWork.escalasPainelAdicionar) {
      setTimeout(function () { RosterWork.escalasPainelAdicionar.abrir({ cpf: adicionar, estagiario: true }); }, 0);
      return;
    }
    /* o Registrar troca de serviço do pelotão (a célula da grade): o formulário da troca, sem militar, com o dia */
    if (acao === 'registrar-troca' && !cpf && ctx.admin) {
      setTimeout(function () { if (ctx && !ctx.emSub) abrirTroca(true, null, true); }, 0);
      return;
    }
    if (!cpf || !RosterWork.escalasPainelLinhaMenu) return;
    setTimeout(function () {
      /* a linha do lápis do Dia (data-linha), não a do Sobreaviso, que também tem o menu na linha */
      var linha = corpo.querySelector('.escala-edicao-linha--menu[data-linha][data-cpf="' + cpf + '"]');
      if (!linha) return;
      abrirGrupoDe(linha);
      /* o item pedido pela célula da grade (o Devolver, o Remover deste dia e o que não cabe na caixa): a sub-tela dele, já
         com ele; { acao, trocaId }: o Remover deste dia já na parte da troca (o Cancelar a troca da linha riscada) */
      if (acao && acao.acao) RosterWork.escalasPainelLinhaMenu.fazer(linha, acao.acao, { trocaId: acao.trocaId });
      else if (acao) RosterWork.escalasPainelLinhaMenu.fazer(linha, acao);
      else RosterWork.escalasPainelLinhaMenu.abrir(linha);
    }, 0);
  }

  /* ---------- o fim do dia: quem já mexeu no dia (as Alterações manuais, relidas depois de salvar), o último bloco do
     corpo do painel (o painel não tem rodapé próprio; o Salvar é o rodapé largo da página, escalas-painel-salvar.js).
     O bloco é lido uma vez e volta para o fim do corpo a cada redesenho da lista ---------- */

  function mostrarHistorico() {
    if (!ctx || ctx.emSub || !ctx.rodape) return;   // sem rodapé (a prévia "Como fica a escala"), sem histórico
    if (!ctx.comHistorico || !ctx.historico) {
      ctx.comHistorico = true;
      ctx.historico = RosterWork.tpl('tpl-escala-painel-historico');
      var vale = function () { return !!ctx && ctx.comHistorico && !ctx.emSub; };
      if (ctx.historico) pecas().alteracoes(ctx.historico, ctx.unidadeId, ctx.iso, vale);
    }
    if (ctx.historico) ctx.corpo.appendChild(ctx.historico);
  }

  /* lê o dia de novo e zera o desfazer/refazer */
  function recarregar() {
    if (!ctx) return;
    montar(ctx.corpo, ctx.rodape, ctx.unidadeId, ctx.iso, { admin: ctx.admin, antigo: ctx.antigo, semLista: ctx.semLista, aoMostrar: ctx.aoMostrar,
      militares: ctx.militares });
  }

  /* ---------- sub-telas (Adicionar militar, Remover do dia e a folga no dia) ---------- */

  /* troca a lista por uma sub-tela: "Voltar ao dia" no topo e, embaixo, só o rodapé largo da página (Cancelar e
     Salvar). montar(corpo) desenha o conteúdo; cada resposta põe a mudança no rascunho ao vivo (aoVivo) */
  function abrirSub(montarConteudo) {
    if (!ctx || !rasc || !ctx.admin || ctx.salvando) return;
    fecharLinha('guardar');
    comecarVivo();
    ctx.emSub = true;
    ctx.comHistorico = false;
    ctx.acaoPropria = null;
    if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns();
    montarSubcabecalho();
    var corpo = ctx.corpo;
    corpo.textContent = '';
    var voltar = RosterWork.tpl('tpl-escala-sub-voltar');
    if (voltar) { voltar.addEventListener('click', concluirSub); corpo.appendChild(voltar); }
    if (ctx.rodape) { ctx.rodape.textContent = ''; ctx.rodape.classList.add('oculto'); }
    montarConteudo(corpo);
    avisarRascunho();
  }
  /* o rodapé próprio da sub-tela, só para o que grava na hora (o Remover › por troca): Cancelar (volta ao dia) e o
     botão que diz o que faz; enquanto ele aparece, o rodapé largo some. texto vazio: some */
  function rodapeProprio(texto, ligado, aoClicar) {
    var rodape = ctx && ctx.rodape;
    if (!rodape) return;
    if (!texto) { ctx.acaoPropria = null; rodape.textContent = ''; rodape.classList.add('oculto'); return; }
    ctx.acaoPropria = aoClicar || null;
    var b = rodape.querySelector('.escala-sub-aplicar');
    if (!b) {
      rodape.textContent = '';
      var tpl = document.getElementById('tpl-escala-sub-acoes');
      if (tpl) rodape.appendChild(tpl.content.cloneNode(true));
      var cancelar = rodape.querySelector('.escala-sub-cancelar');
      b = rodape.querySelector('.escala-sub-aplicar');
      if (cancelar) cancelar.addEventListener('click', concluirSub);
      if (b) b.addEventListener('click', function () { if (ctx && ctx.acaoPropria) ctx.acaoPropria(); });
    }
    if (b) { b.textContent = texto; b.disabled = !ligado; }
    rodape.classList.remove('oculto');
  }
  /* Voltar ao dia: o que foi respondido fica no rascunho, como um passo do desfazer, e a lista mostra como fica */
  function concluirSub() {
    if (!ctx || ctx.salvando) return;
    terminarVivo();
    desenhar();
  }

  /* o Imprimir do subcabeçalho (escalas-impressao.js): o formulário de impressão no lugar da lista, marcado com o dia e a
     unidade; o Voltar ao dia, o Cancelar e o fim do Gerar PDF voltam à lista. O rascunho não muda (com mudança, o botão
     fica desligado) */
  function abrirImpressao() {
    if (!ctx || !base || ctx.salvando || ctx.carregando || !RosterWork.escalasImpressao) return;
    fecharLinha('guardar');
    if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns();
    pedido++;   // a lista que ainda carregava não desenha por cima
    ctx.emSub = true;
    ctx.comHistorico = false;
    montarSubcabecalho();
    var c = ctx;
    RosterWork.escalasImpressao.abrirNoDia(ctx.corpo, ctx.rodape, {
      unidadeId: ctx.unidadeId, iso: ctx.iso,
      aoSair: function () { if (ctx === c) desenhar(); }
    });
  }

  /* o Como a escala foi feita (escalas-painel-como.js): o texto no lugar da lista, com o Voltar ao dia, como o Imprimir */
  function abrirComo() {
    if (!ctx || ctx.salvando || ctx.carregando || !RosterWork.escalasPainelComo) return;
    fecharLinha('guardar');
    if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns();
    pedido++;   // a lista que ainda carregava não desenha por cima
    ctx.emSub = true;
    ctx.comHistorico = false;
    montarSubcabecalho();
    var c = ctx;
    RosterWork.escalasPainelComo.abrirNoDia(ctx.corpo, ctx.rodape, {
      unidadeId: ctx.unidadeId, iso: ctx.iso,
      aoSair: function () { if (ctx === c) desenhar(); }
    });
  }

  /* o Solicitar troca e o Registrar troca de serviço (escalas-painel-troca.js): o formulário da troca no lugar da lista,
     com o Voltar ao dia e o calendário no mês do dia. O Registrar grava na hora, fora do rascunho, então com mudança não
     salva (Dia ou Ciclo) o aviso pede o Salvar antes (o lápis aberto guarda a mudança dele e a lista mostra como fica);
     registrou, volta ao dia e lê de novo (também depois do Desfazer do resumo, se o painel segue no dia). O pedido do
     Solicitar não muda a escala: abre com o rascunho, que fica. com = o militar do menu do nome (o Registrar troca de
     serviço dele: o formulário começa com ele e com o dia escolhido); doDia = o Registrar troca de serviço do pelotão (sem
     militar: o dia escolhido e a unidade dele no campo) */
  function abrirTroca(registrar, com, doDia) {
    if (!ctx || ctx.salvando || ctx.carregando || !RosterWork.escalasPainelTroca || (registrar && !base)) return;
    if (registrar && RosterWork.escalasPainelSalvar && RosterWork.escalasPainelSalvar.contar()) {
      fecharLinha();
      RosterWork.avisar({ tipo: 'aviso', mensagem: msg().registrarSalveAntes });
      return;
    }
    fecharLinha('guardar');
    if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns();
    pedido++;
    ctx.emSub = true;
    ctx.comHistorico = false;
    montarSubcabecalho();
    var c = ctx, uid = ctx.unidadeId, iso = ctx.iso;
    RosterWork.escalasPainelTroca.abrir(ctx.corpo, ctx.rodape, {
      registrar: registrar, iso: iso, com: com || null, doDia: !!doDia, unidadeId: doDia ? uid : null,
      aoSair: function () { if (ctx === c) desenhar(); },
      aoRegistrar: function () { if (ctx && ctx.unidadeId === uid && ctx.iso === iso && !ctx.emSub) recarregar(); }
    });
  }

  /* o atalho que a próxima prévia mostra no topo da lista (a edição da linha pede antes de mudar) */
  function sugerir(s) { if (ctx) ctx.sugestao = s || null; }

  /* ---------- ciclo de vida ---------- */

  /* opcoes = { admin, antigo, comparar, consulta, militares, semLista, aoMostrar(dados), fazerAcao }: o admin edita o dia;
     os outros só leem. militares: a aba Militares (a lista por pessoa; só quem edita o dia). antigo: quem administra a
     unidade num dia de mais de 7 dias atrás (só lê, com a nota). Sem rodape, o rodapé não é usado. semLista: o dia da
     célula (corpo nulo), sem a lista */
  function montar(corpo, rodape, unidadeId, iso, opcoes) {
    opcoes = opcoes || {};
    var militares = !!opcoes.militares && !!opcoes.admin && !opcoes.comparar && !opcoes.semLista;
    /* o mesmo dia de novo (a troca entre as abas Funções e Militares, a volta da aba Guarnições, a célula da grade com o
       painel aberto): só a lista se refaz, com o dia que já está na tela; o rascunho e o desfazer ficam. Com a prévia para
       refazer (ou uma sub-tela aberta), o caminho de sempre */
    if (corpo && ctx && ctx.corpo === corpo && ctx.unidadeId === unidadeId && ctx.iso === iso && !ctx.comparar && !opcoes.comparar
        && ctx.admin === !!opcoes.admin && ctx.consulta === !!opcoes.consulta && base && ctx.dados) {
      if (opcoes.adicionar) ctx.adicionar = opcoes.adicionar;
      mostrarMilitares(militares);
      return;
    }
    acenderLista();
    ctx = { corpo: corpo, rodape: rodape, unidadeId: unidadeId, iso: iso, admin: !!opcoes.admin, antigo: !!opcoes.antigo,
      comparar: !!opcoes.comparar, consulta: !!opcoes.consulta, militares: militares,
      dados: null, chaveDados: null, emSub: false, comHistorico: false, salvando: false,
      sugestao: null, atalho: null, abrirMenuDe: opcoes.abrirMenuDe || null, fazerAcao: opcoes.fazerAcao || null,
      adicionar: opcoes.adicionar || null,
      semLista: !!opcoes.semLista, aoMostrar: opcoes.aoMostrar || null };
    /* voltou de outra aba ao mesmo dia: o rascunho continua; outro dia: o de agora vai para a gaveta e o novo começa do
       que estava guardado nela ou do dia gravado (quem só lê, sempre do gravado) */
    var mesmo = !!(base && rasc && dono === unidadeId + '|' + iso && haMudanca());
    if (!(mesmo && ctx.admin && !ctx.comparar)) {
      guardarAgora();
      rasc = null; base = null; pilhaDesfazer = []; pilhaRefazer = []; dono = ''; vista = null;
      if (ctx.admin && !ctx.comparar) trazerGuardado(unidadeId + '|' + iso);
    }
    vivo = null;
    if (rodape) { rodape.textContent = ''; rodape.classList.add('oculto'); }
    desenhar();
  }

  /* outra aba abriu (ou o painel fechou): o Dia para de desenhar; o rascunho fica até o Salvar ou o descarte (o lápis e
     a sub-tela abertos guardam o que já foi respondido) */
  function reset() {
    if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns();
    fecharLinha('guardar');
    terminarVivo();
    if (RosterWork.escalasPainelTroca) RosterWork.escalasPainelTroca.encerrar();
    acenderLista();
    ctx = null;
    pedido++;
  }

  /* ---------- o Salvar do rodapé (escalas-painel-salvar.js) ---------- */

  /* quantas mudanças o rascunho do dia tem (os passos, com a da sub-tela ou do lápis aberto; 0 = nada a salvar) */
  function pendentes() { return haMudanca() ? Math.max(1, pilhaDesfazer.length + (vivo && vivo.mudou ? 1 : 0)) : 0; }
  /* a sub-tela ou o lápis com pergunta pela metade ou conflito: o Salvar do rodapé fica desligado */
  function travado() { return !!(vivo && vivo.travado); }
  /* gravar este rascunho muda quem está de serviço no dia, e o banco refaz a distribuição? (pontual, folga, remanejamento, as unidades do dia,
     mudança de dia, a caixa Automático, o Soltar fixados e o Calcular automático; trocar quem está numa função e escrever
     uma observação, não) */
  function refazDistribuicao() {
    if (!rasc || !base) return false;
    return mexeNoAutomatico() || difPontuais() > 0 || difOnde() > 0 || rasc.folgas.length > 0 || rasc.folgas_cancelar.length > 0
      || rasc.folgas_horario.length > 0 || rasc.remanejar.length > 0 || rasc.devolver.length > 0 || rasc.unidades.length > 0
      || comMudancaDeDia() || rasc.postos.length > 0;
  }
  /* gravar este rascunho muda a escala do dia, e o banco refaz os dias seguintes? (o rodízio conta o que cada um fez no
     dia: as funções, além de tudo o que refaz a distribuição; escrever uma observação, não) */
  function refazDiasSeguintes() {
    if (!rasc || !base) return false;
    return !mesmosAjustes(base.ajustes, rasc.ajustes) || refazDistribuicao();
  }
  /* o rascunho do Dia para a prévia das telas: o da gravação e as funções abertas (só na prévia) */
  function previaDia() {
    var abertas = rasc.abertas;
    if (soPostos()) {
      var s = { postos: copiar(rasc.postos) };
      if (abertas.length) s.abertas = copiar(abertas);
      return s;
    }
    var r = copiar(paraSalvar());
    if (abertas.length) r.abertas = copiar(abertas);
    /* o motivo do remanejamento e as observações não mudam a escala: ficam fora (escrever não refaz a prévia, e a nota
       nova não volta na leitura dela: a lista a põe do rascunho, caixaObservacoes) */
    if (r.remanejar) r.remanejar.forEach(function (x) { delete x.motivo; });
    delete r.observacoes;
    return r;
  }
  /* o que vai ao banco: o rascunho e o dia como a tela leu ("antes": se mudou depois, nada é gravado) */
  function paraGravar() {
    if (soPostos()) return { postos: copiar(rasc.postos) };
    var r = copiar(paraSalvar());
    r.antes = antesDoDia();
    return r;
  }
  /* o dia como a tela leu (o banco confere se mudou e, no Salvar de vários dias, junta a camada manual sobre ele) */
  function antesDoDia() { return { ajustes: base.ajustes, pontuais: base.pontuais, dia_automatico: base.dados.dia_automatico !== false }; }
  /* gravou: o dia gravado vira a base, e o rascunho e o desfazer recomeçam (o que foi gravado está no resumo) */
  function aposGravar(r) {
    fecharLinha('largar');
    vivo = null;
    pilhaDesfazer = []; pilhaRefazer = [];
    acenderLista();
    if (!ctx || !ctx.admin || ctx.comparar || !r || !r.dia) { base = null; rasc = null; dono = ''; vista = null; return; }
    aceitar(r.dia);
    ctx.sugestao = null;
    ctx.atalho = null;
    ctx.comHistorico = false;   // o fim do corpo relê o histórico, já com o que foi salvo
    ctx.emSub = false;
    ctx.carregando = false;
    if (ctx.semLista) { avisarCelula(r.dia); return; }
    /* gravou de dentro de uma sub-tela: ela sai, e a lista mostra o dia gravado */
    if (ctx.rodape) { ctx.rodape.textContent = ''; ctx.rodape.classList.add('oculto'); }
    montarSubcabecalho();
    /* o dia gravado mudou: o Lançar no SYSBM lê de novo (escalas-sysbm.js) */
    if (RosterWork.escalasSysbm) RosterWork.escalasSysbm.preparar(ctx.unidadeId, ctx.iso);
    renderLista(r.dia);
    avisarCelula(r.dia);   // a caixa da célula aberta no mesmo dia, sobre a lista do painel (sub.ouvir)
  }
  /* o Cancelar do rodapé, outro dia ou o dia mudou no banco: o rascunho sai; com o Dia aberto, ele lê o dia de novo */
  function descartar() {
    fecharLinha('largar');
    vivo = null;
    pilhaDesfazer = []; pilhaRefazer = [];
    base = null; rasc = null; dono = ''; vista = null;
    if (ctx && ctx.admin && !ctx.comparar) recarregar();
    avisarRascunho();
  }

  window.RosterWork.escalasPainelEditar = {
    montar: montar,
    reset: reset,
    /* o Salvar do rodapé do painel (escalas-painel-salvar.js), com o Desfazer e o Refazer das Funções */
    pendentes: pendentes,
    travado: travado,
    podeDesfazer: podeDesfazer,
    podeRefazer: podeRefazer,
    desfazer: desfazerPasso,
    refazer: refazerPasso,
    refazDistribuicao: refazDistribuicao,
    refazDiasSeguintes: refazDiasSeguintes,
    outrosDias: outrosDias,
    previaDia: previaDia,
    paraGravar: paraGravar,
    aposGravar: aposGravar,
    descartar: descartar,
    antesDoDia: antesDoDia,
    /* o rascunho só muda as viaturas (o Dia vai sem o "antes") */
    soPostos: soPostos,
    /* a linha do Automático (escalas-painel-automatico.js) */
    automatico: { situacao: situacaoDoAutomatico, trocar: trocarAutomatico, calcular: calcularAutomatico, soltar: soltarFixados },
    /* uma lista aberta numa sub-tela (o Desfazer do rodapé espera ela fechar) */
    emSub: function () { return !!ctx && !!ctx.emSub; },
    /* fn (paraGravar, previaDia, outrosDias, antesDoDia...) com o rascunho de um item da gaveta: o de agora ou um guardado */
    noDia: function (item, fn) { return item.vivo ? fn() : comEstado(item.estado, fn); },
    /* para a gaveta dos dias (escalas-rascunho-dias.js) */
    gaveta: {
      vivo: function () { return base && rasc && dono ? { chave: dono, unidadeId: donoUnidade(), iso: donoIso(), vivo: true } : null; },
      contar: function (item) { return item.vivo ? pendentes() : comEstado(item.estado, pendentes); },
      pode: function (item, desfazer) {
        if (!item.vivo) return (desfazer ? item.estado.pilhaDesfazer : item.estado.pilhaRefazer).length > 0;
        if (ctx && ctx.admin && !ctx.comparar) return desfazer ? podeDesfazer() : podeRefazer();
        return (desfazer ? pilhaDesfazer : pilhaRefazer).length > 0;
      },
      andar: function (item, desfazer) {
        if (!item.vivo) return andarEm(item.estado, desfazer);
        if (ctx && ctx.admin && !ctx.comparar) {
          if (desfazer) desfazerPasso(); else refazerPasso();
          return true;
        }
        var andou = andarAgora(desfazer);   // sem a lista na tela (outra aba aberta)
        avisarRascunho();
        return andou;
      },
      limparRefazer: function (item) { item.estado.pilhaRefazer = []; },
      soltar: function () {},
      /* a lista das alterações do rodapé largo (escalas-rodape-alteracoes.js): { frases (frasesDoDia; null sem a prévia
         do rascunho de agora), aberto (o dia está aberto no painel ou na célula) } */
      frases: function (item) {
        var aberto = !!(item.vivo && ctx && ctx.admin && !ctx.comparar && dono === ctx.unidadeId + '|' + ctx.iso);
        return { frases: item.vivo ? frasesDoDia() : comEstado(item.estado, frasesDoDia), aberto: aberto };
      }
    },
    /* para a edição da linha (escalas-painel-linha.js: ao vivo, como as sub-telas), o Remover do dia (mudar põe a
       mudança no rascunho como um passo só) e as sub-telas (escalas-painel-adicionar.js, -remover.js, -remanejar.js,
       -unidades.js, -mudar-dia.js e -militar.js: aoVivo a cada resposta) */
    sub: {
      /* dá para mexer no dia agora (fora da gravação; enquanto a lista refaz, ela não responde) */
      livre: function () { return !!ctx && !!rasc && ctx.admin && !ctx.comparar && !ctx.salvando; },
      /* o dia da célula (sem a lista) está aberto: { unidadeId, iso } ou null; carregando: a leitura ou a prévia ainda vem */
      celula: function () { return ctx && ctx.semLista ? { unidadeId: ctx.unidadeId, iso: ctx.iso } : null; },
      /* o dia aberto para editar, na célula ou na lista do painel: { unidadeId, iso, lista } ou null (quem só lê, o "Como
         fica" das decisões) */
      diaAberto: function () {
        return ctx && ctx.admin && !ctx.comparar && !ctx.consulta ? { unidadeId: ctx.unidadeId, iso: ctx.iso, lista: !ctx.semLista } : null;
      },
      /* a caixa da célula aberta no dia do painel recebe cada leitura dele (o dado ou null) */
      ouvir: function (fn) { if (ctx && !ctx.semLista) ctx.aoMostrar = fn; },
      /* a caixa da célula vai abrir no dia do painel: o lápis ou a sub-tela aberta nele fecha guardando o que foi respondido */
      fecharAbertos: function () {
        if (!ctx || ctx.semLista) return;
        if (ctx.emSub || vivo || (RosterWork.escalasPainelLinha && RosterWork.escalasPainelLinha.aberta())) desenhar();
      },
      carregando: function () { return !!ctx && !!ctx.carregando; },
      /* o Tentar de novo da caixa da célula: o dia (ou a prévia) é pedido de novo; a leitura ainda em curso é a mesma */
      lerDeNovo: function () { if (ctx) desenhar(); },
      trechosComOutros: trechosComOutros,
      automatico: automatico,
      /* o lugar aberto da função no posto sai do rascunho (quem entrou nele pela mudança de dia, no Quem cobre) */
      tirarAberta: function (posto, nomeFuncao) {
        tirarAberta({ viatura_id: vidPosto(posto), instalacao_id: iidPosto(posto), nome_funcao: nomeFuncao });
      },
      /* o menu do dia na caixa do pelotão da grade (o mesmo molde do Editar): só a lista, com os itens que valem */
      menuDoDia: function (soEstagiarios) {
        var dd = ctx ? RosterWork.tpl('tpl-escala-edicao-acoes') : null;
        if (!dd) return null;
        var lista = dd.querySelector('.escala-edicao-menu-itens');
        prepararMenuDoDia(lista, 'celula', soEstagiarios);
        return lista;
      },
      /* o Registrar troca de serviço do menu do nome: o formulário da troca, já com ele e com o dia; sem cpf (o pelotão), com
         o dia escolhido e a unidade do dia */
      registrarTroca: function (cpf) {
        if (!cpf) { abrirTroca(true, null, true); return; }
        var mil = militarDoDia(cpf);
        abrirTroca(true, mil ? { cpf: cpf, grad: mil.grad, nome: mil.nome, unidade: mil.unidade || '', unidadeId: ctx.unidadeId } : null);
      },
      mudar: mudar,
      comecarVivo: comecarVivo,
      aoVivo: aoVivo,
      terminarVivo: terminarVivo,
      largarVivo: function () { vivo = null; },
      /* a mudança ao vivo mudou o Dia (comGuarnicoes: ou as guarnições, o Adicionar à guarnição)? */
      vivoMudou: function (comGuarnicoes) {
        var C = RosterWork.escalasPainelCiclo;
        return !!vivo && (vivo.mudou || (!!comGuarnicoes && !!C && C.mudouDesde(vivo.ciclo)));
      },
      /* a pergunta ao lado fechou (escalas-painel-ao-lado.js): a prévia que esperou entra na lista */
      perguntaFechou: perguntaFechou,
      redesenhar: desenhar,
      deixarFuncao: deixarFuncao,
      cortarAjustes: cortarAjustes,
      sugerir: sugerir,
      recarregar: recarregar,
      dados: function () { return ctx && ctx.dados; },
      /* a lista mostra o rascunho de agora (a resposta de outro item do mesmo menu ainda não entrou nela) */
      emDia: function () {
        var S = RosterWork.escalasPainelSalvar;
        return !!ctx && !!S && !!S.marcaGeral && ctx.marcaGeral === S.marcaGeral();
      },
      iso: function () { return ctx && ctx.iso; },
      unidadeId: function () { return ctx && ctx.unidadeId; },
      rascunho: function () { return rasc; },
      /* a leitura gravada do dia (sem o rascunho) e o Para sempre da viatura (escalas-painel-viatura.js) */
      gravado: function () { return base && base.dados; },
      naDistribuicao: abrirNaDistribuicao,
      abrir: abrirSub,
      rodapeProprio: rodapeProprio,
      concluir: concluirSub,
      aplicarColocacao: aplicarColocacao,
      aplicarMilitar: aplicarMilitar,
      darFolga: darFolga,
      cancelarFolga: cancelarFolga,
      mudarHorarioFolga: mudarHorarioFolga,
      horarioFolgaNoRascunho: horarioFolgaNoRascunho,
      /* as folgas do dia gravado (sem o rascunho): o Mudar o horário da folga compara com elas */
      folgasGravadas: function () { return ((base && base.dados) || {}).folgas || []; },
      remanejar: remanejar,
      mudarUnidades: mudarUnidades,
      devolverRemanejado: devolverRemanejado,
      largarRemanejado: largarRemanejado,
      mudarDia: mudarDia,
      mudancaNoRascunho: mudancaNoRascunho,
      largarMudancaDia: largarMudancaDia,
      desfazerMudanca: desfazerMudanca,
      tirarMudanca: tirarMudanca,
      remarcarMudanca: remarcarMudanca,
      mudarEstagio: mudarEstagio,
      postoFeminino: postoFeminino,
      tirarPontual: tirarPontual,
      pontualSalvo: pontualSalvo,
      pontualGravado: pontualGravado,
      funcoesDoMilitar: funcoesDoMilitar,
      militarDoDia: militarDoDia,
      acharFuncao: acharFuncao,
      acharPosto: acharPosto,
      papeis: papeis,
      funcaoNoPosto: funcaoNoPosto,
      noLocal: noLocal,
      verMilitar: verMilitar,
      /* o Pela Extrajornada do Pôr um militar aqui e do Editar os militares: o Extrajornada do Editar */
      adicionarExtra: adicionarExtra,
      podeAdicionarExtra: podeAdicionarExtra,
      /* as peças da lista, para a lista Militares do dia e a caixa Saiu da guarnição (escalas-painel-militares.js) e o bloco
         Sobreaviso (abrirGrupoDe: o grupo fechado abre para o bloco pedido pela célula); os títulos da Extrajornada e dos
         Estagiários, os mesmos nas duas listas */
      lista: { linhaMilitar: linhaMilitar, novoGrupo: novoGrupo, novaLinha: novaLinha, menuNaLinha: menuNaLinha, itemAoLado: itemAoLado, editavel: function () { return !!ctx && editavel(); },
        abrirGrupoDe: abrirGrupoDe, menuDaExtra: menuDaExtra, menuDosEstagiarios: menuDosEstagiarios },
      horas: { emMin: emMin, faixa: faixa, hhmm: hhmm, periodo: periodo, curta: curta, cruza: cruza, menos: menos,
        uniao: uniao, regua: regua, opcoesHoras: opcoesHoras, horasTexto: horasTexto, textoPeriodos: textoPeriodos }
    }
  };
})();
