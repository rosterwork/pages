/* ============================================================
   EXTRAJORNADA — os dias de extra do militar e o aviso do começo
   Uma linha por dia (a data, o pelotão e o horário), a mesma peça em
   três lugares:
   - no painel do dia, os outros dias dele embaixo da linha: abrem no
     clique nas cotas e sozinhos quando ele passa da cota, com a nota
     do que tirar; o clique no dia abre a caixa dele, ao lado
     (extrajornada-dia-linha.js);
   - na lista dos voluntários, todos os dias do militar em foco
     (extrajornada-lista.js);
   - no fim da caixa do horário da página Extrajornada, os outros dias
     dele: o clique abre embaixo da linha a lista de horários daquele
     dia e o Remover, um dia por vez.
   O dia que tirar gente de onde falta avisa; o que ficou sem horário
   fica em cinza até o Salvar; o de mais de 7 dias atrás fica cinza,
   sem clique. E, para o administrativo que começa no fim do expediente
   (a quarta), o aviso da falta que esse começo deixa (a mesma peça na
   linha do painel e nos dias dele).
   Lê e muda o rascunho por RosterWork.extrajornadaGrade.
   Não cria HTML (clona moldes) nem escreve estilo (só classList).
   RosterWork.extrajornadaDiaOutros.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var abertos = {};   // as linhas abertas no dia aberto { cpf: true }

  function msg() { return RW.mensagens.extrajornada.org; }
  function u() { return RW.extrajornadaUtil; }
  function G() { return RW.extrajornadaGrade; }
  function C() { return RW.extrajornadaCelula; }
  function diaMes(k) { return k.slice(8, 10) + '/' + k.slice(5, 7); }

  /* o aviso do dia: { texto, cor ('' no travado) } do dia de mais de 7 dias atrás ou da falta que a extra tirada deixa
     nele; sem nada a dizer, null */
  function avisoDoDia(v) {
    if (G().antigo(v.data)) return { texto: msg().outroAntigo, cor: '' };
    var antes = G().base(v.cpf, v.data);
    if (!antes || G().blocos(v).length >= G().blocos(antes).length) return null;
    var cor = G().corDe(G().faltaDoDia(+antes.unidade, v.data, G().efetivas()));
    return cor === 'erro' || cor === 'alerta' ? { texto: cor === 'erro' ? msg().outroFalta : msg().outroIdeal, cor: cor } : null;
  }

  /* a extra do administrativo que começa no fim do expediente (a quarta): embaixo, o aviso quando começar mais cedo deixa
     falta que, começando no horário de 6 horas, ela cobriria. A mesma peça na linha do painel do dia e nos dias dele
     (entra em lugar, antes de antes) */
  function ligarInicio(lugar, antes, m, k, uid) {
    var v = G().vagaDe(m.cpf, k);
    if (!v || !v.inicio || +v.unidade !== +uid) return;
    var falta = G().faltaDoInicio(uid, k, m.cpf);
    if (!falta) return;
    var caixa = RW.tpl('tpl-extrajornada-inicio');
    var aviso = caixa.querySelector('.extrajornada-inicio-aviso');
    aviso.querySelector('.extrajornada-inicio-aviso-texto').textContent =
      (falta.cor === 'erro' ? msg().inicioFalta : msg().inicioIdeal)(u().hora(v.inicio), falta.das, falta.ate);
    aviso.classList.toggle('extrajornada-inicio-aviso--alerta', falta.cor === 'alerta');
    lugar.insertBefore(caixa, antes || null);
  }

  /* as extras do militar nos outros dias do mês, em ordem */
  function outrosDias(cpf, k) {
    return G().vagas().filter(function (v) { return v.cpf === cpf && v.data !== k; })
      .sort(function (x, y) { return x.data < y.data ? -1 : 1; });
  }

  /* a nota de quem passou da cota (passou > 0), na área dada (naCelula: a nota curta) */
  function notaDaCota(area, passou, naCelula) {
    if (passou <= 0) return;
    var nota = RW.tpl('tpl-escala-nota');
    nota.classList.add('nota--erro');
    nota.querySelector('.nota-texto').textContent = naCelula ? msg().passouCotaCurto(passou) : msg().passouCota(passou);
    area.appendChild(nota);
  }

  /* a linha de um dia dele, acertada pelo rascunho de agora: a data, o pelotão, o horário (o dia sem horário, em cinza até
     o Salvar) e os avisos. Sem clique: o dia que não muda mais e, com o pedido aberto, o que ficou sem horário */
  function acertar(el, m, v) {
    var k = v.data, h = RW.extrajornadaHorarios.escrito(v), aviso = avisoDoDia(v);
    var botao = el.querySelector('.extrajornada-outro-linha'), pode = C().editavel(k) && (!!h || !G().travado());
    el.querySelector('.extrajornada-outro-dia').textContent = msg().outroDia(G().SEM_CURTA[G().dataDe(k).getDay()], diaMes(k));
    el.querySelector('.extrajornada-outro-unidade').textContent = (u().unidade(v.unidade) || {}).nome || '';
    el.querySelector('.extrajornada-outro-hora').classList.toggle('oculto', !h);
    el.querySelector('.extrajornada-outro-ini').textContent = h ? h.ini : '';
    el.querySelector('.extrajornada-outro-fim').textContent = h ? h.fim : '';
    el.classList.toggle('extrajornada-outro--sai', !h);
    el.classList.toggle('extrajornada-outro--antigo', G().antigo(k));
    botao.disabled = !pode;
    if (pode) botao.setAttribute('data-dica', (h ? msg().mudarHorarioDoDia : msg().escolherHorarioDoDia)(diaMes(k)));
    else botao.removeAttribute('data-dica');
    var lugar = el.querySelector('.extrajornada-outro-aviso');
    lugar.textContent = aviso ? aviso.texto : '';
    lugar.classList.toggle('extrajornada-outro-aviso--erro', !!aviso && aviso.cor === 'erro');
    lugar.classList.toggle('extrajornada-outro-aviso--alerta', !!aviso && aviso.cor === 'alerta');
    lugar.classList.toggle('oculto', !aviso);
    var inicio = el.querySelector('.extrajornada-inicio');
    if (inicio) inicio.remove();
    ligarInicio(el, el.querySelector('.extrajornada-outro-aberto'), m, k, +v.unidade);
  }

  /* a linha de um dia dele numa lista em que o clique abre a caixa daquele dia, ao lado (o painel do dia e a lista dos
     voluntários): aoClicar(el, temHoras) */
  function linha(m, v, aoClicar) {
    var el = RW.tpl('tpl-extrajornada-outro');
    el.setAttribute('data-cpf', m.cpf);
    el.setAttribute('data-dia', v.data);
    acertar(el, m, v);
    el.querySelector('.extrajornada-outro-linha').addEventListener('click', function () { aoClicar(el, G().blocos(v).length > 0); });
    return el;
  }

  /* os outros dias dele no fim da caixa do horário da página Extrajornada: { el, refazer() }. O clique num dia abre embaixo
     dele a lista de horários e o Remover (um dia por vez; de novo, fecha); o refazer acerta as linhas pelo rascunho de
     agora, sem trocar as que já estão ali (a lista aberta fica) */
  function naCaixa(m, k) {
    var el = RW.tpl('tpl-extrajornada-caixa-outros'), lugar = el.querySelector('.extrajornada-caixa-outros-lista');
    var linhas = {}, aberta = '';   // 'data|unidade' -> { el, aberto, botao, remover, horarios }

    function nova(v) {
      var x = { el: RW.tpl('tpl-extrajornada-outro'), horarios: null }, chave = v.data + '|' + v.unidade;
      x.aberto = x.el.querySelector('.extrajornada-outro-aberto');
      x.botao = x.el.querySelector('.extrajornada-outro-linha');
      x.remover = x.el.querySelector('.extrajornada-outro-remover');
      x.botao.addEventListener('click', function () {
        aberta = aberta === chave ? '' : chave;
        /* a lista daquele dia, montada na primeira vez que ele abre */
        if (aberta && !x.horarios) {
          x.horarios = RW.extrajornadaHorarios.criar(m, v.data, +v.unidade);
          x.aberto.insertBefore(x.horarios.el, x.remover);
        }
        marcar();
      });
      x.remover.addEventListener('click', function () {
        aberta = '';
        marcar();
        C().tirar(+v.unidade, v.data, m.cpf);
      });
      return x;
    }

    /* só o dia escolhido fica aberto */
    function marcar() {
      Object.keys(linhas).forEach(function (chave) {
        var x = linhas[chave], sim = chave === aberta;
        x.el.classList.toggle('extrajornada-outro--aberto', sim);
        x.aberto.classList.toggle('oculto', !sim);
        x.botao.setAttribute('aria-expanded', sim ? 'true' : 'false');
      });
    }

    function refazer() {
      var dias = outrosDias(m.cpf, k), agora = {};
      dias.forEach(function (v, i) {
        var chave = v.data + '|' + v.unidade, x = linhas[chave] || (linhas[chave] = nova(v));
        agora[chave] = true;
        acertar(x.el, m, v);
        x.remover.classList.toggle('oculto', !G().blocos(v).length);
        if (x.horarios) x.horarios.desenhar();
        if (lugar.children[i] !== x.el) lugar.insertBefore(x.el, lugar.children[i] || null);
        if (x.botao.disabled && aberta === chave) aberta = '';
      });
      Object.keys(linhas).forEach(function (chave) {
        if (agora[chave]) return;
        linhas[chave].el.remove();
        delete linhas[chave];
        if (aberta === chave) aberta = '';
      });
      el.classList.toggle('oculto', !dias.length);
      marcar();
    }
    return { el: el, refazer: refazer };
  }

  /* as cotas da linha viram o botão que abre os outros dias (com a nota de quem passou da cota). aoTrocar redesenha o
     painel */
  function preencher(lin, m, k, usou, aoTrocar) {
    var passou = usou - (m.concedidas || 0), outros = outrosDias(m.cpf, k);
    var botao = lin.querySelector('.extrajornada-painel-cotas');
    botao.disabled = !outros.length;
    botao.classList.toggle('extrajornada-painel-cotas--sem-dias', !outros.length);
    /* passar da cota abre e deixa aberta (o administrador acerta ali e fecha quando quiser) */
    if (passou > 0) abertos[m.cpf] = true;
    var aberto = !!abertos[m.cpf] && (outros.length > 0 || passou > 0);
    botao.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    botao.addEventListener('click', function () {
      abertos[m.cpf] = !abertos[m.cpf];
      aoTrocar();
    });
    var area = lin.querySelector('.extrajornada-painel-outros');
    area.classList.toggle('oculto', !aberto);
    if (!aberto) return;
    notaDaCota(area, passou);
    outros.forEach(function (v) {
      area.appendChild(linha(m, v, function (el, temHoras) { RW.extrajornadaDiaLinha.abrirDia(el, m, +v.unidade, v.data, temHoras); }));
    });
  }

  RW.extrajornadaDiaOutros = {
    preencher: preencher,
    linha: linha,
    naCaixa: naCaixa,
    notaDaCota: notaDaCota,
    /* a hora em que a extra do administrativo começa (a quarta): a linha do painel do dia também usa */
    ligarInicio: ligarInicio,
    /* outro dia abriu, ou o rascunho voltou ao salvo: as linhas voltam a fechar */
    esquecer: function () { abertos = {}; }
  };
})();
