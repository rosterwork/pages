/* ============================================================
   OP. VERÃO — as caixas do clique na grade
   Na página Op. Verão, o clique na célula e no título do dia nunca
   abre o painel do dia (a Escala, escalas-painel.js, pergunta aqui
   antes). Para o administrador da companhia, abre a caixa flutuante
   ao lado (componente geral-caixa-flutuante; no celular, a folha):
   - no dia: Quem trabalha no dia, com o Oficial de Praia, o
     Guarda-vidas, o Guarda-vidas civis e o Guarda-vidas civis extras: a
     caixa 2 traz a lista de quem pode trabalhar, com a caixa de marcar
     (op-verao-quem-trabalha.js: marcar põe no dia e desmarcar tira; no
     Guarda-vidas e no Guarda-vidas civis, o nome abre embaixo o Mudar o
     horário e onde fica dele, e no Oficial de Praia e no extra, o
     horário; o turno extra do civil, pago à parte, no posto da regra dos
     Ajustes, op-verao-extras.js, sem perguntar) e, nos civis e nos extras,
     o Adicionar novo guarda-vidas civil no fim (o painel direito;
     cadastrado, ele entra no Dia todo, nos extras de turno extra);
   - no nome (o do posto e o do Coordenador de Setor e do Condutor de
     Embarcação, no alto da célula): Mudar o horário e onde fica (a
     caixa única: o Horário do dia, as Funções especiais, os postos dos
     Ajustes com as caixas de marcar e o horário de cada um e o Sem
     função, op-verao-onde-fica.js) e Remover do dia;
   - no título: no nome do Oficial de Praia, Editar o Oficial de Praia,
     Mudar o horário e Remover do dia; no "Sem Oficial de Praia",
     Adicionar Oficial de Praia. O Editar e o Adicionar abrem a mesma
     lista do Oficial de Praia do menu do dia (op-verao-quem-trabalha.js):
     os oficiais e o Sub.Ten. da companhia, com a caixa de marcar que
     põe e tira, e o nome abre embaixo a lista de horários dele.
   O que se escolhe entra no rascunho (op-verao-rascunho.js) e aparece
   na hora; só o Salvar do rodapé largo grava. Nas listas (a de quem
   trabalha e a do Oficial de Praia), no Mudar o horário do Oficial e no
   Mudar o horário e onde fica, o clique fora
   guarda (um passo só do Desfazer; também dois postos no mesmo horário,
   com o amarelo) e o X e o Esc (no celular, o Voltar da folha) desistem.
   O dia de mais de 7 dias atrás não muda (a caixa ao lado com o aviso,
   como na Escala). O nome leva o pelotão marcado junto, e no Calendário
   a peça do dia é o bloquinho inteiro.
   No painel do dia da Escala, o quadro da Operação Verão
   (escalas-painel-op-verao.js) abre as mesmas caixas 2, ao lado do
   menu do título e do lápis de cada linha
   (escalas-painel-ao-lado-caixa.js › fazerNaOpVerao, noPainel), sem o
   Adicionar novo guarda-vidas civil (ele abre no lugar do painel do dia).
   Na grade da Escala, o nome do grupo da Operação Verão abre a mesma
   caixa do nome (o guarda-vidas e o Oficial de Praia), para quem
   administra a companhia (abrirNaEscala, pelo clique da célula,
   escalas-celula-editar.js).
   Não cria HTML (clona os moldes do escalas.html) nem escreve estilo.
   RosterWork.opVeraoCaixa.{ clique(evento), fechar(), horarioPadrao, candidatos, noPainel, removerNoPainel,
   terminouNoPainel, escDentro, mudouNaCaixa, podeNaEscala, abrirNaEscala, abertaNaEscala, reancorar,
   fecharNaEscala }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var TOPO_DIA = 8;   // a caixa do dia abre com o topo 8px abaixo do topo do pelotão
  var aberta = null;  // { caixa, peca, cia, iso, chave, s (o dia), nome (da companhia), onde (o Mudar o horário e onde fica aberto),
                      //   quem (a lista de quem trabalha aberta), painel }

  function C() { return RW.opVeraoCelula; }
  function R() { return RW.opVeraoRascunho; }
  function msg() { return RW.mensagens.opVerao; }
  function diaMes(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
  function textoDo(b) { var s = b && b.querySelector('span'); return s ? s.textContent.trim() : ''; }
  function nomeDa(l) { return ((l.grad || '') + ' ' + (l.nome || '')).trim(); }

  /* as linhas de agora do dia aberto e a de uma chave */
  function linhas(a) { return R().copia(C().linhasDoDia(a.cia, a.iso)); }
  function daChave(lista, chave) { return lista.filter(function (l) { return l.chave === chave; })[0] || null; }

  /* ---------- abrir e fechar ---------- */

  function fechar() {
    var a = aberta;
    aberta = null;
    if (a) terminarOnde(a);
    R().terminar(false);
    if (a && a.caixa) a.caixa.fechar();
  }

  /* o Mudar o horário e onde fica ou a lista de quem trabalha aberta na caixa 2 termina (o rascunho já tem a última escolha que
     valia) e o Salvar volta */
  function terminarOnde(a) {
    if (a.onde) { a.onde.fechar(); a.onde = null; }
    if (a.quem) { a.quem.fechar(); a.quem = null; }
    R().travar(false);
  }

  /* o pelotão do dia na grade: o bloquinho inteiro no Calendário, ou a célula (como a Escala, escalas-celula-editar.js) */
  function pecaDoPelotao(cel) { return cel.closest('.escala-calendario-unidade') || cel; }

  /* o que fica marcado com a peça: o nome leva o pelotão junto (a borda forte nos dois, como na Escala) */
  function juntoDa(peca) {
    var cel = peca && peca.classList.contains('linha-escalado') ? peca.closest('.escala-mes-celula') : null;
    return cel ? [pecaDoPelotao(cel)] : [];
  }

  /* a peça escolhida depois que a grade refez a célula ou o título (o nome tem a mesma chave; no título, sem ele, a
     primeira linha da companhia) */
  function acharDeNovo() {
    var a = aberta;
    if (!a) return;
    var nova = (a.seletor && document.querySelector(a.seletor)) || (a.reserva && document.querySelector(a.reserva));
    if (nova) { a.peca = nova; a.caixa.trocarPeca(nova, juntoDa(nova)); }
  }

  /* uma mudança do dia: o rascunho (a grade mostra) e a caixa fecha, ou fica com a peça nova (fica: o horário em edição) */
  function mudar(a, lista, fica) {
    R().mudar(a.cia, a.iso, lista);
    if (fica) acharDeNovo();
    else fechar();
  }

  function abrir(a, conteudo, titulo, topo) {
    fechar();
    a.caixa = RW.caixaFlutuante.abrir({ peca: a.peca, junto: juntoDa(a.peca), titulo: titulo, topo: topo, conteudo: conteudo,
      aoFechar: function (como) {
        if (aberta !== a) return;
        aberta = null;
        terminarOnde(a);
        R().terminar(como === 'x' || como === 'esc');
      },
      /* no celular, o Voltar da folha desiste do que mudou na caixa 2, e o menu volta */
      aoVoltar: function () {
        if (aberta !== a) return;
        terminarOnde(a);
        R().terminar(true);
        acharDeNovo();
        itensDoNome(a);
      },
      /* o Esc com a lista de horários do Mudar o horário e onde fica aberta fecha só ela */
      aoTentarFechar: function (alvo) { return !(aberta === a && !alvo && escDentro()); } });
    if (a.caixa) aberta = a;
  }

  /* ---------- os turnos ---------- */

  /* o Dia todo (ou o primeiro turno): o começo do personalizado e o horário de quem entra pelas listas */
  function horarioPadrao(s) {
    var t = (s.turnos || []).filter(function (x) { return x.chave === 'dia'; })[0] || (s.turnos || [])[0];
    return t ? { inicio: t.inicio, fim: t.fim } : { inicio: '08:00', fim: '19:00' };
  }

  /* quem pode trabalhar no dia (a lista do banco), por grupo; null na falha */
  function candidatos(a, h, oficial) {
    return RW.rpc('op_verao_candidatos', { p_unidade: Number(a.cia), p_dia: a.iso, p_inicio: h.inicio, p_fim: h.fim, p_oficial: oficial })
      .then(function (r) { return r && r.ok ? r.grupos || [] : null; }, function () { return null; });
  }

  /* o civil cadastrado entra no dia (o extra, no posto da regra dos Ajustes) */
  function escolher(a, item, h, extra) {
    var lista = linhas(a), nova = R().nova({ oficial: false, cpf: null, civil_id: item.id, grad: item.grad, nome: item.nome,
      nome_completo: item.nome_completo, inicio: h.inicio, fim: h.fim });
    if (extra) RW.opVeraoExtras.noPosto(a.s, lista, nova);
    lista.push(nova);
    mudar(a, lista);
  }

  /* o Adicionar novo guarda-vidas civil: o painel direito; cadastrado, ele entra no dia no horário dado (nos extras, como
     extra) */
  function cadastrar(a, h, extra) {
    var hora = { inicio: h.inicio, fim: h.fim };
    fechar();
    RW.guardaVidasCivil.abrir({
      unidade: Number(a.cia), nome: a.nome, subtitulo: msg().civil.subtitulo(a.nome), pagina: msg().civil.pagina,
      aoMudar: function (id) {
        if (!id) return;
        RW.rpc('guarda_vidas_civis_listar', { p_unidade: Number(a.cia) }).then(function (r) {
          var c = r && r.ok ? (r.civis || []).filter(function (x) { return x.id === id; })[0] : null;
          if (!c || !C().ativa() || hora.fim <= hora.inicio) return;
          escolher(a, { tipo: 'civil', id: id, grad: 'GVC', nome: c.nome, nome_completo: c.nome_completo }, hora, extra);
        });
      }
    });
  }

  /* ---------- a lista de quem trabalha ---------- */

  /* o Oficial de Praia, o Guarda-vidas, o Guarda-vidas civis e o Guarda-vidas civis extras (acao: oficial, militares,
     civis ou extras; o do Oficial, também pelo Editar o Oficial de Praia e o Adicionar Oficial de Praia): quem pode
     trabalhar no dia, com a caixa de marcar (op-verao-quem-trabalha.js); cada clique vai na hora ao rascunho e a caixa fica, e tudo
     o que se faz nela é um passo só. Na página, nos civis e nos extras, o Adicionar novo guarda-vidas civil no fim (no
     painel do dia, não: ele abre no lugar do painel). O Oficial clicado que sai do dia pela lista (ou volta) desliga (ou
     liga) os itens dele na caixa 1 */
  function quemTrabalha(a, item, acao) {
    var civis = acao === 'civis' || acao === 'extras', extras = acao === 'extras';
    R().comecar(a.cia, a.iso);
    a.quem = RW.opVeraoQuemTrabalha ? RW.opVeraoQuemTrabalha.criar({ cia: a.cia, iso: a.iso, s: a.s, civis: civis, extras: extras,
      oficial: acao === 'oficial',
      aoMudar: function (novas) { mudar(a, novas, true); itensDoNome(a); },
      travar: function (sim) { R().travar(sim); },
      cadastrar: civis && !a.painel ? function () { cadastrar(a, horarioPadrao(a.s), extras); } : null }) : null;
    if (!a.quem) { R().terminar(false); return; }
    a.caixa.segunda(item, a.quem.el, textoDo(item));
  }

  /* o Oficial clicado saiu do dia pela lista (ou voltou): os itens dele na caixa 1 desligam (ou ligam) */
  function itensDoNome(a) {
    if (!a.menu) return;
    var esta = !!daChave(linhas(a), a.chave);
    ['horario', 'remover'].forEach(function (acao) { a.menu.querySelector('[data-acao="' + acao + '"]').disabled = !esta; });
  }

  /* ---------- as caixas 2 do nome ---------- */

  /* Mudar o horário e onde fica: a caixa única (op-verao-onde-fica.js) com o Horário do dia, as Funções especiais, os
     postos dos Ajustes com as caixas de marcar e o horário de cada um e o Sem função; cada escolha que vale vai na hora ao
     rascunho, e tudo o que se faz nela é um passo só */
  function ondeFica(a, item) {
    R().comecar(a.cia, a.iso);
    a.onde = RW.opVeraoOndeFica ? RW.opVeraoOndeFica.criar({ cia: a.cia, iso: a.iso, linhas: linhas(a), chave: a.chave, s: a.s,
      aoMudar: function (novas) { mudar(a, novas, true); },
      travar: function (sim) { R().travar(sim); } }) : null;
    if (!a.onde) { R().terminar(false); return; }
    a.caixa.segunda(item, a.onde.el, textoDo(item));
  }

  /* Mudar o horário do Oficial de Praia: os turnos valem na hora (a caixa fecha); os campos do Personalizado mudam a cada
     horário que vale e a caixa fica (tudo nela é um passo só: o clique fora guarda, o X e o Esc desistem) */
  function mudarHorario(a, item) {
    var agora = daChave(linhas(a), a.chave);
    var el = agora ? RW.listaHorarios.criar({ turnos: a.s.turnos, atual: { inicio: agora.inicio, fim: agora.fim },
      aoTurno: function (t) { novoHorario(a, t.inicio, t.fim, false); },
      aoPersonalizado: function (inicio, fim) { novoHorario(a, inicio, fim, true); } }) : null;
    if (!el) return;
    R().comecar(a.cia, a.iso);
    a.caixa.segunda(item, el, textoDo(item));
  }
  function novoHorario(a, inicio, fim, fica) {
    var lista = linhas(a), l = daChave(lista, a.chave);
    if (!l) { fechar(); return; }
    l.inicio = inicio;
    l.fim = fim;
    mudar(a, lista, fica);
  }

  function remover(a) {
    mudar(a, linhas(a).filter(function (l) { return l.chave !== a.chave; }));
  }

  /* ---------- as caixas 1 ---------- */

  /* os itens da caixa 1 (o que mudava na caixa 2 termina antes, guardado) */
  function ligarAcoes(el, fazer) {
    [].forEach.call(el.querySelectorAll('[data-acao]'), function (b) {
      b.addEventListener('click', function () {
        if (aberta) terminarOnde(aberta);
        R().terminar(false);
        fazer(b.getAttribute('data-acao'), b);
      });
    });
  }

  /* o dia: Quem trabalha no dia (o Oficial de Praia, o Guarda-vidas, o Guarda-vidas civis e o Guarda-vidas civis extras, a
     lista ao lado) */
  function caixaDia(a) {
    var el = RW.tpl('tpl-op-verao-caixa-dia');
    if (!el) return;
    ligarAcoes(el.querySelector('.op-verao-caixa-itens'), function (acao, b) { quemTrabalha(a, b, acao); });
    abrir(a, el, RW.mensagens.escala.linha.noDia(a.nome, diaMes(a.iso)), TOPO_DIA);
  }

  /* o nome do guarda-vidas na célula */
  function caixaNome(a) {
    var el = RW.tpl('tpl-op-verao-caixa-nome'), l = daChave(linhas(a), a.chave);
    if (!el || !l) return;
    ligarAcoes(el, function (acao, b) {
      if (acao === 'onde') ondeFica(a, b);
      else remover(a);
    });
    abrir(a, el, RW.mensagens.escala.linha.noDia(nomeDa(l), diaMes(a.iso)));
  }

  /* o título do dia: o "Sem Oficial de Praia" ou o nome de um Oficial de Praia; também o nome dele no grupo da Escala
     (a.titulo: o nome, no título da folha do celular) */
  function caixaTitulo(a) {
    var l = a.chave ? daChave(linhas(a), a.chave) : null;
    var el = RW.tpl(l ? 'tpl-op-verao-caixa-oficial' : 'tpl-op-verao-caixa-titulo');
    if (!el) return;
    if (l) a.menu = el;
    ligarAcoes(el, function (acao, b) {
      if (acao === 'horario') mudarHorario(a, b);
      else if (acao === 'remover') remover(a);
      else quemTrabalha(a, b, 'oficial');
    });
    abrir(a, el, RW.mensagens.escala.linha.noDia(a.titulo || a.peca.textContent.trim(), diaMes(a.iso)));
  }

  /* ---------- o clique ---------- */

  /* o dia de mais de 7 dias atrás não muda: a caixa ao lado com o aviso, a mesma da Escala (sem o Abrir o painel do dia,
     que esta página não tem); peca: o pelotão ou o Oficial de Praia clicado */
  function antigo(iso, peca, titulo, topo) {
    if (iso >= C().limite()) return false;
    fechar();
    RW.caixaFlutuante.aviso({ peca: peca, topo: topo, titulo: titulo, texto: RW.mensagens.escala.diaAntigo });
    return true;
  }

  /* o clique delegado da grade (escalas-painel.js › ligar): true quando é da Op. Verão (a célula e o título; o painel do
     dia não abre nesta página) */
  function clique(ev) {
    if (!C() || !C().ativa() || !ev.target.closest) return false;
    var t = ev.target;
    var of = t.closest('.op-verao-oficial[data-companhia]');
    if (of) {
      var ciaT = of.getAttribute('data-companhia'), isoT = of.getAttribute('data-iso');
      if (!C().pode(ciaT)) return true;
      if (aberta && aberta.peca === of) { fechar(); return true; }
      if (antigo(isoT, of, RW.mensagens.escala.linha.noDia(of.textContent.trim(), diaMes(isoT)))) return true;
      var sT = diaDaCompanhia(ciaT, isoT);
      if (!sT) return true;
      var chaveT = of.getAttribute('data-op-verao');
      caixaTitulo({ peca: of, cia: ciaT, iso: isoT, s: sT, nome: '', chave: chaveT,
        seletor: chaveT ? '.conteudo .op-verao-oficial[data-op-verao="' + chaveT + '"]' : null,
        reserva: '.conteudo .op-verao-oficial[data-companhia="' + ciaT + '"][data-iso="' + isoT + '"]' });
      return true;
    }
    var alvo = t.closest('.escala-mes-celula, .escala-calendario-unidade');
    var cel = alvo && alvo.classList.contains('escala-calendario-unidade') ? alvo.querySelector('.escala-mes-celula') : alvo;
    if (!cel || !cel.dataset.iso) return false;
    var iso = cel.dataset.iso, s = C().doDia(cel.dataset.unidadeId, iso);
    if (!s || !C().pode(s.companhia_id)) return true;
    var lin = t.closest('.linha-escalado[data-op-verao]');
    var peca = lin || pecaDoPelotao(cel);
    if (aberta && aberta.peca === peca) { fechar(); return true; }
    var nome = cel.dataset.unidadeNome || '';
    if (antigo(iso, pecaDoPelotao(cel), RW.mensagens.escala.linha.noDia(nome, diaMes(iso)), TOPO_DIA)) return true;
    var a = { peca: peca, cia: String(s.companhia_id), iso: iso, s: s, nome: nome };
    if (lin) {
      a.chave = lin.getAttribute('data-op-verao');
      /* o nome no Coordenador de Setor ou no Condutor de Embarcação (op-verao-celula.js › funcoesEspeciais) tem a mesma
         chave do nome no posto: a marca da função separa os dois; se ele sai da função com a mudança, a caixa vai para o
         nome dele no posto */
      var base = '.conteudo .escala-mes-celula[data-unidade-id="' + cel.dataset.unidadeId + '"][data-iso="' + iso
        + '"] [data-op-verao="' + a.chave + '"]', funcao = lin.getAttribute('data-op-verao-funcao');
      a.seletor = funcao ? base + '[data-op-verao-funcao="' + funcao + '"]' : base + ':not([data-op-verao-funcao])';
      if (funcao) a.reserva = base + ':not([data-op-verao-funcao])';
      caixaNome(a);
    } else caixaDia(a);
    return true;
  }

  /* o dia da companhia de uma unidade da grade (o título é do dia, não de uma unidade) */
  function diaDaCompanhia(cia, iso) {
    var cels = document.querySelectorAll('.conteudo .escala-mes-celula[data-iso="' + iso + '"]');
    for (var i = 0; i < cels.length; i++) {
      var s = C().doDia(cels[i].dataset.unidadeId, iso);
      if (s && String(s.companhia_id) === String(cia)) return s;
    }
    return null;
  }

  /* ---------- na grade da Escala (escalas-celula-editar.js) ---------- */

  /* o grupo da Operação Verão da célula (op-verao-celula.js › grupo) mexe para quem administra a companhia, de hoje − 7
     em diante, com o rascunho ligado na Escala */
  function podeNaEscala(cel) {
    var s = C() && R() && R().naEscala() ? C().doDia(cel.dataset.unidadeId, cel.dataset.iso) : null;
    return !!s && C().pode(s.companhia_id) && cel.dataset.iso >= C().limite();
  }

  /* o nome do grupo da Operação Verão: o menu do nome, o mesmo desta página e do lápis do quadro dela no painel do dia (o
     guarda-vidas: Mudar o horário e onde fica e Remover do dia; o Oficial de Praia: Editar o Oficial de Praia, Mudar
     o horário e Remover do dia), ao lado do nome, com o pelotão marcado junto. A mudança entra no rascunho da Escala,
     com o dia da célula no rodapé largo. Devolve se abriu */
  function abrirNaEscala(cel, linha) {
    if (!podeNaEscala(cel)) return false;
    var uid = cel.dataset.unidadeId, iso = cel.dataset.iso, s = C().doDia(uid, iso), chave = linha.getAttribute('data-op-verao');
    var a = { peca: linha, cia: String(s.companhia_id), iso: iso, s: s, nome: cel.dataset.unidadeNome || '', chave: chave, escala: true,
      seletor: '.conteudo .escala-mes-celula[data-unidade-id="' + uid + '"][data-iso="' + iso + '"] [data-op-verao="' + chave + '"]' };
    var l = daChave(linhas(a), chave);
    if (!l) return false;
    R().marcarOnde({ unidadeId: uid, iso: iso, unidadeNome: a.nome });
    if (l.oficial) { a.titulo = nomeDa(l); caixaTitulo(a); } else caixaNome(a);
    return aberta === a;
  }

  /* a caixa do nome está aberta na Escala (com a célula refeita pela grade, o reancorar a põe no nome novo) */
  function abertaNaEscala() { return !!aberta && !!aberta.escala; }

  /* a célula abriu outra caixa ou o rodapé largo fecha a dela (escalas-celula-editar.js › fecharTudo): o que foi feito fica */
  function fecharNaEscala() { if (abertaNaEscala()) fechar(); }

  /* ---------- no painel do dia da Escala (escalas-painel-op-verao.js) ---------- */

  /* o item do menu do título ou do lápis de uma linha do quadro da Operação Verão: a mesma caixa 2 da grade, ao lado do
     menu (escalas-painel-ao-lado-caixa.js › fazerNaOpVerao, que dá a caixa); acao: oficial, militares, civis ou
     extras (o Oficial de Praia, o Guarda-vidas, o Guarda-vidas civis e o Guarda-vidas civis extras do título), onde, horario
     (o do Oficial de Praia) ou editar (o do lápis dele, a mesma lista do Oficial de Praia). o = { cia, iso, s (o dia),
     chave (a linha do lápis), menu (o do lápis do Oficial de Praia) } */
  function noPainel(acao, item, caixa, o) {
    fechar();
    var a = { painel: true, caixa: caixa, peca: null, cia: String(o.cia), iso: o.iso, s: o.s, chave: o.chave || null, nome: '',
      menu: o.menu || null };
    aberta = a;
    if (acao === 'militares' || acao === 'civis' || acao === 'extras') quemTrabalha(a, item, acao);
    else if (acao === 'onde') ondeFica(a, item);
    else if (acao === 'horario') mudarHorario(a, item);
    else quemTrabalha(a, item, 'oficial');
  }

  /* o Remover do dia do lápis: sai na hora (o que estava aberto ao lado termina antes, guardado) */
  function removerNoPainel(o) {
    fechar();
    var cia = String(o.cia);
    R().mudar(cia, o.iso, R().copia(C().linhasDoDia(cia, o.iso)).filter(function (l) { return l.chave !== o.chave; }));
  }

  /* a caixa ao lado do menu fechou: o que foi feito nela fica, como um passo só (desistir: o X e o Esc, o dia volta a como
     estava quando ela abriu) */
  function terminouNoPainel(desistir) {
    var a = aberta;
    if (!a || !a.painel) return;
    aberta = null;
    terminarOnde(a);
    R().terminar(desistir);
  }

  /* o Mudar o horário e onde fica da caixa 2: o do nome, ou o que está aberto embaixo de um nome na lista de quem trabalha */
  function dentro() { var a = aberta; return (a && (a.onde || a.quem)) || null; }

  /* o Esc com a lista de horários do Mudar o horário e onde fica aberta fecha só ela */
  function escDentro() { var d = dentro(); return !!d && d.esc(); }

  /* a caixa aberta já mudou o dia (o clique fora dela só fecha) */
  function mudouNaCaixa() { return R().caixaMudou(); }

  /* a prévia das funções chegou e a grade refez a célula (op-verao-celula.js, que ouve antes): a caixa aberta fica com a
     peça nova */
  window.addEventListener('rosterwork_op_verao_funcoes', function () { acharDeNovo(); });

  RW.opVeraoCaixa = { clique: clique, fechar: fechar, horarioPadrao: horarioPadrao, candidatos: candidatos,
    noPainel: noPainel, removerNoPainel: removerNoPainel,
    terminouNoPainel: terminouNoPainel, escDentro: escDentro, mudouNaCaixa: mudouNaCaixa,
    podeNaEscala: podeNaEscala, abrirNaEscala: abrirNaEscala, abertaNaEscala: abertaNaEscala, reancorar: acharDeNovo,
    fecharNaEscala: fecharNaEscala };
})();
