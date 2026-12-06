/* ============================================================
   NOVA DISTRIBUIÇÃO — o efetivo de cada posto (no cartão do bloco
   Postos, nova-distribuicao-postos.js)
   Fechado, o cartão traz os números "Mín. · Ideal · Máx." e, com
   mínimo 0, o selo Reserva com a frase do que isso quer dizer (a
   Central de Operações com 0 · 0 · 0, sem Rádio Operador, leva a
   frase dela e não o selo; só ela aceita 0 no ideal e no máximo).
   Aberto, o mínimo, o ideal e o máximo (componente
   geral-posto-editar) e as funções agrupadas pelo nível em que
   entram; o nível sem função não aparece, e o posto reserva mostra
   um grupo só, sem aviso. Sem gente para o mínimo, o posto sempre
   entra na escala incompleto (as funções sem ninguém aparecem vazias).
   ============================================================ */
(function () {
  'use strict';
  window.RosterWork = window.RosterWork || {};

  function M() { return RosterWork.mensagens.novaDistribuicao; }
  function P() { return RosterWork.novaDistribuicaoPecas; }

  function linhaFuncao(lista, f) {
    var p = P().tpl('funcao');
    p.querySelector('.nova-distribuicao-funcao-nome').textContent = f.tela || f.curto || f.rotulo || (f.papel ? f.funcao + ' · ' + f.papel : f.funcao);
    if (f.papel) P().trava(p, f.externa ? M().travaCompanhia : M().travaPapel);
    lista.appendChild(p);
  }

  /* o efetivo do posto (tipo 'i' = instalação, 'v' = viatura): os números, se está completo, se é reserva, as funções,
     os erros do banco e as frases do cartão fechado (a Central sem Rádio Operador ou a reserva) */
  function dados(ctx, item, tipo) {
    var nome = item.nome;
    var ef = item.efetivo || [];
    /* a Central de Operações aceita 0 · 0 · 0: sem Rádio Operador, só exibe as funções especiais e a Extrajornada */
    var central = tipo === 'i' && /^Central de Operações( \d+)?$/.test(nome || '');
    var semRadio = central && ef[0] === 0 && ef[1] === 0 && ef[2] === 0;
    var reserva = ef[0] === 0 && !semRadio;
    return {
      efetivo: ef,
      central: central,
      reserva: reserva,
      completo: ef[0] != null && ef[1] != null && ef[2] != null,
      funcoes: nome ? ((ctx.calc && ctx.calc.funcoes) || []).filter(function (f) { return f.posto === nome; }) : [],
      erros: P().erros(ctx, 'efetivo:' + nome),
      frases: (semRadio ? [M().centralSemRadio] : []).concat(reserva ? [M().reservaFrase] : [])
    };
  }

  /* o cartão aberto: o mínimo, o ideal e o máximo (com os erros embaixo) e as funções por nível; mudarPosto(fn) muda o
     posto no rascunho */
  function montar(lugar, ctx, d, mudarPosto) {
    var ef = d.efetivo;
    var campos = P().tpl('posto-campos');
    var comp = RosterWork.postoEditar.efetivo({ min: ef[0], ideal: ef[1], max: ef[2] }, function (v) {
      mudarPosto(function (alvo) { alvo.efetivo = [v.min, v.ideal, v.max]; });
    }, { semVaga: d.central });
    comp.el.querySelectorAll('.campo-selecao').forEach(function (b) { b.disabled = ctx.soLeitura; });
    var lugarEfetivo = campos.querySelector('.nova-distribuicao-posto-efetivo');
    lugarEfetivo.appendChild(comp.el);
    d.erros.forEach(function (e) { P().erroCampo(lugarEfetivo, e); });

    campos.querySelectorAll('.nova-distribuicao-nivel').forEach(function (nivel) {
      var qual = nivel.getAttribute('data-nivel');
      var daqui = d.funcoes.filter(function (f) { return d.reserva ? qual === 'reserva' : f.nivel === qual; });
      nivel.classList.toggle('oculto', !daqui.length);
      daqui.forEach(function (f) { linhaFuncao(nivel.querySelector('.nova-distribuicao-nivel-lista'), f); });
    });
    lugar.appendChild(campos);
  }

  window.RosterWork.novaDistribuicaoEfetivo = { dados: dados, montar: montar };
})();
