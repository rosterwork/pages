/* ============================================================
   ESCALAS — Remanejar militar (o remanejamento; só admin): o item do
   menu do pelotão na célula da grade e do Editar o dia do painel, na
   caixa 2 (escalas-celula-editar-acoes.js; no painel, ao lado do
   menu, escalas-painel-ao-lado-caixa.js). Clicar no nome do militar
   continua com o Editar em quais unidades fica dele
   (escalas-painel-unidades.js).
   Remanejar é levar o serviço do dia de um militar de uma unidade
   da companhia para outra, ou deixá-lo em mais de uma, só naquele
   dia. O serviço continua sendo dele, com a mesma origem (ciclo,
   troca ou pontual): não é folga nem mexe no banco de horas; a extra
   muda pelo Editar em quais unidades fica a extrajornada.
   Duas perguntas (Guia visual › Ações e perguntas): Militar (quem
   está de serviço nas unidades da companhia que você administra, um
   grupo por unidade, aberto só o da unidade clicada, com o ícone de
   origem e o horário; quem já está
   remanejado vem com o ícone do remanejado e de onde veio) e Em quais
   unidades fica, a lista do Editar em quais unidades fica (o mesmo
   código, escalas-painel-unidades.js), já marcada onde ele está. O
   sistema distribui as funções; quem quiser outra edita depois nas
   funções. Cada mudança vai na hora ao rascunho do Dia
   (escalas-painel-editar.js › mudarUnidades) e só o Salvar do rodapé
   largo grava. O dia das outras unidades vem da mesma leitura do
   painel (ler_distribuicao_dia), com o rascunho no dia que ele toca,
   num ensaio só (escalas-dados.js › lerDiasComRascunho). As listas
   ficam em escalas-painel-remanejar-listas.js.
   API: RosterWork.escalasPainelRemanejar.criar(pendurar) (as
   perguntas: pendurar(tela) põe a tela na página; devolve
   { pelaMetade(), marcarFalta(), esc(), fechar(modo) }), podeTrazer()
   (você administra outra unidade da companhia), prepararUnidades() e
   unidadesProntas() (as unidades da companhia, lidas uma vez, para o
   menu da linha e a caixa da célula) e unidadesDaCompanhia(companhia)
   (as dela que você administra; vazia antes de lidas).
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var conta = 0;   // id único para o campo de cada abertura

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function msg() { return RosterWork.mensagens.escala; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function mostra(no, sim) { no.classList.toggle('oculto', !sim); }

  /* as listas (escalas-painel-remanejar-listas.js) e a lista Em quais unidades fica (escalas-painel-unidades.js) */
  function R() { return RosterWork.escalasPainelRemanejarListas; }
  function U() { return RosterWork.escalasPainelUnidades; }

  var unidadesLidas = null;   // as unidades da companhia (uma leitura por sessão), para o menu da linha
  var lendoUnidades = null;   // a leitura em curso (várias linhas pedem ao mesmo tempo: uma leitura só)

  function prepararUnidades() {
    if (unidadesLidas) return Promise.resolve(unidadesLidas);
    if (!lendoUnidades) {
      lendoUnidades = R().lerUnidades().then(function (lista) { lendoUnidades = null; if (lista) unidadesLidas = lista; return lista; });
    }
    return lendoUnidades;
  }

  /* você administra outra unidade da companhia do dia (o Remanejar militar do pelotão na célula da grade) */
  function podeTrazer() {
    var api = ed(), d = api.dados();
    return !!d && !!unidadesLidas && R().outrasDe(unidadesLidas, d.contexto_id, api.unidadeId()).length > 0;
  }

  /* as unidades da companhia que você administra, com a companhia (as caixas do Editar em quais unidades fica) */
  function unidadesDaCompanhia(companhia) { return R().outrasDe(unidadesLidas, companhia, null); }

  /* as perguntas numa tela; pendurar(tela) põe a tela na página (a caixa 2). Devolve o que a caixa usa: pelaMetade() (a
     lista com hora sem unidade ou unidades demais: a caixa segura o clique fora), marcarFalta(), esc() (o Esc fecha só o
     menu do horário da lista) e fechar(modo) */
  function criar(pendurar) {
    var api = ed();
    var dados = api.dados();
    if (!dados) return null;
    var uid = api.unidadeId(), iso = api.iso(), companhia = dados.contexto_id;
    var item = null;        // quem foi escolhido ({ cpf, grad, nome, janelas, unidade, dados: a leitura do dia em que ele está })
    var lista = null;       // a pergunta Em quais unidades fica de quem foi escolhido (escalas-painel-unidades.js)
    var semOutras = false, pedido = 0;   // semOutras: você não administra outra unidade da companhia (o aviso)

    var tela = RosterWork.tpl('tpl-escala-remanejar');
    if (!tela) return null;
    var q = function (s) { return tela.querySelector(s); };
    var el = {
      vazio: q('.escala-remanejar-vazio'), quem: q('.escala-remanejar-quem'),
      combo: q('.escala-remanejar-combo'), servico: q('.escala-remanejar-servico'),
      unidades: q('.escala-remanejar-quais-unidades')
    };
    var inp = el.combo.querySelector('input');
    inp.id = 'escala-remanejar-campo-' + (++conta);
    var combo = RosterWork.comboMilitar.criar(inp, el.combo.querySelector('.dropdown-menu'), {
      atual: function () { return item; },
      aoEscolher: escolher,
      aoPerder: function () { largar(); item = null; desenhar(); },
      textos: { semNinguem: L().ninguemDisponivel, filtroVazio: msg().ninguemEncontrado }
    });

    /* ---------- leitura ---------- */

    /* o dia de cada unidade da companhia que você administra (a de agora já está no painel; as outras lidas juntas), para
       o Militar: quem está de serviço em cada uma e pode mudar de unidade, um grupo por unidade (quem está em mais de uma
       fica no grupo da primeira) */
    function lerUnidadesDoDia(todas) {
      var meu = ++pedido;
      combo.esvaziar();
      combo.habilitar(false);
      combo.definir(L().carregando, true);
      var ids = todas.filter(function (u) { return String(u.unidade_id) !== String(uid); }).map(function (u) { return u.unidade_id; });
      RosterWork.escalasDados.lerDiasComRascunho(ids, iso).then(function (porUnidade) {
        if (meu !== pedido || !tela.isConnected) return;
        function diaDa(u) { return String(u.unidade_id) === String(uid) ? dados : porUnidade ? porUnidade[u.unidade_id] : null; }
        if (todas.some(function (u) { return !diaDa(u); })) {
          RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.falha.frase(msg().falhaCarregar) });
          combo.definir(msg().falhaCarregar, true);
          return;
        }
        var itens = [], visto = {};
        todas.forEach(function (u) {
          var d = diaDa(u);
          var doGrupo = R().deServico(d, true).filter(function (it) {
            if (visto[it.cpf] || !U().pode(it.cpf, d)) return false;
            visto[it.cpf] = true;
            it.unidade = u;
            it.dados = d;
            return true;
          });
          /* o grupo da unidade clicada começa aberto, os outros fechados */
          if (doGrupo.length) itens = itens.concat([{ titulo: u.nome, aberto: String(u.unidade_id) === String(uid) }], doGrupo);
        });
        combo.preencher(itens);
      });
    }

    /* ---------- as respostas ---------- */

    /* a lista de quem estava escolhido sai (o menu do horário dela fecha e a mudança dela deixa o rascunho) */
    function largar() {
      if (!lista) return;
      lista.fechar('desistir');
      lista = null;
      api.aoVivo(null, false);
    }

    /* quem foi escolhido: a lista Em quais unidades fica dele, já marcada onde ele está */
    function escolher(novo) {
      if (item && novo && item.cpf === novo.cpf) return;
      largar();
      item = novo;
      desenhar();
    }

    /* ---------- desenho ---------- */

    /* as perguntas de agora: sem outra unidade que você administra, o aviso; senão o Militar e, com ele escolhido, o
       serviço dele e a lista */
    function desenhar() {
      if (!tela.isConnected) return;
      mostra(el.vazio, semOutras);
      mostra(el.quem, !semOutras);
      mostra(el.servico, !!item);
      mostra(el.unidades, !!item);
      if (!item) return;
      var H = api.horas, servico = item.janelas.filter(function (j) { return j.origem !== 'extra'; })
        .map(function (j) { return { hi: H.curta(j.hi), hf: H.curta(j.hf), origem: j.origem }; });
      el.servico.textContent = L().remanejarServico(servico, item.unidade.nome);
      if (!lista) {
        el.unidades.querySelector('.escala-unidades-lista').textContent = '';
        lista = U().criar(item.cpf, null, { dados: item.dados, nome: ((item.grad || '') + ' ' + (item.nome || '')).trim(),
          el: el.unidades.querySelector('.escala-unidades') });
      }
    }

    /* ---------- começo ---------- */

    pendurar(tela);
    desenhar();
    /* as unidades da companhia (lidas uma vez) e o dia de cada uma, para o Militar */
    R().lerUnidades().then(function (todas) {
      if (!tela.isConnected) return;
      if (!todas) { RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.falha.frase(msg().falhaCarregar) }); return; }
      var daCompanhia = R().outrasDe(todas, companhia, null);
      daCompanhia = daCompanhia.filter(function (u) { return String(u.unidade_id) === String(companhia); })
        .concat(daCompanhia.filter(function (u) { return String(u.unidade_id) !== String(companhia); }));
      semOutras = !daCompanhia.some(function (u) { return String(u.unidade_id) !== String(uid); });
      desenhar();
      if (!semOutras) lerUnidadesDoDia(daCompanhia);
    });
    return {
      pelaMetade: function () { return !!lista && lista.pelaMetade(); },
      marcarFalta: function () { if (lista) lista.marcarFalta(); },
      esc: function () { return !!lista && lista.esc(); },
      fechar: function (modo) { if (lista) lista.fechar(modo); }
    };
  }

  window.RosterWork.escalasPainelRemanejar = { criar: criar, podeTrazer: podeTrazer, unidadesDaCompanhia: unidadesDaCompanhia,
    prepararUnidades: prepararUnidades, unidadesProntas: function () { return !!unidadesLidas; } };
})();
