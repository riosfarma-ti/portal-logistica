# Novo agendamento

> **Módulo:** Agendamento de recebimento · **ID:** `ag-novo` · **Rota:** `/agendamento/novo  (edição: /agendamento/[id]/editar)` · **Acesso:** Usuário com módulo AG ou master
> **Menu:** ＋ Novo agendamento

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** AGENDAMENTO DE ENTREGA  
**Descrição na tela:** Preencha os dados da entrega e das notas. Os dados do recebimento podem ser completados na chegada da carga.

**Objetivo.** Criar ou editar um agendamento com notas fiscais, volumes, dados do recebimento e anexos.

**Problema que resolve.** Informações de NF e volume chegavam por e-mail/WhatsApp e se perdiam.

**Usuários.**
- Compras / agendador
- Recebimento (completa na chegada)

**Requisitos funcionais.**
- **RF-01** Seção "Dados da Entrega": Solicitação de Agendamento* (data), Agendamento* (data e hora), Transportadora*, Laboratório*.
- **RF-02** Seção "Dados da Nota Fiscal": linhas repetíveis (NF*, Volumes, Peso KG, remover) + "+ Adicionar nota fiscal"; totais Total NF* (auto), Total de Volumes* (soma, editável), Peso total (KG).
- **RF-03** Seção "Dados do Recebimento": Hora de chegada, Data do Recebimento, Motorista, Placa, Status, Conhecimento (textarea, um por linha).
- **RF-04** Seção "Anexos": múltiplos arquivos, lista com nome, tamanho e remover.
- **RF-05** Cancelar / Salvar agendamento.

**Regras de negócio.**
- **RN-01** Total NF = quantidade de linhas com NF preenchida.
- **RN-02** Total de volumes = soma dos volumes das notas (dica "Soma dos volumes das notas.").
- **RN-03** Placa em maiúsculas, formato Mercosul ABC1D23 ou antigo ABC1234.
- **RN-04** Status Concluído sem Data do Recebimento preenche agora.
- **RN-05** NF duplicada no mesmo agendamento é bloqueada; NF já agendada em outro dia gera aviso.
- **RN-06** Anexos até 10 MB cada; PDF, imagens, XML.

**Métricas de sucesso.**
- Agendamentos com NF e volume completos ≥ 95%.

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
- `agSchedule.create({ data: { ..., nfs: { create: [...] }, anexos: { create: [...] } } })`
- `upload de anexo para storage → storageKey`
- `agInvoice.findFirst({ where: { nf } }) para aviso de duplicidade`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/agendamento/novo"] --> B["Dados da Entrega"]
  B --> C["Notas fiscais: adicionar linhas"]
  C --> D["Totais calculados"]
  D --> E{"Carga já chegou?"}
  E -->|"Sim"| F["Dados do Recebimento"]
  E -->|"Não"| G["Deixar recebimento em branco"]
  F --> H["Anexos"]
  G --> H
  H --> I["Salvar agendamento"]
  I --> J{"Válido?"}
  J -->|"Não"| K["Erros por seção"]
  J -->|"NF já agendada"| L["Aviso com link"]
  J -->|"Sim"| M["Salvar e voltar à Agenda no dia do agendamento"]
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
| `color.neutral.surface-2` | #fdf9f5 | página |
| `color.feedback.required` | #c0392b | página |
| `layout.input-min-height` | 43px | página |
| `typography.hint` | size: 11px, weight: 400, color: text-muted | página |
| `radius.lg` | 10px | página |

**Layout.**
- Panel único com seções separadas por borda superior (ag-sec).
- Dados da Entrega em grade de 4 colunas.
- Linhas de NF em grade 2fr 1fr 1fr auto, fundo #fdf9f5.
- Recebimento em grade de 3 colunas; anexos em lista.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell do módulo Agendamento (tag "PILOTO") |
| `Sonner` | Toasts |
| `Form + useFieldArray` | Linhas de NF |
| `Input type=datetime-local` | Agendamento, chegada, recebimento |
| `Select` | Transportadora, Laboratório, Status (com cor) |
| `Textarea` | Conhecimento |
| `Input type=file multiple` | Anexos |
| `Alert` | NF já agendada |
| `Button` | Adicionar NF, remover, salvar |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<CalendarDays />` | `icons/calendar-days.svg` | Menu · Agenda |
| `<Plus />` | `icons/plus.svg` | Menu · Novo agendamento |
| `<ChartColumn />` | `icons/chart-column.svg` | Menu · Indicadores |
| `<ListChecks />` | `icons/list-checks.svg` | Menu · Laboratórios e Transportadoras |
| `<DatabaseBackup />` | `icons/database-backup.svg` | Menu · Backup e Dados |
| `<FileText />` | `icons/file-text.svg` | Nota fiscal |
| `<Boxes />` | `icons/boxes.svg` | Volumes |
| `<Weight />` | `icons/weight.svg` | Peso |
| `<Truck />` | `icons/truck.svg` | Transportadora |
| `<FlaskConical />` | `icons/flask-conical.svg` | Laboratório |
| `<UserRound />` | `icons/user-round.svg` | Motorista |
| `<Paperclip />` | `icons/paperclip.svg` | Anexos |
| `<X />` | `icons/x.svg` | Remover linha/anexo |

```tsx
import { CalendarDays, Plus, ChartColumn, ListChecks, DatabaseBackup, FileText, Boxes, Weight, Truck, FlaskConical, UserRound, Paperclip, X } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Novo agendamento (edição: "Editar agendamento") |
| Subtítulo | Preencha os dados da entrega e das notas. Os dados do recebimento podem ser completados na chegada da carga. |
| CTA | + Adicionar nota fiscal |
| CTA | Cancelar |
| CTA | Salvar agendamento |
| Campo · Total de Volumes | dica "Soma dos volumes das notas." |
| Campo · Placa | placeholder "ABC 1D23" |
| Campo · Conhecimento | um por linha |
| Toast de sucesso | Agendamento salvo para {data} às {hora}. |
| Erro / validação | Informe a data da solicitação. |
| Erro / validação | Informe data e hora do agendamento. |
| Erro / validação | Escolha a transportadora. |
| Erro / validação | Escolha o laboratório. |
| Erro / validação | Adicione pelo menos uma nota fiscal. |
| Erro / validação | A NF {nf} aparece duas vezes. |
| Erro / validação | Arquivo acima de 10 MB. |

**Micro‑interações.**
- Nova linha de NF foca no campo NF.
- Totais recalculam ao vivo com leve destaque.
- Enter em uma linha de NF cria a próxima.
- Anexo mostra barra de progresso de upload.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Total NF acompanha as linhas.
- [ ] Placa salva em maiúsculas.
- [ ] Concluído preenche recebimento.
- [ ] Remover anexo na edição apaga do storage ao salvar.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Totais automáticos e NF duplicada bloqueada. |
| Flexibilidade | Recebimento pode ser completado depois. |
| Correspondência com o mundo real | Seções seguem o documento de agendamento. |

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
Gere a página "Novo agendamento" (rota /agendamento/novo  (edição: /agendamento/[id]/editar)) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
