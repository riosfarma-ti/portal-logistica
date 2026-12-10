# Backup e Dados (Embalagens)

> **Módulo:** Controle de embalagens (Isopor · Caixa · Fita/Etiqueta) · **ID:** `emb-backup` · **Rota:** `/embalagens/[slot]/backup` · **Acesso:** Usuário com o módulo EMB_1, EMB_2 ou EMB_3 correspondente, ou master
> **Menu:** ⇄ Backup e Dados

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** BACKUP E DADOS · {NOME DO CONTROLE}  
**Descrição na tela:** Exporte para o Excel, traga o histórico das planilhas ou apague os dados deste controle.

**Objetivo.** Exportar listas em CSV, salvar/restaurar cópia completa do controle, renomear o controle e apagar dados (master).

**Problema que resolve.** Cada controle precisa de nome próprio e de cópia independente.

**Usuários.**
- Encarregado
- Master

**Requisitos funcionais.**
- **RF-01** Todas as consultas filtram por `slot` (1, 2 ou 3) vindo da rota `/embalagens/[slot]`; o acesso exige o módulo EMB_{slot}.
- **RF-02** Card "Exportar para Excel (CSV)": botões Estoque, Entradas, Saídas.
- **RF-03** Card "Histórico das planilhas": Salvar cópia (JSON com produtos, fornecedores, entradas e saídas) e Restaurar cópia.
- **RF-04** Card "Nome do módulo" (só master): input + Salvar nome; nome aparece na Home, menu e arquivos.
- **RF-05** Card "Apagar dados" (só master): Apagar todos os dados do controle.

**Regras de negócio.**
- **RN-01** Restaurar e apagar exigem confirmação digitando o nome do controle.
- **RN-02** Nome do controle: 2 a 40 caracteres.
- **RN-03** Arquivos: riosfarma-{nome-do-controle}-{lista}-AAAA-MM-DD.csv.

**Métricas de sucesso.**
- Cópia mensal salva.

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
- `GET /api/embalagens/[slot]/csv?lista=estoque|entradas|saidas`
- `GET/POST /api/embalagens/[slot]/backup`
- `embControl.update({ where: { slot }, data: { nome } })`
- `$transaction deleteMany por slot`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/embalagens/slot/backup"] --> B["Exportar CSV: Estoque, Entradas ou Saídas"]
  A --> C["Salvar cópia JSON"]
  A --> D["Restaurar cópia"] --> E["Prévia"] --> F{"Confirma digitando o nome?"}
  F -->|"Sim"| G["Substituir dados do controle"]
  A --> H{"Master?"}
  H -->|"Sim"| I["Renomear controle"] --> J["Atualiza Home, menu e arquivos"]
  H -->|"Sim"| K["Apagar todos os dados"] --> L{"Confirma digitando o nome?"}
  L -->|"Sim"| M["Apagar em transação"]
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
| `color.brand.tint-100` | #fff1e3 | página |
| `radius.lg` | 10px | página |

**Layout.**
- Grade de cards 2×2; cards de master só aparecem para master (classe master-only).
- Card Apagar dados com borda vermelha clara.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell; eyebrow e título mostram o nome do controle ativo |
| `Sonner` | Toasts |
| `Card` | Cards de ação |
| `Button` | Estoque, Entradas, Saídas, Salvar cópia, Salvar nome, Apagar |
| `Input type=file` | Restaurar cópia |
| `Input` | Nome do módulo |
| `AlertDialog` | Confirmação com digitação do nome |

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
| `<FileSpreadsheet />` | `icons/file-spreadsheet.svg` | Exportar CSV |
| `<ArrowLeftRight />` | `icons/arrow-left-right.svg` | Histórico das planilhas |
| `<Pencil />` | `icons/pencil.svg` | Nome do módulo |
| `<TriangleAlert />` | `icons/triangle-alert.svg` | Apagar dados |
| `<Download />` | `icons/download.svg` | Salvar cópia |
| `<Upload />` | `icons/upload.svg` | Restaurar cópia |

```tsx
import { LayoutDashboard, CirclePlus, CircleMinus, ListChecks, Building2, DatabaseBackup, Snowflake, Package, Tag, FileSpreadsheet, ArrowLeftRight, Pencil, TriangleAlert, Download, Upload } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Backup e Dados |
| Subtítulo | Exporte para o Excel, traga o histórico das planilhas ou apague os dados deste controle. |
| CTA | Estoque |
| CTA | Entradas |
| CTA | Saídas |
| CTA | Salvar cópia |
| CTA | Restaurar cópia |
| CTA | Salvar nome |
| CTA | Apagar todos os dados |
| Campo · Exportar | Baixe cada lista em um arquivo que abre direto no Excel. |
| Campo · Histórico | Guarde uma cópia completa deste controle (produtos, fornecedores, entradas e saídas) ou restaure uma cópia salva. |
| Campo · Nome do módulo | Nome que aparece na tela inicial, no menu e nos arquivos exportados. Só o master vê esta opção. |
| Campo · Apagar | Remove produtos, fornecedores, entradas e saídas deste módulo. Salve uma cópia antes. Só o master vê esta opção. |
| Toast de sucesso | Nome salvo: {nome}. |
| Toast de sucesso | Cópia restaurada. |
| Toast de sucesso | Dados apagados. |
| Confirmação | Para apagar todos os dados de {nome}, digite {nome} abaixo. Esta ação não pode ser desfeita. |

**Micro‑interações.**
- Botão de apagar só habilita quando o texto digitado confere.
- Renomear atualiza o eyebrow da página na hora.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Operador não vê nem chama as APIs de nome/apagar.
- [ ] Apagar slot 1 não afeta slots 2 e 3.
- [ ] CSV Estoque inclui situação.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Confirmação digitando o nome. |
| Controle e liberdade | Cópia antes de apagar. |
| Consistência | Mesmo card de backup dos demais módulos. |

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
Gere a página "Backup e Dados (Embalagens)" (rota /embalagens/[slot]/backup) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
