# Fornecedores (Embalagens)

> **Módulo:** Controle de embalagens (Isopor · Caixa · Fita/Etiqueta) · **ID:** `emb-fornecedores` · **Rota:** `/embalagens/[slot]/fornecedores` · **Acesso:** Usuário com o módulo EMB_1, EMB_2 ou EMB_3 correspondente, ou master
> **Menu:** ⚑ Fornecedores

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** CADASTRO · {NOME DO CONTROLE}  
**Descrição na tela:** Contato de cada fornecedor e total comprado, somado a partir das entradas.

**Objetivo.** Cadastrar fornecedores de embalagem e ver quanto foi comprado de cada um.

**Problema que resolve.** Contatos espalhados e sem visão de volume de compra por fornecedor.

**Usuários.**
- Compras

**Requisitos funcionais.**
- **RF-01** Todas as consultas filtram por `slot` (1, 2 ou 3) vindo da rota `/embalagens/[slot]`; o acesso exige o módulo EMB_{slot}.
- **RF-02** Passo 1 "Novo fornecedor": Empresa*, Telefone, E-mail; Cadastrar / Cancelar edição.
- **RF-03** Passo 2 "Total comprado por fornecedor": Empresa, Telefone, E-mail, Compras (nº), Quantidade comprada, Total comprado, Última compra, Ações.

**Regras de negócio.**
- **RN-01** Empresa única por controle.
- **RN-02** E-mail válido quando informado; telefone com máscara (00) 00000-0000.
- **RN-03** Excluir só sem entradas.

**Métricas de sucesso.**
- Contato disponível para 100% dos fornecedores ativos.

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
- `embSupplier.findMany({ include: { entries: { select: { quantidade, custo, data } } } })`
- `create / update / delete condicionado`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/embalagens/slot/fornecedores"] --> B["Novo fornecedor"] --> C["Cadastrar"] --> D["Tabela com totais"]
  D --> E["Editar"] --> B
  D --> F["Excluir"] --> G{"Tem entradas?"}
  G -->|"Sim"| H["Bloqueado"]
  G -->|"Não"| I["Confirmar"]
  D -->|"Telefone ou e-mail"| J["tel: / mailto:"]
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
- StepPanel 1 com grade de 3 colunas; StepPanel 2 com DataTable ordenada por Total comprado desc.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell; eyebrow e título mostram o nome do controle ativo |
| `Sonner` | Toasts |
| `Form` | Novo fornecedor |
| `Input type=tel / email` | Contato |
| `DataTable` | Total comprado |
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
| `<Phone />` | `icons/phone.svg` | Telefone |
| `<Mail />` | `icons/mail.svg` | E-mail |
| `<Pencil />` | `icons/pencil.svg` | Editar |
| `<Trash2 />` | `icons/trash-2.svg` | Excluir |

```tsx
import { LayoutDashboard, CirclePlus, CircleMinus, ListChecks, Building2, DatabaseBackup, Snowflake, Package, Tag, Phone, Mail, Pencil, Trash2 } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Fornecedores |
| Subtítulo | Contato de cada fornecedor e total comprado, somado a partir das entradas. |
| CTA | Cadastrar fornecedor |
| CTA | Cancelar edição |
| Estado vazio | Nenhum fornecedor cadastrado. |
| Toast de sucesso | Fornecedor cadastrado. |
| Toast de sucesso | Fornecedor atualizado. |
| Erro / validação | Informe a empresa. |
| Erro / validação | E-mail inválido. |
| Erro / validação | Fornecedor com compras não pode ser excluído. |

**Micro‑interações.**
- Telefone e e-mail são links clicáveis.
- Máscara de telefone ao digitar.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Totais conferem com as entradas.
- [ ] Última compra = maior data de entrada.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Reconhecer em vez de lembrar | Contato e histórico juntos. |
| Prevenção de erros | Validação de e-mail e exclusão protegida. |
| Eficiência | Links tel:/mailto:. |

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
Gere a página "Fornecedores (Embalagens)" (rota /embalagens/[slot]/fornecedores) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
