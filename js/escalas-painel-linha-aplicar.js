/* ============================================================
   ESCALAS — as mudanças da edição da linha no rascunho do Dia
   (escalas-painel-linha.js monta o cartão; aqui, o que cada escolha
   muda, sempre dentro de um mudar() do escalas-painel-editar.js,
   que grava como um passo só):
   - trocar: quem entra (já de serviço no dia) senta na função
     (fixado) e quem estava sai daquele horário; quem entra, pelo Onde
     ele já está, fica fixado também nos lugares marcados e deixa os
     desmarcados, que ficam vazios;
   - o horário nesta função, o "Ninguém" (a função fica vazia no
     horário; na função que o modelo acumula, o fixado sai e o acúmulo
     volta) e liberar (o ícone da linha);
   - aplicarFuncoes: o menu Editar onde fica (escalas-painel-funcoes.js)
     inteiro, dentro do aoVivo dele;
   - deixou: quem sai da função inteira (a caixa desmarcada, a lixeira do
     Editar os militares e o Remover desta função) não deixa marca
     escondida: ou foi para outra função, ou não pode nela neste dia.
   cfg = { tipo, posto, funcao, militar, periodos } (a linha)
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  /* Chefe de Socorro e Oficial de Área: a função especial vai junto com quem a tem */
  var PAPEL = /^(chefe de socorro|oficial de área)$/i;

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function mesmoLugar(e, posto, funcao) { return e.posto.id === posto.id && e.funcao === funcao; }
  function faixasDe(periodos) { var H = ed().horas; return H.uniao((periodos || []).map(H.faixa)); }
  function uniaoDe(faixas) { return faixas.length ? ed().horas.uniao(faixas) : []; }
  function cruzaAlgum(per, periodos) {
    var H = ed().horas, f = H.faixa(per);
    return periodos.some(function (p) { return !!H.cruza(f, H.faixa(p)); });
  }

  /* quem sai da função quando outro entra nesses horários (fora quem não conta): [{ m, x: [início, fim] }]. Na função
     de vários lugares e com a caixa Automático do dia desmarcada, ninguém (quem entra fica junto; só sai a pessoa que a
     ação diz). dados = a leitura do dia de outra unidade (o Remanejar); sem ela, a do painel */
  function ocupantes(posto, nomeFuncao, periodos, fora, dados) {
    var api = ed(), H = api.horas, r = [], f = api.acharFuncao(posto, nomeFuncao, dados);
    if (RosterWork.escalasPainel.pecas.variosLugares(nomeFuncao) || !api.automatico(dados)) return r;
    ((f && f.militares) || []).forEach(function (o) {
      if (fora && o.cpf === fora) return;
      (o.periodos || []).forEach(function (per) {
        periodos.forEach(function (w) { var x = H.cruza(H.faixa(w), H.faixa(per)); if (x) r.push({ m: o, x: x }); });
      });
    });
    return r;
  }

  /* o posto abaixo do mínimo sem o militar cpf nas faixas dadas ([início, fim] em minutos): { pessoas (o menor número de
     militares no posto nelas, sem ele e sem o estagiário), minimo }, ou null */
  function abaixoDoMinimo(posto, faixas, cpf) {
    var api = ed(), H = api.horas, minimo = Number(posto && posto.efetivo_minimo) || 0;
    if (minimo < 1 || !faixas.length) return null;
    var ocup = [], cortes = [], menor = null;
    (posto.funcoes || []).forEach(function (f) {
      (f.militares || []).forEach(function (m) {
        if (m.cpf === cpf || m.estagio) return;
        (m.periodos || []).forEach(function (p) { var x = H.faixa(p); ocup.push({ cpf: m.cpf, x: x }); cortes.push(x[0], x[1]); });
      });
    });
    /* o dia cortado onde alguém entra ou sai: em cada pedaço, quantos estão lá */
    faixas.forEach(function (fx) {
      var pts = [fx[0], fx[1]].concat(cortes.filter(function (t) { return t > fx[0] && t < fx[1]; })).sort(function (a, b) { return a - b; });
      for (var i = 0; i + 1 < pts.length; i++) {
        var a = pts[i], b = pts[i + 1], quem = {};
        if (b <= a) continue;
        ocup.forEach(function (o) { if (o.x[0] <= a && o.x[1] >= b) quem[o.cpf] = true; });
        var n = Object.keys(quem).length;
        if (menor === null || n < menor) menor = n;
      }
    });
    if (menor === null || menor >= minimo) return null;
    return { pessoas: menor, minimo: minimo };
  }

  /* trocar: c = quem entra (da lista do banco, já de serviço no dia, com as funções como o painel mostra:
     escalasPainelQuem.comoNaTela), no lugar da pessoa da linha (na vaga, sem tirar ninguém; o lugar aberto deixa de ser
     aberto). ficam = as chaves (escalasPainelQuem.chaveLugar) dos lugares do Onde ele já está em que ele continua: neles,
     ele fica fixado também nas horas desta função (as funções dele nas horas da vaga, desta unidade, fora a função especial, que vai junto com ele, e o que ele já tem fixado lá). Em todos, nada mais
     muda. Com algum desmarcado (ou sem a pergunta), ele deixa as outras funções do horário: o automático deixa de valer
     ali (acumula = false) e o que ele tinha fixado nos desmarcados sai */
  function trocar(cfg, c, periodos, ficam) {
    var api = ed(), H = api.horas, r = api.rascunho(), Q = RosterWork.escalasPainelQuem;
    api.aplicarColocacao({ cpf: c.cpf, posto: cfg.posto, funcao: cfg.funcao, periodos: periodos, sistema: false, pontual: null,
      sai: cfg.militar ? cfg.militar.cpf : null, aberta: !!cfg.aberta });
    if (!(c.funcoes || []).length) return;
    ficam = ficam || [];
    function fica(posto, funcao) { return ficam.indexOf(Q.chaveLugar(posto.tipo, posto.id, funcao)) >= 0; }
    var outros = 0, mantidos = 0, perguntados = [];   // os lugares da pergunta (e as chaves deles) e os marcados
    c.funcoes.forEach(function (f) {
      var posto = api.acharPosto(f.viatura_id, f.instalacao_id);
      if (!posto || mesmoLugar({ posto: posto, funcao: f.funcao }, cfg.posto, cfg.funcao) || PAPEL.test(f.funcao)) return;
      outros++;
      perguntados.push(Q.chaveLugar(posto.tipo, posto.id, f.funcao));
      if (!fica(posto, f.funcao)) return;
      mantidos++;
      fixarEm(c.cpf, posto, f.funcao, [{ hi: f.hi, hf: f.hf }], periodos);
    });
    if (outros && mantidos === outros) return;
    r.ajustes.forEach(function (a) {
      if (a.acao === 'colocar' && a.cpf === c.cpf && api.noLocal(a, cfg.posto, cfg.funcao)) a.acumula = false;
    });
    /* o lugar fixado que não estava na pergunta (posto nesta edição, ainda não salvo) fica: ele sai só dos desmarcados */
    api.funcoesDoMilitar(c.cpf).forEach(function (e) {
      if (!e.fixado || mesmoLugar(e, cfg.posto, cfg.funcao) || fica(e.posto, e.funcao)) return;
      if (perguntados.indexOf(Q.chaveLugar(e.posto.tipo, e.posto.id, e.funcao)) < 0) return;
      e.periodos.forEach(function (per) {
        periodos.forEach(function (w) {
          var x = H.cruza(H.faixa(w), H.faixa(per));
          if (x) api.deixarFuncao(c.cpf, e.posto, e.funcao, H.periodo(x));
        });
      });
    });
  }

  /* ele fica fixado no lugar (o posto e a função) nas horas em que as do lugar (doLugar) cruzam as janelas, fora as que
     ele já tem postas ali: o automático não o tira dali (o trocar e o Editar onde fica) */
  function fixarEm(cpf, posto, funcao, doLugar, janelas) {
    var api = ed(), H = api.horas, r = api.rascunho();
    janelas.forEach(function (w) {
      doLugar.forEach(function (p) {
        var x = H.cruza(H.faixa(w), H.faixa(p));
        var ja = !!x && r.ajustes.some(function (a) {
          return a.acao === 'colocar' && a.cpf === cpf && api.noLocal(a, posto, funcao) && !!H.cruza(H.faixa(a), x);
        });
        if (x && !ja) api.aplicarColocacao({ cpf: cpf, posto: posto, funcao: funcao, periodos: [H.periodo(x)], sistema: false, pontual: null });
      });
    });
  }

  /* ---------- o Editar onde fica ---------- */

  /* o ajuste x do rascunho é dele neste lugar (o posto e a função): o fixado, o tirar ou o "não pode neste dia"; no
     Efetivo da viatura, também o tirar do Chefe de Socorro (ou do Oficial de Área) que saiu da cadeira dele ali */
  function doLugar(x, cpf, posto, funcao) {
    var api = ed();
    return x.cpf === cpf && (api.noLocal(x, posto, funcao)
      || (funcao === 'Efetivo' && x.acao === 'tirar' && PAPEL.test(x.nome_funcao || '') && api.noLocal(x, posto, x.nome_funcao)));
  }
  function ajuste(acao, cpf, posto, funcao, per) {
    return { acao: acao, cpf: cpf, nome_funcao: funcao, viatura_id: posto.tipo === 'viatura' ? posto.id : null,
      instalacao_id: posto.tipo === 'instalacao' ? posto.id : null, substitui: null, hi: per.hi, hf: per.hf, acumula: true };
  }
  /* as faixas dos ajustes dele neste lugar, de uma ação */
  function faixasNo(acao, cpf, posto, funcao) {
    var api = ed();
    return uniaoDe(api.rascunho().ajustes.filter(function (x) { return x.acao === acao && x.cpf === cpf && api.noLocal(x, posto, funcao); })
      .map(api.horas.faixa));
  }

  /* tudo o que o administrador fez com ele neste lugar sai: o sistema decide de novo */
  function soltar(cpf, l) {
    var r = ed().rascunho();
    r.ajustes = r.ajustes.filter(function (x) { return !doLugar(x, cpf, l.posto, l.funcao); });
  }
  /* o cadeado fechado na função marcada: ele fica fixado nela nas horas dele, sem mexer em mais ninguém */
  function fixar(cpf, l) {
    var api = ed(), H = api.horas, r = api.rascunho();
    r.ajustes = r.ajustes.filter(function (x) { return !(x.acao === 'impedir' && doLugar(x, cpf, l.posto, l.funcao)); });
    H.menos(faixasDe(l.periodos), faixasNo('colocar', cpf, l.posto, l.funcao)).forEach(function (f) {
      r.ajustes.push(ajuste('colocar', cpf, l.posto, l.funcao, H.periodo(f)));
    });
  }
  /* o cadeado fechado na função desmarcada: ele não pode nela neste dia (o serviço todo) */
  function impedir(cpf, l) {
    var r = ed().rascunho();
    if (r.ajustes.some(function (x) { return x.acao === 'impedir' && doLugar(x, cpf, l.posto, l.funcao); })) return;
    r.ajustes.push(ajuste('impedir', cpf, l.posto, l.funcao, { hi: '08:00', hf: '08:00' }));
  }
  /* ele sai do lugar nas faixas dadas: o tirar dele ali, onde ainda não há; no lugar do Chefe de Socorro (ou do Oficial de
     Área), o da função especial, nas horas dela (ele continua com ela, sem lugar) */
  function sair(cpf, l, faixas) {
    var H = ed().horas, r = ed().rascunho();
    function tirar(funcao, fs) {
      H.menos(fs, faixasNo('tirar', cpf, l.posto, funcao)).forEach(function (f) { r.ajustes.push(ajuste('tirar', cpf, l.posto, funcao, H.periodo(f))); });
    }
    var resto = faixas;
    (l.papeis || []).forEach(function (p) {
      var fs = [];
      faixas.forEach(function (x) { p.faixas.forEach(function (y) { var z = H.cruza(x, y); if (z) fs.push(z); }); });
      if (!fs.length) return;
      tirar(p.funcao, uniaoDe(fs));
      resto = H.menos(resto, uniaoDe(fs));
    });
    if (resto.length && !l.lugar) tirar(l.funcao, resto);
  }
  /* o dia de serviço já começou (o de hoje, que vira às 08h, ou um que passou) */
  function diaComecou() {
    var D = RosterWork.data;
    return ed().iso() <= D.paraIsoDeData(D.diaDeServico());
  }
  /* ele deixou a função inteira (l.original = as horas dele nela): o tirar dele ali sai. Nessas horas fixado em outra
     função desta unidade (fora a que o modelo acumula, que o sistema devolveria), nada mais: o sistema já o tira dali.
     Senão, ele não pode nela neste dia, à vista (o cadeado fechado), e o sistema o põe em outro lugar. Fica o tirar,
     só naquela função, como sempre foi: com a caixa Automático do dia desmarcada (o sistema não tira ninguém), no dia
     que já começou (o que já começou nunca muda), no lugar da função especial e no estagiário */
  function deixou(cpf, l) {
    var api = ed(), H = api.horas, r = api.rascunho();
    if (!api.automatico() || diaComecou() || PAPEL.test(l.funcao) || l.lugar || (l.papeis || []).length || (l.m && l.m.estagio)) return;
    var horas = faixasDe(l.original);
    if (!horas.length) return;
    var acumulo = !!(api.acharFuncao(l.posto, l.funcao) || {}).acumulo;
    var fixadas = uniaoDe(r.ajustes.filter(function (x) {
      return x.acao === 'colocar' && x.cpf === cpf && !api.noLocal(x, l.posto, l.funcao) && !!api.acharPosto(x.viatura_id, x.instalacao_id);
    }).map(H.faixa));
    var coberto = !acumulo && !H.menos(horas, fixadas).length, ajustes = [];
    r.ajustes.forEach(function (x) {
      if (!(x.acao === 'tirar' && x.cpf === cpf && api.noLocal(x, l.posto, l.funcao))) { ajustes.push(x); return; }
      /* o "não pode" vale o dia todo; coberto, só as horas dele na função deixam de ter o tirar */
      if (coberto) H.menos([H.faixa(x)], horas).forEach(function (f) { ajustes.push(Object.assign({}, x, H.periodo(f))); });
    });
    r.ajustes = ajustes;
    if (!coberto) impedir(cpf, l);
  }

  /* as horas marcadas deixam de ter o tirar dele no lugar (o resto do tirar continua) */
  function voltar(cpf, l) {
    var H = ed().horas, r = ed().rascunho(), marcadas = faixasDe(l.periodos), ajustes = [];
    r.ajustes.forEach(function (x) {
      if (x.acao !== 'tirar' || !doLugar(x, cpf, l.posto, l.funcao)) { ajustes.push(x); return; }
      H.menos([H.faixa(x)], marcadas).forEach(function (f) { ajustes.push(Object.assign({}, x, H.periodo(f))); });
    });
    r.ajustes = ajustes;
  }
  /* o lugar do Chefe de Socorro (ou do Oficial de Área): a função especial vai para o posto em que ele está fixado (o banco);
     fixado em outro posto nas horas do lugar, ele fica fixado também nele, para continuar onde a caixa marca */
  function guardarLugar(cpf, l) {
    var api = ed(), H = api.horas, aqui = [], fora = [];
    api.rascunho().ajustes.forEach(function (x) {
      if (x.acao !== 'colocar' || x.cpf !== cpf) return;
      (String(x.viatura_id || x.instalacao_id) === String(l.posto.id) ? aqui : fora).push(H.faixa(x));
    });
    var horas = fora.length ? H.menos(H.uniao(fora), uniaoDe(aqui)).map(H.periodo) : [];
    if (horas.length) fixarEm(cpf, l.posto, l.funcao, l.periodos, horas);
  }

  /* o Editar onde fica (escalas-painel-funcoes.js), sobre a foto de quando o menu abriu. linhas = [{ posto, funcao, m (ele
     na lista do dia; nada na adicionada agora), original, periodos, marcada, trava ('fixar' ou 'impedir': o cadeado
     fechado por ele mesmo), livre (o cadeado aberto agora), papeis ([{ funcao, faixas }]: no Efetivo do posto em que ele é
     o Chefe de Socorro ou o Oficial de Área), lugar (esse Efetivo, quando é só o lugar dele, sem a função), automatica (o
     lugar sem mudança), levada (o lugar que ele deixa porque foi para outra viatura) }]; papel = ele tem o Chefe de
     Socorro ou o Oficial de Área (vai com ele); soltos = [{ posto, funcao }], os lugares de que o cadeado foi aberto.
     A desmarcada, ele deixa (o Remover desta função, também a fixada); a de horário mudado, o Mudar o horário nesta
     função; a adicionada, ele entra nas horas dela, fixado, como no Editar os militares (aplicarColocacao, aberta). Nas horas
     que ele deixa e nas da função nova, as outras marcadas dele ficam fixadas: o automático não o tira delas (o
     Rancheiro que vem do Efetivo do ABTR, por exemplo, fica com ele). Por último, a função que ele deixou inteira (sem
     outra linha marcada no mesmo lugar) passa pelo deixou */
  function aplicarFuncoes(cpf, linhas, papel, soltos) {
    var api = ed(), H = api.horas, faixas = faixasDe, janelas = [], deixadas = [];
    function cfgDe(l) { return { tipo: 'funcao', posto: l.posto, funcao: l.funcao, militar: l.m, periodos: l.original }; }
    (soltos || []).forEach(function (s) { soltar(cpf, s); });
    linhas.forEach(function (l) {
      if (!l.m || l.automatica) return;
      if (l.levada) { soltar(cpf, l); return; }
      if (!l.marcada) {
        if (!l.lugar) tirarDaFuncao(cfgDe(l), l.original);
        sair(cpf, l, faixas(l.original));
        janelas = janelas.concat(faixas(l.original));
        if (!linhas.some(function (x) { return x !== l && x.marcada && mesmoLugar(x, l.posto, l.funcao); })) deixadas.push(l);
        return;
      }
      if (JSON.stringify(faixas(l.original)) === JSON.stringify(faixas(l.periodos))) return;
      var deixa = H.menos(faixas(l.original), faixas(l.periodos));
      voltar(cpf, l);
      if (!l.lugar) mudarHorario(cfgDe(l), l.periodos);
      sair(cpf, l, deixa);
      janelas = janelas.concat(deixa);
    });
    linhas.forEach(function (l) {
      if (l.m || !l.marcada) return;
      voltar(cpf, l);
      api.aplicarColocacao({ cpf: cpf, posto: l.posto, funcao: l.funcao, periodos: l.periodos, sistema: false, pontual: null, aberta: true });
      janelas = janelas.concat(faixas(l.periodos));
    });
    linhas.forEach(function (l) {
      if (!l.marcada) { if (l.trava === 'impedir') impedir(cpf, l); return; }
      if (l.trava === 'fixar' || (l.lugar && l.m && !l.automatica)) fixar(cpf, l);
    });
    var horas = uniaoDe(janelas).map(H.periodo);
    linhas.forEach(function (l) {
      if (!l.m || !l.marcada || l.livre || l.lugar) return;
      /* só a parte que ainda é do sistema (na linha juntada, escalas-painel.js › juntarPedacos, a de fora do pedaço fixado) */
      var soltas = (!l.m.fixado ? faixas(l.periodos) : l.m.fixadoPeriodos ? H.menos(faixas(l.periodos), faixas(l.m.fixadoPeriodos)) : [])
        .map(H.periodo);
      if (soltas.length) fixarEm(cpf, l.posto, l.funcao, soltas, horas);
    });
    linhas.forEach(function (l) { if (l.lugar && l.m && l.marcada && !l.livre) guardarLugar(cpf, l); });
    deixadas.forEach(function (l) { deixou(cpf, l); });
  }

  /* o "Ninguém": a função fica vazia nos horários dados, ou em todos os dele (ele continua de serviço). Fixado no lugar
     de outro, o outro não volta: sai também. Na função que o modelo acumula (o Rancho do Efetivo do ABTR), o fixado sai
     e o acúmulo volta para quem está na cadeira */
  function tirarDaFuncao(cfg, periodos) {
    var api = ed(), H = api.horas, r = api.rascunho(), m = cfg.militar;
    var acumulo = !!(api.acharFuncao(cfg.posto, cfg.funcao) || {}).acumulo;
    (periodos || m.periodos || []).forEach(function (per) {
      if (m.fixado && !acumulo) {
        r.ajustes.filter(function (a) {
          return a.acao === 'colocar' && a.cpf === m.cpf && a.substitui && a.substitui !== m.cpf && api.noLocal(a, cfg.posto, cfg.funcao) && H.cruza(H.faixa(a), H.faixa(per));
        }).forEach(function (a) {
          var pr = H.periodo(H.cruza(H.faixa(a), H.faixa(per)));
          r.ajustes.push({ acao: 'tirar', cpf: a.substitui, nome_funcao: cfg.funcao, viatura_id: a.viatura_id || null, instalacao_id: a.instalacao_id || null, hi: pr.hi, hf: pr.hf });
        });
      }
      api.deixarFuncao(m.cpf, cfg.posto, cfg.funcao, per);
    });
  }
  /* o Remover desta função do menu da linha: o mesmo do Editar onde fica (tirarDaFuncao e, saindo de todas as horas dele
     na função, o deixou) */
  function removerDaFuncao(cfg, periodos) {
    var api = ed(), H = api.horas, m = cfg.militar;
    tirarDaFuncao(cfg, periodos);
    if (!m || cfg.tipo !== 'funcao') return;
    var fs = api.funcoesDoMilitar(m.cpf);
    /* o Chefe de Socorro (ou o Oficial de Área) no posto: o lugar dele é o do papel, que vai com ele (o Editar onde fica) */
    if (fs.some(function (e) { return e.posto.id === cfg.posto.id && PAPEL.test(e.funcao); })) return;
    var dele = uniaoDe(fs.filter(function (e) { return mesmoLugar(e, cfg.posto, cfg.funcao); })
      .reduce(function (xs, e) { return xs.concat(e.periodos.map(H.faixa)); }, []));
    if (H.menos(dele, faixasDe(periodos)).length) return;
    deixou(m.cpf, { posto: cfg.posto, funcao: cfg.funcao, original: periodos, m: m });
  }

  /* o horário do militar na função mudou: o que saiu deixa de ser dele, e ele fica fixado no horário novo (o sistema
     arruma o resto em volta). O Condutor da viatura que deixa horas em que não fica com nenhuma outra função vai, nelas,
     para o Efetivo dela */
  function mudarHorario(cfg, periodos) {
    var api = ed(), H = api.horas, r = api.rascunho(), m = cfg.militar;
    var abertura = r.ajustes.filter(function (a) { return a.acao === 'colocar' && a.cpf === m.cpf && api.noLocal(a, cfg.posto, cfg.funcao); })
      .map(function (a) {
        return { posto: cfg.posto, funcao: cfg.funcao, hi: a.hi, hf: a.hf, manual: true, subst: a.substitui || null, acumula: a.acumula !== false,
          intacta: true };
      });
    /* o que é do sistema: as horas dele, sem fixado; na linha juntada (escalas-painel.js › juntarPedacos), as de fora do
       pedaço fixado */
    var doSistema = !m.fixado ? faixasDe(m.periodos) : m.fixadoPeriodos ? H.menos(faixasDe(m.periodos), faixasDe(m.fixadoPeriodos)) : [];
    doSistema.map(H.periodo).forEach(function (per) {
      abertura.push({ posto: cfg.posto, funcao: cfg.funcao, hi: per.hi, hf: per.hf, manual: false, subst: m.cpf, acumula: true, intacta: true });
    });
    /* ele em outra linha desta função (outro horário, com alguém no meio): as colocações de lá ficam como estão */
    var outras = abertura.filter(function (l) { return l.manual && !cruzaAlgum(l, m.periodos || []); });
    var daLinha = abertura.filter(function (l) { return outras.indexOf(l) < 0; });
    var subst = daLinha.length && daLinha[0].manual ? daLinha[0].subst : m.cpf;
    /* quem só faz esta função (sem acúmulo) continua assim no horário novo */
    var acumula = !daLinha.some(function (l) { return l.acumula === false; });
    var linhas = periodos.map(function (p) {
      var pr = H.periodo(H.faixa(p));
      return { posto: cfg.posto, funcao: cfg.funcao, hi: pr.hi, hf: pr.hf, manual: true, subst: subst, acumula: acumula, intacta: false };
    });
    var tirarDeAntes = r.ajustes.slice();
    api.aplicarMilitar(m.cpf, abertura, linhas.concat(outras));
    if (cfg.funcao === 'Condutor' && cfg.posto.tipo === 'viatura') horasParaOEfetivo(cfg, m, tirarDeAntes);
  }

  /* as horas que o Condutor deixou (o "tirar" que a mudança acabou de pôr) sem nenhuma outra função: nelas, ele vai para
     o Efetivo da mesma viatura; quem não pode no Efetivo dela neste dia, não vai */
  function horasParaOEfetivo(cfg, m, antes) {
    var api = ed(), H = api.horas, r = api.rascunho();
    if (faixasNo('impedir', m.cpf, cfg.posto, 'Efetivo').length) return;
    var outras = api.funcoesDoMilitar(m.cpf).filter(function (e) { return !mesmoLugar(e, cfg.posto, cfg.funcao); })
      .reduce(function (xs, e) { return xs.concat(e.periodos.map(H.faixa)); }, []);
    r.ajustes.filter(function (a) {
      return antes.indexOf(a) < 0 && a.acao === 'tirar' && a.cpf === m.cpf && api.noLocal(a, cfg.posto, cfg.funcao);
    }).forEach(function (t) {
      H.menos([H.faixa(t)], outras.length ? H.uniao(outras) : []).forEach(function (x) {
        var pr = H.periodo(x);
        r.ajustes.push({ acao: 'colocar', cpf: m.cpf, nome_funcao: 'Efetivo', viatura_id: cfg.posto.id, instalacao_id: null,
          substitui: null, hi: pr.hi, hf: pr.hf, acumula: true });
      });
    });
  }

  /* o Acúmulo (o lápis e o Adicionar militar): as funções que o modelo acumula (acumulo) e que quem sai faz pelo sistema
     (sem fixado) nos horários; com a cadeira, elas vão para quem entra. saem = [cpf]; fora = as funções que não contam
     ({ posto, funcao }: a própria cadeira, ou as que quem entra já leva); dados = a leitura do dia (sem ela, a do painel).
     [{ posto, funcao, periodos, cpfs (de quem sai, as que ele faz) }] */
  function acumuladas(saem, periodos, fora, dados) {
    var api = ed(), H = api.horas, r = [], foras = [].concat(fora || []);
    ((dados || api.dados() || {}).postos || []).forEach(function (po) {
      (po.funcoes || []).forEach(function (f) {
        if (!f.acumulo || /^(chefe de socorro|oficial de área)$/i.test(f.nome)) return;
        if (foras.some(function (x) { return x.posto.id === po.id && x.funcao === f.nome; })) return;
        var xs = [], cpfs = [];
        (f.militares || []).forEach(function (m) {
          if (saem.indexOf(m.cpf) < 0 || m.fixado) return;
          (m.periodos || []).forEach(function (per) {
            periodos.forEach(function (w) {
              var x = H.cruza(H.faixa(w), H.faixa(per));
              if (!x) return;
              xs.push(x);
              if (cpfs.indexOf(m.cpf) < 0) cpfs.push(m.cpf);
            });
          });
        });
        if (xs.length) r.push({ posto: po, funcao: f.nome, periodos: H.uniao(xs).map(H.periodo), cpfs: cpfs });
      });
    });
    return r;
  }
  /* os textos da pergunta do Acúmulo: o vazio da instalação pelo posto ("o Rancho"), o da viatura pela função ("o Condutor
     da ABT-41") */
  function textosAcumulo(acs) {
    var L = RosterWork.mensagens.escala.linha, funcoes = acs.map(function (a) { return a.funcao; });
    var vazios = acs.map(function (a) { return a.posto.tipo === 'instalacao' ? a.posto.nome : a.funcao + ' da ' + a.posto.nome; });
    return { pergunta: L.acumulaPergunta(funcoes), sim: L.acumulaSim(funcoes), nao: L.acumulaNao(vazios) };
  }

  /* o Deixa vazio do Acúmulo: a função acumulada fica vazia de propósito no horário (o tirar sem militar, que vale para
     quem estiver nela, e o sistema não passa o acúmulo para ninguém). Na função de vários lugares, só a parte de quem
     sai fica vazia (o "no lugar de" dele). acs = [{ posto, funcao, periodos, cpfs }] */
  function deixarVazia(acs) {
    var r = ed().rascunho();
    acs.forEach(function (ac) {
      var donos = RosterWork.escalasPainel.pecas.variosLugares(ac.funcao) ? (ac.cpfs || []) : [''];
      donos.forEach(function (dono) {
        ac.periodos.forEach(function (per) {
          r.ajustes.push({ acao: 'tirar', cpf: '', nome_funcao: ac.funcao, viatura_id: ac.posto.tipo === 'viatura' ? ac.posto.id : null,
            instalacao_id: ac.posto.tipo === 'instalacao' ? ac.posto.id : null, substitui: dono, hi: per.hi, hf: per.hf, acumula: true });
        });
      });
    });
  }

  /* o Chefe de Socorro (ou o Oficial de Área) que saiu da cadeira dele: o tirar com o cpf dele na função especial */
  var PAPEL = /^(chefe de socorro|oficial de área)$/i;
  function papelTirado(a, cpf, periodos) {
    return a.acao === 'tirar' && a.cpf === cpf && PAPEL.test(a.nome_funcao || '') && cruzaAlgum(a, periodos);
  }

  /* Voltar ao automático: o fixado nos horários da linha (ou o tirar que deixou a função vazia) sai; o sistema refaz
     o dia mexendo o mínimo. Em Sem função, o Chefe de Socorro que saiu da cadeira dele volta para ela */
  function liberar(cfg) {
    var api = ed(), r = api.rascunho(), m = cfg.militar;
    r.ajustes = r.ajustes.filter(function (a) {
      if (cfg.tipo === 'sem') return !papelTirado(a, m.cpf, cfg.periodos);
      if (!api.noLocal(a, cfg.posto, cfg.funcao)) return true;
      if (cfg.tipo === 'funcao') return !(a.acao === 'colocar' && a.cpf === m.cpf && cruzaAlgum(a, cfg.periodos));
      return !(a.acao === 'tirar' && cruzaAlgum(a, cfg.periodos));
    });
  }
  /* o Voltar ao automático vale para o fixado da linha, para o vazio que veio de um tirar e, em Sem função, para o Chefe
     de Socorro que saiu da cadeira dele */
  function podeLiberar(cfg) {
    var api = ed();
    if (cfg.tipo === 'funcao') return !!cfg.militar.fixado;
    if (cfg.tipo === 'sem') {
      return !!cfg.militar && api.rascunho().ajustes.some(function (a) { return papelTirado(a, cfg.militar.cpf, cfg.periodos); });
    }
    if (cfg.tipo !== 'vaga') return false;
    return api.rascunho().ajustes.some(function (a) { return a.acao === 'tirar' && api.noLocal(a, cfg.posto, cfg.funcao) && cruzaAlgum(a, cfg.periodos); });
  }

  window.RosterWork.escalasPainelLinhaAplicar = {
    ocupantes: ocupantes, abaixoDoMinimo: abaixoDoMinimo, trocar: trocar, aplicarFuncoes: aplicarFuncoes, doLugar: doLugar,
    tirarDaFuncao: tirarDaFuncao, removerDaFuncao: removerDaFuncao, mudarHorario: mudarHorario, acumuladas: acumuladas, textosAcumulo: textosAcumulo,
    deixarVazia: deixarVazia, liberar: liberar, podeLiberar: podeLiberar, voltar: voltar
  };
})();
