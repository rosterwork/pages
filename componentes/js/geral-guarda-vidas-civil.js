/* ============================================================
   GUARDA-VIDAS CIVIL — o cadastro do guarda-vidas civil (painel direito)
   O mesmo código na Op. Verão e na página Usuários. Cadastrar (o nome
   completo e, se tiver, o RG e o CPF) e, num cadastrado, mudar ou
   Remover do cadastro (os dias em que ele já trabalhou ficam). O
   guarda-vidas civil não tem login e não é militar
   (guarda_vidas_civis_salvar → Histórico → resumo).
   Os moldes ficam no index.html (#tpl-guarda-vidas-civil-form e
   -acoes); os botões vão no rodapé do shell (#painel-rodape). O
   Salvar fica desligado até o nome certo, o RG preenchido com 8, 9 ou
   11 números (o RG é como o SYSBM acha o guarda-vidas; sem ele, a
   pessoa fica de fora do Lançar no SYSBM) e o CPF preenchido
   conferido e, com mais de uma companhia para escolher, até a
   companhia. Só o administrador da companhia abre (quem chama confere).
   RosterWork.guardaVidasCivil.abrir({ unidade, nome, companhias,
   subtitulo, pagina, civil, aoMudar, aoFechar }).
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var sujo = false;          // o formulário aberto tem o que salvar
  var guardaLigada = false;

  function msg() { return RW.mensagens.guardaVidasCivil; }
  function digitos(v) { return RW.campos.soDigitos(v || ''); }

  /* fecha perguntando antes, se tem o que salvar */
  function tentarFechar() {
    if (!sujo) { RW.painel.fechar(); return; }
    RW.confirmar({
      tipo: 'aviso', mensagem: RW.mensagens.edicao.sairSemSalvar,
      textoConfirmar: RW.mensagens.botoes.descartar, textoCancelar: RW.mensagens.botoes.continuarEditando,
      aoConfirmar: function () { sujo = false; RW.painel.fechar(); }
    });
  }

  /* opcoes = { unidade (a companhia), nome (o nome dela), companhias ([{ id, nome }]: com mais de uma, o cadastro novo
     pergunta a companhia, no lugar de unidade e nome), subtitulo (o texto embaixo do título), pagina (a do resumo),
     civil ({ id, nome_completo, rg, cpf } ou nada, para cadastrar), aoMudar(civilId), aoFechar() } */
  function abrir(opcoes) {
    var civil = opcoes.civil || null;
    var escolher = !civil && (opcoes.companhias || []).length > 1;
    var unidade = escolher ? null : opcoes.unidade;
    sujo = false;
    RW.painel.abrir({
      titulo: civil ? msg().tituloMudar : msg().tituloNovo,
      subtitulo: escolher ? '' : opcoes.subtitulo,
      aoFechar: function () { sujo = false; if (opcoes.aoFechar) opcoes.aoFechar(); },
      aoTentarFechar: function () { if (!sujo) return false; tentarFechar(); return true; }
    });
    var corpo = RW.painel.corpo(), rodape = RW.painel.rodape();
    corpo.appendChild(RW.tpl('tpl-guarda-vidas-civil-form'));
    rodape.appendChild(document.getElementById('tpl-guarda-vidas-civil-acoes').content.cloneNode(true));
    rodape.classList.remove('oculto');

    var campo = function (nome) { return corpo.querySelector('[data-civil="' + nome + '"]'); };
    var botao = function (nome) { return rodape.querySelector('[data-civil="' + nome + '"]'); };
    var nome = campo('nome'), rg = campo('rg'), cpf = campo('cpf');
    var gravar = botao(civil ? 'salvar' : 'cadastrar');
    botao('cadastrar').classList.toggle('oculto', !!civil);
    botao('salvar').classList.toggle('oculto', !civil);
    campo('remover-caixa').classList.toggle('oculto', !civil);

    /* a companhia, só quando há mais de uma para escolher (nada marcado: o Cadastrar espera a escolha) */
    campo('companhia-caixa').classList.toggle('oculto', !escolher);
    if (escolher) {
      RW.campos.popularOpcoes(campo('companhias'), opcoes.companhias.map(function (c) { return { rotulo: c.nome, valor: String(c.id) }; }));
      RW.campos.ligarSelecao(campo('companhia'), function (valor) { unidade = Number(valor) || null; conferir(); });
    }

    RW.campos.ligarNome(nome);
    RW.campos.ligarMascara(rg, RW.campos.mascararRg);
    RW.campos.ligarMascara(cpf, RW.campos.mascararCpf);
    var antes = civil ? { nome: civil.nome_completo, rg: civil.rg || '', cpf: civil.cpf || '' } : { nome: '', rg: '', cpf: '' };
    nome.value = antes.nome;
    rg.value = antes.rg ? RW.campos.mascararRg(antes.rg) : '';
    cpf.value = antes.cpf ? RW.campos.mascararCpf(antes.cpf) : '';

    /* certo: o nome com 3 letras ou mais; o RG (obrigatório) com 8, 9 ou 11 números; o CPF, se preenchido, com os dígitos certos */
    function valores() { return { nome: nome.value.trim().replace(/\s+/g, ' '), rg: digitos(rg.value), cpf: digitos(cpf.value) }; }
    function conferir() {
      var v = valores();
      var rgOk = !v.rg || [8, 9, 11].indexOf(v.rg.length) >= 0;   // o RG é opcional (sem ele, fica de fora do SYSBM)
      var cpfOk = !v.cpf || RW.validacoes.validarCpf(v.cpf);
      sujo = v.nome !== antes.nome || v.rg !== antes.rg || v.cpf !== antes.cpf;
      gravar.disabled = !(sujo && unidade && v.nome.length >= 3 && rgOk && cpfOk);
    }
    [nome, rg, cpf].forEach(function (c) { c.addEventListener('input', conferir); });
    conferir();
    nome.focus();

    /* grava (o cadastro novo, a mudança ou a remoção) e, no fim, o resumo */
    function enviar(corpoCivil, quem) {
      var espera = RW.etapas.acao('guardaVidasCivil', { remover: !!corpoCivil.remover }, { doServidor: 1, botao: quem, atraso: true });
      RW.rpc('guarda_vidas_civis_salvar', { p_unidade: unidade, p_civil: corpoCivil }).then(function (r) {
        espera.parar();
        if (!r || !r.success) { RW.avisar({ tipo: 'erro', mensagem: (r && r.error) || RW.mensagens.geral.falhaServidor }); return; }
        sujo = false;
        RW.painel.fechar();
        if (opcoes.aoMudar) opcoes.aoMudar(r.civil && r.civil.id);
        if (r.log && RW.resumo) RW.resumo.abrirModal(r.log, { pagina: opcoes.pagina });
      }, function () {
        espera.parar();
        RW.avisar({ tipo: 'erro', mensagem: RW.mensagens.geral.semConexao });
      });
    }

    gravar.addEventListener('click', function () {
      if (gravar.disabled) return;
      var v = valores();
      enviar({ id: civil ? civil.id : null, nome_completo: v.nome, rg: v.rg, cpf: v.cpf }, gravar);
    });
    botao('cancelar').addEventListener('click', tentarFechar);
    campo('remover').addEventListener('click', function () {
      RW.confirmar({
        tipo: 'aviso', mensagem: msg().removerConfirmar(civil.nome_completo),
        textoConfirmar: RW.mensagens.botoes.remover, textoCancelar: RW.mensagens.botoes.cancelar, confirmarPerigo: true,
        aoConfirmar: function () { enviar({ id: civil.id, remover: true }, campo('remover')); }
      });
    });

    if (!guardaLigada && RW.guardaSaida) {
      RW.guardaSaida.registrar(function () { return sujo; });
      guardaLigada = true;
    }
  }

  RW.guardaVidasCivil = { abrir: abrir };
})();
