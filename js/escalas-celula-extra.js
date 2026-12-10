/* ============================================================
   ESCALAS — a extra na célula da grade (Agenda, Calendário, Colunas e
   Semana), para o administrador da companhia, com o painel do dia
   fechado, no mês lançado, de hoje − 7 em diante: a mesma caixa da
   Extrajornada (extrajornada-celula.js, aqui a tela 'escala').
   - O clique na linha da extra abre a caixa dela: Mudar o horário da
     extrajornada, Editar a extra do dia (a lista de quem está de extra,
     extrajornada-lista-dia.js), Editar em quais unidades fica, Remover
     da extrajornada neste dia, Abrir na Extrajornada (os Ajustes do mês,
     com o painel daquele dia aberto) e Abrir o painel do dia (na aba
     Extrajornada).
   - O Editar a extrajornada do menu de quem está de extra no dia, na
     célula e no painel (escalas-painel-linha-menu.js): os quatro
     primeiros itens dessa caixa, ao lado do menu dele. Nos dois, o
     Mudar o horário traz embaixo os outros dias de extra dele, com a
     caixa de marcar (extrajornada-dia-outros.js).
   - A caixa do pelotão (escalas-celula-editar-acoes.js) tem o Editar
     a extra do dia (sem ninguém de extra, Adicionar extra): na caixa 2,
     a mesma lista.
   - O título Extrajornada do painel do dia abre a mesma lista, ao lado
     dele, e a lista Editar os militares do dia do painel
     (escalas-painel-militares-dia.js) tem o bloco de quem está de extra
     (doDia), com o Adicionar (adicionarUm).
   O mês é lido no clique, só da cópia guardada (no pelotão, junto com
   o dia; escalas-painel-extra.js › carregar, que lê de novo quando um
   dia dele fica pronto): a caixa do pelotão espera por ele só na
   1ª vez no mês, e depois o item vem certo na hora, pelo que ficou
   guardado do mês (sabido), mesmo depois do Salvar e do Cancelar. O
   rascunho é o do mês, o mesmo da aba Extrajornada do
   painel: a grade mostra a prévia com ele e o Salvar do rodapé largo
   grava junto com o Dia. Não cria HTML (clona moldes) nem escreve
   estilo (só classList). RosterWork.escalasCelulaExtra.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};
  /* a caixa 2 do menu do nome ou da lista do dia: { c (o contexto da caixa), a (a caixa), dentro (o horário, a lista do
     dia ou as unidades: { el, refazer, podeFechar (a lista e as unidades), unidades (só as unidades) }) }. O que muda nela
     é um passo só do Desfazer, quando ela termina (a.passoExtra: ela começou) */
  var nova = null;

  function X() { return RW.escalasPainelExtra; }
  function C() { return RW.extrajornadaCelula; }
  /* o texto à vista do item (o título da folha do celular) */
  function textoDo(botao) { var s = botao.querySelector('span'); return s ? (s.innerText || s.textContent).trim() : ''; }

  /* a célula do dia na grade da tela, e o dia dela */
  function celula(uid, k) {
    return document.querySelector('.conteudo .pagina-corpo .escala-mes-celula[data-unidade-id="' + uid + '"][data-iso="' + k + '"]');
  }
  function diaDe(cel) {
    return { unidadeId: cel.dataset.unidadeId, iso: cel.dataset.iso, unidadeNome: cel.dataset.unidadeNome || '',
      unidadeCidade: cel.dataset.unidadeCidade || '' };
  }

  /* a extra do pelotão é do administrador da companhia (o papel e a área) */
  function daCompanhia(uid) { return !!RW.sessao && RW.sessao.podeAdministrar('companhia', uid); }

  /* a tela da Escala na caixa da extra: a linha da extra na célula e o pelotão dela */
  C().tela('escala', {
    semCotas: true,
    peca: function (uid, k, cpf) {
      var cel = celula(uid, k);
      return cel ? cel.querySelector('.linha-escalado[data-situacao="extra"][data-cpf="' + cpf + '"]') : null;
    },
    junto: function (uid, k) { var cel = celula(uid, k); return cel ? [cel.closest('.escala-calendario-unidade') || cel] : []; },
    painel: function (uid, k) { var cel = celula(uid, k); if (cel) RW.escalasPainel.abrirDia(diaDe(cel), 'extra'); },
    /* os Ajustes do mês, com o painel do dia aberto (extrajornada.js lê o dia pedido) */
    extrajornada: function (uid, k) { if (RW.irParaPagina) RW.irParaPagina('extrajornada', 'organizar', k + '|' + uid); }
  });

  /* a extra do pelotão se mexe no dia (o mês lançado e da companhia, de hoje − 7 em diante)? Pelo mês lido; sem ele, pelo
     que ficou guardado do mês: true, false ou null (o mês nunca foi lido) */
  function seMexe(d) {
    if (!d || !daCompanhia(d.unidadeId)) return false;
    var G = RW.extrajornadaGrade;
    if (X().lido(d.iso)) return X().pronto(d.unidadeId, d.iso) && !G.soLeitura() && !G.antigo(d.iso);
    return X().sabido(d.unidadeId, d.iso);
  }

  /* o mês do dia lido, com o rascunho começado; a Promise diz se a extra do pelotão se mexe ali. O dia fica para o
     rodapé (o Salvar e o Desfazer da extra) */
  function preparar(d) {
    return X().carregar(d.iso).then(function (lido) {
      var pode = !!lido && seMexe(d) === true;
      if (pode) X().usarNaCelula(d);
      return pode;
    });
  }

  /* a caixa do pelotão desta página tem o Editar a extra do dia? (a da página Estágios não tem;
     escalas-celula-editar-acoes.js) */
  function temItem() {
    var A = RW.escalasCelulaAcoes;
    return !!A && !A.soEstagiarios();
  }

  /* o clique no pelotão: o mês do dia já começa a ser lido, junto com o dia (sem mexer no dia do rodapé); a Promise
     termina com a leitura */
  function adiantar(d) { return temItem() && daCompanhia(d.unidadeId) ? X().carregar(d.iso) : Promise.resolve(false); }

  /* a caixa do pelotão espera o mês do dia? Só quando o item existe e nada se sabe do mês ainda (a 1ª vez nele) */
  function falta(d) { return temItem() && seMexe(d) === null; }

  /* o clique na linha da extra (escalas-celula-editar.js › clique): a caixa dela, para o administrador da companhia (false:
     o menu de sempre). Sem mudança no Dia, o dia da célula sai: o rodapé e o Desfazer ficam com a extra */
  function clique(cel, linha) {
    var d = diaDe(cel), cpf = linha.getAttribute('data-cpf');
    if (!daCompanhia(d.unidadeId)) return false;
    if (C().estaAberto(+d.unidadeId, d.iso, cpf)) return true;
    var E = RW.escalasCelulaEditar, S = RW.escalasPainelSalvar;
    if (S && S.pendente()) E.fechar(); else E.largar();
    E.painelNoDia(d);   // com o painel aberto, ele vai junto para o dia
    var nome = [linha.querySelector('.linha-escalado-grad').textContent, linha.querySelector('.linha-escalado-nome').textContent].join(' ').trim();
    C().abrirNome('escala', d.unidadeId, d.iso, cpf, nome, preparar(d));
    return true;
  }

  /* os itens do Editar a extrajornada que valem para ele no dia ({ 'extra-horario': true, ... }), no menu do nome: com o
     mês lido, o que se faz com a extra dele; sem ele, todos, pelo que ficou guardado do mês; nada quando a extra não se
     mexe ali ou nada se sabe do mês */
  function itens(d, cpf) {
    var r = {};
    if (!d || !seMexe(d)) return r;
    var vale = X().lido(d.iso) ? C().vale(d.unidadeId, d.iso, cpf) : { horario: true, editar: true, unidade: true, remover: true };
    Object.keys(vale).forEach(function (qual) { r['extra-' + qual] = vale[qual]; });
    return r;
  }

  /* um desses itens (escalas-celula-editar-acoes.js, na célula e no menu da linha do painel): os três primeiros abrem na
     caixa 2; o Remover sai na hora */
  function fazer(qual, botao, c) {
    comMes(botao, c, function () {
      var a = c.a, uid = +a.unidadeId, k = a.iso, cpf = a.cpf;
      if (!C().vale(uid, k, cpf)[qual]) { c.fecharTudo(); return; }
      if (qual === 'remover') { c.fecharTudo(); C().tirar(uid, k, cpf); return; }
      comecar(botao, c, qual === 'editar' ? RW.extrajornadaListaDia.criar(uid, k)
        : qual === 'unidade' ? C().montarUnidades(cpf, uid, k) : C().montarHorario(cpf, uid, k, { outros: true }));
    });
  }

  /* a caixa 2 do horário ou da lista do dia começa (dentro: o que ela mostra); ela mudou o rascunho? E ela termina: o que
     mudou fica, como um passo só do Desfazer; desistida (o X e o Esc), sai o que mudou nela */
  function comecar(botao, c, dentro) {
    var a = c.a;
    if (!dentro) return;
    nova = { c: c, a: a, dentro: dentro };
    RW.extrajornadaGrade.comecarCaixa(function () { return c.a === a && !!a.passoExtra && a.caixa.aberta(); });
    a.passoExtra = true;
    a.caixa.segunda(botao, dentro.el, textoDo(botao));
  }
  function mudou(a) { return !!a.passoExtra && RW.extrajornadaGrade.caixaMudou(); }
  function terminar(a, desistir) {
    var comecou = a.passoExtra;
    a.passoExtra = false;
    nova = null;
    if (!comecou) return;
    RW.extrajornadaGrade.terminarCaixa(desistir);
    ligarDoNome(a, false);
  }
  /* o clique fora espera o horário de quem foi escolhido na lista do dia e a unidade da extra */
  function podeFechar(a, alvo) { return !nova || nova.a !== a || !nova.dentro.podeFechar || nova.dentro.podeFechar(alvo); }

  /* no menu do nome, os itens da extra dele: desligados enquanto ele está fora do dia com a lista aberta (tirado nela) */
  function ligarDoNome(a, naLista) {
    if (!a.cpf || !a.botao) return;
    var tem = !naLista || C().vale(a.unidadeId, a.iso, a.cpf).horario;
    ['extra-horario', 'extra-unidade', 'extra-remover'].forEach(function (acao) {
      var item = a.botao.parentNode && a.botao.parentNode.querySelector('[data-acao="' + acao + '"]');
      if (item) item.disabled = !tem;
    });
  }

  /* o item Editar a extra do dia da caixa do pelotão: já vem certo, pelo que se sabe do mês (na 1ª vez no mês, a
     caixa espera a leitura dele, escalas-celula-editar.js). Quando o mês chega, o dia fica para o rodapé, e o item só
     muda se o mês mudou entre uma leitura e outra */
  function prepararItem(item, d) {
    if (!item) return;
    item.classList.toggle('oculto', !seMexe(d));
    if (!d || !daCompanhia(d.unidadeId)) return;
    preparar(d).then(function (pode) { item.classList.toggle('oculto', !pode); });
  }

  /* alguém de extra no dia? Pelo rascunho do mês lido; sem ele, pela leitura do dia (dados) */
  function temAlguem(uid, iso, dados) {
    if (X().lido(iso)) return RW.extrajornadaListaDia.temAlguem(uid, iso);
    return ((dados || {}).picker || []).some(function (u) {
      return (u.militares || []).some(function (m) { return (m.disp || []).some(function (j) { return j.origem === 'extra'; }); });
    });
  }

  /* quem está de extra no dia, na lista Editar os militares do dia do painel: { linhas (como a geral-lista-dia pede),
     adiciona (o Adicionar vale) }. Pelo rascunho do mês lido, quando a extra se mexe ali; senão, pela leitura do dia
     (dados), só para ler. Enquanto nada se sabe do mês, os botões já aparecem: o clique espera por ele */
  function doDia(d, dados) {
    var mexe = RW.escalasPainel.temAba('extra') && seMexe(d) !== false, lido = mexe && X().lido(d.iso);
    return { adiciona: mexe && (!lido || C().podePor(d.iso)),
      linhas: lido ? RW.extrajornadaListaDia.linhas(d.unidadeId, d.iso) : daLeitura(dados, !mexe) };
  }
  function daLeitura(dados, soLer) {
    var H = RW.escalasPainelEditar.sub.horas, lista = [];
    ((dados || {}).picker || []).forEach(function (u) {
      (u.militares || []).forEach(function (m) {
        var extra = (m.disp || []).filter(function (j) { return j.origem === 'extra'; });
        if (!extra.length || lista.some(function (x) { return x.chave === m.cpf; })) return;
        lista.push({ chave: m.cpf, grad: m.grad, nome: m.nome, horas: H.uniao(extra.map(H.faixa)).map(H.periodo), horarioFixo: soLer, semTirar: soLer });
      });
    });
    return lista;
  }

  /* o item que precisa do mês: ele ainda vindo, passando de 0,2 s a caixa 2 abre com as faixas até o conteúdo chegar (elas
     ficam o mínimo na tela); se a extra não se mexe mais ali (o mês reaberto, a leitura que falhou), o painel do dia na
     aba Extrajornada, que diz por quê */
  function comMes(botao, c, abrir) {
    var a = c.a;
    if (!a) return;
    a.acao = 'extra';
    a.botao = botao;
    function vale() { return c.a === a && a.acao === 'extra' && a.botao === botao; }
    var formaEm = null;
    var relogio = setTimeout(function () {
      var forma = vale() && RW.tpl('tpl-caixa-flutuante-forma');
      if (!forma) return;
      formaEm = performance.now();
      a.caixa.segunda(botao, forma, textoDo(botao));
    }, RW.etapas ? RW.etapas.atrasoCaixa : 0);
    preparar(c.dia).then(function (pode) {
      clearTimeout(relogio);
      function seguir() {
        if (!vale()) return;
        if (!pode) { c.fecharTudo('guardar'); c.abrirPainel(null, { secao: 'extra' }); return; }
        abrir();
      }
      var falta = formaEm != null && RW.etapas ? RW.etapas.faltaCaixa(formaEm) : 0;
      if (falta > 0) setTimeout(seguir, falta); else seguir();
    });
  }

  /* Editar a extra do dia: a lista de quem está de extra, com o campo de adicionar (soNovos: só quem entra) */
  function adicionar(botao, c, soNovos) {
    comMes(botao, c, function () { comecar(botao, c, RW.extrajornadaListaDia.criar(c.a.unidadeId, c.a.iso, soNovos)); });
  }

  /* a caixa 2 se acerta a cada mudança do rascunho (enquanto ela está aberta) */
  function desenharNova() {
    var n = nova;
    if (!n) return;
    if (n.c.a !== n.a || n.a.acao !== 'extra' || !n.dentro.el.isConnected) { nova = null; return; }
    n.dentro.refazer();
    ligarDoNome(n.a, !!n.dentro.podeFechar && !n.dentro.unidades);
  }
  C().aoRedesenhar(desenharNova);

  RW.escalasCelulaExtra = { clique: clique, prepararItem: prepararItem, temAlguem: temAlguem, doDia: doDia, adicionar: adicionar, adiantar: adiantar, falta: falta,
    adicionarUm: function (botao, c) { adicionar(botao, c, true); },
    itens: itens, fazer: fazer, mudou: mudou, terminar: terminar, podeFechar: podeFechar,
    /* o mês do dia ainda não foi lido, e a extra dele talvez se mexa (o menu da linha do painel lê e se refaz) */
    semMes: function (d) { return !!d && temItem() && daCompanhia(d.unidadeId) && !X().lido(d.iso) && seMexe(d) !== false; } };
})();
