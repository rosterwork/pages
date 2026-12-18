/* ============================================================
   ESCALAS — as perguntas de quem é desmarcado na lista De serviço
   O que abre embaixo do nome desmarcado na lista De serviço
   (escalas-celula-servico-caixa.js), com as mesmas respostas do menu do
   nome:
   - folga: quem é da guarnição ou entrou por troca, que continua valendo
     (o horário da folga, o banco de horas, já no Não descontar, e o
     motivo). Com a folga só em parte do serviço,
     ele continua no dia nas outras horas (ficam);
   - remanejado: quem veio de outra unidade (Devolver ou Tirar do dia,
     com a pergunta de sempre);
   - mudanca: quem veio de outro dia (Fica de folga, Muda para outra data
     ou Volta ao serviço).
   Cada uma põe em m.sai { falta (falta resposta), aplicar() (muda o
   rascunho), desenhar(lugar), ficam() }, que a lista junta no rascunho
   ao vivo (escalas-celula-lista.js › doDia).
   Não cria HTML (clona os moldes) nem escreve estilo.
   RosterWork.escalasCelulaServicoSair.{ folga(o, m), remanejado(o, m), mudanca(o, m) }
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var conta = 0;   // o nome dos rádios de cada pergunta

  function A() { return RW.escalasCelulaAcoes; }
  function CL() { return RW.escalasCelulaLista; }

  /* o Motivo da folga: ao rascunho a cada letra; o Enter fecha */
  function motivoDe(o, f) {
    return { valor: f.motivo, aoEnter: function () { o.c.fecharTudo(); }, aoMudar: function (t) { f.motivo = t; CL().aplicar(o); } };
  }

  /* ---------- a folga ---------- */

  function folga(o, m) {
    var f = {}, H = RW.escalasPainelEditar.sub.horas, s = m.sai = { falta: false };
    A().comecarFolga(f, m.daFolga, m.comHorario);
    f.valido = f.periodo;
    s.aplicar = function () { f.remocao.aplicar(f.escolha, f.motivo); };
    /* as horas de serviço que ficam (a folga no serviço inteiro, nenhuma) */
    s.ficam = function () { return f.valido ? H.menos(H.uniao(m.periodos.map(H.faixa)), [H.faixa(f.valido)]).map(H.periodo) : []; };
    s.desenhar = function (lugar) {
      var el = RW.tpl('tpl-escala-celula-cartao');
      if (!el) return;
      function mudou() {
        CL().mudou(o);
        if (lugar.isConnected && m.sai === s) s.desenhar(lugar);
      }
      A().folgaNoCartao(el, f, function (p) {
        A().horarioDaFolga(f, p);
        if (!f.horarioErrado) f.valido = p;
        s.falta = f.horarioErrado;
        mudou();
      }, function (v) { f.escolha = v; mudou(); }, motivoDe(o, f));
      lugar.textContent = '';
      lugar.appendChild(el);
    };
  }

  /* ---------- as perguntas em que se escolhe para onde ele vai ---------- */

  /* liga os rádios de fazer; escolheu(valor): uma resposta foi marcada */
  function ligar(fazer, escolheu) {
    var nome = 'escala-celula-servico-' + (++conta);
    [].forEach.call(fazer.querySelectorAll('input[type="radio"]'), function (x) {
      x.name = nome;
      x.addEventListener('change', function () { if (x.checked) escolheu(x.value); });
    });
  }
  /* a pergunta monta uma vez e volta igual quando o nome abre de novo */
  function guardada(el) {
    return function (lugar) { lugar.textContent = ''; lugar.appendChild(el); };
  }

  /* quem veio de outra unidade: onde ele está e Devolver ou Tirar do dia; no Tirar, a pergunta de sempre embaixo (por troca
     ou de mais de um jeito, só o Devolver: o resto muda pelo menu dele) */
  function remanejado(o, m) {
    var r = m.reman, t = r.tirar && r.tirar.tipo !== 'subtela' ? r.tirar : null, el = RW.tpl('tpl-escala-celula-remanejado');
    if (!el) return;
    var s = m.sai = { falta: true, desenhar: guardada(el) }, f = { escolha: t && t.padrao, motivo: (t && t.motivo) || '' }, montada = false;
    var fazer = el.querySelector('.escala-celula-remanejado'), caixa = el.querySelector('.escala-celula-remanejado-tirar');
    fazer.querySelector('.escala-celula-pergunta-texto').textContent = r.texto;
    fazer.querySelector('.escala-celula-remanejado-devolver').textContent = r.devolverTexto;
    fazer.querySelector('input[value="tirar"]').closest('.geral-opcao').classList.toggle('oculto', !t);
    function tirar() {
      s.falta = t.tipo === 'pontual' && !f.escolha;
      s.aplicar = s.falta ? null : function () { t.aplicar(f.escolha, f.motivo); };
    }
    ligar(fazer, function (valor) {
      var sai = valor === 'tirar';
      if (sai && t.tipo !== 'sai' && !montada) {
        montada = true;
        A().pergunta(caixa, { texto: t.texto, sim: t.sim, nao: t.nao, naoPrimeiro: t.tipo === 'folga', escolha: f.escolha,
          motivo: t.tipo === 'folga' && motivoDe(o, f) }, function (v) { f.escolha = v; tirar(); CL().mudou(o); });
      }
      caixa.classList.toggle('oculto', !sai || t.tipo === 'sai');
      if (sai) tirar();
      else { s.falta = false; s.aplicar = r.devolver; }
      CL().mudou(o);
    });
    /* só o Devolver: a única resposta já vem marcada */
    if (t) return;
    fazer.querySelector('input[value="devolver"]').checked = true;
    s.falta = false;
    s.aplicar = r.devolver;
  }

  /* quem veio de outro dia: de onde ele veio e as três respostas; no Fica de folga, a do banco de horas (já no Não
     descontar); no Muda para outra data, as perguntas do Mudar o dia (escalas-painel-mudar-dia.js) */
  function mudanca(o, m) {
    var r = m.mudanca, el = RW.tpl('tpl-escala-celula-mudanca');
    if (!el) return;
    var q = function (c) { return el.querySelector(c); };
    var s = m.sai = { falta: true, desenhar: guardada(el) }, banco = r.folga.padrao, montada = false, aberta = null;
    var fazer = q('.escala-celula-mudanca'), caixa = q('.escala-celula-mudanca-folga'), outra = q('.escala-celula-mudanca-outra');
    fazer.querySelector('.escala-celula-pergunta-texto').textContent = r.texto;
    q('.escala-celula-mudanca-tirar').textContent = r.folgaTexto;
    q('.escala-celula-mudanca-devolver').textContent = r.voltaTexto;
    /* a resposta de agora das perguntas do Mudar o dia (as de uma aberta antes não valem mais) */
    function respondeu(desta) {
      return function (fn, travado) {
        if (m.sai !== s || aberta !== desta) return;
        s.falta = !fn || !!travado;
        s.aplicar = fn;
        CL().mudou(o);
      };
    }
    ligar(fazer, function (valor) {
      caixa.classList.toggle('oculto', valor !== 'tirar');
      outra.classList.toggle('oculto', valor !== 'outra');
      outra.textContent = '';
      aberta = null;
      s.falta = valor === 'outra';
      s.aplicar = valor === 'tirar' ? function () { r.folga.aplicar(banco); } : valor === 'devolver' ? r.volta : null;
      if (valor === 'tirar' && !montada) {
        montada = true;
        A().pergunta(caixa, { texto: r.folga.texto, sim: r.folga.sim, nao: r.folga.nao, naoPrimeiro: true, escolha: banco },
          function (v) { banco = v; CL().mudou(o); });
      }
      CL().mudou(o);
      if (valor !== 'outra') return;
      aberta = {};
      r.outra(function (tela) { outra.appendChild(tela); }, { aoResponder: respondeu(aberta) });
    });
  }

  RW.escalasCelulaServicoSair = { folga: folga, remanejado: remanejado, mudanca: mudanca };
})();
