/* ============================================================
   ESCALAS — a lista do Oficial de Área (a caixa 2 do título do dia)
   O Editar o Oficial de Área e o Adicionar da caixa do título
   (escalas-celula-oficial.js) abrem a lista de quem está no dia da
   companhia (geral-lista-dia): o campo de adicionar (os subtenentes e
   oficiais, livres ou de serviço num pelotão) e, embaixo, os que o
   sistema pode fazer Oficial (os Sub.Ten. e mais antigos de serviço na
   companhia), cada um com o horário e a lixeira; ela continua aberta
   depois de cada mudança.
   - Quem entra de folga fica nas horas livres dele (aberta na linha
     vermelha de um pedaço do dia, só nele), com o banco em
     Contabilizar, que muda junto com o horário. Quem está de serviço
     num pelotão vem pelo remanejamento, só neste dia (o motivo já
     dito), e responde embaixo do nome se sai de lá (o próximo mais
     antigo vira o Chefe de Socorro) ou fica nas duas unidades; na linha
     vermelha, só aquela parte do serviço dele vem, sem a pergunta.
   - Quem sai: o que veio de um pelotão volta para lá; o pontual sai,
     ou antes responde, embaixo do nome riscado, se as horas saem do
     banco. Quem está pelo ciclo ou por troca sai pelo painel do dia
     (sem a lixeira). Escolhido de novo no campo, quem saiu volta como
     estava.
   Tudo entra no rascunho do Dia da companhia ao vivo, refeito a cada
   mudança (um passo só do Desfazer); com pergunta sem resposta, o
   Salvar fica desligado e o clique fora não fecha. O título do dia já
   mostra o mais antigo de cada hora, até a prévia chegar.
   Não cria HTML nem escreve estilo.
   RosterWork.escalasCelulaOficialCaixa.{ abrir(botao, contexto), pelaMetade(a), terminar(a, modo) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var conta = 0;   // o id do campo de cada abertura

  function api() { return RW.escalasPainelEditar.sub; }
  function A() { return RW.escalasCelulaAcoes; }
  function O() { return RW.escalasCelulaOficial.naCaixa; }
  function msg() { return RW.mensagens.escala; }
  function L() { return RW.mensagens.escala.linha; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  /* os horários, com os que se tocam num só */
  function juntos(periodos) { var H = RW.horario; return H.uniao(periodos.map(H.faixa)).map(H.periodo); }
  function textoDo(botao) { var s = botao && botao.querySelector('span'); return s ? (s.innerText || s.textContent).trim() : ''; }

  /* ---------- quem está no dia ---------- */

  /* os Sub.Ten. e mais antigos de serviço na companhia (e quem está na função), como o dia está ao abrir: [{ cpf, grad,
     nome, novo, periodos, muda (o horário muda por aqui), como (escalas-celula-oficial.js › tipoDo) }] */
  function noDia(cia) {
    var d = api().dados() || {}, r = api().rascunho(), H = RW.horario, naFuncao = {}, ja = {}, lista = [];
    O().naFuncao().forEach(function (cpf) { naFuncao[cpf] = true; });
    (d.picker || []).forEach(function (u) {
      (u.militares || []).forEach(function (m) {
        var aqui = u.editando || (!!m.remanejado && String(m.remanejado.para) === String(cia));
        if (ja[m.cpf] || !(m.disp || []).length || !(naFuncao[m.cpf] || (aqui && O().podeSerOficial(m.grad)))) return;
        ja[m.cpf] = true;
        var como = O().tipoDo(m.cpf, cia) || { tipo: 'outro' };
        lista.push({ cpf: m.cpf, grad: m.grad || '', nome: m.nome || '', como: como, muda: RW.escalasPainelHorarioDia.pode(m.cpf),
          novo: como.tipo === 'pelotao' ? (r.remanejar || []).some(function (x) { return x.cpf === m.cpf; })
            : como.tipo === 'pontual' && !api().pontualGravado(m.cpf),
          periodos: H.uniao(m.disp.map(H.faixa)).map(H.periodo) });
      });
    });
    return lista;
  }

  function daBase(o, cpf) { return o.base.filter(function (m) { return m.cpf === cpf; })[0] || null; }
  function dosNovos(o, cpf) { return o.entram.filter(function (e) { return e.cpf === cpf; })[0] || null; }

  /* o horário de quem entra: o da entrada ou, vindo de um pelotão, o do serviço dele (ou a parte) */
  function periodosDe(e) {
    if (!e.servico) return e.valido;
    if (e.parte) return [e.parte];
    var H = RW.horario, servico = H.uniao(servicoDo(e.item).map(H.faixa)).map(H.periodo);
    return servico.length ? servico : [{ hi: '08:00', hf: '08:00' }];
  }
  function servicoDo(item) {
    return ((item.m && item.m.ocupado) || []).filter(function (x) { return x.tipo === 'servico' || x.tipo === 'troca'; });
  }

  /* as linhas da lista: quem está (o que ainda responde do banco de horas, riscado) e, depois, quem entra */
  function linhas(o) {
    return o.base.filter(function (m) { return !o.saem[m.cpf] || o.saem[m.cpf].falta; }).map(function (m) {
      var s = o.saem[m.cpf], h = o.horas[m.cpf];
      return { chave: m.cpf, grad: m.grad, nome: m.nome, novo: m.novo, horas: h ? h.valido : m.periodos, horarioFixo: !m.muda,
        semTirar: m.como.tipo === 'outro', sai: !!s, abaixo: s ? s.pergunta : null };
    }).concat(o.entram.map(function (e) {
      return { chave: e.cpf, grad: e.grad, nome: e.nome, novo: true, horas: periodosDe(e), horarioFixo: !!e.servico, abaixo: e.pergunta };
    }));
  }

  /* ---------- o campo ---------- */

  /* a parte do serviço dele que vem para a linha vermelha: o horário dela dentro do serviço dele pela guarnição ou por
     troca, num horário só; null, o dia inteiro (sem a linha, ou o horário dela é o serviço todo) */
  function parteDe(item, faixa) {
    if (!faixa) return null;
    var H = RW.horario, serv = H.uniao(servicoDo(item).map(H.faixa));
    if (serv.length !== 1) return null;
    var dentro = H.cruza(H.faixa(faixa), serv[0]);
    if (!dentro || (dentro[0] === serv[0][0] && dentro[1] === serv[0][1])) return null;
    return H.periodo(dentro);
  }

  /* os nomes do campo: quem saiu na caixa, que volta como estava, e os da leitura, por unidade, fora quem está na lista e
     quem faz só o estágio */
  function nomes(o) {
    var Ls = RW.escalasPainelAdicionarListas, lista = [];
    o.base.forEach(function (m) { if (o.saem[m.cpf]) lista.push({ cpf: m.cpf, grad: m.grad, nome: m.nome, info: '' }); });
    Ls.unidadesDia(o.lidos).forEach(function (u) {
      var itens = Ls.dia(o.lidos, u.id).filter(function (it) { return !it.m.so_estagio && !daBase(o, it.cpf) && !dosNovos(o, it.cpf); });
      if (itens.length) lista = lista.concat([{ titulo: u.nome }], itens);
    });
    return lista;
  }

  /* escolhido um nome */
  function entrar(o, item) {
    if (o.saem[item.cpf]) { delete o.saem[item.cpf]; mudou(o); return; }
    var s = item.m.servico_em || null, e;
    if (s) {
      e = { servico: s, fica: false, falta: false, pergunta: null, parte: parteDe(item, o.faixa) };
      if (!e.parte) {
        e.falta = true;
        e.pergunta = RW.tpl('tpl-escala-celula-pergunta');
        O().perguntarOrigem(e.pergunta, (item.grad + ' ' + item.nome).trim(), s.unidade || '', o.c.dia.unidadeNome, function (fica) {
          e.fica = fica;
          e.falta = false;
          mudou(o);
        });
      }
    } else {
      e = A().entradaDe(item);
      e.pergunta = null;
      if (o.faixa) naFaixa(e, o.faixa);
    }
    e.item = item;
    e.cpf = item.cpf;
    e.grad = item.grad;
    e.nome = item.nome;
    o.entram.push(e);
    mudou(o);
  }

  /* na linha vermelha: só as horas livres dele que caem nela (nenhuma, as horas livres todas) */
  function naFaixa(e, faixa) {
    var H = RW.horario, f = H.faixa(faixa), dentro = [], livres = [];
    e.livres.forEach(function (w) {
      var x = H.cruza(H.faixa(w), f);
      if (x) { dentro.push(H.periodo(x)); livres.push(w); }
    });
    if (!dentro.length) return;
    e.livres = livres;
    e.periodos = dentro;
    e.valido = dentro.map(copiar);
  }

  /* ---------- a lixeira e o horário ---------- */

  function tirar(o, cpf) {
    var novo = dosNovos(o, cpf), m = novo ? null : daBase(o, cpf);
    delete o.horas[cpf];
    if (novo) o.entram.splice(o.entram.indexOf(novo), 1);
    else if (m && m.como.tipo === 'pelotao') o.saem[cpf] = { aplicar: function () { api().devolverRemanejado(cpf); } };
    else if (m && m.como.r) sair(o, cpf, m.como.r);
    mudou(o);
  }

  /* o pontual (r, a análise do Remover deste dia): sai, ou antes responde se as horas saem do banco */
  function sair(o, cpf, r) {
    if (r.tipo !== 'pontual') { o.saem[cpf] = { aplicar: r.aplicar }; return; }
    var s = o.saem[cpf] = { falta: true, pergunta: RW.tpl('tpl-escala-celula-pergunta') };
    A().pergunta(s.pergunta, { texto: r.texto, sim: r.sim, nao: r.nao, naoPrimeiro: false, escolha: null }, function (v) {
      s.falta = false;
      s.aplicar = function () { r.aplicar(v); };
      mudou(o);
    });
  }

  /* o horário embaixo do nome: o de quem entra (a lista de horários e o banco de horas) ou o do serviço de quem está (o do Mudar o
     horário do serviço) */
  function horario(o, cpf, lugar) {
    var e = dosNovos(o, cpf), h = null;
    if (!e) {
      h = o.horas[cpf];
      if (!h) {
        var sessao = RW.escalasPainelHorarioDia.criar(cpf);
        if (!sessao) return;
        h = o.horas[cpf] = { sessao: sessao, valido: juntos(sessao.est.periodos) };
        sessao.lerLivres(function () { if (o.horas[cpf] === h && o.lista.aberta() === cpf) desenhar(); });
      }
    }
    function desenhar(oQue) {
      var cartao = e ? A().cartaoDaEntrada(e, mudouHora) : RW.tpl('tpl-escala-celula-cartao');
      if (!cartao) return;
      if (h) {
        A().horarioNoCartao(cartao, h.sessao, o.iso, mudouHora, { valor: h.sessao.est.motivo, aoEnter: function () { o.c.fecharTudo(); },
          aoMudar: function (t) { h.sessao.est.motivo = t; aplicar(o); } });
      }
      A().porCartao(lugar, cartao, oQue);
    }
    function mudouHora(oQue) {
      if (h && h.sessao.calcular().ok) h.valido = juntos(h.sessao.est.periodos);
      mudou(o);
      desenhar(oQue);
    }
    desenhar();
  }

  /* ---------- o rascunho ---------- */

  /* o rascunho do Dia volta a como estava ao abrir e recebe tudo o que foi feito na caixa; com pergunta sem resposta ou
     horário fora das horas livres, o Salvar fica desligado */
  function aplicar(o) {
    var passos = [], travado = false;
    Object.keys(o.saem).forEach(function (cpf) {
      if (o.saem[cpf].falta) travado = true; else passos.push(o.saem[cpf].aplicar);
    });
    Object.keys(o.horas).forEach(function (cpf) {
      var r = o.horas[cpf].sessao.resposta();
      if (r.travado) travado = true;
      if (r.fn) passos.push(r.fn);
    });
    o.entram.forEach(function (e) {
      if (e.falta) travado = true;
      if (!e.falta) passos.push(function () { noRascunho(o, e); });
    });
    A().vivo(o.a);
    api().aoVivo(function () { passos.forEach(function (fn) { fn(); }); }, travado);
    titulo(o);
  }

  function noRascunho(o, e) {
    if (e.servico) api().remanejar([O().remanejamento(e.cpf, e.servico.unidade_id, o.cia, e.fica, e.parte)]);
    else {
      api().aplicarColocacao({ cpf: e.cpf, periodos: e.valido.map(copiar), sistema: true, refazer: true,
        pontual: { contabilizar: e.banco === 'sim' } });
    }
  }

  /* cada mudança: o rascunho, a lista, o campo (quem entrou sai dele e quem saiu volta) e os itens do nome clicado, que
     desligam na caixa 1 quando ele sai do dia */
  function mudou(o) {
    aplicar(o);
    A().limparFalta(o.a);
    o.lista.refazer();
    if (o.lidos) o.combo.preencher(nomes(o));
    var menu = o.a.menu;
    ['horario-dia', 'remover-dia', 'devolver'].forEach(function (acao) {
      var item = menu && menu.querySelector('[data-acao="' + acao + '"]');
      if (item) item.disabled = !!o.saem[o.a.cpf];
    });
  }

  /* o título do dia, na hora: o mais antigo de cada hora (o posto; no mesmo posto, a ordem da lista) */
  function titulo(o) {
    var H = RW.horario, quem = [], cortes = [0, 1440], todos = [];
    function por(x, periodos) { quem.push({ cpf: x.cpf, grad: x.grad, nome: x.nome, faixas: periodos.map(H.faixa) }); }
    o.base.forEach(function (m) {
      if (!o.saem[m.cpf] || o.saem[m.cpf].falta) por(m, o.horas[m.cpf] ? o.horas[m.cpf].valido : m.periodos);
    });
    o.entram.forEach(function (e) { if (!e.falta) por(e, periodosDe(e)); });
    quem.forEach(function (q) { q.faixas.forEach(function (f) { cortes.push(f[0], f[1]); }); });
    cortes.sort(function (x, y) { return x - y; });
    cortes.forEach(function (de, i) {
      var ate = cortes[i + 1], p = null, ultimo = todos[todos.length - 1];
      if (!(ate > de)) return;
      quem.forEach(function (q) {
        if (q.faixas.some(function (f) { return f[0] <= de && f[1] >= ate; }) && (!p || O().maisAntigo(q.grad, p.grad))) p = q;
      });
      if (!p) return;
      if (ultimo && ultimo.cpf === p.cpf && ultimo.fim === H.hhmm(de)) ultimo.fim = H.hhmm(ate);
      else todos.push({ cpf: p.cpf, grad: p.grad, nome: p.nome, inicio: H.hhmm(de), fim: H.hhmm(ate) });
    });
    O().porTitulo(o.iso, todos);
  }

  /* ---------- a caixa ---------- */

  function abrir(botao, c) {
    var a = c.a, campo = RW.tpl('tpl-escala-celula-campo');
    if (!campo) return;
    var o = { a: a, c: c, cia: c.dia.unidadeId, iso: c.dia.iso, faixa: a.lacuna ? { hi: a.lacuna.inicio, hf: a.lacuna.fim } : null,
      base: noDia(c.dia.unidadeId), saem: {}, horas: {}, entram: [], lidos: null };
    var inp = campo.querySelector('input');
    inp.id = 'escala-celula-oficial-campo-' + (++conta);
    o.combo = RW.comboMilitar.criar(inp, campo.querySelector('.dropdown-menu'), {
      atual: function () { return null; },
      aoEscolher: function (item) { entrar(o, item); },
      textos: { semNinguem: L().ninguemDisponivel, filtroVazio: msg().ninguemEncontrado, vazio: RW.mensagens.geral.listaDia.adicionar }
    });
    o.lista = RW.listaDia.criar({ titulo: msg().oficialNoDia, campo: campo, linhas: function () { return linhas(o); },
      aoRemover: function (cpf) { tirar(o, cpf); }, aoHorario: function (cpf, lugar) { horario(o, cpf, lugar); } });
    if (!o.combo || !o.lista) return;
    o.combo.habilitar(false);
    o.combo.definir(msg().sobreaviso.carregando, true);
    a.acao = 'oficial';
    a.botao = botao;
    a.oficial = o;
    a.el2 = o.lista.el;   // a pergunta que falta é marcada nela
    a.caixa.segunda(botao, o.lista.el, textoDo(botao));
    RW.escalasDados.disponiveis(o.cia, o.iso, o.cia, null, true).then(function (r) {
      if (a.oficial !== o) return;
      if (!r) { o.combo.definir(msg().falhaCarregar, true); RW.avisar({ tipo: 'erro', mensagem: RW.falha.frase(msg().falhaCarregar) }); return; }
      o.lidos = r;
      if (!o.combo.preencher(nomes(o)) || linhas(o).length || RW.celular()) return;
      /* sem ninguém na lista, o cursor fica no campo e os nomes abrem no clique, ao digitar ou com a seta */
      RW.caixaFlutuante.quandoParada(o.lista.el, function () { if (a.oficial === o) inp.focus(); });
    });
  }

  /* falta responder alguma coisa? */
  function pelaMetade(a) {
    var o = a.oficial;
    if (!o) return false;
    return Object.keys(o.saem).some(function (cpf) { return o.saem[cpf].falta; })
      || Object.keys(o.horas).some(function (cpf) { return o.horas[cpf].sessao.resposta().travado; })
      || o.entram.some(function (e) { return e.falta; });
  }

  /* a caixa termina (escalas-celula-editar-acoes.js › terminar): o que ficou sem resposta sai, e o resto fica no rascunho;
     no X e no Esc, o título volta ao de antes (o rascunho volta por lá). Quem veio de um pelotão: a espera na célula de lá
     e, saindo de lá, o nome riscado, até a leitura chegar */
  function terminar(a, modo) {
    var o = a.oficial, G = RW.escalasDiaNaGrade;
    a.oficial = null;
    if (!o || !a.vivo || modo === 'largar') return;
    var desistir = modo === 'desistir';
    Object.keys(o.saem).forEach(function (cpf) { if (desistir || o.saem[cpf].falta) delete o.saem[cpf]; });
    Object.keys(o.horas).forEach(function (cpf) { if (desistir || o.horas[cpf].sessao.resposta().travado) delete o.horas[cpf]; });
    o.entram = o.entram.filter(function (e) { return !desistir && !e.falta; });
    if (desistir) { titulo(o); return; }
    aplicar(o);
    o.entram.forEach(function (e) {
      if (!e.servico || !G) return;
      G.refazendo(e.servico.unidade_id, o.iso);
      if (!e.fica && !e.parte) G.riscar(e.servico.unidade_id, o.iso, e.cpf);
    });
  }

  RW.escalasCelulaOficialCaixa = { abrir: abrir, pelaMetade: pelaMetade, terminar: terminar };
})();
