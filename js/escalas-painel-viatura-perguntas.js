/* ============================================================
   ESCALAS — as perguntas da viatura no painel do dia (só admin), na
   caixa ao lado do item do menu do nome do posto ou do Editar, que
   fica aberto (escalas-painel-ao-lado.js: no computador, colada no
   menu; no celular, embaixo do item; o clique fora guarda, e com a
   resposta pela metade espera e marca a pergunta que falta; o X e o
   Esc desistem; o clique de novo no item fecha). No alto, a frase da
   viatura e do dia; o item já diz o que faz. A partir do dia do painel
   (o sistema já sabe, não pergunta):
   - Substituir temporariamente: a Viatura que entra (Prefixo e CNH)
     e o Período (o início é o dia do painel; o fim, datas iguais
     para só este dia; sem o fim, por tempo indeterminado, e a de
     sempre volta pelo Voltar à ...).
   - Tirar da escala temporariamente: o Período (sem o fim, fica sem
     data marcada e volta pelo Voltar à escala). Sem outra mudança
     da viatura depois, a resposta já está completa ao abrir: o
     rascunho mostra já, e o X e o Esc desistem.
   - Mudar o período (a temporária e a que está fora da escala): o
     mesmo Período, com o início e o fim de agora.
   - Mudar a viatura temporária: o Prefixo e a CNH dela (o mesmo
     período).
   - Adicionar viatura neste dia (o Editar) e o Mudar o prefixo da só
     deste dia: a Viatura (Prefixo e CNH). A nova entra com o Condutor
     e o Efetivo abertos, vazios.
   O início fica travado (para começar outro dia, o painel daquele
   dia) e os dias aparecem ao lado. O que o banco recusaria (o fim
   depois de outra mudança da viatura, o sem fim com outra mudança
   depois) fica em vermelho ou com o motivo, e o Salvar desliga. A
   resposta completa entra no rascunho ao vivo (escalas-painel-
   editar.js › aoVivo, rasc.postos pelo escalas-painel-viatura.js) e
   grava no Salvar do rodapé largo.
   API: RosterWork.escalasPainelViaturaPerguntas.abrir(acao, id, tipo, item)
   (acao: 'por-no-lugar', 'tirar', 'periodo', 'mudar-temporaria',
   'adicionar-dia' ou 'prefixo-dia'; id = a viatura, nulo no
   Adicionar; tipo, no Mudar o período: 'substituicao' ou 'fora';
   item = o item do menu, ao lado do qual a caixa abre).
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var FORMATO_PREFIXO = /^[A-Z]+-[0-9]+$/;

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function V() { return RosterWork.escalasPainelViatura; }
  function M() { return RosterWork.mensagens.escala.viatura; }
  function mostra(no, sim) { no.classList.toggle('oculto', !sim); }

  /* o código da viatura nova (o banco grava com ele: quem entra nela no mesmo rascunho já a acha) */
  function novoCodigo() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64;
    b[8] = (b[8] & 63) | 128;
    var h = [].map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }

  /* o que cada pergunta mostra e o que começa respondido. est = { prefixo, cnh, fim (dd/mm/aaaa; vazio = sem data
     marcada) }; comeco = o início do período (AAAA-MM-DD, travado) */
  function preparar(acao, id, tipo) {
    var api = ed(), iso = api.iso(), v = V(), g = id ? v.gravada(id) || {} : {};
    var viatura = id ? v.prefixoDe(id) : '', dia = RosterWork.data.diaComNome(iso);
    var c = { acao: acao, id: id, iso: iso, viatura: viatura, qual: '', ate: false, sem: false, sub: '', ajuda: '',
      est: { prefixo: '', cnh: null, fim: '' }, comeco: iso, minimo: iso, maximo: null, motivoSem: '', inicio: '' };
    var proxima = g.proxima_mudanca;
    if (acao === 'por-no-lugar') {
      c.qual = 'entra'; c.ate = true; c.sem = true; c.ajuda = 'substituicao';
      c.sub = v.texto(M().subPorNoLugar, { viatura: viatura });
    } else if (acao === 'tirar') {
      c.ate = true; c.sem = true; c.ajuda = 'fora';
      c.sub = v.texto(M().subTirar, { viatura: viatura });
    } else if (acao === 'periodo') {
      var x = tipo === 'fora' ? v.fora(id) : v.temporaria(id);
      if (!x) return null;
      c.tipo = tipo; c.atual = x; c.ate = true; c.sem = true; c.comeco = x.inicio;
      c.ajuda = tipo === 'fora' ? 'fora' : 'substituicao';
      c.sub = tipo === 'fora' ? v.texto(M().subPeriodoFora, { viatura: viatura })
        : v.texto(M().subPeriodoTemporaria, { prefixo: x.prefixo, viatura: viatura });
      c.est.fim = x.fim ? RosterWork.data.isoParaBR(x.fim) : '';
      /* a temporária não cruza com a outra que vem depois: o fim antes dela, e sem o fim não vale */
      var outra = tipo !== 'fora' ? g.outra_temporaria : null;
      if (outra && outra.inicio > iso) {
        c.maximo = outra.inicio;
        c.motivoSem = v.texto(M().fimPreciso, { viatura: viatura, data: v.diaMes(outra.inicio) });
      }
    } else if (acao === 'mudar-temporaria') {
      var t = v.temporaria(id);
      if (!t) return null;
      c.atual = t; c.qual = 'entra';
      c.est.prefixo = t.prefixo; c.est.cnh = t.cnh;
      c.sub = t.inicio === t.fim ? v.texto(M().subMudarTemporariaDia, { viatura: viatura, data: v.diaMes(t.inicio) })
        : !t.fim ? v.texto(M().subMudarTemporariaSem, { viatura: viatura, inicio: v.diaMes(t.inicio) })
          : v.texto(M().subMudarTemporaria, { viatura: viatura, inicio: v.diaMes(t.inicio), fim: v.diaMes(t.fim) });
    } else if (acao === 'adicionar-dia') {
      c.qual = 'viatura'; c.novoId = novoCodigo();
      c.sub = v.texto(M().subAdicionar, { dia: dia });
    } else if (acao === 'prefixo-dia') {
      var s = v.soDia(id);
      if (!s) return null;
      c.atual = s; c.qual = 'viatura';
      c.est.prefixo = s.prefixo; c.est.cnh = s.cnh;
      c.sub = v.texto(M().subPrefixoDia, { dia: dia });
    }
    /* o fora da escala não passa da próxima mudança da viatura (no fora gravado, a de depois da volta) */
    if (acao === 'tirar' || (acao === 'periodo' && tipo === 'fora')) {
      if (proxima) {
        c.maximo = proxima.data;
        c.motivoSem = v.texto(M().fimPreciso, { viatura: viatura, data: v.diaMes(proxima.data) });
      }
    }
    /* o que já está gravado sem data continua podendo ficar assim; com o fim preciso, a ajuda sem o "sem o fim" */
    if (c.sem) {
      if (c.atual && !c.atual.fim) c.motivoSem = '';
      if (c.motivoSem) c.ajuda += '-com-fim';
    }
    c.inicio = JSON.stringify(c.est);   // as respostas de quando abriu (o clique fora sem mexer só fecha)
    /* o Tirar sem fim já é a resposta completa: conta como mexida (o rascunho mostra já; o X e o Esc desistem) */
    if (acao === 'tirar' && !c.motivoSem) c.inicio = '';
    return c;
  }

  /* as respostas de agora: { pronto (completa), erroQual, erroAte } */
  function conferir(c) {
    var e = c.est, r = { pronto: true, erroQual: '', erroAte: '' };
    if (c.qual) {
      if (!e.prefixo) r.pronto = false;
      else if (!FORMATO_PREFIXO.test(e.prefixo)) { r.pronto = false; r.erroQual = M().prefixoInvalido; }
      else if (c.qual === 'entra' && e.prefixo === c.viatura) { r.pronto = false; r.erroQual = M().mesmoPrefixo; }
      if (!e.cnh) r.pronto = false;
    }
    if (c.ate) {
      var fim = e.fim.length === 10 ? RosterWork.data.paraISO(e.fim) : '';
      if (!e.fim) { if (!c.sem || c.motivoSem) r.pronto = false; }
      else if (!fim) { r.pronto = false; if (e.fim.length === 10) r.erroAte = M().dataInvalida; }
      else if (fim < c.minimo) { r.pronto = false; r.erroAte = V().texto(M().dataAntes, { data: V().diaMes(c.minimo) }); }
      else if (c.maximo && fim >= c.maximo) { r.pronto = false; r.erroAte = V().texto(M().dataDepois, { data: V().diaMes(c.maximo) }); }
    }
    return r;
  }

  /* o fim do Período (nulo = sem data marcada) */
  function fimDe(c) { return c.est.fim ? RosterWork.data.paraISO(c.est.fim) : null; }

  /* a resposta completa vai para o rascunho (sobre a foto de quando a caixa abriu) */
  function aplicar(c) {
    var v = V(), e = c.est, id = c.id, iso = c.iso;
    if (c.acao === 'por-no-lugar') {
      v.porOp('substituicao', id, { tipo: 'substituicao', id: null, posto_id: id, prefixo: e.prefixo, cnh: e.cnh, inicio: iso, fim: fimDe(c) });
    } else if (c.acao === 'tirar') {
      v.porOp('fora', id, { tipo: 'fora', id: null, posto_id: id, inicio: iso, fim: fimDe(c) });
    } else if (c.acao === 'periodo' || c.acao === 'mudar-temporaria') {
      var x = c.atual, tipo = c.acao === 'periodo' ? c.tipo : 'substituicao';
      var op = { tipo: tipo, id: x.id, posto_id: id, inicio: x.inicio, fim: c.acao === 'periodo' ? fimDe(c) : x.fim };
      if (tipo === 'substituicao') {
        op.prefixo = c.acao === 'mudar-temporaria' ? e.prefixo : x.prefixo;
        op.cnh = c.acao === 'mudar-temporaria' ? e.cnh : x.cnh;
      }
      /* a gravada que volta a ser como está gravada sai do rascunho */
      var g = x.id ? (tipo === 'fora' ? (v.gravada(id) || {}).fora : (v.gravada(id) || {}).temporaria) : null;
      var igual = g && g.inicio === op.inicio && (g.fim || null) === (op.fim || null)
        && (tipo === 'fora' || (g.prefixo === op.prefixo && g.cnh === op.cnh));
      v.porOp(tipo, id, igual ? null : op);
    } else if (c.acao === 'adicionar-dia') {
      v.porOp('so_no_dia', c.novoId, { tipo: 'so_no_dia', id: null, novo_id: c.novoId, unidade_id: Number(ed().unidadeId()),
        prefixo: e.prefixo, cnh: e.cnh, data: iso });
      /* o Condutor e o Efetivo abertos, vazios: quem vai entra pelo lápis */
      var r = ed().rascunho();
      ['Condutor', 'Efetivo'].forEach(function (nome) {
        r.abertas.push({ viatura_id: c.novoId, instalacao_id: null, nome_funcao: nome });
      });
    } else if (c.acao === 'prefixo-dia') {
      var s = c.atual, gs = v.gravada(id) || {};
      if (s.novo) {
        var o = v.opDe('so_no_dia', id);
        v.porOp('so_no_dia', id, Object.assign({}, o, { prefixo: e.prefixo, cnh: e.cnh }));
      } else {
        var mesma = gs.prefixo === e.prefixo && gs.cnh === e.cnh;
        v.porOp('so_no_dia', id, mesma ? null : { tipo: 'so_no_dia', id: id, prefixo: e.prefixo, cnh: e.cnh, data: iso });
      }
    }
  }

  /* a pergunta que falta (o clique fora com a resposta pela metade): a caixa dela com a borda e o fundo de erro e, sem a
     frase vermelha dela à vista, a frase de responder ou fechar embaixo. falta = { caixa, nota } */
  function marcarFalta(falta, caixa) {
    limparFalta(falta);
    falta.caixa = caixa;
    caixa.classList.add('grupo-caixa--erro');
    if (caixa.querySelector('.nota--erro:not(.oculto)')) return;
    var nota = RosterWork.tpl('tpl-escala-nota');
    if (!nota) return;
    nota.classList.add('nota--erro');
    nota.querySelector('.nota-texto').textContent = RosterWork.mensagens.escala.responderOuDesistir;
    caixa.appendChild(nota);
    falta.nota = nota;
  }
  function limparFalta(falta) {
    if (falta.caixa) falta.caixa.classList.remove('grupo-caixa--erro');
    if (falta.nota) falta.nota.remove();
    falta.caixa = null;
    falta.nota = null;
  }

  function abrir(acao, id, tipo, item) {
    var api = ed(), AL = RosterWork.escalasPainelAoLado;
    if (!item || !AL || !api.livre()) return;
    /* o clique de novo no item fecha a caixa */
    if (AL.abertoEm(item)) { AL.fechar(); return; }
    var c = preparar(acao, id || null, tipo);
    if (!c) return;
    var el = {}, falta = { caixa: null, nota: null };

    function atualizar() {
      limparFalta(falta);
      var r = conferir(c);
      mostra(el.erroQual, !!r.erroQual);
      el.erroQual.querySelector('.nota-texto').textContent = r.erroQual;
      mostra(el.erroAte, !!r.erroAte);
      el.erroAte.querySelector('.nota-texto').textContent = r.erroAte;
      /* os dias do período (datas iguais = 1 dia) */
      var n = RosterWork.data.diasNoPeriodo(c.comeco, c.est.fim.length === 10 ? RosterWork.data.paraISO(c.est.fim) : '');
      el.dias.textContent = n ? RosterWork.mensagens.geral.dias(n) : '';
      mostra(el.dias, !!n);
      /* só a resposta mexida muda o dia (a de quando abriu é o dia como está); a mexida pela metade desliga o Salvar */
      var mexida = JSON.stringify(c.est) !== c.inicio;
      if (r.pronto && mexida) api.aoVivo(function () { aplicar(c); }, false);
      else api.aoVivo(null, !r.pronto && mexida);
    }

    /* as perguntas (o molde), com as respostas ligadas */
    function montar() {
      var tela = RosterWork.tpl('tpl-escala-viatura');
      if (!tela) return null;
      var q = function (x) { return tela.querySelector(x); };
      el = {
        sub: q('.escala-viatura-sub'), qual: q('.escala-viatura-qual'), ate: q('.escala-viatura-ate'), prefixo: q('.escala-viatura-prefixo'),
        cnh: q('.escala-viatura-cnh .campo-selecao'), inicio: q('.escala-viatura-inicio'), fim: q('.escala-viatura-fim'),
        dias: q('.escala-viatura-dias'), motivoSem: q('.escala-viatura-sem-data-motivo'),
        erroQual: q('.escala-viatura-erro-qual'), erroAte: q('.escala-viatura-erro-ate')
      };
      el.sub.textContent = c.sub;
      /* Viatura que entra ou Viatura: o Prefixo e a CNH */
      mostra(el.qual, !!c.qual);
      [].forEach.call(tela.querySelectorAll('.escala-viatura-qual-rotulo'), function (t) { mostra(t, t.getAttribute('data-rotulo') === c.qual); });
      el.prefixo.value = c.est.prefixo;
      el.prefixo.addEventListener('input', function () {
        var pos = el.prefixo.selectionStart;
        el.prefixo.value = el.prefixo.value.toUpperCase();
        try { el.prefixo.setSelectionRange(pos, pos); } catch (e) {}
        c.est.prefixo = el.prefixo.value.trim();
        atualizar();
      });
      RosterWork.campos.definirSelecao(el.cnh, c.est.cnh || '');
      RosterWork.campos.ligarSelecao(el.cnh, function (valor) { c.est.cnh = valor; atualizar(); });
      /* Período: o início travado, o fim (vazio ao abrir; no Mudar o período, o de agora), a ajuda do que vale e, quando o
         sem fim não vale, o motivo */
      mostra(el.ate, c.ate);
      [].forEach.call(tela.querySelectorAll('.escala-viatura-ajuda'), function (t) { mostra(t, t.getAttribute('data-ajuda') === c.ajuda); });
      el.motivoSem.textContent = c.motivoSem;
      mostra(el.motivoSem, c.sem && !!c.motivoSem);
      el.inicio.value = RosterWork.data.isoParaBR(c.comeco);
      el.fim.value = c.est.fim;
      el.fim.setAttribute('data-minimo', c.minimo);
      RosterWork.campos.ligarData(el.fim);
      el.fim.addEventListener('input', function () { c.est.fim = el.fim.value; atualizar(); });
      return tela;
    }

    /* o clique fora: com a resposta pela metade (mexida e ainda não completa), espera e marca a pergunta que falta */
    function podeFechar() {
      var r = conferir(c);
      if (r.pronto || JSON.stringify(c.est) === c.inicio) return true;
      var e = c.est, qualFalta = !!c.qual && (!e.prefixo || !e.cnh || !!r.erroQual);
      marcarFalta(falta, qualFalta ? el.qual : el.ate);
      return false;
    }

    /* ao lado do item (geral-caixa-flutuante.js › solta, pelo escalas-painel-ao-lado.js, que começa o rascunho ao vivo) */
    var tela = montar();
    var caixa = tela ? RosterWork.caixaFlutuante.solta(tela) : null;
    if (!caixa) return;
    AL.abrir(item, caixa, {
      alinhar: caixa.querySelector('.caixa-flutuante-corpo'),
      montar: function () {
        atualizar();
        if (c.qual && !c.est.prefixo) el.prefixo.focus();
      },
      podeFechar: podeFechar
    });
  }

  window.RosterWork.escalasPainelViaturaPerguntas = { abrir: abrir };
})();
