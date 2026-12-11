/* ============================================================
   ESCALAS — o mês da extrajornada na Escala
   A extra mexida na Escala (a caixa da extra da célula da grade e a do
   painel do dia, escalas-celula-extra.js: carregar, pronto, lido,
   sabido, usarNaCelula, semExtra) usa o mês lido aqui, com o rascunho
   do mês (extrajornada-grade.js): trocar de dia e fechar o painel não
   perdem nada, e os dias mudados levam a borda tracejada. O Salvar é o
   rodapé largo da página, junto com o Dia e o Ciclo
   (escalas-painel-salvar.js, p_extra do escala_painel_salvar). Os
   passos do rascunho entram na ordem dos da Escala
   (escalas-rascunho-dias.js: gaveta), e o Desfazer da Escala também
   volta a extra. O mês vem só da cópia guardada, como a grade e a
   página Extrajornada (a leitura nunca refaz a conta): o mês é lido de
   novo quando a cópia de um dia dele fica pronta (esquecer).
   Não cria HTML nem escreve estilo.
   RosterWork.escalasPainelExtra.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var mes = null;      // a resposta do extrajornada_mes do mês aberto
  var refeitos = {};   // os dias do mês lido que ficaram prontos depois da leitura ({ 'AAAA-MM-DD': true }): ele é lido de novo
  var lendo = null;    // a leitura da célula em curso: { comp, promessa }
  var onde = null;     // o dia que mexe na extra: { unidadeId, iso, unidadeNome }
  var naOrdem = 0;     // quantos passos do rascunho estão na ordem dos da Escala (escalas-rascunho-dias.js)
  /* por mês, o que decide se a extra do pelotão se mexe nele, sem ler de novo (fica depois do Salvar e do Cancelar):
     { 'AAAA-MM-01': { lancada, admin, unidades } } */
  var sabidos = {};

  function G() { return RW.extrajornadaGrade; }
  function lancada() { return !!mes && !!mes.lancamento && !mes.lancamento.reaberto; }
  function sujo() { return lancada() && G().alteracoes().length > 0; }
  function velho() { return Object.keys(refeitos).length > 0; }

  /* os passos novos entram na ordem dos da Escala, e os que saíram (o rascunho vazio) saem dela */
  function acertarOrdem() {
    var D = RW.escalasRascunhoDias, n = G().passos();
    if (D) {
      for (var i = naOrdem; i < n; i++) D.passou('extra', null);
      if (n < naOrdem) D.largou('extra', null, naOrdem - n);
    }
    naOrdem = n;
  }
  /* um passo do Desfazer (voltar) ou do Refazer, e as telas refeitas como numa mudança; true: deu o passo */
  function andar(voltar) {
    if (!(voltar ? G().desfazer() : G().refazer())) return false;
    naOrdem = G().passos();   // quem anda acerta a ordem (escalas-rascunho-dias.js › andar e andou)
    RW.extrajornadaDia.reorganizar();
    aoMudar();
    return true;
  }
  function podeAndar(voltar) { return !!onde && lancada() && (voltar ? G().podeDesfazer() : G().podeRefazer()); }
  /* só os passos da extra (o rodapé largo, sem outro passo da Escala) */
  function andarSoNaExtra(voltar) {
    if (andar(voltar) && RW.escalasRascunhoDias) RW.escalasRascunhoDias.andou('extra', null, voltar);
  }

  /* o rascunho mudou: o painel e a caixa da célula na hora, e o rodapé e as telas pelo aviso dos rascunhos
     (escalas-painel-salvar.js) */
  function aoMudar() {
    acertarOrdem();
    G().calcularPicos(G().efetivas());
    RW.extrajornadaDia.redesenhar();
    if (RW.extrajornadaCelula) RW.extrajornadaCelula.redesenhar();
    window.dispatchEvent(new CustomEvent('rosterwork_escala_rascunho'));
  }
  /* o que mudou na caixa do horário virou um passo do Desfazer: só a ordem e o rodapé se acertam */
  function aoPassar() {
    acertarOrdem();
    window.dispatchEvent(new CustomEvent('rosterwork_escala_rascunho'));
  }

  /* o que a leitura do mês pede: só a cópia guardada, como a grade e a página Extrajornada (o dia que mudou há pouco vem
     da versão de antes). O modo treino não pede a cópia (escalas-dados.js › carregar) */
  function corpoDoMes(comp) {
    var corpo = { p_competencia: comp };
    if (!(RW.treino && RW.treino.ligado())) corpo.p_aceita_copia = true;
    return corpo;
  }

  /* o mês lido: o rascunho dele começa vazio, e o que decide a extra do pelotão nele fica guardado */
  function usarMes(r) {
    mes = r;
    refeitos = {};
    sabidos[r.competencia] = { lancada: lancada(), admin: r.admin !== false,
      unidades: (r.unidades || []).map(function (un) { return un.id; }) };
    RW.extrajornadaUtil.usar(r);
    G().iniciar(r, 'ajustes', aoMudar, aoPassar);
    G().limpar();
    acertarOrdem();
    G().escalaDoMes();
    G().calcularPicos(G().efetivas());
  }

  /* a célula da grade (o painel fechado): o mês do dia, lido uma vez (o já lido fica, com ou sem mudança; sem mudança, é
     lido de novo quando um dia dele ficou pronto depois da leitura). A Promise diz se ele está aqui (false: a leitura
     falhou, ou há mudança não salva em outro mês) */
  function carregar(iso) {
    var comp = iso.slice(0, 8) + '01';
    if (mes && mes.competencia === comp && (sujo() || !velho())) return Promise.resolve(true);
    if (sujo()) return Promise.resolve(false);
    if (lendo && lendo.comp === comp) return lendo.promessa;
    var p = RW.extrajornadaUtil.chamar('extrajornada_mes', corpoDoMes(comp)).then(function (r) {
      if (lendo && lendo.promessa === p) lendo = null;
      if (!r || !r.ok || sujo()) return false;
      usarMes(r);
      return true;
    }, function () { if (lendo && lendo.promessa === p) lendo = null; return false; });
    lendo = { comp: comp, promessa: p };
    return p;
  }

  /* a conferência dos dias que ainda vão mudar (escalas-atualizando.js › receberDias), com os que ficaram prontos
     ('unidade|AAAA-MM-DD'): o dia do mês lido que ficou pronto faz o mês ser lido de novo (da cópia, já certa), na próxima
     leitura; com mudança não salva, o mês fica (o Salvar e o Cancelar leem de novo) */
  function esquecer(prontos) {
    if (!mes) return;
    (prontos || []).forEach(function (k) {
      var dia = k.split('|')[1] || '';
      if (dia.slice(0, 8) + '01' === mes.competencia) refeitos[dia] = true;
    });
  }

  /* o rascunho vazio; o mês é lido de novo na próxima vez que a aba abrir */
  function descartar() {
    if (mes) { G().limpar(); acertarOrdem(); }
    mes = null;
    refeitos = {};
    onde = null;
    if (RW.extrajornadaDia) RW.extrajornadaDia.reorganizar();
  }

  function mudancas() { return G().alteracoes().map(function (k) { return G().rascunho()[k]; }); }

  /* fechar ou recarregar o navegador, ou ir para outra página, com o rascunho: o aviso */
  if (RW.guardaSaida) RW.guardaSaida.registrar(sujo);

  RW.escalasPainelExtra = {
    descartar: descartar,
    sujo: sujo,
    contar: function () { return sujo() ? G().alteracoes().length : 0; },
    /* o primeiro que passou da cota e muda no rascunho: { nome, usadas, recebidas } (a frase vermelha do rodapé; o
       Salvar grava assim), ou null */
    passou: function () {
      var m = sujo() ? G().passouNoRascunho() : null;
      return m ? { nome: (m.grad + ' ' + m.nome).trim(), usadas: G().usadas(m.cpf), recebidas: m.concedidas || 0 } : null;
    },
    /* a caixa da extra: o mês do dia, se a extra do pelotão se mexe nele (lançado e da companhia de quem entrou), e o dia
       dela para o rodapé; com o painel fechado e mudança na extra, o dia do rodapé é esse (escalas-painel-salvar.js) */
    carregar: carregar,
    esquecer: esquecer,
    pronto: function (uid, iso) {
      return !!mes && mes.competencia === iso.slice(0, 8) + '01' && lancada() && mes.admin !== false
        && mes.unidades.some(function (un) { return un.id === +uid; });
    },
    /* o mês do dia já está lido? */
    lido: function (iso) { return !!mes && mes.competencia === iso.slice(0, 8) + '01'; },
    /* a extra do pelotão se mexe no dia, pelo que ficou guardado do mês, sem ler: true, false ou null (nunca lido). Com
       mudança não salva em outro mês, não (o carregar recusa) */
    sabido: function (uid, iso) {
      var comp = iso.slice(0, 8) + '01', s = sabidos[comp];
      if (sujo() && mes.competencia !== comp) return false;
      if (!s) return null;
      return s.lancada && s.admin && s.unidades.indexOf(+uid) >= 0;
    },
    usarNaCelula: function (d) { onde = { unidadeId: d.unidadeId, iso: d.iso, unidadeNome: d.unidadeNome || '' }; },
    naCelula: function () { return onde && sujo() ? { unidadeId: onde.unidadeId, iso: onde.iso, unidadeNome: onde.unidadeNome } : null; },
    /* por que a extra não se mexe no dia da unidade, para a caixa (escalas-celula-extra.js), depois do carregar: a
       leitura que falhou ('falha'), a mudança não salva em outro mês ('outroMes'), a unidade de outra companhia
       ('outraCompanhia') ou o mês não lançado ('naoLancada'), com o nome do mês; null: nenhum desses (o dia antigo) */
    semExtra: function (uid, iso) {
      var comp = iso.slice(0, 8) + '01';
      if (sujo() && mes.competencia !== comp) return { tipo: 'outroMes', mes: G().nomeDoMes(mes.competencia) };
      if (!mes || mes.competencia !== comp) return { tipo: 'falha' };
      if (mes.admin === false || !mes.unidades.some(function (un) { return un.id === +uid; })) return { tipo: 'outraCompanhia' };
      if (!lancada()) return { tipo: 'naoLancada', mes: G().nomeDoMes(mes.competencia) };
      return null;
    },
    /* o Desfazer e o Refazer do rodapé largo (escalas-painel-salvar.js): um passo do rascunho do mês */
    podeDesfazer: function () { return podeAndar(true); },
    podeRefazer: function () { return podeAndar(false); },
    desfazer: function () { andarSoNaExtra(true); },
    refazer: function () { andarSoNaExtra(false); },
    /* para a gaveta dos dias (escalas-rascunho-dias.js), que guarda a ordem dos passos da Escala */
    gaveta: {
      pode: function (item, voltar) { return podeAndar(voltar); },
      andar: function (item, voltar) { return podeAndar(voltar) && andar(voltar); },
      limparRefazer: function () { if (mes) G().limparRefazer(); }
    },
    /* o que o Salvar leva (null sem mudança; o banco aceita o ajuste sem motivo) */
    envio: function () {
      return sujo() ? { competencia: mes.competencia, mudancas: mudancas(), motivo: null } : null;
    },
    /* o que as telas mostram. No mês de treino, o mês é de exemplo e o banco não o conhece: as telas ficam como estão, só
       com a borda tracejada */
    paraPrevia: function () {
      if (!mes || (RW.treinoExtra && RW.treinoExtra.mes() && RW.treinoExtra.ehDoTreino(mes.competencia))) return null;
      return sujo() ? { competencia: mes.competencia, mudancas: mudancas(), motivo: null } : null;
    },
    /* o rascunho inteiro, para saber se ele mudou */
    marca: function () { return sujo() ? JSON.stringify(mudancas()) : ''; },
    /* a borda tracejada; sem a unidade (null), em qualquer unidade (a Minha escala) */
    marcado: function (unidadeId, iso) {
      if (!sujo()) return false;
      var marcados = G().naoSalvos();
      if (unidadeId != null) return !!marcados[+unidadeId + '|' + iso];
      return Object.keys(marcados).some(function (k) { return k.split('|')[1] === iso; });
    }
  };
})();
