# Acompanhamento de NFD

> **Módulo:** Devolução a fornecedores (NFD) · **ID:** `nfd-ocorrencias` · **Rota:** `/nfd/ocorrencias` · **Acesso:** Usuário com módulo NFD ou master
> **Menu:** ☷ Acompanhamento de NFD

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** RASTREABILIDADE  
**Descrição na tela:** Consulte, filtre e atualize cada devolução a fornecedores.

**Objetivo.** Localizar qualquer ocorrência, ver o histórico completo e atualizar status rapidamente.

**Problema que resolve.** Com mais de mil ocorrências, achar uma NFD e saber em que pé está exigia procurar na planilha.

**Usuários.**
- Analista de devoluções
- Compras
- Fiscal

**Requisitos funcionais.**
- **RF-01** FilterBar: Pesquisar (NFO, CTE, NFD, fornecedor ou transportadora), Motivo, Status, Fornecedor, De, Até, Limpar filtros.
- **RF-02** Ordenação: Mais recentes primeiro / Mais antigas primeiro.
- **RF-03** Tabela com NFO, Fornecedor, Motivo, Status (badge), Início, NFD, Coleta, Valor e ações Detalhes, Status, Editar, Excluir.
- **RF-04** Paginação incremental: "Mostrar mais N (restam X)" de 100 em 100.
- **RF-05** Dialog "Detalhes da ocorrência": todos os campos + HistoryTimeline.
- **RF-06** Dialog "Alterar status": select do novo status + observação; grava histórico.
- **RF-07** Filtros refletidos na URL para compartilhar a busca.

**Regras de negócio.**
- **RN-01** Busca ignora acentos e maiúsculas.
- **RN-02** Filtro De/Até usa openedAt.
- **RN-03** Excluir pede confirmação e é permitido apenas a master (operador vê o botão desabilitado com tooltip).

**Métricas de sucesso.**
- Tempo para localizar uma NFD < 10 s.
- Atualização de status em 2 cliques.

## 2. Schema Prisma (recorte)

Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).

```prisma
model NfdReason {
  id          String          @id @default(cuid())
  nome        String          @unique @db.VarChar(60)
  ordem       Int             @default(0)
  occurrences NfdOccurrence[]
}

model NfdStatus {
  id          String          @id @default(cuid())
  nome        String          @unique @db.VarChar(60)
  final       Boolean         @default(false) // "Conclui a NFD"
  ordem       Int             @default(0)     // ordem 0 = status inicial
  occurrences NfdOccurrence[]
}

model NfdOccurrence {
  id          String       @id @default(cuid())
  nfo         String       @db.VarChar(120) // várias NFO separadas por "/"
  fornecedor  String       @db.VarChar(120) // campo "lab" no protótipo
  reasonId    String
  reason      NfdReason    @relation(fields: [reasonId], references: [id])
  statusId    String
  status      NfdStatus    @relation(fields: [statusId], references: [id])
  openedAt    DateTime     @db.Date
  cte         String?      @db.VarChar(60)
  carrier     String?      @db.VarChar(120)
  nfd         String?      @db.VarChar(60)
  nfdIssuedAt DateTime?    @db.Date
  collectedAt DateTime?    @db.Date
  nfdValue    Decimal?     @db.Decimal(14, 2)
  returnValue Decimal?     @db.Decimal(14, 2)
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt
  history     NfdHistory[]

  @@index([statusId])
  @@index([reasonId])
  @@index([openedAt])
  @@index([fornecedor])
}

model NfdHistory {
  id           String        @id @default(cuid())
  occurrenceId String
  occurrence   NfdOccurrence @relation(fields: [occurrenceId], references: [id], onDelete: Cascade)
  at           DateTime      @default(now())
  type         String        @db.VarChar(40) // Criação | Status | Edição | Importação
  message      String
  userName     String?

  @@index([occurrenceId, at])
}
```

**Operações de dados.**
- `prisma.nfdOccurrence.findMany({ where: filtros, orderBy: { openedAt }, take: 100, skip })`
- `prisma.nfdOccurrence.update({ data: { statusId, history: { create: { type: "Status" } } } })`
- `prisma.nfdOccurrence.delete (master)`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/nfd/ocorrencias"] --> B["Aplicar filtros e busca"]
  B --> C["Tabela paginada"]
  C --> D["Detalhes"] --> E["Dialog com campos e histórico"]
  C --> F["Status"] --> G["Dialog Alterar status"] --> H["Salvar + histórico"] --> C
  C --> I["Editar"] --> J["/nfd/id/editar"]
  C --> K["Excluir"] --> L{"Master?"}
  L -->|"Não"| M["Botão desabilitado"]
  L -->|"Sim"| N["Confirmar exclusão"] --> C
  C --> O["Mostrar mais 100"] --> C
