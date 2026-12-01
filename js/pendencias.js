/* ============================================================
   PENDÊNCIAS — o que espera decisão, num lugar só
   Dois blocos pelo papel (o banco diz o bloco de cada pendência,
   se é de administração e quanto soma no número):
     · Seus (o título só para o administrador; para o militar comum,
       as seções com os nomes de sempre)
       · Para responder (Precisa de você) — a troca para responder,
                         o aceite que falta, o prazo da extra e a CNH
                         (no painel da CNH); pelo prazo, o que não tem
                         data no fim
       · Seus pedidos em andamento (Acompanhando) — os seus pedidos
                         que esperam outra pessoa
                         (pendencias_meus_pedidos); não soma no número
     · Administração (só administrador; sem a etiqueta ADM nos
       cartões, o título do bloco já diz)
       · Para decidir   — o que aprovar e a volta de férias ou de
                         afastamento (o selo Sugestão pronta; abre a
                         sugestão de guarnição na Escala); pelo prazo
       · Para corrigir  — fora da escala, a Distribuição e as cotas
                         que faltam distribuir
       · Esperando os militares — as trocas que esperam o aceite
                         deles; não soma no número
   Cada título de bloco e o título da página dizem o número de cada
   um. O ícone de cada cartão diz o assunto. As filas são o componente
   geral-fila com o cartão que abre ali mesmo (o resumo e as ações;
   "Ver detalhes" abre o painel). Quem chega por um aviso abre o
   pedido direto (a referência é o id dele). Aqui ficam as linhas
   que não são pedido, o "Para corrigir" e o número.
   Clona moldes; não cria HTML.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};
  RW.paginas = RW.paginas || {};

  /* a cor do selo da correção de dados (os ícones vêm do mapa único da fila: RosterWork.fila.icone) */
  var SELO_DADOS = { pendente: 'selo--alerta', aprovada: 'selo--sucesso', recusada: 'selo--erro', parcial: 'selo--alerta' };

  var conteudo = null;
  var admin = false;
  var filaFazer = null, filaMeus = null, filaDecidir = null, filaEsperando = null;
  var leitura = 0;     // a última leitura vence
  var espera = null;   // a 1ª leitura na tela (geral-etapas.js)

  function msg() { return RW.mensagens.pendencias; }
  function q(sel) { return conteudo ? conteudo.querySelector(sel) : null; }

  /* ---------- "Para corrigir" (só nesta página) ---------- */
  function cabecalhoCorrigir(el, g) {
    /* nas cotas da extra, quantos militares estão fora da cota (acima e abaixo); nos outros, a contagem do banco */
    el.querySelector('.pendencias-corrigir-contagem').textContent = g.tipo === 'extra_cotas'
      ? (g.militares || []).length + (g.passaram || []).length : g.contagem;
    el.querySelector('.pendencias-corrigir-texto').textContent = g.texto || '';
  }

  function itensCorrigir(el, linhas, molde, preencher) {
    var ul = el.querySelector('.pendencias-corrigir-itens');
    (linhas || []).forEach(function (x) {
      var li = RosterWork.tpl(molde);
      if (!li) return;
      preencher(li, x);
      if (ul) ul.appendChild(li);
    });
  }

  function desenharCorrigir(lista, grupos) {
    lista.textContent = '';
    if (!grupos.length) {
      var v = RosterWork.tpl('tpl-pedido-vazio');
      if (v) { v.textContent = msg().vazioCorrigir; lista.appendChild(v); }
      return;
    }
    grupos.forEach(function (g) {
      var el;
      if (g.tipo === 'fora_escala') {
        /* não navega: o conserto é no Contínuos */
        el = RosterWork.tpl('tpl-pendencias-fora');
        if (!el) return;
        itensCorrigir(el, g.militares, 'tpl-pendencias-fora-item', function (li, x) {
          li.querySelector('.pendencias-corrigir-grad').textContent = x.grad || '';
          li.querySelector('.pendencias-corrigir-nome').textContent = x.nome || '';
          li.querySelector('.pendencias-corrigir-unidade').textContent = x.unidade || '';
        });
      } else if (g.tipo === 'extra_cotas') {
        /* leva aos Ajustes do mês; no celular o Organizar o mês não existe: a linha só informa */
        if (RW.celular && RW.celular()) {
          el = RosterWork.tpl('tpl-pendencias-fora');
          if (!el) return;
          el.querySelector('.pendencias-corrigir-itens').classList.add('oculto');
        } else {
          el = RosterWork.tpl('tpl-pendencias-corrigir');
          if (!el) return;
          el.addEventListener('click', function () { RW.cotasAviso.irDistribuir(g); });
        }
      } else {
        /* leva à tela do conserto (ex.: a Distribuição a revisar) */
        el = RosterWork.tpl('tpl-pendencias-corrigir');
        if (!el) return;
        el.addEventListener('click', function () { if (g.pagina && RW.irParaPagina) RW.irParaPagina(g.pagina, g.aba); });
      }
      cabecalhoCorrigir(el, g);
      lista.appendChild(el);
    });
  }

  /* ---------- o que não é pedido: o prazo da extra, a CNH e a volta de férias ---------- */
  /* o mesmo cartão dos pedidos; o prazo leva à tela onde se responde, a CNH abre o painel dela aqui mesmo e a volta de
     férias ou de afastamento (no bloco de administração, com o selo) abre a sugestão de guarnição na Escala */
  function linhaGrupo(g) {
    var volta = g.tipo === 'volta_afastamento';
    return RW.fila.linha({
      icone: RW.fila.icone(g.tipo), quem: g.texto, meta: g.mensagem, adm: false,
      selo: volta ? { texto: msg().sugestaoPronta } : null,
      aoClicar: function () {
        if (g.tipo === 'cnh') { if (RW.cnhPainel) RW.cnhPainel.abrir({ aoSalvar: carregar }); return; }
        if (g.pagina && RW.irParaPagina) RW.irParaPagina(g.pagina, g.aba, g.referencia);
      }
    });
  }

  /* ---------- os seus pedidos em andamento ---------- */
  function irPara(pagina, aba, referencia) { if (pagina && RW.irParaPagina) RW.irParaPagina(pagina, aba || null, referencia); }
  function nomeDe(grau, nome) { return ((grau || '') + ' ' + (nome || '')).trim(); }

  /* um pedido seu: a frase, o dia e o selo com a situação; abre ali mesmo com o resumo e o que você pode fazer
     (Cancelar pedido), e o Ver detalhes leva ao painel da troca ou à página dele */
  function cartaoMeuPedido(p) {
    var M = RW.mensagens, pe = M.pendencias;
    var outro = nomeDe(p.outro_grau, p.outro_nome);
    var resolvido = !p.andamento;
    var meta = pe.metaServico(RW.data.comDiaCurto(p.data), RW.fila.trecho(p.horario_inicio, p.horario_fim));
    var c;
    if (p.tipo === 'troca' && p.varias) {
      /* as várias trocas: um cartão por registro, com os militares (quem pediu primeiro) e o RW nº */
      var mv = M.trocas.varias, nomes = p.militares || [];
      c = { icone: RW.fila.icone('troca'), quem: mv.linhaMilitares(mv.nomes(nomes)), selo: RW.trocasFormato.situacao(p.situacao, !!p.alteracao),
            meta: mv.filaMeta(RW.data.comDiaCurto(p.data), nomes.length, M.trocas.registroNumero(p.registro_numero, p.registro_ano)) };
    } else if (p.tipo === 'troca') {
      c = { icone: RW.fila.icone('troca'), meta: meta, selo: RW.trocasFormato.situacao(p.situacao, p.alteracao),
            quem: p.alteracao ? pe.trocaAlteracao(outro) : (p.papel === 'solicitante' ? pe.trocaVoce(outro, resolvido) : pe.trocaOutro(outro, resolvido)) };
    } else if (p.tipo === 'folga') {
      c = { icone: RW.fila.icone('folga'), quem: pe.folgaVoce, meta: meta,
            selo: { texto: M.folgas.situacao[p.situacao] || '', classe: RW.folgasFormato.situacaoClasse(p.situacao) } };
    } else {
      c = { icone: RW.fila.icone('dados'), quem: pe.dadosVoce, meta: pe.metaDados(p.alteracoes || 0, RW.data.isoParaBR(p.data)),
            selo: { texto: pe.situacaoDados[p.situacao] || '', classe: SELO_DADOS[p.situacao] || 'selo--escuro' } };
    }
    c.montar = function (corpo) {
      RW.filaResumo.meuPedido(corpo, p, { cpf: RW.sessao.cpf(), ehAdmin: admin, admin: admin, aoMudar: carregar }, irPara);
    };
    return RW.fila.expansivel(c);
  }

  /* os seus pedidos que esperam outra pessoa, pela data mais próxima (a correção de dados não tem prazo: vai para o fim);
     o resolvido não fica (o sino já avisou) */
  function itensMeus(meus) {
    return meus.filter(function (p) { return p.andamento; }).map(function (p) {
      var data = p.tipo === 'dados' ? '' : String(p.data || '').slice(0, 10);
      return { data: data, desenhar: function () { return cartaoMeuPedido(p); } };
    }).sort(RW.fila.porPrazo);
  }

  /* o número ao lado do título e no de cada bloco (o do administrador diz os dois) */
  function numeros(dados) {
    var cont = q('#pendencias-contagem');
    if (!admin) { cont.textContent = dados.total ? msg().contagem(dados.total) : ''; return; }
    cont.textContent = msg().contagemBlocos(dados.seus, dados.adm);
    [['#pendencias-contagem-seus', dados.seus], ['#pendencias-contagem-admin', dados.adm]].forEach(function (x) {
      var el = q(x[0]);
      el.textContent = String(x[1]);
      el.parentNode.classList.toggle('oculto', !x[1]);
    });
  }

  /* ---------- desenho ---------- */
  function desenhar(dados, meus) {
    /* o que não é pedido vira a linha que a página monta; cada um no bloco do papel */
    var fazer = dados.fazer.map(function (x) {
      return x.grupo ? { tipo: x.tipo, data: x.data, adm: x.adm, desenhar: function () { return linhaGrupo(x.grupo); } } : x;
    });
    filaFazer.definir(fazer.filter(function (x) { return !x.adm; }));
    var seusPedidos = itensMeus(meus);
    filaMeus.definir(seusPedidos);
    q('#pendencias-secao-meus').classList.toggle('oculto', !seusPedidos.length);
    if (admin) {
      filaDecidir.definir(fazer.filter(function (x) { return x.adm; }));
      desenharCorrigir(q('#pendencias-corrigir'), dados.corrigir);
      filaEsperando.definir(dados.acompanhar);
      q('#pendencias-secao-esperando').classList.toggle('oculto', !dados.acompanhar.length);
    }
    q('#pendencias-bloco-admin').classList.toggle('oculto', !admin);
    numeros(dados);
  }

  function falha() {
    q('#pendencias-secao-meus').classList.add('oculto');
    q('#pendencias-bloco-admin').classList.add('oculto');
    var lista = q('#pendencias-fazer');
    if (!lista) return;
    lista.textContent = '';
    /* o aviso com o Tentar de novo (geral-falha.js) */
    var v = RW.falha.bloco(msg().falhaCarregar, carregar);
    if (v) lista.appendChild(v);
  }

  /* lê tudo de uma vez: a fila e os seus pedidos (a fila também chama depois de cada decisão) */
  function carregar() {
    var minha = ++leitura;
    /* a 1ª leitura: passando de 0,5 s, a forma dos cartões e, de 1,5 s, as etapas (o que apareceu fica o mínimo na tela);
       depois, a lista fica até a nova chegar */
    var lista = q('#pendencias-fazer');
    if (espera) espera.parar();
    espera = lista && !lista.children.length ? RW.etapas.area(lista, { forma: 'tpl-esqueleto-cartoes', etapas: 'pendenciasAbrir' }) : null;
    var leituras = Promise.all([
      RW.fila.ler(),
      RW.rpc('pendencias_meus_pedidos', {}).catch(function () { return null; })
    ]);
    return (espera ? espera.segurar(leituras) : leituras).then(function (r) {
      if (minha !== leitura || !conteudo || !document.contains(conteudo)) return;
      if (espera) espera.parar();
      espera = null;
      if (!r[0]) { falha(); return; }
      desenhar(r[0], Array.isArray(r[1]) ? r[1] : []);
    });
  }

  function iniciar(el) {
    conteudo = el;
    admin = RosterWork.sessao.temPapel('pelotao');   // o de administração vem só com o que este admin pode decidir (o banco filtra)
    /* o administrador vê os dois blocos com os títulos; as seções dele têm os nomes do bloco */
    q('#pendencias-titulo-seus').classList.toggle('oculto', !admin);
    [].forEach.call(conteudo.querySelectorAll('.pendencias-rotulo-militar'), function (el) { el.classList.toggle('oculto', admin); });
    [].forEach.call(conteudo.querySelectorAll('.pendencias-rotulo-admin'), function (el) { el.classList.toggle('oculto', !admin); });
    /* os cartões abrem ali mesmo (o resumo e as ações); "Ver detalhes" abre o painel */
    filaFazer = RW.fila.criar(q('#pendencias-fazer'), { vazio: msg().vazioFazer, recarregar: carregar, expandir: true });
    filaMeus = RW.fila.criar(q('#pendencias-meus'), { recarregar: carregar, expandir: true });
    filaDecidir = RW.fila.criar(q('#pendencias-decidir'), { vazio: msg().vazioDecidir, recarregar: carregar, expandir: true, semEtiqueta: true });
    filaEsperando = RW.fila.criar(q('#pendencias-esperando'), { recarregar: carregar, expandir: true, semEtiqueta: true });

    var referencia = RW.referenciaPedida ? RW.referenciaPedida('pendencias') : null;
    return carregar().then(function () {
      /* chegou por um aviso: abre o pedido (a aba que ainda venha no link não importa) */
      if (referencia) [filaFazer, filaDecidir, filaEsperando].some(function (f) { return f.abrirId(referencia); });
    });
  }

  /* um pedido decidido fora da página (a faixa "Esperando a sua resposta"): relê, se a página está na tela */
  function recarregar() {
    if (q('#pendencias-fazer')) carregar();
  }

  RW.paginas.pendencias = { iniciar: iniciar, recarregar: recarregar };
})();
