# Entradas (Embalagens)

> **Módulo:** Controle de embalagens (Isopor · Caixa · Fita/Etiqueta) · **ID:** `emb-entradas` · **Rota:** `/embalagens/[slot]/entradas` · **Acesso:** Usuário com o módulo EMB_1, EMB_2 ou EMB_3 correspondente, ou master
> **Menu:** ＋ Entradas

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** REGISTRO DE COMPRAS E AJUSTES · {NOME DO CONTROLE}  
**Descrição na tela:** Lance cada compra com fornecedor, quantidade e custo. Ajustes de saldo entram aqui sem fornecedor.

**Objetivo.** Registrar compras e ajustes de saldo das embalagens.

**Problema que resolve.** Sem registro de custo e fornecedor não havia custo médio nem histórico de compras.

**Usuários.**
- Compras
- Encarregado de expedição

**Requisitos funcionais.**
- **RF-01** Todas as consultas filtram por `slot` (1, 2 ou 3) vindo da rota `/embalagens/[slot]`; o acesso exige o módulo EMB_{slot}.
- **RF-02** Passo 1 "Nova entrada": Data da entrada*, Responsável, Produto* (select), Fornecedor (select; vazio = ajuste), Quantidade*, Custo unitário (R$), Registrar entrada.
- **RF-03** Passo 2 "Entradas registradas": filtros Pesquisar (produto, fornecedor ou responsável), De, Até, Limpar; tabela Data, Produto, Fornecedor, Quantidade, Custo unit., Total, Responsável, Ações (Excluir).
- **RF-04** Mostrar o total do período filtrado no rodapé da tabela.

**Regras de negócio.**
- **RN-01** Sem fornecedor = ajuste de saldo; quantidade negativa retira do saldo.
- **RN-02** Com fornecedor, quantidade deve ser > 0.
- **RN-03** Custo ≥ 0; Total = quantidade × custo.
- **RN-04** Registrar usuário logado (userName).
- **RN-05** Excluir pede confirmação e não pode deixar saldo negativo sem aviso.

**Métricas de sucesso.**
- 100% das compras com custo informado.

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
```

**Operações de dados.**
- `embEntry.create({ data: { slot, data, productId, supplierId, quantidade, custo, userName } })`
- `embEntry.findMany({ where: { slot, data: { gte, lte } }, include: { product, supplier }, orderBy: { data: "desc" } })`
- `embEntry.delete`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/embalagens/slot/entradas"] --> B["Nova entrada"]
  B --> C{"Fornecedor informado?"}
  C -->|"Sim"| D["Compra: quantidade maior que 0"]
  C -->|"Não"| E["Ajuste: quantidade positiva ou negativa"]
  D --> F["Registrar"]
  E --> F
  F --> G{"Válido?"}
  G -->|"Não"| H["Erros"]
  G -->|"Sim"| I["Salvar e limpar formulário mantendo data"]
  I --> J["Tabela de entradas atualizada"]
  J --> K["Excluir"] --> L["Confirmar"] --> J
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
| `layout.input-min-height` | 43px | página |
| `color.brand.tint-100` | #fff1e3 | página |
| `typography.hint` | size: 11px, weight: 400, color: text-muted | página |
| `typography.table` | size: 12px | página |

**Layout.**
- StepPanel 1 com grade de 3 colunas; dica abaixo de Fornecedor.
- StepPanel 2 com FilterBar (2fr 1fr 1fr auto) e DataTable.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell; eyebrow e título mostram o nome do controle ativo |
| `Sonner` | Toasts |
| `Form` | Nova entrada |
| `Select` | Produto, Fornecedor |
| `Input type=number` | Quantidade |
| `MoneyInput` | Custo unitário |
| `DateField` | Data e filtros |
| `DataTable` | Entradas registradas |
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
| `<ShoppingCart />` | `icons/shopping-cart.svg` | Compra |
| `<Scale />` | `icons/scale.svg` | Ajuste de saldo |
| `<Trash2 />` | `icons/trash-2.svg` | Excluir |
| `<Search />` | `icons/search.svg` | Pesquisar |

```tsx
import { LayoutDashboard, CirclePlus, CircleMinus, ListChecks, Building2, DatabaseBackup, Snowflake, Package, Tag, ShoppingCart, Scale, Trash2, Search } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Entradas |
| Subtítulo | Lance cada compra com fornecedor, quantidade e custo. Ajustes de saldo entram aqui sem fornecedor. |
| CTA | Registrar entrada |
| CTA | Limpar |
| Campo · Fornecedor (dica) | Sem fornecedor = ajuste de saldo. Para retirar do saldo, use quantidade negativa. |
| Campo · Custo unitário | placeholder "0,00" |
| Campo · Pesquisar | placeholder "Produto, fornecedor ou responsável" |
| Estado vazio | Nenhuma entrada no período. |
| Toast de sucesso | Entrada registrada. |
| Toast de sucesso | Ajuste de saldo registrado. |
| Erro / validação | Escolha o produto. |
| Erro / validação | Informe a quantidade. |
| Erro / validação | Compra precisa de quantidade maior que zero. |
| Confirmação | Excluir a entrada de {qtd} {unidade} de {produto} em {data}? |

**Micro‑interações.**
- Sem fornecedor, aparece chip "Ajuste de saldo" ao lado do botão.
- Total calculado ao vivo abaixo do custo.
- Após registrar, foco volta ao Produto.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Ajuste negativo aceito só sem fornecedor.
- [ ] Total do rodapé = soma das linhas filtradas.
- [ ] Produto pré-selecionado via ?produto=.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Regra clara entre compra e ajuste. |
| Eficiência | Formulário mantém a data e foca no produto. |
| Visibilidade | Total ao vivo. |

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
Gere a página "Entradas (Embalagens)" (rota /embalagens/[slot]/entradas) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
