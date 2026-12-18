/* ============================================================
   ESCALAS — a dica do militar na grade (Mês, Semana, Colunas e
   Calendário): por que aquela linha está na escala, uma frase por
   linha da dica (a guarnição, a troca com quem, a Parte e o RW, a
   folga e o motivo dela, o pontual, a extrajornada, o remanejado, a
   mudança de dia, a saída da guarnição, a extra junto com a escala
   comum ou com o posto da Op. Verão, o afastamento, a autorização
   de viagem com os destinos e, no Fora da escala, o motivo de estar
   fora e a entrada marcada) e, embaixo, a regra do militar no dia, a
   do escudo da linha.
   A grade (ler_escala_mes) traz a origem de cada linha; o resto vem
   da leitura escala_motivos (a letra da guarnição, as trocas, o
   motivo da folga e a unidade do remanejado), feita depois que as
   células aparecem, uma só para as células desenhadas juntas (a
   grade inteira ou a célula refeita depois do Salvar), sem atrasar
   a grade. Até ela chegar (ou se falhar), a dica mostra o que a
   grade já sabe. No dia que uma mudança pendente toca, o porquê vem
   do ensaio com o rascunho, como a célula (escalas-dados.js ›
   motivos). Só com a Escala na tela (a Extrajornada usa a
   mesma célula e fica como está).
   Os erros do militar no dia (os da célula, a mesma leitura da dica
   do gráfico: escalas-celula-erros.js, que chega depois da grade e
   vem da cópia guardada) pintam a graduação, o nome e o horário da
   linha na cor do pior deles (vermelho ou amarelo) e entram no fim
   da dica, com os textos do painel do dia.
   O ícone de origem da linha do painel do dia usa o mesmo porquê
   (icone), pela mesma leitura dos motivos, e o alto do menu da linha,
   uma frase só, sem os detalhes (alto, escalas-celula-alto.js), também
   no menu do nome das listas do dia, que não é de uma linha (noMenu).
   Não cria HTML nem escreve estilo: só o data-dica (geral-dica) e as
   classes da cor (linha-escalado--erro e --alerta).
   RosterWork.escalasCelulaDica.{ ligada, marcar, celula, erros, icone,
   alto, noMenu, motivoFora } (motivoFora também no Fora da escala da aba
   Guarnições, com as frases dela).
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var pessoas = new WeakMap();   // a linha da grade -> o militar dela (da leitura da grade)
  var motivos = {};              // 'AAAA-MM-DD' -> { guarnicao: { unidade: 'A' }, militares: { cpf: {...} } }
  var esperando = null;          // as células desenhadas que esperam a leitura: { unidades: {}, dias: {} }
  var icones = new WeakMap();    // o ícone de origem no painel do dia -> { p, iso, uid }
  var lidos = {};                // 'unidade|AAAA-MM-DD' -> os motivos dele já lidos
  var daLista = null;            // o menu aberto pelo nome de uma lista do dia: { menu, nome, p, iso, uid }

  function msg() { return RW.mensagens.escala; }
  function diaMes(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }

  /* a Escala está na tela (a Extrajornada desenha a mesma célula, sem esta dica) */
  function ligada() { return !!document.querySelector('.conteudo #escala-modos'); }

  /* por que ele está fora da escala (o motivo que o banco manda, _escala_ausentes): a saída à mão (pelo último serviço,
     a data que a pergunta do Mudar a saída usa; sem ele, o dia da saída), a volta de um afastamento, a transferência para
     cá ou ainda sem guarnição; ainda sem guarnição e voltando de um afastamento há até 5 dias (um dos avisos amarelos;
     o outro é a saída à mão há até 5 dias), de onde ele voltou. d = as frases (as da dica ou, no Fora da escala da aba
     Guarnições, as dela, sem o "Fora da escala:" na frente) */
  function motivoFora(p, d) {
    var desde = diaMes(p.fora_desde);
    if (p.fora_motivo === 'saida') return p.fora_ultimo ? d.foraUltimo(diaMes(p.fora_ultimo)) : d.foraSaiu(desde);
    if (p.fora_motivo === 'afastamento') return d.foraVoltou(desde, p.fora_ferias);
    if (p.fora_motivo === 'transferencia') return d.foraChegou(p.fora_de, desde);
    return p.aviso && p.voltou_em ? d.foraVoltou(diaMes(p.voltou_em), p.voltou_ferias) : d.fora;
  }

  /* o horário da linha do remanejado quando ele não é o dia todo ("das 08h às 20h"; vazio no dia todo) */
  function parte(p) {
    var hi = p.horaInicio || '08:00', hf = p.horaFim || hi, H = RW.horario;
    return hi === hf ? '' : msg().dasAs(H.curta(hi), H.curta(hf));
  }

  /* o texto da dica: o porquê da linha (pela origem dela) e, embaixo, o remanejado e o serviço e a extra juntos */
  function texto(p, dia, unidadeId) {
    var t = msg(), d = t.dica, m = (dia && dia.militares && dia.militares[p.cpf]) || {};
    var letra = (dia && dia.guarnicao && dia.guarnicao[unidadeId]) || '';
    var frases = [];
    switch (p.origem) {
      case 'sistema': frases.push(d.guarnicao(letra)); break;
      case 'base': frases.push(d.entrada(letra)); break;
      case 'saida': frases.push(d.ultimo(letra)); break;
      case 'troca':
      case 'troca_saida':
        if ((m.trocas || []).length) m.trocas.forEach(function (x) { frases.push(d.troca(x.com, x.parte, x.rw)); });
        else frases.push(d.troca());
        break;
      case 'folga': frases.push(d.folga(m.folga)); break;
      case 'pontual': frases.push(p.estagio ? d.estagio : d.pontual); break;
      case 'extra': frases.push(d.extra); break;
      case 'remanejado_saida': frases.push(parte(p) ? d.foiParte(m.para, parte(p)) : d.foi(m.para)); break;
      case 'mudanca': if (p.mudanca_de) frases.push(t.mudouDeDiaDe(p.mudanca_de)); break;
      case 'mudanca_saida': if (p.mudanca_para) frases.push(t.mudouDeDiaPara(p.mudanca_para)); break;
      case 'saida_guarnicao': frases.push(t.saiuDaGuarnicao(diaMes(p.saida))); break;
      /* o sobreaviso da companhia; no dia em que ele não está livre, o porquê; no fixado, quem o pôs */
      case 'sobreaviso': frases.push(RW.escalasCelulaSobreaviso.dica(p)); break;
      /* o nome do afastamento até a data e, embaixo, o que ele deixa nesses dias (as marcas que o banco manda) */
      case 'afastamento':
        frases.push(RW.mensagens.geral.afastadoAte(p.afastamento || '', RW.data.isoParaBR(p.ate).slice(0, 5)));
        if (p.marcas) frases.push(RW.mensagens.afastamentos.marcas(Object.assign({ escala: true }, p.marcas)));
        break;
      /* a autorização de viagem: até quando, os destinos e que só sai do sobreaviso */
      case 'viagem':
        frases.push(t.dicaViagem(RW.data.isoParaBR(p.ate).slice(0, 5), p.destinos));
        break;
      /* o operacional da unidade sem guarnição (o grupo Fora da escala): o motivo e, embaixo, a entrada marcada */
      case 'fora':
        frases.push(motivoFora(p, d));
        if (p.entra_em) frases.push(d.entraNa(p.entra_letra, diaMes(p.entra_em)));
        break;
    }
    /* o remanejado: na unidade para onde foi (o grupo Remanejados da grade), de onde veio (só uma parte, o horário dela);
       na dele, quem fica nas duas, onde mais ele está */
    if (p.remanejado) {
      frases.push(p.grupo && p.grupo !== 'remanejado' ? d.tambem(m.para) : parte(p) ? d.veioParte(m.de, parte(p)) : d.veio(m.de));
    }
    RW.escalasCelula.doisLugares(p).forEach(function (f) { frases.push(f); });
    return frases.join('\n');
  }

  /* de onde ele veio, numa frase só: o porquê da dica sem os detalhes (a Parte e o RW da troca, o motivo da folga, os
     destinos da viagem); o remanejado, na unidade para onde foi, de onde veio */
  function origem(p, dia, unidadeId) {
    var t = msg(), d = t.dica, m = (dia && dia.militares && dia.militares[p.cpf]) || {};
    if (p.remanejado && (!p.grupo || p.grupo === 'remanejado')) return parte(p) ? d.veioParte(m.de, parte(p)) : d.veio(m.de);
    if (p.origem === 'troca' || p.origem === 'troca_saida') {
      var com = (m.trocas || []).map(function (x) { return x.com; }).filter(Boolean);
      return p.origem === 'troca' ? d.trocaCom(com) : d.saiuPorTroca(com);
    }
    if (p.origem === 'folga') return d.folga();
    if (p.origem === 'pontual' && p.estagio) return t.grupoCelula.estagio;
    return texto(p, dia, unidadeId).split('\n')[0];
  }

  /* o alto do menu da linha da grade (escalas-celula-alto.js): o posto e o nome por extenso e de onde ele veio; null: não
     é uma linha lida da grade */
  function alto(linha) {
    var p = linha ? pessoas.get(linha) : null, cel = p ? linha.closest('.escala-mes-celula') : null;
    if (!cel) return null;
    return { nome: ((p.grad || '') + ' ' + (p.nome || '')).trim(), origem: origem(p, motivos[cel.dataset.iso], cel.dataset.unidadeId) };
  }

  /* a linha de serviço (a cor dos erros não vai no Fora da escala, no afastado fora da guarnição, na viagem nem no
     sobreaviso) */
  function deServico(p) {
    return ['fora', 'viagem', 'sobreaviso'].indexOf(p.origem) < 0 && !(p.origem === 'afastamento' && !p.fica_na_guarnicao);
  }

  /* se o trecho (minutos desde as 08h) cruza as horas da linha; a linha sem horário é o dia todo */
  function cruzaLinha(faixa, p) {
    var fs = (p.periodos || []).filter(function (x) { return x && x.inicio; })
      .map(function (x) { return RW.horario.faixa({ hi: x.inicio, hf: x.fim || '08:00' }); });
    if (!fs.length) fs = [[0, 1440]];
    return fs.some(function (f) { return !!RW.horario.cruza(faixa, f); });
  }

  /* os erros do militar que tocam a linha (os da célula, escalas-celula-erros.js; [] enquanto não chegam): os que cruzam
     as horas dela; o que não cruza nenhuma linha dele na célula (a função fora do horário de serviço) vale para todas */
  function errosDaLinha(p, cel) {
    var lista = RW.escalasCelulaErros && RW.horario ? RW.escalasCelulaErros.daCelula(cel) : null;
    if (!lista || !p.cpf || !deServico(p)) return [];
    var dele = lista.filter(function (e) { return e.cpf === p.cpf; });
    if (!dele.length) return [];
    var linhas = [].map.call(cel.querySelectorAll('.linha-escalado[data-cpf="' + p.cpf + '"]'), function (l) { return pessoas.get(l); })
      .filter(function (q) { return q && deServico(q); });
    return dele.filter(function (e) {
      var f = RW.horario.faixa(e);
      return cruzaLinha(f, p) || !linhas.some(function (q) { return cruzaLinha(f, q); });
    });
  }

  /* a dica de uma linha, com o que se sabe agora; com os erros dele, a cor do pior (o vermelho de quem está de extra e na
     escala comum ou na Op. Verão ao mesmo tempo, que a grade já marca, vale como o pior) e os textos deles no fim */
  function escrever(linha) {
    var p = pessoas.get(linha), cel = linha.closest('.escala-mes-celula');
    if (!p || !cel) return;
    var erros = errosDaLinha(p, cel);
    var vermelho = erros.some(function (e) { return e.nivel === 1; });
    var extra = RW.escalasCelula.doisLugares(p).length > 0;
    linha.classList.toggle('linha-escalado--erro', vermelho);
    linha.classList.toggle('linha-escalado--alerta', !vermelho && !extra && erros.length > 0);
    var frases = [texto(p, motivos[cel.dataset.iso], cel.dataset.unidadeId)];
    /* a regra dele no dia, a do escudo da linha (escalas-celula.js) */
    var regras = RW.escalasCelula.regrasDaLinha(p, cel.dataset.iso);
    if (regras) frases.push(RW.mensagens.escala.regra.texto(regras));
    if (erros.length) RW.escalasCelulaErros.textos(erros).forEach(function (e) { frases.push(e.texto); });
    var t = frases.filter(Boolean).join('\n');
    if (t) linha.setAttribute('data-dica', t);
    else linha.removeAttribute('data-dica');
  }

  /* a linha nova (escalas-celula.js › montarPessoa) guarda o militar dela */
  function marcar(linha, p) { pessoas.set(linha, p); }

  /* a leitura dos motivos das células desenhadas juntas: o período do primeiro ao último dia delas, nas unidades delas.
     O dia que chega se junta ao que já se sabia (as unidades de outra leitura ficam) e as dicas desses dias são refeitas */
  function ler() {
    var e = esperando;
    esperando = null;
    var dias = Object.keys(e.dias).sort(), ids = Object.keys(e.unidades);
    if (!dias.length || !ids.length || !RW.escalasDados.motivos) return;
    RW.escalasDados.motivos(ids, dias[0], dias[dias.length - 1]).then(function (r) {
      if (!r) return;   // a leitura falhou: a dica fica com o que a grade sabe
      dias.forEach(function (iso) {
        var antes = motivos[iso] || {}, novo = r[iso] || {};
        motivos[iso] = {
          guarnicao: Object.assign({}, antes.guarnicao, novo.guarnicao),
          militares: Object.assign({}, antes.militares, novo.militares)
        };
        ids.forEach(function (uid) { lidos[uid + '|' + iso] = true; });
      });
      [].forEach.call(document.querySelectorAll('.escala-mes-celula .linha-escalado'), function (linha) {
        var cel = linha.closest('.escala-mes-celula');
        if (cel && e.dias[cel.dataset.iso] && e.unidades[cel.dataset.unidadeId]) escrever(linha);
      });
      [].forEach.call(document.querySelectorAll('#painel [data-dica-origem]'), function (el) {
        var n = icones.get(el);
        if (n && e.dias[n.iso] && e.unidades[n.uid]) escreverIcone(el);
      });
      if (RW.escalasCelulaEditar) RW.escalasCelulaEditar.acertarAlto();   // o alto do menu aberto
      if (daLista && e.dias[daLista.iso] && e.unidades[daLista.uid]) escreverDaLista();
    });
  }

  /* os motivos do dia e da unidade, para a leitura da vez (as células e os ícones do painel pedidos juntos, uma leitura) */
  function pedir(uid, iso) {
    if (!esperando) { esperando = { unidades: {}, dias: {} }; setTimeout(ler, 0); }
    esperando.unidades[uid] = true;
    esperando.dias[iso] = true;
  }

  /* a célula desenhada (escalas-celula.js › preencherCelula): as dicas já com o que se sabe e, depois que as células da vez
     aparecem, a leitura dos motivos delas */
  function celula(cel) {
    [].forEach.call(cel.querySelectorAll('.linha-escalado'), escrever);
    var iso = cel.dataset.iso, uid = cel.dataset.unidadeId;
    if (!iso || !uid) return;
    pedir(uid, iso);
  }

  /* ---------- o ícone de origem no painel do dia ----------
     a dica do ícone antes da graduação na linha do painel (escalas-painel-editar.js › dicasDaLinha): o mesmo porquê da
     grade (o nome tem a dica do que o clique faz). Com os motivos do dia e da unidade ainda não lidos (o painel aberto
     num dia que a grade não desenhou), a mesma leitura da grade, e a dica refeita quando ela chega */
  function escreverIcone(el) {
    var n = icones.get(el);
    if (!n) return;
    var t = texto(n.p, motivos[n.iso], n.uid);
    if (t) el.setAttribute('data-dica', t);
    else el.removeAttribute('data-dica');
  }
  function icone(el, p, iso, uid) {
    if (!el || !p) return;
    uid = String(uid);
    icones.set(el, { p: p, iso: iso, uid: uid });
    el.setAttribute('data-dica-origem', '');
    escreverIcone(el);
    /* o dia que uma mudança pendente toca é lido de novo a cada vez (o porquê vem do ensaio com o rascunho) */
    var S = RW.escalasPainelSalvar;
    if (iso && uid && (!lidos[uid + '|' + iso] || (S && S.tocaODia && S.tocaODia(iso)))) pedir(uid, iso);
  }

  /* ---------- o menu do nome das listas do dia ----------
     o alto dele (escalas-celula-lista-menu.js): o nome e de onde ele veio, a mesma frase do menu da linha da grade; p = a
     origem dele no dia, como a da linha. Com os motivos do dia ainda não lidos, a mesma leitura, e a frase refeita quando
     ela chega */
  function escreverDaLista() {
    var n = daLista;
    RW.escalasCelulaAlto.escrever(n.menu, n.nome, origem(n.p, motivos[n.iso], n.uid));
  }
  function noMenu(menu, nome, p, iso, uid) {
    daLista = { menu: menu, nome: nome, p: p, iso: iso, uid: String(uid) };
    if (!lidos[uid + '|' + iso]) pedir(uid, iso);
    escreverDaLista();
  }

  /* os erros da unidade e do dia chegaram (escalas-celula-erros.js): a cor e a dica das linhas das células deles */
  function erros(uid, iso) {
    if (!ligada()) return;
    [].forEach.call(document.querySelectorAll('.escala-mes-celula[data-unidade-id="' + uid + '"][data-iso="' + iso + '"] .linha-escalado'), escrever);
  }

  RW.escalasCelulaDica = { ligada: ligada, marcar: marcar, celula: celula, erros: erros, icone: icone, alto: alto,
    noMenu: noMenu, motivoFora: motivoFora };
})();
