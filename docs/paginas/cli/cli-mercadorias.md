# Mercadorias com vendedores

> **Módulo:** Devolução de clientes · **ID:** `cli-mercadorias` · **Rota:** `/clientes/mercadorias` · **Acesso:** Usuário com módulo CLI ou master
> **Menu:** ⇆ Mercadorias c/ Vendedores

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** CONTROLE DE MERCADORIAS  
**Descrição na tela:** Acompanhe qual produto está com cada vendedor e se já foi entregue.

**Objetivo.** Controlar produtos retirados por vendedores (amostras, trocas) até a entrega.

**Problema que resolve.** Produtos saíam com vendedores sem registro de lote e quantidade, dificultando cobrança e rastreio.

**Usuários.**
- Logística
- Supervisor comercial

**Requisitos funcionais.**
- **RF-01** Métricas: Itens cadastrados, Pendentes de entrega, Entregues, Quantidade pendente.
- **RF-02** Painel "Pendências por vendedor — Itens ainda não entregues" (lista por vendedor com quantidade).
- **RF-03** Formulário "Nova mercadoria": Código do produto*, Descrição*, Lote*, Quantidade*, Vendedor com o produto*, Status (Pendente de entrega/Entregue), Data do registro*, Data da entrega (só quando Entregue), Observações.
- **RF-04** Tabela "Mercadorias" com Baixar CSV, Backup JSON, Restaurar JSON; filtros Pesquisar, Vendedor, Status, Limpar.
- **RF-05** Ações por linha: Marcar como entregue, Editar, Excluir.

**Regras de negócio.**
- **RN-01** Ao marcar Entregue sem data, usar hoje.
- **RN-02** Nome do vendedor normalizado (mesma grafia) para agrupar.
- **RN-03** Quantidade > 0, aceita decimais.

**Métricas de sucesso.**
- Pendências com mais de 15 dias = 0.

## 2. Schema Prisma (recorte)

Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).

```prisma
enum GoodStatus {
  PENDENTE // Pendente de entrega
  ENTREGUE // Entregue
}

model SellerGood {
  id           String     @id @default(cuid())
  codigo       String     @db.VarChar(40)
  descricao    String     @db.VarChar(160)
  lote         String     @db.VarChar(40)
  quantidade   Decimal    @db.Decimal(14, 3)
  vendedor     String     @db.VarChar(80)
  status       GoodStatus @default(PENDENTE)
  registeredAt DateTime   @db.Date
  deliveredAt  DateTime?  @db.Date
  obs          String?
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt

  @@index([vendedor, status])
}
```

**Operações de dados.**
- `sellerGood.groupBy({ by: ["vendedor"], where: { status: "PENDENTE" }, _sum: { quantidade: true }, _count: true })`
- `create / update / delete`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/clientes/mercadorias"] --> B["Métricas e pendências por vendedor"]
  A --> C["Nova mercadoria"] --> D{"Status Entregue?"}
  D -->|"Sim"| E["Mostrar Data da entrega"]
  D -->|"Não"| F["Ocultar Data da entrega"]
  E --> G["Registrar"]
  F --> G
  G --> H["Tabela atualizada"]
  H --> I["Marcar como entregue"] --> H
  H --> J["Editar"] --> C
  H --> K["Excluir"] --> L["Confirmar"] --> H
  B -->|"clique no vendedor"| M["Filtrar tabela pelo vendedor"]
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
| `color.feedback.warning-bg` | #fff0df | página |
| `color.feedback.warning-fg` | #98500b | página |
| `color.feedback.success-bg` | #e4f4ef | página |
| `color.feedback.success-fg` | #096653 | página |
| `typography.metric` | size: 32px, lineHeight: 1.2, weight: 700, color: brand.primary | página |

**Layout.**
- MetricGrid de 4.
- Linha: Pendências por vendedor (1/3) + Nova mercadoria (2/3).
- Panel Mercadorias com botões de exportação no panel-head e FilterBar abaixo.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell com o menu do módulo Clientes |
| `Sonner` | Toasts |
| `Card` | Métricas e painéis |
| `Form` | Nova mercadoria |
| `Combobox` | Vendedor |
| `Select` | Status |
| `Textarea` | Observações |
| `DataTable` | Mercadorias |
| `Badge` | Pendente / Entregue |
| `Input type=file` | Restaurar JSON |
| `AlertDialog` | Excluir / Restaurar |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<LayoutDashboard />` | `icons/layout-dashboard.svg` | Menu · Dashboard |
| `<Plus />` | `icons/plus.svg` | Menu · Nova Devolução |
| `<ListChecks />` | `icons/list-checks.svg` | Menu · Acompanhamento |
| `<ChartPie />` | `icons/chart-pie.svg` | Menu · KPIs |
| `<ArrowLeftRight />` | `icons/arrow-left-right.svg` | Menu · Mercadorias c/ Vendedores |
| `<ChartColumn />` | `icons/chart-column.svg` | Menu · Gráficos e Indicadores |
| `<Settings2 />` | `icons/settings-2.svg` | Menu · Motivos e Status |
| `<DatabaseBackup />` | `icons/database-backup.svg` | Menu · Backup e Dados |
| `<PackageCheck />` | `icons/package-check.svg` | Marcar como entregue |
| `<PackageOpen />` | `icons/package-open.svg` | Pendente |
| `<FileSpreadsheet />` | `icons/file-spreadsheet.svg` | Baixar CSV |
| `<FileJson />` | `icons/file-json.svg` | Backup JSON |
| `<Upload />` | `icons/upload.svg` | Restaurar JSON |
| `<Pencil />` | `icons/pencil.svg` | Editar |
| `<Trash2 />` | `icons/trash-2.svg` | Excluir |

```tsx
import { LayoutDashboard, Plus, ListChecks, ChartPie, ArrowLeftRight, ChartColumn, Settings2, DatabaseBackup, PackageCheck, PackageOpen, FileSpreadsheet, FileJson, Upload, Pencil, Trash2 } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Mercadorias com vendedores |
| Subtítulo | Acompanhe qual produto está com cada vendedor e se já foi entregue. |
| CTA | Registrar mercadoria |
| CTA | Cancelar edição |
| CTA | Baixar CSV |
| CTA | Backup JSON |
| CTA | Restaurar JSON |
| CTA | Limpar filtros |
| Campo · Pesquisar | placeholder "Código, descrição, lote ou vendedor" |
| Campo · Status | Pendente de entrega · Entregue |
| Estado vazio | Nenhuma mercadoria com vendedores. Registre a primeira no formulário ao lado. |
| Toast de sucesso | Mercadoria registrada. |
| Toast de sucesso | Marcada como entregue em {data}. |
| Erro / validação | Informe código, descrição, lote, quantidade e vendedor. |
| Erro / validação | Quantidade deve ser maior que zero. |
| Confirmação | Excluir {descricao} (lote {lote}) com {vendedor}? |

**Micro‑interações.**
- Campo Data da entrega aparece com slide-down ao escolher Entregue.
- Ao editar, título vira "Editar mercadoria" e o botão "Salvar alterações".
- Linha entregue fica com texto muted.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Pendências por vendedor somam só pendentes.
- [ ] CSV respeita filtros atuais.
- [ ] Restaurar JSON pede confirmação e substitui só as mercadorias.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Visibilidade do status | Pendências por vendedor sempre visíveis. |
| Prevenção de erros | Data de entrega só quando faz sentido. |
| Flexibilidade | Exportação e backup no próprio painel. |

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
Gere a página "Mercadorias com vendedores" (rota /clientes/mercadorias) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
