# Quadro de lotação

> **Módulo:** Gestão de pessoas · **ID:** `rh-quadro` · **Rota:** `/pessoas/quadro` · **Acesso:** Usuário com módulo RH ou master
> **Menu:** ▤ Quadro de lotação

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** QUADRO DE LOTAÇÃO  
**Descrição na tela:** Postos previstos por setor, quem ocupa cada um e as vagas em aberto.

**Objetivo.** Listar, por setor, os postos previstos, ocupantes e vagas, para planejamento de contratação.

**Problema que resolve.** Pedidos de contratação sem visão do quadro aprovado.

**Usuários.**
- Gestor
- RH

**Requisitos funcionais.**
- **RF-01** Métricas: Postos previstos, Ocupados, Vagas em aberto, Colaboradores lotados, Fora do quadro, Setores sem líder próprio.
- **RF-02** Blocos por setor (layout em colunas): título, meta (líder, responde a, ocupados/previstos), tabela nº, ocupação, colaborador (ou "VAGA").
- **RF-03** Exportar quadro (CSV).

**Regras de negócio.**
- **RN-01** Fora do quadro = ativo com lotação/ocupação que excede os postos previstos ou sem lotação.
- **RN-02** Ordem dos setores = Sector.ordem.

**Métricas de sucesso.**
- Vagas abertas há mais de 30 dias.

## 2. Schema Prisma (recorte)

Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).

```prisma
model Sector {
  id          String       @id @default(cuid())
  nome        String       @unique @db.VarChar(80)
  ordem       Int          @default(0)
  liderId     String?
  lider       Employee?    @relation("SectorLeader", fields: [liderId], references: [id])
  respondeAId String?      // colaborador a quem o setor responde
  respondeA   Employee?    @relation("SectorReportsTo", fields: [respondeAId], references: [id])
  postos      SectorPost[]
  members     Employee[]   @relation("EmployeeSector")
}

model SectorPost {
  id         String @id @default(cuid())
  sectorId   String
  sector     Sector @relation(fields: [sectorId], references: [id], onDelete: Cascade)
  ocupacao   String @db.VarChar(80)
  quantidade Int    @default(1) // postos previstos

  @@unique([sectorId, ocupacao])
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
```

**Operações de dados.**
- `sector.findMany({ orderBy: { ordem: "asc" }, include: { postos: true, members: { where: { ativo: true } }, lider: true } })`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/pessoas/quadro"] --> B["Métricas"]
  A --> C["Blocos por setor"]
  C --> D["Postos ocupados e vagas"]
  B -->|"Fora do quadro"| E["Lista de colaboradores fora do quadro"] --> F["Abrir colaborador para ajustar lotação"]
  A -->|"Exportar quadro"| G["CSV"]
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
| `color.brand.tint-100` | #fff1e3 | página |
| `color.brand.primary-strong` | #9a4507 | página |
| `color.feedback.danger-fg` | #a62727 | página |
| `typography.table` | size: 12px | página |

**Layout.**
- MetricGrid 3×2.
- Quadro em CSS columns (3 colunas de ~360px), blocos sem quebra; cabeçalho do setor #fff1e3.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell do módulo Gestão de Pessoas |
| `Sonner` | Toasts |
| `Card` | Métricas e blocos de setor |
| `Table` | Postos do setor |
| `Badge` | Vaga |
| `Button` | Exportar quadro (CSV) |
| `Sheet` | Fora do quadro |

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
| `<FileSpreadsheet />` | `icons/file-spreadsheet.svg` | Exportar |
| `<UserRoundX />` | `icons/user-round-x.svg` | Vaga |
| `<UserCheck />` | `icons/user-check.svg` | Ocupado |

```tsx
import { LayoutDashboard, ListChecks, BriefcaseBusiness, Network, TableProperties, Flag, Cake, TreePalm, Clock, Percent, DatabaseBackup, FileSpreadsheet, UserRoundX, UserCheck } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Quadro de lotação |
| Subtítulo | Postos previstos por setor, quem ocupa cada um e as vagas em aberto. |
| CTA | Exportar quadro (CSV) |
| Estado vazio | Nenhum setor cadastrado. |

**Micro‑interações.**
- Hover numa vaga mostra "Previsto: 4 · Ocupado: 3".
- Impressão otimizada (print CSS).

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Soma de ocupados + vagas = previstos.
- [ ] CSV com uma linha por posto.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Visibilidade | Vagas explícitas. |
| Consistência | Mesmos dados do organograma. |
| Estética | Blocos compactos e imprimíveis. |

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
Gere a página "Quadro de lotação" (rota /pessoas/quadro) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
