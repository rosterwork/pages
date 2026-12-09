/* ============================================================
   COMPONENTE — a lista de quem está no dia
   O conteúdo da caixa 2 (geral-caixa-flutuante) que edita uma lista
   de pessoas do dia: o serviço, a guarnição, os estagiários, o
   sobreaviso, o Oficial de Área, o Oficial de Praia e a extrajornada.
   No alto, o título e o campo de adicionar (a página o monta, com o
   geral-combo-militar); embaixo, quem está no dia, uma linha por
   pessoa, em grupos quando a página os diz: o nome (com o selo Novo
   em quem ainda não foi salvo), o horário, que abre os campos embaixo
   dela, e a lixeira ou um botão escrito (o Dar folga e o Cancelar do
   serviço). A lista não guarda nada: cada clique avisa a página, que
   muda o rascunho dela e chama o refazer. A linha de cada um fica a
   mesma enquanto ele está no dia, então os campos abertos continuam
   abertos. No painel do dia da Escala (escalas-painel-militares-dia),
   a lista é só as linhas, e o horário, a lixeira e o botão abrem a
   caixa embaixo deles.
   Clona os moldes do index.html (#tpl-lista-dia, -grupo, -linha).
   API: RosterWork.listaDia.criar(opcoes) -> lista
        opcoes = { titulo, campo (a peça do alto; sem ela, só a lista), linhas(), aoRemover(chave), aoHorario(chave, lugar)
                   (os campos do horário dele, no lugar), aoAcao(chave) (o botão escrito), soLinhas (só as linhas, sem o
                   título, o campo e o traço), aoAbrirHorario(chave, botao) (o horário abre fora da lista, no lugar do
                   aoHorario), umPorVez (o Adicionar: sem ninguém na lista, a busca e os nomes à vista na caixa; com
                   alguém, sem o campo) }. O aoRemover e o aoAcao recebem também o botão clicado
        linhas() -> [{ chave, grad, nome, novo, detalhe (embaixo do nome, em cinza: "no lugar do Sd. Borges"), horas: [{ hi, hf }], horarioFixo (o horário só para ler), semTirar (sem a
                   lixeira), sai (o nome riscado, sem o horário e sem a lixeira), grupo (o título em cima do primeiro de cada
                   grupo; as linhas vêm juntas por ele), acao ({ texto, nome (para quem ouve a tela), dica }: o botão escrito
                   no lugar da lixeira), situacao ({ texto, dica (sem ela, só para ler) }: no lugar do horário, e abre os
                   campos embaixo como ele), abaixo (a peça que fica embaixo dele: a pergunta) }]
        lista = { el, refazer(), abrir(chave) (o horário dele), fechar(), aberta() (a chave do que está aberto) }
        RosterWork.listaDia.nomearItem(item, temAlguem): o item do menu que abre a lista diz Editar ou Adicionar
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function msg() { return RW.mensagens.geral.listaDia; }
  function nomeDe(x) { return ((x.grad || '') + ' ' + (x.nome || '')).trim(); }

  function criar(opcoes) {
    var el = RW.tpl('tpl-lista-dia');
    if (!el) return null;
    var lugarDasLinhas = el.querySelector('.lista-dia-linhas');
    var itens = {};       // a linha de cada um, pela chave
    var grupos = {};      // o título de cada grupo, pelo texto
    var aberta = null;    // a chave de quem está com o horário aberto
    el.querySelector('.lista-dia-titulo').textContent = opcoes.titulo || '';
    var lugarDoCampo = el.querySelector('.lista-dia-campo');
    if (opcoes.campo) lugarDoCampo.appendChild(opcoes.campo);
    else lugarDoCampo.classList.add('oculto');
    if (opcoes.soLinhas) {
      el.querySelector('.lista-dia-titulo').remove();
      el.querySelector('.lista-dia-quem > .dropdown-divisor').remove();
    }
    /* com os nomes à vista na caixa, o clique neles não tira o cursor da busca (o que foi digitado continua) */
    if (opcoes.umPorVez) {
      lugarDoCampo.addEventListener('mousedown', function (e) { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
    }

    /* ---------- o horário embaixo da linha ---------- */

    function fechar() {
      var it = aberta && itens[aberta];
      aberta = null;
      if (!it) return;
      it.querySelector('.lista-dia-hora').setAttribute('aria-expanded', 'false');
      var lugar = it.querySelector('.lista-dia-horario');
      lugar.textContent = '';
      lugar.classList.add('oculto');
    }
    function abrir(chave) {
      fechar();
      var it = itens[chave];
      if (!it || !opcoes.aoHorario) return;
      aberta = chave;
      it.querySelector('.lista-dia-hora').setAttribute('aria-expanded', 'true');
      var lugar = it.querySelector('.lista-dia-horario');
      lugar.classList.remove('oculto');
      opcoes.aoHorario(chave, lugar);
    }

    /* ---------- as linhas ---------- */

    function novaLinha(chave) {
      var it = RW.tpl('tpl-lista-dia-linha');
      var hora = it.querySelector('.lista-dia-hora'), tirar = it.querySelector('.lista-dia-tirar'), acao = it.querySelector('.lista-dia-acao');
      hora.addEventListener('click', function () {
        if (opcoes.aoAbrirHorario) opcoes.aoAbrirHorario(chave, hora);
        else if (aberta === chave) fechar();
        else abrir(chave);
      });
      tirar.addEventListener('click', function () { opcoes.aoRemover(chave, tirar); });
      acao.addEventListener('click', function () { opcoes.aoAcao(chave, acao); });
      return it;
    }

    function preencher(it, x) {
      var M = msg(), nome = nomeDe(x);
      it.querySelector('.lista-dia-grad').textContent = x.grad || '';
      it.querySelector('.lista-dia-guerra').textContent = x.nome || '';
      it.classList.toggle('lista-dia-item--sai', !!x.sai);
      var lugarDoNome = it.querySelector('.lista-dia-nome'), selo = lugarDoNome.querySelector('.selo');
      var detalhe = lugarDoNome.querySelector('.lista-dia-detalhe');
      if (x.novo && !selo) { selo = RW.tpl('tpl-escala-edicao-novo'); if (selo) lugarDoNome.insertBefore(selo, detalhe); }
      else if (!x.novo && selo) selo.remove();
      detalhe.textContent = x.detalhe || '';
      detalhe.classList.toggle('oculto', !x.detalhe);
      var hora = it.querySelector('.lista-dia-hora'), st = x.situacao || null, horas = st || x.sai ? [] : x.horas || [];
      var fixo = !(opcoes.aoHorario || opcoes.aoAbrirHorario) || (st ? !st.dica : !!x.horarioFixo);
      hora.textContent = st ? st.texto : '';
      horas.forEach(function (h) { var t = RW.horario.leitura(h.hi, h.hf); if (t) hora.appendChild(t); });
      hora.classList.toggle('oculto', !st && !horas.length);
      hora.disabled = fixo;
      if (fixo) { hora.removeAttribute('data-dica'); hora.removeAttribute('aria-label'); }
      else { hora.setAttribute('data-dica', st ? st.dica : M.horario); hora.setAttribute('aria-label', st ? st.dica : M.horarioDe(nome)); }
      var tirar = it.querySelector('.lista-dia-tirar'), acao = it.querySelector('.lista-dia-acao');
      tirar.classList.toggle('oculto', !!x.sai || !!x.semTirar || !!x.acao);
      tirar.setAttribute('data-dica', M.remover(nome));
      tirar.setAttribute('aria-label', M.remover(nome));
      acao.classList.toggle('oculto', !x.acao);
      acao.textContent = x.acao ? x.acao.texto : '';
      acao.setAttribute('aria-label', x.acao ? x.acao.nome : '');
      if (x.acao && x.acao.dica) acao.setAttribute('data-dica', x.acao.dica); else acao.removeAttribute('data-dica');
      var pergunta = it.querySelector('.lista-dia-pergunta');
      if (pergunta.firstChild !== (x.abaixo || null)) {
        pergunta.textContent = '';
        if (x.abaixo) pergunta.appendChild(x.abaixo);
      }
      pergunta.classList.toggle('oculto', !x.abaixo);
    }

    /* o título de um grupo */
    function tituloDe(texto) {
      if (!grupos[texto]) {
        grupos[texto] = RW.tpl('tpl-lista-dia-grupo');
        grupos[texto].textContent = texto;
      }
      return grupos[texto];
    }

    /* quem está no dia, de novo: quem saiu sai da lista, quem entrou ganha a linha, e a de quem continua não se mexe */
    function refazer() {
      var linhas = opcoes.linhas(), ficam = {}, grupo = null;
      linhas.forEach(function (x) { ficam[x.chave] = true; if (x.grupo) ficam['grupo|' + x.grupo] = true; });
      Object.keys(grupos).forEach(function (texto) { if (!ficam['grupo|' + texto]) grupos[texto].remove(); });
      Object.keys(itens).forEach(function (chave) {
        if (ficam[chave]) return;
        if (aberta === chave) aberta = null;
        itens[chave].remove();
        delete itens[chave];
      });
      var daVez = lugarDasLinhas.firstElementChild;
      function por(peca) {
        if (peca === daVez) daVez = daVez.nextElementSibling;
        else lugarDasLinhas.insertBefore(peca, daVez);
      }
      linhas.forEach(function (x) {
        var it = itens[x.chave] || (itens[x.chave] = novaLinha(x.chave));
        preencher(it, x);
        if (x.grupo && x.grupo !== grupo) por(tituloDe(x.grupo));
        grupo = x.grupo || null;
        por(it);
        if (aberta === x.chave && it.querySelector('.lista-dia-hora').classList.contains('oculto')) fechar();
      });
      el.classList.toggle('lista-dia--com-acao', !!opcoes.soLinhas || linhas.some(function (x) { return !!x.acao; }));
      if (opcoes.umPorVez) {
        el.classList.toggle('lista-dia--escolher', !linhas.length && !RW.celular());
        lugarDoCampo.classList.toggle('oculto', linhas.length > 0);
      }
      el.querySelector('.lista-dia-quem').classList.toggle('oculto', !linhas.length);
    }

    refazer();
    return { el: el, refazer: refazer, abrir: abrir, fechar: fechar, aberta: function () { return aberta; } };
  }

  /* o item do menu que abre a lista, com os dois textos no molde: com alguém nela, Editar; sem ninguém, Adicionar */
  function nomearItem(item, temAlguem) {
    item.querySelector('.lista-dia-menu-editar').classList.toggle('oculto', !temAlguem);
    item.querySelector('.lista-dia-menu-adicionar').classList.toggle('oculto', !!temAlguem);
  }

  RW.listaDia = { criar: criar, nomearItem: nomearItem };
})();
