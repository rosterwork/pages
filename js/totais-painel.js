/* ============================================================
   TOTAIS — o painel do militar
   (RosterWork.totaisPainel)
   Abre pelo clique no militar (a coluna dele na grade): no título, o
   posto e o nome, com a unidade ao lado, e o nome completo embaixo. O mês no subcabeçalho do painel (o seletor da
   Afastamentos: as setas, o calendário de escolher e o Hoje); abre no
   mês de hoje (em outro ano, dezembro). Os Totais do mês, um cartão por conta (as contas do
   totais-contas.js, da mesma leitura da página), e o Dia a dia (a data,
   o que foi, com quem e o horário, e as horas que contam; o dia que
   ainda não chegou em cinza). Só leitura: sem rodapé. O dia a dia de
   cada mês é lido uma vez e guardado enquanto a página está aberta.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

  var atual = null;   // o painel aberto: { pessoa, ano, mes, lerAno, seletor }
  var dias = {};      // 'cpf|ano|mes' -> o dia a dia lido
  var token = 0;      // latest-wins: a resposta de outro mês ou de outro militar é ignorada

  function M() { return RW.mensagens.totais; }
  function C() { return RW.totaisContas; }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function isoHoje() {
    var d = new Date();
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  }
  function dataBR(iso) { return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) : ''; }

  /* ---------- os Totais do mês ---------- */

  function preencherCartao(caixa, chave, valor, extra, zero, estado) {
    var cartao = caixa.querySelector('[data-cartao="' + chave + '"]');
    if (!cartao) return;
    cartao.querySelector('.totais-cartao-valor').textContent = valor;
    var e = cartao.querySelector('.totais-cartao-extra');
    e.textContent = extra || '';
    e.classList.toggle('oculto', !extra);
    cartao.classList.toggle('totais-cartao--zero', !!zero);
    cartao.classList.toggle('totais-cartao--estado', !!estado);
  }

  function montarMes(linha) {
    var caixa = RW.tpl('tpl-totais-painel-mes');
    if (!caixa) return null;
    var s = C().somar([linha]);
    var F = C().formatar, H = C().horas;
    preencherCartao(caixa, 'horas', M().horas(F(H(s.min_servico))), M().servicos(s.servicos), !s.min_servico);
    preencherCartao(caixa, 'extra', M().horas(F(H(s.min_extra))), M().extras(s.extras), !s.min_extra);
    var p = C().porcentagem(s);
    if (p != null) {
      preencherCartao(caixa, 'atendida', Math.round(p) + '%', M().recebeu(M().cotas(s.recebidas, s.pedidas, s.cabiam)), p === 0);
    } else {
      var e = C().estadoDa(s);
      preencherCartao(caixa, 'atendida', e ? M().atendida[e] : '', '', false, true);
    }
    preencherCartao(caixa, 'op_verao', M().horas(F(H(s.min_op_verao))), s.dias_op_verao ? M().dias(s.dias_op_verao) : '', !s.min_op_verao);
    preencherCartao(caixa, 'sobreaviso', M().vezes(s.sobreavisos), '', !s.sobreavisos);
    preencherCartao(caixa, 'trocas', s.cobriu + ' · ' + s.passou, M().colunas.trocas.sub, !s.cobriu && !s.passou);
    preencherCartao(caixa, 'folga', M().horas(F(H(s.min_folga))), '', !s.min_folga);
    preencherCartao(caixa, 'afastado', M().dias(s.dias_afastado), '', !s.dias_afastado);
    return caixa;
  }

  /* ---------- o Dia a dia ---------- */

  /* com quem e o horário (a troca e o afastamento levam o nome; o sobreaviso e a extra, o horário) */
  function detalhe(d) {
    var horario = d.inicio ? M().horario(d.inicio, d.fim) : '';
    if (d.tipo === 'afastado') return M().afastamento(d.nome || '', dataBR(d.de), dataBR(d.ate));
    if (d.tipo === 'cobriu' && d.nome) return horario ? M().junto(M().noLugarDe(d.nome), horario) : M().noLugarDe(d.nome);
    if (d.tipo === 'passou' && d.nome) return horario ? M().junto(M().para(d.nome), horario) : M().para(d.nome);
    return horario;
  }

  /* as horas que contam (o serviço passado não conta para ele; o sobreaviso não tem horas; o afastado, os dias no mês) */
  function horasDe(d, ano, mes) {
    if (d.tipo === 'passou' || d.tipo === 'sobreaviso') return '';
    if (d.tipo === 'afastado') {
      var ini = ano + '-' + p2(mes + 1) + '-01';
      var fim = ano + '-' + p2(mes + 1) + '-' + p2(new Date(ano, mes + 1, 0).getDate());
      var de = d.de > ini ? d.de : ini, ate = d.ate < fim ? d.ate : fim;
      var n = Math.round((new Date(ate + 'T12:00:00') - new Date(de + 'T12:00:00')) / 86400000) + 1;
      return n > 0 ? M().dias(n) : '';
    }
    return d.minutos != null ? M().horas(C().formatar(d.minutos / 60)) : '';
  }

  function montarDias(lista, ano, mes) {
    var caixa = RW.tpl('tpl-totais-painel-dias');
    if (!caixa) return null;
    var lugar = caixa.querySelector('.totais-dias');
    if (!lista.length) {
      var vazio = RW.painel.criarEstado(M().semDias);
      if (vazio) lugar.replaceWith(vazio);
      return caixa;
    }
    var hoje = isoHoje(), antes = null;
    lista.forEach(function (d) {
      var item = RW.tpl('tpl-totais-dia');
      if (!item) return;
      var data = new Date(d.dia + 'T12:00:00');
      item.querySelector('.totais-dia-numero').textContent = d.dia.slice(8, 10);
      item.querySelector('.totais-dia-semana').textContent = SEMANA[data.getDay()];
      item.querySelector('.totais-dia-nome').textContent = M().tipos[d.tipo] || '';
      var det = detalhe(d);
      var el = item.querySelector('.totais-dia-detalhe');
      el.textContent = det;
      el.classList.toggle('oculto', !det);
      item.querySelector('.totais-dia-horas').textContent = horasDe(d, ano, mes);
      if (d.dia > hoje) item.classList.add('totais-dia--futuro');
      if (d.dia === antes) item.classList.add('totais-dia--mesmo-dia');
      antes = d.dia;
      lugar.appendChild(item);
    });
    return caixa;
  }

  /* ---------- ler e desenhar ---------- */

  function chaveDias(a) { return a.pessoa.usuario_id + '|' + a.ano + '|' + a.mes; }

  function lerDias(a) {
    var chave = chaveDias(a);
    if (dias[chave]) return Promise.resolve(dias[chave]);
    return RW.totaisDados.listarDias(a.pessoa.usuario_id, a.ano, a.mes).then(function (lista) {
      if (lista) dias[chave] = lista;
      return lista;
    });
  }

  /* os Totais do mês (da leitura do ano da página) e o dia a dia; a forma enquanto lê; na falha, o Tentar de novo */
  function desenhar() {
    var a = atual;
    if (!a) return;
    var corpo = RW.painel.corpo();
    corpo.textContent = '';
    var carregando = RW.painel.criarCarregando();
    if (carregando) corpo.appendChild(carregando);
    var meu = ++token;
    RW.painel.segurar(Promise.all([a.lerAno(a.ano), lerDias(a)])).then(function (r) {
      if (meu !== token || atual !== a) return;
      corpo.textContent = '';
      if (!r[0] || !r[1]) {
        var erro = RW.falha.bloco(r[0] ? M().falhaDias : M().falhaCarregar, desenhar);
        if (erro) corpo.appendChild(erro);
        return;
      }
      var linhas = r[0][String(a.pessoa.usuario_id)] || [];
      var mes = montarMes(linhas[a.mes] || null);
      if (mes) corpo.appendChild(mes);
      var lista = montarDias(r[1], a.ano, a.mes);
      if (lista) corpo.appendChild(lista);
    });
  }

  /* o mês no subcabeçalho do painel; trocar de mês lê o mês novo (o mês fora do ano passa de ano) */
  function montarMesDoPainel(barra) {
    if (!barra) return;
    barra.textContent = '';
    var s = RW.afastamentosPeriodo.seletorMes({
      obter: function () { return { ano: atual.ano, mes: atual.mes }; },
      irPara: function (ano, mes) {
        var d = new Date(ano, mes, 1);
        if (!atual || (d.getFullYear() === atual.ano && d.getMonth() === atual.mes)) return;
        atual.ano = d.getFullYear();
        atual.mes = d.getMonth();
        s.pintar();
        desenhar();
      }
    });
    if (!s) return;
    barra.appendChild(s.el);
    barra.classList.remove('oculto');
    s.pintar();
  }

  /* abre o painel do militar. opcoes = { ano, mes (o mês em que abre), sigla (a unidade, ao lado do nome), lerAno(ano)
     (promessa: as linhas do ano por militar, da página, ou null na falha), aoFechar() (a página tira o realce) } */
  function abrir(pessoa, opcoes) {
    if (!RW.painel || !pessoa) return;
    opcoes = opcoes || {};
    token++;
    var titulo = ((pessoa.grau_abreviacao || '') + ' ' + (pessoa.nome_de_guerra || '')).trim();
    RW.painel.abrir({
      titulo: titulo, tituloExtra: opcoes.sigla ? '- ' + opcoes.sigla : '', subtitulo: pessoa.nome_completo || '',
      aoFechar: function () {
        atual = null;
        token++;
        if (opcoes.aoFechar) opcoes.aoFechar();
      }
    });
    atual = { pessoa: pessoa, ano: opcoes.ano, mes: opcoes.mes, lerAno: opcoes.lerAno };
    montarMesDoPainel(RW.painel.subcabecalho());
    desenhar();
  }

  /* a página saiu ou abriu de novo: o dia a dia lido é esquecido */
  function esquecer() { dias = {}; }

  window.RosterWork.totaisPainel = { abrir: abrir, esquecer: esquecer };
})();
