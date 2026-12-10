# Controle de jornada

> **Módulo:** Gestão de pessoas · **ID:** `rh-jornada` · **Rota:** `/pessoas/jornada` · **Acesso:** Usuário com módulo RH ou master
> **Menu:** ⏲ Controle de jornada

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** CONTROLE DE JORNADA  
**Descrição na tela:** Faltas, atestados, atrasos, folgas e demais ocorrências de cada colaborador. O setor e o dia da semana vêm sozinhos; a data de retorno é opcional.

**Objetivo.** Registrar ocorrências de jornada e acompanhar afastamentos e reincidências.

**Problema que resolve.** Atestados e faltas sem registro estruturado dificultavam folha e gestão.

**Usuários.**
- Encarregada
- RH

**Requisitos funcionais.**
- **RF-01** Botão "+ Nova ocorrência" abre o painel: Colaborador* (autocomplete), Setor (auto), Ocorrência* (tipo), Data de início*, Dia da semana (auto), Dias afastados (padrão do tipo), Data de retorno (opcional), CID médico, Observação.
- **RF-02** Métricas do período: Ocorrências no período, Afastados hoje, Faltas, Dias de atestado, Atrasos e saídas, Banco de horas.
- **RF-03** Painéis "Afastados hoje" e "Ocorrências no período por tipo" (barras com cor por categoria).
- **RF-04** Filtros: Pesquisar (colaborador, CID ou observação), De, Até, Setor, Ocorrência, Este mês, Tudo, Exportar para Excel (.xlsx).
- **RF-05** Tabela: Colaborador, Setor, Ocorrência, Data de início, Dia da semana, Dias afastados, Data de retorno, CID, Observação, Ações.
- **RF-06** Ranking "Colaboradores com mais ocorrências no período": Colaborador, Setor, Ocorrências, Dias afastados, Tipos.

**Regras de negócio.**
- **RN-01** Tipos (categoria · unidade · dias padrão): ATESTADO (med·dias·1, pede CID), FALTA (aus·dias·1), DECLARAÇÃO (med·horas), ATRASO (hor·horas), SAÍDA SEM AUTORIZAÇÃO (aus·horas), BANCO DE HORAS (hor·horas), FOLGA (fol·dias·1), MEIA FALTA (aus·dias·0,5), CASAMENTO (leg·dias·3), LUTO (leg·dias·2), EXÉRCITO (leg·dias·1), SUSPENSÃO (aus·dias·1), DESCONTAR HORAS (hor·horas), LICENÇA PATERNIDADE (leg·dias·5), ASO PERIÓDICO (leg·horas), DESCONTO EM FOLHA (aus·dias·0), ABONAR HORAS (ok·horas).
- **RN-02** Atestado sem CID pede confirmação.
- **RN-03** Retorno calculado = início + dias (se não informado).
- **RN-04** Setor gravado como snapshot no lançamento.
- **RN-05** CID em maiúsculas.

**Métricas de sucesso.**
- Absenteísmo mensal por setor.

## 2. Schema Prisma (recorte)

Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).

```prisma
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

enum JornadaCategoria {
  MED // médica
  AUS // ausência
  HOR // horas
  FOL // folga
  LEG // legal
  OK  // abono
}

enum JornadaUnidade {
  DIAS
  HORAS
}

model WorkdayOccurrenceType {
  nome       String              @id @db.VarChar(40) // ATESTADO, FALTA, ...
  categoria  JornadaCategoria
  unidade    JornadaUnidade
  diasPadrao Decimal             @db.Decimal(4, 1)
  exigeCid   Boolean             @default(false)
  occurrences WorkdayOccurrence[]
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
```

