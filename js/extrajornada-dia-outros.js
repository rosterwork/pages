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
   - no fim da caixa do horário (o calendário e a Agenda da
     Extrajornada e a grade da Escala), os próximos dias dele (os
     depois do dia da caixa), sempre, cada um com o quadradinho, o único
     que marca: desmarcado, sai (o selo Sai e o horário apagado); a data
     com o horário, um botão só, abre embaixo do dia a lista de horários
     daquele dia (no bloco aberto, com o dia; no desmarcado, sem nenhum
     escolhido, e a escolha marca), um dia aberto por vez, sem os avisos.
   Nas duas primeiras: o dia que tirar gente de onde falta avisa; o que
   ficou sem horário fica em cinza até o Salvar; o de mais de 7 dias
   atrás fica cinza, sem clique. E, para o administrativo que começa no
   fim do expediente (a quarta), o aviso da falta que esse começo deixa
   (a mesma peça na linha do painel e nos dias dele).
   Lê e muda o rascunho por RosterWork.extrajornadaGrade.
   Não cria HTML (clona moldes) nem escreve estilo (só classList).
   RosterWork.extrajornadaDiaOutros.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var abertos = {};   // as linhas abertas no dia aberto { cpf: true }
  var conta = 0;      // o id de cada lugar que abre embaixo do dia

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
    if (!v || !v.inicio || !G().naUnidade(v, uid)) return;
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
    ligarInicio(el, null, m, k, +v.unidade);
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

  /* os próximos dias dele (os depois do dia da caixa) no fim da caixa do horário (o calendário e a Agenda da
     Extrajornada e a grade da Escala): { el, refazer() }. Cada dia com o quadradinho (marcado: fica; desmarcado:
     sai, com o selo Sai e o horário apagado) e a data com o horário, que abre embaixo do dia a lista de horários daquele dia
     (extrajornada-horarios.js, a mesma do alto), um dia aberto por vez; o clique de novo e o clique em outro lugar da
     caixa fecham (blocoAberto, geral-caixa-flutuante.js). Marcar de novo devolve o
     horário de antes de desmarcar ou, sem ele, o salvo; o horário escolhido no desmarcado também o marca. O dia de mais
     de 7 dias atrás fica todo travado; com o pedido aberto, o dia tirado não volta por aqui (travado também). O refazer
     acerta as linhas (e a lista aberta) pelo rascunho de agora, sem trocar as que já estão ali */
  function naCaixa(m, k) {
    var el = RW.tpl('tpl-extrajornada-caixa-outros'), lugar = el.querySelector('.extrajornada-caixa-outros-lista');
    var linhas = {};      // 'data|unidade' -> { el, caixa, nome, aberto, lista, data, unidade }
    var guardados = {};   // 'data|unidade' -> a extra de antes de desmarcar { blocos, unidade, inicio }
    var aberta = null;    // a linha com a lista de horários aberta
    var desligar = null;  // desliga o clique fora dela

    function salvo(data) {
      var b = G().base(m.cpf, data);
      return b && G().blocos(b).length ? { blocos: G().blocos(b), unidade: +b.unidade, inicio: b.inicio || null, tambem: G().tambemDe(b) } : null;
    }

    function nova(v) {
      var chave = v.data + '|' + v.unidade, x = { el: RW.tpl('tpl-extrajornada-caixa-outro'), data: v.data, unidade: +v.unidade };
      x.caixa = x.el.querySelector('.escala-funcoes-marcar');
      x.caixa.addEventListener('click', function () {
        var agora = G().vagaDe(m.cpf, x.data);
        if (agora && G().blocos(agora).length) {
          guardados[chave] = { blocos: G().blocos(agora), unidade: +agora.unidade, inicio: agora.inicio || null, tambem: G().tambemDe(agora) };
          C().tirar(+agora.unidade, x.data, m.cpf);
          return;
        }
        var volta = guardados[chave] || salvo(x.data);
        if (volta) G().mudar(m, x.data, volta.blocos, volta.unidade, volta.inicio, volta.tambem);
      });
      x.nome = x.el.querySelector('.escala-funcoes-nome');
      x.aberto = x.el.querySelector('.extrajornada-outro-aberto');
      x.aberto.id = 'extrajornada-outro-aberto-' + (++conta);
      x.nome.setAttribute('aria-controls', x.aberto.id);
      x.nome.addEventListener('click', function () {
        var era = aberta;
        fecharLista();
        if (era !== x) abrirLista(x);
      });
      return x;
    }

    /* a lista de horários do dia, embaixo dele (a escolha muda a extra daquele dia no rascunho) */
    function abrirLista(x) {
      x.lista = RW.extrajornadaHorarios.criar(m, x.data, x.unidade);
      if (!x.lista) return;
      x.aberto.appendChild(x.lista.el);
      x.aberto.classList.remove('oculto');
      x.nome.setAttribute('aria-expanded', 'true');
      aberta = x;
      desligar = RW.caixaFlutuante.blocoAberto(x.el, fecharLista);
    }
    function fecharLista() {
      var x = aberta;
      aberta = null;
      if (!x) return;
      desligar();
      x.aberto.textContent = '';
      x.aberto.classList.add('oculto');
      x.nome.setAttribute('aria-expanded', 'false');
      x.lista = null;
    }

    /* a linha pelo rascunho de agora: a data, o pelotão, a marca e o horário (desmarcado, o que volta ao marcar) */
    function acertarLinha(x, v) {
      var tem = G().blocos(v).length > 0, chave = x.data + '|' + x.unidade, antigo = G().antigo(x.data);
      var volta = tem ? null : guardados[chave] || salvo(x.data);
      var h = RW.extrajornadaHorarios.escrito(volta ? { blocos: volta.blocos, inicio: volta.inicio } : v);
      var travado = !tem && G().travado();
      var dia = msg().outroDia(G().SEM_CURTA[G().dataDe(x.data).getDay()], diaMes(x.data)), nomes = G().nomesDe(tem ? v : volta || v);
      x.el.querySelector('.extrajornada-outro-dia').textContent = dia;
      x.el.querySelector('.extrajornada-outro-unidade').textContent = nomes;
      x.caixa.setAttribute('aria-label', dia + ' ' + nomes);
      x.caixa.setAttribute('aria-checked', tem ? 'true' : 'false');
      x.caixa.querySelector('.caixa-selecao').classList.toggle('caixa-selecao--marcada', tem);
      var trava = !C().editavel(x.data) || travado;
      x.caixa.disabled = x.nome.disabled = trava;
      if (antigo) x.caixa.setAttribute('data-dica', msg().outroAntigo);
      else if (travado) x.caixa.setAttribute('data-dica', msg().soTirarHoras);
      else x.caixa.removeAttribute('data-dica');
      x.el.querySelector('.extrajornada-outro-hora').classList.toggle('oculto', !h);
      x.el.querySelector('.extrajornada-outro-ini').textContent = h ? h.ini : '';
      x.el.querySelector('.extrajornada-outro-fim').textContent = h ? h.fim : '';
      x.el.classList.toggle('extrajornada-outro--sai', !tem);
      if (trava) x.nome.removeAttribute('data-dica');
      else x.nome.setAttribute('data-dica', (tem ? msg().mudarHorarioDoDia : msg().escolherHorarioDoDia)(diaMes(x.data)));
      if (aberta === x && trava) fecharLista();
      if (aberta === x) x.lista.desenhar();
    }

    function refazer() {
      var dias = outrosDias(m.cpf, k).filter(function (v) { return v.data > k; }), agora = {};
      dias.forEach(function (v, i) {
        var chave = v.data + '|' + v.unidade, x = linhas[chave] || (linhas[chave] = nova(v));
        agora[chave] = true;
        acertarLinha(x, v);
        if (lugar.children[i] !== x.el) lugar.insertBefore(x.el, lugar.children[i] || null);
      });
      Object.keys(linhas).forEach(function (chave) {
        if (agora[chave]) return;
        if (aberta === linhas[chave]) fecharLista();
        linhas[chave].el.remove();
        delete linhas[chave];
      });
      el.classList.toggle('oculto', !dias.length);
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
