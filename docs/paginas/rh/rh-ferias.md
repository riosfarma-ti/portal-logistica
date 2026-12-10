# Controle de férias

> **Módulo:** Gestão de pessoas · **ID:** `rh-ferias` · **Rota:** `/pessoas/ferias` · **Acesso:** Usuário com módulo RH ou master
> **Menu:** ☀ Controle de férias

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** CONTROLE DE FÉRIAS  
**Descrição na tela:** Cada período aquisitivo dá 30 dias. A data limite é o fim do período concessivo: 12 meses depois que o período aquisitivo termina.

**Objetivo.** Controlar períodos aquisitivos, saldos e datas limite e lançar férias gozadas e abonadas.

**Problema que resolve.** Férias vencidas geram pagamento em dobro.

**Usuários.**
- RH
- Encarregada

**Requisitos funcionais.**
- **RF-01** Métricas: Férias pendentes, Vencidas, Limite em até 60 dias, Regularizados, De férias hoje, Programadas para este mês.
- **RF-02** Painel "Lançar férias": Colaborador, Período aquisitivo* (select dos períodos com saldo), Início*, Dias usufruídos* (1–30), Dias vendidos (0–10), Retorno (calculado), Observação.
- **RF-03** Filtros: Pesquisar (nome ou função), Status (Férias pendentes/Regularizado), Alerta (Vencidas/Limite em até 60 dias), Limpar.
- **RF-04** Tabela: Colaborador, Status atual, Início aquisitivo, Fim aquisitivo, Data limite, Dias usufruídos, Saldo restante, Mês programado, Histórico, Ações (Lançar, Editar lançamento).

**Regras de negócio.**
- **RN-01** Férias: cada período aquisitivo (12 meses) dá 30 dias; data limite = fim do período concessivo (12 meses após o fim do aquisitivo); abono de até 10 dias; alerta quando faltam ≤ 60 dias; vencidas quando a data limite passou.
- **RN-02** Dias usufruídos + vendidos ≤ saldo do período.
- **RN-03** Retorno = início + dias usufruídos.
- **RN-04** Lançamento não pode sobrepor outro período de férias do mesmo colaborador.

**Métricas de sucesso.**
- Vencidas = 0.

## 2. Schema Prisma (recorte)

Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).

```prisma
model Employee {
  id                 String              @id @default(cuid())
  nome               String              @db.VarChar(120)
  roleId             String
  role               Role                @relation(fields: [roleId], references: [id])
  salario            Decimal?            @db.Decimal(12, 2) // individual; vazio = da função
  admissao           DateTime            @db.Date
  nascimento         DateTime            @db.Date
  mesFerias          Int?                // 1..12
  prorrogacaoDias    Int?                // 1..60 (experiência total até 90 dias)
  aquisitivoInicio   DateTime?           @db.Date
  sectorId           String?
  sector             Sector?             @relation("EmployeeSector", fields: [sectorId], references: [id])
  ocupacao           String?             @db.VarChar(80)
  superiorId         String?
  superior           Employee?           @relation("Superior", fields: [superiorId], references: [id])
  subordinados       Employee[]          @relation("Superior")
  lotObs             String?             @db.VarChar(120)
  ativo              Boolean             @default(true)
  desligamento       DateTime?           @db.Date
  importado          Boolean             @default(false)
  createdAt          DateTime            @default(now())
  updatedAt          DateTime            @updatedAt
  avaliacoes         LevelEvaluation[]
  ferias             Vacation[]
  jornada            WorkdayOccurrence[]
  liderDe            Sector[]            @relation("SectorLeader")
  setoresSubordinados Sector[]           @relation("SectorReportsTo")

  @@index([ativo])
}

model Vacation {
  id              String   @id @default(cuid())
  employeeId      String
  employee        Employee @relation(fields: [employeeId], references: [id], onDelete: Cascade)
  periodoInicio   DateTime @db.Date // início do período aquisitivo
  inicio          DateTime @db.Date
  dias            Int      // 1..30
  abono           Int      @default(0) // 0..10 dias vendidos
  obs             String?  @db.VarChar(160)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([employeeId, periodoInicio])
}
```

