/* ============================================================
   ESCALAS — a viatura no painel do dia (só quem edita o dia): o
   que muda nela por um tempo, sem passar pela Distribuição.
   - O menu do nome do posto (escalas-painel-editar.js ›
     montarTituloPosto, partes): na viatura da unidade, o
     Temporariamente (Substituir temporariamente e Tirar da escala temporariamente);
     na temporária (no lugar de outra), o Mudar o período, o Mudar a
     viatura temporária e o Voltar à de sempre; na que está fora da
     escala (a caixa fechada no fim das viaturas, caixasFora), o
     Mudar o período e o Voltar à escala; na só deste dia (o
     Adicionar viatura neste dia), o Mudar o prefixo e o Remover
     deste dia, no Neste dia. O Para sempre fica só na viatura da
     unidade. O que o banco recusaria fica apagado, com o motivo
     embaixo.
   - O selo ao lado do nome (Temporária até ou desde, Fora da escala
     até ou desde, Só neste dia) e, na temporária, o "No lugar da ..."
     embaixo (marcas). Sem o fim, a temporária e o fora valem por
     tempo indeterminado.
   - O rascunho do Dia guarda as mudanças em rasc.postos, no formato
     das mudanças dos postos da Distribuição (o mesmo código no
     banco, nova_distribuicao_salvar): { tipo (substituicao, fora ou
     so_no_dia), id (a gravada; nulo = nova), posto_id, prefixo, cnh,
     inicio, fim, excluir; na só deste dia, novo_id (o código dela,
     escolhido aqui: quem entra nela no mesmo rascunho já a acha),
     unidade_id e data }. Uma por viatura e tipo. O Voltar e o
     Remover deste dia são um clique: a nova sai do rascunho, a
     gravada que começou no dia é cancelada e a de antes termina no
     dia anterior. Os itens com perguntas levam a setinha e abrem as
     perguntas ao lado deles (escalas-painel-viatura-perguntas.js).
   O estado da tela vem da leitura à vista (a prévia já com o
   rascunho, postos_situacao); o código da gravada, da leitura
   gravada.
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function pecas() { return RosterWork.escalasPainel.pecas; }
  function M() { return RosterWork.mensagens.escala.viatura; }
  function P() { return RosterWork.escalasPainelViaturaPerguntas; }
  function texto(modelo, v) { return modelo.replace(/\{(\w+)\}/g, function (_, k) { return v[k] != null ? v[k] : ''; }); }
  function diaMes(iso) { var p = String(iso || '').slice(0, 10).split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
  function somarDias(iso, n) {
    var p = String(iso).split('-');
    return RosterWork.data.paraIsoDeData(new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + n));
  }
  /* as mudanças dos postos com data voltam no máximo 7 dias (o banco trava antes) */
  function limite() { return somarDias(RosterWork.data.paraIsoDeData(new Date()), -7); }

  /* ---------- a situação da viatura no dia ---------- */

  function situacoes(dados) { return (dados && dados.postos_situacao) || []; }
  function achar(dados, id) { return situacoes(dados).filter(function (s) { return s.id === id; })[0] || null; }
  /* na leitura à vista (a prévia, com o rascunho) e na gravada */
  function naTela(id) { return achar(ed().dados(), id); }
  function gravada(id) { return achar(ed().gravado(), id); }
  /* o prefixo de sempre da viatura */
  function prefixoDe(id) { var s = gravada(id) || naTela(id); return s ? s.prefixo : ''; }

  /* ---------- o rascunho (rasc.postos) ---------- */

  function ops() { var r = ed().rascunho(); return (r && r.postos) || []; }
  function chaveOp(o) { return o.tipo + '|' + (o.tipo === 'so_no_dia' ? (o.id || o.novo_id) : o.posto_id); }
  function opDe(tipo, id) { return ops().filter(function (o) { return chaveOp(o) === tipo + '|' + id; })[0] || null; }
  /* põe (ou troca) a mudança da viatura no rascunho; sem op, tira */
  function porOp(tipo, id, op) {
    var r = ed().rascunho();
    if (!r) return;
    r.postos = r.postos.filter(function (o) { return chaveOp(o) !== tipo + '|' + id; });
    if (op) r.postos.push(op);
  }

  /* a temporária que cobre o dia, como o rascunho a deixa: { id (a gravada; nulo = nova), prefixo, cnh, inicio, fim
     (nulo = por tempo indeterminado) } */
  function temporaria(id) {
    var iso = ed().iso(), o = opDe('substituicao', id);
    if (o) return o.excluir || !(o.inicio <= iso && (!o.fim || iso <= o.fim)) ? null : { id: o.id, prefixo: o.prefixo, cnh: o.cnh, inicio: o.inicio, fim: o.fim || null };
    var t = (gravada(id) || {}).temporaria;
    return t ? { id: t.id, prefixo: t.prefixo, cnh: t.cnh, inicio: t.inicio, fim: t.fim } : null;
  }
  /* o fora da escala que cobre o dia: { id, inicio, fim (nulo = sem data marcada) } */
  function fora(id) {
    var iso = ed().iso(), o = opDe('fora', id);
    if (o) return o.excluir || o.inicio > iso || (o.fim && o.fim < iso) ? null : { id: o.id, inicio: o.inicio, fim: o.fim || null };
    var g = gravada(id);
    return g && g.estado === 'Inativo' && g.fora ? { id: g.fora.id, inicio: g.fora.inicio, fim: g.fora.fim || null } : null;
  }
  /* a viatura só deste dia: { id, novo (só no rascunho), prefixo, cnh } */
  function soDia(id) {
    var o = opDe('so_no_dia', id);
    if (o) return o.excluir ? null : { id: id, novo: !o.id, prefixo: o.prefixo, cnh: o.cnh };
    var g = gravada(id);
    return g && g.so_neste_dia ? { id: id, novo: false, prefixo: g.prefixo, cnh: g.cnh } : null;
  }

  /* o Voltar à de sempre e o Voltar à escala (um clique): a nova sai do rascunho; a gravada que começou no dia é
     cancelada e a de antes termina no dia anterior */
  function voltar(tipo, id) {
    var iso = ed().iso(), x = tipo === 'fora' ? fora(id) : temporaria(id);
    if (!x) return;
    ed().mudar(function () {
      if (!x.id) { porOp(tipo, id, null); return; }
      if (x.inicio >= iso) { porOp(tipo, id, { tipo: tipo, id: x.id, posto_id: id, excluir: true }); return; }
      var op = { tipo: tipo, id: x.id, posto_id: id, inicio: x.inicio, fim: somarDias(iso, -1) };
      if (tipo === 'substituicao') { op.prefixo = x.prefixo; op.cnh = x.cnh; }
      porOp(tipo, id, op);
    });
  }
  /* o Remover deste dia (um clique): a nova sai do rascunho com os lugares abertos nela; a gravada sai do dia */
  function removerDia(id) {
    var s = soDia(id), iso = ed().iso();
    if (!s) return;
    ed().mudar(function () {
      if (s.novo) {
        porOp('so_no_dia', id, null);
        var r = ed().rascunho();
        r.abertas = r.abertas.filter(function (a) { return a.viatura_id !== id; });
        return;
      }
      porOp('so_no_dia', id, { tipo: 'so_no_dia', id: id, excluir: true, data: iso });
    });
  }

  /* ---------- o menu do nome do posto ---------- */

  /* o item apagado, com o motivo embaixo (o banco recusaria) */
  function apagar(item, motivo) {
    if (!item || !motivo) return;
    pecas().itemInativo(item, true);
    var m = item.querySelector('.escala-posto-menu-motivo');
    if (m) { m.textContent = motivo; m.classList.remove('oculto'); }
  }
  /* tira as partes sem item e os traços que sobram (no começo, no fim ou dois seguidos) */
  function limpar(partes) {
    [].forEach.call(partes.querySelectorAll('.escala-posto-menu-parte'), function (p) {
      if (!p.querySelector('.dropdown-item')) p.remove();
    });
    var anterior = null;
    [].slice.call(partes.children).forEach(function (no) {
      var traco = no.classList.contains('escala-posto-menu-traco');
      if (traco && (!anterior || anterior.classList.contains('escala-posto-menu-traco'))) { no.remove(); return; }
      anterior = no;
    });
    if (anterior && anterior.classList.contains('escala-posto-menu-traco')) anterior.remove();
  }

  /* as partes da viatura no menu do nome (o molde #tpl-escala-posto-menu): o Editar os militares e só os itens que valem
     para ela, com os cliques. posto = o da leitura ({ id, nome, no_lugar_de, funcoes }); naCaixaFora = a caixa fechada da
     que está fora da escala */
  function partes(molde, posto, naCaixaFora) {
    var id = posto.id, iso = ed().iso(), g = gravada(id) || {};
    var so = !naCaixaFora && (!!(naTela(id) || {}).so_neste_dia || !!soDia(id));
    var fo = naCaixaFora ? fora(id) : null;
    var temp = !so && !fo ? temporaria(id) : null;
    var valem = so ? ['prefixo-dia', 'remover-dia']
      : fo ? ['periodo', 'voltar-escala', 'prefixo', 'remover']
        : temp ? ['periodo', 'mudar-temporaria', 'voltar-viatura']
          : ['por-no-lugar', 'tirar', 'prefixo', 'remover'];
    [].forEach.call(molde.querySelectorAll('[data-acao]'), function (b) {
      if (valem.indexOf(b.getAttribute('data-acao')) < 0) b.remove();
    });
    /* a que está fora da escala não tem o Editar os militares (ninguém nela) */
    if (naCaixaFora) [].forEach.call(molde.querySelectorAll('[data-parte="dia"] .dropdown-item'), function (b) { b.remove(); });
    limpar(molde);
    function item(acao) { return molde.querySelector('[data-acao="' + acao + '"]'); }
    /* o item apagado não faz nada; fn recebe o item (o molde já está vazio na hora do clique: os itens foram para o
       menu) */
    function aoClicar(acao, fn) {
      var b = item(acao);
      if (b) b.addEventListener('click', function () { if (!b.classList.contains('dropdown-item--inativo') && ed().livre()) fn(b); });
    }

    /* o que o banco recusaria: outra temporária ainda não terminou (só uma por vez); outra mudança marcada no dia; o fim
       antes do limite das edições; alguém na viatura só deste dia */
    var outra = g.outra_temporaria;
    if (outra) apagar(item('por-no-lugar'), outra.inicio === outra.fim
      ? texto(M().jaEntraDia, { prefixo: outra.prefixo, data: diaMes(outra.inicio) })
      : !outra.fim ? texto(M().jaEntraSem, { prefixo: outra.prefixo, inicio: diaMes(outra.inicio) })
        : texto(M().jaEntra, { prefixo: outra.prefixo, inicio: diaMes(outra.inicio), fim: diaMes(outra.fim) }));
    if (g.mudanca_no_dia) apagar(item('tirar'), texto(M().outraMudanca, { viatura: g.prefixo, data: diaMes(iso) }));
    var trava = texto(M().limite, { data: diaMes(limite()) });
    if (temp && temp.id && temp.inicio < iso && somarDias(iso, -1) < limite()) apagar(item('voltar-viatura'), trava);
    if (fo && fo.id && fo.inicio < iso && somarDias(iso, -1) < limite()) apagar(item('voltar-escala'), trava);
    var comGente = (posto.funcoes || []).some(function (f) { return (f.militares || []).length > 0; });
    if (comGente) apagar(item('remover-dia'), M().comGente);
    var titular = molde.querySelector('.escala-posto-menu-titular');
    if (titular) titular.textContent = prefixoDe(id) || posto.no_lugar_de || '';

    ['por-no-lugar', 'tirar', 'mudar-temporaria', 'prefixo-dia'].forEach(function (acao) {
      aoClicar(acao, function (b) { P().abrir(acao, id, null, b); });
    });
    aoClicar('periodo', function (b) { P().abrir('periodo', id, fo ? 'fora' : 'substituicao', b); });
    aoClicar('voltar-viatura', function () { voltar('substituicao', id); });
    aoClicar('voltar-escala', function () { voltar('fora', id); });
    aoClicar('remover-dia', function () { removerDia(id); });
    /* o Para sempre abre a Distribuição na viatura (escalas-painel-editar.js › abrirNaDistribuicao) */
    ['prefixo', 'remover'].forEach(function (acao) {
      aoClicar(acao, function () { ed().naDistribuicao(acao, { id: id }); });
    });
  }

  /* ---------- o selo e o "No lugar da ..." ---------- */

  /* a linha do título da caixa (a do menu, ou uma nova em volta do nome, para quem só lê) */
  function linhaDoTitulo(caixa) {
    var linha = caixa.querySelector('.escala-posto-titulo');
    if (linha) return linha;
    var rotulo = caixa.querySelector('.rotulo-secao');
    linha = rotulo ? RosterWork.tpl('tpl-escala-posto-titulo') : null;
    if (!linha) return null;
    var vazio = linha.querySelector('.escala-posto-vazio');
    if (vazio) vazio.remove();
    caixa.insertBefore(linha, rotulo);
    linha.appendChild(rotulo);
    return linha;
  }
  /* o selo logo depois do nome (com o menu, dentro do botão do título, antes do lápis) */
  function porSelo(caixa, selo) {
    var linha = selo ? linhaDoTitulo(caixa) : null;
    var rotulo = linha && linha.querySelector('.rotulo-secao');
    if (rotulo) rotulo.insertAdjacentElement('afterend', selo);
  }
  /* a temporária: o selo "Temporária até ..." (por tempo indeterminado, "Temporária desde ...") e, embaixo do nome,
     "No lugar da ..."; a só deste dia: o selo */
  function marcas(caixa, posto) {
    if (!posto || posto.tipo !== 'viatura') return;
    var selo = null, situacao = naTela(posto.id) || {}, desde = (situacao.temporaria || {}).inicio;
    if (situacao.so_neste_dia) selo = RosterWork.tpl('tpl-escala-viatura-selo-dia');
    else if (posto.no_lugar_de && (posto.substituida_ate || desde)) {
      selo = RosterWork.tpl('tpl-escala-viatura-selo');
      if (selo) selo.textContent = posto.substituida_ate ? texto(M().seloTemporaria, { data: diaMes(posto.substituida_ate) })
        : texto(M().seloTemporariaDesde, { data: diaMes(desde) });
    }
    porSelo(caixa, selo);
    if (!posto.no_lugar_de) return;
    var no = RosterWork.tpl('tpl-escala-posto-no-lugar');
    if (!no) return;
    no.textContent = texto(M().noLugarDa, { prefixo: posto.no_lugar_de });
    var ancora = caixa.querySelector('.escala-posto-titulo') || caixa.querySelector('.rotulo-secao');
    if (ancora) ancora.insertAdjacentElement('afterend', no);
  }

  /* ---------- a caixa fechada da viatura fora da escala ---------- */

  /* as viaturas fora da escala no dia (só para quem edita), cada uma numa caixa só com o título: o nome, com o menu, e o
     selo "Fora da escala até ..." (sem o fim, "desde ...") */
  function caixasFora(dados) {
    if (!ed().lista.editavel()) return [];
    return situacoes(dados).filter(function (s) { return s.estado === 'Inativo'; }).map(function (s) {
      var caixa = RosterWork.painel.criarCaixa(s.prefixo);
      if (!caixa) return null;
      var posto = { id: s.id, tipo: 'viatura', nome: s.prefixo, funcoes: [] };
      var menu = pecas().menuNoTitulo(caixa, 'tpl-escala-posto-titulo', RosterWork.mensagens.escala.titulo.viatura(s.prefixo));
      var molde = menu ? RosterWork.tpl('tpl-escala-posto-menu') : null;
      if (molde) {
        partes(molde, posto, true);
        while (molde.firstChild) menu.appendChild(molde.firstChild);
      }
      var vazio = caixa.querySelector('.escala-posto-vazio');
      if (vazio) vazio.remove();
      var f = s.fora || {};
      var selo = RosterWork.tpl('tpl-escala-viatura-selo');
      if (selo) {
        selo.classList.add('selo--alerta');
        selo.textContent = f.fim ? texto(M().seloFora, { data: diaMes(f.fim) }) : texto(M().seloForaDesde, { data: diaMes(f.inicio) });
      }
      porSelo(caixa, selo);
      return caixa;
    }).filter(Boolean);
  }

  /* ---------- a lista das alterações do rodapé largo ---------- */

  function periodo(inicio, fim) {
    if (!fim) return texto(M().periodoSem, { inicio: diaMes(inicio) });
    if (inicio === fim) return texto(M().periodoDia, { data: diaMes(inicio) });
    return texto(M().periodoAte, { inicio: diaMes(inicio), fim: diaMes(fim) });
  }
  /* uma frase por mudança da viatura no rascunho */
  function frases() {
    var iso = ed().iso();
    return ops().map(function (o) {
      var id = o.posto_id || o.id || o.novo_id, g = gravada(id) || {}, viatura = g.prefixo || '';
      if (o.tipo === 'so_no_dia') {
        if (o.excluir) return texto(M().fraseRemovidaDia, { prefixo: viatura });
        if (o.id) return texto(M().fraseMudaPrefixo, { viatura: viatura, prefixo: o.prefixo, cnh: o.cnh });
        return texto(M().fraseSoNesteDia, { prefixo: o.prefixo, cnh: o.cnh });
      }
      var fora = o.tipo === 'fora';
      if (o.excluir) {
        return fora ? texto(M().fraseCancelaFora, { viatura: viatura })
          : texto(M().fraseCancelaTemporaria, { prefixo: (g.temporaria || {}).prefixo || '', viatura: viatura });
      }
      if (o.id && o.fim && o.fim < iso) return texto(fora ? M().fraseVoltaEscala : M().fraseVoltaViatura, { viatura: viatura, data: diaMes(iso) });
      if (fora) return texto(M().fraseFora, { viatura: viatura, periodo: periodo(o.inicio, o.fim) });
      return texto(M().fraseTemporaria, { prefixo: o.prefixo, cnh: o.cnh, viatura: viatura, periodo: periodo(o.inicio, o.fim) });
    });
  }

  window.RosterWork.escalasPainelViatura = {
    partes: partes,
    marcas: marcas,
    caixasFora: caixasFora,
    frases: frases,
    /* para as perguntas (escalas-painel-viatura-perguntas.js) */
    naTela: naTela,
    gravada: gravada,
    prefixoDe: prefixoDe,
    opDe: opDe,
    porOp: porOp,
    temporaria: temporaria,
    fora: fora,
    soDia: soDia,
    somarDias: somarDias,
    diaMes: diaMes,
    texto: texto
  };
})();
