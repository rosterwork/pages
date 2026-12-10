/* ============================================================
   TROCAS — Editar das várias trocas (no painel do registro, pelo botão Editar)
   O formulário da troca (trocas-varias.js) em modo Editar, com o
   plano que vale hoje (fn_trocas_varias_plano: os dias com o
   horário, os militares e a Parte). O dia que já passou fica como está: o militar muda de
   amanhã em diante; o administrador de fora, até 7 dias atrás.
   O banco (fn_trocas_varias_editar) decide o caminho: só a Parte
   grava na hora; o pedido em aberto muda e volta para o aceite dos
   outros; nas trocas aprovadas, o militar propõe uma alteração
   (aceite de todos e aprovação); o administrador de fora altera
   direto, com a Análise antes de salvar (trocas-varias-registrar.js)
   e a confirmação. Nas trocas aprovadas, o "Motivo da alteração" no
   fim (obrigatório quando os dias mudam; trocas-painel-situacao.js).
   O Salvar sem nenhum dia (o Cancelar a troca da barra deixa o
   calendário em branco, ou cada dia saiu) confirma e cancela a troca,
   pelo aoCancelar de quem abriu; sem ele, pede um dia.
   Cancelar volta à leitura; com algo mudado, confirma o descarte (a
   mesma pergunta no X e no Esc).
   No Editar a troca da Escala (opcoes.escala, escalas-editar-troca.js),
   sem rodapé próprio (o Salvar é o rodapé largo da Escala) e sem a
   Análise: o formulário abre com o que está no rascunho da Escala, e
   cada mudança (também o Motivo, quando sai do campo) vai para ele; o
   X e o Esc fecham sem perguntar (nada se perde).
   Expõe RosterWork.trocasVariasEditar.{ abrir, guardaFechar, encerrar, aplicar }
     abrir(troca, { aoSalvar(r), aoCancelar(motivo), aoMudarDias(), escala }) — troca = uma troca do registro;
       aoCancelar = cancela a troca inteira (só de quem pode); aoMudarDias = os dias mudaram (trocas-varias.js);
       escala = { estado(plano) (o do rascunho, ou null), aoMudar(estado, plano) (estado com o motivo), lerDias }
     aplicar(estado) — o formulário passa a ter o do rascunho (o Desfazer, o Refazer e o Cancelar da Escala)
   ============================================================ */
