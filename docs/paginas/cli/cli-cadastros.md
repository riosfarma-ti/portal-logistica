# Motivos, situações e tipos

> **Módulo:** Devolução de clientes · **ID:** `cli-cadastros` · **Rota:** `/clientes/cadastros` · **Acesso:** Usuário com módulo CLI ou master
> **Menu:** ⚙ Motivos e Status

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** CADASTROS  
**Descrição na tela:** Defina as listas usadas nas devoluções de clientes. Renomear atualiza as devoluções existentes; só é possível excluir itens sem uso.

**Objetivo.** Manter motivos, situações (com "Conclui a devolução") e tipos de devolução.

**Problema que resolve.** Listas divergentes entre planilhas geravam KPIs inconsistentes.

**Usuários.**
- Master
- Coordenação de atendimento

**Requisitos funcionais.**
- **RF-01** Três painéis: Motivos de devolução, Situação da devolução (com checkbox "Conclui a devolução", 1ª = inicial), Tipos de devolução.
- **RF-02** Edição inline, reordenação, exclusão sem uso, contador de uso.

**Regras de negócio.**
- **RN-01** Nomes únicos.
- **RN-02** Excluir só sem uso.
- **RN-03** Sempre uma situação não final.

**Métricas de sucesso.**
- Listas sem duplicidades.

## 2. Schema Prisma (recorte)

Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).

```prisma
model CliReason {
  id      String      @id @default(cuid())
  nome    String      @unique @db.VarChar(80)
  ordem   Int         @default(0)
  returns CliReturn[]
}

model CliStatus {
  id      String      @id @default(cuid())
  nome    String      @unique @db.VarChar(80)
  final   Boolean     @default(false) // "Conclui a devolução"
  ordem   Int         @default(0)
  returns CliReturn[]
}

model CliReturnType {
  id      String      @id @default(cuid())
  nome    String      @unique @db.VarChar(80)
  ordem   Int         @default(0)
  returns CliReturn[]
}
```

**Operações de dados.**
- `findMany com _count.returns`
- `create / update / delete condicionado`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/clientes/cadastros"] --> B["Motivos"]
  A --> C["Situações"]
  A --> D["Tipos"]
  B --> E["Adicionar / renomear / excluir sem uso"]
  C --> F["Marcar Conclui a devolução"] --> G{"Restaria situação não final?"}
  G -->|"Não"| H["Bloquear"]
  G -->|"Sim"| I["Salvar"]
  D --> E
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
| `color.feedback.success-bg` | #e4f4ef | página |
| `radius.lg` | 10px | página |

**Layout.**
- Três Panels em grade de 3 colunas (1 coluna < 1100px).

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell com o menu do módulo Clientes |
| `Sonner` | Toasts |
| `Card` | Painéis |
| `Input` | Inline e novo item |
| `Checkbox` | Conclui a devolução |
| `Badge` | Uso / inicial / final |
| `AlertDialog` | Excluir |
| `dnd-kit` | Reordenar |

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
| `<GripVertical />` | `icons/grip-vertical.svg` | Arrastar |
| `<Plus />` | `icons/plus.svg` | Adicionar |
| `<Trash2 />` | `icons/trash-2.svg` | Excluir |

```tsx
import { LayoutDashboard, Plus, ListChecks, ChartPie, ArrowLeftRight, ChartColumn, Settings2, DatabaseBackup, GripVertical, Trash2 } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Motivos, situações e tipos |
| Subtítulo | Defina as listas usadas nas devoluções de clientes. Renomear atualiza as devoluções existentes; só é possível excluir itens sem uso. |
| CTA | + Adicionar |
| Campo · Novo motivo | placeholder "Ex.: PRODUTO TROCADO" |
| Campo · Nova situação | placeholder "Ex.: Aguardando fiscal" |
| Campo · Situação (dica) | A primeira situação é a inicial de novas devoluções. Marque “Conclui a devolução” nas situações finais. |
| Campo · Novo tipo | placeholder "Ex.: Troca" |
| Toast de sucesso | Item adicionado. |
| Toast de sucesso | Renomeado. {n} devoluções atualizadas. |
| Erro / validação | Já existe um item com esse nome. |
| Erro / validação | Não é possível excluir: {n} devoluções usam este item. |

**Micro‑interações.**
- Edição inline salva no blur; Esc desfaz.
- Reordenar com arrastar e com teclado (Espaço + setas).

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Exclusão bloqueada também na API.
- [ ] Reordenar muda situação padrão.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Exclusão só sem uso. |
| Consistência | Mesmo padrão do cadastro NFD. |
| Controle e liberdade | Esc desfaz. |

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
Gere a página "Motivos, situações e tipos" (rota /clientes/cadastros) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
