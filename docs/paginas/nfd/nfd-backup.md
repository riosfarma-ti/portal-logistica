# Backup e dados (NFD)

> **Módulo:** Devolução a fornecedores (NFD) · **ID:** `nfd-backup` · **Rota:** `/nfd/backup` · **Acesso:** Usuário com módulo NFD ou master
> **Menu:** ⇄ Backup e Dados

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** SEGURANÇA DOS REGISTROS  
**Descrição na tela:** Preserve seu trabalho e leve os registros para outro dispositivo.

**Objetivo.** Exportar e restaurar a base do módulo NFD e gerar relatório para Excel.

**Problema que resolve.** No protótipo os dados ficam no navegador; mesmo no servidor, a equipe precisa de cópias e relatórios em Excel.

**Usuários.**
- Analista de devoluções
- Master (restauração)

**Requisitos funcionais.**
- **RF-01** Notice explicando onde os dados ficam e a importância de cópias frequentes.
- **RF-02** Card "Exportar backup": baixa JSON completo (registros, históricos, motivos, status) com `app: "RIOSFARMA-NFD"`, `version`, `exportedAt`.
- **RF-03** Card "Restaurar backup": selecionar JSON, mostrar prévia (quantidade de registros, data da exportação) e confirmar substituição.
- **RF-04** Card "Relatório para Excel": CSV (separador ";", UTF-8 com BOM) com uma linha por ocorrência.

**Regras de negócio.**
- **RN-01** Restaurar substitui toda a base do módulo, em transação; só master.
- **RN-02** Arquivo de outro módulo (app diferente) é rejeitado.
- **RN-03** Nome do arquivo: riosfarma-nfd-AAAA-MM-DD.json / .csv.

**Métricas de sucesso.**
- Backup semanal realizado.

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

model NfdOccurrence {
  id          String       @id @default(cuid())
  nfo         String       @db.VarChar(120) // várias NFO separadas por "/"
  fornecedor  String       @db.VarChar(120) // campo "lab" no protótipo
  reasonId    String
  reason      NfdReason    @relation(fields: [reasonId], references: [id])
  statusId    String
  status      NfdStatus    @relation(fields: [statusId], references: [id])
  openedAt    DateTime     @db.Date
  cte         String?      @db.VarChar(60)
  carrier     String?      @db.VarChar(120)
  nfd         String?      @db.VarChar(60)
  nfdIssuedAt DateTime?    @db.Date
  collectedAt DateTime?    @db.Date
  nfdValue    Decimal?     @db.Decimal(14, 2)
  returnValue Decimal?     @db.Decimal(14, 2)
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt
  history     NfdHistory[]

  @@index([statusId])
  @@index([reasonId])
  @@index([openedAt])
  @@index([fornecedor])
}

model NfdHistory {
  id           String        @id @default(cuid())
  occurrenceId String
  occurrence   NfdOccurrence @relation(fields: [occurrenceId], references: [id], onDelete: Cascade)
  at           DateTime      @default(now())
  type         String        @db.VarChar(40) // Criação | Status | Edição | Importação
  message      String
  userName     String?

  @@index([occurrenceId, at])
}
```

**Operações de dados.**
- `GET /api/nfd/export → JSON stream`
- `POST /api/nfd/import (transação: deleteMany + createMany)`
- `GET /api/nfd/report.csv`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/nfd/backup"] --> B["Baixar backup JSON"] --> C["Download riosfarma-nfd-data.json"]
  A --> D["Selecionar arquivo JSON"] --> E{"app = RIOSFARMA-NFD e JSON válido?"}
  E -->|"Não"| F["Erro: arquivo não é um backup deste módulo"]
  E -->|"Sim"| G["Prévia: N registros, exportado em data"]
  G --> H{"Confirmar substituição?"}
  H -->|"Não"| A
  H -->|"Sim"| I["Restaurar em transação"] --> J["Toast e voltar ao Dashboard"]
  A --> K["Baixar relatório CSV"] --> L["Download .csv para Excel"]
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
| `radius.lg` | 10px | página |

**Layout.**
- Notice no topo.
- Grade de 3 cards (feature-icon + h2 + texto + ação), 1 coluna em mobile.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell com o menu do módulo NFD |
| `Sonner` | Toasts de sucesso e erro |
| `Alert` | Notice sobre armazenamento |
| `Card` | Três cards de ação |
| `Input type=file` | ImportDropzone (accept=.json) |
| `AlertDialog` | Confirmar restauração |
| `Button` | Baixar backup JSON, Baixar relatório CSV |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<LayoutDashboard />` | `icons/layout-dashboard.svg` | Menu · Dashboard |
| `<Plus />` | `icons/plus.svg` | Menu · Nova Ocorrência |
| `<ListChecks />` | `icons/list-checks.svg` | Menu · Acompanhamento de NFD |
| `<ChartColumn />` | `icons/chart-column.svg` | Menu · Gráficos e Indicadores |
| `<Settings2 />` | `icons/settings-2.svg` | Menu · Motivos e Status |
| `<DatabaseBackup />` | `icons/database-backup.svg` | Menu · Backup e Dados |
| `<Download />` | `icons/download.svg` | Exportar backup |
| `<Upload />` | `icons/upload.svg` | Restaurar backup |
| `<FileJson />` | `icons/file-json.svg` | Arquivo JSON |
| `<FileSpreadsheet />` | `icons/file-spreadsheet.svg` | Relatório CSV |
| `<TriangleAlert />` | `icons/triangle-alert.svg` | Aviso |

```tsx
import { LayoutDashboard, Plus, ListChecks, ChartColumn, Settings2, DatabaseBackup, Download, Upload, FileJson, FileSpreadsheet, TriangleAlert } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Backup e dados |
| Subtítulo | Preserve seu trabalho e leve os registros para outro dispositivo. |
| CTA | Baixar backup JSON |
| CTA | Selecionar arquivo JSON |
| CTA | Baixar relatório CSV |
| Campo · Notice | Os dados ficam no navegador deste dispositivo. Para transferir registros, use o backup JSON. Limpar os dados do navegador, usar modo anônimo ou mudar a pasta do sistema pode tornar os registros indisponíveis. Mantenha cópias de segurança frequentes. |
| Campo · Exportar | Uma cópia completa dos registros, históricos, motivos e status em JSON. |
| Campo · Restaurar | Importe um backup deste sistema. A restauração substitui a base atual após confirmação. |
| Campo · Excel | Todos os registros, com uma linha por ocorrência, em CSV para abrir no Excel. |
| Toast de sucesso | Backup baixado. |
| Toast de sucesso | Backup restaurado: {n} ocorrências. |
| Erro / validação | Este arquivo não é um backup do módulo de devolução a fornecedores. |
| Erro / validação | Arquivo inválido ou corrompido. |
| Confirmação | Substituir a base atual ({atual} ocorrências) pelo backup de {data} ({n} ocorrências)? Esta ação não pode ser desfeita. |

**Micro‑interações.**
- Botões mostram spinner enquanto o arquivo é gerado.
- Arrastar um arquivo sobre o card de restauração destaca a borda em laranja.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] CSV abre no Excel pt-BR com acentos corretos.
- [ ] JSON de Clientes é rejeitado.
- [ ] Restauração parcial nunca acontece (falha = rollback).
- [ ] Operador não vê o card de restauração.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Prévia e confirmação antes de substituir. |
| Reconhecer, diagnosticar e recuperar | Mensagem específica para arquivo de outro módulo. |
| Ajuda e documentação | Notice explica riscos e boas práticas. |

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
Gere a página "Backup e dados (NFD)" (rota /nfd/backup) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
