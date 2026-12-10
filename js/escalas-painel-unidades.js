/* ============================================================
   ESCALAS — o Editar em quais unidades fica (só admin)
   O item do menu do nome, na célula da grade e na linha do painel do
   dia, abre na caixa 2 (escalas-celula-editar-acoes.js; no painel, ao
   lado do menu da linha, escalas-painel-ao-lado-caixa.js); a mesma
   lista é a segunda pergunta do Remanejar militar
   (escalas-painel-remanejar.js), com quem foi escolhido lá. Em quais
   unidades da companhia ele fica naquele dia, cada uma com a caixa de
   marcar e o horário: a companhia em cima e, depois do traço, os
   pelotões, só as que você administra. Já vem marcado onde ele está
   (a leitura do dia, picker › unidades).
   Marcar põe ele na unidade, nas horas do serviço que ainda não têm
   unidade; sem nenhuma, no serviço todo, junto com as outras. Desmarcar
   tira (o selo Sai na que era dele). O horário da marcada abre o menu
   do horário (o do Editar onde fica, escalas-painel-funcoes-horario.js),
   que muda as horas só daquela unidade; no serviço pontual e na mudança
   de dia, ele fica travado: o serviço vai inteiro.
   No fim, em vermelho, a hora do serviço sem unidade (Sem unidade) e
   mais de três unidades ao mesmo tempo: o Salvar e o clique fora
   esperam. Cada mudança vai na hora ao rascunho do Dia
   (escalas-painel-editar.js › mudarUnidades). Só o serviço: a extra
   muda pelo Editar em quais unidades fica a extrajornada.
   API: RosterWork.escalasPainelUnidades
     pode(cpf, dados): ele está de serviço no dia e você administra
       todas as unidades dele e mais alguma da companhia (dados = a
       leitura do dia em que ele está; sem ela, a do painel)
     criar(cpf, pendurar, opcoes): monta a caixa; pendurar(el) põe ela
       na página. opcoes (o Remanejar militar): { dados (a leitura do
       dia em que ele está), nome, el (a lista já na página, sem o
       título próprio) }. Devolve { pelaMetade(), marcarFalta(), esc()
       (o Esc fecha só o menu do horário), fechar(modo) }
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var MAXIMO = 3;   // unidades ao mesmo tempo

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function FH() { return RosterWork.escalasPainelFuncoesHorario; }
  function msg() { return RosterWork.mensagens.escala; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function minutos(fs) { return fs.reduce(function (s, f) { return s + f[1] - f[0]; }, 0); }
  function faixas(periodos) { var H = ed().horas; return H.uniao((periodos || []).map(H.faixa)); }
  /* os horários se cruzam entre si */
  function sobrepostos(periodos) { return minutos(faixas(periodos)) !== minutos(periodos.map(ed().horas.faixa)); }

  /* ---------- as unidades ---------- */

  /* as unidades do serviço dele numa leitura do dia: [{ id, hi, hf, inteiro }] (a mesma unidade pode vir em mais de um horário) */
  function doMilitar(cpf, dados) {
    var r = [];
    ((dados || {}).picker || []).forEach(function (u) {
      (u.militares || []).forEach(function (m) { if (m.cpf === cpf && !r.length) r = m.unidades || []; });
    });
    return r;
  }
  function daUnidade(dele, id) { return dele.filter(function (x) { return Number(x.id) === id; }); }

  /* as unidades da companhia do dia que você administra: a companhia primeiro */
  function daCompanhia() {
    var d = ed().dados(), R = RosterWork.escalasPainelRemanejar;
    if (!d || !R) return [];
    var lista = R.unidadesDaCompanhia(d.contexto_id);
    function cia(u) { return String(u.unidade_id) === String(d.contexto_id); }
    return lista.filter(cia).concat(lista.filter(function (u) { return !cia(u); }));
  }

  function pode(cpf, dados) {
    var lista = daCompanhia(), dele = doMilitar(cpf, dados || ed().dados());
    return lista.length > 1 && dele.length > 0 && dele.every(function (x) {
      return lista.some(function (u) { return Number(u.unidade_id) === Number(x.id); });
    });
  }

  /* ---------- as contas ---------- */

  /* as horas dele na unidade, dentro do serviço */
  function horasDa(a, l) {
    var H = ed().horas, r = [];
    faixas(l.valido).forEach(function (f) {
      a.servico.forEach(function (s) { var x = H.cruza(f, s); if (x) r.push(x); });
    });
    return r;
  }
  function marcadas(a) { return a.linhas.filter(function (l) { return l.marcada; }); }
  /* as horas do serviço sem nenhuma unidade */
  function semUnidade(a) {
    var H = ed().horas, fs = [];
    marcadas(a).forEach(function (l) { fs = fs.concat(horasDa(a, l)); });
    return H.menos(a.servico, H.uniao(fs));
  }
  /* mais de três unidades ao mesmo tempo, em algum momento */
  function demais(a) {
    var das = marcadas(a).map(function (l) { return horasDa(a, l); });
    return das.some(function (fs) {
      return fs.some(function (f) {
        return das.filter(function (outras) { return outras.some(function (x) { return x[0] <= f[0] && f[0] < x[1]; }); }).length > MAXIMO;
      });
    });
  }
  function pelaMetade(a) { return semUnidade(a).length > 0 || demais(a); }

  /* em quais unidades ele fica e em que horas, para o banco e para comparar: [{ unidade, periodos }] */
  function escolha(linhas) {
    return linhas.map(function (l) { return { unidade: l.id, periodos: l.faixas.map(ed().horas.periodo) }; });
  }
  function daTela(a) {
    return escolha(marcadas(a).map(function (l) { return { id: l.id, faixas: horasDa(a, l) }; }).filter(function (l) { return l.faixas.length; }));
  }
  function daLeitura(a, dele) {
    return escolha(a.linhas.map(function (l) { return { id: l.id, faixas: faixas(daUnidade(dele, l.id)) }; }).filter(function (l) { return l.faixas.length; }));
  }

  /* ---------- o rascunho ---------- */

  /* a caixa de agora vai ao rascunho (a foto de quando ela abriu e as unidades como estão);
     com hora sem unidade, unidades demais ou horários que se cruzam, o Salvar espera */
  function aplicar(a) {
    var api = ed(), metade = pelaMetade(a), agora = daTela(a), marca = JSON.stringify(agora);
    var travado = metade || marcadas(a).some(function (l) { return sobrepostos(l.periodos); });
    var gravada = daLeitura(a, doMilitar(a.cpf, api.gravado()));
    var igual = marca === JSON.stringify(a.abertura);
    api.aoVivo(metade || igual ? null : function () {
      api.mudarUnidades(a.cpf, a.nome, agora.map(function (x) {
        var l = a.linhas.filter(function (y) { return y.id === x.unidade; })[0], fs = faixas(x.periodos);
        return { unidade: x.unidade, periodos: x.periodos, nome: l.nome,
          horas: JSON.stringify(fs) === JSON.stringify(a.servico) ? '' : api.horas.textoPeriodos(x.periodos) };
      }), marca === JSON.stringify(gravada));
    }, travado);
  }

  /* ---------- o desenho ---------- */

  function pintarHora(botao, periodos) {
    botao.textContent = '';
    periodos.forEach(function (p) { var h = RosterWork.escalasPainel.pecas.hora(p); if (h) botao.appendChild(h); });
  }

  /* uma unidade: a caixa de marcar com o nome e a cidade, mais apagada, e o horário (vazio na que ele não tem) */
  function montarLinha(a, l) {
    var it = RosterWork.tpl('tpl-escala-unidades-linha');
    if (!it) return null;
    RosterWork.escalasPainelQuem.marcar(it.querySelector('.escala-funcoes-caixa'), [{ texto: l.nome + ' ', marcado: l.marcada }], function (sim) {
      marcar(a, l, sim.length > 0);
    });
    var cidade = it.querySelector('.escala-remanejar-unidade-cidade');
    cidade.textContent = l.cidade;
    it.querySelector('.escala-marcar-texto').appendChild(cidade);
    var hora = it.querySelector('.escala-funcoes-hora'), muda = l.marcada && !a.inteiro;
    pintarHora(hora, l.periodos);
    hora.setAttribute('aria-label', L().unidadesHorario(l.nome));
    if (muda) hora.setAttribute('data-dica', L().funcoesHorarioDica);
    hora.disabled = !muda;
    hora.addEventListener('click', function () { abrirHorario(a, l); });
    it.classList.toggle('escala-funcoes-item--travada', l.marcada && a.inteiro);
    it.classList.toggle('escala-funcoes-item--dele', l.original.length > 0);
    l.el = it;
    return it;
  }

  /* o fim da lista, em vermelho: a hora do serviço sem unidade e as unidades demais */
  function desenharFim(a) {
    var H = ed().horas, sem = semUnidade(a), aviso = a.el.querySelector('.escala-unidades-aviso');
    a.fim.forEach(function (e) { e.remove(); });
    a.fim = [];
    if (sem.length) {
      var traco = RosterWork.tpl('tpl-escala-funcoes-grupo'), it = RosterWork.tpl('tpl-escala-funcoes-fixa');
      if (traco) { traco.querySelector('.escala-funcoes-grupo-titulo').classList.add('oculto'); a.fim.push(traco); }
      if (it) {
        it.classList.add('escala-funcoes-fixa--erro');
        it.querySelector('.escala-funcoes-fixa-texto').textContent = msg().semUnidadeRotulo;
        pintarHora(it.querySelector('.escala-funcoes-fixa-horas'), sem.map(H.periodo));
        a.fim.push(it);
      }
    }
    a.fim.forEach(function (e) { a.lista.appendChild(e); });
    var muitas = demais(a);
    aviso.textContent = muitas ? L().unidadesDemais : '';
    aviso.classList.toggle('oculto', !muitas);
    if (a.nota && !pelaMetade(a)) { a.nota.remove(); a.nota = null; }
  }

  /* a lista inteira; o menu do horário aberto fecha e o foco volta à mesma unidade */
  function desenhar(a) {
    if (FH()) FH().fechar();
    var foco = a.linhas.filter(function (l) { return l.el && l.el.contains(document.activeElement); })[0];
    a.lista.textContent = '';
    a.fim = [];
    a.linhas.forEach(function (l, i) {
      /* o traço entre a companhia e os pelotões */
      if (i && a.linhas[i - 1].companhia) {
        var traco = RosterWork.tpl('tpl-escala-funcoes-grupo');
        if (traco) { traco.querySelector('.escala-funcoes-grupo-titulo').classList.add('oculto'); a.lista.appendChild(traco); }
      }
      var it = montarLinha(a, l);
      if (it) a.lista.appendChild(it);
    });
    desenharFim(a);
    if (foco && foco.el) foco.el.querySelector('.escala-marcar').focus();
  }

  /* ---------- as escolhas ---------- */

  /* marcada: as horas que sobraram do serviço; sem nenhuma, o serviço todo. Desmarcada: a que era dele mostra o horário de
     antes, apagado */
  function marcar(a, l, sim) {
    var H = ed().horas, sobra = sim ? semUnidade(a) : [];
    l.marcada = sim;
    l.periodos = sim ? (sobra.length ? sobra : a.servico).map(H.periodo) : l.original.map(copiar);
    l.valido = l.periodos.map(copiar);
    aplicar(a);
    desenhar(a);
  }

  /* o horário de uma unidade: o menu do horário ao lado (o clique de novo no horário fecha, guardando) */
  function abrirHorario(a, l) {
    var F = FH(), H = ed().horas, botao = l.el && l.el.querySelector('.escala-funcoes-hora');
    if (!F || !botao) return;
    if (F.abertoEm(botao)) { F.fecharGuardando(); return; }
    F.abrir({
      botao: botao, linha: l.el, caixa: a.el.closest('.caixa-flutuante') || a.el,
      titulo: l.nome, periodos: l.periodos, servico: a.servico, opcoes: H.opcoesHoras(a.servico.map(H.periodo)),
      aoMudar: function (periodos) {
        l.periodos = periodos.map(copiar);
        if (!sobrepostos(periodos)) l.valido = periodos.map(copiar);
        pintarHora(botao, l.periodos);
        aplicar(a);
        desenharFim(a);
      }
    });
  }

  /* ---------- abrir e fechar ---------- */

  function criar(cpf, pendurar, opcoes) {
    var o = opcoes || {}, api = ed(), H = api.horas, dados = o.dados || api.dados(), el = o.el || RosterWork.tpl('tpl-escala-unidades');
    if (!el || !pode(cpf, dados)) return null;
    var dele = doMilitar(cpf, dados), mil = api.militarDoDia(cpf) || {};
    var a = { el: el, lista: el.querySelector('.escala-unidades-lista'), cpf: cpf, nome: o.nome || ((mil.grad || '') + ' ' + (mil.nome || '')).trim(),
      servico: faixas(dele), inteiro: dele.some(function (x) { return x.inteiro; }), linhas: [], fim: [], nota: null };
    a.linhas = daCompanhia().map(function (u) {
      var id = Number(u.unidade_id), periodos = faixas(daUnidade(dele, id)).map(H.periodo);
      return { id: id, nome: u.nome || '', cidade: u.cidade || '', companhia: String(id) === String(dados.contexto_id), marcada: periodos.length > 0,
        original: periodos, periodos: periodos.map(copiar), valido: periodos.map(copiar) };
    });
    a.abertura = daLeitura(a, dele);
    if (pendurar) pendurar(el);
    desenhar(a);
    return {
      pelaMetade: function () { return pelaMetade(a); },
      marcarFalta: function () { marcarFalta(a); },
      esc: escMenuHorario,
      fechar: function (modo) { aoFechar(a, modo); }
    };
  }

  /* o clique fora com o vermelho na tela: a frase de responder ou fechar embaixo (sai quando o vermelho sai) */
  function marcarFalta(a) {
    if (a.nota || !pelaMetade(a)) return;
    a.nota = RosterWork.tpl('tpl-escala-nota');
    if (!a.nota) return;
    a.nota.classList.add('nota--erro');
    a.nota.querySelector('.nota-texto').textContent = msg().responderOuDesistir;
    a.el.appendChild(a.nota);
  }

  /* ao fechar: o menu do horário fecha junto; o horário que se cruzava volta ao último que valia (fora o 'largar' e o
     'desistir', em que o dia volta a como estava) */
  function aoFechar(a, modo) {
    if (FH()) FH().fechar();
    if (modo === 'largar' || modo === 'desistir') return;
    var cruzam = marcadas(a).filter(function (l) { return sobrepostos(l.periodos); });
    if (!cruzam.length) return;
    cruzam.forEach(function (l) { l.periodos = l.valido.map(copiar); });
    aplicar(a);
  }

  /* o Esc com o menu do horário aberto fecha só ele */
  function escMenuHorario() {
    if (!FH() || !FH().aberto()) return false;
    FH().desistir();
    return true;
  }

  window.RosterWork.escalasPainelUnidades = { pode: pode, criar: criar };
})();
