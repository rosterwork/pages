/* ============================================================
   ESCALAS — o Adicionar estagiário do dia vazio da grade dos
   estagiários (só admin) e as peças da caixa 2 dos Adicionar
   - abrir({ cpf, estagiario: true }): o dia vazio da grade dos
     estagiários (escalas-painel-editar.js › abrirMenuPedido) abre
     esta sub-tela do painel do dia, já com ele, no estágio dele.
     Caixas de pergunta, uma depois da outra e só as que valem (Guia
     visual › Ações e perguntas): o Estágio em cima
     (escalas-estagio-posto.js › estagio), Quem entra (o campo de
     militar, geral-combo-militar, só com quem participa do estágio
     escolhido e tem horas livres no dia), o horário só com os
     campos e o Posto (o rodízio ou os postos escolhidos,
     escalas-estagio-posto.js › criar). Escolhido o estagiário, se o
     filtro da Escala esconde os estagiários, ele volta a mostrar.
     Sem botão próprio: a resposta completa entra no rascunho ao vivo
     (escalas-painel-editar.js › aoVivo), e o horário em conflito
     deixa o Salvar desligado. Nada grava até o Salvar do rodapé
     largo (escalas-painel-salvar.js).
   - lerGuarnicao e desenharGuarnicao: o Adicionar à guarnição da
     caixa 2 (escalas-celula-editar-acoes.js › naGuarnicao), na grade
     e no painel do dia.
   - notaViagem: a nota vermelha da autorização de viagem nos
     Adicionar da caixa 2.
   Os outros Adicionar abrem na caixa 2 da grade e, no painel do dia,
   ao lado do menu (escalas-painel-ao-lado-caixa.js). As listas de
   quem entra ficam em escalas-painel-adicionar-listas.js.
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var conta = 0;   // nome único para o campo de cada abertura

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

  /* ---------- na guarnição do dia (a caixa 2 da grade e a do painel do dia usam a mesma peça) ---------- */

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

  /* o Adicionar estagiário já com ele (o dia vazio da grade dos estagiários): opcoes.cpf = quem vem escolhido, no estágio
     dele */
  function abrir(opcoes) {
    var api = ed(), H = api.horas;
    if (!api.dados()) return;
    var iso = api.iso(), uid = api.unidadeId();
    var est = { item: null, mil: null, periodos: [] };
    var el = {}, pedido = 0, combo = null, livres = null;
    var preset = (opcoes && opcoes.cpf) || null;            // quem já vem escolhido (uma vez só)
    /* os estágios da unidade no dia, o escolhido (o primeiro) e o Posto de quem entra */
    var estagios = (api.dados() || {}).estagios_unidade || [];
    est.estagio = estagios.length ? estagios[0].id : null;
    var posto = null;
    function estagioEscolhido() { return estagios.filter(function (e) { return String(e.id) === String(est.estagio); })[0] || null; }

    /* a lista: só quem participa do estágio escolhido, com o nome dele em cima (de qualquer lotação) */
    function preencher() {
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
        if (livres) preencher();
        atualizar();
      } });
    }
    /* só quem participa de um estágio desta unidade no dia */
    function doEstagio(r) {
      var ids = estagios.map(function (e) { return String(e.id); });
      return r.filter(function (m) { return !!m.estagio && ids.indexOf(String(m.estagio_id)) >= 0; });
    }
    /* quem já vem escolhido: o estágio dele e ele no campo, com as horas livres (sem horas livres no dia, nada) */
    function escolherPreset() {
      var cpf = preset;
      preset = null;
      if (!cpf || !livres) return;
      var achado = null;
      listas().unidadesDia(livres).some(function (u) {
        achado = listas().dia(livres, u.id).filter(function (x) { return x.cpf === cpf; })[0] || null;
        return !!achado;
      });
      if (!achado) return;
      if (achado.m.estagio_id != null) { est.estagio = achado.m.estagio_id; desenharEstagio(); }
      preencher();
      escolher(achado);
      combo.mostrarAtual();   // o campo mostra quem já veio escolhido
    }

    function carregar() {
      var meu = ++pedido;
      est.item = null; est.mil = null; livres = null;
      combo.habilitar(false);
      combo.definir(L().carregando, true);
      RosterWork.escalasDados.disponiveis(uid, iso, uid).then(function (r) {
        if (meu !== pedido || !el.combo.isConnected) return;
        if (!r) { combo.definir(msg().falhaCarregar, true); RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.falha.frase(msg().falhaCarregar) }); return; }
        livres = doEstagio(r);
        preencher();
        escolherPreset();
      });
    }

    function escolher(item) {
      var m = item.m;
      est.item = item; est.mil = m;
      /* o estagiário escolhido aparece na grade, mesmo com o filtro escondendo os estagiários */
      if (RosterWork.escalasFiltros && RosterWork.escalasFiltros.mostrarSituacao) RosterWork.escalasFiltros.mostrarSituacao('estagio');
      est.periodos = (m.livres || []).length ? m.livres.map(function (l) { return { hi: l.hi, hf: l.hf }; }) : [{ hi: '08:00', hf: '08:00' }];
      /* o Posto de novo, no rodízio */
      posto = RosterWork.escalasEstagioPosto.criar(el.postoLugar, { linhas: m.estagio_funcoes || [], dados: api.dados(),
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

    function montar(corpo) {
      var tela = RosterWork.tpl('tpl-escala-adicionar');
      if (!tela) return;
      var q = function (s) { return tela.querySelector(s); };
      el = {
        combo: q('.escala-adicionar-combo'), assume: q('.escala-adicionar-assume'), viagem: q('.escala-adicionar-viagem'),
        horario: q('.escala-adicionar-horario'), periodos: q('.escala-adicionar-periodos'),
        estagio: q('.escala-adicionar-estagio'), posto: q('.escala-adicionar-posto'), postoLugar: q('.escala-adicionar-posto-lugar')
      };
      var inp = el.combo.querySelector('input');
      inp.id = 'escala-adicionar-campo-' + (++conta);
      combo = RosterWork.comboMilitar.criar(inp, el.combo.querySelector('.dropdown-menu'), {
        atual: function () { return est.item; },
        aoEscolher: escolher,
        textos: { semNinguem: L().ninguemDisponivel, filtroVazio: msg().ninguemEncontrado }
      });
      /* o Estágio em cima */
      desenharEstagio();
      corpo.appendChild(tela);
      carregar();
      atualizar();
    }

    /* ---------- desenho ---------- */

    function mostra(caixa, sim) { caixa.classList.toggle('oculto', !sim); }

    function atualizar() {
      if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns();
      var m = est.mil;
      mostra(el.horario, false);
      mostra(el.posto, false);
      nota(el.assume, m && m.assume ? (m.assume === 'chefe_socorro' ? msg().assumeChefe : msg().assumeOficial)(nomeDe(m), '') : '');
      notaViagem(el.viagem, m);
      if (!m) { api.aoVivo(null, false); return; }
      desenharEntrada(m);
    }

    /* os horários escolhidos se cruzam entre si */
    function sobrepostos() {
      var js = janelas(), soma = function (l) { return l.reduce(function (s, w) { return s + w[1] - w[0]; }, 0); };
      return soma(H.uniao(js)) !== soma(js);
    }

    function desenharEntrada(m) {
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
      var conflito = est.periodos.some(emConflito) || sobrepoe;

      /* o Posto (sem o banco de horas: as horas do estagiário são só registro); com ele respondido e sem conflito, ele
         entra no rascunho com os postos escolhidos (o rodízio não guarda nada) */
      mostra(el.posto, true);
      var pronto = !!posto && !posto.falta() && !conflito;
      api.aoVivo(pronto ? function () {
        var indices = posto.indices();
        api.aplicarColocacao({ cpf: m.cpf, periodos: est.periodos, sistema: true, refazer: true, pontual: { contabilizar: false } });
        RosterWork.escalasEstagioPosto.aplicar(m.cpf, indices, m.estagio_funcoes || [], api.dados());
      } : null, !pronto);
    }

    api.abrir(montar);
  }

  window.RosterWork.escalasPainelAdicionar = { abrir: abrir, lerGuarnicao: lerGuarnicao, desenharGuarnicao: desenharGuarnicao,
    notaViagem: notaViagem };
})();
