# Motivos e status (NFD)

> **Módulo:** Devolução a fornecedores (NFD) · **ID:** `nfd-cadastros` · **Rota:** `/nfd/cadastros` · **Acesso:** Usuário com módulo NFD ou master
> **Menu:** ⚙ Motivos e Status

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** CADASTROS  
**Descrição na tela:** Defina os motivos de devolução e os status da NFD usados nos formulários, filtros e gráficos.

**Objetivo.** Manter as listas de motivos e status do módulo, incluindo quais status concluem a NFD.

**Problema que resolve.** Listas fixas no código não acompanham a operação (novos motivos, novos destinos como descarte ou doação).

**Usuários.**
- Analista sênior
- Master

**Requisitos funcionais.**
- **RF-01** Painel "Motivos de devolução": lista editável inline (renomear), excluir, reordenar; campo "Novo motivo" + "+ Adicionar".
- **RF-02** Painel "Status da NFD": lista editável com checkbox "Conclui a NFD", reordenar (o 1º é o inicial), excluir; campo "Novo status" + checkbox + "+ Adicionar".
- **RF-03** Cada item mostra quantas ocorrências o usam.

**Regras de negócio.**
- **RN-01** Renomear atualiza as ocorrências existentes (FK, sem reescrita de texto).
- **RN-02** Só é possível excluir motivos/status sem ocorrências.
- **RN-03** Nomes únicos (case-insensitive).
- **RN-04** Deve existir ao menos um status não final.
- **RN-05** Status final deixa de contar como "em andamento" nos indicadores.

**Métricas de sucesso.**
- Nenhum motivo "Outros" genérico com mais de 10% das ocorrências.

## 2. Schema Prisma (recorte)

Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).

```prisma
model NfdReason {
  id          String          @id @default(cuid())
  nome        String          @unique @db.VarChar(60)
  ordem       Int             @default(0)
  occurrences NfdOccurrence[]
}

model NfdStatus {
  id          String          @id @default(cuid())
  nome        String          @unique @db.VarChar(60)
  final       Boolean         @default(false) // "Conclui a NFD"
  ordem       Int             @default(0)     // ordem 0 = status inicial
  occurrences NfdOccurrence[]
}
```

**Operações de dados.**
- `prisma.nfdReason.findMany({ include: { _count: { select: { occurrences: true } } }, orderBy: { ordem: "asc" } })`
- `create / update (nome, ordem, final) / delete quando _count = 0`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/nfd/cadastros"] --> B["Motivos"]
  A --> C["Status"]
  B --> D["Adicionar"] --> E{"Nome único?"}
  E -->|"Não"| F["Erro"]
  E -->|"Sim"| G["Criar"]
  B --> H["Renomear inline"] --> I["Salvar ao sair do campo"]
  B --> J["Excluir"] --> K{"Tem ocorrências?"}
  K -->|"Sim"| L["Bloqueado: mostra quantidade"]
  K -->|"Não"| M["Confirmar e excluir"]
  C --> N["Marcar Conclui a NFD"] --> O{"Restaria algum status não final?"}
  O -->|"Não"| P["Bloquear"]
  O -->|"Sim"| Q["Salvar"]
  C --> R["Arrastar para reordenar: 1º = inicial"]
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
| `color.feedback.success-bg` | #e4f4ef | página |
| `color.feedback.success-fg` | #096653 | página |
| `color.neutral.surface-2` | #fdf9f5 | página |
| `radius.lg` | 10px | página |

**Layout.**
- Dois Panels lado a lado (1 coluna abaixo de 1100px).
- Cada linha: alça de arrastar · input inline · contador · checkbox (status) · excluir.
- Formulário de inclusão no rodapé do painel.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell com o menu do módulo NFD |
| `Sonner` | Toasts de sucesso e erro |
| `Card` | Painéis |
| `Input` | Edição inline e novo item |
| `Checkbox` | Conclui a NFD |
| `Badge` | Contador de uso e marca "inicial"/"final" |
| `Button` | + Adicionar, excluir |
| `AlertDialog` | Confirmar exclusão |
| `dnd-kit (sortable)` | Reordenar |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<LayoutDashboard />` | `icons/layout-dashboard.svg` | Menu · Dashboard |
| `<Plus />` | `icons/plus.svg` | Menu · Nova Ocorrência |
| `<ListChecks />` | `icons/list-checks.svg` | Menu · Acompanhamento de NFD |
| `<ChartColumn />` | `icons/chart-column.svg` | Menu · Gráficos e Indicadores |
| `<Settings2 />` | `icons/settings-2.svg` | Menu · Motivos e Status |
| `<DatabaseBackup />` | `icons/database-backup.svg` | Menu · Backup e Dados |
| `<GripVertical />` | `icons/grip-vertical.svg` | Arrastar |
| `<Plus />` | `icons/plus.svg` | Adicionar |
| `<Trash2 />` | `icons/trash-2.svg` | Excluir |
| `<Flag />` | `icons/flag.svg` | Status inicial |
| `<CircleCheck />` | `icons/circle-check.svg` | Status final |

```tsx
import { LayoutDashboard, Plus, ListChecks, ChartColumn, Settings2, DatabaseBackup, GripVertical, Trash2, Flag, CircleCheck } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Motivos e status |
| Subtítulo | Defina os motivos de devolução e os status da NFD usados nos formulários, filtros e gráficos. |
| CTA | + Adicionar |
| Campo · Motivos (dica) | Edite o nome direto na lista. Renomear atualiza as ocorrências existentes; só é possível excluir motivos sem ocorrências. |
| Campo · Status (dica) | O primeiro status é o inicial de novas ocorrências. Marque “Conclui a NFD” nos status finais: eles deixam de contar como “em andamento” nos indicadores. |
| Campo · Novo motivo | placeholder "Ex.: Produto avariado" |
| Campo · Novo status | placeholder "Ex.: NFD emitida" |
| Toast de sucesso | Motivo "{nome}" adicionado. |
| Toast de sucesso | Status renomeado. {n} ocorrências atualizadas. |
| Erro / validação | Já existe um item com esse nome. |
| Erro / validação | Não é possível excluir: {n} ocorrências usam este item. |
| Erro / validação | Mantenha pelo menos um status que não conclua a NFD. |

**Micro‑interações.**
- Renomear salva no blur ou Enter; Esc desfaz.
- Ao arrastar, a linha ganha sombra e um marcador mostra a posição.
- Botão excluir desabilitado com tooltip quando há uso.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Renomear reflete imediatamente na lista de ocorrências.
- [ ] Excluir bloqueado com uso > 0 também na API.
- [ ] Reordenar altera o status padrão de nova ocorrência.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Exclusão só sem uso; sempre um status não final. |
| Visibilidade do status | Contador de uso por item. |
| Controle e liberdade | Esc desfaz a edição inline. |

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
Gere a página "Motivos e status (NFD)" (rota /nfd/cadastros) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
