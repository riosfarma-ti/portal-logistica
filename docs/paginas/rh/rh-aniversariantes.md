# Aniversariantes do mês

> **Módulo:** Gestão de pessoas · **ID:** `rh-aniversariantes` · **Rota:** `/pessoas/aniversariantes` · **Acesso:** Usuário com módulo RH ou master
> **Menu:** ✦ Aniversariantes

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** ANIVERSARIANTES  
**Descrição na tela:** Escolha o mês. O aniversário de hoje fica em destaque.

**Objetivo.** Listar aniversariantes por mês para comemorações da equipe.

**Problema que resolve.** Datas esquecidas.

**Usuários.**
- Equipe
- Encarregada

**Requisitos funcionais.**
- **RF-01** Seletor de meses (12 pílulas) com o mês atual selecionado.
- **RF-02** Cards: dia (quadrado laranja), nome, função e idade que completa.
- **RF-03** Aniversário de hoje com destaque; dias passados com opacidade 60%.

**Regras de negócio.**
- **RN-01** Só ativos.
- **RN-02** Nascidos em 29/02 aparecem em 28/02 nos anos não bissextos.

**Métricas de sucesso.**
- —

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
```

**Operações de dados.**
- `employee.findMany({ where: { ativo: true }, select: { nome, nascimento, role: { select: { nome } } } }) filtrado por mês`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/pessoas/aniversariantes"] --> B["Mês atual selecionado"]
  B --> C["Cards ordenados por dia"]
  A --> D["Escolher outro mês"] --> C
  C --> E{"Hoje?"}
  E -->|"Sim"| F["Card em destaque"]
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
| `color.brand.tint-50` | #fff7f0 | página |
| `color.brand.tint-200` | #ffe1c6 | página |
| `color.brand.tint-100` | #fff1e3 | página |
| `radius.xl` | 14px | página |

**Layout.**
- Pílulas de meses em linha; grade auto-fill minmax(230px, 1fr).
- Card: quadrado 52px com o dia + texto.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell do módulo Gestão de Pessoas |
| `Sonner` | Toasts |
| `ToggleGroup` | Meses |
| `Card` | Aniversariante |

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
| `<Cake />` | `icons/cake.svg` | Aniversário |
| `<PartyPopper />` | `icons/party-popper.svg` | Hoje |

```tsx
import { LayoutDashboard, ListChecks, BriefcaseBusiness, Network, TableProperties, Flag, Cake, TreePalm, Clock, Percent, DatabaseBackup, PartyPopper } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Aniversariantes de {mês} |
| Subtítulo | Escolha o mês. O aniversário de hoje fica em destaque. |
| Campo · Card | {nome} · {função} · completa {idade} anos |
| Estado vazio | Nenhum aniversariante neste mês. |

**Micro‑interações.**
- Card de hoje com anel laranja (box-shadow 0 0 0 2px #ffe1c6).

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Título acompanha o mês.
- [ ] 29/02 tratado.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Visibilidade | Destaque do dia. |
| Estética | Somente o essencial. |
| Controle | Qualquer mês em um clique. |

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
Gere a página "Aniversariantes do mês" (rota /pessoas/aniversariantes) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
