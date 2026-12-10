/* ============================================================
   EXTRAJORNADA — a lista de horários de uma extra
   Na caixa do horário (extrajornada-celula.js), na Escala e na página
   Extrajornada, e nos outros dias dele, na mesma caixa
   (extrajornada-dia-outros.js): 24 horas, Dia e Noite, um clique cada, e o
   Personalizado, com os dois campos sempre à vista: com um horário
   pronto marcado, repetem as horas dele em cinza, e marcar o
   Personalizado (a bolinha ou o clique num campo) começa delas; sem
   horário nenhum, ficam em branco. Marcado, ele continua assim até
   outra opção ou a caixa fechar. Vale quando os dois campos estão
   preenchidos: até lá, a extra fica como estava. Os campos só têm as
   horas em que a extra cabe (de 6 em 6 horas de duração, até as 08h do
   dia seguinte); mudar o começo leva a extra junto, com a mesma duração.
   O horário que não cabe, porque ele está de serviço naquela hora (ou,
   com o pedido aberto, porque só dá para tirar), fica apagado, e a dica
   diz por quê.
   Muda o rascunho por RosterWork.extrajornadaGrade.mudar.
   Não cria HTML (clona o molde do index.html) nem escreve estilo.
   RosterWork.extrajornadaHorarios.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};
  var conta = 0;      // nome único para as bolinhas de cada lista

  function G() { return RW.extrajornadaGrade; }
  function H() { return RW.horario; }
  function msg() { return RW.mensagens.extrajornada.org; }

  /* as horas da extra contadas desde as 08h: { ini, fim }; sem horário, null */
  function faixaDe(v) {
    var bs = v ? G().blocos(v).sort(function (x, y) { return x - y; }) : [];
    if (!bs.length) return null;
    var ini = v.inicio ? H().emMin(v.inicio) / 60 : (bs[0] - 1) * 6;
    return { ini: ini, fim: ini + 6 * bs.length };
  }
  /* horas desde as 08h na hora do relógio: 12 -> "20:00" */
  function relogio(h) { return H().hhmm(h * 60); }

  /* o serviço dele em parte do dia e o posto na Op. Verão, numa frase ("De serviço das 08h às 12h. A extra só nas outras
     horas."); sem nenhum dos dois, '' */
  function textoServico(m, k) {
    var horas = G().horasServico(m, k);
    function faixas(op) {
      return horas.filter(function (p) { return !!p.op === op; }).map(function (p) { return [H().curta(p.hi), H().curta(p.hf)]; });
    }
    return horas.length ? msg().deServicoDas(faixas(false), faixas(true)) : '';
  }

  /* o horário cabe no dia dele? Fora do serviço e, com o pedido aberto, só dentro do que ele já tem (só dá para tirar) */
  function cabe(m, k, ini, fim, atual) {
    if (!G().foraDoServico(m, k, ini, fim)) return false;
    if (!G().travado()) return true;
    return !!atual && ini >= atual.ini && fim <= atual.fim && (ini % 6 === 0 || ini === atual.ini);
  }
  /* por que o horário está apagado */
  function porque(m, k, ini, fim) {
    return G().foraDoServico(m, k, ini, fim) ? msg().soTirarHoras : textoServico(m, k);
  }
  /* todos os horários que cabem (o Personalizado): de hora em hora, de 6 em 6 horas de duração, até as 08h */
  function possiveis(m, k, atual) {
    var lista = [];
    for (var ini = 0; ini <= 18; ini++) {
      for (var fim = ini + 6; fim <= 24; fim += 6) if (cabe(m, k, ini, fim, atual)) lista.push({ ini: ini, fim: fim });
    }
    return lista;
  }

  /* põe o horário no rascunho: os horários de 6 h vão do risco seguinte em diante, e o começo fora dos riscos vai junto,
     como o banco guarda */
  function aplicar(m, k, uid, f) {
    var blocos = [];
    for (var b = Math.ceil(f.ini / 6) + 1; blocos.length < (f.fim - f.ini) / 6; b++) blocos.push(b);
    G().mudar(m, k, blocos, uid, f.ini % 6 ? relogio(f.ini) : null);
  }

  /* a lista do militar no dia, no pelotão uid: { el, desenhar(desligada) }. O desenhar acerta a lista pelo rascunho de agora
     (desligada: ele já está de extra em outro pelotão), sem mexer nela quando nada mudou (a lista de horas aberta fica) */
  function criar(m, k, uid) {
    var el = RW.tpl('tpl-extrajornada-horarios');
    if (!el) return null;
    var desligada = false, desenhado = null;
    var nome = 'extrajornada-horario-' + (++conta);
    var radios = [].slice.call(el.querySelectorAll('input[type="radio"]'));
    var livre = radios.filter(function (r) { return r.value === 'livre'; })[0];
    var prontos = radios.filter(function (r) { return r !== livre; });
    var campos = el.querySelector('.extrajornada-horarios-campos');
    var st = { ini: null, fim: null };   // os dois campos do Personalizado (horas desde as 08h; null: em branco)
    var marcado = null;                  // o Personalizado marcado nesta lista: { ini, fim }, como st

    function inteiro(x) { return !!x && x.ini != null && x.fim != null; }
    function horasDo(radio) { var p = radio.value.split('-'); return { ini: +p[0], fim: +p[1] }; }
    function atual() {
      var v = G().vagaDe(m.cpf, k);
      return v && G().naUnidade(v, uid) ? faixaDe(v) : null;
    }

    /* o que a lista mostra: igual ao desenhado, ela fica como está */
    function retrato() { return JSON.stringify([atual(), marcado, desligada, G().travado(), G().horasServico(m, k)]); }

    /* tudo pelo rascunho de agora: a bolinha marcada, os horários apagados e os campos */
    function desenhar(desligar) {
      if (desligar !== undefined) desligada = desligar;
      m = RW.extrajornadaUtil.militar(m.cpf) || m;   // o mês pode ter sido lido de novo
      var f = atual(), pronto = null;
      if (!f && inteiro(marcado)) marcado = null;   // a extra saiu do dia: nada fica marcado
      if (desenhado === retrato()) return;
      desenhado = retrato();
      prontos.forEach(function (r) {
        var h = horasDo(r), sim = cabe(m, k, h.ini, h.fim, f), rotulo = r.closest('.geral-opcao');
        r.disabled = desligada || !sim;
        if (!desligada && !sim) rotulo.setAttribute('data-dica', porque(m, k, h.ini, h.fim)); else rotulo.removeAttribute('data-dica');
        if (f && f.ini === h.ini && f.fim === h.fim) pronto = r;
      });
      /* os campos: o Personalizado pela metade ou, em qualquer opção, as horas da extra */
      var horas = marcado && !inteiro(marcado) ? marcado : f;
      st = { ini: horas ? horas.ini : null, fim: horas ? horas.fim : null };
      radios.forEach(function (r) { r.checked = marcado ? r === livre : !!f && r === (pronto || livre); });
      desenharCampos();
    }

    /* os campos: no fim, só as horas que combinam com o começo escolhido (e, sem ele, o contrário) */
    function desenharCampos() {
      var lista = possiveis(m, k, atual()), inicios = [], fins = [];
      livre.disabled = desligada || !lista.length;
      lista.forEach(function (f) {
        var combina = st.ini != null || st.fim == null || f.fim === st.fim;
        if (combina && inicios.indexOf(f.ini) < 0) inicios.push(f.ini);
        if ((st.ini == null || f.ini === st.ini) && fins.indexOf(f.fim) < 0) fins.push(f.fim);
      });
      function horas(l) { return l.sort(function (x, y) { return x - y; }).map(function (h) { return relogio(h).slice(0, 2); }); }
      var linha = H().linha({
        hi: st.ini == null ? '' : relogio(st.ini), hf: st.fim == null ? '' : relogio(st.fim),
        semAcoes: true, desligado: livre.disabled, opcoes: { inicios: horas(inicios), fins: horas(fins) },
        aoInicio: function (t) {
          var antes = st.ini, fim = st.fim;
          st.ini = H().emMin(t) / 60;
          /* o fim que não combina com o começo novo: a extra anda inteira, com a mesma duração; se não cabe, o fim fica em
             branco */
          if (fim != null && !existe(st.ini, fim)) st.fim = antes != null && existe(st.ini, st.ini + fim - antes) ? st.ini + fim - antes : null;
          mudou();
        },
        aoFim: function (t) { st.fim = H().emMin(t) / 60 || 24; mudou(); }
      });
      campos.textContent = '';
      if (linha) campos.appendChild(linha);
    }
    function existe(ini, fim) { return possiveis(m, k, atual()).some(function (f) { return f.ini === ini && f.fim === fim; }); }

    /* um campo mudou: com os dois preenchidos, o horário entra no rascunho; com um em branco, a extra fica como estava */
    function mudou() {
      marcado = { ini: st.ini, fim: st.fim };
      if (inteiro(marcado)) por(marcado); else desenhar();
    }

    /* o horário escolhido vai para o rascunho (o que já é dele não muda nada) */
    function por(h) {
      var f = atual();
      if (!f || f.ini !== h.ini || f.fim !== h.fim) aplicar(m, k, uid, h);
      desenhar();
    }

    /* o Personalizado marcado (a bolinha ou o clique num campo): começa das horas da extra, que fica igual até um campo mudar */
    function marcarLivre() {
      if (livre.disabled || marcado) return;
      marcado = { ini: st.ini, fim: st.fim };
      livre.checked = true;
      desenhado = retrato();   // só a bolinha muda: os campos (o clicado está com a lista aberta) ficam
    }

    radios.forEach(function (r) {
      r.name = nome;
      r.addEventListener('change', function () {
        if (!r.checked) return;
        if (r === livre) { marcarLivre(); return; }
        marcado = null;
        por(horasDo(r));
      });
    });
    campos.addEventListener('focusin', marcarLivre);
    desenhar();
    return { el: el, desenhar: desenhar };
  }

  RW.extrajornadaHorarios = {
    criar: criar,
    /* o horário da extra escrito: { ini: '20h', fim: '08h' }, ou null */
    escrito: function (v) {
      var f = faixaDe(v);
      return f ? { ini: H().curta(relogio(f.ini)), fim: H().curta(relogio(f.fim)) } : null;
    },
    /* o horário da extra em horas do relógio: { hi: '20:00', hf: '08:00' }, ou null */
    faixa: function (v) {
      var f = faixaDe(v);
      return f ? { hi: relogio(f.ini), hf: relogio(f.fim) } : null;
    },
    textoServico: textoServico
  };
})();
