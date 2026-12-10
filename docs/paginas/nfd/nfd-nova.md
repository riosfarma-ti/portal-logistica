# Nova ocorrência (NFD)

> **Módulo:** Devolução a fornecedores (NFD) · **ID:** `nfd-nova` · **Rota:** `/nfd/nova  (edição: /nfd/[id]/editar)` · **Acesso:** Usuário com módulo NFD ou master
> **Menu:** ＋ Nova Ocorrência

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** REGISTRO DE DEVOLUÇÃO  
**Descrição na tela:** Comece pela nota fiscal de origem e preencha os dados da devolução ao fornecedor.

**Objetivo.** Registrar (ou editar) uma devolução a fornecedor a partir da NFO, com motivo, status e dados de NFD, CT-e, coleta e valores.

**Problema que resolve.** Registros incompletos ou duplicados na planilha dificultavam cobrar fornecedores e transportadoras.

**Usuários.**
- Analista de devoluções

**Requisitos funcionais.**
- **RF-01** Passo 01 "Nota fiscal de origem": campo Número da NFO (obrigatório). Os demais campos ficam desabilitados até a NFO ser informada.
- **RF-02** Passo 02 "Informações da ocorrência": Fornecedor*, Motivo* (select), Data de início* (padrão hoje), Status* (padrão = 1º status), CTE, Transportadora, Número da NFD, Emissão da NFD, Data da coleta, Total NFD (R$), Valor da devolução (R$).
- **RF-03** Fornecedor e transportadora com autocomplete a partir dos valores já usados.
- **RF-04** Ao informar NFO já existente, avisar e oferecer abrir a ocorrência existente.
- **RF-05** Salvar cria o registro e um item de histórico "Criação"; na edição, cada campo alterado gera histórico "Edição" e troca de status gera "Status".
- **RF-06** Botões Cancelar (volta sem salvar) e Salvar ocorrência.

**Regras de negócio.**
- **RN-01** Várias NFO na mesma ocorrência são separadas por "/".
- **RN-02** Datas opcionais não podem ser anteriores à Data de início (coleta, emissão NFD).
- **RN-03** Valores ≥ 0, duas casas decimais.
- **RN-04** Ao escolher um status final sem data de coleta e o status for "Coletado", sugerir a data de hoje.

**Métricas de sucesso.**
- Tempo médio de cadastro < 60 s.
- Ocorrências duplicadas por NFO = 0.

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
- `prisma.nfdOccurrence.findFirst({ where: { nfo: { contains: nfo } } })`
- `prisma.nfdOccurrence.create({ data: {..., history: { create: { type: "Criação", message } } } })`
- `prisma.nfdOccurrence.update + nfdHistory.createMany (diff)`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/nfd/nova"] --> B["Passo 01: informar NFO"]
  B --> C{"NFO já cadastrada?"}
  C -->|"Sim"| D["Aviso com link Abrir ocorrência existente"]
  C -->|"Não"| E["Libera passo 02"]
  D -->|"Continuar mesmo assim"| E
  E --> F["Fornecedor, motivo, data, status e opcionais"]
  F --> G["Salvar ocorrência"]
  G --> H{"Validação ok?"}
  H -->|"Não"| I["Erros nos campos"] --> F
  H -->|"Sim"| J["Criar + histórico Criação"]
  J --> K["Toast e ir para /nfd/ocorrencias com a nova linha destacada"]
  F -->|"Cancelar"| L["Voltar à página anterior"]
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
| `radius.sm` | 7px | página |
| `color.neutral.input-border` | #ddd1c5 | página |
| `color.feedback.required` | #c0392b | página |
| `typography.label` | size: 12px, weight: 600 | página |
| `typography.hint` | size: 11px, weight: 400, color: text-muted | página |
| `color.brand.tint-100` | #fff1e3 | página |

