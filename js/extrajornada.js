/* ============================================================
   EXTRAJORNADA — a página, em etapas
   Abas Minha extra · Extras do mês · Organizar o mês (só do
   administrador da companhia; extrajornada-organizar.js desenha as
   Extras do mês e os passos). A Minha extra
   mostra o pedido do mês (extrajornada_minha), com o botão que abre o
   painel do pedido (extrajornada-pedido.js) no passo Pedido e, no passo
   Os seus dias, o calendário do mês com as extras dele. A barra: o
   mês, os passos Pedidos · Cotas · Distribuição · Ajustes · Relatórios
   (só no Organizar o mês), o seletor Agenda | Calendário (nas Extras
   do mês, na Distribuição e nos Ajustes; com o seletor de unidade na
   Agenda do celular), as ações do passo aberto e a Legenda (o
   molde que o passo pedir, RosterWork.extrajornada.legenda).
   Abre no mês de hoje (ou no que o aviso pedir); a seta do mês anda
   de janeiro de 2026 até o mês do pedido que já abriu mais à frente.
   Os meses antes de outubro de 2026 (antes da escala no sistema) são
   só para ver quanto cada um pediu e recebeu: a Minha extra só com
   isso, as Extras do mês sem calendário e, no Organizar o mês, os
   Pedidos e as Cotas, sem as ações; a Distribuição, os Ajustes e os
   Relatórios mostram só o aviso.
   No treino da Extrajornada, abre no mês de treino, com as setas
   paradas (geral-treino-extra.js).
   Não cria HTML (clona moldes) nem escreve estilo (só classList).
   Registra RosterWork.paginas.extrajornada.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};
  RW.paginas = RW.paginas || {};

  /* as setas do mês: de janeiro de 2026 (o primeiro mês com os pedidos e as cotas guardados) até o mês do pedido que já
     abriu mais à frente (o ultimo_mes do extrajornada_minha; antes de ele chegar, o mês que vem) */
  var PRIMEIRO = new Date(2026, 0, 1);
  var ultimo = null;

  var el = {};
  var comp = null;      // o mês do pedido (Date, dia 1)
  var estado = null;    // a resposta do extrajornada_minha
  var pedido = 0;       // latest-wins
  var espera = null;   // a leitura da área à vista (geral-etapas.js)
  var aba = 'minha';    // a aba aberta (data-aba)
  var conteudoPagina = null;
  var desenhado = null; // o mês desenhado na Minha extra (AAAA-MM-01)
  var passoVisivel = null;   // o passo da área à vista (Organizar o mês)
  var treinoNotaFechada = false;   // a nota do mês de treino fechada no X: fica fechada até a página ser recarregada
  var diaPedido = null;   // o Abrir na Extrajornada da célula da Escala: { comp, k, uid } (os Ajustes, com o painel do dia)
  /* a leitura de cada área: 'lendo', 'ok' ou 'falha' (com a frase). A Minha extra espera a dela (extrajornada_minha); as
     Extras do mês e o Organizar o mês, a do mês (extrajornada_mes, RosterWork.extrajornadaOrg) */
  var leituras = null;

  function msg() { return RW.mensagens.extrajornada; }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-01'; }
  function nomeMes(d) { return d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).replace(' de ', ' '); }
  function br(s) { return s ? s.slice(8, 10) + '/' + s.slice(5, 7) : ''; }

  /* ---------- Minha extra ---------- */
  /* relê o mês: a Minha extra e, junto, os passos e os números das abas (RosterWork.extrajornadaOrg). Como na Escala, o
     nome do mês muda na hora e só a área da aba aberta espera o mês novo, com a forma (as setas, as abas e os passos
     continuam usáveis; só o último mês pedido aparece). A releitura do mesmo mês deixa a tela à vista */
  /* no mês de treino, as setas do mês ficam paradas nele, e a nota no alto diz que é treino (até o X fechá-la) */
  function noTreino() { return !!(RW.treinoExtra && RW.treinoExtra.mes()); }
  function carregar() {
    var meu = ++pedido, mes = iso(comp);
    el.mes.textContent = nomeMes(comp);
    el.anterior.disabled = noTreino() || comp <= PRIMEIRO;
    el.proximo.disabled = noTreino() || comp >= ultimo;
    el.treinoNota.classList.toggle('oculto', !noTreino() || treinoNotaFechada);
    if (desenhado !== mes || leituras.minha.situacao === 'falha') leitura('minha', 'lendo');
    RW.extrajornadaOrg.recarregar();
    /* a falha fica no lugar da área (a frase), com a mensagem técnica no console */
    function falhou(texto, tecnico) {
      if (meu !== pedido || !el.titulo.isConnected) return;
      if (tecnico) console.error('[Extrajornada] extrajornada_minha falhou: ' + tecnico);
      leitura('minha', 'falha', texto || RW.mensagens.extrajornada.org.falhaMes);
    }
    RW.extrajornadaUtil.chamar('extrajornada_minha', { p_competencia: mes }).then(function (r) {
      if (meu !== pedido || !el.titulo.isConnected) return;
      if (!r || !r.ok) { falhou(r && r.error); return; }
      estado = r;
      desenhado = mes;
      if (r.ultimo_mes) {
        ultimo = new Date(+r.ultimo_mes.slice(0, 4), +r.ultimo_mes.slice(5, 7) - 1, 1);
        el.proximo.disabled = noTreino() || comp >= ultimo;
      }
      leitura('minha', 'ok');
      desenhar();
    }, function (e) { falhou(null, (e && e.message) || 'sem conexão'); });
  }

  /* a leitura de uma área mudou (RosterWork.extrajornada.leitura): a área à vista é refeita. A forma que apareceu nela
     fica o mínimo na tela (geral-etapas.js): a área pronta espera por ela e depois é refeita pelo estado de agora */
  function leitura(nome, situacao, texto) {
    leituras[nome] = { situacao: situacao, texto: texto || '' };
    if (!conteudoPagina || !conteudoPagina.isConnected) return;
    var esta = espera, daVista = nome === (aba === 'minha' ? 'minha' : 'mes');
    if (situacao === 'lendo' || !esta || !daVista) { mostrarArea(passoVisivel); return; }
    esta.segurar().then(function () {
      if (conteudoPagina.isConnected) mostrarArea(passoVisivel);
    });
  }

  function desenhar() {
    var r = estado, p = r.prazo, ped = r.pedido;
    var mes = nomeMes(comp);
    el.titulo.textContent = mes.charAt(0).toUpperCase() + mes.slice(1);
    /* o mês antes da escala no sistema: só quantas cotas pediu e quantas recebeu (sem o prazo, o botão do pedido e os
       dias); sem pedido no mês, só que não pediu */
    var antes = !!r.antes_da_escala, pediu = antes && !!(ped && ped.voluntario);
    /* com o passo dos dias, a caixa larga (o Pedido e a Repartição numa coluna, o calendário ao lado); antes, a leitura */
    el.leituraMinha.classList.toggle('extrajornada-leitura--calendario', !antes);
    el.prazo.classList.toggle('oculto', antes);
    el.cotasTexto.closest('.extrajornada-passo').classList.toggle('oculto', antes && !pediu);
    el.diasTexto.closest('.extrajornada-passo').classList.toggle('oculto', antes);
    if (antes) {
      el.pedidoTexto.textContent = pediu ? msg().pediuCotas(ped.cotas) : msg().naoPediu;
      el.cotasTexto.textContent = pediu ? msg().concedidas(ped.concedidas || 0) : '';
      el.pedir.classList.add('oculto');
      el.fechado.classList.add('oculto');
      return;
    }
    el.prazo.textContent = p.estado === 'aberto' ? msg().prazoAberto(p.faltam_dias) : p.estado === 'antes' ? msg().prazoAntes(br(p.abre)) : msg().prazoFechado(br(p.fecha));
    el.prazo.classList.toggle('selo--alerta', p.estado === 'aberto');
    if (ped) el.pedidoTexto.textContent = ped.voluntario ? msg().pediu(ped) : ped.pelo_sistema ? msg().naoQuerSistema : msg().naoQuer(ped.enviado_em);
    else if (p.estado === 'aberto' && r.sem_dia_livre) el.pedidoTexto.textContent = msg().semDiaLivre(comp.toLocaleDateString('pt-BR', { month: 'long' }));   // sem nenhum dia livre no mês
    else el.pedidoTexto.textContent = p.estado === 'aberto' ? msg().semPedido(br(p.fecha)) : p.estado === 'antes' ? msg().naoAbriu(br(p.abre)) : msg().naoPediu;
    /* a extra é só para praças: o oficial vê o aviso no lugar do pedido */
    if (r.militar && r.militar.praca === false) el.pedidoTexto.textContent = msg().soPraca;
    botaoPedido();
    el.cotasTexto.textContent = ped && ped.concedidas != null ? msg().concedidas(ped.concedidas) : msg().cotasDepois(br(p.fecha));
    /* o texto do passo 3 só sem dias ou antes do lançamento; os dias ficam no calendário */
    var extras = r.extras || [];
    el.diasTexto.textContent = !extras.length ? msg().semDias : r.lancado ? '' : msg().aindaNaoLancado;
    el.diasTexto.classList.toggle('oculto', !el.diasTexto.textContent);
    desenharCalendario(extras);
  }

  /* Os seus dias: o mês inteiro, só para ver. O dia de extra com a moldura, o horário e o pelotão embaixo do número (duas
     extras no mesmo dia, um horário embaixo do outro); os outros, só o número, apagado; hoje no círculo */
  function desenharCalendario(extras) {
    var hoje = RW.data.paraIsoDeData(new Date());
    RW.miniCalendario.renderizar(el.diasCalendario, { dataRef: comp, molde: 'tpl-extrajornada-minha-dia', aoDia: function (dia, diaIso) {
      if (diaIso === hoje) dia.classList.add('mini-calendario-dia--hoje');
      var doDia = extras.filter(function (x) { return x.data === diaIso; });
      if (!doDia.length) { dia.classList.add('mini-calendario-dia--inativo'); return; }
      dia.classList.add('extrajornada-minha-dia');
      dia.querySelector('.mini-calendario-texto').textContent = doDia.map(function (x) { return RW.extrajornadaUtil.horas(x.blocos, x.inicio); }).join('\n');
      dia.querySelector('.mini-calendario-conta').textContent = doDia.map(function (x) { return x.unidade; })
        .filter(function (u, i, lista) { return lista.indexOf(u) === i; }).join(', ');
    } });
  }

  /* o botão do pedido (a ação do militar), no passo Pedido: aparece com o pedido aberto ou já feito, e só para praças.
     Aberto, Fazer ou Mudar o pedido (escuro); sem nenhum dia livre no mês, Ver o calendário (branco: não há pedido a
     fazer); fechado, Ver o pedido (branco) com a data em que fechou ao lado */
  function botaoPedido() {
    var r = estado, p = r.prazo, aberto = p.estado === 'aberto', fechado = !aberto && p.estado !== 'antes';
    var semDia = aberto && !!r.sem_dia_livre;
    var pode = !(r.militar && r.militar.praca === false) && (aberto || !!r.pedido);
    el.pedir.classList.toggle('oculto', !pode);
    el.pedir.classList.toggle('botao--primario', aberto && !semDia);
    el.pedir.textContent = semDia ? msg().verCalendario : aberto ? (r.pedido ? msg().mudar : msg().fazer) : msg().ver;
    el.fechado.textContent = fechado ? msg().fechadoEm(br(p.fecha)) : '';
    el.fechado.classList.toggle('oculto', !pode || !fechado);
  }

  /* ---------- as abas e os passos da barra ---------- */
  /* marca a aba escolhida e desmarca as outras, nos dois grupos (o traço único vai para ela) */
  function marcarAba(nome) {
    Array.prototype.forEach.call(el.abas.querySelectorAll('.aba'), function (a) {
      var ativa = a.getAttribute('data-aba') === nome;
      a.classList.toggle('aba--ativa', ativa);
      a.setAttribute('aria-selected', ativa ? 'true' : 'false');
    });
  }

  /* o passo n está na lista do atributo ("3 4" = nos passos 3 e 4) */
  function doPasso(e, atributo, n) { return (e.getAttribute(atributo) || '').split(' ').indexOf(String(n)) >= 0; }

  /* o mês à vista é de antes da escala no sistema (o extrajornada_mes diz): só para ver os Pedidos e as Cotas */
  function antesDaEscala() {
    var d = RW.extrajornadaOrg.dados();
    return !!(d && d.antes_da_escala && d.competencia === iso(comp));
  }

  /* a área à vista: a da aba (Minha extra, Calendário) ou a do passo (Organizar o mês; a Distribuição e os Ajustes
     são a mesma área). Enquanto a leitura dela não chega, a forma no lugar; se falhou, a frase (os moldes da Escala).
     No mês antes da escala no sistema, a Distribuição, os Ajustes e os Relatórios dão lugar ao aviso.
     As ações da barra ficam desligadas enquanto o mês não chega, para nada agir sobre o mês antigo */
  function mostrarArea(n) {
    passoVisivel = n;
    var l = leituras[aba === 'minha' ? 'minha' : 'mes'], pronta = l.situacao === 'ok';
    var antes = aba === 'organizar' && n >= 3 && antesDaEscala();
    Array.prototype.forEach.call(conteudoPagina.querySelectorAll('.pagina-corpo [data-aba-painel]'), function (s) {
      var ve = antes ? s.getAttribute('data-aba-painel') === 'antes'
        : aba === 'organizar' ? doPasso(s, 'data-passo-painel', n) : s.getAttribute('data-aba-painel') === aba;
      s.classList.toggle('oculto', !ve || !pronta);
    });
    el.estado.classList.toggle('oculto', pronta);
    if (espera) espera.parar();
    espera = null;
    el.estado.textContent = '';
    if (l.situacao === 'lendo') {
      /* passando de 0,5 s, a forma e, de 1,5 s, as etapas (geral-etapas.js) */
      espera = RW.etapas.area(el.estado, { forma: 'tpl-esqueleto-cartoes', etapas: 'extraAbrir', valores: { mes: nomeMes(comp) } });
    } else if (!pronta) {
      /* a falha: o aviso com o Tentar de novo (geral-falha.js), que lê o mês de novo */
      var no = RW.tpl('tpl-escala-estado'), aviso = RW.falha.bloco(l.texto, carregar);
      if (no && aviso) { no.appendChild(aviso); el.estado.appendChild(no); }
    }
    if (RW.extrajornadaAcoes) RW.extrajornadaAcoes.mesPronto(leituras.mes.situacao === 'ok');
  }

  /* o Organizar o mês abre o passo escolhido antes ou, na primeira vez, o da vez (quem escolhe é o extrajornadaOrg,
     que chama RosterWork.extrajornada.passo) */
  function aoTrocarAba(botao) {
    aba = botao.getAttribute('data-aba');
    marcarAba(aba);
    el.passos.classList.toggle('oculto', aba !== 'organizar');
    barraDoPasso(null);
    if (aba === 'organizar') { mostrarArea(null); RW.extrajornadaOrg.mostrar(null); return; }
    mostrarArea();
    if (aba === 'minha') RW.extrajornadaOrg.sair();
    else RW.extrajornadaOrg.mostrar('calendario');
  }

  /* o passo aberto: o botão dele marcado na barra, o que é só dele na barra e a área dele */
  function mostrarPasso(n) {
    Array.prototype.forEach.call(el.passos.querySelectorAll('[data-passo]'), function (b) {
      b.classList.toggle('aba--ativa', +b.getAttribute('data-passo') === n);
    });
    barraDoPasso(n);
    mostrarArea(n);
  }

  /* o Imprimir da aba aberta (extrajornada-imprimir-tela.js): em todas, menos nos Relatórios (os botões deles imprimem) e
     nos Ajustes antes de encerrar a distribuição (a tela só tem o aviso); no mês antes da escala no sistema, só na Minha extra */
  function comImprimir(n, comModos) {
    var d = RW.extrajornadaOrg && RW.extrajornadaOrg.dados();
    return aba === 'minha' || (n === 4 ? RW.extrajornadaUtil.encerrada(d) : comModos || n === 1 || n === 2);
  }

  /* na barra, o que é só de alguns passos (data-passo-barra) aparece só neles, e as ações (data-passo-acao) são as do
     passo aberto, conforme o momento do mês (extrajornada-acoes.js); fora do Organizar o mês, nenhum. O Exibir da Distribuição e dos Ajustes (a Escala
     completa) mostra e esconde pelo extrajornada-filtros.js. O seletor Agenda | Calendário fica nas Extras do mês, na
     Distribuição e nos Ajustes; fora deles, o seletor de unidade do celular some. No mês antes da escala no sistema,
     nenhum (só para ver; as Extras do mês, sem calendário). O Imprimir: comImprimir */
  function barraDoPasso(n) {
    var antes = antesDaEscala();
    if (antes) n = null;
    var comModos = (aba === 'calendario' && !antes) || n === 3 || n === 4;
    el.modos.classList.toggle('oculto', !comModos);
    el.imprimir.classList.toggle('oculto', !comImprimir(n, comModos));
    mostrarDisposicao();
    if (!comModos && RW.seletorUnidade) RW.seletorUnidade.mostrar(null);
    Array.prototype.forEach.call(conteudoPagina.querySelectorAll('.pagina-subcabecalho [data-passo-barra]'), function (e) {
      e.classList.toggle('oculto', !doPasso(e, 'data-passo-barra', n));
    });
    if (RW.extrajornadaAcoes) RW.extrajornadaAcoes.passo(n);
    if (RW.extrajornadaFiltros) RW.extrajornadaFiltros.mostrar(n === 3 || n === 4);
  }

  /* ---------- Agenda | Calendário ---------- */
  function marcarModo(valor) {
    Array.prototype.forEach.call(el.modos.querySelectorAll('.aba'), function (a) {
      var ativa = a.getAttribute('data-modo') === valor;
      a.classList.toggle('aba--ativa', ativa);
      a.setAttribute('aria-selected', ativa ? 'true' : 'false');
    });
  }
  /* a escolha do seletor da barra: 'agenda' ou 'calendario' */
  function modo() {
    var a = el.modos && el.modos.querySelector('.aba--ativa');
    return (a && a.getAttribute('data-modo')) || 'agenda';
  }
  /* a Agenda do celular mostra uma unidade por tela, pelo seletor de unidade; o Calendário mostra todas no dia */
  function agendaNoCelular() { return !!(RW.celular && RW.celular()) && modo() === 'agenda'; }

  /* o traço antes das ferramentas (as unidades lado a lado, a Legenda e o Imprimir): aparece com uma delas à vista */
  function divisor() {
    el.legendaDivisor.classList.toggle('oculto', el.legenda.classList.contains('oculto') && el.imprimir.classList.contains('oculto')
      && (!el.disposicao || el.disposicao.classList.contains('oculto')) && (!el.tamanho || el.tamanho.classList.contains('oculto')));
  }

  /* o botão das unidades lado a lado ou uma embaixo da outra: com o Calendário à vista (Extras do mês, Distribuição e
     Ajustes), no computador (no celular, as unidades ficam sempre uma embaixo da outra; geral-visao-grade.js). O do
     tamanho, com o mesmo Calendário, também no celular (geral-calendario-tamanho.js) */
  function mostrarDisposicao() {
    var calendario = !!el.modos && !el.modos.classList.contains('oculto') && modo() === 'calendario';
    if (el.disposicao) el.disposicao.classList.toggle('oculto', !calendario || !!(RW.celular && RW.celular()));
    if (el.tamanho) el.tamanho.classList.toggle('oculto', !calendario);
    divisor();
  }

  /* a grade da área aberta redesenha (trocou a Agenda | Calendário ou as unidades lado a lado) */
  function redesenharGrade() {
    if (aba === 'calendario') RW.extrajornadaOrg.desenharAba();
    else if (aba === 'organizar') RW.extrajornadaMontar.redesenhar();
  }

  /* a Legenda: aparece com o conteúdo do molde (id) ou some (null) */
  function legenda(id) {
    if (!el.legenda) return;
    el.legenda.classList.toggle('oculto', !id);
    divisor();
    var alvo = el.legenda.querySelector('[data-legenda-conteudo]');
    if (!alvo) return;
    alvo.textContent = '';
    var t = id && document.getElementById(id);
    if (t) alvo.appendChild(t.content.cloneNode(true));
  }

  /* trocar de mês (dentro das setas): com os Pedidos ou a distribuição sem salvar, o aviso de sempre e o mês só muda no Descartar;
     o painel aberto é do mês antigo e fecha antes (com alteração não salva nele, a pergunta dele; geral-painel) */
  function trocarMes(n) {
    var alvo = new Date(comp.getFullYear(), comp.getMonth() + n, 1);
    if (alvo < PRIMEIRO || alvo > ultimo) return;
    function ir() { RW.painel.antesDeMudarTela(function () { comp = alvo; carregar(); }); }
    if (!RW.extrajornadaOrg.sujo()) { ir(); return; }
    RW.confirmar({ tipo: 'aviso', mensagem: RW.mensagens.edicao.sairSemSalvar, textoConfirmar: RW.mensagens.botoes.descartar,
      textoCancelar: RW.mensagens.botoes.continuarEditando, aoConfirmar: function () { RW.extrajornadaOrg.descartar(); ir(); } });
  }

  /* ---------- entrada ---------- */
  function iniciar(conteudo) {
    conteudoPagina = conteudo;
    aba = 'minha';
    el.abas = conteudo.querySelector('#extrajornada-abas');
    el.titulo = conteudo.querySelector('#extrajornada-titulo');
    el.prazo = conteudo.querySelector('#extrajornada-prazo');
    el.pedidoTexto = conteudo.querySelector('#extrajornada-pedido-texto');
    el.cotasTexto = conteudo.querySelector('#extrajornada-cotas-texto');
    el.pedir = conteudo.querySelector('#extrajornada-pedir');
    el.fechado = conteudo.querySelector('#extrajornada-fechado');
    el.passos = conteudo.querySelector('#extrajornada-passos');
    el.mes = conteudo.querySelector('#extrajornada-mes');
    el.anterior = conteudo.querySelector('#extrajornada-mes-anterior');
    el.proximo = conteudo.querySelector('#extrajornada-mes-proximo');
    el.treinoNota = conteudo.querySelector('#extrajornada-treino-nota');
    el.diasTexto = conteudo.querySelector('#extrajornada-dias-texto');
    el.diasCalendario = conteudo.querySelector('#extrajornada-dias-calendario');
    el.leituraMinha = conteudo.querySelector('#extrajornada-minha-leitura');
    el.legenda = RW.legenda.montar(conteudo.querySelector('#extrajornada-legenda'));
    el.legendaDivisor = conteudo.querySelector('#extrajornada-legenda-divisor');
    el.estado = conteudo.querySelector('#extrajornada-estado');
    conteudo.querySelector('#extrajornada-antes-texto').textContent = msg().org.antesDaEscala;
    el.modos = conteudo.querySelector('#extrajornada-modos');
    el.imprimir = conteudo.querySelector('#extrajornada-imprimir');
    el.disposicao = conteudo.querySelector('#extrajornada-disposicao');
    /* o tamanho dos calendários: o botão da barra e o Ctrl e a roda do mouse em cima do calendário (geral-calendario-tamanho.js) */
    el.tamanho = RW.calendarioTamanho ? RW.calendarioTamanho.montar(conteudo.querySelector('#extrajornada-tamanho')) : null;
    if (RW.calendarioTamanho) RW.calendarioTamanho.ligar(conteudo);
    /* abre no mês de hoje ou no mês que o aviso pediu (o do pedido, no aviso do prazo) */
    var hoje = new Date(), pedida = RW.referenciaPedida ? RW.referenciaPedida('extrajornada') : null;
    /* o Abrir na Extrajornada da célula da Escala pede o dia e o pelotão ("AAAA-MM-DD|unidade") */
    diaPedido = pedida && pedida.indexOf('|') > 0 ? { comp: pedida.slice(0, 8) + '01', k: pedida.slice(0, 10), uid: +pedida.split('|')[1] } : null;
    ultimo = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 1);
    comp = pedida ? new Date(+pedida.slice(0, 4), +pedida.slice(5, 7) - 1, 1) : new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    if (comp < PRIMEIRO) comp = new Date(PRIMEIRO);
    if (comp > ultimo) ultimo = new Date(comp);
    if (noTreino()) { comp = new Date(RW.treinoExtra.mes()); ultimo = new Date(comp); }
    desenhado = null;
    /* o Organizar o mês é do administrador da companhia (qualquer um dela, inclusive o de um pelotão): para os outros,
       o grupo dele sai (e o traço entre os grupos junto) */
    if (!RW.sessao.temPapel('pelotao')) {
      Array.prototype.forEach.call(el.abas.querySelectorAll('[data-so-admin]'), function (g) { g.remove(); });
    }
    passoVisivel = null;
    leituras = { minha: { situacao: 'ok', texto: '' }, mes: { situacao: 'ok', texto: '' } };

    /* sair dos Pedidos ou da Distribuição com mudanças não salvas (pelas abas ou pelos passos da barra): confirma o descarte antes de
       trocar. Captura: roda antes de o geral-abas trocar. */
    [el.abas, el.passos].forEach(function (grupo) {
      grupo.addEventListener('click', function (e) {
        var b = e.target.closest('.aba');
        if (!b || b.classList.contains('aba--ativa') || !RW.extrajornadaOrg.sujo()) return;
        e.preventDefault();
        e.stopPropagation();
        RW.confirmar({ tipo: 'aviso', mensagem: RW.mensagens.edicao.sairSemSalvar, textoConfirmar: RW.mensagens.botoes.descartar,
          textoCancelar: RW.mensagens.botoes.continuarEditando, aoConfirmar: function () { RW.extrajornadaOrg.descartar(); b.click(); } });
      }, true);
    });
    Array.prototype.forEach.call(el.abas.querySelectorAll('.abas'), function (trilho) { RW.abas.ligar(trilho, aoTrocarAba); });
    RW.abas.ligar(el.passos, function (b) { RW.extrajornadaOrg.mostrar(+b.getAttribute('data-passo')); });
    el.anterior.addEventListener('click', function () { trocarMes(-1); });
    el.proximo.addEventListener('click', function () { trocarMes(1); });
    /* o X da nota do mês de treino: ela some até a página ser recarregada */
    conteudo.querySelector('#extrajornada-treino-nota-fechar').addEventListener('click', function () {
      treinoNotaFechada = true;
      el.treinoNota.classList.add('oculto');
    });
    /* celular: o seletor de unidade da Agenda, na barra da página */
    if (RW.seletorUnidade) RW.seletorUnidade.iniciar(conteudo);
    /* Agenda | Calendário: abre na escolha do tipo de aparelho, a mesma da Escala, e a troca fica
       lembrada (geral-visao-grade); a área aberta redesenha no modo escolhido */
    marcarModo(RW.visaoGrade ? RW.visaoGrade.agendaOuCalendario() : 'agenda');
    RW.abas.ligar(el.modos, function (b) {
      if (RW.visaoGrade) RW.visaoGrade.gravar({ agendaOuCalendario: b.getAttribute('data-modo') });
      mostrarDisposicao();
      redesenharGrade();
    });
    /* as unidades lado a lado ou uma embaixo da outra: o clique troca, grava a escolha e redesenha o calendário */
    if (RW.visaoGrade) RW.visaoGrade.ligarDisposicao(el.disposicao, redesenharGrade);
    /* Imprimir: a aba aberta (a cópia da tela, a grade ou o relatório da aba) */
    el.imprimir.addEventListener('click', function () {
      var qual = aba === 'minha' ? 'minha' : aba === 'calendario' ? 'extras' : [null, 'pedidos', 'cotas', 'distribuicao', 'ajustes'][passoVisivel];
      if (qual) RW.extrajornadaImprimirTela.abrir(qual, { modo: modo(), minha: estado });
    });
    RW.extrajornadaOrg.montar(conteudo);
    el.pedir.addEventListener('click', function () {
      if (estado && RW.extrajornadaPedido) RW.extrajornadaPedido.abrir(estado, comp, carregar);
    });
    marcarAba('minha');
    /* a barra da aba que abre (a Minha extra, com o Imprimir) */
    barraDoPasso(null);
    carregar();
    return Promise.resolve();
  }

  RW.extrajornada = { comp: function () { return iso(comp); }, legenda: legenda, passo: mostrarPasso, recarregar: function () { carregar(); }, leitura: leitura,
    modo: modo,
    /* refaz a barra da aba aberta com o mês lido (as Extras do mês do mês antes da escala no sistema ficam sem calendário) */
    barra: function () { barraDoPasso(aba === 'organizar' ? passoVisivel : null); },
    /* o dia pedido pela Escala (o Organizar o mês abre nos Ajustes; os Ajustes abrem o painel dele); usar: lido, sai */
    diaPedido: function (usar) { var x = diaPedido; if (usar) diaPedido = null; return x; },
    /* as grades do mês: antes de desenhar a Agenda, as unidades dela (no celular, o seletor de unidade); depois de montar,
       uma unidade por tela no celular */
    grade: {
      unidades: function (lista) { if (RW.seletorUnidade) RW.seletorUnidade.mostrar(agendaNoCelular() ? lista : null); },
      aplicar: function (wrap) { if (RW.seletorUnidade && agendaNoCelular()) RW.seletorUnidade.aplicar(wrap); }
    } };
  RW.paginas.extrajornada = { iniciar: iniciar };
})();
