# Indicadores do recebimento

> **Módulo:** Agendamento de recebimento · **ID:** `ag-indicadores` · **Rota:** `/agendamento/indicadores` · **Acesso:** Usuário com módulo AG ou master
> **Menu:** ▥ Indicadores

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** INDICADORES  
**Descrição na tela:** Volume agendado, comparecimento e pontualidade no período.

**Objetivo.** Medir volume agendado, comparecimento e pontualidade por laboratório, transportadora, horário e status.

**Problema que resolve.** Sem números não havia como cobrar transportadoras que faltam ou atrasam.

**Usuários.**
- Gestor de logística
- Compras

**Requisitos funcionais.**
- **RF-01** Filtros De, Até e atalho "Este mês".
- **RF-02** Métricas: Agendamentos, Notas fiscais, Volumes, Recebidos (concluídos), Não compareceu, Chegada no horário (%).
- **RF-03** BarList "Por laboratório", "Por transportadora", "Por horário agendado" (faixas de hora), "Por status".

**Regras de negócio.**
- **RN-01** Chegada no horário = (chegada ou, sem ela, recebimento) ≤ agendamento + 30 min, entre os que têm chegada ou recebimento.
- **RN-02** Cancelados não entram no comparecimento.
- **RN-03** Barras usam a cor cadastrada do laboratório/transportadora.

**Métricas de sucesso.**
- Pontualidade ≥ 85%.

## 2. Schema Prisma (recorte)

Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).

```prisma
enum AgStatus {
  AGUARDANDO_CHEGADA
  EM_RECEBIMENTO
  CONCLUIDO
  REAGENDADO
  NAO_COMPARECEU
  CANCELADO
  SEM_STATUS
}

model AgLab {
  id        String       @id @default(cuid())
  nome      String       @unique @db.VarChar(80)
  cor       String       @db.VarChar(20) // nome da cor da paleta (ex.: "Azul claro")
  schedules AgSchedule[]
}

model AgCarrier {
  id        String       @id @default(cuid())
  nome      String       @unique @db.VarChar(80)
  cor       String       @db.VarChar(20)
  schedules AgSchedule[]
}

model AgSchedule {
  id           String         @id @default(cuid())
  solicitacao  DateTime       @db.Date
  agendamento  DateTime       // data + hora agendada
  labId        String
  lab          AgLab          @relation(fields: [labId], references: [id])
  carrierId    String
  carrier      AgCarrier      @relation(fields: [carrierId], references: [id])
  totalNF      Int
  totalVol     Decimal        @db.Decimal(12, 2)
  pesoTotalKg  Decimal?       @db.Decimal(12, 3)
  chegada      DateTime?
  recebimento  DateTime?      // preenchido automaticamente ao concluir
  motorista    String?        @db.VarChar(80)
  placa        String?        @db.VarChar(10) // maiúsculas, ex. ABC 1D23
  conhecimento String?        // CT-e, um por linha
  status       AgStatus       @default(AGUARDANDO_CHEGADA)
  userName     String?
  importado    Boolean        @default(false)
  createdAt    DateTime       @default(now())
  updatedAt    DateTime       @updatedAt
  nfs          AgInvoice[]
  anexos       AgAttachment[]

  @@index([agendamento])
  @@index([status])
}

model AgInvoice {
  id         String     @id @default(cuid())
  scheduleId String
  schedule   AgSchedule @relation(fields: [scheduleId], references: [id], onDelete: Cascade)
  nf         String     @db.VarChar(40)
  volumes    Decimal?   @db.Decimal(12, 2)
  pesoKg     Decimal?   @db.Decimal(12, 3)
}
```

**Operações de dados.**
- `agSchedule.findMany({ where: { agendamento: período }, select: { status, chegada, agendamento, totalNF, totalVol, labId, carrierId } }) + agregações`
- `ou $queryRaw com GROUP BY`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/agendamento/indicadores"] --> B["Período: Este mês por padrão"]
  B --> C["Métricas"]
  B --> D["Por laboratório"]
  B --> E["Por transportadora"]
  B --> F["Por horário agendado"]
  B --> G["Por status"]
  E -->|"clique"| H["Agenda filtrada pela transportadora no período"]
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
| `color.palette-cadastro.azul-claro` | bg #7cc4f2 · fg #0b3f66 | página |
| `color.palette-cadastro.laranja` | bg #ffe1c6 · fg #9a4507 | página |
| `typography.metric` | size: 32px, lineHeight: 1.2, weight: 700, color: brand.primary | página |
| `color.chart.series` | bg #d9620a · fg #087564 | página |

**Layout.**
- Filtros em linha; MetricGrid 3×2; grade 2×2 de BarList.
- BarList: rótulo 150px · barra · valor 130px.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell do módulo Agendamento (tag "PILOTO") |
| `Sonner` | Toasts |
| `Card` | Métricas e painéis |
| `BarList` | Rankings |
| `DateField` | Período |
| `Button` | Este mês |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<CalendarDays />` | `icons/calendar-days.svg` | Menu · Agenda |
| `<Plus />` | `icons/plus.svg` | Menu · Novo agendamento |
| `<ChartColumn />` | `icons/chart-column.svg` | Menu · Indicadores |
| `<ListChecks />` | `icons/list-checks.svg` | Menu · Laboratórios e Transportadoras |
| `<DatabaseBackup />` | `icons/database-backup.svg` | Menu · Backup e Dados |
| `<Timer />` | `icons/timer.svg` | Chegada no horário |
| `<UserX />` | `icons/user-x.svg` | Não compareceu |
| `<Boxes />` | `icons/boxes.svg` | Volumes |
| `<FileText />` | `icons/file-text.svg` | Notas fiscais |

```tsx
import { CalendarDays, Plus, ChartColumn, ListChecks, DatabaseBackup, Timer, UserX, Boxes, FileText } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Indicadores do recebimento |
| Subtítulo | Volume agendado, comparecimento e pontualidade no período. |
| CTA | Este mês |
| Estado vazio | Nenhum agendamento no período. |

**Micro‑interações.**
- Barras crescem na entrada.
- Tooltip: "Transportadora X · 12 agendamentos · 2 faltas".

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] % de pontualidade ignora cargas sem chegada e sem recebimento.
- [ ] Cancelados fora do comparecimento.
- [ ] Período inválido (De > Até) mostra erro.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Visibilidade | Pontualidade em destaque. |
| Correspondência com o mundo real | Faixas por horário da doca. |
| Reconhecer | Cores iguais às da agenda. |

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
Gere a página "Indicadores do recebimento" (rota /agendamento/indicadores) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