**Layout.**
- StepPanel 01 com o campo NFO (largura metade) e dica abaixo.
- StepPanel 02 com form-grid de 2 colunas (gap 20px).
- Rodapé do formulário alinhado à direita: Cancelar (outline) + Salvar ocorrência (primário).

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell com o menu do módulo NFD |
| `Sonner` | Toasts de sucesso e erro |
| `Form (react-hook-form + zod)` | Formulário inteiro |
| `Input` | NFO, CTE, NFD, valores |
| `Combobox (Command + Popover)` | Fornecedor e Transportadora com sugestões |
| `Select` | Motivo e Status |
| `DateField` | Datas |
| `MoneyInput` | Total NFD e Valor da devolução |
| `Alert` | Aviso de NFO duplicada |
| `Button` | Cancelar / Salvar |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<LayoutDashboard />` | `icons/layout-dashboard.svg` | Menu · Dashboard |
| `<Plus />` | `icons/plus.svg` | Menu · Nova Ocorrência |
| `<ListChecks />` | `icons/list-checks.svg` | Menu · Acompanhamento de NFD |
| `<ChartColumn />` | `icons/chart-column.svg` | Menu · Gráficos e Indicadores |
| `<Settings2 />` | `icons/settings-2.svg` | Menu · Motivos e Status |
| `<DatabaseBackup />` | `icons/database-backup.svg` | Menu · Backup e Dados |
| `<FileText />` | `icons/file-text.svg` | Passo 01 NFO |
| `<ClipboardList />` | `icons/clipboard-list.svg` | Passo 02 |
| `<Truck />` | `icons/truck.svg` | Transportadora |
| `<TriangleAlert />` | `icons/triangle-alert.svg` | NFO duplicada |
| `<Save />` | `icons/save.svg` | Salvar ocorrência |

```tsx
import { LayoutDashboard, Plus, ListChecks, ChartColumn, Settings2, DatabaseBackup, FileText, ClipboardList, Truck, TriangleAlert, Save } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Nova ocorrência (edição: "Editar ocorrência") |
| Subtítulo | Comece pela nota fiscal de origem e preencha os dados da devolução ao fornecedor. |
| CTA | Cancelar |
| CTA | Salvar ocorrência |
| Campo · Número da NFO | placeholder "Ex.: 123456" · dica "Informe o número para liberar o cadastro. Havendo mais de uma NFO, separe com “/”." |
| Campo · Fornecedor | placeholder "Nome do fornecedor" |
| Campo · Motivo | opção inicial "Selecione o motivo" |
| Campo · CTE (opcional) | placeholder "Número do CTE" |
| Campo · Número da NFD (opcional) | placeholder "Informe se já emitida" |
| Campo · Valores | placeholder "0,00" |
| Toast de sucesso | Ocorrência da NFO {nfo} registrada. |
| Toast de sucesso | Ocorrência atualizada. |
| Erro / validação | Informe o número da NFO. |
| Erro / validação | Selecione o motivo. |
| Erro / validação | A data da coleta não pode ser anterior à data de início. |
| Erro / validação | A NFO {nfo} já tem uma ocorrência ({status}). |

**Micro‑interações.**
- Passo 02 fica com opacidade 50% e inert até a NFO ser digitada; ao liberar, faz fade-in.
- Valores formatam para 1.234,56 ao sair do campo.
- Ctrl+Enter salva.
- Ao sair com alterações não salvas, perguntar antes.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Sem NFO, nenhum outro campo é editável.
- [ ] Status inicial = primeiro status cadastrado.
- [ ] Edição grava histórico apenas dos campos alterados.
- [ ] NFO "123/456" é aceita e pesquisável por "456".

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Passo 02 bloqueado sem NFO; aviso de duplicidade. |
| Flexibilidade e eficiência | Autocomplete e Ctrl+Enter. |
| Correspondência com o mundo real | Vocabulário fiscal: NFO, NFD, CTE. |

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
Gere a página "Nova ocorrência (NFD)" (rota /nfd/nova  (edição: /nfd/[id]/editar)) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
