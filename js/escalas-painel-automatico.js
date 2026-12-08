/* ============================================================
   ESCALAS — o automático do dia (só admin)
   No painel do dia, a linha embaixo do Editar, na aba Funções (o molde
   tpl-escala-automatico):
   - a caixa Automático, do dia da unidade: marcada (o padrão), o
     sistema arruma as funções sempre que algo muda no dia; desmarcada,
     ele não põe nem tira ninguém (quem entra fica sem função, o lugar
     de quem sai fica sem ninguém, e quem é posto numa função ocupada
     fica junto com quem está nela, em vermelho). É gravada no Salvar e
     vale para todos e em todas as páginas;
   - o Soltar fixados: tira todos os cadeados do dia. Com a caixa
     desmarcada, só solta;
   - o Calcular automático: com a caixa desmarcada, o sistema arruma os
     outros em volta dos fixados só esta vez. Desligado quando não
     mudaria ninguém (o banco diz: o "calcular_muda" da leitura do dia).
   Quem o sistema mudou de lugar leva o selo Mudou até o Salvar, com o
   lugar de antes na dica.
   Nas grades da Escala, o dia com a caixa desmarcada leva o sinal Sem
   automático, embaixo do gráfico (o "sem_automatico" da leitura do mês).
   O rascunho e as ações são do escalas-painel-editar.js (.automatico).
   API: RosterWork.escalasPainelAutomatico.{ montar(sub) (a linha no subcabeçalho), pintar() (o que vale agora),
   linhasDe(dados) (as funções da leitura, no formato do banco),
   comparar(lista) (quem mudou de lugar), marcarMudou(linha, m, posto,
   funcoes) (o selo na linha dele), guardar(grade) (os dias desmarcados de
   cada leitura do mês), sinal(celula) (o sinal na célula) }
   Não cria HTML (clona moldes) nem escreve estilo (só classList).
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var linha = null;     // a linha na tela
  var desmarcados = {}; // os dias com a caixa desmarcada, da leitura do mês: 'unidade|dia' -> true
  var mudados = {};     // quem mudou de lugar: cpf -> { antes, depois (posto|função -> o lugar e as horas), novos (as chaves) }
  /* as funções que são sempre do sistema */
  var ESPECIAIS = /^(chefe de socorro|oficial de área)$/i;

  function E() { return RW.escalasPainelEditar; }

  /* ---------- a linha ---------- */

  function montar(sub) {
    linha = RW.tpl('tpl-escala-automatico');
    if (!linha) return;
    linha.querySelector('.escala-automatico-caixa').addEventListener('click', function () { E().automatico.trocar(); });
    linha.querySelector('.escala-automatico-soltar').addEventListener('click', function () { E().automatico.soltar(); });
    linha.querySelector('.escala-automatico-calcular').addEventListener('click', function () { E().automatico.calcular(); });
    sub.appendChild(linha);
    pintar();
  }

  function pintar() {
    if (!linha || !linha.isConnected) return;
    var s = E().automatico.situacao(), caixa = linha.querySelector('.escala-automatico-caixa');
    caixa.setAttribute('aria-checked', s.marcado ? 'true' : 'false');
    caixa.querySelector('.caixa-selecao').classList.toggle('caixa-selecao--marcada', s.marcado);
    caixa.disabled = !s.livre;
    linha.querySelector('.escala-automatico-soltar').disabled = !s.fixados;
    linha.querySelector('.escala-automatico-calcular').disabled = !s.mudaria;
  }

  /* ---------- as funções como a tela mostra ---------- */

  /* cada um na função dele e as vagas sem ninguém (cpf vazio), menos as funções especiais e os lugares abertos, que são do
     sistema */
  function linhasDe(dados) {
    var linhas = [];
    ((dados && dados.postos) || []).forEach(function (po) {
      (po.funcoes || []).forEach(function (f) {
        if (ESPECIAIS.test(f.nome)) return;
        function por(cpf, per) {
          linhas.push({ cpf: cpf, nome_funcao: f.nome, viatura_id: po.tipo === 'viatura' ? po.id : null,
            instalacao_id: po.tipo === 'instalacao' ? po.id : null, hi: per.hi, hf: per.hf });
        }
        (f.militares || []).forEach(function (m) {
          (m.periodos || []).forEach(function (per) { por(m.cpf, per); });
        });
        if (f.vazio && f.vazio_motivo !== 'aberta') {
          (f.vazio_periodos || [{ hi: '08:00', hf: '08:00' }]).forEach(function (per) { por('', per); });
        }
        (f.vao || []).forEach(function (per) { por('', per); });
      });
    });
    return linhas;
  }

  /* ---------- o selo Mudou ---------- */

  /* os lugares de uma lista [{ funcao, posto_id, hi, hf }], com as horas de cada um juntas */
  function porLugar(lista) {
    var H = E().sub.horas, r = {};
    lista.forEach(function (x) {
      var k = x.posto_id + '|' + x.funcao;
      r[k] = r[k] || { funcao: x.funcao, posto_id: x.posto_id, faixas: [] };
      r[k].faixas.push(H.faixa(x));
    });
    Object.keys(r).forEach(function (k) { r[k].faixas = H.uniao(r[k].faixas); });
    return r;
  }
  function outrasHoras(a, d) { return JSON.stringify(a.faixas) !== JSON.stringify(d.faixas); }

  /* lista = [{ cpf, antes, depois }] (escalas-painel-editar.js › compararMudou), a cada desenho do dia */
  function comparar(lista) {
    mudados = {};
    lista.forEach(function (x) {
      var antes = porLugar(x.antes), depois = porLugar(x.depois);
      mudados[x.cpf] = { antes: antes, depois: depois,
        novos: Object.keys(depois).filter(function (k) { return !antes[k] || outrasHoras(antes[k], depois[k]); }) };
    });
  }

  /* "Antes: Condutor da AA-0020": os lugares que ele deixou; sem nenhum, os de antes (com as horas, quando foi só o
     horário de um que mudou) */
  function dicaDe(cpf, x) {
    var S = E().sub, postos = (S.gravado() || {}).postos || [];
    var deixou = Object.keys(x.antes).filter(function (k) { return !x.depois[k]; });
    var chaves = deixou.length ? deixou : Object.keys(x.antes), horas = '';
    if (!deixou.length && chaves.length === 1 && outrasHoras(x.antes[chaves[0]], x.depois[chaves[0]])) {
      horas = S.horas.textoPeriodos(x.antes[chaves[0]].faixas.map(S.horas.periodo));
    }
    return RW.mensagens.escala.linha.mudouDica(chaves.map(function (k) {
      var l = x.antes[k], posto = postos.filter(function (po) { return po.id === l.posto_id; })[0];
      return posto ? S.funcaoNoPosto(l.funcao, posto, cpf) : l.funcao;
    }), horas);
  }

  /* o selo na linha do militar (m) no posto, nas funções dela; sem o posto, em Sem função. Só no lugar novo dele (quem só
     deixou uma função, em todas as linhas); o fixado, nunca: foi o administrador */
  function marcarMudou(el, m, posto, funcoes) {
    var x = mudados[m.cpf];
    if (!x || m.fixado) return;
    if (!posto && !Object.keys(x.antes).length) return;
    if (posto && x.novos.length && !funcoes.some(function (f) { return x.novos.indexOf(posto.id + '|' + f) >= 0; })) return;
    var selo = RW.tpl('tpl-escala-edicao-mudou');
    if (!selo) return;
    selo.setAttribute('data-dica', dicaDe(m.cpf, x));
    el.querySelector('.escala-edicao-pessoa').appendChild(selo);
  }

  /* ---------- o sinal na grade ---------- */

  /* a leitura do mês, { unidade: { dia: { ..., sem_automatico } } } (escalas-dados.js › reorganizar) */
  function guardar(grade) {
    Object.keys(grade || {}).forEach(function (uid) {
      var dias = grade[uid] || {};
      Object.keys(dias).forEach(function (iso) {
        if (dias[iso] && dias[iso].sem_automatico) desmarcados[uid + '|' + iso] = true;
        else delete desmarcados[uid + '|' + iso];
      });
    });
  }

  /* a célula acabou de ser feita (escalas-celula.js › preencherCelula): só na Escala e para quem edita a unidade */
  function sinal(celula) {
    var uid = celula.dataset.unidadeId;
    if (!desmarcados[uid + '|' + celula.dataset.iso] || !RW.escalasCelulaGrupos.naEscala(celula) || RW.paginaFiltrada()
      || !RW.sessao.podeAdministrar('pelotao', uid)) return;
    var no = RW.tpl('tpl-escala-sem-automatico');
    if (no) celula.appendChild(no);
  }

  RW.escalasPainelAutomatico = { montar: montar, pintar: pintar, linhasDe: linhasDe, comparar: comparar, marcarMudou: marcarMudou, guardar: guardar,
    sinal: sinal };
})();
