/* ============================================================
   SESSÃO — dados do usuário logado (lê o sessionStorage)
   Fonte única para o perfil (rosterwork_user), o CPF, se é
   administrador, onde ele pode administrar e o que chega para ele.
   API: RosterWork.sessao.perfil() / .cpf() / .ehAdmin() /
        .podeAdministrar(nivel, unidadeId) / .temPapel(nivel) /
        .acompanha(unidadeId, assunto) / .guardarAdministracao(adm)
   ============================================================ */
(function () {
  'use strict';
  window.RosterWork = window.RosterWork || {};

  /* os papéis, do menor para o maior: quem tem um nível pode o que os de baixo podem */
  var NIVEIS = ['pelotao', 'companhia', 'bbm', 'crbm', 'geral'];   // a mesma ordem do banco (_admin_nivel); 'pelotao' não é papel: é o nível que qualquer administrador tem

  /* o nível do papel; na sessão aberta antes de o papel de pelotão sair, ele vale como o de companhia até o próximo login */
  function nivelDoPapel(papel) { return NIVEIS.indexOf(papel === 'pelotao' ? 'companhia' : papel); }

  function perfil() {
    try { return JSON.parse(sessionStorage.getItem('rosterwork_user')); }
    catch (e) { return null; }
  }
  function cpf() { var u = perfil(); return u && u.cpf ? u.cpf : null; }
  function ehAdmin() { var u = perfil(); return !!(u && u.is_administrador); }
  function ehProgramador() { var u = perfil(); return !!(u && u.is_programador); }

  /* as unidades com estágio em vigor ou marcado na companhia dele ou na área que ele administra (o perfil); a página
     Estágios lê de novo ao abrir e guarda a lista nova (js/estagios.js) */
  function estagioUnidades() { var u = perfil(); return (u && u.estagio_unidades) || []; }
  function guardarEstagioUnidades(lista) { guardarNoPerfil('estagio_unidades', lista || []); }

  /* o papel e os avisos, lidos de novo quando a aba Administradores salva (js/usuarios-administradores.js) */
  function guardarAdministracao(adm) { guardarNoPerfil('administracao', adm); }

  function guardarNoPerfil(campo, valor) {
    var u = perfil();
    if (!u) return;
    u[campo] = valor;
    try { sessionStorage.setItem('rosterwork_user', JSON.stringify(u)); } catch (e) { /* sem o armazenamento, vale no próximo login */ }
  }

  /* o papel tem o nível pedido e a unidade está na área dele? (a mesma régua do banco, que confere de novo).
     Sessão aberta antes de o login trazer a área: vale o "é administrador" até o próximo login */
  function podeAdministrar(nivel, unidadeId) {
    var u = perfil();
    if (!u) return false;
    var adm = u.administracao;
    if (adm === undefined || (adm && !adm.unidades)) return !!u.is_administrador;
    if (!adm || NIVEIS.indexOf(nivel) < 0 || nivelDoPapel(adm.papel) < NIVEIS.indexOf(nivel)) return false;
    return adm.unidades.indexOf(Number(unidadeId)) >= 0;
  }

  /* o papel chega ao nível pedido, em alguma área? (para o que é da página inteira: menu, abas, botões de criar) */
  function temPapel(nivel) {
    var u = perfil();
    if (!u) return false;
    var adm = u.administracao;
    if (adm === undefined || (adm && !adm.unidades)) return !!u.is_administrador;
    return !!adm && NIVEIS.indexOf(nivel) >= 0 && nivelDoPapel(adm.papel) >= NIVEIS.indexOf(nivel);
  }

  /* este assunto da unidade chega para ele (selos e notas de lembrete)? As unidades e os assuntos marcados nos avisos dele
     (a mesma régua do banco, _admin_avisos: troca, folga, dados, fora_escala, volta ou extra). Sessão aberta antes de o
     login trazer os avisos: vale o que ela tem (acompanha) ou a área */
  function acompanha(unidadeId, assunto) {
    var u = perfil();
    if (!u) return false;
    var adm = u.administracao;
    if (adm === undefined || (adm && !adm.unidades)) return !!u.is_administrador;
    if (!adm) return false;
    return ((adm.avisos && adm.avisos[assunto]) || adm.acompanha || adm.unidades).indexOf(Number(unidadeId)) >= 0;
  }

  window.RosterWork.sessao = { perfil: perfil, cpf: cpf, ehAdmin: ehAdmin, ehProgramador: ehProgramador,
    podeAdministrar: podeAdministrar, temPapel: temPapel, acompanha: acompanha, estagioUnidades: estagioUnidades,
    guardarEstagioUnidades: guardarEstagioUnidades, guardarAdministracao: guardarAdministracao };
})();