```

## 4. Design Tokens

| Token | Valor | Escopo |
|---|---|---|
| `color.neutral.background` | #faf7f4 | global |
| `color.neutral.surface` | #ffffff | global |
| `color.neutral.border` | #eee4da | global |
| `color.neutral.text` | #2b2118 | global |
| `color.neutral.text-muted` | #75685c | global |
| `color.brand.primary` | #d9620a | global |
| `color.brand.primary-hover` | #b8520a | global |
| `color.brand.accent` | #f58220 | global |
| `color.brand.focus` | #ed9c48 | global |
| `typography.font-family` | 'Segoe UI', Arial, sans-serif | global |
| `typography.h1` | size: 30px, lineHeight: 1.2, weight: 700, letterSpacing: -0.7px | global |
| `typography.eyebrow` | size: 10px, weight: 700, letterSpacing: 1.7px, transform: uppercase, color: text-muted | global |
| `radius.xl` | 14px | global |
| `layout.sidebar-width` | 250px | global |
| `layout.header-height` | 84px | global |
| `layout.main-padding` | 34px 36px | global |
| `typography.table` | size: 12px | página |
| `typography.table-head` | size: 10px, weight: 700, letterSpacing: 0.5px, transform: uppercase | página |
| `color.neutral.table-head` | #faf6f2 | página |
| `color.feedback.warning-bg` | #fff0df | página |
| `color.feedback.success-bg` | #e4f4ef | página |
| `radius.dialog` | 16px | página |
| `shadow.dialog` | 0 20px 80px #2a160550 | página |
| `color.neutral.overlay` | #2a180a88 | página |

**Layout.**
- FilterBar em grade 2fr + 5 colunas + botão.
- Panel "Ocorrências" com select de ordenação no panel-head.
- Tabela com rolagem horizontal em telas < 1100px; ações sempre na última coluna.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell com o menu do módulo NFD |
| `Sonner` | Toasts de sucesso e erro |
| `Input (search)` | Pesquisar |
| `Select` | Motivo, Status, Fornecedor, Ordenação |
| `DateField` | De / Até |
| `DataTable` | Ocorrências |
| `Badge` | Status (StatusBadge) |
| `Dialog` | Detalhes da ocorrência, Alterar status |
| `ScrollArea` | HistoryTimeline |
| `AlertDialog` | Excluir |
| `Tooltip` | Ação não permitida |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<LayoutDashboard />` | `icons/layout-dashboard.svg` | Menu · Dashboard |
| `<Plus />` | `icons/plus.svg` | Menu · Nova Ocorrência |
| `<ListChecks />` | `icons/list-checks.svg` | Menu · Acompanhamento de NFD |
| `<ChartColumn />` | `icons/chart-column.svg` | Menu · Gráficos e Indicadores |
| `<Settings2 />` | `icons/settings-2.svg` | Menu · Motivos e Status |
| `<DatabaseBackup />` | `icons/database-backup.svg` | Menu · Backup e Dados |
| `<Search />` | `icons/search.svg` | Pesquisar |
| `<FilterX />` | `icons/filter-x.svg` | Limpar filtros |
| `<Eye />` | `icons/eye.svg` | Detalhes |
| `<RefreshCw />` | `icons/refresh-cw.svg` | Alterar status |
| `<Pencil />` | `icons/pencil.svg` | Editar |
| `<Trash2 />` | `icons/trash-2.svg` | Excluir |
| `<History />` | `icons/history.svg` | Histórico |
| `<X />` | `icons/x.svg` | Fechar dialog |

```tsx
import { LayoutDashboard, Plus, ListChecks, ChartColumn, Settings2, DatabaseBackup, Search, FilterX, Eye, RefreshCw, Pencil, Trash2, History, X } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Acompanhamento de NFD |
| Subtítulo | Consulte, filtre e atualize cada devolução a fornecedores. |
| CTA | + Nova ocorrência |
| CTA | Limpar filtros |
| CTA | Mostrar mais {n} (restam {x}) |
| CTA | Salvar status |
| Campo · Pesquisar | placeholder "NFO, CTE, NFD, fornecedor ou transportadora" |
| Campo · Selects | "Todos os motivos", "Todos os status", "Todos os fornecedores" |
| Campo · Dialog | título "Detalhes da ocorrência" |
| Estado vazio | Nenhuma ocorrência encontrada com esses filtros. Limpe os filtros ou ajuste o período. |
| Toast de sucesso | Status alterado para {status}. |
| Toast de sucesso | Ocorrência excluída. |
| Confirmação | Excluir a ocorrência da NFO {nfo}? O histórico também será apagado. Esta ação não pode ser desfeita. |

**Micro‑interações.**
- Busca com debounce de 250ms e contador "N ocorrências".
- Linha clicável abre Detalhes; botões da linha não propagam o clique.
- Após alterar status, o badge troca com transição de cor e a linha pisca.
- Esc fecha dialogs.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Busca "hypera" encontra "HYPERA".
- [ ] Filtros persistem ao voltar de Editar.
- [ ] Histórico mostra data/hora, tipo, mensagem e usuário.
- [ ] Paginação não duplica linhas.
- [ ] Operador não consegue excluir via API.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Controle e liberdade | Limpar filtros em um clique; Esc fecha dialogs. |
| Visibilidade do status | Badge colorido e contador de resultados. |
| Prevenção de erros | Exclusão restrita e confirmada. |

**Checklist base (todas as páginas).**
- [ ] Acessível por teclado: ordem de Tab lógica, foco visível (outline 3px #ed9c48), Esc fecha dialogs e devolve o foco ao gatilho.
- [ ] Contraste AA: texto pequeno em laranja usa #b8520a; texto branco em botão primário usa fundo #b8520a ou texto ≥ 14px bold com verificação.
- [ ] Todo input tem <label> associado; obrigatórios marcados com * e aria-required; erros ligados por aria-describedby.
- [ ] Ícones decorativos com aria-hidden; botões só com ícone têm aria-label.
- [ ] Datas em dd/mm/aaaa e valores em R$ 1.234,56 (Intl pt-BR); números com separador de milhar.
- [ ] Estados de carregando (Skeleton), vazio (EmptyState) e erro (Alert) implementados.
- [ ] Responsivo em 1440, 1100, 760 e 375px sem rolagem horizontal fora das tabelas.
- [ ] Acesso negado (sem o módulo) redireciona para a Home com toast explicativo; sessão expirada volta ao login.
- [ ] Toda escrita gera registro com usuário e data (auditoria) e mostra toast de confirmação.
- [ ] prefers-reduced-motion desliga transições.

---

### Prompt zero‑shot sugerido

```text
Gere a página "Acompanhamento de NFD" (rota /nfd/ocorrencias) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
