/* ============================================================
   TROCAS — o painel do registro de várias trocas (geral-decisao)
   O trocas-painel.js passa para cá a troca que é de um registro de
   várias trocas (registro_varias): a decisão vale para o registro
   inteiro. O pedido em caixas (Escalas trocadas: o RW nº, a Parte e
   uma linha por dia, lidas do fn_trocas_registro; o saldo, quando a
   conta não fecha; Aceites e aprovação: todos os militares), a
   Análise e o "Como fica a escala" do registro inteiro, e o rodapé
   com as ações do papel e da situação de quem olha. Na alteração de
   outro registro (t.original), a caixa "O que muda" (cada dia que
   muda, com o selo Muda o horário, Sai ou Entra, e os dias que
   continuam iguais, do fn_trocas_registro): enquanto espera, no lugar
   das Escalas trocadas; depois de decidida, embaixo delas. Nos
   aceites, só quem precisa aceitar (quem está nos dias que mudam,
   inclusive quem sai da troca; RosterWork.trocasFormato.quemAceita);
   o Cancelar alteração e o Desfazer da aprovação que volta as trocas
   de antes; as trocas com uma alteração esperando trazem o
   aviso no alto e ficam sem o Editar. Editar (no rodapé, onde o JS
   dele está carregado: a página Trocas e a Escala): a aba Várias trocas em modo Editar, com o
   plano que vale hoje (trocas-varias-editar.js), no mesmo painel; na
   barra do painel, para quem pode cancelar as trocas aprovadas, o
   Cancelar a troca: deixa em branco os dias do calendário que ainda
   mudam (desligado quando não sobra nenhum). O Salvar sem nenhum dia
   confirma e cancela a troca, e o painel fica aberto, na leitura da
   troca cancelada, com o resumo por cima. Com ctx.soEditar (o Editar
   a troca da Escala, escalas-editar-troca.js), o painel abre direto no
   Editar, e sair dele fecha o painel; com ctx.escala, o Editar vai
   para o rascunho da Escala (trocas-varias-editar.js, sem rodapé
   próprio); com ctx.semRodape, a leitura fica sem as ações (na
   Escala, o painel da troca não tem rodapé).
   A pergunta pedida antes de a leitura ficar pronta (o Recusar e o
   Cancelar trocas do Calendário da página Trocas e da faixa "Esperando
   a sua resposta", que abrem o painel já nela) espera por ela.
   Expõe RosterWork.trocasPainelVarias.abrir(troca, ctx) e acao(nome, troca, ctx, botao)
   (as mesmas ações fora do painel: o cartão que abre ali mesmo)
     troca = uma troca do registro (a primeira, nas Pendências);
     ctx = o mesmo do trocas-painel ({ cpf, ehAdmin, decidir?,
     posicao?, soEditar?, escala?, semRodape?, aoMudar(), aoFechar() })
   ============================================================ */
