# Gráficos e indicadores (Clientes)

> **Módulo:** Devolução de clientes · **ID:** `cli-graficos` · **Rota:** `/clientes/graficos` · **Acesso:** Usuário com módulo CLI ou master
> **Menu:** ▥ Gráficos e Indicadores

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** ANÁLISE OPERACIONAL  
**Descrição na tela:** Devoluções por data de início e situação atual.

**Objetivo.** Visualizar a evolução das devoluções de clientes no tempo e por situação e motivo.

**Problema que resolve.** Sazonalidade e picos de devolução não eram percebidos a tempo.

**Usuários.**
- Gestor comercial
- Logística

**Requisitos funcionais.**
- **RF-01** Filtros: De, Até, Motivo, Agrupar por (Mês/Ano), Limpar filtros.
- **RF-02** Gráficos: Devoluções ao longo do tempo; Situação das devoluções (rosca); Principais motivos (barras); Evolução por situação (empilhado).

**Regras de negócio.**
- **RN-01** Agrupamento escolhido pelo usuário (mês padrão).
- **RN-02** Devoluções sem data de início usam createdAt.

**Métricas de sucesso.**
- Uso em reunião mensal.

## 2. Schema Prisma (recorte)

Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).

```prisma
model Customer {
  cod         String      @id @db.VarChar(20)
  razaoSocial String      @db.VarChar(160)
  returns     CliReturn[]
}

model CliReason {
  id      String      @id @default(cuid())
  nome    String      @unique @db.VarChar(80)
  ordem   Int         @default(0)
  returns CliReturn[]
}

model CliStatus {
  id      String      @id @default(cuid())
  nome    String      @unique @db.VarChar(80)
  final   Boolean     @default(false) // "Conclui a devolução"
  ordem   Int         @default(0)
  returns CliReturn[]
}

model CliReturnType {
  id      String      @id @default(cuid())
  nome    String      @unique @db.VarChar(80)
  ordem   Int         @default(0)
  returns CliReturn[]
}

model CliReturn {
  id          String         @id @default(cuid())
  openedAt    DateTime?      @db.Date // Início da ocorrência
  customerCod String
  customer    Customer       @relation(fields: [customerCod], references: [cod])
  nf          String         @db.VarChar(40)
  nfDate      DateTime?      @db.Date
  nfIn        String?        @db.VarChar(40)
  nfInDate    DateTime?      @db.Date
  credit      String?        @db.VarChar(40)
  creditValue Decimal?       @db.Decimal(14, 2)
  reasonId    String
  reason      CliReason      @relation(fields: [reasonId], references: [id])
  seller      String?        @db.VarChar(80)
  typeId      String?
  type        CliReturnType? @relation(fields: [typeId], references: [id])
  statusId    String
  status      CliStatus      @relation(fields: [statusId], references: [id])
  entryDate   DateTime?      @db.Date
  carrier     String?        @db.VarChar(120)
  obs         String?
  createdAt   DateTime       @default(now())
  updatedAt   DateTime       @updatedAt
  history     CliHistory[]

  @@index([customerCod])
  @@index([statusId])
  @@index([reasonId])
  @@index([openedAt])
}

model CliHistory {
  id       String    @id @default(cuid())
  returnId String
  ret      CliReturn @relation(fields: [returnId], references: [id], onDelete: Cascade)
  at       DateTime  @default(now())
  type     String    @db.VarChar(40)
  message  String
  userName String?

  @@index([returnId, at])
}
```

**Operações de dados.**
- `$queryRaw date_trunc(month|year, coalesce("openedAt","createdAt"))`
- `groupBy statusId / reasonId`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/clientes/graficos"] --> B["Filtros e agrupamento"]
  B --> C["Ao longo do tempo"]
  B --> D["Situação"]
  B --> E["Principais motivos"]
  B --> F["Evolução por situação"]
  E -->|"clique"| G["/clientes/devolucoes?motivo=..."]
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

**Layout.**
- FilterBar; grade 2 colunas de ChartCard; séries temporais em largura total.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell com o menu do módulo Clientes |
| `Sonner` | Toasts |
| `Chart (Recharts)` | Barras, rosca, empilhado |
| `Card` | ChartCard |
| `Select` | Motivo, Agrupar por |
| `DateField` | Período |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<LayoutDashboard />` | `icons/layout-dashboard.svg` | Menu · Dashboard |
| `<Plus />` | `icons/plus.svg` | Menu · Nova Devolução |
| `<ListChecks />` | `icons/list-checks.svg` | Menu · Acompanhamento |
| `<ChartPie />` | `icons/chart-pie.svg` | Menu · KPIs |
| `<ArrowLeftRight />` | `icons/arrow-left-right.svg` | Menu · Mercadorias c/ Vendedores |
| `<ChartColumn />` | `icons/chart-column.svg` | Menu · Gráficos e Indicadores |
| `<Settings2 />` | `icons/settings-2.svg` | Menu · Motivos e Status |
| `<DatabaseBackup />` | `icons/database-backup.svg` | Menu · Backup e Dados |
| `<ChartLine />` | `icons/chart-line.svg` | Ao longo do tempo |
| `<ChartPie />` | `icons/chart-pie.svg` | Situação |
| `<FilterX />` | `icons/filter-x.svg` | Limpar |

```tsx
import { LayoutDashboard, Plus, ListChecks, ChartPie, ArrowLeftRight, ChartColumn, Settings2, DatabaseBackup, ChartLine, FilterX } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Gráficos e indicadores |
| Subtítulo | Devoluções por data de início e situação atual. |
| CTA | Limpar filtros |
| Campo · Evolução por situação | Agrupadas pela data de início, com base na situação atual. |
| Campo · Agrupar por | Mês · Ano |
| Estado vazio | Sem dados no período escolhido. |

**Micro‑interações.**
- Troca de agrupamento anima as barras.
- Tooltip pt-BR.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Agrupar por Ano soma corretamente.
- [ ] Alternativa textual para leitores de tela.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Flexibilidade | Agrupamento por mês ou ano. |
| Consistência | Mesma estrutura dos gráficos NFD. |
| Estética minimalista | Quatro gráficos essenciais. |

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
Gere a página "Gráficos e indicadores (Clientes)" (rota /clientes/graficos) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
