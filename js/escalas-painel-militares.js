/* ============================================================
   ESCALAS — as linhas por pessoa do painel do dia, com as peças da
   lista do escalas-painel-editar.js (.sub.lista: a linha, o bloco e
   o lápis):
   - a aba Militares do painel do dia (só para quem edita o dia; também
     pelo Militares do dia, no No serviço da caixa do pelotão na grade;
     escalas-painel-editar.js › mostrarMilitares), no lugar das
     funções: quem está
     de serviço no dia, uma caixa por grupo, na ordem dos grupos da
     célula da grade (Guarnição, Por troca, Adicionados neste dia,
     Remanejados, Extrajornada, Estagiários e Sobreaviso), só os que
     têm alguém. Cada nome com o horário daquele jeito de entrar e, em
     cinza embaixo, o que o grupo não diz (no lugar de quem e o RW da
     troca, de que unidade veio, de que dia mudou, para onde foi uma
     parte). Quem entrou de mais de um jeito aparece em cada grupo; quem
     saiu do dia (o trocado, o remanejado inteiro para outra unidade)
     não aparece (fica nas caixas da aba Funções, abaixo). O clique no
     nome abre o mesmo menu da aba Funções: o
     dia da pessoa e o Ver as funções (escalas-painel-linha-menu.js,
     visao 'militares'); o nome do título de cada grupo abre o Adicionar
     dele, o mesmo item do Editar (menuDoTitulo); o Sobreaviso é o bloco
     dele (escalas-painel-sobreaviso.js, naLista), com o lápis dele e o
     Editar o sobreaviso no título.
     contar(): quantos há (o número do item no menu do dia da grade);
   - na aba Funções, depois do De folga, uma caixa como a dela: Saiu
     da guarnição (quem saiu da guarnição e não faz mais o serviço
     deste dia, a lista saidas do ler_distribuicao_dia, riscado, com o
     último serviço (a saída à mão; nas outras, a data da saída) e o
     Mudar a saída e o Cancelar a saída no lápis); depois dela, as
     linhas que a célula da grade também mostra, cada uma com o menu
     dela no lápis: Saiu por troca (riscado, com quem entrou e o RW),
     Em outra unidade (o remanejado daqui, riscado, com para onde foi)
     e Fora da escala (a mesma lista da grade naquele dia, com o nome em
     vermelho ou amarelo e o "Fora da escala" ou "Entra em DD/MM").
   Não cria HTML (clona os moldes) nem escreve estilo.
   API: RosterWork.escalasPainelMilitares.{ doDia(corpo, dados, ctx),
   contar(), caixaSaidas(dados), caixaSaiuPorTroca(dados),
   caixaEmOutraUnidade(dados), caixaForaDaEscala() (cada caixa, ou
   null) }
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  /* os grupos, na ordem da célula da grade (o Sobreaviso vem depois, com o bloco dele) */
  var GRUPOS = ['guarnicao', 'troca', 'pontual', 'remanejado', 'extra', 'estagio'];

  /* o RW das trocas do dia (a leitura escala_motivos, a mesma da dica da grade), por quem entrou: { cpf: [{ rw, com }] }.
     Lido de novo só quando as trocas na tela mudam (chave); dados nulo enquanto a leitura não chega */
  var rw = { chave: '', dados: null };
  /* as linhas da troca na tela, para o RW quando ele chegar: [{ el, cpf, nome }] */
  var trocasNaTela = [];

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function msg() { return RosterWork.mensagens.escala; }
  function T() { return RosterWork.mensagens.escala.militaresDia; }
  function nomeDe(x) { return ((x.grad || '') + ' ' + (x.nome || '')).trim(); }
  function diaMes(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }

  /* um grupo: a caixa com o título e o bloco das linhas. Na lista Militares do dia, sem a coluna do nome da função; na
     Funções (comoFuncoes), o bloco das caixas dela, com a coluna vazia, como o De folga */
  function caixaGrupo(titulo, comoFuncoes) {
    var caixa = RosterWork.painel.criarCaixa(titulo), grupo = ed().lista.novoGrupo([], null);
    if (!caixa || !grupo) return null;
    if (!comoFuncoes) grupo.el.classList.add('escala-edicao-grupo--militares');
    caixa.appendChild(grupo.el);
    return { caixa: caixa, linhas: grupo.linhas };
  }

  /* ---------- quem está no dia ---------- */

  /* quem está de serviço no dia (fora o sobreaviso), na ordem da lista de militares do dia (a unidade e a antiguidade):
     [o militar do dia, escalas-painel-editar.js › militarDoDia]. Quem foi inteiro para outra unidade fica de fora */
  function pessoasDoDia(dados) {
    var api = ed(), uid = String(api.unidadeId()), noDia = {}, visto = {}, lista = [];
    (dados.postos || []).forEach(function (po) {
      (po.funcoes || []).forEach(function (f) { (f.militares || []).forEach(function (m) { noDia[m.cpf] = true; }); });
    });
    (dados.sem_funcao || []).forEach(function (m) { noDia[m.cpf] = true; });
    (dados.picker || []).forEach(function (u) {
      (u.militares || []).forEach(function (pm) {
        if (visto[pm.cpf] || !noDia[pm.cpf]) return;
        visto[pm.cpf] = true;
        var rm = pm.remanejado;
        if (rm && !rm.fica && String(rm.de) === uid && !rm.parte) return;
        var mil = api.militarDoDia(pm.cpf);
        if (mil && mil.janelas.length) lista.push(mil);
      });
    });
    return lista;
  }

  /* o jeito de cada um entrar, por grupo: { grupo: [{ mil, periodos, abaixo, troca }] } (troca: { cpf, nome } de quem
     saiu, para o RW) */
  function porGrupo(dados) {
    var api = ed(), H = api.horas, LR = RosterWork.escalasPainelRemoverListas, D = msg().dica, uid = String(api.unidadeId());
    var g = {}, estagios = dados.estagios || {}, trocados = dados.trocados || [];
    GRUPOS.forEach(function (n) { g[n] = []; });
    function por(nome, mil, periodos, abaixo, troca) {
      if (periodos.length) g[nome].push({ mil: mil, periodos: periodos, abaixo: abaixo || '', troca: troca || null });
    }
    function deJanelas(janelas) { return H.uniao(janelas.map(H.faixa)).map(H.periodo); }
    function faixaDe(p) { return msg().dasAs(H.curta(p.hi), H.curta(p.hf)); }
    pessoasDoDia(dados).forEach(function (mil) {
      var extra = mil.janelas.filter(function (j) { return j.origem === 'extra'; });
      var resto = mil.janelas.filter(function (j) { return j.origem !== 'extra'; });
      var rm = mil.remanejado, deOutra = mil.daUnidade ? '' : T().daUnidade(mil.unidade);
      if (estagios[mil.cpf]) por('estagio', mil, deJanelas(resto));
      else if (rm && String(rm.de) !== uid) {
        por('remanejado', mil, deJanelas(resto), rm.parte ? D.veioParte(rm.de_nome, faixaDe(rm.parte)) : D.veio(rm.de_nome));
      } else {
        LR.partesDe(mil).forEach(function (p) {
          if (p.origem === 'ciclo') {
            /* na guarnição, só quando ele também está em outra unidade ou uma parte foi para lá */
            var abaixo = mil.parteFora ? D.foiParte(mil.parteFora.para_nome, faixaDe(mil.parteFora.parte))
              : rm && rm.fica ? D.tambem(rm.para_nome) : '';
            por('guarnicao', mil, p.periodos, abaixo);
          } else if (p.origem === 'troca') {
            var t = trocados.filter(function (x) { return x.troca_id === p.trocaId && x.entra === mil.cpf; })[0]
              || trocados.filter(function (x) { return x.troca_id === p.trocaId; })[0];
            por('troca', mil, p.periodos, t ? T().noLugarDe(nomeDe(t), '') : '', t ? { cpf: mil.cpf, nome: nomeDe(t), id: p.trocaId } : null);
          } else if (p.origem === 'mudanca') por('pontual', mil, p.periodos, msg().mudouDeDiaDe(p.mudancaDe));
          else por('pontual', mil, p.periodos, deOutra);
        });
      }
      por('extra', mil, deJanelas(extra), deOutra);
    });
    return g;
  }

  /* quantos estão no dia, cada um uma vez (o sobreaviso junto): o número do No serviço no menu do dia */
  function contar() {
    var api = ed(), d = api.dados();
    if (!d || !api.rascunho()) return 0;
    var cpfs = {};
    pessoasDoDia(d).forEach(function (mil) { cpfs[mil.cpf] = true; });
    var S = RosterWork.escalasPainelSobreaviso;
    if (S && S.doDia) S.doDia(d.sobreaviso, api.iso()).forEach(function (m) { cpfs[m.cpf] = true; });
    return Object.keys(cpfs).length;
  }

  /* ---------- o RW das trocas ---------- */

  /* t = { cpf (quem entrou), nome (quem saiu), entrou (na caixa Saiu por troca: o nome de quem entrou) }: o RW pelas trocas
     de quem entrou */
  function textoDaTroca(t) {
    var deles = (rw.dados && rw.dados[t.cpf] && rw.dados[t.cpf].trocas) || [];
    var x = deles.filter(function (y) { return y.com === t.nome; })[0] || (deles.length === 1 ? deles[0] : null);
    return t.entrou ? T().noLugarDele(t.entrou, x ? x.rw : '') : T().noLugarDe(t.nome, x ? x.rw : '');
  }
  function lerRw(uid, iso, ids) {
    var chave = uid + '|' + iso + '|' + ids.sort().join(',');
    if (rw.chave === chave || !RosterWork.escalasDados || !RosterWork.escalasDados.motivos) return;
    var este = rw = { chave: chave, dados: null };
    RosterWork.escalasDados.motivos([uid], iso, iso).then(function (r) {
      if (rw !== este || !r) return;
      este.dados = (r[iso] && r[iso].militares) || {};
      trocasNaTela.forEach(function (t) { if (t.el.isConnected) t.el.textContent = textoDaTroca(t); });
    }).catch(function () { /* sem o RW: fica o no lugar de quem */ });
  }

  /* ---------- a lista ---------- */

  /* a linha de um jeito de entrar: o nome, o horário dele e, embaixo, o que o grupo não diz; o clique, o menu do dia da
     pessoa (todo o horário dela no dia) */
  function linhaDe(parte) {
    var api = ed(), P = api.lista, mil = parte.mil;
    var fs = api.funcoesDoMilitar(mil.cpf);
    var sf = ((api.dados() || {}).sem_funcao || []).filter(function (x) { return x.cpf === mil.cpf; })[0];
    var deFuncao = (fs[0] && fs[0].m) || sf || {};
    /* a linha de sempre (os ícones de regra, CNH e outra unidade vêm do militar da função), sem o ícone de origem (o grupo
       já diz) e sem o Fixado, que é de cada função */
    var base = Object.assign({}, deFuncao, { cpf: mil.cpf, grad: mil.grad, nome: mil.nome, fixado: false });
    var linha = P.linhaMilitar(Object.assign({}, base, { periodos: parte.periodos }), { semIcone: true });
    if (!linha) return null;
    if (parte.abaixo) {
      var el = RosterWork.tpl('tpl-escala-militares-funcoes');
      if (el) {
        var texto = el.querySelector('.escala-militares-funcoes-texto');
        texto.textContent = parte.abaixo;
        if (parte.troca) {
          var t = Object.assign({ el: texto }, parte.troca);
          texto.textContent = textoDaTroca(t);
          trocasNaTela.push(t);
        }
        linha.appendChild(el);
      }
    }
    if (P.editavel()) {
      var dia = api.horas.uniao(mil.janelas.map(api.horas.faixa)).map(api.horas.periodo);
      P.menuNaLinha(linha, { tipo: 'militar', visao: 'militares', militar: Object.assign(base, { periodos: dia }), periodos: dia });
    }
    return linha;
  }

  function tituloDe(nome, dados) {
    return nome === 'guarnicao' ? T().guarnicao(dados.guarnicao) : T()[nome];
  }

  /* o nome do título de um grupo, para quem edita o dia, abre o Adicionar dele: o mesmo item, com o mesmo nome e o mesmo
     código do Editar (o da guarnição, os Adicionados neste dia e os Remanejados abrem ao lado; o Por troca abre o
     formulário da troca no painel); a Extrajornada e os Estagiários, os títulos da aba Funções. Cada um só quando vale,
     como no Editar; sem ele, o título fica só para ler */
  function menuDoTitulo(nome, caixa, dados) {
    var P = ed().lista, pecas = RosterWork.escalasPainel.pecas, t = msg().titulo;
    if (nome === 'extra') { P.menuDaExtra(caixa); return; }
    if (nome === 'estagio') { P.menuDosEstagiarios(caixa, dados); return; }
    if (!P.editavel()) return;
    if (nome === 'guarnicao') {
      var letra = dados.guarnicao || '';
      var item = P.itemAoLado(pecas.menuNoTitulo(caixa, null, t.guarnicao(letra)), 'tpl-escala-titulo-guarnicao', 'guarnicao');
      if (item) {
        item.querySelector('.escala-celula-letra').textContent = letra;
        item.querySelector('.escala-celula-sem-letra').classList.toggle('oculto', !!letra);
      }
    } else if (nome === 'troca') {
      pecas.itemNoTitulo(pecas.menuNoTitulo(caixa, null, t.troca), 'tpl-escala-titulo-troca', function () { ed().registrarTroca(); });
    } else if (nome === 'pontual') {
      P.itemAoLado(pecas.menuNoTitulo(caixa, null, t.pontual), 'tpl-escala-titulo-neste-dia', 'neste-dia');
    } else if (nome === 'remanejado' && RosterWork.escalasPainelRemanejar) {
      /* o Remanejar militar depende das unidades da companhia (lidas uma vez): sem elas ainda, o título ganha o menu quando
         elas chegam */
      var R = RosterWork.escalasPainelRemanejar;
      var porMenu = function () {
        if (R.podeTrazer()) P.itemAoLado(pecas.menuNoTitulo(caixa, null, t.remanejado), 'tpl-escala-titulo-remanejar', 'trazer');
      };
      if (R.unidadesProntas()) porMenu();
      else R.prepararUnidades().then(function () { if (caixa.isConnected) porMenu(); });
    }
  }

  /* a lista no corpo do painel: os grupos com alguém, o Sobreaviso e, ninguém, o vazio */
  function doDia(corpo, dados, ctx) {
    trocasNaTela = [];
    var g = porGrupo(dados), alguem = false, ids = [];
    GRUPOS.forEach(function (nome) {
      if (!g[nome].length) return;
      var caixa = caixaGrupo(tituloDe(nome, dados));
      if (!caixa) return;
      menuDoTitulo(nome, caixa.caixa, dados);
      g[nome].forEach(function (parte) {
        var l = linhaDe(parte);
        if (l) caixa.linhas.appendChild(l);
        if (parte.troca && ids.indexOf(parte.troca.id) < 0) ids.push(parte.troca.id);
      });
      corpo.appendChild(caixa.caixa);
      alguem = true;
    });
    if (ids.length) lerRw(String(ed().unidadeId()), ed().iso(), ids);
    /* o sobreaviso da companhia, com o lápis dele (sem ninguém, o bloco fica escondido) */
    var S = RosterWork.escalasPainelSobreaviso;
    if (S) {
      S.montar(corpo, dados, ctx, true);
      if (S.doDia && S.doDia(dados.sobreaviso, ctx.iso).length) alguem = true;
    }
    if (!alguem) {
      var vazio = RosterWork.tpl('tpl-escala-distribuicao-estado');
      if (vazio) { vazio.textContent = T().vazio; corpo.appendChild(vazio); }
    }
  }

  /* na aba Funções: quem saiu da guarnição e não faz mais o serviço deste dia, riscado, com o último serviço (ou a data da
     saída) embaixo do nome e, no lápis, o Mudar a saída (só na saída à mão) e o Cancelar a saída; ninguém, sem a caixa */
  function caixaSaidas(dados) {
    var saidas = dados.saidas || [];
    if (!saidas.length) return null;
    var P = ed().lista, g = caixaGrupo(msg().blocoSaiuGuarnicao, true);
    if (!g) return null;
    saidas.forEach(function (x) {
      var m = { cpf: x.cpf, grad: x.grad, nome: x.nome, periodos: [{ hi: x.hi, hf: x.hf }] };
      var linha = P.linhaMilitar(m, { folga: true, icone: 'icone-origem-saida' });
      if (!linha) return;
      var el = RosterWork.tpl('tpl-escala-militares-funcoes');
      /* a saída à mão diz o último serviço (a data da pergunta do Mudar a saída); as outras, o dia da saída */
      if (el) {
        el.querySelector('.escala-militares-funcoes-texto').textContent = x.ultimo ? msg().ultimoNaGuarnicao(diaMes(x.ultimo)) : msg().saiuDaGuarnicao(diaMes(x.saida));
        linha.appendChild(el);
      }
      P.menuNaLinha(linha, { tipo: 'saida', militar: m, saida: x.saida, ultimo: x.ultimo || null, dias: x.dias || [] });
      g.linhas.appendChild(linha);
    });
    return g.caixa;
  }

  /* ---------- as linhas que a célula da grade também mostra ---------- */

  /* a linha de uma das caixas abaixo: o nome, o horário e o ícone (riscado: quem saiu do dia) e, embaixo, em cinza, cada
     texto; o menu, o mesmo do nome na célula (cfg, escalas-painel-linha-menu.js). Devolve { linha, textos } */
  function linhaComTextos(m, op, textos, cfg) {
    var P = ed().lista, linha = P.linhaMilitar(m, op), els = [];
    if (!linha) return null;
    textos.forEach(function (texto) {
      var el = RosterWork.tpl('tpl-escala-militares-funcoes');
      if (!el) return;
      var span = el.querySelector('.escala-militares-funcoes-texto');
      span.textContent = texto;
      els.push(span);
      linha.appendChild(el);
    });
    if (cfg) P.menuNaLinha(linha, cfg);
    return { linha: linha, textos: els };
  }

  /* Saiu por troca: quem saiu do dia numa troca (a lista trocados da leitura do dia), riscado, com o horário de quem entrou
     no lugar dele e, embaixo, quem entrou e o RW (um por troca, lido como na aba Militares); o menu, o da linha riscada da
     célula (o Editar e o Cancelar a troca e, se era o último serviço dele, os da guarnição). Ninguém, sem a caixa */
  function caixaSaiuPorTroca(dados) {
    var api = ed(), H = api.horas, LM = RosterWork.escalasPainelLinhaMenu, vistos = {}, ids = [], g = null;
    trocasNaTela = [];
    (dados.trocados || []).forEach(function (x) {
      if (vistos[x.cpf] || !LM) return;
      vistos[x.cpf] = true;
      var cfg = LM.linhaDoTrocado(x.cpf);
      if (!cfg) return;
      var janelas = [], deQuem = [];
      cfg.trocas.forEach(function (t) {
        if (ids.indexOf(t.troca_id) < 0) ids.push(t.troca_id);
        var entra = t.entra ? api.militarDoDia(t.entra) : null;
        if (!entra) return;
        janelas = janelas.concat(entra.janelas.filter(function (j) { return j.origem === 'troca' && j.troca_id === t.troca_id; }));
        deQuem.push({ cpf: entra.cpf, nome: nomeDe(cfg.militar), entrou: nomeDe(entra) });
      });
      var m = Object.assign({}, cfg.militar, { periodos: H.uniao(janelas.map(H.faixa)).map(H.periodo) });
      var feita = linhaComTextos(m, { folga: true, icone: 'icone-origem-troca' }, deQuem.map(textoDaTroca), cfg);
      if (!feita) return;
      feita.textos.forEach(function (el, i) { trocasNaTela.push(Object.assign({ el: el }, deQuem[i])); });
      g = g || caixaGrupo(msg().blocoSaiuPorTroca, true);
      if (g) g.linhas.appendChild(feita.linha);
    });
    if (ids.length) lerRw(String(api.unidadeId()), api.iso(), ids);
    return g ? g.caixa : null;
  }

  /* Em outra unidade: quem foi daqui para outra unidade nesse dia (o dia todo ou só uma parte; quem fica nas duas
     continua aqui), riscado, com o horário que foi e, embaixo, para onde (o Foi da dica da grade); o menu, o da linha
     riscada da célula (o Devolver e o Editar em quais unidades fica). Ninguém, sem a caixa */
  function caixaEmOutraUnidade(dados) {
    var api = ed(), H = api.horas, D = msg().dica, LM = RosterWork.escalasPainelLinhaMenu, vistos = {}, g = null;
    (dados.picker || []).forEach(function (u) {
      (u.militares || []).forEach(function (x) {
        if (vistos[x.cpf] || !LM) return;
        vistos[x.cpf] = true;
        var cfg = LM.linhaDoRemanejado(x.cpf);
        if (!cfg) return;
        var parte = cfg.militar.periodos[0], mil = api.militarDoDia(x.cpf);
        var periodos = parte ? cfg.militar.periodos : H.uniao(((mil && mil.janelas) || []).map(H.faixa)).map(H.periodo);
        var texto = parte ? D.foiParte(cfg.para, msg().dasAs(H.curta(parte.hi), H.curta(parte.hf))) : D.foi(cfg.para);
        var feita = linhaComTextos(Object.assign({}, cfg.militar, { periodos: periodos }), { folga: true, icone: 'icone-remanejado' }, [texto], cfg);
        if (!feita) return;
        g = g || caixaGrupo(msg().blocoEmOutraUnidade, true);
        if (g) g.linhas.appendChild(feita.linha);
      });
    });
    return g ? g.caixa : null;
  }

  /* Fora da escala: a mesma lista do grupo Fora da escala da célula da grade naquele dia (escalas-celula-fora.js › doDia;
     sem o dia na grade, sem a caixa), na ordem dela: o nome em vermelho (devia estar na escala) ou em amarelo (voltou ou
     saiu há até 5 dias), "Fora da escala" ou "Entra em DD/MM" no lugar do horário e, embaixo, o motivo (o da dica da
     grade, sem o "Fora da escala:" do título, como na aba Guarnições). Para quem edita o dia, o nome que a grade abre tem o lápis com os mesmos itens da caixa dela, sem o Abrir o
     painel do dia */
  function caixaForaDaEscala() {
    var api = ed(), F = RosterWork.escalasCelulaFora, CD = RosterWork.escalasCelulaDica;
    var todos = F ? F.doDia(String(api.unidadeId()), api.iso()) : null;
    var grupo = todos ? F.separar(todos).filter(function (x) { return x.grupo === 'fora'; })[0] : null;
    if (!grupo) return null;
    var g = caixaGrupo(msg().blocoForaDaEscala, true);
    if (!g) return null;
    grupo.lista.forEach(function (p) {
      var feita = linhaComTextos({ cpf: p.cpf, grad: p.grad, nome: p.nome, periodos: [] }, { icone: 'icone-remover-usuario' },
        CD ? [CD.motivoFora(p, msg().guarnicoes.foraMotivo)] : [], null);
      if (!feita) return;
      var linha = feita.linha;
      if (p.vermelho) linha.classList.add('escala-edicao-linha--erro');
      else if (p.aviso) linha.classList.add('escala-edicao-linha--alerta');
      var hora = F.textoDaHora(p), el = hora ? RosterWork.tpl('tpl-escala-edicao-passou') : null;
      if (el) { el.textContent = hora; linha.querySelector('.escala-distribuicao-horas').appendChild(el); }
      if (F.temMenu(p) && api.lista.editavel()) lapisDoFora(linha, p);
      g.linhas.appendChild(linha);
    });
    return g.caixa;
  }

  /* o lápis de quem está fora da escala: o menu com o nome no alto e os itens da caixa da grade; a linha toda abre o menu,
     como as outras do Dia (o clique não segue para o document, que fecharia o menu em seguida; o clique no menu, não) */
  function lapisDoFora(linha, p) {
    var F = RosterWork.escalasCelulaFora, AC = RosterWork.escalasPainelAoLadoCaixa, saida = F.saidaDe(p);
    var dd = RosterWork.tpl('tpl-escala-fora-opcoes');
    var itens = dd ? F.itens(p.cpf, saida, function (acao, b) { if (AC) AC.fazerNoFora(p.cpf, saida, acao, b); }) : null;
    if (!itens) return;
    /* o painel já está aberto: sem o Abrir o painel do dia e sem o traço de antes dele */
    var painel = itens.querySelector('[data-acao="painel"]');
    painel.classList.add('oculto');
    if (painel.previousElementSibling) painel.previousElementSibling.classList.add('oculto');
    dd.querySelector('.dropdown-menu').appendChild(itens);
    var nome = nomeDe(p), acao = msg().linha.editar(nome), lapis = dd.querySelector('.escala-edicao-lapis');
    dd.querySelector('.dropdown-cabecalho-nome').textContent = nome;
    lapis.setAttribute('aria-label', acao);
    linha.querySelector('.escala-edicao-acoes').appendChild(dd);
    if (RosterWork.escalasPainelLinhaMenu) RosterWork.escalasPainelLinhaMenu.dica(linha, lapis, acao);
    linha.classList.add('escala-edicao-linha--menu');
    linha.addEventListener('click', function (ev) {
      if (ev.composedPath().some(function (n) { return n.classList && n.classList.contains('dropdown'); })) return;
      ev.stopPropagation();
      if (ed().livre() && RosterWork.abrirDropdown) RosterWork.abrirDropdown(dd);
    });
  }

  window.RosterWork.escalasPainelMilitares = { doDia: doDia, contar: contar, caixaSaidas: caixaSaidas,
    caixaSaiuPorTroca: caixaSaiuPorTroca, caixaEmOutraUnidade: caixaEmOutraUnidade, caixaForaDaEscala: caixaForaDaEscala };
})();
