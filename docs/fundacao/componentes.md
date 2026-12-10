# Componentes · shadcn/ui

Instalação base (Next.js App Router + Tailwind v4):

```bash
npx shadcn@latest init
npx shadcn@latest add button input label select textarea checkbox card badge table dialog alert-dialog alert sheet sidebar tabs toggle-group form calendar popover command dropdown-menu tooltip separator skeleton sonner chart collapsible scroll-area progress
```

## Componentes compostos do produto (`components/app/*`)

| Componente | Base shadcn | Descrição |
|---|---|---|
| `AppShell` | `Sidebar`, `SidebarProvider` | Sidebar fixa 250px com marca, rótulo de seção, itens do módulo ativo, rodapé "Dados locais" e botão "Trocar controle"; header com título do módulo e `UserChip`. |
| `UserChip` | `DropdownMenu`, `Badge` | "Olá, {nome}" + badge de perfil (`master`/`operador`) + Sair. |
| `PageHeader` | — | Eyebrow + h1 + descrição + ações à direita (botão primário). |
| `MetricCard` | `Card` | Rótulo (small), valor (32px primary), nota (em) e marca de ícone no canto. Variante `orange`. Clicável quando filtra a lista. |
| `MetricGrid` | — | Grade de 3 colunas (2 em mobile) de `MetricCard`. |
| `Panel` | `Card` | Painel com `panel-head` (h2 + ação). |
| `StepPanel` | `Card` | Painel de formulário numerado ("01", "02"…) com selo laranja. |
| `HeroPanel` | `Card` | Painel laranja em gradiente (`#f58220 → #d9620a`) com chamada e botão outline branco. |
| `FilterBar` | `Input`, `Select`, `Button` | Grade de filtros (busca 2fr + selects + datas + "Limpar filtros"). Estado sincronizado com a URL (`?q=&status=`). |
| `QuickFilters` | `ToggleGroup` | Pílulas de atalho (Hoje, Amanhã, 7 dias, Atrasados…). |
| `DataTable` | `Table` + TanStack Table | Cabeçalho uppercase, 1ª coluna em destaque, ações por linha, paginação "Mostrar mais N (restam X)" de 100 em 100. |
| `StatusBadge` | `Badge` | Pílula colorida por status (mapa de tokens `status-*`). |
| `ColorTag` | `Badge` | Pílula com bg/fg da `palette-cadastro` (laboratório, transportadora). |
| `DateField` | `Popover` + `Calendar` ou `<input type="date">` | Formato dd/mm/aaaa, locale pt-BR. |
| `MoneyInput` | `Input` | `inputMode="decimal"`, máscara R$ 0,00, aceita vírgula. |
| `Combobox` | `Command` + `Popover` | Busca com sugestões (fornecedor, vendedor, colaborador, região). |
| `HistoryTimeline` | `ScrollArea` | Linha do tempo de alterações (data, tipo, mensagem, usuário). |
| `ConfirmDialog` | `AlertDialog` | Confirmação de ações destrutivas, com texto que nomeia o objeto. |
| `ImportDropzone` | `Input type=file` | Seleção de JSON/CSV com prévia e confirmação antes de substituir. |
| `StorageAlert` | `Alert` (destructive) | Aviso persistente quando o armazenamento falha ou está cheio. |
| `EmptyState` | — | Ícone + título + texto + ação primária. |
| `ChartCard` | `Card` + `ChartContainer` (Recharts) | Gráfico com título, subtítulo e legenda; tooltip com valores em pt-BR. |
| `BarList` | — | Barras horizontais (rótulo 150px · barra · valor 130px) para rankings. |
| `Toaster` | `Sonner` | Toasts de sucesso/erro no canto inferior; erro com `richColors`. |

## Convenções

- Botão primário: `variant="default"` (laranja). Secundário: `variant="outline"` (borda `--border`, texto `--brand-hover`). Destrutivo: `variant="destructive"` apenas em confirmações.
- Ações por linha: `Button size="sm" variant="outline"` com texto curto ("Editar", "Status", "Excluir").
- Campos obrigatórios: `*` em `--required` (#c0392b) após o rótulo; opcionais com "(opcional)".
- Formulários: `react-hook-form` + `zod`; mensagens de erro abaixo do campo, 11px, `--danger-fg`.
- Todo componente interativo deve ter foco visível (`ring-[3px] ring-ring ring-offset-[3px]`).
