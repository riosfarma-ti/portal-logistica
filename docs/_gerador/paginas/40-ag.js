const ICON_NAV = [['CalendarDays', 'Menu · Agenda'], ['Plus', 'Menu · Novo agendamento'], ['ChartColumn', 'Menu · Indicadores'], ['ListChecks', 'Menu · Laboratórios e Transportadoras'], ['DatabaseBackup', 'Menu · Backup e Dados']];
const SHELL = [['Sidebar', 'AppShell do módulo Agendamento (tag "PILOTO")'], ['Sonner', 'Toasts']];
const ALL = ['AgSchedule', 'AgInvoice', 'AgAttachment', 'AgLab', 'AgCarrier'];

module.exports = [
{
  id: 'ag-agenda', modulo: 'ag', rota: '/agendamento', nav: '▦ Agenda',
  titulo: 'Agenda de recebimento', eyebrow: 'AGENDAMENTO DE RECEBIMENTO', descricao: 'Cargas agendadas por dia, com notas fiscais, volumes e situação do recebimento.',
  prd: {
    objetivo: 'Organizar a doca: ver as cargas do dia e dos próximos dias, identificar atrasos e atualizar o status do recebimento.',
    problema: 'Cargas chegando sem aviso ou fora do horário congestionavam o recebimento.',
    usuarios: ['Conferente / recebimento', 'Encarregado de logística', 'Compras'],
    requisitos: [
      'Métricas: Agendados para hoje, Volumes previstos hoje, Pendentes hoje, Recebidos hoje, Atrasados, Próximos 7 dias.',
      'QuickFilters: Hoje, Amanhã, Próximos 7 dias, Atrasados, Este mês, Tudo.',
      'FilterBar: Pesquisar (NF, motorista, placa, conhecimento), De, Até, Status, Laboratório, Transportadora, Limpar.',
      'Lista agrupada por dia (Collapsible): cabeçalho "Seg, 06/01/2026 · N cargas · V volumes"; tabela Hora, Laboratório (ColorTag), Transportadora (ColorTag), NFs (uma por linha), Volumes, Peso, Motorista/Placa, Status (StatusBadge), Anexos (clip), Ações.',
      'Ações: Editar, alterar Status rápido (menu), Excluir.',
      'Botão "+ Novo agendamento".',
    ],
    regras: ['Atrasado = status Aguardando Chegada e data/hora agendada < agora; linha com fundo #fff7f0.', 'Grupo de hoje aberto por padrão; dias passados recolhidos.', 'Ao mudar para Concluído sem data de recebimento, preencher com agora.', 'Escolher o filtro rápido Atrasados força Status = Aguardando Chegada; trocar de atalho limpa esse status.'],
    metricas: ['% de cargas com chegada no horário.', 'Não comparecimentos por transportadora.'],
  },
  models: ALL,
  operacoes: ['agSchedule.findMany({ where: { agendamento: { gte, lt }, status, labId, carrierId, OR: busca }, include: { lab, carrier, nfs, _count: { select: { anexos: true } } }, orderBy: { agendamento: "asc" } })', 'agSchedule.update({ data: { status, recebimento } })'],
  fluxo: `flowchart TD
  A["/agendamento"] --> B["Métricas do dia"]
  A --> C["Atalho: Hoje por padrão"]
  C --> D["Filtros adicionais"]
  D --> E["Grupos por dia"]
  E --> F["Linha do agendamento"]
  F --> G["Status rápido"] --> H{"Concluído?"}
  H -->|"Sim"| I["Preencher recebimento = agora"] --> J["Salvar"]
  H -->|"Não"| J
  F --> K["Editar"] --> L["/agendamento/id/editar"]
  F --> M["Anexo"] --> N["Abrir arquivo"]
  B -->|"Atrasados"| O["Atalho Atrasados"] --> E
  A -->|"+ Novo agendamento"| P["/agendamento/novo"]`,
  tokens: ['color.status-agendamento.aguardando-chegada', 'color.status-agendamento.em-recebimento', 'color.status-agendamento.concluido', 'color.status-agendamento.reagendado', 'color.status-agendamento.nao-compareceu', 'color.status-agendamento.cancelado', 'color.status-agendamento.sem-status', 'color.brand.tint-50', 'color.neutral.surface-2', 'radius.pill'],
  layout: ['MetricGrid de 6 (3×2).', 'QuickFilters em linha de pílulas (gap 6px).', 'FilterBar 2fr + 5 colunas + Limpar.', 'Cada dia é um card com cabeçalho #fdf9f5, seta que gira 90° ao abrir e tabela compacta.'],
  componentes: [...SHELL, ['Card', 'Métricas'], ['ToggleGroup', 'QuickFilters'], ['Collapsible', 'Grupo por dia'], ['Table', 'Cargas do dia'], ['Badge', 'StatusBadge e ColorTag'], ['DropdownMenu', 'Status rápido'], ['Tooltip', 'NFs e anexos'], ['AlertDialog', 'Excluir']],
  icones: [...ICON_NAV, ['CalendarClock', 'Marca do módulo'], ['Clock', 'Hora agendada / atrasado'], ['FlaskConical', 'Laboratório'], ['Truck', 'Transportadora'], ['Paperclip', 'Anexos'], ['ChevronRight', 'Abrir/fechar dia'], ['Search', 'Pesquisar'], ['MoreHorizontal', 'Ações']],
  copy: {
    titulo: 'Agenda de recebimento', subtitulo: 'Cargas agendadas por dia, com notas fiscais, volumes e situação do recebimento.',
    ctas: ['+ Novo agendamento', 'Hoje', 'Amanhã', 'Próximos 7 dias', 'Atrasados', 'Este mês', 'Tudo', 'Limpar'],
    campos: [['Pesquisar', 'placeholder "NF, motorista, placa, conhecimento"'], ['Cabeçalho do dia', '{Dia da semana}, {dd/mm/aaaa} · {n} cargas · {v} volumes']],
    vazio: 'Nenhuma carga agendada para este filtro.',
    sucesso: ['Status alterado para {status}.', 'Agendamento excluído.'],
    confirmacoes: ['Excluir o agendamento de {laboratorio} em {data hora}? Os anexos também serão apagados.'],
  },
  micro: ['Atalho ativo em laranja preenchido.', 'Seta do dia gira com transição de 150ms.', 'Linhas atrasadas com fundo laranja claro e ícone de relógio.', 'Métrica "Atrasados" clicável aplica o atalho.'],
  qa: ['Atrasado só para Aguardando Chegada no passado.', 'Grupo de hoje abre sozinho.', 'Busca por placa ignora espaço e hífen.', 'Cores de lab/transportadora vêm do cadastro.'],
  heuristicas: [['Visibilidade do status', 'Métricas do dia e destaque de atrasos.'], ['Eficiência', 'Atalhos de período e status rápido.'], ['Correspondência com o mundo real', 'Agenda organizada por dia como a doca trabalha.']],
},
{
  id: 'ag-novo', modulo: 'ag', rota: '/agendamento/novo  (edição: /agendamento/[id]/editar)', nav: '＋ Novo agendamento',
  titulo: 'Novo agendamento', eyebrow: 'AGENDAMENTO DE ENTREGA', descricao: 'Preencha os dados da entrega e das notas. Os dados do recebimento podem ser completados na chegada da carga.',
  prd: {
    objetivo: 'Criar ou editar um agendamento com notas fiscais, volumes, dados do recebimento e anexos.',
    problema: 'Informações de NF e volume chegavam por e-mail/WhatsApp e se perdiam.',
    usuarios: ['Compras / agendador', 'Recebimento (completa na chegada)'],
    requisitos: [
      'Seção "Dados da Entrega": Solicitação de Agendamento* (data), Agendamento* (data e hora), Transportadora*, Laboratório*.',
      'Seção "Dados da Nota Fiscal": linhas repetíveis (NF*, Volumes, Peso KG, remover) + "+ Adicionar nota fiscal"; totais Total NF* (auto), Total de Volumes* (soma, editável), Peso total (KG).',
      'Seção "Dados do Recebimento": Hora de chegada, Data do Recebimento, Motorista, Placa, Status, Conhecimento (textarea, um por linha).',
      'Seção "Anexos": múltiplos arquivos, lista com nome, tamanho e remover.',
      'Cancelar / Salvar agendamento.',
    ],
    regras: ['Total NF = quantidade de linhas com NF preenchida.', 'Total de volumes = soma dos volumes das notas (dica "Soma dos volumes das notas.").', 'Placa em maiúsculas, formato Mercosul ABC1D23 ou antigo ABC1234.', 'Status Concluído sem Data do Recebimento preenche agora.', 'NF duplicada no mesmo agendamento é bloqueada; NF já agendada em outro dia gera aviso.', 'Anexos até 10 MB cada; PDF, imagens, XML.'],
    metricas: ['Agendamentos com NF e volume completos ≥ 95%.'],
  },
  models: ALL,
  operacoes: ['agSchedule.create({ data: { ..., nfs: { create: [...] }, anexos: { create: [...] } } })', 'upload de anexo para storage → storageKey', 'agInvoice.findFirst({ where: { nf } }) para aviso de duplicidade'],
  fluxo: `flowchart TD
  A["/agendamento/novo"] --> B["Dados da Entrega"]
  B --> C["Notas fiscais: adicionar linhas"]
  C --> D["Totais calculados"]
  D --> E{"Carga já chegou?"}
  E -->|"Sim"| F["Dados do Recebimento"]
  E -->|"Não"| G["Deixar recebimento em branco"]
  F --> H["Anexos"]
  G --> H
  H --> I["Salvar agendamento"]
  I --> J{"Válido?"}
  J -->|"Não"| K["Erros por seção"]
  J -->|"NF já agendada"| L["Aviso com link"]
  J -->|"Sim"| M["Salvar e voltar à Agenda no dia do agendamento"]`,
  tokens: ['color.neutral.surface-2', 'color.feedback.required', 'layout.input-min-height', 'typography.hint', 'radius.lg'],
  layout: ['Panel único com seções separadas por borda superior (ag-sec).', 'Dados da Entrega em grade de 4 colunas.', 'Linhas de NF em grade 2fr 1fr 1fr auto, fundo #fdf9f5.', 'Recebimento em grade de 3 colunas; anexos em lista.'],
  componentes: [...SHELL, ['Form + useFieldArray', 'Linhas de NF'], ['Input type=datetime-local', 'Agendamento, chegada, recebimento'], ['Select', 'Transportadora, Laboratório, Status (com cor)'], ['Textarea', 'Conhecimento'], ['Input type=file multiple', 'Anexos'], ['Alert', 'NF já agendada'], ['Button', 'Adicionar NF, remover, salvar']],
  icones: [...ICON_NAV, ['FileText', 'Nota fiscal'], ['Boxes', 'Volumes'], ['Weight', 'Peso'], ['Truck', 'Transportadora'], ['FlaskConical', 'Laboratório'], ['UserRound', 'Motorista'], ['Paperclip', 'Anexos'], ['X', 'Remover linha/anexo']],
  copy: {
    titulo: 'Novo agendamento (edição: "Editar agendamento")', subtitulo: 'Preencha os dados da entrega e das notas. Os dados do recebimento podem ser completados na chegada da carga.',
    ctas: ['+ Adicionar nota fiscal', 'Cancelar', 'Salvar agendamento'],
    campos: [['Total de Volumes', 'dica "Soma dos volumes das notas."'], ['Placa', 'placeholder "ABC 1D23"'], ['Conhecimento', 'um por linha']],
    sucesso: ['Agendamento salvo para {data} às {hora}.'],
    erros: ['Informe a data da solicitação.', 'Informe data e hora do agendamento.', 'Escolha a transportadora.', 'Escolha o laboratório.', 'Adicione pelo menos uma nota fiscal.', 'A NF {nf} aparece duas vezes.', 'Arquivo acima de 10 MB.'],
  },
  micro: ['Nova linha de NF foca no campo NF.', 'Totais recalculam ao vivo com leve destaque.', 'Enter em uma linha de NF cria a próxima.', 'Anexo mostra barra de progresso de upload.'],
  qa: ['Total NF acompanha as linhas.', 'Placa salva em maiúsculas.', 'Concluído preenche recebimento.', 'Remover anexo na edição apaga do storage ao salvar.'],
  heuristicas: [['Prevenção de erros', 'Totais automáticos e NF duplicada bloqueada.'], ['Flexibilidade', 'Recebimento pode ser completado depois.'], ['Correspondência com o mundo real', 'Seções seguem o documento de agendamento.']],
},
{
  id: 'ag-indicadores', modulo: 'ag', rota: '/agendamento/indicadores', nav: '▥ Indicadores',
  titulo: 'Indicadores do recebimento', eyebrow: 'INDICADORES', descricao: 'Volume agendado, comparecimento e pontualidade no período.',
  prd: {
    objetivo: 'Medir volume agendado, comparecimento e pontualidade por laboratório, transportadora, horário e status.',
    problema: 'Sem números não havia como cobrar transportadoras que faltam ou atrasam.',
    usuarios: ['Gestor de logística', 'Compras'],
    requisitos: ['Filtros De, Até e atalho "Este mês".', 'Métricas: Agendamentos, Notas fiscais, Volumes, Recebidos (concluídos), Não compareceu, Chegada no horário (%).', 'BarList "Por laboratório", "Por transportadora", "Por horário agendado" (faixas de hora), "Por status".'],
    regras: ['Chegada no horário = (chegada ou, sem ela, recebimento) ≤ agendamento + 30 min, entre os que têm chegada ou recebimento.', 'Cancelados não entram no comparecimento.', 'Barras usam a cor cadastrada do laboratório/transportadora.'],
    metricas: ['Pontualidade ≥ 85%.'],
  },
  models: ['AgSchedule', 'AgInvoice', 'AgLab', 'AgCarrier'],
  operacoes: ['agSchedule.findMany({ where: { agendamento: período }, select: { status, chegada, agendamento, totalNF, totalVol, labId, carrierId } }) + agregações', 'ou $queryRaw com GROUP BY'],
  fluxo: `flowchart TD
  A["/agendamento/indicadores"] --> B["Período: Este mês por padrão"]
  B --> C["Métricas"]
  B --> D["Por laboratório"]
  B --> E["Por transportadora"]
  B --> F["Por horário agendado"]
  B --> G["Por status"]
  E -->|"clique"| H["Agenda filtrada pela transportadora no período"]`,
  tokens: ['color.palette-cadastro.azul-claro', 'color.palette-cadastro.laranja', 'typography.metric', 'color.chart.series'],
  layout: ['Filtros em linha; MetricGrid 3×2; grade 2×2 de BarList.', 'BarList: rótulo 150px · barra · valor 130px.'],
  componentes: [...SHELL, ['Card', 'Métricas e painéis'], ['BarList', 'Rankings'], ['DateField', 'Período'], ['Button', 'Este mês']],
  icones: [...ICON_NAV, ['Timer', 'Chegada no horário'], ['UserX', 'Não compareceu'], ['Boxes', 'Volumes'], ['FileText', 'Notas fiscais']],
  copy: { titulo: 'Indicadores do recebimento', subtitulo: 'Volume agendado, comparecimento e pontualidade no período.', ctas: ['Este mês'], vazio: 'Nenhum agendamento no período.' },
  micro: ['Barras crescem na entrada.', 'Tooltip: "Transportadora X · 12 agendamentos · 2 faltas".'],
  qa: ['% de pontualidade ignora cargas sem chegada e sem recebimento.', 'Cancelados fora do comparecimento.', 'Período inválido (De > Até) mostra erro.'],
  heuristicas: [['Visibilidade', 'Pontualidade em destaque.'], ['Correspondência com o mundo real', 'Faixas por horário da doca.'], ['Reconhecer', 'Cores iguais às da agenda.']],
},
{
  id: 'ag-cadastros', modulo: 'ag', rota: '/agendamento/cadastros', nav: '☷ Laboratórios e Transportadoras',
  titulo: 'Laboratórios e Transportadoras', eyebrow: 'CADASTRO', descricao: 'Os nomes cadastrados aparecem nas listas do agendamento, cada um com a sua cor.',
  prd: {
    objetivo: 'Manter laboratórios e transportadoras com uma cor de identificação.',
    problema: 'Nomes digitados livremente geravam duplicidades e a agenda era difícil de ler.',
    usuarios: ['Agendador', 'Master'],
    requisitos: ['Dois painéis lado a lado: Laboratórios e Transportadoras.', 'Formulário: Novo nome* + Cor (select da paleta com prévia) + Adicionar.', 'Lista com ColorTag, contagem de agendamentos, renomear, trocar cor, excluir.'],
    regras: ['Nome único (case-insensitive).', 'Excluir só sem agendamentos.', 'Paleta fixa de 14 cores (Cinza, Amarelo, Vermelho, Azul claro, Vinho, Verde claro, Rosa, Turquesa, Azul acinzentado, Azul, Lilás, Laranja, Verde, Grafite).'],
    metricas: ['Sem nomes duplicados.'],
  },
  models: ['AgLab', 'AgCarrier'],
  operacoes: ['agLab.findMany({ include: { _count: { select: { schedules: true } } } })', 'create / update / delete condicionado (idem AgCarrier)'],
  fluxo: `flowchart TD
  A["/agendamento/cadastros"] --> B["Laboratórios"]
  A --> C["Transportadoras"]
  B --> D["Nome + cor"] --> E{"Nome único?"}
  E -->|"Sim"| F["Adicionar"]
  E -->|"Não"| G["Erro"]
  B --> H["Trocar cor"] --> I["Agenda passa a usar a nova cor"]
  B --> J["Excluir"] --> K{"Tem agendamentos?"}
  K -->|"Sim"| L["Bloqueado"]
  K -->|"Não"| M["Confirmar"]
  C --> D`,
  tokens: ['color.palette-cadastro.cinza', 'color.palette-cadastro.amarelo', 'color.palette-cadastro.vermelho', 'color.palette-cadastro.azul-claro', 'color.palette-cadastro.verde', 'color.palette-cadastro.lilas', 'radius.pill'],
  layout: ['Grade de 2 colunas (cad-grid), 1 coluna < 1100px.', 'Formulário em linha: 1fr 150px auto.'],
  componentes: [...SHELL, ['Card', 'Painéis'], ['Input', 'Nome'], ['Select', 'Cor com amostra (ColorTag no item)'], ['Badge', 'ColorTag e contagem'], ['Popover', 'Trocar cor na lista'], ['AlertDialog', 'Excluir']],
  icones: [...ICON_NAV, ['FlaskConical', 'Laboratórios'], ['Truck', 'Transportadoras'], ['Palette', 'Cor'], ['Plus', 'Adicionar'], ['Trash2', 'Excluir']],
  copy: { titulo: 'Laboratórios e Transportadoras', subtitulo: 'Os nomes cadastrados aparecem nas listas do agendamento, cada um com a sua cor.', ctas: ['Adicionar'], campos: [['Novo laboratório', 'Nome'], ['Nova transportadora', 'Nome'], ['Cor', 'Paleta de 14 cores']], sucesso: ['"{nome}" adicionado.'], erros: ['Já existe com esse nome.', 'Em uso por {n} agendamentos.'] },
  micro: ['Prévia da tag muda ao escolher a cor.', 'Nova linha entra com destaque.'],
  qa: ['Contraste de todas as combinações da paleta ≥ 4.5:1.', 'Trocar cor reflete na agenda.'],
  heuristicas: [['Reconhecer em vez de lembrar', 'Cor por parceiro.'], ['Prevenção de erros', 'Nome único, exclusão protegida.'], ['Consistência', 'Mesmo padrão nos dois painéis.']],
},
{
  id: 'ag-backup', modulo: 'ag', rota: '/agendamento/backup', nav: '⇄ Backup e Dados',
  titulo: 'Backup e Dados (Agendamento)', eyebrow: 'BACKUP E DADOS', descricao: 'Exporte para o Excel, traga o histórico da lista atual ou guarde uma cópia. A cópia guarda agendamentos, cadastros e anexos.',
  prd: {
    objetivo: 'Exportar agendamentos, importar histórico da planilha antiga, salvar/restaurar cópia completa e apagar agendamentos.',
    problema: 'Migração da planilha existente e cópias de segurança com anexos.',
    usuarios: ['Agendador', 'Master'],
    requisitos: ['Card "Exportar para Excel (CSV)": exporta os agendamentos do filtro atual da Agenda.', 'Card "Importar histórico (CSV)": escolher CSV, prévia (novos, ignorados), confirmar.', 'Card "Cópia completa": Salvar cópia (agendamentos, cadastros, anexos) / Restaurar cópia.', 'Card "Apagar dados": remove agendamentos e anexos; cadastros ficam (master).'],
    regras: ['Importação ignora linhas já existentes (mesma data/hora + laboratório + NFs).', 'Laboratórios/transportadoras desconhecidos são criados com cor Cinza.', 'Datas aceitas: dd/mm/aaaa hh:mm e ISO.', 'Apagar exige confirmação digitando APAGAR.'],
    metricas: ['Histórico migrado sem duplicidade.'],
  },
  models: ALL,
  operacoes: ['GET /api/agendamento/csv?{filtros}', 'POST /api/agendamento/import-csv (dry-run → commit)', 'GET/POST /api/agendamento/backup (zip com JSON + anexos)', 'agSchedule.deleteMany() + remoção de anexos do storage'],
  fluxo: `flowchart TD
  A["/agendamento/backup"] --> B["Exportar agendamentos do filtro atual"]
  A --> C["Escolher CSV"] --> D["Prévia: N novos, M ignorados, erros por linha"] --> E{"Confirmar importação?"}
  E -->|"Sim"| F["Importar"]
  A --> G["Salvar cópia .zip"]
  A --> H["Restaurar cópia"] --> I["Confirmar substituição"]
  A --> J{"Master?"}
  J -->|"Sim"| K["Apagar agendamentos"] --> L{"Digitou APAGAR?"}
  L -->|"Sim"| M["Apagar agendamentos e anexos"]`,
  tokens: ['color.feedback.danger-bg', 'color.feedback.danger-fg', 'color.brand.tint-100', 'color.feedback.notice-bg'],
  layout: ['Grade 2×2 de cards com feature-icon.'],
  componentes: [...SHELL, ['Card', 'Cards de ação'], ['Input type=file', 'CSV e cópia'], ['Table', 'Prévia da importação'], ['AlertDialog', 'Confirmações'], ['Progress', 'Importação em andamento']],
  icones: [...ICON_NAV, ['FileSpreadsheet', 'Exportar CSV'], ['Upload', 'Importar histórico'], ['ArrowLeftRight', 'Cópia completa'], ['TriangleAlert', 'Apagar dados']],
  copy: {
    titulo: 'Backup e Dados', subtitulo: 'Exporte para o Excel, traga o histórico da lista atual ou guarde uma cópia. A cópia guarda agendamentos, cadastros e anexos.',
    ctas: ['Exportar agendamentos', 'Escolher CSV', 'Salvar cópia', 'Restaurar cópia', 'Apagar agendamentos'],
    campos: [['Exportar', 'Baixa os agendamentos do filtro atual da Agenda, uma linha por agendamento.'], ['Importar', 'Traga o histórico da lista atual: exporte a lista para o Excel, salve como CSV e escolha o arquivo aqui. Linhas já existentes são ignoradas.'], ['Cópia', 'Salva agendamentos, cadastros e anexos num arquivo, ou restaura uma cópia salva.'], ['Apagar', 'Remove todos os agendamentos e anexos deste piloto. Os cadastros ficam. Salve uma cópia antes.']],
    sucesso: ['{n} agendamentos importados, {m} ignorados.', 'Cópia restaurada.'],
    erros: ['Linha {x}: data de agendamento inválida.', 'Arquivo não parece um CSV da agenda.'],
    confirmacoes: ['Digite APAGAR para remover {n} agendamentos e {a} anexos.'],
  },
  micro: ['Prévia lista erros por linha antes de importar.', 'Barra de progresso na importação longa.'],
  qa: ['Reimportar o mesmo CSV não duplica.', 'Cópia restaurada traz anexos abrindo.', 'Apagar mantém laboratórios e transportadoras.'],
  heuristicas: [['Prevenção de erros', 'Dry-run antes de importar.'], ['Reconhecer, diagnosticar e recuperar', 'Erros por linha.'], ['Controle e liberdade', 'Cópia antes de apagar.']],
},
];
