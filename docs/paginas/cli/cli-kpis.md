# KPIs por motivo e por cliente

> **Módulo:** Devolução de clientes · **ID:** `cli-kpis` · **Rota:** `/clientes/kpis` · **Acesso:** Usuário com módulo CLI ou master
> **Menu:** ◔ KPIs

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** INDICADORES  
**Descrição na tela:** Quantidade e valor do crédito. Clique em uma linha para ver as devoluções no Acompanhamento.

**Objetivo.** Mostrar quantidade e valor de crédito agrupados por motivo e por cliente para ações corretivas.

**Problema que resolve.** Clientes reincidentes e motivos evitáveis (erro de digitação, pedido duplicado) não eram medidos.

**Usuários.**
- Gestor comercial
- Qualidade

**Requisitos funcionais.**
- **RF-01** Filtros: De, Até, Motivo, Tipo de devolução, Limpar filtros.
- **RF-02** Tabela "KPIs por motivo": Motivo, Quantidade, % do total, Valor do crédito, % do valor, Ticket médio; ordenável clicando no título da coluna.
- **RF-03** Tabela "KPIs por cliente": busca (cliente ou código), seletor Mostrar (Top 10/20/50/100/Todos), colunas Cód., Razão social, Quantidade, Valor, último motivo.
- **RF-04** Clique em linha abre /clientes/devolucoes com o filtro correspondente.

**Regras de negócio.**
- **RN-01** Percentuais calculados sobre o conjunto filtrado.
- **RN-02** Ordenação padrão por quantidade desc.

**Métricas de sucesso.**
- Redução de devoluções por erro interno trimestre a trimestre.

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
- `groupBy reasonId _count _sum creditValue`
- `groupBy customerCod _count _sum creditValue take top`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/clientes/kpis"] --> B["Filtros"]
  B --> C["KPIs por motivo"]
  B --> D["KPIs por cliente"]
  C -->|"clique no cabeçalho"| E["Reordenar"]
  C -->|"clique na linha"| F["/clientes/devolucoes?motivo=..."]
  D --> G["Buscar cliente / escolher Top N"]
  D -->|"clique na linha"| H["/clientes/devolucoes?q=cod"]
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
| `color.brand.tint-50` | #fff7f0 | página |
| `color.brand.primary-hover` | #b8520a | página |

**Layout.**
- FilterBar.
- Panel KPIs por motivo (largura total).
- Panel KPIs por cliente com busca e seletor Top no panel-head.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell com o menu do módulo Clientes |
| `Sonner` | Toasts |
| `DataTable (sortable)` | Duas tabelas de KPI |
| `Select` | Filtros e Top N |
| `Input (search)` | Buscar cliente |
| `Progress` | Barra inline do % na célula |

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
| `<ArrowUpDown />` | `icons/arrow-up-down.svg` | Coluna ordenável |
| `<ArrowUp />` | `icons/arrow-up.svg` | Ordem asc |
| `<ArrowDown />` | `icons/arrow-down.svg` | Ordem desc |
| `<Search />` | `icons/search.svg` | Buscar cliente |

```tsx
import { LayoutDashboard, Plus, ListChecks, ChartPie, ArrowLeftRight, ChartColumn, Settings2, DatabaseBackup, ArrowUpDown, ArrowUp, ArrowDown, Search } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | KPIs por motivo e por cliente |
| Subtítulo | Quantidade e valor do crédito. Clique em uma linha para ver as devoluções no Acompanhamento. |
| CTA | Limpar filtros |
| Campo · Motivo (head) | Clique no título da coluna para ordenar |
| Campo · Buscar | placeholder "Buscar cliente ou código" |
| Campo · Mostrar | Top 10 · Top 20 · Top 50 · Top 100 · Todos |
| Estado vazio | Sem devoluções no período. |

**Micro‑interações.**
- Cabeçalho ordenável mostra seta e aria-sort.
- Hover na linha: fundo #fff7f0 e cursor pointer.
- Barra de % cresce na entrada.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Soma das quantidades por motivo = total filtrado.
- [ ] aria-sort correto nas colunas.
- [ ] Clique na linha aplica filtro na lista.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Flexibilidade e eficiência | Ordenação por qualquer coluna e Top N. |
| Reconhecer em vez de lembrar | Drill-down direto para a lista. |
| Estética minimalista | Duas tabelas, sem gráficos redundantes. |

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
Gere a página "KPIs por motivo e por cliente" (rota /clientes/kpis) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
