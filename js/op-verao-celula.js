/* ============================================================
   OP. VERÃO — a célula e o título do dia da grade
   Na página Op. Verão, a célula da Escala (escalas-celula.js) mostra
   só a Op. Verão do dia: cada leitura do mês (escalas-dados.js) traz
   a chave "op_verao" nos dias do período ({ companhia_id, turnos,
   postos, linhas }) e ela fica guardada aqui. Na célula, os
   guarda-vidas por posto (o título de cada posto, na ordem dos
   Ajustes, e por último o Sem posto, em amarelo, com quantos; em cada
   posto, os militares, depois os civis e por último os turnos extras,
   cada parte pelo horário), cada um na linha da grade, com o ícone
   da boia (o turno extra do guarda-vidas civil, também o da
   extrajornada, e o "Turno extra" na dica); o dia do período sem
   ninguém mostra a frase; fora do período, a célula fica vazia. No
   título do dia, no lugar do Oficial de Área, os Oficiais de Praia
   (um embaixo do outro, com o horário) ou o "Sem Oficial de Praia".
   Quem está afastado ou de serviço na escala no mesmo horário fica
   com o nome em vermelho e o porquê na dica; quem está em mais de um
   posto ao mesmo tempo (o administrador pode pôr; nada trava), com o
   nome em amarelo nos postos e os postos e as horas na dica (a mesma
   conta do painel do dia e da caixa: emVariosPostos). A dica do nome também diz
   a função de cada um (Coordenador de Setor, Condutor de Embarcação ou
   Guarda-vidas) e o alto da célula, antes dos postos, as funções
   especiais, como no painel do dia: o título do Coordenador de Setor
   e o do Condutor de Embarcação, cada um com quem está nele e o
   horário, e o horário sem condutor, em vermelho, no do Condutor (o
   nome abre o mesmo menu do nome no posto); a conta é do
   op-verao-funcoes.js (no dia com mudança
   ainda não salva, a prévia, e a célula se refaz quando ela chega).
   A mudança ainda não salva (op-verao-rascunho.js) aparece na hora,
   com a borda tracejada do dia. O Imprimir da página leva o mesmo
   dia para a folha (paraImpressao: as funções especiais, os postos e
   os Oficiais de Praia, montados pelo mesmo código da tela).
   Na Escala (o arquivo carrega com ela), a mesma leitura desenha o
   grupo da Operação Verão embaixo do Sobreaviso (grupo), só na
   unidade marcada no Ajustes › Op. Verão › Onde aparece (o "exibe"
   do banco): só os nomes, com a boia (a dica diz o lugar e a função),
   sem a ordem dos postos: os militares, os civis e os extras;
   para quem administra a companhia, o nome tem a borda do mouse e o
   clique abre o menu dele (op-verao-caixa.js › abrirNaEscala);
   a folha da grade leva o mesmo
   (naFolha). Com a mudança ainda não salva no quadro da Operação Verão
   do painel do dia (escalas-painel-op-verao.js), o grupo mostra o
   rascunho, com a borda tracejada do dia. O painel guarda aqui o dia
   que ele leu (guardarDia). Não cria HTML (clona os moldes do
   escalas.html) nem escreve estilo.
   RosterWork.opVeraoCelula.{ ativa, guardar, guardarDia, preencher, grupo, naFolha,
   preencherTitulo, paraImpressao, doDia, companhia, linhasDoDia, gravadas, rascunho, temRascunho,
   colunas, pode, limite, limpar, diasComRascunho, gravou, esperarLeitura, postosDoDia, daCompanhia, mostraRascunho }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var guardado = {};            // 'unidade|dia' -> o dia da Op. Verão, como o banco manda
  var recente = {};             // 'companhia|dia' -> o dia lido por último (da grade ou do painel do dia)
  var rascunhos = {};           // 'companhia|dia' -> as linhas do dia ainda não salvas
  var pendentes = {};           // 'companhia|dia' já gravados: o rascunho fica na tela até a leitura nova chegar
  var esperas = [];             // quem espera a próxima leitura do mês (o Salvar)
  var curtoDa = new WeakMap();  // a célula -> o posto curto das células pequenas (para refazer com o rascunho)
  var naTela = [];              // as unidades da grade (op-verao.js), para o título do dia
  var mostra = {};              // unidade -> a companhia da Operação Verão que ela mostra na última leitura

  function msg() { return RW.mensagens.opVerao; }
  function curta(t) { return RW.horario.curta(t); }
  function F() { return RW.opVeraoFuncoes; }

  /* a página aberta é a Op. Verão */
  function ativa() { return !!(RW.paginaAtual && RW.paginaAtual() === 'op-verao'); }

  /* o administrador da companhia mexe */
  function pode(cia) { return !!RW.sessao && RW.sessao.podeAdministrar('companhia', cia); }

  /* o dia mais antigo que se mexe (hoje − 7, como no banco) */
  function limite() {
    var h = new Date();
    return RW.data.paraIsoDeData(new Date(h.getFullYear(), h.getMonth(), h.getDate() - 7));
  }

  /* a leitura do mês, { unidade: { dia: { ..., op_verao } } }: o dia sem a chave está fora do período. Cada linha ganha a
     chave (o id do lançamento), que o rascunho usa para achá-la */
  function guardar(grade) {
    Object.keys(grade || {}).forEach(function (uid) {
      var dias = grade[uid] || {};
      delete mostra[uid];
      Object.keys(dias).forEach(function (iso) {
        var s = dias[iso] && dias[iso].op_verao;
        if (!s) { delete guardado[uid + '|' + iso]; return; }
        mostra[uid] = s.companhia_id;
        guardarDia(uid, iso, s);
      });
    });
    var e = esperas;
    esperas = [];
    e.forEach(function (fn) { fn(); });
  }

  /* um dia lido (o da leitura do mês ou o do painel do dia, ler_distribuicao_dia › op_verao): o gravado que já saiu do
     rodapé (gravou) dá lugar a ele */
  function guardarDia(uid, iso, s) {
    (s.linhas || []).forEach(function (l) { l.chave = l.id; });
    guardado[uid + '|' + iso] = s;
    var k = s.companhia_id + '|' + iso;
    recente[k] = s;
    if (pendentes[k]) { delete pendentes[k]; delete rascunhos[k]; }
  }

  function doDia(uid, iso) { return guardado[uid + '|' + iso] || null; }

  /* a companhia da Operação Verão que a unidade mostra no mês lido por último; null: nenhuma */
  function companhia(uid) { return mostra[uid] == null ? null : mostra[uid]; }

  /* o dia guardado da companhia: o lido por último (de qualquer unidade dela) */
  function daCompanhia(cia, iso) {
    if (recente[cia + '|' + iso]) return recente[cia + '|' + iso];
    var chave = Object.keys(guardado).filter(function (k) {
      return k.split('|')[1] === iso && String(guardado[k].companhia_id) === String(cia);
    })[0];
    return chave ? guardado[chave] : null;
  }

  /* as linhas gravadas e as de agora (com o rascunho) do dia da companhia */
  function gravadas(cia, iso) { var s = daCompanhia(cia, iso); return (s && s.linhas) || []; }
  function linhasDoDia(cia, iso) { return rascunhos[cia + '|' + iso] || gravadas(cia, iso); }
  function temRascunho(cia, iso) { var k = cia + '|' + iso; return !!rascunhos[k] && !pendentes[k]; }
  /* a tela mostra o rascunho do dia (também o já gravado, até a leitura nova chegar) */
  function mostraRascunho(cia, iso) { return !!rascunhos[cia + '|' + iso]; }

  /* os dias com mudança não salva: [{ cia, iso }] */
  function diasComRascunho() {
    return Object.keys(rascunhos).filter(function (k) { return !pendentes[k]; }).map(function (k) {
      var p = k.split('|');
      return { cia: p[0], iso: p[1] };
    });
  }

  /* o dia foi gravado: a mudança fica na tela até a leitura nova trazer o gravado (e sai do rodapé já) */
  function gravou(cia, iso) { if (rascunhos[cia + '|' + iso]) pendentes[cia + '|' + iso] = true; }

  /* a próxima leitura do mês chegou (o Salvar espera a grade nova) */
  function esperarLeitura() { return new Promise(function (r) { esperas.push(r); }); }

  /* as unidades da grade, uma por companhia (op-verao.js › colunas) */
  function colunas(lista) { naTela = lista || []; }

  /* ---------- a célula ---------- */

  /* o porquê do nome em vermelho */
  function dicaConflito(c) {
    if (!c) return '';
    if (c.tipo === 'afastado') return msg().conflito.afastado(c.nome || '', RW.data.isoParaBR(c.ate).slice(0, 5));
    return msg().conflito.servico(c.unidade || '', curta(c.inicio), curta(c.fim));
  }

  /* ---------- em mais de um posto ao mesmo tempo ---------- */

  function horaDe(t) { return String(t || '').slice(0, 5); }

  /* os pedaços do dia em que a pessoa da linha l (o militar pelo CPF, o civil pelo cadastro) está em dois ou mais postos ao
     mesmo tempo, entre as linhas, com os postos na ordem dos Ajustes do dia s: [{ inicio, fim, postos: [{ id, nome }] }].
     O administrador pode pôr: fica o amarelo, sem travar. A mesma conta na célula, no painel do dia
     (escalas-painel-op-verao.js) e no Mudar o horário e onde fica (op-verao-onde-fica.js) */
  function emVariosPostos(linhas, l, s) {
    if (!l || l.oficial) return [];
    var deles = (linhas || []).filter(function (x) {
      return !x.oficial && !!x.posto_id && (l.cpf ? x.cpf === l.cpf : !!l.civil_id && x.civil_id === l.civil_id);
    });
    var ordem = ((s && s.postos) || []).map(function (p) { return p.id; }), marcos = [], saida = [];
    function lugar(id) { var i = ordem.indexOf(id); return i < 0 ? ordem.length : i; }
    deles.forEach(function (x) {
      [horaDe(x.inicio), horaDe(x.fim)].forEach(function (t) { if (marcos.indexOf(t) < 0) marcos.push(t); });
    });
    marcos.sort();
    marcos.slice(0, -1).forEach(function (inicio, i) {
      var fim = marcos[i + 1], ps = [];
      deles.forEach(function (x) {
        if (horaDe(x.inicio) <= inicio && horaDe(x.fim) >= fim && !ps.some(function (p) { return p.id === x.posto_id; })) {
          ps.push({ id: x.posto_id, nome: x.posto_nome || '' });
        }
      });
      if (ps.length < 2) return;
      ps.sort(function (a, b) { return lugar(a.id) - lugar(b.id); });
      var ult = saida[saida.length - 1], ids = ps.map(function (p) { return p.id; }).join('|');
      if (ult && ult.fim === inicio && ult.postos.map(function (p) { return p.id; }).join('|') === ids) ult.fim = fim;
      else saida.push({ inicio: inicio, fim: fim, postos: ps });
    });
    return saida;
  }
  /* as frases de um ou mais pedaços (o amarelo da caixa e o da dica do nome) */
  function frasesVarios(pedacos) {
    return pedacos.map(function (v) {
      return msg().emVariosPostos(curta(v.inicio), curta(v.fim), v.postos.map(function (p) { return p.nome; }));
    });
  }
  /* a dica do amarelo da linha l: os pedaços dela, no posto dela, em mais de um posto ([] sem nenhum) */
  function variosDaLinha(linhas, l, s) {
    return frasesVarios(emVariosPostos(linhas, l, s).filter(function (v) {
      return v.postos.some(function (p) { return p.id === l.posto_id; }) && horaDe(l.inicio) <= v.inicio && horaDe(l.fim) >= v.fim;
    }));
  }

  /* a linha de um guarda-vidas: a mesma da grade, com a origem "op-verao" (o ícone da boia e a situação do filtro); a dica
     com os textos de antes (a função; na Escala, também o lugar), os postos ao mesmo tempo (varios: o nome em amarelo) e,
     no conflito, o porquê (o vermelho, que fica por cima do amarelo) */
  function linha(l, curto, antes, varios) {
    var el = RW.escalasCelula.montarPessoa({ cpf: l.cpf || null, grad: l.grad, nome: l.nome, nome_completo: l.nome_completo,
      origem: 'op-verao', periodos: [{ inicio: l.inicio, fim: l.fim }] }, curto, null);
    if (!el) return null;
    el.setAttribute('data-op-verao', l.chave);
    if (varios && varios.length) el.classList.add('linha-escalado--op-verao-varios');
    if (l.conflito) el.classList.add('linha-escalado--op-verao-conflito');
    /* o turno extra do guarda-vidas civil: o ícone da extrajornada ao lado da boia */
    var icones = l.extra ? el.querySelector('.linha-escalado-icones') : null, marca = icones ? RW.tpl('tpl-escala-mes-origem') : null;
    if (marca) {
      marca.querySelector('use').setAttribute('href', 'icones/todos.svg#icone-extrajornada');
      icones.appendChild(marca);
    }
    var dica = (l.extra ? [msg().extraDica] : []).concat(antes || [], varios || [], l.conflito ? [dicaConflito(l.conflito)] : []);
    if (dica.length) el.setAttribute('data-dica', dica.join('\n'));
    return el;
  }

  /* o título de um posto (sem: o Sem posto, em amarelo) e as linhas dele, com a função de cada um na dica (todas: as
     linhas do dia s, para quem está em mais de um posto ao mesmo tempo) */
  function bloco(celula, titulo, linhas, curto, sem, s, iso, todas) {
    var t = RW.escalasCelulaGrupos.tituloPosto(titulo, sem);
    if (!t) return;
    celula.appendChild(t);
    linhas.forEach(function (l) {
      var el = linha(l, curto, F().funcaoDe(s.companhia_id, iso, l), variosDaLinha(todas, l, s));
      if (el) celula.appendChild(el);
    });
  }

  /* os postos do dia s com quem está neles (as linhas de agora, com o rascunho): os postos dos Ajustes na ordem deles,
     depois um posto que saiu dos Ajustes e ainda tem gente no dia, e o Sem posto (o título com quantos); dentro do posto,
     na ordem dos guarda-vidas (os militares, os civis e os extras, escalas-painel-op-verao.js › ordem).
     [{ nome, sem, linhas }]; ninguém no dia: []. A célula da tela e a da folha (paraImpressao) */
  function postosDoDia(s, linhas) {
    var todas = linhas.filter(function (l) { return !l.oficial; });
    var postos = (s.postos || []).map(function (p) { return { id: p.id, nome: p.nome }; });
    todas.forEach(function (l) {
      if (l.posto_id && !postos.some(function (p) { return p.id === l.posto_id; })) postos.push({ id: l.posto_id, nome: l.posto_nome || '' });
    });
    var ordem = RW.escalasPainelOpVerao.ordem, saida = [];
    postos.forEach(function (p) {
      var deles = todas.filter(function (l) { return l.posto_id === p.id; });
      if (deles.length) saida.push({ nome: p.nome, sem: false, linhas: ordem(deles) });
    });
    var sem = todas.filter(function (l) { return !l.posto_id; });
    if (sem.length) saida.push({ nome: RW.mensagens.escala.semPosto(sem.length), sem: true, linhas: ordem(sem) });
    return saida;
  }

  /* um horário sem condutor de embarcação, no bloco do Condutor de Embarcação, na linha da grade, em vermelho, com o
     horário */
  function linhaSemCondutor(h) {
    var no = RW.tpl('tpl-op-verao-sem-condutor'), par = RW.tpl('tpl-escala-mes-hora-par');
    if (!no || !par) return null;
    par.querySelector('.linha-escalado-hora-ini').textContent = curta(h.inicio).slice(0, 3);
    par.querySelector('.linha-escalado-hora-fim').textContent = curta(h.fim).slice(0, 3);
    no.querySelector('.linha-escalado-hora').appendChild(par);
    return no;
  }

  /* as funções especiais do dia, como no painel do dia (escalas-painel-op-verao.js › especiais, a mesma conta): no
     alto da célula, antes dos postos, o título de cada uma (o horário sem condutor em vermelho; o condutor de outra
     graduação que a pedida nos Ajustes em amarelo ou vermelho, com o porquê na dica) e, embaixo, quem está nela com o
     horário do pedaço do dia na função, ou o "Sem condutor de embarcação". O nome leva a chave do lançamento, então o
     clique abre o mesmo menu do nome no posto (op-verao-caixa.js), e a marca da função (data-op-verao-funcao), que
     separa as duas linhas da mesma pessoa; sem o CPF na linha, ela fica fora do que a Escala faz pelo CPF. O "Sem
     condutor de embarcação" não tem chave: o clique é o do dia. A dica do nome no posto continua dizendo a função */
  function funcoesEspeciais(celula, curto, cia, iso, linhas) {
    var P = RW.escalasPainelOpVerao;
    if (!P) return;
    P.especiais(linhas, F().doDia(cia, iso)).forEach(function (f) {
      var t = RW.escalasCelulaGrupos.tituloPosto(f.nome, f.nivel === 'alerta');
      if (!t) return;
      if (f.nivel === 'erro') t.classList.add('escala-mes-posto--erro');
      if (f.dica) t.setAttribute('data-dica', f.dica);
      celula.appendChild(t);
      f.itens.forEach(function (x) {
        var el = x.sem ? linhaSemCondutor({ inicio: x.hi, fim: x.hf }) : RW.escalasCelula.montarPessoa({ cpf: x.l.cpf || null,
          grad: x.l.grad, nome: x.l.nome, nome_completo: x.l.nome_completo, origem: 'op-verao', periodos: [{ inicio: x.hi, fim: x.hf }] }, curto, null);
        if (!el) return;
        el.removeAttribute('data-cpf');
        if (!x.sem && x.l.chave) {
          el.setAttribute('data-op-verao', x.l.chave);
          el.setAttribute('data-op-verao-funcao', f.chave);
        }
        celula.appendChild(el);
      });
    });
  }

  /* o miolo da célula (curto: o posto curto das células pequenas): as funções especiais e os postos do dia ou, sem
     ninguém, a frase. A marca de
     quem só vê (o clique não abre nada) e a da Escala de quem edita o dia (de hoje − 7 em diante: a borda do mouse fica
     só no nome, escalas-mes.css) */
  function preencher(celula, curto) {
    celula.textContent = '';
    curtoDa.set(celula, !!curto);
    var iso = celula.dataset.iso, s = doDia(celula.dataset.unidadeId, iso), mexe = !!s && pode(s.companhia_id);
    celula.classList.toggle('op-verao-celula--leitura', !mexe);
    celula.classList.toggle('escala-mes-celula--edita', mexe && iso >= limite());
    celula.classList.toggle('escala-celula--nao-salvo', !!s && temRascunho(s.companhia_id, iso));
    if (!s) return;
    var linhas = linhasDoDia(s.companhia_id, iso), postos = postosDoDia(s, linhas);
    if (!postos.length) {
      var vazio = RW.tpl('tpl-op-verao-vazio');
      if (vazio) celula.appendChild(vazio);
      return;
    }
    funcoesEspeciais(celula, curto, s.companhia_id, iso, linhas);
    postos.forEach(function (p) { bloco(celula, p.nome, p.linhas, curto, p.sem, s, iso, linhas); });
  }

  /* ---------- o título do dia ---------- */

  /* os Oficiais de Praia do dia da companhia (as linhas de agora, com o rascunho); a tela e a folha */
  function oficiaisDoDia(cia, iso) { return linhasDoDia(cia, iso).filter(function (l) { return l.oficial; }); }

  /* um Oficial de Praia (l; null: o "Sem Oficial de Praia") no título: de que companhia, dia e linha ele é, e a mão para
     quem mexe (de hoje − 7 em diante, como o Oficial de Área da Escala) */
  function oficial(cia, iso, l) {
    var no = RW.tpl(l ? 'tpl-op-verao-oficial' : 'tpl-op-verao-sem-oficial');
    if (!no) return null;
    if (l) {
      no.querySelector('.escala-oficial-grad').textContent = l.grad || '';
      no.querySelector('.escala-oficial-nome').textContent = l.nome || '';
      no.querySelector('.op-verao-oficial-hora').textContent = msg().horas(curta(l.inicio), curta(l.fim));
      no.setAttribute('data-op-verao', l.chave);
      if (l.conflito) {
        no.classList.add('op-verao-oficial--conflito');
        no.setAttribute('data-dica', dicaConflito(l.conflito));
      }
    }
    no.setAttribute('data-companhia', cia);
    no.setAttribute('data-iso', iso);
    no.classList.toggle('escala-oficial--edita', pode(cia) && iso >= limite());
    no.classList.toggle('escala-oficial--nao-salvo', temRascunho(cia, iso));
    return no;
  }

  /* no lugar do Oficial de Área (escalas-celula.js › preencherOficial): os Oficiais de Praia de cada companhia da grade no
     dia do período, ou o "Sem Oficial de Praia". Devolve se o lugar ficou à vista */
  function preencherTitulo(lugar, iso) {
    if (!lugar) return false;
    lugar.textContent = '';
    lugar.setAttribute('data-op-verao-iso', iso);
    var feitas = {};
    naTela.forEach(function (c) {
      var s = doDia(c.id, iso);
      if (!s || feitas[s.companhia_id]) return;
      feitas[s.companhia_id] = true;
      var ofs = oficiaisDoDia(s.companhia_id, iso);
      (ofs.length ? ofs : [null]).forEach(function (l) {
        var no = oficial(s.companhia_id, iso, l);
        if (no) lugar.appendChild(no);
      });
    });
    var tem = !!lugar.firstChild;
    lugar.classList.toggle('oculto', !tem);
    return tem;
  }

  /* ---------- a Escala: o grupo da Operação Verão ---------- */

  /* quem aparece no dia da Escala: os Oficiais de Praia e, sem o título do posto, os guarda-vidas na ordem deles, sem os
     postos (os militares, os civis e os extras, escalas-painel-op-verao.js › ordem), cada um com o lugar dele (o posto ou
     o Oficial de Praia) e a função, com a mudança ainda não salva. Só na unidade marcada no Ajustes › Op. Verão › Onde
     aparece (o "exibe" do banco); fora dela ou do período, []. [{ l (a linha), lugar, funcao: [textos] }] */
  function naEscala(uid, iso) {
    var s = doDia(uid, iso);
    if (!s || !s.exibe) return [];
    var linhas = linhasDoDia(s.companhia_id, iso);
    var saida = linhas.filter(function (l) { return l.oficial; }).map(function (l) { return { l: l, lugar: msg().oficialDica, funcao: [] }; });
    var de = [], lugar = [];
    postosDoDia(s, linhas).forEach(function (p) {
      p.linhas.forEach(function (l) { de.push(l); lugar.push(p.nome); });
    });
    RW.escalasPainelOpVerao.ordem(de).forEach(function (l) {
      saida.push({ l: l, lugar: lugar[de.indexOf(l)], funcao: F().funcaoDe(s.companhia_id, iso, l) });
    });
    return saida;
  }

  /* o grupo da Operação Verão na célula da Escala (escalas-celula.js, depois do Sobreaviso e antes do Fora da escala): só os
     nomes, com a boia e o horário, na caixa do grupo (a linha tracejada, escalas-celula-grupos.js); a dica diz o lugar e a
     função de cada um e, no conflito, o porquê. A situação "op-verao" fica escondida até o Incluir operação verão
     (escalas-filtros.js). Fora da Escala e nas páginas filtradas (Sobreaviso, Estágios e a própria Op. Verão), nada */
  function grupo(celula, curto) {
    if (ativa() || !RW.escalasCelulaGrupos.naEscala(celula) || (RW.paginaFiltrada && RW.paginaFiltrada())) return;
    curtoDa.set(celula, !!curto);
    var lista = naEscala(celula.dataset.unidadeId, celula.dataset.iso);
    if (!lista.length) return;
    var caixa = RW.escalasCelulaGrupos.caixa('op-verao');
    if (!caixa) return;
    /* a marca de quem mexe no nome (op-verao-caixa.js › podeNaEscala): a borda do mouse fica nele (escalas-mes.css) */
    var mexe = !!RW.opVeraoCaixa && RW.opVeraoCaixa.podeNaEscala(celula);
    var s = doDia(celula.dataset.unidadeId, celula.dataset.iso), todas = linhasDoDia(s.companhia_id, celula.dataset.iso);
    lista.forEach(function (x) {
      var el = linha(x.l, curto, [x.lugar].concat(x.funcao), variosDaLinha(todas, x.l, s));
      if (!el) return;
      el.classList.toggle('linha-escalado--op-verao-edita', mexe);
      caixa.appendChild(el);
    });
    /* sempre antes do Fora da escala e dos afastados, também quando o rascunho refaz o grupo */
    celula.insertBefore(caixa, celula.querySelector(':scope > .escala-grupo[data-grupo="fora"], :scope > .escala-grupo[data-grupo="afastamento"]'));
  }

  /* ---------- a folha (o Imprimir das grades, escalas-impressao-grade.js) ---------- */

  function textoDoMolde(id) { var el = RW.tpl(id); return el ? el.textContent.trim() : ''; }

  /* as linhas do dia s na folha: as de agora (o rascunho que a tela mostra) ou as da leitura da folha */
  function linhasNaFolha(s, iso) { return temRascunho(s.companhia_id, iso) ? rascunhos[s.companhia_id + '|' + iso] : (s.linhas || []); }

  /* os postos na célula da folha (escalas-impressao-grade-celula.js): o título de cada um e quem está nele, no grupo dele
     (a linha tracejada entre dois postos, como na tela); o nome em vermelho de quem tem conflito */
  function pessoasNaFolha(postos) {
    var saida = [];
    postos.forEach(function (p, i) {
      var grupo = 'posto-' + i;
      saida.push({ grupo: grupo, titulo: p.nome, sem: p.sem });
      p.linhas.forEach(function (l) { saida.push(pessoaNaFolha(l, grupo)); });
    });
    return saida;
  }

  /* um guarda-vidas na linha da folha, no grupo dele; o nome em vermelho de quem tem conflito */
  function pessoaNaFolha(l, grupo) {
    return { grupo: grupo, cpf: l.cpf || null, grad: l.grad, nome: l.nome, origem: 'op-verao',
      periodos: [{ inicio: l.inicio, fim: l.fim }], vermelho: !!l.conflito };
  }

  /* o grupo da Operação Verão na folha da grade da Escala (escalas-impressao-grade-celula.js): os mesmos nomes da tela
     (naEscala), no grupo "op-verao"; os Filtros da tela dizem se ele vai */
  function naFolha(uid, iso) {
    return naEscala(uid, iso).map(function (x) { return pessoaNaFolha(x.l, 'op-verao'); });
  }

  /* um Oficial de Praia no título do dia da folha, em linha pronta: o posto e o nome (em vermelho no conflito) e o horário,
     que nunca se parte (os espaços dele não quebram a linha) */
  function oficialNaFolha(l) {
    return { pessoa: { grad: l.grad, nome: l.nome }, hora: msg().horas(curta(l.inicio), curta(l.fim)).replace(/ /g, ' '),
      vermelho: !!l.conflito };
  }

  /* as funções especiais na célula da folha, como na tela (funcoesEspeciais): o título de cada uma (vermelho ou amarelo,
     como na tela) e quem está nela com o horário do pedaço do dia na função, ou, em vermelho, o horário sem condutor de
     embarcação, cada função no grupo dela (a linha tracejada entre ela e o que vem depois). As funções do dia s: as da
     tela no dia com mudança não salva (a prévia); senão, as da leitura da folha */
  function funcoesNaFolha(s, iso, linhas, semCondutorTexto) {
    var P = RW.escalasPainelOpVerao, saida = [];
    if (!P) return saida;
    var d = temRascunho(s.companhia_id, iso) ? F().doDia(s.companhia_id, iso) : P.lidas(s);
    P.especiais(linhas, d).forEach(function (f, i) {
      var grupo = 'funcao-' + i;
      saida.push({ grupo: grupo, titulo: f.nome, sem: f.nivel === 'alerta', erro: f.nivel === 'erro' });
      f.itens.forEach(function (x) {
        saida.push(x.sem ? { grupo: grupo, frase: msg().funcaoNoHorario(semCondutorTexto, curta(x.hi), curta(x.hf)), erro: true }
          : pessoaNaFolha(Object.assign({}, x.l, { inicio: x.hi, fim: x.hf, conflito: null }), grupo));
      });
    });
    return saida;
  }

  /* a leitura da folha, no formato da leitura da escala (RosterWork.escalasDados.carregar): lê o mês das unidades marcadas
     (a mesma RPC da tela, sem mexer no que a tela guardou) e devolve, por unidade e dia do período, o que a célula da tela
     mostra (as funções especiais, com o horário sem condutor de embarcação em vermelho, e os postos, ou a frase do dia sem
     ninguém, com o rascunho) e, no título do dia, os Oficiais de Praia de cada companhia (ou o "Sem Oficial de Praia"), na
     largura toda depois do número, como na tela. Já vem filtrada: a página não tem os Filtros */
  function paraImpressao(ids, inicio, fim) {
    return RW.rpc('ler_escala_mes', { p_unidade_ids: ids.map(Number), p_inicio: inicio, p_fim: fim }).then(function (grade) {
      if (!grade) throw new Error('falha');
      var r = { militares: {}, fora: {}, cobertura: {}, erro: {}, oficial: {}, oficialLargo: true, jaFiltrada: true };
      var semNinguem = textoDoMolde('tpl-op-verao-vazio'), semOficial = textoDoMolde('tpl-op-verao-sem-oficial');
      var semCondutorTexto = textoDoMolde('tpl-op-verao-sem-condutor');
      var feitas = {};   // 'dia|companhia' já no título
      ids.forEach(function (uid) {
        var dias = grade[uid] || {};
        r.militares[uid] = {};
        Object.keys(dias).forEach(function (iso) {
          var s = dias[iso] && dias[iso].op_verao;
          if (!s) return;
          var linhas = linhasNaFolha(s, iso), postos = postosDoDia(s, linhas);
          r.militares[uid][iso] = postos.length ? funcoesNaFolha(s, iso, linhas, semCondutorTexto).concat(pessoasNaFolha(postos)) : [{ frase: semNinguem }];
          if (feitas[iso + '|' + s.companhia_id]) return;
          feitas[iso + '|' + s.companhia_id] = true;
          var ofs = linhasNaFolha(s, iso).filter(function (l) { return l.oficial; });
          r.oficial[iso] = (r.oficial[iso] || []).concat(ofs.length ? ofs.map(oficialNaFolha) : [{ pessoa: null, hora: '', sem: semOficial }]);
        });
      });
      return r;
    });
  }

  /* ---------- o rascunho ---------- */

  /* o rascunho do dia da companhia mudou (linhas: as de agora; null: volta o gravado): na página Op. Verão, refaz as
     células e o título do dia; na Escala, o grupo da Operação Verão das células do dia, com a borda tracejada do dia
     mudado (escalas-painel-salvar.js › marcado) */
  function rascunho(cia, iso, linhas) {
    delete pendentes[cia + '|' + iso];
    if (linhas) rascunhos[cia + '|' + iso] = linhas;
    else delete rascunhos[cia + '|' + iso];
    refazerDia(cia, iso);
  }

  /* as células e o título do dia da companhia, de novo (o rascunho mudou ou a prévia das funções chegou) */
  function refazerDia(cia, iso) {
    var naPagina = ativa(), S = RW.escalasPainelSalvar;
    Array.prototype.forEach.call(document.querySelectorAll('.conteudo .escala-mes-celula[data-iso="' + iso + '"]'), function (cel) {
      var s = doDia(cel.dataset.unidadeId, iso);
      if (!s || String(s.companhia_id) !== String(cia)) return;
      if (naPagina) { preencher(cel, curtoDa.get(cel)); return; }
      if (!curtoDa.has(cel)) return;   // a célula que o grupo não desenhou (fora da Escala)
      var velho = cel.querySelector(':scope > .escala-grupo[data-grupo="op-verao"]');
      if (velho) velho.remove();
      grupo(cel, curtoDa.get(cel));
      cel.classList.toggle('escala-celula--nao-salvo', !!(S && S.marcado(cel.dataset.unidadeId, iso)));
    });
    if (!naPagina) return;
    Array.prototype.forEach.call(document.querySelectorAll('.conteudo [data-op-verao-iso="' + iso + '"]'), function (lugar) {
      preencherTitulo(lugar, iso);
    });
  }

  /* a prévia das funções do dia chegou (op-verao-funcoes.js): a dica dos nomes e o sem condutor */
  window.addEventListener('rosterwork_op_verao_funcoes', function (e) { refazerDia(e.detail.cia, e.detail.iso); });

  /* a página abre limpa (o que não foi salvo ficou para trás) */
  function limpar() { rascunhos = {}; pendentes = {}; }

  RW.opVeraoCelula = { ativa: ativa, guardar: guardar, preencher: preencher, preencherTitulo: preencherTitulo, paraImpressao: paraImpressao, doDia: doDia,
    grupo: grupo, naFolha: naFolha,
    companhia: companhia, linhasDoDia: linhasDoDia, gravadas: gravadas, rascunho: rascunho, temRascunho: temRascunho, colunas: colunas, pode: pode,
    limite: limite, limpar: limpar, diasComRascunho: diasComRascunho, gravou: gravou, esperarLeitura: esperarLeitura,
    guardarDia: guardarDia, postosDoDia: postosDoDia, daCompanhia: daCompanhia, mostraRascunho: mostraRascunho,
    emVariosPostos: emVariosPostos, frasesVarios: frasesVarios, variosDaLinha: variosDaLinha };
})();
