/* ============================================================
   ESCALAS — as escolhas do painel do dia: quem e onde
   Quem: os itens do campo de militar (o componente geral
   geral-combo-militar) para a vaga de uma função, vindos do banco
   (escala_dia_disponiveis com a vaga) e ajustados ao dia que o painel
   mostra, com o rascunho (comoNaTela: quem está aqui e onde), em
   grupos que abrem e fecham:
   de serviço na unidade, de serviço em outra unidade, de folga e,
   no fim, fechados e apagados, quem não pode, com o motivo. Embaixo
   de cada nome, uma frase por função, cada uma na sua linha
   ("ABTR-14462 · Condutor, das 08h às 08h"); de quem está de folga,
   só o que já ocupa parte do dia. Quem está de serviço leva à
   esquerda o ícone de origem (o lápis, o Remover e o Remanejar). Na
   vaga sem ninguém (o Pôr um militar aqui), o Quem cobre: as unidades
   de quem pode e, de uma unidade, quem está de serviço nela primeiro
   (aberto), os de folga (fechado, aberto só sem ninguém de serviço) e
   quem não pode (fechado); quem serve em outro pelotão fica na
   unidade onde serve no dia. Ali a lista é só de nomes: onde ele já
   está vai na dica ("Já está em:" e uma função por linha, também
   as dos outros pelotões no dia, com o pelotão na frente), como o
   que já ocupa o dia de quem está de folga e o motivo de quem a
   regra não deixa; quem não pode (o Condutor sem a CNH) fica com o
   motivo à vista. Quem só trabalha em outros pelotões nas horas da
   vaga fica de serviço no pelotão do primeiro serviço do dia e
   entra sem sair de lá (acumula: o aviso amarelo, acumulando).
   Onde: o posto e a função, cada um numa lista; a função traz a
   situação dela no horário ("vazia", "Sd. Godoy sai").
   Caixas de marcar: as respostas de várias escolhas de uma pergunta.
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  /* Chefe de Socorro e Oficial de Área são automáticos por normativa: não entram na lista de funções */
  var BLOQUEADAS = /^(chefe de socorro|oficial de área)$/i;

  function msg() { return RosterWork.mensagens.escala; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }
  function juntar(lista) { return lista.length > 1 ? lista.slice(0, -1).join(', ') + ' e ' + lista[lista.length - 1] : (lista[0] || ''); }
  function minuscula(t) { return t ? t.charAt(0).toLowerCase() + t.slice(1) : ''; }

  /* ---------- Quem ---------- */

  /* as funções de quem já está na escala aqui, em texto: ["Efetivo da ABT-01"] (cpf = de quem são, para o "Estagiário") */
  function lugares(funcoes, cpf) {
    var api = ed(), nomes = [];
    (funcoes || []).forEach(function (f) {
      var posto = api.acharPosto(f.viatura_id, f.instalacao_id);
      var t = posto ? api.funcaoNoPosto(f.funcao, posto, cpf) : msg().funcaoNoPosto(f.funcao, f.posto || '', true);
      if (nomes.indexOf(t) < 0) nomes.push(t);
    });
    return nomes;
  }

  /* a chave de um lugar (o posto e a função), a mesma no cartão da linha e no que ele muda no rascunho */
  function chaveLugar(tipo, id, funcao) { return tipo + ':' + id + '|' + funcao; }
  /* as mesmas funções, uma por lugar, para as caixas de marcar do Onde ele já está: [{ chave, texto ("ABTR-14462 ·
     Efetivo"), posto (o do painel, ou null de outra unidade), funcao, periodos }] */
  function lugaresItens(funcoes, cpf) {
    var api = ed(), itens = [], porChave = {};
    (funcoes || []).forEach(function (f) {
      var posto = api.acharPosto(f.viatura_id, f.instalacao_id);
      var chave = posto ? chaveLugar(posto.tipo, posto.id, f.funcao)
        : chaveLugar(f.viatura_id ? 'viatura' : 'instalacao', f.viatura_id || f.instalacao_id, f.funcao);
      var item = porChave[chave];
      if (!item) {
        var nome = posto ? RosterWork.escalasPainel.pecas.rotuloDaFuncao(posto, f.funcao, cpf) : f.funcao;
        item = porChave[chave] = { chave: chave, texto: msg().lugarNaLista(posto ? posto.nome : (f.posto || ''), nome),
          posto: posto, funcao: f.funcao, periodos: [] };
        itens.push(item);
      }
      item.periodos.push({ hi: f.hi, hf: f.hf });
    });
    return itens;
  }

  /* o motivo de quem não pode (ou de quem a regra não deixa), do código que o banco manda */
  function motivoTexto(c) {
    var mm = msg().seletorMotivo, mo = c.motivo || {};
    if (mo.codigo === 'regra') return mo.impedido ? mm.impedido : mm.regra(mo.alvo || mo.funcao);
    if (mo.codigo === 'cnh') return mm.cnh(mo.cnh);
    return '';
  }

  /* quem está de folga: a unidade e o que já ocupa o dia dele ("1ºPEL, extra das 08h às 02h"), ou o dia livre */
  function infoFolga(c) {
    var H = ed().horas;
    var ocupado = (c.ocupado || []).map(function (o) { return { hi: H.curta(o.hi), hf: H.curta(o.hf), tipo: o.tipo }; });
    var texto = c.assume ? msg().seletorAssume[c.assume] : ocupado.length ? msg().ocupadoNoDia(ocupado) : L().infoLivre;
    return (c.unidade ? c.unidade + ', ' : '') + minuscula(texto || '');
  }

  /* de serviço em outra unidade: as funções dele lá e a unidade ("Condutor da ABS-0055, 1ºPEL") */
  function infoOutra(c) {
    var fs = c.funcoes || [];
    var unidade = (fs[0] && fs[0].unidade) || c.unidade || '';
    var texto = fs.length ? juntar(lugares(fs, c.cpf)) : L().infoSemFuncao;
    return texto + (unidade ? ', ' + unidade : '');
  }

  /* o ícone de origem do serviço (o mesmo da linha do dia), pelo primeiro horário dele na unidade; sem serviço, nenhum */
  function iconeDe(janelas) {
    var H = ed().horas, icones = (RosterWork.escalasPainel && RosterWork.escalasPainel.pecas || {}).iconeOrigem || {};
    var j = (janelas || []).slice().sort(function (a, b) { return H.emMin(a.hi) - H.emMin(b.hi); })[0];
    return j ? (icones[j.origem] || icones.sistema || null) : null;
  }

  /* quem está de serviço numa unidade, no campo de militar: o ícone de origem e, à direita, só o horário
     ("Das 08h às 08h"). pm = o militar do picker da leitura do dia (disp = os horários dele lá) */
  function itemServico(pm) {
    var H = ed().horas;
    var janelas = (pm.disp || []).slice().sort(function (a, b) { return H.emMin(a.hi) - H.emMin(b.hi); });
    var texto = janelas.map(function (j) { return msg().dasAs(H.curta(j.hi), H.curta(j.hf)); }).join(' e ');
    return { cpf: pm.cpf, grad: pm.grad, nome: pm.nome, icone: iconeDe(janelas), janelas: janelas,
      info: texto.charAt(0).toUpperCase() + texto.slice(1) };
  }

  /* quem a regra do militar não deixa nesta cadeira (o "não pode"), ou o cadeado do dia (o Editar onde fica, o
     impedido): o administrador põe mesmo assim (com a regra, fica o aviso amarelo). Vai para o fim do grupo dele, com o
     motivo no lugar da informação (naDica: no lugar da dica, na lista só de nomes do Pôr um militar aqui) */
  function contraRegra(c) { return !!(c.motivo && c.motivo.codigo === 'regra'); }
  function regraPorUltimo(itens, naDica) {
    itens.forEach(function (x) {
      if (!contraRegra(x.c)) return;
      if (naDica) x.dica = motivoTexto(x.c); else x.info = motivoTexto(x.c);
    });
    return itens.filter(function (x) { return !contraRegra(x.c); }).concat(itens.filter(function (x) { return contraRegra(x.c); }));
  }

  /* o banco lê o dia gravado; quem ele manda de serviço aqui segue o que o painel mostra (o rascunho, já com a prévia):
     null = o rascunho tirou ele do dia; senão { mil, frases, info }, com as funções dele no painel. Sem o dia no painel, fica o
     que o banco mandou */
  /* as funções em frases, uma por função (cada uma na sua linha), na ordem das horas: "ABTR-14462 · Condutor,
     das 08h às 08h"; as partes da mesma função na mesma frase, e as seguidas juntas ("das 08h às 14h e das 20h às 08h").
     lista = [{ posto, funcao, hi, hf }] */
  function frasesDasFuncoes(lista) {
    var H = ed().horas, porFuncao = {}, ordem = [];
    lista.forEach(function (l) {
      var k = l.posto + '|' + l.funcao;
      if (!porFuncao[k]) { porFuncao[k] = { posto: l.posto, funcao: l.funcao, faixas: [] }; ordem.push(k); }
      porFuncao[k].faixas.push(H.faixa(l));
    });
    function inicio(f) { return H.emMin(f.periodos[0].hi); }
    return ordem.map(function (k) {
      var f = porFuncao[k];
      f.periodos = H.uniao(f.faixas).map(H.periodo);
      return f;
    }).sort(function (a, b) { return inicio(a) - inicio(b); }).map(function (f) {
      var horas = msg().dasAsVarios(f.periodos.map(function (p) { return { hi: H.curta(p.hi), hf: H.curta(p.hf) }; }));
      return msg().funcaoNaLista(f.posto, f.funcao, horas);
    });
  }
  /* as do militar no dia, pelo painel (a prévia) ou pela leitura dada */
  function frasesDoDia(cpf, dados) {
    var api = ed(), r = [];
    api.funcoesDoMilitar(cpf, dados).forEach(function (f) {
      var nome = RosterWork.escalasPainel.pecas.rotuloDaFuncao(f.posto, f.funcao, cpf);
      (f.periodos.length ? f.periodos : [{ hi: '08:00', hf: '08:00' }]).forEach(function (p) {
        r.push({ posto: f.posto.nome, funcao: nome, hi: p.hi, hf: p.hf });
      });
    });
    return frasesDasFuncoes(r);
  }
  /* as que o banco mandou (quem serve em outro pelotão) */
  function frasesDoBanco(funcoes) {
    return frasesDasFuncoes((funcoes || []).map(function (f) {
      return { posto: f.posto || '', funcao: f.funcao, hi: f.hi || '08:00', hf: f.hf || '08:00' };
    }));
  }
  /* as dele no dia nos outros pelotões, com o pelotão na frente: "2ºPEL · ABT-14935 · Efetivo, das 08h às 20h" */
  function frasesOutras(c) {
    return frasesDasFuncoes((c.outras_unidades || []).map(function (f) {
      return { posto: msg().lugarNaLista(f.unidade, f.posto || ''), funcao: f.funcao, hi: f.hi || '08:00', hf: f.hf || '08:00' };
    }));
  }

  function deServicoAqui(c) { return c.grupo !== 'folga' && c.grupo !== 'outro_pelotao'; }
  function naTela(c, dados) {
    var api = ed();
    if (!api.dados()) {
      var doBanco = c.grupo === 'sem_funcao' ? null : frasesDoBanco(c.funcoes);
      return { mil: null, frases: doBanco || [], info: doBanco ? doBanco.join('\n') : L().infoSemFuncao };
    }
    var mil = api.militarDoDia(c.cpf);
    if (!mil || !mil.janelas.length) return null;
    var frases = frasesDoDia(c.cpf, dados);
    return { mil: mil, frases: frases, info: frases.length ? frases.join('\n') : L().infoSemFuncao };
  }

  /* ---------- a lista do banco como a tela mostra o dia ---------- */

  /* o banco lê o dia gravado, e o painel mostra o dia com o rascunho (a prévia): a lista de quem pode sentar na vaga
     segue o painel. Quem o banco tem de serviço aqui e está de serviço nesta unidade no painel fica com as funções que o
     painel mostra nas horas da vaga; quem o banco tem aqui e o rascunho tirou do dia sai da lista. Quem o banco manda de
     folga ou de outro pelotão fica como veio (a hora livre ou a folga lançada nas horas da vaga, ou o serviço só lá).
     Sem o dia no painel, a lista do banco. vaga = a do pedido ({ viatura_id, instalacao_id, periodos }); dados = a prévia
     mais nova que a do painel (o Editar os militares aberto); sem ela, a do painel */
  function comoNaTela(resp, vaga, dados) {
    var d = dados || ed().dados();
    if (!d || !vaga) return resp || [];
    var aqui = {}, lista = [];
    (((d.picker || []).filter(function (u) { return u.editando; })[0] || {}).militares || []).forEach(function (m) {
      if ((m.disp || []).length) aqui[m.cpf] = true;
    });
    (resp || []).forEach(function (c) {
      if (aqui[c.cpf] && deServicoAqui(c)) {
        var fs = funcoesNaVaga(c.cpf, vaga, dados);
        var noPosto = fs.some(function (f) { return f.viatura_id === vaga.viatura_id && f.instalacao_id === vaga.instalacao_id; });
        lista.push(Object.assign({}, c, { grupo: !fs.length ? 'sem_funcao' : noPosto ? 'posto' : 'outro_posto', funcoes: fs }));
        return;
      }
      if (deServicoAqui(c)) return;
      lista.push(c);
    });
    return lista;
  }
  /* as funções dele no dia, como o painel mostra, cortadas nas horas da vaga, no formato das que o banco manda:
     [{ funcao, viatura_id, instalacao_id, posto, hi, hf }] */
  function funcoesNaVaga(cpf, vaga, dados) {
    var api = ed(), H = api.horas, janelas = (vaga.periodos || []).map(H.faixa), r = [];
    api.funcoesDoMilitar(cpf, dados).forEach(function (f) {
      var po = f.posto;
      (f.periodos.length ? f.periodos : [{ hi: '08:00', hf: '08:00' }]).forEach(function (p) {
        janelas.forEach(function (w) {
          var x = H.cruza(H.faixa(p), w);
          if (!x) return;
          var pr = H.periodo(x);
          r.push({ funcao: f.funcao, viatura_id: po.tipo === 'viatura' ? po.id : null,
            instalacao_id: po.tipo === 'instalacao' ? po.id : null, posto: po.nome, hi: pr.hi, hf: pr.hf });
        });
      });
    });
    return r;
  }

  /* a lista do banco em itens do campo de militar, com os títulos dos grupos; militar = quem está na linha (fica de
     fora). Cada item: { cpf, grad, nome, info, inativo, icone, c } (c = o militar da lista; resp já passou pelo
     comoNaTela). opcoes.soDoDia = só quem
     está de serviço aqui no dia (o lápis): sem quem está de folga e sem quem serve em outra unidade, cada um com o ícone
     de origem */
  function itensDaVaga(resp, militar, unidadeNome, opcoes) {
    var aqui = [], outra = [], folga = [], naoPodem = [];
    var soDoDia = !!(opcoes && opcoes.soDoDia);
    (resp || []).forEach(function (c) {
      if (militar && c.cpf === militar.cpf) return;
      var daqui = deServicoAqui(c), tela = daqui ? naTela(c) : null;
      if ((soDoDia && !daqui) || (daqui && !tela)) return;
      var item = { cpf: c.cpf, grad: c.grad, nome: c.nome, c: c };
      if (soDoDia) item.icone = tela.mil ? iconeDe(tela.mil.janelas) : null;
      if (!c.pode) { item.inativo = true; item.info = motivoTexto(c); naoPodem.push(item); return; }
      if (c.grupo === 'folga') { item.info = infoFolga(c); folga.push(item); return; }
      if (c.grupo === 'outro_pelotao') { item.info = infoOutra(c); outra.push(item); return; }
      item.info = tela.info;
      aqui.push(item);
    });
    var lista = [];
    function grupo(titulo, itens) { if (itens.length) lista = lista.concat([{ titulo: titulo }], regraPorUltimo(itens)); }
    grupo(L().grupoAqui(unidadeNome), aqui);
    grupo(L().grupoOutra, outra);
    grupo(L().grupoFolga, folga);
    grupo(L().grupoNaoPodem, naoPodem);
    return lista;
  }

  /* ---------- Quem cobre (o Pôr um militar aqui da vaga sem ninguém) ---------- */

  /* a unidade de quem pode cobrir: a dele, para quem está de folga; a do serviço no dia, para quem serve em outro
     pelotão (sem ela, a dele); senão, a do painel */
  function unidadeDe(c, uid) {
    if (c.grupo === 'outro_pelotao') return String(c.servico_unidade_id || c.unidade_id);
    return c.grupo === 'folga' ? String(c.unidade_id) : String(uid);
  }
  function nomeDaUnidadeDe(c) { return (c.grupo === 'outro_pelotao' && c.servico_unidade) || c.unidade || ''; }

  /* as unidades que têm alguém que pode cobrir a vaga, a do painel primeiro: [{ id, nome }] */
  function unidadesCobrir(resp, uid, unidadeNome) {
    var ja = {}, lista = [];
    (resp || []).forEach(function (c) {
      var id = unidadeDe(c, uid);
      if (!c.pode || ja[id]) return;
      ja[id] = true;
      lista.push({ id: id, nome: id === String(uid) ? unidadeNome : nomeDaUnidadeDe(c) });
    });
    return lista.sort(function (a, b) { return (a.id === String(uid) ? 0 : 1) - (b.id === String(uid) ? 0 : 1); });
  }

  /* a dica de quem está de folga, na unidade escolhida: o que ele já tem no dia, com o "Já está em:" (ou que vira o
     Chefe de Socorro); o dia todo livre fica sem dica */
  function dicaFolgaDia(c) {
    var H = ed().horas;
    var ocupado = (c.ocupado || []).map(function (o) { return { hi: H.curta(o.hi), hf: H.curta(o.hf), tipo: o.tipo }; });
    if (c.assume) return msg().seletorAssume[c.assume];
    return ocupado.length ? L().jaEstaEm([msg().ocupadoNoDia(ocupado)]) : '';
  }
  /* a dica de quem está de serviço: "Já está em:" e uma função por linha, as deste pelotão e depois as dos outros (com o
     pelotão na frente); sem função, o "Sem função" */
  function dicaOnde(frases, c) {
    var todas = frases.concat(frasesOutras(c));
    return todas.length ? L().jaEstaEm(todas) : L().infoSemFuncao;
  }

  /* a lista do Quem cobre de uma unidade: quem está de serviço nela primeiro (aberto: neste dia, na unidade do painel;
     nas outras, vem por remanejamento), os de folga (fechado, aberto só sem ninguém de serviço) e quem não pode
     (fechado, com o motivo à vista). Só o nome: o resto vai em item.dica. item.situacao =
     'folga' | 'dia' | 'outra' (o cartão faz cada um de um jeito; o treino acha o exemplo por ele). opcoes.todas = de
     qualquer unidade (o Estagiário, escalas-painel-linha-estagiario.js: a lista já vem só com os dele); opcoes.separar = de
     qualquer unidade, com quem está de serviço em outra num grupo próprio e, à direita do nome de quem é de fora, a unidade
     (o Editar os militares); opcoes.dados = a do comoNaTela */
  function itensCobrir(resp, unidadeId, uid, unidadeNome, opcoes) {
    var folga = [], servico = [], nao = [], outra = [], aqui = String(unidadeId) === String(uid), op = opcoes || {};
    (resp || []).forEach(function (c) {
      var deFora = unidadeDe(c, uid) !== String(unidadeId);
      if (!op.todas && !op.separar && deFora) return;
      var daqui = deServicoAqui(c), tela = daqui ? naTela(c, op.dados) : null;
      if (daqui && !tela) return;
      var item = { cpf: c.cpf, grad: c.grad, nome: c.nome, c: c };
      if (!c.pode) { item.inativo = true; item.info = motivoTexto(c); nao.push(item); return; }
      if (op.separar && deFora) { item.info = nomeDaUnidadeDe(c); item.deFora = true; }
      if (c.grupo === 'folga') { item.situacao = 'folga'; item.dica = dicaFolgaDia(c); folga.push(item); return; }
      if (c.grupo === 'outro_pelotao') {
        /* quem não cobre a vaga lá entra como quem já está de serviço neste dia: fica onde está e acumula */
        item.situacao = c.acumula ? 'dia' : 'outra';
        item.dica = dicaOnde(frasesDoBanco(c.funcoes), c);
        (op.separar ? outra : servico).push(item);
        return;
      }
      item.situacao = 'dia'; item.icone = tela.mil ? iconeDe(tela.mil.janelas) : null;
      item.dica = dicaOnde(tela.frases, c);
      servico.push(item);
    });
    var lista = [];
    function grupo(titulo, itens, aberto) { if (itens.length) lista = lista.concat([{ titulo: titulo, aberto: aberto }], regraPorUltimo(itens, true)); }
    grupo(aqui ? L().grupoNesteDia : L().grupoAqui(unidadeNome), servico, true);
    /* os de folga da unidade antes dos de fora */
    grupo(L().grupoFolga, folga.filter(function (x) { return !x.deFora; }).concat(folga.filter(function (x) { return x.deFora; })), !servico.length);
    grupo(L().grupoOutra, outra, false);
    grupo(L().grupoNaoPodem, nao, false);
    return lista;
  }

  /* o aviso amarelo de quem entra e trabalha em outra unidade nas horas do Horário: as horas de trabalho dele nas outras
     unidades (c.trabalha, do banco) e as das folgas lançadas lá que saem (ele volta ao serviço de lá), fora as que ele
     também trabalha nesta. periodos = o Horário; uid e unidadeNome = a unidade do painel. '' quando ele não acumula */
  function acumulando(c, periodos, uid, unidadeNome) {
    if (!c) return '';
    var H = ed().horas, meu = H.uniao((periodos || []).map(H.faixa)), aqui = [], horas = [], unidades = [unidadeNome];
    (c.trabalha || []).forEach(function (t) { if (String(t.unidade_id) === String(uid)) aqui.push(H.faixa(t)); });
    (c.trabalha || []).concat(c.folgas || []).forEach(function (t) {
      if (String(t.unidade_id) === String(uid)) return;
      var xs = [];
      meu.forEach(function (f) { var x = H.cruza(f, H.faixa(t)); if (x) xs.push(x); });
      xs = H.menos(H.uniao(xs), aqui);
      if (!xs.length) return;
      horas = horas.concat(xs);
      if (unidades.indexOf(t.unidade) < 0) unidades.push(t.unidade);
    });
    return horas.length ? L().acumulando(nomeDe(c), unidades, H.textoPeriodos(H.uniao(horas).map(H.periodo))) : '';
  }

  /* ---------- Onde ---------- */

  /* lugar = onde as duas listas entram; cfg = { postos, posto, funcao, situacao(posto, nomeFuncao) -> texto (opcional:
     o que acontece na função, embaixo do nome), aoMudar(posto, funcao) }. Devolve { valor() -> { posto, funcao } } */
  function onde(lugar, cfg) {
    lugar.textContent = '';
    var el = RosterWork.tpl('tpl-escala-onde');
    if (!el) return null;
    var est = { posto: cfg.posto || null, funcao: cfg.funcao || null };
    var dPosto = el.querySelector('.escala-onde-posto'), dFuncao = el.querySelector('.escala-onde-funcao');
    var vazioPosto = dPosto.querySelector('.campo-selecao-texto').textContent;
    var vazioFuncao = dFuncao.querySelector('.campo-selecao-texto').textContent;

    /* um item da lista */
    function item(menu, texto, situacao, aoEscolher) {
      var it = RosterWork.tpl('tpl-escala-onde-item');
      if (!it) return;
      it.querySelector('.escala-onde-item-nome').textContent = texto;
      it.querySelector('.escala-onde-item-situacao').textContent = situacao || '';
      it.addEventListener('click', aoEscolher);
      menu.appendChild(it);
    }
    function texto(dropdown, valor, vazio) {
      var t = dropdown.querySelector('.campo-selecao-texto');
      t.textContent = valor || vazio;
      t.classList.toggle('campo-selecao-texto--vazio', !valor);
    }
    /* a "Nova função" é o próximo lugar do posto, quando ele ainda cabe gente */
    function eNova(nome) {
      return !!(est.posto && est.posto.adicionar && nome === est.posto.adicionar.nome_funcao
        && !(est.posto.funcoes || []).some(function (f) { return f.nome === nome; }));
    }
    /* os nomes das funções do posto ("Efetivo", com a situação ao lado); a função que o posto ainda não tem é "Nova
       função: Efetivo" */
    var P = RosterWork.escalasPainel.pecas;
    function textoNova(nome) { return msg().novaFuncao(nome); }
    function desenhar() {
      /* as listas fecham (o menu de fora, quando os campos moram num menu, fica) */
      if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns(el);
      var menu = dFuncao.querySelector('.dropdown-menu');
      menu.textContent = '';
      if (est.posto) {
        var nomes = [];
        (est.posto.funcoes || []).forEach(function (f) { if (!BLOQUEADAS.test(f.nome) && nomes.indexOf(f.nome) < 0) nomes.push(f.nome); });
        nomes.forEach(function (nm) {
          item(menu, P.rotuloDaFuncao(est.posto, nm), cfg.situacao ? cfg.situacao(est.posto, nm) : '', function () { est.funcao = nm; mudou(); });
        });
        var nova = est.posto.adicionar && est.posto.adicionar.nome_funcao;
        if (nova && !est.posto.cheio && nomes.indexOf(nova) < 0) {
          item(menu, textoNova(nova), cfg.situacao ? cfg.situacao(est.posto, nova) : '', function () { est.funcao = nova; mudou(); });
        }
      }
      texto(dPosto, est.posto && est.posto.nome, vazioPosto);
      texto(dFuncao, est.funcao && (eNova(est.funcao) ? textoNova(est.funcao) : P.rotuloDaFuncao(est.posto, est.funcao)), vazioFuncao);
    }
    function mudou() { desenhar(); if (cfg.aoMudar) cfg.aoMudar(est.posto, est.funcao); }

    var menuPosto = dPosto.querySelector('.dropdown-menu');
    (cfg.postos || []).forEach(function (po) {
      item(menuPosto, po.nome, '', function () { est.posto = po; est.funcao = null; mudou(); });
    });
    lugar.appendChild(el);
    desenhar();
    return { valor: function () { return { posto: est.posto, funcao: est.funcao }; } };
  }

  /* ---------- Caixas de marcar ---------- */

  /* as caixas de marcar de uma pergunta (molde tpl-escala-marcar; De quais funções, os horários da extra, Quais partes
     saem, os dias do Cancelar a troca). itens = [{ texto, marcado, desligado, dica, destaque }]; aoMudar(marcados)
     recebe os índices marcados. Devolve marcar(indices), que acerta as marcas */
  function marcar(lugar, itens, aoMudar) {
    lugar.textContent = '';
    var botoes = [];
    function pintar(b, sim) {
      b.setAttribute('aria-checked', sim ? 'true' : 'false');
      b.querySelector('.caixa-selecao').classList.toggle('caixa-selecao--marcada', sim);
    }
    function marcados() {
      return botoes.map(function (b, i) { return b.getAttribute('aria-checked') === 'true' ? i : -1; }).filter(function (i) { return i >= 0; });
    }
    itens.forEach(function (it) {
      var b = RosterWork.tpl('tpl-escala-marcar');
      if (!b) return;
      b.querySelector('.escala-marcar-texto').textContent = it.texto;
      pintar(b, !!it.marcado);
      if (it.desligado) { b.disabled = true; if (it.dica) b.setAttribute('data-dica', it.dica); }
      if (it.destaque) b.classList.add('escala-marcar--destaque');
      b.addEventListener('click', function () {
        pintar(b, b.getAttribute('aria-checked') !== 'true');
        if (aoMudar) aoMudar(marcados());
      });
      lugar.appendChild(b);
      botoes.push(b);
    });
    return function (indices) { botoes.forEach(function (b, i) { pintar(b, indices.indexOf(i) >= 0); }); };
  }

  window.RosterWork.escalasPainelQuem = { itensDaVaga: itensDaVaga, itensCobrir: itensCobrir, unidadesCobrir: unidadesCobrir,
    itemServico: itemServico, iconeDe: iconeDe, lugares: lugares, lugaresItens: lugaresItens, chaveLugar: chaveLugar, onde: onde,
    marcar: marcar, nomeDe: nomeDe, comoNaTela: comoNaTela, acumulando: acumulando, unidadeDe: unidadeDe };
})();
