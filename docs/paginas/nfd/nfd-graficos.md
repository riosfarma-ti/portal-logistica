# Gráficos e indicadores (NFD)

> **Módulo:** Devolução a fornecedores (NFD) · **ID:** `nfd-graficos` · **Rota:** `/nfd/graficos` · **Acesso:** Usuário com módulo NFD ou master
> **Menu:** ▥ Gráficos e Indicadores

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** ANÁLISE OPERACIONAL  
**Descrição na tela:** Ocorrências por data de início (agrupadas por mês quando o período é longo), situação atual, fornecedores e transportadoras.

**Objetivo.** Analisar tendências de devolução a fornecedores e identificar fornecedores e transportadoras críticos.

**Problema que resolve.** Reuniões com fornecedores precisavam de números consolidados que eram montados à mão.

**Usuários.**
- Gestor de logística
- Compras

**Requisitos funcionais.**
- **RF-01** Filtros: De, Até, Motivo, Fornecedor, Limpar filtros.
- **RF-02** Gráfico "Ocorrências ao longo do tempo" (colunas por dia; por mês quando o período > 62 dias).
- **RF-03** Gráfico "Status das ocorrências" (rosca) e "Motivos das ocorrências" (barras horizontais).
- **RF-04** Gráfico "Evolução por status" (colunas empilhadas pela data de início, com base no status atual).
- **RF-05** "Fornecedores com maior valor devolvido" — Top 10 pela soma de returnValue.
- **RF-06** "Transportadoras" — Top 10 pela quantidade de ocorrências com transportadora informada.

**Regras de negócio.**
- **RN-01** Período padrão: últimos 12 meses.
- **RN-02** Ocorrências sem transportadora não entram no Top 10 de transportadoras.
- **RN-03** Cores de série seguem a ordem fixa de color.chart.series.

**Métricas de sucesso.**
- Gráficos usados na reunião mensal com fornecedores.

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
- `prisma.$queryRaw date_trunc(day|month, "openedAt") GROUP BY`
- `prisma.nfdOccurrence.groupBy({ by: ["fornecedor"], _sum: { returnValue: true }, orderBy: { _sum: { returnValue: "desc" } }, take: 10 })`
- `groupBy carrier com _count`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/nfd/graficos"] --> B["Filtros: período, motivo, fornecedor"]
  B --> C{"Período maior que 62 dias?"}
  C -->|"Sim"| D["Agrupar por mês"]
  C -->|"Não"| E["Agrupar por dia"]
  D --> F["Renderizar 6 gráficos"]
  E --> F
  F -->|"clique em barra de fornecedor"| G["/nfd/ocorrencias?fornecedor=..."]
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
| `color.chart.series` | bg #d9620a · fg #087564 | página |
| `typography.hint` | size: 11px, weight: 400, color: text-muted | página |
| `radius.xl` | 14px | página |
| `color.neutral.border` | #eee4da | página |

**Layout.**
- FilterBar no topo.
- Grade 2 colunas de ChartCard; "Ao longo do tempo" e "Evolução por status" ocupam a largura toda.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell com o menu do módulo NFD |
| `Sonner` | Toasts de sucesso e erro |
| `Chart (Recharts via shadcn)` | BarChart, PieChart (rosca), BarChart empilhado |
| `Card` | ChartCard |
| `Select` | Motivo, Fornecedor |
| `DateField` | De / Até |
| `BarList` | Top 10 fornecedores e transportadoras |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<LayoutDashboard />` | `icons/layout-dashboard.svg` | Menu · Dashboard |
| `<Plus />` | `icons/plus.svg` | Menu · Nova Ocorrência |
| `<ListChecks />` | `icons/list-checks.svg` | Menu · Acompanhamento de NFD |
| `<ChartColumn />` | `icons/chart-column.svg` | Menu · Gráficos e Indicadores |
| `<Settings2 />` | `icons/settings-2.svg` | Menu · Motivos e Status |
| `<DatabaseBackup />` | `icons/database-backup.svg` | Menu · Backup e Dados |
| `<ChartLine />` | `icons/chart-line.svg` | Ao longo do tempo |
| `<ChartPie />` | `icons/chart-pie.svg` | Status |
| `<Truck />` | `icons/truck.svg` | Transportadoras |
| `<FilterX />` | `icons/filter-x.svg` | Limpar filtros |

```tsx
import { LayoutDashboard, Plus, ListChecks, ChartColumn, Settings2, DatabaseBackup, ChartLine, ChartPie, Truck, FilterX } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Gráficos e indicadores |
| Subtítulo | Ocorrências por data de início (agrupadas por mês quando o período é longo), situação atual, fornecedores e transportadoras. |
| CTA | Limpar filtros |
| Campo · Evolução por status | Agrupadas pela data de início, com base no status atual. |
| Campo · Fornecedores | Top 10 pela soma do valor da devolução. |
| Campo · Transportadoras | Top 10 pela quantidade de ocorrências com transportadora informada. |
| Estado vazio | Sem dados no período escolhido. |

**Micro‑interações.**
- Tooltip com data no formato dd/mm/aaaa ou mmm/aaaa e valor pt-BR.
- Legenda clicável oculta/mostra séries.
- Skeleton do tamanho do gráfico durante o carregamento.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Troca automática dia→mês acima de 62 dias.
- [ ] Top 10 respeita os filtros.
- [ ] Gráficos têm alternativa textual (tabela sr-only ou aria-label com resumo).

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Correspondência com o mundo real | Agrupamento por mês para períodos longos. |
| Flexibilidade | Filtros combináveis e drill-down para a lista. |
| Estética minimalista | Uma pergunta por gráfico. |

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
Gere a página "Gráficos e indicadores (NFD)" (rota /nfd/graficos) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
