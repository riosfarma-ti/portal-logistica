# Backup e Dados (Pessoas)

> **Módulo:** Gestão de pessoas · **ID:** `rh-backup` · **Rota:** `/pessoas/backup` · **Acesso:** Usuário com módulo RH ou master
> **Menu:** ⇄ Backup e Dados

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** BACKUP E DADOS  
**Descrição na tela:** Exporte para o Excel, traga a planilha atual de colaboradores ou guarde uma cópia completa.

**Objetivo.** Exportar colaboradores e férias, importar planilha de colaboradores, salvar/restaurar cópia e apagar dados.

**Problema que resolve.** Migração da planilha existente e cópias de segurança de dados sensíveis.

**Usuários.**
- RH
- Master

**Requisitos funcionais.**
- **RF-01** Card "Exportar para Excel (CSV)": Colaboradores, Férias.
- **RF-02** Card "Importar colaboradores (CSV)": colunas Nome, Função, Admissão, Nascimento; opcionais Mês de férias, Salário, Última avaliação, Início aquisitivo, Dias usufruídos; prévia antes de importar.
- **RF-03** Card "Cópia completa": Salvar cópia / Restaurar cópia (colaboradores, funções, setores, férias, jornada, reajustes).
- **RF-04** Card "Apagar dados" (master).

**Regras de negócio.**
- **RN-01** Nomes já cadastrados são ignorados na importação.
- **RN-02** Funções desconhecidas são criadas.
- **RN-03** Exportação com salário só se "Mostrar salários" estiver ativo; arquivo marcado como confidencial.
- **RN-04** Cópia criptografada com senha opcional (recomendado, contém dados pessoais).

**Métricas de sucesso.**
- Planilha migrada sem duplicidade.

## 2. Schema Prisma (recorte)

Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).

```prisma
model RhSettings {
  id   Int      @id @default(1)
  piso Decimal? @db.Decimal(12, 2) // piso salarial do sindicato
}

model Role {
  id        String     @id @default(cuid())
  nome      String     @unique @db.VarChar(80)
  salario   Decimal?   @db.Decimal(12, 2) // vazio = piso
  niveis    Int        @default(0)        // quantidade de avaliações de nível
  employees Employee[]
}

model Sector {
  id          String       @id @default(cuid())
  nome        String       @unique @db.VarChar(80)
  ordem       Int          @default(0)
  liderId     String?
  lider       Employee?    @relation("SectorLeader", fields: [liderId], references: [id])
  respondeAId String?      // colaborador a quem o setor responde
  respondeA   Employee?    @relation("SectorReportsTo", fields: [respondeAId], references: [id])
  postos      SectorPost[]
  members     Employee[]   @relation("EmployeeSector")
}

model SectorPost {
  id         String @id @default(cuid())
  sectorId   String
  sector     Sector @relation(fields: [sectorId], references: [id], onDelete: Cascade)
  ocupacao   String @db.VarChar(80)
  quantidade Int    @default(1) // postos previstos

  @@unique([sectorId, ocupacao])
}

model Employee {
  id                 String              @id @default(cuid())
  nome               String              @db.VarChar(120)
  roleId             String
  role               Role                @relation(fields: [roleId], references: [id])
  salario            Decimal?            @db.Decimal(12, 2) // individual; vazio = da função
  admissao           DateTime            @db.Date
  nascimento         DateTime            @db.Date
  mesFerias          Int?                // 1..12
  prorrogacaoDias    Int?                // 1..60 (experiência total até 90 dias)
  aquisitivoInicio   DateTime?           @db.Date
  sectorId           String?
  sector             Sector?             @relation("EmployeeSector", fields: [sectorId], references: [id])
  ocupacao           String?             @db.VarChar(80)
  superiorId         String?
  superior           Employee?           @relation("Superior", fields: [superiorId], references: [id])
  subordinados       Employee[]          @relation("Superior")
  lotObs             String?             @db.VarChar(120)
  ativo              Boolean             @default(true)
  desligamento       DateTime?           @db.Date
  importado          Boolean             @default(false)
  createdAt          DateTime            @default(now())
  updatedAt          DateTime            @updatedAt
  avaliacoes         LevelEvaluation[]
  ferias             Vacation[]
  jornada            WorkdayOccurrence[]
  liderDe            Sector[]            @relation("SectorLeader")
  setoresSubordinados Sector[]           @relation("SectorReportsTo")

  @@index([ativo])
}

model Vacation {
  id              String   @id @default(cuid())
  employeeId      String
  employee        Employee @relation(fields: [employeeId], references: [id], onDelete: Cascade)
  periodoInicio   DateTime @db.Date // início do período aquisitivo
  inicio          DateTime @db.Date
  dias            Int      // 1..30
  abono           Int      @default(0) // 0..10 dias vendidos
  obs             String?  @db.VarChar(160)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@index([employeeId, periodoInicio])
}

model WorkdayOccurrence {
  id         String                @id @default(cuid())
  employeeId String
  employee   Employee              @relation(fields: [employeeId], references: [id], onDelete: Cascade)
  setor      String?               @db.VarChar(80) // snapshot do setor no lançamento
  tipoNome   String
  tipo       WorkdayOccurrenceType @relation(fields: [tipoNome], references: [nome])
  inicio     DateTime              @db.Date
  dias       Decimal               @default(0) @db.Decimal(5, 1)
  retorno    DateTime?             @db.Date
  cid        String?               @db.VarChar(10)
  obs        String?               @db.VarChar(160)
  userName   String?
  createdAt  DateTime              @default(now())
  updatedAt  DateTime              @updatedAt

  @@index([inicio])
  @@index([employeeId])
}

model SalaryAdjustment {
  id          String                 @id @default(cuid())
  vigencia    DateTime               @db.Date
  pisoDe      Decimal                @db.Decimal(12, 2)
  pisoPara    Decimal                @db.Decimal(12, 2)
  pct         Decimal                @db.Decimal(6, 3)
  obs         String?                @db.VarChar(160)
  folhaAntes  Decimal                @db.Decimal(14, 2)
  folhaDepois Decimal                @db.Decimal(14, 2)
  createdAt   DateTime               @default(now())
  itens       SalaryAdjustmentItem[]
}
```