**Operações de dados.**
- `workdayOccurrence.create/update/delete`
- `findMany({ where: { inicio: período, setor, tipoNome, OR: busca } })`
- `groupBy employeeId _count _sum dias`
- `GET /api/pessoas/jornada.xlsx`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/pessoas/jornada"] --> B["+ Nova ocorrência"]
  B --> C["Escolher colaborador"] --> D["Setor preenchido"]
  B --> E["Escolher tipo"] --> F["Dias padrão do tipo"]
  B --> G["Data de início"] --> H["Dia da semana preenchido"]
  F --> I["Salvar"]
  I --> J{"Atestado sem CID?"}
  J -->|"Sim"| K["Confirmar: salvar mesmo assim?"]
  J -->|"Não"| L["Gravar"]
  K -->|"Sim"| L
  L --> M["Atualiza métricas, afastados hoje e tabela"]
  A --> N["Filtros e período"] --> M
  A --> O["Exportar .xlsx"]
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
| `color.feedback.warning-bg` | #fff0df | página |
| `color.feedback.info-bg` | #e8eef8 | página |
| `color.feedback.success-bg` | #e4f4ef | página |
| `color.brand.tint-100` | #fff1e3 | página |
| `typography.badge` | size: 11px, weight: 600 | página |

**Layout.**
- Painel de lançamento oculto até clicar em Nova ocorrência (borda laranja).
- MetricGrid 3×2; linha com Afastados hoje (1/3) + Por tipo (2/3).
- FilterBar + DataTable; Ranking abaixo.
- Barras por tipo: rótulo 190px · barra · valor 90px; chip colorido por categoria (jt-med, jt-aus, jt-hor, jt-fol, jt-leg, jt-ok).

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell do módulo Gestão de Pessoas |
| `Sonner` | Toasts |
| `Form` | Nova ocorrência |
| `Combobox` | Colaborador |
| `Select` | Ocorrência, Setor (filtro) |
| `DateField` | Início, retorno, filtros |
| `DataTable` | Ocorrências e ranking |
| `BarList` | Por tipo |
| `Badge` | Categoria do tipo |
| `AlertDialog` | Atestado sem CID, excluir |
| `Button` | Exportar .xlsx |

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
| `<Stethoscope />` | `icons/stethoscope.svg` | Atestado / declaração |
| `<UserX />` | `icons/user-x.svg` | Falta |
| `<Timer />` | `icons/timer.svg` | Atraso / horas |
| `<Coffee />` | `icons/coffee.svg` | Folga |
| `<Scale />` | `icons/scale.svg` | Licenças legais |
| `<FileSpreadsheet />` | `icons/file-spreadsheet.svg` | Exportar .xlsx |
| `<Plus />` | `icons/plus.svg` | Nova ocorrência |

```tsx
import { LayoutDashboard, ListChecks, BriefcaseBusiness, Network, TableProperties, Flag, Cake, TreePalm, Clock, Percent, DatabaseBackup, Stethoscope, UserX, Timer, Coffee, Scale, FileSpreadsheet, Plus } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Controle de jornada |
| Subtítulo | Faltas, atestados, atrasos, folgas e demais ocorrências de cada colaborador. O setor e o dia da semana vêm sozinhos; a data de retorno é opcional. |
| CTA | + Nova ocorrência |
| CTA | Salvar ocorrência |
| CTA | Cancelar |
| CTA | Este mês |
| CTA | Tudo |
| CTA | Exportar para Excel (.xlsx) |
| Campo · Colaborador | placeholder "Digite o nome" |
| Campo · CID médico | placeholder "Ex.: J11" |
| Campo · Pesquisar | placeholder "Colaborador, CID ou observação" |
| Estado vazio | Nenhuma ocorrência no período. |
| Toast de sucesso | Ocorrência lançada: {tipo} · {nome}. |
| Toast de sucesso | Ocorrência atualizada: {tipo} · {nome}. |
| Confirmação | Atestado sem CID. Salvar mesmo assim? |

**Micro‑interações.**
- Campos automáticos (setor, dia da semana) ficam readonly com fundo #fdf9f5.
- Dias afastados mostra "h" quando a unidade do tipo é horas.
- Clique no ranking filtra a tabela pelo colaborador.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Tipos com unidade horas não afetam "dias afastados".
- [ ] MEIA FALTA soma 0,5 dia.
- [ ] Afastados hoje considera início ≤ hoje ≤ retorno.
- [ ] xlsx abre com colunas formatadas.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Campos automáticos e aviso de CID. |
| Eficiência | Dias padrão por tipo. |
| Visibilidade | Afastados hoje sempre visível. |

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
Gere a página "Controle de jornada" (rota /pessoas/jornada) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
