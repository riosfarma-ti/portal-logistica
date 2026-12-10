# Visão geral (NFD)

> **Módulo:** Devolução a fornecedores (NFD) · **ID:** `nfd-dashboard` · **Rota:** `/nfd` · **Acesso:** Usuário com módulo NFD ou master
> **Menu:** ▦ Dashboard

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** PAINEL OPERACIONAL  
**Descrição na tela:** Acompanhe cada devolução a fornecedores, do registro à coleta.

**Objetivo.** Dar a situação atual das devoluções a fornecedores em uma tela: totais, em andamento, distribuição por status e motivo, e as ocorrências mais antigas ainda abertas.

**Problema que resolve.** Devoluções paradas (aguardando autorização ou coleta) geram perda financeira e não eram visíveis sem abrir a planilha.

**Usuários.**
- Analista de devoluções
- Encarregado de logística
- Gestor

**Requisitos funcionais.**
- **RF-01** MetricGrid: Total de ocorrências, Em andamento (status não final), Valor devolvido (soma de returnValue) com nota de período.
- **RF-02** Card "Status das ocorrências — Situação atual": barras horizontais com quantidade e % por status, na ordem cadastrada.
- **RF-03** HeroPanel "Uma NFO. Todo o histórico." com botão "Consultar ocorrências →" para /nfd/ocorrencias.
- **RF-04** Card "Motivos das ocorrências — Todas as ocorrências": ranking por motivo.
- **RF-05** Card "Mais antigas em andamento": 5 ocorrências não finais com maior tempo desde openedAt, mostrando NFO, fornecedor, status e dias em aberto; botão "Ver todas →".
- **RF-06** Botão "+ Nova ocorrência" no cabeçalho.
- **RF-07** Alerta de armazenamento (StorageAlert) quando a gravação falhar.

**Regras de negócio.**
- **RN-01** "Em andamento" = status com final=false.
- **RN-02** Dias em aberto = hoje − openedAt.
- **RN-03** Clicar em uma barra de status abre a lista já filtrada por aquele status.

**Métricas de sucesso.**
- Redução do tempo médio em aberto das ocorrências.
- Uso diário do painel pela equipe.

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
- `prisma.nfdOccurrence.groupBy({ by: ["statusId"], _count: true })`
- `prisma.nfdOccurrence.groupBy({ by: ["reasonId"], _count: true })`
- `prisma.nfdOccurrence.aggregate({ _sum: { returnValue: true } })`
- `prisma.nfdOccurrence.findMany({ where: { status: { final: false } }, orderBy: { openedAt: "asc" }, take: 5 })`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/nfd Dashboard"] --> B["Métricas"]
  A --> C["Status das ocorrências"]
  A --> D["Motivos das ocorrências"]
  A --> E["Mais antigas em andamento"]
  C -->|"clique em um status"| F["/nfd/ocorrencias?status=..."]
  E -->|"clique na linha"| G["Dialog Detalhes da ocorrência"]
  E -->|"Ver todas"| H["Lista: abertas, mais antigas primeiro"]
  A -->|"+ Nova ocorrência"| I["/nfd/nova"]
  A -->|"Consultar ocorrências"| F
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
| `color.brand.tint-100` | #fff1e3 | página |
| `color.feedback.warning-bg` | #fff0df | página |
| `color.feedback.warning-fg` | #98500b | página |
| `color.chart.series` | bg #d9620a · fg #087564 | página |
| `shadow.card-home` | 0 10px 30px #b8520a14 | página |

**Layout.**
- PageHeader com botão primário à direita.
- MetricGrid de 3 colunas.
- Linha 2: Status (2/3) + HeroPanel laranja (1/3).
- Linha 3: Motivos (1/2) + Mais antigas (1/2).

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell com o menu do módulo NFD |
| `Sonner` | Toasts de sucesso e erro |
| `Card` | MetricCard, painéis |
| `BarList (custom)` | Status e motivos com barra proporcional |
| `Table` | Mais antigas em andamento |
| `Badge` | Status |
| `Button` | Nova ocorrência, Consultar, Ver todas |
| `Alert` | StorageAlert |
| `Skeleton` | Carregamento |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<LayoutDashboard />` | `icons/layout-dashboard.svg` | Menu · Dashboard |
| `<Plus />` | `icons/plus.svg` | Menu · Nova Ocorrência |
| `<ListChecks />` | `icons/list-checks.svg` | Menu · Acompanhamento de NFD |
| `<ChartColumn />` | `icons/chart-column.svg` | Menu · Gráficos e Indicadores |
| `<Settings2 />` | `icons/settings-2.svg` | Menu · Motivos e Status |
| `<DatabaseBackup />` | `icons/database-backup.svg` | Menu · Backup e Dados |
| `<PackageX />` | `icons/package-x.svg` | Marca do módulo |
| `<ArrowRight />` | `icons/arrow-right.svg` | Ver todas / Consultar |
| `<Clock />` | `icons/clock.svg` | Dias em aberto |
| `<CircleDollarSign />` | `icons/circle-dollar-sign.svg` | Métrica de valor |

```tsx
import { LayoutDashboard, Plus, ListChecks, ChartColumn, Settings2, DatabaseBackup, PackageX, ArrowRight, Clock, CircleDollarSign } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Visão geral |
| Subtítulo | Acompanhe cada devolução a fornecedores, do registro à coleta. |
| CTA | + Nova ocorrência |
| CTA | Consultar ocorrências → |
| CTA | Ver todas → |
| Campo · HeroPanel | CONTROLE DE PONTA A PONTA · "Uma NFO. Todo o histórico." · "Consulte NFD, coleta, transportadora e alterações de status em um só lugar." |
| Estado vazio | Nenhuma ocorrência registrada ainda. Comece pela nota fiscal de origem. |

**Micro‑interações.**
- Barras animam de 0 até o valor (300ms, desligado com reduced-motion).
- Hover numa barra mostra tooltip "12 ocorrências · 8%".
- Linha das mais antigas com >30 dias ganha fundo #fff7f0.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Soma das barras de status = total de ocorrências.
- [ ] Status final não aparece em "Mais antigas em andamento".
- [ ] Clique em status leva à lista com o filtro aplicado.
- [ ] Valor exibido em R$ pt-BR.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Visibilidade do status do sistema | Situação atual de todas as NFD em uma tela. |
| Reconhecer em vez de lembrar | Atalhos para a lista já filtrada. |
| Estética minimalista | Somente 3 métricas e 3 blocos. |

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
Gere a página "Visão geral (NFD)" (rota /nfd) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
