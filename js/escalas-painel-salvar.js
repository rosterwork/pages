/* ============================================================
   ESCALAS — o Salvar do painel do dia (as abas Funções, Estagiários,
   Ciclo e Extrajornada) e da célula da grade, com o painel fechado
   (escalas-celula-editar.js, no rascunho do Dia; o dia do rodapé é o
   dela). As mudanças de cada aba ficam no rascunho dela
   (as Funções e a Estagiários, um rascunho só, em
   escalas-painel-editar.js, o Ciclo em escalas-painel-ciclo.js, a
   Extrajornada no rascunho do mês, escalas-painel-extra.js, e o
   sobreaviso da companhia, no bloco dele da aba Funções,
   escalas-painel-sobreaviso.js); trocar de aba não perde nada, e
   trocar de dia também: o rascunho de cada dia fica guardado na gaveta
   (escalas-rascunho-dias.js). O rodapé largo da página
   (.escala-rodape-salvar) mostra "N alterações não
   salvas" (com mais de um dia, "em M dias"), no botão que abre a
   lista delas (escalas-rodape-alteracoes.js; desligado enquanto
   grava ou mostra as etapas, e aceso por um instante quando a conta
   cresce), o Desfazer e o Refazer
   (nas Funções, na Estagiários e na célula, os passos do Dia e do
   Sobreaviso de todos os dias e os dos afastamentos mexidos na grade
   numa ordem só; nas Guarnições e na
   Extrajornada, os delas; também o Ctrl+Z e o
   Ctrl+Y; o rodapé fica enquanto há o que refazer), o Cancelar (descarta
   todos os dias, com a confirmação) e o Salvar, que grava tudo de uma
   vez, tudo ou nada: um dia pelo escala_painel_salvar, vários pelo
   escala_painel_salvar_dias (o cartão das etapas, o período lido de
   novo e um resumo só, cada bloco com o dia dele). O dia que mudou no
   banco depois da leitura tira só o rascunho daquele dia, e o aviso
   diz qual foi. Só o Dia: as etapas no rodapé; o que não muda a
   escala (as observações) lê de novo só aquele dia na grade
   (escalas-dia-na-grade.js), e o que muda (o banco põe os dias
   seguintes na fila, porque o rodízio conta o que cada um fez no dia,
   sem refazer na hora) lê o período de novo. Com o Ciclo ou a
   Extrajornada, o cartão das etapas sobre a tela (geral-etapas.js), e
   o período é lido de novo, com a grade na tela; nessa leitura, o dia salvo (e o
   outro dia da mudança de dia, e o dia da extra mexida na célula) vem
   com o dado real, nunca com a cópia guardada velha, e sem a borda
   amarela, em todas as unidades dele na tela (os dias certos,
   escalas-dados.js e escalas-atualizando.js).
   Depois, o resumo com o que cada parte gravou. Os afastamentos mexidos
   na grade (a caixa da linha do afastado e o Adicionar do pelotão, no
   rascunho dos afastamentos, afastamentos-rascunho.js) também contam
   aqui: entram na prévia e no Salvar de vários dias, antes dos dias,
   com a confirmação da página Afastamentos quando o banco pede, e o
   período é lido de novo; com o problema de um deles, o motivo em
   vermelho no lugar da conta e o Salvar desligado. As trocas canceladas
   na caixa ao lado da linha e as alteradas no painel da troca
   (escalas-rascunho-trocas.js) também: entram na prévia, na conta, na
   lista, no Desfazer e no Salvar de vários dias, antes de tudo (o mesmo
   código da página Trocas), e o período é lido de novo; a que o banco
   recusa sai do rascunho. A Operação Verão mexida no quadro dela do
   painel do dia (op-verao-rascunho.js) também: entra na conta, na
   lista, no Desfazer e no Salvar de vários dias (o p_op_verao, pelo
   mesmo op_verao_salvar da página Op. Verão), sem a prévia (a grade
   mostra o grupo dela com o rascunho e a borda do dia); com dois
   postos no mesmo horário no Onde fica, o Salvar fica desligado.
   Com o painel da troca aberto (o Editar a troca,
   escalas-editar-troca.js), o Desfazer e o Refazer andam nos passos de
   todos, como com o painel fechado. Enquanto há mudança,
   as telas da Escala mostram o rascunho
   (a prévia, escala_previa, pela escalas-dados.js) e o dia mudado
   leva a borda tracejada (na mudança de dia, os dois dias, e a grade
   lê o período); quando o rascunho muda de verdade, as telas são
   avisadas meio segundo depois do último clique
   (rosterwork_escala_previa, com os dias que mudam); abrir, fechar ou
   trocar de dia ou de
   aba sem mudança não as faz ler de novo. As sub-telas e o lápis põem
   a mudança no rascunho enquanto se responde; com uma pergunta pela
   metade, um conflito ou alguém acima da cota da extra, o Salvar fica
   desligado. A página tem um
   rodapé só: o do painel (fora dele, na largura toda) só aparece no
   que grava na hora (o Remover › por troca), e enquanto aparece o da
   página some; as alterações manuais do dia ficam no fim do corpo do
   Dia.
   API: RosterWork.escalasPainelSalvar.rodape(rodape) limpa e
   esconde o rodapé do painel ao entrar numa aba;
   .atualizar() redesenha o rodapé da página; .contar() soma as
   mudanças de todos os dias e da Extrajornada; .partes() dá cada
   parte da conta ({ dias, extra, afastamentos, trocas, opVerao }); .pendente() diz se há
   mudança em algum dia; .descartar() tira o rascunho carregado em cada
   parte; .descartarTudo() tira também o dos dias guardados;
   .paraPrevia(ate) dá o rascunho para a prévia das
   telas, só o que mexe nos dias até ate (sem ele, até o dia aberto;
   null sem mudança); .marcado(unidade, dia) diz se o dia leva a
   borda; .tocaODia(dia) diz se uma mudança pendente toca o dia (a caixa
   da célula só espera a prévia nele); .mostrarRelendo(sim) diz no rodapé que a escala está sendo
   lida com o rascunho.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var salvando = false;
  var espera = null;   // o aviso às telas, meio segundo depois do último clique
  var mostrado = '';   // o rascunho que as telas mostram (marcaDaPrevia; vazio: o gravado)
  var linhaNoRodape = null;   // as etapas no lugar do texto do rodapé (o Salvar só do Dia, a prévia que lê o período)

  function msg() { return RW.mensagens.escala; }
  function E() { return RW.escalasPainelEditar; }
  function C() { return RW.escalasPainelCiclo; }
  function X() { return RW.escalasPainelExtra; }
  function S() { return RW.escalasPainelSobreaviso; }
  /* a gaveta dos dias (escalas-rascunho-dias.js): o rascunho de cada dia */
  function G() { return RW.escalasRascunhoDias || null; }
  /* os afastamentos mexidos na grade: o rascunho dos afastamentos, quando ele é o da Escala */
  function F() { var R = RW.afastamentosRascunho; return R && R.naEscala && R.naEscala() ? R : null; }
  /* as trocas canceladas na grade e as alteradas no painel da troca (escalas-rascunho-trocas.js) */
  function T() { return RW.escalasRascunhoTrocas || null; }
  /* a Operação Verão mexida no quadro dela do painel do dia (op-verao-rascunho.js, quando o rascunho dela é o da Escala) */
  function O() { var R = RW.opVeraoRascunho; return R && R.naEscala && R.naEscala() ? R : null; }
  /* o painel da troca aberto pelo Editar a troca (escalas-editar-troca.js) */
  function comPainelDaTroca() { return !!(RW.escalasEditarTroca && RW.escalasEditarTroca.aberto()); }
  /* o dia do rodapé: o do painel aberto ou, com ele fechado, o da célula da grade (escalas-celula-editar.js), o da que
     mexeu na extra (escalas-celula-extra.js), o da que mexeu num afastamento, o da que cancelou uma troca ou o do painel
     que mexeu na Operação Verão */
  function contexto() {
    var p = RW.escalasPainel && RW.escalasPainel.contexto ? RW.escalasPainel.contexto() : null;
    return p || (RW.escalasCelulaEditar ? RW.escalasCelulaEditar.contexto() : null) || (X() ? X().naCelula() : null)
      || (F() ? F().naCelula() : null) || (T() ? T().naCelula() : null) || (O() ? O().naCelula() : null);
  }
  function celula() { return RW.escalasCelulaEditar || null; }

  /* ---------- o que falta salvar ---------- */

  /* os dias com mudança (o carregado em cada parte e os guardados na gaveta): [{ unidadeId, iso, dia, ciclo, sobreaviso }]
     (o item de cada parte, ou null). A conta é feita uma vez por vez de trabalho do navegador (a grade pergunta a borda de
     cada célula) e de novo a cada mudança do rascunho e quando muda o dia carregado numa parte (abrir outro dia guarda o
     de agora na gaveta, na mesma vez) */
  var diasNaVez = null;
  var carregadosNaVez = '';   // o dia carregado em cada parte quando a conta foi feita
  function carregados() {
    return [E(), C(), S()].map(function (m) {
      var v = m && m.gaveta ? m.gaveta.vivo() : null;
      return v ? v.chave : '';
    }).join('|');
  }
  function dias() {
    if (!G()) return [];
    var agora = carregados();
    if (!diasNaVez || agora !== carregadosNaVez) {
      diasNaVez = G().porDia();
      carregadosNaVez = agora;
      Promise.resolve().then(function () { diasNaVez = null; });
    }
    return diasNaVez;
  }
  function mesmo(d, unidadeId, iso) { return !!d && String(d.unidadeId) === String(unidadeId) && d.iso === iso; }
  /* as contas de um item do Dia (o carregado ou um guardado na gaveta) e a lista de um item do Ciclo */
  function noDia(item, fn) { return E().noDia(item, fn); }
  function listaCiclo(item) { return C().gaveta.lista(item); }
  /* o Dia de um item para a prévia: o do Salvar, as funções abertas e o "antes" (com outros dias, o banco junta a camada
     manual de cada um sobre a do outro; o Dia só com as viaturas vai sem ele) */
  function previaDe(item) {
    return noDia(item, function () { var r = E().previaDia(); if (!E().soPostos()) r.antes = E().antesDoDia(); return r; });
  }

  function contar() {
    return (G() ? G().contar() : 0) + (contexto() && X() ? X().contar() : 0) + (F() ? F().contar() : 0) + (T() ? T().contar() : 0)
      + (O() ? O().contar() : 0);
  }
  /* as partes da conta, para a lista do rodapé (escalas-rodape-alteracoes.js): os dias com mudança (dias()), as contas da
     Extrajornada, dos afastamentos e da Operação Verão e as frases das trocas canceladas */
  function partes() {
    return { dias: dias(), extra: contexto() && X() ? X().contar() : 0, afastamentos: F() ? F().contar() : 0, trocas: T() ? T().frases() : [],
      opVerao: O() ? O().contar() : 0 };
  }
  /* o Dia, o Ciclo e o Sobreaviso de todos os dias, os afastamentos, as trocas e a Operação Verão (trocar de dia não perde
     nada; trocar de mês e sair da página perguntam antes); a Extrajornada é do mês */
  function pendente() {
    return (!!G() && G().contar() > 0) || (!!F() && F().contar() > 0) || (!!T() && T().contar() > 0) || (!!O() && O().contar() > 0);
  }
  /* o rascunho carregado em cada parte sai (o dia mudou no banco); o Salvar e o Cancelar tiram também os guardados */
  function descartar() {
    if (E()) E().descartar();
    if (S()) S().descartar();
    if (C()) C().limpar();
  }
  /* o Cancelar e trocar de mês: todos os dias, os afastamentos, as trocas e a Operação Verão */
  function descartarTudo() {
    if (G()) G().descartar(false);
    descartar();
    if (F() && F().contar()) F().limpar();
    if (T() && T().contar()) T().limpar();
    if (O()) O().limpar();
  }
  /* as trocas canceladas para a prévia, para a marca dela e para o Salvar: o p_trocas, ou null sem nenhuma */
  function trocasDaPrevia() { return T() && T().contar() ? T().pedido() : null; }
  /* os afastamentos para a prévia e para a marca dela: o pedido da afastamentos_salvar, ou null (sem mudança, ou com o
     problema de um deles, que o banco recusaria) */
  function afastamentosDaPrevia() {
    var f = F();
    if (!f || !f.contar() || f.problema()) return null;
    var pedido = f.pedido();
    return pedido.length ? pedido : null;
  }
  /* os dias que os afastamentos mudados tocam (o de antes e o de agora juntos), uma conta por vez de trabalho do navegador */
  var mexidosNaVez = null;
  function mexidos() {
    if (!F()) return [];
    if (!mexidosNaVez) {
      mexidosNaVez = F().mexidos();
      Promise.resolve().then(function () { mexidosNaVez = null; });
    }
    return mexidosNaVez;
  }

  /* o rascunho para a prévia das telas: { unidadeId, iso, dia, ciclo, extra, outros, dias } (cada parte nula sem mudança),
     ou null. O dia aberto (o do painel ou o da célula; sem ele, o primeiro com mudança) vai com o dia e o ciclo dele;
     outros = os outros dias que o Dia dele muda (a mudança de dia); dias = os outros dias com mudança, no formato do
     escala_painel_salvar_dias, só os que mexem no que se lê, até ate (o último dia da grade pedida; sem ele, o dia
     aberto): a mudança de um dia depois não muda o que se lê e fica para a prévia dele e para o Salvar. trocas = as
     trocas canceladas (o p_trocas) */
  function paraPrevia(ate) {
    var lista = dias(), c = contexto() || lista[0];
    var extra = X() ? X().paraPrevia() : null, afastamentos = afastamentosDaPrevia(), trocas = trocasDaPrevia();
    if (!c || (!lista.length && !extra && !afastamentos && !trocas)) return null;
    var limite = ate || c.iso;
    var dia = null, ciclo = null, outros = [], resto = [];
    lista.forEach(function (d) {
      var esteDia = d.dia ? previaDe(d.dia) : null, esteCiclo = d.ciclo ? C().envio(listaCiclo(d.ciclo)) : null;
      if (mesmo(d, c.unidadeId, c.iso)) {
        dia = esteDia;
        ciclo = esteCiclo;
        outros = d.dia ? noDia(d.dia, E().outrosDias) : [];
      } else if ((esteDia || esteCiclo) && mexeAte(d, limite)) {
        resto.push({ unidade_id: Number(d.unidadeId), data: d.iso, dia: esteDia, ciclo: esteCiclo });
      }
    });
    if (!dia && !ciclo && !extra && !resto.length && !afastamentos && !trocas) return null;
    return { unidadeId: c.unidadeId, iso: c.iso, dia: dia, ciclo: ciclo, extra: extra, outros: outros, dias: resto,
      afastamentos: afastamentos, trocas: trocas };
  }
  /* a mudança de outro dia mexe no que se lê até limite? O dia dela, ou o outro dia da mudança de dia, até ele, ou as
     guarnições com data até ele (o rodízio conta os dias de antes; os de depois não mudam o dia lido) */
  function mexeAte(d, limite) {
    if (d.iso <= limite) return true;
    if (d.dia && noDia(d.dia, E().outrosDias).some(function (iso) { return iso <= limite; })) return true;
    return !!d.ciclo && listaCiclo(d.ciclo).some(function (x) { return C().desde(x, d.iso) <= limite; });
  }
  /* a borda tracejada: cada dia com mudança, o outro dia da mudança de dia, os dias da unidade que o rascunho das
     guarnições muda (da primeira data dele em diante), os dias do rascunho da Extrajornada, os dias dos afastamentos
     mudados, na unidade de quem foi mexido, os dias das trocas canceladas, no pelotão em que foram canceladas, e os dias
     da Operação Verão mudada, na unidade que a mostra; sem a unidade (null), em qualquer unidade (a Minha escala) */
  function marcado(unidadeId, iso) {
    return marcadoNaPrevia(unidadeId, iso) || !!(O() && O().marcado(unidadeId, iso));
  }
  /* a borda do que vai na prévia (a Operação Verão não vai) */
  function marcadoNaPrevia(unidadeId, iso) {
    var achou = dias().some(function (d) {
      if (unidadeId != null && String(d.unidadeId) !== String(unidadeId)) return false;
      if (d.iso === iso) return true;
      if (d.dia && noDia(d.dia, E().outrosDias).indexOf(iso) >= 0) return true;
      return unidadeId != null && !!d.ciclo && listaCiclo(d.ciclo).some(function (x) { return iso >= C().desde(x, d.iso); });
    });
    return achou || !!(X() && X().marcado(unidadeId, iso)) || !!(T() && T().marcado(unidadeId, iso)) || mexidos().some(function (m) {
      return (unidadeId == null || m.unidadeId == null || String(m.unidadeId) === String(unidadeId)) && m.inicio <= iso && iso <= m.fim;
    });
  }
  /* uma mudança pendente toca este dia (a caixa da célula espera a prévia dele)? A mesma data em qualquer unidade (o banco
     refaz a companhia inteira no dia; a mudança de unidade mexe nas duas), o outro dia de uma mudança de dia, as guarnições
     de qualquer unidade com data até ele e a extra mexida nele. No dia que ela não toca, quem está de serviço é o mesmo do
     dia gravado, que é o que a grade mostra nele */
  function tocaODia(iso) {
    if (marcadoNaPrevia(null, iso)) return true;
    /* o afastamento muda o rodízio do primeiro dia dele em diante */
    if (mexidos().some(function (m) { return iso >= m.inicio; })) return true;
    return dias().some(function (d) {
      return !!d.ciclo && listaCiclo(d.ciclo).some(function (x) { return iso >= C().desde(x, d.iso); });
    });
  }

  /* ---------- os rodapés ---------- */

  /* o rodapé do painel ao entrar numa aba: limpo e escondido (o painel não tem rodapé próprio; ele só aparece no que grava
     na hora, e o Salvar é o rodapé largo da página) */
  function rodape(el) {
    if (!el) return;
    el.textContent = '';
    el.classList.add('oculto');
  }

  /* o Desfazer e o Refazer da aba aberta: nas Funções (e na célula da grade), os passos do Dia, do Ciclo e do Sobreaviso
     de todos os dias, os dos afastamentos mexidos na grade e os da extra, numa ordem só (escalas-rascunho-dias.js; com uma
     sub-tela aberta, esperam); as Guarnições, os delas. Devolve { podeDesfazer(), podeRefazer(), desfazer(), refazer() },
     ou null */
  function daAba() {
    var c = contexto(), s = c && c.secao;
    var x = X() ? { podeDesfazer: X().podeDesfazer, podeRefazer: X().podeRefazer, desfazer: X().desfazer, refazer: X().refazer } : null;
    var dosDias = G() && E() && !E().emSub() ? { podeDesfazer: G().podeDesfazer, podeRefazer: G().podeRefazer, desfazer: G().desfazer, refazer: G().refazer } : null;
    function anda(h) { return !!h && (h.podeDesfazer() || h.podeRefazer()); }
    /* com o painel fechado (a célula da grade, a extra mexida nela, um afastamento, ou nada aberto, com o rascunho esperando
       o Salvar) ou com o painel da troca, os passos de todos; com uma sub-tela aberta, os da extra */
    if (!RW.painel.estaAberto() || comPainelDaTroca()) return anda(dosDias) ? dosDias : x;
    if (s === 'distribuicao' || s === 'militares') return dosDias;
    if ((s === 'continuos' || s === 'volta') && C()) {
      return { podeDesfazer: function () { return C().podeDesfazer(c.unidadeId, c.iso); }, podeRefazer: function () { return C().podeRefazer(c.unidadeId, c.iso); },
        desfazer: C().desfazer, refazer: C().refazer };
    }
    return null;
  }
  /* o Desfazer (ou o Refazer) do rodapé e do teclado: um passo na aba aberta */
  function voltar(desfazer) {
    var h = daAba();
    if (!h || salvando || !(desfazer ? h.podeDesfazer() : h.podeRefazer())) return;
    if (desfazer) h.desfazer(); else h.refazer();
    atualizar();
  }

  /* o horário da extra aberto numa caixa do painel: ela fecha antes, e o que mudou nela já é um passo */
  function fecharHorarioDaExtra() {
    if (!RW.extrajornadaGrade || !RW.extrajornadaGrade.naCaixa()) return;
    if (RW.escalasPainelAoLado) RW.escalasPainelAoLado.fechar();
    if (RW.fecharDropdowns) RW.fecharDropdowns();
    RW.extrajornadaCelula.fechar();
  }

  /* o rodapé largo da página (o primeiro da página aberta); os botões ligam uma vez só */
  function rodapePagina() {
    var el = document.querySelector('.conteudo .escala-rodape-salvar');
    if (el && !el.hasAttribute('data-ligado')) {
      el.setAttribute('data-ligado', '');
      el.querySelector('.escala-painel-cancelar').addEventListener('click', perguntarCancelar);
      el.querySelector('.escala-painel-desfazer').addEventListener('click', function () { voltar(true); });
      el.querySelector('.escala-painel-refazer').addEventListener('click', function () { voltar(false); });
      var salvar = el.querySelector('.escala-painel-salvar');
      salvar.addEventListener('click', function () { gravar(salvar); });
    }
    return el;
  }

  /* a conta que cresceu acende o botão por um instante (o sinal do dia salvo); a que diminui, não */
  var contaVista = 0;
  function acender(botao, n) {
    if (n > contaVista && !salvando) {
      botao.classList.remove('escala-rodape-lista-botao--nova');
      void botao.offsetWidth;   // a animação recomeça, também no meio da anterior
      botao.classList.add('escala-rodape-lista-botao--nova');
    }
    contaVista = n;
  }

  /* depois de uma mudança em qualquer aba: o rodapé da página mostra a conta ou some */
  function atualizar() {
    var el = rodapePagina();
    if (!el) return;
    var n = contar(), h = daAba();
    var passou = X() ? X().passou() : null;
    /* o problema de um afastamento mexido (o da caixa aberta, ela mostra): o motivo em vermelho, com o nome na frente */
    var af = F() && F().contar() ? F().problema(F().naCaixa) : null;
    var afTravado = !!(F() && F().contar() && F().problema());
    /* enquanto grava, o rodapé fica (a conta das mudanças já pode ter zerado), e também enquanto há o que refazer */
    el.classList.toggle('oculto', !n && !salvando && !(h && h.podeRefazer()));
    el.querySelector('.escala-painel-desfazer').disabled = salvando || !h || !h.podeDesfazer();
    el.querySelector('.escala-painel-refazer').disabled = salvando || !h || !h.podeRefazer();
    /* com as etapas no lugar do texto, ele volta quando elas terminam */
    if (!linhaNoRodape) {
      var texto = el.querySelector('.escala-rodape-salvar-texto');
      /* o que o rascunho da extra faz com as cotas, em amarelo; quem passou da cota vem primeiro, em vermelho, sem segurar
         o Salvar */
      var frase = passou ? RW.mensagens.cotasAviso.aoSalvarFica(passou.nome, passou.usadas, passou.recebidas)
        : X() && X().contar() ? RW.extrajornadaGrade.fraseDasCotas() : '';
      /* com mais de um dia, quantos: "5 alterações não salvas em 3 dias" */
      var m = G() ? G().datas() : 0;
      var quem = af ? F().nomeDe(af.cpf) : '';
      texto.textContent = af ? (quem ? RW.mensagens.afastamentos.deQuem(quem, af.texto) : af.texto)
        : n ? msg().alteracoesNaoSalvas(n) + (m > 1 ? ' ' + msg().emDias(m) : '') + (frase ? '. ' + frase : '') : '';
      texto.classList.toggle('extrajornada-painel-rodape-erro', (!!passou && !!n) || !!af);
      texto.classList.toggle('extrajornada-painel-rodape-alerta', !passou && !!frase && !af);
    }
    /* o botão da lista: some sem texto (só o Refazer à vista) e espera enquanto grava ou mostra as etapas */
    var lista = el.querySelector('.escala-rodape-lista'), botao = el.querySelector('.escala-rodape-lista-botao');
    lista.classList.toggle('oculto', !el.querySelector('.escala-rodape-salvar-texto').textContent);
    botao.disabled = salvando || !!linhaNoRodape;
    acender(botao, n);
    el.querySelector('.escala-painel-cancelar').disabled = salvando;
    el.querySelector('.escala-painel-salvar').disabled = salvando || !!(E() && E().travado()) || afTravado || !!(O() && O().travado());
    /* a lista aberta acompanha a conta */
    if (RW.escalasRodapeAlteracoes) RW.escalasRodapeAlteracoes.atualizar();
  }

  /* o que as telas mostram do rascunho (vazio sem mudança): o Dia e o Ciclo de cada dia com mudança (unidade|dia: { dia,
     ciclo, outros }), a Extrajornada, do mês, os afastamentos e as trocas canceladas (abrir ou trocar de dia sem mudança
     não muda as telas) */
  function marcaDaPrevia() {
    var porDia = {}, extra = X() ? X().marca() : '', afastamentos = afastamentosDaPrevia(), trocas = trocasDaPrevia();
    dias().forEach(function (d) {
      if (!d.dia && !d.ciclo) return;
      porDia[d.unidadeId + '|' + d.iso] = { dia: d.dia ? previaDe(d.dia) : null, ciclo: d.ciclo ? C().envio(listaCiclo(d.ciclo)) : null,
        outros: d.dia ? noDia(d.dia, E().outrosDias) : [] };
    });
    if (!Object.keys(porDia).length && !extra && !afastamentos && !trocas) return '';
    return JSON.stringify([porDia, extra, afastamentos, trocas]);
  }

  /* os dias que mudam nas telas de uma marca para a outra: [{ unidadeId, iso }] (só os dias cujo rascunho mudou, com o
     outro dia da mudança de dia); com o Ciclo, a Extrajornada, os afastamentos ou as trocas, que mexem em muitos dias (a
     troca, nos dias dela e nos seguintes), null (o período todo) */
  function diasDaPrevia(antes, agora) {
    var a = antes ? JSON.parse(antes) : [{}, '', null, null], b = agora ? JSON.parse(agora) : [{}, '', null, null];
    if (a[1] || b[1]) return null;
    if (JSON.stringify(a[2] || null) !== JSON.stringify(b[2] || null)) return null;
    if (JSON.stringify(a[3] || null) !== JSON.stringify(b[3] || null)) return null;
    var lista = [], muitos = false;
    function por(unidadeId, iso) {
      if (!lista.some(function (d) { return d.unidadeId === unidadeId && d.iso === iso; })) lista.push({ unidadeId: unidadeId, iso: iso });
    }
    Object.keys(a[0]).concat(Object.keys(b[0])).forEach(function (k) {
      var x = a[0][k] || null, y = b[0][k] || null;
      if (JSON.stringify(x) === JSON.stringify(y)) return;
      if ((x && x.ciclo) || (y && y.ciclo)) muitos = true;
      var p = k.split('|');
      por(p[0], p[1]);
      ((x && x.outros) || []).concat((y && y.outros) || []).forEach(function (iso) { por(p[0], iso); });
    });
    return muitos ? null : lista;
  }

  /* o rascunho mudou: o rodapé na hora, e as telas meio segundo depois do último clique (cada uma pede a prévia), só se
     o que elas mostram mudou. O dia mexido já mostra a espera no clique (escalas-dia-na-grade.js), também quando a grade
     relê o período todo; se o rascunho voltou ao que a tela mostra, a espera sai. Durante a gravação as telas esperam:
     elas leem no fim dela, e a recusa volta a passar aqui */
  function mudou() {
    diasNaVez = null;   // a conta dos dias é feita de novo
    atualizar();
    if (espera) clearTimeout(espera);
    var c = contexto(), D = RW.escalasDiaNaGrade;
    if (!salvando && c && D && marcaDaPrevia() !== mostrado) D.refazendo(c.unidadeId, c.iso);
    espera = setTimeout(function () {
      espera = null;
      if (salvando) return;
      var marca = marcaDaPrevia();
      if (marca === mostrado) { if (c && D && !linhaNoRodape) D.semMudanca(c.unidadeId, c.iso); return; }
      var dias = diasDaPrevia(mostrado, marca);
      mostrado = marca;
      window.dispatchEvent(new CustomEvent('rosterwork_escala_previa', { detail: { dias: dias } }));
    }, 500);
  }

  /* a prévia lê o período todo: o rodapé diz o que está acontecendo no lugar da conta, que volta quando a grade chega */
  function mostrarRelendo(sim) {
    if (salvando) return;
    if (!sim) {
      if (!linhaNoRodape) return;
      linhaNoRodape.parar();
      linhaNoRodape = null;
      atualizar();
      return;
    }
    var el = rodapePagina();
    if (linhaNoRodape || !el || !contar()) return;
    linhaNoRodape = linhaDasEtapas(el, 'previaPeriodo');
  }

  /* as etapas no lugar do texto do rodapé (o botão da lista espera, e a lista aberta fecha) */
  function linhaDasEtapas(el, chave, valores, opcoes) {
    var texto = el.querySelector('.escala-rodape-salvar-texto'), lista = el.querySelector('.escala-rodape-lista');
    texto.classList.remove('extrajornada-painel-rodape-erro', 'extrajornada-painel-rodape-alerta');
    el.querySelector('.escala-rodape-lista-botao').disabled = true;
    if (lista.classList.contains('dropdown--aberto') && RW.fecharDropdowns) RW.fecharDropdowns();
    return RW.etapas.linha(texto, chave, valores, opcoes);
  }

  /* ---------- Cancelar e Salvar ---------- */

  function perguntarCancelar() {
    if (salvando) return;
    RW.confirmar({
      tipo: 'aviso',
      mensagem: msg().painelDescartar(contar()),
      textoConfirmar: RW.mensagens.botoes.descartar,
      textoCancelar: RW.mensagens.botoes.continuarEditando,
      aoConfirmar: function () {
        if (celula()) celula().esquecer();
        descartarTudo();
        if (X()) X().descartar();
        redesenharAba();
        mudou();
      }
    });
  }

  /* a aba Guarnições aberta lê de novo (o Dia se redesenha sozinho); a volta de férias, que é a sugestão desse rascunho,
     fecha (escalas-painel-volta.js) */
  function redesenharAba() {
    var c = contexto();
    if (c && c.secao === 'volta' && RW.painel.estaAberto()) { RW.painel.fechar(); return; }
    if (c && c.secao === 'continuos' && RW.escalasPainel.recarregarSecao) RW.escalasPainel.recarregarSecao();
  }

  /* os registros das partes num resumo só: as mudanças de todas, com o autor e a hora do primeiro. Com vários dias, cada
     bloco leva o título do registro dele na frente ("Escala de 20/11 · ABTR-14462"), e o resumo fica sem o título geral.
     A linha "Escala do 1ºPEL refeita a partir de" vem de todos os registros, uma por unidade, com a data mais cedo */
  function juntarLogs(logs, variosDias) {
    if (!logs.length) return null;
    if (logs.length === 1) return logs[0];
    var log = JSON.parse(JSON.stringify(logs[0]));
    log.resumo = { titulo: variosDias ? '' : logs[0].resumo && logs[0].resumo.titulo, alvos: [] };
    var refeitas = {}, ordem = [];
    logs.forEach(function (l) {
      var titulo = (l.resumo && l.resumo.titulo) || '';
      ((l.resumo && l.resumo.alvos) || []).forEach(function (alvo) {
        log.resumo.alvos.push(variosDias && titulo ? Object.assign({}, alvo, { onde: titulo + ' · ' + (alvo.onde || '') }) : alvo);
      });
      ((l.resumo && l.resumo.escalas_refeitas) || []).forEach(function (r) {
        var chave = String(r.unidade_id);
        if (!refeitas[chave]) { refeitas[chave] = Object.assign({}, r); ordem.push(chave); }
        else if (r.desde < refeitas[chave].desde) refeitas[chave].desde = r.desde;
      });
    });
    if (ordem.length) log.resumo.escalas_refeitas = ordem.map(function (chave) { return refeitas[chave]; });
    return log;
  }

  /* o nome da unidade nas etapas: "1ªCIBM / 2ºPEL" vira "2ºPEL" */
  function nomeCurto(c) { return (c.unidadeNome || '').split('/').pop().trim(); }

  /* o que aparece enquanto grava: só o Dia (também o que muda os dias seguintes, que o banco põe na fila sem refazer na
     hora), as etapas no rodapé, com o dia sendo refeito na grade ("Refazendo a distribuição" só quando o banco refaz) e,
     passando de 1,5 s, o cartão com as mesmas etapas sobre a tela (a ação que trava a tela), as duas juntas; com o Ciclo
     ou a Extrajornada, que mudam muitos dias, o cartão na hora. naLinha = só o Dia; refaz = o Dia refaz a distribuição do
     dia */
  function mostrarEtapas(c, ciclo, naLinha, extra, refaz) {
    if (linhaNoRodape) linhaNoRodape.parar();
    linhaNoRodape = null;
    if (ciclo) return RW.etapas.acao('salvarCiclo', { unidade: nomeCurto(c) }, { doServidor: 2 });
    if (!naLinha && extra) return RW.etapas.acao('salvarExtra', null, { doServidor: 2 });
    /* o sobreaviso refaz a fila dos dias seguintes: o período é lido de novo */
    if (!naLinha) return RW.etapas.acao('salvarSobreaviso', null, { doServidor: 2 });
    var valores = { dia: RW.data.isoParaBR(c.iso).slice(0, 5), unidade: nomeCurto(c), refaz: refaz };
    var doServidor = refaz ? 2 : 1;
    var linha = linhaDasEtapas(rodapePagina(), 'salvarDia', valores, { doServidor: doServidor, atraso: refaz ? 0 : 300 });
    var cartao = RW.etapas.acao('salvarDia', valores, { doServidor: doServidor, atraso: true });
    linhaNoRodape = {
      ir: function (n) { linha.ir(n); cartao.ir(n); },
      ultima: function () { linha.ultima(); cartao.ultima(); },
      parar: function () { linha.parar(); return cartao.parar(); }
    };
    RW.escalasDiaNaGrade.refazendo(c.unidadeId, c.iso);
    return linhaNoRodape;
  }
  /* vários dias: o cartão, com as datas ("Refazendo os dias seguintes" só quando um deles refaz) */
  function mostrarEtapasDias(ds, refaz) {
    if (linhaNoRodape) linhaNoRodape.parar();
    linhaNoRodape = null;
    var datas = [];
    ds.forEach(function (d) { var t = RW.data.isoParaBR(d.iso).slice(0, 5); if (datas.indexOf(t) < 0) datas.push(t); });
    return RW.etapas.acao('salvarDias', { dias: datas, refaz: refaz }, { doServidor: refaz ? 2 : 1 });
  }

  /* as telas leem de novo: só o Dia, só aquele dia nas colunas à vista; senão (a mudança de dia, que muda dois dias, ou
     numa grade sem célula por dia), o período, com a grade na tela, e os dias salvos já certos (lerCertos). A promessa
     se cumpre com a tela nova, e nunca falha */
  function telasLeem(c, soDoDia, doisDias, salvos) {
    var grade = RW.escalasDiaNaGrade, umDia = soDoDia && !doisDias && grade.temCelulas();
    var certos = !umDia && grade.temCelulas() && lerCertos(salvos);
    window.dispatchEvent(new CustomEvent('rosterwork_escala_salva', { detail: { unidadeId: c.unidadeId, iso: c.iso, soDoDia: umDia, certos: certos } }));
    return umDia ? grade.salvou(c.unidadeId, c.iso) : grade.relerPeriodo();
  }

  /* os dias que o Salvar grava e a tela já mostra mudados: o dia de cada Dia e o outro dia da mudança de dia, e o dia da
     extra mexida na célula ou no Editar do painel (o Ciclo muda muitos dias e fica de fora) */
  function diasSalvos(ds, extra) {
    var lista = [];
    ds.forEach(function (d) {
      if (!d.dia) return;
      [d.iso].concat(noDia(d.dia, E().outrosDias)).forEach(function (iso) { if (lista.indexOf(iso) < 0) lista.push(iso); });
    });
    var naCelula = extra && X() ? X().naCelula() : null;
    if (naCelula && lista.indexOf(naCelula.iso) < 0) lista.push(naCelula.iso);
    return lista;
  }

  /* o que vai ao banco, um item por unidade e dia (o formato do escala_painel_salvar_dias); ler: o dia carregado no Dia (o
     painel ou a célula põem o dia gravado na tela) */
  function paraGravar(ds) {
    return ds.map(function (d) {
      return { unidade_id: Number(d.unidadeId), data: d.iso, dia: d.dia ? noDia(d.dia, E().paraGravar) : null,
        ciclo: d.ciclo ? C().envio(listaCiclo(d.ciclo)) : null, sobreaviso: d.sobreaviso ? S().gaveta.envio(d.sobreaviso) : null,
        ler: !!(d.dia && d.dia.vivo) };
    });
  }
  /* o dia de um item do Salvar ({ unidadeId, iso, unidadeNome }): o aberto, se for ele; senão, com o nome da célula dele */
  function diaDoItem(e, c) {
    if (c && mesmo(c, e.unidade_id, e.data)) return c;
    var cel = document.querySelector('.conteudo .escala-mes-celula[data-unidade-id="' + e.unidade_id + '"]');
    return { unidadeId: String(e.unidade_id), iso: e.data, unidadeNome: cel ? cel.getAttribute('data-unidade-nome') || '' : '' };
  }

  /* gravou: os guardados saem, e cada parte recomeça do gravado; o Dia carregado, do dia lido de volta (o aberto que não
     foi gravado é lido de novo: os dias de antes podem tê-lo mudado) */
  function aposGravar(lido, trocas) {
    var vivo = E() ? E().gaveta.vivo() : null;
    if (G()) G().descartar(true);
    if (celula()) celula().esquecer();
    if (S()) S().aposGravar();
    if (E()) {
      if (lido && vivo && mesmo(vivo, lido.unidadeId, lido.iso)) E().aposGravar({ dia: lido.dia, mudou: lido.mudou });
      else E().descartar();
    }
    if (C()) C().limpar();
    if (X()) X().descartar();   // gravou: a extra é lida de novo, com o que mudou
    if (F()) F().esquecer();    // e os afastamentos, quando forem clicados
    if (T()) T().esquecer(trocas);    // as trocas já estão canceladas ou alteradas no banco (e o painel da troca reabre)
    if (O()) O().esquecer();          // a Operação Verão fica na tela até a leitura nova
  }
  /* o dia que mudou no banco depois da leitura: o rascunho dele sai (o carregado lê o dia de novo); os outros dias ficam */
  function tirarDia(unidadeId, iso) {
    var d = dias().filter(function (x) { return mesmo(x, unidadeId, iso); })[0];
    if (!d) return;
    ['dia', 'ciclo', 'sobreaviso'].forEach(function (parte) {
      var item = d[parte];
      if (!item) return;
      if (!item.vivo) { G().soltar(parte, item.chave, false); return; }
      if (parte === 'dia') { if (celula()) celula().esquecer(); E().descartar(); }
      else if (parte === 'ciclo') C().limpar();
      else S().descartar();
    });
  }

  /* a grade relida inteira: os dias salvos são lidos com o dado real, em todas as unidades deles na tela, para entrar no
     lugar da cópia guardada velha (escalas-dados.js), e ficam sem a borda amarela (escalas-atualizando.js). Devolve se
     pediu algum */
  function lerCertos(dias) {
    var chaves = [];
    dias.forEach(function (iso) {
      var ids = RW.escalasDiaNaGrade.unidadesDoDia(iso);
      if (!ids.length) return;
      RW.escalasDados.lerCerto(ids, iso);
      ids.forEach(function (id) { chaves.push(id + '|' + iso); });
    });
    if (chaves.length && RW.escalaAtualizando) RW.escalaAtualizando.certos(chaves);
    return chaves.length > 0;
  }

  /* grava mostrando as etapas e, gravado, põe o dia gravado no painel e avisa as telas: um dia pelo escala_painel_salvar
     (o resumo traz a linha das escalas refeitas); vários dias pelo escala_painel_salvar_dias, tudo ou nada, com o cartão e o
     período lido de novo. ds = os dias (dias()), lista = o que vai ao banco (paraGravar). O clique fica travado até as
     telas lerem (iniciarCarregando). afastamentos = o pedido dos afastamentos mexidos (vão sempre pelo
     escala_painel_salvar_dias, antes dos dias, e o período é lido de novo), confirmar = o aviso deles já confirmado.
     trocas = as trocas canceladas na grade (também sempre pelo escala_painel_salvar_dias, antes de tudo). opVerao = os
     dias da Operação Verão mexidos no painel (também pelo escala_painel_salvar_dias, depois dos afastamentos).
     Devolve uma Promise com { ok, r }, { ok: false, erro, desatualizado } (quem chama avisa) ou { ok: false, confirmar,
     militares } (o banco pede a confirmação dos afastamentos). O dia que mudou depois da leitura (outro administrador ou o
     sistema) tira o rascunho daquele dia e lê de novo; a troca que não pode mais ser cancelada sai do rascunho */
  function enviar(c, ds, lista, extra, botao, afastamentos, confirmar, trocas, opVerao) {
    var comAfastamentos = !!afastamentos && afastamentos.length > 0, comTrocas = !!trocas && trocas.length > 0;
    var comOpVerao = !!opVerao && opVerao.length > 0;
    var umDia = lista.length <= 1 && !comAfastamentos && !comTrocas && !comOpVerao, e = lista[0] || null, d = ds[0] || null;
    var alvo = e ? diaDoItem(e, c) : c;
    var dia = e && e.dia, ciclo = e && e.ciclo, sobreaviso = e && e.sobreaviso;
    /* o Dia que muda a escala: o banco põe também os dias seguintes na fila (o rodízio conta o que cada um fez no dia),
       sem refazer na hora; as etapas no rodapé, como o Dia sozinho, e o período lido de novo (os dias seguintes com a borda
       amarela até ficarem prontos) */
    var seguintes = umDia && !ciclo && !extra && !sobreaviso && !!dia && noDia(d.dia, E().refazDiasSeguintes);
    var soDoDia = umDia && !ciclo && !extra && !sobreaviso && !seguintes;
    var naLinha = soDoDia || seguintes;
    /* a mudança de dia (a gravação muda outro dia também) e vários dias: o período é lido de novo */
    var doisDias = !umDia || (!!dia && noDia(d.dia, E().outrosDias).length > 0);
    var salvos = diasSalvos(ds, extra);   // antes de o rascunho sair
    /* os dias das trocas canceladas também já estão na tela como vão ficar */
    if (comTrocas) T().dias().forEach(function (iso) { if (salvos.indexOf(iso) < 0) salvos.push(iso); });
    salvando = true;
    if (comAfastamentos) F().marcarSalvando(true);
    if (comTrocas) T().marcarSalvando(true);
    if (comOpVerao) O().marcarSalvando(true);
    /* só os afastamentos: as etapas da página Afastamentos (a caixa na hora quando refazem a escala); só as trocas, as do
       Cancelar a troca (com uma alterada, as do Editar a troca); só a Operação Verão, as da página Op. Verão */
    var refazAfastamentos = comAfastamentos && F().refazEscala();
    var etapas = comOpVerao && !lista.length && !comAfastamentos && !comTrocas
      ? RW.etapas.acao('opVeraoSalvar', {}, { doServidor: 1, atraso: true })
      : comTrocas && !lista.length && !comAfastamentos && !comOpVerao
      ? RW.etapas.acao(T().alterando() ? 'trocaEditarEscala' : 'trocaCancelarEscala', null, { doServidor: 2 })
      : comAfastamentos && !lista.length && !comTrocas && !comOpVerao
      ? RW.etapas.acao('afastamentosSalvar', { refaz: refazAfastamentos }, refazAfastamentos ? { doServidor: 2 } : { doServidor: 1, atraso: true })
      : umDia ? mostrarEtapas(alvo, !!ciclo, naLinha, extra, !!dia && noDia(d.dia, E().refazDistribuicao))
      : mostrarEtapasDias(ds, comTrocas || refazAfastamentos || lista.some(function (x) { return x.ciclo || x.sobreaviso; })
          || ds.some(function (x) { return x.dia && noDia(x.dia, E().refazDiasSeguintes); }));
    atualizar();
    if (botao) RW.iniciarCarregando(botao);
    /* o fim: os dias seguintes o banco refaz sozinho, na rotina de fundo (a grade mostra a borda amarela até ficarem
       prontos, escalas-atualizando.js) */
    function terminar() {
      salvando = false;
      if (comAfastamentos && F()) F().marcarSalvando(false);
      if (comTrocas && T()) T().marcarSalvando(false);
      if (comOpVerao && O()) O().marcarSalvando(false);
      etapas.parar();
      if (naLinha) {
        linhaNoRodape = null;
        RW.escalasDiaNaGrade.parou(alvo.unidadeId, alvo.iso);
      }
      if (botao) RW.pararCarregando(botao);
    }
    var pedido = umDia ? RW.escalasDados.painelSalvar(alvo.unidadeId, alvo.iso, dia, ciclo, extra, sobreaviso)
      : RW.escalasDados.painelSalvarDias(lista, extra, comAfastamentos ? afastamentos : null, confirmar, comTrocas ? trocas : null,
        comOpVerao ? opVerao : null);
    return pedido.then(function (r) {
      var geral = RW.mensagens.geral;
      if (r && r._falha) { terminar(); mudou(); return { ok: false, erro: r._falha === 'conexao' ? geral.semConexao : geral.falhaServidor }; }
      /* os afastamentos mexem no que o militar já tem nesses dias: a confirmação da página Afastamentos, e nada foi gravado */
      if (r && r.precisa_confirmar) { terminar(); mudou(); return { ok: false, confirmar: true, militares: r.militares || [] }; }
      if (!r || !r.success) {
        terminar();
        /* a troca que não pode mais ser cancelada (já cancelada por outro, ou com outra troca em cima): sai do rascunho, e
           o resto fica para salvar de novo */
        if (r && r.parte === 'trocas' && T()) T().tirar(r.registro_id || r.troca_id);
        if (r && r.desatualizado) {
          var qual = umDia ? alvo : { unidadeId: String(r.unidade_id), iso: r.data };
          tirarDia(qual.unidadeId, qual.iso);
          redesenharAba();
          mudou();
          return { ok: false, desatualizado: true, erro: umDia ? msg().diaDesatualizado
            : msg().diaDesatualizadoDe(RW.data.isoParaBR(qual.iso).slice(0, 5), nomeCurto(diaDoItem({ unidade_id: qual.unidadeId, data: qual.iso }, c))) };
        }
        mudou();
        return { ok: false, erro: msg().painelRecusado((r && r.error) || msg().falhaSalvar) };
      }
      /* o dia lido de volta: o do Salvar de um dia, ou o pedido (ler) entre os vários */
      var volta = umDia ? (r.dia ? { unidadeId: alvo.unidadeId, iso: alvo.iso, dia: r.dia, mudou: r.mudou } : null)
        : (r.dias || []).filter(function (x) { return x.dia; }).map(function (x) {
          return { unidadeId: String(x.unidade_id), iso: x.data, dia: x.dia, mudou: x.mudou };
        })[0] || null;
      aposGravar(volta, r.trocas);
      if (espera) { clearTimeout(espera); espera = null; }
      mostrado = marcaDaPrevia();   // as telas leem de novo logo abaixo, já sem o que foi gravado
      atualizar();
      etapas.ultima();
      return telasLeem(alvo, soDoDia, doisDias, salvos).then(function () {
        terminar();
        atualizar();
        redesenharAba();
        return { ok: true, r: r };
      });
    });
  }

  function avisarFalha(res) { RW.avisar({ tipo: res.desatualizado ? 'aviso' : 'erro', mensagem: res.erro }); }

  /* confirmar: o aviso dos afastamentos já confirmado (o Continuar da confirmação grava de novo, com ele) */
  function gravar(botao, confirmar) {
    var c = contexto();
    if (salvando || (E() && E().travado()) || (O() && O().travado())) return;
    var ds = dias(), lista = paraGravar(ds), extra = X() ? X().envio() : null;
    var afastamentos = F() && F().contar() ? F().pedido() : [];
    var trocas = trocasDaPrevia() || [];
    var opVerao = O() && O().contar() ? O().pedido() : [];
    if (afastamentos.length && F().problema()) return;
    if (!lista.length && !afastamentos.length && !trocas.length && !opVerao.length && (!extra || !c)) return;   // a extra sozinha vai pelo dia aberto
    var datas = G() ? G().datas() : 0;
    enviar(c, ds, lista, extra, botao, afastamentos, confirmar, trocas, opVerao).then(function (res) {
      if (res.confirmar) { F().confirmarAvisos(res.militares, function () { gravar(botao, true); }); return; }
      if (!res.ok) { avisarFalha(res); return; }
      /* com mais de uma parte (as trocas, os afastamentos, os dias e a Operação Verão), cada bloco leva o título do registro
         dele (Troca cancelada, Afastamentos, Escala de 20/11, Op. Verão da 2ªCIBM) */
      var partesGravadas = (trocas.length > 0 ? 1 : 0) + (afastamentos.length > 0 ? 1 : 0) + (lista.length > 0 ? 1 : 0)
        + (opVerao.length > 0 ? 1 : 0);
      var log = juntarLogs(res.r.logs || [], datas > 1 || partesGravadas > 1 || trocas.length > 1);
      if (log && RW.resumo) RW.resumo.abrirModal(log, { pagina: 'Escala' });
    });
  }

  /* o Ctrl+Z desfaz e o Ctrl+Y (ou o Ctrl+Shift+Z) refaz o que o Desfazer e o Refazer do rodapé fariam (na aba aberta do
     painel do dia, no dia da célula da grade ou, com o painel fechado, no rascunho que espera o Salvar): fora dos campos de
     texto, sem a edição de uma linha aberta e sem janela de aviso aberta. O cartão aberto na célula fecha antes (o que
     estava concluído vira o passo que se desfaz) */
  document.addEventListener('keydown', function (e) {
    var rod = document.querySelector('.conteudo .escala-rodape-salvar');
    if (!(e.ctrlKey || e.metaKey) || e.altKey || !rod) return;
    var noPainel = !!(RW.painel && RW.painel.estaAberto());
    var naCelula = !noPainel && !!((celula() && celula().contexto()) || (X() && X().naCelula()));
    /* sem o painel e sem a célula, só com o rodapé à vista (há o que salvar ou refazer) */
    if (!noPainel && !naCelula && rod.classList.contains('oculto')) return;
    if (RW.escalasPainelLinha && RW.escalasPainelLinha.aberta()) return;
    var alvo = e.target;
    if (alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'TEXTAREA' || alvo.tagName === 'SELECT' || alvo.isContentEditable)) return;
    if (document.querySelector('.modal-veu--aberto')) return;
    var tecla = (e.key || '').toLowerCase();
    var desfazer = tecla === 'z' && !e.shiftKey, refazer = tecla === 'y' || (tecla === 'z' && e.shiftKey);
    if (!desfazer && !refazer) return;
    e.preventDefault();
    if (naCelula) celula().fechar();
    else fecharHorarioDaExtra();
    voltar(desfazer);
  });

  /* qualquer aviso dos rascunhos (também o painel que abre ou fecha) redesenha o rodapé; as telas, só com mudança */
  window.addEventListener('rosterwork_escala_rascunho', mudou);
  /* fechar ou recarregar o navegador, ou ir para outra página, com mudança no Dia ou no Ciclo: o aviso (só com a Escala na
     tela: saindo dela, a mudança fica para trás, e a célula da grade começa limpa na volta) */
  if (RW.guardaSaida) RW.guardaSaida.registrar(function () { return !!document.querySelector('.conteudo #escala-modos') && pendente(); });

  /* o que muda o dia fora do rascunho dele (a Extrajornada mexida nele, os afastamentos que o tocam e as trocas canceladas
     nele), para a marca da prévia guardada com o dia (escalas-painel-editar.js › marcaDaVista): mudou, a prévia guardada já
     não é a de agora */
  function marcaDeFora(unidadeId, iso) {
    var extra = X() && X().marcado(unidadeId, iso) ? X().marca() : '';
    var afastamentos = mexidos().some(function (m) { return iso >= m.inicio; }) ? afastamentosDaPrevia() : null;
    var trocas = T() && T().marcado(null, iso) ? trocasDaPrevia() : null;
    return extra || afastamentos || trocas ? JSON.stringify([extra, afastamentos, trocas]) : '';
  }

  /* o nome do afastamento do rascunho (não a autorização de viagem) que o militar tem no dia, ou '': a prévia não refaz a
     escala dos dias dele (o Salvar refaz), e o painel do dia troca o "sem serviço" dele pela linha neutra */
  function afastadoNoRascunho(cpf, iso) {
    var nome = '';
    (afastamentosDaPrevia() || []).forEach(function (m) {
      if (String(m.usuario_id) !== String(cpf)) return;
      (m.afastamentos || []).forEach(function (a) {
        if (!nome && a.padrao !== 'viagem' && a.inicio <= iso && iso <= a.fim) nome = a.nome || '';
      });
    });
    return nome;
  }

  RW.escalasPainelSalvar = { afastadoNoRascunho: afastadoNoRascunho, rodape: rodape, atualizar: atualizar, contar: contar, partes: partes, pendente: pendente,
    descartar: descartar, descartarTudo: descartarTudo, paraPrevia: paraPrevia, marcado: marcado, tocaODia: tocaODia,
    mostrarRelendo: mostrarRelendo, marcaDeFora: marcaDeFora, marcaGeral: marcaDaPrevia };
})();
