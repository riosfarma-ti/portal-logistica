const ICON_NAV = [['LayoutDashboard', 'Menu · Dashboard'], ['Plus', 'Menu · Nova Devolução'], ['ListChecks', 'Menu · Acompanhamento'], ['ChartPie', 'Menu · KPIs'], ['ArrowLeftRight', 'Menu · Mercadorias c/ Vendedores'], ['ChartColumn', 'Menu · Gráficos e Indicadores'], ['Settings2', 'Menu · Motivos e Status'], ['DatabaseBackup', 'Menu · Backup e Dados']];
const SHELL = [['Sidebar', 'AppShell com o menu do módulo Clientes'], ['Sonner', 'Toasts']];
const MODELS = ['CliReturn', 'Customer', 'CliReason', 'CliStatus', 'CliReturnType', 'CliHistory'];

module.exports = [
{
  id: 'cli-dashboard', modulo: 'cli', rota: '/clientes', nav: '▦ Dashboard',
  titulo: 'Devoluções de clientes · Dashboard', eyebrow: 'PAINEL OPERACIONAL', descricao: 'Acompanhe cada devolução, do recebimento ao crédito.',
  prd: {
    objetivo: 'Mostrar a situação das devoluções de clientes, principais motivos e as mais antigas em andamento.',
    problema: 'Créditos atrasados geram atrito com clientes e vendedores; a carteira aberta não era visível.',
    usuarios: ['Atendimento ao cliente', 'Fiscal', 'Gestor comercial'],
    requisitos: [
      'MetricGrid: Total de devoluções, Em andamento (situação não final), Valor de crédito (soma de creditValue).',
      'Card "Situação das devoluções — Situação atual" com barras por situação.',
      'HeroPanel "Um cliente. Toda a devolução." com "Ver KPIs →".',
      'Card "Principais motivos — Top 10 por quantidade".',
      'Card "Mais antigas em andamento" (5) com "Ver todas →".',
      'Botão "+ Nova devolução".',
    ],
    regras: ['Em andamento = situação com final=false.', 'Idade = hoje − openedAt (ou createdAt se openedAt vazio).'],
    metricas: ['Tempo médio até o crédito.', 'Quantidade de devoluções abertas há mais de 30 dias.'],
  },
  models: MODELS,
  operacoes: ['groupBy statusId / reasonId (_count)', 'aggregate _sum creditValue', 'findMany abertas orderBy openedAt asc take 5'],
  fluxo: `flowchart TD
  A["/clientes"] --> B["Métricas"]
  A --> C["Situação das devoluções"] -->|"clique"| D["/clientes/devolucoes?situacao=..."]
  A --> E["Principais motivos"] -->|"clique"| F["/clientes/devolucoes?motivo=..."]
  A --> G["Mais antigas em andamento"] -->|"linha"| H["Dialog Devolução"]
  A -->|"Ver KPIs"| I["/clientes/kpis"]
  A -->|"+ Nova devolução"| J["/clientes/nova"]`,
  tokens: ['typography.metric', 'color.chart.series', 'color.feedback.warning-bg', 'color.brand.tint-100'],
  layout: ['Mesmo layout do Dashboard NFD: métricas, status + hero, motivos + mais antigas.'],
  componentes: [...SHELL, ['Card', 'MetricCard e painéis'], ['BarList', 'Situações e motivos'], ['Table', 'Mais antigas'], ['Badge', 'Situação'], ['Button', 'Ações']],
  icones: [...ICON_NAV, ['Undo2', 'Marca do módulo'], ['ArrowRight', 'Ver KPIs / Ver todas'], ['CircleDollarSign', 'Valor de crédito']],
  copy: {
    titulo: 'Devoluções de clientes', subtitulo: 'Acompanhe cada devolução, do recebimento ao crédito.',
    ctas: ['+ Nova devolução', 'Ver KPIs →', 'Ver todas →'],
    campos: [['HeroPanel', 'ATENDIMENTO AO CLIENTE · "Um cliente. Toda a devolução." · "Consulte notas fiscais e crédito, veja os KPIs por motivo e por cliente e envie a ocorrência ao fiscal."']],
    vazio: 'Nenhuma devolução registrada ainda.',
  },
  micro: ['Barras animadas na entrada.', 'Tooltip com quantidade e %.', 'Linhas com mais de 30 dias destacadas.'],
  qa: ['Top 10 de motivos correto com empates ordenados por nome.', 'Situações finais fora de "Mais antigas".', 'Valores em R$.'],
  heuristicas: [['Visibilidade do status', 'Carteira aberta e idade das devoluções.'], ['Consistência', 'Mesmo layout do dashboard de fornecedores.'], ['Reconhecer em vez de lembrar', 'Drill-down por clique.']],
},
{
  id: 'cli-nova', modulo: 'cli', rota: '/clientes/nova  (edição: /clientes/[id]/editar)', nav: '＋ Nova Devolução',
  titulo: 'Nova devolução de cliente', eyebrow: 'CADASTRO DE OCORRÊNCIA', descricao: 'Registre a devolução do cliente com as notas fiscais de origem e de entrada.',
  prd: {
    objetivo: 'Cadastrar uma devolução de cliente com NF de origem, NF de entrada, crédito, motivo, responsável e situação.',
    problema: 'Dados espalhados entre comercial, fiscal e logística atrasavam o crédito ao cliente.',
    usuarios: ['Atendimento ao cliente', 'Logística (recebimento)'],
    requisitos: [
      'Passo 01 "Cliente / Nota fiscal de origem": Início da ocorrência*, Cód. Cliente*, Razão social*, Nota fiscal*, Data emissão NF.',
      'Passo 02 "Entrada": Nota fiscal entrada, Data emissão NF entrada, Crédito, Valor do crédito (R$).',
      'Passo 03 "Responsável pela devolução": Motivo* (select), Vendedor (autocomplete), Tipo de devolução (select).',
      'Passo 04 "Status": Situação*, Data da entrada, Transportadora, Observações (textarea).',
      'Razão social preenchida automaticamente quando o código do cliente já existe (Customer).',
      'Cancelar / Salvar devolução; histórico de criação e edição como no NFD.',
    ],
    regras: ['Cód. Cliente novo cria Customer; código existente com razão social diferente pergunta se deve atualizar o cadastro.', 'Mesma NF + mesmo cliente já cadastrados geram aviso de possível duplicidade.', 'Situação padrão = primeira situação cadastrada.', 'Valor do crédito ≥ 0.'],
    metricas: ['Cadastro em < 90 s.', 'Duplicidades = 0.'],
  },
  models: MODELS,
  operacoes: ['prisma.customer.findUnique({ where: { cod } })', 'prisma.cliReturn.findFirst({ where: { customerCod, nf } })', 'prisma.$transaction([customer.upsert, cliReturn.create({ history: { create } })])'],
  fluxo: `flowchart TD
  A["/clientes/nova"] --> B["01 Cliente e NF de origem"]
  B --> C{"Cód. Cliente existe?"}
  C -->|"Sim"| D["Preenche razão social"]
  C -->|"Não"| E["Digitar razão social: novo cliente"]
  D --> F["02 Entrada"]
  E --> F
  F --> G["03 Motivo, vendedor, tipo"]
  G --> H["04 Situação, datas, transportadora, observações"]
  H --> I["Salvar devolução"]
  I --> J{"Mesma NF e cliente já existem?"}
  J -->|"Sim"| K["Aviso: abrir existente ou salvar mesmo assim"]
  J -->|"Não"| L["Criar + histórico"] --> M["Toast e ir para Acompanhamento"]
  K -->|"Salvar mesmo assim"| L`,
  tokens: ['layout.input-min-height', 'color.feedback.required', 'typography.label', 'typography.hint', 'color.brand.tint-100'],
  layout: ['Quatro StepPanels numerados 01–04 empilhados; form-grid de 2 colunas.', 'Observações ocupa a largura toda.', 'Rodapé com Cancelar + Salvar devolução.'],
  componentes: [...SHELL, ['Form + zod', 'Formulário'], ['Input', 'Códigos, NFs, crédito'], ['Combobox', 'Vendedor e Transportadora'], ['Select', 'Motivo, Tipo, Situação'], ['DateField', 'Datas'], ['MoneyInput', 'Valor do crédito'], ['Textarea', 'Observações'], ['Alert', 'Possível duplicidade']],
  icones: [...ICON_NAV, ['Building', 'Cliente'], ['FileInput', 'NF de entrada'], ['CircleDollarSign', 'Crédito'], ['UserRound', 'Vendedor'], ['Save', 'Salvar']],
  copy: {
    titulo: 'Nova devolução (edição: "Editar devolução")', subtitulo: 'Registre a devolução do cliente com as notas fiscais de origem e de entrada.',
    ctas: ['Cancelar', 'Salvar devolução'],
    campos: [['Cód. Cliente', 'placeholder "Ex.: 37770"'], ['Razão social', 'placeholder "Preenchida sozinha se o código já existir"'], ['Crédito', 'placeholder "Número do crédito"'], ['Valor do crédito (R$)', 'placeholder "0,00"']],
    sucesso: ['Devolução de {cliente} registrada.', 'Devolução atualizada.'],
    erros: ['Informe o código do cliente.', 'Informe a nota fiscal de origem.', 'Selecione o motivo.', 'Já existe uma devolução da NF {nf} para este cliente.'],
  },
  micro: ['Ao sair do Cód. Cliente, busca e preenche a razão social com um leve destaque amarelo de 1s.', 'Números dos passos ficam verdes quando os obrigatórios do passo estão completos.', 'Aviso ao sair com alterações não salvas.'],
  qa: ['Código existente preenche razão social.', 'Novo código cria Customer.', 'Edição grava histórico por campo.', 'Observações aceitam quebras de linha.'],
  heuristicas: [['Prevenção de erros', 'Autopreenchimento e aviso de duplicidade.'], ['Correspondência com o mundo real', 'Passos na ordem do processo fiscal.'], ['Visibilidade do status', 'Passos marcados como completos.']],
},
{
  id: 'cli-devolucoes', modulo: 'cli', rota: '/clientes/devolucoes', nav: '☷ Acompanhamento',
  titulo: 'Acompanhamento de devoluções', eyebrow: 'RASTREABILIDADE', descricao: 'Consulte, filtre, atualize e envie ao fiscal cada devolução de cliente.',
  prd: {
    objetivo: 'Localizar devoluções, ver resumo e histórico, alterar situação e montar o e-mail para o setor fiscal.',
    problema: 'O fiscal recebia pedidos incompletos e o comercial não sabia em que etapa estava o crédito.',
    usuarios: ['Atendimento', 'Fiscal', 'Vendedores (consulta)'],
    requisitos: [
      'FilterBar: Pesquisar (cód. cliente, razão social, nota fiscal, crédito, vendedor ou observação), Motivo, Situação, Vendedor, Tipo, De, Até, Limpar filtros.',
      'Ordenação: Mais recentes, Mais antigas, Maior valor do crédito.',
      'Tabela: Cliente (cód + razão), NF, NF entrada, Crédito, Valor, Motivo, Situação, Início, ações.',
      'Dialog "Devolução" com abas Resumo, Histórico e "E-mail ao fiscal".',
      'Aba E-mail: Para (e-mail do fiscal, lembrado), Seu nome (assinatura), Assunto, Mensagem (gerada e editável); ações Restaurar texto, Copiar mensagem, Baixar rascunho (.eml), Abrir no programa de e-mail (mailto).',
      'Dialog "Alterar situação".',
      'Paginação de 100 em 100.',
    ],
    regras: ['Mensagem padrão contém blocos CLIENTE, NOTA FISCAL DE ORIGEM, ENTRADA DA DEVOLUÇÃO, DEVOLUÇÃO; omite campos vazios.', 'O sistema não envia e-mail sozinho: gera rascunho; anexos são adicionados no cliente de e-mail.', 'mailto com mais de 1.900 caracteres avisa para usar Copiar ou .eml.', 'Destinatário e assinatura ficam salvos em CliMailSettings.'],
    metricas: ['Devoluções enviadas ao fiscal no mesmo dia do recebimento.'],
  },
  models: [...MODELS, 'CliMailSettings'],
  operacoes: ['findMany com filtros, orderBy creditValue desc nulls last', 'update statusId + history', 'cliMailSettings.upsert({ where: { id: 1 } })'],
  fluxo: `flowchart TD
  A["/clientes/devolucoes"] --> B["Filtros e busca"] --> C["Tabela"]
  C --> D["Abrir devolução"] --> E["Dialog: Resumo"]
  E --> F["Aba Histórico"]
  E --> G["Aba E-mail ao fiscal"]
  G --> H["Mensagem gerada a partir da devolução"]
  H --> I["Editar texto"]
  I --> J["Copiar mensagem"]
  I --> K["Baixar rascunho .eml"]
  I --> L{"mailto menor que 1900 caracteres?"}
  L -->|"Sim"| M["Abrir programa de e-mail"]
  L -->|"Não"| N["Toast: use Copiar ou .eml"]
  C --> O["Alterar situação"] --> P["Salvar + histórico"] --> C`,
  tokens: ['typography.table', 'typography.table-head', 'color.neutral.table-head', 'radius.dialog', 'shadow.dialog', 'color.feedback.info-bg', 'color.feedback.info-fg'],
  layout: ['FilterBar 2fr + 6 colunas.', 'Dialog largo (max 760px) com Tabs no topo.', 'Aba E-mail: grade de 2 colunas (Para, Seu nome), Assunto e Mensagem com largura total (17 linhas), rodapé de ações com quebra.'],
  componentes: [...SHELL, ['DataTable', 'Devoluções'], ['Select', 'Filtros e ordenação'], ['Dialog + Tabs', 'Devolução: Resumo / Histórico / E-mail ao fiscal'], ['Textarea', 'Mensagem (spellcheck off)'], ['Input type=email', 'Para'], ['Button', 'Restaurar texto, Copiar, Baixar .eml, Abrir no e-mail'], ['Alert', 'Nota sobre anexos'], ['Dialog', 'Alterar situação']],
  icones: [...ICON_NAV, ['Search', 'Pesquisar'], ['FilterX', 'Limpar'], ['Mail', 'E-mail ao fiscal'], ['Copy', 'Copiar mensagem'], ['FileDown', 'Baixar .eml'], ['ExternalLink', 'Abrir no programa de e-mail'], ['RotateCcw', 'Restaurar texto'], ['History', 'Histórico'], ['RefreshCw', 'Alterar situação']],
  copy: {
    titulo: 'Acompanhamento de devoluções', subtitulo: 'Consulte, filtre, atualize e envie ao fiscal cada devolução de cliente.',
    ctas: ['+ Nova devolução', 'Limpar filtros', 'Restaurar texto', 'Copiar mensagem', 'Baixar rascunho (.eml)', 'Abrir no programa de e-mail'],
    campos: [['Pesquisar', 'placeholder "Cód. cliente, razão social, nota fiscal, crédito, vendedor ou observação"'], ['Aba E-mail', 'Monte o e-mail para o setor fiscal com os dados desta devolução. O texto pode ser editado antes de enviar.'], ['Nota anexos', 'Anexos (PDF das notas fiscais, por exemplo) precisam ser adicionados por você no próprio programa de e-mail.'], ['Mensagem padrão', 'Prezados, / Solicito o tratamento fiscal da devolução de cliente abaixo. / CLIENTE … / NOTA FISCAL DE ORIGEM … / ENTRADA DA DEVOLUÇÃO … / DEVOLUÇÃO …']],
    vazio: 'Nenhuma devolução encontrada com esses filtros.',
    sucesso: ['Mensagem copiada.', 'Rascunho baixado.', 'Situação alterada para {situacao}.'],
    erros: ['Informe o e-mail do setor fiscal.', 'Mensagem longa: se o programa de e-mail cortar o texto, use Copiar mensagem ou o rascunho .eml.'],
  },
  micro: ['Copiar mostra check verde no botão por 1,5s.', 'Restaurar texto pede confirmação se o texto foi editado.', 'Tab do dialog lembrada durante a sessão.'],
  qa: ['Mensagem omite linhas de campos vazios.', '.eml abre no Outlook com assunto e corpo corretos.', 'Ordenação por valor coloca nulos no fim.', 'Destinatário lembrado entre sessões.'],
  heuristicas: [['Flexibilidade e eficiência', 'Três formas de levar o e-mail (copiar, .eml, mailto).'], ['Ajuda e documentação', 'Nota explicando que o sistema não envia nem anexa.'], ['Controle e liberdade', 'Restaurar texto desfaz edições.']],
},
{
  id: 'cli-kpis', modulo: 'cli', rota: '/clientes/kpis', nav: '◔ KPIs',
  titulo: 'KPIs por motivo e por cliente', eyebrow: 'INDICADORES', descricao: 'Quantidade e valor do crédito. Clique em uma linha para ver as devoluções no Acompanhamento.',
  prd: {
    objetivo: 'Mostrar quantidade e valor de crédito agrupados por motivo e por cliente para ações corretivas.',
    problema: 'Clientes reincidentes e motivos evitáveis (erro de digitação, pedido duplicado) não eram medidos.',
    usuarios: ['Gestor comercial', 'Qualidade'],
    requisitos: [
      'Filtros: De, Até, Motivo, Tipo de devolução, Limpar filtros.',
      'Tabela "KPIs por motivo": Motivo, Quantidade, % do total, Valor do crédito, % do valor, Ticket médio; ordenável clicando no título da coluna.',
      'Tabela "KPIs por cliente": busca (cliente ou código), seletor Mostrar (Top 10/20/50/100/Todos), colunas Cód., Razão social, Quantidade, Valor, último motivo.',
      'Clique em linha abre /clientes/devolucoes com o filtro correspondente.',
    ],
    regras: ['Percentuais calculados sobre o conjunto filtrado.', 'Ordenação padrão por quantidade desc.'],
    metricas: ['Redução de devoluções por erro interno trimestre a trimestre.'],
  },
  models: MODELS,
  operacoes: ['groupBy reasonId _count _sum creditValue', 'groupBy customerCod _count _sum creditValue take top'],
  fluxo: `flowchart TD
  A["/clientes/kpis"] --> B["Filtros"]
  B --> C["KPIs por motivo"]
  B --> D["KPIs por cliente"]
  C -->|"clique no cabeçalho"| E["Reordenar"]
  C -->|"clique na linha"| F["/clientes/devolucoes?motivo=..."]
  D --> G["Buscar cliente / escolher Top N"]
  D -->|"clique na linha"| H["/clientes/devolucoes?q=cod"]`,
  tokens: ['typography.table', 'color.brand.tint-50', 'color.brand.primary-hover'],
  layout: ['FilterBar.', 'Panel KPIs por motivo (largura total).', 'Panel KPIs por cliente com busca e seletor Top no panel-head.'],
  componentes: [...SHELL, ['DataTable (sortable)', 'Duas tabelas de KPI'], ['Select', 'Filtros e Top N'], ['Input (search)', 'Buscar cliente'], ['Progress', 'Barra inline do % na célula']],
  icones: [...ICON_NAV, ['ArrowUpDown', 'Coluna ordenável'], ['ArrowUp', 'Ordem asc'], ['ArrowDown', 'Ordem desc'], ['Search', 'Buscar cliente']],
  copy: {
    titulo: 'KPIs por motivo e por cliente', subtitulo: 'Quantidade e valor do crédito. Clique em uma linha para ver as devoluções no Acompanhamento.',
    ctas: ['Limpar filtros'],
    campos: [['Motivo (head)', 'Clique no título da coluna para ordenar'], ['Buscar', 'placeholder "Buscar cliente ou código"'], ['Mostrar', 'Top 10 · Top 20 · Top 50 · Top 100 · Todos']],
    vazio: 'Sem devoluções no período.',
  },
  micro: ['Cabeçalho ordenável mostra seta e aria-sort.', 'Hover na linha: fundo #fff7f0 e cursor pointer.', 'Barra de % cresce na entrada.'],
  qa: ['Soma das quantidades por motivo = total filtrado.', 'aria-sort correto nas colunas.', 'Clique na linha aplica filtro na lista.'],
  heuristicas: [['Flexibilidade e eficiência', 'Ordenação por qualquer coluna e Top N.'], ['Reconhecer em vez de lembrar', 'Drill-down direto para a lista.'], ['Estética minimalista', 'Duas tabelas, sem gráficos redundantes.']],
},
{
  id: 'cli-mercadorias', modulo: 'cli', rota: '/clientes/mercadorias', nav: '⇆ Mercadorias c/ Vendedores',
  titulo: 'Mercadorias com vendedores', eyebrow: 'CONTROLE DE MERCADORIAS', descricao: 'Acompanhe qual produto está com cada vendedor e se já foi entregue.',
  prd: {
    objetivo: 'Controlar produtos retirados por vendedores (amostras, trocas) até a entrega.',
    problema: 'Produtos saíam com vendedores sem registro de lote e quantidade, dificultando cobrança e rastreio.',
    usuarios: ['Logística', 'Supervisor comercial'],
    requisitos: [
      'Métricas: Itens cadastrados, Pendentes de entrega, Entregues, Quantidade pendente.',
      'Painel "Pendências por vendedor — Itens ainda não entregues" (lista por vendedor com quantidade).',
      'Formulário "Nova mercadoria": Código do produto*, Descrição*, Lote*, Quantidade*, Vendedor com o produto*, Status (Pendente de entrega/Entregue), Data do registro*, Data da entrega (só quando Entregue), Observações.',
      'Tabela "Mercadorias" com Baixar CSV, Backup JSON, Restaurar JSON; filtros Pesquisar, Vendedor, Status, Limpar.',
      'Ações por linha: Marcar como entregue, Editar, Excluir.',
    ],
    regras: ['Ao marcar Entregue sem data, usar hoje.', 'Nome do vendedor normalizado (mesma grafia) para agrupar.', 'Quantidade > 0, aceita decimais.'],
    metricas: ['Pendências com mais de 15 dias = 0.'],
  },
  models: ['SellerGood'],
  operacoes: ['sellerGood.groupBy({ by: ["vendedor"], where: { status: "PENDENTE" }, _sum: { quantidade: true }, _count: true })', 'create / update / delete'],
  fluxo: `flowchart TD
  A["/clientes/mercadorias"] --> B["Métricas e pendências por vendedor"]
  A --> C["Nova mercadoria"] --> D{"Status Entregue?"}
  D -->|"Sim"| E["Mostrar Data da entrega"]
  D -->|"Não"| F["Ocultar Data da entrega"]
  E --> G["Registrar"]
  F --> G
  G --> H["Tabela atualizada"]
  H --> I["Marcar como entregue"] --> H
  H --> J["Editar"] --> C
  H --> K["Excluir"] --> L["Confirmar"] --> H
  B -->|"clique no vendedor"| M["Filtrar tabela pelo vendedor"]`,
  tokens: ['color.feedback.warning-bg', 'color.feedback.warning-fg', 'color.feedback.success-bg', 'color.feedback.success-fg', 'typography.metric'],
  layout: ['MetricGrid de 4.', 'Linha: Pendências por vendedor (1/3) + Nova mercadoria (2/3).', 'Panel Mercadorias com botões de exportação no panel-head e FilterBar abaixo.'],
  componentes: [...SHELL, ['Card', 'Métricas e painéis'], ['Form', 'Nova mercadoria'], ['Combobox', 'Vendedor'], ['Select', 'Status'], ['Textarea', 'Observações'], ['DataTable', 'Mercadorias'], ['Badge', 'Pendente / Entregue'], ['Input type=file', 'Restaurar JSON'], ['AlertDialog', 'Excluir / Restaurar']],
  icones: [...ICON_NAV, ['PackageCheck', 'Marcar como entregue'], ['PackageOpen', 'Pendente'], ['FileSpreadsheet', 'Baixar CSV'], ['FileJson', 'Backup JSON'], ['Upload', 'Restaurar JSON'], ['Pencil', 'Editar'], ['Trash2', 'Excluir']],
  copy: {
    titulo: 'Mercadorias com vendedores', subtitulo: 'Acompanhe qual produto está com cada vendedor e se já foi entregue.',
    ctas: ['Registrar mercadoria', 'Cancelar edição', 'Baixar CSV', 'Backup JSON', 'Restaurar JSON', 'Limpar filtros'],
    campos: [['Pesquisar', 'placeholder "Código, descrição, lote ou vendedor"'], ['Status', 'Pendente de entrega · Entregue']],
    vazio: 'Nenhuma mercadoria com vendedores. Registre a primeira no formulário ao lado.',
    sucesso: ['Mercadoria registrada.', 'Marcada como entregue em {data}.'],
    erros: ['Informe código, descrição, lote, quantidade e vendedor.', 'Quantidade deve ser maior que zero.'],
    confirmacoes: ['Excluir {descricao} (lote {lote}) com {vendedor}?'],
  },
  micro: ['Campo Data da entrega aparece com slide-down ao escolher Entregue.', 'Ao editar, título vira "Editar mercadoria" e o botão "Salvar alterações".', 'Linha entregue fica com texto muted.'],
  qa: ['Pendências por vendedor somam só pendentes.', 'CSV respeita filtros atuais.', 'Restaurar JSON pede confirmação e substitui só as mercadorias.'],
  heuristicas: [['Visibilidade do status', 'Pendências por vendedor sempre visíveis.'], ['Prevenção de erros', 'Data de entrega só quando faz sentido.'], ['Flexibilidade', 'Exportação e backup no próprio painel.']],
},
{
  id: 'cli-graficos', modulo: 'cli', rota: '/clientes/graficos', nav: '▥ Gráficos e Indicadores',
  titulo: 'Gráficos e indicadores (Clientes)', eyebrow: 'ANÁLISE OPERACIONAL', descricao: 'Devoluções por data de início e situação atual.',
  prd: {
    objetivo: 'Visualizar a evolução das devoluções de clientes no tempo e por situação e motivo.',
    problema: 'Sazonalidade e picos de devolução não eram percebidos a tempo.',
    usuarios: ['Gestor comercial', 'Logística'],
    requisitos: ['Filtros: De, Até, Motivo, Agrupar por (Mês/Ano), Limpar filtros.', 'Gráficos: Devoluções ao longo do tempo; Situação das devoluções (rosca); Principais motivos (barras); Evolução por situação (empilhado).'],
    regras: ['Agrupamento escolhido pelo usuário (mês padrão).', 'Devoluções sem data de início usam createdAt.'],
    metricas: ['Uso em reunião mensal.'],
  },
  models: MODELS,
  operacoes: ['$queryRaw date_trunc(month|year, coalesce("openedAt","createdAt"))', 'groupBy statusId / reasonId'],
  fluxo: `flowchart TD
  A["/clientes/graficos"] --> B["Filtros e agrupamento"]
  B --> C["Ao longo do tempo"]
  B --> D["Situação"]
  B --> E["Principais motivos"]
  B --> F["Evolução por situação"]
  E -->|"clique"| G["/clientes/devolucoes?motivo=..."]`,
  tokens: ['color.chart.series', 'typography.hint', 'radius.xl'],
  layout: ['FilterBar; grade 2 colunas de ChartCard; séries temporais em largura total.'],
  componentes: [...SHELL, ['Chart (Recharts)', 'Barras, rosca, empilhado'], ['Card', 'ChartCard'], ['Select', 'Motivo, Agrupar por'], ['DateField', 'Período']],
  icones: [...ICON_NAV, ['ChartLine', 'Ao longo do tempo'], ['ChartPie', 'Situação'], ['FilterX', 'Limpar']],
  copy: { titulo: 'Gráficos e indicadores', subtitulo: 'Devoluções por data de início e situação atual.', ctas: ['Limpar filtros'], campos: [['Evolução por situação', 'Agrupadas pela data de início, com base na situação atual.'], ['Agrupar por', 'Mês · Ano']], vazio: 'Sem dados no período escolhido.' },
  micro: ['Troca de agrupamento anima as barras.', 'Tooltip pt-BR.'],
  qa: ['Agrupar por Ano soma corretamente.', 'Alternativa textual para leitores de tela.'],
  heuristicas: [['Flexibilidade', 'Agrupamento por mês ou ano.'], ['Consistência', 'Mesma estrutura dos gráficos NFD.'], ['Estética minimalista', 'Quatro gráficos essenciais.']],
},
{
  id: 'cli-cadastros', modulo: 'cli', rota: '/clientes/cadastros', nav: '⚙ Motivos e Status',
  titulo: 'Motivos, situações e tipos', eyebrow: 'CADASTROS', descricao: 'Defina as listas usadas nas devoluções de clientes. Renomear atualiza as devoluções existentes; só é possível excluir itens sem uso.',
  prd: {
    objetivo: 'Manter motivos, situações (com "Conclui a devolução") e tipos de devolução.',
    problema: 'Listas divergentes entre planilhas geravam KPIs inconsistentes.',
    usuarios: ['Master', 'Coordenação de atendimento'],
    requisitos: ['Três painéis: Motivos de devolução, Situação da devolução (com checkbox "Conclui a devolução", 1ª = inicial), Tipos de devolução.', 'Edição inline, reordenação, exclusão sem uso, contador de uso.'],
    regras: ['Nomes únicos.', 'Excluir só sem uso.', 'Sempre uma situação não final.'],
    metricas: ['Listas sem duplicidades.'],
  },
  models: ['CliReason', 'CliStatus', 'CliReturnType'],
  operacoes: ['findMany com _count.returns', 'create / update / delete condicionado'],
  fluxo: `flowchart TD
  A["/clientes/cadastros"] --> B["Motivos"]
  A --> C["Situações"]
  A --> D["Tipos"]
  B --> E["Adicionar / renomear / excluir sem uso"]
  C --> F["Marcar Conclui a devolução"] --> G{"Restaria situação não final?"}
  G -->|"Não"| H["Bloquear"]
  G -->|"Sim"| I["Salvar"]
  D --> E`,
  tokens: ['color.neutral.surface-2', 'color.feedback.success-bg', 'radius.lg'],
  layout: ['Três Panels em grade de 3 colunas (1 coluna < 1100px).'],
  componentes: [...SHELL, ['Card', 'Painéis'], ['Input', 'Inline e novo item'], ['Checkbox', 'Conclui a devolução'], ['Badge', 'Uso / inicial / final'], ['AlertDialog', 'Excluir'], ['dnd-kit', 'Reordenar']],
  icones: [...ICON_NAV, ['GripVertical', 'Arrastar'], ['Plus', 'Adicionar'], ['Trash2', 'Excluir']],
  copy: {
    titulo: 'Motivos, situações e tipos', subtitulo: 'Defina as listas usadas nas devoluções de clientes. Renomear atualiza as devoluções existentes; só é possível excluir itens sem uso.',
    ctas: ['+ Adicionar'],
    campos: [['Novo motivo', 'placeholder "Ex.: PRODUTO TROCADO"'], ['Nova situação', 'placeholder "Ex.: Aguardando fiscal"'], ['Situação (dica)', 'A primeira situação é a inicial de novas devoluções. Marque “Conclui a devolução” nas situações finais.'], ['Novo tipo', 'placeholder "Ex.: Troca"']],
    sucesso: ['Item adicionado.', 'Renomeado. {n} devoluções atualizadas.'],
    erros: ['Já existe um item com esse nome.', 'Não é possível excluir: {n} devoluções usam este item.'],
  },
  micro: ['Edição inline salva no blur; Esc desfaz.', 'Reordenar com arrastar e com teclado (Espaço + setas).'],
  qa: ['Exclusão bloqueada também na API.', 'Reordenar muda situação padrão.'],
  heuristicas: [['Prevenção de erros', 'Exclusão só sem uso.'], ['Consistência', 'Mesmo padrão do cadastro NFD.'], ['Controle e liberdade', 'Esc desfaz.']],
},
{
  id: 'cli-backup', modulo: 'cli', rota: '/clientes/backup', nav: '⇄ Backup e Dados',
  titulo: 'Backup e dados (Clientes)', eyebrow: 'SEGURANÇA DOS REGISTROS', descricao: 'Preserve seu trabalho e leve os registros para outro dispositivo. Os dados são independentes do módulo de fornecedores.',
  prd: {
    objetivo: 'Exportar/restaurar a base do módulo Clientes e gerar CSV para Excel.',
    problema: 'Necessidade de cópia de segurança e de análise em Excel.',
    usuarios: ['Atendimento', 'Master'],
    requisitos: ['Notice de armazenamento.', 'Exportar backup JSON (devoluções, históricos, motivos, situações, tipos) com app "RIOSFARMA-CLIENTES".', 'Restaurar backup com prévia e confirmação.', 'Relatório CSV com uma linha por devolução.'],
    regras: ['Rejeitar backups de outro app.', 'Restauração em transação, só master.'],
    metricas: ['Backup semanal.'],
  },
  models: MODELS,
  operacoes: ['GET /api/clientes/export', 'POST /api/clientes/import', 'GET /api/clientes/report.csv'],
  fluxo: `flowchart TD
  A["/clientes/backup"] --> B["Baixar backup JSON"]
  A --> C["Selecionar JSON"] --> D{"app = RIOSFARMA-CLIENTES?"}
  D -->|"Não"| E["Erro"]
  D -->|"Sim"| F["Prévia e confirmação"] --> G["Restaurar"]
  A --> H["Baixar relatório CSV"]`,
  tokens: ['color.feedback.notice-bg', 'color.feedback.notice-border', 'color.feedback.notice-fg', 'color.brand.tint-100'],
  layout: ['Notice + grade de 3 cards.'],
  componentes: [...SHELL, ['Alert', 'Notice'], ['Card', 'Cards de ação'], ['Input type=file', 'Restaurar'], ['AlertDialog', 'Confirmar restauração']],
  icones: [...ICON_NAV, ['Download', 'Exportar'], ['Upload', 'Restaurar'], ['FileSpreadsheet', 'CSV'], ['FileJson', 'JSON']],
  copy: {
    titulo: 'Backup e dados', subtitulo: 'Preserve seu trabalho e leve os registros para outro dispositivo.',
    ctas: ['Baixar backup JSON', 'Selecionar arquivo JSON', 'Baixar relatório CSV'],
    campos: [['Exportar', 'Uma cópia completa das devoluções, históricos, motivos, situações e tipos em JSON.'], ['Restaurar', 'Importe um backup deste módulo. A restauração substitui a base atual após confirmação.'], ['Excel', 'Todos os registros, com uma linha por devolução, em CSV para abrir no Excel.']],
    sucesso: ['Backup restaurado: {n} devoluções.'],
    erros: ['Este arquivo não é um backup do módulo de devolução de clientes.'],
    confirmacoes: ['Substituir a base atual pelo backup de {data} ({n} devoluções)? Esta ação não pode ser desfeita.'],
  },
  micro: ['Drag-and-drop de arquivo destaca o card.', 'Spinner nos downloads.'],
  qa: ['CSV com BOM e ";".', 'Backup NFD rejeitado.', 'Rollback em falha.'],
  heuristicas: [['Prevenção de erros', 'Prévia e confirmação.'], ['Reconhecer, diagnosticar e recuperar', 'Mensagem clara de arquivo errado.'], ['Consistência', 'Igual ao backup NFD.']],
},
];
