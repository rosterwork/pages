/* ============================================================
   ESCALAS — o cartão da linha do Dia (o menu do lápis; só admin)
   Pelo item do menu da linha (também o pedido por código, que abre o
   menu e o item: escalas-painel-linha-menu.js › aoLadoPorCodigo), ele
   abre ao lado do menu, na caixa 2 da célula da grade
   (escalas-painel-ao-lado.js: o clique fora guarda, o X e o Esc da
   caixa desistem; um aberto por vez), com as perguntas sem caixa,
   separadas pelo traço do menu (REGRAS §4 › Ações e perguntas), pelo
   item do menu da linha (escalas-painel-linha-menu.js). O Editar os
   militares (o menu do nome do posto e o clique no nome da função,
   escalas-painel-posto-militares.js) usa o mesmo cartão embaixo do
   nome de quem entra, já escolhido, e de quem muda o horário (criar):
   - quem (Pôr um militar aqui, na vaga sem ninguém): o Quem cobre
     (escalas-painel-linha-cobrir.js): a Unidade e o Militar, sem
     título, o Horário sempre à vista (dentro das horas que valem para
     quem cobre) e as perguntas de quem não está de serviço neste dia;
     quem já está segue como sempre. No lugar do Estagiário, o do
     estagiário (escalas-painel-linha-estagiario.js), com a mesma
     API: só os estagiários dos estágios da viatura, e o de serviço
     neste dia sem o Horário e sem o aviso do mínimo;
   - horario (Mudar o horário nesta função, o do estagiário): só o
     horário dele nesta função.
   As funções do militar mudam pelo Mudar o horário e onde fica, ao lado
   do menu da linha (escalas-painel-funcoes.js), não aqui.
   E o efeito em quem está em volta. A escolha entra no rascunho ao
   vivo (escalas-painel-editar.js › aoVivo) e as telas mostram como
   fica; ao fechar, a mudança vira um passo do desfazer e a lista
   mostra o dia como vai ficar. Quem entra e já tem outra função no
   horário responde Onde ele já está: uma caixa de marcar por lugar,
   todas marcadas de começo (ele continua lá); a desmarcada, com o
   selo Sai, é de onde ele sai (o lugar fica vazio), com o aviso do
   posto que fica abaixo do mínimo sem ele. O que cada mudança faz no
   rascunho fica em escalas-painel-linha-aplicar.js.
   API: RosterWork.escalasPainelLinha
     abrir(cfg), fechar(modo), aberta()
     criar(cfg, op) -> o cartão, sem a caixa: { el, montar(), desenhar()
       (de novo, sem avisar), falta() (a pergunta que falta, ou null),
       resposta() -> { fn (o que vai ao rascunho; null, nada), travado
       (falta responder) }, periodos() (o Horário de agora) }.
       op = { aoMudar() (a resposta mudou), sair() (de folga, entra pela
       Extrajornada), escolhido ({ item, lista }: quem entra já vem
       escolhido, sem os campos; lista = a do banco como a tela mostra),
       naTela() (o cartão já escolhido ainda vale), deixou(funcao) (o
       lugar dele que já não conta no Onde ele já está) }
     marcarFalta(a, pergunta), limparFalta(a): a = { marcadas, nota }
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var aberto = null;   // { el, marcadas, nota, aoLado }: o cartão aberto ao lado
  var conta = 0;       // nome único para o campo de cada cartão

  /* Chefe de Socorro e Oficial de Área: a função especial vai junto com quem a tem */
  var PAPEL = /^(chefe de socorro|oficial de área)$/i;

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function A() { return RosterWork.escalasPainelLinhaAplicar; }
  function msg() { return RosterWork.mensagens.escala; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  /* o nome da função como a Escala mostra (com a pessoa, cpf, o estagiário no Efetivo é "Estagiário") */
  function nomeDaFuncao(posto, nome, cpf) {
    return posto ? RosterWork.escalasPainel.pecas.rotuloDaFuncao(posto, nome, cpf) : (nome || '');
  }
  function mostra(no, sim) { no.classList.toggle('oculto', !sim); }

  /* fecha o cartão. modo: sem modo, a mudança fica (um passo do desfazer) e a lista mostra o dia como vai ficar;
     'guardar', fica sem redesenhar (quem chama redesenha); 'largar', some sem guardar (depois de salvar ou descartar);
     'desistir' (o X e o Esc da caixa), sai o que ele fez. Ele fecha pelo menu ao lado (escalas-painel-ao-lado.js), que
     chama terminar */
  function fechar(modo) {
    var AL = RosterWork.escalasPainelAoLado;
    if (aberto && AL && AL.abertoEm(aberto.aoLado)) { AL.fechar(modo); return; }
    terminar(modo);
  }
  function terminar(modo) {
    if (!aberto) return;
    var a = aberto, api = ed();
    aberto = null;
    if (a.el.parentNode) a.el.remove();
    if (modo === 'largar') { api.largarVivo(); return; }
    /* desistir: o rascunho volta a como estava quando ele abriu; a lista ainda mostra esse dia, e não se refaz */
    if (modo === 'desistir') { api.aoVivo(null, false); api.terminarVivo(); return; }
    if (api.terminarVivo() && modo !== 'guardar') api.redesenhar();
  }

  /* o cartão ao lado do item do menu da linha (cfg.item): na caixa 2 da célula da grade (geral-caixa-flutuante.js › solta),
     pelo menu ao lado (escalas-painel-ao-lado.js): o clique fora guarda (com a resposta pela metade, espera e marca a
     pergunta que falta), o X e o Esc desistem */
  function abrir(cfg) {
    var AL = RosterWork.escalasPainelAoLado;
    if (!cfg.item || !AL) return;
    /* o aberto no mesmo menu da linha fecha guardando, e o menu fica (escalas-painel-ao-lado.js › trocar) */
    AL.trocar();
    fechar();
    if (cfg.linha && !cfg.linha.isConnected) return;
    var api = ed(), meu = null;
    var cartao = criar(cfg, {
      /* a escolha de agora vai ao rascunho; a marca da pergunta que faltava sai (o clique fora confere de novo) */
      aoMudar: function () {
        if (!meu || aberto !== meu) return;
        limparFalta(meu);
        var r = cartao.resposta();
        api.aoVivo(r.fn, r.travado);
      },
      /* de folga, entra pela Extrajornada (pediu o dia): o que este cartão já tinha posto sai, ele fecha e o Adicionar
         extrajornada do Editar abre ao lado do menu */
      sair: function () {
        if (meu && aberto === meu) api.aoVivo(null, false);
        fechar();
        api.adicionarExtra();
      }
    });
    var caixa = cartao && RosterWork.caixaFlutuante.solta(cartao.el);
    if (!caixa) return;
    meu = { el: cartao.el, marcadas: [], nota: null, aoLado: cfg.item };
    AL.abrir(cfg.item, caixa, {
      vivoProprio: true,
      alinhar: caixa.querySelector('.caixa-flutuante-corpo'),
      montar: function () { aberto = meu; api.comecarVivo(); cartao.montar(); },
      aoFechar: function (modo) { if (aberto === meu) terminar(modo); },
      podeFechar: function (alvo) {
        if (aberto !== meu || (alvo && alvo.closest && alvo.closest('.escala-painel-cancelar'))) return true;
        var f = cartao.falta();
        if (f) marcarFalta(meu, f);
        return !f;
      }
    });
  }

  /* cfg = { linha (a do painel), modo: 'quem' | 'horario', tipo: 'funcao' | 'vaga' | 'sem', posto, funcao, rotulo, militar,
     periodos, aberta (o lugar do Editar os militares ou o aberto da viatura nova: quem entra fica a mais, ninguém sai),
     estagiario (o lugar é o do Estagiário), item (o do menu: o cartão abre ao lado dele) }; op = a do alto */
  function criar(cfg, op) {
    var api = ed(), H = api.horas, modo = cfg.modo || 'quem';
    var el = RosterWork.tpl('tpl-escala-linha');
    if (!el) return null;
    var eu = cfg.militar;   // o militar da linha (na vaga, ninguém)
    var unidadeNome = ((api.dados().picker || []).filter(function (u) { return u.editando; })[0] || {}).unidade_nome || '';
    /* alvo = a função que recebe, a desta linha: { cfg, m (quem está nela), original (os horários) } */
    var alvo = { cfg: cfg, m: eu, original: (cfg.periodos || []).map(copiar) };
    /* item = quem fica (o da linha ou outro do dia); c = quem entra, da lista do banco com as funções como o painel mostra
       (escalasPainelQuem.comoNaTela); ficam = as chaves dos lugares
       do Onde ele já está onde ele continua (as caixas marcadas; null = ainda sem as caixas) */
    var est = { item: eu ? { cpf: eu.cpf, grad: eu.grad, nome: eu.nome } : null, c: null,
      periodos: (cfg.periodos || []).map(copiar), ficam: null };
    var cobrir = null;   // o Quem cobre da vaga sem ninguém
    var estagiario = !!cfg.estagiario && cfg.tipo === 'vaga';   // o lugar do Estagiário
    var q = function (s) { return el.querySelector(s); };

    /* quem entra já escolhido: sem os campos */
    mostra(q('.escala-linha-militar'), modo === 'quem' && !op.escolhido);
    if (op.escolhido) {
      mostra(q('.escala-linha-militar-titulo'), false);
      mostra(q('.campo-unidade-militar'), false);
    }

    /* as caixas de marcar do Onde ele já está (desenharDeixa): voltam todas marcadas quando muda quem entra. deixaFeita =
       os lugares das caixas à vista (só são refeitas quando eles mudam) */
    var deixaFeita = '';
    function limparDeixa() {
      est.ficam = null;
      deixaFeita = '';
      limparAcumula();
    }
    /* as bolinhas do Acúmulo ('acumula' | 'vazio'); voltam sem resposta com quem entra */
    var radiosAcumula = q('.escala-linha-acumula').querySelectorAll('input[type="radio"]'), nomeAcumula = 'escala-linha-acumula-' + (++conta);
    [].forEach.call(radiosAcumula, function (r) {
      r.name = nomeAcumula;
      r.addEventListener('change', function () { if (r.checked) { est.acumula = r.value; atualizar(); } });
    });
    function limparAcumula() {
      est.acumula = null;
      [].forEach.call(radiosAcumula, function (r) { r.checked = false; });
    }

    /* ---------- quem: na vaga sem ninguém, o Quem cobre (quem já está de serviço neste dia volta para cá, pelo escolher) ---------- */

    function montarQuem() {
      if (cfg.tipo !== 'vaga' || eu) return;
      var quem = estagiario ? RosterWork.escalasPainelLinhaEstagiario : RosterWork.escalasPainelLinhaCobrir;
      cobrir = quem.criar({ q: q, cfg: cfg, original: alvo.original, unidadeNome: unidadeNome,
        periodos: function () { return est.periodos; }, aoDoDia: escolher, aoQuem: horarioDeQuemCobre, aoMudar: atualizar,
        sair: op.sair, escolhido: op.escolhido || null, naTela: op.naTela || null });
    }

    /* quem entra (já de serviço neste dia): o horário fica nas horas de serviço dele dentro do horário desta linha */
    function escolher(item) {
      est.item = item;
      est.c = item.c || null;
      limparDeixa();
      if (est.c) {
        var mil = api.militarDoDia(est.c.cpf), xs = [];
        ((mil && mil.janelas) || []).forEach(function (j) {
          alvo.original.forEach(function (p) { var x = H.cruza(H.faixa(p), H.faixa(j)); if (x) xs.push(x); });
        });
        est.periodos = xs.length ? H.uniao(xs).map(H.periodo) : alvo.original.map(copiar);
      } else est.periodos = alvo.original.map(copiar);
      montarHora();
      atualizar();
    }

    /* na vaga sem ninguém, quem ainda não está de serviço neste dia (ou ninguém escolhido): responde o Quem cobre */
    function peloCobrir() { return !!cobrir && cobrir.jeito() !== 'dia'; }

    /* mudou quem cobre (de folga, de outra unidade ou ninguém): o Horário volta às horas que valem para ele (de folga, as
       livres dele: cobrir.inicio) */
    function horarioDeQuemCobre() {
      est.periodos = (cobrir.inicio ? cobrir.inicio() : cobrir.janelas()).map(copiar);
      montarHora();
      atualizar();
    }

    /* ---------- o horário nesta função ---------- */

    /* as horas que dá para escolher: quem cobre a vaga sem estar de serviço no dia (ou ninguém escolhido), as que valem
       para ele (cobrir.janelas); os outros, as do serviço dele no dia, aqui e nas outras unidades (c.trabalha, da lista do
       Pôr um militar aqui: ele pode acumular); sem serviço, o dia todo */
    function opcoesDaHora() {
      if (peloCobrir()) return H.opcoesHoras(cobrir.janelas());
      var cpf = est.c ? est.c.cpf : eu ? eu.cpf : null, mil = cpf ? api.militarDoDia(cpf) : null;
      var horas = ((mil && mil.janelas) || []).concat((est.c && est.c.trabalha) || []);
      return H.opcoesHoras(horas.length ? H.uniao(horas.map(H.faixa)).map(H.periodo) : null);
    }
    /* as horas ainda fora do Horário onde cabe mais um horário (o Adicionar horário) */
    function horasLivres() {
      var base = peloCobrir() ? cobrir.janelas().map(H.faixa) : [[0, 1440]];
      return H.menos(base, H.uniao(est.periodos.map(H.faixa)));
    }

    function montarHora() {
      var lugar = q('.escala-linha-periodos');
      lugar.textContent = '';
      var opc = opcoesDaHora();
      var diaTodo = minutos(H.uniao(est.periodos.map(H.faixa))) >= 1440, livres = horasLivres().length > 0;
      var errado = sobrepostos() || foraDasHoras() || folgaEmDuas();
      est.periodos.forEach(function (per, i) {
        var linha = RosterWork.horario.linha({
          hi: per.hi, hf: per.hf, opcoes: opc, erro: errado,
          aoInicio: function (h) { per.hi = h; montarHora(); atualizar(); },
          aoFim: function (h) { per.hf = h; montarHora(); atualizar(); },
          aoRemover: est.periodos.length > 1 ? function () { est.periodos.splice(i, 1); montarHora(); atualizar(); } : null,
          aoAdicionar: i === 0 && !diaTodo && livres ? adicionarPeriodo : null,
          adicionarDesligado: i === 0 && diaTodo ? L().diaTodoDica : null
        });
        if (linha) lugar.appendChild(linha);
      });
    }
    function adicionarPeriodo() {
      var livres = horasLivres();
      if (!livres.length) return;
      var fimUltimo = H.faixa(est.periodos[est.periodos.length - 1])[1];
      var g = livres.filter(function (x) { return x[0] >= fimUltimo; })[0] || livres[0];
      est.periodos.push(H.periodo([g[0], Math.min(g[0] + 60, g[1])]));
      montarHora();
      atualizar();
    }

    /* ---------- desenho ---------- */

    function mudouQuem() { return !!alvo && !!est.item && (!alvo.m || est.item.cpf !== alvo.m.cpf); }
    function mudouHora() { return !!alvo && JSON.stringify(est.periodos) !== JSON.stringify(alvo.original); }
    /* os minutos de uma lista de faixas */
    function minutos(fs) { return fs.reduce(function (s, f) { return s + f[1] - f[0]; }, 0); }
    /* os horários escolhidos se cruzam entre si */
    function sobrepostos() {
      var js = est.periodos.map(H.faixa);
      return minutos(H.uniao(js)) !== minutos(js);
    }
    /* na vaga sem ninguém, o Horário de quem cobre (sem estar de serviço no dia) sai das horas que valem para ele */
    function foraDasHoras() {
      if (!peloCobrir()) return false;
      var meu = H.uniao(est.periodos.map(H.faixa)), dentro = [];
      cobrir.janelas().map(H.faixa).forEach(function (j) {
        meu.forEach(function (f) { var x = H.cruza(f, j); if (x) dentro.push(x); });
      });
      return minutos(H.uniao(dentro)) !== minutos(meu);
    }
    /* na vaga sem ninguém, o Horário de quem está de folga no meio da folga lançada dele (ela ficaria em duas partes) */
    function folgaEmDuas() { return peloCobrir() && !!cobrir.horarioErrado && cobrir.horarioErrado(); }

    /* uma nota do cartão; alerta = o efeito que pede atenção (o dia abaixo do mínimo); erro = o que não pode entrar (o
       Horário no meio da folga lançada) */
    function nota(caixa, texto, alerta, erro) {
      caixa.classList.toggle('oculto', !texto);
      caixa.classList.toggle('nota--alerta', !!texto && !!alerta && !erro);
      caixa.classList.toggle('nota--erro', !!texto && !!erro);
      if (texto) caixa.querySelector('.nota-texto').textContent = texto;
    }

    function atualizar() {
      /* as listas abertas dos campos fecham (ao lado, o menu da linha, que tem o cartão dentro, fica) */
      if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns(el);
      desenhar();
      op.aoMudar();
    }
    function desenhar() {
      if (cobrir) cobrir.desenhar();
      /* já escolhido: do lugar dos campos, só a frase da leitura do dia da outra unidade */
      if (op.escolhido) mostra(q('.escala-linha-militar'), !q('.escala-linha-cobre-carregando').classList.contains('oculto'));
      desenharDeixa();
      desenharEfeito();
    }
    /* quem entra, sem os lugares que ele já deixou (op.deixou) */
    function quemEntra() {
      if (!op.deixou) return est.c;
      return Object.assign({}, est.c, { funcoes: (est.c.funcoes || []).filter(function (f) { return !op.deixou(f); }) });
    }

    /* Onde ele já está: os lugares que quem entra já tem no horário (fora a função especial, que vai junto com ele, e a
       própria função que ele recebe), quando outro militar entra na função; sem nenhum, a pergunta não vale.
       [{ chave, texto, posto, funcao, periodos }] (escalasPainelQuem.lugaresItens) */
    function lugaresDeQuemEntra() {
      if (peloCobrir() || !mudouQuem() || !est.c) return [];
      var Q = RosterWork.escalasPainelQuem, fa = alvo.cfg;
      var deixa = (quemEntra().funcoes || []).filter(function (f) { return !PAPEL.test(f.funcao); });
      var esta = fa.posto ? Q.chaveLugar(fa.posto.tipo, fa.posto.id, fa.funcao) : '';
      return Q.lugaresItens(deixa, est.c.cpf).filter(function (i) { return i.chave !== esta; });
    }
    /* uma caixa de marcar por lugar, marcadas de começo (ele continua lá); a desmarcada é de onde ele sai */
    function desenharDeixa() {
      var itens = lugaresDeQuemEntra();
      mostra(q('.escala-linha-deixa'), itens.length > 0);
      if (itens.length) {
        var chaves = itens.map(function (i) { return i.chave; });
        if (deixaFeita !== chaves.join('\n')) {
          deixaFeita = chaves.join('\n');
          est.ficam = chaves.slice();
          RosterWork.escalasPainelQuem.marcar(q('.escala-linha-deixa-lista'), itens.map(function (i) { return { texto: i.texto, marcado: true }; }),
            function (marcados) {
              est.ficam = marcados.map(function (n) { return chaves[n]; });
              atualizar();
            });
        }
        q('.escala-linha-deixa-texto').textContent = L().deixaPergunta(nomeDe(est.c), itens.length);
      }
      desenharMinimo(estagiario ? [] : itens);   // o estagiário não conta para o mínimo
      desenharAcumula();
    }
    /* os lugares que ele deixa (desmarcados) */
    function lugaresQueDeixa(itens) {
      return itens.filter(function (i) { return (est.ficam || []).indexOf(i.chave) < 0; });
    }
    /* o aviso do mínimo: cada posto que ele deixa de todo (nem outro lugar marcado nem a função especial lá) e fica abaixo
       do mínimo sem ele, nas horas em que ele estava lá dentro do horário desta função */
    function desenharMinimo(itens) {
      var avisos = [], p = RosterWork.escalasPainel.pecas, Q = RosterWork.escalasPainelQuem, fica = {}, feitos = {};
      var sai = lugaresQueDeixa(itens);
      if (sai.length) {
        itens.forEach(function (i) { if (i.posto && sai.indexOf(i) < 0) fica[Q.chaveLugar(i.posto.tipo, i.posto.id, '')] = true; });
        (est.c.funcoes || []).forEach(function (f) {
          var po = PAPEL.test(f.funcao) ? api.acharPosto(f.viatura_id, f.instalacao_id) : null;
          if (po) fica[Q.chaveLugar(po.tipo, po.id, '')] = true;
        });
      }
      sai.forEach(function (i) {
        var k = i.posto ? Q.chaveLugar(i.posto.tipo, i.posto.id, '') : '';
        if (!k || fica[k] || feitos[k]) return;
        feitos[k] = true;
        var horas = [];
        itens.filter(function (x) { return x.posto && Q.chaveLugar(x.posto.tipo, x.posto.id, '') === k; }).forEach(function (x) {
          x.periodos.forEach(function (per) {
            est.periodos.forEach(function (w) { var c = H.cruza(H.faixa(per), H.faixa(w)); if (c) horas.push(c); });
          });
        });
        var falta = A().abaixoDoMinimo(i.posto, H.uniao(horas), est.c.cpf);
        if (falta) avisos.push(L().deixaAbaixoMinimo(i.posto.nome, p.postoFeminino(i.posto), falta.pessoas, falta.minimo));
      });
      var acumula = quemAcumula();
      if (acumula) avisos.push(acumula);
      nota(q('.escala-linha-minimo'), avisos.join(' '), true);
    }
    /* o aviso amarelo de quem entra e trabalha em outra unidade nas horas do Horário (o de serviço neste dia e o de folga
       do Pôr um militar aqui); '' quando ele não acumula */
    function quemAcumula() {
      var c = peloCobrir() ? (cobrir.jeito() === 'folga' ? cobrir.candidato() : null) : mudouQuem() ? est.c : null;
      return c ? RosterWork.escalasPainelQuem.acumulando(c, est.periodos, api.unidadeId(), unidadeNome) : '';
    }

    /* Acúmulo: as funções que o modelo acumula (acumulo) e que quem sai da cadeira faz pelo sistema no horário vão com a
       cadeira para quem entra; a pergunta é se ele acumula ou se a função fica vazia de propósito. [{ posto, funcao,
       periodos }] */
    function acumuladasDaCadeira() {
      if (peloCobrir() || !mudouQuem() || !alvo || !alvo.m || !est.c) return [];
      return A().acumuladas([alvo.m.cpf], est.periodos, { posto: alvo.cfg.posto, funcao: alvo.cfg.funcao });
    }
    function desenharAcumula() {
      var acs = acumuladasDaCadeira();
      mostra(q('.escala-linha-acumula'), acs.length > 0);
      if (!acs.length) return;
      var t = A().textosAcumulo(acs);
      q('.escala-linha-acumula-texto').textContent = t.pergunta;
      q('.escala-linha-acumula-sim').textContent = t.sim;
      q('.escala-linha-acumula-nao').textContent = t.nao;
    }

    /* o efeito, em frases (o que mais acontece, a lista mostra quando a mudança entra). O Chefe de Socorro (ou o Oficial
       de Área) que entra leva a função especial junto, e o sistema refaz o dia em volta dele */
    function desenharEfeito() {
      var partes = [], c = est.c, m = alvo && alvo.m, fa = alvo && alvo.cfg;
      /* o Quem cobre: a nota da resposta dele e quem vira o Chefe de Socorro, só com a resposta completa */
      if (peloCobrir()) {
        var ef = cobrir.efeito(), cc = cobrir.candidato(), completa = !!cobrir.jeito() && cobrir.pronto();
        nota(q('.escala-linha-efeito'), ef ? ef.texto : '', ef && ef.alerta, ef && ef.erro);
        nota(q('.escala-linha-assume'), completa && cc && cc.assume ? (cc.assume === 'chefe_socorro' ? msg().assumeChefe : msg().assumeOficial)(nomeDe(cc), '') : '');
        return;
      }
      var papel = ((c && c.funcoes) || []).filter(function (f) { return PAPEL.test(f.funcao); })[0];
      if (papel) partes.push(L().papelJunto(nomeDe(c), papel.funcao));
      if (!mudouQuem() && m && mudouHora()) {
        var sai = H.menos(alvo.original.map(H.faixa), H.uniao(est.periodos.map(H.faixa)));
        if (sai.length) partes.push(L().ficaVazioDas(nomeDaFuncao(fa.posto, fa.funcao, m.cpf), H.textoPeriodos(sai.map(H.periodo))));
        var ocup = A().ocupantes(fa.posto, fa.funcao, est.periodos, m.cpf).map(function (o) {
          var pr = H.periodo(o.x);
          return msg().avisoSemFuncao(nomeDe(o.m), H.curta(pr.hi), H.curta(pr.hf));
        });
        if (ocup.length) partes.push(msg().avisoEfeito(ocup));
      }
      nota(q('.escala-linha-efeito'), partes.join(' '));
      nota(q('.escala-linha-assume'), c && c.assume ? (c.assume === 'chefe_socorro' ? msg().assumeChefe : msg().assumeOficial)(nomeDe(c), '') : '');
    }

    /* ---------- a resposta ---------- */

    /* o que falta para a mudança entrar: a caixa da pergunta que falta (o Quem cobre pela metade, horários que se cruzam
       ou o Acúmulo sem resposta), ou null (pronta, ou nada escolhido). Com ela, nada muda, o Salvar espera e o clique fora
       também */
    function falta() {
      if (peloCobrir()) {
        if (!cobrir.jeito()) return null;
        if (sobrepostos() || foraDasHoras() || folgaEmDuas()) return q('.escala-linha-horario');
        return cobrir.pronto() ? null : (semResposta() || q('.escala-linha-dia-folga'));
      }
      if (!alvo || !est.item) return null;
      if (sobrepostos()) return q('.escala-linha-horario');
      /* o Onde ele já está sempre tem resposta (as caixas começam marcadas) */
      if (mudouQuem() && est.c && acumuladasDaCadeira().length && !est.acumula) return q('.escala-linha-acumula');
      return null;
    }
    /* a primeira caixa à vista com as bolinhas sem resposta (as perguntas do Quem cobre) */
    function semResposta() {
      return [].filter.call(el.querySelectorAll('.grupo-caixa.subtela-pergunta'), function (cx) {
        var rs = cx.querySelectorAll('input[type="radio"]');
        return !cx.classList.contains('oculto') && rs.length && ![].some.call(rs, function (r) { return r.checked; });
      })[0] || null;
    }

    /* a escolha de agora, para o rascunho (quem entra fica na vaga; o horário muda só o dele): { fn, travado }; horários que
       se cruzam não entram, e o Salvar espera */
    function resposta() {
      var periodos = est.periodos.map(copiar);
      function pronta(fn) { return { fn: fn, travado: false }; }
      if (falta()) return { fn: null, travado: true };
      /* o Quem cobre: ninguém escolhido não muda nada */
      if (peloCobrir()) return pronta(cobrir.jeito() ? function () { cobrir.aplicar(); } : null);
      if (!alvo || !est.item) return pronta(null);
      if (mudouQuem() && est.c) {
        var c = quemEntra(), fa = alvo.cfg;
        var itens = lugaresDeQuemEntra(), acs = acumuladasDaCadeira();
        /* ficam = as chaves dos lugares onde ele continua (sem a pergunta, nenhum: como hoje, sai das outras) */
        var ficam = itens.length ? (est.ficam || []).slice() : [], vazia = acs.length > 0 && est.acumula === 'vazio';
        /* o estagiário de serviço: esta viatura no posto dele, com os lugares marcados */
        if (estagiario) return pronta(function () { RosterWork.escalasPainelLinhaEstagiario.colocar(fa, c, ficam); });
        return pronta(function () {
          A().trocar(fa, c, periodos, ficam);
          if (vazia) A().deixarVazia(acs);
        });
      }
      return pronta(mudouHora() ? function () { A().mudarHorario(alvo.cfg, periodos); } : null);
    }

    function montar() {
      if (modo === 'quem') montarQuem();
      if (cobrir && op.escolhido) { cobrir.escolher(op.escolhido.item); return; }
      montarHora();
      atualizar();
    }

    return { el: el, montar: montar, desenhar: desenhar, falta: falta, resposta: resposta,
      periodos: function () { return est.periodos.map(copiar); } };
  }

  /* ---------- o clique fora com a resposta pela metade (podeFechar, acima) ---------- */

  /* a pergunta que falta: o título dela em vermelho e, se ela não tem frase própria (a nota vermelha), a frase de
     responder ou fechar embaixo */
  function marcarFalta(a, caixa) {
    limparFalta(a);
    if (!caixa) return;
    caixa.classList.add('grupo-caixa--erro');
    a.marcadas.push(caixa);
    if (caixa.querySelector('.nota--erro:not(.oculto)')) return;
    var nota = RosterWork.tpl('tpl-escala-nota');
    if (!nota) return;
    nota.classList.add('nota--erro');
    nota.querySelector('.nota-texto').textContent = RosterWork.mensagens.escala.responderOuDesistir;
    caixa.appendChild(nota);
    a.nota = nota;
  }
  function limparFalta(a) {
    if (!a) return;
    a.marcadas.forEach(function (cx) { cx.classList.remove('grupo-caixa--erro'); });
    a.marcadas = [];
    if (a.nota) { a.nota.remove(); a.nota = null; }
  }

  window.RosterWork.escalasPainelLinha = { abrir: abrir, fechar: fechar, aberta: function () { return !!aberto; }, criar: criar,
    marcarFalta: marcarFalta, limparFalta: limparFalta };
})();
