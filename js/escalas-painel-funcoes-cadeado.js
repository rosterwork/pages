/* ============================================================
   ESCALAS — o cadeado das funções do Mudar o horário e onde fica (só
   admin; do estagiário, o Editar onde fica)
   Cada função da caixa (escalas-painel-funcoes.js),
   menos as especiais, tem o cadeado na ponta da linha:
   - aberto: o sistema decide. O clique fecha: com a caixa marcada, ele
     fica fixado na função, nas horas dele (a dica "Fixar nesta
     função"); com a caixa vazia, ele não pode nela neste dia (a dica
     "Não pôr nesta função"): a função fica livre para os outros, e o
     sistema escolhe outro;
   - fechado: o administrador decidiu (pelo cadeado, pela caixa ou pelo
     horário). O clique abre (a dica "Voltar ao automático"): o que ele
     fez com o militar naquela função sai, o sistema refaz o dia mexendo
     o mínimo, e, com os pontinhos no lugar do horário, o menu espera a
     prévia e mostra onde o militar ficou.
   O cadeado segue o rascunho (o fixado e o "não pode neste dia" dele
   naquele lugar; na função de que ele saiu, também o tirar nas horas
   que eram dele ali, o que fica com a caixa Automático desmarcada; o
   que cada um faz,
   escalas-painel-linha-aplicar.js › aplicarFuncoes e deixou): a mudança
   que fixa outra função dele fecha também o cadeado dela. Desmarcar a
   função em que ele estava também espera a prévia, que diz onde ele
   ficou.
   a = o menu aberto (escalas-painel-funcoes.js), com o que é daqui:
   foto (os ajustes dele quando o menu abriu), soltos (os lugares de
   que o cadeado foi aberto: a chave e { posto, funcao }), livres (as
   chaves dos que continuam abertos: nenhuma outra mudança os fixa),
   leitura (o número da última leitura pedida) e refaz (a caixa tirou um
   fixado: o sistema refaz o dia, como no cadeado aberto). l = uma
   função dele, com trava ('fixar' ou 'impedir') e esperando (a prévia
   ainda vem).
   No estagiário (a.estagio, escalas-painel-funcoes.js), o cadeado é
   outro: só na função marcada, aberto ele vai junto, a mais (a dica
   "Ficar com a vaga"); fechado, ele fica com a vaga (a dica "Ficar
   junto, a mais"); na linha No lugar do estágio, fechado e travado. O
   que ele marca vale como está: sem a prévia.
   API: RosterWork.escalasPainelFuncoesCadeado.{ comecar(a) (o menu abriu),
   ligar(a, l) (o botão de uma função), pintar(a), soltos(a) (a lista),
   livre(a, l), mexeu(a, l, soHorario) (a caixa ou o horário mudou),
   mexida(l, horaMudou) (o administrador mexeu nela?), depois(a) (o
   rascunho mudou), juntar(a, grupos, horaMudou) (as funções da leitura
   nova, com as que o administrador já mexeu), chave(l) }
   ============================================================ */
