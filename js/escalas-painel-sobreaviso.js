/* ============================================================
   ESCALAS — painel do dia › o bloco Sobreaviso (aba Funções)
   O sobreaviso da companhia no dia (ler_distribuicao_dia ›
   sobreaviso: { companhia_id, unidade_id, falta, militares }; com
   unidade_id, as regras da companhia dizem "de cada pelotão" e é o
   desse pelotão), depois dos Estagiários e antes das viaturas, para
   todos (na Escala e, só para ver, na aba Funções do painel do dia da
   Extrajornada; o "Como fica a escala" das Pendências não o mostra). Quem administra
   a companhia (ou o pelotão, no sobreaviso de cada pelotão) tem o
   lápis de cada um (Pôr
   outro no lugar dele, Mudar o horário e Remover do sobreaviso) e, no
   nome do título, o Adicionar ao sobreaviso. O rascunho de outro dia fica guardado na
   gaveta (escalas-rascunho-dias.js) e volta com o dia. Cada escolha entra no rascunho daqui na
   hora (o Desfazer e o Refazer da aba Funções passam por aqui antes
   do rascunho do Dia) e só grava no Salvar do rodapé largo
   (escalas-painel-salvar.js manda a parte "sobreaviso" do
   escala_painel_salvar). A lista do Militar vem do banco
   (sobreaviso_candidatos): os mais antigos, os mais modernos e quem
   não pode, primeiro quem está há mais tempo sem sobreaviso, com a
   data do último. No Pôr outro no lugar dele, os dois trocam de dia
   quando o banco diz que dá: quem sai fica com o próximo sobreaviso
   de quem entra, no rascunho dos dois dias (o outro na gaveta), um
   passo só do Desfazer. Na célula da grade, o clique num nome do sobreaviso abre,
   para quem mexe nele, a caixa ao lado (escalas-celula-sobreaviso-
   caixa.js, pelo naCaixa: o mesmo rascunho, sem o painel); para os
   outros, o painel com o lápis dele aberto. A grade mostra o
   rascunho (escalas-celula-sobreaviso.js › rascunho). Quem o
   administrador pôs ou mudou fica fixado (o sistema não o muda), como
   a função fixada: o selo Fixado para quem mexe, o cadeado para os
   outros e na grade.
   Não cria HTML nem escreve estilo.
   API: RosterWork.escalasPainelSobreaviso.{ montar(corpo, dados, ctx),
   clique(evento), contar(), envio(), descartar(), aposGravar(),
   podeDesfazer(), podeRefazer(), desfazer(), refazer(), aberta(),
   naCaixa }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  /* { chave, companhia, unidadeId, iso, falta, antes, agora }; quem entra no rascunho leva, quando é o caso, lugarDe (quem
     saiu para ele entrar), trocou (a chave do outro dia da troca) e porTroca (no outro dia: as horas com que entrou) */
  var dia = null;
  var pilha = [];          // os "agora" de antes de cada mudança (o Desfazer volta um)
  var pilhaRefazer = [];   // os desfeitos
  var aberta = null;       // a linha aberta: { cpf (quem sai; null = o Adicionar), modo: 'militar' | 'horario' }
  var tela = null;         // o bloco na tela: { bloco, editavel }
  var menuPedido = null;   // o cpf cujo lápis abre quando o bloco aparecer (o clique na célula da grade)
  var horarioNaCaixa = null;   // o Mudar o horário da caixa da célula aberto: { chave (do dia), agora (a lista de antes dele) }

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

  /* as alterações não salvas, como no rascunho do Dia: os passos dados, com o do horário aberto na caixa (pelo menos 1), só
     com o dia diferente */
  function contar() { return mudou() ? Math.max(1, pilha.length + (horarioMudou() ? 1 : 0)) : 0; }

  function avisar() {
    naGrade();
    window.dispatchEvent(new CustomEvent('rosterwork_escala_rascunho', { detail: { parte: 'sobreaviso' } }));
  }

  /* quem veio pela troca de dia, sem o horário mudado: fica como do sistema (sem o cadeado) */
  function veioNaTroca(m) { return !!m.porTroca && m.porTroca.hi === m.horaInicio && m.porTroca.hf === m.horaFim; }

  /* o rascunho como vai ficar: quem entra e o horário mudado ficam como do administrador (o cadeado), como no Salvar */
  function comoVaiFicar(d) {
    return copia(d.agora).map(function (m) {
      var a = d.antes.filter(function (x) { return x.cpf === m.cpf; })[0] || null;
      if (a && a.horaInicio === m.horaInicio && a.horaFim === m.horaFim) m.origem = a.origem;
      else m.origem = !a && veioNaTroca(m) ? 'sistema' : 'administrador';
      return m;
    });
  }

  /* a grade mostra o dia como vai ficar (escalas-celula-sobreaviso.js): com mudança, o rascunho; sem, o gravado. gravou: o
     que foi gravado fica na grade até a leitura nova chegar. d: o dia de agora ou um guardado na gaveta */
  function naGradeDe(d, gravou) {
    if (!d || !RW.escalasCelulaSobreaviso) return;
    RW.escalasCelulaSobreaviso.rascunho(d.chave, d.iso, gravou || mudouEm(d) ? comoVaiFicar(d) : null, !!gravou);
  }
  function naGrade(gravou) { naGradeDe(dia, gravou); }

  /* ---------- a gaveta dos dias (escalas-rascunho-dias.js; só na Escala) ---------- */

  function G() { return RW.escalasRascunhoDias || null; }
  /* o dia de agora sai: com mudança ou passo, fica guardado (a grade continua mostrando o rascunho dele) */
  function guardarAgora() {
    terminarHorario(false);
    if (G() && dia && (mudou() || pilha.length || pilhaRefazer.length)) {
      G().guardar('sobreaviso', { chave: dia.chave, unidadeId: dia.unidadeId, iso: dia.iso,
        estado: { dia: dia, pilha: pilha, pilhaRefazer: pilhaRefazer } });
    }
    dia = null; pilha = []; pilhaRefazer = []; aberta = null;
  }
  function trazerGuardado(chave) {
    var item = G() && G().tirar('sobreaviso', chave);
    if (!item) return;
    dia = item.estado.dia; pilha = item.estado.pilha; pilhaRefazer = item.estado.pilhaRefazer; aberta = null;
  }

  /* uma mudança é um passo do Desfazer (também na ordem dos passos de todos os dias, escalas-rascunho-dias.js; junto: as
     chaves dos outros dias que mudaram com ela) */
  function guardarPasso(agora, junto) {
    pilha.push(agora);
    pilhaRefazer = [];
    if (G()) G().passou('sobreaviso', dia.chave, junto);
  }
  function mudar(fazer, junto) {
    guardarPasso(copia(dia.agora), junto);
    fazer();
    desenhar();
    avisar();
  }

  /* o Mudar o horário da caixa da célula: as horas escolhidas são um passo só, que entra quando ele termina (com a caixa
     aberta, o Desfazer não liga por causa dela); desistir (o X e o Esc), a lista volta a como estava antes dele */
  function horarioMudou() {
    var h = horarioNaCaixa;
    return !!h && !!dia && dia.chave === h.chave && JSON.stringify(h.agora) !== JSON.stringify(dia.agora);
  }
  function terminarHorario(desistir) {
    var h = horarioNaCaixa, mudouNele = horarioMudou();
    horarioNaCaixa = null;
    if (!mudouNele) return;
    if (desistir) dia.agora = h.agora; else guardarPasso(h.agora);
    desenhar();
    avisar();
  }

  /* o que vai para o Salvar: { antes, depois } (cada um [{ cpf, hi, hf }], com troca: true em quem veio pela troca de dia),
     ou null sem mudança (d: um dia guardado na gaveta; sem ele, o de agora) */
  function envio(d) {
    d = d || dia;
    if (!mudouEm(d)) return null;
    var curto = function (lista) { return lista.map(function (m) { return { cpf: m.cpf, hi: m.horaInicio, hf: m.horaFim }; }); };
    var depois = curto(d.agora);
    d.agora.forEach(function (m, i) { if (veioNaTroca(m)) depois[i].troca = true; });
    return { antes: curto(d.antes), depois: depois };
  }

  function descartar() {
    horarioNaCaixa = null;
    if (!dia) return;
    dia.agora = copia(dia.antes);
    pilha = []; pilhaRefazer = []; aberta = null;
    desenhar();
    naGrade();
  }

  /* gravou: o painel lê o dia de novo e o bloco recomeça dele */
  function aposGravar() {
    if (dia && mudou()) naGrade(true);
    horarioNaCaixa = null;
    dia = null; pilha = []; pilhaRefazer = []; aberta = null;
  }

  function podeDesfazer() { return !!dia && !aberta && pilha.length > 0; }
  function podeRefazer() { return !!dia && !aberta && pilhaRefazer.length > 0; }
  function desfazer() {
    terminarHorario(false);
    if (!podeDesfazer()) return;
    pilhaRefazer.push(copia(dia.agora));
    dia.agora = pilha.pop();
    desenhar();
    avisar();
  }
  function refazer() {
    terminarHorario(false);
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
      pilha = []; pilhaRefazer = []; aberta = null;
    }
    return true;
  }
  function chaveDe(s, iso) { return (s.unidade_id || s.companhia_id) + '|' + iso; }
  function diaGravado(s, unidadeId, iso) {
    return { chave: chaveDe(s, iso), companhia: s.companhia_id, unidadeId: unidadeId, iso: iso, falta: s.falta || 0,
      antes: copia(s.militares), agora: copia(s.militares) };
  }

  /* o bloco no corpo da aba Funções (escalas-painel-editar.js › renderLista) */
  function montar(corpo, dados, ctx) {
    tela = null;
    var s = dados && dados.sobreaviso;
    if (!s || !naEscala()) return;
    preparar(s, ctx.unidadeId, ctx.iso);
    var bloco = RW.tpl('tpl-escala-sobreaviso-bloco');
    if (!bloco) return;
    var quem = s.unidade_id ? ['pelotao', s.unidade_id] : ['companhia', s.companhia_id];
    var editavel = !!ctx.admin && !!(RW.sessao && RW.sessao.podeAdministrar(quem[0], quem[1])) && noLimite(ctx.iso);
    /* para quem edita o sobreaviso do dia, o nome do título abre o Adicionar ao sobreaviso (a linha nova, na ordem da fila) */
    var P = RW.escalasPainel && RW.escalasPainel.pecas;
    var item = editavel && P ? P.itemNoTitulo(P.menuNoTitulo(bloco, null, RW.mensagens.escala.titulo.sobreaviso), 'tpl-escala-titulo-sobreaviso', function () {
      aberta = { cpf: null, modo: 'militar' };
      desenhar();
    }) : null;
    corpo.appendChild(bloco);
    tela = { bloco: bloco, editavel: editavel, item: item };
    desenhar();
    abrirMenuPedido();
  }

  function desenhar() {
    if (!tela || !dia || !tela.bloco.isConnected) return;
    var lista = tela.bloco.querySelector('.escala-sobreaviso-bloco-lista');
    lista.textContent = '';
    var falta = Math.max(0, dia.falta + dia.antes.length - dia.agora.length);
    if (dia.agora.length || falta || aberta) {
      var grupo = RW.tpl('tpl-escala-edicao-grupo'), rotulo = RW.tpl('tpl-escala-edicao-funcao-rotulo');
      rotulo.textContent = msg().dica;
      grupo.querySelector('.escala-edicao-funcao').appendChild(rotulo);
      var linhas = grupo.querySelector('.escala-edicao-linhas');
      dia.agora.forEach(function (m) { linhas.appendChild(aberta && aberta.cpf === m.cpf ? editor(m) : linhaDe(m)); });
      if (falta) linhas.appendChild(linhaFalta(falta));
      if (aberta && !aberta.cpf) linhas.appendChild(editor(null));
      lista.appendChild(grupo);
    }
    /* com uma linha aberta (a nova ou o lápis de alguém), o Adicionar do título fica inativo até ela fechar */
    if (tela.item) RW.escalasPainel.pecas.itemInativo(tela.item, !!aberta);
  }

  /* um ícone na frente do nome */
  function icone(el, nome) {
    var ic = RW.tpl('tpl-escala-mes-origem');
    if (ic) { ic.querySelector('use').setAttribute('href', 'icones/todos.svg#' + nome); el.querySelector('.escala-distribuicao-icones').appendChild(ic); }
  }

  /* a linha de quem está de sobreaviso: o telefone, o nome, o horário e o lápis; "Novo" no que ainda não foi salvo; o nome
     em amarelo no dia em que ele não está livre, com o porquê na dica. O que o administrador pôs ou mudou, como a função
     fixada: o cadeado na ponta direita, antes do lápis, para quem mexe e para quem só lê (na linha com "Novo", não) */
  function linhaDe(m) {
    var el = RW.tpl('tpl-escala-edicao-linha');
    el.setAttribute('data-cpf', m.cpf);
    icone(el, 'icone-sobreaviso');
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
     é o da .escala-edicao-linha--menu; o clique não segue para o document, que fecharia o menu em seguida */
  function menuNaLinha(el, dd) {
    el.classList.add('escala-edicao-linha--menu');
    el.addEventListener('click', function (ev) {
      if (ev.target.closest('.dropdown')) return;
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

  /* o lápis: o menu com o nome e o dia */
  function lapis(m) {
    var dd = RW.tpl('tpl-escala-sobreaviso-opcoes');
    dd.querySelector('.escala-edicao-opcoes-titulo').textContent = msg().menuTitulo(nomeDe(m));
    Array.prototype.forEach.call(dd.querySelectorAll('[data-acao]'), function (b) {
      b.addEventListener('click', function () { fazer(b.getAttribute('data-acao'), m); });
    });
    return dd;
  }

  function remover(cpf) {
    var m = deAgora(cpf);
    if (!m) return;
    mudar(function () { dia.agora = dia.agora.filter(function (x) { return x.cpf !== cpf; }); }, desfazerTroca(m));
  }

  function fazer(acao, m) {
    if (acao === 'remover') { remover(m.cpf); return; }
    aberta = { cpf: m.cpf, modo: acao === 'horario' ? 'horario' : 'militar' };
    desenhar();
  }

  /* a linha aberta, na moldura do cartão da linha do Dia: no lápis, o topo é a própria linha (o militar e o horário) e
     embaixo o Militar (o Pôr outro no lugar dele) ou o Horário; no Adicionar, o campo do Militar vai para o topo, no lugar
     do nome, e não há nada embaixo. O X fecha */
  function editor(m) {
    var el = RW.tpl('tpl-escala-sobreaviso-editar');
    el.querySelector('.escala-linha-fechar').addEventListener('click', function () { aberta = null; desenhar(); avisar(); });
    if (m) {
      var linha = linhaDe(m);
      var pessoa = linha.querySelector('.escala-edicao-pessoa'), horas = linha.querySelector('.escala-distribuicao-horas');
      if (pessoa) el.querySelector('.escala-linha-pessoa').appendChild(pessoa);
      if (horas) el.querySelector('.escala-linha-horas').appendChild(horas);
    }
    var porHorario = aberta.modo === 'horario';
    el.querySelector('.escala-sobreaviso-editar-militar').classList.toggle('oculto', porHorario);
    el.querySelector('.escala-sobreaviso-editar-horario').classList.toggle('oculto', !porHorario);
    if (porHorario) {
      var h = RW.horario.linha({ hi: m.horaInicio, hf: m.horaFim, semAcoes: true,
        aoInicio: function (v) { mudar(function () { deAgora(m.cpf).horaInicio = v; }); },
        aoFim: function (v) { mudar(function () { deAgora(m.cpf).horaFim = v; }); } });
      if (h) el.querySelector('.escala-sobreaviso-editar-periodo').appendChild(h);
    } else {
      campoMilitar(el, m);
      if (!m) {
        /* o Adicionar: a linha nova é o próprio campo, no lugar do nome */
        el.querySelector('.escala-linha-topo').replaceChild(el.querySelector('.escala-sobreaviso-editar-militar .campo'),
          el.querySelector('.escala-linha-pessoa'));
        el.querySelector('.escala-linha-horas').remove();
        el.querySelector('.escala-linha-corpo').remove();
        el.classList.add('escala-sobreaviso-editar--novo');
      }
    }
    return el;
  }

  /* o campo Militar: a lista do banco; quem já está no rascunho do dia fica apagado */
  function campoMilitar(el, m) {
    var M = msg();
    var inp = el.querySelector('.escala-sobreaviso-editar-militar input');
    var menu = el.querySelector('.escala-sobreaviso-editar-militar .dropdown-menu');
    inp.id = 'escala-sobreaviso-militar';
    var campo = RW.comboMilitar.criar(inp, menu, {
      atual: function () { return null; },
      aoEscolher: function (item) { escolher(m, item); },
      textos: { semNinguem: M.semNinguem, filtroVazio: M.filtroVazio }
    });
    if (!campo) return;
    campo.definir(M.carregando, true);
    campo.habilitar(false);
    var pedido = aberta;
    RW.escalasDados.sobreavisoCandidatos(dia.unidadeId, dia.iso, cpfDaLista(m)).then(function (r) {
      if (aberta !== pedido || !inp.isConnected) return;   // fechou ou abriu outra linha enquanto lia
      if (!r) { campo.definir(M.falhaLista, true); return; }
      campo.preencher(lista(r, m));
    });
  }

  /* os grupos do campo: os mais antigos, os mais modernos e quem não pode (na companhia que não divide em metades, quem
     pode num grupo só). Começa aberto o de quem foi clicado (m) ou, no Adicionar, o da metade que falta no dia; vazio, o
     da outra. À direita do nome, o último sobreaviso ou o motivo */
  function lista(r, m) {
    var M = msg(), noDia = dia.agora.map(function (x) { return x.cpf; }), metades = {};
    var grupos = { antiga: [], moderna: [], podem: [], nao_podem: [] };
    (r.grupos || []).forEach(function (g) {
      (g.militares || []).forEach(function (x) {
        metades[x.cpf] = x.metade;
        if (m && x.cpf === m.cpf) return;
        var motivo = x.motivo || (noDia.indexOf(x.cpf) >= 0 ? 'ja_esta' : null);
        grupos[g.grupo === 'nao_podem' ? 'nao_podem' : x.metade || 'podem'].push({
          cpf: x.cpf, grad: x.grad, nome: x.nome, nome_completo: x.nome_completo, rg: x.rg, inativo: !!motivo, troca: x.troca || null,
          info: motivo ? M.motivo[motivo](x.ate ? diaMes(x.ate) : '')
            : x.ultimo ? M.ultimo(diaMes(x.ultimo), RW.data.diasNoPeriodo(x.ultimo, dia.iso) - 1) : M.ultimo('') });
      });
    });
    function quantos(metade) { return noDia.filter(function (cpf) { return metades[cpf] === metade; }).length; }
    var aberto = m ? metades[m.cpf] || r.metade : quantos('antiga') <= quantos('moderna') ? 'antiga' : 'moderna';
    if (!grupos[aberto] || !grupos[aberto].length) aberto = grupos.antiga.length ? 'antiga' : 'moderna';
    return Object.keys(grupos).reduce(function (itens, g) {
      if (!grupos[g].length) return itens;
      return itens.concat({ titulo: M.grupos[g], aberto: g === aberto || g === 'podem' }, grupos[g]);
    }, []);
  }

  function entrada(p, hi, hf) {
    return { cpf: p.cpf, grad: p.grad, nome: p.nome, nome_completo: p.nome_completo, rg: p.rg, horaInicio: hi, horaFim: hf, conflito: null };
  }

  function escolher(m, item) {
    var novo = entrada(item, m ? m.horaInicio : '08:00', m ? m.horaFim : '08:00');
    var sai = m ? quemSai(m) : null;
    var desfeita = m ? desfazerTroca(m) : [], feita = sai ? trocarDeDia(sai, item) : [];
    if (sai) novo.lugarDe = sai;
    if (feita.length) novo.trocou = feita[0];
    aberta = null;
    mudar(function () {
      if (m) dia.agora = dia.agora.map(function (x) { return x.cpf === m.cpf ? novo : x; });
      else dia.agora.push(novo);
    }, desfeita.concat(feita));
  }

  /* ---------- a troca de dia: quem sai fica com o próximo sobreaviso de quem entra ---------- */

  /* quem sai do dia quando outro entra no lugar de m: quem já tinha saído para m entrar; senão o próprio m, se ele está no
     gravado ou veio de uma troca. Quem foi só adicionado no rascunho não troca (null) */
  function quemSai(m) { return m.lugarDe || (deAntes(m.cpf) || m.porTroca ? m : null); }
  /* de quem o banco faz a lista (a metade e a troca de dia); sem ninguém, o Adicionar */
  function cpfDaLista(m) { return m ? (quemSai(m) || m).cpf : null; }

  /* quem entra no lugar dele fica com o dia clicado, e ele com o dia de quem entra (item.troca, do banco) */
  function trocarDeDia(sai, item) {
    var t = item.troca;
    if (!t || !t.sobreaviso) return [];
    return noOutroDia(chaveDe(t.sobreaviso, t.dia), item.cpf, function (d) {
      var dele = d.agora.filter(function (x) { return x.cpf === item.cpf; })[0];
      return dele && Object.assign(entrada(sai, dele.horaInicio, dele.horaFim), { porTroca: { hi: dele.horaInicio, hf: dele.horaFim } });
    }, diaGravado(t.sobreaviso, dia.unidadeId, t.dia));
  }
  /* m, que entrou trocando de dia, sai do rascunho: o outro dia volta a ser dele */
  function desfazerTroca(m) {
    if (!m.trocou) return [];
    return noOutroDia(m.trocou, m.lugarDe.cpf, function (d) { return copia(d.antes).filter(function (x) { return x.cpf === m.cpf; })[0]; });
  }
  /* o rascunho do outro dia, que fica na gaveta: no lugar de cpf entra quem(d), se ele ainda não está no dia (gravado: o dia
     como o banco mandou, quando ele ainda não tem rascunho). Devolve [a chave] do dia que mudou, ou [] */
  function noOutroDia(chave, cpf, quem, gravado) {
    if (!G()) return [];
    var guardado = G().tirar('sobreaviso', chave), estado = guardado ? guardado.estado : { dia: gravado, pilha: [], pilhaRefazer: [] };
    var d = estado.dia, novo = d && quem(d);
    function esta(c) { return d.agora.some(function (x) { return x.cpf === c; }); }
    var muda = !!novo && esta(cpf) && !esta(novo.cpf);
    if (muda) {
      estado.pilha.push(copia(d.agora));
      d.agora = d.agora.map(function (x) { return x.cpf === cpf ? novo : x; });
    }
    if (muda || guardado) G().guardar('sobreaviso', { chave: chave, unidadeId: d.unidadeId, iso: d.iso, estado: estado });
    if (muda) naGradeDe(d);
    return muda ? [chave] : [];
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

  /* ---------- a caixa da célula (escalas-celula-sobreaviso-caixa.js): o mesmo rascunho, sem o painel ---------- */
  var naCaixa = {
    /* s: o sobreaviso do dia lido pela célula (ler_distribuicao_dia); false: o dia não tem */
    preparar: preparar,
    militar: function (cpf) { return dia ? deAgora(cpf) : null; },
    remover: remover,
    /* quem entra no lugar de cpf (sem ele, o Adicionar) */
    escolher: function (cpf, item) { escolher(cpf ? deAgora(cpf) : null, item); },
    /* o Mudar o horário: abriu, cada hora escolhida e terminou (desistir: o X e o Esc) */
    comecarHorario: function () { if (dia) horarioNaCaixa = { chave: dia.chave, agora: copia(dia.agora) }; },
    horario: function (cpf, campo, valor) {
      if (!deAgora(cpf)) return;
      if (!horarioNaCaixa) { mudar(function () { deAgora(cpf)[campo] = valor; }); return; }
      deAgora(cpf)[campo] = valor;
      desenhar();
      avisar();
    },
    terminarHorario: terminarHorario,
    cpfDaLista: function (cpf) { return cpf ? cpfDaLista(deAgora(cpf)) : null; },
    lista: function (r, cpf) { return lista(r, cpf ? deAgora(cpf) : null); },
    /* o Abrir o painel do dia da caixa: o painel abre com o bloco à vista (cpf: com o lápis dele aberto) */
    pedirBloco: function (cpf) { menuPedido = { cpf: cpf || null }; }
  };

  /* o bloco pedido pelo clique na célula fica à vista, com o lápis dele aberto; o lápis abre depois do clique que o pediu
     (o clique ainda chega ao document e fecharia o menu) */
  function abrirMenuPedido() {
    var pedido = menuPedido, bloco = tela && tela.bloco;
    menuPedido = null;
    if (!pedido || !bloco) return;
    var cpf = pedido.cpf;
    setTimeout(function () {
      if (!bloco.isConnected) return;
      bloco.scrollIntoView({ block: 'nearest' });
      var dd = cpf ? bloco.querySelector('.escala-edicao-linha[data-cpf="' + cpf + '"] .escala-edicao-opcoes') : null;
      if (dd && RW.abrirDropdown) RW.abrirDropdown(dd);
    }, 0);
  }

  RW.escalasPainelSobreaviso = {
    montar: montar, clique: clique, contar: contar, envio: envio, descartar: descartar, aposGravar: aposGravar,
    podeDesfazer: podeDesfazer, podeRefazer: podeRefazer, desfazer: desfazer, refazer: refazer,
    aberta: function () { return !!aberta; }, naCaixa: naCaixa,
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
      /* junto: anda com o passo de outro dia (a troca de dia), e a linha aberta no painel fecha */
      andar: function (item, voltar, junto) {
        if (item.vivo) {
          if (junto && (voltar ? pilha : pilhaRefazer).length) aberta = null;
          if (voltar) desfazer(); else refazer();
          return true;
        }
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
