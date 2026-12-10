/* ============================================================
   TROCAS — o formulário da troca (Solicitar troca e Registrar troca)
   O trocas-solicitar.js abre o painel e chama montar(). Aqui
   ficam o E-protocolo, os militares da troca (no Solicitar, o
   primeiro é quem pede; no Registrar, a lista começa vazia e o admin
   não entra), o rodapé e o envio do pedido (um registro só, com o
   Desfazer no resumo). O calendário é o trocas-varias-calendario.js;
   o resumo dia a dia, com o horário e o lápis, o
   trocas-varias-resumo.js; a Análise e a gravação do Registrar, o
   trocas-varias-registrar.js.
   No Cobrar, o devedor entra sozinho na lista quando aparece na
   unidade escolhida (o resumo põe as horas da dívida no dia dele).
   No Editar de um registro (trocas-varias-editar.js), o formulário
   abre com o plano que vale hoje (os militares, os dias com o
   horário e a Parte); o rodapé é do Editar, que recebe o pedido
   conferido (sem nenhum dia também: o Editar cancela a troca, quando
   quem edita pode). A nota dos dias que saíram: sem nenhum, o Salvar
   cancela a troca; só com os que já não mudam, eles ficam.
   No Editar a troca da Escala (editar.escala, escalas-editar-troca.js),
   o formulário abre com o que está no rascunho da Escala (estado), sem
   a Análise (a grade já mostra como fica), e cada mudança (um dia, o
   horário, a Parte quando sai do campo, o militar que sai) avisa
   escala.aoMudar, que põe o formulário no rascunho; o calendário lê os
   dias livres por escala.lerDias (com o rascunho da Escala).
   Expõe RosterWork.trocasVarias.{ montar, temDados, planoMudou, enviar, encerrar, estado, aplicar }
     estado() — o formulário agora: { pares, parte ({ numero, ano } ou null), militares }
     aplicar(estado) — o formulário passa a ter este (o Desfazer, o Refazer e o Cancelar da Escala), sem avisar de volta
     montar({ corpo, registrar, cobrar, editar, aoSolicitar, aoMudar, cancelar, aoConcluir, mesInicial, com, diaEscolhido })
       aoConcluir = depois de enviar ou registrar, no lugar de fechar o
         painel (o painel do dia da Escala volta ao dia)
       mesInicial = um dia (aaaa-mm-dd): o calendário abre no mês dele
       com = { cpf, grad, nome, unidade, unidadeId } e diaEscolhido (aaaa-mm-dd): o Registrar troca de serviço do menu do
         nome na Escala; ele já entra na lista, o campo de unidade vem com a dele e o dia vem escolhido no calendário;
         sem com, diaEscolhido e unidadeId: o do pelotão (a lista vazia, o dia escolhido e o campo com a unidade dele)
       cobrar = { cpf, minutos }
       editar = { registroId, plano, admin, botao, alteracao, aoEnviar(pares, parte, ano, botao), aoMudarDias(), escala }
         aoMudarDias = os dias mudaram (e na abertura): o Cancelar a troca da barra acompanha
         escala = { estado (o do rascunho, ou null), aoMudar(), lerDias(cpfs, inicio, fim, registrar, registroId) }
   ============================================================ */
