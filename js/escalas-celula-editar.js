/* ============================================================
   ESCALAS — a edição rápida na célula da grade (Agenda, Calendário,
   Colunas e Semana), para quem administra o dia, com o painel
   fechado, na caixa flutuante (geral-caixa-flutuante) e no rascunho
   do Dia (escalas-painel-editar.js sem a lista: a mesma prévia e o
   mesmo Salvar do rodapé largo). O nome abre ao lado o menu dele no
   dia (a parte do dia do lápis da aba Funções, sem o Editar onde fica: as funções só se editam no painel;
   escalas-painel-linha-menu.js › menuDaCelula, com o Abrir o painel do dia; quem entrou por troca
   também com o Editar a troca e o Cancelar a troca); as linhas riscadas têm
   o menu delas (a de quem saiu numa troca: Editar a troca, que abre o
   painel da troca, e Cancelar a troca, na caixa 2 dele
   (escalas-celula-cancelar-troca.js), e Remover da guarnição,
   ou Mudar e Cancelar a saída, com este dia como o último serviço), o
   afastamento e a autorização de viagem, a caixa da página Afastamentos
   (afastamentos-celula.js › abrirNaEscala, no rascunho dos afastamentos,
   com o Abrir o painel do dia no fim), e a da
   extra, para o administrador da companhia, a caixa da extra
   (escalas-celula-extra.js). O pelotão abre Editar o serviço do dia,
   Editar a guarnição (a letra do dia), Editar os estagiários, Editar a
   extra do dia (cada um, sem ninguém na lista dele, diz Adicionar),
   Remanejar militar, Adicionar afastamento,
   Adicionar autorização de viagem, Registrar troca de serviço e Abrir o
   painel do dia; o
   sobreaviso, a caixa dele (escalas-celula-sobreaviso-caixa.js); o nome
   em vermelho do Fora da escala, a dele (escalas-celula-fora.js); o
   Oficial de Área do título, o dia da companhia (escalas-celula-
   oficial.js); o nome da Operação Verão, para quem administra a
   companhia, a caixa do nome da página Op. Verão (op-verao-caixa.js ›
   abrirNaEscala). O que cada item faz: escalas-celula-editar-acoes.js. O
   dia, as unidades da companhia e o mês da extra começam a ser lidos
   antes do clique (escalas-celula-adiantar.js); a caixa abre com o menu
   quando eles chegam e, passando de 0,2 s, com as faixas até lá
   (geral-caixa-flutuante.js); o clique fora fecha (o concluído fica,
   o que ficou pela metade sai), e o X e o Esc fecham desistindo do
   item aberto (o que ele fez sai do rascunho); trocar
   de dia não pergunta (o rascunho de cada dia fica guardado,
   escalas-rascunho-dias.js). Com o painel aberto em outro dia (ou em
   outra unidade), o clique só leva o painel para o dia clicado, na
   aba dele (soLevarPainel), e a caixa abre no clique seguinte; no dia
   do painel, a caixa trabalha no rascunho dele
   (sub.ouvir), e o que muda numa aparece na outra. O dia de
   mais de 7 dias atrás abre a caixa com o aviso (o painel só por
   ela; com o painel aberto, ele vai para o dia); o dia na fila do
   recálculo também, e a caixa vira o menu do que foi clicado quando
   ele fica pronto; quem só lê e o Calendário do celular abrem o
   painel (no celular, o painel aberto também). Não cria HTML nem
   escreve estilo.
   RosterWork.escalasCelulaEditar.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  /* as linhas riscadas e as do Fora da escala: o tipo do menu delas (as outras são 'militar'); o nome em vermelho ou em
     amarelo do Fora da escala, e o de quem tem a entrada marcada, tem a caixa dele (escalas-celula-fora.js) */
  var TIPOS = [
    ['.linha-escalado--folga, .linha-escalado--mudou-dia', 'folga'],
    ['.linha-escalado--saiu', 'saida'],
    ['.linha-escalado--remanejado', 'fora'],
    ['.linha-escalado--fora-vermelho, .linha-escalado--fora-aviso, .linha-escalado--fora[data-entra]', 'fora-escala'],
    ['.linha-escalado--trocado', 'trocado'],
    ['.linha-escalado--afastamento, .linha-escalado--afastado-guarnicao, .linha-escalado--viagem, .linha-escalado--fora', 'nada']
  ];
  var RISCADAS = '.linha-escalado--folga, .linha-escalado--trocado, .linha-escalado--remanejado, .linha-escalado--mudou-dia, .linha-escalado--saiu, .linha-escalado--afastamento, .linha-escalado--afastado-guarnicao, .linha-escalado--viagem, .linha-escalado--fora';
  /* a linha do afastado (também a riscada na guarnição) e a da autorização de viagem: a caixa do afastamento
     (afastamentos-celula.js) */
  var AFASTADO = '.linha-escalado--afastamento, .linha-escalado--afastado-guarnicao, .linha-escalado--viagem';
  /* a caixa do pelotão abre ao lado dele, com o topo 8px abaixo do topo do pelotão (na altura do nome e da faixa) */
  var TOPO_PELOTAO = 8;

  var dia = null;       // o dia da célula, com o rascunho no Dia: { unidadeId, iso, unidadeNome, unidadeCidade }
  var aberto = null;    // a caixa aberta: { tipo: 'nome' | 'pelotao' | 'oficial', unidadeId, iso, cpf, linha (o tipo), caixa, cfg, acao... }
  var refazer = false;  // a peça já vai ser achada de novo no próximo quadro
  var refazerOutras = false;   // o mesmo, para a caixa do afastamento (afastamentos-celula.js) e a da Op. Verão (op-verao-caixa.js)

  function E() { return RW.escalasPainelEditar; }
  function api() { return RW.escalasPainelEditar.sub; }
  function S() { return RW.escalasPainelSalvar; }
  function A() { return RW.escalasCelulaAcoes; }
  function msg() { return RW.mensagens.escala; }
  function L() { return RW.mensagens.escala.linha; }
  function mesmo(a, unidadeId, iso) { return !!a && String(a.unidadeId) === String(unidadeId) && a.iso === iso; }
  function diaMes(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function diaDe(cel) { var x = cel.dataset; return { unidadeId: x.unidadeId, iso: x.iso, unidadeNome: x.unidadeNome || '', unidadeCidade: x.unidadeCidade || '' }; }

  /* ---------- quando a célula edita ---------- */

  /* a grade da Escala (a Extrajornada também usa o escalas-celula.js; a grade nova pode ser montada antes de entrar na tela) */
  function naEscala(cel) {
    return !!cel && !!document.querySelector('.conteudo #escala-modos') && !cel.closest('#p3-cal');
  }

  /* o dia mais antigo que se mexe (hoje − 7) */
  function limite() {
    var h = new Date();
    return RW.data.paraIsoDeData(new Date(h.getFullYear(), h.getMonth(), h.getDate() - 7));
  }

  function painelAberto() { return !!(RW.painel && RW.painel.estaAberto()); }

  /* a célula edita este dia? 'antigo': o de mais de 7 dias atrás (a caixa do aviso); 'atualizando': o que a fila do
     recálculo ainda vai refazer (a caixa do aviso, que vira o menu quando o dia fica pronto); false: o painel abre (ou vai
     para o dia), como sempre */
  function podeNaCelula(cel) {
    if (!naEscala(cel) || !cel.classList.contains('escala-mes-celula')) return false;
    if (painelAberto() && RW.celular && RW.celular()) return false;   // no celular, o painel cobre a tela
    var uid = cel.dataset.unidadeId, iso = cel.dataset.iso;
    if (!RW.sessao || !RW.sessao.podeAdministrar('pelotao', uid)) return false;
    if (RW.celular && RW.celular() && cel.closest('.escala-calendario-unidade')) return false;
    if (iso < limite()) return painelAberto() ? false : 'antigo';
    if (RW.escalaAtualizando && RW.escalaAtualizando.pendente(uid, iso)) return painelAberto() ? false : 'atualizando';
    return true;
  }

  /* ---------- o dia da célula (o rascunho do Dia: sem a lista, ou o do painel aberto no dia) ---------- */

  function ativo() { var x = api().diaAberto(); return !!dia && !!x && mesmo(x, dia.unidadeId, dia.iso); }

  /* com o painel aberto, ele vai para o dia clicado, na aba em que estava (a vista da volta de férias, não: ela é do dia
     dela); no mesmo dia, o lápis ou a sub-tela aberta nele fecha guardando o que foi respondido */
  function painelNoDia(d) {
    if (!painelAberto() || !RW.escalasPainel) return;
    var p = RW.escalasPainel.contexto();
    if (mesmo(p, d.unidadeId, d.iso)) { api().fecharAbertos(); return; }
    RW.escalasPainel.abrirDia(d, p && p.secao !== 'volta' ? p.secao : null);
  }

  /* o painel aberto em outro dia (ou em outra unidade, ou com outra coisa): o clique na grade só leva o painel para o dia
     clicado, e a caixa abre no clique seguinte, com o painel já no dia. true: o painel foi */
  function soLevarPainel(d) {
    if (!painelAberto() || !RW.escalasPainel || RW.escalasPainel.abertoNoDia(d.unidadeId, d.iso)) return false;
    fecharTudo();
    painelNoDia(d);
    return true;
  }

  /* começa (ou continua) o dia da célula; seguir() roda com o dia já pedido. A mudança não salva de outro dia fica
     guardada com ele, sem pergunta (escalas-rascunho-dias.js), e a deste dia, se estava guardada, volta. Com o painel
     aberto no dia (na Funções ou na Estagiários), a caixa usa o rascunho dele, e cada leitura dele chega a ela.
     d = { unidadeId, iso, unidadeNome, unidadeCidade } */
  function irPara(d, seguir) {
    painelNoDia(d);
    var x = api().diaAberto(), doPainel = !!x && x.lista && mesmo(x, d.unidadeId, d.iso);
    if (doPainel) api().ouvir(chegou);
    if (ativo() && mesmo(dia, d.unidadeId, d.iso)) { seguir(); return; }
    fecharTudo('guardar');
    dia = d;
    if (!doPainel) E().montar(null, null, d.unidadeId, d.iso, { admin: true, semLista: true, aoMostrar: chegou });
    if (RW.escalasPainelCiclo) RW.escalasPainelCiclo.abrirDia(d.unidadeId, d.iso);
    seguir();
  }

  /* a leitura do dia (ou a prévia) chegou ao rascunho: a caixa que esperava mostra o menu; a que está sem a caixa 2 refaz o
     menu (o dia mudou); null: a leitura falhou (a caixa que esperava fica aberta, com o aviso e o Tentar de novo) */
  function chegou(dados) {
    var a = aberto;
    if (!dados && a && a.caixa && a.esperando) { a.caixa.falha(); return; }
    if (!dados) { RW.avisar({ tipo: 'erro', mensagem: RW.falha.frase(msg().falhaCarregar) }); fecharTudo('largar'); return; }
    if (!a || !a.caixa) return;
    if (a.esperando || !a.acao) mostrar();
    else A().chegou(contexto());
  }

  /* ---------- a caixa ---------- */

  /* o que as ações (escalas-celula-editar-acoes.js) usam da caixa aberta */
  function contexto() {
    return { a: aberto, dia: dia, fecharTudo: fecharTudo, abrirPainel: abrirPainel };
  }

  function nomeDa(linha) {
    var g = linha.querySelector('.linha-escalado-grad'), n = linha.querySelector('.linha-escalado-nome');
    return ((g ? g.textContent : '') + ' ' + (n ? n.textContent : '')).trim();
  }

  /* abre a caixa da peça (titulo: o da folha do celular; junto: o pelotão do nome), já escolhida (a borda forte); ela
     aparece ao lado com o menu, ou, passando de 0,2 s sem ele, com as faixas até ele chegar (no pelotão, com o topo um
     pouco abaixo do dele, sem cobrir os nomes) */
  function abrirCaixa(a, peca, titulo, junto) {
    aberto = a;
    a.caixa = RW.caixaFlutuante.abrir({
      peca: peca, junto: junto || [], titulo: titulo, esperar: true, topo: a.tipo === 'pelotao' ? TOPO_PELOTAO : null,
      /* o X e o Esc desistem do item aberto (o rascunho volta a como estava antes dele); o clique fora, o Voltar do
         navegador e a peça que saiu: o que está concluído fica */
      aoFechar: function (como) { if (aberto === a) fecharTudo(como === 'x' || como === 'esc' ? 'desistir' : undefined); },
      /* a resposta pela metade: o clique fora (e o rodapé largo, fora o Cancelar) espera, com a pergunta que falta marcada */
      aoClicarFora: function (alvo) { return aberto !== a || A().podeFechar(contexto(), alvo); },
      /* o Esc com o menu do horário do Editar em quais unidades fica aberto fecha só ele */
      aoTentarFechar: function (alvo) { return !(aberto === a && !alvo && A().escDentro(contexto())); },
      /* no celular, a folha volta ao menu; a seta Voltar desiste do item, como o X */
      aoVoltar: function (tocou) { if (aberto === a) A().encerrar(contexto(), true, tocou ? 'desistir' : undefined); },
      /* a espera do dia (1 s, 10 s e o aviso em 25 s); o Tentar de novo pede o dia de novo (a leitura em curso é a mesma) */
      fraseEspera: msg().carregandoDia, fraseDemora: msg().caixaDemoraDia, falhaTitulo: msg().falhaCarregarDia,
      aoTentar: function () { if (aberto === a) api().lerDeNovo(); }
    });
    if (!a.caixa) { aberto = null; return; }
    mostrar();
  }

  /* os itens à vista de um menu (e a setinha de cada um): o menu só é trocado quando eles mudam */
  function chaveDo(menu) {
    return [].map.call(menu.querySelectorAll('[data-acao]'), function (b) {
      if (b.classList.contains('oculto') || b.closest('.oculto')) return '';
      var seta = b.querySelector('.escala-edicao-opcoes-seta');
      var textos = [].map.call(b.querySelectorAll('span'), function (s) { return s.classList.contains('oculto') ? '' : s.textContent; });
      return b.getAttribute('data-acao') + (seta && seta.classList.contains('oculto') ? '-' : '') + ':' + textos.join('/');
    }).join('|');
  }

  /* as unidades da companhia (o Editar em quais unidades fica e o Remanejar militar dependem delas): uma leitura por sessão, que
     a caixa espera para o menu chegar completo; se ela falha, o menu vem sem esses itens */
  function unidadesProntas(a) {
    var R = RW.escalasPainelRemanejar;
    if (!R || R.unidadesProntas() || a.semUnidades) return true;
    R.prepararUnidades().then(function (lista) { if (!lista) a.semUnidades = true; if (aberto === a && a.esperando) mostrar(); });
    return false;
  }

  /* o mês da Extrajornada (o Editar a extra do dia do pelotão e o Editar a extrajornada do nome de quem está de extra),
     pedido já no clique, junto com o dia: a caixa espera por ele só na 1ª vez no mês (depois, o que se sabe dele fica,
     mesmo com o Salvar); se a leitura falha, o menu vem sem os itens */
  function extraPronta(a) {
    var X = RW.escalasCelulaExtra;
    if (a.extraLida || !X || !X.falta(dia)) return true;
    var mil = a.tipo === 'nome' ? api().militarDoDia(a.cpf) : null;
    if (a.tipo !== 'pelotao' && !(mil && mil.janelas.some(function (j) { return j.origem === 'extra'; }))) return true;
    X.adiantar(dia).then(function () { a.extraLida = true; if (aberto === a && a.esperando) mostrar(); });
    return false;
  }

  /* o conteúdo da caixa 1: o menu do nome ou o do pelotão, quando o dia chega. Até lá, a caixa mostra as faixas
     (geral-caixa-flutuante.js), que ficam o mínimo na tela depois de aparecer (Carregando, REGRAS §4) */
  function mostrar() {
    var a = aberto;
    if (!a || !a.caixa) return;
    if (!ativo() || !api().livre() || api().carregando() || !api().dados() || !unidadesProntas(a) || !extraPronta(a)) {
      a.esperando = true;
      return;
    }
    var falta = a.caixa.faltaForma();
    if (falta > 0) {
      a.esperando = true;
      clearTimeout(a.relogio);
      a.relogio = setTimeout(function () { if (aberto === a) mostrar(); }, falta);
      return;
    }
    a.esperando = false;
    var menu;
    if (a.tipo === 'pelotao') menu = A().menuDoPelotao(contexto());
    else if (a.tipo === 'oficial') menu = RW.escalasCelulaOficial.menu(contexto());
    else if (a.tipo === 'sobreaviso') menu = RW.escalasCelulaSobreavisoCaixa.menu(contexto());
    else if (a.linha === 'fora-escala') menu = RW.escalasCelulaFora.menu(contexto());
    else {
      a.cfg = cfgDe(a);
      menu = RW.escalasPainelLinhaMenu.menuDaCelula(a.cfg, function (acao, botao) {
        if (aberto === a) A().fazer(acao, botao, contexto());
      });
      A().prepararMenu(contexto(), menu);
    }
    /* o dia que não tem o sobreaviso que foi clicado (a leitura mudou): o painel do dia */
    if (!menu && a.tipo === 'sobreaviso') { fecharTudo('guardar'); abrirPainel(null); return; }
    if (!menu) return;
    if (a.tipo === 'oficial' || a.tipo === 'sobreaviso' || a.linha === 'fora-escala') semPainel(menu);
    /* o menu sem nenhum item à vista (com o painel já aberto no dia, quando o Abrir o painel do dia era o único): a caixa
       não fica vazia */
    if (![].some.call(menu.querySelectorAll('[data-acao]'), function (b) { return !b.closest('.oculto'); })) { fecharTudo('guardar'); return; }
    var chave = chaveDo(menu), novo = chave !== a.chave;
    if (novo) { a.chave = chave; a.menu = menu; }
    acertarAlto();
    if (novo) a.caixa.conteudo(menu);
  }

  /* no menu do Oficial de Área, do sobreaviso e de quem está fora da escala, com o painel já aberto no dia da caixa: sem
     o Abrir o painel do dia e sem o traço de antes dele */
  function semPainel(menu) {
    var item = menu.querySelector('[data-acao="painel"]');
    if (!item || !dia || !RW.escalasPainel.abertoNoDia(dia.unidadeId, dia.iso)) return;
    item.classList.add('oculto');
    var traco = item.previousElementSibling;
    if (traco && traco.classList.contains('dropdown-divisor')) traco.classList.add('oculto');
  }

  /* o alto do menu aberto (escalas-celula-alto.js), pela linha de agora */
  function acertarAlto() {
    var a = aberto;
    if (a && a.caixa && a.menu) RW.escalasCelulaAlto.por(a, dia);
  }

  /* o que o menu precisa saber da pessoa no dia, pelo tipo da linha clicada (a mesma montagem das linhas do painel) */
  function cfgDe(a) {
    var dados = api().dados() || {}, cpf = a.cpf, base = { visao: 'celula' };
    var de = function (x) { return x.cpf === cpf; };
    if (a.linha === 'folga') {
      /* uma linha riscada por folga e por mudança de dia: a da linha clicada (a do dia guardado antes, sem o número, a
         primeira dele) */
      var doDia = (dados.folgas || []).filter(de);
      var f = doDia.filter(function (x) { return a.lancamento && x.lancamento_id === a.lancamento; })[0] || doDia[0];
      if (f) return Object.assign(base, { tipo: 'folga', militar: { cpf: cpf, grad: f.grad, nome: f.nome, periodos: [] }, folga: f });
    } else if (a.linha === 'saida') {
      var s = (dados.saidas || []).filter(de)[0];
      if (s) return Object.assign(base, { tipo: 'saida', militar: { cpf: cpf, grad: s.grad, nome: s.nome, periodos: [{ hi: s.hi, hf: s.hf }] }, saida: s.saida,
        ultimo: s.ultimo || null, dias: s.dias || [] });
    } else if (a.linha === 'fora' || a.linha === 'trocado') {
      /* quem foi daqui para outra unidade e quem saiu numa troca: a mesma montagem das caixas Em outra unidade e Saiu por
         troca do painel (escalas-painel-linha-menu.js) */
      var LM = RW.escalasPainelLinhaMenu;
      var riscada = a.linha === 'fora' ? LM.linhaDoRemanejado(cpf) : LM.linhaDoTrocado(cpf);
      if (riscada) return Object.assign(base, riscada);
    } else if (a.linha === 'militar') {
      var mil = api().militarDoDia(cpf);
      if (mil) {
        var periodos = (mil.janelas || []).map(copiar);
        /* as trocas pelas quais ele está no dia (o Editar e o Cancelar a troca da linha de quem entrou), as mesmas do painel */
        return Object.assign(base, { tipo: 'militar', militar: { cpf: cpf, grad: mil.grad, nome: mil.nome, periodos: periodos }, periodos: periodos,
          trocas: RW.escalasPainelLinhaMenu.trocasDeQuemEntrou(cpf) });
      }
    }
    return Object.assign(base, { tipo: 'nada', militar: { cpf: cpf, grad: '', nome: '', periodos: [] } });
  }

  /* ---------- o painel ---------- */

  /* o painel do dia (cpf: na aba Funções, com o menu da primeira linha dele, ou, com opcoes.fazerAcao, já na tela do item;
     sem cpf, opcoes.fazerAcao é do dia: o Registrar troca de serviço do pelotão; opcoes.secao: a aba (a Militares, pelo
     Militares do dia); no mesmo dia, ele
     continua o que a célula mexeu */
  function abrirPainel(cpf, opcoes) {
    var d = dia;
    opcoes = opcoes || {};
    if (!d) return;
    var pedido = cpf || opcoes.fazerAcao;
    RW.escalasPainel.abrirDia(d, opcoes.secao || (pedido ? 'distribuicao' : null),
      pedido ? { abrirMenuDe: cpf || null, fazerAcao: opcoes.fazerAcao || null } : null);
  }

  /* ---------- o clique ---------- */

  function tipoDaLinha(linha) {
    for (var i = 0; i < TIPOS.length; i++) if (linha.matches(TIPOS[i][0])) return TIPOS[i][1];
    return 'militar';
  }

  function cliqueNoNome(cel, linha) {
    var cpf = linha.getAttribute('data-cpf'), d = diaDe(cel), tipo = tipoDaLinha(linha);
    var lancamento = linha.getAttribute('data-lancamento');   // a folga ou a mudança da linha riscada
    var saida = linha.getAttribute('data-saida');             // a saída à mão de quem está no Fora da escala
    var a = aberto;
    if (a && a.tipo === 'nome' && mesmo(a, d.unidadeId, d.iso) && a.cpf === cpf && a.linha === tipo && a.lancamento === lancamento
      && a.caixa && a.caixa.aberta()) return;
    fecharTudo();
    irPara(d, function () {
      abrirCaixa({ tipo: 'nome', unidadeId: d.unidadeId, iso: d.iso, cpf: cpf, linha: tipo, lancamento: lancamento, saida: saida }, linha,
        L().noDia(nomeDa(linha), diaMes(d.iso)), [pecaDoPelotao(cel)]);
    });
  }

  /* o pelotão: o bloco do calendário (com o nome dele) ou a célula */
  function pecaDoPelotao(cel) { return cel.closest('.escala-calendario-unidade') || cel; }

  /* o sobreaviso: a caixa ao lado do nome ou da linha do que falta (com o pelotão marcado junto) ou do dia */
  function cliqueNoSobreaviso(cel, sob) {
    var peca = sob.linha || sob.falta;
    abrirSobreaviso(diaDe(cel), peca || pecaDoPelotao(cel), sob.cpf,
      L().noDia(sob.linha ? nomeDa(sob.linha) : RW.mensagens.escala.sobreaviso.dica, diaMes(diaDe(cel).iso)), peca ? [pecaDoPelotao(cel)] : null);
  }

  /* a caixa do sobreaviso no dia d (cpf: o nome; null: o dia); fixa: a peça fica a mesma (a aba Militares, fora da grade
     de células) */
  function abrirSobreaviso(d, peca, cpf, titulo, junto, fixa) {
    var a = aberto;
    if (a && a.tipo === 'sobreaviso' && mesmo(a, d.unidadeId, d.iso) && a.cpf === cpf && a.caixa && a.caixa.aberta()) return;
    fecharTudo();
    irPara(d, function () {
      abrirCaixa({ tipo: 'sobreaviso', unidadeId: d.unidadeId, iso: d.iso, cpf: cpf, fixa: fixa ? peca : null,
        falta: !cpf && !fixa && peca.classList.contains('linha-escalado--sobreaviso-falta') }, peca, titulo, junto);
    });
  }

  function cliqueNoBloco(cel) {
    var d = diaDe(cel), a = aberto;
    if (a && a.tipo === 'pelotao' && mesmo(a, d.unidadeId, d.iso) && a.caixa && a.caixa.aberta()) return;
    fecharTudo();
    /* o mês da Extrajornada (o Editar a extra do dia) começa a ser lido junto com o dia */
    if (RW.escalasCelulaExtra) RW.escalasCelulaExtra.adiantar(d);
    irPara(d, function () {
      abrirCaixa({ tipo: 'pelotao', unidadeId: d.unidadeId, iso: d.iso }, pecaDoPelotao(cel), L().noDia(d.unidadeNome, diaMes(d.iso)));
    });
  }

  /* o clique numa célula (escalas-painel.js): true quando é da célula; false, o painel abre, como sempre */
  function clique(ev, cel) {
    var pode = podeNaCelula(cel);
    if (!pode) return false;
    /* o sobreaviso (o nome, o que falta ou, na página Sobreaviso, o dia): a caixa dele, para quem mexe nele; para os
       outros, o painel no bloco dele (escalas-celula-sobreaviso-caixa.js) */
    var sob = RW.escalasCelulaSobreavisoCaixa ? RW.escalasCelulaSobreavisoCaixa.alvo(ev, cel) : null;
    if (sob && !sob.pode) return false;
    if (soLevarPainel(diaDe(cel))) return true;
    if (pode === 'antigo') { avisoAntigo(cel); return true; }
    /* o nome da Operação Verão (op-verao-celula.js) não é da escala: o menu dele, para quem administra a companhia
       (cliqueNaOpVerao); para os outros, vale como o espaço vazio do dia */
    var linha = ev.target.closest('.linha-escalado[data-cpf]:not([data-op-verao])');
    if (pode === 'atualizando') { avisoAtualizando(cel, linha); return true; }
    if (sob) { cliqueNoSobreaviso(cel, sob); return true; }
    var opVerao = ev.target.closest('.linha-escalado[data-op-verao]');
    if (opVerao && opVerao.closest('.escala-mes-celula') === cel && cliqueNaOpVerao(cel, opVerao)) return true;
    if (!linha || linha.closest('.escala-mes-celula') !== cel) cliqueNoBloco(cel);
    else if (linha.matches(AFASTADO) && RW.afastamentosCelula) cliqueNoAfastamento(cel, linha);
    else if (!(linha.getAttribute('data-situacao') === 'extra' && RW.escalasCelulaExtra && RW.escalasCelulaExtra.clique(cel, linha))) cliqueNoNome(cel, linha);
    return true;
  }

  /* a linha do afastado ou da autorização de viagem: a caixa da página Afastamentos (afastamentos-celula.js), com o Abrir
     o painel do dia no fim; com o painel aberto no dia, o lápis aberto nele fecha */
  function cliqueNoAfastamento(cel, linha) {
    var d = diaDe(cel);
    fecharTudo();
    painelNoDia(d);
    RW.afastamentosCelula.abrirNaEscala(cel, linha, function () { RW.escalasPainel.abrirDia(d, null); });
  }

  /* o nome do grupo da Operação Verão: o menu dele (op-verao-caixa.js › abrirNaEscala, o mesmo do lápis do quadro dela no
     painel do dia); com o painel aberto no dia, o lápis aberto nele fecha. false: quem não administra a companhia (o
     clique vale como o espaço vazio do dia) */
  function cliqueNaOpVerao(cel, linha) {
    var K = RW.opVeraoCaixa;
    if (!K || !K.podeNaEscala(cel)) return false;
    fecharTudo();
    painelNoDia(diaDe(cel));
    return K.abrirNaEscala(cel, linha);
  }

  /* o dia de mais de 7 dias atrás: a caixa do pelotão com o aviso; o painel abre só pelo item dela */
  function avisoAntigo(cel) {
    var d = diaDe(cel);
    fecharTudo();
    RW.caixaFlutuante.aviso({ peca: pecaDoPelotao(cel), topo: TOPO_PELOTAO, texto: msg().diaAntigo,
      titulo: L().noDia(d.unidadeNome, diaMes(d.iso)), aoPainel: function () { RW.escalasPainel.abrirDia(d, null); } });
  }

  /* o dia que a fila do recálculo ainda vai refazer: a caixa com o aviso (ninguém mexe num dia que vai mudar), no lugar
     do menu que foi pedido: colada no nome clicado, como o menu do nome, ou no pelotão; o painel abre só pelo item dela.
     Com a caixa aberta, o dia passa na frente da fila. Quando ele fica pronto, com a caixa ainda aberta, o clique segue para o menu do nome clicado (o mesmo militar no dia
     refeito) ou, sem ele, para o do pelotão */
  function avisoAtualizando(cel, linha) {
    var d = diaDe(cel), cpf = linha ? linha.getAttribute('data-cpf') : null;
    fecharTudo();
    var caixa = RW.caixaFlutuante.aviso({ peca: linha || pecaDoPelotao(cel), junto: linha ? [pecaDoPelotao(cel)] : [],
      topo: linha ? null : TOPO_PELOTAO, texto: msg().diaAtualizandoCaixa,
      titulo: L().noDia(d.unidadeNome, diaMes(d.iso)), aoPainel: function () { RW.escalasPainel.abrirDia(d, null); } });
    if (!caixa) return;
    RW.escalaAtualizando.esperar(d.unidadeId, d.iso, { ainda: caixa.aberta }).then(function () {
      if (!caixa.aberta()) return;   // a caixa fechou antes: nada a seguir
      var agora = document.querySelector('.escala-mes-celula[data-unidade-id="' + d.unidadeId + '"][data-iso="' + d.iso + '"]');
      if (!agora) { caixa.fechar(); return; }
      var nome = cpf ? agora.querySelector('.linha-escalado[data-cpf="' + cpf + '"]') : null;
      caixa.fechar();
      if (nome) cliqueNoNome(agora, nome);
      else cliqueNoBloco(agora);
    });
  }

  /* o Oficial de Área do título do dia (escalas-celula-oficial.js): a caixa dele, no dia da companhia (d); cpf: o do título */
  function abrirOficial(d, peca, titulo, cpf) {
    var a = aberto;
    if (a && a.tipo === 'oficial' && mesmo(a, d.unidadeId, d.iso) && a.caixa && a.caixa.aberta()) return;
    fecharTudo();
    irPara(d, function () { abrirCaixa({ tipo: 'oficial', unidadeId: d.unidadeId, iso: d.iso, titulo: cpf }, peca, titulo); });
  }

  /* fecha a caixa (modo: 'guardar', o que está concluído fica sem ler o dia de novo, porque o painel vai abrir nele;
     'largar', sai tudo, porque o rascunho já foi gravado ou descartado; 'desistir', o X e o Esc: o que o item aberto fez
     sai do rascunho; sem modo, o concluído fica) */
  function fecharTudo(modo) {
    var a = aberto;
    aberto = null;
    if (RW.extrajornadaCelula) RW.extrajornadaCelula.esquecer();   // a caixa da extra também
    if (RW.opVeraoCaixa) RW.opVeraoCaixa.fecharNaEscala();         // e a do nome da Operação Verão
    if (!a) return;
    clearTimeout(a.relogio);
    if (A()) A().fechar(a, modo);
    if (a.caixa) a.caixa.fechar();
  }

  /* ---------- a grade refeita ---------- */

  /* a linha dele no bloco, do tipo da clicada (a de serviço; a riscada, quando é a única; com o número, a da mesma folga
     ou mudança) */
  function linhaDe(cel, cpf, tipo, lancamento) {
    var todas = [].slice.call(cel.querySelectorAll('.linha-escalado[data-cpf="' + cpf + '"]'));
    var doTipo = todas.filter(function (l) {
      return tipoDaLinha(l) === tipo && (!lancamento || l.getAttribute('data-lancamento') === lancamento);
    })[0] || todas.filter(function (l) { return tipoDaLinha(l) === tipo; })[0];
    var deServico = todas.filter(function (l) { return !l.matches(RISCADAS); })[0];
    return doTipo || deServico || todas[0] || null;
  }

  /* a célula do dia aberto na grade da tela */
  function celulaDe(a) {
    var corpo = document.querySelector('.conteudo .pagina-corpo');
    return corpo ? corpo.querySelector('.escala-mes-celula[data-unidade-id="' + a.unidadeId + '"][data-iso="' + a.iso + '"]') : null;
  }

  /* a peça da caixa do sobreaviso: o nome clicado; com a lista do dia aberta (escalas-celula-sobreaviso-caixa.js), sem ele
     (tirado nela), a linha do que falta, outro nome do sobreaviso ou o pelotão. A caixa do dia, na linha do que falta ou no
     pelotão */
  function pecaDoSobreaviso(a, cel) {
    var nome = a.cpf ? cel.querySelector('.linha-escalado--sobreaviso[data-cpf="' + a.cpf + '"]') : null;
    if (nome || (a.cpf && a.acao !== 'sobreaviso')) return nome;
    var falta = a.cpf || a.falta ? cel.querySelector('.linha-escalado--sobreaviso-falta') : null;
    return falta || (a.cpf && cel.querySelector('.linha-escalado--sobreaviso')) || pecaDoPelotao(cel);
  }

  /* a peça de agora (a grade refaz a célula a cada mudança): a caixa segue a linha nova; o militar que acabou de entrar
     ganha a caixa quando a linha dele aparece */
  function acharPeca() {
    refazer = false;
    var a = aberto;
    if (!a) return;
    var cel = a.tipo === 'oficial' ? null : celulaDe(a);
    var peca = a.tipo === 'oficial' ? RW.escalasCelulaOficial.peca(a)
      : a.fixa ? (a.fixa.isConnected ? a.fixa : null)
      : !cel ? null : a.tipo === 'pelotao' ? pecaDoPelotao(cel)
      : a.tipo === 'sobreaviso' ? pecaDoSobreaviso(a, cel)
      : linhaDe(cel, a.cpf, a.linha, a.lancamento);
    /* o nome e a linha do que falta levam o pelotão junto (sem a linha do que falta, a caixa fica no pelotão) */
    var junto = cel && !a.fixa && peca !== pecaDoPelotao(cel) && (a.tipo === 'nome' || a.tipo === 'sobreaviso') ? [pecaDoPelotao(cel)] : [];
    if (!a.caixa) return;
    if (!peca) { fecharTudo(); return; }
    a.caixa.trocarPeca(peca, junto);
    acertarAlto();
  }

  function acharDeNovo() {
    if (!refazer) { refazer = true; requestAnimationFrame(acharPeca); }
  }

  /* quem edita o dia na célula (a caixa abre no nome): os nomes ganham a borda ao passar o mouse (escalas-mes.css); para
     quem só lê, o clique abre o painel do dia, e só o pelotão ganha a borda */
  function edita(cel) {
    return !!RW.sessao && RW.sessao.podeAdministrar('pelotao', cel.dataset.unidadeId) && cel.dataset.iso >= limite();
  }

  /* a célula da grade foi refeita (escalas-celula.js): a marca de quem edita; a caixa aberta nela acha a peça nova no
     próximo quadro */
  function decorar(cel) {
    if (!naEscala(cel)) return;
    var pode = edita(cel);
    cel.classList.toggle('escala-mes-celula--edita', pode);
    if (pode && RW.escalasCelulaAdiantar) RW.escalasCelulaAdiantar.aoEntrar(diaDe(cel));
    if (RW.extrajornadaCelula) RW.extrajornadaCelula.procurar(cel.dataset.unidadeId, cel.dataset.iso);
    /* a caixa do afastamento e a do nome da Operação Verão acompanham a linha nova (uma vez por quadro) */
    var afastamento = RW.afastamentosCelula, opVerao = RW.opVeraoCaixa;
    if (((afastamento && afastamento.abertaNaEscala()) || (opVerao && opVerao.abertaNaEscala())) && !refazerOutras) {
      refazerOutras = true;
      requestAnimationFrame(function () {
        refazerOutras = false;
        if (afastamento && afastamento.abertaNaEscala()) afastamento.reancorar();
        if (opVerao && opVerao.abertaNaEscala()) opVerao.reancorar();
      });
    }
    var a = aberto;
    if (!a) return;
    var d = diaDe(cel);
    if (!mesmo(a, d.unidadeId, d.iso)) return;
    acharDeNovo();
    /* quem está entrando pela lista do serviço: a linha dele volta com o horário do rascunho */
    if (A() && A().reporNova) A().reporNova(contexto());
  }

  /* ---------- a página ---------- */

  /* a entrada na Escala, a troca de mês: a célula começa limpa, e o rascunho de todos os dias sai (a troca de mês pergunta
     antes) */
  function largar() {
    var tinha = ativo(), a = aberto;
    aberto = null;
    if (a && a.caixa) a.caixa.fechar();
    if (RW.extrajornadaCelula) RW.extrajornadaCelula.esquecer();
    dia = null;
    if (tinha && api().celula()) E().reset();   // o rascunho na lista do painel aberto é dele
    if (S() && S().pendente()) S().descartarTudo();
  }

  RW.escalasCelulaEditar = {
    clique: clique,
    decorar: decorar,
    /* o dia do rodapé largo, com o painel fechado (escalas-painel-salvar.js): { unidadeId, iso, secao, unidadeNome } */
    contexto: function () {
      return ativo() ? { unidadeId: dia.unidadeId, iso: dia.iso, secao: 'distribuicao', unidadeNome: dia.unidadeNome } : null;
    },
    /* é o dia que a célula está mexendo? (o painel que abre nele continua o rascunho; a leitura antes do clique,
       escalas-celula-adiantar.js, pula esse dia) */
    ehDia: function (unidadeId, iso) { return ativo() && mesmo(dia, unidadeId, iso); },
    /* a célula abre a caixa (true), o aviso do dia antigo ('antigo') ou o painel (false)? (escalas-celula-adiantar.js lê
       o dia antes do clique só na que abre a caixa) */
    podeNaCelula: podeNaCelula,
    /* há mudança não salva em algum dia? */
    pendente: function () { return !!S() && S().pendente(); },
    /* o painel do dia vai abrir: a caixa fecha (o que está concluído fica) e a célula deixa o dia */
    passarAoPainel: function () {
      if (RW.extrajornadaCelula) RW.extrajornadaCelula.esquecer();
      if (!dia && !aberto) return;
      fecharTudo('guardar');
      dia = null;
    },
    /* o Ctrl+Z e o Ctrl+Y do rodapé: a caixa fecha antes */
    fechar: function () { fecharTudo(); },
    /* o Salvar, o Cancelar ou o dia mudado no banco: nada fica aberto (o rascunho já foi gravado ou descartado) */
    esquecer: function () { fecharTudo('largar'); },
    /* a troca de mês: com mudança não salva em algum dia, o aviso de descartar antes (todos os dias); seguir() troca */
    antesDeMudar: function (seguir) {
      if (!(S() && S().pendente())) {
        if (ativo()) largar(); else if (aberto) fecharTudo();
        seguir();
        return;
      }
      RW.escalasPainel.confirmarDescarte(function () { largar(); seguir(); });
    },
    largar: largar,
    /* a leitura dos motivos chegou (escalas-celula-dica.js): o alto do menu aberto */
    acertarAlto: acertarAlto,
    /* com o painel aberto, ele vai para o dia clicado (a caixa da extra, escalas-celula-extra.js, também) */
    painelNoDia: painelNoDia,
    /* com o painel aberto em outro dia, o clique só leva o painel (o Oficial de Área do título, escalas-celula-oficial.js) */
    soLevarPainel: soLevarPainel,
    /* o Oficial de Área do título (escalas-celula-oficial.js): a caixa, a peça nova com a grade refeita e o hoje − 7; a
       caixa do sobreaviso fora da grade de células (escalas-celula-sobreaviso-caixa.js) */
    abrirOficial: abrirOficial, acharDeNovo: acharDeNovo, limite: limite, abrirSobreaviso: abrirSobreaviso
  };
})();
