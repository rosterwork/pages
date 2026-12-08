/* ============================================================
   ESCALAS — a lista da guarnição do dia (a caixa 2 do menu do dia)
   O Editar a guarnição da caixa do pelotão (sem ninguém nela, Adicionar
   à guarnição), o do Editar do painel e o Adicionar à guarnição do nome
   do Fora da escala (já com ele) abrem quem está na guarnição do dia,
   também quem está de folga nele (escalas-celula-lista.js). O que se
   muda aqui vale deste dia em diante:
   - a lixeira de cada um risca o nome e pergunta embaixo o último
     serviço, com o que acontece com as trocas, as folgas e as extras
     dele (a pergunta do Remover da guarnição, escalas-painel-ciclo.js);
     a resposta fica à vista, para mudar, e ele volta pelo campo;
   - o campo adiciona quem está fora da escala, com a nota de quando ele
     entra (e a da autorização de viagem no dia).
   Sem a lixeira: o dia de mais de 7 dias atrás, quem faz nele o último
   ou o primeiro serviço (a saída e a entrada mudam pelo nome) e quem
   está em outra unidade. Não cria HTML (clona os moldes) nem escreve
   estilo.
   RosterWork.escalasCelulaGuarnicaoCaixa.abrir(botao, contexto, cpf)
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function api() { return RW.escalasPainelEditar.sub; }
  function C() { return RW.escalasPainelCiclo; }
  function CL() { return RW.escalasCelulaLista; }
  function msg() { return RW.mensagens.escala; }
  function diaMes(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
  function textoDo(botao) { var s = botao && botao.querySelector('span'); return s ? (s.innerText || s.textContent).trim() : ''; }
  function achar(lista, chave) { return lista.filter(function (x) { return x.chave === chave; })[0] || null; }

  /* ---------- a lista ---------- */

  /* quem está na guarnição do dia, como a leitura o traz (já com o rascunho): novo, quem entrou nela só no rascunho; fixo,
     quem não sai por aqui. E quem sai dela só no rascunho (antes, a mudança dele), com a pergunta respondida */
  function tirarBase(o, militares) {
    var passou = o.iso < C().limite();
    function marcaDe(m, tipo) { var x = C().marcado(o.uid, o.iso, m.cpf); return x && x.tipo === tipo ? x : null; }
    o.base = militares.filter(function (m) { return marcaDe(m, 'sair') || (m.estado !== 'fora' && (m.serve_hoje || m.folga_hoje)); }).map(function (d) {
      var cpf = d.cpf, mil = api().militarDoDia(cpf), novo = !!marcaDe(d, 'entrar'), antes = marcaDe(d, 'sair');
      return { chave: cpf, cpf: cpf, grad: d.grad, nome: d.nome, novo: novo, antes: antes, sai: null,
        fixo: passou || (!novo && !antes && (!!C().saidaMarcada(cpf) || !!RW.escalasPainelMudarEntrada.primeiro(cpf) || !!(mil && mil.remanejado))) };
    });
    o.base.forEach(function (m) { if (m.antes) perguntar(o, m, m.antes); });
  }

  /* a pergunta Último serviço embaixo de quem sai (atual: a resposta que já está no rascunho), com os serviços dele do dia
     gravado */
  function perguntar(o, m, atual) {
    function vizinhos(dados) { return ((dados || {}).servicos_vizinhos || {})[m.cpf]; }
    var s = m.sai = { falta: !atual, mudanca: atual, pergunta: RW.tpl('tpl-escala-celula-guarnicao-sai') };
    s.pergunta.appendChild(C().ultimoServico(m.cpf, vizinhos(api().gravado()) || vizinhos(api().dados()), function (mudanca) {
      s.falta = false;
      s.mudanca = mudanca;
      CL().mudou(o);
    }, function () { return !!o.a && o.a.lista === o && m.sai === s; }, atual));
  }

  /* a lixeira: quem entrou só no rascunho sai dele; o outro responde o último serviço */
  function tirar(o, chave) {
    var e = achar(o.entram, chave), m = e ? null : achar(o.base, chave);
    if (e) o.entram.splice(o.entram.indexOf(e), 1);
    else if (m && m.novo) m.sai = { mudanca: null };
    else if (m) perguntar(o, m, null);
    CL().mudou(o);
  }

  /* o escolhido no campo: quem saiu na caixa volta; quem está fora da escala entra, com as notas embaixo */
  function entrar(o, item) {
    var m = achar(o.base, item.cpf);
    if (m) m.sai = null;
    else {
      var notas = RW.tpl('tpl-escala-celula-guarnicao-entra');
      RW.escalasPainelAdicionar.notaViagem(notas.querySelector('.escala-celula-guarnicao-viagem'), item.m);
      notas.querySelector('.escala-celula-guarnicao-info .nota-texto').textContent = msg().linha.guarnicaoEntrar(o.letra, RW.data.diaMesExtenso(o.iso));
      o.entram.push({ chave: 'novo|' + item.cpf, cpf: item.cpf, grad: item.grad, nome: item.nome, m: item.m, notas: notas });
    }
    CL().mudou(o);
  }

  function linhas(o) {
    return o.base.filter(function (m) { return !m.sai || m.sai.pergunta; }).map(function (m) {
      return { chave: m.chave, grad: m.grad, nome: m.nome, novo: m.novo, semTirar: m.fixo, sai: !!m.sai, abaixo: m.sai && m.sai.pergunta };
    }).concat(o.entram.map(function (e) {
      return { chave: e.chave, grad: e.grad, nome: e.nome, novo: true, abaixo: e.notas };
    }));
  }

  /* os nomes do campo: quem saiu na caixa e quem está fora da escala (sem quem está de serviço no dia) */
  function nomes(o) {
    var voltam = o.base.filter(function (m) { return m.sai; }).map(function (m) { return { cpf: m.cpf, grad: m.grad, nome: m.nome, info: '' }; });
    return voltam.concat(RW.escalasPainelAdicionarListas.guarnicao(o.lidos).filter(function (it) {
      return it.titulo || (!it.m.serve_hoje && !o.entram.some(function (e) { return e.cpf === it.cpf; }) && !achar(o.base, it.cpf));
    }));
  }

  function passos(o) {
    var saem = o.base.filter(function (m) { return m.sai ? !m.sai.falta : m.antes; }).map(function (m) {
      return { cpf: m.cpf, mudanca: m.sai ? m.sai.mudanca : null };
    });
    var fns = o.entram.map(function (e) { return function () { C().entrar(o.uid, o.iso, e.m, o.letra); }; });
    if (saem.length) fns.push(function () { C().porVarias(o.uid, o.iso, saem); });
    return { fns: fns, travado: pelaMetade(o) };
  }
  function pelaMetade(o) { return o.base.some(function (m) { return m.sai && m.sai.falta; }); }

  /* ---------- a caixa ---------- */

  /* a lista chega antes de a caixa abrir (passando de 0,2 s, as faixas no lugar dela, que ficam o mínimo na tela).
     cpf: o nome do Fora da escala, que já vem escolhido */
  function abrir(botao, c, cpf) {
    var a = c.a, uid = api().unidadeId(), iso = api().iso(), formaEm = null;
    a.acao = 'guarnicao';
    a.botao = botao;
    function vale() { return c.a === a && a.acao === 'guarnicao' && a.botao === botao && !a.lista; }
    var relogio = setTimeout(function () {
      var forma = vale() && RW.tpl('tpl-caixa-flutuante-forma');
      if (!forma) return;
      formaEm = performance.now();
      a.caixa.segunda(botao, forma, textoDo(botao));
    }, RW.etapas ? RW.etapas.atrasoCaixa : 0);
    RW.escalasDados.continuosListar(uid, iso).then(function (d) {
      clearTimeout(relogio);
      var falta = formaEm != null && RW.etapas ? RW.etapas.faltaCaixa(formaEm) : 0;
      setTimeout(function () { if (vale()) montar(botao, c, d && d.ok ? d.militares : null, uid, iso, cpf); }, Math.max(falta, 0));
    });
  }

  function montar(botao, c, militares, uid, iso, cpf) {
    if (!militares || !api().dados()) {
      RW.avisar({ tipo: 'erro', mensagem: RW.falha.frase(msg().falhaCarregar) });
      c.a.acao = null;
      c.a.botao = null;
      c.a.caixa.fecharSegunda();
      return;
    }
    var o = { uid: uid, iso: iso, letra: api().dados().guarnicao || null, entram: [] };
    tirarBase(o, militares);
    o.titulo = msg().listasDoDia.guarnicao(o.letra, diaMes(iso));
    o.leitura = function () { return Promise.resolve(militares); };
    o.nomes = function () { return nomes(o); };
    o.entrar = function (item) { entrar(o, item); };
    o.linhas = function () { return linhas(o); };
    o.tirar = function (chave) { tirar(o, chave); };
    o.passos = function () { return passos(o); };
    o.pelaMetade = function () { return pelaMetade(o); };
    o.abrirFalta = function () {};
    o.postosEmFalta = function () { return []; };
    o.limpar = function (desistir) {
      if (!desistir) o.base.forEach(function (m) { if (m.sai && m.sai.falta) m.sai = null; });
    };
    CL().abrir(botao, c, 'guarnicao', o, cpf);
  }

  RW.escalasCelulaGuarnicaoCaixa = { abrir: abrir };
})();
