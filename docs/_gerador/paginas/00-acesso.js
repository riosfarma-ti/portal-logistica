module.exports = [
{
  id: 'auth-setup', modulo: 'acesso', rota: '/setup', acesso: 'Público, somente quando não existe nenhum usuário',
  titulo: 'Primeiro acesso', eyebrow: '—', descricao: 'Crie o usuário master. Ele poderá cadastrar e gerenciar os demais usuários.',
  prd: {
    objetivo: 'Inicializar o sistema criando o primeiro usuário com perfil MASTER e acesso a todos os módulos.',
    problema: 'Sem um administrador inicial ninguém consegue liberar módulos para a equipe.',
    usuarios: ['Responsável pela logística que instala o portal pela primeira vez.'],
    requisitos: [
      'Exibir a tela somente se `User.count() === 0`; caso contrário redirecionar para `/login`.',
      'Campos: Nome completo, Usuário, Senha, Confirmar senha, checkbox "Mostrar senha".',
      'Criar o usuário com perfil MASTER, todos os módulos e ativo, e já abrir a sessão.',
      'Após criar, ir para a Home (`/`).',
    ],
    regras: [
      'Usuário: 3 a 40 caracteres, apenas `a-z 0-9 . _ -`, convertido para minúsculas.',
      'Senha: mínimo 6 caracteres; confirmação deve ser idêntica.',
      'Hash de senha com argon2id no servidor (nunca trafegar ou guardar a senha pura).',
      'Operação idempotente: se dois navegadores enviarem ao mesmo tempo, só o primeiro cria (transação com verificação de contagem).',
    ],
    naoObjetivos: ['Recuperação de senha por e-mail.'],
    metricas: ['Setup concluído em menos de 1 minuto.', 'Zero sistemas sem master ativo.'],
  },
  models: ['User', 'Session'],
  operacoes: ['prisma.user.count()', 'prisma.user.create({ data: { nome, login, passwordHash, perfil: "MASTER", modulos: [todos] } })', 'prisma.session.create(...)'],
  fluxo: `flowchart TD
  A["Abrir o portal"] --> B{"Existe algum usuário?"}
  B -->|"Sim"| L["Redirecionar para /login"]
  B -->|"Não"| C["Tela Primeiro acesso"]
  C --> D["Preencher nome, usuário, senha e confirmação"]
  D --> E{"Validação ok?"}
  E -->|"Não"| F["Mensagem no campo e no alerta do card"] --> D
  E -->|"Sim"| G["Criar usuário MASTER com todos os módulos"]
  G --> H["Abrir sessão"] --> I["Home: escolher controle"]`,
  tokens: ['color.brand.accent', 'radius.auth', 'shadow.auth', 'color.feedback.danger-fg', 'typography.label'],
  layout: ['Tela cheia com gradiente 135° de #f58220 para #d9620a; card branco centralizado com largura min(420px, 100%), padding 34px 32px.', 'Logo de 200px no topo do card, centralizado.', 'Form em grade de 1 coluna com gap 14px; botão primário de largura total.'],
  componentes: [['Card', 'Card de autenticação'], ['Form + Input + Label', 'Campos do master'], ['Checkbox', 'Mostrar senha (alterna type dos dois campos)'], ['Button', 'Criar acesso master (primário, largura total)'], ['Alert', 'Mensagem de erro role="alert"']],
  icones: [['ShieldCheck', 'Selo do perfil master no título'], ['Eye', 'Mostrar senha'], ['EyeOff', 'Ocultar senha'], ['CircleAlert', 'Erro de validação']],
  copy: {
    titulo: 'Primeiro acesso', subtitulo: 'Crie o usuário **master**. Ele poderá cadastrar e gerenciar os demais usuários.',
    ctas: ['Criar acesso master'],
    campos: [['Usuário', 'placeholder "ex.: ismael"'], ['Senha', 'mínimo 6 caracteres']],
    sucesso: ['Acesso master criado. Bem-vindo(a), {nome}!'],
    erros: ['As senhas não conferem.', 'Use de 3 a 40 caracteres: letras, números, ponto, hífen ou sublinhado.', 'A senha precisa de pelo menos 6 caracteres.'],
  },
  micro: ['Foco automático no campo Nome ao abrir.', 'Mostrar senha alterna os dois campos ao mesmo tempo.', 'Botão mostra spinner e fica desabilitado durante o envio.', 'Enter no último campo envia o formulário.'],
  qa: ['Com usuários existentes, /setup redireciona para /login.', 'Senhas diferentes bloqueiam o envio e focam a confirmação.', 'Usuário com maiúsculas é salvo em minúsculas.', 'Hash gravado é argon2id; senha não aparece em logs.'],
  heuristicas: [['Prevenção de erros', 'Confirmação de senha e regras do usuário exibidas antes do envio.'], ['Visibilidade do status', 'Spinner e toast ao concluir.'], ['Ajuda e documentação', 'Subtítulo explica o papel do master.']],
},
{
  id: 'auth-login', modulo: 'acesso', rota: '/login', acesso: 'Público',
  titulo: 'Login', eyebrow: '—', descricao: 'Entre com seu usuário e senha.',
  prd: {
    objetivo: 'Autenticar usuários cadastrados e iniciar a sessão com os módulos liberados.',
    problema: 'Os controles têm dados sensíveis (salários, créditos) e precisam de acesso individual e auditável.',
    usuarios: ['Operadores da logística, fiscal, RH e master.'],
    requisitos: [
      'Campos Usuário e Senha, checkbox "Mostrar senha" e botão Entrar.',
      'Em caso de sucesso, criar sessão (cookie httpOnly, SameSite=Lax) e redirecionar para a Home ou para a rota de origem (`?next=`).',
      'Usuários inativos não entram.',
      'Nota de rodapé explicando onde os dados ficam.',
    ],
    regras: [
      'Mensagem de erro genérica: não revelar se o usuário existe.',
      'Limitar tentativas: 5 falhas em 10 minutos por login+IP bloqueiam por 10 minutos.',
      'Sessão expira após 12 horas de inatividade.',
    ],
    naoObjetivos: ['SSO / login social.', 'Autoatendimento de senha (o master redefine).'],
    metricas: ['Taxa de login com sucesso na 1ª tentativa > 90%.'],
  },
  models: ['User', 'Session'],
  operacoes: ['prisma.user.findUnique({ where: { login } })', 'argon2.verify(passwordHash, senha)', 'prisma.session.create(...)'],
  fluxo: `flowchart TD
  A["/login"] --> B["Digitar usuário e senha"]
  B --> C["Entrar"]
  C --> D{"Credenciais válidas e usuário ativo?"}
  D -->|"Não"| E["Usuário ou senha incorretos"] --> B
  D -->|"Bloqueado por tentativas"| F["Aguarde 10 minutos"]
  D -->|"Sim"| G["Criar sessão"]
  G --> H{"Tem ?next e acesso ao módulo?"}
  H -->|"Sim"| I["Abrir rota de origem"]
  H -->|"Não"| J["Home"]`,
  tokens: ['color.brand.accent', 'radius.auth', 'shadow.auth', 'color.feedback.danger-fg', 'typography.hint'],
  layout: ['Mesmo card do Primeiro acesso: fundo em gradiente laranja, card 420px, logo 200px.', 'Nota final em 11px muted.'],
  componentes: [['Card', 'Card de login'], ['Input + Label', 'Usuário (autocomplete=username) e Senha (current-password)'], ['Checkbox', 'Mostrar senha'], ['Button', 'Entrar (primário, largura total)'], ['Alert', 'Erro de autenticação (role=alert)']],
  icones: [['LogIn', 'Botão Entrar'], ['Eye', 'Mostrar senha'], ['EyeOff', 'Ocultar senha'], ['CircleAlert', 'Erro']],
  copy: {
    titulo: 'Portal da Logística', subtitulo: 'Entre com seu usuário e senha.', ctas: ['Entrar'],
    erros: ['Usuário ou senha incorretos.', 'Usuário desativado. Fale com o responsável pelo acesso master.', 'Muitas tentativas. Tente de novo em 10 minutos.'],
    campos: [['Nota', 'Seu acesso é individual. Não compartilhe sua senha.']],
  },
  micro: ['Foco inicial no campo Usuário.', 'Ao errar, limpar só a senha e focá-la.', 'Caps Lock ativo mostra aviso discreto abaixo da senha.', 'Botão desabilitado com spinner durante a verificação.'],
  qa: ['Login inválido não informa se o usuário existe.', 'Usuário inativo recebe mensagem própria após senha correta.', '6ª tentativa falha em 10 min é bloqueada.', 'Cookie de sessão é httpOnly e Secure em produção.', '?next com módulo não liberado cai na Home.'],
  heuristicas: [['Prevenção de erros', 'Mostrar senha e aviso de Caps Lock.'], ['Reconhecer, diagnosticar e recuperar', 'Mensagens claras com próximo passo (falar com o master).'], ['Estética minimalista', 'Apenas dois campos e uma ação.']],
},
{
  id: 'home', modulo: 'acesso', rota: '/', acesso: 'Usuário autenticado',
  titulo: 'Home · Escolha do controle', eyebrow: '—', descricao: 'Escolha o controle para começar.',
  prd: {
    objetivo: 'Ponto de entrada após o login: mostrar somente os módulos liberados para o usuário e levar ao painel de cada um.',
    problema: 'O portal reúne 7 controles independentes; cada pessoa usa só alguns.',
    usuarios: ['Todos os usuários autenticados.'],
    requisitos: [
      'Cards de módulo: Devolução a fornecedores, Devolução de clientes, Agendamento de recebimento, Gestão de pessoas e os 3 controles de embalagem (nome editável pelo master).',
      'Cada card mostra ícone, kicker (ex.: CONTROLE DE EMBALAGENS), nome, descrição curta e contador (ex.: "1.071 ocorrências", "12 produtos").',
      'Mostrar só os módulos de `user.modulos`; master vê todos.',
      'Bloco do usuário: "Olá, {nome}", badge do perfil, botões Usuários e permissões (só master) e Sair.',
      'Se nenhum módulo estiver liberado, mostrar mensagem orientando a falar com o master.',
      'Rodapé com indicador "Sem dependência de internet · Seus dados ficam neste navegador" (protótipo) ou status do servidor (produção).',
    ],
    regras: ['Clicar em um card abre a página inicial do módulo (dashboard, agenda, painel ou estoque).', 'O último módulo usado fica salvo e é destacado.'],
    metricas: ['Tempo até abrir o módulo < 3 s.', 'Nenhum card visível sem permissão.'],
  },
  models: ['User', 'EmbControl'],
  operacoes: ['getSession() → user.modulos', 'contagens: prisma.nfdOccurrence.count(), prisma.cliReturn.count(), prisma.agSchedule.count({ where: { agendamento: hoje } }), prisma.employee.count({ where: { ativo: true } }), prisma.embProduct.count({ where: { slot } })'],
  fluxo: `flowchart TD
  A["Login ok"] --> B["Home"]
  B --> C{"Usuário tem módulos?"}
  C -->|"Não"| D["Mensagem: fale com o master"]
  C -->|"Sim"| E["Cards dos módulos liberados"]
  E --> F["NFD → /nfd"]
  E --> G["Clientes → /clientes"]
  E --> H["Agendamento → /agendamento"]
  E --> I["Pessoas → /pessoas"]
  E --> J["Embalagens slot 1, 2, 3 → /embalagens/slot"]
  B --> K{"Perfil master?"}
  K -->|"Sim"| M["Botão Usuários e permissões → /admin/usuarios"]
  B --> N["Sair → encerra sessão → /login"]`,
  tokens: ['color.brand.tint-100', 'shadow.card-home', 'color.brand.accent', 'radius.xl', 'typography.eyebrow'],
  layout: ['Fundo branco com borda superior de 8px #f58220; conteúdo centralizado verticalmente.', 'Hero: logo 210px, separador laranja curto, h1 "Portal da Logística", lead "Escolha o controle para começar".', 'Cards em linha flexível com quebra (até 6 por linha em 1180px); cada card com borda superior 4px laranja e sombra suave.', 'Bloco do usuário centralizado abaixo dos cards; rodapé com ponto verde.'],
  componentes: [['Card (como button)', 'Card de módulo clicável inteiro'], ['Badge', 'Perfil do usuário e contador do módulo'], ['Button', 'Usuários e permissões / Sair'], ['Skeleton', 'Contadores carregando']],
  icones: [['PackageX', 'Devolução a fornecedores'], ['Undo2', 'Devolução de clientes'], ['CalendarClock', 'Agendamento de recebimento'], ['Users', 'Gestão de pessoas'], ['Snowflake', 'Embalagens · Isopor'], ['Package', 'Embalagens · Caixa'], ['Tag', 'Embalagens · Fita/Etiqueta'], ['ShieldCheck', 'Usuários e permissões'], ['LogOut', 'Sair'], ['CircleDot', 'Indicador de dados locais/online']],
  copy: {
    titulo: 'Portal da Logística', subtitulo: 'Escolha o controle para começar.',
    ctas: ['Usuários e permissões', 'Sair'],
    campos: [['Card NFD', 'Devolução a fornecedores — Do registro da NFO à coleta.'], ['Card Clientes', 'Devolução de clientes — Do recebimento ao crédito.'], ['Card Isopor', 'Caixas de isopor e baterias: estoque, entradas, saídas por região e picking.']],
    vazio: 'Seu usuário ainda não tem nenhum módulo liberado. Fale com o responsável pelo acesso master.',
  },
  micro: ['Hover no card: sobe 2px e reforça a sombra (180ms).', 'Card focado por teclado mostra outline laranja; Enter abre.', 'Contadores aparecem com fade após carregar.'],
  qa: ['Operador com 2 módulos vê exatamente 2 cards.', 'Nome renomeado de embalagem aparece no card.', 'Botão Usuários e permissões só para master.', 'Sair invalida a sessão no servidor.'],
  heuristicas: [['Reconhecer em vez de lembrar', 'Cada card tem ícone, nome e descrição do que faz.'], ['Controle e liberdade', 'Sair e trocar de controle sempre visíveis.'], ['Consistência', 'Mesma ordem dos módulos na Home e no menu.']],
},
{
  id: 'master-usuarios', modulo: 'admin', rota: '/admin/usuarios',
  titulo: 'Usuários e permissões', eyebrow: 'ACESSO MASTER', descricao: 'Cadastre quem pode usar o sistema e defina o perfil e os módulos de cada pessoa.',
  prd: {
    objetivo: 'Permitir ao master criar, editar, desativar usuários, redefinir senhas e liberar módulos.',
    problema: 'Cada área deve ver só os controles que usa; o acesso precisa ser revogável sem apagar histórico.',
    usuarios: ['Master (gestor da logística).'],
    requisitos: [
      'Métricas: Usuários cadastrados, Masters ativos, Operadores ativos.',
      'Formulário (passo 1): Nome completo, Usuário (login), Senha inicial, Perfil (Operador/Master) e checkboxes de Módulos liberados (7).',
      'Lista (passo 2): nome, login, perfil, módulos, situação e ações Editar, Redefinir senha, Ativar/Desativar.',
      'Editar carrega o formulário com "Cancelar edição"; login não é editável.',
      'Master tem todos os módulos automaticamente (checkboxes desabilitados e marcados).',
    ],
    regras: [
      'Login único, regex ^[a-z0-9._-]{3,40}$.',
      'Senha inicial mínima de 6 caracteres; ao redefinir, sessões do usuário são encerradas.',
      'Marcar pelo menos um módulo para operador.',
      'Deve existir sempre pelo menos um master ativo.',
      'O master não pode retirar o próprio perfil master nem se desativar.',
      'Usuários não são excluídos, apenas desativados (preserva autoria do histórico).',
    ],
    metricas: ['0 incidentes de acesso indevido.', 'Liberação de módulo em menos de 30 s.'],
  },
  models: ['User', 'Session', 'EmbControl'],
  operacoes: ['prisma.user.findMany({ orderBy: { nome: "asc" } })', 'prisma.user.create / update', 'prisma.session.deleteMany({ where: { userId } }) ao redefinir senha ou desativar'],
  fluxo: `flowchart TD
  A["/admin/usuarios"] --> B{"Perfil master?"}
  B -->|"Não"| X["Home com aviso de acesso negado"]
  B -->|"Sim"| C["Métricas + formulário + lista"]
  C --> D["Cadastrar usuário"]
  D --> E{"Login válido e único, senha com 6 ou mais caracteres, módulo marcado?"}
  E -->|"Não"| F["Erro no campo"] --> D
  E -->|"Sim"| G["Criar usuário"] --> C
  C --> H["Editar"] --> I{"Mantém um master ativo e não rebaixa a si mesmo?"}
  I -->|"Não"| J["Toast de erro"]
  I -->|"Sim"| K["Salvar alterações"] --> C
  C --> L["Redefinir senha"] --> M["Dialog com nova senha"] --> N["Encerrar sessões do usuário"] --> C
  C --> O["Desativar"] --> P["Confirmar"] --> C`,
  tokens: ['color.feedback.success-bg', 'color.feedback.danger-bg', 'color.brand.tint-200', 'typography.metric', 'layout.input-min-height'],
  layout: ['PageHeader + MetricGrid de 3.', 'StepPanel 1 com form-grid de 2 colunas; fieldset de módulos em linha flexível com gap 18px.', 'StepPanel 2 com DataTable.'],
  componentes: [['Card', 'MetricCard e StepPanel'], ['Form, Input, Label, Select', 'Dados do usuário e perfil'], ['Checkbox', 'Módulos liberados (fieldset/legend)'], ['Table', 'Usuários cadastrados'], ['Badge', 'Perfil (master/operador) e situação (ativo/inativo)'], ['Dialog', 'Redefinir senha'], ['AlertDialog', 'Desativar usuário'], ['Sonner', 'Toasts']],
  icones: [['ShieldCheck', 'Eyebrow / perfil master'], ['UserPlus', 'Cadastrar usuário'], ['Pencil', 'Editar'], ['KeyRound', 'Redefinir senha'], ['UserX', 'Desativar'], ['UserCheck', 'Reativar']],
  copy: {
    titulo: 'Usuários e permissões', subtitulo: 'Cadastre quem pode usar o sistema e defina o perfil e os módulos de cada pessoa.',
    ctas: ['Cadastrar usuário', 'Salvar alterações', 'Cancelar edição', 'Redefinir senha', 'Desativar', 'Reativar'],
    campos: [['Usuário (login)', 'placeholder "ex.: maria.silva" · dica "Letras, números, ponto, hífen ou sublinhado."'], ['Senha inicial', 'dica "Mínimo de 6 caracteres. Depois o master pode redefinir."'], ['Perfil', '"Operador · usa os módulos liberados" / "Master · gerencia usuários e tem acesso total"']],
    sucesso: ['Usuário {nome} cadastrado.', 'Alterações salvas.', 'Senha redefinida. A pessoa deverá entrar novamente.'],
    erros: ['Informe o nome.', 'Marque pelo menos um módulo para este usuário.', 'Esse usuário já existe.', 'É preciso manter pelo menos um usuário master ativo.', 'Você não pode retirar o seu próprio acesso master.'],
    confirmacoes: ['Desativar {nome}? A pessoa perde o acesso agora; o histórico continua.'],
  },
  micro: ['Ao escolher Master, os checkboxes de módulo ficam marcados e desabilitados.', 'Ao entrar em edição, o formulário rola para o topo e o título muda para "Editar usuário".', 'Linha recém-salva pisca em laranja claro por 1,2 s.'],
  qa: ['Operador acessando /admin/usuarios é redirecionado.', 'Último master ativo não pode ser rebaixado/desativado.', 'Login duplicado bloqueado (case-insensitive).', 'Redefinir senha derruba as sessões abertas do usuário.', 'Nomes dos controles de embalagem refletem EmbControl.nome.'],
  heuristicas: [['Prevenção de erros', 'Regras do último master e autoexclusão validadas antes de salvar.'], ['Controle e liberdade', 'Desativar em vez de excluir; reativação possível.'], ['Visibilidade do status', 'Métricas de masters/operadores ativos sempre no topo.']],
},
];