**Operações de dados.**
- `GET /api/pessoas/csv?lista=colaboradores|ferias`
- `POST /api/pessoas/import (dry-run → commit)`
- `GET/POST /api/pessoas/backup`
- `$transaction deleteMany`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/pessoas/backup"] --> B["Exportar Colaboradores ou Férias"]
  A --> C["Escolher CSV"] --> D["Prévia: novos, ignorados, erros"] --> E{"Importar?"}
  E -->|"Sim"| F["Criar colaboradores e funções"]
  A --> G["Salvar cópia"]
  A --> H["Restaurar cópia"] --> I["Confirmar substituição"]
  A --> J{"Master?"}
  J -->|"Sim"| K["Apagar tudo"] --> L["Confirmar digitando APAGAR"]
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
- Grade 2×2 de cards.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell do módulo Gestão de Pessoas |
| `Sonner` | Toasts |
| `Card` | Cards de ação |
| `Input type=file` | CSV e cópia |
| `Table` | Prévia da importação |
| `AlertDialog` | Confirmações |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<LayoutDashboard />` | `icons/layout-dashboard.svg` | Menu · Painel |
| `<ListChecks />` | `icons/list-checks.svg` | Menu · Colaboradores |
| `<BriefcaseBusiness />` | `icons/briefcase-business.svg` | Menu · Funções |
| `<Network />` | `icons/network.svg` | Menu · Organograma |
| `<TableProperties />` | `icons/table-properties.svg` | Menu · Quadro de lotação |
| `<Flag />` | `icons/flag.svg` | Menu · Lotações |
| `<Cake />` | `icons/cake.svg` | Menu · Aniversariantes |
| `<TreePalm />` | `icons/tree-palm.svg` | Menu · Controle de férias |
| `<Clock />` | `icons/clock.svg` | Menu · Controle de jornada |
| `<Percent />` | `icons/percent.svg` | Menu · Reajuste anual |
| `<DatabaseBackup />` | `icons/database-backup.svg` | Menu · Backup e Dados |
| `<FileSpreadsheet />` | `icons/file-spreadsheet.svg` | Exportar |
| `<Upload />` | `icons/upload.svg` | Importar |
| `<ArrowLeftRight />` | `icons/arrow-left-right.svg` | Cópia |
| `<TriangleAlert />` | `icons/triangle-alert.svg` | Apagar |
| `<Lock />` | `icons/lock.svg` | Arquivo confidencial |

```tsx
import { LayoutDashboard, ListChecks, BriefcaseBusiness, Network, TableProperties, Flag, Cake, TreePalm, Clock, Percent, DatabaseBackup, FileSpreadsheet, Upload, ArrowLeftRight, TriangleAlert, Lock } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Backup e Dados |
| Subtítulo | Exporte para o Excel, traga a planilha atual de colaboradores ou guarde uma cópia completa. |
| CTA | Colaboradores |
| CTA | Férias |
| CTA | Escolher CSV |
| CTA | Salvar cópia |
| CTA | Restaurar cópia |
| CTA | Apagar tudo |
| Campo · Importar | Planilha salva como CSV com as colunas Nome, Função, Admissão e Nascimento. Opcionais: Mês de férias, Salário, Última avaliação, Início aquisitivo, Dias usufruídos. Nomes já cadastrados são ignorados. |
| Campo · Apagar | Remove colaboradores e férias deste controle. Salve uma cópia antes. |
| Toast de sucesso | {n} colaboradores importados, {m} ignorados. |
| Confirmação | Digite APAGAR para remover todos os dados de pessoas. |

**Micro‑interações.**
- Prévia mostra linhas com erro em vermelho.
- Download com aviso "contém dados pessoais".

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Reimportar não duplica.
- [ ] CSV sem salário quando o toggle está desligado.
- [ ] Operador não vê Apagar.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Prévia e confirmação. |
| Privacidade | Aviso e controle de salário na exportação. |
| Consistência | Mesmo padrão de backup dos módulos. |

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
Gere a página "Backup e Dados (Pessoas)" (rota /pessoas/backup) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
