/* ============================================================
   OP. VERÃO — o rascunho dos dias e o rodapé largo
   O que as caixas da grade mudam (op-verao-caixa.js) entra aqui, dia
   por dia (a lista inteira do dia da companhia, com os Oficiais de
   Praia), e a grade mostra na hora (op-verao-celula.js). Cada mudança
   é um passo (as da lista do Oficial de Praia e do Horário
   personalizado abertos na caixa, um só, quando ela termina; o X e o
   Esc desistem): o Desfazer e o Refazer do rodapé (também Ctrl+Z e
   Ctrl+Y) andam por eles. O rodapé largo (.op-verao-rodape, no
   escalas.html) aparece com mudança não salva e enquanto há o que
   refazer: a frase com quantas, o Cancelar (pergunta antes de
   descartar) e o Salvar, que grava os dias de cada companhia
   (op_verao_salvar → Histórico → resumo), lê a grade de novo e abre
   o resumo. Fechar ou recarregar o navegador, ou ir para outra
   página, com mudança não salva: o aviso (geral-guarda-saida).
   Na Escala (ligar com naEscala; o quadro da Operação Verão do painel
   do dia, escalas-painel-op-verao.js), o mesmo rascunho, sem o rodapé
   próprio: cada mudança avisa a Escala (rosterwork_escala_rascunho),
   cada passo entra na ordem dos passos dela (escalas-rascunho-dias.js,
   pela gaveta) e o rodapé largo dela conta, desfaz, refaz, cancela e
   salva (escalas-painel-salvar.js, pelo pedido, junto com o resto, no
   escala_painel_salvar_dias). O Mudar o horário e onde fica com um
   horário pela metade trava o Salvar (travar) até ser corrigido.
   Não cria HTML nem escreve estilo.
   RosterWork.opVeraoRascunho.{ ligar, naEscala, mudar, comecar, terminar, caixaMudou, nova, copia, contar, pedido,
   esquecer, limpar, marcarSalvando, marcado, marcarOnde, naCelula, travar, travado, gaveta }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var feitos = [];      // os passos: { cia, iso, antes (null: o gravado), depois }
  var desfeitos = [];   // os passos desfeitos, que o Refazer refaz
  var naCaixa = null;   // a lista do Oficial de Praia ou o Horário personalizado aberto: { cia, iso, antes (null: o gravado) }
  var seq = 0;          // a chave das linhas novas
  var salvando = false;
  var raiz = null;      // a página aberta (o rodapé dela)
  var escala = false;   // a página é a Escala: o rodapé, o Desfazer e o Salvar são os dela
  var trava = false;    // o Mudar o horário e onde fica com um horário pela metade: o Salvar espera
  var onde = null;      // na Escala, o dia do painel da última mudança: { unidadeId, iso, unidadeNome }

  function C() { return RW.opVeraoCelula; }
  function msg() { return RW.mensagens.opVerao; }
  function rodape() { return !escala && raiz && raiz.isConnected ? raiz.querySelector('.op-verao-rodape') : null; }
  function naEscala() { return escala && !!raiz && raiz.isConnected; }

  /* as linhas de um dia, copiadas (a caixa muda a cópia; o rascunho guarda outra) */
  function copia(linhas) { return (linhas || []).map(function (l) { return Object.assign({}, l); }); }

  /* uma linha nova: sem id, ela entra no Salvar */
  function nova(dados) {
    return Object.assign({ id: null, chave: 'novo-' + (++seq), oficial: false, cpf: null, civil_id: null, posto_id: null,
      posto_nome: null, conflito: null, condutor: null, condutor_inicio: null, condutor_fim: null, extra: false }, dados);
  }

  /* o que se grava de uma linha (para comparar com o gravado), com o cadeado do Condutor de Embarcação, o horário do
     fixado e o turno extra do guarda-vidas civil */
  function forma(l) {
    return [l.id || '', l.oficial ? 1 : 0, l.cpf || '', l.civil_id || '', l.inicio, l.fim, l.posto_id || '', l.condutor || '',
      l.condutor_inicio || '', l.condutor_fim || '', l.extra ? 1 : 0].join('|');
  }
  function iguais(a, b) {
    if (a.length !== b.length) return false;
    var fa = a.map(forma).sort(), fb = b.map(forma).sort();
    return fa.every(function (x, i) { return x === fb[i]; });
  }

  /* quantas mudanças o dia tem: cada linha que entra, sai ou muda */
  function contarDia(cia, iso) {
    var g = C().gravadas(cia, iso), a = C().linhasDoDia(cia, iso), n = 0;
    a.forEach(function (l) {
      var o = l.id ? g.filter(function (x) { return x.id === l.id; })[0] : null;
      if (!o || forma(o) !== forma(l)) n++;
    });
    g.forEach(function (o) { if (!a.some(function (l) { return l.id === o.id; })) n++; });
    return n;
  }
  function total() {
    return C().diasComRascunho().reduce(function (n, d) { return n + contarDia(d.cia, d.iso); }, 0);
  }

  /* ---------- os passos ---------- */

  /* a lista do dia vira o rascunho (igual à gravada: o rascunho sai) */
  function aplicar(cia, iso, linhas) {
    C().rascunho(cia, iso, linhas && !iguais(linhas, C().gravadas(cia, iso)) ? copia(linhas) : null);
    atualizar();
  }

  /* uma mudança da caixa: a lista nova do dia inteiro (com o comecar, o passo entra quando a caixa termina) */
  function mudar(cia, iso, linhas) {
    if (!naCaixa) guardarPasso(cia, iso, antesDe(cia, iso), linhas);
    aplicar(cia, iso, linhas);
  }
  function antesDe(cia, iso) { return C().temRascunho(cia, iso) ? copia(C().linhasDoDia(cia, iso)) : null; }
  function guardarPasso(cia, iso, antes, linhas) {
    feitos.push({ cia: String(cia), iso: iso, antes: antes, depois: copia(linhas) });
    desfeitos = [];
    /* na Escala, também na ordem dos passos dela */
    if (naEscala() && RW.escalasRascunhoDias) RW.escalasRascunhoDias.passou('op-verao', null);
  }

  /* a lista do Oficial de Praia ou o Horário personalizado abriu na caixa e terminou: o que mudou fica, como um passo só (com a caixa aberta, o Desfazer
     não liga por causa dela); desistir (o X e o Esc), o dia volta a como estava */
  function comecar(cia, iso) {
    terminar(false);
    naCaixa = { cia: cia, iso: iso, antes: antesDe(cia, iso) };
  }
  function terminar(desistir) {
    var h = naCaixa;
    naCaixa = null;
    if (!h) return;
    var linhas = C().linhasDoDia(h.cia, h.iso);
    if (iguais(linhas, h.antes || C().gravadas(h.cia, h.iso))) return;
    if (desistir) { aplicar(h.cia, h.iso, h.antes); return; }
    guardarPasso(h.cia, h.iso, h.antes, linhas);
    atualizar();
  }
  /* a caixa aberta já mudou o dia (o clique fora dela só fecha) */
  function caixaMudou() {
    return !!naCaixa && !iguais(C().linhasDoDia(naCaixa.cia, naCaixa.iso), naCaixa.antes || C().gravadas(naCaixa.cia, naCaixa.iso));
  }

  /* um passo do Desfazer (ou do Refazer); a caixa aberta termina antes, guardada. Devolve se andou */
  function voltar(desfazer) {
    terminar(false);
    var de = desfazer ? feitos : desfeitos, para = desfazer ? desfeitos : feitos;
    var p = de.pop();
    if (!p) return false;
    para.push(p);
    if (RW.opVeraoCaixa) RW.opVeraoCaixa.fechar();
    aplicar(p.cia, p.iso, desfazer ? p.antes : p.depois);
    return true;
  }

  /* ---------- o rodapé ---------- */

  /* na Escala, ela redesenha o rodapé dela, o quadro do painel e a conta */
  function atualizar() {
    if (escala) {
      if (naEscala()) window.dispatchEvent(new CustomEvent('rosterwork_escala_rascunho', { detail: { parte: 'op-verao' } }));
      return;
    }
    var el = rodape();
    if (!el) return;
    var n = total();
    el.classList.toggle('oculto', !n && !desfeitos.length);
    el.querySelector('.op-verao-rodape-texto').textContent = n ? RW.mensagens.escala.alteracoesNaoSalvas(n) : '';
    el.querySelector('.op-verao-desfazer').disabled = salvando || !feitos.length;
    el.querySelector('.op-verao-refazer').disabled = salvando || !desfeitos.length;
    el.querySelector('.op-verao-cancelar').disabled = salvando;
    el.querySelector('.op-verao-salvar').disabled = salvando || !n || trava;
  }

  /* o Cancelar: sem volta, pergunta antes (na Escala, o dela) */
  function descartar() {
    naCaixa = null;
    trava = false;
    if (RW.opVeraoCaixa) RW.opVeraoCaixa.fechar();
    C().diasComRascunho().forEach(function (d) { C().rascunho(d.cia, d.iso, null); });
    feitos = [];
    desfeitos = [];
    atualizar();
  }
  function cancelar() {
    var n = total();
    if (!n) { descartar(); return; }
    RW.confirmar({
      tipo: 'aviso', mensagem: msg().descartar(n),
      textoConfirmar: RW.mensagens.botoes.descartar, textoCancelar: RW.mensagens.botoes.continuarEditando,
      aoConfirmar: descartar
    });
  }

  /* o que vai ao banco: os dias com mudança de cada companhia, [{ unidade, dias: [{ dia, linhas }] }] (o op_verao_salvar
     de cada uma; na Escala, o p_op_verao do Salvar dela) */
  function pedido() {
    var porCia = {}, lista = [];
    C().diasComRascunho().forEach(function (d) {
      if (!porCia[d.cia]) { porCia[d.cia] = { unidade: Number(d.cia), dias: [] }; lista.push(porCia[d.cia]); }
      porCia[d.cia].dias.push({ dia: d.iso, linhas: C().linhasDoDia(d.cia, d.iso).map(function (l) {
        return { id: l.id || null, oficial: !!l.oficial, cpf: l.cpf || null, civil_id: l.civil_id || null, inicio: l.inicio,
          fim: l.fim, posto_id: l.posto_id || null, condutor: l.condutor || null, condutor_inicio: l.condutor_inicio || null,
          condutor_fim: l.condutor_fim || null, extra: !!l.extra };
      }) });
    });
    return lista;
  }

  /* o Salvar: os dias de cada companhia num pedido (quase sempre uma só; não refaz a escala: os pontinhos no Salvar e o
     cartão das etapas só se demorar); no fim, a grade lida de novo e o resumo */
  function salvar() {
    var cias = pedido(), logs = [];
    if (!cias.length || salvando || trava) return;
    if (RW.opVeraoCaixa) RW.opVeraoCaixa.fechar();
    salvando = true;
    atualizar();
    var etapas = RW.etapas.acao('opVeraoSalvar', {}, { doServidor: 1, atraso: true,
      botao: rodape() && rodape().querySelector('.op-verao-salvar') });
    function falhou(texto) {
      salvando = false;
      atualizar();
      /* a companhia que já gravou (mais de uma na tela): a grade lê de novo */
      if (logs.length) window.dispatchEvent(new CustomEvent('rosterwork_escala_recarregar'));
      etapas.parar();
      RW.avisar({ tipo: 'erro', mensagem: texto });
    }
    function fim() {
      salvando = false;
      feitos = [];
      desfeitos = [];
      atualizar();
      etapas.ultima();
      var leu = C().esperarLeitura();
      window.dispatchEvent(new CustomEvent('rosterwork_escala_recarregar'));
      /* a grade nova chegou (ou a leitura demorou demais: o que foi gravado já está na tela) */
      Promise.race([leu, new Promise(function (r) { setTimeout(r, 15000); })]).then(function () {
        etapas.parar();
        if (logs[0] && RW.resumo) RW.resumo.abrirModal(logs[0], { pagina: msg().civil.pagina });
      });
    }
    (function proxima(i) {
      if (i >= cias.length) { fim(); return; }
      var x = cias[i];
      RW.rpc('op_verao_salvar', { p_unidade: x.unidade, p_dias: x.dias }).then(function (r) {
        if (!r || !r.success) { falhou((r && r.error) || RW.mensagens.geral.falhaServidor); return; }
        x.dias.forEach(function (d) { C().gravou(String(x.unidade), d.dia); });
        if (r.log) logs.push(r.log);
        proxima(i + 1);
      }, function () { falhou(RW.mensagens.geral.semConexao); });
    })(0);
  }

  /* a página abriu (op-verao.js; a Escala, escalas.js, com opcoes.naEscala): começa limpa e liga os botões do rodapé dela
     (na Escala, os do rodapé largo dela) */
  function ligar(pagina, opcoes) {
    raiz = pagina;
    escala = !!(opcoes && opcoes.naEscala);
    feitos = [];
    desfeitos = [];
    naCaixa = null;
    salvando = false;
    trava = false;
    onde = null;
    C().limpar();
    if (escala) return;
    var el = rodape() || (pagina && pagina.querySelector('.op-verao-rodape'));
    if (!el || el.dataset.ligado) return;
    el.dataset.ligado = '1';
    el.querySelector('.op-verao-desfazer').addEventListener('click', function () { voltar(true); });
    el.querySelector('.op-verao-refazer').addEventListener('click', function () { voltar(false); });
    el.querySelector('.op-verao-cancelar').addEventListener('click', cancelar);
    el.querySelector('.op-verao-salvar').addEventListener('click', salvar);
  }

  /* o Ctrl+Z desfaz e o Ctrl+Y (ou o Ctrl+Shift+Z) refaz, fora dos campos de texto e sem janela de aviso aberta */
  document.addEventListener('keydown', function (e) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || !C() || !C().ativa() || !rodape() || salvando) return;
    var alvo = e.target;
    if (alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'TEXTAREA' || alvo.tagName === 'SELECT' || alvo.isContentEditable)) return;
    if (document.querySelector('.modal-veu--aberto')) return;
    var tecla = (e.key || '').toLowerCase();
    var desfazer = tecla === 'z' && !e.shiftKey, refazer = tecla === 'y' || (tecla === 'z' && e.shiftKey);
    if (!desfazer && !refazer) return;
    e.preventDefault();
    voltar(desfazer);
  });

  /* fechar ou recarregar o navegador, ou ir para outra página, com mudança não salva: o aviso */
  if (RW.guardaSaida) RW.guardaSaida.registrar(function () { return !!C() && C().ativa() && !!rodape() && total() > 0; });

  /* ---------- na Escala (escalas-painel-salvar.js e escalas-rascunho-dias.js) ---------- */

  /* gravou junto com o resto: a mudança fica na tela até a leitura nova chegar (e sai do rodapé já) */
  function esquecer() {
    C().diasComRascunho().forEach(function (d) { C().gravou(d.cia, d.iso); });
    feitos = [];
    desfeitos = [];
    naCaixa = null;
    trava = false;
    atualizar();
  }

  /* a borda tracejada: o dia da companhia com mudança, na unidade que mostra a Operação Verão (sem a unidade, em qualquer
     uma) */
  function marcado(uid, iso) {
    if (!naEscala()) return false;
    return C().diasComRascunho().some(function (d) {
      if (d.iso !== iso) return false;
      if (uid == null) return true;
      var s = C().doDia(uid, iso);
      return !!s && !!s.exibe && String(s.companhia_id) === String(d.cia);
    });
  }

  RW.opVeraoRascunho = { ligar: ligar, naEscala: naEscala, mudar: mudar, comecar: comecar, terminar: terminar, caixaMudou: caixaMudou,
    nova: nova, copia: copia, pedido: pedido, esquecer: esquecer, marcado: marcado,
    contar: function () { return total(); },
    limpar: descartar,
    marcarSalvando: function (sim) { salvando = !!sim; },
    /* o dia do painel em que a mudança entrou (o dia do rodapé, com o painel fechado) */
    marcarOnde: function (o) { onde = o || null; },
    naCelula: function () { return total() ? onde : null; },
    /* o Mudar o horário e onde fica com um horário pela metade (sim) e corrigido (não) */
    travar: function (sim) { if (trava === !!sim) return; trava = !!sim; atualizar(); },
    travado: function () { return trava; },
    /* para a ordem dos passos da Escala (escalas-rascunho-dias.js): dá para andar, anda um passo e, com o passo de outra
       parte, o Refazer daqui zera */
    gaveta: {
      pode: function (item, desfazer) { return !salvando && (desfazer ? feitos.length > 0 || caixaMudou() : desfeitos.length > 0); },
      andar: function (item, desfazer) { return voltar(desfazer); },
      limparRefazer: function () { desfeitos = []; }
    }
  };
})();
