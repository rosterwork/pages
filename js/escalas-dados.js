/* ============================================================
   ESCALAS — camada de dados (leitura do banco)
   Só chama as RPCs e entrega os dados prontos para a tela. Toda a
   lógica (mescla automático + manuais, fusão de faixas, cobertura,
   vãos, conflitos) fica no BANCO — princípio do projeto: lógica
   inteligente no Supabase; o frontend só exibe e edita.
   Depois do Salvar que relê a grade inteira, o dia salvo vem com o
   dado real, nunca com a cópia guardada velha (os dias certos).
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  /* grade do mês (RPC ler_escala_mes): por unidade×dia devolve militares + fora + cobertura +
     erro (por hora, para o gráfico: 0 verde, 1 vermelho, 2 amarelo). A RPC entrega { unidade: { dia: {...} } };
     aqui só reorganizamos nas tabelas que o render consome. Quem está fora da escala (os operacionais sem guarnição)
     fica à parte: só a Escala o mostra, no fim da célula. Usa a leitura já começada pelo deslize
     do mês (celular) quando é a do mesmo pedido */
  function carregar(unidadesIds, inicio, fim, opcoes) {
    var ids = (unidadesIds || []).map(Number);
    /* com mudança do painel do dia esperando o Salvar, o mês como vai ficar */
    var previa = lerPrevia('ler_escala_mes', { p_unidade_ids: ids, p_inicio: inicio, p_fim: fim }, !!(opcoes && opcoes.daTela && !opcoes.semAviso));
    if (previa) return comRegras(previa.then(function (grade) { if (!grade) throw new Error('falha'); return reorganizar(grade); }), lerRegras(inicio, fim));
    /* as grades pedem com daTela: o dia que ainda vai mudar vem da cópia guardada, marcado, e a tela sai na hora; quem
       não pede (a célula depois do Salvar, a impressão) lê o dado real. A leitura antecipada (o deslize) já vem com as
       regras */
    var daTela = !!(opcoes && opcoes.daTela);
    var antecipada = daTela && RosterWork.deslizar && RosterWork.deslizar.usarAntecipada(chaveMes(ids, inicio, fim));
    return antecipada || comRegras(buscarMes(ids, inicio, fim, daTela, !!(opcoes && opcoes.semAviso)), lerRegras(inicio, fim));
  }

  /* as regras do militar nos dias do período (RPC ler_escala_regras: o escudo e a dica da linha, só na Escala), lidas junto
     com a grade; a que falha deixa a grade sair sem o escudo */
  function lerRegras(inicio, fim) {
    var C = RosterWork.escalasCelula, D = RosterWork.escalasCelulaDica;
    if (!C || !D || !D.ligada()) return null;
    return RosterWork.apiFetch('/rest/v1/rpc/ler_escala_regras', { metodo: 'POST', corpo: { p_inicio: inicio, p_fim: fim } })
      .then(function (r) { if (!r.ok) throw new Error('falha'); return r.json(); })
      .then(function (lista) { C.guardarRegras(inicio, fim, lista); }, function () { C.guardarRegras(inicio, fim, []); });
  }

  /* a grade sai com as regras do período já guardadas: o escudo aparece junto com ela */
  function comRegras(leitura, regras) {
    return regras ? Promise.all([leitura, regras]).then(function (r) { return r[0]; }) : leitura;
  }

  /* o deslize do mês (geral-deslizar.js): o dedo passou do ponto, a leitura do mês vizinho (com as regras) já começa */
  function antecipar(unidadesIds, inicio, fim) {
    var ids = (unidadesIds || []).map(Number);
    if (RosterWork.deslizar) RosterWork.deslizar.antecipar(chaveMes(ids, inicio, fim), function () {
      return comRegras(buscarMes(ids, inicio, fim, true), lerRegras(inicio, fim));
    });
  }

  function chaveMes(ids, inicio, fim) { return 'ler_escala_mes|' + ids.join(',') + '|' + inicio + '|' + fim; }

  function buscarMes(ids, inicio, fim, daTela, semAviso) {
    /* a grade lida de novo: as leituras guardadas saem (as leituras guardadas, abaixo); na releitura sozinha dos dias que
       ficaram prontos (semAviso), não: só esses dias mudaram, e as deles já saíram (esquecerDias) */
    if (!semAviso) esquecerGuardados();
    var corpo = { p_unidade_ids: ids, p_inicio: inicio, p_fim: fim };
    /* no treino, o exemplo roda num ensaio do banco e tem de aparecer: sempre o dado real */
    if (daTela && !(RosterWork.treino && RosterWork.treino.ligado())) corpo.p_aceita_copia = true;
    return RosterWork.apiFetch('/rest/v1/rpc/ler_escala_mes', { metodo: 'POST', corpo: corpo })
      .then(function (r) { if (!r.ok) throw new Error('falha'); return r.json(); })   // falha rejeita: o render mostra erro em vez de grade vazia falsa
      .then(function (grade) { return daTela ? comCertos(grade || {}, ids, inicio, fim) : grade; })
      .then(function (grade) {
        var r = reorganizar(grade || {});
        /* os dias que vieram da cópia guardada: a mesma leitura que os traz diz quais são */
        if (daTela && !semAviso && RosterWork.escalaAtualizando) RosterWork.escalaAtualizando.receberGrade(r.atualizando);
        return r;
      });
  }

  /* { unidade: { dia: { militares, fora, cobertura, erro, oficial, estagiarios } } } -> quatro mapas por unidade/dia (também a
     escala que vem com o mês da Extrajornada) e o Oficial de Área de cada dia ({ dia: {grad, nome} | null }; o mesmo em
     todas as unidades da companhia; o dia sem a chave não tem escala). Os militares vêm na ordem dos grupos da célula
     (escalas-celula-grupos.js); a chave "saidas" (quem saiu da guarnição) fica de lado: ele aparece no Fora da escala */
  function reorganizar(grade) {
    var militares = {}, fora = {}, cobertura = {}, erro = {}, atualizando = [], oficial = {};
    /* quem está de serviço e de extra no mesmo horário: a nota da Escala lê cada leitura (escalas-extra-servico.js) */
    if (RosterWork.escalaExtraServico) RosterWork.escalaExtraServico.anotar(grade);
    /* o sobreaviso da companhia de cada dia: a célula o desenha no lugar dele (escalas-celula-sobreaviso.js) */
    if (RosterWork.escalasCelulaSobreaviso) RosterWork.escalasCelulaSobreaviso.guardar(grade);
    /* a Operação Verão de cada dia: a página Op. Verão a desenha na célula e no título (op-verao-celula.js) */
    if (RosterWork.opVeraoCelula) RosterWork.opVeraoCelula.guardar(grade);
    /* os estagiários que não são efetivo de cada hora: a dica da faixa os mostra embaixo dos militares (escalas-celula.js) */
    if (RosterWork.escalasCelula) RosterWork.escalasCelula.guardarEstagiarios(grade);
    /* a ordem dos militares na célula de cada dia: a das listas do menu do dia (escalas-celula-servico-dia.js) */
    if (RosterWork.escalasCelulaServicoDia) RosterWork.escalasCelulaServicoDia.guardar(grade);
    Object.keys(grade).forEach(function (uid) {
      militares[uid] = {}; fora[uid] = {}; cobertura[uid] = {}; erro[uid] = {};
      var dias = grade[uid] || {};
      Object.keys(dias).forEach(function (iso) {
        var c = dias[iso] || {};
        militares[uid][iso] = c.militares || [];
        /* quem tem autorização de viagem no dia (a chave "viagens") vai com o Fora da escala: a célula põe no grupo dela */
        fora[uid][iso] = (c.fora || []).concat(c.viagens || []);
        cobertura[uid][iso] = c.cobertura || [];
        erro[uid][iso] = c.erro || [];
        if (c.atualizando) atualizando.push(uid + '|' + iso);
        /* o Oficial de Área do dia (o da faixa das 08h) e, quando a leitura traz, todos os do dia com o horário (todos) */
        if (Object.prototype.hasOwnProperty.call(c, 'oficial') && !Object.prototype.hasOwnProperty.call(oficial, iso)) {
          oficial[iso] = c.oficial && c.oficiais ? Object.assign({}, c.oficial, { todos: c.oficiais }) : c.oficial;
        }
      });
    });
    return { militares: militares, fora: fora, cobertura: cobertura, erro: erro, atualizando: atualizando, oficial: oficial };
  }

  /* grade do modo Militares (RPC ler_escala_militares): por unidade, a lista de militares
     (grad, nome, ordenados por antiguidade) e, por dia, o estado (serviço + períodos / afastado).
     A RPC entrega { unidade: { militares: [...] } } pronto para o render. estagiarios (o Militares da página Estágios):
     só quem participa dos estágios em vigor, cada um com o estagio_id, e a lista estagios de cada unidade */
  function carregarMilitares(unidadesIds, inicio, fim, estagiarios) {
    var ids = (unidadesIds || []).map(Number);
    var args = { p_unidade_ids: ids, p_inicio: inicio, p_fim: fim };
    if (estagiarios) args.p_estagiarios = true;
    var previa = lerPrevia('ler_escala_militares', args, true);
    if (previa) return previa.then(function (grade) { if (!grade) throw new Error('falha'); return grade; });
    return RosterWork.apiFetch('/rest/v1/rpc/ler_escala_militares', {
      metodo: 'POST', corpo: args
    })
      .then(function (r) { if (!r.ok) throw new Error('falha'); return r.json(); })   // falha rejeita: o render mostra erro em vez de grade vazia falsa
      .then(function (grade) { return grade || {}; });
  }

  /* ONDE de um militar num dia (RPC ler_militar_dia): as funções que ele exerce em todo o
     contexto (auto + manuais), com posto, origem e períodos — cobre também reforço em posto de
     outra unidade. Devolve um array (vazio = de serviço sem função) ou null em falha. */
  function lerMilitarDia(cpf, iso) {
    var corpo = { p_cpf: String(cpf), p_data: iso };
    /* no dia que o rascunho toca, como ele deixa o dia (a porta única, abaixo) */
    return comRascunho('ler_militar_dia', corpo, iso, function () {
      return RosterWork.apiFetch('/rest/v1/rpc/ler_militar_dia', { metodo: 'POST', corpo: corpo })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
    });
  }

  /* distribuição de um dia (RPC ler_distribuicao_dia): automático + manuais (e o rascunho,
     quando editando). Sem rascunho = salvo (modo Ver); com rascunho = simulação (modo Editar). */
  function lerDistribuicaoDia(unidadeId, iso, rascunho) {
    if (rascunho == null) return lerGuardado(chaveDia(unidadeId, iso), 'ler_distribuicao_dia', corpoDia(unidadeId, iso));
    var corpo = corpoDia(unidadeId, iso);
    corpo.p_rascunho = rascunho;
    return emDados(buscarTexto('ler_distribuicao_dia', corpo));
  }
  /* o dia de outra unidade como o rascunho deixa (o Remanejar militar, o Pôr um militar aqui com alguém de lá):
     no dia que o rascunho toca, do ensaio (a porta única, abaixo); nos outros, o gravado. null em falha */
  function lerDiaComRascunho(unidadeId, iso) {
    return comRascunho('ler_distribuicao_dia', corpoDia(unidadeId, iso), iso, function () { return lerDistribuicaoDia(unidadeId, iso); });
  }
  /* o dia de várias unidades de uma vez (o Remanejar militar): { unidade: o dia dela }, num ensaio só no dia que
     o rascunho toca. null em falha de qualquer uma */
  function lerDiasComRascunho(unidadesIds, iso) {
    var ids = (unidadesIds || []).map(Number);
    return comRascunho('dias_das_unidades', { p_unidade_ids: ids, p_data: iso }, iso, function () {
      return Promise.all(ids.map(function (id) { return lerDistribuicaoDia(id, iso); })).then(function (ds) {
        if (ds.some(function (d) { return !d; })) return null;
        var r = {};
        ids.forEach(function (id, i) { r[id] = ds[i]; });
        return r;
      });
    });
  }
  function corpoDia(unidadeId, iso) { return { p_unidade_id: Number(unidadeId), p_data: iso }; }

  /* a resposta como texto (null em falha), e o texto como dados (cada um com a sua cópia) */
  function buscarTexto(rpc, corpo) {
    return RosterWork.apiFetch('/rest/v1/rpc/' + rpc, { metodo: 'POST', corpo: corpo })
      .then(function (r) { return r.ok ? r.text() : null; })
      .catch(function () { return null; });
  }
  function emDados(texto) {
    return texto.then(function (t) { try { return t ? JSON.parse(t) : null; } catch (e) { return null; } });
  }

  /* ---- as leituras guardadas (a caixa da célula abre na hora) ----
     O dia sem rascunho e as listas da caixa 2 da célula (quem pode entrar no dia, sem a vaga, e quem pode entrar na
     guarnição) ficam guardados por pouco tempo: o mouse parado na célula da grade começa a leitura do dia antes do clique
     (adiantarDia, escalas-celula-adiantar.js), a caixa 1 do pelotão a das listas (adiantarListas), e quem pede a mesma
     leitura depois (a caixa, o painel) usa a que está em curso ou a que já chegou, cada um com a sua cópia. Saem com 1
     minuto, em qualquer Salvar e quando a grade é lida de novo (a entrada, o mês, o Salvar, o Cancelar); quando a grade se
     atualiza sozinha ("Atualizando a escala"), saem só as do dia que mudou (esquecerDias, escalas-atualizando.js); a falha
     não fica. No treino, nada fica guardado */
  var GUARDA_MS = 60000;
  var guardados = {};          // 'leitura|unidade|dia...' -> { em (quando começou), texto (a Promise do texto) }
  var adiantando = false;      // a leitura do dia pelo mouse em curso: uma por vez
  var adiantarDepois = null;   // o último dia pedido enquanto ela corria: [unidade, dia]

  function guardavel() { return !(RosterWork.treino && RosterWork.treino.ligado()); }
  function chaveDia(unidadeId, iso) { return 'dia|' + Number(unidadeId) + '|' + iso; }
  function guardado(chave) {
    var g = guardados[chave];
    return g && performance.now() - g.em < GUARDA_MS ? g : null;
  }
  function esquecerGuardados() { guardados = {}; adiantarDepois = null; junta = null; comRascunhoGuardadas = {}; extrasDoEnsaio = null; }
  /* os dias que mudaram sozinhos (alguém mudou, saíram da fila do recálculo ou a cópia ficou pronta): as leituras guardadas
     deles saem, em todas as unidades (a conta do dia é da companhia inteira). chaves = ['unidade|dia'] */
  function esquecerDias(chaves) {
    var datas = {};
    (chaves || []).forEach(function (k) { datas[String(k).split('|')[1]] = true; });
    Object.keys(guardados).forEach(function (g) { if (datas[g.split('|')[2]]) delete guardados[g]; });
  }

  function textoGuardado(chave, rpc, corpo) {
    var g = guardado(chave);
    if (g) return g.texto;
    var item = { em: performance.now(), texto: null };
    item.texto = buscarTexto(rpc, corpo).then(function (t) {
      if (t == null && guardados[chave] === item) delete guardados[chave];
      return t;
    });
    guardados[chave] = item;
    return item.texto;
  }
  function lerGuardado(chave, rpc, corpo) { return emDados(guardavel() ? textoGuardado(chave, rpc, corpo) : buscarTexto(rpc, corpo)); }

  /* o dia começa a ser lido antes do clique: o aperto do mouse na hora; o mouse parado e o dedo (que pode só rolar a
     grade), um por vez, e o último pedido enquanto um corre vai depois dele */
  function adiantarDia(unidadeId, iso, agora) {
    var chave = chaveDia(unidadeId, iso);
    if (!guardavel() || guardado(chave)) return;
    if (agora) { textoGuardado(chave, 'ler_distribuicao_dia', corpoDia(unidadeId, iso)); return; }
    if (adiantando) { adiantarDepois = [unidadeId, iso]; return; }
    adiantando = true;
    textoGuardado(chave, 'ler_distribuicao_dia', corpoDia(unidadeId, iso)).then(function () {
      adiantando = false;
      var proximo = adiantarDepois;
      adiantarDepois = null;
      if (proximo) adiantarDia(proximo[0], proximo[1]);
    });
  }

  /* as listas da caixa 2 do pelotão, lidas quando a caixa 1 aparece (escalas-celula-editar-acoes.js): quais =
     { disponiveis (o serviço do dia e os estagiários), guarnicao (a guarnição) } */
  function adiantarListas(unidadeId, iso, quais) {
    if (!guardavel()) return;
    if (quais.disponiveis) disponiveis(unidadeId, iso, unidadeId, null, false, true, true);
    if (quais.guarnicao) continuosListar(unidadeId, iso, true);
  }
  window.addEventListener('rosterwork_escala_salva', esquecerGuardados);
  window.addEventListener('rosterwork_escala_recarregar', esquecerGuardados);

  /* ---- os dias certos depois do Salvar ----
     O Salvar que relê a grade inteira (o Dia que refaz os dias seguintes, a extra mexida na célula) deixa a cópia
     guardada do dia salvo velha até a tarefa de cada minuto refazê-la, e a grade relida mostraria o dia como era antes.
     Por isso, no Salvar, o dia salvo é lido com o dado real (sem a cópia), em todas as unidades dele na tela
     (escalas-painel-salvar.js), e a grade que aceita a cópia o põe no lugar do da cópia antes de desenhar (buscarMes).
     Ele vale até a cópia ficar pronta (esquecerCertos, escalas-atualizando.js) ou por 2 minutos; a leitura que falha
     deixa a cópia. No treino, nada: o treino já lê o dado real */
  var CERTO_MS = 120000;
  var certos = {};   // 'AAAA-MM-DD' -> { ids, em (quando começou), texto (a Promise do texto da leitura real) }

  function lerCerto(unidadesIds, iso) {
    if (!guardavel() || !unidadesIds || !unidadesIds.length) return;
    var ids = unidadesIds.map(Number);
    certos[iso] = { ids: ids, em: performance.now(), texto: buscarTexto('ler_escala_mes', { p_unidade_ids: ids, p_inicio: iso, p_fim: iso }) };
  }

  /* a cópia do dia ficou pronta: ele sai dos dias certos (chaves = ['unidade|dia']; a cópia é da companhia toda no dia) */
  function esquecerCertos(chaves) {
    (chaves || []).forEach(function (k) { delete certos[String(k).split('|')[1]]; });
  }

  /* os dias certos do período lido no lugar dos da cópia: grade = { unidade: { dia: {...} } }, como o banco entrega */
  function comCertos(grade, ids, inicio, fim) {
    var agora = performance.now();
    var dias = Object.keys(certos).filter(function (iso) {
      if (agora - certos[iso].em >= CERTO_MS) { delete certos[iso]; return false; }
      return iso >= inicio && iso <= fim;
    });
    if (!dias.length) return grade;
    return Promise.all(dias.map(function (iso) {
      var certo = certos[iso];
      return emDados(certo.texto).then(function (real) {
        if (!real) return;
        certo.ids.forEach(function (uid) {
          if (ids.indexOf(uid) < 0 || !real[uid] || !real[uid][iso]) return;
          if (!grade[uid]) grade[uid] = {};
          grade[uid][iso] = real[uid][iso];
        });
      });
    })).then(function () { return grade; });
  }

  /* os dias que ainda podem mudar (RPC escala_dias_atualizando): [{ unidade, data, fila, so_sem }], fila = ainda vai ser
     refeito (senão, já foi e só falta a cópia guardada); com comSem (quem usa a escala sem as extras: a Extrajornada e a
     Falta de gente), também o dia em que só falta a parte sem as extras (so_sem); null em falha */
  function lerDiasAtualizando(ids, inicio, fim, comSem) {
    var corpo = { p_unidade_ids: ids, p_inicio: inicio, p_fim: fim };
    if (comSem) corpo.p_com_sem = true;
    return RosterWork.apiFetch('/rest/v1/rpc/escala_dias_atualizando', { metodo: 'POST', corpo: corpo })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  /* o dia aberto passa na frente da fila do recálculo (RPC escala_dia_na_frente): o banco refaz um pedaço dos dias da
     unidade até ele por pedido; { pronto } ou null em falha */
  function diaNaFrente(unidadeId, iso) {
    return RosterWork.apiFetch('/rest/v1/rpc/escala_dia_na_frente', { metodo: 'POST', corpo: { p_unidade_id: Number(unidadeId), p_dia: iso } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  /* alterações manuais do dia de uma unidade (RPC escala_alteracoes_dia): [{ autor, criado_em, resumo }]
     do mais novo ao mais antigo; null em falha (o rodapé então não aparece) */
  function lerAlteracoesDia(unidadeId, iso) {
    return RosterWork.apiFetch('/rest/v1/rpc/escala_alteracoes_dia', { metodo: 'POST', corpo: { p_unidade_id: Number(unidadeId), p_data: iso } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  /* impressão (PDF): a escala do período para as unidades marcadas, como no modo Dia
     ({unidades, dias}); o painel pede em blocos pequenos. null = falha */
  function lerImpressao(ids, inicio, fim) {
    return RosterWork.apiFetch('/rest/v1/rpc/escala_impressao', { metodo: 'POST', corpo: { p_unidade_ids: ids, p_inicio: inicio, p_fim: fim } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  /* impressão: dias do período com erro grave nas unidades marcadas ([{data, unidade_id, unidade}]). null = falha */
  function lerImpressaoErros(ids, inicio, fim) {
    return RosterWork.apiFetch('/rest/v1/rpc/escala_impressao_erros', { metodo: 'POST', corpo: { p_unidade_ids: ids, p_inicio: inicio, p_fim: fim } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  /* Lançar no SYSBM: a escala de um pelotão no dia, já nas linhas do SYSBM
     ({ok, data, unidade, funcoes_roster, linhas, avisos} ou {ok:false, erro}). null = falha */
  function lerSysbm(unidadeId, iso) {
    return RosterWork.apiFetch('/rest/v1/rpc/escala_sysbm', { metodo: 'POST', corpo: { p_unidade_id: Number(unidadeId), p_data: iso } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  /* o termo do envio ao SYSBM: a situação de quem está logado ({versao_atual, versao_ciente, pendente})
     e a ciência da versão que a tela mostrou ({success, log} ou {success:false, error}). null = falha */
  function sysbmTermo() {
    return RosterWork.rpc('sysbm_termo_situacao')
      .then(function (r) { return (r && r.success) ? r : null; })
      .catch(function () { return null; });
  }

  function sysbmDarCiencia(unidadeId, versao) {
    return RosterWork.rpc('sysbm_dar_ciencia', { p_unidade_id: Number(unidadeId), p_versao: versao })
      .catch(function () { return null; });
  }

  /* a prévia das telas (RPC escala_previa): com mudança do painel do dia esperando o Salvar (o Dia, o Ciclo, a
     Extrajornada, os afastamentos mexidos e as trocas canceladas na grade; escalas-painel-salvar.js), a leitura pedida já com o rascunho (o banco roda o Salvar num ensaio e desfaz
     tudo, nada é gravado). leitura = ler_escala_mes, ler_escala_militares, escala_dia_arvore, escala_minha_calendario,
     escala_guarnicoes_listar (a aba Guarnições) ou
     ler_distribuicao_dia (o painel do dia, com erro_simulacao e erro_parte na recusa); as listas, o painel do militar, os
     erros e o porquê e o dia de outra unidade vêm pela porta comRascunho (abaixo). Sem mudança, devolve null (a tela lê
     como sempre); a promessa resolve no mesmo que a leitura devolve, ou null em falha.
     Uma prévia por vez: cada uma segura a escala da companhia no banco até terminar, e duas juntas fariam fila lá dentro,
     gastando o tempo-limite de cada pedido. A próxima espera aqui; o pedido igual que ainda espera dá lugar ao mais novo e
     recebe a resposta dele. soAMaisNova: a grade da tela, em que só vale o último período pedido (quem pediu antes já
     desistiu, pelo latest-wins). Sem resposta em LIMITE_PREVIA_MS (um pouco mais que os 60 s que a escala_previa tem no
     banco), a fila anda */
  var LIMITE_PREVIA_MS = 65000;
  var previaNoAr = null;
  var previasEsperando = [];   // { chave, corpo, avisar: [o resolver de cada pedido], chegou: [quem guarda o que veio junto] }

  function lerPrevia(leitura, args, soAMaisNova) {
    var corpo = corpoPrevia(leitura, args);
    if (!corpo) return null;
    var juntas = previaJunta(leitura, args, corpo);
    if (juntas) return juntas;
    if (soAMaisNova) {
      var comDia = previaDoPeriodo(leitura, args, corpo);
      if (comDia) return comDia;
    }
    return enfileirar(soAMaisNova ? leitura : leitura + '|' + JSON.stringify(args || {}), corpo);
  }

  /* a grade da tela relê o período inteiro com a prévia (a mudança que mexe em muitos dias: os afastamentos, a
     Extrajornada ou as guarnições) e o dia aberto está nele: o mesmo ensaio traz o dia (escala_previa › dia_e_grade
     com o período), e o painel do dia (ou a caixa da célula) recebe a metade dele pelo aviso rosterwork_escala_previa_dia,
     sem um ensaio a mais. Se a leitura junta falha, a grade pede sozinha. null: não é o caso */
  function previaDoPeriodo(leitura, args, corpo) {
    var iso = corpo.p_data, ids = ((args && args.p_unidade_ids) || []).map(Number);
    if (leitura !== 'ler_escala_mes' || !ids.length || !args.p_inicio || !args.p_fim || args.p_inicio === args.p_fim
        || iso < args.p_inicio || args.p_fim < iso) return null;
    /* o porquê das linhas vem junto (os erros do período inteiro pesam: cada grade pede os dos dias tocados, à parte) */
    var pedido = enfileirar('dia_e_grade_periodo', Object.assign({}, corpo, { p_leitura: 'dia_e_grade',
      p_args: { p_unidade_ids: ids, p_inicio: args.p_inicio, p_fim: args.p_fim, p_com: ['motivos'] } }), guardarExtras);
    var dia = pedido.then(function (r) { return r && r.dia ? r.dia : null; });
    window.dispatchEvent(new CustomEvent('rosterwork_escala_previa_dia', { detail: { unidadeId: corpo.p_unidade_id, iso: iso, pedido: dia } }));
    /* a grade tem de trazer o período (o banco de antes da leitura junta com o período devolve só o dia): sem ele, a grade
       pede sozinha */
    return pedido.then(function (r) {
      var temPeriodo = r && r.grade && Object.keys(r.grade).some(function (u) {
        return !!(r.grade[u] && r.grade[u][args.p_inicio] && r.grade[u][args.p_fim]);
      });
      return temPeriodo ? r.grade : enfileirar(leitura, corpo);
    });
  }

  /* o painel do dia (ou a célula) e o dia na grade com o mesmo rascunho: o ensaio roda uma vez só (escala_previa ›
     dia_e_grade), e a metade que ninguém pediu ainda fica guardada para quem pedir depois com o mesmo rascunho (a grade
     meio segundo depois do clique; a célula ao fechar a caixa). Se a leitura junta falha, cada uma é pedida sozinha.
     null: não é o caso (a grade não mostra o dia, ou lê mais de um dia) */
  var junta = null;   // { chave, dia, grade: as promessas das duas metades }
  function previaJunta(leitura, args, corpo) {
    var iso = corpo.p_data, ids, D = RosterWork.escalasDiaNaGrade;
    if (leitura === 'ler_distribuicao_dia') ids = D && D.unidadesDoDia ? D.unidadesDoDia(iso) : [];
    else if (leitura === 'ler_escala_mes' && args && args.p_inicio === iso && args.p_fim === iso) ids = (args.p_unidade_ids || []).map(Number);
    else return null;
    if (!ids.length) return null;
    ids = ids.slice().sort(function (a, b) { return a - b; });
    var chave = JSON.stringify([corpo.p_unidade_id, iso, corpo.p_dia, corpo.p_ciclo, corpo.p_extra || null, corpo.p_dias || null,
      corpo.p_afastamentos || null, corpo.p_trocas || null, ids]);
    if (!junta || junta.chave !== chave) {
      /* os erros da dica e da cor dos nomes e o porquê das linhas do dia vêm no mesmo ensaio (escalas-celula-erros.js e
         escalas-celula-dica.js, pelo errosMes e pelo motivos) */
      var pedido = enfileirar('dia_e_grade', Object.assign({}, corpo, { p_leitura: 'dia_e_grade',
        p_args: { p_unidade_ids: ids, p_com: ['erros', 'motivos'] } }), guardarExtras);
      junta = { chave: chave,
        dia: pedido.then(function (r) { return r && r.dia ? r.dia : null; }),
        grade: pedido.then(function (r) { return r && r.grade ? r.grade : null; }) };
      /* a grade relê o dia antes do painel (a resposta aberta na caixa da célula): o painel aberto no dia recebe a metade
         dele pelo mesmo aviso, sem um ensaio a mais (daGrade: escalas-painel-editar.js decide se a lista se refaz) */
      if (leitura === 'ler_escala_mes') {
        window.dispatchEvent(new CustomEvent('rosterwork_escala_previa_dia',
          { detail: { unidadeId: corpo.p_unidade_id, iso: iso, pedido: junta.dia, daGrade: true } }));
      }
    }
    var parte = leitura === 'ler_distribuicao_dia' ? junta.dia : junta.grade;
    return parte.then(function (r) { return r || enfileirar(leitura + '|' + JSON.stringify(args || {}), corpo); });
  }

  /* a fila das prévias: uma no banco por vez; o pedido igual que ainda espera dá lugar ao mais novo. aoChegar(dados,
     corpo): com a resposta, antes de quem pediu, e com o corpo que foi de fato ao banco (o mais novo) */
  function enfileirar(chave, corpo, aoChegar) {
    return new Promise(function (resolver) {
      var igual = previasEsperando.filter(function (x) { return x.chave === chave; })[0];
      if (igual) { igual.corpo = corpo; igual.avisar.push(resolver); }
      else previasEsperando.push(igual = { chave: chave, corpo: corpo, avisar: [resolver], chegou: [] });
      if (aoChegar) igual.chegou.push(aoChegar);
      proximaPrevia();
    });
  }
  function proximaPrevia() {
    if (previaNoAr || !previasEsperando.length) return;
    var vez = previaNoAr = previasEsperando.shift();
    var limite = setTimeout(function () { liberarPrevia(vez); }, LIMITE_PREVIA_MS);
    RosterWork.apiFetch('/rest/v1/rpc/escala_previa', { metodo: 'POST', corpo: vez.corpo })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (dados) {
        clearTimeout(limite);
        vez.chegou.forEach(function (fn) { fn(dados, vez.corpo); });
        vez.avisar.forEach(function (resolver) { resolver(dados); });
        liberarPrevia(vez);
      });
  }
  function liberarPrevia(vez) {
    if (previaNoAr !== vez) return;
    previaNoAr = null;
    proximaPrevia();
  }
  /* o corpo do pedido da prévia (null sem mudança): para quem chama a RPC por conta própria (a árvore do modo Dia). Vai só o
     que mexe no que se lê: até o último dia da grade pedida (ou do calendário da troca), ou até o dia aberto (o painel, a
     célula, a árvore) */
  function corpoPrevia(leitura, args) {
    var ate = (leitura === 'ler_escala_mes' || leitura === 'fn_trocas_varias_dias') && args && args.p_fim ? args.p_fim : null;
    var S = RosterWork.escalasPainelSalvar, p = S && S.paraPrevia(ate);
    if (!p) return null;
    var corpo = { p_unidade_id: Number(p.unidadeId), p_data: p.iso, p_dia: p.dia, p_ciclo: p.ciclo,
      p_leitura: leitura, p_args: args || {} };
    if (p.extra) corpo.p_extra = p.extra;
    if (p.dias && p.dias.length) corpo.p_dias = p.dias;   // os outros dias com mudança (o rascunho de vários dias)
    if (p.afastamentos && p.afastamentos.length) corpo.p_afastamentos = p.afastamentos;   // os afastamentos mexidos na grade
    if (p.trocas && p.trocas.length) corpo.p_trocas = p.trocas;   // as trocas canceladas na grade
    return corpo;
  }

  /* ---- a leitura como a tela mostra o dia (a porta única do rascunho) ----
     No dia que uma mudança pendente toca (escalas-painel-salvar.js › tocaODia: a mesma data em qualquer unidade, os dias
     do Ciclo e dos afastamentos mexidos), as listas, o dia de outra unidade, o painel do militar, os erros e o porquê
     vêm do ensaio com o rascunho (escala_previa, a leitura pedida em p_leitura), nunca do gravado; nos outros dias, a
     leitura de sempre (comum). A mesma leitura com o mesmo rascunho fica guardada (reabrir a lista é na hora) até a
     grade ser lida de novo ou um Salvar. opcoes.adiantar: a leitura feita antes do clique (o menu da linha, a caixa 1
     da célula), que só entra com a fila das prévias vazia, para nunca atrasar a do clique (devolve null quando não entra) */
  var comRascunhoGuardadas = {};   // o corpo do ensaio -> a Promise da resposta
  function comRascunho(leitura, args, iso, comum, opcoes) {
    var S = RosterWork.escalasPainelSalvar;
    var corpo = S && S.tocaODia && S.tocaODia(iso) ? corpoPrevia(leitura, args) : null;
    if (!corpo) return comum();
    var chave = JSON.stringify(corpo);
    if (comRascunhoGuardadas[chave]) return comRascunhoGuardadas[chave].then(copiaDe);
    if (opcoes && opcoes.adiantar && (previaNoAr || previasEsperando.length)) return null;
    var pedido = enfileirar(chave, corpo).then(function (r) {
      if (r == null && comRascunhoGuardadas[chave] === pedido) delete comRascunhoGuardadas[chave];
      return r;
    });
    comRascunhoGuardadas[chave] = pedido;
    return pedido.then(copiaDe);
  }
  /* cada um com a sua cópia, como as leituras guardadas (quem recebe pode mexer na dele) */
  function copiaDe(r) { return r == null ? r : JSON.parse(JSON.stringify(r)); }

  /* os dias livres do calendário da troca aberta pelo Editar a troca da Escala (escalas-editar-troca.js): com o rascunho
     da Escala, do ensaio (escala_previa), sem o documento da própria troca (o calendário é como se ela não existisse); sem
     mais nada no rascunho, a leitura de sempre. Guardada como as da porta acima (até a grade ser lida de novo ou um Salvar) */
  function trocaDias(cpfs, inicio, fim, registrar, registroId) {
    var args = { p_cpfs: cpfs, p_inicio: inicio, p_fim: fim, p_registrar: !!registrar, p_registro_id: registroId || null };
    var T = RosterWork.escalasRascunhoTrocas, corpo = corpoPrevia('fn_trocas_varias_dias', args);
    if (corpo) {
      var outras = T ? T.pedido(registroId) : [];
      if (outras.length) corpo.p_trocas = outras; else delete corpo.p_trocas;
      if (!corpo.p_dia && !(corpo.p_ciclo && corpo.p_ciclo.length) && !corpo.p_extra && !corpo.p_dias && !corpo.p_afastamentos && !corpo.p_trocas) corpo = null;
    }
    var chave = corpo ? JSON.stringify(corpo) : 'trocaDias|' + JSON.stringify(args);
    if (!comRascunhoGuardadas[chave]) {
      var esquecer = function () { if (comRascunhoGuardadas[chave] === pedido) delete comRascunhoGuardadas[chave]; };
      var pedido = (corpo ? enfileirar(chave, corpo) : RosterWork.trocasDados.variasDias(cpfs, inicio, fim, registrar, registroId))
        .then(function (r) { if (r == null || !r.ok) esquecer(); return r; }, function (e) { esquecer(); throw e; });
      comRascunhoGuardadas[chave] = pedido;
    }
    return comRascunhoGuardadas[chave].then(copiaDe);
  }

  /* os erros e o porquê que vieram no ensaio da grade (dia_e_grade com p_com): quem pede os mesmos dias com o mesmo
     rascunho usa estes, sem outro ensaio. { rascunho (o corpo sem a leitura), ids, inicio, fim, erros, motivos } */
  var extrasDoEnsaio = null;
  function semLeitura(corpo) { var c = Object.assign({}, corpo); delete c.p_leitura; delete c.p_args; return JSON.stringify(c); }
  function guardarExtras(r, corpo) {
    if (!r || (!r.erros && !r.motivos)) return;
    var a = corpo.p_args || {};
    extrasDoEnsaio = { rascunho: semLeitura(corpo), ids: (a.p_unidade_ids || []).map(Number), inicio: a.p_inicio || corpo.p_data,
      fim: a.p_fim || corpo.p_data, erros: r.erros || null, motivos: r.motivos || null };
  }
  function extrasDe(tipo, leitura, ids, inicio, fim) {
    var x = extrasDoEnsaio, corpo = x && x[tipo] ? corpoPrevia(leitura, {}) : null;
    if (!corpo || semLeitura(corpo) !== x.rascunho || inicio < x.inicio || fim > x.fim) return null;
    return ids.every(function (id) { return x.ids.indexOf(Number(id)) >= 0; }) ? x[tipo] : null;
  }

  /* os dias de inicio a fim que uma mudança pendente toca (do primeiro ao último): null quando nenhum */
  function trechoTocado(inicio, fim) {
    var S = RosterWork.escalasPainelSalvar, de = null, ate = null;
    if (!S || !S.tocaODia || !inicio || !fim) return null;
    for (var d = new Date(inicio + 'T12:00:00Z'); d <= new Date(fim + 'T12:00:00Z'); d = new Date(d.getTime() + 864e5)) {
      var iso = d.toISOString().slice(0, 10);
      if (!S.tocaODia(iso)) continue;
      if (!de) de = iso;
      ate = iso;
    }
    return de ? { inicio: de, fim: ate } : null;
  }
  /* a leitura de um período com os dias tocados pelo rascunho vindos do ensaio: a de sempre para o período (sem ela,
     quando o trecho tocado é o período inteiro) e a do ensaio para o trecho tocado (a que veio com a grade, ou um ensaio
     só dele); juntar(sempre, doEnsaio, trecho) põe os dias do trecho no lugar. null em falha de qualquer uma */
  function comTrechoDoRascunho(tipo, leitura, ids, inicio, fim, sempre, juntar) {
    var t = trechoTocado(inicio, fim);
    if (!t) return sempre();
    var args = { p_unidade_ids: ids.map(Number), p_inicio: t.inicio, p_fim: t.fim };
    var guardado = extrasDe(tipo, leitura, ids, t.inicio, t.fim);
    var doEnsaio = guardado ? Promise.resolve(guardado) : comRascunho(leitura, args, t.inicio, function () { return Promise.resolve(null); });
    var base = t.inicio === inicio && t.fim === fim ? Promise.resolve({}) : sempre();
    return Promise.all([base, doEnsaio]).then(function (rs) {
      return rs[0] && rs[1] ? juntar(rs[0], rs[1], t) : null;
    });
  }
  function noTrecho(iso, t) { return iso >= t.inicio && iso <= t.fim; }
  /* o Salvar do rodapé do painel do dia (RPC escala_painel_salvar): o Dia (o rascunho, com o "antes"), o Ciclo (as
     mudanças) e a Extrajornada ({competencia, mudancas, motivo}) de uma vez, tudo ou nada; a parte sem mudança vai nula
     (a extra, só com mudança). Resolve no objeto da RPC ({success, logs, mudou, dia}, ou {success:false, error, parte,
     desatualizado}) ou num marcador de falha: { _falha: 'conexao' } (sem rede) | { _falha: 'servidor' } (HTTP não-ok). */
  function painelSalvar(unidadeId, iso, dia, ciclo, extra, sobreaviso) {
    var corpo = { p_unidade_id: Number(unidadeId), p_data: iso, p_dia: dia || null, p_ciclo: ciclo || null };
    if (extra) corpo.p_extra = extra;
    if (sobreaviso) corpo.p_sobreaviso = sobreaviso;
    return gravarNoBanco('escala_painel_salvar', corpo);
  }
  /* o Salvar de vários dias (RPC escala_painel_salvar_dias): dias = [{ unidade_id, data, dia, ciclo, sobreaviso, ler }], a
     Extrajornada do mês, os afastamentos mexidos na grade (o pedido da afastamentos_salvar, com confirmar: o aviso dela
     já confirmado), as trocas canceladas na grade ([{troca_id} | {registro_id}]) e a Operação Verão mexida no painel do
     dia ([{ unidade (a companhia), dias: [{ dia, linhas }] }], o mesmo do op_verao_salvar), tudo ou nada. Resolve como o
     painelSalvar ({success, logs, dias: [{unidade_id, data, mudou, dia?}]}, ou {success:false, error, parte, unidade_id,
     data, desatualizado}, ou {success:false, precisa_confirmar, militares} dos afastamentos, ou {success:false, error,
     parte:'trocas', troca_id, registro_id} da troca que não pode mais ser cancelada, ou o marcador de falha) */
  function painelSalvarDias(dias, extra, afastamentos, confirmar, trocas, opVerao) {
    var corpo = { p_dias: dias };
    if (extra) corpo.p_extra = extra;
    if (afastamentos && afastamentos.length) { corpo.p_afastamentos = afastamentos; corpo.p_confirmar = !!confirmar; }
    if (trocas && trocas.length) corpo.p_trocas = trocas;
    if (opVerao && opVerao.length) corpo.p_op_verao = opVerao;
    return gravarNoBanco('escala_painel_salvar_dias', corpo);
  }
  /* a gravação: as leituras guardadas saem ao gravar e de novo com a resposta (o que quem chama lê depois já vem do banco) */
  function gravarNoBanco(rpc, corpo) {
    esquecerGuardados();
    salvares++;
    var gravacao = RosterWork.apiFetch('/rest/v1/rpc/' + rpc, { metodo: 'POST', corpo: corpo })
      .then(function (r) { return r.ok ? r.json() : { _falha: 'servidor' }; })
      .catch(function () { return { _falha: 'conexao' }; })
      .then(function (r) {
        esquecerGuardados();
        if (salvarNoAr === gravacao) salvarNoAr = null;
        return r;
      });
    salvarNoAr = gravacao;
    return gravacao;
  }

  /* a prévia pedida antes de um Salvar (ou durante ele) ficou velha: no banco ela corre junto com a gravação e pode bater
     no que ela grava. Quem pede guarda a marca (o número de Salvar começados; -1 com um Salvar no ar) e, com a resposta,
     pergunta se ela vale: null, vale; senão, a promessa que se cumpre quando o Salvar acaba (depois de a tela tratar a
     resposta dele), para pedir de novo se ainda espera */
  var salvares = 0, salvarNoAr = null;
  function marcaDoSalvar() { return salvarNoAr ? -1 : salvares; }
  function depoisDoSalvar(marca) {
    if (marca === salvares && !salvarNoAr) return null;
    return salvarNoAr ? salvarNoAr.then(function () {}) : Promise.resolve();
  }

  /* ---- Guarnições (o ciclo automático) ---- */
  /* quem está fora da escala, em outra guarnição ou de serviço no dia (o campo de militar do Adicionar militar) */
  function continuosListar(unidadeId, iso, adiantar) {
    return comRascunho('escala_continuos_listar', corpoDia(unidadeId, iso), iso, function () {
      return lerGuardado('guarnicao|' + Number(unidadeId) + '|' + iso, 'escala_continuos_listar', corpoDia(unidadeId, iso));
    }, { adiantar: !!adiantar });
  }
  /* a aba Guarnições (RPC escala_guarnicoes_listar): os períodos a partir do dia, cada um com as guarnições lado a lado e
     as marcas do que muda, e quem está fora da escala. Com mudança do painel esperando o Salvar, já com o rascunho (a
     prévia). null em falha */
  function guarnicoesListar(unidadeId, iso) {
    var previa = lerPrevia('escala_guarnicoes_listar', {});
    if (previa) return previa;
    return RosterWork.apiFetch('/rest/v1/rpc/escala_guarnicoes_listar', { metodo: 'POST', corpo: { p_unidade_id: Number(unidadeId), p_data: iso } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }
  function cicloAcao(rpc, unidadeId, cpf, iso, extras) {
    var corpo = Object.assign({ p_unidade_id: Number(unidadeId), p_cpf: String(cpf), p_data: iso }, extras || {});
    return RosterWork.apiFetch('/rest/v1/rpc/' + rpc, { metodo: 'POST', corpo: corpo })
      .then(function (r) { return r.ok ? r.json() : { _falha: 'servidor' }; })
      .catch(function () { return { _falha: 'conexao' }; });
  }
  /* só leitura: o que quebra (trocas e folgas; as extras ficam) se o militar sair do ciclo na data, só no período
     do dia (o da próxima entrada fica) — para o aviso do modal; ate: só até a véspera dele (o Mudar a entrada) */
  function cicloRetirarAnalisar(unidadeId, cpf, iso, ate) {
    return cicloAcao('escala_ciclo_retirar_analisar', unidadeId, cpf, iso, ate ? { p_so_periodo: true, p_ate: ate } : { p_so_periodo: true });
  }

  /* quem pode entrar no dia como pontual (RPC escala_dia_disponiveis): de folga na área da unidade buscada
     (pelotão = a companhia inteira), de qualquer setor, sem serviço e sem afastamento; vem por unidade, na ordem da
     árvore (com a vaga, a buscada primeiro); "assume" = vira o Chefe de Socorro / Oficial de Área. Com a vaga
     ({viatura_id, instalacao_id, funcao, periodos, cpf}, o seletor do nome), também quem está de serviço, com o grupo,
     as funções e o pode/motivo de cada um. oficial: só os subtenentes e oficiais (o Oficial de Área do título).
     ocupados (o campo do De serviço e o dos Estagiários do menu do dia): também quem não tem hora livre e quem já é
     pontual nesta unidade ("aqui"), que a lista mostra apagados. null em falha */
  function disponiveis(unidadeId, iso, unidadeBusca, vaga, oficial, adiantar, ocupados) {
    var corpo = { p_unidade_id: Number(unidadeId), p_data: iso, p_unidade_busca: Number(unidadeBusca) };
    if (vaga) corpo.p_vaga = vaga;
    if (oficial) corpo.p_oficial = true;
    if (ocupados) corpo.p_ocupados = true;
    return comRascunho('escala_dia_disponiveis', corpo, iso, function () {
      /* sem a vaga, a lista fica guardada (as leituras guardadas, acima) */
      if (vaga) return emDados(buscarTexto('escala_dia_disponiveis', corpo));
      return lerGuardado('disponiveis|' + [Number(unidadeId), iso, Number(unidadeBusca), oficial ? 1 : 0, ocupados ? 1 : 0].join('|'), 'escala_dia_disponiveis', corpo);
    }, { adiantar: !!adiantar });
  }

  /* o calendário do Mudar o dia do serviço (RPC escala_mudar_dia_dias): para cada dia do período (até 63 dias), a
     situação do militar se o serviço pelo ciclo dele em "de" (ou, com mudancaId, o que veio de outro dia) fosse para lá,
     no mesmo horário, e quantos faltam para o mínimo na unidade. { hi, hf, limite, fim, dias: { 'AAAA-MM-DD': { estado,
     tipo, horas, antes, depois, faltas } } }, { erro } na recusa, ou null em falha */
  function mudarDiaDias(unidadeId, cpf, de, inicio, fim, mudancaId) {
    var corpo = { p_unidade_id: Number(unidadeId), p_cpf: String(cpf), p_de: de, p_inicio: inicio, p_fim: fim };
    if (mudancaId) corpo.p_mudanca = mudancaId;   // o Muda para outra data: o serviço que veio de outro dia
    return RosterWork.apiFetch('/rest/v1/rpc/escala_mudar_dia_dias', { metodo: 'POST', corpo: corpo })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  /* o calendário do Dia da folga (o Pôr um militar aqui da vaga; RPC escala_dia_da_folga_dias): quem cobre a vaga em
     "para" folga num dia de serviço dele; para cada dia do período (até 63 dias), o dia da vaga (para), os dias fora do
     prazo (fora) e os dias de serviço dele que podem virar a folga (servico, com hi, hf, fica e minimo), e quantos
     faltam para o mínimo na unidade. { limite, fim, dias: { 'AAAA-MM-DD': { estado, hi, hf, fica, minimo, faltas } } },
     { erro } na recusa, ou null em falha */
  function diaDaFolgaDias(unidadeId, cpf, para, inicio, fim) {
    var corpo = { p_unidade_id: Number(unidadeId), p_cpf: String(cpf), p_para: para, p_inicio: inicio, p_fim: fim };
    return RosterWork.apiFetch('/rest/v1/rpc/escala_dia_da_folga_dias', { metodo: 'POST', corpo: corpo })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  /* o porquê de cada linha da grade, para a dica do militar (RPC escala_motivos; escalas-celula-dica.js): por dia, a letra
     da guarnição de cada unidade e, por militar, as trocas (com quem, a Parte e o RW), o motivo da folga e de onde veio e
     para onde foi o remanejado. { 'AAAA-MM-DD': { guarnicao, militares } }, ou null em falha */
  function motivos(unidadesIds, inicio, fim) {
    var corpo = { p_unidade_ids: (unidadesIds || []).map(Number), p_inicio: inicio, p_fim: fim };
    function sempre() {
      return RosterWork.apiFetch('/rest/v1/rpc/escala_motivos', { metodo: 'POST', corpo: corpo })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
    }
    /* os dias que o rascunho toca vêm do ensaio, inteiros (a porta única, acima) */
    return comTrechoDoRascunho('motivos', 'escala_motivos', corpo.p_unidade_ids, inicio, fim, sempre, function (r, doEnsaio, t) {
      Object.keys(r).forEach(function (iso) { if (noTrecho(iso, t)) delete r[iso]; });
      Object.keys(doEnsaio).forEach(function (iso) { if (noTrecho(iso, t)) r[iso] = doEnsaio[iso]; });
      return r;
    });
  }

  /* os erros da dica do gráfico e da cor dos nomes (RPC escala_erros_mes: { hoje: { unidade: { dia: [linhas] } } }),
     para escalas-celula-erros.js; copia: aceita a cópia de antes do dia que ainda vai mudar, como a grade. Os dias que o
     rascunho toca vêm do ensaio (a porta única, acima). null em falha */
  function errosMes(unidadesIds, inicio, fim, copia) {
    var corpo = { p_unidade_ids: (unidadesIds || []).map(Number), p_inicio: inicio, p_fim: fim };
    if (copia) corpo.p_aceita_copia = true;
    function sempre() { return RosterWork.rpc('escala_erros_mes', corpo).catch(function () { return null; }); }
    return comTrechoDoRascunho('erros', 'escala_erros_mes', corpo.p_unidade_ids, inicio, fim, sempre, function (r, doEnsaio, t) {
      var hoje = r.hoje || {}, novos = doEnsaio.hoje || {};
      corpo.p_unidade_ids.forEach(function (uid) {
        var dias = hoje[uid] = hoje[uid] || {};
        Object.keys(dias).forEach(function (iso) { if (noTrecho(iso, t)) delete dias[iso]; });
        Object.keys(novos[uid] || {}).forEach(function (iso) { if (noTrecho(iso, t)) dias[iso] = novos[uid][iso]; });
      });
      r.hoje = hoje;
      return r;
    });
  }

  /* quem pode ficar de sobreaviso no dia (RPC sobreaviso_candidatos): { grupos: [{ grupo, militares }] }. null em falha */
  function sobreavisoCandidatos(unidadeId, iso) {
    var corpo = { p_unidade_id: Number(unidadeId), p_data: iso, p_cpf: null };
    return comRascunho('sobreaviso_candidatos', corpo, iso, function () {
      return RosterWork.apiFetch('/rest/v1/rpc/sobreaviso_candidatos', { metodo: 'POST', corpo: corpo })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
    });
  }

  /* a aba Militares da página Sobreaviso (RPC sobreaviso_militares): { unidade: { companhia_id, por_pelotao, militares } };
     a falha rejeita (a grade mostra o erro, como a do Militares) */
  function sobreavisoMilitares(unidadesIds, inicio, fim) {
    return RosterWork.apiFetch('/rest/v1/rpc/sobreaviso_militares', { metodo: 'POST',
      corpo: { p_unidade_ids: (unidadesIds || []).map(Number), p_inicio: inicio, p_fim: fim } })
      .then(function (r) { if (!r.ok) throw new Error('falha'); return r.json(); })
      .then(function (grade) { return grade || {}; });
  }

  /* a leitura da grade (ou do dia) que falhou, mesmo depois de o sistema tentar de novo sozinho: o aviso com o Tentar de
     novo no meio do lugar (geral-falha.js). titulo: o da tela (sem ele, "Não foi possível carregar a escala."); tentar:
     o que lê de novo (sem ele, a Escala inteira lê de novo). Com mudança esperando o Salvar, o aviso diz que ela continua */
  function mostrarFalha(lugar, titulo, tentar) {
    lugar.textContent = '';
    var estado = RosterWork.tpl('tpl-escala-estado'), S = RosterWork.escalasPainelSalvar;
    var aviso = RosterWork.falha.bloco(titulo || RosterWork.mensagens.escala.falhaCarregarMes, tentar || recarregarEscala,
      { rascunho: !!(S && S.paraPrevia()) });
    if (!estado || !aviso) return;
    estado.appendChild(aviso);
    lugar.appendChild(estado);
  }
  function recarregarEscala() { window.dispatchEvent(new CustomEvent('rosterwork_escala_recarregar')); }

  window.RosterWork.escalasDados = {
    mostrarFalha: mostrarFalha,
    sobreavisoCandidatos: sobreavisoCandidatos, sobreavisoMilitares: sobreavisoMilitares,
    carregar: carregar, antecipar: antecipar, reorganizar: reorganizar, carregarMilitares: carregarMilitares, lerMilitarDia: lerMilitarDia,
    motivos: motivos, errosMes: errosMes, lerDiaComRascunho: lerDiaComRascunho, lerDiasComRascunho: lerDiasComRascunho,
    lerDiasAtualizando: lerDiasAtualizando, diaNaFrente: diaNaFrente, lerDistribuicaoDia: lerDistribuicaoDia, adiantarDia: adiantarDia, adiantarListas: adiantarListas, lerAlteracoesDia: lerAlteracoesDia, lerPrevia: lerPrevia, corpoPrevia: corpoPrevia, painelSalvar: painelSalvar, painelSalvarDias: painelSalvarDias,
    marcaDoSalvar: marcaDoSalvar, depoisDoSalvar: depoisDoSalvar, lerCerto: lerCerto, esquecerCertos: esquecerCertos, esquecerDias: esquecerDias,
    lerImpressao: lerImpressao, lerImpressaoErros: lerImpressaoErros, lerSysbm: lerSysbm,
    sysbmTermo: sysbmTermo, sysbmDarCiencia: sysbmDarCiencia,
    continuosListar: continuosListar, guarnicoesListar: guarnicoesListar, cicloRetirarAnalisar: cicloRetirarAnalisar,
    disponiveis: disponiveis, mudarDiaDias: mudarDiaDias, diaDaFolgaDias: diaDaFolgaDias, trocaDias: trocaDias
  };
})();
