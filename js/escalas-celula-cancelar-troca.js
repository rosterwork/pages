/* ============================================================
   ESCALAS — o Cancelar a troca da linha riscada de quem saiu numa
   troca e da linha de quem entrou por troca, na caixa 2 da célula da
   grade (escalas-celula-editar-acoes.js chama), e a lixeira da
   caixinha de cada troca do dia (escalas-trocas-do-dia.js): na grade,
   embaixo da caixinha (escalas-celula-servico-lista.js, que põe a
   escolha no rascunho quando a caixa dela fecha); no painel, na caixa
   embaixo da lixeira (escalas-painel-militares-dia.js). Sem botão, como toda
   caixa ao lado: os dias marcados ficam guardados na caixa (a grade e
   o rodapé ficam como estão enquanto ela está aberta); o clique fora,
   outro item do menu ou o painel que abre põem o documento com eles
   no rascunho das trocas (escalas-rascunho-trocas.js, um passo do
   Desfazer), a grade mostra os dias sem eles (a prévia) e só o Salvar
   do rodapé largo grava (pelo mesmo código da página Trocas); o X e o
   Esc fecham sem cancelar nada. A caixa abre na hora, com os dias
   sendo buscados (a troca e as outras do mesmo registro:
   fn_trocas_listar). Com mais de uma troca dele no dia (o serviço
   trocado duas vezes, ou ele no dia por duas trocas), primeiro o Qual
   troca: uma bolinha por troca que ainda vale (com quem e o RW),
   nenhuma marcada; a resposta abre a caixa do Cancelar a troca dela
   (trocar a resposta troca a caixa).
   A caixa do Cancelar a troca: o RW e os militares, o Todos os dias e
   cada militar com os dias em que trabalha (com dois militares, o no
   lugar de quem vai no título dele; com mais, em cada dia), uma caixa
   de marcar por dia. Ao abrir, vêm marcados os dias que o documento
   já tem no rascunho ou, sem ele, o dia clicado (em destaque). O dia
   que já passou fica apagado (o Remover deste dia, no painel do dia,
   cuida dele); clicado num dia que já passou, com quem entrou no dia
   por essa troca, o painel do dia abre no Remover deste dia, já
   nessa troca (as perguntas das horas). A cada marca, as notas do
   saldo (as do formulário da troca: fn_trocas_varias_montar com os
   dias que ficam, trocas-varias-resumo.js › notasDoSaldo). Todos
   marcados: o documento sai inteiro.
   O Editar a troca, no menu das mesmas linhas, abre o painel da troca
   sem cancelar nada: com uma troca, ela é lida (os pontinhos no item)
   e o painel abre; com mais, a caixa 2 só com o Qual troca (uma
   bolinha por documento), e a resposta abre o painel. A caixinha de
   cada troca tem o Editar a troca dela (editar). O painel abre pelo
   escalas-editar-troca.js: o registro de várias trocas, sem uma
   alteração esperando, direto no Editar, e cada mudança nele vai para
   o rascunho da Escala (o mesmo das trocas canceladas na caixa); o
   resto, na leitura. A troca já mexida no painel abre o painel também
   no Cancelar a troca (no lugar da caixa); a marcada na caixa abre o
   painel sem os dias marcados (pares, no documento). A linha que a
   prévia mostra com a troca mexida no painel (a troca nova, ainda sem
   número) é a dela (escalas-rascunho-trocas.js › daLinha).
   Não cria HTML (clona os moldes) nem escreve estilo.
   API: RosterWork.escalasCelulaCancelarTroca.{ abrir(botao, c, op),
     abrirEditar(botao, c) (o Editar a troca do menu), fechar(a, modo)
     (a caixa fechou: o documento com os dias marcados entra no
     rascunho, menos no 'desistir', o X e o Esc, e no 'largar', o
     rascunho que já foi gravado ou descartado), por(escolhida) (a troca
     escolhida entra no rascunho), podeEditar(esta), editar(esta) (o
     Editar a troca da caixinha: o painel da troca no Editar) }
     c = o contexto da caixa da célula (escalas-celula-editar.js)
     op = { trocas e militar (sem eles, os da linha, c.a.cfg), lugar (a
     caixa vai nele, e não na caixa 2), aoEscolher(escolhida) (a troca
     escolhida vai para quem abriu, e não para a caixa), editar (o
     Qual troca do Editar a troca) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var conta = 0;   // nome único para as bolinhas do Qual troca de cada abertura

  function api() { return RW.escalasPainelEditar.sub; }
  function L() { return RW.mensagens.escala.linha; }
  function T() { return RW.escalasRascunhoTrocas; }
  function diaMes(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] : ''; }
  function hoje() { return RW.data.paraIsoDeData(new Date()); }
  /* o dia aberto (o da célula ou o do painel do dia): o pelotão da marca do rascunho e o dia da prévia */
  function ondeAgora() {
    return { unidadeId: String(api().unidadeId()), iso: api().iso(), unidadeNome: (RW.escalasCelulaEditar.contexto() || {}).unidadeNome || '' };
  }
  function nomeDe(grau, nome) { return ((grau || '') + ' ' + (nome || '')).trim(); }
  /* o texto à vista do item (o título da folha do celular) */
  function textoDo(botao) { var s = botao && botao.querySelector('span'); return s ? (s.innerText || s.textContent).trim() : ''; }

  /* os dias das trocas, em ordem, cada um com a troca e a parte (na troca guardada em par, 'servico' no primeiro dia e
     'devolucao' no segundo; vazia na troca de um dia) e a chave 'troca_id|data': no serviço, o parceiro trabalha no lugar
     de quem pediu; na devolução, o contrário. horas: só a parte do serviço ("das 08h às 20h"), vazio no dia inteiro */
  function diasDe(trocas) {
    var H = api().horas, dias = [];
    function horas(hi, hf) { return hi && hf && hi !== hf ? RW.mensagens.escala.dasAs(H.curta(hi), H.curta(hf)) : ''; }
    trocas.forEach(function (t) {
      var sol = { cpf: t.solicitante_cpf, grau: t.solicitante_grau, nome: t.solicitante_nome };
      var par = { cpf: t.parceiro_cpf, grau: t.parceiro_grau, nome: t.parceiro_nome };
      var emPar = !!t.data_servico_solicitante && !!t.data_servico_parceiro;
      if (t.data_servico_solicitante) {
        dias.push({ chave: t.troca_id + '|' + t.data_servico_solicitante, troca: t, parte: emPar ? 'servico' : null,
                    data: t.data_servico_solicitante, trabalha: par, folga: sol, inicio: t.horario_inicio, fim: t.horario_fim,
                    horas: horas(t.horario_inicio, t.horario_fim) });
      }
      if (t.data_servico_parceiro) {
        dias.push({ chave: t.troca_id + '|' + t.data_servico_parceiro, troca: t, parte: emPar ? 'devolucao' : null,
                    data: t.data_servico_parceiro, trabalha: sol, folga: par, inicio: t.devolucao_horario_inicio,
                    fim: t.devolucao_horario_fim, horas: horas(t.devolucao_horario_inicio, t.devolucao_horario_fim) });
      }
    });
    return dias.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; });
  }

  /* cada militar com os dias em que trabalha, na ordem do primeiro dia dele */
  function porMilitar(dias) {
    var grupos = [];
    dias.forEach(function (d) {
      var g = grupos.filter(function (x) { return x.quem.cpf === d.trabalha.cpf; })[0];
      if (!g) { g = { quem: d.trabalha, dias: [] }; grupos.push(g); }
      g.dias.push(d);
    });
    return grupos;
  }

  /* os outros militares das trocas (fora quem foi clicado), sem repetir, na ordem em que aparecem */
  function outrosDe(trocas, cpf) {
    var vistos = {}, nomes = [];
    trocas.forEach(function (t) {
      [[t.solicitante_cpf, t.solicitante_grau, t.solicitante_nome], [t.parceiro_cpf, t.parceiro_grau, t.parceiro_nome]].forEach(function (m) {
        if (m[0] === cpf || vistos[m[0]]) return;
        vistos[m[0]] = true;
        nomes.push(nomeDe(m[1], m[2]));
      });
    });
    return nomes;
  }

  /* quem entrou no lugar dele está no dia por essa troca? (o Remover deste dia do painel, já nessa troca, vale) */
  function noPainel(t) {
    var entra = t.entra ? api().militarDoDia(t.entra) : null;
    return !!entra && entra.daUnidade && RW.escalasPainelRemoverListas.partesDe(entra).some(function (p) {
      return p.origem === 'troca' && p.trocaId === t.troca_id;
    });
  }

  /* o documento para o rascunho (escalas-rascunho-trocas.js), com os dias marcados: todos, o documento inteiro (o
     registro de várias trocas ou a troca); senão, cada troca com dia marcado, inteira ou, num só dia da troca em par,
     com a parte. Os dias que saem, o pelotão da célula e a linha da lista do rodapé */
  function paraORascunho(esta, doRegistro, dias, marcados) {
    var rw = L().trocaRw(esta.registro_numero, esta.registro_ano);
    var saem = dias.filter(function (d) { return marcados.indexOf(d.chave) >= 0; });
    var inteiro = saem.length === dias.length, cancelar = [];
    if (inteiro) {
      cancelar = esta.registro_varias ? [{ registro_id: esta.registro_id }]
        : doRegistro.map(function (t) { return { troca_id: t.troca_id }; });
    } else {
      doRegistro.forEach(function (t) {
        var daTroca = dias.filter(function (d) { return d.troca.troca_id === t.troca_id; });
        var sai = saem.filter(function (d) { return d.troca.troca_id === t.troca_id; });
        if (!sai.length) return;
        cancelar.push(sai.length === daTroca.length || !sai[0].parte ? { troca_id: t.troca_id } : { troca_id: t.troca_id, parte: sai[0].parte });
      });
    }
    var datas = saem.map(function (d) { return d.data; }).filter(function (iso, i, l) { return l.indexOf(iso) === i; });
    return {
      id: esta.registro_id, cancelar: cancelar, marcados: marcados.slice(), dias: datas, unidadeId: String(api().unidadeId()),
      pares: saem.map(function (d) { return { data: d.data, trabalha: d.trabalha.cpf, folga: d.folga.cpf }; }),
      texto: !inteiro ? L().cancelarTrocaDiasRodape(datas.map(diaMes), rw)
        : doRegistro.length > 1 ? L().cancelarTrocasRodape(outrosDe(doRegistro, null), rw)
        : L().cancelarTrocaRodape(nomeDe(esta.solicitante_grau, esta.solicitante_nome), nomeDe(esta.parceiro_grau, esta.parceiro_nome), rw)
    };
  }

  /* as trocas dele no dia que ainda valem, cada uma com as aprovadas do mesmo registro: [{ t (a da leitura do dia), esta
     (a da lista das trocas), doRegistro }]. A troca nova que a prévia mostra (a troca mexida no painel, fora da lista) é
     a de antes, a do documento do rascunho */
  function lerValem(trocas) {
    var iso = api().iso();
    return RW.trocasDados.listar([api().unidadeId()]).then(function (lista) {
      var todas = Array.isArray(lista) ? lista : [], valem = [];
      trocas.forEach(function (t) {
        var esta = todas.filter(function (x) { return x.troca_id === t.troca_id; })[0];
        if (!esta) { var doc = T().daLinha(iso, t.cpf || t.entra) || T().daLinha(iso, t.entra); esta = doc ? doc.troca : null; }
        if (!esta || esta.status !== 'aprovada' || valem.some(function (v) { return v.esta.troca_id === esta.troca_id; })) return;
        valem.push({ t: t, esta: esta, doRegistro: todas.filter(function (x) { return x.registro_id === esta.registro_id && x.status === 'aprovada'; }) });
      });
      return valem;
    });
  }

  /* op.editar: o Editar a troca com mais de uma troca dele no dia, a caixa 2 só com o Qual troca (uma bolinha por
     documento; a resposta abre o painel da troca); sem nada no rascunho */
  function abrir(botao, c, op) {
    op = op || {};
    var a = c.a, cfg = a.cfg || {}, trocas = op.trocas || cfg.trocas || [], militar = op.militar || cfg.militar;
    var el = RW.tpl('tpl-escala-celula-cancelar-troca'), lugar = op.lugar || null, editarTroca = !!op.editar;
    if (!trocas.length || !militar || !el || !T()) return;
    var q = function (s) { return el.querySelector(s); };
    var p = {
      qual: q('.escala-cancelar-troca-qual'), qualAjuda: q('.escala-cancelar-troca-qual-ajuda'), qualLista: q('.escala-cancelar-troca-qual-lista'),
      caixa: q('.escala-cancelar-troca'), com: q('.escala-cancelar-troca-com'), todos: q('.escala-cancelar-troca-todos'),
      grupos: q('.escala-cancelar-troca-grupos'), notas: q('.escala-cancelar-troca-notas'), erro: q('.escala-cancelar-troca-erro')
    };
    /* cpf: quem foi clicado (quem saiu ou quem entrou); a.trocaEscolhida: a troca que entra no rascunho quando a caixa
       fechar (fechar) */
    var iso = api().iso(), cpf = militar.cpf;
    var onde = { unidadeId: String(api().unidadeId()), iso: iso, unidadeNome: (RW.escalasCelulaEditar.contexto() || {}).unidadeNome || '' };
    if (!lugar) {
      a.acao = editarTroca ? 'editar-troca' : 'cancelar-troca';
      a.botao = botao;
      a.el2 = el;
    }
    escolher(null);
    function vale() { return c.a === a && (lugar ? el.isConnected : a.el2 === el); }
    /* a troca que entra no rascunho quando a caixa fechar (fechar), ou a de quem abriu (op.aoEscolher) */
    function escolher(x) { if (op.aoEscolher) op.aoEscolher(x); else a.trocaEscolhida = x; }

    function mostrarErro(texto) {
      p.qual.classList.add('oculto');
      p.caixa.classList.remove('oculto');
      [p.com, p.todos, p.grupos, p.notas].forEach(function (e) { e.textContent = ''; });
      p.erro.querySelector('.nota-texto').textContent = texto;
      p.erro.classList.remove('oculto');
    }

    /* mais de uma troca dele no dia: primeiro o Qual troca, e a caixa do Cancelar a troca só com a resposta */
    if (trocas.length > 1) {
      p.qual.classList.remove('oculto');
      p.caixa.classList.add('oculto');
    }
    RW.etapas.frase(trocas.length > 1 ? p.qualLista : p.grupos, 'trocaDias');
    if (lugar) {
      el.classList.remove('caixa-flutuante-com-titulo');
      lugar.textContent = '';
      lugar.appendChild(el);
      lugar.classList.remove('oculto');
    } else a.caixa.segunda(botao, el, textoDo(botao));

    /* as trocas dele no dia que ainda valem; no Editar a troca, uma por documento (com uma só, o painel dela na hora) */
    function ler() {
      var lugar = p.caixa.classList.contains('oculto') ? p.qualLista : p.grupos;
      p.erro.classList.add('oculto');
      RW.etapas.frase(lugar, 'trocaDias');
      lerValem(trocas).then(function (valem) {
        if (!vale()) return;
        if (editarTroca) {
          valem = valem.filter(function (v, i) {
            return !valem.slice(0, i).some(function (x) { return x.esta.registro_id === v.esta.registro_id; });
          });
          if (valem.length > 1) montarQual(valem); else irAoPainel(c, valem.length ? valem[0].esta : null);
          return;
        }
        if (!valem.length) { mostrarErro(L().cancelarTrocaNaoVale); return; }
        if (valem.length > 1) { montarQual(valem); return; }
        p.qual.classList.add('oculto');
        p.caixa.classList.remove('oculto');
        montar(valem[0]);
      }, function () {
        if (!vale()) return;
        lugar.textContent = '';
        lugar.appendChild(RW.falha.bloco(RW.mensagens.escala.falhaCarregar, ler));
      });
    }

    /* o Qual troca: uma bolinha por troca (com quem e o RW), nenhuma marcada; a resposta abre a caixa do Cancelar a troca
       ou, no Editar a troca, o painel dela */
    function montarQual(valem) {
      var nome = 'escala-cancelar-troca-qual-' + (++conta);
      p.qualAjuda.textContent = L().cancelarTrocaVezes(nomeDe(militar.grad, militar.nome), valem.length, cfg.tipo === 'militar');
      p.qualLista.textContent = '';
      valem.forEach(function (v) {
        var op = RW.tpl('tpl-escala-remover-parte');
        if (!op) return;
        var r = op.querySelector('input');
        r.name = nome;
        r.value = v.esta.troca_id;
        r.addEventListener('change', function () {
          if (!r.checked || !vale()) return;
          if (editarTroca) { irAoPainel(c, v.esta); return; }
          p.caixa.classList.remove('oculto');
          montar(v);
        });
        op.querySelector('.escala-remover-parte-texto').textContent =
          L().cancelarTrocaOpcao(outrosDe([v.esta], cpf), L().trocaRw(v.esta.registro_numero, v.esta.registro_ano));
        p.qualLista.appendChild(op);
      });
    }

    /* a caixa do Cancelar a troca com a troca v = { t (a da leitura do dia), esta (a da lista), doRegistro }: cada militar
       com os dias em que trabalha, uma caixa de marcar por dia (o dia que já passou fica apagado), o Todos os dias e a
       nota do saldo. Marcados ao abrir: os do rascunho, se o documento já está nele; senão, o dia clicado */
    function montar(v) {
      var t = v.t, esta = v.esta, doRegistro = v.doRegistro, dias = diasDe(doRegistro), hj = hoje();
      /* a troca já mexida no painel da troca: o painel dela, no lugar da caixa */
      var doPainel = T().item(esta.registro_id);
      if (doPainel && doPainel.estado) { escolher(null); irAoPainel(c, esta); return; }
      /* clicado num dia que já passou, com quem entrou no dia por esta troca: as perguntas das horas, no painel do dia */
      if (iso < hj && noPainel(t)) {
        escolher(null);
        c.fecharTudo('guardar');
        c.abrirPainel(t.entra, { fazerAcao: { acao: 'remover-dia', trocaId: t.troca_id } });
        return;
      }
      p.erro.classList.add('oculto');
      var grupos = porMilitar(dias), militares = outrosDe(doRegistro, null);
      /* com dois militares, o no lugar de quem vai no título de cada um; com mais, em cada dia */
      var dois = militares.length === 2;
      p.com.textContent = L().cancelarTrocaCom(L().trocaRw(esta.registro_numero, esta.registro_ano), militares);
      var pode = dias.filter(function (d) { return d.data >= hj; }).map(function (d) { return d.chave; });
      var noRascunho = T().item(esta.registro_id);
      var marcados = noRascunho ? noRascunho.marcados.filter(function (k) { return pode.indexOf(k) >= 0; })
        : dias.filter(function (d) { return d.data === iso && pode.indexOf(d.chave) >= 0 && (d.trabalha.cpf === cpf || d.folga.cpf === cpf); })
            .map(function (d) { return d.chave; });

      /* os militares: cada grupo pinta as marcas dele (o Todos os dias acerta todos) */
      p.grupos.textContent = '';
      var pintores = [];
      grupos.forEach(function (g) {
        var grupo = RW.tpl('tpl-escala-cancelar-troca-grupo');
        if (!grupo) return;
        var outro = dois ? g.dias[0].folga : null;
        grupo.querySelector('.escala-cancelar-troca-quem').textContent =
          L().cancelarTrocaQuem(nomeDe(g.quem.grau, g.quem.nome), outro ? nomeDe(outro.grau, outro.nome) : null);
        var itens = g.dias.map(function (d) {
          var este = d.data === iso && (d.trabalha.cpf === cpf || d.folga.cpf === cpf), curto = RW.data.comDiaCurto(d.data);
          return {
            texto: L().cancelarTrocaDia(curto.slice(0, 5) + curto.slice(10), dois ? null : d.folga.nome, d.horas, este),
            marcado: marcados.indexOf(d.chave) >= 0, desligado: d.data < hj, dica: d.data < hj ? L().cancelarTrocaPassou : null, destaque: este
          };
        });
        var pintar = RW.escalasPainelQuem.marcar(grupo.querySelector('.escala-marcar-lista'), itens, function (indices) {
          g.dias.forEach(function (d, i) {
            var k = marcados.indexOf(d.chave);
            if (indices.indexOf(i) >= 0 && k < 0) marcados.push(d.chave);
            if (indices.indexOf(i) < 0 && k >= 0) marcados.splice(k, 1);
          });
          mudou();
        });
        pintores.push(function () {
          pintar(g.dias.map(function (d, i) { return marcados.indexOf(d.chave) >= 0 ? i : -1; }).filter(function (i) { return i >= 0; }));
        });
        p.grupos.appendChild(grupo);
      });
      /* o Todos os dias: marca (ou tira) todos os que ainda podem sair */
      var pintarTodos = RW.escalasPainelQuem.marcar(p.todos, [{ texto: L().cancelarTrocaTodos, desligado: !pode.length }], function (indices) {
        marcados = indices.length ? pode.slice() : [];
        pintores.forEach(function (f) { f(); });
        mudou();
      });

      /* cada marca: o Todos os dias acompanha, o documento fica escolhido (sem marca, nenhum) e a nota do saldo é refeita */
      function mudou() {
        pintarTodos(pode.length && marcados.length === pode.length ? [0] : []);
        escolher(marcados.length ? { troca: paraORascunho(esta, doRegistro, dias, marcados), onde: onde } : null);
        saldo();
      }
      var pedidoSaldo = 0;   // só a conta mais nova desenha (latest-wins)
      function saldo() {
        var meu = ++pedidoSaldo, ficam = dias.filter(function (d) { return marcados.indexOf(d.chave) < 0; });
        p.notas.textContent = '';
        if (!marcados.length) return;   // nada sai: o saldo fica como está
        if (!ficam.length) {
          var n = RW.tpl('tpl-troca-varias-nota-ok');
          if (n) { n.querySelector('.nota-texto').textContent = L().cancelarTrocaSemSaldo; p.notas.appendChild(n); }
          return;
        }
        RW.etapas.frase(p.notas, 'trocaSaldoCancelar');
        RW.trocasDados.variasMontar(ficam.map(function (d) {
          return { data: d.data, trabalha: d.trabalha.cpf, folga: d.folga.cpf, inicio: d.inicio || null, fim: d.fim || null };
        }), esta.registro_id).then(function (r) {
          if (meu !== pedidoSaldo || !vale()) return;
          p.notas.textContent = '';
          if (r && !r.erro && RW.trocasVariasResumo) RW.trocasVariasResumo.notasDoSaldo(p.notas, r);
        }, function () {
          if (meu !== pedidoSaldo || !vale()) return;
          p.notas.textContent = '';
          p.notas.appendChild(RW.falha.bloco(RW.mensagens.escala.falhaCarregar, saldo));
        });
      }

      mudou();
    }

    ler();
  }

  /* o Editar a troca do menu: com uma troca, ela é lida (os pontinhos no lugar do ícone do painel, com a tela travada) e
     o painel dela abre; com mais, a caixa 2 do Qual troca (abrir, op.editar) */
  function abrirEditar(botao, c) {
    var trocas = ((c.a && c.a.cfg) || {}).trocas || [];
    if (trocas.length > 1) { abrir(botao, c, { editar: true }); return; }
    if (!trocas.length) return;
    var alvo = botao.querySelector('.escala-edicao-opcoes-painel') || botao;
    RW.iniciarCarregando(alvo);
    lerValem(trocas).then(function (valem) {
      RW.pararCarregando(alvo);
      if (botao.isConnected) irAoPainel(c, valem.length ? valem[0].esta : null);
    }, function () {
      RW.pararCarregando(alvo);
      if (botao.isConnected) RW.avisar({ tipo: 'erro', mensagem: RW.falha.frase(RW.mensagens.escala.falhaCarregar) });
    });
  }

  /* a caixa fechou (escalas-celula-editar-acoes.js › terminar): o clique fora, outro item ou o painel que abre põem a troca
     escolhida no rascunho (a grade mostra os dias sem ela, e o Salvar grava); o X e o Esc ('desistir') e o rascunho já
     gravado ou descartado ('largar') não cancelam nada */
  function fechar(a, modo) {
    var escolhida = a.trocaEscolhida;
    a.trocaEscolhida = null;
    if (modo === 'desistir' || modo === 'largar') return;
    por(escolhida);
  }
  function por(escolhida) { if (escolhida && T()) T().por(escolhida.troca, escolhida.onde); }

  /* a troca (esta, a da lista das trocas) tem o Editar a troca? Só o registro de várias trocas */
  function podeEditar(esta) { return !!esta && !!esta.registro_varias && !!RW.trocasPainelVarias && !!RW.trocasVariasEditar; }
  /* o Editar a troca da caixinha de cada troca: o painel da troca (no Editar, quando ela abre nele), sem cancelar nada */
  function editar(esta) { RW.escalasEditarTroca.abrir(esta, ondeAgora()); }
  /* o Editar a troca: a caixa da célula fecha e o painel da troca abre; sem troca que valha, o aviso */
  function irAoPainel(c, esta) {
    var onde = ondeAgora();
    if (c && c.fecharTudo) c.fecharTudo('guardar');
    if (esta) RW.escalasEditarTroca.abrir(esta, onde); else RW.avisar({ tipo: 'erro', mensagem: L().cancelarTrocaNaoVale });
  }

  RW.escalasCelulaCancelarTroca = { abrir: abrir, abrirEditar: abrirEditar, fechar: fechar, por: por, podeEditar: podeEditar, editar: editar };
})();
