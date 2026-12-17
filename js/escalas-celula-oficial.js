/* ============================================================
   ESCALAS — o Oficial de Área no título do dia das grades (Agenda,
   Calendário e Colunas), para quem administra a companhia, com o
   painel fechado: o nome (ou o "Sem Oficial de Área") abre ao lado a
   caixa flutuante no dia da companhia (o rascunho do Dia dela, pela
   escalas-celula-editar.js: a mesma prévia e o mesmo Salvar do rodapé
   largo). Cada linha do título (um Oficial, com o horário quando não
   é o dia todo, ou a linha vermelha de um pedaço sem ninguém) abre a
   sua caixa: com Oficial, Editar o Oficial de Área (a lista de quem
   está no dia, com o campo de adicionar, o horário e a lixeira de cada
   um, escalas-celula-oficial-caixa.js); quem tem um horário só no dia,
   Mudar o horário do serviço (o da célula); o pontual, Remover deste
   dia; o que veio de um pelotão, o Devolver; sem Oficial, Adicionar o
   Oficial de Área (a mesma lista; na linha vermelha, quem entra fica
   naquele horário); e, em todos, o Abrir o painel do dia da companhia.
   O sistema faz Oficial o mais antigo de serviço na companhia, de
   Sub.Ten. para cima, em cada hora. Feita a mudança, o título já mostra
   quem entrou ou saiu, até a prévia chegar (porTitulo). O
   menu do dia de quem é Sub.Ten. ou mais antigo, num pelotão, tem o
   Pôr como Oficial de Área, com a mesma pergunta e o mesmo
   remanejamento (podeSer, perguntarComo na caixa 2 da célula e do
   menu da linha do painel). O dia de mais de 7
   dias atrás abre o aviso (o painel só por ele); o dia na fila do
   recálculo e o Calendário do celular abrem o painel; o painel aberto
   em outro dia só vai para o dia da companhia (a caixa, no clique
   seguinte).
   O título ganha a borda no mouse (quem mexe) e a tracejada com
   mudança da companhia não salva, quando a célula dela não está na
   tela. Não cria HTML nem escreve estilo.
   RosterWork.escalasCelulaOficial.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var OFICIAL = /^oficial de área$/i;
  var marcando = false;   // a marca dos títulos já vai ser posta no próximo quadro
  var graus = null;       // a antiguidade de cada posto, lida uma vez (o Pôr como Oficial de Área)

  function api() { return RW.escalasPainelEditar.sub; }
  function A() { return RW.escalasCelulaAcoes; }
  function C() { return RW.escalasCelulaEditar; }
  function msg() { return RW.mensagens.escala; }
  function L() { return RW.mensagens.escala.linha; }
  function diaMes(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }

  /* ---------- o dia do título ---------- */

  function corpo() { return document.querySelector('.conteudo .pagina-corpo'); }

  /* a grade da Escala (o título com o Oficial só existe nela) */
  function naEscala() { return !!document.querySelector('.conteudo #escala-modos'); }

  /* o dia da companhia do título (a de uma unidade da grade nesse dia): { unidadeId, iso, unidadeNome, unidadeCidade } */
  function diaDo(o) {
    var iso = o.dataset.iso, E = RW.paginas && RW.paginas.escalas, c = corpo();
    var cels = c && E && E.companhiaDe ? c.querySelectorAll('.escala-mes-celula[data-iso="' + iso + '"]') : [];
    for (var i = 0; i < cels.length; i++) {
      var cia = E.companhiaDe(cels[i].dataset.unidadeId);
      if (cia) return { unidadeId: String(cia.id), iso: iso, unidadeNome: cia.nome || '', unidadeCidade: cia.cidade || '' };
    }
    return null;
  }

  function podeMexer(d) { return !!d && !!RW.sessao && RW.sessao.podeAdministrar('companhia', d.unidadeId); }

  /* o texto do título (o posto e o nome, ou o "Sem Oficial de Área"): o da folha do celular */
  function nomeDo(o) {
    var g = o.querySelector('.escala-oficial-grad'), n = o.querySelector('.escala-oficial-nome');
    return ((g && !g.classList.contains('oculto') ? g.textContent : '') + ' ' + (n ? n.textContent : '')).trim();
  }

  /* ---------- o clique ---------- */

  /* o clique no Oficial do título (escalas-painel.js): true quando é dele */
  function clique(ev) {
    var o = ev.target.closest ? ev.target.closest('.escala-oficial[data-iso]') : null;
    if (!o || !naEscala()) return false;
    var d = diaDo(o);
    if (!podeMexer(d)) return false;
    function painel() { RW.escalasPainel.abrirDia(d, null); }
    /* no celular, o painel cobre a tela e vai para o dia */
    var painelAberto = !!(RW.painel && RW.painel.estaAberto()), celular = !!(RW.celular && RW.celular());
    if ((painelAberto && celular) || (RW.escalaAtualizando && RW.escalaAtualizando.pendente(d.unidadeId, d.iso))
      || (celular && o.closest('.geral-calendario-mes-dia')) || (painelAberto && d.iso < C().limite())) {
      C().fechar();
      painel();
      return true;
    }
    /* com o painel aberto em outro dia, o clique só leva o painel para o dia da companhia, e a caixa abre no clique
       seguinte (escalas-celula-editar.js › soLevarPainel) */
    if (C().soLevarPainel(d)) return true;
    var titulo = L().noDia(nomeDo(o), diaMes(d.iso));
    if (d.iso < C().limite()) {
      C().fechar();
      RW.caixaFlutuante.aviso({ peca: o, texto: msg().diaAntigo, titulo: titulo, aoPainel: painel });
      return true;
    }
    C().abrirOficial(d, o, titulo, o.dataset.cpf || null);
    return true;
  }

  /* ---------- a caixa 1 ---------- */

  /* quem está na função de Oficial no dia da companhia (o rascunho) */
  function naFuncao() {
    var p = api().papeis(api().dados()), cpfs = [];
    Object.keys(p).forEach(function (k) { if (OFICIAL.test(p[k].funcao)) cpfs = cpfs.concat(Object.keys(p[k].por)); });
    return cpfs;
  }

  /* o Oficial da linha clicada: o do título, quando está na função; null sem ninguém */
  function oficialDoDia(cpfTitulo) {
    var cpfs = naFuncao();
    return !cpfs.length ? null : cpfs.indexOf(cpfTitulo) >= 0 ? cpfTitulo : cpfs[0];
  }

  /* o Remover deste dia dele (escalas-painel-remover › analisarDoDia): o pontual sai na hora ('sai') ou responde antes
     se as horas saem do banco ('pontual'); o resto (o ciclo, a troca, o remanejado) é do painel */
  function remocaoDe(cpf) {
    var mil = cpf ? api().militarDoDia(cpf) : null;
    return mil ? RW.escalasPainelRemover.analisarDoDia({ cpf: cpf, periodos: (mil.janelas || []).map(copiar) }) : null;
  }
  function ehPontual(r) { return !!r && (r.tipo === 'sai' || r.tipo === 'pontual'); }

  /* como ele é o Oficial: 'pontual' (sai pelo Remover deste dia; r = a análise), 'pelotao' (veio de um pelotão da
     companhia pelo remanejamento e volta pelo Devolver; de = o pelotão) ou 'outro' (pelo ciclo ou por troca: o painel) */
  function tipoDo(cpf, cia) {
    var mil = cpf ? api().militarDoDia(cpf) : null;
    if (!mil) return null;
    if (mil.remanejado && String(mil.remanejado.para) === String(cia)) return { tipo: 'pelotao', cpf: cpf, de: mil.remanejado.de_nome || '' };
    var r = remocaoDe(cpf);
    return { tipo: ehPontual(r) ? 'pontual' : 'outro', cpf: cpf, r: r };
  }

  /* a caixa 1, quando o dia chega (escalas-celula-editar.js › mostrar). A linha vermelha de um pedaço do dia sem ninguém
     (a lacuna, com o horário dela, decorar) abre só o Adicionar, que entra naquele horário */
  function menu(c) {
    var a = c.a, el = RW.tpl('tpl-escala-celula-oficial');
    if (!el) return null;
    var p = a.caixa && a.caixa.peca ? a.caixa.peca() : null;
    a.lacuna = p && p.dataset.inicio ? { inicio: p.dataset.inicio, fim: p.dataset.fim } : null;
    a.cpf = a.lacuna ? null : oficialDoDia(a.titulo);
    var t = tipoDo(a.cpf, c.dia.unidadeId), k = t && t.tipo, H = RW.escalasPainelHorarioDia;
    var mostra = { editar: !!a.cpf, 'horario-dia': !!a.cpf && !!H && H.pode(a.cpf), 'remover-dia': k === 'pontual', devolver: k === 'pelotao',
      adicionar: !a.cpf };
    Object.keys(mostra).forEach(function (x) { el.querySelector('[data-acao="' + x + '"]').classList.toggle('oculto', !mostra[x]); });
    el.querySelector('.dropdown-divisor').classList.toggle('oculto', !Object.keys(mostra).some(function (x) { return mostra[x]; }));
    el.querySelector('.escala-celula-oficial-devolver').textContent = k === 'pelotao' ? L().devolverA(t.de) : '';
    el.querySelector('.escala-celula-companhia').textContent = c.dia.unidadeNome || '';
    [].forEach.call(el.querySelectorAll('[data-acao]'), function (b) {
      b.addEventListener('click', function () { fazer(b.getAttribute('data-acao'), b, c); });
    });
    A().prepararMenu(c, el);   // a setinha do Remover deste dia, só quando ele abre a pergunta
    return el;
  }

  /* um item: o mesmo de novo não faz nada; outro termina o de antes (o concluído fica, o que está pela metade sai). O
     Devolver faz na hora, com o Desfazer. O Mudar o horário e o Remover deste dia são os da célula
     (escalas-celula-editar-acoes.js); o Remover tira ele do título na hora (aoTirarDoDia) */
  function fazer(acao, botao, c) {
    var a = c.a;
    if (!a || !api().livre() || (a.botao === botao && a.acao)) return;
    a.aoTirarDoDia = null;
    if (acao === 'remover-dia') {
      var sai = a.cpf, iso = c.dia.iso;
      a.aoTirarDoDia = function () { tituloNaHora(iso, function (l) { return !!l.pessoa && l.pessoa.cpf === sai; }, null); };
    }
    if (acao === 'remover-dia' || acao === 'horario-dia') { A().fazer(acao, botao, c); return; }
    A().encerrar(c);
    if (acao === 'painel') { c.fecharTudo('guardar'); c.abrirPainel(null); }
    else if (acao === 'devolver') devolver(a.cpf, c);
    else RW.escalasCelulaOficialCaixa.abrir(botao, c);
  }

  /* o Devolver: ele volta ao pelotão dele (lá, o sistema decide a função; o mais antigo é o Chefe de Socorro) */
  function devolver(cpf, c) {
    c.fecharTudo();
    api().mudar(function () { api().devolverRemanejado(cpf); });
  }

  /* ---------- a pergunta de quem vem de um pelotão ---------- */

  /* Na unidade de origem (as frases do painel): ele sai do pelotão neste dia (lá, o próximo mais antigo vira o Chefe de
     Socorro) ou fica nas duas unidades; nenhuma marcada. aoResponder(fica) */
  function perguntarOrigem(caixa, nome, de, para, aoResponder) {
    A().pergunta(caixa, { texto: L().remanejarSai(nome, de), sim: L().remanejarSoNa(para), nao: L().remanejarNasDuas(de, para),
      naoPrimeiro: false, escolha: null }, function (v) { aoResponder(v === 'nao'); });
  }

  /* ---------- o título na hora ---------- */

  /* o título do dia como vai ficar, até a leitura chegar (escalas-dia-na-grade.js › porOficial): nas linhas da última
     leitura (escalas-celula.js › linhasDoOficial), a que passa no teste fica com quem entra (nulo: o pedaço fica sem
     ninguém); o mesmo Oficial em horários seguidos vira uma linha só */
  function tituloNaHora(iso, troca, entra) {
    var E = RW.escalasCelula, H = RW.horario;
    if (!E || E.oficialLido(iso) === undefined) return;
    var todos = [];
    E.linhasDoOficial(E.oficialLido(iso)).forEach(function (l) {
      var p = troca(l) ? entra : l.pessoa, ultimo = todos[todos.length - 1];
      if (!p) return;
      if (ultimo && ultimo.cpf === p.cpf && ultimo.fim === H.hhmm(l.de)) { ultimo.fim = H.hhmm(l.ate); return; }
      todos.push({ cpf: p.cpf, grad: p.grad || '', nome: p.nome || '', inicio: H.hhmm(l.de), fim: H.hhmm(l.ate) });
    });
    porTitulo(iso, todos);
  }

  /* o título do dia com estes Oficiais ([{ cpf, grad, nome, inicio, fim }]; nenhum: sem Oficial), até a leitura chegar */
  function porTitulo(iso, todos) {
    var E = RW.escalasCelula, G = RW.escalasDiaNaGrade;
    if (!E || !G || E.oficialLido(iso) === undefined) return;
    G.porOficial(iso, todos.length ? Object.assign({}, todos[0], { todos: todos }) : null);
  }

  /* o serviço do dia dele de um pelotão para a companhia (inteiro, ficando também no pelotão, ou só a parte), com o motivo
     já dito */
  function remanejamento(cpf, origem, cia, fica, parte) {
    var x = { cpf: cpf, origem: Number(origem), destino: Number(cia), fica: !!fica && !parte, motivo: L().motivoOficial };
    if (parte) x.periodos = [{ hi: parte.hi, hf: parte.hf }];
    return x;
  }

  /* ---------- o Pôr como Oficial de Área do nome ---------- */

  /* a antiguidade dos postos (buscar_graus_hierarquicos), lida uma vez: { 'Sub.Ten.': 9, ... } */
  function lerGraus() {
    if (graus) return;
    graus = {};
    RW.rpc('buscar_graus_hierarquicos').then(function (lista) {
      (lista || []).forEach(function (g) { graus[g.grau_abreviacao] = g.grau_antiguidade; });
    }).catch(function () { graus = null; });
  }
  function podeSerOficial(grad) { return !!graus && graus[grad] != null && graus['Sub.Ten.'] != null && graus[grad] <= graus['Sub.Ten.']; }
  function maisAntigo(grad, queOutro) { return !!graus && graus[grad] != null && graus[queOutro] != null && graus[grad] < graus[queOutro]; }

  /* ele vira o Oficial do dia (ou de um pedaço dele)? as linhas do título do dia na grade: uma sem Oficial, ou uma com um de
     posto mais moderno que o dele (o sistema põe o mais antigo de cada hora; com um mais antigo o dia todo, ele iria para a
     companhia sem ser o Oficial) */
  function viraOficial(grad, iso) {
    var c = corpo(), linhas = c ? [].slice.call(c.querySelectorAll('.escala-oficial[data-iso="' + iso + '"]')) : [];
    return linhas.some(function (t) {
      if (t.classList.contains('escala-oficial--sem')) return true;
      var atual = t.querySelector('.escala-oficial-grad').textContent;
      return graus[atual] != null && graus[grad] < graus[atual];
    });
  }

  /* o item no menu do dia (escalas-painel-linha-menu.js), no dia de um pelotão de companhia, para quem administra a
     companhia: o Sub.Ten. ou mais antigo de serviço aqui (fora a extra), sem estar remanejado, quando ele vira o Oficial */
  function podeSer(cpf) {
    var E = RW.paginas && RW.paginas.escalas, uid = api().unidadeId(), cia = E && E.companhiaDe ? E.companhiaDe(uid) : null;
    if (!cia || String(cia.id) === String(uid) || !RW.sessao || !RW.sessao.podeAdministrar('companhia', cia.id)) return false;
    var mil = api().militarDoDia(cpf);
    return !!mil && mil.daUnidade && !mil.remanejado && !mil.parteFora && podeSerOficial(mil.grad) && viraOficial(mil.grad, api().iso())
      && (mil.janelas || []).some(function (j) { return j.origem !== 'extra'; });
  }

  /* o serviço dele vai daqui para a companhia, só neste dia, na hora, com o Desfazer (o mesmo remanejamento da caixa do
     título; saindo daqui, as colocações à mão dele aqui saem; ficando nas duas, continuam); lá, o sistema faz dele o Oficial.
     O título já mostra ele (nos pedaços sem ninguém ou, sem nenhum, no dia todo) e, saindo daqui, o nome fica riscado */
  function porComoOficial(cpf, fica) {
    var E = RW.paginas.escalas, uid = api().unidadeId(), cia = E.companhiaDe(uid), mil = api().militarDoDia(cpf), iso = api().iso();
    if (!cia) return;
    api().mudar(function () {
      if (!fica) RW.escalasPainelRemanejarListas.cortarNaOrigem(api().rascunho(), cpf, api().dados());
      api().remanejar([remanejamento(cpf, uid, cia.id, fica)]);
    });
    var celulas = RW.escalasCelula, G = RW.escalasDiaNaGrade;
    if (!mil || !celulas || !G) return;
    var vazio = celulas.linhasDoOficial(celulas.oficialLido(iso)).some(function (l) { return !l.pessoa; });
    tituloNaHora(iso, function (l) { return !vazio || !l.pessoa; }, { cpf: cpf, grad: mil.grad, nome: mil.nome });
    if (!fica) G.riscar(uid, iso, cpf);
  }

  /* os nomes da pergunta do Pôr como Oficial de Área: ele, o pelotão do dia aberto e a companhia */
  function textosDe(cpf) {
    var E = RW.paginas.escalas, uid = api().unidadeId(), cia = E.companhiaDe(uid), mil = api().militarDoDia(cpf);
    var aqui = ((api().dados().picker || []).filter(function (u) { return u.editando; })[0] || {}).unidade_nome || '';
    return cia && mil ? { nome: nomeDe(mil), de: aqui, para: cia.nome || '' } : null;
  }

  /* na caixa 2 da célula (escalas-celula-editar-acoes.js): a pergunta na caixa dada; a resposta chama aoFim (a caixa
     fecha) e faz na hora, com o Desfazer */
  function perguntarComo(caixa, cpf, aoFim) {
    var t = textosDe(cpf);
    if (!t) return;
    perguntarOrigem(caixa, t.nome, t.de, t.para, function (fica) { aoFim(); porComoOficial(cpf, fica); });
  }

  /* ---------- o título refeito ---------- */

  /* a peça da caixa aberta no título do dia dela (a grade refaz o título a cada mudança): a linha do mesmo Oficial, ou a
     do mesmo pedaço sem ninguém; senão, a primeira */
  function peca(a) {
    var c = corpo();
    if (!c) return null;
    var linhas = [].slice.call(c.querySelectorAll('.escala-oficial[data-iso="' + a.iso + '"]'));
    return linhas.filter(function (o) {
      return a.lacuna ? o.dataset.inicio === a.lacuna.inicio : !!a.titulo && o.dataset.cpf === a.titulo;
    })[0] || linhas[0] || null;
  }

  /* uma linha do título foi refeita (escalas-celula.js › preencherOficial; l = a linha: a pessoa, ou nenhuma, e o horário):
     o dia, o Oficial e, na linha vermelha de um pedaço do dia, o horário dele (o Adicionar entra nele); a marca vem no
     próximo quadro, com a grade inteira na tela (a Agenda e o Colunas fazem as células do dia depois do título) */
  function decorar(no, iso, l) {
    lerGraus();
    no.dataset.iso = iso;
    no.dataset.cpf = (l && l.pessoa && l.pessoa.cpf) || '';
    if (l && !l.pessoa && l.hora) {
      no.dataset.inicio = RW.horario.hhmm(l.de);
      no.dataset.fim = RW.horario.hhmm(l.ate);
    }
    if (!marcando) { marcando = true; requestAnimationFrame(marcar); }
  }

  /* a borda no mouse de quem mexe (de hoje − 7 em diante), a tracejada com mudança não salva da companhia sem a célula
     dela na tela, e a caixa aberta acha o título novo */
  function marcar() {
    marcando = false;
    var c = corpo(), S = RW.escalasPainelSalvar;
    if (!c || !naEscala() || !C()) return;
    var limite = C().limite();
    [].forEach.call(c.querySelectorAll('.escala-oficial[data-iso]'), function (o) {
      var d = diaDo(o), iso = o.dataset.iso;
      o.classList.toggle('escala-oficial--edita', podeMexer(d) && iso >= limite);
      o.classList.toggle('escala-oficial--nao-salvo', !!d && !!S && S.marcado(d.unidadeId, iso)
        && !c.querySelector('.escala-mes-celula[data-unidade-id="' + d.unidadeId + '"][data-iso="' + iso + '"]'));
    });
    C().acharDeNovo();
  }

  RW.escalasCelulaOficial = { clique: clique, menu: menu, peca: peca, decorar: decorar, podeSer: podeSer, perguntarComo: perguntarComo,
    /* o que a lista do Oficial usa (escalas-celula-oficial-caixa.js) */
    naCaixa: { naFuncao: naFuncao, tipoDo: tipoDo, perguntarOrigem: perguntarOrigem, remanejamento: remanejamento,
      podeSerOficial: podeSerOficial, maisAntigo: maisAntigo, porTitulo: porTitulo } };
})();
