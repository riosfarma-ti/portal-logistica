# Organograma da logística

> **Módulo:** Gestão de pessoas · **ID:** `rh-organograma` · **Rota:** `/pessoas/organograma` · **Acesso:** Usuário com módulo RH ou master
> **Menu:** ⌬ Organograma

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** ORGANOGRAMA  
**Descrição na tela:** Quem responde a quem. Os setores aparecem abaixo do líder ou de quem os coordena, com os postos em aberto.

**Objetivo.** Visualizar a hierarquia: liderança, setores, postos e vagas.

**Problema que resolve.** Novos colaboradores e gestores não sabiam a quem cada setor responde.

**Usuários.**
- Gestores
- Toda a equipe (consulta)

**Requisitos funcionais.**
- **RF-01** Árvore: card do topo (quem não responde a ninguém), líderes abaixo e setores (caixas) sob quem coordena.
- **RF-02** Card de pessoa: nome, função, em (setor).
- **RF-03** Caixa de setor: nome, ocupados/previstos; lista de membros por ocupação e vagas em vermelho.
- **RF-04** Botões "Mostrar nomes" (alternar compacto/expandido) e "Editar lotações".
- **RF-05** Exportar como imagem/PDF.

**Regras de negócio.**
- **RN-01** Montado a partir de Sector.respondeA, Sector.lider e Employee.sector/ocupacao.
- **RN-02** Vaga = postos previstos − ocupados por ocupação.
- **RN-03** Só colaboradores ativos.

**Métricas de sucesso.**
- Organograma atualizado sem edição manual.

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
- `sector.findMany({ include: { postos: true, lider: true, respondeA: true, members: { where: { ativo: true } } } })`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/pessoas/organograma"] --> B["Montar árvore a partir dos setores"]
  B --> C["Modo compacto: só contagens"]
  C -->|"Mostrar nomes"| D["Modo expandido: membros e vagas"]
  D -->|"Ocultar nomes"| C
  A -->|"Editar lotações"| E["/pessoas/lotacoes"]
  B -->|"clique em pessoa"| F["Colaborador"]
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
| `color.brand.accent` | #f58220 | página |
| `color.brand.primary-hover` | #b8520a | página |
| `color.brand.tint-300` | #f6d2b0 | página |
| `color.feedback.danger-fg` | #a62727 | página |
| `color.brand.tint-50` | #fff7f0 | página |

**Layout.**
- Área com rolagem horizontal (min-width: max-content).
- Cards de pessoa com borda superior 4px (#f58220; topo #b8520a).
- Conectores de 2px #f6d2b0 entre níveis; setores com recuo e borda esquerda.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell do módulo Gestão de Pessoas |
| `Sonner` | Toasts |
| `Card` | Pessoa e setor |
| `ScrollArea` | Árvore larga |
| `Toggle` | Mostrar nomes |
| `Button` | Editar lotações, Exportar |
| `HoverCard` | Detalhes da pessoa |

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
| `<Crown />` | `icons/crown.svg` | Topo da hierarquia |
| `<UserRound />` | `icons/user-round.svg` | Pessoa |
| `<Users />` | `icons/users.svg` | Setor |
| `<UserRoundX />` | `icons/user-round-x.svg` | Vaga |
| `<Expand />` | `icons/expand.svg` | Mostrar nomes |
| `<Shrink />` | `icons/shrink.svg` | Ocultar nomes |
| `<ImageDown />` | `icons/image-down.svg` | Exportar imagem |

```tsx
import { LayoutDashboard, ListChecks, BriefcaseBusiness, Network, TableProperties, Flag, Cake, TreePalm, Clock, Percent, DatabaseBackup, Crown, UserRound, Users, UserRoundX, Expand, Shrink, ImageDown } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Organograma da logística |
| Subtítulo | Quem responde a quem. Os setores aparecem abaixo do líder ou de quem os coordena, com os postos em aberto. |
| CTA | Mostrar nomes |
| CTA | Ocultar nomes |
| CTA | Editar lotações |
| Campo · Vaga | "Vaga" em vermelho na lista do setor |
| Estado vazio | Cadastre setores em Lotações para montar o organograma. |

**Micro‑interações.**
- Alternar compacto/expandido com animação de altura.
- Zoom com Ctrl+roda e arrastar para mover.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Ciclos de "responde a" são impedidos no cadastro e não travam a renderização.
- [ ] Árvore navegável por teclado (role=tree).

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Correspondência com o mundo real | Hierarquia visual de quem responde a quem. |
| Estética minimalista | Modo compacto por padrão. |
| Reconhecer | Vagas em vermelho. |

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
Gere a página "Organograma da logística" (rota /pessoas/organograma) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