(function () {
  'use strict';
  var RW = window.RosterWork = window.RosterWork || {};

  var atual = null;        // a troca aberta
  var partes = null;       // as partes do painel (geral-decisao)
  var registro = null;     // o registro lido do banco (os dias e o saldo)
  var btnAprovar = null;   // travado até a análise chegar
  var comEditar = false;   // o Editar onde o JS dele está carregado (a página Trocas e a Escala)
  var cancelada = false;   // o Salvar do Editar cancelou a troca: a leitura mostra a troca cancelada
  var esperando = null;    // a pergunta pedida antes de a leitura ficar pronta (a ação)
  var reabrindo = false;   // o painel reabre na troca cancelada: o aoFechar de quem abriu não roda
  var barraBotao = null;   // o Cancelar a troca da barra do Editar
  function temEditar() { return !!RW.trocasVariasEditar && !!document.getElementById('tpl-troca-varias'); }

  function P() { return RW.trocasPainel.pecas; }
  function m() { return RW.mensagens.trocas; }
  function mv() { return RW.mensagens.trocas.varias; }
  function rw(t) { return m().registroNumero(t.registro_numero, t.registro_ano); }

  /* ---------- quem é quem no registro ---------- */
  function aceiteDe(t, cpf) { return (t.aceites || []).filter(function (a) { return a.cpf === cpf; })[0] || null; }
  function quemPediu(t) { var a = (t.aceites || []).filter(function (x) { return x.papel === 'pediu'; })[0]; return a ? a.cpf : null; }
  function participa(t, cpf) { return !!cpf && !!aceiteDe(t, cpf); }
  function emAberto(t) { return t.status === 'pendente_confirmacao' || t.status === 'pendente_aprovacao'; }
  /* o registro é a alteração de outro (a lista traz o registro alterado em original) */
  function alteracao(t) { return !!t.original; }
  /* falta o aceite dele (só de quem precisa aceitar: na alteração, os dias dele mudam) */
  function aceitePendente(t, cpf) {
    var a = aceiteDe(t, cpf);
    return !!a && a.responde !== false && !a.aceito_em && (emAberto(t) || t.status === 'aprovada');
  }
  /* na Pendências (ctx.decidir) a fila já vem só com o que ele decide; nas outras, a área de qualquer militar do registro
     (pela unidade nos aceites; o banco confere troca a troca) */
  function admin(t, ctx) { return !!ctx.ehAdmin && (!!ctx.decidir || RW.trocasFormato.daMinhaArea(t)); }

  /* ---------- o corpo ---------- */
  /* uma linha por dia: quem cumpre a escala de quem e, quando não é o dia inteiro (08:00 às 08:00), o horário */
  function linhaEscala(caixa, i) {
    var linha = RW.tpl('tpl-troca-varias-escala');
    var hi = String(i.inicio || '08:00').slice(0, 5), hf = String(i.fim || '08:00').slice(0, 5);
    linha.querySelector('.decisao-caixa-data').textContent = RW.data.comDiaSemana(String(i.data).slice(0, 10));
    linha.querySelector('.decisao-caixa-extra').textContent = hi === '08:00' && hf === '08:00'
      ? mv().escalaFrase(i.cumpre, i.no_lugar_de) : mv().escalaFraseHorario(i.cumpre, i.no_lugar_de, hi, hf);
    caixa.appendChild(linha);
  }
  function caixaEscalas(t) {
    var caixa = RW.decisao.caixa({ titulo: mv().caixaEscalas, extra: P().registroEParte(t.registro_numero, t.registro_ano, t.parte_numero, t.parte_ano) });
    if (!caixa) return null;
    ((registro && registro.itens) || []).forEach(function (i) { linhaEscala(caixa, i); });
    return caixa;
  }
  /* na alteração: o que muda em relação ao registro de antes (do fn_trocas_registro: cada dia que muda e os dias iguais) */
  function caixaMuda(t) {
    var a = registro && registro.altera;
    if (!a || !Array.isArray(a.muda)) return null;
    var extra = [P().registroEParte(t.registro_numero, t.registro_ano, t.parte_numero, t.parte_ano),
                 mv().mudaNoLugar(m().registroNumero(a.numero, a.ano))].filter(Boolean).join(' · ');
    var caixa = RW.decisao.caixa({ titulo: mv().caixaMuda, extra: extra });
    if (!caixa) return null;
    a.muda.forEach(function (i) { linhaMuda(caixa, i); });
    var iguais = (a.iguais || []).map(function (d) { return RW.data.isoParaBR(String(d).slice(0, 10)).slice(0, 5); });
    if (iguais.length) {
      var fim = RW.tpl('tpl-troca-varias-iguais');
      fim.textContent = mv().mudaIguais(iguais);
      caixa.appendChild(fim);
    }
    return caixa;
  }
  /* um dia que muda: quem no lugar de quem (riscado, no dia que sai), o horário quando não é o serviço inteiro (no Muda o
     horário, também o de antes) e o selo */
  function linhaMuda(caixa, i) {
    var linha = RW.tpl('tpl-troca-varias-muda');
    var hora = function (h) { return String(h || '08:00').slice(0, 5); };
    var inteiro = hora(i.inicio) === '08:00' && hora(i.fim) === '08:00', trecho = mv().mudaTrecho(hora(i.inicio), hora(i.fim));
    var extra = linha.querySelector('.decisao-caixa-extra'), selo = linha.querySelector('.selo');
    linha.querySelector('.decisao-caixa-data').textContent = RW.data.comDiaSemana(String(i.data).slice(0, 10));
    extra.textContent = i.tipo === 'horario'
      ? mv().mudaHorario(i.cumpre, i.no_lugar_de, trecho, mv().mudaTrecho(hora(i.inicio_antes), hora(i.fim_antes)))
      : mv().mudaDia(i.cumpre, i.no_lugar_de, inteiro ? '' : trecho);
    extra.classList.toggle('decisao-caixa-extra--riscado', i.tipo === 'sai');
    selo.textContent = mv().mudaSelo[i.tipo] || '';
    selo.classList.add(i.tipo === 'sai' ? 'selo--erro' : (i.tipo === 'entra' ? 'selo--sucesso' : 'selo--alerta'));
    caixa.appendChild(linha);
  }
  function caixaAceites(t) {
    var caixa = RW.decisao.caixa({ titulo: m().caixaAceites });
    if (!caixa) return null;
    /* só quem precisa aceitar (na alteração, quem está nos dias que mudam) */
    RW.trocasFormato.quemAceita(t.aceites).forEach(function (a) {
      var q = a.aceito_em ? P().quando(a.aceito_em) : null;
      /* na alteração, quem sai da troca também aceita (papel saiu) */
      var acao = a.papel === 'saiu' ? (q ? mv().aceiteSaiu(q.dia, q.hora) : mv().aceiteSaiuPendente)
        : !q ? m().aceitePendente : (a.papel === 'pediu' ? m().aceiteSolicitou(q.dia, q.hora) : m().aceiteAceitou(q.dia, q.hora));
      P().linhaAceite(caixa, a.titulo || '', acao, q ? m().seloAceitou : m().seloAceitePendente, q ? 'selo--sucesso' : 'selo--alerta');
    });
    if (['aprovada', 'substituida', 'cancelada'].indexOf(t.status) >= 0 && t.aprovado_em) {
      var qa = P().quando(t.aprovado_em);
      P().linhaAceite(caixa, t.aprovado_por_titulo || m().aceiteAdministracao, m().aceiteAprovou(qa.dia, qa.hora), m().seloAprovou, 'selo--sucesso');
    } else if (emAberto(t)) {
      P().linhaAceite(caixa, m().aceiteAdministracao, m().aceiteAguardandoAprovacao, m().seloAceitePendente, 'selo--alerta');
    }
    return caixa;
  }
  function montarCorpo(t, ctx) {
    partes = RW.decisao.montar(RW.painel.corpo());
    if (!partes) return;
    /* as trocas que não valem mais: o que aconteceu, quando, quem e o motivo (trocas-painel-situacao.js) */
    var situacao = RW.trocasSituacao && RW.trocasSituacao.nota(t, ctx);
    if (situacao) partes.pedido.appendChild(situacao);
    if (aceitePendente(t, ctx.cpf)) partes.pedido.appendChild(P().nota(t.status === 'aprovada' ? mv().faltaAceiteAprovada : mv().faltaAceite));
    /* as trocas com uma alteração esperando (o Editar fica fechado até ela ser decidida) */
    if (t.alteracao_pendente_id) partes.pedido.appendChild(P().nota(mv().alteracaoAguardando));
    /* na alteração, o que muda: enquanto espera, no lugar das Escalas trocadas; depois de decidida, embaixo delas */
    var muda = caixaMuda(t), escalas = muda && emAberto(t) ? null : caixaEscalas(t);
    if (escalas) partes.pedido.appendChild(escalas);
    if (muda) partes.pedido.appendChild(muda);
    /* a conta que não fecha: o saldo de horas do registro (como no registro técnico) */
    ((registro && registro.saldo) || []).forEach(function (s) {
      partes.pedido.appendChild(P().nota(mv().saldoRegistro(s.deve, RW.tempo.horas(s.minutos), s.a)));
    });
    var aceites = caixaAceites(t);
    if (aceites) partes.pedido.appendChild(aceites);
  }

  /* ---------- as ações ---------- */
  /* o Desfazer da aprovação: cancela as trocas e volta a escala; na alteração, voltam a valer as trocas de antes */
  function desfazerAprovacao(t, ctx) {
    return function () {
      var espera = RW.etapas.acao('trocaCancelar', null, { doServidor: 2 });   // refaz a escala: o cartão das etapas na hora
      return RW.trocasDados.variasCancelar(t.registro_id, alteracao(t), alteracao(t) ? null : m().motivoDesfazer).then(function (res) {
        if (res && res.ok) espera.ultima();
        espera.parar();
        if (res && res.ok && ctx.aoMudar) ctx.aoMudar();
        return res;
      }).catch(function (e) { espera.parar(); throw e; });
    };
  }
  /* as perguntas no corpo do painel (o motivo): pedidas antes de a leitura ficar pronta, esperam por ela */
  var PERGUNTAS = { recusar: true, 'recusar-admin': true, cancelar: true };
  function despachar(acao, t, ctx, btn) {
    if (PERGUNTAS[acao] && !partes) { if (atual === t) esperando = acao; return; }
    var d = RW.trocasDados, reg = t.registro_id, n = rw(t), executar = P().executar, confirmar = P().confirmarEntao;
    var desfazer = { desfazer: desfazerAprovacao(t, ctx) };
    var problema = t._analise && t._analise.veredito === 'problema', altera = alteracao(t);
    if (acao === 'editar') {
      RW.painel.editar();   // o aoMudarModo('editar') abre o Editar no lugar da leitura
    } else if (acao === 'imprimir-registro') {
      RW.trocasRegistroPdf.imprimir(t.troca_id, btn);
    } else if (acao === 'aceitar') {
      confirmar(mv().confirmarAceitar(n), false, function () { executar(d.variasResponder(reg, true), btn, ctx, null, false, { chave: 'trocaAceitar' }); });
    } else if (acao === 'recusar') {
      RW.decisao.recusar(partes, function (motivo, botao) { executar(d.variasResponder(reg, false, motivo), botao, ctx, null, false, { chave: 'trocaRecusar' }); });
    } else if (acao === 'aceitar-depois') {
      confirmar(mv().confirmarAceitarDepois(n), false, function () { executar(d.aceitar(t.troca_id), btn, ctx, null, false, { chave: 'trocaAceitar' }); });
    } else if (acao === 'aprovar') {
      confirmar(problema ? m().confirmarAprovarComProblema : (altera ? mv().confirmarAprovarAlteracao : mv().confirmarAprovar(n)), problema, function () {
        executar(d.variasAprovar(reg, true), btn, ctx, desfazer, true, { chave: 'trocaAprovar' });   // aprova e refaz a escala
      });
    } else if (acao === 'aprovar-forcar') {
      confirmar(problema ? m().confirmarAprovarComProblema : (altera ? mv().confirmarForcarAlteracao : mv().confirmarForcar(n)), true, function () {
        executar(d.variasAprovar(reg, true, true), btn, ctx, desfazer, true, { chave: 'trocaAprovar' });
      });
    } else if (acao === 'cancelar-alteracao') {
      /* a alteração esperando não mexe na escala: as trocas de antes continuam */
      confirmar(mv().confirmarCancelarAlteracao, true, function () { executar(d.variasCancelar(reg), btn, ctx, null, false, { chave: 'trocaCancelarAlteracao' }); });
    } else if (acao === 'recusar-admin') {
      RW.decisao.recusar(partes, function (motivo, botao) { executar(d.variasAprovar(reg, false, false, motivo), botao, ctx, null, false, { chave: 'trocaRecusar' }); });
    } else if (acao === 'cancelar-pedido') {
      confirmar(mv().confirmarCancelar(n), true, function () { executar(d.variasCancelar(reg), btn, ctx, null, false, { chave: 'trocaCancelarPedido' }); });
    } else if (acao === 'cancelar') {
      /* as trocas aprovadas: o motivo opcional; desfaz a escala: véu */
      RW.decisao.cancelar(partes, function (motivo, botao) { executar(d.variasCancelar(reg, false, motivo), botao, ctx, null, true, { chave: 'trocaCancelar' }); }, { titulo: m().cancelarMotivo.tituloVarias });
    }
  }
  /* quem faz o quê no registro: { acao: true } (o rodapé do painel e a caixa do calendário da página Trocas usam a mesma
     regra) */
  function acoesDe(t, ctx) {
    var usar = {}, ehAdmin = admin(t, ctx), eu = ctx.cpf, pediu = !!eu && quemPediu(t) === eu;
    var cancelarPedido = alteracao(t) ? 'cancelar-alteracao' : 'cancelar-pedido';   // quem propôs a alteração cancela só ela
    if (t.status === 'pendente_confirmacao') {
      if (aceitePendente(t, eu)) { usar.aceitar = true; usar.recusar = true; }
      if (pediu) usar[cancelarPedido] = true;
      if (ehAdmin) usar['aprovar-forcar'] = true;
    } else if (t.status === 'pendente_aprovacao') {
      if (ehAdmin) { usar.aprovar = true; usar['recusar-admin'] = true; }
      if (pediu) usar[cancelarPedido] = true;
    } else if (t.status === 'aprovada') {
      if (ehAdmin) usar.cancelar = true;
      if (aceitePendente(t, eu)) usar['aceitar-depois'] = true;
    }
    usar['imprimir-registro'] = !!RW.trocasRegistroPdf && (participa(t, eu) || ehAdmin);
    /* o Editar: uma alteração por vez (com uma esperando, fica fechado) */
    usar.editar = temEditar() && ['pendente_confirmacao', 'pendente_aprovacao', 'aprovada'].indexOf(t.status) >= 0
      && !t.alteracao_pendente_id && (participa(t, eu) || ehAdmin);
    return usar;
  }
  function montarAcoes(t, ctx) {
    var rodape = RW.painel.rodape();
    btnAprovar = null;
    if (ctx.semRodape) { rodape.textContent = ''; rodape.classList.add('oculto'); return; }
    var frag = document.getElementById('tpl-troca-varias-registro-acoes').content.cloneNode(true);
    var usar = acoesDe(t, ctx);
    var espacador = frag.querySelector('[data-espacador]');
    if (espacador && !usar['imprimir-registro']) espacador.parentNode.removeChild(espacador);
    Array.prototype.forEach.call(frag.querySelectorAll('[data-acao]'), function (btn) {
      var acao = btn.getAttribute('data-acao');
      if (!usar[acao]) { btn.parentNode.removeChild(btn); return; }
      btn.addEventListener('click', function () { despachar(acao, t, ctx, btn); });
      if (acao === 'aprovar' || acao === 'aprovar-forcar') { btnAprovar = btn; btn.disabled = true; }
    });
    rodape.textContent = '';
    rodape.appendChild(frag);
    rodape.classList.toggle('oculto', rodape.children.length === 0);
  }

  /* ---------- a leitura: o pedido, as ações e, em aberto, a Análise e o "Como fica a escala" do registro ---------- */
  function carregarAnalise(t) {
    var minhas = partes;
    RW.decisao.analisando(minhas);
    RW.trocasDados.analisar(t.troca_id).then(function (r) {
      if (atual !== t) return;
      if (btnAprovar) btnAprovar.disabled = false;
      if (r && r.ok) t._analise = r;
      RW.decisao.analise(minhas, r && r.ok ? r : null, m().falhaAnalise);
    }).catch(function () {
      if (atual !== t) return;
      if (btnAprovar) btnAprovar.disabled = false;
      RW.decisao.analise(minhas, null, m().falhaAnalise);
    });
  }
  function desenharLeitura(t, ctx) {
    montarCorpo(t, ctx);
    montarAcoes(t, ctx);
    if (emAberto(t)) {
      carregarAnalise(t);
      RW.decisao.escala(partes, function () { return RW.rpc('pedido_escala_comparar', { p_tipo: 'troca', p_id: t.troca_id }); });
    }
  }

  /* ---------- o Editar: a aba Várias trocas com o plano de hoje (quem participa propõe; o admin de fora altera direto) ---------- */
  function abrirEdicao(t, ctx) {
    partes = null; btnAprovar = null;
    var podeCancelar = !!acoesDe(t, ctx).cancelar;
    RW.trocasVariasEditar.abrir(t, {
      aoSalvar: function (r) {
        RW.painel.fechar();
        if (ctx.aoMudar) ctx.aoMudar();
        if (r.log && RW.resumo) RW.resumo.abrirModal(r.log, { pagina: 'Trocas' });
      },
      /* o Salvar sem nenhum dia: só de quem cancela a troca inteira (na Escala, o Salvar dela cancela) */
      aoCancelar: podeCancelar && !ctx.escala ? function (motivo) { cancelarDoEditar(t, ctx, motivo); } : null,
      aoMudarDias: atualizarBarra,
      escala: ctx.escala || null
    });
    montarBarra(podeCancelar);
  }
  /* a barra do painel no Editar: o Cancelar a troca, para quem pode cancelar as trocas aprovadas (a mesma regra do
     Cancelar trocas da leitura, acoesDe). Deixa em branco os dias do calendário que ainda mudam (o mesmo tirar da
     lixeira de cada dia); desligado até o formulário abrir e quando não sobra dia que mude */
  function montarBarra(podeCancelar) {
    limparBarra();
    var b = podeCancelar ? RW.tpl('tpl-troca-editar-barra') : null;
    if (!b) return;
    b.disabled = true;
    b.addEventListener('click', function () { RW.trocasVariasCalendario.tirarTodos(); });
    barraBotao = b;
    var barra = RW.painel.subcabecalho();
    barra.appendChild(b);
    barra.classList.remove('oculto');
  }
  function atualizarBarra() { if (barraBotao) barraBotao.disabled = !RW.trocasVariasCalendario.temQueSai(); }
  function limparBarra() {
    barraBotao = null;
    var barra = RW.painel.subcabecalho();
    barra.textContent = '';
    barra.classList.add('oculto');
  }
  /* o Salvar do Editar sem nenhum dia (trocas-varias-editar.js já confirmou): cancela a troca inteira, com o Motivo da
     alteração; desfaz a escala: o cartão das etapas na hora. Cancelada, o painel fica aberto, na leitura da troca
     cancelada, e o resumo abre por cima */
  function cancelarDoEditar(t, ctx, motivo) {
    var espera = RW.etapas.acao('trocaCancelar', null, { doServidor: 2 });
    RW.trocasDados.variasCancelar(t.registro_id, false, motivo).then(function (r) {
      if (r && r.ok) espera.ultima();
      espera.parar();
      if (!r || !r.ok) { if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: (r && r.erro) || m().falhaAcao }); return; }
      if (ctx.aoMudar) ctx.aoMudar();
      if (r.log && RW.resumo) RW.resumo.abrirModal(r.log, { pagina: 'Trocas' });
      if (atual !== t) return;
      RW.trocasVariasEditar.encerrar();
      cancelada = true;
      RW.painel.voltarParaLeitura();
    }).catch(function () {
      espera.parar();
      if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: RW.mensagens.geral.semConexao });
    });
  }
  /* a troca cancelada, lida de novo (com a nota do cancelamento): o painel reabre nela, na leitura; sem ela, fecha */
  function mostrarCancelada(t, ctx) {
    var corpo = RW.painel.corpo(), rodape = RW.painel.rodape(), carregando = RW.painel.criarCarregando();
    corpo.textContent = '';
    rodape.textContent = '';
    rodape.classList.add('oculto');
    if (carregando) corpo.appendChild(carregando);
    RW.painel.segurar(RW.trocasSituacao.ler(t.troca_id)).then(function (nova) {
      if (atual !== t) return;
      if (!nova) { RW.painel.fechar(); return; }
      reabrindo = true;
      abrir(nova, Object.assign({}, ctx, { soEditar: false }));
      reabrindo = false;
    }).catch(function () {
      if (atual !== t) return;
      RW.painel.fechar();
    });
  }

  /* ---------- abrir: lê o registro (os dias e o saldo) e desenha; a pergunta pedida antes (esperando) abre em seguida ---------- */
  function abrir(t, ctx) {
    ctx = ctx || {};
    var situacao = RW.trocasFormato.situacao(t.status, alteracao(t)).texto;
    var subtitulo = ctx.posicao ? RW.mensagens.decisao.posicao(situacao, ctx.posicao.n, ctx.posicao.total) : situacao;
    /* o Editar onde o JS dele está carregado (a página Trocas e a Escala; ele fica carregado depois de sair delas) */
    comEditar = temEditar();
    RW.painel.abrir({
      titulo: mv().painelTitulo,
      tituloExtra: RW.mensagens.decisao.tituloPelotao(t.pelotoes),
      subtitulo: subtitulo,
      aoMudarModo: function (modo) {
        if (atual !== t) return;
        if (modo === 'editar') { abrirEdicao(t, ctx); return; }
        limparBarra();
        /* o Salvar do Editar cancelou a troca: a leitura da troca cancelada, no painel aberto */
        if (cancelada) { cancelada = false; mostrarCancelada(t, ctx); return; }
        /* aberto só para editar: sair do Editar fecha o painel */
        if (ctx.soEditar) { RW.painel.fechar(); return; }
        desenharLeitura(t, ctx);
      },
      /* o X e o Esc durante a edição: com algo mudado, confirma o descarte */
      aoTentarFechar: function () { return comEditar && RW.painel.modo() === 'editar' && RW.trocasVariasEditar.guardaFechar(); },
      aoFechar: function () {
        atual = null; partes = null; registro = null; cancelada = false; esperando = null; barraBotao = null;
        if (comEditar) RW.trocasVariasEditar.encerrar();
        if (ctx.aoFechar && !reabrindo) ctx.aoFechar();
      }
    });
    atual = t;
    registro = null;
    partes = null;
    /* ctx.soEditar (o Editar a troca, na Escala): direto no Editar, sem a leitura */
    if (ctx.soEditar && comEditar) { RW.painel.editar(); return; }
    function desenhar() {
      desenharLeitura(t, ctx);
      if (esperando && partes) { var acao = esperando; esperando = null; despachar(acao, t, ctx); }
    }
    var corpo = RW.painel.corpo(), carregando = RW.painel.criarCarregando();
    if (carregando) corpo.appendChild(carregando);
    RW.painel.segurar(RW.trocasDados.registro(t.troca_id)).then(function (r) {
      if (atual !== t) return;
      registro = r && r.ok ? r : null;
      desenhar();
    }).catch(function () {
      if (atual !== t) return;
      desenhar();
    });
  }

  RW.trocasPainelVarias = { abrir: abrir, acao: despachar, acoesDe: acoesDe };
})();
