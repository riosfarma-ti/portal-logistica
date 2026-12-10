# Backup e dados (Clientes)

> **Módulo:** Devolução de clientes · **ID:** `cli-backup` · **Rota:** `/clientes/backup` · **Acesso:** Usuário com módulo CLI ou master
> **Menu:** ⇄ Backup e Dados

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** SEGURANÇA DOS REGISTROS  
**Descrição na tela:** Preserve seu trabalho e leve os registros para outro dispositivo. Os dados são independentes do módulo de fornecedores.

**Objetivo.** Exportar/restaurar a base do módulo Clientes e gerar CSV para Excel.

**Problema que resolve.** Necessidade de cópia de segurança e de análise em Excel.

**Usuários.**
- Atendimento
- Master

**Requisitos funcionais.**
- **RF-01** Notice de armazenamento.
- **RF-02** Exportar backup JSON (devoluções, históricos, motivos, situações, tipos) com app "RIOSFARMA-CLIENTES".
- **RF-03** Restaurar backup com prévia e confirmação.
- **RF-04** Relatório CSV com uma linha por devolução.

**Regras de negócio.**
- **RN-01** Rejeitar backups de outro app.
- **RN-02** Restauração em transação, só master.

**Métricas de sucesso.**
- Backup semanal.

## 2. Schema Prisma (recorte)

Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).

```prisma
model Customer {
  cod         String      @id @db.VarChar(20)
  razaoSocial String      @db.VarChar(160)
  returns     CliReturn[]
}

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

model CliReturn {
  id          String         @id @default(cuid())
  openedAt    DateTime?      @db.Date // Início da ocorrência
  customerCod String
  customer    Customer       @relation(fields: [customerCod], references: [cod])
  nf          String         @db.VarChar(40)
  nfDate      DateTime?      @db.Date
  nfIn        String?        @db.VarChar(40)
  nfInDate    DateTime?      @db.Date
  credit      String?        @db.VarChar(40)
  creditValue Decimal?       @db.Decimal(14, 2)
  reasonId    String
  reason      CliReason      @relation(fields: [reasonId], references: [id])
  seller      String?        @db.VarChar(80)
  typeId      String?
  type        CliReturnType? @relation(fields: [typeId], references: [id])
  statusId    String
  status      CliStatus      @relation(fields: [statusId], references: [id])
  entryDate   DateTime?      @db.Date
  carrier     String?        @db.VarChar(120)
  obs         String?
  createdAt   DateTime       @default(now())
  updatedAt   DateTime       @updatedAt
  history     CliHistory[]

  @@index([customerCod])
  @@index([statusId])
  @@index([reasonId])
  @@index([openedAt])
}

model CliHistory {
  id       String    @id @default(cuid())
  returnId String
  ret      CliReturn @relation(fields: [returnId], references: [id], onDelete: Cascade)
  at       DateTime  @default(now())
  type     String    @db.VarChar(40)
  message  String
  userName String?

  @@index([returnId, at])
}
```

**Operações de dados.**
- `GET /api/clientes/export`
- `POST /api/clientes/import`
- `GET /api/clientes/report.csv`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/clientes/backup"] --> B["Baixar backup JSON"]
  A --> C["Selecionar JSON"] --> D{"app = RIOSFARMA-CLIENTES?"}
  D -->|"Não"| E["Erro"]
  D -->|"Sim"| F["Prévia e confirmação"] --> G["Restaurar"]
  A --> H["Baixar relatório CSV"]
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
| `color.feedback.notice-bg` | #fff8ef | página |
| `color.feedback.notice-border` | #f0c99d | página |
| `color.feedback.notice-fg` | #7d4b17 | página |
| `color.brand.tint-100` | #fff1e3 | página |

**Layout.**
- Notice + grade de 3 cards.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell com o menu do módulo Clientes |
| `Sonner` | Toasts |
| `Alert` | Notice |
| `Card` | Cards de ação |
| `Input type=file` | Restaurar |
| `AlertDialog` | Confirmar restauração |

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
| `<Download />` | `icons/download.svg` | Exportar |
| `<Upload />` | `icons/upload.svg` | Restaurar |
| `<FileSpreadsheet />` | `icons/file-spreadsheet.svg` | CSV |
| `<FileJson />` | `icons/file-json.svg` | JSON |

```tsx
import { LayoutDashboard, Plus, ListChecks, ChartPie, ArrowLeftRight, ChartColumn, Settings2, DatabaseBackup, Download, Upload, FileSpreadsheet, FileJson } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Backup e dados |
| Subtítulo | Preserve seu trabalho e leve os registros para outro dispositivo. |
| CTA | Baixar backup JSON |
| CTA | Selecionar arquivo JSON |
| CTA | Baixar relatório CSV |
| Campo · Exportar | Uma cópia completa das devoluções, históricos, motivos, situações e tipos em JSON. |
| Campo · Restaurar | Importe um backup deste módulo. A restauração substitui a base atual após confirmação. |
| Campo · Excel | Todos os registros, com uma linha por devolução, em CSV para abrir no Excel. |
| Toast de sucesso | Backup restaurado: {n} devoluções. |
| Erro / validação | Este arquivo não é um backup do módulo de devolução de clientes. |
| Confirmação | Substituir a base atual pelo backup de {data} ({n} devoluções)? Esta ação não pode ser desfeita. |

**Micro‑interações.**
- Drag-and-drop de arquivo destaca o card.
- Spinner nos downloads.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] CSV com BOM e ";".
- [ ] Backup NFD rejeitado.
- [ ] Rollback em falha.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Prévia e confirmação. |
| Reconhecer, diagnosticar e recuperar | Mensagem clara de arquivo errado. |
| Consistência | Igual ao backup NFD. |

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
Gere a página "Backup e dados (Clientes)" (rota /clientes/backup) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
