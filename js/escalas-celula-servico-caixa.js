/* ============================================================
   ESCALAS — a lista De serviço do menu do dia
   O De serviço do menu do dia (a caixa do pelotão e o Editar do painel)
   e o Editar quem está de serviço do título dos Adicionados neste dia,
   na caixa 2 (escalas-celula-lista.js): no alto, o campo que adiciona
   quem tem horas livres no dia, por unidade, quantos forem; embaixo, quem
   trabalha no dia, com a caixa de marcar, nos grupos Guarnição (sempre
   inteira), Por troca, Adicionados neste dia e Remanejados
   (escalas-celula-servico-dia.js). Desmarcar tira do dia, com as
   perguntas embaixo do nome quando valem (escalas-celula-servico-
   sair.js); marcar traz de volta, e na folga a cancela. O nome abre o
   horário e o banco de horas ou, de quem não muda por aqui (a caixa
   travada, com o motivo), de quem entrou por troca e de quem está de
   folga, o menu dele (escalas-celula-lista-menu.js).
   O Adicionar neste dia do nome do Fora da escala (já com ele): só as
   perguntas de quem entra.
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasCelulaServicoCaixa.{ abrir(botao, contexto), adicionar(botao, contexto, cpf) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var GRUPOS = ['guarnicao', 'troca', 'dia', 'remanejado'];

  function api() { return RW.escalasPainelEditar.sub; }
  function CL() { return RW.escalasCelulaLista; }
  function M() { return RW.mensagens.escala.listasDoDia; }

  /* os nomes do campo: as unidades na ordem da árvore; a do dia começa aberta */
  function nomesDo(o) {
    var Ls = RW.escalasPainelAdicionarListas;
    return o.nomesDe(Ls.unidadesDia(o.lidos).map(function (u) {
      return { titulo: u.nome, itens: Ls.dia(o.lidos, u.id, true), aberto: String(u.id) === String(o.uid) };
    }));
  }

  /* ---------- as linhas ---------- */

  function canceladas(x) { return (x.folgas || []).filter(function (f) { return f.cancelada; }); }
  function valendo(x) { return (x.folgas || []).filter(function (f) { return !f.cancelada; }); }

  /* as horas dele que são folga: a dada (a que está só no rascunho, até o horário dele mudar aqui) e as que o horário novo
     tira do serviço da guarnição */
  function horasDeFolga(x) {
    var H = api().horas, fs = [];
    valendo(x).forEach(function (f) { if (f.gravada || !x.hora) fs = fs.concat(f.periodos.map(H.faixa)); });
    if (x.hora && x.grupo === 'guarnicao') fs = fs.concat(H.menos(x.sessao.servicos.map(H.faixa), x.hora.valido.map(H.faixa)));
    return H.uniao(fs).map(H.periodo);
  }

  /* a linha de x; null: o Novo desmarcado, que some na hora */
  function linhaDe(x) {
    var H = api().horas, l = { chave: x.chave, grad: x.grad, nome: x.nome, novo: !!x.novo, travado: !!x.travado, detalhe: x.detalhe || '' };
    if (x.sai) {
      /* a pergunta embaixo já diz de onde ele veio */
      if (x.sai.desenhar) { l.detalhe = ''; l.dica = RW.mensagens.geral.listaDia.editar((x.grad + ' ' + x.nome).trim()); }
      if (x.novo && !x.sai.desenhar) return null;
      var ficam = x.sai.ficam ? x.sai.ficam() : [];
      if (!ficam.length) return Object.assign(l, { marcado: false, sai: true, horarioFixo: !x.sai.desenhar });
      var saem = H.menos(H.uniao(x.periodos.map(H.faixa)), ficam.map(H.faixa)).map(H.periodo);
      return Object.assign(l, { marcado: 'parte', horas: ficam, detalhe: M().folgaDas(H.textoPeriodos(saem)) });
    }
    var voltam = canceladas(x);
    /* fora do dia: de folga (a que ainda não foi salva, riscada) ou pelo motivo dele */
    if (!x.periodos.length && !voltam.length) {
      var gravada = !x.folgas || x.folgas[0].gravada, menu = !x.folgas || !!x.folgas[0].linha;
      return Object.assign(l, { marcado: false, sai: !gravada, situacao: !x.folgas ? x.situacao : gravada ? M().folga : '',
        menu: menu, horarioFixo: !menu });
    }
    var horas = x.hora ? x.hora.valido : x.periodos, folga = horasDeFolga(x);
    voltam.forEach(function (f) { horas = horas.concat(f.periodos); });
    l.horas = H.uniao(horas.map(H.faixa)).map(H.periodo);
    l.marcado = folga.length ? 'parte' : true;
    if (folga.length) l.detalhe = M().folgaDas(H.textoPeriodos(folga));
    l.horarioFixo = !!x.horarioFixo || voltam.length > 0;
    l.menu = !l.horarioFixo && !!x.menu && (!x.sessao || !!x.travado || !!x.soMenu);
    return l;
  }

  function linhas(o) {
    var T = RW.mensagens.escala.militaresDia, todas = [];
    var titulos = { guarnicao: T.guarnicao(o.letra), troca: T.troca, dia: T.pontual, remanejado: T.remanejado };
    GRUPOS.forEach(function (g) {
      var dele = o.base.filter(function (x) { return x.grupo === g; }).map(linhaDe).filter(Boolean);
      if (g === 'dia') {
        dele = dele.concat(o.entram.map(function (e) {
          return { chave: e.chave, grad: e.grad, nome: e.nome, novo: true, marcado: true, horas: e.valido, abaixo: e.nota };
        }));
      }
      dele.forEach(function (l) { l.grupo = titulos[g]; });
      todas = todas.concat(dele);
    });
    return todas;
  }

  /* ---------- a caixa de marcar ---------- */

  /* as folgas dele saem (a gravada com a extra dele por cima confirma antes) */
  function cancelarFolgas(o, x) {
    var fila = valendo(x);
    (function proxima() {
      if (o.a.lista !== o) return;
      var f = fila.shift();
      if (!f) { CL().mudou(o); return; }
      function fazer() { f.cancelada = true; proxima(); }
      if (!f.gravada) fazer();
      else RW.escalasPainelLinhaMenu.confirmarCancelarFolga({ lancamento_id: f.id, extra: f.extra }, fazer);
    })();
  }

  function marcar(o, chave, sim) {
    var x = o.base.filter(function (m) { return m.chave === chave; })[0];
    if (x && x.travado) return;
    if (!x) { o.tirar(chave); return; }   // quem entrou agora sai da lista
    if (!sim) {
      var voltam = canceladas(x);
      voltam.forEach(function (f) { f.cancelada = false; });
      if (voltam.length && !x.periodos.length) CL().mudou(o);
      else o.tirar(chave);
      return;
    }
    if (o.lista.aberta() === chave) o.lista.fechar();
    x.hora = null;
    if (x.sai) { x.sai = null; CL().mudou(o); }
    else cancelarFolgas(o, x);
  }

  /* no rascunho: o Cancelar da folga gravada e o da que está só nele; a cancelada antes de a caixa abrir, que volta a valer */
  function folgasNoRascunho(x, fns) {
    var r = api().rascunho;
    (x.folgas || []).forEach(function (f) {
      if (!!f.cancelada === !!f.antes) return;
      fns.push(function () {
        if (f.antes) r().folgas_cancelar = r().folgas_cancelar.filter(function (id) { return id !== f.id; });
        else if (f.gravada) api().cancelarFolga(f.id);
        else r().folgas = r().folgas.filter(function (y) { return y.cpf !== x.cpf; });
      });
    });
  }

  /* ---------- a caixa ---------- */

  /* o que desmarcar faz em cada um (false: o pontual, pela lista) */
  function sair(o, m) {
    var S = RW.escalasCelulaServicoSair;
    if (m.voltar) m.sai = {};
    else if (m.largar) m.sai = { aplicar: m.largar };
    else if (m.daFolga) S.folga(o, m);
    else if (m.mudanca) S.mudanca(o, m);
    else if (m.reman) S.remanejado(o, m);
    else return false;
    return true;
  }

  function abrir(botao, c) {
    if (!api().dados() || !api().rascunho()) return;
    var o = { titulo: M().servico, mensagem: M().adicionarMilitar, letra: api().dados().guarnicao || null,
      base: RW.escalasCelulaServicoDia.pessoas() };
    o.marcar = function (chave, sim) { marcar(o, chave, sim); };
    o.menu = function (chave) {
      var x = o.base.filter(function (m) { return m.chave === chave; })[0];
      if (x && x.menu) RW.escalasCelulaListaMenu.entrar(o, x.menu(), abrir);
    };
    CL().doDia(o, {
      sair: function (m) { return sair(o, m); },
      aoRascunho: function (x, fns) {
        if (x.voltar) fns.push(x.voltar);
        folgasNoRascunho(x, fns);
        return false;
      }
    });
    o.linhas = function () { return linhas(o); };
    o.nomes = function () { return nomesDo(o); };
    CL().abrir(botao, c, 'servico', o);
  }

  /* ---------- o Adicionar neste dia ---------- */

  /* cpf: o nome do Fora da escala, que já vem escolhido (sem a lixeira: o X desiste) */
  function adicionar(botao, c, cpf) {
    var o = { titulo: M().adicionarDia, soNovos: true, base: [] };
    if (!api().dados()) return;
    CL().doDia(o, {});
    o.linhas = function () {
      return o.entram.map(function (e) {
        return { chave: e.chave, grad: e.grad, nome: e.nome, novo: true, horas: e.valido, semTirar: !!cpf, abaixo: e.nota };
      });
    };
    o.nomes = function () { return nomesDo(o); };
    CL().abrir(botao, c, 'neste-dia', o, cpf);
  }

  RW.escalasCelulaServicoCaixa = { abrir: abrir, adicionar: adicionar };
})();
