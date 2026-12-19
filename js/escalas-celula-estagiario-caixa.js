/* ============================================================
   ESCALAS — a lista Estagiários do menu do dia
   O Estagiários do menu do dia (a caixa do pelotão, o Editar do
   painel, o do dia vazio da aba Estagiários e o da página Estágios) e o
   Editar os estagiários do título do painel, na caixa 2
   (escalas-celula-lista.js): no alto, o campo com quem tem horas livres
   no dia, separados por estágio, para quantos forem; embaixo, os
   estagiários do dia, com a caixa de marcar (desmarcar tira do dia). O
   nome abre embaixo o Horário e onde fica dele
   (escalas-estagio-onde-fica.js: o Horário do dia e os Postos, o
   rodízio ou as funções escolhidas, entre todas as dos postos do dia,
   cada uma com o horário dele ali, e o Sem função; no pelotão sem
   postos no estágio dele, só as funções, sem o rodízio), o mesmo de
   quem entra e de quem já está. O horário do dia vai ao rascunho como o de
   quem entra (o aplicarColocacao); as funções escolhidas, pelo
   escalasEstagioPosto.aplicarFuncoes; o rodízio de quem já está, pelo
   voltarAoAutomatico. De quem já está, só vai o que mudou. O Escolher
   sem nenhuma marcada é a pergunta pela metade. Se o filtro da Escala
   esconde os estagiários, ele volta a mostrar quando um entra. Quem não
   está só pelo estágio no dia abre o menu dele
   (escalas-celula-lista-menu.js).
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasCelulaEstagiarioCaixa.{ abrir(botao, contexto) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function api() { return RW.escalasPainelEditar.sub; }
  function CL() { return RW.escalasCelulaLista; }
  function EP() { return RW.escalasEstagioPosto; }
  function EO() { return RW.escalasEstagioOndeFica; }
  function SD() { return RW.escalasCelulaServicoDia; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }

  /* ---------- quem está no dia ---------- */

  /* os estagiários do dia, como ele está ao abrir, e os gravados que saíram no rascunho */
  function doDia() {
    var estagios = (api().dados() || {}).estagios || {}, sairam = SD().pontuaisQueSairam(true);
    var lista = RW.escalasPainelMilitares.pessoasDoDia(api().dados()).filter(function (mil) {
      return !!estagios[mil.cpf] && !sairam.some(function (x) { return x.cpf === mil.cpf; });
    }).map(function (mil) {
      var m = CL().noDia(mil, { estagiario: true }), periodos = mil.janelas.map(copiar);
      var a = RW.escalasPainelRemover.analisarDoDia({ cpf: mil.cpf, periodos: periodos });
      m.saida = a && (a.tipo === 'sai' || a.tipo === 'pontual') ? a : null;
      m.travado = !m.saida;
      m.soEstagio = mil.janelas.every(function (j) { return j.origem === 'pontual'; });
      m.menu = function () {
        return { tipo: 'militar', militar: { cpf: mil.cpf, grad: mil.grad, nome: mil.nome, periodos: periodos }, periodos: periodos, trocas: [],
          deOnde: { origem: 'pontual', estagio: true } };
      };
      return comPosto(m, m.periodos, ((api().dados() || {}).estagio_de || {})[mil.cpf]);
    });
    return SD().emOrdem(lista.concat(sairam));
  }

  /* as funções dos postos do dia (as do Editar onde fica) e as dele já escolhidas; o que muda na caixa fica no estado.
     estagioId: sem postos nesta unidade, não há rodízio */
  function comPosto(x, dia, estagioId) {
    x.semRodizio = EP().semPostos(estagioId, api().dados());
    x.linhas = EP().funcoesDoDia(api().dados());
    x.escolhidas = escolhidasDe(x.cpf, dia);
    x.estado = {};
    return x;
  }
  /* as funções escolhidas dele no rascunho, uma por posto e função, com os horários (sem eles, o dia todo); as que ele tem
     agora, quando só foi fixado numa; null: o sistema distribui */
  function escolhidasDe(cpf, dia) {
    var sel = (api().rascunho().estagio_onde || {})[cpf], lista = [];
    if (!sel) {
      return !EP().escolhido(cpf) ? null : api().funcoesDoMilitar(cpf).map(function (f) {
        return { posto: f.posto.id, funcao: f.funcao, periodos: f.periodos.map(copiar) };
      });
    }
    sel.forEach(function (s) {
      var ja = lista.filter(function (x) { return String(x.posto) === String(s.posto) && x.funcao === s.funcao; })[0];
      if (!ja) { ja = { posto: s.posto, funcao: s.funcao, vaga: !!s.vaga, periodos: [] }; lista.push(ja); }
      ja.periodos = ja.periodos.concat(s.hi && s.hf ? [copiar(s)] : dia.map(copiar));
    });
    return lista;
  }

  /* ---------- o Horário e onde fica embaixo do nome ---------- */

  function resumo(x) { return JSON.stringify([EO().periodos(x.estado), EO().funcoes(x.estado)]); }
  /* quem entra sempre vai ao rascunho; quem já está, só com mudança */
  function mudouDele(x) { return !!x.estado && !!x.estado.postos && (!!x.item || resumo(x) !== x.antes); }
  function faltaPosto(x) { return mudouDele(x) && EO().falta(x.estado); }

  /* as horas em que quem já está pode ficar (as livres e as do estágio) e as viaturas que ele dirige, da leitura do campo */
  function lerDele(o, x) {
    var H = api().horas, m = (o.lidos || []).filter(function (y) { return y.cpf === x.cpf; })[0] || {};
    var dele = (m.ocupado || []).filter(function (y) { return y.tipo === 'pontual'; });
    x.livres = H.uniao(x.periodos.concat(m.livres || [], dele).map(H.faixa)).map(H.periodo);
    x.dirige = m.dirige;
  }
  function desenhar(o, x, lugar) {
    if (x.item) { montar(o, x, lugar); return; }
    if (o.lidos) { lerDele(o, x); montar(o, x, lugar); return; }
    o.leitura().then(function (r) {
      if (r && !o.lidos) o.lidos = r;
      lerDele(o, x);
      if (lugar.isConnected && o.lista.aberta() === x.chave) montar(o, x, lugar);
    });
  }
  function montar(o, x, lugar) {
    x.caixa = EO().criar(lugar, { estado: x.estado, livres: x.livres, dia: x.item ? x.valido : x.periodos, escolhidas: x.escolhidas,
      semRodizio: x.semRodizio, linhas: x.linhas, dados: api().dados(), dirige: x.dirige, aoMudar: function () {
        var dia = EO().periodos(x.estado);
        if (!dia || !dia.length) return;
        x.valido = dia.map(copiar);
        if (x.item) x.periodos = dia.map(copiar);
        CL().mudou(o);
      } });
    if (x.antes === undefined) x.antes = resumo(x);
  }

  /* as mudanças dele no rascunho: o horário do dia (o de quem entra já foi, pela lista) e as funções */
  function noRascunho(x, fns) {
    if (!mudouDele(x)) return false;
    var funcoes = EO().funcoes(x.estado);
    if (funcoes && !funcoes.length) return true;
    var dia = (x.valido || x.periodos).map(copiar), H = api().horas;
    if (!x.item && JSON.stringify(H.uniao(dia.map(H.faixa))) !== JSON.stringify(H.uniao(x.periodos.map(H.faixa)))) {
      fns.push(function () {
        var pont = api().rascunho().pontuais.filter(function (p) { return p.cpf === x.cpf; })[0];
        api().aplicarColocacao({ cpf: x.cpf, periodos: dia.map(copiar), sistema: true, pontual: { contabilizar: !!pont && !!pont.contabilizar } });
        api().cortarAjustes(x.cpf, H.menos(H.uniao(x.periodos.map(H.faixa)), H.uniao(dia.map(H.faixa))));
      });
    }
    if (funcoes) fns.push(function () { EP().aplicarFuncoes(x.cpf, funcoes, dia); });
    else if (x.escolhidas) fns.push(function () { EP().voltarAoAutomatico(x.cpf); });
    return false;
  }

  /* ---------- a caixa ---------- */

  /* o nome abre o horário e os postos */
  function dicaDe(x) { return RW.mensagens.geral.listaDia.editar((x.grad + ' ' + x.nome).trim()); }
  function linhaDe(x) {
    var l = { chave: x.chave, grad: x.grad, nome: x.nome, novo: !!x.novo, travado: !!x.travado, dica: dicaDe(x) };
    if (x.sai) return x.novo && !x.sai.desenhar ? null : Object.assign(l, { marcado: false, sai: true, horarioFixo: !x.sai.desenhar });
    return Object.assign(l, { marcado: true, horas: x.valido || x.periodos, menu: !!x.menu && !x.soEstagio });
  }

  function abrir(botao, c) {
    var M = RW.mensagens.escala.listasDoDia, Ls = RW.escalasPainelAdicionarListas;
    if (!api().dados() || !api().rascunho()) return;
    var o = { titulo: M.estagiarios, mensagem: M.adicionarEstagiario, base: doDia() };
    function daBase(chave) { return o.base.filter(function (m) { return m.chave === chave; })[0]; }
    o.marcar = function (chave, sim) {
      var x = daBase(chave);
      if (x && x.travado) return;
      if (!sim || !x) { o.tirar(chave); return; }
      if (o.lista.aberta() === chave) o.lista.fechar();
      x.sai = null;
      CL().mudou(o);
    };
    o.menu = function (chave) {
      var x = daBase(chave);
      if (x && x.menu) RW.escalasCelulaListaMenu.entrar(o, x.menu(), abrir);
    };
    CL().doDia(o, {
      estagio: true,
      novo: function (e) { comPosto(e, e.valido, e.item.m.estagio_id); e.dirige = e.item.m.dirige; },
      noHorario: function (x, lugar) { desenhar(o, x, lugar); },
      sair: function (m) { if (m.voltar) m.sai = {}; return !!m.voltar; },
      aoRascunho: function (x, fns) {
        if (x.voltar) fns.push(x.voltar);
        return noRascunho(x, fns);
      }
    });
    var entrar = o.entrar, limpar = o.limpar;
    o.entrar = function (item) {
      if (RW.escalasFiltros && RW.escalasFiltros.mostrarSituacao) RW.escalasFiltros.mostrarSituacao('estagio');
      entrar(item);
    };
    /* o que ficou pela metade: quem entra volta ao rodízio, e quem já está, a como estava */
    o.limpar = function (desistir) {
      limpar(desistir);
      if (desistir) return;
      o.entram.forEach(function (x) { EO().desistirDoEscolher(x.estado); });
      o.base.forEach(function (x) { if (faltaPosto(x)) { x.estado = {}; x.valido = x.antes = undefined; } });
    };
    o.postosEmFalta = function () {
      return o.base.concat(o.entram).some(function (x) { return x.chave === o.lista.aberta() && faltaPosto(x); })
        ? [].slice.call(o.lista.el.querySelectorAll('.escala-estagio-posto')) : [];
    };
    /* o Esc com a lista de horários aberta embaixo do nome desiste só dela */
    o.esc = function () {
      var x = o.base.concat(o.entram).filter(function (e) { return e.chave === o.lista.aberta(); })[0];
      return !!(x && x.caixa && x.caixa.el.isConnected && x.caixa.esc());
    };
    o.linhas = function () {
      return o.base.map(linhaDe).filter(Boolean).concat(o.entram.map(function (e) {
        return { chave: e.chave, grad: e.grad, nome: e.nome, novo: true, marcado: true, horas: e.valido, abaixo: e.nota, dica: dicaDe(e) };
      }));
    };
    o.nomes = function () {
      var itens = [];
      Ls.unidadesDia(o.lidos).forEach(function (u) { itens = itens.concat(Ls.dia(o.lidos, u.id, true)); });
      return o.nomesDe(((api().dados() || {}).estagios_unidade || []).map(function (e) {
        return { titulo: e.nome, itens: itens.filter(function (it) { return it.m && String(it.m.estagio_id) === String(e.id); }) };
      }));
    };
    CL().abrir(botao, c, 'estagiario', o);
  }

  RW.escalasCelulaEstagiarioCaixa = { abrir: abrir };
})();
