/* ============================================================
   ESCALAS — o menu de cada linha do Dia (o lápis; só admin)
   O lápis de cada linha que o administrador edita abre o menu dela,
   embaixo da linha, e a linha inteira também abre (ela fica cinza
   enquanto o menu está aberto: é ela que mostra de quem é o menu).
   O menu tem até três partes, cada uma com o título dela ("Editar as
   funções", "Neste dia" e "Deste dia em diante", como no menu do dia;
   na vaga sem ninguém, o lugar), e
   os itens que valem, cada um com o ícone dele (o que tira alguém por
   último, em vermelho, no fim da parte dele). Na aba Funções, a parte
   do lugar e, depois do traço, a parte do dia da pessoa (os mesmos
   itens da lista Militares do dia e do nome na célula da grade):
   - militar numa função ("Condutor da ABT-14935"): Voltar ao automático
     (o fixado) e Remover desta função;
   - o estagiário numa função (qualquer uma, junto ou com a vaga; o jeito
     dele é o do escalas-estagio-posto.js): Editar onde fica, com as
     funções de todos os postos, o Voltar ao automático
     com as funções dele escolhidas (o sistema distribui pelo estágio) e
     o Remover desta função (sem nenhuma, ele fica sem função);
   - vaga sem ninguém e função aberta: Pôr um militar aqui e Voltar ao
     automático (a vaga que veio de um Remover desta função), sem a
     parte do dia;
   - Sem função: do Chefe de Socorro que saiu da cadeira dele, o Voltar
     ao automático (volta para ela); do estagiário, o Editar onde fica;
   - o Chefe de Socorro e o Oficial de Área na cadeira deles: Remover desta
     função (vai para Sem função, ainda com o papel); o papel é sempre
     o mais antigo do dia, que nunca muda à mão; na linha do papel que
     foi junto com ele para outro posto, só a parte do dia;
   - os blocos só para ver (as Funções especiais, com o Cabo de Dia,
     a Extrajornada e os Estagiários): a parte do dia e, do estagiário,
     o Editar onde fica na parte do lugar; a exceção é o
     Oficial de Área da companhia na Central do pelotão, para quem
     administra a companhia: o Ver o dia na companhia ("Ver o dia na
     2ªCIBM") abre o dia da companhia na aba Funções, já com o menu
     dele aberto.
   O dia da pessoa (na lista Militares do dia, só ele) fica em duas partes:
   Neste dia, com o que muda só o dia (e, para quem está de extra no
   dia, a extrajornada), e Deste dia em diante, com a guarnição (o
   Mudar de guarnição, o Remover da guarnição, a saída e a entrada), o
   Adicionar afastamento e o Adicionar autorização de viagem. Os itens:
   Mudar o horário e onde fica (o horário do serviço dele e as funções
   numa caixa só, escalas-painel-funcoes.js; o estagiário tem o Mudar o
   horário do estágio; na célula, só o Mudar o horário do serviço),
   Mudar o dia do serviço, Editar em quais
   unidades fica, Pôr como Oficial de Área (o Sub.Ten. ou mais
   antigo de serviço num pelotão, para quem administra a companhia: a
   pergunta ao lado, se ele sai daqui ou fica nas duas, e o
   serviço dele vai para ela neste dia, escalas-celula-oficial.js),
   Registrar troca de serviço (o formulário da troca no painel, já com
   ele e o dia; na célula, com o ícone do painel, porque o painel abre),
   Dar folga
   (quem está no dia pela guarnição ou por troca: sair do dia é a folga,
   na cor normal; na troca, ela continua valendo) e Remover deste dia
   (o resto, em vermelho; na troca, as perguntas dela na sub-tela) e,
   para quem está no dia pela guarnição, Mudar de guarnição (o último
   serviço e o Quando entra, escalas-painel-mudar-guarnicao.js; na
   unidade com mais de uma guarnição) e Remover da guarnição (a
   pergunta Último serviço, escalas-painel-ciclo.js) ou, no dia do
   último serviço antes da saída marcada à mão, o Mudar a saída (a
   pergunta Último serviço com os dias de serviço dele) e o Cancelar
   a saída no lugar dele; no primeiro serviço de quem estava fora da
   escala, o Mudar a entrada (a pergunta Quando entra) e o Cancelar a
   entrada, por último, no lugar do Remover e do Mudar de guarnição
   (escalas-painel-mudar-entrada.js); quem foi
   remanejado daqui para outra unidade (a caixa Em outra unidade da
   aba Funções), o Devolver e o Editar em quais unidades fica; quem saiu da guarnição (a linha riscada da
   caixa Saiu da guarnição), o Mudar a saída e o Cancelar a saída. No
   De folga e na linha riscada da célula (uma por folga e por
   mudança de dia): Cancelar a folga e Mudar o horário da folga (o
   Horário dela ao lado; na célula, na caixa 2), ou Desfazer
   a mudança (a folga
   que veio da mudança de dia), na hora, com o Desfazer (com a extra
   dele por cima da folga, o Cancelar a folga confirma antes, com o
   texto da página Folgas); na da mudança,
   também o Mudar o dia do serviço (a mudança vai para outra data, o
   Mudar o dia com ela, sem outra folga dele no dia) e o Dar folga
   (ele não trabalha em nenhum dos dois dias, a pergunta do
   banco de horas ao lado). Na linha riscada de quem saiu numa troca (a
   da célula e a da caixa Saiu por troca da aba Funções): o Editar a
   troca (o painel da troca) e o Cancelar a troca (a caixa 2 dele),
   escalas-celula-cancelar-troca.js, como quer que esteja quem entrou;
   com mais de uma troca, os dois perguntam Qual troca; os mesmos itens
   também no dia de quem entrou por troca (no painel e na célula); e
   este dia como o
   último serviço dele: o Mudar e o Remover da guarnição ou, com a
   saída marcada depois dele, o Mudar e o Cancelar a saída; no dia da
   entrada dele, o Mudar e o Cancelar a entrada no lugar do Remover e
   do Mudar de guarnição.
   O estagiário, no dia, só tem o Mudar o horário do estágio (o mesmo
   código do Mudar o horário do serviço), o Mudar o dia do estágio (o
   mesmo do Mudar o dia do serviço; some enquanto ele está em outra
   unidade), o Editar em quais unidades fica (o mesmo do militar; lá
   ele continua estagiário) e o Remover deste dia e, deste dia em
   diante, o Adicionar afastamento e o Adicionar autorização de
   viagem: sem troca de serviço (o administrador remove e adiciona),
   folga nem guarnição.
   Os itens da extrajornada (no Neste dia, antes do que tira), de quem está de extra no dia e para quem
   mexe nela (o administrador da companhia, no mês lançado): Editar os
   dias e horários da extra, Editar em quais unidades fica a extra e
   Remover da extra neste dia, os mesmos da
   caixa da extra na célula (escalas-celula-extra.js), só com o que é
   dele (a lista de quem está de extra no dia fica no menu do dia);
   quem está só de extra não tem o Editar em quais unidades fica.
   Na Estagiários, embaixo do traço, o Ver as funções troca de aba já
   com o menu da linha dele aberto. No nome da célula, só o dia da pessoa
   (com os títulos quando há as duas partes): as funções só se editam no painel.
   A mudança de dia ainda não salva (só no rascunho, sem número no
   banco): quem vem de outro dia tem só o Remover deste dia, e o
   Desfazer a mudança de quem sai; os dois só a largam do rascunho.
   O que tem perguntas abre ao lado do menu da linha, que fica aberto
   (escalas-painel-ao-lado.js; a setinha à direita do item; no
   celular, embaixo do item): o Mudar o horário e onde fica (do
   estagiário, o Editar onde fica); o cartão do Pôr um
   militar aqui (escalas-painel-linha.js); e o que a célula da grade abre
   na caixa 2, com o mesmo código dela (escalas-painel-ao-lado-caixa.js:
   Mudar o horário do estágio, Mudar o dia do serviço, Editar em quais unidades
   fica, Pôr como Oficial de Área, Dar folga, Remover
   deste dia, as guarnições, o horário da folga, a linha da mudança, o
   Devolver, os três primeiros da extrajornada, os dois Adicionar do
   afastamento, com o Mudar para afastamento, e o Editar e o Cancelar
   a troca, com as trocas da linha lidas na hora). O que abre uma tela no
   painel leva o ícone do painel à direita: o Registrar troca de
   serviço e o Remover deste dia da troca e de quem entrou de
   mais de um jeito (a sub-tela, já com ele). Na hora, com o Desfazer,
   o Voltar ao automático e o Remover desta função. O Adicionar
   afastamento e o Adicionar autorização de viagem ficam com o dia da
   pessoa (quem é da unidade, no Deste dia em diante) e, na linha
   da folga, o Mudar para afastamento.
   Na célula da grade (visao 'celula', escalas-celula-editar.js), o
   mesmo menu vai para a caixa flutuante: os itens do dia da pessoa
   (e do De folga, da saída e do remanejado), sem o Ver as funções e
   sem as funções (o Mudar o horário do serviço no lugar do Mudar o
   horário e onde fica; o Editar onde fica do estagiário, só na página
   Estágios, na caixa 2), e o Abrir o painel do dia em todos; quem faz cada
   item é a célula.
   API: RosterWork.escalasPainelLinhaMenu.na(linha, cfg) põe o lápis e o
   menu na linha; fazer(linha, acao, opcoes) faz um item por código (o lugar
   novo do posto abre o cartão sozinho); abrir(linha) abre o menu dela
   (o Ver as funções, na outra aba); menuDaCelula(cfg,
   escolher) devolve o menu pronto para a caixa; largarMudanca(cpf,
   sentido, senao) larga a mudança de dia do rascunho; cancelarFolga(cfg),
   desfazerMudanca(cfg), cancelarSaida(cfg) e mudarSaida(cfg, opcoes)
   (a célula usa as mesmas); dica(linha, lapis, acao) põe a dica do que o
   clique faz no lápis e no nome (o Sobreaviso usa a mesma);
   trocasDeQuemEntrou(cpf) (as trocas pelas quais ele está no dia),
   linhaDoTrocado(cpf) e linhaDoRemanejado(cpf) (o cfg das linhas
   riscadas de quem saiu numa troca e de quem foi para outra unidade,
   ou null): os mesmos na célula e no painel.
   cfg = { tipo: 'funcao' | 'papel' | 'exibida' (as outras linhas dos blocos só
   para ver: só a parte do dia) | 'vaga' | 'sem' | 'folga' | 'militar'
   (a linha da lista Militares do dia; na célula, trocas = as trocas pelas quais ele está no dia, { troca_id, cpf de quem saiu,
   entra }) | 'fora' (remanejado daqui para outra
   unidade: a linha riscada na célula da grade e na caixa Em outra unidade; para = para onde foi) | 'saida' (quem saiu da guarnição; saida = a data da saída; ultimo e dias = o último serviço e os dias do
   Mudar a saída, só na saída à mão) | 'trocado' (quem saiu numa troca, na célula e na caixa Saiu por troca; trocas = as trocas dele no dia, a lista
   trocados da leitura do dia) | 'companhia' (o Oficial de Área da companhia na Central do
   pelotão), visao: 'funcoes' | 'militares' (a lista Militares do dia: só o dia
   da pessoa), exibida (a linha de um bloco só
   para ver), levado (no papel: a linha do papel que foi junto com
   ele para outra função do posto), posto, funcao, rotulo, militar,
   periodos, folga (na De
   folga: a linha da folga, com o lancamento_id e a mudança), origem (no
   fora: o nome desta unidade, para onde ele volta), companhia (no
   companhia: { id, nome, cidade }) }
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  var cfgs = new WeakMap();   // linha -> cfg (o item por código)

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function A() { return RosterWork.escalasPainelLinhaAplicar; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }

  /* ---------- quais itens valem ---------- */

  /* o estagiário de serviço no dia (Ajustes › Estágios) */
  function estagiario(cpf) { var dd = ed().dados() || {}; return !!(dd.estagios && dd.estagios[cpf]); }
  /* os itens do dia que o estagiário não tem */
  var SO_MILITAR = ['horario-dia', 'mudar-dia', 'oficial-area', 'registrar-troca', 'editar-troca',
    'cancelar-troca', 'folga-dia', 'remover-guarnicao', 'mudar-guarnicao', 'mudar-saida', 'cancelar-saida',
    'mudar-entrada', 'cancelar-entrada'];

  /* ele está de extra aqui no dia? e de serviço (o que não é a extra)? */
  function deExtra(mil) { return !!mil && mil.janelas.some(function (j) { return j.origem === 'extra'; }); }
  function deServico(mil) { return !!mil && mil.janelas.some(function (j) { return j.origem !== 'extra'; }); }
  function diaAberto() { return { unidadeId: ed().unidadeId(), iso: ed().iso() }; }

  /* as trocas pelas quais ele está no dia, com quem saiu (a leitura do dia, trocados): [{ troca_id, cpf (quem saiu),
     entra }]; o Editar a troca e o Cancelar a troca da linha dele, no painel e na célula da grade */
  function trocasDeQuemEntrou(cpf) {
    var mil = ed().militarDoDia(cpf), trocados = (ed().dados() || {}).trocados || [], trocas = [];
    ((mil && mil.janelas) || []).forEach(function (j) {
      if (j.origem !== 'troca' || !j.troca_id || trocas.some(function (x) { return x.troca_id === j.troca_id; })) return;
      var saiu = trocados.filter(function (x) { return x.troca_id === j.troca_id; })[0];
      trocas.push({ troca_id: j.troca_id, cpf: saiu ? saiu.cpf : null, entra: cpf });
    });
    return trocas;
  }
  /* as trocas da linha: as de quem saiu (a linha riscada, cfg.trocas) ou as de quem entrou */
  function trocasDaLinha(cfg) {
    if (cfg.tipo === 'trocado') return cfg.trocas || [];
    return cfg.militar ? trocasDeQuemEntrou(cfg.militar.cpf) : [];
  }

  /* as linhas riscadas de quem saiu do dia (na célula da grade e nas caixas Saiu por troca e Em outra unidade do painel):
     o que o menu precisa saber delas. Quem saiu numa troca: as trocas dele no dia (a leitura do dia, trocados); quem foi
     daqui para outra unidade (fora quem fica nas duas): o horário da parte que foi (vazio no dia todo), o nome desta
     unidade (o Devolver) e para onde foi. null: ele não está assim na leitura do dia */
  function linhaDoTrocado(cpf) {
    var t = ((ed().dados() || {}).trocados || []).filter(function (x) { return x.cpf === cpf; });
    return t.length ? { tipo: 'trocado', militar: { cpf: cpf, grad: t[0].grad, nome: t[0].nome, periodos: [] }, trocas: t } : null;
  }
  function linhaDoRemanejado(cpf) {
    var uid = String(ed().unidadeId()), pm = null;
    ((ed().dados() || {}).picker || []).forEach(function (u) {
      (u.militares || []).forEach(function (x) {
        if (!pm && x.cpf === cpf && x.remanejado && !x.remanejado.fica && String(x.remanejado.de) === uid) pm = x;
      });
    });
    if (!pm) return null;
    var parte = pm.remanejado.parte;
    return { tipo: 'fora', militar: { cpf: cpf, grad: pm.grad, nome: pm.nome, periodos: parte ? [{ hi: parte.hi, hf: parte.hf }] : [] },
      origem: pm.remanejado.de_nome || '', para: pm.remanejado.para_nome || '' };
  }

  /* a parte do dia: o que se faz com o serviço dele no dia (cada sub-tela diz quem ela aceita); e a da extrajornada, de
     quem está de extra (escalas-celula-extra.js diz o que vale) */
  function itensDoDia(cpf, r) {
    var RW = RosterWork, mil = ed().militarDoDia(cpf);
    r['horario-dia'] = !!RW.escalasPainelHorarioDia && RW.escalasPainelHorarioDia.pode(cpf);
    r['mudar-dia'] = !!RW.escalasPainelMudarDia && RW.escalasPainelMudarDia.podeMudar(cpf);
    r['mudar-unidade'] = deServico(mil) && !!RW.escalasPainelUnidades && RW.escalasPainelUnidades.pode(cpf);
    r['oficial-area'] = !!RW.escalasCelulaOficial && RW.escalasCelulaOficial.podeSer(cpf);
    /* a troca: quem está de serviço aqui (fora só a extra); no Registrar, o administrador não entra */
    r['registrar-troca'] = deServico(mil) && mil.daUnidade && cpf !== RW.sessao.cpf();
    /* quem entrou por troca: o Editar a troca e o Cancelar a troca, os mesmos da linha riscada de quem saiu
       (escalas-celula-cancelar-troca.js) */
    r['editar-troca'] = r['cancelar-troca'] = !!RW.escalasCelulaCancelarTroca && trocasDeQuemEntrou(cpf).length > 0;
    if (deExtra(mil) && RW.escalasCelulaExtra) Object.assign(r, RW.escalasCelulaExtra.itens(diaAberto(), cpf));
    /* sair do dia: pelo ciclo é a folga (Dar folga); o pontual e o resto, o Remover deste dia (o mesmo caminho);
       por troca, os dois: a folga dele, com a troca valendo, e o Remover deste dia com as perguntas da troca */
    var tirar = !!RW.escalasPainelRemover && RW.escalasPainelRemover.podeTirar(cpf);
    var periodos = mil ? mil.janelas.map(copiar) : [];
    var analise = tirar && mil ? RW.escalasPainelRemover.analisarDoDia({ cpf: cpf, periodos: periodos }) : null;
    var folga = tirar && mil ? RW.escalasPainelRemover.analisarDoDia({ cpf: cpf, periodos: periodos, folga: true }) : null;
    r['folga-dia'] = !!folga && folga.tipo === 'folga';
    r['remover-dia'] = tirar && !(analise && analise.tipo === 'folga');
    /* sair da guarnição: no dia do último serviço antes da saída marcada à mão, o Mudar a saída e o Cancelar a saída no
       lugar do Remover da guarnição */
    var marcada = !!RW.escalasPainelCiclo && RW.escalasPainelCiclo.saidaMarcada(cpf);
    r['remover-guarnicao'] = !marcada && !!RW.escalasPainelCiclo && RW.escalasPainelCiclo.podeSair(cpf);
    /* mudar de guarnição: onde vale o Remover da guarnição, na unidade com mais de uma guarnição */
    r['mudar-guarnicao'] = r['remover-guarnicao'] && !!RW.escalasPainelMudarGuarnicao && RW.escalasPainelMudarGuarnicao.pode();
    r['mudar-saida'] = !!marcada && (marcada.dias || []).length > 1;
    r['cancelar-saida'] = !!marcada;
    /* o primeiro serviço depois de estar fora da escala: o Mudar e o Cancelar a entrada na guarnição, no lugar do Remover
       e do Mudar de guarnição (sair no dia em que entra não tem sentido; a partir do segundo serviço eles voltam) */
    var entrada = !!RW.escalasPainelMudarEntrada && !!RW.escalasPainelMudarEntrada.primeiro(cpf);
    r['mudar-entrada'] = entrada;
    r['cancelar-entrada'] = entrada;
    if (entrada) { r['remover-guarnicao'] = false; r['mudar-guarnicao'] = false; }
    /* o estagiário: do dia, só o Mudar o horário do estágio (o mesmo código do Mudar o horário do serviço), o Mudar o dia
       do estágio (o mesmo do Mudar o dia do serviço), o Editar em quais unidades fica (o mesmo do militar) e o Remover
       deste dia; sem troca de serviço (o administrador remove e adiciona), folga nem guarnição */
    if (estagiario(cpf)) {
      r['horario-estagio'] = r['horario-dia'];
      r['mudar-estagio'] = !!RW.escalasPainelMudarDia && RW.escalasPainelMudarDia.podeMudarEstagio(cpf);
      SO_MILITAR.forEach(function (k) { r[k] = false; });
    }
    /* as funções dele: todo militar de serviço (no painel, junto com o horário: umItemSo); do estagiário, o Editar onde
       fica, na parte do lugar (no alto, é da função e não do dia). O Sem função tem o dele (por-funcao) */
    if (mil && !r['por-funcao']) r['outra-funcao'] = true;
    /* o Adicionar afastamento e o Adicionar autorização de viagem, já com ele: quem é da unidade, na página que tem os
       dois (escalas-celula-editar-acoes.js › podeAfastar); na célula, a caixa 2, e no painel, a sub-tela */
    var C = RW.escalasCelulaAcoes;
    r.afastamento = r.viagem = !!C && C.podeAfastar(cpf);
  }

  /* a linha riscada de quem saiu numa troca (cfg.trocas, da leitura do dia): o Editar a troca (o painel da troca) e o
     Cancelar a troca, como quer que esteja quem entrou no lugar dele (de folga, remanejado ou em outra troca; a caixa 2
     dele, escalas-celula-cancelar-troca.js; os dois perguntam Qual troca quando o serviço foi trocado mais de uma vez); e
     este dia como o último serviço dele na
     guarnição, quando o dia era da guarnição: o Remover da guarnição ou, com a saída já marcada depois dele, o Mudar e o
     Cancelar a saída. Até 7 dias atrás, como toda mudança */
  function itensDaTroca(cfg, r) {
    var RW = RosterWork, cpf = cfg.militar.cpf, trocas = cfg.trocas || [];
    r['cancelar-troca'] = r['editar-troca'] = trocas.length > 0 && !!RW.escalasCelulaCancelarTroca;
    var C = RW.escalasPainelCiclo;
    if (!C || ed().iso() < C.limite()) return;
    var marcada = C.saidaMarcada(cpf);
    /* o dia trocado era o da entrada dele: o Mudar e o Cancelar a entrada no lugar do Remover e do Mudar de guarnição */
    var entrada = !!RW.escalasPainelMudarEntrada && !!RW.escalasPainelMudarEntrada.primeiro(cpf);
    r['mudar-entrada'] = entrada;
    r['cancelar-entrada'] = entrada;
    r['remover-guarnicao'] = !entrada && !marcada && trocas.some(function (x) { return x.guarnicao; });
    r['mudar-guarnicao'] = r['remover-guarnicao'] && !!RW.escalasPainelMudarGuarnicao && RW.escalasPainelMudarGuarnicao.pode();
    r['mudar-saida'] = !!marcada && (marcada.dias || []).length > 1;
    r['cancelar-saida'] = !!marcada;
  }

  /* no painel, o horário do militar no dia e as funções dele ficam num item só, o Mudar o horário e onde fica
     (escalas-painel-funcoes.js), o primeiro do Neste dia */
  function umItemSo(cfg, r) {
    if (!cfg.militar || estagiario(cfg.militar.cpf) || !(r['outra-funcao'] || r['por-funcao'])) return r;
    r['horario-onde-fica'] = true;
    r['outra-funcao'] = r['por-funcao'] = r['horario-dia'] = false;
    return r;
  }

  /* os itens que valem para a linha: { acao: true }. Na aba Funções, o que é do lugar e o dia da pessoa; na lista
     Militares do dia (visao 'militares'), só o dia da pessoa (e o Ver as funções) */
  function itens(cfg) { return cfg.visao === 'celula' ? itensDaLinha(cfg) : umItemSo(cfg, itensDaLinha(cfg)); }
  function itensDaLinha(cfg) {
    /* a célula da grade: os do dia da pessoa (visao 'militares'), sem o Ver as funções, e o Abrir o painel do dia em todos
       (fora com o painel já aberto naquele dia). As funções só aparecem no painel e só se editam nele: sem o Editar onde
       fica, fora o do estagiário na página Estágios */
    if (cfg.visao === 'celula') {
      var c = itensDaLinha(Object.assign({}, cfg, { visao: 'militares' }));
      delete c['ver-funcoes'];
      if (!(cfg.militar && estagiario(cfg.militar.cpf) && RosterWork.escalasCelulaAcoes && RosterWork.escalasCelulaAcoes.soEstagiarios())) {
        delete c['outra-funcao'];
      }
      c['abrir-painel'] = !RosterWork.escalasPainel.abertoNoDia(ed().unidadeId(), ed().iso());
      return c;
    }
    var r = {}, m = cfg.militar, militares = cfg.visao === 'militares';
    /* quem vem de outro dia e ainda não foi salvo: só sair deste dia (o rascunho larga a mudança) */
    if (m && cfg.tipo !== 'folga' && cfg.tipo !== 'saida' && ed().mudancaNoRascunho(m.cpf) === 'vem') {
      return militares ? { 'remover-dia': true, 'ver-funcoes': true } : { 'remover-dia': true };
    }
    /* o estagiário numa função (qualquer uma, junto ou com a vaga): o Editar onde fica, o Voltar ao automático (com as
       funções dele escolhidas) e o Remover desta função, que o deixa sem as horas dela; o dia dele, o mesmo da lista
       Militares do dia */
    var estag = !!m && estagiario(m.cpf);
    if (cfg.tipo === 'funcao') {
      r['outra-funcao'] = true;
      r.liberar = estag ? RosterWork.escalasEstagioPosto.escolhido(m.cpf) : A().podeLiberar(cfg);
      r['remover-funcao'] = true;
      if (m) itensDoDia(m.cpf, r);
    } else if (cfg.tipo === 'papel' && m) {
      /* o Chefe de Socorro e o Oficial de Área: o papel é sempre do mais antigo do dia (nunca muda à mão); o lugar dele
         muda como o de qualquer militar, e o papel vai junto. Nas Funções especiais e na linha do papel que já foi junto
         para outra função do posto, só o dia (itensDoDia) */
      if (!cfg.exibida && !cfg.levado) {
        /* ele ganha ou deixa outras funções, e o papel fica com ele */
        r['outra-funcao'] = true;
        /* sai da cadeira e fica em Sem função definida, ainda com o papel */
        r['remover-funcao'] = true;
      }
      itensDoDia(m.cpf, r);
    } else if (cfg.tipo === 'exibida' && m) {
      /* as outras linhas dos blocos só para ver (o Cabo de Dia, sempre o cabo ou soldado mais antigo de serviço; a
         Extrajornada; os Estagiários): o dia, com as funções da linha do posto dele (itensDoDia) */
      itensDoDia(m.cpf, r);
    } else if (cfg.tipo === 'vaga') {
      r['por-aqui'] = true;
      r.liberar = A().podeLiberar(cfg);
    } else if (cfg.tipo === 'sem') {
      r['por-funcao'] = true;
      /* o Chefe de Socorro que saiu da cadeira dele: o Voltar ao automático devolve ele para ela; o estagiário sem função
         pela escolha do administrador volta ao estágio */
      r.liberar = estag ? RosterWork.escalasEstagioPosto.escolhido(m.cpf) : A().podeLiberar(cfg);
      if (m) itensDoDia(m.cpf, r);
    } else if (cfg.tipo === 'folga') {
      var mudanca = !!(cfg.folga && cfg.folga.mudanca);
      r['cancelar-folga'] = !mudanca;
      /* o horário da folga muda (num horário de serviço só: escalas-painel-remover-listas.js › horarioDaFolga) */
      r['horario-folga'] = !mudanca && !!RosterWork.escalasPainelRemoverListas
        && !!RosterWork.escalasPainelRemoverListas.horarioDaFolga(cfg.folga);
      r['desfazer-mudanca'] = mudanca;
      /* a mudança também vai para outra data (sem outra folga dele no dia: o banco não muda o pedaço que sobra dela) ou
         vira folga nos dois dias */
      r['mudar-mudanca'] = mudanca && !((ed().dados() || {}).folgas || []).some(function (x) {
        return x.cpf === cfg.folga.cpf && !x.mudanca;
      });
      r['folga-mudanca'] = mudanca;
      /* a folga vira afastamento: o mesmo Adicionar afastamento, já com ele e o dia (ao salvar, o banco cancela a folga e
         as horas dela voltam ao saldo) */
      var C = RosterWork.escalasCelulaAcoes;
      r['afastamento-folga'] = r['cancelar-folga'] && !!C && C.temAfastamento();
    } else if (cfg.tipo === 'militar' && m) {
      itensDoDia(m.cpf, r);
      r['ver-funcoes'] = true;
    } else if (cfg.tipo === 'saida') {
      r['mudar-saida'] = (cfg.dias || []).length > 1;
      r['cancelar-saida'] = true;
    } else if (cfg.tipo === 'trocado' && m) {
      itensDaTroca(cfg, r);
    } else if (cfg.tipo === 'fora') {
      r.devolver = true;
      r['mudar-unidade'] = !!m && !!RosterWork.escalasPainelUnidades && RosterWork.escalasPainelUnidades.pode(m.cpf);
    } else if (cfg.tipo === 'companhia') {
      r['ver-companhia'] = true;
    }
    return r;
  }

  /* mostra só os itens que valem; a parte sem nenhum some, e o traço de cada parte só fica com outra em cima. O
     cabeçalho: o nome e, embaixo, onde ele está (a função no posto, "Efetivo da ABT-14935"; nos blocos sem posto, o nome
     do bloco, cfg.lugar); na vaga sem ninguém, o lugar ("Condutor da ABT-14935"). Os títulos "Editar as funções", "Neste
     dia" e "Deste dia em diante" (no HTML) só aparecem com alguém na linha e mais de uma dessas partes no menu */
  function preparar(dd, cfg) {
    var vale = itens(cfg), tem = {}, m = cfg.militar, nome = m ? nomeDe(m) : '';
    [].forEach.call(dd.querySelectorAll('.escala-edicao-opcoes-parte'), function (parte) {
      var algum = false;
      [].forEach.call(parte.querySelectorAll('[data-acao]'), function (b) {
        var sim = !!vale[b.getAttribute('data-acao')];
        b.classList.toggle('oculto', !sim);
        if (sim) algum = true;
      });
      parte.classList.toggle('oculto', !algum);
      tem[parte.getAttribute('data-parte')] = algum;
    });
    var lugar = cfg.posto && cfg.funcao ? ed().funcaoNoPosto(cfg.rotulo || cfg.funcao, cfg.posto, m ? m.cpf : null)
      : (cfg.lugar || '');
    var cabecalho = dd.querySelector('.escala-edicao-opcoes-cabecalho');
    var detalhe = cabecalho.querySelector('.dropdown-cabecalho-detalhe');
    cabecalho.querySelector('.dropdown-cabecalho-nome').textContent = m ? nome : lugar;
    detalhe.textContent = m ? lugar : '';
    detalhe.classList.toggle('oculto', !detalhe.textContent);
    cabecalho.classList.toggle('oculto', !(m || lugar));
    dd.querySelector('.escala-edicao-opcoes-traco-cabecalho').classList.toggle('oculto', !(m || lugar));
    var comTitulos = !!m && [tem.funcao, tem.dia, tem['em-diante']].filter(Boolean).length > 1;
    [].forEach.call(dd.querySelectorAll('.escala-edicao-opcoes-titulo'), function (t) { t.classList.toggle('oculto', !comTitulos); });
    dd.querySelector('.escala-edicao-opcoes-ver-funcoes').textContent = m ? L().verFuncoesDe(nome) : '';
    dd.querySelector('.escala-edicao-opcoes-ver-companhia').textContent = cfg.companhia ? L().verDiaNa(cfg.companhia.nome) : '';
    dd.querySelector('.escala-edicao-opcoes-devolver').textContent = cfg.origem ? L().devolverA(cfg.origem) : '';
    /* o traço entre a parte do lugar e o Neste dia, só com as duas; o do Deste dia em diante e o do Ver, só com algo em
       cima */
    var emCima = tem.funcao || tem.dia;
    dd.querySelector('.escala-edicao-opcoes-traco-dia').classList.toggle('oculto', !(tem.funcao && tem.dia));
    dd.querySelector('.escala-edicao-opcoes-traco-em-diante').classList.toggle('oculto', !(tem['em-diante'] && emCima));
    dd.querySelector('.escala-edicao-opcoes-traco').classList.toggle('oculto', !(tem.ver && (emCima || tem['em-diante'])));
    /* o sinal à direita do Remover deste dia (a setinha da caixa ao lado, o ícone do painel da sub-tela ou nada, quando ele
       sai na hora) e do Editar a troca (a setinha do Qual troca ou o ícone do painel da troca), pelo mesmo código da célula;
       na célula, quem põe é ela (escalas-celula-editar-acoes.js › prepararMenu) */
    if (cfg.visao !== 'celula' && m && RosterWork.escalasCelulaAcoes) RosterWork.escalasCelulaAcoes.sinais(dd, m.cpf, trocasDaLinha(cfg));
    /* a parte da extrajornada depende do mês dela (lido uma vez): chegando com o menu aberto, ele se refaz */
    var X = RosterWork.escalasCelulaExtra;
    if (X && m && X.semMes(diaAberto()) && deExtra(ed().militarDoDia(m.cpf))) {
      X.adiantar(diaAberto()).then(function (lido) { if (lido && dd.isConnected && dd.classList.contains('dropdown--aberto')) preparar(dd, cfg); });
    }
    /* o Editar em quais unidades fica depende das unidades da companhia (lidas uma vez): chegando com o menu aberto, ele se refaz */
    var R = RosterWork.escalasPainelRemanejar;
    if (R && !R.unidadesProntas()) {
      R.prepararUnidades().then(function () { if (dd.isConnected && dd.classList.contains('dropdown--aberto')) preparar(dd, cfg); });
    }
    /* a linha vazia: no dia que o rascunho toca, a lista do Pôr um militar aqui já começa a ser lida */
    if (cfg.tipo === 'vaga' && !cfg.estagiario && RosterWork.escalasPainelLinhaCobrir) RosterWork.escalasPainelLinhaCobrir.adiantar(cfg);
  }

  /* ---------- o que cada item faz ---------- */

  /* o cartão ao lado do menu da linha (item = o item clicado): modo 'quem' (o Pôr um militar aqui da vaga) ou 'horario' (o
     horário do estagiário) */
  function cartao(cfg, modo, item) {
    if (!RosterWork.escalasPainelLinha) return;
    RosterWork.escalasPainelLinha.abrir({
      linha: cfg.linha, modo: modo, tipo: cfg.tipo === 'vaga' ? 'vaga' : cfg.tipo === 'sem' ? 'sem' : 'funcao',
      posto: cfg.posto || null, funcao: cfg.funcao || null, rotulo: cfg.rotulo || null, militar: cfg.militar || null,
      periodos: (cfg.periodos || []).map(copiar), aberta: !!cfg.aberta, estagiario: !!cfg.estagiario, item: item
    });
  }

  /* o Remover do dia que não cabe na caixa (pedido pela caixa 2, naSubtela): a sub-tela já com ele (trocaId: já na parte
     dessa troca, o Cancelar a troca da linha riscada da célula) */
  function removerDoDia(cfg, trocaId) {
    var mil = ed().militarDoDia(cfg.militar.cpf);
    if (!mil || !RosterWork.escalasPainelRemover) return;
    RosterWork.escalasPainelRemover.abrir({ cpf: mil.cpf, trocaId: trocaId || null });
  }

  /* a mudança de dia ainda no rascunho ('vem' ou 'sai'): sair dela é largá-la, na hora, com o Desfazer */
  function largarMudanca(cpf, sentido, senao) {
    if (ed().mudancaNoRascunho(cpf) !== sentido) { senao(); return; }
    ed().mudar(function () { ed().largarMudancaDia(cpf); });
  }

  /* Cancelar a folga (ele volta ao serviço no horário dela) e Desfazer a mudança (o serviço volta para este dia e sai do
     dia novo): na hora, com o Desfazer; a linha da caixa De folga e a riscada da célula usam as mesmas. Com a extra dele
     por cima da folga (o banco diz as horas na chave extra de cada linha dela), o Cancelar a folga confirma antes, com o
     texto da página Folgas: cancelada, ele fica de serviço e de extra no mesmo horário */
  function cancelarFolga(cfg) {
    confirmarCancelarFolga(cfg.folga, function () { ed().mudar(function () { ed().cancelarFolga(cfg.folga.lancamento_id); }); });
  }
  /* o cancelar() da folga f, com a confirmação quando vale (também o Cancelar da lista do serviço,
     escalas-celula-servico-caixa.js) */
  function confirmarCancelarFolga(f, cancelar) {
    var R = RosterWork;
    var linhas = ((ed().dados() || {}).folgas || []).filter(function (x) { return !!f.lancamento_id && x.lancamento_id === f.lancamento_id; });
    var faixas = [];
    (linhas.length ? linhas : [f]).forEach(function (l) {
      (l.extra || []).forEach(function (x) { faixas.push([R.horario.curta(x.hi), R.horario.curta(x.hf)]); });
    });
    if (!faixas.length || !R.confirmar) { cancelar(); return; }
    R.confirmar({
      tipo: 'aviso', confirmarPerigo: true, aoConfirmar: cancelar,
      mensagem: R.mensagens.folgas.confirmarCancelar + ' ' + R.mensagens.escala.cancelarFolgaExtra(faixas)
    });
  }
  function desfazerMudanca(cfg) {
    var m = cfg.folga && cfg.folga.mudanca;
    largarMudanca(cfg.militar.cpf, 'sai', function () {
      if (m) ed().mudar(function () { ed().desfazerMudanca(m.id, String(m.para_iso || '').slice(0, 10)); });
    });
  }

  /* a saída marcada da linha: a da linha riscada ou a de quem faz neste dia o último serviço antes dela (a leitura do
     dia): { saida, ultimo, dias } */
  function saidaDa(cfg) {
    if (cfg.tipo === 'saida') return { saida: cfg.saida, ultimo: cfg.ultimo || null, dias: cfg.dias || [] };
    return RosterWork.escalasPainelCiclo.saidaMarcada(cfg.militar.cpf);
  }
  /* Cancelar a saída (na hora, com o Desfazer) e Mudar a saída (a pergunta Último serviço na caixa 2, opcoes = { dentro }):
     as guarnições do painel (escalas-painel-ciclo.js); a célula usa as mesmas */
  function cancelarSaida(cfg) {
    var s = saidaDa(cfg);
    if (s) RosterWork.escalasPainelCiclo.cancelarSaida(cfg.militar, s.saida);
  }
  function mudarSaida(cfg, opcoes) {
    var s = saidaDa(cfg);
    if (s) RosterWork.escalasPainelCiclo.perguntarMudarSaida(cfg.militar, s, opcoes);
  }

  /* os menus ao lado do menu da linha, que fica aberto (escalas-painel-ao-lado.js): o Mudar o horário e onde fica do
     militar e o Editar onde fica do estagiário (escalas-painel-funcoes.js), o Mudar onde fica do estagiário (o Posto,
     escalas-estagio-posto.js) e o cartão do Pôr um militar aqui e do horário do estagiário (escalas-painel-linha.js); o clique de novo no item fecha */
  function aoLado(abrir) {
    return function (cfg, opcoes) {
      var AL = RosterWork.escalasPainelAoLado, item = opcoes && opcoes.botao;
      if (!AL || !item) return;
      if (AL.abertoEm(item)) { AL.fechar(); return; }
      abrir(cfg, item);
    };
  }
  var editarFuncoes = aoLado(function (cfg, item) { RosterWork.escalasPainelFuncoes.abrir(cfg, item); });

  /* os itens que o menu faz no painel. Os de NA_CAIXA abrem, pelo clique no item, a caixa 2 da célula ao lado do menu
     (escalas-painel-ao-lado-caixa.js); aqui ficam só os que a caixa e a célula da grade pedem por código (o que não cabe
     na caixa, naSubtela): a sub-tela, já com ele */
  var ACOES = {
    'por-aqui': aoLado(function (cfg, item) { cartao(cfg, 'quem', item); }),
    'horario-onde-fica': editarFuncoes,
    'outra-funcao': editarFuncoes,
    'por-funcao': editarFuncoes,
    'horario-funcao': aoLado(function (cfg, item) { cartao(cfg, 'horario', item); }),
    liberar: function (cfg) {
      var E = RosterWork.escalasEstagioPosto, cpf = cfg.militar && cfg.militar.cpf;
      ed().mudar(function () { if (cpf && estagiario(cpf)) E.voltarAoAutomatico(cpf); else A().liberar(cfg); });
    },
    'remover-funcao': function (cfg) {
      var E = RosterWork.escalasEstagioPosto, cpf = cfg.militar && cfg.militar.cpf, periodos = cfg.periodos.map(copiar);
      ed().mudar(function () {
        if (cpf && estagiario(cpf)) E.removerFuncao(cpf, cfg.posto, cfg.funcao, periodos);
        else A().removerDaFuncao(cfg, periodos);
      });
    },
    'horario-dia': function (cfg) { RosterWork.escalasPainelHorarioDia.abrir({ cpf: cfg.militar.cpf }); },
    'horario-estagio': function (cfg) { RosterWork.escalasPainelHorarioDia.abrir({ cpf: cfg.militar.cpf }); },
    'onde-estagio': aoLado(function (cfg, item) { RosterWork.escalasEstagioPosto.abrirMudar(cfg.militar.cpf, item); }),
    'mudar-dia': function (cfg) { RosterWork.escalasPainelMudarDia.abrir({ cpf: cfg.militar.cpf }); },
    'mudar-estagio': function (cfg) { RosterWork.escalasPainelMudarDia.abrir({ cpf: cfg.militar.cpf, estagio: true }); },
    'registrar-troca': function (cfg) { ed().registrarTroca(cfg.militar.cpf); },
    'remover-dia': function (cfg, opcoes) {
      largarMudanca(cfg.militar.cpf, 'vem', function () { removerDoDia(cfg, opcoes && opcoes.trocaId); });
    },
    /* o Cancelar a saída e o Cancelar a entrada (as guarnições do painel, escalas-painel-ciclo.js e
       escalas-painel-mudar-entrada.js), na hora */
    'cancelar-saida': cancelarSaida,
    'cancelar-entrada': function (cfg) { RosterWork.escalasPainelMudarEntrada.cancelar(cfg.militar); },
    'cancelar-folga': cancelarFolga,
    'desfazer-mudanca': desfazerMudanca,
    /* quem foi remanejado daqui: a tela do Remover do dia, já com ele (Devolver ou Tirar do dia) */
    devolver: function (cfg) { RosterWork.escalasPainelRemover.abrir({ cpf: cfg.militar.cpf }); },
    /* a outra aba, já com o menu dele aberto */
    'ver-funcoes': function (cfg) { ed().verMilitar(cfg.militar.cpf); },
    /* o Oficial de Área no pelotão: o dia dele é o da companhia; abre o dia dela, na aba Funções, já com o menu dele */
    'ver-companhia': function (cfg) {
      var cia = cfg.companhia;
      RosterWork.escalasPainel.abrirDia({ unidadeId: cia.id, iso: ed().iso(), unidadeNome: cia.nome, unidadeCidade: cia.cidade },
        'distribuicao', { abrirMenuDe: cfg.militar.cpf });
    }
  };

  /* os itens que abrem um menu ao lado: o menu da linha fica aberto */
  var AO_LADO = { 'horario-onde-fica': true, 'outra-funcao': true, 'por-funcao': true, 'onde-estagio': true, 'por-aqui': true, 'horario-funcao': true };
  /* os que a célula da grade abre na caixa 2: no painel, a mesma caixa ao lado do menu da linha, com o mesmo código */
  var NA_CAIXA = { 'horario-dia': true, 'horario-estagio': true, 'mudar-dia': true, 'mudar-estagio': true, 'mudar-unidade': true, 'oficial-area': true, 'remover-dia': true,
    'folga-dia': true, 'remover-guarnicao': true, 'mudar-guarnicao': true, 'mudar-saida': true, 'mudar-entrada': true,
    'horario-folga': true, 'mudar-mudanca': true, 'folga-mudanca': true, devolver: true, afastamento: true, viagem: true,
    'afastamento-folga': true, 'extra-horario': true, 'extra-unidade': true, 'extra-remover': true,
    'editar-troca': true, 'cancelar-troca': true };
  /* os dois da troca levam as trocas da linha, lidas na hora (escalas-celula-cancelar-troca.js lê cfg.trocas) */
  var DA_TROCA = { 'editar-troca': true, 'cancelar-troca': true };

  /* um item da linha (o clique no menu, ou por código; opcoes: { trocaId } no Remover deste dia pedido pelo Cancelar a
     troca da célula; { botao } no item clicado) */
  function fazer(linha, acao, opcoes) {
    var cfg = cfgs.get(linha), botao = opcoes && opcoes.botao;
    if (!cfg || !linha.isConnected || !ed().livre()) return;
    if (AO_LADO[acao] && !botao) { aoLadoPorCodigo(linha, acao); return; }
    if (AO_LADO[acao]) { ACOES[acao](cfg, opcoes || null); return; }
    if (botao && NA_CAIXA[acao]) {
      var cfgDoItem = DA_TROCA[acao] ? Object.assign({}, cfg, { trocas: trocasDaLinha(cfg) }) : cfg;
      if (RosterWork.escalasPainelAoLadoCaixa) RosterWork.escalasPainelAoLadoCaixa.fazer(cfgDoItem, acao, botao);
      return;
    }
    if (!ACOES[acao]) return;
    /* o menu das funções aberto guarda o que foi respondido (a lista se refaz pelo item escolhido) */
    if (RosterWork.escalasPainelAoLado) RosterWork.escalasPainelAoLado.fechar('guardar');
    if (RosterWork.fecharDropdowns) RosterWork.fecharDropdowns();
    /* a pergunta das guarnições que ficou aberta (na caixa 2) fica respondida */
    if (RosterWork.escalasPainelCiclo && RosterWork.escalasPainelCiclo.fecharPergunta) RosterWork.escalasPainelCiclo.fecharPergunta('guardar');
    ACOES[acao](cfg, opcoes || null);
  }

  /* o item que abre ao lado, pedido por código (o menu pedido já com o item, abrirMenuPedido): o menu da linha abre e o
     item abre ao lado dele, depois do clique que pediu (ele ainda chega ao document, e o geral-dropdown fecharia o menu) */
  function aoLadoPorCodigo(linha, acao) {
    setTimeout(function () {
      var dd = linha.querySelector('.escala-edicao-opcoes'), item = dd && dd.querySelector('[data-acao="' + acao + '"]');
      if (!item || !linha.isConnected || !ed().livre()) return;
      abrir(linha);
      if (!item.classList.contains('oculto')) fazer(linha, acao, { botao: item });
    }, 0);
  }

  /* o que não cabe na caixa ao lado (escalas-painel-ao-lado-caixa.js): a sub-tela do painel, já com ele (o Remover deste
     dia da troca e de quem entrou de mais de um jeito, já na troca trocaId; o Tirar do dia de quem foi a outra unidade, na
     tela do Devolver) */
  function naSubtela(cfg, acao, trocaId) {
    if (acao === 'remover-dia' && cfg.tipo === 'fora') acao = 'devolver';
    if (ACOES[acao]) ACOES[acao](cfg, trocaId ? { trocaId: trocaId } : null);
  }

  /* ---------- a linha ---------- */

  /* a dica do que o clique faz ("Editar 2ºSgt. Sergio"), no lápis e no nome; no nome, embaixo do erro da linha (o que já
     estava na linha ou no nome, escalas-painel-editar.js › dicasDaLinha), numa dica só (o Sobreaviso usa a mesma) */
  function dicaDaAcao(linha, lapis, acao) {
    if (lapis) lapis.setAttribute('data-dica', acao);
    var pessoa = linha && linha.querySelector('.escala-edicao-pessoa');
    if (!pessoa) return;
    var antes = [linha.getAttribute('data-dica'), pessoa.getAttribute('data-dica')].filter(Boolean).join('\n');
    linha.removeAttribute('data-dica');
    pessoa.setAttribute('data-dica', (antes ? antes + '\n' : '') + acao);
  }

  function na(linha, cfg) {
    var lugar = linha && linha.querySelector('.escala-edicao-acoes');
    if (!lugar) return;
    cfg.visao = cfg.visao || 'funcoes';
    /* as unidades da companhia (o Editar em quais unidades fica) já começam a ser lidas para quando o menu abrir (lidas uma vez) */
    if (RosterWork.escalasPainelRemanejar && !RosterWork.escalasPainelRemanejar.unidadesProntas()) {
      RosterWork.escalasPainelRemanejar.prepararUnidades();
    }
    /* sem nenhum item que valha, a linha fica sem o lápis */
    var vale = itens(cfg);
    if (!Object.keys(vale).some(function (k) { return vale[k]; })) return;
    var dd = RosterWork.tpl('tpl-escala-edicao-opcoes');
    if (!dd) return;
    var lapis = dd.querySelector('.escala-edicao-lapis');
    var acao = cfg.militar ? L().editar(nomeDe(cfg.militar)) : L().editarVaga;
    lapis.setAttribute('aria-label', acao);
    dicaDaAcao(linha, lapis, acao);
    lugar.appendChild(dd);
    linha.classList.add('escala-edicao-linha--menu');
    linha.setAttribute('data-linha', cfg.tipo);   // o tipo da linha (o passo a passo acha a linha certa por ele)
    /* o Ver o dia e o Ver as funções acham a linha dele; a do bloco só para ver não, para o menu abrir na do posto */
    if (cfg.militar && cfg.tipo !== 'exibida') linha.setAttribute('data-cpf', cfg.militar.cpf);
    cfg.linha = linha;
    cfgs.set(linha, cfg);
    /* o clique no lápis chega aqui antes do ouvinte do document, que abre o menu: antes, só os itens que valem */
    lapis.addEventListener('click', function () { if (!dd.classList.contains('dropdown--aberto')) preparar(dd, cfg); });
    /* o resto da linha também abre o menu (o clique não segue para o document, que fecharia o menu em seguida). O clique
       num menu ou num campo de seleção, não: pelo caminho de quando ele aconteceu (o item que se redesenha no clique, como
       a caixa de marcar do Editar onde fica, já saiu da página quando o clique chega aqui) */
    linha.addEventListener('click', function (ev) {
      if (ev.composedPath().some(function (n) { return n.classList && n.classList.contains('dropdown'); })) return;
      ev.stopPropagation();
      if (!ed().livre()) return;
      if (!dd.classList.contains('dropdown--aberto')) preparar(dd, cfg);
      RosterWork.abrirDropdown(dd);
    });
    [].forEach.call(dd.querySelectorAll('[data-acao]'), function (b) {
      b.addEventListener('click', function () { fazer(linha, b.getAttribute('data-acao'), { botao: b }); });
    });
  }

  /* abre o menu da linha (a outra aba, pelo Ver o dia ou o Ver as funções): ela vai à vista e o menu abre */
  function abrir(linha) {
    var cfg = cfgs.get(linha), dd = linha && linha.querySelector('.escala-edicao-opcoes');
    if (!cfg || !dd || !linha.isConnected) return;
    linha.scrollIntoView({ block: 'nearest' });
    preparar(dd, cfg);
    RosterWork.abrirDropdown(dd);
  }

  /* o menu na caixa flutuante da célula da grade: o mesmo molde e os mesmos itens que valem; escolher(acao, botao) faz o
     item na célula. Devolve o menu (sem o lápis) */
  function menuDaCelula(cfg, escolher) {
    var dd = RosterWork.tpl('tpl-escala-edicao-opcoes');
    if (!dd) return null;
    cfg.visao = 'celula';
    preparar(dd, cfg);
    var menu = dd.querySelector('.escala-edicao-opcoes-menu');
    [].forEach.call(menu.querySelectorAll('[data-acao]'), function (b) {
      b.addEventListener('click', function () { escolher(b.getAttribute('data-acao'), b); });
    });
    return menu;
  }

  window.RosterWork.escalasPainelLinhaMenu = { na: na, fazer: fazer, abrir: abrir, menuDaCelula: menuDaCelula, naSubtela: naSubtela,
    largarMudanca: largarMudanca, cancelarFolga: cancelarFolga, confirmarCancelarFolga: confirmarCancelarFolga, desfazerMudanca: desfazerMudanca,
    cancelarSaida: cancelarSaida, mudarSaida: mudarSaida, dica: dicaDaAcao, trocasDeQuemEntrou: trocasDeQuemEntrou,
    linhaDoTrocado: linhaDoTrocado, linhaDoRemanejado: linhaDoRemanejado };
})();
