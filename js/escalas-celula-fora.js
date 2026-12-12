/* ============================================================
   ESCALAS — o grupo Fora da escala na célula da grade da Escala
   O banco (ler_escala_mes, a chave "fora" de cada dia) manda os
   operacionais da unidade que estão sem guarnição no dia, por
   antiguidade, com o ícone de quem está fora: em amarelo quem voltou
   de um afastamento há até 5 dias (as férias tiram da guarnição; o
   administrador decide para onde ele vai) ou saiu pelo Remover da
   guarnição há até 5 dias, e em vermelho quem devia estar na escala
   (do 6º dia depois da volta ou da saída, ou sem nenhuma delas: a
   mesma regra do Para corrigir do Início), os dois com "Fora da escala" no
   lugar do horário; "Entra em DD/MM" de quem já tem a entrada marcada
   (também no vermelho). O grupo vem embaixo do Sobreaviso, na caixa
   dos grupos (escalas-celula-grupos.js). Quem tem autorização de
   viagem no dia (a chave "viagens", que a leitura junta a esta lista)
   fica no grupo dela, logo antes: sem riscar, com "Viagem até DD/MM"
   (só com o filtro Incluir autorizações de viagem). Quem está
   afastado, também quem continua na guarnição, vem por último, riscado
   e com "Férias até DD/MM" (só com o filtro Incluir afastados), cada
   tipo no seu grupo, com a linha tracejada entre eles (a dica dela diz
   o tipo): a ordem da lista padrão e depois os nomes escritos no
   Outro, pelo nome. A folha da grade usa a mesma ordem (separar).
   Para quem administra o dia, o nome em vermelho ou em amarelo, ou com
   a entrada marcada (a linha leva a data dela, data-entra), abre a
   caixa dele (escalas-celula-editar.js): Adicionar neste dia, só as
   perguntas dele, e Adicionar à guarnição do dia, a lista dela já com
   ele (escalas-celula-servico-caixa.js e escalas-celula-guarnicao-caixa.js:
   vão para o rascunho e o Salvar do rodapé grava), o Cancelar a saída da
   guarnição de quem saiu à mão nos últimos 7 dias (a linha leva a data
   da saída, data-saida; o mesmo do menu da linha,
   escalas-painel-linha-menu.js › cancelarSaida, na hora, com o
   Desfazer), com a entrada marcada o Mudar e o Cancelar a entrada no
   lugar do Adicionar à guarnição (os do primeiro serviço,
   escalas-painel-mudar-entrada.js), o Adicionar afastamento e o
   Adicionar autorização de viagem (os do pelotão, já com ele,
   escalas-celula-editar-acoes.js › adicionarAfastamento) e Abrir o
   painel do dia.
   O que a célula recebeu de cada dia fica guardado: a parte Fora do
   serviço do menu do dia conta e lista os afastados e as autorizações de
   viagem por ele (doDia; escalas-celula-fora-lista.js), sem outra
   leitura, então com o rascunho, como a grade.
   Não cria HTML nem escreve estilo.
   A caixa Fora da escala da aba Funções do painel do dia (escalas-painel-militares.js) mostra a mesma lista (doDia), com o
   mesmo texto no lugar do horário (textoDaHora) e, no lápis, os mesmos itens (itens, fazer), sem o Abrir o painel do dia.
   RosterWork.escalasCelulaFora.{ preencher, separar, menu, doDia(unidadeId, iso), itens(cpf, saida, escolher),
   fazer(acao, botao, c), textoDaHora(p), saidaDe(p), temMenu(p) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var doDiaGuardado = {};   // o fim da célula de cada dia, pela unidade e pelo dia: o que a grade mostra

  function api() { return RW.escalasPainelEditar.sub; }
  function diaMes(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }

  /* os grupos no fim da célula (curto: o posto curto das células pequenas; D: a dica das linhas, escalas-celula-dica.js) */
  function preencher(celula, fora, curto, D) {
    if (!RW.escalasCelulaGrupos.naEscala(celula)) return;
    doDiaGuardado[celula.dataset.unidadeId + '|' + celula.dataset.iso] = fora || [];
    if (!(fora || []).length) return;
    separar(fora).forEach(function (g) { grupoDe(celula, g.grupo, g.lista, curto, D, g.tipo); });
  }

  /* a lista do fim da célula nos grupos, na ordem da tela e da folha (escalas-impressao-grade-celula.js): a autorização de
     viagem, o Fora da escala e os afastados, cada tipo no seu grupo (a ordem da lista padrão e depois os nomes escritos no
     Outro, pelo nome); dentro do grupo, a ordem do banco (a antiguidade). [{ grupo, tipo, lista }], tipo só nos afastados */
  function separar(fora) {
    var padroes = RW.mensagens.afastamentos.padroes.map(function (x) { return x.rotulo; });
    var viagens = [], resto = [], tipos = [], de = {};
    (fora || []).forEach(function (p) {
      if (p.origem === 'viagem') { viagens.push(p); return; }
      if (p.origem !== 'afastamento') { resto.push(p); return; }
      var tipo = p.afastamento || '';
      if (!de[tipo]) { de[tipo] = { grupo: 'afastamento', tipo: tipo, lista: [] }; tipos.push(de[tipo]); }
      de[tipo].lista.push(p);
    });
    function posicao(tipo) { var i = padroes.indexOf(tipo); return i < 0 ? padroes.length : i; }
    tipos.sort(function (a, b) { return posicao(a.tipo) - posicao(b.tipo) || a.tipo.localeCompare(b.tipo, 'pt-BR'); });
    return [{ grupo: 'viagem', lista: viagens }, { grupo: 'fora', lista: resto }].concat(tipos)
      .filter(function (g) { return g.lista.length; });
  }

  /* um grupo (a caixa com a linha tracejada) com as linhas dele, no fim da célula (tipo: o do afastamento, a dica da linha) */
  function grupoDe(celula, nome, lista, curto, D, tipo) {
    var grupo = RW.escalasCelulaGrupos.caixa(nome, tipo);
    if (!grupo) return;
    lista.forEach(function (p) {
      var linha = RW.escalasCelula.montarPessoa(p, curto, D);
      if (!linha) return;
      if (p.origem === 'fora') {
        linha.classList.add('linha-escalado--fora');
        if (p.vermelho) linha.classList.add('linha-escalado--fora-vermelho');
        if (p.aviso) linha.classList.add('linha-escalado--fora-aviso');
        var hora = linha.querySelector('.linha-escalado-hora'), texto = textoDaHora(p);
        if (texto) hora.textContent = texto;
        /* quem saiu à mão: a data da saída (o Cancelar a saída da caixa dele) */
        if (saidaDe(p)) linha.setAttribute('data-saida', saidaDe(p));
        /* quem tem a entrada marcada: a linha abre a caixa (o Mudar e o Cancelar a entrada) */
        if (p.entra_em) linha.setAttribute('data-entra', p.entra_em);
      }
      grupo.appendChild(linha);
    });
    celula.appendChild(grupo);
  }

  /* no lugar do horário: no amarelo, "Fora da escala"; a entrada marcada; sem ela, no vermelho, "Fora da escala"; nos
     outros, nada. Na linha da grade e na da caixa Fora da escala do painel (escalas-painel-militares.js) */
  function textoDaHora(p) {
    if (p.aviso) return RW.mensagens.escala.foraDaEscala;
    if (p.entra_em) return RW.mensagens.escala.entraEm(diaMes(p.entra_em));
    return p.vermelho ? RW.mensagens.escala.foraDaEscala : '';
  }
  /* a saída à mão (a data; o Cancelar a saída) e se o nome abre o menu (o vermelho, o amarelo e a entrada marcada) */
  function saidaDe(p) { return p.fora_motivo === 'saida' && p.fora_desde ? p.fora_desde : null; }
  function temMenu(p) { return !!(p.vermelho || p.aviso || p.entra_em); }

  /* os itens de quem está fora da escala (cpf; saida: a data da saída à mão), com a letra da guarnição do dia e só os que
     valem; escolher(acao, botao) faz o item. Na caixa 1 da célula (menu) e no lápis da caixa Fora da escala do painel */
  function itens(cpf, saida, escolher) {
    var el = RW.tpl('tpl-escala-celula-fora');
    if (!el) return null;
    var letra = (api().dados() || {}).guarnicao || null;
    el.querySelector('.escala-celula-letra').textContent = letra || '';
    el.querySelector('.escala-celula-sem-letra').classList.toggle('oculto', !!letra);
    /* o Cancelar a saída: só a saída à mão dos últimos 7 dias (antes, o banco não deixa; o caminho é o Adicionar) */
    el.querySelector('[data-acao="cancelar-saida"]').classList.toggle('oculto', !(saida && saida >= RW.escalasPainelCiclo.limite()));
    /* com a entrada marcada (a leitura do dia), o Mudar e o Cancelar a entrada no lugar do Adicionar à guarnição, que o
       banco recusa para quem já tem a entrada */
    var E = RW.escalasPainelMudarEntrada, entrada = !!E && !!E.marcada(cpf);
    el.querySelector('[data-acao="guarnicao"]').classList.toggle('oculto', entrada);
    el.querySelector('[data-acao="mudar-entrada"]').classList.toggle('oculto', !entrada);
    el.querySelector('[data-acao="cancelar-entrada"]').classList.toggle('oculto', !entrada);
    /* os dois Adicionar do afastamento, onde o pelotão também tem */
    el.querySelector('.escala-celula-fora-afastamento').classList.toggle('oculto', !RW.escalasCelulaAcoes.temAfastamento());
    [].forEach.call(el.querySelectorAll('[data-acao]'), function (b) {
      b.addEventListener('click', function () { escolher(b.getAttribute('data-acao'), b); });
    });
    return el;
  }

  /* a caixa 1 do nome em vermelho (c: a caixa aberta, escalas-celula-editar.js) */
  function menu(c) {
    return itens(c.a.cpf, c.a.saida, function (acao, b) { fazer(acao, b, c); });
  }

  /* um item: o mesmo de novo não faz nada; outro termina o de antes. O Adicionar neste dia abre só as perguntas dele
     (escalas-celula-servico-caixa.js), e o Adicionar à guarnição, a lista dela, já com ele (escalas-celula-guarnicao-caixa.js) */
  function fazer(acao, botao, c) {
    var a = c.a, A = RW.escalasCelulaAcoes;
    if (!a || !a.caixa || !api().livre()) return;
    if (a.botao === botao && a.acao) return;
    A.encerrar(c);
    if (acao === 'painel') { c.fecharTudo('guardar'); c.abrirPainel(null); }
    else if (acao === 'neste-dia') RW.escalasCelulaServicoCaixa.adicionar(botao, c, a.cpf);
    else if (acao === 'guarnicao') RW.escalasCelulaGuarnicaoCaixa.abrir(botao, c, a.cpf);
    else if (acao === 'mudar-entrada') A.mudarEntrada(botao, c, a.cpf);
    else if (acao === 'afastamento' || acao === 'viagem') A.adicionarAfastamento(botao, c, acao, a.cpf);
    else if (acao === 'cancelar-entrada') {
      RW.escalasPainelMudarEntrada.cancelar({ cpf: a.cpf });
      c.fecharTudo();
    } else if (acao === 'cancelar-saida') {
      RW.escalasPainelLinhaMenu.cancelarSaida({ tipo: 'saida', militar: { cpf: a.cpf }, saida: a.saida });
      c.fecharTudo();
    }
  }

  /* o fim da célula do dia (afastados, autorizações de viagem e o Fora da escala), como a grade mostra; null: o dia não
     está na grade */
  function doDia(unidadeId, iso) {
    var chave = unidadeId + '|' + iso;
    return Object.prototype.hasOwnProperty.call(doDiaGuardado, chave) ? doDiaGuardado[chave] : null;
  }

  RW.escalasCelulaFora = { preencher: preencher, separar: separar, menu: menu, doDia: doDia, itens: itens, fazer: fazer,
    textoDaHora: textoDaHora, saidaDe: saidaDe, temMenu: temMenu };
})();
