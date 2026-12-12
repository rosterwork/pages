/* ============================================================
   ESCALAS — a lista das alterações não salvas, no rodapé largo
   A conta do rodapé largo (escalas-painel-salvar.js) é o botão que abre
   esta lista, acima dele (o menu do sistema, geral-dropdown.js, no
   modelo da Legenda): um grupo por dia com mudança, com o dia e o
   pelotão no título e, embaixo, a frase de cada militar que muda de
   função, de horário ou de dia, do dia gravado até como ele vai ficar
   (escalas-painel-editar.js › gaveta.frases). O dia que ainda não tem
   a prévia do rascunho de agora (o Desfazer andou com ele fechado, a
   sub-tela está aberta ou a prévia não chegou) traz só a conta, com o
   que fazer para ver. As Guarnições e o Sobreaviso do dia, uma linha
   com a conta no grupo dele; as trocas canceladas, uma linha por troca
   (a frase do escalas-rascunho-trocas.js), e a Extrajornada, os
   afastamentos e a Operação Verão, uma linha cada, no grupo sem título do fim. Aberta, a lista se refaz a
   cada mudança do rascunho e quando a prévia de um dia chega; sem
   nada, fecha.
   Não cria HTML (clona os moldes do index.html) nem escreve estilo.
   API: RosterWork.escalasRodapeAlteracoes.{ ligar(opcoes) (opcoes =
   { nomeUnidade(id) }, da escalas.js), atualizar() }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var opcoes = null;   // o que a página dá: { nomeUnidade(id) }

  function msg() { return RW.mensagens.escala.rodapeLista; }
  function P() { return RW.escalasPainelSalvar || null; }
  function E() { return RW.escalasPainelEditar || null; }
  function C() { return RW.escalasPainelCiclo || null; }
  function S() { return RW.escalasPainelSobreaviso || null; }

  /* a lista do rodapé da página aberta (o .dropdown) */
  function lista() { return document.querySelector('.conteudo .escala-rodape-lista'); }

  /* "Segunda-feira, 30/11 · 1ºPEL" */
  function titulo(d) {
    var data = RW.data.comDiaSemana(d.iso).slice(0, -5);
    return msg().dia(data, opcoes && opcoes.nomeUnidade ? opcoes.nomeUnidade(d.unidadeId) : '');
  }

  /* as linhas do Dia de um dia: as frases; sem elas, a conta com o que fazer para ver */
  function linhasDoDia(item) {
    var r = E().gaveta.frases(item), n = E().gaveta.contar(item);
    if (!r.frases) return [r.aberto ? msg().diaAberto(n) : msg().abrirDia(n)];
    return r.frases.length ? r.frases : [msg().semMudarNinguem(n)];
  }

  /* um grupo: o título (vazio: sem título) e as linhas */
  function grupo(lugar, texto, linhas) {
    var g = RW.tpl('tpl-escala-rodape-grupo');
    if (!g) return;
    var t = g.querySelector('.escala-rodape-lista-titulo'), ul = g.querySelector('.escala-rodape-lista-linhas');
    t.textContent = texto;
    t.classList.toggle('oculto', !texto);
    linhas.forEach(function (frase) {
      var li = RW.tpl('tpl-escala-rodape-linha');
      if (li) { li.textContent = frase; ul.appendChild(li); }
    });
    lugar.appendChild(g);
  }

  /* monta a lista; devolve quantos grupos entraram */
  function montar() {
    var el = lista(), p = P() ? P().partes() : null;
    if (!el || !p || !E()) return 0;
    var lugar = el.querySelector('.escala-rodape-lista-itens'), L = msg(), n = 0;
    lugar.textContent = '';
    p.dias.forEach(function (d) {
      var linhas = d.dia ? linhasDoDia(d.dia) : [];
      if (d.ciclo && C()) linhas.push(L.parte(L.guarnicoes, C().gaveta.contar(d.ciclo)));
      if (d.sobreaviso && S()) linhas.push(L.parte(L.sobreaviso, S().gaveta.contar(d.sobreaviso)));
      if (!linhas.length) return;
      grupo(lugar, titulo(d), linhas);
      n++;
    });
    var fim = (p.trocas || []).slice();
    if (p.extra) fim.push(L.parte(L.extrajornada, p.extra));
    if (p.afastamentos) fim.push(L.parte(L.afastamentos, p.afastamentos));
    if (p.opVerao) fim.push(L.parte(L.opVerao, p.opVerao));
    if (fim.length) { grupo(lugar, '', fim); n++; }
    return n;
  }

  /* o clique no botão monta a lista antes de ela abrir (o menu abre no clique que chega ao document, depois deste) */
  function ligarBotao(el) {
    var botao = el.querySelector('.escala-rodape-lista-botao');
    if (!botao || botao.hasAttribute('data-ligado')) return;
    botao.setAttribute('data-ligado', '');
    botao.addEventListener('click', function () { if (!el.classList.contains('dropdown--aberto')) montar(); });
  }

  /* a cada mudança do rascunho (escalas-painel-salvar.js › atualizar) e a cada prévia do dia (escalas-painel-editar.js):
     a lista aberta se refaz; sem nada, fecha */
  function atualizar() {
    var el = lista();
    if (!el) return;
    ligarBotao(el);
    if (!el.classList.contains('dropdown--aberto')) return;
    if (!montar() && RW.fecharDropdowns) RW.fecharDropdowns();
  }

  RW.escalasRodapeAlteracoes = {
    ligar: function (o) { opcoes = o || null; },
    atualizar: atualizar
  };
})();