**Operações de dados.**
- `vacation.create/update/delete`
- `cálculo de períodos por colaborador (aquisitivoInicio, admissão)`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/pessoas/ferias"] --> B["Métricas e filtros"]
  B --> C["Tabela por colaborador"]
  C --> D["Lançar férias"] --> E["Escolher período com saldo"]
  E --> F["Início, dias, abono"]
  F --> G{"Dias + abono maior que saldo ou sobreposição?"}
  G -->|"Sim"| H["Erro"]
  G -->|"Não"| I["Salvar"] --> J["Recalcular status e saldo"]
  B -->|"Vencidas"| K["Filtro Alerta = Vencidas"]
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
| `color.brand.tint-300` | #f6d2b0 | página |
| `color.feedback.danger-bg` | #fde8e8 | página |
| `color.feedback.warning-bg` | #fff0df | página |
| `color.feedback.success-bg` | #e4f4ef | página |
| `typography.metric` | size: 32px, lineHeight: 1.2, weight: 700, color: brand.primary | página |

**Layout.**
- MetricGrid 4 colunas (#rh-x-sum) ou 3×2.
- Painel de lançamento com borda 2px #f6d2b0, aparece ao clicar Lançar.
- FilterBar (2fr 1fr 1fr auto) e DataTable.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell do módulo Gestão de Pessoas |
| `Sonner` | Toasts |
| `Card` | Métricas e painel |
| `Combobox` | Colaborador |
| `Select` | Período aquisitivo, Status, Alerta |
| `Input type=number` | Dias e abono |
| `DataTable` | Férias |
| `Collapsible` | Histórico de lançamentos |
| `Badge` | Status e alerta |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<LayoutDashboard />` | `icons/layout-dashboard.svg` | Menu · Painel |
| `<ListChecks />` | `icons/list-checks.svg` | Menu · Colaboradores |
| `<BriefcaseBusiness />` | `icons/briefcase-business.svg` | Menu · Funções |
| `<Network />` | `icons/network.svg` | Menu · Organograma |
| `<TableProperties />` | `icons/table-properties.svg` | Menu · Quadro de lotação |
| `<Flag />` | `icons/flag.svg` | Menu · Lotações |
| `<Cake />` | `icons/cake.svg` | Menu · Aniversariantes |
| `<TreePalm />` | `icons/tree-palm.svg` | Menu · Controle de férias |
| `<Clock />` | `icons/clock.svg` | Menu · Controle de jornada |
| `<Percent />` | `icons/percent.svg` | Menu · Reajuste anual |
| `<DatabaseBackup />` | `icons/database-backup.svg` | Menu · Backup e Dados |
| `<TreePalm />` | `icons/tree-palm.svg` | Férias |
| `<CalendarX />` | `icons/calendar-x.svg` | Vencidas |
| `<CalendarClock />` | `icons/calendar-clock.svg` | Limite próximo |
| `<CircleCheck />` | `icons/circle-check.svg` | Regularizado |
| `<Plus />` | `icons/plus.svg` | Lançar |

```tsx
import { LayoutDashboard, ListChecks, BriefcaseBusiness, Network, TableProperties, Flag, Cake, TreePalm, Clock, Percent, DatabaseBackup, CalendarX, CalendarClock, CircleCheck, Plus } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Controle de férias |
| Subtítulo | Cada período aquisitivo dá 30 dias. A data limite é o fim do período concessivo: 12 meses depois que o período aquisitivo termina. |
| CTA | Lançar férias |
| CTA | Salvar férias |
| CTA | Cancelar |
| CTA | Limpar |
| Campo · Status | Todos · Férias pendentes · Regularizado |
| Campo · Alerta | Todos · Vencidas · Limite em até 60 dias |
| Toast de sucesso | Férias de {nome} lançadas: {inicio} a {fim}. |
| Toast de sucesso | Férias atualizadas. |
| Erro / validação | Saldo do período é de {saldo} dias. |
| Erro / validação | Período sobrepõe férias já lançadas. |

**Micro‑interações.**
- Retorno recalcula ao digitar dias.
- Saldo do período aparece no select ("01/03/2025–28/02/2026 · saldo 30").

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Data limite = fim aquisitivo + 12 meses.
- [ ] Abono conta no saldo.
- [ ] Alerta 60 dias correto na virada de mês.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Saldo e sobreposição validados. |
| Visibilidade | Vencidas e limites em destaque. |
| Correspondência | Termos da CLT (aquisitivo, concessivo, abono). |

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
Gere a página "Controle de férias" (rota /pessoas/ferias) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
