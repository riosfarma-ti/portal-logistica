// Dados compartilhados por todas as páginas
module.exports = {
  modulos: {
    acesso: { nome: 'Acesso e navegação', acesso: 'Público (login) / usuário autenticado' },
    nfd: { nome: 'Devolução a fornecedores (NFD)', acesso: 'Usuário com módulo NFD ou master' },
    cli: { nome: 'Devolução de clientes', acesso: 'Usuário com módulo CLI ou master' },
    emb: { nome: 'Controle de embalagens (Isopor · Caixa · Fita/Etiqueta)', acesso: 'Usuário com o módulo EMB_1, EMB_2 ou EMB_3 correspondente, ou master' },
    ag: { nome: 'Agendamento de recebimento', acesso: 'Usuário com módulo AG ou master' },
    rh: { nome: 'Gestão de pessoas', acesso: 'Usuário com módulo RH ou master' },
    admin: { nome: 'Administração', acesso: 'Somente perfil MASTER' },
  },

  // Tokens presentes em toda página do AppShell
  tokensGlobais: [
    'color.neutral.background', 'color.neutral.surface', 'color.neutral.border', 'color.neutral.text', 'color.neutral.text-muted',
    'color.brand.primary', 'color.brand.primary-hover', 'color.brand.accent', 'color.brand.focus',
    'typography.font-family', 'typography.h1', 'typography.eyebrow', 'radius.xl', 'layout.sidebar-width', 'layout.header-height', 'layout.main-padding',
  ],

  qaBase: [
    'Acessível por teclado: ordem de Tab lógica, foco visível (outline 3px #ed9c48), Esc fecha dialogs e devolve o foco ao gatilho.',
    'Contraste AA: texto pequeno em laranja usa #b8520a; texto branco em botão primário usa fundo #b8520a ou texto ≥ 14px bold com verificação.',
    'Todo input tem <label> associado; obrigatórios marcados com * e aria-required; erros ligados por aria-describedby.',
    'Ícones decorativos com aria-hidden; botões só com ícone têm aria-label.',
    'Datas em dd/mm/aaaa e valores em R$ 1.234,56 (Intl pt-BR); números com separador de milhar.',
    'Estados de carregando (Skeleton), vazio (EmptyState) e erro (Alert) implementados.',
    'Responsivo em 1440, 1100, 760 e 375px sem rolagem horizontal fora das tabelas.',
    'Acesso negado (sem o módulo) redireciona para a Home com toast explicativo; sessão expirada volta ao login.',
    'Toda escrita gera registro com usuário e data (auditoria) e mostra toast de confirmação.',
    'prefers-reduced-motion desliga transições.',
  ],
};
