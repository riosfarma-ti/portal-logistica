# Agenda de recebimento

> **Módulo:** Agendamento de recebimento · **ID:** `ag-agenda` · **Rota:** `/agendamento` · **Acesso:** Usuário com módulo AG ou master
> **Menu:** ▦ Agenda

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** AGENDAMENTO DE RECEBIMENTO  
**Descrição na tela:** Cargas agendadas por dia, com notas fiscais, volumes e situação do recebimento.

**Objetivo.** Organizar a doca: ver as cargas do dia e dos próximos dias, identificar atrasos e atualizar o status do recebimento.

**Problema que resolve.** Cargas chegando sem aviso ou fora do horário congestionavam o recebimento.

**Usuários.**
- Conferente / recebimento
- Encarregado de logística
- Compras

**Requisitos funcionais.**
- **RF-01** Métricas: Agendados para hoje, Volumes previstos hoje, Pendentes hoje, Recebidos hoje, Atrasados, Próximos 7 dias.
- **RF-02** QuickFilters: Hoje, Amanhã, Próximos 7 dias, Atrasados, Este mês, Tudo.
- **RF-03** FilterBar: Pesquisar (NF, motorista, placa, conhecimento), De, Até, Status, Laboratório, Transportadora, Limpar.
- **RF-04** Lista agrupada por dia (Collapsible): cabeçalho "Seg, 06/01/2026 · N cargas · V volumes"; tabela Hora, Laboratório (ColorTag), Transportadora (ColorTag), NFs (uma por linha), Volumes, Peso, Motorista/Placa, Status (StatusBadge), Anexos (clip), Ações.
- **RF-05** Ações: Editar, alterar Status rápido (menu), Excluir.
- **RF-06** Botão "+ Novo agendamento".

**Regras de negócio.**
- **RN-01** Atrasado = status Aguardando Chegada e data/hora agendada < agora; linha com fundo #fff7f0.
- **RN-02** Grupo de hoje aberto por padrão; dias passados recolhidos.
- **RN-03** Ao mudar para Concluído sem data de recebimento, preencher com agora.
- **RN-04** Escolher o filtro rápido Atrasados força Status = Aguardando Chegada; trocar de atalho limpa esse status.

**Métricas de sucesso.**
- % de cargas com chegada no horário.
- Não comparecimentos por transportadora.

## 2. Schema Prisma (recorte)

Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).

```prisma
enum AgStatus {
  AGUARDANDO_CHEGADA
  EM_RECEBIMENTO
  CONCLUIDO
  REAGENDADO
  NAO_COMPARECEU
  CANCELADO
  SEM_STATUS
}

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

model AgSchedule {
  id           String         @id @default(cuid())
  solicitacao  DateTime       @db.Date
  agendamento  DateTime       // data + hora agendada
  labId        String
  lab          AgLab          @relation(fields: [labId], references: [id])
  carrierId    String
  carrier      AgCarrier      @relation(fields: [carrierId], references: [id])
  totalNF      Int
  totalVol     Decimal        @db.Decimal(12, 2)
  pesoTotalKg  Decimal?       @db.Decimal(12, 3)
  chegada      DateTime?
  recebimento  DateTime?      // preenchido automaticamente ao concluir
  motorista    String?        @db.VarChar(80)
  placa        String?        @db.VarChar(10) // maiúsculas, ex. ABC 1D23
  conhecimento String?        // CT-e, um por linha
  status       AgStatus       @default(AGUARDANDO_CHEGADA)
  userName     String?
  importado    Boolean        @default(false)
  createdAt    DateTime       @default(now())
  updatedAt    DateTime       @updatedAt
  nfs          AgInvoice[]
  anexos       AgAttachment[]

  @@index([agendamento])
  @@index([status])
}

model AgInvoice {
  id         String     @id @default(cuid())
  scheduleId String
  schedule   AgSchedule @relation(fields: [scheduleId], references: [id], onDelete: Cascade)
  nf         String     @db.VarChar(40)
  volumes    Decimal?   @db.Decimal(12, 2)
  pesoKg     Decimal?   @db.Decimal(12, 3)
}

model AgAttachment {
  id         String     @id @default(cuid())
  scheduleId String
  schedule   AgSchedule @relation(fields: [scheduleId], references: [id], onDelete: Cascade)
  fileName   String
  mimeType   String
  sizeBytes  Int
  storageKey String     // objeto no storage (S3/disco); o protótipo guarda base64
  createdAt  DateTime   @default(now())
}
```

