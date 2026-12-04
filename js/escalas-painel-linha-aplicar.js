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
     inteiro, dentro do aoVivo dele.
   cfg = { tipo, posto, funcao, militar, periodos } (a linha)
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  /* Chefe de Socorro e Oficial de Área: a função especial vai junto com quem a tem */
  var PAPEL = /^(chefe de socorro|oficial de área)$/i;

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function mesmoLugar(e, posto, funcao) { return e.posto.id === posto.id && e.funcao === funcao; }
  function cruzaAlgum(per, periodos) {
    var H = ed().horas, f = H.faixa(per);
    return periodos.some(function (p) { return !!H.cruza(f, H.faixa(p)); });
  }

  /* quem sai da função quando outro entra nesses horários (fora quem não conta): [{ m, x: [início, fim] }]. Na função
     de vários lugares, ninguém (quem entra fica junto; só sai a pessoa que a ação diz). dados = a leitura do dia de
     outra unidade (o Remanejar); sem ela, a do painel */
  function ocupantes(posto, nomeFuncao, periodos, fora, dados) {
    var api = ed(), H = api.horas, r = [], f = api.acharFuncao(posto, nomeFuncao, dados);
    if (RosterWork.escalasPainel.pecas.variosLugares(nomeFuncao)) return r;
    ((f && f.militares) || []).forEach(function (o) {
      if (fora && o.cpf === fora) return;
      (o.periodos || []).forEach(function (per) {
        periodos.forEach(function (w) { var x = H.cruza(H.faixa(w), H.faixa(per)); if (x) r.push({ m: o, x: x }); });
      });
    });
    return r;
  }

  /* o posto abaixo do mínimo sem o militar cpf nas faixas dadas ([início, fim] em minutos): { pessoas (o menor número de
     militares no posto nelas, sem ele e sem o estagiário), minimo, saiDaEscala (o posto que a Distribuição tira da escala
     abaixo do mínimo, sem o administrador tê-lo posto na escala no horário) }, ou null */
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
    var mantido = (api.rascunho().postos_mantidos || []).some(function (mt) {
      return String(mt.posto_id) === String(posto.id) && faixas.some(function (fx) { return !!H.cruza(H.faixa(mt), fx); });
    });
    return { pessoas: menor, minimo: minimo, saiDaEscala: Number(posto.sem_minimo) === 1 && !mantido };
  }

  /* trocar: c = quem entra (da lista do banco, já de serviço no dia, com as funções como o painel mostra:
     escalasPainelQuem.comoNaTela), no lugar da pessoa da linha (na vaga, a mais; no lugar aberto, ele deixa de ser
     aberto). ficam = as chaves (escalasPainelQuem.chaveLugar) dos lugares do Onde ele já está em que ele continua: neles,
     ele fica fixado também nas horas desta função (as funções dele nas horas da vaga, desta unidade, fora a função especial, que vai junto com ele, e o que ele já tem fixado lá). Em todos, nada mais
     muda. Com algum desmarcado (ou sem a pergunta), ele deixa as outras funções do horário: o automático deixa de valer
     ali (acumula = false) e o que ele tinha fixado nos desmarcados sai. Quem entra a mais e continua com o Chefe de
     Socorro ou o Oficial de Área não fica sem acúmulo (seria só a mais: o plano do dia o tiraria da equipe e o dia todo
     mudaria em volta): nesses trechos, o automático dos lugares desmarcados sai pelo "tirar" */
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
    var papel = c.funcoes.some(function (f) { return PAPEL.test(f.funcao); });
    var comPapel = [];   // os trechos em que ele está a mais e continua com o papel
    r.ajustes.forEach(function (a) {
      if (a.acao !== 'colocar' || a.cpf !== c.cpf || !api.noLocal(a, cfg.posto, cfg.funcao)) return;
      if (papel && a.a_mais) { a.acumula = true; comPapel.push(H.faixa(a)); return; }
      a.acumula = false;
    });
    /* o lugar fixado que não estava na pergunta (posto nesta edição, ainda não salvo) fica: ele sai só dos desmarcados */
    api.funcoesDoMilitar(c.cpf).forEach(function (e) {
      if (mesmoLugar(e, cfg.posto, cfg.funcao) || fica(e.posto, e.funcao) || (!e.fixado && (!comPapel.length || PAPEL.test(e.funcao)))) return;
      if (e.fixado && perguntados.indexOf(Q.chaveLugar(e.posto.tipo, e.posto.id, e.funcao)) < 0) return;
      e.periodos.forEach(function (per) {
        periodos.forEach(function (w) {
          var x = H.cruza(H.faixa(w), H.faixa(per));
          if (!x) return;
          if (e.fixado) { api.deixarFuncao(c.cpf, e.posto, e.funcao, H.periodo(x)); return; }
          comPapel.forEach(function (y) { var z = H.cruza(x, y); if (z) api.deixarFuncao(c.cpf, e.posto, e.funcao, H.periodo(z)); });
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

  /* o Editar onde fica (escalas-painel-funcoes.js), sobre a foto de quando o menu abriu. linhas = [{ posto, funcao, m (ele
     na lista do dia; nada na adicionada agora), original, periodos, marcada }]; papel = ele tem o Chefe de Socorro ou o
     Oficial de Área (vai com ele). A desmarcada, ele deixa (o Remover desta função); a de horário mudado, o Mudar o
     horário nesta função; a adicionada, ele entra nas horas dela sem tirar ninguém (onde já há gente, a mais; só a
     mais, fora da equipe do plano, quando não fica com mais nada no dia). Nas horas que ele deixa e nas da função nova,
     as outras marcadas dele ficam fixadas: o automático não o tira delas (o Rancheiro que vem do Efetivo do ABTR, por
     exemplo, fica com ele) */
  function aplicarFuncoes(cpf, linhas, papel) {
    var api = ed(), H = api.horas, janelas = [];
    function faixas(ps) { return H.uniao((ps || []).map(H.faixa)); }
    function cfgDe(l) { return { tipo: 'funcao', posto: l.posto, funcao: l.funcao, militar: l.m, periodos: l.original }; }
    linhas.forEach(function (l) {
      if (!l.m) return;
      if (!l.marcada) {
        tirarDaFuncao(cfgDe(l), l.original);
        janelas = janelas.concat(faixas(l.original));
        return;
      }
      if (JSON.stringify(faixas(l.original)) === JSON.stringify(faixas(l.periodos))) return;
      mudarHorario(cfgDe(l), l.periodos);
      janelas = janelas.concat(H.menos(faixas(l.original), faixas(l.periodos)));
    });
    linhas.forEach(function (l) {
      if (l.m || !l.marcada) return;
      var antes = api.rascunho().ajustes.slice();
      var outra = papel || linhas.some(function (x) { return x !== l && x.marcada; });
      api.aplicarColocacao({ cpf: cpf, posto: l.posto, funcao: l.funcao, periodos: l.periodos, sistema: false, pontual: null, aberta: true });
      api.rascunho().ajustes.forEach(function (a) { if (antes.indexOf(a) < 0 && a.a_mais) a.acumula = outra; });
      janelas = janelas.concat(faixas(l.periodos));
    });
    if (!janelas.length) return;
    var horas = H.uniao(janelas).map(H.periodo);
    linhas.forEach(function (l) {
      if (l.m && l.marcada && !l.m.fixado) fixarEm(cpf, l.posto, l.funcao, l.periodos, horas);
    });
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

  /* o horário do militar na função mudou: o que saiu deixa de ser dele, e a mudança mexe só nele: no horário novo em que
     a função já tem outra pessoa, ele fica a mais (o amarelo dos dois no mesmo horário), sem tirar ninguém; quem já
     estava a mais continua a mais. O Condutor da viatura que deixa horas em que não fica com nenhuma outra função vai,
     nelas, para o Efetivo dela, a mais (o Condutor fica com o "Sem ninguém" dessas horas) */
  function mudarHorario(cfg, periodos) {
    var api = ed(), H = api.horas, r = api.rascunho(), m = cfg.militar;
    var abertura = r.ajustes.filter(function (a) { return a.acao === 'colocar' && a.cpf === m.cpf && api.noLocal(a, cfg.posto, cfg.funcao); })
      .map(function (a) {
        return { posto: cfg.posto, funcao: cfg.funcao, hi: a.hi, hf: a.hf, manual: true, subst: a.substitui || null, acumula: a.acumula !== false,
          intacta: true, aMais: !!a.a_mais };
      });
    if (!m.fixado) (m.periodos || []).forEach(function (per) {
      abertura.push({ posto: cfg.posto, funcao: cfg.funcao, hi: per.hi, hf: per.hf, manual: false, subst: m.cpf, acumula: true, intacta: true });
    });
    /* ele em outra linha desta função (outro horário, com alguém no meio): as colocações de lá ficam como estão */
    var outras = abertura.filter(function (l) { return l.manual && !cruzaAlgum(l, m.periodos || []); });
    var daLinha = abertura.filter(function (l) { return outras.indexOf(l) < 0; });
    var subst = daLinha.length && daLinha[0].manual ? daLinha[0].subst : m.cpf;
    var jaAMais = daLinha.some(function (l) { return l.aMais; });
    /* quem está só a mais (sem acúmulo: não faz mais nada no dia) continua assim no horário novo */
    var soAMais = daLinha.some(function (l) { return l.aMais && l.acumula === false; });
    var linhas = [];
    function linha(x, aMais) {
      var pr = H.periodo(x);
      linhas.push({ posto: cfg.posto, funcao: cfg.funcao, hi: pr.hi, hf: pr.hf, manual: true, subst: subst, acumula: !(aMais && soAMais),
        intacta: false, aMais: aMais });
    }
    /* só as horas novas (as que não eram dele nesta função) ficam a mais onde já há outra pessoa */
    var dele = (m.periodos || []).map(H.faixa);
    periodos.forEach(function (p) {
      var w = H.faixa(p), juntos = [];
      H.menos([w], dele.length ? H.uniao(dele) : []).forEach(function (x) {
        juntos = juntos.concat(api.trechosComOutros(cfg.posto, cfg.funcao, m.cpf, x));
      });
      H.menos([w], juntos).forEach(function (x) { linha(x, jaAMais); });
      juntos.forEach(function (x) { linha(x, true); });
    });
    var tirarDeAntes = r.ajustes.slice();
    api.aplicarMilitar(m.cpf, abertura, linhas.concat(outras));
    if (cfg.funcao === 'Condutor' && cfg.posto.tipo === 'viatura') horasParaOEfetivo(cfg, m, tirarDeAntes);
  }

  /* as horas que o Condutor deixou (o "tirar" que a mudança acabou de pôr) sem nenhuma outra função: nelas, ele vai para
     o Efetivo da mesma viatura, a mais (não tira ninguém) */
  function horasParaOEfetivo(cfg, m, antes) {
    var api = ed(), H = api.horas, r = api.rascunho();
    var outras = api.funcoesDoMilitar(m.cpf).filter(function (e) { return !mesmoLugar(e, cfg.posto, cfg.funcao); })
      .reduce(function (xs, e) { return xs.concat(e.periodos.map(H.faixa)); }, []);
    r.ajustes.filter(function (a) {
      return antes.indexOf(a) < 0 && a.acao === 'tirar' && a.cpf === m.cpf && api.noLocal(a, cfg.posto, cfg.funcao);
    }).forEach(function (t) {
      H.menos([H.faixa(t)], outras.length ? H.uniao(outras) : []).forEach(function (x) {
        var pr = H.periodo(x);
        r.ajustes.push({ acao: 'colocar', cpf: m.cpf, nome_funcao: 'Efetivo', viatura_id: cfg.posto.id, instalacao_id: null,
          substitui: null, hi: pr.hi, hf: pr.hf, acumula: true, a_mais: true });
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
    ocupantes: ocupantes, abaixoDoMinimo: abaixoDoMinimo, trocar: trocar, aplicarFuncoes: aplicarFuncoes,
    tirarDaFuncao: tirarDaFuncao, mudarHorario: mudarHorario, acumuladas: acumuladas, textosAcumulo: textosAcumulo,
    deixarVazia: deixarVazia, liberar: liberar, podeLiberar: podeLiberar
  };
})();
