# Produtos (Embalagens)

> **Módulo:** Controle de embalagens (Isopor · Caixa · Fita/Etiqueta) · **ID:** `emb-produtos` · **Rota:** `/embalagens/[slot]/produtos` · **Acesso:** Usuário com o módulo EMB_1, EMB_2 ou EMB_3 correspondente, ou master
> **Menu:** ☷ Produtos

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** CADASTRO · {NOME DO CONTROLE}  
**Descrição na tela:** Os produtos cadastrados aparecem nas listas de entradas e saídas. O estoque mínimo define o alerta de estoque perigoso.

**Objetivo.** Cadastrar os produtos de embalagem do controle com unidade e estoque mínimo.

**Problema que resolve.** Sem estoque mínimo não há alerta de compra.

**Usuários.**
- Encarregado
- Compras

**Requisitos funcionais.**
- **RF-01** Todas as consultas filtram por `slot` (1, 2 ou 3) vindo da rota `/embalagens/[slot]`; o acesso exige o módulo EMB_{slot}.
- **RF-02** Passo 1 "Novo produto": Produto*, Código, Unidade (datalist UN, CX, RL, PC, KG; padrão UN), Estoque mínimo (padrão 0); Cadastrar produto / Cancelar edição.
- **RF-03** Passo 2 "Produtos cadastrados": Produto, Código, Unidade, Estoque mínimo, Saldo atual, Situação, Ações (Editar, Excluir).

**Regras de negócio.**
- **RN-01** Nome único dentro do controle.
- **RN-02** Excluir só sem movimentações; caso contrário sugerir manter.
- **RN-03** Estoque mínimo ≥ 0.

**Métricas de sucesso.**
- Todos os produtos com mínimo definido.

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
```

**Operações de dados.**
- `embProduct.create / update / delete (se sem entries e exitItems)`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/embalagens/slot/produtos"] --> B["Novo produto"] --> C{"Nome único no controle?"}
  C -->|"Não"| D["Erro"]
  C -->|"Sim"| E["Cadastrar"] --> F["Lista"]
  F --> G["Editar"] --> B
  F --> H["Excluir"] --> I{"Tem movimentações?"}
  I -->|"Sim"| J["Bloqueado"]
  I -->|"Não"| K["Confirmar e excluir"]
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
| `color.feedback.warning-bg` | #fff0df | página |

**Layout.**
- StepPanel 1 com grade de 4 colunas; StepPanel 2 com DataTable.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell; eyebrow e título mostram o nome do controle ativo |
| `Sonner` | Toasts |
| `Form` | Novo produto |
| `Input + datalist` | Unidade |
| `Input type=number` | Estoque mínimo |
| `DataTable` | Produtos |
| `Badge` | Situação |
| `AlertDialog` | Excluir |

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
| `<PackagePlus />` | `icons/package-plus.svg` | Cadastrar produto |
| `<Pencil />` | `icons/pencil.svg` | Editar |
| `<Trash2 />` | `icons/trash-2.svg` | Excluir |

```tsx
import { LayoutDashboard, CirclePlus, CircleMinus, ListChecks, Building2, DatabaseBackup, Snowflake, Package, Tag, PackagePlus, Pencil, Trash2 } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Produtos |
| Subtítulo | Os produtos cadastrados aparecem nas listas de entradas e saídas. O estoque mínimo define o alerta de estoque perigoso. |
| CTA | Cadastrar produto |
| CTA | Cancelar edição |
| Campo · Unidade | placeholder "UN" |
| Estado vazio | Nenhum produto. Cadastre o primeiro acima. |
| Toast de sucesso | Produto cadastrado. |
| Toast de sucesso | Produto atualizado. |
| Erro / validação | Já existe um produto com esse nome neste controle. |
| Erro / validação | Este produto tem movimentações e não pode ser excluído. |

**Micro‑interações.**
- Em edição, o botão vira "Salvar alterações" e o painel ganha borda laranja.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Mesmo nome permitido em controles diferentes.
- [ ] Exclusão com movimentação bloqueada na API.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Exclusão protegida. |
| Consistência | Padrão de formulário + lista. |
| Visibilidade | Saldo e situação na lista de cadastro. |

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
Gere a página "Produtos (Embalagens)" (rota /embalagens/[slot]/produtos) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
