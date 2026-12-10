# Nova devolução de cliente

> **Módulo:** Devolução de clientes · **ID:** `cli-nova` · **Rota:** `/clientes/nova  (edição: /clientes/[id]/editar)` · **Acesso:** Usuário com módulo CLI ou master
> **Menu:** ＋ Nova Devolução

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** CADASTRO DE OCORRÊNCIA  
**Descrição na tela:** Registre a devolução do cliente com as notas fiscais de origem e de entrada.

**Objetivo.** Cadastrar uma devolução de cliente com NF de origem, NF de entrada, crédito, motivo, responsável e situação.

**Problema que resolve.** Dados espalhados entre comercial, fiscal e logística atrasavam o crédito ao cliente.

**Usuários.**
- Atendimento ao cliente
- Logística (recebimento)

**Requisitos funcionais.**
- **RF-01** Passo 01 "Cliente / Nota fiscal de origem": Início da ocorrência*, Cód. Cliente*, Razão social*, Nota fiscal*, Data emissão NF.
- **RF-02** Passo 02 "Entrada": Nota fiscal entrada, Data emissão NF entrada, Crédito, Valor do crédito (R$).
- **RF-03** Passo 03 "Responsável pela devolução": Motivo* (select), Vendedor (autocomplete), Tipo de devolução (select).
- **RF-04** Passo 04 "Status": Situação*, Data da entrada, Transportadora, Observações (textarea).
- **RF-05** Razão social preenchida automaticamente quando o código do cliente já existe (Customer).
- **RF-06** Cancelar / Salvar devolução; histórico de criação e edição como no NFD.

**Regras de negócio.**
- **RN-01** Cód. Cliente novo cria Customer; código existente com razão social diferente pergunta se deve atualizar o cadastro.
- **RN-02** Mesma NF + mesmo cliente já cadastrados geram aviso de possível duplicidade.
- **RN-03** Situação padrão = primeira situação cadastrada.
- **RN-04** Valor do crédito ≥ 0.

**Métricas de sucesso.**
- Cadastro em < 90 s.
- Duplicidades = 0.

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
- `prisma.customer.findUnique({ where: { cod } })`
- `prisma.cliReturn.findFirst({ where: { customerCod, nf } })`
- `prisma.$transaction([customer.upsert, cliReturn.create({ history: { create } })])`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/clientes/nova"] --> B["01 Cliente e NF de origem"]
  B --> C{"Cód. Cliente existe?"}
  C -->|"Sim"| D["Preenche razão social"]
  C -->|"Não"| E["Digitar razão social: novo cliente"]
  D --> F["02 Entrada"]
  E --> F
  F --> G["03 Motivo, vendedor, tipo"]
  G --> H["04 Situação, datas, transportadora, observações"]
  H --> I["Salvar devolução"]
  I --> J{"Mesma NF e cliente já existem?"}
  J -->|"Sim"| K["Aviso: abrir existente ou salvar mesmo assim"]
  J -->|"Não"| L["Criar + histórico"] --> M["Toast e ir para Acompanhamento"]
  K -->|"Salvar mesmo assim"| L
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
| `layout.input-min-height` | 43px | página |
| `color.feedback.required` | #c0392b | página |
| `typography.label` | size: 12px, weight: 600 | página |
| `typography.hint` | size: 11px, weight: 400, color: text-muted | página |
| `color.brand.tint-100` | #fff1e3 | página |

**Layout.**
- Quatro StepPanels numerados 01–04 empilhados; form-grid de 2 colunas.
- Observações ocupa a largura toda.
- Rodapé com Cancelar + Salvar devolução.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell com o menu do módulo Clientes |
| `Sonner` | Toasts |
| `Form + zod` | Formulário |
| `Input` | Códigos, NFs, crédito |
| `Combobox` | Vendedor e Transportadora |
| `Select` | Motivo, Tipo, Situação |
| `DateField` | Datas |
| `MoneyInput` | Valor do crédito |
| `Textarea` | Observações |
| `Alert` | Possível duplicidade |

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
| `<Building />` | `icons/building.svg` | Cliente |
| `<FileInput />` | `icons/file-input.svg` | NF de entrada |
| `<CircleDollarSign />` | `icons/circle-dollar-sign.svg` | Crédito |
| `<UserRound />` | `icons/user-round.svg` | Vendedor |
| `<Save />` | `icons/save.svg` | Salvar |

```tsx
import { LayoutDashboard, Plus, ListChecks, ChartPie, ArrowLeftRight, ChartColumn, Settings2, DatabaseBackup, Building, FileInput, CircleDollarSign, UserRound, Save } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Nova devolução (edição: "Editar devolução") |
| Subtítulo | Registre a devolução do cliente com as notas fiscais de origem e de entrada. |
| CTA | Cancelar |
| CTA | Salvar devolução |
| Campo · Cód. Cliente | placeholder "Ex.: 37770" |
| Campo · Razão social | placeholder "Preenchida sozinha se o código já existir" |
| Campo · Crédito | placeholder "Número do crédito" |
| Campo · Valor do crédito (R$) | placeholder "0,00" |
| Toast de sucesso | Devolução de {cliente} registrada. |
| Toast de sucesso | Devolução atualizada. |
| Erro / validação | Informe o código do cliente. |
| Erro / validação | Informe a nota fiscal de origem. |
| Erro / validação | Selecione o motivo. |
| Erro / validação | Já existe uma devolução da NF {nf} para este cliente. |

**Micro‑interações.**
- Ao sair do Cód. Cliente, busca e preenche a razão social com um leve destaque amarelo de 1s.
- Números dos passos ficam verdes quando os obrigatórios do passo estão completos.
- Aviso ao sair com alterações não salvas.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Código existente preenche razão social.
- [ ] Novo código cria Customer.
- [ ] Edição grava histórico por campo.
- [ ] Observações aceitam quebras de linha.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Autopreenchimento e aviso de duplicidade. |
| Correspondência com o mundo real | Passos na ordem do processo fiscal. |
| Visibilidade do status | Passos marcados como completos. |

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
Gere a página "Nova devolução de cliente" (rota /clientes/nova  (edição: /clientes/[id]/editar)) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
