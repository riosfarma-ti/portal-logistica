# Funções

> **Módulo:** Gestão de pessoas · **ID:** `rh-funcoes` · **Rota:** `/pessoas/funcoes` · **Acesso:** Usuário com módulo RH ou master
> **Menu:** ◇ Funções

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** CADASTRO  
**Descrição na tela:** As funções cadastradas aqui aparecem na lista do cadastro de colaboradores.

**Objetivo.** Manter funções com salário (quando acima do piso) e quantidade de avaliações de nível.

**Problema que resolve.** Salário e plano de níveis por função ficavam em planilhas separadas.

**Usuários.**
- RH
- Gestor

**Requisitos funcionais.**
- **RF-01** Passo 1 "Nova função": Nome*, Salário da função (vazio = piso), Cadastrar função.
- **RF-02** Passo 2 "Funções cadastradas": Função, Salário da função, Avaliações de nível (editável 0–5), Colaboradores ativos, Desligados, Ações (Editar, Excluir).

**Regras de negócio.**
- **RN-01** Renomear atualiza todos os colaboradores (FK).
- **RN-02** Excluir só sem colaboradores.
- **RN-03** Salários são dados sensíveis (LGPD): ocultos por padrão (blur) e só exibidos ao marcar "Mostrar salários"; nunca entram em logs.
- **RN-04** Salário da função vazio = usa o piso de RhSettings.

**Métricas de sucesso.**
- Todas as funções com nº de avaliações definido.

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
```

**Operações de dados.**
- `role.findMany({ include: { _count: { select: { employees: { where: { ativo: true } } } } } })`
- `role.create/update/delete`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/pessoas/funcoes"] --> B["Nova função"] --> C{"Nome único?"}
  C -->|"Sim"| D["Cadastrar"]
  C -->|"Não"| E["Erro"]
  D --> F["Lista"]
  F --> G["Alterar nº de avaliações"] --> H["Recalcula avaliações dos colaboradores"]
  F --> I["Editar nome ou salário"]
  F --> J["Excluir"] --> K{"Tem colaboradores?"}
  K -->|"Sim"| L["Bloqueado"]
  K -->|"Não"| M["Confirmar"]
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
| `typography.table` | size: 12px | página |

**Layout.**
- StepPanel 1 em linha (nome, salário, botão); StepPanel 2 com DataTable.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell do módulo Gestão de Pessoas |
| `Sonner` | Toasts |
| `Form` | Nova função |
| `MoneyInput` | Salário da função |
| `Select` | Avaliações de nível (0–5) inline |
| `DataTable` | Funções |
| `AlertDialog` | Excluir |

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
| `<Plus />` | `icons/plus.svg` | Cadastrar função |
| `<Star />` | `icons/star.svg` | Avaliações |
| `<Pencil />` | `icons/pencil.svg` | Editar |
| `<Trash2 />` | `icons/trash-2.svg` | Excluir |

```tsx
import { LayoutDashboard, ListChecks, BriefcaseBusiness, Network, TableProperties, Flag, Cake, TreePalm, Clock, Percent, DatabaseBackup, Plus, Star, Pencil, Trash2 } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Funções |
| Subtítulo | As funções cadastradas aqui aparecem na lista do cadastro de colaboradores. Renomear uma função atualiza todos que estão nela. Defina quantas avaliações de nível cada função tem. Salário da função só para quem paga acima do piso do sindicato; vazio = piso. |
| CTA | Cadastrar função |
| Campo · Salário da função | placeholder "Vazio = piso" |
| Toast de sucesso | Função cadastrada. |
| Toast de sucesso | Função renomeada: {n} colaboradores atualizados. |
| Erro / validação | Já existe uma função com esse nome. |
| Erro / validação | Há {n} colaboradores nesta função. |

**Micro‑interações.**
- Alterar o nº de avaliações salva na hora com toast.
- Salário segue a regra de ocultação do módulo.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Renomear não quebra vínculos.
- [ ] Exclusão bloqueada com uso.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Consistência | Mesmo padrão de cadastro. |
| Prevenção de erros | Exclusão protegida. |
| Eficiência | Edição inline de níveis. |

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
Gere a página "Funções" (rota /pessoas/funcoes) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
