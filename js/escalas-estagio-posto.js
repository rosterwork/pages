/* ============================================================
   ESCALAS — as perguntas do estagiário: o Estágio e o Posto, no
   Adicionar estagiário do painel do dia (escalas-painel-adicionar.js),
   e o Posto no Mudar onde fica (a caixa 2 do nome na célula e, no
   painel, o menu ao lado do menu da linha, aqui), com o mesmo código.
   A lista dos estagiários do menu do dia usa as funções daqui (postos,
   naoDirige e aplicarFuncoes) no Horário e onde fica de quem entra
   (escalas-estagio-onde-fica.js).
   - Estágio: uma bolinha por estágio da unidade no dia (o primeiro
     marcado); com um só, o nome escrito, sem escolha.
   - Posto: O sistema distribui pelo rodízio OU Escolher os postos, e
     só embaixo desta as caixas de marcar das linhas dadas (no
     Adicionar estagiário e na lista dos estagiários, todas as funções
     dos postos do dia, as do Editar onde fica: funcoesDoDia; na
     instalação, só o nome da função; na viatura, o prefixo e a função,
     "ABTR-11382 · Condutor"; o Condutor da
     viatura que a CNH dele não dirige, desligado, com a dica),
     desmarcadas; pelo menos uma (sem nenhuma, a pergunta está pela
     metade). Uma marcada, ele fica nela, junto (a mais); duas ou mais,
     ele fica em todas ao mesmo tempo. Com um posto só, o nome escrito,
     sem escolha (o sistema distribui pelo estágio).
   A escolha vai ao rascunho do Dia na chave estagio_onde ({cpf: as
   linhas marcadas}; o rodízio não guarda nada).
   As funções do estagiário no dia, as do Editar onde fica
   (escalas-painel-funcoes.js) e do menu da linha (Voltar ao automático
   e Remover desta função), também vão ao estagio_onde: [{ posto,
   funcao, vaga (o cadeado fechado: ele fica com a vaga), hi, hf (sem
   eles, o serviço todo) }]; a lista vazia o deixa sem função.
   API: RosterWork.escalasEstagioPosto
     estagio(lugar, { estagios, escolhido, aoMudar(id) })
     criar(lugar, { linhas, dados, dirige (as viaturas que ele dirige), inicial (null = o rodízio, ou os índices),
       aoMudar(indices) })
       devolve { el, indices() (null = o rodízio), falta() }
     inicial(cpf, linhas, dados), aplicar(cpf, indices, linhas, dados), funcoesDoDia(dados), abrirMudar(cpf, item)
     noLugar(cpf, posto, funcao), comVaga(cpf, posto, funcao), naoDirige(dirige, posto, funcao),
     aplicarFuncoes(cpf, funcoes, dia), escolhido(cpf), voltarAoAutomatico(cpf), removerFuncao(cpf, posto, funcao, periodos)
   Não cria HTML (clona os moldes) nem escreve estilo.
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var conta = 0;   // nome único para as bolinhas de cada pergunta

  function ed() { return RosterWork.escalasPainelEditar.sub; }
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
        texto: po.tipo === 'instalacao' ? l.funcao : RosterWork.mensagens.escala.lugarNaLista(po.nome, l.funcao) });
    });
    return lista;
  }

  /* a escolha dele no rascunho: null (o rodízio: nada guardado) ou os índices dos postos marcados */
  function inicial(cpf, linhas, dados) {
    var lista = postos(linhas, dados), r = ed().rascunho(), sel = r && r.estagio_onde ? r.estagio_onde[cpf] : null;
    if (!sel || !sel.length) return null;
    var indices = lista.map(function (v, i) {
      return sel.some(function (m) { return m.posto === v.posto.id && m.funcao === v.funcao; }) ? i : -1;
    }).filter(function (i) { return i >= 0; });
    return indices.length ? indices : null;
  }

  /* põe no rascunho os postos marcados dele (null = o rodízio, sem guardar; todos marcados = em todos) e tira o fixado
     dele nos postos do estágio */
  function aplicar(cpf, indices, linhas, dados) {
    var r = ed().rascunho(), lista = postos(linhas, dados);
    r.ajustes = r.ajustes.filter(function (a) {
      return !(a.acao === 'colocar' && a.cpf === cpf && lista.some(function (v) { return noPosto(a, v.posto); }));
    });
    r.estagio_onde = r.estagio_onde || {};
    if (!indices || !indices.length) delete r.estagio_onde[cpf];
    else r.estagio_onde[cpf] = indices.map(function (i) { return { posto: lista[i].posto.id, funcao: lista[i].funcao }; });
  }

  /* todas as funções dos postos do dia, no formato das linhas do estágio ([{ posto, funcao }], na ordem do painel): as
     mesmas do Editar onde fica (escalas-painel-funcoes.js › nomesDoPosto), sem o Chefe de Socorro e o Oficial de Área */
  function funcoesDoDia(dados) {
    var r = [], F = RosterWork.escalasPainelFuncoes;
    ((dados || {}).postos || []).forEach(function (po) {
      F.nomesDoPosto(po).forEach(function (nome) { r.push({ posto: po.id, funcao: nome }); });
    });
    return r;
  }

  /* ---------- as funções do estagiário no dia (o Editar onde fica e o menu da linha) ---------- */

  function mesmaFuncao(m, posto, funcao) { return String(m.posto) === String(posto.id) && m.funcao === funcao; }

  /* o Condutor de uma viatura que a CNH dele não dirige (dirige = as viaturas da leitura de quem pode entrar; sem ela,
     nada se desliga) */
  function naoDirige(dirige, posto, funcao) {
    return Array.isArray(dirige) && funcao === 'Condutor' && posto.tipo === 'viatura' && dirige.indexOf(posto.id) < 0;
  }

  /* a linha do estágio dele naquele posto e função é No lugar (ele senta na vaga, como o estágio manda)? */
  function noLugar(cpf, posto, funcao) {
    var linhas = ((ed().dados() || {}).estagios || {})[cpf] || [];
    return linhas.some(function (l) { return mesmaFuncao(l, posto, funcao) && l.modo === 'no_lugar'; });
  }
  /* ele fica com a vaga nesta função (o cadeado fechado do Editar onde fica, no rascunho)? */
  function comVaga(cpf, posto, funcao) {
    var sel = (ed().rascunho().estagio_onde || {})[cpf] || [];
    return sel.some(function (m) { return mesmaFuncao(m, posto, funcao) && !!m.vaga; });
  }

  /* as funções dele no rascunho, as do Editar onde fica: [{ posto, funcao, vaga, periodos }] viram as linhas do
     estagio_onde, uma por horário (sem hi e hf, o serviço todo dele); a lista vazia o deixa sem função. O que o
     administrador fixou dele sai: as funções dele são só estas. dia: o horário dele no dia, de quem está entrando (sem ele,
     o da leitura do dia) */
  function aplicarFuncoes(cpf, funcoes, dia) {
    var api = ed(), H = api.horas, r = api.rascunho(), mil = api.militarDoDia(cpf);
    var servico = JSON.stringify(H.uniao((dia || (mil && mil.janelas) || []).map(H.faixa)));
    var linhas = [];
    funcoes.forEach(function (f) {
      var todo = !f.periodos.length || JSON.stringify(H.uniao(f.periodos.map(H.faixa))) === servico;
      (todo ? [null] : f.periodos).forEach(function (p) {
        var l = { posto: f.posto.id, funcao: f.funcao };
        if (f.vaga) l.vaga = true;
        if (p) { l.hi = p.hi; l.hf = p.hf; }
        linhas.push(l);
      });
    });
    r.ajustes = r.ajustes.filter(function (a) { return a.cpf !== cpf; });
    r.estagio_onde = r.estagio_onde || {};
    r.estagio_onde[cpf] = linhas;
  }

  /* o Voltar ao automático vale quando o administrador escolheu as funções dele (ou o fixou numa) */
  function escolhido(cpf) {
    var r = ed().rascunho();
    return !!(r.estagio_onde && r.estagio_onde[cpf]) || r.ajustes.some(function (a) { return a.acao === 'colocar' && a.cpf === cpf; });
  }
  /* Voltar ao automático: a escolha e o fixado dele saem, e o sistema distribui pelo estágio */
  function voltarAoAutomatico(cpf) {
    var r = ed().rascunho();
    r.ajustes = r.ajustes.filter(function (a) { return a.cpf !== cpf; });
    if (r.estagio_onde) delete r.estagio_onde[cpf];
  }

  /* Remover desta função: as funções dele de agora, sem esta nas horas da linha (sem nenhuma, ele fica sem função) */
  function removerFuncao(cpf, posto, funcao, periodos) {
    var api = ed(), H = api.horas, porChave = {}, funcoes = [];
    api.funcoesDoMilitar(cpf).forEach(function (e) {
      var k = e.posto.tipo + ':' + e.posto.id + '|' + e.funcao;
      if (!porChave[k]) {
        porChave[k] = { posto: e.posto, funcao: e.funcao, vaga: comVaga(cpf, e.posto, e.funcao), faixas: [] };
        funcoes.push(porChave[k]);
      }
      porChave[k].faixas = porChave[k].faixas.concat((e.periodos || []).map(H.faixa));
    });
    var tirar = H.uniao((periodos || []).map(H.faixa));
    funcoes = funcoes.map(function (f) {
      var fs = H.uniao(f.faixas);
      if (f.posto.id === posto.id && f.funcao === funcao) fs = tirar.length ? H.menos(fs, tirar) : [];
      return { posto: f.posto, funcao: f.funcao, vaga: f.vaga, periodos: fs.map(H.periodo) };
    }).filter(function (f) { return f.periodos.length > 0; });
    aplicarFuncoes(cpf, funcoes);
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
    /* as caixas dos postos, só embaixo do Escolher os postos; o Condutor da viatura que a CNH dele não dirige (cfg.dirige,
       da leitura de quem pode entrar), desligado, com a dica */
    function desenharCaixas() {
      mostra(caixas, escolher);
      caixas.textContent = '';
      if (!escolher) return;
      RosterWork.escalasPainelQuem.marcar(caixas, lista.map(function (v, i) {
        var semCnh = naoDirige(cfg.dirige, v.posto, v.funcao);
        return { texto: v.texto, marcado: !!indices && indices.indexOf(i) >= 0, desligado: semCnh,
          dica: semCnh ? RosterWork.mensagens.escala.seletorMotivo.cnh(v.posto.cnh) : null };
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

  /* ---------- o Mudar onde fica do estagiário no painel do dia ---------- */

  /* o menu ao lado do menu da linha (escalas-painel-ao-lado.js, o mesmo do Editar onde fica), com o Posto e a escolha dele
     no dia, na altura do item; ao vivo no rascunho (sem nenhum posto marcado, o Salvar desliga e, ao fechar, nada muda) */
  function abrirMudar(cpf, item) {
    var dados = ed().dados(), linhas = dados && dados.estagios && dados.estagios[cpf];
    var el = linhas ? RosterWork.tpl('tpl-escala-onde-estagio') : null;
    if (!el || !item) return;
    var lugar = el.querySelector('.escala-onde-estagio-posto');
    RosterWork.escalasPainelAoLado.abrir(item, el, {
      alinhar: lugar,
      montar: function () {
        var posto = criar(lugar, { linhas: linhas, dados: dados, inicial: inicial(cpf, linhas, dados),
          aoMudar: function (indices) {
            var falta = posto.falta();
            ed().aoVivo(falta ? null : function () { aplicar(cpf, indices, linhas, dados); }, falta);
          } });
      }
    });
  }

  window.RosterWork.escalasEstagioPosto = {
    estagio: estagio, criar: criar, inicial: inicial, aplicar: aplicar, postos: postos, funcoesDoDia: funcoesDoDia,
    noLugar: noLugar, comVaga: comVaga, naoDirige: naoDirige, aplicarFuncoes: aplicarFuncoes, escolhido: escolhido,
    voltarAoAutomatico: voltarAoAutomatico, removerFuncao: removerFuncao
  };
})();
