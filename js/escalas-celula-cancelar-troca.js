/* ============================================================
   ESCALAS — o Cancelar a troca da linha riscada de quem saiu numa
   troca e da linha de quem entrou por troca, na caixa 2 da célula da
   grade (escalas-celula-editar-acoes.js chama). Sem botão, como toda
   caixa ao lado: o cancelamento vai para o rascunho das trocas
   (escalas-rascunho-trocas.js), a grade já mostra os dias sem a troca
   (a prévia), o X e o Esc desistem do que a caixa fez e só o Salvar
   do rodapé largo grava (pelo mesmo código da página Trocas). A caixa
   abre na hora, com os dias sendo buscados (a troca e as outras do
   mesmo registro: fn_trocas_listar). Com mais de uma troca dele no
   dia (o serviço trocado duas vezes, ou ele no dia por duas trocas),
   primeiro o Qual troca: uma bolinha por troca que ainda vale (com
   quem e o RW), nenhuma marcada; a resposta põe a escolhida no
   rascunho (trocar a resposta troca a escolhida) e abre a caixa do
   Cancelar a troca, que mostra com quem é a troca e o RW (com o Qual
   troca, só a bolinha):
   - a troca de um registro só: o dia em que cada um volta a
     trabalhar; ela já entra no rascunho ao abrir. Sem dia de
     devolução, a nota de que ela sai inteira. Com um dia que já
     passou, o painel do dia abre no Remover deste dia de quem entrou,
     já nessa troca (as perguntas das horas), quando ele está no dia
     por ela;
   - as várias trocas de um registro: todos os dias (quem no lugar de
     quem), que entram juntos no rascunho, e o Mudar só alguns dias,
     que abre o painel da troca direto no Editar (o calendário dos
     dias, o mesmo da página Trocas: trocas-painel-varias.js com
     ctx.soEditar) e tira do rascunho o que a caixa pôs. Com um dia que
     já passou, nada entra no rascunho: só o Mudar só alguns dias (o
     Editar deixa os dias passados como estão).
   A trava dos 7 dias aparece antes (a frase do banco), e nada entra
   no rascunho.
   Não cria HTML (clona os moldes) nem escreve estilo.
   API: RosterWork.escalasCelulaCancelarTroca.{ abrir(botao, c),
     fechar(a, modo) (a caixa fechou: no 'desistir', o rascunho das
     trocas volta a como estava quando ela abriu) }
     c = o contexto da caixa da célula (escalas-celula-editar.js)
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
  function nomeDe(grau, nome) { return ((grau || '') + ' ' + (nome || '')).trim(); }
  /* o texto à vista do item (o título da folha do celular) */
  function textoDo(botao) { var s = botao && botao.querySelector('span'); return s ? (s.innerText || s.textContent).trim() : ''; }

  /* os dias das trocas, em ordem: no serviço, o parceiro trabalha no lugar de quem pediu; na devolução, o contrário.
     horas: só a parte do serviço ("das 08h às 20h"), vazio no dia inteiro */
  function diasDe(trocas) {
    var H = api().horas, dias = [];
    function horas(hi, hf) { return hi && hf && hi !== hf ? RW.mensagens.escala.dasAs(H.curta(hi), H.curta(hf)) : ''; }
    trocas.forEach(function (t) {
      var sol = { cpf: t.solicitante_cpf, grau: t.solicitante_grau, nome: t.solicitante_nome };
      var par = { cpf: t.parceiro_cpf, grau: t.parceiro_grau, nome: t.parceiro_nome };
      if (t.data_servico_solicitante) {
        dias.push({ data: t.data_servico_solicitante, trabalha: par, folga: sol, horas: horas(t.horario_inicio, t.horario_fim) });
      }
      if (t.data_servico_parceiro) {
        dias.push({ data: t.data_servico_parceiro, trabalha: sol, folga: par, horas: horas(t.devolucao_horario_inicio, t.devolucao_horario_fim) });
      }
    });
    return dias.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; });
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

  /* a troca para o rascunho: a troca (ou o registro de várias, que sai inteiro), os dias que ela muda, o pelotão da
     célula e a linha da lista do rodapé */
  function paraORascunho(esta, doRegistro, dias, varias) {
    var rw = L().trocaRw(esta.registro_numero, esta.registro_ano);
    return {
      troca_id: esta.troca_id, registro_id: varias || esta.registro_varias ? esta.registro_id : null,
      dias: dias.map(function (d) { return d.data; }).filter(function (iso, i, l) { return l.indexOf(iso) === i; }),
      unidadeId: String(api().unidadeId()),
      texto: varias ? L().cancelarTrocasRodape(outrosDe(doRegistro, null), rw)
        : L().cancelarTrocaRodape(nomeDe(esta.solicitante_grau, esta.solicitante_nome), nomeDe(esta.parceiro_grau, esta.parceiro_nome), rw)
    };
  }
  function idDe(t) { return t.registro_id || t.troca_id; }

  function abrir(botao, c) {
    var a = c.a, cfg = a.cfg || {}, trocas = cfg.trocas || [], el = RW.tpl('tpl-escala-celula-cancelar-troca');
    if (!trocas.length || !cfg.militar || !el || !T()) return;
    var q = function (s) { return el.querySelector(s); };
    var p = {
      qual: q('.escala-cancelar-troca-qual'), qualAjuda: q('.escala-cancelar-troca-qual-ajuda'), qualLista: q('.escala-cancelar-troca-qual-lista'),
      caixa: q('.escala-cancelar-troca'), com: q('.escala-cancelar-troca-com'), dias: q('.escala-cancelar-troca-dias'),
      nota: q('.escala-cancelar-troca-nota'), alguns: q('.escala-cancelar-troca-alguns'), erro: q('.escala-cancelar-troca-erro')
    };
    /* cpf: quem foi clicado (quem saiu ou quem entrou); escolha: a troca que a caixa do Cancelar a troca mostra; posta: o
       id da troca que esta caixa pôs no rascunho */
    var iso = api().iso(), cpf = cfg.militar.cpf, escolha = null, posta = null;
    var onde = { unidadeId: String(api().unidadeId()), iso: iso, unidadeNome: (RW.escalasCelulaEditar.contexto() || {}).unidadeNome || '' };
    a.acao = 'cancelar-troca';
    a.botao = botao;
    a.el2 = el;
    a.trocaFoto = T().foto();   // o X e o Esc voltam a ela
    function vale() { return c.a === a && a.el2 === el; }

    function mostrarErro(texto) {
      p.qual.classList.add('oculto');
      p.caixa.classList.remove('oculto');
      p.dias.textContent = '';
      p.erro.querySelector('.nota-texto').textContent = texto;
      p.erro.classList.remove('oculto');
    }

    p.alguns.addEventListener('click', function () { if (escolha) mudarAlguns(escolha.esta); });
    /* mais de uma troca dele no dia: primeiro o Qual troca, e a caixa do Cancelar a troca só com a resposta */
    if (trocas.length > 1) {
      p.qual.classList.remove('oculto');
      p.caixa.classList.add('oculto');
    }
    RW.etapas.frase(trocas.length > 1 ? p.qualLista : p.dias, 'trocaDias');
    a.caixa.segunda(botao, el, textoDo(botao));

    /* as trocas dele no dia que ainda valem, cada uma com as aprovadas do mesmo registro */
    function ler() {
      var lugar = p.caixa.classList.contains('oculto') ? p.qualLista : p.dias;
      p.erro.classList.add('oculto');
      RW.etapas.frase(lugar, 'trocaDias');
      RW.trocasDados.listar([api().unidadeId()]).then(function (lista) {
        if (!vale()) return;
        var todas = Array.isArray(lista) ? lista : [], valem = [];
        trocas.forEach(function (t) {
          var esta = todas.filter(function (x) { return x.troca_id === t.troca_id; })[0];
          if (!esta || esta.status !== 'aprovada') return;
          valem.push({ t: t, esta: esta, doRegistro: todas.filter(function (x) { return x.registro_id === esta.registro_id && x.status === 'aprovada'; }) });
        });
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

    /* o Qual troca: uma bolinha por troca (com quem e o RW), nenhuma marcada; a resposta abre a caixa do Cancelar a troca */
    function montarQual(valem) {
      var nome = 'escala-cancelar-troca-qual-' + (++conta);
      p.qualAjuda.textContent = L().cancelarTrocaVezes(nomeDe(cfg.militar.grad, cfg.militar.nome), valem.length, cfg.tipo === 'militar');
      p.qualLista.textContent = '';
      valem.forEach(function (v) {
        var op = RW.tpl('tpl-escala-remover-parte');
        if (!op) return;
        var r = op.querySelector('input');
        r.name = nome;
        r.value = v.esta.troca_id;
        r.addEventListener('change', function () { if (r.checked && vale()) { p.caixa.classList.remove('oculto'); montar(v); } });
        op.querySelector('.escala-remover-parte-texto').textContent =
          L().cancelarTrocaOpcao(outrosDe([v.esta], cpf), L().trocaRw(v.esta.registro_numero, v.esta.registro_ano));
        p.qualLista.appendChild(op);
      });
    }

    /* a caixa do Cancelar a troca com a troca v = { t (a da leitura do dia), esta (a da lista), doRegistro }; a troca entra
       no rascunho (no lugar da que esta caixa pôs antes), menos com um dia de mais de 7 dias atrás ou, nas várias trocas,
       com um dia que já passou */
    function montar(v) {
      var t = v.t, esta = v.esta, doRegistro = v.doRegistro;
      var varias = doRegistro.length > 1, dias = diasDe(doRegistro), hj = hoje(), limite = RW.escalasPainelCiclo.limite();
      var velho = dias.filter(function (d) { return d.data < limite; })[0];
      var passou = dias.some(function (d) { return d.data < hj; });
      /* a troca de um registro só com um dia que já passou: as perguntas das horas, no painel do dia */
      if (!varias && passou && !velho && noPainel(t)) {
        if (posta) { T().voltarA(a.trocaFoto); posta = null; }
        c.fecharTudo('guardar');
        c.abrirPainel(t.entra, { fazerAcao: { acao: 'remover-dia', trocaId: t.troca_id } });
        return;
      }
      escolha = v;
      p.erro.classList.add('oculto');
      var rw = L().trocaRw(esta.registro_numero, esta.registro_ano), outros = outrosDe(doRegistro, cpf);
      p.com.textContent = varias ? L().cancelarTrocasCom(outros, rw, dias.length) : L().cancelarTrocaCom(outros, rw);
      /* com o Qual troca, a bolinha já diz com quem e o RW */
      p.com.classList.toggle('oculto', !p.qual.classList.contains('oculto'));
      p.dias.textContent = '';
      dias.forEach(function (d) {
        var linha = RW.tpl('tpl-escala-remover-troca-dia');
        if (!linha) return;
        linha.classList.toggle('escala-remover-troca-dia--este', d.data === iso);
        linha.querySelector('.escala-remover-troca-dia-data').textContent = diaMes(d.data);
        linha.querySelector('.escala-remover-troca-dia-texto').textContent = varias
          ? L().cancelarTrocaNoLugar(d.trabalha.nome, d.folga.nome, d.horas)
          : L().cancelarTrocaVolta(nomeDe(d.folga.grau, d.folga.nome));
        p.dias.appendChild(linha);
      });
      var nota = varias ? (passou ? L().cancelarTrocasPassou : L().cancelarTrocasTodas) : (dias.length === 1 ? L().cancelarTrocaSemDevolucao : '');
      p.nota.textContent = nota;
      p.nota.classList.toggle('oculto', !nota || !!velho);
      if (velho) {
        p.erro.querySelector('.nota-texto').textContent = L().cancelarTrocaVelha(diaMes(velho.data));
        p.erro.classList.remove('oculto');
      }
      var editar = varias && !!RW.trocasPainelVarias && !!RW.trocasVariasEditar;
      p.alguns.classList.toggle('oculto', !editar);
      /* o rascunho: a escolhida no lugar da de antes; sem poder cancelar, a de antes sai */
      if (velho || (varias && passou)) {
        if (posta) { T().voltarA(a.trocaFoto); posta = null; }
        return;
      }
      var item = paraORascunho(esta, doRegistro, dias, varias);
      if (posta) T().trocar(posta, item, onde); else T().por(item, onde);
      posta = idDe(item);
    }

    /* o painel da troca direto no Editar (o calendário dos dias): o que esta caixa pôs no rascunho sai antes; salvou, a
       grade lê de novo */
    function mudarAlguns(esta) {
      if (!vale()) return;
      if (posta) { T().voltarA(a.trocaFoto); posta = null; }
      c.fecharTudo('guardar');
      RW.trocasPainelVarias.abrir(esta, {
        cpf: RW.sessao.cpf(), ehAdmin: RW.sessao.temPapel('pelotao'), soEditar: true,
        aoMudar: function () { RW.escalasDiaNaGrade.relerPeriodo(); }
      });
    }

    ler();
  }

  /* a caixa fechou (escalas-celula-editar-acoes.js › terminar): o X e o Esc desistem do que ela pôs no rascunho; fechada
     de outro jeito (o clique fora, outro item), o cancelamento fica para o Salvar */
  function fechar(a, modo) {
    if (modo === 'desistir' && a.trocaFoto && T()) T().voltarA(a.trocaFoto);
    a.trocaFoto = null;
  }

  RW.escalasCelulaCancelarTroca = { abrir: abrir, fechar: fechar };
})();
