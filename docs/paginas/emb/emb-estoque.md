# Controle de Estoque (Embalagens)

> **Módulo:** Controle de embalagens (Isopor · Caixa · Fita/Etiqueta) · **ID:** `emb-estoque` · **Rota:** `/embalagens/[slot]` · **Acesso:** Usuário com o módulo EMB_1, EMB_2 ou EMB_3 correspondente, ou master
> **Menu:** ▦ Controle de Estoque

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** CONTROLE DE EMBALAGENS · {NOME DO CONTROLE}  
**Descrição na tela:** Saldo restante de cada produto e situação em relação ao estoque mínimo.

**Objetivo.** Mostrar o saldo de cada embalagem (entradas − saídas), alertar estoque perigoso e zerado e o valor em estoque.

**Problema que resolve.** Falta de isopor, caixa ou fita para no meio da separação; compras eram feitas tarde.

**Usuários.**
- Encarregado de expedição
- Compras

**Requisitos funcionais.**
- **RF-01** Todas as consultas filtram por `slot` (1, 2 ou 3) vindo da rota `/embalagens/[slot]`; o acesso exige o módulo EMB_{slot}.
- **RF-02** Métricas: Produtos cadastrados, Sem estoque, Estoque perigoso, Valor em estoque.
- **RF-03** Tabela "Saldo por produto — Saldo = entradas − saídas": Produto, Código, Unid., Entradas, Saídas, Saldo, Mínimo, Nível (barra), Situação (badge), Custo médio.
- **RF-04** Filtros: Pesquisar (produto ou código), Situação (Todas/Sem estoque/Estoque perigoso/Normal), Limpar.
- **RF-05** Botão "+ Nova entrada" leva a Entradas com o produto pré-selecionado quando vem de uma linha.

**Regras de negócio.**
- **RN-01** Saldo = Σ entradas.quantidade − Σ saidaItens.quantidade.
- **RN-02** Situação: Sem estoque se saldo ≤ 0; Estoque perigoso se saldo ≤ mínimo; senão Normal.
- **RN-03** Custo médio = Σ(qtd × custo) / Σ qtd das entradas com custo.
- **RN-04** Valor em estoque = Σ max(saldo, 0) × custo médio.
- **RN-05** Nível = saldo / (mínimo × 2), limitado a 100%.

**Métricas de sucesso.**
- Zero rupturas de embalagem no mês.
- Itens em estoque perigoso tratados em até 2 dias.

## 2. Schema Prisma (recorte)

Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).

```prisma
model EmbControl {
  slot      Int           @id // 1 | 2 | 3  → Modulo.EMB_1..3
  nome      String        @db.VarChar(40) // renomeável pelo master
  products  EmbProduct[]
  suppliers EmbSupplier[]
  entries   EmbEntry[]
  exits     EmbExit[]
}

model EmbProduct {
  id        String        @id @default(cuid())
  slot      Int
  control   EmbControl    @relation(fields: [slot], references: [slot], onDelete: Cascade)
  nome      String        @db.VarChar(80)
  codigo    String?       @db.VarChar(40)
  unidade   String        @default("UN") @db.VarChar(10)
  minimo    Decimal       @default(0) @db.Decimal(14, 3) // estoque mínimo
  createdAt DateTime      @default(now())
  updatedAt DateTime      @updatedAt
  entries   EmbEntry[]
  exitItems EmbExitItem[]

  @@unique([slot, nome])
}

model EmbSupplier {
  id        String      @id @default(cuid())
  slot      Int
  control   EmbControl  @relation(fields: [slot], references: [slot], onDelete: Cascade)
  empresa   String      @db.VarChar(120)
  telefone  String?     @db.VarChar(30)
  email     String?     @db.VarChar(120)
  createdAt DateTime    @default(now())
  updatedAt DateTime    @updatedAt
  entries   EmbEntry[]

  @@unique([slot, empresa])
}

model EmbEntry {
  id          String       @id @default(cuid())
  slot        Int
  control     EmbControl   @relation(fields: [slot], references: [slot], onDelete: Cascade)
  data        DateTime     @db.Date
  responsavel String?      @db.VarChar(80)
  productId   String
  product     EmbProduct   @relation(fields: [productId], references: [id])
  supplierId  String?
  supplier    EmbSupplier? @relation(fields: [supplierId], references: [id])
  quantidade  Decimal      @db.Decimal(14, 3)
  custo       Decimal?     @db.Decimal(14, 2) // custo unitário
  userName    String?
  createdAt   DateTime     @default(now())

  @@index([slot, data])
}

enum EmbExitTipo {
  NORMAL
  ISOPOR // baixa isopor + bateria na mesma saída
}

model EmbExit {
  id          String        @id @default(cuid())
  slot        Int
  control     EmbControl    @relation(fields: [slot], references: [slot], onDelete: Cascade)
  tipo        EmbExitTipo   @default(NORMAL)
  data        DateTime      @db.Date
  responsavel String?       @db.VarChar(80)
  regiao      String?       @db.VarChar(60)
  picking     String?       @db.VarChar(60)
  userName    String?
  createdAt   DateTime      @default(now())
  itens       EmbExitItem[]

  @@index([slot, data])
}

model EmbExitItem {
  id         String     @id @default(cuid())
  exitId     String
  exit       EmbExit    @relation(fields: [exitId], references: [id], onDelete: Cascade)
  productId  String
  product    EmbProduct @relation(fields: [productId], references: [id])
  quantidade Decimal    @db.Decimal(14, 3)
}
```