(function () {
  'use strict';

  window.RosterWork = window.RosterWork || {};

  function ed() { return RosterWork.escalasPainelEditar.sub; }
  function A() { return RosterWork.escalasPainelLinhaAplicar; }
  function L() { return RosterWork.mensagens.escala.linha; }
  function copiar(p) { return { hi: p.hi, hf: p.hf }; }
  function chave(l) { return l.posto.tipo + ':' + l.posto.id + '|' + l.funcao; }
  function daLinha(a, l) { return function (x) { return A().doLugar(x, a.cpf, l.posto, l.funcao); }; }

  function comecar(a) {
    a.foto = ed().rascunho().ajustes.filter(function (x) { return x.cpf === a.cpf; });
    a.soltos = {};
    a.livres = {};
    a.leitura = 0;
    a.refaz = false;
  }

  /* ---------- o desenho ---------- */

  /* fechado: na função marcada, ele está fixado nela (em alguma parte das horas); na desmarcada, ele não pode nela neste
     dia, ou o administrador o tirou dela nas horas que eram dele ali (o tirar de outras horas, em que ele nunca esteve
     na função, não conta) */
  function fechado(a, l) {
    var H = ed().horas;
    function nas(x, periodos) { return periodos.some(function (p) { return !!H.cruza(H.faixa(x), H.faixa(p)); }); }
    return ed().rascunho().ajustes.filter(daLinha(a, l)).some(function (x) {
      if (!l.marcada) return x.acao === 'impedir' || (x.acao === 'tirar' && nas(x, l.original));
      return x.acao === 'colocar' && nas(x, l.valido);
    });
  }

  function botaoDe(l) { return l.el ? l.el.querySelector('.escala-funcoes-cadeado') : null; }

  function ligar(a, l) {
    var b = botaoDe(l);
    if (!b) return;
    if (l.fixa) {
      b.classList.add('escala-funcoes-cadeado--lugar');
      b.disabled = true;
      return;
    }
    b.addEventListener('click', function () { if (a.estagio) clicarVaga(a, l); else clicar(a, l); });
  }

  function pintar(a) {
    a.linhas.forEach(function (l) {
      var b = l.fixa ? null : botaoDe(l);
      if (!b) return;
      var sim = fechado(a, l), dica = sim ? L().automaticoBotao : l.marcada ? L().funcoesFixar : L().funcoesImpedir;
      /* o estagiário: só na marcada; fechado = com a vaga */
      if (a.estagio) {
        b.classList.toggle('oculto', !l.marcada);
        b.disabled = !!l.noLugar;
        sim = !!l.vaga || !!l.noLugar;
        dica = l.noLugar ? L().funcoesVagaEstagio : l.vaga ? L().funcoesJunto : L().funcoesVaga;
      }
      b.classList.toggle('escala-funcoes-cadeado--fechado', sim);
      b.querySelector('.escala-funcoes-cadeado-preso').classList.toggle('oculto', !sim);
      b.querySelector('.escala-funcoes-cadeado-solto').classList.toggle('oculto', sim);
      b.setAttribute('aria-pressed', sim ? 'true' : 'false');
      b.setAttribute('data-dica', dica);
      b.setAttribute('aria-label', L().funcoesCadeado(dica, ed().funcaoNoPosto(l.funcao, l.posto, a.cpf)));
    });
  }

  /* ---------- o clique ---------- */

  function clicar(a, l) {
    if (!a.naTela()) return;
    l.naoPode = '';
    if (fechado(a, l)) abrirCadeado(a, l); else fechar(a, l);
    a.mudou();
  }

  /* o estagiário: fica com a vaga ou volta a ir junto */
  function clicarVaga(a, l) {
    if (!a.naTela() || !l.marcada || l.noLugar) return;
    l.vaga = !l.vaga;
    a.mudou();
  }

  /* fecha: fixa na função marcada, ou não o deixa na desmarcada. Fechado de novo antes de a prévia chegar, volta ao que era */
  function fechar(a, l) {
    var k = chave(l), voltou = l.esperando && !!a.soltos[k] && a.foto.some(daLinha(a, l));
    if (l.esperando) delete a.soltos[k];
    delete a.livres[k];
    l.esperando = false;
    l.trava = voltou ? '' : l.marcada ? 'fixar' : 'impedir';
    if (l.marcada) l.mexeu = true;
  }

  /* abre: a função volta a como estava quando o menu abriu, sem o que o administrador fez nela. A que ele só marcou agora
     deixa de estar marcada; as outras esperam a prévia, que diz onde ele fica */
  function abrirCadeado(a, l) {
    var k = chave(l);
    l.trava = '';
    l.mexeu = false;
    l.levada = false;
    l.marcada = !!l.m;
    l.periodos = l.m ? l.original.map(copiar) : [];
    l.valido = l.periodos.map(copiar);
    if (!l.m && !a.foto.some(daLinha(a, l))) return;
    a.soltos[k] = { posto: l.posto, funcao: l.funcao };
    a.livres[k] = true;
    l.esperando = true;
  }

  /* a caixa ou o horário da função mudou: o cadeado deixa de estar aberto pelo administrador; a caixa vale mais que o
     cadeado que ele fechou (soHorario: ele fica como está). A função em que ele estava que a caixa tira espera a prévia
     (o sistema o põe em outro lugar) */
  function mexeu(a, l, soHorario) {
    if (a.estagio) return;
    delete a.livres[chave(l)];
    l.esperando = !soHorario && !l.marcada && !!l.m;
    if (l.esperando) a.refaz = true;
    if (!soHorario) l.trava = '';
  }

  /* ---------- onde ele ficou (a prévia) ---------- */

  /* com algum cadeado aberto, um fixado que a caixa tirou ou o horário do dia mudado, cada mudança pede o dia como vai
     ficar (o mesmo ensaio da grade, uma vez só; sem mudança no rascunho, o dia gravado) e o menu mostra as funções dele
     nele. Só vale a última leitura pedida */
  function depois(a) {
    if (a.estagio) return;
    if (!a.refaz && !Object.keys(a.soltos).length) return;
    var meu = ++a.leitura;
    Promise.resolve(RosterWork.escalasDados.lerPrevia('ler_distribuicao_dia', {}) || ed().gravado()).then(function (dados) {
      if (!a.naTela() || meu !== a.leitura) return;
      a.linhas.forEach(function (l) { l.esperando = false; });
      a.reler(dados && dados.postos && !dados.erro_simulacao ? dados : null);
    });
  }

  /* o administrador mexeu nesta função com o menu aberto (o lugar do Chefe de Socorro que só acompanha as outras, não) */
  function mexida(l, horaMudou) {
    if (l.trava) return true;
    if (!l.m) return l.marcada;
    return (!l.lugar || l.mexeu) && (!l.marcada || horaMudou(l));
  }

  /* as funções da leitura nova (grupos), com as que o administrador mexeu como ele deixou (as linhas de antes) */
  function juntar(a, grupos, horaMudou) {
    var porChave = {};
    a.linhas.forEach(function (l) {
      if (l.fixa) return;
      var k = chave(l), x = porChave[k] = porChave[k] || { linhas: [], mexidas: false };
      x.linhas.push(l);
      if (mexida(l, horaMudou)) x.mexidas = true;
    });
    grupos.forEach(function (g) {
      if (g.especial) return;
      var linhas = [];
      g.linhas.forEach(function (l) {
        var antes = porChave[chave(l)];
        if (!antes || !antes.mexidas) { linhas.push(l); return; }
        if (!antes.posta) { antes.posta = true; linhas = linhas.concat(antes.linhas); }
      });
      g.linhas = linhas;
    });
    /* a que a leitura nova não traz fica no grupo do posto dela */
    Object.keys(porChave).forEach(function (k) {
      var x = porChave[k], po = x.linhas[0].posto;
      if (!x.mexidas || x.posta) return;
      var g = grupos.filter(function (y) { return !y.especial && y.posto.tipo === po.tipo && String(y.posto.id) === String(po.id); })[0];
      if (g) g.linhas = g.linhas.concat(x.linhas);
      else grupos.push({ especial: false, posto: po, titulo: po.nome, linhas: x.linhas });
    });
    return grupos;
  }

  window.RosterWork.escalasPainelFuncoesCadeado = {
    comecar: comecar, ligar: ligar, pintar: pintar, mexeu: mexeu, mexida: mexida, depois: depois, juntar: juntar, chave: chave,
    soltos: function (a) { return Object.keys(a.soltos).map(function (k) { return a.soltos[k]; }); },
    livre: function (a, l) { return !!a.livres[chave(l)]; }
  };
})();
