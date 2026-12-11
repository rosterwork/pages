/* ============================================================
   ESCALAS — o alto dos menus da grade (a caixa 1 da célula): de quem
   é o menu. No de um nome, ele em destaque e, embaixo, de onde ele
   veio naquele dia ("Guarnição A", "Troca com Sd.1ªCl. Queiroz",
   "Férias até 15/12": a frase da dica da linha, sem os detalhes dela,
   escalas-celula-dica.js › alto); no do Oficial de Área do título, ele
   e "Oficial de Área"; no do dia (o pelotão, ou o título sem Oficial),
   a data por extenso e a unidade. O menu que não tem o cabeçalho no
   molde dele ganha o #tpl-escala-celula-alto. A linha se acerta com a
   grade refeita e quando a leitura dos motivos chega. Na folha do
   celular, o título já tem o nome e o dia: fica só de onde ele veio
   (escalas-celula-editar.css), e o menu do dia não tem o alto.
   O sobreaviso e a extra já trazem o alto no molde deles.
   Não cria HTML nem escreve estilo.
   No menu de um afastado da lista Afastados do menu do dia
   (afastamentos-celula.js), ele e até quando, escritos pela página.
   RosterWork.escalasCelulaAlto.{ por(a, dia), naLinha(menu, linha), escrever(menu, nome, detalhe) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  function nomeDe(m) { return ((m.grad || '') + ' ' + (m.nome || '')).trim(); }

  /* o nome em destaque e, embaixo, o detalhe, no cabeçalho do menu (o dele ou o do molde) */
  function escrever(menu, nome, detalhe) {
    var cabecalho = menu.querySelector('.escala-edicao-opcoes-cabecalho');
    if (!cabecalho) {
      var alto = RW.tpl('tpl-escala-celula-alto');
      if (!alto) return;
      menu.insertBefore(alto, menu.firstChild);
      cabecalho = alto.querySelector('.escala-edicao-opcoes-cabecalho');
    }
    var linha = cabecalho.querySelector('.dropdown-cabecalho-detalhe');
    cabecalho.querySelector('.dropdown-cabecalho-nome').textContent = nome;
    linha.textContent = detalhe || '';
    linha.classList.toggle('oculto', !detalhe);
  }

  /* o menu de uma linha da grade; a linha posta na hora, ainda sem a leitura do dia, deixa o alto como está */
  function naLinha(menu, linha) {
    var x = RW.escalasCelulaDica.alto(linha);
    if (x) escrever(menu, x.nome, x.origem);
  }

  /* o menu do dia: a data e a unidade (só o nome dela, "1ºPEL", sem a companhia) */
  function doDia(a, dia) {
    if (a.caixa.folha()) return;
    escrever(a.menu, RW.data.comDiaSemanaExtenso(a.iso), ((dia && dia.unidadeNome) || '').split('/').pop().trim());
  }

  /* a caixa aberta na célula (escalas-celula-editar.js): a = { tipo, menu, caixa, iso, cpf } */
  function por(a, dia) {
    if (a.tipo === 'sobreaviso') return;
    if (a.tipo === 'pelotao') { doDia(a, dia); return; }
    if (a.tipo === 'oficial') {
      var oficial = a.cpf ? RW.escalasPainelEditar.sub.militarDoDia(a.cpf) : null;
      if (oficial) escrever(a.menu, nomeDe(oficial), RW.mensagens.escala.oficialNoDia);
      else doDia(a, dia);
      return;
    }
    naLinha(a.menu, a.caixa.peca());
  }

  RW.escalasCelulaAlto = { por: por, naLinha: naLinha, escrever: escrever };
})();
