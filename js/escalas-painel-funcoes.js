/* ============================================================
   ESCALAS — o Editar funções do menu da linha do Dia (só admin)
   O item Editar funções do menu da linha (o militar numa função, o
   Chefe de Socorro e o Oficial de Área na cadeira deles e o Sem
   função; e toda outra linha de militar de serviço, os blocos só para
   ver e o nome na célula, sempre no alto do menu, na parte do lugar;
   escalas-painel-linha-menu.js) abre, no clique, este
   menu ao lado do menu da linha, que fica aberto, com a linha dos
   campos na altura do item (no celular, embaixo do item, dentro do
   menu); no nome da célula da grade, o mesmo menu na caixa 2
   (escalas-celula-editar-acoes.js, pelo naCaixa):
   - Adicionar função: os campos Posto e Função
     (escalasPainelQuem.onde), sempre vazios; a lista da Função só com
     o nome de cada uma (sem quem já está nela). Escolhidos
     os dois, o banco confere se ele pode (escala_dia_disponiveis, com
     os pontinhos no campo Função): se pode, a função entra marcada na
     lista, nas horas em que ele está sem função (sem nenhuma, no
     serviço todo), e os campos voltam vazios; se não pode, o motivo
     fica em vermelho embaixo dos campos e nada entra. A função que ele
     já tem fica clara na lista, sem o clique, com a dica;
   - Onde ele já está: cada função dele com a caixa de marcar (todas
     marcadas ao abrir) e o horário, que abre o menu do horário dela
     (escalas-painel-funcoes-horario.js). A desmarcada leva o selo Sai e
     o aviso do posto que fica abaixo do mínimo sem ele; a adicionada
     agora, desmarcada, some. As funções especiais (o Chefe de Socorro
     e o Oficial de Área do posto dele e o Cabo de Dia, que a Central
     exibe) vêm com a caixa marcada e travada, com a dica do porquê, e o
     horário travado: não saem por aqui (o Cabo de Dia não conta como
     função: ele continua no posto dele); no fim, o Efetivo da viatura
     para onde vão as horas que o Condutor deixa e o Sem função, as
     horas do serviço sem nenhuma função, que acompanham cada mudança.
   Adicionar nunca tira ninguém: na função de um lugar já ocupada, os
   dois ficam. Cada mudança entra no rascunho ao vivo
   (escalas-painel-editar.js › aoVivo; o que ela faz,
   escalas-painel-linha-aplicar.js › aplicarFuncoes). O abrir e o
   fechar (o clique fora, o X e o Esc, que desistem, o clique de novo
   no item, a mudança como um passo só do desfazer) são os do menu ao lado
   (escalas-painel-ao-lado.js, o mesmo do Mudar onde fica do
   estagiário); ao fechar, o horário que se cruzava volta ao último
   que valia.
   API: RosterWork.escalasPainelFuncoes.abrir(cfg, item) (cfg = o da
   linha, item = o Editar funções); o fechar é o do menu ao lado
   (RosterWork.escalasPainelAoLado.fechar). naCaixa(cfg) devolve o
   mesmo menu para a caixa 2 da célula, que começa o rascunho ao vivo
   antes: { el, montar() (depois de el entrar na caixa), ocupado(),
   esc() (true quando o Esc fechou o menu do horário),
   fechar(modo) (antes de o rascunho ao vivo terminar) }.
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  /* Chefe de Socorro e Oficial de Área: a função especial vai sempre com quem a tem (a caixa marcada e travada) */
  var PAPEL = /^(chefe de socorro|oficial de área)$/i;
  /* no Onde ele já está, as funções especiais vêm no alto, na ordem do bloco, e as outras depois */
  var ORDEM_ESPECIAL = [/^oficial de área$/i, /^chefe de socorro$/i, /^cabo de dia$/i];

  /* o menu aberto: { cfg, item, el, cpf, nome, linhas, servico, pedido, naoPode, conferindo, campos, derivadas (as linhas
     só para ver do fim da lista) } */
  var aberto = null;

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function A() { return RosterWork.escalasPainelLinhaAplicar; }
  function Q() { return RosterWork.escalasPainelQuem; }
  function FH() { return RosterWork.escalasPainelFuncoesHorario; }
  function AL() { return RosterWork.escalasPainelAoLado; }
  function P() { return RosterWork.escalasPainel.pecas; }
  function msg() { return RosterWork.mensagens.escala; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function mesmoPosto(a, b) { return !!a && !!b && a.tipo === b.tipo && String(a.id) === String(b.id); }
  /* "Central · Rádio Op.": o posto e a função com os nomes abreviados (escalas-painel.js) */
  function lugarCurto(posto, funcao) { return msg().lugarNaLista(P().abreviarPosto(posto.nome), P().abreviarFuncao(funcao)); }

  /* ---------- as horas ---------- */

  function faixas(periodos) { var H = ed().horas; return H.uniao((periodos || []).map(H.faixa)); }
  function minutos(fs) { return fs.reduce(function (s, f) { return s + f[1] - f[0]; }, 0); }
  /* os horários de uma função se cruzam entre si */
  function sobrepostos(periodos) {
    var H = ed().horas, js = periodos.map(H.faixa);
    return minutos(H.uniao(js)) !== minutos(js);
  }
  /* a linha da função que ele deixa (desmarcada) ou que muda de horário */
  function mudouHora(l) { return JSON.stringify(faixas(l.valido)) !== JSON.stringify(faixas(l.original)); }

  /* o Condutor da viatura que deixa horas em que não fica com nenhuma outra função vai, nelas, para o Efetivo dela
     (escalas-painel-linha-aplicar.js › mudarHorario): [{ posto, faixas }] */
  function efetivoDoCondutor(a) {
    var H = ed().horas, r = [];
    a.linhas.forEach(function (l) {
      if (!l.m || !l.marcada || l.fixa || l.funcao !== 'Condutor' || l.posto.tipo !== 'viatura' || !mudouHora(l)) return;
      var deixa = H.menos(faixas(l.original), faixas(l.valido));
      var outras = [];
      a.linhas.forEach(function (x) { if (x !== l && x.m) outras = outras.concat(x.original.map(H.faixa)); });
      var horas = H.menos(deixa, H.uniao(outras));
      if (horas.length) r.push({ posto: l.posto, faixas: horas });
    });
    return r;
  }
  /* as horas do serviço dele sem nenhuma função (as marcadas, o papel e o Efetivo do Condutor) */
  function semFuncao(a) {
    var H = ed().horas, ocupadas = [];
    a.linhas.forEach(function (l) { if (l.marcada && !l.exibida) ocupadas = ocupadas.concat(l.valido.map(H.faixa)); });
    efetivoDoCondutor(a).forEach(function (e) { ocupadas = ocupadas.concat(e.faixas); });
    return H.menos(a.servico, H.uniao(ocupadas));
  }
  /* as horas da função que entra: as sem função; sem nenhuma, o serviço todo */
  function horasNovas(a) {
    var sem = semFuncao(a);
    return (sem.length ? sem : a.servico).map(ed().horas.periodo);
  }

  /* ---------- o que acontece ---------- */

  /* as horas em que ele continua no posto da linha l por outra função (marcada, nova ou o papel) */
  function ficaNoPosto(a, l) {
    var H = ed().horas, fs = [];
    a.linhas.forEach(function (x) { if (x !== l && x.marcada && mesmoPosto(x.posto, l.posto)) fs = fs.concat(x.valido.map(H.faixa)); });
    return H.uniao(fs);
  }
  /* o aviso do posto que fica abaixo do mínimo sem ele nas horas dadas (fora as em que ele continua lá) */
  function avisoMinimo(a, l, horas) {
    var resto = ed().horas.menos(horas, ficaNoPosto(a, l));
    var falta = resto.length ? A().abaixoDoMinimo(l.posto, resto, a.cpf) : null;
    return falta ? L().deixaAbaixoMinimo(l.posto.nome, P().postoFeminino(l.posto), falta.pessoas, falta.minimo, falta.saiDaEscala) : '';
  }
  /* o efeito do horário novo de uma função dele (o menu do horário): a função de um lugar que fica vazia nas horas que
     ele deixa e o posto que fica abaixo do mínimo (o Condutor da viatura vai para o Efetivo dela: o posto não perde) */
  function efeitoDoHorario(a, l, periodos) {
    var api = ed(), H = api.horas;
    if (!l.m || sobrepostos(periodos)) return '';
    var deixa = H.menos(faixas(l.original), faixas(periodos));
    if (!deixa.length) return '';
    var partes = [];
    if (!P().variosLugares(l.funcao)) {
      var vazio = H.menos(deixa, api.trechosComOutros(l.posto, l.funcao, a.cpf, [0, 1440]));
      if (vazio.length) partes.push(L().ficaVazioDas(api.funcaoNoPosto(l.funcao, l.posto, a.cpf), H.textoPeriodos(vazio.map(H.periodo))));
    }
    if (!(l.funcao === 'Condutor' && l.posto.tipo === 'viatura')) {
      var aviso = avisoMinimo(a, l, deixa);
      if (aviso) partes.push(aviso);
    }
    return partes.join(' ');
  }

  /* ---------- o rascunho ---------- */

  /* o menu de agora vai ao rascunho (a foto de quando abriu e as funções como estão); com horários que se cruzam, a
     função fica no último horário que valia e o Salvar espera */
  function aplicar(a) {
    var travado = a.linhas.some(function (l) { return l.marcada && !l.fixa && sobrepostos(l.periodos); });
    var linhas = a.linhas.filter(function (l) { return !l.fixa; }).map(function (l) {
      return { posto: l.posto, funcao: l.funcao, m: l.m, original: l.original.map(copiar), periodos: l.valido.map(copiar), marcada: l.marcada };
    });
    var papel = a.linhas.some(function (l) { return l.fixa && !l.exibida; });
    ed().aoVivo(function () { A().aplicarFuncoes(a.cpf, linhas, papel); }, travado);
  }

  /* ---------- o desenho ---------- */

  /* o foco que estava numa linha volta para a mesma peça dela depois de a lista se refazer */
  function focoNaLista(a) {
    var f = document.activeElement;
    var l = f && a.linhas.filter(function (x) { return x.el && x.el.contains(f); })[0];
    return l ? { l: l, hora: !!f.closest('.escala-funcoes-hora') } : null;
  }
  function voltarFoco(foco) {
    if (!foco || !foco.l.el || !foco.l.el.isConnected) return;
    var alvo = foco.hora ? foco.l.el.querySelector('.escala-funcoes-hora') : foco.l.el.querySelector('.escala-marcar');
    if (alvo && !alvo.disabled) alvo.focus();
  }

  /* o horário do botão da função (um ou mais "08h → 20h") */
  function pintarHora(botao, periodos) {
    botao.textContent = '';
    periodos.forEach(function (p) { var h = P().hora(p); if (h) botao.appendChild(h); });
  }

  /* uma função dele: a caixa de marcar (o molde tpl-escala-marcar, pelo escalasPainelQuem.marcar) e o horário. A função
     especial (l.fixa), marcada e travada, com a dica do porquê, e o horário travado */
  function montarLinha(a, l) {
    var it = RosterWork.tpl('tpl-escala-funcoes-linha');
    if (!it) return null;
    var texto = l.exibida ? P().abreviarFuncao(l.funcao) : lugarCurto(l.posto, P().rotuloDaFuncao(l.posto, l.funcao, a.cpf));
    var dica = !l.fixa ? null : /^cabo de dia$/i.test(l.funcao) ? L().funcoesEspecialCabo : L().funcoesEspecialMaisAntigo;
    Q().marcar(it.querySelector('.escala-funcoes-caixa'), [{ texto: texto, marcado: l.marcada, desligado: !!l.fixa, dica: dica }], function (marcados) {
      marcar(a, l, marcados.length > 0);
    });
    var hora = it.querySelector('.escala-funcoes-hora');
    pintarHora(hora, l.periodos);
    /* desmarcada, o horário fica desligado e sem a dica (o clique não faz nada); na função especial, também */
    var muda = l.marcada && !l.fixa;
    hora.setAttribute('aria-label', l.exibida ? texto : L().funcoesHorario(ed().funcaoNoPosto(l.funcao, l.posto, a.cpf)));
    if (muda) hora.setAttribute('data-dica', L().funcoesHorarioDica);
    hora.disabled = !muda;
    if (l.fixa) it.classList.add('escala-funcoes-item--travada');
    hora.addEventListener('click', function () { abrirHorario(a, l); });
    l.el = it;
    return it;
  }
  /* uma linha só para ver (o Efetivo do Condutor e o Sem função): o nome e o horário */
  function montarFixa(texto, periodos) {
    var it = RosterWork.tpl('tpl-escala-funcoes-fixa');
    if (!it) return null;
    it.querySelector('.escala-funcoes-fixa-texto').textContent = texto;
    var horas = it.querySelector('.escala-funcoes-fixa-horas');
    periodos.forEach(function (p) { var h = P().hora(p); if (h) horas.appendChild(h); });
    return it;
  }

  /* o aviso do mínimo embaixo de cada função desmarcada (um por posto, na primeira dele) */
  function pintarAvisos(a) {
    var feitos = {};
    a.linhas.forEach(function (l) {
      if (!l.el || l.fixa) return;
      var caixa = l.el.querySelector('.escala-funcoes-aviso'), texto = '';
      var chave = l.posto.tipo + ':' + l.posto.id;
      if (!l.marcada && l.m && !feitos[chave]) {
        texto = avisoMinimo(a, l, faixas(l.original));
        if (texto) feitos[chave] = true;
      }
      caixa.textContent = texto;
      caixa.classList.toggle('oculto', !texto);
    });
  }

  /* o fim da lista: o Efetivo do Condutor e o Sem função, refeitos a cada mudança de horas */
  function desenharDerivadas(a) {
    var H = ed().horas, lista = a.el.querySelector('.escala-funcoes-lista');
    a.derivadas.forEach(function (e) { e.remove(); });
    a.derivadas = [];
    efetivoDoCondutor(a).forEach(function (e) {
      var it = montarFixa(lugarCurto(e.posto, P().rotuloDaFuncao(e.posto, 'Efetivo', a.cpf)), e.faixas.map(H.periodo));
      if (it) a.derivadas.push(it);
    });
    var sem = semFuncao(a);
    if (sem.length) {
      var it = montarFixa(msg().semFuncaoRotulo, sem.map(H.periodo));
      if (it) { it.classList.add('escala-funcoes-fixa--sem'); a.derivadas.push(it); }
    }
    a.derivadas.forEach(function (e) { lista.appendChild(e); });
    pintarAvisos(a);
  }

  /* a lista inteira (a marca de uma função mudou ou entrou outra); o menu do horário aberto fecha */
  function desenhar(a) {
    if (FH()) FH().fechar();
    var foco = focoNaLista(a);
    var lista = a.el.querySelector('.escala-funcoes-lista');
    lista.textContent = '';
    a.derivadas = [];
    a.linhas.forEach(function (l) {
      var it = montarLinha(a, l);
      if (it) lista.appendChild(it);
    });
    desenharDerivadas(a);
    voltarFoco(foco);
  }

  /* o motivo de quem não pode na função escolhida, embaixo dos campos */
  function desenharNaoPode(a) {
    var c = a.el.querySelector('.escala-funcoes-nao-pode');
    c.textContent = a.naoPode;
    c.classList.toggle('oculto', !a.naoPode);
  }

  /* ---------- as escolhas ---------- */

  /* a caixa de uma função: desmarcada, ele sai dela (a adicionada agora some da lista); marcada de novo, ele volta */
  function marcar(a, l, sim) {
    if (aberto !== a) return;
    l.marcada = sim;
    if (!sim && !l.m) a.linhas.splice(a.linhas.indexOf(l), 1);
    aplicar(a);
    desenhar(a);
  }

  /* a dica da função que ele já tem (as da lista Onde ele já está, marcadas ou não): ela fica clara na lista da Função */
  function jaEsta(a, posto, nomeFuncao) {
    var tem = a.linhas.some(function (l) { return mesmoPosto(l.posto, posto) && l.funcao === nomeFuncao; });
    return tem ? L().funcoesJaEsta(a.nome) : '';
  }

  /* os campos Posto e Função, vazios */
  function montarCampos(a) {
    a.campos = Q().onde(a.el.querySelector('.escala-funcoes-campos'), {
      postos: (ed().dados() || {}).postos || [],
      curto: true,
      jaEsta: function (posto, nomeFuncao) { return jaEsta(a, posto, nomeFuncao); },
      aoMudar: function (posto, funcao) { escolher(a, posto, funcao); }
    });
  }

  /* a vaga no formato da leitura de quem pode entrar (escala_dia_disponiveis): ninguém sai */
  function vagaDe(posto, funcao, periodos) {
    return { viatura_id: posto.tipo === 'viatura' ? posto.id : null, instalacao_id: posto.tipo === 'instalacao' ? posto.id : null,
      funcao: funcao, periodos: periodos.map(copiar), cpf: null };
  }

  /* o posto e a função escolhidos (a que ele já tem não se escolhe): o banco confere se ele pode */
  function escolher(a, posto, funcao) {
    if (aberto !== a) return;
    a.naoPode = '';
    desenharNaoPode(a);
    if (!posto || !funcao) return;
    var api = ed();
    var periodos = horasNovas(a), meu = ++a.pedido;
    var botao = a.el.querySelector('.escala-onde-funcao .campo-selecao');
    var unidadeNome = (((api.dados() || {}).picker || []).filter(function (u) { return u.editando; })[0] || {}).unidade_nome || '';
    a.conferindo = true;
    if (botao) RosterWork.iniciarCarregando(botao);
    var vaga = vagaDe(posto, funcao, periodos);
    RosterWork.escalasDados.disponiveis(api.unidadeId(), api.iso(), api.unidadeId(), vaga).then(function (resp) {
      if (botao) RosterWork.pararCarregando(botao);
      a.conferindo = false;
      if (aberto !== a || meu !== a.pedido) return;
      if (!resp) { RosterWork.avisar({ tipo: 'erro', mensagem: RosterWork.falha.frase(msg().falhaCarregar) }); return; }
      /* quem está aqui no dia, como o painel mostra (quem o rascunho pôs no dia também) */
      var item = Q().itensDaVaga(Q().comoNaTela(resp, vaga), null, unidadeNome, { soDoDia: true }).filter(function (i) { return i.cpf === a.cpf; })[0];
      if (!item || item.inativo || !item.c) {
        a.naoPode = L().naoPodeFuncao(a.nome, (item && item.info) || '');
        desenharNaoPode(a);
        return;
      }
      a.linhas.push({ posto: posto, funcao: funcao, m: null, original: [], periodos: periodos, valido: periodos.map(copiar), marcada: true });
      montarCampos(a);
      aplicar(a);
      desenhar(a);
    });
  }

  /* o horário de uma função: o menu do horário ao lado (o clique de novo no horário fecha, guardando) */
  function abrirHorario(a, l) {
    var F = FH(), botao = l.el && l.el.querySelector('.escala-funcoes-hora');
    if (!F || !botao || aberto !== a) return;
    if (F.abertoEm(botao)) { F.fecharGuardando(); return; }
    var api = ed(), H = api.horas, mil = api.militarDoDia(a.cpf);
    F.abrir({
      /* na caixa 2 da célula, colado nela (a moldura é a caixa) */
      botao: botao, linha: l.el, caixa: a.el.closest('.caixa-flutuante') || a.el,
      titulo: api.funcaoNoPosto(l.funcao, l.posto, a.cpf, true),
      periodos: l.periodos,
      servico: a.servico,
      opcoes: H.opcoesHoras(mil && mil.janelas.length ? mil.janelas : null),
      efeito: function (periodos) { return efeitoDoHorario(a, l, periodos); },
      aoMudar: function (periodos) {
        if (aberto !== a) return;
        l.periodos = periodos.map(copiar);
        if (!sobrepostos(periodos)) l.valido = periodos.map(copiar);
        pintarHora(botao, l.periodos);
        aplicar(a);
        desenharDerivadas(a);
      }
    });
  }

  /* ---------- abrir e fechar (o menu ao lado: escalas-painel-ao-lado.js) ---------- */

  /* o menu de um militar: as funções dele no dia, na ordem da lista (cada linha da lista é uma: a mesma função em dois
     horários, com alguém no meio, vem duas vezes) e, depois, as funções especiais que a Central exibe e que não são de um
     posto dele (o Cabo de Dia) */
  function novo(cfg, item) {
    var api = ed(), m = cfg && cfg.militar, el = RosterWork.tpl('tpl-escala-funcoes');
    if (!m || !el) return null;
    var mil = api.militarDoDia(m.cpf), H = api.horas;
    var servico = H.uniao(((mil && mil.janelas) || []).map(H.faixa));
    var a = { cfg: cfg, item: item, el: el, cpf: m.cpf, nome: nomeDe(m), linhas: [], derivadas: [],
      servico: servico.length ? servico : [[0, 1440]], pedido: 0, naoPode: '', conferindo: false };
    api.funcoesDoMilitar(m.cpf).forEach(function (e) {
      var periodos = (e.periodos || []).map(copiar);
      a.linhas.push({ posto: e.posto, funcao: e.funcao, m: e.m, original: periodos, periodos: periodos.map(copiar),
        valido: periodos.map(copiar), marcada: true, fixa: PAPEL.test(e.funcao) });
    });
    ((api.dados() || {}).postos || []).forEach(function (po) {
      (po.exibir || []).forEach(function (x) {
        var nome = P().abreviarFuncao(x.nome);
        if (x.depois || a.linhas.some(function (l) { return P().abreviarFuncao(l.funcao) === nome; })) return;
        (x.militares || []).forEach(function (em) {
          if (em.cpf !== m.cpf) return;
          var periodos = (em.periodos || []).map(copiar);
          a.linhas.push({ posto: null, funcao: x.nome, m: null, original: periodos, periodos: periodos.map(copiar),
            valido: periodos.map(copiar), marcada: true, fixa: true, exibida: true });
        });
      });
    });
    a.linhas.sort(function (x, y) { return ordemEspecial(x) - ordemEspecial(y); });
    return a;
  }

  /* a posição da linha no Onde ele já está: a da função especial no bloco; as outras, depois, na ordem em que vieram */
  function ordemEspecial(l) {
    for (var i = 0; l.fixa && i < ORDEM_ESPECIAL.length; i++) if (ORDEM_ESPECIAL[i].test(l.funcao)) return i;
    return ORDEM_ESPECIAL.length;
  }

  function abrir(cfg, item) {
    var a = item ? novo(cfg, item) : null;
    if (!a) return;
    /* a linha dos campos na altura do item */
    AL().abrir(item, a.el, {
      alinhar: a.el.querySelector('.escala-funcoes-campos'),
      montar: function () { montar(a); },
      ocupado: function () { return a.conferindo; },
      esc: function () { return escMenuHorario(); },
      aoFechar: function (modo) { aoFechar(a, modo); }
    });
  }

  /* o mesmo menu na caixa 2 da célula da grade (escalas-celula-editar-acoes.js), que começa o rascunho ao vivo antes e
     fecha a caixa (o clique fora guarda; o X e o Esc desistem) */
  function naCaixa(cfg) {
    var a = novo(cfg, null);
    if (!a) return null;
    return {
      el: a.el,
      montar: function () { montar(a); },
      ocupado: function () { return a.conferindo; },
      esc: function () { return escMenuHorario(); },
      fechar: function (modo) { aoFechar(a, modo); }
    };
  }

  function montar(a) {
    aberto = a;
    montarCampos(a);
    desenhar(a);
  }

  /* ao fechar: o menu do horário fecha junto; o horário que se cruzava volta ao último que valia (fora o 'largar', que
     sai sem guardar, e o 'desistir', em que o dia volta a como estava quando ele abriu) */
  function aoFechar(a, modo) {
    if (FH()) FH().fechar();
    if (aberto === a) aberto = null;
    a.pedido++;
    if (modo === 'largar' || modo === 'desistir') return;
    var pela = a.linhas.filter(function (l) { return sobrepostos(l.periodos); });
    if (pela.length) {
      pela.forEach(function (l) { l.periodos = l.valido.map(copiar); });
      aplicar(a);
    }
  }

  /* o Esc com o menu do horário aberto fecha só ele, desistindo do horário (o foco volta ao horário da função) */
  function escMenuHorario() {
    if (!FH() || !FH().aberto()) return false;
    FH().desistir();
    return true;
  }

  window.RosterWork.escalasPainelFuncoes = { abrir: abrir, naCaixa: naCaixa };
})();
