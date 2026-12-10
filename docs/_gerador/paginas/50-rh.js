const ICON_NAV = [['LayoutDashboard', 'Menu · Painel'], ['ListChecks', 'Menu · Colaboradores'], ['BriefcaseBusiness', 'Menu · Funções'], ['Network', 'Menu · Organograma'], ['TableProperties', 'Menu · Quadro de lotação'], ['Flag', 'Menu · Lotações'], ['Cake', 'Menu · Aniversariantes'], ['TreePalm', 'Menu · Controle de férias'], ['Clock', 'Menu · Controle de jornada'], ['Percent', 'Menu · Reajuste anual'], ['DatabaseBackup', 'Menu · Backup e Dados']];
const SHELL = [['Sidebar', 'AppShell do módulo Gestão de Pessoas'], ['Sonner', 'Toasts']];
const SENS = 'Salários são dados sensíveis (LGPD): ocultos por padrão (blur) e só exibidos ao marcar "Mostrar salários"; nunca entram em logs.';
const EXP = 'Experiência: 1º período de 30 dias a partir da admissão; prorrogação de até 60 dias, sem passar de 90 dias no total.';
const AVAL = 'Avaliação de nível: a primeira vence 1 ano e 6 meses após a admissão; entre uma aprovação e a próxima, 1 ano e 6 meses; se reprovar, nova tentativa em 6 meses; cada função define quantas avaliações existem (0 = não se aplica).';
const FER = 'Férias: cada período aquisitivo (12 meses) dá 30 dias; data limite = fim do período concessivo (12 meses após o fim do aquisitivo); abono de até 10 dias; alerta quando faltam ≤ 60 dias; vencidas quando a data limite passou.';

