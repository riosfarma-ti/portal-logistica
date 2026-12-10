# Painel da equipe

> **Módulo:** Gestão de pessoas · **ID:** `rh-painel` · **Rota:** `/pessoas` · **Acesso:** Usuário com módulo RH ou master
> **Menu:** ▦ Painel

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** GESTÃO DE PESSOAS  
**Descrição na tela:** O que pede atenção agora: experiência, avaliações de nível, férias e aniversários.

**Objetivo.** Concentrar os prazos de pessoas que vencem em breve para agir antes do vencimento.

**Problema que resolve.** Fins de experiência, avaliações de nível e férias vencidas eram percebidos tarde, gerando custo trabalhista.

**Usuários.**
- Encarregada de logística
- Gestor
- RH

**Requisitos funcionais.**
- **RF-01** Métricas: Colaboradores ativos, Em experiência, Avaliações de nível (próximos 60 dias), Férias pendentes, Aniversariantes do mês, De férias hoje.
- **RF-02** Quatro listas: Período de experiência (fim do 1º período/prorrogação), Avaliações de nível (próximas e atrasadas), Férias que pedem atenção (vencidas e ≤ 60 dias), Próximos aniversários (30 dias).
- **RF-03** Cada item com nome, função, prazo e badge (ok/aviso/crítico); clique abre o colaborador.
- **RF-04** Botão "+ Novo colaborador".

**Regras de negócio.**
- **RN-01** Experiência: 1º período de 30 dias a partir da admissão; prorrogação de até 60 dias, sem passar de 90 dias no total.
- **RN-02** Avaliação de nível: a primeira vence 1 ano e 6 meses após a admissão; entre uma aprovação e a próxima, 1 ano e 6 meses; se reprovar, nova tentativa em 6 meses; cada função define quantas avaliações existem (0 = não se aplica).
- **RN-03** Férias: cada período aquisitivo (12 meses) dá 30 dias; data limite = fim do período concessivo (12 meses após o fim do aquisitivo); abono de até 10 dias; alerta quando faltam ≤ 60 dias; vencidas quando a data limite passou.
- **RN-04** Badges: crítico (vencido) danger; aviso (vence em até 60 dias) warning; ok success; info para prazo distante e aniversário.

**Métricas de sucesso.**
- Zero férias vencidas.
- Zero experiências vencidas sem decisão.

## 2. Schema Prisma (recorte)

Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).

```prisma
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

enum EvalResult {
  APROVADO
  REPROVADO
}

model LevelEvaluation {
  id         String     @id @default(cuid())
  employeeId String
  employee   Employee   @relation(fields: [employeeId], references: [id], onDelete: Cascade)
  data       DateTime   @db.Date
  resultado  EvalResult
  obs        String?    @db.VarChar(160)

  @@index([employeeId, data])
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
- `employee.findMany({ where: { ativo: true }, include: { role: true, avaliacoes: true, ferias: true } }) + cálculo de prazos no servidor`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/pessoas"] --> B["Métricas"]
  A --> C["Período de experiência"]
  A --> D["Avaliações de nível"]
  A --> E["Férias que pedem atenção"]
  A --> F["Próximos aniversários"]
  C -->|"item"| G["/pessoas/colaboradores?id=..."]
  D -->|"item"| H["Abrir painel Avaliação de nível do colaborador"]
  E -->|"item"| I["/pessoas/ferias com o colaborador"]
  F -->|"Ver todos"| J["/pessoas/aniversariantes"]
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
| `color.feedback.success-bg` | #e4f4ef | página |
| `color.feedback.warning-bg` | #fff0df | página |
| `color.feedback.danger-bg` | #fde8e8 | página |
| `color.feedback.info-bg` | #e8eef8 | página |
| `color.feedback.info-fg` | #2f4e7a | página |
| `typography.metric` | size: 32px, lineHeight: 1.2, weight: 700, color: brand.primary | página |

**Layout.**
- MetricGrid 3×2; grade 2×2 de listas (rh-lists), 1 coluna < 1100px.
- Item de lista: nome + sub (função) à esquerda, prazo e badge à direita.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell do módulo Gestão de Pessoas |
| `Sonner` | Toasts |
| `Card` | Métricas e listas |
| `Badge` | rh-ok / rh-warn / rh-bad / rh-info |
| `ScrollArea` | Listas longas |
| `Button` | Novo colaborador |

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
| `<Users />` | `icons/users.svg` | Marca do módulo |
| `<Hourglass />` | `icons/hourglass.svg` | Experiência |
| `<Star />` | `icons/star.svg` | Avaliação de nível |
| `<TreePalm />` | `icons/tree-palm.svg` | Férias |
| `<Cake />` | `icons/cake.svg` | Aniversários |
| `<UserPlus />` | `icons/user-plus.svg` | Novo colaborador |

```tsx
import { LayoutDashboard, ListChecks, BriefcaseBusiness, Network, TableProperties, Flag, Cake, TreePalm, Clock, Percent, DatabaseBackup, Users, Hourglass, Star, UserPlus } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Painel da equipe |
| Subtítulo | O que pede atenção agora: experiência, avaliações de nível, férias e aniversários. |
| CTA | + Novo colaborador |
| Campo · Prazo | "vence em 5 dias" · "venceu há 3 dias" · "hoje" |
| Estado vazio | Nada pede atenção agora. |

**Micro‑interações.**
- Itens vencidos no topo de cada lista.
- Aniversário de hoje com confete discreto no ícone (desligado com reduced-motion).

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Prazos calculados com fuso America/Fortaleza (ou do servidor configurado).
- [ ] Desligados não aparecem.
- [ ] Prorrogação altera o fim da experiência.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Visibilidade do status | Prazos e cores por urgência. |
| Prevenção de erros | Alertas antes do vencimento. |
| Reconhecer em vez de lembrar | Ninguém precisa calcular datas. |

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
Gere a página "Painel da equipe" (rota /pessoas) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