(function () {
  'use strict';
  var RW = window.RosterWork = window.RosterWork || {};

  var est = null;          // o estado do formulário aberto

  function C() { return RW.trocasCampos; }
  function M() { return RW.mensagens.trocas.varias; }
  function Cal() { return RW.trocasVariasCalendario; }
  function Res() { return RW.trocasVariasResumo; }
  function Reg() { return RW.trocasVariasRegistrar; }
  function q(sel) { return est && est.raiz ? est.raiz.querySelector(sel) : null; }

  /* ---------- o rodapé: Cancelar e Solicitar troca (ou Registrar troca) ---------- */
  function montarRodape() {
    var rodape = RW.painel.rodape();
    rodape.textContent = '';
    var frag = document.getElementById(est.registrar ? 'tpl-troca-varias-registrar-acoes' : 'tpl-troca-varias-acoes').content.cloneNode(true);
    frag.querySelector('[data-acao="cancelar"]').addEventListener('click', est.cancelar);
    var enviarBtn = frag.querySelector(est.registrar ? '[data-acao="registrar-varias"]' : '[data-acao="solicitar-varias"]');
    enviarBtn.addEventListener('click', function () { enviar(enviarBtn); });
    if (est.registrar) Reg().iniciar(est, enviarBtn);   // a Análise trava o Registrar troca até chegar
    rodape.appendChild(frag);
    rodape.classList.remove('oculto');
  }

  /* ---------- o E-protocolo (as regras da Parte do pedido de uma troca) ---------- */
  function parteNumero() { var v = q('#tv-parte').value; return /^\d{1,7}$/.test(v) && Number(v) > 0 ? Number(v) : null; }
  function parteAno() { var v = q('#tv-parte-ano').value; return /^\d{4}$/.test(v) ? Number(v) : null; }
  function validarParte() {
    var digitada = q('#tv-parte').value.trim() !== '', ok = true;
    if (digitada && !parteNumero()) { C().marcarErro(q('#tv-parte'), RW.mensagens.trocas.novaParte); ok = false; }
    if (digitada && !parteAno()) { C().marcarErro(q('#tv-parte-ano'), RW.mensagens.trocas.novaAno); ok = false; }
    return ok;
  }

  /* ---------- os militares da troca ---------- */
  function militarDe(m, unidade) {
    return { cpf: m.cpf, nome: C().nomeMil(m), nomeGuerra: m.nome_de_guerra || '', unidade: unidade || '' };
  }
  /* o Remover tira o militar e os dias dele: só quando esses dias podem sair juntos (no Editar, o que já passou fica; no
     Editar do militar, só os dias dele, e ele continua em pelo menos um) */
  function podeRemover(m) {
    return Cal().podeTirar(est.pares.filter(function (p) { return p.trabalha === m.cpf || p.folga === m.cpf; }));
  }
  function desenharMilitares() {
    var lista = q('#tv-militares'), eu = RW.sessao.cpf();
    lista.textContent = '';
    est.militares.forEach(function (m, i) {
      var linha = RW.tpl('tpl-troca-varias-militar');
      linha.querySelector('.trocas-varias-militar-nome').textContent = m.nome;
      linha.querySelector('.trocas-varias-militar-lotacao').textContent = m.unidade;
      var remover = linha.querySelector('.trocas-varias-remover');
      /* "· você" e sem Remover: no Solicitar, o primeiro (quem pede); no Editar, o militar que edita.
         No Registrar, todos podem sair; no Editar, quem tem os dias que podem sair (podeRemover) */
      var voce = est.editar ? m.cpf === eu : (i === 0 && !est.registrar);
      if (voce) linha.querySelector('.trocas-varias-militar-voce').classList.remove('oculto');
      if (voce || !podeRemover(m)) remover.remove();
      else remover.addEventListener('click', function () { pedirRemover(m); });
      lista.appendChild(linha);
    });
  }
  /* a lista da unidade vem do banco uma vez por unidade e fica guardada */
  function carregarMilitaresDaUnidade() {
    var combo = est.combo;
    if (!est.unidadeSel) return;
    est.listaUnidade = null;
    combo.habilitar(false);
    combo.definir(RW.mensagens.trocas.modalCarregando, true);
    var unidade = est.unidadeSel;
    RW.trocasDados.militares(unidade.unidade_id, null, null, null).then(function (lista) {
      if (!est || est.unidadeSel !== unidade) return;
      est.listaUnidade = Array.isArray(lista) ? lista : [];
      combo.preencher(est.listaUnidade);
      entrarDevedor();
    }).catch(function () {
      if (!est || est.unidadeSel !== unidade) return;
      combo.habilitar(false);
      combo.definir(RW.mensagens.trocas.modalCarregarFalha, true);
      if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: RW.falha.frase(RW.mensagens.geral.falhaCarregar) });
    });
  }
  /* cobrança: o devedor entra sozinho assim que aparece na unidade escolhida (uma vez só) */
  function entrarDevedor() {
    if (!est.cobrar || est.cobrar.entrou) return;
    var devedor = est.listaUnidade.filter(function (m) { return m && m.cpf === est.cobrar.cpf; })[0];
    if (!devedor) return;
    est.cobrar.entrou = true;
    adicionar(devedor);
  }
  /* refaz o campo com a lista guardada, sem ir ao banco: quem está na troca fica de fora */
  function atualizarMilitaresDaUnidade() { if (est.listaUnidade) est.combo.preencher(est.listaUnidade); }
  /* escolher já adiciona: o campo volta para "Selecione", pronto para o próximo */
  function adicionar(mil) {
    var novo = militarDe(mil, est.unidadeSel ? est.unidadeSel.nome : '');
    est.militares.push(novo);
    desenharMilitares();
    atualizarMilitaresDaUnidade();   // quem entrou sai da lista
    q('#tv-anuncio').textContent = M().entrou(novo.nome);
    if (!(RW.celular && RW.celular())) q('#tv-militar').focus();   // no computador o cursor fica no campo; no celular a lista só fecha
    Cal().recarregar();
  }
  function remover(m) {
    est.militares = est.militares.filter(function (x) { return x.cpf !== m.cpf; });
    est.pares = est.pares.filter(function (p) { return p.trabalha !== m.cpf && p.folga !== m.cpf; });
    desenharMilitares();
    atualizarMilitaresDaUnidade();
    Cal().recarregar();
    Res().agendar();
    diasMudaram();
  }
  /* com dias marcados, pergunta antes: os dias dele saem junto */
  function pedirRemover(m) {
    var n = est.pares.filter(function (p) { return p.trabalha === m.cpf || p.folga === m.cpf; }).length;
    if (!n || !RW.confirmar) { remover(m); return; }
    RW.confirmar({
      tipo: 'aviso', mensagem: M().removerComDias(m.nome, n),
      textoConfirmar: RW.mensagens.botoes.remover, textoCancelar: RW.mensagens.botoes.cancelar,
      aoConfirmar: function () { remover(m); }
    });
  }
  function ligarAdicionar() {
    /* a unidade do campo: a do militar do menu do nome, a do pelotão da Escala, ou a de quem está logado */
    var lotacao = est.com && est.com.unidadeId ? Number(est.com.unidadeId) : est.unidadeInicial ? Number(est.unidadeInicial)
      : RW.sessao.perfil() ? RW.sessao.perfil().lotacao_id : null;
    est.combo = C().comboMilitar(q('#tv-militar'), q('#tv-militar-menu'), {
      atual: function () { return null; },   // nada fica escolhido no campo: quem é escolhido entra na troca
      aoEscolher: adicionar,
      ignorar: function () { return [RW.sessao.cpf()].concat(est.militares.map(function (m) { return m.cpf; })); }   // quem está logado (no Registrar, o admin não entra) e quem já está na troca
    });
    est.combo.habilitar(false);
    est.combo.definir(RW.mensagens.trocas.modalUnidadeAntes, true);
    var meu = est;
    C().carregarGrupo(lotacao).then(function (grupo) {
      if (est !== meu) return;
      var propria = C().preencherUnidades(q('#tv-unidade-menu'), q('#tv-unidade'), grupo, lotacao, function (u) {
        est.unidadeSel = u;
        carregarMilitaresDaUnidade();
      });
      if (propria) { est.unidadeSel = propria; carregarMilitaresDaUnidade(); }
    });
  }

  /* ---------- o envio: um registro só; o resumo do banco com o Desfazer (apaga o pedido inteiro) ---------- */
  function enviar(btn) {
    if (!validarParte()) { if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: RW.mensagens.geral.camposCorrigir }); return; }
    if (!est.pares.length && !est.editar) { if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: M().semDias }); return; }
    var parte = parteNumero(), ano = parte ? parteAno() : null, aoSolicitar = est.aoSolicitar, aoMudar = est.aoMudar, aoConcluir = est.aoConcluir;
    if (est.registrar) { Reg().registrar(parte, ano); return; }   // confirma e grava já aprovado (trocas-varias-registrar.js)
    if (est.editar) { est.editar.aoEnviar(est.pares.slice(), parte, ano, btn); return; }   // o Editar grava (trocas-varias-editar.js)
    /* os pontinhos no botão na hora e o cartão das etapas só se passar de 1,5 s */
    var espera = RW.etapas.acao('trocaSolicitarVarias', null, { doServidor: 1, botao: btn, atraso: true });
    RW.trocasDados.variasSolicitar(est.pares, parte, ano).then(function (r) {
      espera.parar();
      if (!r || !r.ok) { if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: (r && r.erro) || RW.mensagens.trocas.falhaAcao }); return; }
      if (aoConcluir) aoConcluir(); else RW.painel.fechar();
      if (aoSolicitar) aoSolicitar();
      if (!r.log || !RW.resumo) return;
      RW.resumo.abrirModal(r.log, {
        pagina: 'Trocas',
        desfazer: function () {
          return RW.trocasDados.variasCancelar(r.registro_id, true).then(function (res) {
            if (res && res.ok && aoMudar) aoMudar();
            return res;
          });
        }
      });
    }).catch(function () {
      espera.parar();
      if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: RW.mensagens.geral.semConexao });
    });
  }

  /* ---------- o Editar: o plano que vale hoje e o que mudou desde que abriu ---------- */
  function eu() {
    var u = RW.sessao.perfil();
    return militarDe({ cpf: RW.sessao.cpf(), grau_abreviacao: u && u.grau_abreviacao, nome_de_guerra: u && u.nome_de_guerra },
                     (u && u.lotacao_path) ? u.lotacao_path.split(' / ').pop() : '');
  }
  /* os militares do plano; o militar que edita vem primeiro (e entra, se saiu dos dias) */
  function militaresDoPlano(plano) {
    var lista = (plano.militares || []).map(function (m) { return militarDe(m, m.unidade); });
    if (!plano.participa) return lista;
    var meu = RW.sessao.cpf();
    var outros = lista.filter(function (m) { return m.cpf !== meu; });
    return [lista.filter(function (m) { return m.cpf === meu; })[0] || eu()].concat(outros);
  }
  /* cada dia com o horário (vazio = o serviço inteiro): mudar só o horário também é mudar o plano */
  function chaveDe(pares) {
    return pares.map(function (p) { return [p.data, p.trabalha, p.folga, p.inicio || '', p.fim || ''].join('|'); }).sort().join(',');
  }
  function chavePares() { return chaveDe(est.pares); }
  function chaveParte() { var n = q('#tv-parte').value.trim(); return n ? n + '/' + q('#tv-parte-ano').value.trim() : ''; }
  function chaveMilitares() { return est.militares.map(function (m) { return m.cpf; }).sort().join(','); }
  function chaveTudo() { return chavePares() + '#' + chaveParte() + '#' + chaveMilitares(); }
  /* os dias mudaram desde que o Editar abriu (só aí a escala muda e a Análise faz sentido) */
  function planoMudou() { return !!est && !!est.editar && chavePares() !== est.editar.paresAntes; }
  /* os dias mudaram no Editar: a nota dos dias que saíram (sem nenhum, o Salvar cancela a troca; só os que já não mudam,
     eles ficam) e o aviso a quem acompanha */
  function diasMudaram() {
    if (!est || !est.editar) return;
    var semDias = !est.pares.length, soTravados = !semDias && planoMudou() && !Cal().temQueSai();
    q('#tv-nota-sem-dias').classList.toggle('oculto', !semDias);
    q('#tv-nota-so-travados').classList.toggle('oculto', !soTravados);
    if (est.editar.aoMudarDias) est.editar.aoMudarDias();
    avisarMudanca();
  }
  /* no Editar a troca da Escala: a mudança vai para o rascunho (não na abertura nem no que veio dele) */
  function avisarMudanca() {
    var e = est && est.editar;
    if (e && e.escala && e.pronto && !e.aplicando) e.escala.aoMudar();
  }

  /* ---------- o rascunho da Escala: o formulário agora e o que volta dele ---------- */
  function copiaPar(p) { return { data: p.data, trabalha: p.trabalha, folga: p.folga, inicio: p.inicio || null, fim: p.fim || null }; }
  function copiaMilitar(m) { return { cpf: m.cpf, nome: m.nome, nomeGuerra: m.nomeGuerra, unidade: m.unidade }; }
  function parteDe(p) { return p && p.numero ? { numero: Number(p.numero), ano: Number(p.ano) } : null; }
  function preencherParte(parte) {
    q('#tv-parte').value = parte ? String(parte.numero) : '';
    q('#tv-parte-ano').value = String(parte ? parte.ano : new Date().getFullYear());
  }
  function estado() {
    if (!est) return null;
    return { pares: est.pares.map(copiaPar), parte: est.editar ? est.editar.ultimaParte : null, militares: est.militares.map(copiaMilitar) };
  }
  function aplicar(e) {
    if (!est || !est.editar || !e) return;
    est.editar.aplicando = true;
    est.pares = (e.pares || []).map(copiaPar);
    est.militares = e.militares ? e.militares.map(copiaMilitar) : militaresDoPlano(est.editar.plano);   // sem eles, os do plano
    est.editar.ultimaParte = parteDe(e.parte);
    preencherParte(est.editar.ultimaParte);
    desenharMilitares();
    atualizarMilitaresDaUnidade();
    Cal().recarregar();
    Res().agendar();
    diasMudaram();
    est.editar.aplicando = false;
  }
  /* a Parte vai para o rascunho quando sai do campo, só inteira (pela metade, o campo mostra o erro) */
  function ligarParteNaEscala() {
    ['#tv-parte', '#tv-parte-ano'].forEach(function (sel) {
      q(sel).addEventListener('change', function () {
        if (!est || !validarParte()) return;
        var n = parteNumero();
        est.editar.ultimaParte = n ? { numero: n, ano: parteAno() } : null;
        avisarMudanca();
      });
    });
  }

  /* ---------- montar, dados e encerrar ---------- */
  function montar(opcoes) {
    var raiz = RW.tpl('tpl-troca-varias');
    if (!raiz) return;
    var registrar = !!opcoes.registrar, ed = opcoes.editar || null, com = registrar && !ed ? opcoes.com || null : null;
    opcoes.corpo.appendChild(raiz);
    var plano = ed ? ed.plano : null;
    /* no Editar, o plano de hoje; na Escala, o formulário abre com o que está no rascunho (escala.estado) */
    var paresPlano = plano ? (plano.dias || []).map(function (d) {
      return { data: String(d.data).slice(0, 10), trabalha: d.trabalha, folga: d.folga, inicio: d.inicio || null, fim: d.fim || null };
    }) : [];
    var militaresPlano = plano ? militaresDoPlano(plano) : null;
    var doRascunho = ed && ed.escala ? ed.escala.estado : null;
    est = {
      raiz: raiz, corpo: opcoes.corpo, registrar: registrar, aoSolicitar: opcoes.aoSolicitar, aoMudar: opcoes.aoMudar, cancelar: opcoes.cancelar,
      aoConcluir: opcoes.aoConcluir || null, mesInicial: opcoes.mesInicial || null,
      /* no Solicitar, quem pede já entra; no Registrar, a lista começa vazia (ou com o militar do menu do nome); no
         Editar, o plano de hoje */
      militares: plano ? (doRascunho && doRascunho.militares ? doRascunho.militares.map(copiaMilitar) : militaresPlano)
        : (registrar ? (com ? [militarDe({ cpf: com.cpf, grau_abreviacao: com.grad, nome_de_guerra: com.nome }, com.unidade)] : []) : [eu()]),
      com: com,
      unidadeInicial: registrar && !ed ? opcoes.unidadeId || null : null,
      escolhido: registrar && !ed && opcoes.diaEscolhido ? { dia: opcoes.diaEscolhido, cpf: com ? com.cpf : null, feito: false } : null,
      pares: doRascunho ? doRascunho.pares.map(copiaPar) : paresPlano,
      combo: null, unidadeSel: null, listaUnidade: null, mes: null, ensaio: null,
      cobrar: opcoes.cobrar ? { cpf: opcoes.cobrar.cpf, minutos: opcoes.cobrar.minutos || 0, entrou: false, aplicada: false } : null,
      editar: ed ? { registroId: ed.registroId, admin: !!ed.admin, aoEnviar: ed.aoEnviar, aoMudarDias: ed.aoMudarDias || null,
                     desde: String(plano.editavel_desde).slice(0, 10), plano: plano, escala: ed.escala || null, pronto: false, aplicando: false,
                     ultimaParte: parteDe(doRascunho ? doRascunho.parte : plano.parte), aoMudarHorario: avisarMudanca } : null
    };
    /* a Análise (ensaio no banco): no Registrar, do registro novo; no Editar do administrador de fora, da alteração (não na
       Escala: a grade já mostra como fica) */
    if (registrar) est.ensaio = function () { return RW.trocasDados.variasRegistrar(est.pares, null, null, true); };
    else if (ed && ed.admin && !ed.escala) est.ensaio = function () { return RW.trocasDados.variasEditar(ed.registroId, est.pares, null, null, true); };
    RW.trocasSolicitar.formulario.mostrarModo(raiz, ed ? 'editar' : (registrar ? 'registrar' : 'solicitar'));   // os textos de cada modo
    if (ed) {
      /* o primeiro dia que muda (o militar, amanhã; o administrador de fora, 7 dias atrás) */
      q('#tv-nota-desde').textContent = q('#tv-nota-so-travados-desde').textContent = RW.data.isoParaBR(est.editar.desde).slice(0, 5);
      /* o militar que edita: muda só os dias em que está; nas trocas aprovadas, as de antes valem até a aprovação */
      q('#tv-nota-militar').classList.toggle('oculto', !!ed.admin);
      q('#tv-nota-militar-antes').classList.toggle('oculto', !ed.alteracao);
      if (est.ensaio) Reg().iniciar(est, ed.botao);   // a Análise trava o Salvar até chegar
    } else {
      montarRodape();
    }
    /* as chaves do plano de hoje (o que mudou, nas notas e no descarte), com a Parte dele nos campos */
    preencherParte(parteDe(plano && plano.parte));
    if (est.editar) {
      est.editar.paresAntes = chaveDe(paresPlano);
      est.editar.tudoAntes = chaveDe(paresPlano) + '#' + chaveParte() + '#' + militaresPlano.map(function (m) { return m.cpf; }).sort().join(',');
      preencherParte(est.editar.ultimaParte);
    }
    RW.trocasSolicitar.formulario.ligarSoNumeros(q('#tv-parte'));
    RW.trocasSolicitar.formulario.ligarSoNumeros(q('#tv-parte-ano'));
    RW.trocasSolicitar.formulario.ligarLimpezaErros(raiz);
    if (ed && ed.escala) ligarParteNaEscala();
    Res().iniciar(est);
    /* antes dos militares: o calendário diz qual dia pode sair; os dias mudaram, o resumo e o Remover de cada militar
       acompanham */
    Cal().iniciar(est, function () { Res().agendar(); desenharMilitares(); diasMudaram(); });
    desenharMilitares();
    ligarAdicionar();
    if (est.editar) { Res().agendar(); diasMudaram(); est.editar.pronto = true; }   // o resumo do plano de hoje (ou o do rascunho)
  }
  /* há algo preenchido? (o X, o Esc, o Cancelar e o navegador pedem para descartar); no Editar, algo mudou */
  function temDados() {
    if (!est) return false;
    if (est.editar) return chaveTudo() !== est.editar.tudoAntes;
    return est.pares.length > 0 || est.militares.length > (est.registrar ? (est.com ? 1 : 0) : 1) || !!(q('#tv-parte') && q('#tv-parte').value.trim());
  }
  function encerrar() {
    if (Res()) Res().encerrar();
    if (Cal()) Cal().encerrar();
    if (Reg()) Reg().encerrar();
    est = null;
  }

  RW.trocasVarias = { montar: montar, temDados: temDados, planoMudou: planoMudou, enviar: enviar, encerrar: encerrar, estado: estado, aplicar: aplicar };
})();
