/* ============================================================
   ESCALAS — o cartão da linha do Dia (o menu do lápis; só admin)
   Uma moldura no lugar da linha, na coluna dela (a função continua à
   esquerda e a linha não sai da ordem): no topo, a própria linha com o
   X que fecha (um aberto por vez; na vaga sem ninguém, sem o topo e
   com o X no canto de cima); embaixo, as perguntas sem caixa,
   numeradas só quando são duas ou mais (REGRAS §4 ›
   Ações e perguntas), pelo item do menu da linha
   (escalas-painel-linha-menu.js):
   - quem (Pôr outro no lugar dele, Pôr um militar aqui): o militar
     desta função (só quem já está de serviço aqui no dia) e o horário
     nesta função. Na vaga sem ninguém (Pôr um militar aqui), o Quem
     cobre (escalas-painel-linha-cobrir.js): a Unidade e o Militar, sem
     título, o Horário sempre à vista (dentro das horas que valem para
     quem cobre) e as perguntas de quem não está de serviço neste dia;
     quem já está segue como sempre;
   - horario (Mudar o horário nesta função): só o horário dele nesta
     função;
   - funcao (Mudar para outra função, Pôr numa função): Para qual
     função, na caixa Onde fica (escalas-painel-onde.js, só com as vagas
     sem ninguém no horário dele, antes delas o lugar aberto pelo
     Adicionar mais um, onde ele fica a mais sem tirar ninguém, e o
     Escolher a função). A função
     escolhida faz o que o Pôr outro no lugar dele faria nela, com ele
     escolhido: o banco diz se ele pode nela (escala_dia_disponiveis),
     e quem não pode fica em vermelho, com o Salvar desligado.
   E o efeito em quem está em volta. A escolha entra no rascunho ao
   vivo (escalas-painel-editar.js › aoVivo) e as telas mostram como
   fica; o X e o Esc (só o cartão: o painel fica) fecham, a mudança vira um passo do desfazer e a lista
   mostra o dia como vai ficar. Quem entra e já tem outra função no
   horário responde Onde ele já está: uma caixa de marcar por lugar,
   todas marcadas de começo (ele continua lá); a desmarcada, com o
   selo Sai, é de onde ele sai (o lugar fica vazio; o atalho no topo
   da lista põe quem saiu nesse lugar), com o aviso do posto que fica
   abaixo do mínimo sem ele. O
   acúmulo da cadeira (o Rancho do Efetivo do ABTR) vai junto com ela,
   pelo banco. O que cada mudança faz no rascunho fica em
   escalas-painel-linha-aplicar.js.
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var aberto = null;   // { el, esconder: [], sugestao }: o cartão aberto, o que ele esconde da lista e o atalho do topo da lista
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
     'guardar', fica sem redesenhar (quem chama redesenha); 'largar', some sem guardar (depois de salvar ou descartar) */
  function fechar(modo) {
    if (!aberto) return;
    var a = aberto, api = ed();
    aberto = null;
    if (a.el.parentNode) a.el.remove();
    a.esconder.forEach(function (e) { e.classList.remove('oculto'); });
    if (modo === 'largar') { api.largarVivo(); return; }
    if (a.sugestao && api.vivoMudou()) api.sugerir(a.sugestao);
    if (api.terminarVivo() && modo !== 'guardar') api.redesenhar();
  }

  /* a vaga no formato da leitura de quem pode entrar (escala_dia_disponiveis) */
  function vagaDe(cfgAlvo, periodos, cpfQueSai) {
    return { viatura_id: cfgAlvo.posto.tipo === 'viatura' ? cfgAlvo.posto.id : null,
      instalacao_id: cfgAlvo.posto.tipo === 'instalacao' ? cfgAlvo.posto.id : null,
      funcao: cfgAlvo.funcao, periodos: periodos.map(copiar), cpf: cpfQueSai || null };
  }

  /* cfg = { linha, grupo, modo: 'quem' | 'horario' | 'funcao', tipo: 'funcao' | 'vaga' | 'sem', posto, funcao, rotulo,
     militar, periodos, aberta (o lugar aberto pelo Adicionar mais um: quem entra fica a mais, ninguém sai) } */
  function abrir(cfg) {
    /* outro cartão aberto com mudança: ela fica e a lista é refeita (a linha clicada sai com ela; clica-se de novo) */
    fechar();
    var linhaLista = cfg.linha;
    if (!linhaLista || !linhaLista.isConnected || !cfg.grupo) return;
    var api = ed(), H = api.horas, modo = cfg.modo || 'quem';
    var el = RosterWork.tpl('tpl-escala-linha');
    if (!el) return;
    var eu = cfg.militar;   // o militar da linha (na vaga, ninguém)
    var unidadeNome = ((api.dados().picker || []).filter(function (u) { return u.editando; })[0] || {}).unidade_nome || '';
    /* alvo = a função que recebe: no quem e no horário, a desta linha; no Para qual função, a escolhida, com quem está
       nela. { cfg, m (quem está nela), original (os horários) } */
    var alvo = modo === 'funcao' ? null : { cfg: cfg, m: eu, original: (cfg.periodos || []).map(copiar) };
    /* item = quem fica (o da linha ou outro do dia); c = o que o banco mandou de quem entra; naoPode = o motivo de quem não
       pode na função escolhida; conferindo = o banco ainda não respondeu; ficam = as chaves dos lugares do Onde ele já está
       onde ele continua (as caixas marcadas; null = ainda sem as caixas) */
    var est = { item: eu && modo !== 'funcao' ? { cpf: eu.cpf, grad: eu.grad, nome: eu.nome } : null, c: null,
      periodos: (cfg.periodos || []).map(copiar), naoPode: '', conferindo: false, ficam: null };
    var pedido = 0, onde = null, cobrir = null;   // cobrir = o Quem cobre da vaga sem ninguém
    var q = function (s) { return el.querySelector(s); };

    /* o topo: a própria linha da lista (o militar e o horário; a função continua à esquerda, fora da moldura) com o X. Na
       vaga sem ninguém (o Pôr um militar aqui), sem o topo: o horário está no Horário e o X vai para o canto de cima */
    var naVaga = modo === 'quem' && cfg.tipo === 'vaga' && !eu, botaoFechar = q('.escala-linha-fechar');
    if (naVaga) {
      el.classList.add('escala-linha--vaga');
      el.insertBefore(botaoFechar, el.firstChild);
      mostra(q('.escala-linha-topo'), false);
    } else {
      var pessoa = linhaLista.querySelector('.escala-edicao-pessoa'), horas = linhaLista.querySelector('.escala-distribuicao-horas');
      if (pessoa) q('.escala-linha-pessoa').appendChild(pessoa.cloneNode(true));
      if (horas) q('.escala-linha-horas').appendChild(horas.cloneNode(true));
    }
    botaoFechar.addEventListener('click', function () { if (aberto && aberto.el === el) fechar(); });
    mostra(q('.escala-linha-militar'), modo === 'quem');
    mostra(q('.escala-linha-horario'), modo !== 'funcao');
    mostra(q('.escala-linha-para'), modo === 'funcao');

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

    /* ---------- quem: o militar desta função (o banco diz quem pode nela e o motivo de quem não pode) ---------- */

    function montarQuem() {
      /* a vaga sem ninguém: o Quem cobre (quem já está de serviço neste dia volta para cá, pelo escolher) */
      if (cfg.tipo === 'vaga' && !eu) {
        cobrir = RosterWork.escalasPainelLinhaCobrir.criar({ q: q, cfg: cfg, original: alvo.original, unidadeNome: unidadeNome,
          periodos: function () { return est.periodos; }, aoDoDia: escolher, aoQuem: horarioDeQuemCobre, aoMudar: atualizar,
          sair: sairParaExtra });
        return;
      }
      var inp = q('.escala-linha-combo input'), menu = q('.escala-linha-combo .dropdown-menu');
      inp.id = 'escala-linha-combo-' + (++conta);
      var combo = RosterWork.comboMilitar.criar(inp, menu, {
        atual: function () { return est.item; },
        aoEscolher: escolher,
        textos: { selecione: L().digiteOuEscolha, semNinguem: L().ninguemPode, filtroVazio: msg().ninguemEncontrado }
      });
      combo.habilitar(false);
      combo.definir(L().carregando, true);
      RosterWork.escalasDados.disponiveis(api.unidadeId(), api.iso(), api.unidadeId(), vagaDe(cfg, alvo.original, eu ? eu.cpf : null)).then(function (resp) {
        if (!el.isConnected) return;
        if (!resp) { combo.definir(msg().falhaCarregar, true); RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.falha.frase(msg().falhaCarregar) }); return; }
        combo.preencher(RosterWork.escalasPainelQuem.itensDaVaga(resp, eu, unidadeNome, { soDoDia: true }));
      });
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

    /* mudou quem cobre (de folga, de outra unidade ou ninguém): o Horário volta às horas que valem para ele */
    function horarioDeQuemCobre() {
      est.periodos = cobrir.janelas().map(copiar);
      montarHora();
      atualizar();
    }

    /* de folga, entra pela Extrajornada (pediu o dia): o que este cartão já tinha posto sai, ele fecha e a aba Extrajornada
       do painel abre */
    function sairParaExtra() {
      if (aberto && aberto.el === el) api.aoVivo(null, false);
      fechar();
      RosterWork.escalasPainel.abrirAba('extra');
    }

    /* ---------- Para qual função: a vaga ou a função escolhida; o banco diz se ele pode nela ---------- */

    function montarPara() {
      RosterWork.etapas.frase(q('.escala-linha-conferindo'), 'escalaPodeFuncao');
      var caixa = RosterWork.tpl('tpl-escala-onde-fica');
      if (!caixa) return;
      q('.escala-linha-onde').appendChild(caixa);
      onde = RosterWork.escalasPainelOnde.criar(caixa, {
        dados: function () { return api.dados(); },
        periodos: function () { return est.periodos; },
        cpf: function () { return eu.cpf; },
        vagas: true,
        abertas: true,
        so: ['funcao'],
        aoMudar: escolherFuncao
      });
      mostra(caixa, true);
      onde.atualizar();
      escolherFuncao();
    }

    /* a função escolhida (a vaga ou o posto e a função): vira o alvo, com quem está nela, e o banco confere se ele pode */
    function escolherFuncao() {
      if (onde) onde.atualizar();
      var e = onde ? onde.estado() : {};
      var posto = e.onde === 'vaga' && e.vaga ? e.vaga.posto : e.onde === 'funcao' ? e.posto : null;
      var funcao = e.onde === 'vaga' && e.vaga ? e.vaga.funcao : e.onde === 'funcao' ? e.funcao : null;
      var meu = ++pedido;
      alvo = null; est.item = null; est.c = null; est.naoPode = ''; est.conferindo = false;
      limparDeixa();
      /* a própria função dele não muda nada */
      if (!posto || !funcao || (cfg.posto && posto.tipo === cfg.posto.tipo && posto.id === cfg.posto.id && funcao === cfg.funcao)) {
        atualizar();
        return;
      }
      /* o lugar aberto (o Adicionar mais um): ninguém sai, ele fica a mais, como no Pôr um militar aqui da linha Vazio */
      var aberta = e.onde === 'vaga' && !!e.vaga && !!e.vaga.aberta;
      var ocupantes = aberta ? [] : A().ocupantes(posto, funcao, est.periodos, eu.cpf).map(function (o) { return o.m; });
      var quem = ocupantes.filter(function (m, i) { return ocupantes.map(function (x) { return x.cpf; }).indexOf(m.cpf) === i; });
      var cfgAlvo = { tipo: quem.length ? 'funcao' : 'vaga', posto: posto, funcao: funcao, militar: quem.length === 1 ? quem[0] : null,
        periodos: est.periodos.map(copiar), aberta: aberta };
      est.conferindo = true;
      atualizar();
      RosterWork.escalasDados.disponiveis(api.unidadeId(), api.iso(), api.unidadeId(), vagaDe(cfgAlvo, est.periodos, cfgAlvo.militar && cfgAlvo.militar.cpf)).then(function (resp) {
        if (meu !== pedido || !el.isConnected) return;
        est.conferindo = false;
        var item = resp ? RosterWork.escalasPainelQuem.itensDaVaga(resp, null, unidadeNome, { soDoDia: true })
          .filter(function (i) { return i.cpf === eu.cpf; })[0] : null;
        if (!resp) RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.falha.frase(msg().falhaCarregar) });
        else if (!item || item.inativo || !item.c) est.naoPode = L().naoPodeFuncao(nomeDe(eu), (item && item.info) || '');
        else {
          alvo = { cfg: cfgAlvo, m: cfgAlvo.militar, original: est.periodos.map(copiar) };
          est.item = { cpf: eu.cpf, grad: eu.grad, nome: eu.nome };
          est.c = item.c;
        }
        atualizar();
      });
    }

    /* ---------- o horário nesta função ---------- */

    /* as horas que dá para escolher: quem cobre a vaga sem estar de serviço no dia (ou ninguém escolhido), as que valem
       para ele (cobrir.janelas); os outros, as do serviço dele no dia (sem serviço, o dia todo) */
    function opcoesDaHora() {
      if (peloCobrir()) return H.opcoesHoras(cobrir.janelas());
      var cpf = est.c ? est.c.cpf : eu ? eu.cpf : null, mil = cpf ? api.militarDoDia(cpf) : null;
      return H.opcoesHoras(mil && mil.janelas.length ? mil.janelas : null);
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
      var errado = sobrepostos() || foraDasHoras();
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

    /* uma nota do cartão; alerta = o efeito que pede atenção (o dia abaixo do mínimo) */
    function nota(caixa, texto, alerta) {
      caixa.classList.toggle('oculto', !texto);
      caixa.classList.toggle('nota--alerta', !!texto && !!alerta);
      if (texto) caixa.querySelector('.nota-texto').textContent = texto;
    }

    function atualizar() {
      if (RosterWork.fecharDropdowns && modo !== 'funcao') RosterWork.fecharDropdowns();
      if (cobrir) cobrir.desenhar();
      mostra(q('.escala-linha-horario'), modo !== 'funcao');
      mostra(q('.escala-linha-conferindo'), est.conferindo);
      nota(q('.escala-linha-nao-pode'), est.naoPode);
      desenharDeixa();
      desenharEfeito();
      aplicarAoVivo();
    }

    /* Onde ele já está: os lugares que quem entra já tem no horário (fora a função especial, que vai junto com ele, e a
       própria função que ele recebe), quando outro militar entra na função; sem nenhum, a pergunta não vale.
       [{ chave, texto, posto, funcao, periodos }] (escalasPainelQuem.lugaresItens) */
    function lugaresDeQuemEntra() {
      if (peloCobrir() || !mudouQuem() || !est.c) return [];
      var Q = RosterWork.escalasPainelQuem, fa = alvo.cfg;
      var deixa = (est.c.funcoes || []).filter(function (f) { return !PAPEL.test(f.funcao); });
      var esta = fa.posto ? Q.chaveLugar(fa.posto.tipo, fa.posto.id, fa.funcao) : '';
      return Q.lugaresItens(deixa, est.c.cpf).filter(function (i) { return i.chave !== esta; });
    }
    /* uma caixa de marcar por lugar, marcadas de começo (ele continua lá); a desmarcada é de onde ele sai. No Mudar para
       outra função, o lugar da linha (de onde ele muda) começa desmarcado */
    function desenharDeixa() {
      var itens = lugaresDeQuemEntra();
      mostra(q('.escala-linha-deixa'), itens.length > 0);
      if (itens.length) {
        var chaves = itens.map(function (i) { return i.chave; });
        if (deixaFeita !== chaves.join('\n')) {
          var daLinha = modo === 'funcao' && cfg.posto ? RosterWork.escalasPainelQuem.chaveLugar(cfg.posto.tipo, cfg.posto.id, cfg.funcao) : '';
          deixaFeita = chaves.join('\n');
          est.ficam = chaves.filter(function (k) { return k !== daLinha; });
          RosterWork.escalasPainelQuem.marcar(q('.escala-linha-deixa-lista'), itens.map(function (i) { return { texto: i.texto, marcado: i.chave !== daLinha }; }),
            function (marcados) {
              est.ficam = marcados.map(function (n) { return chaves[n]; });
              atualizar();
            });
        }
        q('.escala-linha-deixa-texto').textContent = L().deixaPergunta(nomeDe(est.c), itens.length);
      }
      desenharMinimo(itens);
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
        if (falta) avisos.push(L().deixaAbaixoMinimo(i.posto.nome, p.postoFeminino(i.posto), falta.pessoas, falta.minimo, falta.saiDaEscala));
      });
      nota(q('.escala-linha-minimo'), avisos.join(' '), true);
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

    /* o efeito, em frases: quem sai da função (o que mais acontece, a lista mostra quando a mudança entra). O Chefe de
       Socorro (ou o Oficial de Área) que entra leva a função especial junto, e o sistema refaz o dia em volta dele. No
       Para qual função, quem sai da função escolhida vem na nota da caixa Onde fica */
    function desenharEfeito() {
      var partes = [], c = est.c, m = alvo && alvo.m, fa = alvo && alvo.cfg;
      /* o Quem cobre: a nota da resposta dele e quem vira o Chefe de Socorro, só com a resposta completa */
      if (peloCobrir()) {
        var ef = cobrir.efeito(), cc = cobrir.candidato(), completa = !!cobrir.jeito() && cobrir.pronto();
        nota(q('.escala-linha-efeito'), ef ? ef.texto : '', ef && ef.alerta);
        nota(q('.escala-linha-assume'), completa && cc && cc.assume ? (cc.assume === 'chefe_socorro' ? msg().assumeChefe : msg().assumeOficial)(nomeDe(cc), '') : '');
        return;
      }
      var papel = ((c && c.funcoes) || []).filter(function (f) { return PAPEL.test(f.funcao); })[0];
      if (mudouQuem() && m && modo !== 'funcao') partes.push(L().efeitoSai(nomeDe(m), nomeDaFuncao(fa.posto, fa.funcao, m.cpf)));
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

    /* ---------- ao vivo ---------- */

    /* a escolha de agora vai ao rascunho (outro militar troca de lugar com quem está; o horário muda só o dele); horários
       que se cruzam, o banco conferindo e quem não pode na função escolhida não entram, e o Salvar espera */
    /* o que falta para a mudança entrar: 'conferindo' (o banco ainda confere), a caixa da pergunta que falta (quem não
       pode na função, o Quem cobre pela metade, horários que se cruzam ou o Acúmulo sem resposta), ou
       null (pronta, ou nada escolhido). Com ela, nada muda, o Salvar espera e o clique fora também */
    function falta() {
      if (est.conferindo) return 'conferindo';
      if (est.naoPode) return q(modo === 'funcao' ? '.escala-linha-para' : '.escala-linha-militar');
      if (peloCobrir()) {
        if (!cobrir.jeito()) return null;
        if (sobrepostos() || foraDasHoras()) return q('.escala-linha-horario');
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

    function aplicarAoVivo() {
      if (!aberto || aberto.el !== el) return;
      limparFalta(aberto);   // a resposta mudou: a marca da pergunta que faltava sai (o clique fora confere de novo)
      var periodos = est.periodos.map(copiar);
      aberto.sugestao = null;
      if (falta()) { api.aoVivo(null, true); return; }
      /* o Quem cobre: ninguém escolhido não muda nada */
      if (peloCobrir()) {
        if (!cobrir.jeito()) api.aoVivo(null, false);
        else api.aoVivo(function () { cobrir.aplicar(); });
        return;
      }
      if (!alvo || !est.item) { api.aoVivo(null, false); return; }
      if (mudouQuem() && est.c) {
        var c = est.c, fa = alvo.cfg, sai = alvo.m ? nomeDe(alvo.m) : '';
        var itens = lugaresDeQuemEntra(), acs = acumuladasDaCadeira();
        /* ficam = as chaves dos lugares onde ele continua (sem a pergunta, nenhum: como hoje, sai das outras) */
        var ficam = itens.length ? (est.ficam || []).slice() : [], vazia = acs.length > 0 && est.acumula === 'vazio';
        var deixa = itens.length ? lugaresQueDeixa(itens) : null;
        /* quem continua em todos os lugares não deixa lugar: sem o atalho */
        aberto.sugestao = deixa && !deixa.length ? null
          : A().sugestao(fa, c, { um: function (f) { return L().atalho(sai, nomeDaFuncao(null, f)); }, varios: L().atalhoLugar(sai, nomeDe(c)) }, ficam);
        api.aoVivo(function () {
          A().trocar(fa, c, periodos, ficam);
          if (vazia) A().deixarVazia(acs);
        });
        return;
      }
      if (mudouHora()) { api.aoVivo(function () { A().mudarHorario(alvo.cfg, periodos); }); return; }
      api.aoVivo(null, false);
    }

    /* o cartão entra no lugar da linha, na coluna dela: a linha vira o topo dele (ela some da lista enquanto ele está
       aberto), e a função continua à esquerda; as outras linhas da função ficam onde estão */
    var esconder = [linhaLista];
    linhaLista.insertAdjacentElement('beforebegin', el);
    esconder.forEach(function (e) { e.classList.add('oculto'); });
    aberto = { el: el, esconder: esconder, sugestao: null, falta: falta, marcadas: [], nota: null };
    api.comecarVivo();
    if (modo === 'quem') montarQuem();
    if (modo === 'funcao') montarPara();
    else { montarHora(); atualizar(); }
  }

  /* ---------- o clique fora do cartão (como na caixa da grade, geral-caixa-flutuante.js) ---------- */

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

  /* o que é do cartão (o clique ali não fecha): ele, as listas que abrem dele, o aviso, a caixa flutuante e o passo a passo */
  var DENTRO = '.dropdown-menu, .modal-veu, .caixa-flutuante, .guia-balao, .guia-vidro, .treino-barra';
  /* o clique fora: com a resposta completa (ou nada escolhido), o cartão fecha e a mudança fica, e o clique só fecha (o
     lápis de outra linha também: um clique fecha, outro abre); o rodapé largo fecha e faz. Com a resposta pela metade, o
     cartão fica, a pergunta que falta ganha o título em vermelho e o clique não faz mais nada (o Cancelar do rodapé, não:
     ele desiste); com o banco conferindo, também espera, sem a marca */
  document.addEventListener('click', function (ev) {
    var a = aberto, t = ev.target;
    if (!a || !t || !t.closest || !document.contains(t) || a.el.contains(t) || t.closest(DENTRO)) return;
    var noRodape = !!t.closest('.rodape--largo'), cancelar = noRodape && !!t.closest('.escala-painel-cancelar');
    var f = cancelar ? null : a.falta();
    if (f) {
      ev.stopPropagation();
      ev.preventDefault();
      if (f !== 'conferindo') marcarFalta(a, f);
      return;
    }
    fechar();
    if (noRodape) return;
    ev.stopPropagation();
    ev.preventDefault();
  }, true);

  /* o Esc com o cartão aberto fecha só ele, como o X (a resposta completa fica no rascunho; a pela metade sai), antes do
     painel (geral-painel.js, que fica; outro Esc fecha o painel). A lista aberta no cartão (geral-dropdown) e a janela de
     aviso fecham primeiro, e a caixa flutuante aberta por cima também */
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape' || !aberto || ev.defaultPrevented) return;
    if (document.querySelector('.modal-veu--aberto, .dropdown--aberto, .caixa-flutuante--aberta')) return;
    ev.preventDefault();
    fechar();
  }, true);

  window.RosterWork.escalasPainelLinha = { abrir: abrir, fechar: fechar, aberta: function () { return !!aberto; } };
})();
