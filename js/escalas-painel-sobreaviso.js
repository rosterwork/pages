/* ============================================================
   ESCALAS — painel do dia › o bloco Sobreaviso (aba Funções)
   O sobreaviso da companhia no dia (ler_distribuicao_dia ›
   sobreaviso: { companhia_id, unidade_id, falta, militares }; com
   unidade_id, as regras da companhia dizem "de cada pelotão" e é o
   desse pelotão), no grupo Geral, depois dos Estagiários, para
   todos (na Escala e, só para ver, na aba Funções do painel do dia da
   Extrajornada; o "Como fica a escala" das Pendências não o mostra). Quem administra
   a companhia (ou o pelotão, no sobreaviso de cada pelotão) tem o
   lápis de cada um (Mudar o horário e Remover do sobreaviso) e, no
   nome do título, o Editar o sobreaviso (sem ninguém, Adicionar). O
   Mudar o horário e a lista de quem está no dia, do Editar, abrem ao
   lado do menu, com as mesmas caixas da grade
   (escalas-celula-sobreaviso-caixa.js); com a da linha aberta, a lista
   espera ela fechar. O rascunho de outro dia fica guardado na
   gaveta (escalas-rascunho-dias.js) e volta com o dia. Cada escolha entra no rascunho daqui na
   hora (o Desfazer e o Refazer da aba Funções passam por aqui antes
   do rascunho do Dia) e só grava no Salvar do rodapé largo
   (escalas-painel-salvar.js manda a parte "sobreaviso" do
   escala_painel_salvar). A lista do Militar vem do banco
   (sobreaviso_candidatos): os mais antigos, os mais modernos e quem
   não pode, primeiro quem está há mais tempo sem sobreaviso, com a
   data do último. Na célula da grade, o clique num nome do sobreaviso abre,
   para quem mexe nele, a caixa ao lado (escalas-celula-sobreaviso-
   caixa.js, pelo naCaixa: o mesmo rascunho, sem o painel); para os
   outros, o painel com o lápis dele aberto. A grade mostra o
   rascunho (escalas-celula-sobreaviso.js › rascunho). Quem o
   administrador pôs ou mudou fica fixado (o sistema não o muda), como
   a função fixada: o selo Fixado para quem mexe, o cadeado para os
   outros e na grade. Na lista Militares do dia do painel
   (escalas-painel-militares.js), o mesmo bloco é o grupo Sobreaviso
   (naLista): as mesmas linhas, o mesmo lápis e o mesmo Editar do
   título, sem o nome da função e sem a linha do que falta, e só com
   alguém (com a caixa aberta, até ela fechar).
   Não cria HTML nem escreve estilo.
   API: RosterWork.escalasPainelSobreaviso.{ montar(corpo, dados, ctx, naLista),
   clique(evento), contar(), doDia(s, iso), envio(), descartar(), aposGravar(),
   podeDesfazer(), podeRefazer(), desfazer(), refazer(), naCaixa }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var dia = null;          // { chave, companhia, unidadeId, iso, falta, antes, agora }
  var pilha = [];          // os "agora" de antes de cada mudança (o Desfazer volta um)
  var pilhaRefazer = [];   // os desfeitos
  var tela = null;         // o bloco na tela: { bloco, editavel }
  var menuPedido = null;   // o cpf cujo lápis abre quando o bloco aparecer (o clique na célula da grade)
  var caixa = null;        // a caixa aberta (a lista do dia ou o Mudar o horário): { chave (do dia), agora (a lista de antes dela), naLinha (a do lápis de uma linha do painel) }

  function msg() { return RW.mensagens.escala.sobreaviso; }
  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }
  function copia(lista) { return (lista || []).map(function (m) { return Object.assign({}, m); }); }
  function diaMes(iso) { return RW.data.isoParaBR(iso).slice(0, 5); }
  function soHora(t) { return t ? String(t).slice(0, 2) + 'h' : ''; }
  function deAntes(cpf) { return dia.antes.filter(function (x) { return x.cpf === cpf; })[0] || null; }
  function deAgora(cpf) { return dia.agora.filter(function (x) { return x.cpf === cpf; })[0] || null; }
  /* o bloco aparece na Escala e na aba Funções do painel do dia da Extrajornada (lá, só para ver) */
  function naEscala() { return !!document.querySelector('.conteudo #escala-modos, .conteudo #extrajornada-abas'); }

  /* o dia ainda pode mudar: até 7 dias atrás (o banco confere de novo) */
  function noLimite(iso) {
    var d = RW.data.diaDeServico();
    d.setDate(d.getDate() - 7);
    var limite = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    return iso >= limite;
  }

  /* ---------- o rascunho ---------- */

  /* o dia d ficou diferente do lido: alguém entrou, saiu ou mudou de horário (d: o de agora ou um guardado na gaveta) */
  function mudouEm(d) {
    if (!d) return false;
    function em(lista, cpf) { return lista.filter(function (x) { return x.cpf === cpf; })[0] || null; }
    return d.agora.some(function (m) {
      var a = em(d.antes, m.cpf);
      return !a || a.horaInicio !== m.horaInicio || a.horaFim !== m.horaFim;
    }) || d.antes.some(function (a) { return !em(d.agora, a.cpf); });
  }
  function mudou() { return mudouEm(dia); }

  /* as alterações não salvas, como no rascunho do Dia: os passos dados, com o da caixa aberta (pelo menos 1), só com o dia
     diferente */
  function contar() { return mudou() ? Math.max(1, pilha.length + (caixaMudou() ? 1 : 0)) : 0; }

  function avisar() {
    naGrade();
    window.dispatchEvent(new CustomEvent('rosterwork_escala_rascunho', { detail: { parte: 'sobreaviso' } }));
  }

  /* o rascunho como vai ficar: quem entra e o horário mudado ficam como do administrador (o cadeado), como no Salvar */
  function comoVaiFicar(d) {
    return copia(d.agora).map(function (m) {
      var a = d.antes.filter(function (x) { return x.cpf === m.cpf; })[0] || null;
      m.origem = a && a.horaInicio === m.horaInicio && a.horaFim === m.horaFim ? a.origem : 'administrador';
      return m;
    });
  }

  /* a grade mostra o dia como vai ficar (escalas-celula-sobreaviso.js): com mudança, o rascunho; sem, o gravado. gravou: o
     que foi gravado fica na grade até a leitura nova chegar. d: o dia de agora ou um guardado na gaveta */
  function naGradeDe(d, gravou) {
    if (!d || !RW.escalasCelulaSobreaviso) return;
    RW.escalasCelulaSobreaviso.rascunho(d.chave, d.iso, gravou || mudouEm(d) ? comoVaiFicar(d) : null, !!gravou, d.antes);
  }
  function naGrade(gravou) { naGradeDe(dia, gravou); }

  /* ---------- a gaveta dos dias (escalas-rascunho-dias.js; só na Escala) ---------- */

  function G() { return RW.escalasRascunhoDias || null; }
  /* o dia de agora sai: com mudança ou passo, fica guardado (a grade continua mostrando o rascunho dele) */
  function guardarAgora() {
    guardarCaixa();
    if (G() && dia && (mudou() || pilha.length || pilhaRefazer.length)) {
      G().guardar('sobreaviso', { chave: dia.chave, unidadeId: dia.unidadeId, iso: dia.iso,
        estado: { dia: dia, pilha: pilha, pilhaRefazer: pilhaRefazer } });
    }
    dia = null; pilha = []; pilhaRefazer = [];
  }
  function trazerGuardado(chave) {
    var item = G() && G().tirar('sobreaviso', chave);
    if (!item) return;
    dia = item.estado.dia; pilha = item.estado.pilha; pilhaRefazer = item.estado.pilhaRefazer;
  }

  /* uma mudança é um passo do Desfazer (também na ordem dos passos de todos os dias, escalas-rascunho-dias.js); com a caixa
     aberta no dia, o passo é um só, o dela; com a da linha do painel, a lista se refaz só quando ela fechar (refeita, a
     lista a fecharia) */
  function guardarPasso(agora) {
    pilha.push(agora);
    pilhaRefazer = [];
    if (G()) G().passou('sobreaviso', dia.chave);
  }
  function mudar(fazer) {
    if (!naCaixaAberta()) guardarPasso(copia(dia.agora));
    fazer();
    if (!caixa || !caixa.naLinha) desenhar();
    avisar();
  }

  /* a caixa (a lista do dia e o Mudar o horário): tudo o que se faz nela é um passo só, que entra quando ela
     termina (com a caixa aberta, o Desfazer não liga por causa dela); desistir (o X e o Esc), o dia volta a como estava
     antes dela (na da linha do painel, a lista ainda mostra esse dia: ela não se refaz, e o menu da linha fica) */
  function naCaixaAberta() { return !!caixa && !!dia && dia.chave === caixa.chave; }
  function caixaMudou() { return naCaixaAberta() && JSON.stringify(caixa.agora) !== JSON.stringify(dia.agora); }
  function terminarCaixa(desistir) {
    var antes = caixaMudou() ? caixa.agora : null, naLinha = !!caixa && caixa.naLinha;
    caixa = null;
    if (!antes) return;
    if (desistir) dia.agora = antes; else guardarPasso(antes);
    if (!desistir || !naLinha) desenhar();
    avisar();
  }
  /* a caixa aberta termina, guardada (a da linha do painel fecha, e o que mudou nela já é um passo) */
  function guardarCaixa() {
    if (caixa && caixa.naLinha && RW.escalasPainelAoLado) RW.escalasPainelAoLado.fechar();
    terminarCaixa(false);
  }

  /* o que vai para o Salvar: { antes, depois } (cada um [{ cpf, hi, hf }]), ou null sem mudança (d: um dia guardado na
     gaveta; sem ele, o de agora) */
  function envio(d) {
    d = d || dia;
    if (!mudouEm(d)) return null;
    var curto = function (lista) { return lista.map(function (m) { return { cpf: m.cpf, hi: m.horaInicio, hf: m.horaFim }; }); };
    return { antes: curto(d.antes), depois: curto(d.agora) };
  }

  function descartar() {
    caixa = null;
    if (!dia) return;
    dia.agora = copia(dia.antes);
    pilha = []; pilhaRefazer = [];
    desenhar();
    naGrade();
  }

  /* gravou: o painel lê o dia de novo e o bloco recomeça dele */
  function aposGravar() {
    if (dia && mudou()) naGrade(true);
    caixa = null;
    dia = null; pilha = []; pilhaRefazer = [];
  }

  function podeDesfazer() { return !!dia && pilha.length > 0; }
  function podeRefazer() { return !!dia && pilhaRefazer.length > 0; }
  function desfazer() {
    guardarCaixa();
    if (!podeDesfazer()) return;
    pilhaRefazer.push(copia(dia.agora));
    dia.agora = pilha.pop();
    desenhar();
    avisar();
  }
  function refazer() {
    guardarCaixa();
    if (!podeRefazer()) return;
    pilha.push(copia(dia.agora));
    dia.agora = pilhaRefazer.pop();
    desenhar();
    avisar();
  }

  /* ---------- o bloco ---------- */

  /* o dia do sobreaviso (s: o do ler_distribuicao_dia), do painel ou da caixa da célula: o rascunho de antes fica enquanto
     tem mudança ou passo a refazer no mesmo dia da mesma companhia (no sobreaviso de cada pelotão, do mesmo pelotão) */
  function preparar(s, unidadeId, iso) {
    if (!s) return false;
    var chave = chaveDe(s, iso);
    /* outro dia: o de agora, com mudança ou passo, vai para a gaveta (escalas-rascunho-dias.js), e o deste volta dela */
    if (dia && dia.chave !== chave) guardarAgora();
    if (!dia) trazerGuardado(chave);
    if (!dia || dia.chave !== chave || (!contar() && !pilha.length && !pilhaRefazer.length)) {
      dia = diaGravado(s, unidadeId, iso);
      pilha = []; pilhaRefazer = [];
    }
    return true;
  }
  function chaveDe(s, iso) { return (s.unidade_id || s.companhia_id) + '|' + iso; }
  function diaGravado(s, unidadeId, iso) {
    return { chave: chaveDe(s, iso), companhia: s.companhia_id, unidadeId: unidadeId, iso: iso, falta: s.falta || 0,
      antes: copia(s.militares), agora: copia(s.militares) };
  }

  /* o bloco no corpo da aba Funções (escalas-painel-editar.js › renderLista); naLista: o grupo da lista Militares do dia */
  function montar(corpo, dados, ctx, naLista) {
    tela = null;
    var s = dados && dados.sobreaviso;
    if (!s || !naEscala()) return;
    preparar(s, ctx.unidadeId, ctx.iso);
    var bloco = RW.tpl('tpl-escala-sobreaviso-bloco');
    if (!bloco) return;
    var quem = s.unidade_id ? ['pelotao', s.unidade_id] : ['companhia', s.companhia_id];
    var editavel = !!ctx.admin && !!(RW.sessao && RW.sessao.podeAdministrar(quem[0], quem[1])) && noLimite(ctx.iso);
    /* para quem edita o sobreaviso do dia, o nome do título tem o Editar o sobreaviso */
    var P = RW.escalasPainel && RW.escalasPainel.pecas;
    var item = editavel && P ? RW.escalasPainelEditar.sub.lista.itemAoLado(P.menuNoTitulo(bloco, null, RW.mensagens.escala.titulo.sobreaviso),
      'tpl-escala-titulo-sobreaviso', 'sobreaviso') : null;
    corpo.appendChild(bloco);
    tela = { bloco: bloco, editavel: editavel, item: item, naLista: !!naLista };
    desenhar();
    abrirMenuPedido();
  }

  function desenhar() {
    if (!tela || !dia || !tela.bloco.isConnected) return;
    var lista = tela.bloco.querySelector('.escala-sobreaviso-bloco-lista');
    lista.textContent = '';
    var falta = tela.naLista ? 0 : Math.max(0, dia.falta + dia.antes.length - dia.agora.length);
    /* na lista Militares do dia, sem ninguém, o bloco some; com a caixa aberta, só quando ela fechar (ela abriu do título) */
    tela.bloco.classList.toggle('oculto', tela.naLista && !dia.agora.length && !naCaixaAberta());
    if (dia.agora.length || falta) {
      var grupo = RW.tpl('tpl-escala-edicao-grupo'), rotulo = RW.tpl('tpl-escala-edicao-funcao-rotulo');
      rotulo.textContent = msg().dica;
      grupo.querySelector('.escala-edicao-funcao').appendChild(rotulo);
      if (tela.naLista) grupo.classList.add('escala-edicao-grupo--militares');
      var linhas = grupo.querySelector('.escala-edicao-linhas');
      dia.agora.forEach(function (m) { linhas.appendChild(linhaDe(m)); });
      if (falta) linhas.appendChild(linhaFalta(falta));
      lista.appendChild(grupo);
    }
    if (tela.item) RW.listaDia.nomearItem(tela.item, dia.agora.length > 0);
  }

  /* um ícone na frente do nome */
  function icone(el, nome) {
    var ic = RW.tpl('tpl-escala-mes-origem');
    if (ic) { ic.querySelector('use').setAttribute('href', 'icones/todos.svg#' + nome); el.querySelector('.escala-distribuicao-icones').appendChild(ic); }
  }

  /* a linha de quem está de sobreaviso: o telefone (fora da lista Militares do dia, em que o grupo já diz), o nome, o
     horário e o lápis; "Novo" no que ainda não foi salvo; o nome
     em amarelo no dia em que ele não está livre, com o porquê na dica. O que o administrador pôs ou mudou, como a função
     fixada: o cadeado na ponta direita, antes do lápis, para quem mexe e para quem só lê (na linha com "Novo", não) */
  function linhaDe(m) {
    var el = RW.tpl('tpl-escala-edicao-linha');
    el.setAttribute('data-cpf', m.cpf);
    if (!tela.naLista) icone(el, 'icone-sobreaviso');
    el.querySelector('.escala-distribuicao-grad').textContent = m.grad || '';
    el.querySelector('.escala-distribuicao-nome').textContent = m.nome || '';
    var pessoa = el.querySelector('.escala-edicao-pessoa');
    var a = deAntes(m.cpf);
    if (!a || a.horaInicio !== m.horaInicio || a.horaFim !== m.horaFim) {
      var novo = RW.tpl('tpl-escala-edicao-novo');
      if (novo) pessoa.appendChild(novo);
    } else if (a.origem === 'administrador') {
      var cad = RW.tpl('tpl-escala-edicao-fixado');
      if (cad) { cad.setAttribute('data-dica', msg().fixado); el.querySelector('.escala-edicao-acoes').appendChild(cad); }
    }
    if (a && m.conflito) {
      el.classList.add('escala-sobreaviso-conflito');
      pessoa.setAttribute('data-dica', msg().conflito[m.conflito]);
    }
    var hora = RW.tpl('tpl-escala-distribuicao-hora');
    if (hora) {
      hora.querySelector('.escala-distribuicao-hora-ini').textContent = soHora(m.horaInicio);
      hora.querySelector('.escala-distribuicao-hora-fim').textContent = soHora(m.horaFim);
      el.querySelector('.escala-distribuicao-horas').appendChild(hora);
    }
    if (tela.editavel) {
      var dd = lapis(m);
      el.querySelector('.escala-edicao-acoes').appendChild(dd);
      menuNaLinha(el, dd);
      /* a dica do que o clique faz, no lápis e no nome (embaixo do conflito), a mesma das linhas do Dia */
      var acao = RW.mensagens.escala.linha.editar(nomeDe(m)), botao = dd.querySelector('.escala-edicao-lapis');
      botao.setAttribute('aria-label', acao);
      if (RW.escalasPainelLinhaMenu) RW.escalasPainelLinhaMenu.dica(el, botao, acao);
    }
    return el;
  }

  /* a linha toda abre o menu dela, como a do Dia (escalas-painel-linha-menu.js): o cinza com o mouse e com o menu aberto
     é o da .escala-edicao-linha--menu; o clique não segue para o document, que fecharia o menu em seguida. O clique no
     menu, não: pelo caminho de quando ele aconteceu (o X da caixa ao lado já saiu da página quando o clique chega aqui) */
  function menuNaLinha(el, dd) {
    el.classList.add('escala-edicao-linha--menu');
    el.addEventListener('click', function (ev) {
      if (ev.composedPath().some(function (n) { return n.classList && n.classList.contains('dropdown'); })) return;
      ev.stopPropagation();
      if (RW.abrirDropdown) RW.abrirDropdown(dd);
    });
  }

  /* quem falta para a regra da companhia, em amarelo */
  function linhaFalta(n) {
    var el = RW.tpl('tpl-escala-edicao-linha');
    el.classList.add('escala-sobreaviso-falta');
    el.querySelector('.escala-distribuicao-nome').textContent = msg().falta(n);
    return el;
  }

  /* o lápis: o menu com o nome dele no alto */
  function lapis(m) {
    var dd = RW.tpl('tpl-escala-sobreaviso-opcoes');
    dd.querySelector('.dropdown-cabecalho-nome').textContent = nomeDe(m);
    Array.prototype.forEach.call(dd.querySelectorAll('[data-acao]'), function (b) {
      b.addEventListener('click', function () { fazer(b.getAttribute('data-acao'), m.cpf, b); });
    });
    return dd;
  }

  function remover(cpf) {
    var m = deAgora(cpf);
    if (!m) return;
    mudar(function () { dia.agora = dia.agora.filter(function (x) { return x.cpf !== cpf; }); });
  }

  /* o Mudar o horário abre ao lado do menu (escalas-painel-ao-lado-caixa.js); o Remover tira na hora (o horário aberto ao
     lado fecha antes, guardado) */
  function fazer(acao, cpf, item) {
    if (acao === 'horario') { if (RW.escalasPainelAoLadoCaixa) RW.escalasPainelAoLadoCaixa.fazerNoSobreaviso(cpf, item); return; }
    guardarCaixa();
    remover(cpf);
  }

  /* o motivo de quem não pode no dia: o do banco; quem foi tirado no rascunho volta a poder, a não ser que já estivesse no
     sobreaviso sem poder (o conflito dele) */
  function motivoDe(x) {
    if (deAgora(x.cpf)) return 'ja_esta';
    if (x.motivo !== 'ja_esta') return x.motivo || null;
    return (deAntes(x.cpf) || {}).conflito || null;
  }

  /* os grupos do campo: os mais antigos, os mais modernos e quem não pode (na companhia que não divide em metades, quem
     pode num grupo só); quem está no dia não aparece na lista dos que podem. Começa aberto o da metade que falta no dia;
     vazio, o da outra. À direita do nome, o último sobreaviso ou o motivo (o de quem tem até quando, só com a data) */
  function lista(r) {
    var M = msg(), metades = {}, grupos = { antiga: [], moderna: [], podem: [], nao_podem: [] };
    (r.grupos || []).forEach(function (g) {
      (g.militares || []).forEach(function (x) {
        var motivo = motivoDe(x), comData = motivo && motivo !== 'ja_esta' && motivo !== 'servico';
        metades[x.cpf] = x.metade;
        grupos[motivo ? 'nao_podem' : x.metade || 'podem'].push({
          cpf: x.cpf, grad: x.grad, nome: x.nome, nome_completo: x.nome_completo, rg: x.rg, inativo: !!motivo,
          info: motivo ? (comData && !x.ate ? '' : M.motivo[motivo](x.ate ? diaMes(x.ate) : ''))
            : x.ultimo ? M.ultimo(diaMes(x.ultimo), RW.data.diasNoPeriodo(x.ultimo, dia.iso) - 1) : M.ultimo('') });
      });
    });
    function quantos(metade) { return dia.agora.filter(function (m) { return metades[m.cpf] === metade; }).length; }
    var aberto = quantos('antiga') <= quantos('moderna') ? 'antiga' : 'moderna';
    if (!grupos[aberto] || !grupos[aberto].length) aberto = grupos.antiga.length ? 'antiga' : 'moderna';
    return Object.keys(grupos).reduce(function (itens, g) {
      if (!grupos[g].length) return itens;
      return itens.concat({ titulo: M.grupos[g], aberto: g === aberto || g === 'podem' }, grupos[g]);
    }, []);
  }

  /* quem entra fica o dia todo, no fim da lista; o que foi tirado no rascunho e volta, como estava */
  function escolher(p) {
    var novo = copia([deAntes(p.cpf) || { cpf: p.cpf, grad: p.grad, nome: p.nome, nome_completo: p.nome_completo, rg: p.rg,
      horaInicio: '08:00', horaFim: '08:00', conflito: null }])[0];
    mudar(function () { dia.agora.push(novo); });
  }

  /* ---------- o clique na célula da grade ---------- */

  /* o clique num nome do sobreaviso (ou na linha do que falta; na página Sobreaviso, em qualquer lugar da célula) que não
     abriu a caixa da célula (quem não mexe no sobreaviso, o painel aberto): o painel do dia no bloco, com o lápis do nome
     clicado. true diz ao painel que é daqui (a linha tracejada de cima do grupo é do dia: o painel abre como sempre) */
  function clique(evento) {
    var campo = evento.target.closest && !evento.target.closest('.escala-grupo-linha') ? evento.target.closest('.escala-sobreaviso') : null;
    var naPagina = !!(RW.paginaSobreaviso && RW.paginaSobreaviso.ativa());
    if (!campo && !naPagina) return false;
    var linha = evento.target.closest('.linha-escalado[data-cpf]');
    menuPedido = { cpf: linha ? linha.getAttribute('data-cpf') : null };
    return true;
  }

  /* ---------- a caixa da célula e as do painel (escalas-celula-sobreaviso-caixa.js): o mesmo rascunho ---------- */
  var naCaixa = {
    /* s: o sobreaviso do dia lido pela célula (ler_distribuicao_dia); false: o dia não tem */
    preparar: preparar,
    militar: function (cpf) { return dia ? deAgora(cpf) : null; },
    /* quem está no dia, para a lista da caixa (geral-lista-dia) */
    linhas: function () {
      return (dia ? dia.agora : []).map(function (m) {
        return { chave: m.cpf, grad: m.grad, nome: m.nome, novo: !deAntes(m.cpf), horas: [{ hi: m.horaInicio, hf: m.horaFim }] };
      });
    },
    /* a caixa abriu (item: o que foi clicado) e terminou (desistir: o X e o Esc); o que se faz nela: remover, escolher quem
       entra e cada hora */
    comecar: function (item) {
      if (dia) caixa = { chave: dia.chave, agora: copia(dia.agora), naLinha: !!item && !!item.closest('.escala-sobreaviso-bloco-lista') };
    },
    terminar: terminarCaixa,
    mudou: caixaMudou,
    remover: remover,
    escolher: escolher,
    horario: function (cpf, campo, valor) {
      if (deAgora(cpf)) mudar(function () { deAgora(cpf)[campo] = valor; });
    },
    /* o campo de adicionar (r: a lista do banco) */
    lista: lista,
    /* o Abrir o painel do dia da caixa: o painel abre com o bloco à vista (cpf: com o lápis dele aberto) */
    pedirBloco: function (cpf) { menuPedido = { cpf: cpf || null }; }
  };

  /* o bloco pedido pelo clique na célula fica à vista (com o grupo Geral aberto, se estava fechado), com o lápis dele
     aberto; o lápis abre depois do clique que o pediu (o clique ainda chega ao document e fecharia o menu) */
  function abrirMenuPedido() {
    var pedido = menuPedido, bloco = tela && tela.bloco;
    menuPedido = null;
    if (!pedido || !bloco) return;
    var cpf = pedido.cpf;
    setTimeout(function () {
      if (!bloco.isConnected) return;
      if (RW.escalasPainelEditar) RW.escalasPainelEditar.sub.lista.abrirGrupoDe(bloco);
      bloco.scrollIntoView({ block: 'nearest' });
      var dd = cpf ? bloco.querySelector('.escala-edicao-linha[data-cpf="' + cpf + '"] .escala-edicao-opcoes') : null;
      if (dd && RW.abrirDropdown) RW.abrirDropdown(dd);
    }, 0);
  }

  /* quem está de sobreaviso no dia (s: o do ler_distribuicao_dia), sem mexer no rascunho: o do rascunho, com o dia dele
     aberto; senão, o lido (o número do Militares do dia, escalas-painel-militares.js) */
  function doDia(s, iso) {
    if (!s || !naEscala()) return [];
    return dia && dia.chave === chaveDe(s, iso) ? dia.agora : (s.militares || []);
  }

  RW.escalasPainelSobreaviso = {
    montar: montar, clique: clique, contar: contar, envio: envio, descartar: descartar, aposGravar: aposGravar,
    podeDesfazer: podeDesfazer, podeRefazer: podeRefazer, desfazer: desfazer, refazer: refazer, naCaixa: naCaixa, doDia: doDia,
    /* para a gaveta dos dias (escalas-rascunho-dias.js) */
    gaveta: {
      vivo: function () {
        return dia && (mudou() || pilha.length || pilhaRefazer.length) ? { chave: dia.chave, unidadeId: dia.unidadeId, iso: dia.iso, vivo: true } : null;
      },
      contar: function (item) { return item.vivo ? contar() : (mudouEm(item.estado.dia) ? Math.max(1, item.estado.pilha.length) : 0); },
      /* o que vai para o Salvar (o de agora ou o guardado) */
      envio: function (item) { return envio(item.vivo ? dia : item.estado.dia); },
      pode: function (item, voltar) {
        if (item.vivo) return voltar ? podeDesfazer() : podeRefazer();
        return (voltar ? item.estado.pilha : item.estado.pilhaRefazer).length > 0;
      },
      andar: function (item, voltar) {
        if (item.vivo) { if (voltar) desfazer(); else refazer(); return true; }
        var e = item.estado, de = voltar ? e.pilha : e.pilhaRefazer, para = voltar ? e.pilhaRefazer : e.pilha;
        if (!de.length) return false;
        para.push(copia(e.dia.agora));
        e.dia.agora = de.pop();
        naGradeDe(e.dia);
        return true;
      },
      limparRefazer: function (item) { item.estado.pilhaRefazer = []; },
      /* saiu da gaveta: gravado, a grade mostra o gravado até a leitura nova; descartado, volta ao gravado */
      soltar: function (item, gravou) {
        var d = item.estado.dia;
        if (RW.escalasCelulaSobreaviso) RW.escalasCelulaSobreaviso.rascunho(d.chave, d.iso, gravou && mudouEm(d) ? comoVaiFicar(d) : null, !!gravou);
      }
    }
  };
})();