**Operações de dados.**
- `embEntry.groupBy({ by: ["productId"], where: { slot }, _sum: { quantidade: true } })`
- `embExitItem.groupBy({ by: ["productId"], where: { exit: { slot } }, _sum: { quantidade: true } })`
- `Cálculo de situação no servidor (view ou função SQL)`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["Home: card do controle"] --> B["/embalagens/slot"]
  B --> C["Métricas"]
  B --> D["Tabela de saldo"]
  C -->|"clique em Sem estoque ou Estoque perigoso"| E["Filtrar tabela pela situação"]
  D -->|"linha"| F["/embalagens/slot/entradas?produto=id"]
  B -->|"+ Nova entrada"| F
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
| `color.feedback.danger-bg` | #fde8e8 | página |
| `color.feedback.danger-fg` | #a62727 | página |
| `color.feedback.warning-bg` | #fff0df | página |
| `color.feedback.warning-fg` | #98500b | página |
| `color.feedback.success-bg` | #e4f4ef | página |
| `color.feedback.success-fg` | #096653 | página |
| `typography.metric` | size: 32px, lineHeight: 1.2, weight: 700, color: brand.primary | página |

**Layout.**
- MetricGrid de 4 (métricas clicáveis).
- Panel com FilterBar (2fr 1fr auto) e DataTable.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell; eyebrow e título mostram o nome do controle ativo |
| `Sonner` | Toasts |
| `Card` | MetricCard clicável |
| `DataTable` | Saldo por produto |
| `Progress` | Nível |
| `Badge` | Situação |
| `Input` | Pesquisar |
| `Select` | Situação |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<LayoutDashboard />` | `icons/layout-dashboard.svg` | Menu · Controle de Estoque |
| `<CirclePlus />` | `icons/circle-plus.svg` | Menu · Entradas |
| `<CircleMinus />` | `icons/circle-minus.svg` | Menu · Saídas |
| `<ListChecks />` | `icons/list-checks.svg` | Menu · Produtos |
| `<Building2 />` | `icons/building-2.svg` | Menu · Fornecedores |
| `<DatabaseBackup />` | `icons/database-backup.svg` | Menu · Backup e Dados |
| `<Snowflake />` | `icons/snowflake.svg` | Marca do controle Isopor (slot 1) |
| `<Package />` | `icons/package.svg` | Marca do controle Caixa (slot 2) |
| `<Tag />` | `icons/tag.svg` | Marca do controle Fita/Etiqueta (slot 3) |
| `<PackageX />` | `icons/package-x.svg` | Sem estoque |
| `<TriangleAlert />` | `icons/triangle-alert.svg` | Estoque perigoso |
| `<CircleCheck />` | `icons/circle-check.svg` | Normal |
| `<CircleDollarSign />` | `icons/circle-dollar-sign.svg` | Valor em estoque |
| `<Search />` | `icons/search.svg` | Pesquisar |

```tsx
import { LayoutDashboard, CirclePlus, CircleMinus, ListChecks, Building2, DatabaseBackup, Snowflake, Package, Tag, PackageX, TriangleAlert, CircleCheck, CircleDollarSign, Search } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Controle de Estoque |
| Subtítulo | Saldo restante de cada produto e situação em relação ao estoque mínimo. |
| CTA | + Nova entrada |
| CTA | Limpar |
| Campo · Panel | Saldo por produto · Saldo = entradas − saídas |
| Campo · Pesquisar | placeholder "Produto ou código" |
| Campo · Situação | Todas · Sem estoque · Estoque perigoso · Normal |
| Estado vazio | Nenhum produto cadastrado neste controle. Cadastre em Produtos. |

**Micro‑interações.**
- Barra de nível muda de cor: vermelho ≤ 0, laranja ≤ mínimo, verde acima.
- Métricas de alerta pulsam suavemente uma vez ao carregar quando > 0 (desligado com reduced-motion).

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Saldo confere com entradas − saídas.
- [ ] Ajuste negativo reduz saldo.
- [ ] Saída de isopor reduz isopor e bateria.
- [ ] Usuário sem EMB_2 não abre /embalagens/2.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Visibilidade do status | Situação e nível por produto. |
| Prevenção de erros | Alerta antes da ruptura. |
| Reconhecer em vez de lembrar | Cores e rótulos de situação. |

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
Gere a página "Controle de Estoque (Embalagens)" (rota /embalagens/[slot]) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
