const ICON_NAV = [['LayoutDashboard', 'Menu · Dashboard'], ['Plus', 'Menu · Nova Ocorrência'], ['ListChecks', 'Menu · Acompanhamento de NFD'], ['ChartColumn', 'Menu · Gráficos e Indicadores'], ['Settings2', 'Menu · Motivos e Status'], ['DatabaseBackup', 'Menu · Backup e Dados']];
const SHELL = [['Sidebar', 'AppShell com o menu do módulo NFD'], ['Sonner', 'Toasts de sucesso e erro']];
const MODELS = ['NfdOccurrence', 'NfdReason', 'NfdStatus', 'NfdHistory'];

module.exports = [
{
  id: 'nfd-dashboard', modulo: 'nfd', rota: '/nfd', nav: '▦ Dashboard',
  titulo: 'Visão geral (NFD)', eyebrow: 'PAINEL OPERACIONAL', descricao: 'Acompanhe cada devolução a fornecedores, do registro à coleta.',
  prd: {
    objetivo: 'Dar a situação atual das devoluções a fornecedores em uma tela: totais, em andamento, distribuição por status e motivo, e as ocorrências mais antigas ainda abertas.',
    problema: 'Devoluções paradas (aguardando autorização ou coleta) geram perda financeira e não eram visíveis sem abrir a planilha.',
    usuarios: ['Analista de devoluções', 'Encarregado de logística', 'Gestor'],
    requisitos: [
      'MetricGrid: Total de ocorrências, Em andamento (status não final), Valor devolvido (soma de returnValue) com nota de período.',
      'Card "Status das ocorrências — Situação atual": barras horizontais com quantidade e % por status, na ordem cadastrada.',
      'HeroPanel "Uma NFO. Todo o histórico." com botão "Consultar ocorrências →" para /nfd/ocorrencias.',
      'Card "Motivos das ocorrências — Todas as ocorrências": ranking por motivo.',
      'Card "Mais antigas em andamento": 5 ocorrências não finais com maior tempo desde openedAt, mostrando NFO, fornecedor, status e dias em aberto; botão "Ver todas →".',
      'Botão "+ Nova ocorrência" no cabeçalho.',
      'Alerta de armazenamento (StorageAlert) quando a gravação falhar.',
    ],
    regras: ['"Em andamento" = status com final=false.', 'Dias em aberto = hoje − openedAt.', 'Clicar em uma barra de status abre a lista já filtrada por aquele status.'],
    metricas: ['Redução do tempo médio em aberto das ocorrências.', 'Uso diário do painel pela equipe.'],
  },
  models: MODELS,
  operacoes: ['prisma.nfdOccurrence.groupBy({ by: ["statusId"], _count: true })', 'prisma.nfdOccurrence.groupBy({ by: ["reasonId"], _count: true })', 'prisma.nfdOccurrence.aggregate({ _sum: { returnValue: true } })', 'prisma.nfdOccurrence.findMany({ where: { status: { final: false } }, orderBy: { openedAt: "asc" }, take: 5 })'],
  fluxo: `flowchart TD
  A["/nfd Dashboard"] --> B["Métricas"]
  A --> C["Status das ocorrências"]
  A --> D["Motivos das ocorrências"]
  A --> E["Mais antigas em andamento"]
  C -->|"clique em um status"| F["/nfd/ocorrencias?status=..."]
  E -->|"clique na linha"| G["Dialog Detalhes da ocorrência"]
  E -->|"Ver todas"| H["Lista: abertas, mais antigas primeiro"]
  A -->|"+ Nova ocorrência"| I["/nfd/nova"]
  A -->|"Consultar ocorrências"| F`,
  tokens: ['typography.metric', 'color.brand.tint-100', 'color.feedback.warning-bg', 'color.feedback.warning-fg', 'color.chart.series', 'shadow.card-home'],
  layout: ['PageHeader com botão primário à direita.', 'MetricGrid de 3 colunas.', 'Linha 2: Status (2/3) + HeroPanel laranja (1/3).', 'Linha 3: Motivos (1/2) + Mais antigas (1/2).'],
  componentes: [...SHELL, ['Card', 'MetricCard, painéis'], ['BarList (custom)', 'Status e motivos com barra proporcional'], ['Table', 'Mais antigas em andamento'], ['Badge', 'Status'], ['Button', 'Nova ocorrência, Consultar, Ver todas'], ['Alert', 'StorageAlert'], ['Skeleton', 'Carregamento']],
  icones: [...ICON_NAV, ['PackageX', 'Marca do módulo'], ['ArrowRight', 'Ver todas / Consultar'], ['Clock', 'Dias em aberto'], ['CircleDollarSign', 'Métrica de valor']],
  copy: {
    titulo: 'Visão geral', subtitulo: 'Acompanhe cada devolução a fornecedores, do registro à coleta.',
    ctas: ['+ Nova ocorrência', 'Consultar ocorrências →', 'Ver todas →'],
    campos: [['HeroPanel', 'CONTROLE DE PONTA A PONTA · "Uma NFO. Todo o histórico." · "Consulte NFD, coleta, transportadora e alterações de status em um só lugar."']],
    vazio: 'Nenhuma ocorrência registrada ainda. Comece pela nota fiscal de origem.',
  },
  micro: ['Barras animam de 0 até o valor (300ms, desligado com reduced-motion).', 'Hover numa barra mostra tooltip "12 ocorrências · 8%".', 'Linha das mais antigas com >30 dias ganha fundo #fff7f0.'],
  qa: ['Soma das barras de status = total de ocorrências.', 'Status final não aparece em "Mais antigas em andamento".', 'Clique em status leva à lista com o filtro aplicado.', 'Valor exibido em R$ pt-BR.'],
  heuristicas: [['Visibilidade do status do sistema', 'Situação atual de todas as NFD em uma tela.'], ['Reconhecer em vez de lembrar', 'Atalhos para a lista já filtrada.'], ['Estética minimalista', 'Somente 3 métricas e 3 blocos.']],
},
{
  id: 'nfd-nova', modulo: 'nfd', rota: '/nfd/nova  (edição: /nfd/[id]/editar)', nav: '＋ Nova Ocorrência',
  titulo: 'Nova ocorrência (NFD)', eyebrow: 'REGISTRO DE DEVOLUÇÃO', descricao: 'Comece pela nota fiscal de origem e preencha os dados da devolução ao fornecedor.',
  prd: {
    objetivo: 'Registrar (ou editar) uma devolução a fornecedor a partir da NFO, com motivo, status e dados de NFD, CT-e, coleta e valores.',
    problema: 'Registros incompletos ou duplicados na planilha dificultavam cobrar fornecedores e transportadoras.',
    usuarios: ['Analista de devoluções'],
    requisitos: [
      'Passo 01 "Nota fiscal de origem": campo Número da NFO (obrigatório). Os demais campos ficam desabilitados até a NFO ser informada.',
      'Passo 02 "Informações da ocorrência": Fornecedor*, Motivo* (select), Data de início* (padrão hoje), Status* (padrão = 1º status), CTE, Transportadora, Número da NFD, Emissão da NFD, Data da coleta, Total NFD (R$), Valor da devolução (R$).',
      'Fornecedor e transportadora com autocomplete a partir dos valores já usados.',
      'Ao informar NFO já existente, avisar e oferecer abrir a ocorrência existente.',
      'Salvar cria o registro e um item de histórico "Criação"; na edição, cada campo alterado gera histórico "Edição" e troca de status gera "Status".',
      'Botões Cancelar (volta sem salvar) e Salvar ocorrência.',
    ],
    regras: [
      'Várias NFO na mesma ocorrência são separadas por "/".',
      'Datas opcionais não podem ser anteriores à Data de início (coleta, emissão NFD).',
      'Valores ≥ 0, duas casas decimais.',
      'Ao escolher um status final sem data de coleta e o status for "Coletado", sugerir a data de hoje.',
    ],
    metricas: ['Tempo médio de cadastro < 60 s.', 'Ocorrências duplicadas por NFO = 0.'],
  },
  models: MODELS,
  operacoes: ['prisma.nfdOccurrence.findFirst({ where: { nfo: { contains: nfo } } })', 'prisma.nfdOccurrence.create({ data: {..., history: { create: { type: "Criação", message } } } })', 'prisma.nfdOccurrence.update + nfdHistory.createMany (diff)'],
  fluxo: `flowchart TD
  A["/nfd/nova"] --> B["Passo 01: informar NFO"]
  B --> C{"NFO já cadastrada?"}
  C -->|"Sim"| D["Aviso com link Abrir ocorrência existente"]
  C -->|"Não"| E["Libera passo 02"]
  D -->|"Continuar mesmo assim"| E
  E --> F["Fornecedor, motivo, data, status e opcionais"]
  F --> G["Salvar ocorrência"]
  G --> H{"Validação ok?"}
  H -->|"Não"| I["Erros nos campos"] --> F
  H -->|"Sim"| J["Criar + histórico Criação"]
  J --> K["Toast e ir para /nfd/ocorrencias com a nova linha destacada"]
  F -->|"Cancelar"| L["Voltar à página anterior"]`,
  tokens: ['layout.input-min-height', 'radius.sm', 'color.neutral.input-border', 'color.feedback.required', 'typography.label', 'typography.hint', 'color.brand.tint-100'],
  layout: ['StepPanel 01 com o campo NFO (largura metade) e dica abaixo.', 'StepPanel 02 com form-grid de 2 colunas (gap 20px).', 'Rodapé do formulário alinhado à direita: Cancelar (outline) + Salvar ocorrência (primário).'],
  componentes: [...SHELL, ['Form (react-hook-form + zod)', 'Formulário inteiro'], ['Input', 'NFO, CTE, NFD, valores'], ['Combobox (Command + Popover)', 'Fornecedor e Transportadora com sugestões'], ['Select', 'Motivo e Status'], ['DateField', 'Datas'], ['MoneyInput', 'Total NFD e Valor da devolução'], ['Alert', 'Aviso de NFO duplicada'], ['Button', 'Cancelar / Salvar']],
  icones: [...ICON_NAV, ['FileText', 'Passo 01 NFO'], ['ClipboardList', 'Passo 02'], ['Truck', 'Transportadora'], ['TriangleAlert', 'NFO duplicada'], ['Save', 'Salvar ocorrência']],
  copy: {
    titulo: 'Nova ocorrência (edição: "Editar ocorrência")', subtitulo: 'Comece pela nota fiscal de origem e preencha os dados da devolução ao fornecedor.',
    ctas: ['Cancelar', 'Salvar ocorrência'],
    campos: [['Número da NFO', 'placeholder "Ex.: 123456" · dica "Informe o número para liberar o cadastro. Havendo mais de uma NFO, separe com “/”."'], ['Fornecedor', 'placeholder "Nome do fornecedor"'], ['Motivo', 'opção inicial "Selecione o motivo"'], ['CTE (opcional)', 'placeholder "Número do CTE"'], ['Número da NFD (opcional)', 'placeholder "Informe se já emitida"'], ['Valores', 'placeholder "0,00"']],
    sucesso: ['Ocorrência da NFO {nfo} registrada.', 'Ocorrência atualizada.'],
    erros: ['Informe o número da NFO.', 'Selecione o motivo.', 'A data da coleta não pode ser anterior à data de início.', 'A NFO {nfo} já tem uma ocorrência ({status}).'],
  },
  micro: ['Passo 02 fica com opacidade 50% e inert até a NFO ser digitada; ao liberar, faz fade-in.', 'Valores formatam para 1.234,56 ao sair do campo.', 'Ctrl+Enter salva.', 'Ao sair com alterações não salvas, perguntar antes.'],
  qa: ['Sem NFO, nenhum outro campo é editável.', 'Status inicial = primeiro status cadastrado.', 'Edição grava histórico apenas dos campos alterados.', 'NFO "123/456" é aceita e pesquisável por "456".'],
  heuristicas: [['Prevenção de erros', 'Passo 02 bloqueado sem NFO; aviso de duplicidade.'], ['Flexibilidade e eficiência', 'Autocomplete e Ctrl+Enter.'], ['Correspondência com o mundo real', 'Vocabulário fiscal: NFO, NFD, CTE.']],
},
{
  id: 'nfd-ocorrencias', modulo: 'nfd', rota: '/nfd/ocorrencias', nav: '☷ Acompanhamento de NFD',
  titulo: 'Acompanhamento de NFD', eyebrow: 'RASTREABILIDADE', descricao: 'Consulte, filtre e atualize cada devolução a fornecedores.',
  prd: {
    objetivo: 'Localizar qualquer ocorrência, ver o histórico completo e atualizar status rapidamente.',
    problema: 'Com mais de mil ocorrências, achar uma NFD e saber em que pé está exigia procurar na planilha.',
    usuarios: ['Analista de devoluções', 'Compras', 'Fiscal'],
    requisitos: [
      'FilterBar: Pesquisar (NFO, CTE, NFD, fornecedor ou transportadora), Motivo, Status, Fornecedor, De, Até, Limpar filtros.',
      'Ordenação: Mais recentes primeiro / Mais antigas primeiro.',
      'Tabela com NFO, Fornecedor, Motivo, Status (badge), Início, NFD, Coleta, Valor e ações Detalhes, Status, Editar, Excluir.',
      'Paginação incremental: "Mostrar mais N (restam X)" de 100 em 100.',
      'Dialog "Detalhes da ocorrência": todos os campos + HistoryTimeline.',
      'Dialog "Alterar status": select do novo status + observação; grava histórico.',
      'Filtros refletidos na URL para compartilhar a busca.',
    ],
    regras: ['Busca ignora acentos e maiúsculas.', 'Filtro De/Até usa openedAt.', 'Excluir pede confirmação e é permitido apenas a master (operador vê o botão desabilitado com tooltip).'],
    metricas: ['Tempo para localizar uma NFD < 10 s.', 'Atualização de status em 2 cliques.'],
  },
  models: MODELS,
  operacoes: ['prisma.nfdOccurrence.findMany({ where: filtros, orderBy: { openedAt }, take: 100, skip })', 'prisma.nfdOccurrence.update({ data: { statusId, history: { create: { type: "Status" } } } })', 'prisma.nfdOccurrence.delete (master)'],
  fluxo: `flowchart TD
  A["/nfd/ocorrencias"] --> B["Aplicar filtros e busca"]
  B --> C["Tabela paginada"]
  C --> D["Detalhes"] --> E["Dialog com campos e histórico"]
  C --> F["Status"] --> G["Dialog Alterar status"] --> H["Salvar + histórico"] --> C
  C --> I["Editar"] --> J["/nfd/id/editar"]
  C --> K["Excluir"] --> L{"Master?"}
  L -->|"Não"| M["Botão desabilitado"]
  L -->|"Sim"| N["Confirmar exclusão"] --> C
  C --> O["Mostrar mais 100"] --> C`,
  tokens: ['typography.table', 'typography.table-head', 'color.neutral.table-head', 'color.feedback.warning-bg', 'color.feedback.success-bg', 'radius.dialog', 'shadow.dialog', 'color.neutral.overlay'],
  layout: ['FilterBar em grade 2fr + 5 colunas + botão.', 'Panel "Ocorrências" com select de ordenação no panel-head.', 'Tabela com rolagem horizontal em telas < 1100px; ações sempre na última coluna.'],
  componentes: [...SHELL, ['Input (search)', 'Pesquisar'], ['Select', 'Motivo, Status, Fornecedor, Ordenação'], ['DateField', 'De / Até'], ['DataTable', 'Ocorrências'], ['Badge', 'Status (StatusBadge)'], ['Dialog', 'Detalhes da ocorrência, Alterar status'], ['ScrollArea', 'HistoryTimeline'], ['AlertDialog', 'Excluir'], ['Tooltip', 'Ação não permitida']],
  icones: [...ICON_NAV, ['Search', 'Pesquisar'], ['FilterX', 'Limpar filtros'], ['Eye', 'Detalhes'], ['RefreshCw', 'Alterar status'], ['Pencil', 'Editar'], ['Trash2', 'Excluir'], ['History', 'Histórico'], ['X', 'Fechar dialog']],
  copy: {
    titulo: 'Acompanhamento de NFD', subtitulo: 'Consulte, filtre e atualize cada devolução a fornecedores.',
    ctas: ['+ Nova ocorrência', 'Limpar filtros', 'Mostrar mais {n} (restam {x})', 'Salvar status'],
    campos: [['Pesquisar', 'placeholder "NFO, CTE, NFD, fornecedor ou transportadora"'], ['Selects', '"Todos os motivos", "Todos os status", "Todos os fornecedores"'], ['Dialog', 'título "Detalhes da ocorrência"']],
    vazio: 'Nenhuma ocorrência encontrada com esses filtros. Limpe os filtros ou ajuste o período.',
    sucesso: ['Status alterado para {status}.', 'Ocorrência excluída.'],
    confirmacoes: ['Excluir a ocorrência da NFO {nfo}? O histórico também será apagado. Esta ação não pode ser desfeita.'],
  },
  micro: ['Busca com debounce de 250ms e contador "N ocorrências".', 'Linha clicável abre Detalhes; botões da linha não propagam o clique.', 'Após alterar status, o badge troca com transição de cor e a linha pisca.', 'Esc fecha dialogs.'],
  qa: ['Busca "hypera" encontra "HYPERA".', 'Filtros persistem ao voltar de Editar.', 'Histórico mostra data/hora, tipo, mensagem e usuário.', 'Paginação não duplica linhas.', 'Operador não consegue excluir via API.'],
  heuristicas: [['Controle e liberdade', 'Limpar filtros em um clique; Esc fecha dialogs.'], ['Visibilidade do status', 'Badge colorido e contador de resultados.'], ['Prevenção de erros', 'Exclusão restrita e confirmada.']],
},
{
  id: 'nfd-graficos', modulo: 'nfd', rota: '/nfd/graficos', nav: '▥ Gráficos e Indicadores',
  titulo: 'Gráficos e indicadores (NFD)', eyebrow: 'ANÁLISE OPERACIONAL', descricao: 'Ocorrências por data de início (agrupadas por mês quando o período é longo), situação atual, fornecedores e transportadoras.',
  prd: {
    objetivo: 'Analisar tendências de devolução a fornecedores e identificar fornecedores e transportadoras críticos.',
    problema: 'Reuniões com fornecedores precisavam de números consolidados que eram montados à mão.',
    usuarios: ['Gestor de logística', 'Compras'],
    requisitos: [
      'Filtros: De, Até, Motivo, Fornecedor, Limpar filtros.',
      'Gráfico "Ocorrências ao longo do tempo" (colunas por dia; por mês quando o período > 62 dias).',
      'Gráfico "Status das ocorrências" (rosca) e "Motivos das ocorrências" (barras horizontais).',
      'Gráfico "Evolução por status" (colunas empilhadas pela data de início, com base no status atual).',
      '"Fornecedores com maior valor devolvido" — Top 10 pela soma de returnValue.',
      '"Transportadoras" — Top 10 pela quantidade de ocorrências com transportadora informada.',
    ],
    regras: ['Período padrão: últimos 12 meses.', 'Ocorrências sem transportadora não entram no Top 10 de transportadoras.', 'Cores de série seguem a ordem fixa de color.chart.series.'],
    metricas: ['Gráficos usados na reunião mensal com fornecedores.'],
  },
  models: MODELS,
  operacoes: ['prisma.$queryRaw date_trunc(day|month, "openedAt") GROUP BY', 'prisma.nfdOccurrence.groupBy({ by: ["fornecedor"], _sum: { returnValue: true }, orderBy: { _sum: { returnValue: "desc" } }, take: 10 })', 'groupBy carrier com _count'],
  fluxo: `flowchart TD
  A["/nfd/graficos"] --> B["Filtros: período, motivo, fornecedor"]
  B --> C{"Período maior que 62 dias?"}
  C -->|"Sim"| D["Agrupar por mês"]
  C -->|"Não"| E["Agrupar por dia"]
  D --> F["Renderizar 6 gráficos"]
  E --> F
  F -->|"clique em barra de fornecedor"| G["/nfd/ocorrencias?fornecedor=..."]`,
  tokens: ['color.chart.series', 'typography.hint', 'radius.xl', 'color.neutral.border'],
  layout: ['FilterBar no topo.', 'Grade 2 colunas de ChartCard; "Ao longo do tempo" e "Evolução por status" ocupam a largura toda.'],
  componentes: [...SHELL, ['Chart (Recharts via shadcn)', 'BarChart, PieChart (rosca), BarChart empilhado'], ['Card', 'ChartCard'], ['Select', 'Motivo, Fornecedor'], ['DateField', 'De / Até'], ['BarList', 'Top 10 fornecedores e transportadoras']],
  icones: [...ICON_NAV, ['ChartLine', 'Ao longo do tempo'], ['ChartPie', 'Status'], ['Truck', 'Transportadoras'], ['FilterX', 'Limpar filtros']],
  copy: {
    titulo: 'Gráficos e indicadores', subtitulo: 'Ocorrências por data de início (agrupadas por mês quando o período é longo), situação atual, fornecedores e transportadoras.',
    ctas: ['Limpar filtros'],
    campos: [['Evolução por status', 'Agrupadas pela data de início, com base no status atual.'], ['Fornecedores', 'Top 10 pela soma do valor da devolução.'], ['Transportadoras', 'Top 10 pela quantidade de ocorrências com transportadora informada.']],
    vazio: 'Sem dados no período escolhido.',
  },
  micro: ['Tooltip com data no formato dd/mm/aaaa ou mmm/aaaa e valor pt-BR.', 'Legenda clicável oculta/mostra séries.', 'Skeleton do tamanho do gráfico durante o carregamento.'],
  qa: ['Troca automática dia→mês acima de 62 dias.', 'Top 10 respeita os filtros.', 'Gráficos têm alternativa textual (tabela sr-only ou aria-label com resumo).'],
  heuristicas: [['Correspondência com o mundo real', 'Agrupamento por mês para períodos longos.'], ['Flexibilidade', 'Filtros combináveis e drill-down para a lista.'], ['Estética minimalista', 'Uma pergunta por gráfico.']],
},
{
  id: 'nfd-cadastros', modulo: 'nfd', rota: '/nfd/cadastros', nav: '⚙ Motivos e Status',
  titulo: 'Motivos e status (NFD)', eyebrow: 'CADASTROS', descricao: 'Defina os motivos de devolução e os status da NFD usados nos formulários, filtros e gráficos.',
  prd: {
    objetivo: 'Manter as listas de motivos e status do módulo, incluindo quais status concluem a NFD.',
    problema: 'Listas fixas no código não acompanham a operação (novos motivos, novos destinos como descarte ou doação).',
    usuarios: ['Analista sênior', 'Master'],
    requisitos: [
      'Painel "Motivos de devolução": lista editável inline (renomear), excluir, reordenar; campo "Novo motivo" + "+ Adicionar".',
      'Painel "Status da NFD": lista editável com checkbox "Conclui a NFD", reordenar (o 1º é o inicial), excluir; campo "Novo status" + checkbox + "+ Adicionar".',
      'Cada item mostra quantas ocorrências o usam.',
    ],
    regras: [
      'Renomear atualiza as ocorrências existentes (FK, sem reescrita de texto).',
      'Só é possível excluir motivos/status sem ocorrências.',
      'Nomes únicos (case-insensitive).',
      'Deve existir ao menos um status não final.',
      'Status final deixa de contar como "em andamento" nos indicadores.',
    ],
    metricas: ['Nenhum motivo "Outros" genérico com mais de 10% das ocorrências.'],
  },
  models: ['NfdReason', 'NfdStatus'],
  operacoes: ['prisma.nfdReason.findMany({ include: { _count: { select: { occurrences: true } } }, orderBy: { ordem: "asc" } })', 'create / update (nome, ordem, final) / delete quando _count = 0'],
  fluxo: `flowchart TD
  A["/nfd/cadastros"] --> B["Motivos"]
  A --> C["Status"]
  B --> D["Adicionar"] --> E{"Nome único?"}
  E -->|"Não"| F["Erro"]
  E -->|"Sim"| G["Criar"]
  B --> H["Renomear inline"] --> I["Salvar ao sair do campo"]
  B --> J["Excluir"] --> K{"Tem ocorrências?"}
  K -->|"Sim"| L["Bloqueado: mostra quantidade"]
  K -->|"Não"| M["Confirmar e excluir"]
  C --> N["Marcar Conclui a NFD"] --> O{"Restaria algum status não final?"}
  O -->|"Não"| P["Bloquear"]
  O -->|"Sim"| Q["Salvar"]
  C --> R["Arrastar para reordenar: 1º = inicial"]`,
  tokens: ['color.feedback.success-bg', 'color.feedback.success-fg', 'color.neutral.surface-2', 'radius.lg'],
  layout: ['Dois Panels lado a lado (1 coluna abaixo de 1100px).', 'Cada linha: alça de arrastar · input inline · contador · checkbox (status) · excluir.', 'Formulário de inclusão no rodapé do painel.'],
  componentes: [...SHELL, ['Card', 'Painéis'], ['Input', 'Edição inline e novo item'], ['Checkbox', 'Conclui a NFD'], ['Badge', 'Contador de uso e marca "inicial"/"final"'], ['Button', '+ Adicionar, excluir'], ['AlertDialog', 'Confirmar exclusão'], ['dnd-kit (sortable)', 'Reordenar']],
  icones: [...ICON_NAV, ['GripVertical', 'Arrastar'], ['Plus', 'Adicionar'], ['Trash2', 'Excluir'], ['Flag', 'Status inicial'], ['CircleCheck', 'Status final']],
  copy: {
    titulo: 'Motivos e status', subtitulo: 'Defina os motivos de devolução e os status da NFD usados nos formulários, filtros e gráficos.',
    ctas: ['+ Adicionar'],
    campos: [['Motivos (dica)', 'Edite o nome direto na lista. Renomear atualiza as ocorrências existentes; só é possível excluir motivos sem ocorrências.'], ['Status (dica)', 'O primeiro status é o inicial de novas ocorrências. Marque “Conclui a NFD” nos status finais: eles deixam de contar como “em andamento” nos indicadores.'], ['Novo motivo', 'placeholder "Ex.: Produto avariado"'], ['Novo status', 'placeholder "Ex.: NFD emitida"']],
    sucesso: ['Motivo "{nome}" adicionado.', 'Status renomeado. {n} ocorrências atualizadas.'],
    erros: ['Já existe um item com esse nome.', 'Não é possível excluir: {n} ocorrências usam este item.', 'Mantenha pelo menos um status que não conclua a NFD.'],
  },
  micro: ['Renomear salva no blur ou Enter; Esc desfaz.', 'Ao arrastar, a linha ganha sombra e um marcador mostra a posição.', 'Botão excluir desabilitado com tooltip quando há uso.'],
  qa: ['Renomear reflete imediatamente na lista de ocorrências.', 'Excluir bloqueado com uso > 0 também na API.', 'Reordenar altera o status padrão de nova ocorrência.'],
  heuristicas: [['Prevenção de erros', 'Exclusão só sem uso; sempre um status não final.'], ['Visibilidade do status', 'Contador de uso por item.'], ['Controle e liberdade', 'Esc desfaz a edição inline.']],
},
{
  id: 'nfd-backup', modulo: 'nfd', rota: '/nfd/backup', nav: '⇄ Backup e Dados',
  titulo: 'Backup e dados (NFD)', eyebrow: 'SEGURANÇA DOS REGISTROS', descricao: 'Preserve seu trabalho e leve os registros para outro dispositivo.',
  prd: {
    objetivo: 'Exportar e restaurar a base do módulo NFD e gerar relatório para Excel.',
    problema: 'No protótipo os dados ficam no navegador; mesmo no servidor, a equipe precisa de cópias e relatórios em Excel.',
    usuarios: ['Analista de devoluções', 'Master (restauração)'],
    requisitos: [
      'Notice explicando onde os dados ficam e a importância de cópias frequentes.',
      'Card "Exportar backup": baixa JSON completo (registros, históricos, motivos, status) com `app: "RIOSFARMA-NFD"`, `version`, `exportedAt`.',
      'Card "Restaurar backup": selecionar JSON, mostrar prévia (quantidade de registros, data da exportação) e confirmar substituição.',
      'Card "Relatório para Excel": CSV (separador ";", UTF-8 com BOM) com uma linha por ocorrência.',
    ],
    regras: ['Restaurar substitui toda a base do módulo, em transação; só master.', 'Arquivo de outro módulo (app diferente) é rejeitado.', 'Nome do arquivo: riosfarma-nfd-AAAA-MM-DD.json / .csv.'],
    metricas: ['Backup semanal realizado.'],
  },
  models: MODELS,
  operacoes: ['GET /api/nfd/export → JSON stream', 'POST /api/nfd/import (transação: deleteMany + createMany)', 'GET /api/nfd/report.csv'],
  fluxo: `flowchart TD
  A["/nfd/backup"] --> B["Baixar backup JSON"] --> C["Download riosfarma-nfd-data.json"]
  A --> D["Selecionar arquivo JSON"] --> E{"app = RIOSFARMA-NFD e JSON válido?"}
  E -->|"Não"| F["Erro: arquivo não é um backup deste módulo"]
  E -->|"Sim"| G["Prévia: N registros, exportado em data"]
  G --> H{"Confirmar substituição?"}
  H -->|"Não"| A
  H -->|"Sim"| I["Restaurar em transação"] --> J["Toast e voltar ao Dashboard"]
  A --> K["Baixar relatório CSV"] --> L["Download .csv para Excel"]`,
  tokens: ['color.feedback.notice-bg', 'color.feedback.notice-border', 'color.feedback.notice-fg', 'color.brand.tint-100', 'radius.lg'],
  layout: ['Notice no topo.', 'Grade de 3 cards (feature-icon + h2 + texto + ação), 1 coluna em mobile.'],
  componentes: [...SHELL, ['Alert', 'Notice sobre armazenamento'], ['Card', 'Três cards de ação'], ['Input type=file', 'ImportDropzone (accept=.json)'], ['AlertDialog', 'Confirmar restauração'], ['Button', 'Baixar backup JSON, Baixar relatório CSV']],
  icones: [...ICON_NAV, ['Download', 'Exportar backup'], ['Upload', 'Restaurar backup'], ['FileJson', 'Arquivo JSON'], ['FileSpreadsheet', 'Relatório CSV'], ['TriangleAlert', 'Aviso']],
  copy: {
    titulo: 'Backup e dados', subtitulo: 'Preserve seu trabalho e leve os registros para outro dispositivo.',
    ctas: ['Baixar backup JSON', 'Selecionar arquivo JSON', 'Baixar relatório CSV'],
    campos: [['Notice', 'Os dados ficam no navegador deste dispositivo. Para transferir registros, use o backup JSON. Limpar os dados do navegador, usar modo anônimo ou mudar a pasta do sistema pode tornar os registros indisponíveis. Mantenha cópias de segurança frequentes.'], ['Exportar', 'Uma cópia completa dos registros, históricos, motivos e status em JSON.'], ['Restaurar', 'Importe um backup deste sistema. A restauração substitui a base atual após confirmação.'], ['Excel', 'Todos os registros, com uma linha por ocorrência, em CSV para abrir no Excel.']],
    sucesso: ['Backup baixado.', 'Backup restaurado: {n} ocorrências.'],
    erros: ['Este arquivo não é um backup do módulo de devolução a fornecedores.', 'Arquivo inválido ou corrompido.'],
    confirmacoes: ['Substituir a base atual ({atual} ocorrências) pelo backup de {data} ({n} ocorrências)? Esta ação não pode ser desfeita.'],
  },
  micro: ['Botões mostram spinner enquanto o arquivo é gerado.', 'Arrastar um arquivo sobre o card de restauração destaca a borda em laranja.'],
  qa: ['CSV abre no Excel pt-BR com acentos corretos.', 'JSON de Clientes é rejeitado.', 'Restauração parcial nunca acontece (falha = rollback).', 'Operador não vê o card de restauração.'],
  heuristicas: [['Prevenção de erros', 'Prévia e confirmação antes de substituir.'], ['Reconhecer, diagnosticar e recuperar', 'Mensagem específica para arquivo de outro módulo.'], ['Ajuda e documentação', 'Notice explica riscos e boas práticas.']],
},
];
