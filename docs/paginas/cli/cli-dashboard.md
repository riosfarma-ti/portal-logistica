# Devoluções de clientes · Dashboard

> **Módulo:** Devolução de clientes · **ID:** `cli-dashboard` · **Rota:** `/clientes` · **Acesso:** Usuário com módulo CLI ou master
> **Menu:** ▦ Dashboard

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** PAINEL OPERACIONAL  
**Descrição na tela:** Acompanhe cada devolução, do recebimento ao crédito.

**Objetivo.** Mostrar a situação das devoluções de clientes, principais motivos e as mais antigas em andamento.

**Problema que resolve.** Créditos atrasados geram atrito com clientes e vendedores; a carteira aberta não era visível.

**Usuários.**
- Atendimento ao cliente
- Fiscal
- Gestor comercial

**Requisitos funcionais.**
- **RF-01** MetricGrid: Total de devoluções, Em andamento (situação não final), Valor de crédito (soma de creditValue).
- **RF-02** Card "Situação das devoluções — Situação atual" com barras por situação.
- **RF-03** HeroPanel "Um cliente. Toda a devolução." com "Ver KPIs →".
- **RF-04** Card "Principais motivos — Top 10 por quantidade".
- **RF-05** Card "Mais antigas em andamento" (5) com "Ver todas →".
- **RF-06** Botão "+ Nova devolução".

**Regras de negócio.**
- **RN-01** Em andamento = situação com final=false.
- **RN-02** Idade = hoje − openedAt (ou createdAt se openedAt vazio).

**Métricas de sucesso.**
- Tempo médio até o crédito.
- Quantidade de devoluções abertas há mais de 30 dias.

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
- `groupBy statusId / reasonId (_count)`
- `aggregate _sum creditValue`
- `findMany abertas orderBy openedAt asc take 5`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/clientes"] --> B["Métricas"]
  A --> C["Situação das devoluções"] -->|"clique"| D["/clientes/devolucoes?situacao=..."]
  A --> E["Principais motivos"] -->|"clique"| F["/clientes/devolucoes?motivo=..."]
  A --> G["Mais antigas em andamento"] -->|"linha"| H["Dialog Devolução"]
  A -->|"Ver KPIs"| I["/clientes/kpis"]
  A -->|"+ Nova devolução"| J["/clientes/nova"]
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
| `typography.metric` | size: 32px, lineHeight: 1.2, weight: 700, color: brand.primary | página |
| `color.chart.series` | bg #d9620a · fg #087564 | página |
| `color.feedback.warning-bg` | #fff0df | página |
| `color.brand.tint-100` | #fff1e3 | página |

**Layout.**
- Mesmo layout do Dashboard NFD: métricas, status + hero, motivos + mais antigas.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell com o menu do módulo Clientes |
| `Sonner` | Toasts |
| `Card` | MetricCard e painéis |
| `BarList` | Situações e motivos |
| `Table` | Mais antigas |
| `Badge` | Situação |
| `Button` | Ações |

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
| `<Undo2 />` | `icons/undo-2.svg` | Marca do módulo |
| `<ArrowRight />` | `icons/arrow-right.svg` | Ver KPIs / Ver todas |
| `<CircleDollarSign />` | `icons/circle-dollar-sign.svg` | Valor de crédito |

```tsx
import { LayoutDashboard, Plus, ListChecks, ChartPie, ArrowLeftRight, ChartColumn, Settings2, DatabaseBackup, Undo2, ArrowRight, CircleDollarSign } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Devoluções de clientes |
| Subtítulo | Acompanhe cada devolução, do recebimento ao crédito. |
| CTA | + Nova devolução |
| CTA | Ver KPIs → |
| CTA | Ver todas → |
| Campo · HeroPanel | ATENDIMENTO AO CLIENTE · "Um cliente. Toda a devolução." · "Consulte notas fiscais e crédito, veja os KPIs por motivo e por cliente e envie a ocorrência ao fiscal." |
| Estado vazio | Nenhuma devolução registrada ainda. |

**Micro‑interações.**
- Barras animadas na entrada.
- Tooltip com quantidade e %.
- Linhas com mais de 30 dias destacadas.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Top 10 de motivos correto com empates ordenados por nome.
- [ ] Situações finais fora de "Mais antigas".
- [ ] Valores em R$.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Visibilidade do status | Carteira aberta e idade das devoluções. |
| Consistência | Mesmo layout do dashboard de fornecedores. |
| Reconhecer em vez de lembrar | Drill-down por clique. |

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
Gere a página "Devoluções de clientes · Dashboard" (rota /clientes) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
