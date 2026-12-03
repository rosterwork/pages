/* ============================================================
   ESCALAS — as perguntas do estagiário: o Estágio e o Posto, no
   Adicionar estagiário (a caixa 2 do pelotão na célula,
   escalas-celula-editar-acoes.js, e a sub-tela do painel do dia,
   escalas-painel-adicionar.js) e no Mudar onde fica (a caixa 2 do
   nome na célula e a sub-tela do lápis no painel, aqui), com o mesmo
   código.
   - Estágio: uma bolinha por estágio da unidade no dia (o primeiro
     marcado); com um só, o nome escrito, sem escolha.
   - Posto: O sistema distribui pelo rodízio OU Escolher os postos, e
     só embaixo desta as caixas de marcar dos postos das Funções e
     postos do estágio (o Efetivo, o nome do posto; outra função, a
     função no posto), desmarcadas; pelo menos uma (sem nenhuma, a
     pergunta está pela metade). Uma marcada, ele fica nela; duas ou
     mais, o sistema escolhe entre elas. Com um posto só, o nome
     escrito, sem escolha (o sistema distribui pelo estágio).
   A escolha vai ao rascunho do Dia na chave estagio_onde ({cpf: as
   linhas marcadas}; o rodízio não guarda nada).
   API: RosterWork.escalasEstagioPosto
     estagio(lugar, { estagios, escolhido, aoMudar(id) })
     criar(lugar, { linhas, dados, inicial (null = o rodízio, ou os índices), aoMudar(indices) })
       devolve { el, indices() (null = o rodízio), falta() }
     inicial(cpf, linhas, dados), aplicar(cpf, indices, linhas, dados), abrirMudar({ cpf })
   Não cria HTML (clona os moldes) nem escreve estilo.
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var conta = 0;   // nome único para as bolinhas de cada pergunta

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }
  function mostra(no, sim) { no.classList.toggle('oculto', !sim); }

  /* ---------- os postos do estágio ---------- */

  function noPosto(a, po) { return po.tipo === 'viatura' ? a.viatura_id === po.id : a.instalacao_id === po.id; }

  /* os postos das Funções e postos do estágio (linhas), com o posto da leitura do dia: [{ chave, posto, funcao, texto }] */
  function postos(linhas, dados) {
    var lista = [];
    (linhas || []).forEach(function (l) {
      var po = ed().acharPosto(l.posto, l.posto, dados);
      if (!po || !l.funcao) return;
      lista.push({ chave: po.tipo + ':' + po.id + '|' + l.funcao, posto: po, funcao: l.funcao,
        texto: l.funcao === 'Efetivo' ? po.nome : ed().funcaoNoPosto(l.funcao, po) });
    });
    return lista;
  }

  /* a escolha dele no rascunho: null (o rodízio: nada guardado, ou todos os postos) ou os índices dos postos marcados */
  function inicial(cpf, linhas, dados) {
    var lista = postos(linhas, dados), r = ed().rascunho(), sel = r && r.estagio_onde ? r.estagio_onde[cpf] : null;
    if (!sel || !sel.length) return null;
    var indices = lista.map(function (v, i) {
      return sel.some(function (m) { return m.posto === v.posto.id && m.funcao === v.funcao; }) ? i : -1;
    }).filter(function (i) { return i >= 0; });
    return indices.length && indices.length < lista.length ? indices : null;
  }

  /* põe no rascunho os postos marcados dele (null ou todos = o rodízio, sem guardar) e tira o fixado dele nos postos do
     estágio */
  function aplicar(cpf, indices, linhas, dados) {
    var r = ed().rascunho(), lista = postos(linhas, dados);
    r.ajustes = r.ajustes.filter(function (a) {
      return !(a.acao === 'colocar' && a.cpf === cpf && lista.some(function (v) { return noPosto(a, v.posto); }));
    });
    r.estagio_onde = r.estagio_onde || {};
    if (!indices || !indices.length || indices.length >= lista.length) delete r.estagio_onde[cpf];
    else r.estagio_onde[cpf] = indices.map(function (i) { return { posto: lista[i].posto.id, funcao: lista[i].funcao }; });
  }

  /* ---------- as perguntas ---------- */

  /* o Estágio: as bolinhas (o escolhido marcado) ou, com um só, o nome escrito */
  function estagio(lugar, cfg) {
    var estagios = cfg.estagios || [], escrito = lugar.querySelector('.escala-estagio-escrito'), lista = lugar.querySelector('.escala-estagio-lista');
    lista.textContent = '';
    mostra(escrito, estagios.length === 1);
    mostra(lista, estagios.length > 1);
    if (estagios.length === 1) { escrito.textContent = estagios[0].nome; return; }
    var nome = 'escala-estagio-' + (++conta);
    estagios.forEach(function (e) {
      var op = RosterWork.tpl('tpl-escala-onde-fica-vaga');
      if (!op) return;
      var r = op.querySelector('input');
      r.name = nome;
      r.checked = String(e.id) === String(cfg.escolhido);
      op.querySelector('.escala-onde-fica-vaga-texto').textContent = e.nome;
      r.addEventListener('change', function () { if (r.checked && cfg.aoMudar) cfg.aoMudar(e.id); });
      lista.appendChild(op);
    });
  }

  /* o Posto, no lugar (molde tpl-escala-estagio-posto): o rodízio ou os postos escolhidos */
  function criar(lugar, cfg) {
    var el = RosterWork.tpl('tpl-escala-estagio-posto');
    if (!el) return null;
    lugar.textContent = '';
    lugar.appendChild(el);
    var q = function (s) { return el.querySelector(s); };
    var lista = postos(cfg.linhas, cfg.dados), indices = cfg.inicial || null, escolher = !!cfg.inicial;
    var escrito = q('.escala-estagio-escrito'), opcoes = q('.escala-estagio-posto-opcoes'), caixas = q('.escala-estagio-posto-lista');
    var api = { el: el, indices: function () { return escolher ? indices || [] : null; },
      falta: function () { return escolher && !(indices && indices.length); } };
    /* um posto só: escrito, sem escolha */
    mostra(escrito, lista.length <= 1);
    mostra(opcoes, lista.length > 1);
    if (lista.length <= 1) { escrito.textContent = lista.length ? lista[0].texto : ''; return api; }
    function mudou() { if (cfg.aoMudar) cfg.aoMudar(api.indices()); }
    /* as caixas dos postos, só embaixo do Escolher os postos */
    function desenharCaixas() {
      mostra(caixas, escolher);
      caixas.textContent = '';
      if (!escolher) return;
      RosterWork.escalasPainelQuem.marcar(caixas, lista.map(function (v, i) {
        return { texto: v.texto, marcado: !!indices && indices.indexOf(i) >= 0 };
      }), function (marcados) { indices = marcados; mudou(); });
    }
    var nome = 'escala-estagio-posto-' + (++conta);
    [].forEach.call(opcoes.querySelectorAll('input[type="radio"]'), function (r) {
      r.name = nome;
      r.checked = r.value === (escolher ? 'escolher' : 'rodizio');
      r.addEventListener('change', function () {
        if (!r.checked) return;
        escolher = r.value === 'escolher';
        indices = null;
        desenharCaixas();
        mudou();
      });
    });
    desenharCaixas();
    return api;
  }

  /* ---------- o Mudar onde fica do lápis do estagiário no painel do dia ---------- */

  /* a sub-tela: o Posto, com a escolha dele no dia; ao vivo no rascunho (sem nenhum posto marcado, o Salvar desliga) */
  function abrirMudar(opcoes) {
    var api = ed(), cpf = opcoes && opcoes.cpf, dados = api.dados();
    var linhas = dados && dados.estagios && dados.estagios[cpf], mil = linhas ? api.militarDoDia(cpf) : null;
    if (!mil) return;
    api.abrir(function (corpo) {
      var tela = RosterWork.tpl('tpl-escala-onde-estagio');
      if (!tela) return;
      var p = String(api.iso() || '').split('-');
      tela.querySelector('.escala-onde-estagio-quem').textContent = L().noDia(nomeDe(mil), p.length === 3 ? p[2] + '/' + p[1] : '');
      var posto = criar(tela.querySelector('.escala-onde-estagio-posto'), { linhas: linhas, dados: dados, inicial: inicial(cpf, linhas, dados),
        aoMudar: function (indices) {
          var falta = posto.falta();
          api.aoVivo(falta ? null : function () { aplicar(cpf, indices, linhas, dados); }, falta);
        } });
      corpo.appendChild(tela);
    });
  }

  window.RosterWork.escalasEstagioPosto = {
    estagio: estagio, criar: criar, inicial: inicial, aplicar: aplicar, postos: postos, abrirMudar: abrirMudar
  };
})();
