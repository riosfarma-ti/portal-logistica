# Reajuste anual

> **Módulo:** Gestão de pessoas · **ID:** `rh-reajuste` · **Rota:** `/pessoas/reajuste` · **Acesso:** Usuário com módulo RH ou master
> **Menu:** ％ Reajuste anual

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** REAJUSTE ANUAL  
**Descrição na tela:** O piso salarial é o que o sindicato estabelece. No reajuste, quem ganha o piso passa para o novo piso, e quem ganha acima do piso recebe a porcentagem. Confira a prévia antes de aplicar.

**Objetivo.** Aplicar o reajuste anual da convenção coletiva com prévia e histórico reversível.

**Problema que resolve.** Reajuste manual pessoa a pessoa gerava erros e salários abaixo do piso.

**Usuários.**
- RH
- Master

**Requisitos funcionais.**
- **RF-01** Passo 1 "Piso salarial atual (sindicato)": Piso atual (R$), Salvar piso.
- **RF-02** Passo 2 "Novo reajuste": Vigência*, Novo piso (R$)*, Reajuste acima do piso (%)*, Observação; prévia ao vivo com métricas Recebem o piso, Acima do piso, Folha mensal antes, Folha mensal depois e tabelas de funções e pessoas (de → para); Aplicar reajuste.
- **RF-03** Passo 3 "Histórico de reajustes": Vigência, Piso (de → para), Acima do piso (%), Funções, Individuais, Folha, Observação, Ações (Detalhes, Desfazer o último).

**Regras de negócio.**
- **RN-01** Quem ganha o piso → novo piso.
- **RN-02** Salário da função e individual acima do piso → × (1 + %).
- **RN-03** Ninguém fica abaixo do novo piso (aplica max).
- **RN-04** Aplicar grava SalaryAdjustment com itens de/para e atualiza Role.salario, Employee.salario e RhSettings.piso em uma transação.
- **RN-05** Só o último reajuste pode ser desfeito.
- **RN-06** Salários são dados sensíveis (LGPD): ocultos por padrão (blur) e só exibidos ao marcar "Mostrar salários"; nunca entram em logs.

**Métricas de sucesso.**
- Zero salários abaixo do piso após o reajuste.

## 2. Schema Prisma (recorte)

Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).

```prisma
model RhSettings {
  id   Int      @id @default(1)
  piso Decimal? @db.Decimal(12, 2) // piso salarial do sindicato
}

model Role {
  id        String     @id @default(cuid())
  nome      String     @unique @db.VarChar(80)
  salario   Decimal?   @db.Decimal(12, 2) // vazio = piso
  niveis    Int        @default(0)        // quantidade de avaliações de nível
  employees Employee[]
}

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

model SalaryAdjustment {
  id          String                 @id @default(cuid())
  vigencia    DateTime               @db.Date
  pisoDe      Decimal                @db.Decimal(12, 2)
  pisoPara    Decimal                @db.Decimal(12, 2)
  pct         Decimal                @db.Decimal(6, 3)
  obs         String?                @db.VarChar(160)
  folhaAntes  Decimal                @db.Decimal(14, 2)
  folhaDepois Decimal                @db.Decimal(14, 2)
  createdAt   DateTime               @default(now())
  itens       SalaryAdjustmentItem[]
}

enum AdjustmentTarget {
  FUNCAO
  PESSOA
}

model SalaryAdjustmentItem {
  id           String           @id @default(cuid())
  adjustmentId String
  adjustment   SalaryAdjustment @relation(fields: [adjustmentId], references: [id], onDelete: Cascade)
  alvo         AdjustmentTarget
  refId        String
  nome         String
  de           Decimal          @db.Decimal(12, 2)
  para         Decimal          @db.Decimal(12, 2)
}
```

**Operações de dados.**
- `cálculo da prévia no servidor (server action sem gravação)`
- `$transaction([salaryAdjustment.create({ itens }), role.update..., employee.update..., rhSettings.update])`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/pessoas/reajuste"] --> B["Conferir piso atual"]
  B --> C["Informar vigência, novo piso e %"]
  C --> D["Prévia: quem muda e folha antes/depois"]
  D --> E{"Confirmar aplicação?"}
  E -->|"Não"| C
  E -->|"Sim"| F["Aplicar em transação"] --> G["Histórico"]
  G --> H["Desfazer último"] --> I["Confirmar"] --> J["Restaurar valores de"]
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
| `color.feedback.success-fg` | #096653 | página |
| `color.feedback.danger-fg` | #a62727 | página |
| `color.brand.tint-100` | #fff1e3 | página |

**Layout.**
- Três StepPanels.
- Prévia com MetricGrid de 4 (#rh-x-sum) e duas tabelas lado a lado (funções, pessoas).

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell do módulo Gestão de Pessoas |
| `Sonner` | Toasts |
| `Form` | Piso e reajuste |
| `MoneyInput` | Pisos |
| `Input (decimal)` | % |
| `Card` | Métricas da prévia |
| `Table` | Prévia e histórico |
| `AlertDialog` | Aplicar / desfazer |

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
| `<Percent />` | `icons/percent.svg` | Reajuste |
| `<TrendingUp />` | `icons/trending-up.svg` | Folha depois |
| `<Undo2 />` | `icons/undo-2.svg` | Desfazer |
| `<History />` | `icons/history.svg` | Histórico |

```tsx
import { LayoutDashboard, ListChecks, BriefcaseBusiness, Network, TableProperties, Flag, Cake, TreePalm, Clock, Percent, DatabaseBackup, TrendingUp, Undo2, History } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Reajuste anual |
| Subtítulo | O piso salarial é o que o sindicato estabelece. No reajuste, quem ganha o piso passa para o novo piso, e quem ganha acima do piso recebe a porcentagem. Confira a prévia antes de aplicar. |
| CTA | Salvar piso |
| CTA | Aplicar reajuste |
| CTA | Desfazer |
| Campo · Piso atual | dica "Vale para todos que não têm salário da função nem individual acima do piso." |
| Campo · Novo piso | dica "Valor definido pelo sindicato para quem ganha o piso." |
| Campo · Reajuste acima do piso (%) | dica "Para salários da função e individuais acima do piso. Ninguém fica abaixo do novo piso." |
| Campo · Observação | placeholder "Ex.: convenção coletiva 2027" |
| Toast de sucesso | Reajuste aplicado. Novo piso: {valor}. |
| Toast de sucesso | Reajuste desfeito. |
| Confirmação | Aplicar reajuste com vigência {data}? {n} funções e {m} pessoas serão alteradas. Folha: {antes} → {depois}. |

**Micro‑interações.**
- Prévia recalcula com debounce de 300ms.
- Valores que mudam aparecem com seta e cor verde.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Ninguém abaixo do novo piso.
- [ ] Transação: falha não deixa reajuste parcial.
- [ ] Desfazer restaura exatamente os valores "de".

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Prévia obrigatória e confirmação. |
| Controle e liberdade | Desfazer o último reajuste. |
| Visibilidade | Impacto na folha antes de aplicar. |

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
Gere a página "Reajuste anual" (rota /pessoas/reajuste) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
