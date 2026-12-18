/* ============================================================
   USUÁRIOS — os avisos de cada administrador
   (RosterWork.usuariosAdministradoresAvisos), da aba Administradores
   A árvore das unidades da área do papel (o nó #tpl-seletor-no) e os
   assuntos, em caixas de marcar; o resumo da linha e a conta de quem
   mais recebe. Os avisos são { unidades, assuntos }: cada lista nula
   = tudo (a unidade nova entra sozinha) e vazia = nada, como no banco
   (_admin_avisos). Aqui nada grava: o rascunho e o Salvar são do
   usuarios-administradores.js.
   API: carregar() · resumo(raizId, avisos) · montar(raizId, avisos,
        aoMudar) · semNinguem(cpf, lista)
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var porId = {};      // unidade_id -> a unidade, com os filhos (ids) na ordem da hierarquia
  var assuntos = [];   // os assuntos, na ordem do molde: { chave, nome }

  function M() { return RW.mensagens.usuarios.avisos; }

  /* a hierarquia (a mesma busca do seletor do cabeçalho) e os assuntos do molde; devolve false se as unidades não vieram */
  function carregar() {
    return RW.seletorUnidades.buscar().then(function (lista) {
      porId = {};
      lista.forEach(function (u) { porId[u.unidade_id] = { id: u.unidade_id, pai: u.unidade_pai_id, nome: u.nome, cidade: u.cidade, filhos: [] }; });
      lista.forEach(function (u) { if (porId[u.unidade_pai_id]) porId[u.unidade_pai_id].filhos.push(u.unidade_id); });
      var molde = RW.tpl('tpl-administradores-avisos');
      assuntos = Array.prototype.map.call(molde ? molde.querySelectorAll('[data-assunto]') : [], function (marca) {
        return { chave: marca.getAttribute('data-assunto'), nome: marca.querySelector('[data-assunto-nome]').textContent };
      });
      return lista.length > 0;
    });
  }

  /* a unidade e todas as de baixo */
  function abaixo(id) {
    if (!porId[id]) return [];
    return porId[id].filhos.reduce(function (lista, filho) { return lista.concat(abaixo(filho)); }, [Number(id)]);
  }

  function chaves() { return assuntos.map(function (a) { return a.chave; }); }

  /* a lista marcada: a nula vira tudo */
  function marcadas(lista, todas) { return lista ? todas.filter(function (x) { return lista.indexOf(x) >= 0; }) : todas; }

  /* a lista com tudo volta a ser nula */
  function guardar(lista, todas) { return lista.length === todas.length ? null : lista; }

  /* o nome na área: a que não é a raiz nem fica logo abaixo dela leva a de cima, porque o nome se repete ("2ªCIBM / 1ºPEL") */
  function nomeNaArea(id, raizId) {
    var unidade = porId[id], direta = id === Number(raizId) || unidade.pai === Number(raizId);
    return (direta ? '' : porId[unidade.pai].nome + ' / ') + unidade.nome;
  }

  /* ---------- o resumo da linha: "Todos os avisos", "Avisos: 1ºPEL · Extrajornada" ---------- */
  function resumo(raizId, avisos) {
    var area = abaixo(raizId), todos = chaves();
    var us = marcadas(avisos.unidades, area), as = marcadas(avisos.assuntos, todos);
    return M().resumo(
      us.length === area.length ? null : us.map(function (id) { return nomeNaArea(id, raizId); }),
      as.length === todos.length ? null : assuntos.filter(function (a) { return as.indexOf(a.chave) >= 0; }).map(function (a) { return a.nome; }));
  }

  /* ---------- as caixas de marcar ---------- */
  function pintarCaixa(caixa, marcada, parte) {
    caixa.classList.toggle('caixa-selecao--marcada', marcada);
    caixa.classList.toggle('caixa-selecao--parcial', !marcada && parte);
  }

  /* o bloco dos avisos com as marcas; chama aoMudar(avisos) a cada clique */
  function montar(raizId, avisos, aoMudar) {
    var bloco = RW.tpl('tpl-administradores-avisos');
    var area = abaixo(raizId), todos = chaves();
    var us = marcadas(avisos.unidades, area), as = marcadas(avisos.assuntos, todos);
    var caixas = {};   // unidade_id -> a caixa dela na árvore

    function mudou() {
      pintar();
      aoMudar({ unidades: guardar(marcadas(us, area), area), assuntos: guardar(marcadas(as, todos), todos) });
    }

    function pintar() {
      area.forEach(function (id) {
        var sim = us.indexOf(id) >= 0;
        var parte = !sim && abaixo(id).some(function (x) { return us.indexOf(x) >= 0; });
        pintarCaixa(caixas[id], sim, parte);
        caixas[id].setAttribute('aria-checked', sim ? 'true' : (parte ? 'mixed' : 'false'));
      });
      Array.prototype.forEach.call(bloco.querySelectorAll('[data-assunto]'), function (marca) {
        var sim = as.indexOf(marca.getAttribute('data-assunto')) >= 0;
        pintarCaixa(marca.querySelector('.caixa-selecao'), sim, false);
        marca.setAttribute('aria-checked', sim ? 'true' : 'false');
      });
    }

    /* a caixa leva a unidade e todas as de baixo; tirar uma de baixo não tira a de cima, que vale para os lotados nela */
    function marcarUnidade(id) {
      var grupo = abaixo(id), estava = us.indexOf(id) >= 0;
      us = us.filter(function (x) { return grupo.indexOf(x) < 0; });
      if (!estava) us = us.concat(grupo);
      mudou();
    }

    function montarNo(id, aberto) {
      var unidade = porId[id], no = RW.tpl('tpl-seletor-no');
      var linha = no.querySelector('.arvore-linha'), seta = no.querySelector('.arvore-seta');
      var filhos = no.querySelector('.arvore-filhos');
      caixas[id] = no.querySelector('.caixa-selecao');
      caixas[id].setAttribute('aria-label', unidade.nome);
      no.querySelector('.arvore-nome').textContent = unidade.nome;
      no.querySelector('.arvore-detalhe').textContent = unidade.cidade || '';
      function abrirFechar() { seta.setAttribute('aria-expanded', no.classList.toggle('arvore-grupo--aberto') ? 'true' : 'false'); }
      caixas[id].addEventListener('click', function (evento) { evento.stopPropagation(); marcarUnidade(id); });
      if (unidade.filhos.length) {
        seta.addEventListener('click', function (evento) { evento.stopPropagation(); abrirFechar(); });
        linha.addEventListener('click', abrirFechar);
        unidade.filhos.forEach(function (filho) { filhos.appendChild(montarNo(filho, false)); });
        if (aberto) abrirFechar();
      } else {
        seta.classList.add('arvore-seta--oculta');
        seta.removeAttribute('aria-expanded');
        linha.addEventListener('click', function () { marcarUnidade(id); });
      }
      return no;
    }

    bloco.querySelector('[data-avisos-unidades]').appendChild(montarNo(Number(raizId), true));
    Array.prototype.forEach.call(bloco.querySelectorAll('[data-assunto]'), function (marca) {
      marca.addEventListener('click', function () {
        var chave = marca.getAttribute('data-assunto');
        as = as.indexOf(chave) >= 0 ? as.filter(function (x) { return x !== chave; }) : as.concat(chave);
        mudou();
      });
    });
    pintar();
    return bloco;
  }

  /* ---------- quem mais recebe ---------- */

  /* a frase do que fica sem ninguém com a mudança deste militar, ou '' : o que ele recebia e nenhum administrador da
     companhia recebe mais (no banco, esses avisos passam a chegar a todos eles). lista = os administradores
     [{ cpf, antes, depois }], cada um { papel, raiz, avisos } ou null (o gravado e o que está na tela) */
  function semNinguem(cpf, lista) {
    var eu = lista.filter(function (x) { return x.cpf === cpf; })[0];
    var antes = eu && eu.antes;
    if (!antes || antes.papel !== 'companhia') return '';
    var area = abaixo(antes.raiz), todos = chaves();
    var ficam = lista.map(function (x) { return x.depois; }).filter(function (d) { return d && d.papel === 'companhia' && d.raiz === antes.raiz; });
    if (!ficam.length) return '';
    function recebe(estado, id, chave) {
      return marcadas(estado.avisos.unidades, area).indexOf(id) >= 0 && marcadas(estado.avisos.assuntos, todos).indexOf(chave) >= 0;
    }
    var faltas = area.map(function (id) {
      return { nome: porId[id].nome, assuntos: todos.filter(function (chave) {
        return recebe(antes, id, chave) && !ficam.some(function (estado) { return recebe(estado, id, chave); });
      }) };
    }).filter(function (falta) { return falta.assuntos.length; });
    return faltas.length ? M().semNinguem(faltas, todos.length) : '';
  }

  RW.usuariosAdministradoresAvisos = { carregar: carregar, resumo: resumo, montar: montar, semNinguem: semNinguem };
})();
