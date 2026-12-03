/* ============================================================
   ESCALAS — o Adicionar neste dia e o Adicionar à guarnição (os itens
   do menu Editar o dia do Dia; só admin; abrir({ como })). Sub-tela do
   painel do dia em caixas de pergunta, uma depois da outra e só as
   que valem (Guia visual › Ações e perguntas), com o título do item:
   Quem entra (o campo de militar, geral-combo-militar, com a lista do
   item; neste dia, a Unidade ao lado, começando na do painel, com as
   unidades que têm alguém de horas livres, e a lista só dela).
   - Neste dia (pontual, como 'dia'): o horário, já com as horas livres dele; onde
     fica (a caixa comum, escalas-painel-onde.js): o sistema
     distribui (refaz o dia do zero com ele; quem está fixado fica),
     a função escolhida ou no lugar de outro militar; e o banco de
     horas. Vai para o rascunho do Dia (escalas-painel-editar.js); na
     função escolhida e no lugar de outro, a prévia refaz o dia em
     volta do que está fixado, mexendo o mínimo.
   - Na guarnição do dia (como 'ciclo'; a letra vem da leitura do dia): só quem está
     fora da escala, que entra nela a partir do dia (quem já está numa
     guarnição muda pelo nome dele, no Mudar de guarnição,
     escalas-painel-mudar-guarnicao.js). Vai para o rascunho das
     guarnições (escalas-painel-ciclo.js).
   Sem botão próprio: a resposta completa entra no rascunho ao vivo
   (escalas-painel-editar.js › aoVivo) e as telas mostram como fica;
   horário em conflito deixa o Salvar desligado. Nada grava até o
   Salvar do rodapé largo (escalas-painel-salvar.js).
   Trocar uma resposta limpa as que dependiam dela. As listas de quem
   entra e de quem sai ficam em escalas-painel-adicionar-listas.js.
   O "Na guarnição do dia" é uma peça só (lerGuarnicao e
   desenharGuarnicao), que o Adicionar à guarnição da caixa
   flutuante da célula da grade (escalas-celula-editar-acoes.js)
   também usa.
   O Adicionar estagiário (abrir({ estagiario: true }): a aba
   Estagiários do painel do dia) é a mesma sub-tela, só no dia, sem a
   Unidade: o Estágio em cima (escalas-estagio-posto.js › estagio), a
   lista só com quem participa do estágio escolhido, o horário só com
   os campos (sem a barra) e o Posto (o rodízio ou os postos
   escolhidos, escalas-estagio-posto.js › criar) no lugar do onde fica
   e do banco de horas; o Adicionar neste dia não tem os
   estagiários (cada um entra pelo seu). Escolhido o
   estagiário, se o filtro da Escala esconde os estagiários, ele volta
   a mostrar. O dia vazio da grade dos estagiários abre aqui com quem
   já vem escolhido (abrir({ cpf, estagiario: true })), no estágio dele.
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var conta = 0;   // nome único para os rádios e os campos de cada abertura

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function msg() { return RosterWork.mensagens.escala; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function listas() { return RosterWork.escalasPainelAdicionarListas; }
  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }

  function nota(caixa, texto) {
    caixa.classList.toggle('oculto', !texto);
    if (texto) caixa.querySelector('.nota-texto').textContent = texto;
  }

  /* a nota vermelha de quem tem autorização de viagem no dia (m.viagem, das listas do banco): não impede, só avisa (o dia
     fica com o erro vermelho). A mesma em todos os Adicionar da Escala */
  function notaViagem(caixa, m) {
    if (caixa) nota(caixa, m && m.viagem ? msg().viagemNoDia(m.viagem.destinos) : '');
  }

  /* ---------- na guarnição do dia (a sub-tela daqui e a caixa flutuante da célula da grade usam a mesma peça) ---------- */

  /* quem pode entrar na guarnição do dia (quem está fora da escala); null: a leitura falhou */
  function lerGuarnicao(uid, iso, letra) {
    return RosterWork.escalasDados.continuosListar(uid, iso).then(function (d) {
      return d && d.ok ? listas().guarnicao(d.militares) : null;
    });
  }

  /* m escolhido para a guarnição do dia (quem está fora da escala): entra nela a partir do dia, com a nota de quando, no
     rascunho das guarnições, ao vivo. g = { uid, iso, letra, info (a nota), viagem (a nota da autorização de viagem) } */
  function desenharGuarnicao(m, g) {
    var api = ed(), C = RosterWork.escalasPainelCiclo;
    notaViagem(g.viagem, m);
    nota(g.info, m.serve_hoje ? '' : L().guarnicaoEntrar(g.letra, RosterWork.data.diaMesExtenso(g.iso)));
    if (m.serve_hoje) { api.aoVivo(null, true); return; }
    api.aoVivo(function () { C.entrar(g.uid, g.iso, m, g.letra); });
  }

  function ligarRadios(caixa, aoEscolher) {
    var nome = 'escala-adicionar-' + (++conta);
    var radios = caixa.querySelectorAll('input[type="radio"]');
    [].forEach.call(radios, function (r) {
      r.name = nome;
      r.addEventListener('change', function () { if (r.checked) aoEscolher(r.value); });
    });
    return function marcar(valor) { [].forEach.call(radios, function (r) { r.checked = r.value === valor; }); };
  }

  /* opcoes.como: 'dia' (o Adicionar neste dia, o padrão) ou 'ciclo' (o Adicionar à guarnição); opcoes.cpf: quem já vem
     escolhido no dia (o dia vazio da grade dos estagiários), na unidade dele; opcoes.estagiario: o Adicionar estagiário */
  function abrir(opcoes) {
    var api = ed(), H = api.horas;
    if (!api.dados()) return;
    var iso = api.iso(), uid = api.unidadeId();
    var letra = api.dados().guarnicao || null;   // a guarnição do dia (sem ela, a companhia não tem o dia da A)
    var estagiario = !!(opcoes && opcoes.estagiario);       // o Adicionar estagiário
    /* acumula = a resposta do Acúmulo ('acumula' | 'vazio' | null); chaveAcumula = de quais funções é a pergunta (outra
       escolha no Onde fica, a resposta volta em branco) */
    var est = { como: !estagiario && opcoes && opcoes.como === 'ciclo' ? 'ciclo' : 'dia', item: null, mil: null, periodos: [],
      banco: 'sim', unidade: null, acumula: null, chaveAcumula: '' };
    var el = {}, pedido = 0, combo = null, onde = null, livres = null;
    var preset = (opcoes && opcoes.cpf) || null;            // quem já vem escolhido (uma vez só)
    /* o estagiário: os estágios da unidade no dia, o escolhido (o primeiro) e o Posto de quem entra */
    var estagios = estagiario ? ((api.dados() || {}).estagios_unidade || []) : [];
    est.estagio = estagios.length ? estagios[0].id : null;
    var posto = null;
    function estagioEscolhido() { return estagios.filter(function (e) { return String(e.id) === String(est.estagio); })[0] || null; }

    /* a Unidade (só no dia): as unidades com alguém de horas livres; começa na do painel */
    function montarUnidades() {
      var menu = el.unidade.querySelector('.dropdown-menu');
      menu.textContent = '';
      var lista = livres ? listas().unidadesDia(livres) : [];
      if (!lista.some(function (u) { return String(u.id) === String(est.unidade); })) {
        est.unidade = (lista.filter(function (u) { return String(u.id) === String(uid); })[0] || lista[0] || {}).id || null;
      }
      lista.forEach(function (u) {
        var it = RosterWork.tpl('tpl-escala-unidade-item');
        if (!it) return;
        it.textContent = u.nome;
        it.addEventListener('click', function () { est.unidade = u.id; est.item = null; est.mil = null; preencherDia(); atualizar(); });
        menu.appendChild(it);
      });
      var atual = lista.filter(function (u) { return String(u.id) === String(est.unidade); })[0];
      var t = el.unidade.querySelector('.campo-selecao-texto');
      t.textContent = atual ? atual.nome : el.unidadeVazio;
      t.classList.toggle('campo-selecao-texto--vazio', !atual);
      el.unidade.querySelector('.campo-selecao').disabled = !lista.length;
    }
    function preencherDia() {
      montarUnidades();
      if (!estagiario) { combo.preencher(listas().dia(livres, est.unidade)); return; }
      /* o estagiário: só quem participa do estágio escolhido, com o nome dele em cima (de qualquer lotação) */
      var itens = [], e = estagioEscolhido();
      listas().unidadesDia(livres).forEach(function (u) { itens = itens.concat(listas().dia(livres, u.id)); });
      var deste = e ? itens.filter(function (it) { return String(it.m.estagio_id) === String(e.id); }) : [];
      combo.preencher(deste.length ? [{ titulo: e.nome }].concat(deste) : []);
    }
    /* o Estágio: outro estágio limpa quem já estava escolhido (e o Posto dele) */
    function desenharEstagio() {
      RosterWork.escalasEstagioPosto.estagio(el.estagio, { estagios: estagios, escolhido: est.estagio, aoMudar: function (id) {
        est.estagio = id;
        est.item = null; est.mil = null; posto = null;
        combo.mostrarAtual();
        if (livres) preencherDia();
        atualizar();
      } });
    }
    /* no Adicionar estagiário, só quem participa de um estágio desta unidade no dia; no Adicionar militar, ninguém dos
       estágios */
    function doModo(r) {
      var ids = ((api.dados() || {}).estagios_unidade || []).map(function (e) { return String(e.id); });
      return r.filter(function (m) { return estagiario ? !!m.estagio && ids.indexOf(String(m.estagio_id)) >= 0 : !m.estagio; });
    }
    /* quem já vem escolhido: a unidade dele e ele no campo, com as horas livres (sem horas livres no dia, nada) */
    function escolherPreset() {
      var cpf = preset;
      preset = null;
      if (!cpf || !livres) return;
      var achado = null;
      listas().unidadesDia(livres).some(function (u) {
        var item = listas().dia(livres, u.id).filter(function (x) { return x.cpf === cpf; })[0];
        if (item) achado = { unidade: u.id, item: item };
        return !!achado;
      });
      if (!achado) return;
      est.unidade = achado.unidade;
      /* o estagiário: o estágio dele */
      if (estagiario && achado.item.m.estagio_id != null) { est.estagio = achado.item.m.estagio_id; desenharEstagio(); }
      preencherDia();
      escolher(achado.item);
      combo.mostrarAtual();   // o campo mostra quem já veio escolhido
    }

    function carregar() {
      var meu = ++pedido;
      est.item = null; est.mil = null; livres = null;
      combo.habilitar(false);
      combo.definir(L().carregando, true);
      if (est.como === 'dia') montarUnidades();
      var leitura = est.como === 'dia' ? RosterWork.escalasDados.disponiveis(uid, iso, uid) : lerGuarnicao(uid, iso, letra);
      leitura.then(function (r) {
        if (meu !== pedido || !el.combo.isConnected) return;
        if (!r) { combo.definir(msg().falhaCarregar, true); RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.falha.frase(msg().falhaCarregar) }); return; }
        if (est.como === 'dia') { livres = doModo(r); preencherDia(); escolherPreset(); return; }
        combo.preencher(r);
      });
    }

    function escolher(item) {
      var m = item.m;
      est.item = item; est.mil = m;
      est.banco = m.estagio ? 'nao' : 'sim';   // o estagiário: as horas são só registro
      /* o estagiário escolhido aparece na grade, mesmo com o filtro escondendo os estagiários */
      if (estagiario && RosterWork.escalasFiltros && RosterWork.escalasFiltros.mostrarSituacao) RosterWork.escalasFiltros.mostrarSituacao('estagio');
      if (onde) onde.reiniciar();
      if (est.como === 'dia') est.periodos = (m.livres || []).length ? m.livres.map(function (l) { return { hi: l.hi, hf: l.hf }; }) : [{ hi: '08:00', hf: '08:00' }];
      /* o estagiário: o Posto de novo, no rodízio */
      if (estagiario) posto = RosterWork.escalasEstagioPosto.criar(el.postoLugar, { linhas: m.estagio_funcoes || [], dados: api.dados(),
        inicial: null, aoMudar: atualizar });
      atualizar();
    }

    /* ---------- leitura do estado ---------- */

    function janelas() { return est.periodos.map(H.faixa); }
    function ocupadoDele() { return ((est.mil && est.mil.ocupado) || []).map(H.faixa); }
    function emConflito(per) { var f = H.faixa(per); return ocupadoDele().some(function (o) { return !!H.cruza(f, o); }); }
    function minutos() { return H.uniao(janelas()).reduce(function (s, w) { return s + w[1] - w[0]; }, 0); }

    /* ---------- montagem ---------- */

    function adicionarPeriodo() {
      var livres = H.menos([[0, 1440]], H.uniao(janelas().concat(ocupadoDele())));
      if (!livres.length) return;
      var fimUltimo = H.faixa(est.periodos[est.periodos.length - 1])[1];
      var g = livres.filter(function (x) { return x[0] >= fimUltimo; })[0] || livres[0];
      est.periodos.push(H.periodo([g[0], Math.min(g[0] + 60, g[1])]));
      atualizar();
    }

    function criarCombo(caixa, opcoes) {
      var inp = caixa.querySelector('input');
      inp.id = 'escala-adicionar-campo-' + (++conta);
      return RosterWork.comboMilitar.criar(inp, caixa.querySelector('.dropdown-menu'), opcoes);
    }

    function montar(corpo) {
      var tela = RosterWork.tpl('tpl-escala-adicionar');
      if (!tela) return;
      var q = function (s) { return tela.querySelector(s); };
      /* o título do item escolhido: neste dia, na guarnição ou o do estagiário */
      var titulo = estagiario ? 'estagiario' : est.como;
      [].forEach.call(tela.querySelectorAll('.escala-adicionar-titulo'), function (t) {
        t.classList.toggle('oculto', t.getAttribute('data-como') !== titulo);
      });
      /* a guarnição do dia (sem a letra, o "do dia" do molde) */
      q('.escala-adicionar-letra').textContent = letra || '';
      q('.escala-adicionar-sem-letra').classList.toggle('oculto', !!letra);
      el = {
        quem: q('.escala-adicionar-quem'), combo: q('.escala-adicionar-combo'), assume: q('.escala-adicionar-assume'),
        ajudas: tela.querySelectorAll('.escala-adicionar-ajuda'),
        unidadeCampo: q('.escala-adicionar-unidade-campo'), unidade: q('.escala-adicionar-unidade'),
        militarRotulo: q('.escala-adicionar-militar-rotulo'),
        horario: q('.escala-adicionar-horario'), periodos: q('.escala-adicionar-periodos'),
        banco: q('.escala-adicionar-banco'), contabilizar: q('.escala-adicionar-contabilizar'),
        info: q('.escala-adicionar-ciclo-info'), viagem: q('.escala-adicionar-viagem'),
        estagio: q('.escala-adicionar-estagio'), posto: q('.escala-adicionar-posto'), postoLugar: q('.escala-adicionar-posto-lugar')
      };
      el.unidadeVazio = el.unidade.querySelector('.campo-selecao-texto').textContent;
      /* o Onde fica: a caixa comum, no lugar marcado do molde */
      el.ondeBloco = RosterWork.tpl('tpl-escala-onde-fica');
      q('.escala-adicionar-onde-bloco').replaceWith(el.ondeBloco);
      onde = RosterWork.escalasPainelOnde.criar(el.ondeBloco, {
        dados: function () { return api.dados(); },
        periodos: function () { return est.periodos; },
        cpf: function () { return est.mil && est.mil.cpf; },
        aoMudar: atualizar
      });
      combo = criarCombo(el.combo, {
        atual: function () { return est.item; },
        aoEscolher: escolher,
        textos: { selecione: L().digiteOuEscolha, semNinguem: L().ninguemDisponivel, filtroVazio: msg().ninguemEncontrado }
      });
      /* a barra de horário: com um horário só, arrastar ou clicar muda os campos (com mais de um, ela só mostra) */
      el.barra = RosterWork.regua.criar({ variante: 'afastada', aoMudar: function (f) {
        if (est.periodos.length !== 1) return;
        est.periodos[0].hi = f.hi;
        est.periodos[0].hf = f.hf;
        atualizar();
      } });
      if (el.barra) q('.escala-adicionar-regua').appendChild(el.barra.el);
      /* o estagiário: o Estágio em cima, e o horário só com os campos (sem a barra) */
      if (estagiario) { desenharEstagio(); mostra(q('.escala-adicionar-regua'), false); }
      el.marcarBanco = ligarRadios(el.banco, function (v) { est.banco = v; atualizar(); });
      el.acumula = q('.escala-adicionar-acumula');
      el.marcarAcumula = ligarRadios(el.acumula, function (v) { est.acumula = v; atualizar(); });
      corpo.appendChild(tela);
      carregar();
      atualizar();
    }

    /* ---------- desenho ---------- */

    function mostra(caixa, sim) { caixa.classList.toggle('oculto', !sim); }

    function atualizar() {
      if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns();
      var m = est.mil, como = est.como;
      mostra(el.quem, true);
      mostra(el.estagio, estagiario);
      [].forEach.call(el.ajudas, function (a) { mostra(a, a.getAttribute('data-como') === (estagiario ? 'estagiario' : como)); });
      /* a Unidade e o rótulo do Militar só no dia (na guarnição e no estagiário, o campo fica como sempre) */
      mostra(el.unidadeCampo, como === 'dia' && !estagiario);
      mostra(el.militarRotulo, como === 'dia' && !estagiario);
      ['horario', 'ondeBloco', 'posto', 'acumula', 'banco', 'info'].forEach(function (k) { mostra(el[k], false); });
      nota(el.assume, m && m.assume ? (m.assume === 'chefe_socorro' ? msg().assumeChefe : msg().assumeOficial)(nomeDe(m), '') : '');
      notaViagem(el.viagem, m);
      if (!m) { api.aoVivo(null, false); return; }
      if (como === 'ciclo') {
        desenharGuarnicao(m, { uid: uid, iso: iso, letra: letra, info: el.info, viagem: el.viagem });
        return;
      }
      desenharDia(m);
    }

    /* os horários escolhidos se cruzam entre si */
    function sobrepostos() {
      var js = janelas(), soma = function (l) { return l.reduce(function (s, w) { return s + w[1] - w[0]; }, 0); };
      return soma(H.uniao(js)) !== soma(js);
    }

    function desenharDia(m) {
      /* o horário: o que cruza o que ele já tem no dia (ou outro horário dele aqui) fica vermelho e desliga o Salvar; o
         dia todo apaga o + */
      mostra(el.horario, true);
      el.periodos.textContent = '';
      var diaTodo = minutos() >= 1440, sobrepoe = sobrepostos();
      est.periodos.forEach(function (per, i) {
        var linha = RosterWork.horario.linha({
          hi: per.hi, hf: per.hf, erro: emConflito(per) || sobrepoe,
          aoInicio: function (h) { per.hi = h; atualizar(); },
          aoFim: function (h) { per.hf = h; atualizar(); },
          aoRemover: est.periodos.length > 1 ? function () { est.periodos.splice(i, 1); atualizar(); } : null,
          aoAdicionar: i === 0 && !diaTodo ? adicionarPeriodo : null,
          adicionarDesligado: i === 0 && diaTodo ? L().diaTodoDica : null
        });
        if (linha) el.periodos.appendChild(linha);
      });
      /* a barra: o que ele já tem no dia em cinza e o horário novo escuro */
      var um = est.periodos.length === 1;
      if (el.barra) el.barra.desenhar({
        fundo: (m.ocupado || []).map(function (o) { return { hi: o.hi, hf: o.hf }; })
          .concat(um ? [] : est.periodos.map(function (p) { return { hi: p.hi, hf: p.hf, classe: 'marcada' }; })),
        faixa: um ? { hi: est.periodos[0].hi, hf: est.periodos[0].hf } : null,
        editavel: um
      });
      var conflito = est.periodos.some(emConflito) || sobrepoe;

      /* o estagiário: o Posto no lugar do onde fica (sem o Acúmulo e o banco de horas: as horas são só registro); com o
         Posto respondido e sem conflito, ele entra no rascunho com os postos escolhidos (o rodízio não guarda nada) */
      if (estagiario) {
        mostra(el.posto, true);
        var prontoEst = !!posto && !posto.falta() && !conflito;
        api.aoVivo(prontoEst ? function () {
          var indices = posto.indices();
          api.aplicarColocacao({ cpf: m.cpf, periodos: est.periodos, sistema: true, refazer: true, pontual: { contabilizar: false } });
          RosterWork.escalasEstagioPosto.aplicar(m.cpf, indices, m.estagio_funcoes || [], api.dados());
        } : null, !prontoEst);
        return;
      }

      /* onde fica: o sistema, a função escolhida ou no lugar de outro militar (a caixa comum) */
      mostra(el.ondeBloco, true);
      onde.atualizar();
      /* o Acúmulo, com o Onde fica respondido: quem sai da função escolhida (ou de quem ele toma o lugar) faz uma função
         que o modelo acumula nela; a pergunta, no mesmo código do lápis */
      var acs = onde.respondido() ? acumuladasDoOnde() : [];
      desenharAcumula(acs);
      var respondido = onde.respondido() && (!acs.length || !!est.acumula);
      /* o banco de horas, quando onde fica está respondido (o estagiário não tem: as horas são só registro) */
      mostra(el.banco, respondido && !m.estagio);
      el.contabilizar.textContent = L().bancoSim(H.horasTexto(minutos()));
      el.marcarBanco(est.banco);

      /* tudo respondido e sem conflito: ele entra no rascunho (no horário, onde fica, o Acúmulo e o banco de horas) */
      var pronto = respondido && !conflito, vazia = acs.length > 0 && est.acumula === 'vazio';
      api.aoVivo(pronto ? function () {
        onde.aplicar({ contabilizar: est.banco === 'sim' });
        if (vazia) RosterWork.escalasPainelLinhaAplicar.deixarVazia(acs);
      } : null, !pronto);
    }

    /* as funções acumuladas que vão com a cadeira para quem entra: na função escolhida, as de quem está nela; no lugar de
       outro militar, as dele que quem entra não leva marcadas (o estagiário não tem: o sistema distribui) */
    function acumuladasDoOnde() {
      var e = onde.estado(), A = RosterWork.escalasPainelLinhaAplicar, dados = api.dados();
      if (!est.mil || est.mil.estagio) return [];
      if (e.onde === 'funcao' && e.posto && e.funcao) {
        var saem = A.ocupantes(e.posto, e.funcao, est.periodos, est.mil.cpf, dados).map(function (o) { return o.m.cpf; });
        return saem.length ? A.acumuladas(saem, est.periodos, { posto: e.posto, funcao: e.funcao }, dados) : [];
      }
      if (e.onde === 'lugar' && e.sai && e.funcoes.some(Boolean)) {
        var leva = e.sai.s.funcoes.filter(function (f, i) { return e.funcoes[i]; }).map(function (f) { return { posto: f.posto, funcao: f.funcao }; });
        return A.acumuladas([e.sai.cpf], est.periodos, leva, dados);
      }
      return [];
    }
    /* a caixa do Acúmulo: os nomes e a resposta, que volta em branco quando a pergunta muda */
    function desenharAcumula(acs) {
      var chave = JSON.stringify(acs.map(function (a) { return [a.posto.id, a.funcao, a.periodos]; }));
      if (chave !== est.chaveAcumula) { est.chaveAcumula = chave; est.acumula = null; }
      mostra(el.acumula, acs.length > 0);
      el.marcarAcumula(est.acumula);
      if (!acs.length) return;
      var t = RosterWork.escalasPainelLinhaAplicar.textosAcumulo(acs);
      el.acumula.querySelector('.escala-adicionar-acumula-texto').textContent = t.pergunta;
      el.acumula.querySelector('.escala-adicionar-acumula-sim').textContent = t.sim;
      el.acumula.querySelector('.escala-adicionar-acumula-nao').textContent = t.nao;
    }

    api.abrir(montar);
  }

  window.RosterWork.escalasPainelAdicionar = { abrir: abrir, lerGuarnicao: lerGuarnicao, desenharGuarnicao: desenharGuarnicao,
    notaViagem: notaViagem };
})();
