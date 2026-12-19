/* ============================================================
   USUÁRIOS — aba Administradores (RosterWork.usuariosAdministradores)
   A lista completa do efetivo (a mesma árvore do Efetivo) com o papel
   de cada militar, onde ele vale e o resumo dos avisos que recebe;
   quem não tem papel fica em branco. Clicar no militar que se pode
   mudar abre o bloco no lugar da linha (a própria linha no alto) com o
   Papel, só as opções que o banco devolve para ele, e os avisos
   (usuarios-administradores-avisos.js). Fecham: o clique na linha de
   novo e o clique fora, com a escolha no rascunho, e o Esc, que desiste
   do que mudou nele desde que abriu.
   Na própria linha, o papel fica travado e só os avisos mudam. A
   escolha fica no rascunho, a lista já mostra o resultado e só o
   Salvar do rodapé largo grava (administradores_salvar, tudo ou
   nada), abrindo o resumo. O usuarios.js empresta a árvore, a busca,
   a ordem, os graus e a contagem do título (ctx); aqui fica só o que
   é desta aba.
   ============================================================ */
(function () {
  'use strict';

  var RW = window.RosterWork = window.RosterWork || {};

  var ctx = null;            // o que o usuarios.js empresta: { atualizar, busca, ordenar, arvoreDeGraus, contar }
  var raiz = null;           // o conteúdo da página Usuários
  var ativa = false;         // esta é a aba à vista
  var filtros = null;
  var dados = {};            // cpf -> { papel, rotulo, unidade_id, vale_para, avisos, proprio, pode_definir, opcoes }
  var lidoTexto = null;      // a última resposta do banco, para não redesenhar à toa
  var rascunho = {};         // cpf -> { papel, avisos } escolhidos e ainda não salvos
  var aberta = null;         // o bloco aberto: { linha, caixa, cpf, antes (o rascunho dele ao abrir), desligar (o clique fora) }
  var token = 0;             // latest-wins: a resposta de uma leitura antiga é ignorada

  function el(seletor) { return raiz ? raiz.querySelector(seletor) : null; }

  function A() { return RW.usuariosAdministradoresAvisos; }

  /* ---------- o papel e os avisos de cada militar ---------- */
  function papelGravado(cpf) { return (dados[cpf] && dados[cpf].papel) || 'nenhum'; }

  function papelAtual(cpf) { return rascunho[cpf] ? rascunho[cpf].papel : papelGravado(cpf); }

  /* o papel novo começa com todos os avisos */
  function todosOsAvisos() { return { unidades: null, assuntos: null }; }

  function avisosGravados(cpf) { return (dados[cpf] && dados[cpf].avisos) || todosOsAvisos(); }

  /* o rótulo, onde vale e a unidade de um papel do militar: o gravado ou uma das opções dele */
  function descrever(cpf, papel) {
    var d = dados[cpf] || {};
    if (papel === 'nenhum') return null;
    return papel === d.papel ? d : (d.opcoes || []).filter(function (o) { return o.papel === papel; })[0] || null;
  }

  function pintarLinha(linha, cpf) {
    var papel = descrever(cpf, papelAtual(cpf));
    var avisos = rascunho[cpf] ? rascunho[cpf].avisos : avisosGravados(cpf);
    linha.querySelector('[data-papel-texto]').textContent = papel ? papel.rotulo : '';
    linha.querySelector('[data-vale]').textContent = papel ? (papel.vale_para || '') : '';
    linha.querySelector('[data-avisos-resumo]').textContent = papel ? A().resumo(papel.unidade_id, avisos) : '';
  }

  /* os administradores, com o gravado (antes) e o que está na tela (depois), para saber quem mais recebe cada aviso */
  function administradores() {
    function estado(cpf, papel, avisos) {
      var d = descrever(cpf, papel);
      return d ? { papel: papel, raiz: d.unidade_id, avisos: avisos } : null;
    }
    return Object.keys(dados).map(function (cpf) {
      var antes = estado(cpf, papelGravado(cpf), avisosGravados(cpf));
      return { cpf: cpf, antes: antes, depois: rascunho[cpf] ? estado(cpf, rascunho[cpf].papel, rascunho[cpf].avisos) : antes };
    });
  }

  /* ---------- o rodapé largo: aparece só com alteração e só nesta aba ---------- */
  function mudancas() { return Object.keys(rascunho).length; }

  function atualizarRodape() {
    var n = mudancas();
    var texto = el('#administradores-mudancas');
    if (texto) texto.textContent = n ? RW.mensagens.escala.alteracoesNaoSalvas(n) : '';
    var rodape = el('#administradores-rodape');
    if (rodape) rodape.classList.toggle('oculto', !n || !ativa);
  }

  /* ---------- o bloco aberto no lugar da linha ---------- */
  function fechar(devolverFoco) {
    if (!aberta) return;
    var atual = aberta;
    aberta = null;
    atual.desligar();
    /* a lista pode ter sido redesenhada com o bloco aberto (busca, filtros): aí não há o que devolver */
    atual.linha.setAttribute('aria-expanded', 'false');
    if (!atual.caixa.isConnected) return;
    atual.caixa.replaceWith(atual.linha);
    if (devolverFoco) atual.linha.focus({ preventScroll: true });
  }

  /* o Esc: o que mudou no bloco desde que ele abriu sai do rascunho, e o foco volta à linha */
  function desistir() {
    if (aberta.antes) rascunho[aberta.cpf] = aberta.antes;
    else delete rascunho[aberta.cpf];
    pintarLinha(aberta.linha, aberta.cpf);
    atualizarRodape();
    fechar(true);
  }
  /* com a lista de um campo aberta, o Esc fecha só ela (geral-dropdown.js) */
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape' || ev.defaultPrevented || !aberta || !aberta.caixa.isConnected) return;
    if (document.querySelector('.modal-veu--aberto, .dropdown--aberto')) return;
    ev.preventDefault();
    desistir();
  });

  /* a nota do papel escolhido (o Usuário não tem nota) */
  function pintarNota(nota, papel) {
    Array.prototype.forEach.call(nota.querySelectorAll('[data-nota-papel]'), function (texto) {
      texto.classList.toggle('oculto', texto.getAttribute('data-nota-papel') !== papel);
    });
    nota.classList.toggle('oculto', papel === 'nenhum');
  }

  /* a escolha vai para o rascunho (igual ao gravado sai dele), e a linha, o rodapé e a nota amarela acompanham */
  function guardar(cpf, papel, avisos) {
    if (papel === papelGravado(cpf) && JSON.stringify([avisos.unidades, avisos.assuntos]) ===
        JSON.stringify([avisosGravados(cpf).unidades, avisosGravados(cpf).assuntos])) delete rascunho[cpf];
    else rascunho[cpf] = { papel: papel, avisos: avisos };
    pintarLinha(aberta.linha, cpf);
    pintarSemNinguem(cpf);
    atualizarRodape();
  }

  /* o que fica sem ninguém da companhia com a mudança deste militar */
  function pintarSemNinguem(cpf) {
    var nota = aberta.caixa.querySelector('[data-avisos-ninguem]');
    var frase = rascunho[cpf] ? A().semNinguem(cpf, administradores()) : '';
    nota.querySelector('.nota-texto').textContent = frase;
    nota.classList.toggle('oculto', !frase);
  }

  /* o que depende do papel na tela: a nota dele e os avisos, com as unidades da área dele (o Usuário não recebe avisos) */
  function pintarPapel(cpf) {
    var papel = papelAtual(cpf), descricao = descrever(cpf, papel);
    var lugar = aberta.caixa.querySelector('[data-avisos-lugar]');
    pintarNota(aberta.caixa.querySelector('[data-papel-nota]'), papel);
    lugar.textContent = '';
    lugar.classList.toggle('oculto', !descricao);
    if (!descricao) return;
    lugar.appendChild(A().montar(descricao.unidade_id, rascunho[cpf] ? rascunho[cpf].avisos : avisosGravados(cpf), function (avisos) {
      guardar(cpf, papel, avisos);
    }));
  }

  function abrir(linha, cpf) {
    var mesma = aberta && aberta.linha === linha;
    fechar(mesma);
    if (mesma) return;
    var caixa = RW.tpl('tpl-administradores-caixa');
    if (!caixa) return;
    aberta = { linha: linha, caixa: caixa, cpf: cpf, antes: rascunho[cpf],
      desligar: RW.caixaFlutuante.blocoAberto(caixa, function () { fechar(false); }) };

    /* só as opções que quem está logado pode dar a este militar; a atual já marcada. Na própria linha, o papel travado */
    var proprio = !!dados[cpf].proprio;
    var opcoes = proprio ? [papelAtual(cpf)] : (dados[cpf].opcoes || []).map(function (o) { return o.papel; });
    var campo = caixa.querySelector('.campo-selecao');
    Array.prototype.forEach.call(caixa.querySelectorAll('.dropdown-item'), function (item) {
      if (opcoes.indexOf(item.getAttribute('data-valor')) < 0) item.remove();
    });
    RW.campos.mostrarSelecao(campo, papelAtual(cpf));
    campo.disabled = proprio;
    caixa.querySelector('[data-papel-proprio]').classList.toggle('oculto', !proprio);
    RW.campos.ligarSelecao(campo, function (papel) {
      RW.campos.mostrarSelecao(campo, papel);
      if (papel === papelAtual(cpf)) return;
      /* o papel novo começa com todos os avisos; de volta ao gravado, os avisos dele */
      guardar(cpf, papel, papel === papelGravado(cpf) ? avisosGravados(cpf) : todosOsAvisos());
      pintarPapel(cpf);
    });
    pintarPapel(cpf);
    pintarSemNinguem(cpf);

    linha.replaceWith(caixa);
    caixa.querySelector('.usuarios-caixa-topo').prepend(linha);
    linha.setAttribute('aria-expanded', 'true');
    linha.focus({ preventScroll: true });
  }

  /* ---------- a lista ---------- */
  function passa(pessoa) {
    if (!filtros) return true;
    if (!filtros.passa('graus', pessoa.grau_nome)) return false;
    return filtros.passa('papel', papelAtual(pessoa.usuario_id) === 'nenhum' ? 'sem' : 'com');
  }

  function montarLinha(pessoa, busca) {
    var cpf = pessoa.usuario_id;
    var linha = RW.tpl('tpl-administradores-linha');
    if (!linha) return null;
    linha.querySelector('[data-grad]').textContent = pessoa.grau_abreviacao || '';
    linha.querySelector('[data-guerra]').textContent = pessoa.nome_de_guerra || '';
    pintarLinha(linha, cpf);
    if (busca === 'marcar') linha.classList.add('linha-militar--marcada');
    if (busca === 'marcar' || busca === 'casa') linha.classList.add('busca-achado');   // o que o Enter da busca percorre (geral-busca.js)
    /* só abre quem se pode mudar e a própria linha (os avisos): fora da área e acima do nível ficam só para ler */
    if (dados[cpf] && (dados[cpf].pode_definir || dados[cpf].proprio)) {
      linha.classList.add('linha-militar--clicavel');
      linha.setAttribute('role', 'button');
      linha.setAttribute('tabindex', '0');
      linha.setAttribute('aria-expanded', 'false');
      linha.addEventListener('click', function () { abrir(linha, cpf); });   // Enter e Espaço: geral-teclado.js
    }
    return linha;
  }

  function renderConteudo(container, unidade, pessoas) {
    var bloquinho = RW.tpl('tpl-arvore-bloquinho');
    if (!bloquinho) return;
    var adicionou = 0;
    ctx.ordenar(pessoas).forEach(function (pessoa) {
      if (!passa(pessoa)) return;
      var busca = ctx.busca(pessoa);
      if (busca === 'esconder') return;
      var linha = montarLinha(pessoa, busca);
      if (!linha) return;
      bloquinho.appendChild(linha);
      ctx.contar();
      adicionou++;
    });
    /* a unidade tem militares, mas nenhum passou pelos filtros atuais */
    if (pessoas.length && !adicionou) {
      var vazio = RW.tpl('tpl-usuario-vazio');
      if (vazio) bloquinho.appendChild(vazio);
    }
    if (pessoas.length) container.appendChild(bloquinho);
  }

  function aoRenderizar(pessoas) {
    if (filtros && ctx) filtros.definir('graus', ctx.arvoreDeGraus(pessoas || []));
  }

  /* ---------- ler e gravar ---------- */

  /* lê os papéis; os nomes já estão na tela, e a lista só redesenha se a resposta mudou */
  function carregar() {
    var meu = ++token;
    return Promise.all([
      RW.apiFetch('/rest/v1/rpc/administradores_listar', { metodo: 'POST', corpo: {} })
        .then(function (resp) { return resp.ok ? resp.text() : null; }),
      A().carregar()
    ])
      .then(function (respostas) {
        if (meu !== token) return;
        var texto = respostas[1] ? respostas[0] : null;   // sem as unidades não há como mostrar os avisos
        if (texto == null) {
          if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: RW.falha.frase(RW.mensagens.geral.falhaCarregar) });
          return;
        }
        if (texto === lidoTexto) return;
        lidoTexto = texto;
        dados = {};
        (JSON.parse(texto) || []).forEach(function (d) { dados[d.cpf] = d; });
        if (ativa) ctx.atualizar();
      })
      .catch(function () {
        if (meu !== token) return;
        if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: RW.mensagens.geral.semConexao });
      });
  }

  /* os avisos de quem salvou podem ter mudado (os dele ou os que ficaram sem ninguém): a sessão, o sino e o número do menu */
  function atualizarSessao() {
    RW.rpc('fn_perfil_usuario', { p_email: '' }).then(function (p) {
      if (p && p.ok) RW.sessao.guardarAdministracao(p.administracao);
    }, function () { /* sem conexão: vale a da entrada */ });
    if (RW.avisosSino) RW.avisosSino.recarregar();
  }

  function salvar() {
    var botao = el('#administradores-salvar');
    /* só o que mudou: o papel, os avisos ou os dois */
    var lista = Object.keys(rascunho).map(function (cpf) {
      var item = { cpf: cpf, avisos: rascunho[cpf].avisos };
      if (rascunho[cpf].papel !== papelGravado(cpf)) item.papel = rascunho[cpf].papel;
      return item;
    });
    if (!lista.length) return;
    /* os pontinhos no botão na hora e o cartão das etapas só se passar de 1,5 s */
    var espera = RW.etapas.acao('administradoresSalvar', null, { doServidor: 1, botao: botao, atraso: true });
    function parar() { espera.parar(); }
    RW.apiFetch('/rest/v1/rpc/administradores_salvar', { metodo: 'POST', corpo: { p_mudancas: lista } })
      .then(function (resp) { return resp.ok ? resp.json() : { _falha: 'servidor' }; })
      .then(function (r) {
        parar();
        if (r && r.success) {
          rascunho = {};
          fechar(false);
          atualizarRodape();
          if (r.log && RW.resumo) RW.resumo.abrirModal(r.log, { pagina: 'Usuários' });
          carregar();
          atualizarSessao();
          return;
        }
        var mensagem = (r && !r._falha && r.error) || RW.mensagens.geral.falhaServidor;
        if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: mensagem });
      })
      .catch(function () {
        parar();
        if (RW.avisar) RW.avisar({ tipo: 'erro', mensagem: RW.mensagens.geral.semConexao });
      });
  }

  function cancelar() {
    rascunho = {};
    fechar(false);
    atualizarRodape();
    ctx.atualizar();
  }

  /* ---------- a página ---------- */

  /* a página trocou de aba: nesta, os Filtros e o rodapé aparecem e os papéis são lidos de novo; o rascunho fica
     guardado até voltar (quem redesenha a lista é o usuarios.js) */
  function mostrar(nome) {
    ativa = nome === 'administradores';
    fechar(false);
    if (filtros) filtros.mostrar(ativa);
    atualizarRodape();
    if (ativa) carregar();
    else token++;
  }

  /* a navegação abriu a página (só para o administrador): os Filtros desta aba e o rodapé */
  function iniciar(conteudo, emprestado) {
    raiz = conteudo;
    ctx = emprestado;
    ativa = false;
    dados = {};
    lidoTexto = null;
    rascunho = {};
    aberta = null;
    token++;
    var caixa = el('#administradores-filtros');
    filtros = (caixa && RW.filtros) ? RW.filtros.criar(caixa, {
      aoMudar: function () { if (ativa) { fechar(false); ctx.atualizar(); } },
      guardar: 'usuarios-administradores'
    }) : null;
    if (filtros) {
      filtros.definir('papel', [{ rotulo: 'Administradores', valor: 'com' }, { rotulo: 'Usuários', valor: 'sem' }]);
      filtros.mostrar(false);
    }
    var botaoSalvar = el('#administradores-salvar');
    if (botaoSalvar && !botaoSalvar.dataset.ligado) {
      botaoSalvar.dataset.ligado = '1';
      botaoSalvar.addEventListener('click', salvar);
    }
    var botaoCancelar = el('#administradores-cancelar');
    if (botaoCancelar && !botaoCancelar.dataset.ligado) {
      botaoCancelar.dataset.ligado = '1';
      botaoCancelar.addEventListener('click', cancelar);
    }
  }

  /* o navegador avisa ao fechar/recarregar/sair com mudança não salva */
  if (RW.guardaSaida && RW.guardaSaida.registrar) {
    RW.guardaSaida.registrar(function () {
      var rodape = el('#administradores-rodape');
      return !!rodape && document.body.contains(rodape) && mudancas() > 0;
    });
  }

  RW.usuariosAdministradores = {
    iniciar: iniciar, mostrar: mostrar, ativa: function () { return ativa; },
    renderConteudo: renderConteudo, aoRenderizar: aoRenderizar
  };
})();
