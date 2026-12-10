# Laboratórios e Transportadoras

> **Módulo:** Agendamento de recebimento · **ID:** `ag-cadastros` · **Rota:** `/agendamento/cadastros` · **Acesso:** Usuário com módulo AG ou master
> **Menu:** ☷ Laboratórios e Transportadoras

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** CADASTRO  
**Descrição na tela:** Os nomes cadastrados aparecem nas listas do agendamento, cada um com a sua cor.

**Objetivo.** Manter laboratórios e transportadoras com uma cor de identificação.

**Problema que resolve.** Nomes digitados livremente geravam duplicidades e a agenda era difícil de ler.

**Usuários.**
- Agendador
- Master

**Requisitos funcionais.**
- **RF-01** Dois painéis lado a lado: Laboratórios e Transportadoras.
- **RF-02** Formulário: Novo nome* + Cor (select da paleta com prévia) + Adicionar.
- **RF-03** Lista com ColorTag, contagem de agendamentos, renomear, trocar cor, excluir.

**Regras de negócio.**
- **RN-01** Nome único (case-insensitive).
- **RN-02** Excluir só sem agendamentos.
- **RN-03** Paleta fixa de 14 cores (Cinza, Amarelo, Vermelho, Azul claro, Vinho, Verde claro, Rosa, Turquesa, Azul acinzentado, Azul, Lilás, Laranja, Verde, Grafite).

**Métricas de sucesso.**
- Sem nomes duplicados.

## 2. Schema Prisma (recorte)

Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).

```prisma
model AgLab {
  id        String       @id @default(cuid())
  nome      String       @unique @db.VarChar(80)
  cor       String       @db.VarChar(20) // nome da cor da paleta (ex.: "Azul claro")
  schedules AgSchedule[]
}

model AgCarrier {
  id        String       @id @default(cuid())
  nome      String       @unique @db.VarChar(80)
  cor       String       @db.VarChar(20)
  schedules AgSchedule[]
}
```

**Operações de dados.**
- `agLab.findMany({ include: { _count: { select: { schedules: true } } } })`
- `create / update / delete condicionado (idem AgCarrier)`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/agendamento/cadastros"] --> B["Laboratórios"]
  A --> C["Transportadoras"]
  B --> D["Nome + cor"] --> E{"Nome único?"}
  E -->|"Sim"| F["Adicionar"]
  E -->|"Não"| G["Erro"]
  B --> H["Trocar cor"] --> I["Agenda passa a usar a nova cor"]
  B --> J["Excluir"] --> K{"Tem agendamentos?"}
  K -->|"Sim"| L["Bloqueado"]
  K -->|"Não"| M["Confirmar"]
  C --> D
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
| `color.palette-cadastro.cinza` | bg #e8e6e3 · fg #4a4a4a | página |
| `color.palette-cadastro.amarelo` | bg #fdeeb4 · fg #7a5b00 | página |
| `color.palette-cadastro.vermelho` | bg #d63a3a · fg #ffffff | página |
| `color.palette-cadastro.azul-claro` | bg #7cc4f2 · fg #0b3f66 | página |
| `color.palette-cadastro.verde` | bg #2e7d32 · fg #ffffff | página |
| `color.palette-cadastro.lilas` | bg #e9d7f7 · fg #6a2c91 | página |
| `radius.pill` | 20px | página |

**Layout.**
- Grade de 2 colunas (cad-grid), 1 coluna < 1100px.
- Formulário em linha: 1fr 150px auto.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell do módulo Agendamento (tag "PILOTO") |
| `Sonner` | Toasts |
| `Card` | Painéis |
| `Input` | Nome |
| `Select` | Cor com amostra (ColorTag no item) |
| `Badge` | ColorTag e contagem |
| `Popover` | Trocar cor na lista |
| `AlertDialog` | Excluir |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<CalendarDays />` | `icons/calendar-days.svg` | Menu · Agenda |
| `<Plus />` | `icons/plus.svg` | Menu · Novo agendamento |
| `<ChartColumn />` | `icons/chart-column.svg` | Menu · Indicadores |
| `<ListChecks />` | `icons/list-checks.svg` | Menu · Laboratórios e Transportadoras |
| `<DatabaseBackup />` | `icons/database-backup.svg` | Menu · Backup e Dados |
| `<FlaskConical />` | `icons/flask-conical.svg` | Laboratórios |
| `<Truck />` | `icons/truck.svg` | Transportadoras |
| `<Palette />` | `icons/palette.svg` | Cor |
| `<Plus />` | `icons/plus.svg` | Adicionar |
| `<Trash2 />` | `icons/trash-2.svg` | Excluir |

```tsx
import { CalendarDays, Plus, ChartColumn, ListChecks, DatabaseBackup, FlaskConical, Truck, Palette, Trash2 } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Laboratórios e Transportadoras |
| Subtítulo | Os nomes cadastrados aparecem nas listas do agendamento, cada um com a sua cor. |
| CTA | Adicionar |
| Campo · Novo laboratório | Nome |
| Campo · Nova transportadora | Nome |
| Campo · Cor | Paleta de 14 cores |
| Toast de sucesso | "{nome}" adicionado. |
| Erro / validação | Já existe com esse nome. |
| Erro / validação | Em uso por {n} agendamentos. |

**Micro‑interações.**
- Prévia da tag muda ao escolher a cor.
- Nova linha entra com destaque.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Contraste de todas as combinações da paleta ≥ 4.5:1.
- [ ] Trocar cor reflete na agenda.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Reconhecer em vez de lembrar | Cor por parceiro. |
| Prevenção de erros | Nome único, exclusão protegida. |
| Consistência | Mesmo padrão nos dois painéis. |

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
Gere a página "Laboratórios e Transportadoras" (rota /agendamento/cadastros) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
