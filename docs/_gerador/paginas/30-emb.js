const ICON_NAV = [['LayoutDashboard', 'Menu · Controle de Estoque'], ['CirclePlus', 'Menu · Entradas'], ['CircleMinus', 'Menu · Saídas'], ['ListChecks', 'Menu · Produtos'], ['Building2', 'Menu · Fornecedores'], ['DatabaseBackup', 'Menu · Backup e Dados'], ['Snowflake', 'Marca do controle Isopor (slot 1)'], ['Package', 'Marca do controle Caixa (slot 2)'], ['Tag', 'Marca do controle Fita/Etiqueta (slot 3)']];
const SHELL = [['Sidebar', 'AppShell; eyebrow e título mostram o nome do controle ativo'], ['Sonner', 'Toasts']];
const ALL = ['EmbControl', 'EmbProduct', 'EmbSupplier', 'EmbEntry', 'EmbExit', 'EmbExitItem'];
const SLOT = 'Todas as consultas filtram por `slot` (1, 2 ou 3) vindo da rota `/embalagens/[slot]`; o acesso exige o módulo EMB_{slot}.';

module.exports = [
{
  id: 'emb-estoque', modulo: 'emb', rota: '/embalagens/[slot]', nav: '▦ Controle de Estoque',
  titulo: 'Controle de Estoque (Embalagens)', eyebrow: 'CONTROLE DE EMBALAGENS · {NOME DO CONTROLE}', descricao: 'Saldo restante de cada produto e situação em relação ao estoque mínimo.',
  prd: {
    objetivo: 'Mostrar o saldo de cada embalagem (entradas − saídas), alertar estoque perigoso e zerado e o valor em estoque.',
    problema: 'Falta de isopor, caixa ou fita para no meio da separação; compras eram feitas tarde.',
    usuarios: ['Encarregado de expedição', 'Compras'],
    requisitos: [
      SLOT,
      'Métricas: Produtos cadastrados, Sem estoque, Estoque perigoso, Valor em estoque.',
      'Tabela "Saldo por produto — Saldo = entradas − saídas": Produto, Código, Unid., Entradas, Saídas, Saldo, Mínimo, Nível (barra), Situação (badge), Custo médio.',
      'Filtros: Pesquisar (produto ou código), Situação (Todas/Sem estoque/Estoque perigoso/Normal), Limpar.',
      'Botão "+ Nova entrada" leva a Entradas com o produto pré-selecionado quando vem de uma linha.',
    ],
    regras: ['Saldo = Σ entradas.quantidade − Σ saidaItens.quantidade.', 'Situação: Sem estoque se saldo ≤ 0; Estoque perigoso se saldo ≤ mínimo; senão Normal.', 'Custo médio = Σ(qtd × custo) / Σ qtd das entradas com custo.', 'Valor em estoque = Σ max(saldo, 0) × custo médio.', 'Nível = saldo / (mínimo × 2), limitado a 100%.'],
    metricas: ['Zero rupturas de embalagem no mês.', 'Itens em estoque perigoso tratados em até 2 dias.'],
  },
  models: ALL,
  operacoes: ['embEntry.groupBy({ by: ["productId"], where: { slot }, _sum: { quantidade: true } })', 'embExitItem.groupBy({ by: ["productId"], where: { exit: { slot } }, _sum: { quantidade: true } })', 'Cálculo de situação no servidor (view ou função SQL)'],
  fluxo: `flowchart TD
  A["Home: card do controle"] --> B["/embalagens/slot"]
  B --> C["Métricas"]
  B --> D["Tabela de saldo"]
  C -->|"clique em Sem estoque ou Estoque perigoso"| E["Filtrar tabela pela situação"]
  D -->|"linha"| F["/embalagens/slot/entradas?produto=id"]
  B -->|"+ Nova entrada"| F`,
  tokens: ['color.feedback.danger-bg', 'color.feedback.danger-fg', 'color.feedback.warning-bg', 'color.feedback.warning-fg', 'color.feedback.success-bg', 'color.feedback.success-fg', 'typography.metric'],
  layout: ['MetricGrid de 4 (métricas clicáveis).', 'Panel com FilterBar (2fr 1fr auto) e DataTable.'],
  componentes: [...SHELL, ['Card', 'MetricCard clicável'], ['DataTable', 'Saldo por produto'], ['Progress', 'Nível'], ['Badge', 'Situação'], ['Input', 'Pesquisar'], ['Select', 'Situação']],
  icones: [...ICON_NAV, ['PackageX', 'Sem estoque'], ['TriangleAlert', 'Estoque perigoso'], ['CircleCheck', 'Normal'], ['CircleDollarSign', 'Valor em estoque'], ['Search', 'Pesquisar']],
  copy: {
    titulo: 'Controle de Estoque', subtitulo: 'Saldo restante de cada produto e situação em relação ao estoque mínimo.',
    ctas: ['+ Nova entrada', 'Limpar'],
    campos: [['Panel', 'Saldo por produto · Saldo = entradas − saídas'], ['Pesquisar', 'placeholder "Produto ou código"'], ['Situação', 'Todas · Sem estoque · Estoque perigoso · Normal']],
    vazio: 'Nenhum produto cadastrado neste controle. Cadastre em Produtos.',
  },
  micro: ['Barra de nível muda de cor: vermelho ≤ 0, laranja ≤ mínimo, verde acima.', 'Métricas de alerta pulsam suavemente uma vez ao carregar quando > 0 (desligado com reduced-motion).'],
  qa: ['Saldo confere com entradas − saídas.', 'Ajuste negativo reduz saldo.', 'Saída de isopor reduz isopor e bateria.', 'Usuário sem EMB_2 não abre /embalagens/2.'],
  heuristicas: [['Visibilidade do status', 'Situação e nível por produto.'], ['Prevenção de erros', 'Alerta antes da ruptura.'], ['Reconhecer em vez de lembrar', 'Cores e rótulos de situação.']],
},
{
  id: 'emb-entradas', modulo: 'emb', rota: '/embalagens/[slot]/entradas', nav: '＋ Entradas',
  titulo: 'Entradas (Embalagens)', eyebrow: 'REGISTRO DE COMPRAS E AJUSTES · {NOME DO CONTROLE}', descricao: 'Lance cada compra com fornecedor, quantidade e custo. Ajustes de saldo entram aqui sem fornecedor.',
  prd: {
    objetivo: 'Registrar compras e ajustes de saldo das embalagens.',
    problema: 'Sem registro de custo e fornecedor não havia custo médio nem histórico de compras.',
    usuarios: ['Compras', 'Encarregado de expedição'],
    requisitos: [
      SLOT,
      'Passo 1 "Nova entrada": Data da entrada*, Responsável, Produto* (select), Fornecedor (select; vazio = ajuste), Quantidade*, Custo unitário (R$), Registrar entrada.',
      'Passo 2 "Entradas registradas": filtros Pesquisar (produto, fornecedor ou responsável), De, Até, Limpar; tabela Data, Produto, Fornecedor, Quantidade, Custo unit., Total, Responsável, Ações (Excluir).',
      'Mostrar o total do período filtrado no rodapé da tabela.',
    ],
    regras: ['Sem fornecedor = ajuste de saldo; quantidade negativa retira do saldo.', 'Com fornecedor, quantidade deve ser > 0.', 'Custo ≥ 0; Total = quantidade × custo.', 'Registrar usuário logado (userName).', 'Excluir pede confirmação e não pode deixar saldo negativo sem aviso.'],
    metricas: ['100% das compras com custo informado.'],
  },
  models: ['EmbEntry', 'EmbProduct', 'EmbSupplier', 'EmbControl'],
  operacoes: ['embEntry.create({ data: { slot, data, productId, supplierId, quantidade, custo, userName } })', 'embEntry.findMany({ where: { slot, data: { gte, lte } }, include: { product, supplier }, orderBy: { data: "desc" } })', 'embEntry.delete'],
  fluxo: `flowchart TD
  A["/embalagens/slot/entradas"] --> B["Nova entrada"]
  B --> C{"Fornecedor informado?"}
  C -->|"Sim"| D["Compra: quantidade maior que 0"]
  C -->|"Não"| E["Ajuste: quantidade positiva ou negativa"]
  D --> F["Registrar"]
  E --> F
  F --> G{"Válido?"}
  G -->|"Não"| H["Erros"]
  G -->|"Sim"| I["Salvar e limpar formulário mantendo data"]
  I --> J["Tabela de entradas atualizada"]
  J --> K["Excluir"] --> L["Confirmar"] --> J`,
  tokens: ['layout.input-min-height', 'color.brand.tint-100', 'typography.hint', 'typography.table'],
  layout: ['StepPanel 1 com grade de 3 colunas; dica abaixo de Fornecedor.', 'StepPanel 2 com FilterBar (2fr 1fr 1fr auto) e DataTable.'],
  componentes: [...SHELL, ['Form', 'Nova entrada'], ['Select', 'Produto, Fornecedor'], ['Input type=number', 'Quantidade'], ['MoneyInput', 'Custo unitário'], ['DateField', 'Data e filtros'], ['DataTable', 'Entradas registradas'], ['AlertDialog', 'Excluir']],
  icones: [...ICON_NAV, ['ShoppingCart', 'Compra'], ['Scale', 'Ajuste de saldo'], ['Trash2', 'Excluir'], ['Search', 'Pesquisar']],
  copy: {
    titulo: 'Entradas', subtitulo: 'Lance cada compra com fornecedor, quantidade e custo. Ajustes de saldo entram aqui sem fornecedor.',
    ctas: ['Registrar entrada', 'Limpar'],
    campos: [['Fornecedor (dica)', 'Sem fornecedor = ajuste de saldo. Para retirar do saldo, use quantidade negativa.'], ['Custo unitário', 'placeholder "0,00"'], ['Pesquisar', 'placeholder "Produto, fornecedor ou responsável"']],
    vazio: 'Nenhuma entrada no período.',
    sucesso: ['Entrada registrada.', 'Ajuste de saldo registrado.'],
    erros: ['Escolha o produto.', 'Informe a quantidade.', 'Compra precisa de quantidade maior que zero.'],
    confirmacoes: ['Excluir a entrada de {qtd} {unidade} de {produto} em {data}?'],
  },
  micro: ['Sem fornecedor, aparece chip "Ajuste de saldo" ao lado do botão.', 'Total calculado ao vivo abaixo do custo.', 'Após registrar, foco volta ao Produto.'],
  qa: ['Ajuste negativo aceito só sem fornecedor.', 'Total do rodapé = soma das linhas filtradas.', 'Produto pré-selecionado via ?produto=.'],
  heuristicas: [['Prevenção de erros', 'Regra clara entre compra e ajuste.'], ['Eficiência', 'Formulário mantém a data e foca no produto.'], ['Visibilidade', 'Total ao vivo.']],
},
{
  id: 'emb-saidas', modulo: 'emb', rota: '/embalagens/[slot]/saidas', nav: '− Saídas',
  titulo: 'Saídas (Embalagens)', eyebrow: 'REGISTRO DE SAÍDAS · {NOME DO CONTROLE}', descricao: 'Registre o que sai do estoque. A saída de isopor baixa o isopor e a bateria de uma vez.',
  prd: {
    objetivo: 'Registrar consumo de embalagens, incluindo a saída combinada de isopor + bateria por região e picking.',
    problema: 'O consumo por região/rota não era medido e a bateria (gelo) era esquecida na baixa.',
    usuarios: ['Expedição', 'Separação (picking)'],
    requisitos: [
      SLOT,
      'Passo 1 "Nova saída": Data da saída*, Responsável, Produto*, Quantidade*, Registrar saída.',
      'Passo 2 "Nova saída de isopor" (só quando o controle tem produtos isopor/bateria): Região* (autocomplete), Data*, Picking, Isopor (select), Quantidade*, Bateria (select), Quantidade bateria, Registrar saída de isopor.',
      'Passo 3 "Saídas registradas": filtros Pesquisar (produto, picking ou responsável), De, Até, Região; tabela Data, Tipo, Produto, Quantidade, Região, Picking, Responsável, Ações.',
    ],
    regras: ['Uma saída de isopor gera um EmbExit tipo ISOPOR com até 2 itens (isopor e bateria).', 'Quantidade > 0.', 'Se a quantidade deixar o saldo negativo, avisar e permitir confirmar.', 'Responsável da saída de isopor = usuário logado.'],
    metricas: ['Consumo por região disponível mensalmente.'],
  },
  models: ['EmbExit', 'EmbExitItem', 'EmbProduct', 'EmbControl'],
  operacoes: ['embExit.create({ data: { slot, tipo, data, regiao, picking, itens: { create: [...] } } })', 'embExit.findMany({ include: { itens: { include: { product: true } } } })', 'distinct regiao para autocomplete'],
  fluxo: `flowchart TD
  A["/embalagens/slot/saidas"] --> B["Nova saída simples"]
  A --> C["Nova saída de isopor"]
  B --> D{"Saldo suficiente?"}
  C --> D
  D -->|"Não"| E["Aviso: saldo ficará negativo. Confirmar?"]
  D -->|"Sim"| F["Registrar"]
  E -->|"Confirmar"| F
  F --> G["Saídas registradas"]
  C --> H["Região com sugestões das já usadas"]
  G --> I["Filtrar por região, período, texto"]
  G --> J["Excluir com confirmação"]`,
  tokens: ['color.brand.tint-100', 'color.feedback.warning-bg', 'typography.table', 'layout.input-min-height'],
  layout: ['StepPanels 1 e 2 lado a lado em ≥ 1100px; passo 3 em largura total.', 'Passo 2 em grade de 3 colunas.'],
  componentes: [...SHELL, ['Form', 'Saída simples e saída de isopor'], ['Select', 'Produto, Isopor, Bateria, Região (filtro)'], ['Combobox', 'Região (datalist)'], ['DataTable', 'Saídas registradas'], ['Badge', 'Tipo (Normal/Isopor)'], ['AlertDialog', 'Saldo negativo e excluir']],
  icones: [...ICON_NAV, ['Snowflake', 'Saída de isopor'], ['BatteryFull', 'Bateria'], ['MapPin', 'Região'], ['ScanBarcode', 'Picking'], ['Trash2', 'Excluir']],
  copy: {
    titulo: 'Saídas', subtitulo: 'Registre o que sai do estoque. A saída de isopor baixa o isopor e a bateria de uma vez.',
    ctas: ['Registrar saída', 'Registrar saída de isopor', 'Limpar'],
    campos: [['Pesquisar', 'placeholder "Produto, picking ou responsável"'], ['Região (filtro)', 'Todas as regiões']],
    vazio: 'Nenhuma saída no período.',
    sucesso: ['Saída registrada.'],
    erros: ['Informe a região.', 'Escolha o isopor.', 'Quantidade deve ser maior que zero.'],
    confirmacoes: ['O saldo de {produto} ficará em {saldo}. Registrar mesmo assim?'],
  },
  micro: ['Saldo atual aparece ao lado do select de produto ("Saldo: 120 UN").', 'Ao escolher isopor, sugere a bateria e a quantidade igual.', 'Região aprende novas entradas.'],
  qa: ['Saída de isopor cria um registro com 2 itens.', 'Filtro de região lista apenas regiões usadas.', 'Excluir saída devolve o saldo.'],
  heuristicas: [['Prevenção de erros', 'Aviso de saldo negativo.'], ['Correspondência com o mundo real', 'Região e picking como na operação.'], ['Eficiência', 'Isopor e bateria em uma única ação.']],
},
{
  id: 'emb-produtos', modulo: 'emb', rota: '/embalagens/[slot]/produtos', nav: '☷ Produtos',
  titulo: 'Produtos (Embalagens)', eyebrow: 'CADASTRO · {NOME DO CONTROLE}', descricao: 'Os produtos cadastrados aparecem nas listas de entradas e saídas. O estoque mínimo define o alerta de estoque perigoso.',
  prd: {
    objetivo: 'Cadastrar os produtos de embalagem do controle com unidade e estoque mínimo.',
    problema: 'Sem estoque mínimo não há alerta de compra.',
    usuarios: ['Encarregado', 'Compras'],
    requisitos: [SLOT, 'Passo 1 "Novo produto": Produto*, Código, Unidade (datalist UN, CX, RL, PC, KG; padrão UN), Estoque mínimo (padrão 0); Cadastrar produto / Cancelar edição.', 'Passo 2 "Produtos cadastrados": Produto, Código, Unidade, Estoque mínimo, Saldo atual, Situação, Ações (Editar, Excluir).'],
    regras: ['Nome único dentro do controle.', 'Excluir só sem movimentações; caso contrário sugerir manter.', 'Estoque mínimo ≥ 0.'],
    metricas: ['Todos os produtos com mínimo definido.'],
  },
  models: ['EmbProduct', 'EmbControl'],
  operacoes: ['embProduct.create / update / delete (se sem entries e exitItems)'],
  fluxo: `flowchart TD
  A["/embalagens/slot/produtos"] --> B["Novo produto"] --> C{"Nome único no controle?"}
  C -->|"Não"| D["Erro"]
  C -->|"Sim"| E["Cadastrar"] --> F["Lista"]
  F --> G["Editar"] --> B
  F --> H["Excluir"] --> I{"Tem movimentações?"}
  I -->|"Sim"| J["Bloqueado"]
  I -->|"Não"| K["Confirmar e excluir"]`,
  tokens: ['color.brand.tint-100', 'typography.table', 'color.feedback.warning-bg'],
  layout: ['StepPanel 1 com grade de 4 colunas; StepPanel 2 com DataTable.'],
  componentes: [...SHELL, ['Form', 'Novo produto'], ['Input + datalist', 'Unidade'], ['Input type=number', 'Estoque mínimo'], ['DataTable', 'Produtos'], ['Badge', 'Situação'], ['AlertDialog', 'Excluir']],
  icones: [...ICON_NAV, ['PackagePlus', 'Cadastrar produto'], ['Pencil', 'Editar'], ['Trash2', 'Excluir']],
  copy: { titulo: 'Produtos', subtitulo: 'Os produtos cadastrados aparecem nas listas de entradas e saídas. O estoque mínimo define o alerta de estoque perigoso.', ctas: ['Cadastrar produto', 'Cancelar edição'], campos: [['Unidade', 'placeholder "UN"']], vazio: 'Nenhum produto. Cadastre o primeiro acima.', sucesso: ['Produto cadastrado.', 'Produto atualizado.'], erros: ['Já existe um produto com esse nome neste controle.', 'Este produto tem movimentações e não pode ser excluído.'] },
  micro: ['Em edição, o botão vira "Salvar alterações" e o painel ganha borda laranja.'],
  qa: ['Mesmo nome permitido em controles diferentes.', 'Exclusão com movimentação bloqueada na API.'],
  heuristicas: [['Prevenção de erros', 'Exclusão protegida.'], ['Consistência', 'Padrão de formulário + lista.'], ['Visibilidade', 'Saldo e situação na lista de cadastro.']],
},
{
  id: 'emb-fornecedores', modulo: 'emb', rota: '/embalagens/[slot]/fornecedores', nav: '⚑ Fornecedores',
  titulo: 'Fornecedores (Embalagens)', eyebrow: 'CADASTRO · {NOME DO CONTROLE}', descricao: 'Contato de cada fornecedor e total comprado, somado a partir das entradas.',
  prd: {
    objetivo: 'Cadastrar fornecedores de embalagem e ver quanto foi comprado de cada um.',
    problema: 'Contatos espalhados e sem visão de volume de compra por fornecedor.',
    usuarios: ['Compras'],
    requisitos: [SLOT, 'Passo 1 "Novo fornecedor": Empresa*, Telefone, E-mail; Cadastrar / Cancelar edição.', 'Passo 2 "Total comprado por fornecedor": Empresa, Telefone, E-mail, Compras (nº), Quantidade comprada, Total comprado, Última compra, Ações.'],
    regras: ['Empresa única por controle.', 'E-mail válido quando informado; telefone com máscara (00) 00000-0000.', 'Excluir só sem entradas.'],
    metricas: ['Contato disponível para 100% dos fornecedores ativos.'],
  },
  models: ['EmbSupplier', 'EmbEntry', 'EmbControl'],
  operacoes: ['embSupplier.findMany({ include: { entries: { select: { quantidade, custo, data } } } })', 'create / update / delete condicionado'],
  fluxo: `flowchart TD
  A["/embalagens/slot/fornecedores"] --> B["Novo fornecedor"] --> C["Cadastrar"] --> D["Tabela com totais"]
  D --> E["Editar"] --> B
  D --> F["Excluir"] --> G{"Tem entradas?"}
  G -->|"Sim"| H["Bloqueado"]
  G -->|"Não"| I["Confirmar"]
  D -->|"Telefone ou e-mail"| J["tel: / mailto:"]`,
  tokens: ['color.brand.tint-100', 'typography.table'],
  layout: ['StepPanel 1 com grade de 3 colunas; StepPanel 2 com DataTable ordenada por Total comprado desc.'],
  componentes: [...SHELL, ['Form', 'Novo fornecedor'], ['Input type=tel / email', 'Contato'], ['DataTable', 'Total comprado'], ['AlertDialog', 'Excluir']],
  icones: [...ICON_NAV, ['Phone', 'Telefone'], ['Mail', 'E-mail'], ['Pencil', 'Editar'], ['Trash2', 'Excluir']],
  copy: { titulo: 'Fornecedores', subtitulo: 'Contato de cada fornecedor e total comprado, somado a partir das entradas.', ctas: ['Cadastrar fornecedor', 'Cancelar edição'], vazio: 'Nenhum fornecedor cadastrado.', sucesso: ['Fornecedor cadastrado.', 'Fornecedor atualizado.'], erros: ['Informe a empresa.', 'E-mail inválido.', 'Fornecedor com compras não pode ser excluído.'] },
  micro: ['Telefone e e-mail são links clicáveis.', 'Máscara de telefone ao digitar.'],
  qa: ['Totais conferem com as entradas.', 'Última compra = maior data de entrada.'],
  heuristicas: [['Reconhecer em vez de lembrar', 'Contato e histórico juntos.'], ['Prevenção de erros', 'Validação de e-mail e exclusão protegida.'], ['Eficiência', 'Links tel:/mailto:.']],
},
{
  id: 'emb-backup', modulo: 'emb', rota: '/embalagens/[slot]/backup', nav: '⇄ Backup e Dados',
  titulo: 'Backup e Dados (Embalagens)', eyebrow: 'BACKUP E DADOS · {NOME DO CONTROLE}', descricao: 'Exporte para o Excel, traga o histórico das planilhas ou apague os dados deste controle.',
  prd: {
    objetivo: 'Exportar listas em CSV, salvar/restaurar cópia completa do controle, renomear o controle e apagar dados (master).',
    problema: 'Cada controle precisa de nome próprio e de cópia independente.',
    usuarios: ['Encarregado', 'Master'],
    requisitos: [SLOT, 'Card "Exportar para Excel (CSV)": botões Estoque, Entradas, Saídas.', 'Card "Histórico das planilhas": Salvar cópia (JSON com produtos, fornecedores, entradas e saídas) e Restaurar cópia.', 'Card "Nome do módulo" (só master): input + Salvar nome; nome aparece na Home, menu e arquivos.', 'Card "Apagar dados" (só master): Apagar todos os dados do controle.'],
    regras: ['Restaurar e apagar exigem confirmação digitando o nome do controle.', 'Nome do controle: 2 a 40 caracteres.', 'Arquivos: riosfarma-{nome-do-controle}-{lista}-AAAA-MM-DD.csv.'],
    metricas: ['Cópia mensal salva.'],
  },
  models: ALL,
  operacoes: ['GET /api/embalagens/[slot]/csv?lista=estoque|entradas|saidas', 'GET/POST /api/embalagens/[slot]/backup', 'embControl.update({ where: { slot }, data: { nome } })', '$transaction deleteMany por slot'],
  fluxo: `flowchart TD
  A["/embalagens/slot/backup"] --> B["Exportar CSV: Estoque, Entradas ou Saídas"]
  A --> C["Salvar cópia JSON"]
  A --> D["Restaurar cópia"] --> E["Prévia"] --> F{"Confirma digitando o nome?"}
  F -->|"Sim"| G["Substituir dados do controle"]
  A --> H{"Master?"}
  H -->|"Sim"| I["Renomear controle"] --> J["Atualiza Home, menu e arquivos"]
  H -->|"Sim"| K["Apagar todos os dados"] --> L{"Confirma digitando o nome?"}
  L -->|"Sim"| M["Apagar em transação"]`,
  tokens: ['color.feedback.danger-bg', 'color.feedback.danger-fg', 'color.brand.tint-100', 'radius.lg'],
  layout: ['Grade de cards 2×2; cards de master só aparecem para master (classe master-only).', 'Card Apagar dados com borda vermelha clara.'],
  componentes: [...SHELL, ['Card', 'Cards de ação'], ['Button', 'Estoque, Entradas, Saídas, Salvar cópia, Salvar nome, Apagar'], ['Input type=file', 'Restaurar cópia'], ['Input', 'Nome do módulo'], ['AlertDialog', 'Confirmação com digitação do nome']],
  icones: [...ICON_NAV, ['FileSpreadsheet', 'Exportar CSV'], ['ArrowLeftRight', 'Histórico das planilhas'], ['Pencil', 'Nome do módulo'], ['TriangleAlert', 'Apagar dados'], ['Download', 'Salvar cópia'], ['Upload', 'Restaurar cópia']],
  copy: {
    titulo: 'Backup e Dados', subtitulo: 'Exporte para o Excel, traga o histórico das planilhas ou apague os dados deste controle.',
    ctas: ['Estoque', 'Entradas', 'Saídas', 'Salvar cópia', 'Restaurar cópia', 'Salvar nome', 'Apagar todos os dados'],
    campos: [['Exportar', 'Baixe cada lista em um arquivo que abre direto no Excel.'], ['Histórico', 'Guarde uma cópia completa deste controle (produtos, fornecedores, entradas e saídas) ou restaure uma cópia salva.'], ['Nome do módulo', 'Nome que aparece na tela inicial, no menu e nos arquivos exportados. Só o master vê esta opção.'], ['Apagar', 'Remove produtos, fornecedores, entradas e saídas deste módulo. Salve uma cópia antes. Só o master vê esta opção.']],
    sucesso: ['Nome salvo: {nome}.', 'Cópia restaurada.', 'Dados apagados.'],
    confirmacoes: ['Para apagar todos os dados de {nome}, digite {nome} abaixo. Esta ação não pode ser desfeita.'],
  },
  micro: ['Botão de apagar só habilita quando o texto digitado confere.', 'Renomear atualiza o eyebrow da página na hora.'],
  qa: ['Operador não vê nem chama as APIs de nome/apagar.', 'Apagar slot 1 não afeta slots 2 e 3.', 'CSV Estoque inclui situação.'],
  heuristicas: [['Prevenção de erros', 'Confirmação digitando o nome.'], ['Controle e liberdade', 'Cópia antes de apagar.'], ['Consistência', 'Mesmo card de backup dos demais módulos.']],
},
];
