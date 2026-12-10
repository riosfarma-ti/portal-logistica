# Backup e Dados (Agendamento)

> **Módulo:** Agendamento de recebimento · **ID:** `ag-backup` · **Rota:** `/agendamento/backup` · **Acesso:** Usuário com módulo AG ou master
> **Menu:** ⇄ Backup e Dados

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** BACKUP E DADOS  
**Descrição na tela:** Exporte para o Excel, traga o histórico da lista atual ou guarde uma cópia. A cópia guarda agendamentos, cadastros e anexos.

**Objetivo.** Exportar agendamentos, importar histórico da planilha antiga, salvar/restaurar cópia completa e apagar agendamentos.

**Problema que resolve.** Migração da planilha existente e cópias de segurança com anexos.

**Usuários.**
- Agendador
- Master

**Requisitos funcionais.**
- **RF-01** Card "Exportar para Excel (CSV)": exporta os agendamentos do filtro atual da Agenda.
- **RF-02** Card "Importar histórico (CSV)": escolher CSV, prévia (novos, ignorados), confirmar.
- **RF-03** Card "Cópia completa": Salvar cópia (agendamentos, cadastros, anexos) / Restaurar cópia.
- **RF-04** Card "Apagar dados": remove agendamentos e anexos; cadastros ficam (master).

**Regras de negócio.**
- **RN-01** Importação ignora linhas já existentes (mesma data/hora + laboratório + NFs).
- **RN-02** Laboratórios/transportadoras desconhecidos são criados com cor Cinza.
- **RN-03** Datas aceitas: dd/mm/aaaa hh:mm e ISO.
- **RN-04** Apagar exige confirmação digitando APAGAR.

**Métricas de sucesso.**
- Histórico migrado sem duplicidade.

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
- `GET /api/agendamento/csv?{filtros}`
- `POST /api/agendamento/import-csv (dry-run → commit)`
- `GET/POST /api/agendamento/backup (zip com JSON + anexos)`
- `agSchedule.deleteMany() + remoção de anexos do storage`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/agendamento/backup"] --> B["Exportar agendamentos do filtro atual"]
  A --> C["Escolher CSV"] --> D["Prévia: N novos, M ignorados, erros por linha"] --> E{"Confirmar importação?"}
  E -->|"Sim"| F["Importar"]
  A --> G["Salvar cópia .zip"]
  A --> H["Restaurar cópia"] --> I["Confirmar substituição"]
  A --> J{"Master?"}
  J -->|"Sim"| K["Apagar agendamentos"] --> L{"Digitou APAGAR?"}
  L -->|"Sim"| M["Apagar agendamentos e anexos"]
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
| `color.feedback.notice-bg` | #fff8ef | página |

**Layout.**
- Grade 2×2 de cards com feature-icon.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell do módulo Agendamento (tag "PILOTO") |
| `Sonner` | Toasts |
| `Card` | Cards de ação |
| `Input type=file` | CSV e cópia |
| `Table` | Prévia da importação |
| `AlertDialog` | Confirmações |
| `Progress` | Importação em andamento |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<CalendarDays />` | `icons/calendar-days.svg` | Menu · Agenda |
| `<Plus />` | `icons/plus.svg` | Menu · Novo agendamento |
| `<ChartColumn />` | `icons/chart-column.svg` | Menu · Indicadores |
| `<ListChecks />` | `icons/list-checks.svg` | Menu · Laboratórios e Transportadoras |
| `<DatabaseBackup />` | `icons/database-backup.svg` | Menu · Backup e Dados |
| `<FileSpreadsheet />` | `icons/file-spreadsheet.svg` | Exportar CSV |
| `<Upload />` | `icons/upload.svg` | Importar histórico |
| `<ArrowLeftRight />` | `icons/arrow-left-right.svg` | Cópia completa |
| `<TriangleAlert />` | `icons/triangle-alert.svg` | Apagar dados |

```tsx
import { CalendarDays, Plus, ChartColumn, ListChecks, DatabaseBackup, FileSpreadsheet, Upload, ArrowLeftRight, TriangleAlert } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Backup e Dados |
| Subtítulo | Exporte para o Excel, traga o histórico da lista atual ou guarde uma cópia. A cópia guarda agendamentos, cadastros e anexos. |
| CTA | Exportar agendamentos |
| CTA | Escolher CSV |
| CTA | Salvar cópia |
| CTA | Restaurar cópia |
| CTA | Apagar agendamentos |
| Campo · Exportar | Baixa os agendamentos do filtro atual da Agenda, uma linha por agendamento. |
| Campo · Importar | Traga o histórico da lista atual: exporte a lista para o Excel, salve como CSV e escolha o arquivo aqui. Linhas já existentes são ignoradas. |
| Campo · Cópia | Salva agendamentos, cadastros e anexos num arquivo, ou restaura uma cópia salva. |
| Campo · Apagar | Remove todos os agendamentos e anexos deste piloto. Os cadastros ficam. Salve uma cópia antes. |
| Toast de sucesso | {n} agendamentos importados, {m} ignorados. |
| Toast de sucesso | Cópia restaurada. |
| Erro / validação | Linha {x}: data de agendamento inválida. |
| Erro / validação | Arquivo não parece um CSV da agenda. |
| Confirmação | Digite APAGAR para remover {n} agendamentos e {a} anexos. |

**Micro‑interações.**
- Prévia lista erros por linha antes de importar.
- Barra de progresso na importação longa.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Reimportar o mesmo CSV não duplica.
- [ ] Cópia restaurada traz anexos abrindo.
- [ ] Apagar mantém laboratórios e transportadoras.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Dry-run antes de importar. |
| Reconhecer, diagnosticar e recuperar | Erros por linha. |
| Controle e liberdade | Cópia antes de apagar. |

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
Gere a página "Backup e Dados (Agendamento)" (rota /agendamento/backup) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
