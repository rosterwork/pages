/* ============================================================
   EXTRAJORNADA — passo 3: a lista dos voluntários (o painel esquerdo)
   Os voluntários com termo e cota, na ordem da fila (a mesma das
   Cotas), em dois grupos: os que ainda têm cota para colocar
   (Faltam) e os que já colocaram todas (Completos), cada um com o
   pelotão e as cotas colocadas de recebidas. Clicar no nome abre
   embaixo os dias de extra dele (a mesma peça do painel do dia,
   extrajornada-dia-outros.js; em cinza o que sai ao salvar; o clique
   abre a caixa daquele dia, ao lado, já no horário,
   extrajornada-celula.js, aqui a tela 'lista'), e põe o militar em foco
   no calendário (extrajornada-por-dia.js): os outros nomes somem e, em
   todos os pelotões e dias, aparece a extra dele ou a bolinha do que
   ele marcou no pedido (ou o motivo de não poder). Para sair, clicar de
   novo no nome, clicar fora do nome, dos dias dele e da caixa, ou o Esc
   (com a caixa aberta, o primeiro Esc é dela). Enquanto
   está em foco, ele não muda de grupo. Uma escolha por vez: pôr um
   militar em foco fecha o painel do dia, e abrir um dia tira o foco
   (extrajornada-dia.js). A alça abre e fecha o painel; com o painel do
   dia aberto e o calendário com menos de 4 dias à vista, a lista
   recolhe sozinha e volta ao fechar o painel (só se foi o sistema que
   recolheu); no outro sentido, abrir a lista pela alça sem espaço para
   4 dias fecha o painel do dia. A faixa de cada grupo abre e fecha a
   lista dela. A folha da lista na impressão do calendário lê os mesmos
   grupos e linhas (paraImprimir).
   Não cria HTML (clona moldes) nem escreve estilo (só classList).
   RosterWork.extrajornadaLista.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var pagina = null;
  var foco = null;         // o militar em foco no calendário: { cpf, grupo ('faltam' ou 'completos') }
  var escLigado = false;
  var recolhidaPeloPainel = false;   // a lista recolhida pelo sistema ao abrir o painel do dia (volta ao fechar)
  var DIAS_A_VISTA = 4;              // com menos dias à vista no calendário, falta lugar
  var MIN_AGENDA = 800;              // na Agenda, que não tem colunas de dias: a largura de 4 dias de 200px

  function msg() { return RW.mensagens.extrajornada.org; }
  function u() { return RW.extrajornadaUtil; }
  function G() { return RW.extrajornadaGrade; }
  function C() { return RW.extrajornadaCelula; }
  /* "pagina" é o conteúdo do shell, sempre o mesmo: quem diz se a Distribuição está na tela é a alça */
  function naPagina() { return !!pagina && !!pagina.querySelector('#p3-alca'); }

  /* a caixa do dia clicado na lista (extrajornada-celula.js) */
  C().tela('lista', {
    textos: 'extrajornada', topo: 0,
    peca: function (uid, k, cpf) {
      return document.querySelector('#p3-esq .extrajornada-outro[data-cpf="' + cpf + '"][data-dia="' + k + '"] > .extrajornada-outro-linha');
    },
    junto: function () { return []; },
    reserva: function () { return document.querySelector('#p3-esq .extrajornada-esq-aberto'); },
    muda: true,   // quem fica sem cota ou a completa troca de grupo
    painel: function (uid, k) { RW.extrajornadaDia.abrir(uid, k); }
  });

  /* a alça abre e fecha o painel esquerdo; a faixa de cada grupo abre e fecha a lista dele (o CSS lê o aria-expanded);
     o Esc tira o foco (só quando nada mais está aberto por cima: painel, caixa ou aviso) */
  function ligar(el) {
    pagina = el;
    var alca = el.querySelector('#p3-alca'), lateral = el.querySelector('#p3-lateral');
    alca.addEventListener('click', function () {
      recolhidaPeloPainel = false;   // quem mexe na alça decide: o sistema não devolve
      var abrir = alca.getAttribute('aria-expanded') !== 'true';
      abrirLista(abrir);
      /* a lista aberta deixou o calendário com menos de 4 dias à vista: o painel do dia fecha */
      if (abrir && RW.extrajornadaDia.aberto() && apertado()) RW.extrajornadaDia.fechar();
    });
    Array.prototype.forEach.call(el.querySelectorAll('.extrajornada-esq-faixa'), function (faixa) {
      faixa.addEventListener('click', function () {
        faixa.setAttribute('aria-expanded', faixa.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');
      });
    });
    if (!escLigado) {
      escLigado = true;
      document.addEventListener('keydown', function (ev) {
        if (ev.key !== 'Escape' || !foco || !naPagina()) return;
        if (RW.painel.estaAberto() || document.querySelector('.modal-veu--aberto, .caixa-flutuante--aberta')) return;
        sairDoFoco();
      }, true);   // na captura: vê o painel ainda aberto antes de o Esc do painel fechá-lo
      /* clicar fora do nome, dos dias dele e da caixa da extra tira o foco (o aviso da cota, que vem da bolinha, e o
         balão do passo a passo, não); clicar de novo no nome e o Esc também */
      document.addEventListener('click', function (ev) {
        if (!foco || !naPagina()) return;
        /* pelo caminho do clique: a lixeira da lista do dia já saiu da página aqui */
        var dele = ev.composedPath().some(function (e) {
          return e.matches && e.matches('.extrajornada-esq-item, .extrajornada-esq-aberto, .extrajornada-foco, .caixa-flutuante, .modal-veu, .guia-balao');
        });
        if (dele) return;
        sairDoFoco();
      });
    }
    foco = null;
  }

  function sairDoFoco() {
    if (!foco) return;
    foco = null;
    RW.extrajornadaMontar.redesenhar();
  }

  function abrirLista(sim) {
    pagina.querySelector('#p3-alca').setAttribute('aria-expanded', sim ? 'true' : 'false');
    pagina.querySelector('#p3-lateral').classList.toggle('geral-layout-lateral--fechado', !sim);
  }

  /* o calendário com menos de 4 dias à vista: a largura dele dividida pela de um dia como aparece na tela, que já conta
     os pelotões lado a lado e o tamanho do calendário. Na Agenda, menos de 800px */
  function apertado() {
    var cal = pagina.querySelector('#p3-cal'), dia = cal.querySelector('.geral-calendario-mes-dia');
    if (!dia) return cal.clientWidth < MIN_AGENDA;
    return cal.clientWidth < DIAS_A_VISTA * dia.getBoundingClientRect().width;
  }

  /* com o painel do dia aberto: se o calendário ficou com menos de 4 dias à vista, a lista recolhe */
  function recolherSeApertado() {
    if (!naPagina() || pagina.querySelector('#p3-alca').getAttribute('aria-expanded') !== 'true') return;
    if (!apertado()) return;
    abrirLista(false);
    recolhidaPeloPainel = true;
  }

  /* o painel do dia fechou: a lista volta, se foi o sistema que recolheu */
  function devolverLista() {
    if (!recolhidaPeloPainel || !naPagina()) return;
    recolhidaPeloPainel = false;
    abrirLista(true);
  }

  /* os voluntários na ordem da fila, nos dois grupos; quem está em foco fica no grupo em que estava até sair do foco (o
     desenho e a folha da impressão usam os mesmos) */
  function grupos(alocs) {
    var vols = G().voluntarios().slice().sort(function (x, y) { return (x.ordem || 0) - (y.ordem || 0); });
    if (foco && !vols.some(function (m) { return m.cpf === foco.cpf; })) foco = null;
    var saida = { faltam: [], completos: [] };
    vols.forEach(function (m) {
      var g = foco && foco.cpf === m.cpf ? foco.grupo : (G().usadas(m.cpf, alocs) >= (m.concedidas || 0) ? 'completos' : 'faltam');
      saida[g].push(m);
    });
    return saida;
  }

  /* o que a linha de um voluntário mostra: o posto e o nome, o pelotão, as cotas colocadas de recebidas (vermelho = mais
     que as recebidas e, de 3 dias antes de o mês começar em diante, também menos) e, em Faltam, o motivo de ter ficado
     com cota na última sugestão */
  function dadosDoItem(m, g, alocs) {
    var usou = G().usadas(m.cpf, alocs), rec = m.concedidas || 0, fora = g === 'faltam' ? RW.extrajornadaMontar.foraDaSugestao(m.cpf) : null;
    return { grad: m.grad || '', nome: m.nome || m.cpf, pelotao: (u().unidade(m.unidade_id) || {}).nome || '', usou: usou, recebidas: rec,
      cotas: msg().deCotas(usou, rec), vermelho: usou > rec || (usou < rec && G().aMenosVermelho()), motivo: fora ? msg().foraMotivo[fora] || '' : '' };
  }

  function desenhar(el) {
    pagina = el;
    var alocs = G().efetivas();
    var porGrupo = grupos(alocs);
    ['faltam', 'completos'].forEach(function (g) {
      var alvo = el.querySelector('#p3-' + g);
      alvo.textContent = '';
      porGrupo[g].forEach(function (m) {
        alvo.appendChild(item(m, g, alocs));
        if (foco && foco.cpf === m.cpf) alvo.appendChild(datas(m));
      });
      el.querySelector('#p3-' + g + '-conta').textContent = porGrupo[g].length;
      el.querySelector('#p3-' + g + '-vazio').classList.toggle('oculto', porGrupo[g].length > 0);
    });
    /* a pesquisa da barra deixa na lista só quem casa */
    if (RW.extrajornadaFiltros) RW.extrajornadaFiltros.aplicar();
    /* a caixa aberta num dia da lista acha a linha nova */
    C().procurarNa('lista');
  }

  /* um voluntário: posto e nome, o pelotão e as cotas colocadas de recebidas; clicar põe ou tira do foco */
  function item(m, g, alocs) {
    var b = RW.tpl('tpl-extrajornada-esq-item');
    var emFoco = !!foco && foco.cpf === m.cpf, x = dadosDoItem(m, g, alocs);
    b.querySelector('.extrajornada-esq-grad').textContent = x.grad;
    b.querySelector('.extrajornada-esq-nome').textContent = x.nome;
    b.setAttribute('data-busca', RW.busca ? RW.busca.chave(m) : '');
    b.querySelector('.extrajornada-esq-pel').textContent = x.pelotao;
    var cotas = b.querySelector('.extrajornada-esq-cotas');
    cotas.textContent = x.cotas;
    cotas.classList.toggle('extrajornada-esq-cotas--erro', x.vermelho);
    /* ficou com cota na última sugestão: o motivo embaixo do nome */
    b.querySelector('.extrajornada-esq-motivo').textContent = x.motivo;
    b.classList.toggle('lista-item--ativo', emFoco);
    b.setAttribute('aria-pressed', emFoco ? 'true' : 'false');
    b.addEventListener('click', function () {
      foco = emFoco ? null : { cpf: m.cpf, grupo: g };
      /* uma escolha por vez: o militar em foco fecha o painel do dia */
      if (foco && RW.extrajornadaDia.aberto()) RW.extrajornadaDia.fechar();
      RW.extrajornadaMontar.redesenhar();
    });
    return b;
  }

  /* os dias de extra dele (inclusive os sem horário, em cinza até o Salvar): o clique abre a caixa daquele dia, já no
     horário; o dia sem horário, a lista de horários */
  function datas(m) {
    var caixa = RW.tpl('tpl-extrajornada-esq-aberto');
    var lista = caixa.querySelector('.extrajornada-esq-datas');
    var minhas = G().vagas().filter(function (a) { return a.cpf === m.cpf; }).sort(function (x, y) { return x.data < y.data ? -1 : 1; });
    minhas.forEach(function (a) {
      var nome = ((m.grad || '') + ' ' + (m.nome || '')).trim();
      lista.appendChild(RW.extrajornadaDiaOutros.linha(m, a, function (el, temHoras) {
        if (temHoras) C().abrirNome('lista', +a.unidade, a.data, m.cpf, nome, null, true);
        else C().abrirLista('lista', +a.unidade, a.data, m.cpf, nome);
      }));
    });
    caixa.querySelector('.extrajornada-esq-sem').classList.toggle('oculto', minhas.length > 0);
    return caixa;
  }

  /* põe o militar em foco sem o clique na lista (quem veio da nota das cotas ou da linha da Pendências) */
  function focar(cpf) {
    var m = u().militar(cpf);
    if (!m) return;
    foco = { cpf: cpf, grupo: G().usadas(cpf) >= (m.concedidas || 0) ? 'completos' : 'faltam' };
    RW.extrajornadaMontar.redesenhar();
  }

  /* a lista como a tela, para a folha seguinte ao calendário (extrajornada-imprimir-grade.js): as cotas colocadas das
     recebidas e os dois grupos, cada linha com o que ela mostra */
  function paraImprimir() {
    var alocs = G().efetivas(), porGrupo = grupos(alocs), saida = {}, usadas = 0, recebidas = 0;
    ['faltam', 'completos'].forEach(function (g) {
      saida[g] = porGrupo[g].map(function (m) {
        var x = dadosDoItem(m, g, alocs);
        usadas += x.usou;
        recebidas += x.recebidas;
        return x;
      });
    });
    return { total: msg().colocadas(usadas, recebidas), grupos: saida };
  }

  RW.extrajornadaLista = {
    ligar: ligar,
    desenhar: desenhar,
    paraImprimir: paraImprimir,
    /* a lista aberta na tela (pela alça): a caixa dela no Mostrar da impressão começa marcada */
    aberta: function () { return naPagina() && pagina.querySelector('#p3-alca').getAttribute('aria-expanded') === 'true'; },
    /* o cpf do militar em foco (ou null) */
    foco: function () { return foco ? foco.cpf : null; },
    focar: focar,
    sairDoFoco: sairDoFoco,
    recolherSeApertado: recolherSeApertado,
    devolverLista: devolverLista
  };
})();
