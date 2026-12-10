# Lotações

> **Módulo:** Gestão de pessoas · **ID:** `rh-lotacoes` · **Rota:** `/pessoas/lotacoes` · **Acesso:** Usuário com módulo RH ou master
> **Menu:** ⚑ Lotações

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** CADASTRO  
**Descrição na tela:** Cada setor tem o líder (opcional), a quem ele responde e os postos previstos por ocupação. É isso que monta o organograma e o quadro de vagas.

**Objetivo.** Cadastrar setores, liderança, subordinação e postos previstos.

**Problema que resolve.** Estrutura organizacional não estava registrada em lugar nenhum.

**Usuários.**
- Gestor
- RH

**Requisitos funcionais.**
- **RF-01** Passo 1 "Novo setor": Nome do setor*, Responde a (colaborador), Cadastrar setor.
- **RF-02** Cards por setor: Nome, Líder (select de colaboradores), Responde a, Ordem (subir/descer), Excluir; lista de postos (Ocupação + Quantidade + remover) e "+ Adicionar posto".

**Regras de negócio.**
- **RN-01** Nome único.
- **RN-02** Responde a não pode gerar ciclo.
- **RN-03** Excluir setor só sem colaboradores lotados.
- **RN-04** Reduzir postos abaixo dos ocupados mostra aviso (gera "fora do quadro").

**Métricas de sucesso.**
- Todos os ativos lotados.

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
- `sector.create/update/delete`
- `sectorPost.upsert/delete`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/pessoas/lotacoes"] --> B["Novo setor"] --> C["Cadastrar"] --> D["Card do setor"]
  D --> E["Definir líder e responde a"] --> F{"Cria ciclo?"}
  F -->|"Sim"| G["Bloquear"]
  F -->|"Não"| H["Salvar"]
  D --> I["Adicionar posto: ocupação + quantidade"]
  I --> J{"Abaixo dos ocupados?"}
  J -->|"Sim"| K["Aviso: ficará fora do quadro"]
  J -->|"Não"| H
  D --> L["Excluir setor"] --> M{"Tem lotados?"}
  M -->|"Sim"| N["Bloqueado"]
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
| `color.neutral.surface-2` | #fdf9f5 | página |
| `color.brand.tint-100` | #fff1e3 | página |
| `layout.input-min-height` | 43px | página |

**Layout.**
- StepPanel 1 em linha.
- Cards de setor (lot-card): cabeçalho em grade 1.2fr 1fr 1fr auto; postos em grade abaixo.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell do módulo Gestão de Pessoas |
| `Sonner` | Toasts |
| `Form` | Novo setor e postos |
| `Select` | Líder, Responde a |
| `Input type=number` | Quantidade |
| `Card` | Setor |
| `Button` | Subir/descer, Adicionar posto |
| `AlertDialog` | Excluir setor |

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
| `<Plus />` | `icons/plus.svg` | Adicionar |
| `<ArrowUp />` | `icons/arrow-up.svg` | Subir |
| `<ArrowDown />` | `icons/arrow-down.svg` | Descer |
| `<Crown />` | `icons/crown.svg` | Líder |
| `<Trash2 />` | `icons/trash-2.svg` | Excluir |

```tsx
import { LayoutDashboard, ListChecks, BriefcaseBusiness, Network, TableProperties, Flag, Cake, TreePalm, Clock, Percent, DatabaseBackup, Plus, ArrowUp, ArrowDown, Crown, Trash2 } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Lotações |
| Subtítulo | Cada setor tem o líder (opcional), a quem ele responde e os postos previstos por ocupação. É isso que monta o organograma e o quadro de vagas. |
| CTA | Cadastrar setor |
| CTA | + Adicionar posto |
| Toast de sucesso | Setor "{nome}" cadastrado. Agora defina os postos previstos. |
| Erro / validação | Esse vínculo criaria um ciclo na hierarquia. |
| Erro / validação | Há {n} colaboradores lotados neste setor. |

**Micro‑interações.**
- Alterações nos cards salvam ao sair do campo, com indicador "Salvo".

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Ciclo bloqueado na API.
- [ ] Ordem reflete no quadro.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Ciclos e exclusões bloqueados. |
| Visibilidade | Indicador de salvo. |
| Correspondência | Postos por ocupação como no quadro aprovado. |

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
Gere a página "Lotações" (rota /pessoas/lotacoes) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
