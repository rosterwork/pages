/* ============================================================
   COMPONENTE — a lista de quem está no dia
   O conteúdo da caixa 2 (geral-caixa-flutuante) que edita uma lista
   de pessoas do dia: o serviço, a guarnição, os estagiários, o
   sobreaviso, o Oficial de Área, o Oficial de Praia e a extrajornada.
   No alto, o título e o campo de adicionar (a página o monta, com o
   geral-combo-militar); embaixo, quem está no dia, uma linha por
   pessoa, em grupos quando a página os diz: o nome (com o selo Novo
   em quem ainda não foi salvo) e o horário, um botão só, que abre os
   campos embaixo dela (no bloco aberto, com o nome; o botão diz ao
   leitor de tela o lugar que abre), e a lixeira. A lista não guarda nada: cada clique avisa a página, que
   muda o rascunho dela e chama o refazer. A linha de cada um fica a
   mesma enquanto ele está no dia, então os campos abertos continuam
   abertos; eles fecham no clique no nome e no clique em outro lugar da
   caixa, que segue para o que foi clicado (blocoAberto,
   geral-caixa-flutuante.js).
   Na lista em que a pessoa tem o menu dela (os afastados do
   dia, escalas-celula-fora-lista.js), a linha toda abre o menu, com o
   lápis no fim, e sem ninguém, a frase do vazio.
   Na lista de marcar (aoMarcar: De serviço, Extrajornada e
   Estagiários, o Quem trabalha no dia), a caixa de marcar no lugar da
   lixeira, à esquerda do nome: marcado, está no dia; desmarcar tira, e
   quem já estava salvo fica à vista, riscado, com o selo Sai, até
   salvar. O nome todo é o botão que abre embaixo o que é dele (ou o
   menu dele, aoMenu); quem não muda por ali fica com a caixa travada e
   o motivo à direita. Ninguém muda de lugar ao marcar.
   Clona os moldes do index.html (#tpl-lista-dia, -grupo, -linha, na que
   abre o menu da pessoa, -linha-editar e, na de marcar, -grupo-marcar e
   -linha-marcar).
   API: RosterWork.listaDia.criar(opcoes) -> lista
        opcoes = { titulo, campo (a peça do alto; sem ela, só a lista), linhas(), aoRemover(chave), aoHorario(chave, lugar)
                   (os campos do horário dele, no lugar), umPorVez (o Adicionar: sem ninguém na lista, a busca e os nomes
                   à vista na caixa; com alguém, sem o campo), aoEditar(chave, botao) (a linha toda abre o menu da pessoa,
                   com o lápis no fim), vazio (a frase da lista sem ninguém e sem o campo), aoMarcar(chave, marcar) (a lista
                   de marcar), aoMenu(chave) (o clique no nome de quem tem o menu, nela) }. O aoRemover recebe também o
                   botão clicado
        linhas() -> [{ chave, grad, nome, novo, detalhe (embaixo do nome, em cinza: "Férias até 28/12"), horas: [{ hi, hf }], horarioFixo (o horário só para ler), semTirar (sem a
                   lixeira), sai (o nome riscado, sem o horário e sem a lixeira), grupo (o título em cima do primeiro de cada
                   grupo; as linhas vêm juntas por ele), abaixo (a peça que fica embaixo dele: a pergunta), editar (a dica do lápis e o
                   nome dele para quem ouve a tela: "Editar o afastamento do Cb. Vinícius") }]
                   Na lista de marcar: marcado (true, false ou 'parte', só uma parte do serviço), travado (a caixa não muda
                   por ali), situacao (o motivo à direita, no lugar do horário: "Troca"), menu (o nome abre o menu dele), sai
                   (riscado, com o selo Sai) e, com sai, o que o nome abre embaixo continua (as perguntas, os horários)
        lista = { el, refazer(), abrir(chave) (o horário dele), fechar(), aberta() (a chave do que está aberto) }
        RosterWork.listaDia.nomearItem(item, temAlguem): o item do menu que abre a lista diz Editar ou Adicionar
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var conta = 0;   // o id de cada lugar que abre embaixo do nome (o nome diz ao leitor de tela qual ele abre)

  function msg() { return RW.mensagens.geral.listaDia; }
  function nomeDe(x) { return ((x.grad || '') + ' ' + (x.nome || '')).trim(); }

  function criar(opcoes) {
    var el = RW.tpl('tpl-lista-dia');
    if (!el) return null;
    var deMarcar = !!opcoes.aoMarcar;
    if (deMarcar) el.classList.add('lista-dia--marcar');
    var lugarDasLinhas = el.querySelector('.lista-dia-linhas');
    var itens = {};       // a linha de cada um, pela chave
    var comMenu = {};     // na lista de marcar, quem abre o menu no clique do nome, pela chave
    var grupos = {};      // o título de cada grupo, pelo texto
    var aberta = null;    // a chave de quem está com o horário aberto
    var desligar = null;  // desliga o clique fora do horário aberto
    el.querySelector('.lista-dia-titulo').textContent = opcoes.titulo || '';
    var vazio = el.querySelector('.lista-dia-vazio');
    vazio.textContent = opcoes.vazio || '';
    var lugarDoCampo = el.querySelector('.lista-dia-campo');
    if (opcoes.campo) lugarDoCampo.appendChild(opcoes.campo);
    else lugarDoCampo.classList.add('oculto');
    /* com os nomes à vista na caixa, o clique neles não tira o cursor da busca (o que foi digitado continua) */
    if (opcoes.umPorVez) {
      lugarDoCampo.addEventListener('mousedown', function (e) { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
    }

    /* ---------- o horário embaixo da linha ---------- */

    /* o que abre: o nome com o horário */
    function quemAbre(it) { return it.querySelector('.lista-dia-abre'); }
    /* o nome que abre algo embaixo diz ao leitor de tela o lugar que abre; o que não abre nada fica só para ler */
    function pintarAbre(it, x, embaixo) {
      var abre = quemAbre(it);
      abre.disabled = !x.menu && !embaixo;
      if (embaixo) {
        abre.setAttribute('aria-controls', it.querySelector('.lista-dia-horario').id);
        abre.setAttribute('aria-expanded', aberta === x.chave ? 'true' : 'false');
      } else {
        abre.removeAttribute('aria-controls');
        abre.removeAttribute('aria-expanded');
      }
    }
    function fechar() {
      var it = aberta && itens[aberta];
      aberta = null;
      if (desligar) desligar();
      desligar = null;
      if (!it) return;
      quemAbre(it).setAttribute('aria-expanded', 'false');
      var lugar = it.querySelector('.lista-dia-horario');
      lugar.textContent = '';
      lugar.classList.add('oculto');
    }
    function abrir(chave) {
      fechar();
      var it = itens[chave];
      if (!it || !opcoes.aoHorario) return;
      aberta = chave;
      desligar = RW.caixaFlutuante.blocoAberto(it, fechar);
      quemAbre(it).setAttribute('aria-expanded', 'true');
      var lugar = it.querySelector('.lista-dia-horario');
      lugar.classList.remove('oculto');
      opcoes.aoHorario(chave, lugar);
    }

    /* ---------- as linhas ---------- */

    function novaLinha(chave) {
      if (deMarcar) return novaDeMarcar(chave);
      if (opcoes.aoEditar) return novaDeEditar(chave);
      var it = RW.tpl('tpl-lista-dia-linha'), tirar = it.querySelector('.lista-dia-tirar');
      it.querySelector('.lista-dia-horario').id = 'lista-dia-horario-' + (++conta);
      quemAbre(it).addEventListener('click', function () {
        if (aberta === chave) fechar();
        else abrir(chave);
      });
      tirar.addEventListener('click', function () { opcoes.aoRemover(chave, tirar); });
      return it;
    }
    /* a linha toda abre o menu da pessoa (o lápis é o botão do teclado) */
    function novaDeEditar(chave) {
      var it = RW.tpl('tpl-lista-dia-linha-editar'), editar = it.querySelector('.lista-dia-editar');
      it.querySelector('.lista-dia-linha').addEventListener('click', function () { opcoes.aoEditar(chave, editar); });
      return it;
    }

    /* a linha da lista de marcar: a caixa põe e tira; o nome abre embaixo o que é dele, ou o menu dele */
    function novaDeMarcar(chave) {
      var it = RW.tpl('tpl-lista-dia-linha-marcar');
      var caixa = it.querySelector('.lista-dia-caixa');
      it.querySelector('.lista-dia-horario').id = 'lista-dia-horario-' + (++conta);
      caixa.addEventListener('click', function () { opcoes.aoMarcar(chave, caixa.getAttribute('aria-checked') !== 'true'); });
      quemAbre(it).addEventListener('click', function () {
        if (comMenu[chave]) opcoes.aoMenu(chave);
        else if (aberta === chave) fechar();
        else abrir(chave);
      });
      return it;
    }
    /* a caixa, o selo Sai, o motivo e o que o clique no nome faz */
    function preencherDeMarcar(it, x) {
      var M = msg(), nome = nomeDe(x), parte = x.marcado === 'parte', marcado = !!x.marcado && !parte;
      var caixa = it.querySelector('.lista-dia-caixa'), desenho = caixa.querySelector('.caixa-selecao');
      comMenu[x.chave] = !!x.menu;
      it.classList.toggle('lista-dia-item--fora', !x.marcado && !x.sai);
      caixa.setAttribute('aria-checked', parte ? 'mixed' : marcado ? 'true' : 'false');
      caixa.setAttribute('aria-label', nome);
      caixa.disabled = !!x.travado;
      desenho.classList.toggle('caixa-selecao--marcada', marcado);
      desenho.classList.toggle('caixa-selecao--parcial', parte);
      dica(caixa, x.travado ? '' : marcado ? M.tirarDoDia : M.porNoDia);
      it.querySelector('.lista-dia-sai').classList.toggle('oculto', !x.sai);
      var situacao = it.querySelector('.lista-dia-situacao');
      situacao.textContent = x.situacao || '';
      situacao.classList.toggle('oculto', !x.situacao);
      var embaixo = !x.menu && !x.horarioFixo && !!opcoes.aoHorario;
      pintarAbre(it, x, embaixo);
      dica(quemAbre(it), x.menu ? M.editar(nome) : embaixo ? (x.dica || M.horarioDe(nome)) : '');
    }
    function dica(el, texto) {
      if (texto) el.setAttribute('data-dica', texto);
      else el.removeAttribute('data-dica');
    }

    function preencher(it, x) {
      var M = msg(), nome = nomeDe(x);
      it.querySelector('.lista-dia-grad').textContent = x.grad || '';
      it.querySelector('.lista-dia-guerra').textContent = x.nome || '';
      it.classList.toggle('lista-dia-item--sai', !!x.sai);
      var lugarDoNome = it.querySelector('.lista-dia-nome'), selo = lugarDoNome.querySelector('.selo:not(.lista-dia-sai)');
      var detalhe = lugarDoNome.querySelector('.lista-dia-detalhe');
      if (x.novo && !selo) { selo = RW.tpl('tpl-escala-edicao-novo'); if (selo) lugarDoNome.insertBefore(selo, detalhe); }
      else if (!x.novo && selo) selo.remove();
      detalhe.textContent = x.detalhe || '';
      detalhe.classList.toggle('oculto', !x.detalhe);
      if (opcoes.aoEditar) {
        var editar = it.querySelector('.lista-dia-editar');
        editar.setAttribute('data-dica', x.editar || '');
        editar.setAttribute('aria-label', x.editar || '');
        return;
      }
      var hora = it.querySelector('.lista-dia-hora'), horas = x.sai ? [] : x.horas || [];
      hora.textContent = '';
      horas.forEach(function (h) { var t = RW.horario.leitura(h.hi, h.hf); if (t) hora.appendChild(t); });
      hora.classList.toggle('oculto', !horas.length);
      if (deMarcar) preencherDeMarcar(it, x);
      else {
        var embaixo = !!opcoes.aoHorario && !x.horarioFixo && horas.length > 0, tirar = it.querySelector('.lista-dia-tirar');
        pintarAbre(it, x, embaixo);
        dica(quemAbre(it), embaixo ? M.horario : '');
        tirar.classList.toggle('oculto', !!x.sai || !!x.semTirar);
        tirar.setAttribute('data-dica', M.remover(nome));
        tirar.setAttribute('aria-label', M.remover(nome));
      }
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
        grupos[texto] = RW.tpl(deMarcar ? 'tpl-lista-dia-grupo-marcar' : 'tpl-lista-dia-grupo');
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
        if (aberta === x.chave && (x.menu || quemAbre(it).disabled)) fechar();
      });
      if (opcoes.umPorVez) {
        el.classList.toggle('lista-dia--escolher', !linhas.length && !RW.celular());
        lugarDoCampo.classList.toggle('oculto', linhas.length > 0);
      }
      el.querySelector('.lista-dia-quem').classList.toggle('oculto', !linhas.length);
      vazio.classList.toggle('oculto', linhas.length > 0 || !opcoes.vazio);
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
