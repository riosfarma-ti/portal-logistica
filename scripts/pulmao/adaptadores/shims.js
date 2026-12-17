/* Portal — Estoque e Pulmão: login, nuvem e tema vêm do portal.
 * O módulo não tem contas próprias: o usuário é o do portal. A sincronização é feita pelo portal
 * (as chaves riosfarma.pulmao.*), por isso a "nuvem" própria do sistema original fica desligada. */
(function (g) {
  'use strict';
  const RF = (g.PRF = g.PRF || {});

  const portalUser = () => { const u = g.RF && g.RF.user; return u ? String(u.nome || u.login || '') : ''; };

  RF.auth = {
    current: () => portalUser() || 'Usuário do portal',
    isMobile: () => false,
    login: async () => {},
    logout() {},
    findUser: (name) => ({ username: name || portalUser(), role: '' }),
    changePassword: async () => { throw new Error('A senha é a do acesso ao portal.'); },
    hashPassword: async () => ({}),
    verify: async () => false,
  };

  RF.cloud = {
    configured: () => false,
    info: () => ({ estado: 'desligado', msg: '' }),
    feitosInfo: () => ({}),
    onStatus() {},
    watch() {},
    push: async () => {},
    pull: async () => ({ atualizado: false }),
    syncFeitos: async () => ({ mudou: false }),
    connect: async () => { throw new Error('No portal os dados já são salvos na nuvem.'); },
    disconnect() {},
  };

  RF.theme = { THEMES: { vivo: 'Padrão do portal' }, get: () => 'vivo', apply() {}, init() {} };
})(window);
