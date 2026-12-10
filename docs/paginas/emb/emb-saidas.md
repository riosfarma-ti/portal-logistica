# Saídas (Embalagens)

> **Módulo:** Controle de embalagens (Isopor · Caixa · Fita/Etiqueta) · **ID:** `emb-saidas` · **Rota:** `/embalagens/[slot]/saidas` · **Acesso:** Usuário com o módulo EMB_1, EMB_2 ou EMB_3 correspondente, ou master
> **Menu:** − Saídas

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** REGISTRO DE SAÍDAS · {NOME DO CONTROLE}  
**Descrição na tela:** Registre o que sai do estoque. A saída de isopor baixa o isopor e a bateria de uma vez.

**Objetivo.** Registrar consumo de embalagens, incluindo a saída combinada de isopor + bateria por região e picking.

**Problema que resolve.** O consumo por região/rota não era medido e a bateria (gelo) era esquecida na baixa.

**Usuários.**
- Expedição
- Separação (picking)

**Requisitos funcionais.**
- **RF-01** Todas as consultas filtram por `slot` (1, 2 ou 3) vindo da rota `/embalagens/[slot]`; o acesso exige o módulo EMB_{slot}.
- **RF-02** Passo 1 "Nova saída": Data da saída*, Responsável, Produto*, Quantidade*, Registrar saída.
- **RF-03** Passo 2 "Nova saída de isopor" (só quando o controle tem produtos isopor/bateria): Região* (autocomplete), Data*, Picking, Isopor (select), Quantidade*, Bateria (select), Quantidade bateria, Registrar saída de isopor.
- **RF-04** Passo 3 "Saídas registradas": filtros Pesquisar (produto, picking ou responsável), De, Até, Região; tabela Data, Tipo, Produto, Quantidade, Região, Picking, Responsável, Ações.

**Regras de negócio.**
- **RN-01** Uma saída de isopor gera um EmbExit tipo ISOPOR com até 2 itens (isopor e bateria).
- **RN-02** Quantidade > 0.
- **RN-03** Se a quantidade deixar o saldo negativo, avisar e permitir confirmar.
- **RN-04** Responsável da saída de isopor = usuário logado.

**Métricas de sucesso.**
- Consumo por região disponível mensalmente.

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
- `embExit.create({ data: { slot, tipo, data, regiao, picking, itens: { create: [...] } } })`
- `embExit.findMany({ include: { itens: { include: { product: true } } } })`
- `distinct regiao para autocomplete`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/embalagens/slot/saidas"] --> B["Nova saída simples"]
  A --> C["Nova saída de isopor"]
  B --> D{"Saldo suficiente?"}
  C --> D
  D -->|"Não"| E["Aviso: saldo ficará negativo. Confirmar?"]
  D -->|"Sim"| F["Registrar"]
  E -->|"Confirmar"| F
  F --> G["Saídas registradas"]
  C --> H["Região com sugestões das já usadas"]
  G --> I["Filtrar por região, período, texto"]
  G --> J["Excluir com confirmação"]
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
| `color.feedback.warning-bg` | #fff0df | página |
| `typography.table` | size: 12px | página |
| `layout.input-min-height` | 43px | página |

**Layout.**
- StepPanels 1 e 2 lado a lado em ≥ 1100px; passo 3 em largura total.
- Passo 2 em grade de 3 colunas.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell; eyebrow e título mostram o nome do controle ativo |
| `Sonner` | Toasts |
| `Form` | Saída simples e saída de isopor |
| `Select` | Produto, Isopor, Bateria, Região (filtro) |
| `Combobox` | Região (datalist) |
| `DataTable` | Saídas registradas |
| `Badge` | Tipo (Normal/Isopor) |
| `AlertDialog` | Saldo negativo e excluir |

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
| `<Snowflake />` | `icons/snowflake.svg` | Saída de isopor |
| `<BatteryFull />` | `icons/battery-full.svg` | Bateria |
| `<MapPin />` | `icons/map-pin.svg` | Região |
| `<ScanBarcode />` | `icons/scan-barcode.svg` | Picking |
| `<Trash2 />` | `icons/trash-2.svg` | Excluir |

```tsx
import { LayoutDashboard, CirclePlus, CircleMinus, ListChecks, Building2, DatabaseBackup, Snowflake, Package, Tag, BatteryFull, MapPin, ScanBarcode, Trash2 } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Saídas |
| Subtítulo | Registre o que sai do estoque. A saída de isopor baixa o isopor e a bateria de uma vez. |
| CTA | Registrar saída |
| CTA | Registrar saída de isopor |
| CTA | Limpar |
| Campo · Pesquisar | placeholder "Produto, picking ou responsável" |
| Campo · Região (filtro) | Todas as regiões |
| Estado vazio | Nenhuma saída no período. |
| Toast de sucesso | Saída registrada. |
| Erro / validação | Informe a região. |
| Erro / validação | Escolha o isopor. |
| Erro / validação | Quantidade deve ser maior que zero. |
| Confirmação | O saldo de {produto} ficará em {saldo}. Registrar mesmo assim? |

**Micro‑interações.**
- Saldo atual aparece ao lado do select de produto ("Saldo: 120 UN").
- Ao escolher isopor, sugere a bateria e a quantidade igual.
- Região aprende novas entradas.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Saída de isopor cria um registro com 2 itens.
- [ ] Filtro de região lista apenas regiões usadas.
- [ ] Excluir saída devolve o saldo.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Aviso de saldo negativo. |
| Correspondência com o mundo real | Região e picking como na operação. |
| Eficiência | Isopor e bateria em uma única ação. |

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
Gere a página "Saídas (Embalagens)" (rota /embalagens/[slot]/saidas) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