**Operações de dados.**
- `agSchedule.findMany({ where: { agendamento: { gte, lt }, status, labId, carrierId, OR: busca }, include: { lab, carrier, nfs, _count: { select: { anexos: true } } }, orderBy: { agendamento: "asc" } })`
- `agSchedule.update({ data: { status, recebimento } })`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/agendamento"] --> B["Métricas do dia"]
  A --> C["Atalho: Hoje por padrão"]
  C --> D["Filtros adicionais"]
  D --> E["Grupos por dia"]
  E --> F["Linha do agendamento"]
  F --> G["Status rápido"] --> H{"Concluído?"}
  H -->|"Sim"| I["Preencher recebimento = agora"] --> J["Salvar"]
  H -->|"Não"| J
  F --> K["Editar"] --> L["/agendamento/id/editar"]
  F --> M["Anexo"] --> N["Abrir arquivo"]
  B -->|"Atrasados"| O["Atalho Atrasados"] --> E
  A -->|"+ Novo agendamento"| P["/agendamento/novo"]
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
| `color.status-agendamento.aguardando-chegada` | bg #fff0df · fg #98500b | página |
| `color.status-agendamento.em-recebimento` | bg #fff6c7 · fg #7a5b00 | página |
| `color.status-agendamento.concluido` | bg #3f7d0f · fg #ffffff | página |
| `color.status-agendamento.reagendado` | bg #ece1f7 · fg #6a2c91 | página |
| `color.status-agendamento.nao-compareceu` | bg #fde8e8 · fg #a62727 | página |
| `color.status-agendamento.cancelado` | bg #eeeeee · fg #666666 | página |
| `color.status-agendamento.sem-status` | bg #eeeeee · fg #666666 | página |
| `color.brand.tint-50` | #fff7f0 | página |
| `color.neutral.surface-2` | #fdf9f5 | página |
| `radius.pill` | 20px | página |

**Layout.**
- MetricGrid de 6 (3×2).
- QuickFilters em linha de pílulas (gap 6px).
- FilterBar 2fr + 5 colunas + Limpar.
- Cada dia é um card com cabeçalho #fdf9f5, seta que gira 90° ao abrir e tabela compacta.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell do módulo Agendamento (tag "PILOTO") |
| `Sonner` | Toasts |
| `Card` | Métricas |
| `ToggleGroup` | QuickFilters |
| `Collapsible` | Grupo por dia |
| `Table` | Cargas do dia |
| `Badge` | StatusBadge e ColorTag |
| `DropdownMenu` | Status rápido |
| `Tooltip` | NFs e anexos |
| `AlertDialog` | Excluir |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<CalendarDays />` | `icons/calendar-days.svg` | Menu · Agenda |
| `<Plus />` | `icons/plus.svg` | Menu · Novo agendamento |
| `<ChartColumn />` | `icons/chart-column.svg` | Menu · Indicadores |
| `<ListChecks />` | `icons/list-checks.svg` | Menu · Laboratórios e Transportadoras |
| `<DatabaseBackup />` | `icons/database-backup.svg` | Menu · Backup e Dados |
| `<CalendarClock />` | `icons/calendar-clock.svg` | Marca do módulo |
| `<Clock />` | `icons/clock.svg` | Hora agendada / atrasado |
| `<FlaskConical />` | `icons/flask-conical.svg` | Laboratório |
| `<Truck />` | `icons/truck.svg` | Transportadora |
| `<Paperclip />` | `icons/paperclip.svg` | Anexos |
| `<ChevronRight />` | `icons/chevron-right.svg` | Abrir/fechar dia |
| `<Search />` | `icons/search.svg` | Pesquisar |
| `<MoreHorizontal />` | `icons/more-horizontal.svg` | Ações |

```tsx
import { CalendarDays, Plus, ChartColumn, ListChecks, DatabaseBackup, CalendarClock, Clock, FlaskConical, Truck, Paperclip, ChevronRight, Search, MoreHorizontal } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Agenda de recebimento |
| Subtítulo | Cargas agendadas por dia, com notas fiscais, volumes e situação do recebimento. |
| CTA | + Novo agendamento |
| CTA | Hoje |
| CTA | Amanhã |
| CTA | Próximos 7 dias |
| CTA | Atrasados |
| CTA | Este mês |
| CTA | Tudo |
| CTA | Limpar |
| Campo · Pesquisar | placeholder "NF, motorista, placa, conhecimento" |
| Campo · Cabeçalho do dia | {Dia da semana}, {dd/mm/aaaa} · {n} cargas · {v} volumes |
| Estado vazio | Nenhuma carga agendada para este filtro. |
| Toast de sucesso | Status alterado para {status}. |
| Toast de sucesso | Agendamento excluído. |
| Confirmação | Excluir o agendamento de {laboratorio} em {data hora}? Os anexos também serão apagados. |

**Micro‑interações.**
- Atalho ativo em laranja preenchido.
- Seta do dia gira com transição de 150ms.
- Linhas atrasadas com fundo laranja claro e ícone de relógio.
- Métrica "Atrasados" clicável aplica o atalho.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Atrasado só para Aguardando Chegada no passado.
- [ ] Grupo de hoje abre sozinho.
- [ ] Busca por placa ignora espaço e hífen.
- [ ] Cores de lab/transportadora vêm do cadastro.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Visibilidade do status | Métricas do dia e destaque de atrasos. |
| Eficiência | Atalhos de período e status rápido. |
| Correspondência com o mundo real | Agenda organizada por dia como a doca trabalha. |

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
Gere a página "Agenda de recebimento" (rota /agendamento) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