(function () {
  'use strict';
  var RW = window.RosterWork = window.RosterWork || {};

  var aberto = null;         // o Editar aberto: { troca, admin, aoSalvar, aoCancelar, aoMudarDias, escala, plano, montado }
  var guardaLigado = false;

  function M() { return RW.mensagens.trocas; }
  function V() { return RW.trocasVarias; }

  /* na Escala, nada a descartar: cada mudança já está no rascunho dela */
  function temMudanca() {
    return !!aberto && !aberto.escala && aberto.montado && (V().temDados() || (!!aberto.motivo && aberto.motivo.temTexto()));
  }

  /* ---------- salvar: a aba confere a Parte e os dias e devolve o pedido aqui ---------- */
  function aoEnviar(pares, parte, ano, btn) {
    if (!aberto) return;
    if (!pares.length) { cancelarSemDias(); return; }
    /* o administrador de fora muda a escala das trocas aprovadas na hora: confirma antes, como no Registrar */
    if (aberto.admin && aberto.troca.status === 'aprovada' && V().planoMudou() && RW.confirmar) {
      var analise = RW.trocasVariasRegistrar.ultima();
      var problema = !!(analise && analise.veredito === 'problema');
      RW.confirmar({
        tipo: 'aviso', mensagem: problema ? M().confirmarEditarComProblema : M().varias.confirmarEditar,
        confirmarPerigo: problema, aoConfirmar: function () { gravar(pares, parte, ano, null, true); }
      });
      return;
    }
    gravar(pares, parte, ano, btn, false);
  }
  /* sem nenhum dia: a troca é cancelada (sem volta: confirma), com o Motivo da alteração; quem não cancela a troca
     inteira precisa de um dia */
  function cancelarSemDias() {
    var meu = aberto;
    if (!meu.aoCancelar) { if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: M().varias.semDias }); return; }
    RW.confirmar({
      tipo: 'aviso', mensagem: M().varias.confirmarCancelarSemDias(M().registroNumero(meu.troca.registro_numero, meu.troca.registro_ano)),
      confirmarPerigo: true, textoConfirmar: RW.mensagens.botoes.cancelarTroca, textoCancelar: RW.mensagens.botoes.voltar,
      aoConfirmar: function () { if (aberto === meu) meu.aoCancelar(meu.motivo ? meu.motivo.valor() : null); }
    });
  }
  /* comVeu: a escala é refeita (o cartão das etapas na hora); senão, os pontinhos no botão na hora e o cartão só se
     passar de 1,5 s */
  function gravar(pares, parte, ano, btn, comVeu) {
    var meu = aberto;
    if (!meu) return;
    var espera = comVeu
      ? RW.etapas.acao('trocaEditar', null, { doServidor: 2 })
      : RW.etapas.acao('trocaEditarRapido', null, { doServidor: 1, botao: btn, atraso: true });
    function parar() { espera.parar(); }
    RW.trocasDados.variasEditar(meu.troca.registro_id, pares, parte, ano, false, meu.motivo ? meu.motivo.valor() : null).then(function (r) {
      parar();
      if (r && r.ok) {
        var aoSalvar = meu.aoSalvar;
        encerrar();
        if (aoSalvar) aoSalvar(r);
      } else if (RW.avisar) {
        RW.avisar({ tipo: 'erro', mensagem: (r && r.erro) || M().falhaAcao });
      }
    }).catch(function () {
      parar();
      if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: RW.mensagens.geral.semConexao });
    });
  }

  /* ---------- cancelar, fechar, encerrar ---------- */
  function confirmarDescarte(aoConfirmar) {
    RW.confirmar({
      tipo: 'aviso', mensagem: RW.mensagens.edicao.sairSemSalvar,
      textoConfirmar: RW.mensagens.botoes.descartar, textoCancelar: RW.mensagens.botoes.continuarEditando,
      aoConfirmar: aoConfirmar
    });
  }
  function voltarParaLeitura() { encerrar(); RW.painel.voltarParaLeitura(); }
  function cancelar() {
    if (!temMudanca() || !RW.confirmar) { voltarParaLeitura(); return; }
    confirmarDescarte(voltarParaLeitura);
  }
  /* o X e o Esc do painel durante a edição: segura o fechamento se houver algo mudado */
  function guardaFechar() {
    if (!temMudanca() || !RW.confirmar) return false;
    confirmarDescarte(function () { encerrar(); RW.painel.fechar(); });
    return true;
  }
  function encerrar() {
    if (aberto && aberto.montado && V()) V().encerrar();
    aberto = null;
  }

  /* ---------- na Escala: o formulário (com o motivo) vai para o rascunho dela ---------- */
  function mudouNaEscala() {
    if (!aberto || !aberto.montado || !aberto.escala) return;
    var e = V().estado();
    e.motivo = aberto.motivo ? aberto.motivo.valor() : null;
    aberto.escala.aoMudar(e, aberto.plano);
  }
  function aplicar(e) {
    if (!aberto || !aberto.montado || !e) return;
    V().aplicar(e);
    if (aberto.motivo) aberto.motivo.definir(e.motivo);
  }

  /* ---------- montar: a aba em modo Editar e o rodapé Cancelar · Salvar (na Escala, sem rodapé) ---------- */
  function montar(plano) {
    var corpo = RW.painel.corpo(), rodape = RW.painel.rodape(), esc = aberto.escala, bSalvar = null;
    corpo.textContent = '';
    rodape.textContent = '';
    aberto.admin = !plano.participa;
    aberto.plano = plano;
    if (!esc) {
      var frag = document.getElementById('tpl-troca-editar-acoes').content.cloneNode(true);
      bSalvar = frag.querySelector('[data-acao="salvar"]');
      frag.querySelector('[data-acao="cancelar"]').addEventListener('click', cancelar);
      bSalvar.addEventListener('click', function () { V().enviar(bSalvar); });
      rodape.appendChild(frag);
    }
    rodape.classList.toggle('oculto', !!esc);
    aberto.montado = true;
    var inicial = esc ? esc.estado(plano) : null;
    V().montar({
      corpo: corpo,
      editar: {
        registroId: aberto.troca.registro_id, plano: plano, admin: aberto.admin, botao: bSalvar, aoEnviar: aoEnviar,
        aoMudarDias: aberto.aoMudarDias,
        /* o militar que muda trocas aprovadas (ou uma alteração que espera) propõe: as de antes valem até a aprovação */
        alteracao: !aberto.admin && (aberto.troca.status === 'aprovada' || !!aberto.troca.original),
        escala: esc ? { estado: inicial, aoMudar: mudouNaEscala, lerDias: esc.lerDias } : null
      }
    });
    aberto.motivo = RW.trocasSituacao ? RW.trocasSituacao.motivoAlteracao(corpo, aberto.troca, null, esc ? mudouNaEscala : null) : null;
    if (inicial && aberto.motivo) aberto.motivo.definir(inicial.motivo);
  }

  /* ---------- abrir: lê o plano que vale hoje e monta ---------- */
  function abrir(troca, opcoes) {
    if (!RW.painel || !troca || !V()) return;
    opcoes = opcoes || {};
    if (!guardaLigado && RW.guardaSaida && RW.guardaSaida.registrar) { RW.guardaSaida.registrar(temMudanca); guardaLigado = true; }
    encerrar();
    var corpo = RW.painel.corpo(), rodape = RW.painel.rodape(), carregando = RW.painel.criarCarregando();
    corpo.textContent = '';
    if (carregando) corpo.appendChild(carregando);
    rodape.textContent = '';
    rodape.classList.add('oculto');
    var meu = aberto = { troca: troca, admin: false, aoSalvar: opcoes.aoSalvar, aoCancelar: opcoes.aoCancelar || null,
                         aoMudarDias: opcoes.aoMudarDias || null, escala: opcoes.escala || null, plano: null, montado: false };
    RW.painel.segurar(RW.trocasDados.variasPlano(troca.registro_id)).then(function (r) {
      if (aberto !== meu) return;
      if (r && r.ok) { montar(r); return; }
      voltarParaLeitura();
      if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: (r && r.erro) || M().falhaAcao });
    }).catch(function () {
      if (aberto !== meu) return;
      voltarParaLeitura();
      if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: RW.mensagens.geral.semConexao });
    });
  }

  RW.trocasVariasEditar = { abrir: abrir, guardaFechar: guardaFechar, encerrar: encerrar, aplicar: aplicar };
})();