module.exports = [
{
  id: 'rh-painel', modulo: 'rh', rota: '/pessoas', nav: '▦ Painel',
  titulo: 'Painel da equipe', eyebrow: 'GESTÃO DE PESSOAS', descricao: 'O que pede atenção agora: experiência, avaliações de nível, férias e aniversários.',
  prd: {
    objetivo: 'Concentrar os prazos de pessoas que vencem em breve para agir antes do vencimento.',
    problema: 'Fins de experiência, avaliações de nível e férias vencidas eram percebidos tarde, gerando custo trabalhista.',
    usuarios: ['Encarregada de logística', 'Gestor', 'RH'],
    requisitos: ['Métricas: Colaboradores ativos, Em experiência, Avaliações de nível (próximos 60 dias), Férias pendentes, Aniversariantes do mês, De férias hoje.', 'Quatro listas: Período de experiência (fim do 1º período/prorrogação), Avaliações de nível (próximas e atrasadas), Férias que pedem atenção (vencidas e ≤ 60 dias), Próximos aniversários (30 dias).', 'Cada item com nome, função, prazo e badge (ok/aviso/crítico); clique abre o colaborador.', 'Botão "+ Novo colaborador".'],
    regras: [EXP, AVAL, FER, 'Badges: crítico (vencido) danger; aviso (vence em até 60 dias) warning; ok success; info para prazo distante e aniversário.'],
    metricas: ['Zero férias vencidas.', 'Zero experiências vencidas sem decisão.'],
  },
  models: ['Employee', 'Role', 'LevelEvaluation', 'Vacation'],
  operacoes: ['employee.findMany({ where: { ativo: true }, include: { role: true, avaliacoes: true, ferias: true } }) + cálculo de prazos no servidor'],
  fluxo: `flowchart TD
  A["/pessoas"] --> B["Métricas"]
  A --> C["Período de experiência"]
  A --> D["Avaliações de nível"]
  A --> E["Férias que pedem atenção"]
  A --> F["Próximos aniversários"]
  C -->|"item"| G["/pessoas/colaboradores?id=..."]
  D -->|"item"| H["Abrir painel Avaliação de nível do colaborador"]
  E -->|"item"| I["/pessoas/ferias com o colaborador"]
  F -->|"Ver todos"| J["/pessoas/aniversariantes"]`,
  tokens: ['color.feedback.success-bg', 'color.feedback.warning-bg', 'color.feedback.danger-bg', 'color.feedback.info-bg', 'color.feedback.info-fg', 'typography.metric'],
  layout: ['MetricGrid 3×2; grade 2×2 de listas (rh-lists), 1 coluna < 1100px.', 'Item de lista: nome + sub (função) à esquerda, prazo e badge à direita.'],
  componentes: [...SHELL, ['Card', 'Métricas e listas'], ['Badge', 'rh-ok / rh-warn / rh-bad / rh-info'], ['ScrollArea', 'Listas longas'], ['Button', 'Novo colaborador']],
  icones: [...ICON_NAV, ['Users', 'Marca do módulo'], ['Hourglass', 'Experiência'], ['Star', 'Avaliação de nível'], ['TreePalm', 'Férias'], ['Cake', 'Aniversários'], ['UserPlus', 'Novo colaborador']],
  copy: { titulo: 'Painel da equipe', subtitulo: 'O que pede atenção agora: experiência, avaliações de nível, férias e aniversários.', ctas: ['+ Novo colaborador'], vazio: 'Nada pede atenção agora.', campos: [['Prazo', '"vence em 5 dias" · "venceu há 3 dias" · "hoje"']] },
  micro: ['Itens vencidos no topo de cada lista.', 'Aniversário de hoje com confete discreto no ícone (desligado com reduced-motion).'],
  qa: ['Prazos calculados com fuso America/Fortaleza (ou do servidor configurado).', 'Desligados não aparecem.', 'Prorrogação altera o fim da experiência.'],
  heuristicas: [['Visibilidade do status', 'Prazos e cores por urgência.'], ['Prevenção de erros', 'Alertas antes do vencimento.'], ['Reconhecer em vez de lembrar', 'Ninguém precisa calcular datas.']],
},
{
  id: 'rh-colaboradores', modulo: 'rh', rota: '/pessoas/colaboradores', nav: '☷ Colaboradores',
  titulo: 'Colaboradores', eyebrow: 'CADASTRO', descricao: 'Mês de aniversário, experiência e próxima avaliação de nível são calculados a partir das datas.',
  prd: {
    objetivo: 'Cadastrar e manter colaboradores com função, salário, datas, lotação e situação; registrar avaliações de nível.',
    problema: 'Planilha de colaboradores sem cálculo automático de prazos e sem vínculo com setor/organograma.',
    usuarios: ['Encarregada de logística', 'RH'],
    requisitos: [
      'Passo 1 "Novo colaborador": Nome*, Função* (link "Cadastrar ou editar funções"), Salário individual (vazio = base da função), Data de admissão*, Aniversário (nascimento)*, Mês de férias, Prorrogação da experiência (1–60 dias), Início do período aquisitivo em aberto (auto pela admissão), Lotação (setor), Ocupação (posto no setor), Superior imediato (auto), Observação da lotação, Situação (Ativo/Desligado), Data de desligamento.',
      'Painel "Avaliação de nível" (abre por colaborador): Data*, Resultado* (Aprovado/Reprovado), Observação, histórico (Data, Resultado, Observação, excluir).',
      'Passo 2 "Colaboradores cadastrados": filtros Pesquisar (nome, função ou ocupação), Função, Lotação, Situação (Ativos/Desligados/Todos), "Mostrar salários", Limpar.',
      'Tabela: Nome, Função, Lotação, Admissão, Tempo de casa, Mês de férias, Aniversário, Mês aniversário, Experiência, Avaliação de nível, Salário atual, Ações (Editar, Avaliação, Desligar).',
      'Métricas: Ativos, Em experiência, Folha mensal (oculta sem "Mostrar salários").',
    ],
    regras: [EXP, AVAL, SENS, 'Superior imediato automático: líder do setor; se o colaborador é o líder, a quem o setor responde.', 'Ocupação lista os postos previstos do setor escolhido.', 'Desligado exige data de desligamento (padrão hoje) e sai das listas de prazos.', 'Salário atual = individual > da função > piso.'],
    metricas: ['Cadastro completo (datas e lotação) para 100% dos ativos.'],
  },
  models: ['Employee', 'Role', 'Sector', 'SectorPost', 'LevelEvaluation', 'RhSettings'],
  operacoes: ['employee.create/update', 'levelEvaluation.create/delete', 'employee.findMany({ where: filtros, include: { role, sector, avaliacoes } })'],
  fluxo: `flowchart TD
  A["/pessoas/colaboradores"] --> B["Novo colaborador"]
  B --> C["Escolher função"]
  B --> D["Admissão preenche início aquisitivo"]
  B --> E["Escolher lotação"] --> F["Ocupação lista postos do setor"] --> G["Superior imediato automático"]
  B --> H["Cadastrar"] --> I["Tabela"]
  I --> J["Editar"] --> B
  I --> K["Avaliação"] --> L["Painel Avaliação de nível"] --> M["Registrar resultado"] --> N["Recalcular próxima avaliação"]
  I --> O["Desligar"] --> P["Data de desligamento"] --> I
  I --> Q["Mostrar salários"] --> R["Remove o blur dos valores"]`,
  tokens: ['color.brand.tint-300', 'color.feedback.success-bg', 'color.feedback.warning-bg', 'color.feedback.danger-bg', 'typography.hint', 'layout.input-min-height'],
  layout: ['StepPanel 1 em grade de 4 colunas (rh-grid4); dicas abaixo dos campos.', 'Painel de avaliação aparece entre o formulário e a lista com borda laranja 2px.', 'StepPanel 2 com FilterBar (2fr 1fr 1fr auto auto) e DataTable com rolagem horizontal.'],
  componentes: [...SHELL, ['Form', 'Colaborador'], ['Select', 'Função, Mês de férias, Lotação, Ocupação, Superior, Situação'], ['MoneyInput', 'Salário individual'], ['Input type=number', 'Prorrogação'], ['Card', 'Painel Avaliação de nível'], ['Table', 'Histórico de avaliações e colaboradores'], ['Checkbox', 'Mostrar salários'], ['Badge', 'Experiência e avaliação'], ['AlertDialog', 'Desligar']],
  icones: [...ICON_NAV, ['UserPlus', 'Cadastrar'], ['Star', 'Avaliação de nível'], ['Hourglass', 'Experiência'], ['Eye', 'Mostrar salários'], ['EyeOff', 'Ocultar salários'], ['UserX', 'Desligar'], ['Pencil', 'Editar']],
  copy: {
    titulo: 'Colaboradores', subtitulo: 'Mês de aniversário, experiência e próxima avaliação de nível são calculados a partir das datas. Avaliação de nível: 1 ano e 6 meses entre uma e outra; se reprovar, nova tentativa em 6 meses. A quantidade de avaliações de cada função fica em Funções.',
    ctas: ['Cadastrar colaborador', 'Cancelar edição', 'Registrar avaliação', 'Fechar', 'Limpar'],
    campos: [['Salário individual', 'placeholder "Usa o base da função" · dica "Deixe vazio para usar o salário base da função."'], ['Prorrogação', 'placeholder "Definir depois" · dica "1º período de 30 dias. A prorrogação vem depois, até completar 90 dias."'], ['Início aquisitivo', 'dica "Preenchido sozinho pela admissão. Ajuste se as férias anteriores já foram tiradas."'], ['Superior imediato', 'dica "Automático: o líder do setor ou a quem o setor responde."'], ['Observação da lotação', 'placeholder "Ex.: licença, cobertura"'], ['Pesquisar', 'placeholder "Nome, função ou ocupação"']],
    vazio: 'Nenhum colaborador encontrado.',
    sucesso: ['{nome} cadastrado(a).', 'Cadastro atualizado.', 'Avaliação registrada. Próxima: {data}.'],
    erros: ['Informe nome, função, admissão e nascimento.', 'Prorrogação deve ficar entre 1 e 60 dias.', 'Data de desligamento anterior à admissão.'],
    confirmacoes: ['Desligar {nome} em {data}? Ele(a) sai dos alertas e do quadro de lotação.'],
  },
  micro: ['Salários com filtro blur(6px) e user-select none até marcar "Mostrar salários".', 'Ao escolher lotação, ocupação e superior se atualizam com destaque.', 'Experiência mostra "1º período até dd/mm" ou "Prorrogado até dd/mm".'],
  qa: ['Salário nunca aparece sem o toggle (nem em tooltip).', 'Reprovação agenda nova avaliação em 6 meses.', 'Função com 0 níveis mostra "Não se aplica".', 'Desligado some do organograma e do quadro.'],
  heuristicas: [['Prevenção de erros', 'Campos automáticos (aquisitivo, superior).'], ['Privacidade/segurança', 'Salários ocultos por padrão.'], ['Ajuda e documentação', 'Dicas sob os campos com as regras.']],
},
{
  id: 'rh-funcoes', modulo: 'rh', rota: '/pessoas/funcoes', nav: '◇ Funções',
  titulo: 'Funções', eyebrow: 'CADASTRO', descricao: 'As funções cadastradas aqui aparecem na lista do cadastro de colaboradores.',
  prd: {
    objetivo: 'Manter funções com salário (quando acima do piso) e quantidade de avaliações de nível.',
    problema: 'Salário e plano de níveis por função ficavam em planilhas separadas.',
    usuarios: ['RH', 'Gestor'],
    requisitos: ['Passo 1 "Nova função": Nome*, Salário da função (vazio = piso), Cadastrar função.', 'Passo 2 "Funções cadastradas": Função, Salário da função, Avaliações de nível (editável 0–5), Colaboradores ativos, Desligados, Ações (Editar, Excluir).'],
    regras: ['Renomear atualiza todos os colaboradores (FK).', 'Excluir só sem colaboradores.', SENS, 'Salário da função vazio = usa o piso de RhSettings.'],
    metricas: ['Todas as funções com nº de avaliações definido.'],
  },
  models: ['Role', 'Employee', 'RhSettings'],
  operacoes: ['role.findMany({ include: { _count: { select: { employees: { where: { ativo: true } } } } } })', 'role.create/update/delete'],
  fluxo: `flowchart TD
  A["/pessoas/funcoes"] --> B["Nova função"] --> C{"Nome único?"}
  C -->|"Sim"| D["Cadastrar"]
  C -->|"Não"| E["Erro"]
  D --> F["Lista"]
  F --> G["Alterar nº de avaliações"] --> H["Recalcula avaliações dos colaboradores"]
  F --> I["Editar nome ou salário"]
  F --> J["Excluir"] --> K{"Tem colaboradores?"}
  K -->|"Sim"| L["Bloqueado"]
  K -->|"Não"| M["Confirmar"]`,
  tokens: ['color.brand.tint-100', 'typography.table'],
  layout: ['StepPanel 1 em linha (nome, salário, botão); StepPanel 2 com DataTable.'],
  componentes: [...SHELL, ['Form', 'Nova função'], ['MoneyInput', 'Salário da função'], ['Select', 'Avaliações de nível (0–5) inline'], ['DataTable', 'Funções'], ['AlertDialog', 'Excluir']],
  icones: [...ICON_NAV, ['Plus', 'Cadastrar função'], ['Star', 'Avaliações'], ['Pencil', 'Editar'], ['Trash2', 'Excluir']],
  copy: { titulo: 'Funções', subtitulo: 'As funções cadastradas aqui aparecem na lista do cadastro de colaboradores. Renomear uma função atualiza todos que estão nela. Defina quantas avaliações de nível cada função tem. Salário da função só para quem paga acima do piso do sindicato; vazio = piso.', ctas: ['Cadastrar função'], campos: [['Salário da função', 'placeholder "Vazio = piso"']], sucesso: ['Função cadastrada.', 'Função renomeada: {n} colaboradores atualizados.'], erros: ['Já existe uma função com esse nome.', 'Há {n} colaboradores nesta função.'] },
  micro: ['Alterar o nº de avaliações salva na hora com toast.', 'Salário segue a regra de ocultação do módulo.'],
  qa: ['Renomear não quebra vínculos.', 'Exclusão bloqueada com uso.'],
  heuristicas: [['Consistência', 'Mesmo padrão de cadastro.'], ['Prevenção de erros', 'Exclusão protegida.'], ['Eficiência', 'Edição inline de níveis.']],
},
{
  id: 'rh-organograma', modulo: 'rh', rota: '/pessoas/organograma', nav: '⌬ Organograma',
  titulo: 'Organograma da logística', eyebrow: 'ORGANOGRAMA', descricao: 'Quem responde a quem. Os setores aparecem abaixo do líder ou de quem os coordena, com os postos em aberto.',
  prd: {
    objetivo: 'Visualizar a hierarquia: liderança, setores, postos e vagas.',
    problema: 'Novos colaboradores e gestores não sabiam a quem cada setor responde.',
    usuarios: ['Gestores', 'Toda a equipe (consulta)'],
    requisitos: ['Árvore: card do topo (quem não responde a ninguém), líderes abaixo e setores (caixas) sob quem coordena.', 'Card de pessoa: nome, função, em (setor).', 'Caixa de setor: nome, ocupados/previstos; lista de membros por ocupação e vagas em vermelho.', 'Botões "Mostrar nomes" (alternar compacto/expandido) e "Editar lotações".', 'Exportar como imagem/PDF.'],
    regras: ['Montado a partir de Sector.respondeA, Sector.lider e Employee.sector/ocupacao.', 'Vaga = postos previstos − ocupados por ocupação.', 'Só colaboradores ativos.'],
    metricas: ['Organograma atualizado sem edição manual.'],
  },
  models: ['Sector', 'SectorPost', 'Employee'],
  operacoes: ['sector.findMany({ include: { postos: true, lider: true, respondeA: true, members: { where: { ativo: true } } } })'],
  fluxo: `flowchart TD
  A["/pessoas/organograma"] --> B["Montar árvore a partir dos setores"]
  B --> C["Modo compacto: só contagens"]
  C -->|"Mostrar nomes"| D["Modo expandido: membros e vagas"]
  D -->|"Ocultar nomes"| C
  A -->|"Editar lotações"| E["/pessoas/lotacoes"]
  B -->|"clique em pessoa"| F["Colaborador"]`,
  tokens: ['color.brand.accent', 'color.brand.primary-hover', 'color.brand.tint-300', 'color.feedback.danger-fg', 'color.brand.tint-50'],
  layout: ['Área com rolagem horizontal (min-width: max-content).', 'Cards de pessoa com borda superior 4px (#f58220; topo #b8520a).', 'Conectores de 2px #f6d2b0 entre níveis; setores com recuo e borda esquerda.'],
  componentes: [...SHELL, ['Card', 'Pessoa e setor'], ['ScrollArea', 'Árvore larga'], ['Toggle', 'Mostrar nomes'], ['Button', 'Editar lotações, Exportar'], ['HoverCard', 'Detalhes da pessoa']],
  icones: [...ICON_NAV, ['Crown', 'Topo da hierarquia'], ['UserRound', 'Pessoa'], ['Users', 'Setor'], ['UserRoundX', 'Vaga'], ['Expand', 'Mostrar nomes'], ['Shrink', 'Ocultar nomes'], ['ImageDown', 'Exportar imagem']],
  copy: { titulo: 'Organograma da logística', subtitulo: 'Quem responde a quem. Os setores aparecem abaixo do líder ou de quem os coordena, com os postos em aberto.', ctas: ['Mostrar nomes', 'Ocultar nomes', 'Editar lotações'], vazio: 'Cadastre setores em Lotações para montar o organograma.', campos: [['Vaga', '"Vaga" em vermelho na lista do setor']] },
  micro: ['Alternar compacto/expandido com animação de altura.', 'Zoom com Ctrl+roda e arrastar para mover.'],
  qa: ['Ciclos de "responde a" são impedidos no cadastro e não travam a renderização.', 'Árvore navegável por teclado (role=tree).'],
  heuristicas: [['Correspondência com o mundo real', 'Hierarquia visual de quem responde a quem.'], ['Estética minimalista', 'Modo compacto por padrão.'], ['Reconhecer', 'Vagas em vermelho.']],
},
{
  id: 'rh-quadro', modulo: 'rh', rota: '/pessoas/quadro', nav: '▤ Quadro de lotação',
  titulo: 'Quadro de lotação', eyebrow: 'QUADRO DE LOTAÇÃO', descricao: 'Postos previstos por setor, quem ocupa cada um e as vagas em aberto.',
  prd: {
    objetivo: 'Listar, por setor, os postos previstos, ocupantes e vagas, para planejamento de contratação.',
    problema: 'Pedidos de contratação sem visão do quadro aprovado.',
    usuarios: ['Gestor', 'RH'],
    requisitos: ['Métricas: Postos previstos, Ocupados, Vagas em aberto, Colaboradores lotados, Fora do quadro, Setores sem líder próprio.', 'Blocos por setor (layout em colunas): título, meta (líder, responde a, ocupados/previstos), tabela nº, ocupação, colaborador (ou "VAGA").', 'Exportar quadro (CSV).'],
    regras: ['Fora do quadro = ativo com lotação/ocupação que excede os postos previstos ou sem lotação.', 'Ordem dos setores = Sector.ordem.'],
    metricas: ['Vagas abertas há mais de 30 dias.'],
  },
  models: ['Sector', 'SectorPost', 'Employee'],
  operacoes: ['sector.findMany({ orderBy: { ordem: "asc" }, include: { postos: true, members: { where: { ativo: true } }, lider: true } })'],
  fluxo: `flowchart TD
  A["/pessoas/quadro"] --> B["Métricas"]
  A --> C["Blocos por setor"]
  C --> D["Postos ocupados e vagas"]
  B -->|"Fora do quadro"| E["Lista de colaboradores fora do quadro"] --> F["Abrir colaborador para ajustar lotação"]
  A -->|"Exportar quadro"| G["CSV"]`,
  tokens: ['color.brand.tint-100', 'color.brand.primary-strong', 'color.feedback.danger-fg', 'typography.table'],
  layout: ['MetricGrid 3×2.', 'Quadro em CSS columns (3 colunas de ~360px), blocos sem quebra; cabeçalho do setor #fff1e3.'],
  componentes: [...SHELL, ['Card', 'Métricas e blocos de setor'], ['Table', 'Postos do setor'], ['Badge', 'Vaga'], ['Button', 'Exportar quadro (CSV)'], ['Sheet', 'Fora do quadro']],
  icones: [...ICON_NAV, ['FileSpreadsheet', 'Exportar'], ['UserRoundX', 'Vaga'], ['UserCheck', 'Ocupado']],
  copy: { titulo: 'Quadro de lotação', subtitulo: 'Postos previstos por setor, quem ocupa cada um e as vagas em aberto.', ctas: ['Exportar quadro (CSV)'], vazio: 'Nenhum setor cadastrado.' },
  micro: ['Hover numa vaga mostra "Previsto: 4 · Ocupado: 3".', 'Impressão otimizada (print CSS).'],
  qa: ['Soma de ocupados + vagas = previstos.', 'CSV com uma linha por posto.'],
  heuristicas: [['Visibilidade', 'Vagas explícitas.'], ['Consistência', 'Mesmos dados do organograma.'], ['Estética', 'Blocos compactos e imprimíveis.']],
},
{
  id: 'rh-lotacoes', modulo: 'rh', rota: '/pessoas/lotacoes', nav: '⚑ Lotações',
  titulo: 'Lotações', eyebrow: 'CADASTRO', descricao: 'Cada setor tem o líder (opcional), a quem ele responde e os postos previstos por ocupação. É isso que monta o organograma e o quadro de vagas.',
  prd: {
    objetivo: 'Cadastrar setores, liderança, subordinação e postos previstos.',
    problema: 'Estrutura organizacional não estava registrada em lugar nenhum.',
    usuarios: ['Gestor', 'RH'],
    requisitos: ['Passo 1 "Novo setor": Nome do setor*, Responde a (colaborador), Cadastrar setor.', 'Cards por setor: Nome, Líder (select de colaboradores), Responde a, Ordem (subir/descer), Excluir; lista de postos (Ocupação + Quantidade + remover) e "+ Adicionar posto".'],
    regras: ['Nome único.', 'Responde a não pode gerar ciclo.', 'Excluir setor só sem colaboradores lotados.', 'Reduzir postos abaixo dos ocupados mostra aviso (gera "fora do quadro").'],
    metricas: ['Todos os ativos lotados.'],
  },
  models: ['Sector', 'SectorPost', 'Employee'],
  operacoes: ['sector.create/update/delete', 'sectorPost.upsert/delete'],
  fluxo: `flowchart TD
  A["/pessoas/lotacoes"] --> B["Novo setor"] --> C["Cadastrar"] --> D["Card do setor"]
  D --> E["Definir líder e responde a"] --> F{"Cria ciclo?"}
  F -->|"Sim"| G["Bloquear"]
  F -->|"Não"| H["Salvar"]
  D --> I["Adicionar posto: ocupação + quantidade"]
  I --> J{"Abaixo dos ocupados?"}
  J -->|"Sim"| K["Aviso: ficará fora do quadro"]
  J -->|"Não"| H
  D --> L["Excluir setor"] --> M{"Tem lotados?"}
  M -->|"Sim"| N["Bloqueado"]`,
  tokens: ['color.neutral.surface-2', 'color.brand.tint-100', 'layout.input-min-height'],
  layout: ['StepPanel 1 em linha.', 'Cards de setor (lot-card): cabeçalho em grade 1.2fr 1fr 1fr auto; postos em grade abaixo.'],
  componentes: [...SHELL, ['Form', 'Novo setor e postos'], ['Select', 'Líder, Responde a'], ['Input type=number', 'Quantidade'], ['Card', 'Setor'], ['Button', 'Subir/descer, Adicionar posto'], ['AlertDialog', 'Excluir setor']],
  icones: [...ICON_NAV, ['Plus', 'Adicionar'], ['ArrowUp', 'Subir'], ['ArrowDown', 'Descer'], ['Crown', 'Líder'], ['Trash2', 'Excluir']],
  copy: { titulo: 'Lotações', subtitulo: 'Cada setor tem o líder (opcional), a quem ele responde e os postos previstos por ocupação. É isso que monta o organograma e o quadro de vagas.', ctas: ['Cadastrar setor', '+ Adicionar posto'], sucesso: ['Setor "{nome}" cadastrado. Agora defina os postos previstos.'], erros: ['Esse vínculo criaria um ciclo na hierarquia.', 'Há {n} colaboradores lotados neste setor.'] },
  micro: ['Alterações nos cards salvam ao sair do campo, com indicador "Salvo".'],
  qa: ['Ciclo bloqueado na API.', 'Ordem reflete no quadro.'],
  heuristicas: [['Prevenção de erros', 'Ciclos e exclusões bloqueados.'], ['Visibilidade', 'Indicador de salvo.'], ['Correspondência', 'Postos por ocupação como no quadro aprovado.']],
},
{
  id: 'rh-aniversariantes', modulo: 'rh', rota: '/pessoas/aniversariantes', nav: '✦ Aniversariantes',
  titulo: 'Aniversariantes do mês', eyebrow: 'ANIVERSARIANTES', descricao: 'Escolha o mês. O aniversário de hoje fica em destaque.',
  prd: {
    objetivo: 'Listar aniversariantes por mês para comemorações da equipe.',
    problema: 'Datas esquecidas.',
    usuarios: ['Equipe', 'Encarregada'],
    requisitos: ['Seletor de meses (12 pílulas) com o mês atual selecionado.', 'Cards: dia (quadrado laranja), nome, função e idade que completa.', 'Aniversário de hoje com destaque; dias passados com opacidade 60%.'],
    regras: ['Só ativos.', 'Nascidos em 29/02 aparecem em 28/02 nos anos não bissextos.'],
    metricas: ['—'],
  },
  models: ['Employee', 'Role'],
  operacoes: ['employee.findMany({ where: { ativo: true }, select: { nome, nascimento, role: { select: { nome } } } }) filtrado por mês'],
  fluxo: `flowchart TD
  A["/pessoas/aniversariantes"] --> B["Mês atual selecionado"]
  B --> C["Cards ordenados por dia"]
  A --> D["Escolher outro mês"] --> C
  C --> E{"Hoje?"}
  E -->|"Sim"| F["Card em destaque"]`,
  tokens: ['color.brand.accent', 'color.brand.tint-50', 'color.brand.tint-200', 'color.brand.tint-100', 'radius.xl'],
  layout: ['Pílulas de meses em linha; grade auto-fill minmax(230px, 1fr).', 'Card: quadrado 52px com o dia + texto.'],
  componentes: [...SHELL, ['ToggleGroup', 'Meses'], ['Card', 'Aniversariante']],
  icones: [...ICON_NAV, ['Cake', 'Aniversário'], ['PartyPopper', 'Hoje']],
  copy: { titulo: 'Aniversariantes de {mês}', subtitulo: 'Escolha o mês. O aniversário de hoje fica em destaque.', vazio: 'Nenhum aniversariante neste mês.', campos: [['Card', '{nome} · {função} · completa {idade} anos']] },
  micro: ['Card de hoje com anel laranja (box-shadow 0 0 0 2px #ffe1c6).'],
  qa: ['Título acompanha o mês.', '29/02 tratado.'],
  heuristicas: [['Visibilidade', 'Destaque do dia.'], ['Estética', 'Somente o essencial.'], ['Controle', 'Qualquer mês em um clique.']],
},
{
  id: 'rh-ferias', modulo: 'rh', rota: '/pessoas/ferias', nav: '☀ Controle de férias',
  titulo: 'Controle de férias', eyebrow: 'CONTROLE DE FÉRIAS', descricao: 'Cada período aquisitivo dá 30 dias. A data limite é o fim do período concessivo: 12 meses depois que o período aquisitivo termina.',
  prd: {
    objetivo: 'Controlar períodos aquisitivos, saldos e datas limite e lançar férias gozadas e abonadas.',
    problema: 'Férias vencidas geram pagamento em dobro.',
    usuarios: ['RH', 'Encarregada'],
    requisitos: ['Métricas: Férias pendentes, Vencidas, Limite em até 60 dias, Regularizados, De férias hoje, Programadas para este mês.', 'Painel "Lançar férias": Colaborador, Período aquisitivo* (select dos períodos com saldo), Início*, Dias usufruídos* (1–30), Dias vendidos (0–10), Retorno (calculado), Observação.', 'Filtros: Pesquisar (nome ou função), Status (Férias pendentes/Regularizado), Alerta (Vencidas/Limite em até 60 dias), Limpar.', 'Tabela: Colaborador, Status atual, Início aquisitivo, Fim aquisitivo, Data limite, Dias usufruídos, Saldo restante, Mês programado, Histórico, Ações (Lançar, Editar lançamento).'],
    regras: [FER, 'Dias usufruídos + vendidos ≤ saldo do período.', 'Retorno = início + dias usufruídos.', 'Lançamento não pode sobrepor outro período de férias do mesmo colaborador.'],
    metricas: ['Vencidas = 0.'],
  },
  models: ['Vacation', 'Employee'],
  operacoes: ['vacation.create/update/delete', 'cálculo de períodos por colaborador (aquisitivoInicio, admissão)'],
  fluxo: `flowchart TD
  A["/pessoas/ferias"] --> B["Métricas e filtros"]
  B --> C["Tabela por colaborador"]
  C --> D["Lançar férias"] --> E["Escolher período com saldo"]
  E --> F["Início, dias, abono"]
  F --> G{"Dias + abono maior que saldo ou sobreposição?"}
  G -->|"Sim"| H["Erro"]
  G -->|"Não"| I["Salvar"] --> J["Recalcular status e saldo"]
  B -->|"Vencidas"| K["Filtro Alerta = Vencidas"]`,
  tokens: ['color.brand.tint-300', 'color.feedback.danger-bg', 'color.feedback.warning-bg', 'color.feedback.success-bg', 'typography.metric'],
  layout: ['MetricGrid 4 colunas (#rh-x-sum) ou 3×2.', 'Painel de lançamento com borda 2px #f6d2b0, aparece ao clicar Lançar.', 'FilterBar (2fr 1fr 1fr auto) e DataTable.'],
  componentes: [...SHELL, ['Card', 'Métricas e painel'], ['Combobox', 'Colaborador'], ['Select', 'Período aquisitivo, Status, Alerta'], ['Input type=number', 'Dias e abono'], ['DataTable', 'Férias'], ['Collapsible', 'Histórico de lançamentos'], ['Badge', 'Status e alerta']],
  icones: [...ICON_NAV, ['TreePalm', 'Férias'], ['CalendarX', 'Vencidas'], ['CalendarClock', 'Limite próximo'], ['CircleCheck', 'Regularizado'], ['Plus', 'Lançar']],
  copy: { titulo: 'Controle de férias', subtitulo: 'Cada período aquisitivo dá 30 dias. A data limite é o fim do período concessivo: 12 meses depois que o período aquisitivo termina.', ctas: ['Lançar férias', 'Salvar férias', 'Cancelar', 'Limpar'], campos: [['Status', 'Todos · Férias pendentes · Regularizado'], ['Alerta', 'Todos · Vencidas · Limite em até 60 dias']], sucesso: ['Férias de {nome} lançadas: {inicio} a {fim}.', 'Férias atualizadas.'], erros: ['Saldo do período é de {saldo} dias.', 'Período sobrepõe férias já lançadas.'] },
  micro: ['Retorno recalcula ao digitar dias.', 'Saldo do período aparece no select ("01/03/2025–28/02/2026 · saldo 30").'],
  qa: ['Data limite = fim aquisitivo + 12 meses.', 'Abono conta no saldo.', 'Alerta 60 dias correto na virada de mês.'],
  heuristicas: [['Prevenção de erros', 'Saldo e sobreposição validados.'], ['Visibilidade', 'Vencidas e limites em destaque.'], ['Correspondência', 'Termos da CLT (aquisitivo, concessivo, abono).']],
},
{
  id: 'rh-jornada', modulo: 'rh', rota: '/pessoas/jornada', nav: '⏲ Controle de jornada',
  titulo: 'Controle de jornada', eyebrow: 'CONTROLE DE JORNADA', descricao: 'Faltas, atestados, atrasos, folgas e demais ocorrências de cada colaborador. O setor e o dia da semana vêm sozinhos; a data de retorno é opcional.',
  prd: {
    objetivo: 'Registrar ocorrências de jornada e acompanhar afastamentos e reincidências.',
    problema: 'Atestados e faltas sem registro estruturado dificultavam folha e gestão.',
    usuarios: ['Encarregada', 'RH'],
    requisitos: [
      'Botão "+ Nova ocorrência" abre o painel: Colaborador* (autocomplete), Setor (auto), Ocorrência* (tipo), Data de início*, Dia da semana (auto), Dias afastados (padrão do tipo), Data de retorno (opcional), CID médico, Observação.',
      'Métricas do período: Ocorrências no período, Afastados hoje, Faltas, Dias de atestado, Atrasos e saídas, Banco de horas.',
      'Painéis "Afastados hoje" e "Ocorrências no período por tipo" (barras com cor por categoria).',
      'Filtros: Pesquisar (colaborador, CID ou observação), De, Até, Setor, Ocorrência, Este mês, Tudo, Exportar para Excel (.xlsx).',
      'Tabela: Colaborador, Setor, Ocorrência, Data de início, Dia da semana, Dias afastados, Data de retorno, CID, Observação, Ações.',
      'Ranking "Colaboradores com mais ocorrências no período": Colaborador, Setor, Ocorrências, Dias afastados, Tipos.',
    ],
    regras: ['Tipos (categoria · unidade · dias padrão): ATESTADO (med·dias·1, pede CID), FALTA (aus·dias·1), DECLARAÇÃO (med·horas), ATRASO (hor·horas), SAÍDA SEM AUTORIZAÇÃO (aus·horas), BANCO DE HORAS (hor·horas), FOLGA (fol·dias·1), MEIA FALTA (aus·dias·0,5), CASAMENTO (leg·dias·3), LUTO (leg·dias·2), EXÉRCITO (leg·dias·1), SUSPENSÃO (aus·dias·1), DESCONTAR HORAS (hor·horas), LICENÇA PATERNIDADE (leg·dias·5), ASO PERIÓDICO (leg·horas), DESCONTO EM FOLHA (aus·dias·0), ABONAR HORAS (ok·horas).', 'Atestado sem CID pede confirmação.', 'Retorno calculado = início + dias (se não informado).', 'Setor gravado como snapshot no lançamento.', 'CID em maiúsculas.'],
    metricas: ['Absenteísmo mensal por setor.'],
  },
  models: ['WorkdayOccurrence', 'WorkdayOccurrenceType', 'Employee', 'Sector'],
  operacoes: ['workdayOccurrence.create/update/delete', 'findMany({ where: { inicio: período, setor, tipoNome, OR: busca } })', 'groupBy employeeId _count _sum dias', 'GET /api/pessoas/jornada.xlsx'],
  fluxo: `flowchart TD
  A["/pessoas/jornada"] --> B["+ Nova ocorrência"]
  B --> C["Escolher colaborador"] --> D["Setor preenchido"]
  B --> E["Escolher tipo"] --> F["Dias padrão do tipo"]
  B --> G["Data de início"] --> H["Dia da semana preenchido"]
  F --> I["Salvar"]
  I --> J{"Atestado sem CID?"}
  J -->|"Sim"| K["Confirmar: salvar mesmo assim?"]
  J -->|"Não"| L["Gravar"]
  K -->|"Sim"| L
  L --> M["Atualiza métricas, afastados hoje e tabela"]
  A --> N["Filtros e período"] --> M
  A --> O["Exportar .xlsx"]`,
  tokens: ['color.feedback.danger-bg', 'color.feedback.warning-bg', 'color.feedback.info-bg', 'color.feedback.success-bg', 'color.brand.tint-100', 'typography.badge'],
  layout: ['Painel de lançamento oculto até clicar em Nova ocorrência (borda laranja).', 'MetricGrid 3×2; linha com Afastados hoje (1/3) + Por tipo (2/3).', 'FilterBar + DataTable; Ranking abaixo.', 'Barras por tipo: rótulo 190px · barra · valor 90px; chip colorido por categoria (jt-med, jt-aus, jt-hor, jt-fol, jt-leg, jt-ok).'],
  componentes: [...SHELL, ['Form', 'Nova ocorrência'], ['Combobox', 'Colaborador'], ['Select', 'Ocorrência, Setor (filtro)'], ['DateField', 'Início, retorno, filtros'], ['DataTable', 'Ocorrências e ranking'], ['BarList', 'Por tipo'], ['Badge', 'Categoria do tipo'], ['AlertDialog', 'Atestado sem CID, excluir'], ['Button', 'Exportar .xlsx']],
  icones: [...ICON_NAV, ['Stethoscope', 'Atestado / declaração'], ['UserX', 'Falta'], ['Timer', 'Atraso / horas'], ['Coffee', 'Folga'], ['Scale', 'Licenças legais'], ['FileSpreadsheet', 'Exportar .xlsx'], ['Plus', 'Nova ocorrência']],
  copy: { titulo: 'Controle de jornada', subtitulo: 'Faltas, atestados, atrasos, folgas e demais ocorrências de cada colaborador. O setor e o dia da semana vêm sozinhos; a data de retorno é opcional.', ctas: ['+ Nova ocorrência', 'Salvar ocorrência', 'Cancelar', 'Este mês', 'Tudo', 'Exportar para Excel (.xlsx)'], campos: [['Colaborador', 'placeholder "Digite o nome"'], ['CID médico', 'placeholder "Ex.: J11"'], ['Pesquisar', 'placeholder "Colaborador, CID ou observação"']], sucesso: ['Ocorrência lançada: {tipo} · {nome}.', 'Ocorrência atualizada: {tipo} · {nome}.'], confirmacoes: ['Atestado sem CID. Salvar mesmo assim?'], vazio: 'Nenhuma ocorrência no período.' },
  micro: ['Campos automáticos (setor, dia da semana) ficam readonly com fundo #fdf9f5.', 'Dias afastados mostra "h" quando a unidade do tipo é horas.', 'Clique no ranking filtra a tabela pelo colaborador.'],
  qa: ['Tipos com unidade horas não afetam "dias afastados".', 'MEIA FALTA soma 0,5 dia.', 'Afastados hoje considera início ≤ hoje ≤ retorno.', 'xlsx abre com colunas formatadas.'],
  heuristicas: [['Prevenção de erros', 'Campos automáticos e aviso de CID.'], ['Eficiência', 'Dias padrão por tipo.'], ['Visibilidade', 'Afastados hoje sempre visível.']],
},
{
  id: 'rh-reajuste', modulo: 'rh', rota: '/pessoas/reajuste', nav: '％ Reajuste anual',
  titulo: 'Reajuste anual', eyebrow: 'REAJUSTE ANUAL', descricao: 'O piso salarial é o que o sindicato estabelece. No reajuste, quem ganha o piso passa para o novo piso, e quem ganha acima do piso recebe a porcentagem. Confira a prévia antes de aplicar.',
  prd: {
    objetivo: 'Aplicar o reajuste anual da convenção coletiva com prévia e histórico reversível.',
    problema: 'Reajuste manual pessoa a pessoa gerava erros e salários abaixo do piso.',
    usuarios: ['RH', 'Master'],
    requisitos: ['Passo 1 "Piso salarial atual (sindicato)": Piso atual (R$), Salvar piso.', 'Passo 2 "Novo reajuste": Vigência*, Novo piso (R$)*, Reajuste acima do piso (%)*, Observação; prévia ao vivo com métricas Recebem o piso, Acima do piso, Folha mensal antes, Folha mensal depois e tabelas de funções e pessoas (de → para); Aplicar reajuste.', 'Passo 3 "Histórico de reajustes": Vigência, Piso (de → para), Acima do piso (%), Funções, Individuais, Folha, Observação, Ações (Detalhes, Desfazer o último).'],
    regras: ['Quem ganha o piso → novo piso.', 'Salário da função e individual acima do piso → × (1 + %).', 'Ninguém fica abaixo do novo piso (aplica max).', 'Aplicar grava SalaryAdjustment com itens de/para e atualiza Role.salario, Employee.salario e RhSettings.piso em uma transação.', 'Só o último reajuste pode ser desfeito.', SENS],
    metricas: ['Zero salários abaixo do piso após o reajuste.'],
  },
  models: ['RhSettings', 'Role', 'Employee', 'SalaryAdjustment', 'SalaryAdjustmentItem'],
  operacoes: ['cálculo da prévia no servidor (server action sem gravação)', '$transaction([salaryAdjustment.create({ itens }), role.update..., employee.update..., rhSettings.update])'],
  fluxo: `flowchart TD
  A["/pessoas/reajuste"] --> B["Conferir piso atual"]
  B --> C["Informar vigência, novo piso e %"]
  C --> D["Prévia: quem muda e folha antes/depois"]
  D --> E{"Confirmar aplicação?"}
  E -->|"Não"| C
  E -->|"Sim"| F["Aplicar em transação"] --> G["Histórico"]
  G --> H["Desfazer último"] --> I["Confirmar"] --> J["Restaurar valores de"]`,
  tokens: ['typography.metric', 'color.feedback.success-fg', 'color.feedback.danger-fg', 'color.brand.tint-100'],
  layout: ['Três StepPanels.', 'Prévia com MetricGrid de 4 (#rh-x-sum) e duas tabelas lado a lado (funções, pessoas).'],
  componentes: [...SHELL, ['Form', 'Piso e reajuste'], ['MoneyInput', 'Pisos'], ['Input (decimal)', '%'], ['Card', 'Métricas da prévia'], ['Table', 'Prévia e histórico'], ['AlertDialog', 'Aplicar / desfazer']],
  icones: [...ICON_NAV, ['Percent', 'Reajuste'], ['TrendingUp', 'Folha depois'], ['Undo2', 'Desfazer'], ['History', 'Histórico']],
  copy: { titulo: 'Reajuste anual', subtitulo: 'O piso salarial é o que o sindicato estabelece. No reajuste, quem ganha o piso passa para o novo piso, e quem ganha acima do piso recebe a porcentagem. Confira a prévia antes de aplicar.', ctas: ['Salvar piso', 'Aplicar reajuste', 'Desfazer'], campos: [['Piso atual', 'dica "Vale para todos que não têm salário da função nem individual acima do piso."'], ['Novo piso', 'dica "Valor definido pelo sindicato para quem ganha o piso."'], ['Reajuste acima do piso (%)', 'dica "Para salários da função e individuais acima do piso. Ninguém fica abaixo do novo piso."'], ['Observação', 'placeholder "Ex.: convenção coletiva 2027"']], sucesso: ['Reajuste aplicado. Novo piso: {valor}.', 'Reajuste desfeito.'], confirmacoes: ['Aplicar reajuste com vigência {data}? {n} funções e {m} pessoas serão alteradas. Folha: {antes} → {depois}.'] },
  micro: ['Prévia recalcula com debounce de 300ms.', 'Valores que mudam aparecem com seta e cor verde.'],
  qa: ['Ninguém abaixo do novo piso.', 'Transação: falha não deixa reajuste parcial.', 'Desfazer restaura exatamente os valores "de".'],
  heuristicas: [['Prevenção de erros', 'Prévia obrigatória e confirmação.'], ['Controle e liberdade', 'Desfazer o último reajuste.'], ['Visibilidade', 'Impacto na folha antes de aplicar.']],
},
{
  id: 'rh-backup', modulo: 'rh', rota: '/pessoas/backup', nav: '⇄ Backup e Dados',
  titulo: 'Backup e Dados (Pessoas)', eyebrow: 'BACKUP E DADOS', descricao: 'Exporte para o Excel, traga a planilha atual de colaboradores ou guarde uma cópia completa.',
  prd: {
    objetivo: 'Exportar colaboradores e férias, importar planilha de colaboradores, salvar/restaurar cópia e apagar dados.',
    problema: 'Migração da planilha existente e cópias de segurança de dados sensíveis.',
    usuarios: ['RH', 'Master'],
    requisitos: ['Card "Exportar para Excel (CSV)": Colaboradores, Férias.', 'Card "Importar colaboradores (CSV)": colunas Nome, Função, Admissão, Nascimento; opcionais Mês de férias, Salário, Última avaliação, Início aquisitivo, Dias usufruídos; prévia antes de importar.', 'Card "Cópia completa": Salvar cópia / Restaurar cópia (colaboradores, funções, setores, férias, jornada, reajustes).', 'Card "Apagar dados" (master).'],
    regras: ['Nomes já cadastrados são ignorados na importação.', 'Funções desconhecidas são criadas.', 'Exportação com salário só se "Mostrar salários" estiver ativo; arquivo marcado como confidencial.', 'Cópia criptografada com senha opcional (recomendado, contém dados pessoais).'],
    metricas: ['Planilha migrada sem duplicidade.'],
  },
  models: ['Employee', 'Role', 'Vacation', 'Sector', 'SectorPost', 'WorkdayOccurrence', 'SalaryAdjustment', 'RhSettings'],
  operacoes: ['GET /api/pessoas/csv?lista=colaboradores|ferias', 'POST /api/pessoas/import (dry-run → commit)', 'GET/POST /api/pessoas/backup', '$transaction deleteMany'],
  fluxo: `flowchart TD
  A["/pessoas/backup"] --> B["Exportar Colaboradores ou Férias"]
  A --> C["Escolher CSV"] --> D["Prévia: novos, ignorados, erros"] --> E{"Importar?"}
  E -->|"Sim"| F["Criar colaboradores e funções"]
  A --> G["Salvar cópia"]
  A --> H["Restaurar cópia"] --> I["Confirmar substituição"]
  A --> J{"Master?"}
  J -->|"Sim"| K["Apagar tudo"] --> L["Confirmar digitando APAGAR"]`,
  tokens: ['color.feedback.danger-bg', 'color.feedback.danger-fg', 'color.brand.tint-100', 'color.feedback.notice-bg'],
  layout: ['Grade 2×2 de cards.'],
  componentes: [...SHELL, ['Card', 'Cards de ação'], ['Input type=file', 'CSV e cópia'], ['Table', 'Prévia da importação'], ['AlertDialog', 'Confirmações']],
  icones: [...ICON_NAV, ['FileSpreadsheet', 'Exportar'], ['Upload', 'Importar'], ['ArrowLeftRight', 'Cópia'], ['TriangleAlert', 'Apagar'], ['Lock', 'Arquivo confidencial']],
  copy: { titulo: 'Backup e Dados', subtitulo: 'Exporte para o Excel, traga a planilha atual de colaboradores ou guarde uma cópia completa.', ctas: ['Colaboradores', 'Férias', 'Escolher CSV', 'Salvar cópia', 'Restaurar cópia', 'Apagar tudo'], campos: [['Importar', 'Planilha salva como CSV com as colunas Nome, Função, Admissão e Nascimento. Opcionais: Mês de férias, Salário, Última avaliação, Início aquisitivo, Dias usufruídos. Nomes já cadastrados são ignorados.'], ['Apagar', 'Remove colaboradores e férias deste controle. Salve uma cópia antes.']], sucesso: ['{n} colaboradores importados, {m} ignorados.'], confirmacoes: ['Digite APAGAR para remover todos os dados de pessoas.'] },
  micro: ['Prévia mostra linhas com erro em vermelho.', 'Download com aviso "contém dados pessoais".'],
  qa: ['Reimportar não duplica.', 'CSV sem salário quando o toggle está desligado.', 'Operador não vê Apagar.'],
  heuristicas: [['Prevenção de erros', 'Prévia e confirmação.'], ['Privacidade', 'Aviso e controle de salário na exportação.'], ['Consistência', 'Mesmo padrão de backup dos módulos.']],
},
];
