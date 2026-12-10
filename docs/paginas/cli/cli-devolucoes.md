# Acompanhamento de devoluções

> **Módulo:** Devolução de clientes · **ID:** `cli-devolucoes` · **Rota:** `/clientes/devolucoes` · **Acesso:** Usuário com módulo CLI ou master
> **Menu:** ☷ Acompanhamento

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** RASTREABILIDADE  
**Descrição na tela:** Consulte, filtre, atualize e envie ao fiscal cada devolução de cliente.

**Objetivo.** Localizar devoluções, ver resumo e histórico, alterar situação e montar o e-mail para o setor fiscal.

**Problema que resolve.** O fiscal recebia pedidos incompletos e o comercial não sabia em que etapa estava o crédito.

**Usuários.**
- Atendimento
- Fiscal
- Vendedores (consulta)

**Requisitos funcionais.**
- **RF-01** FilterBar: Pesquisar (cód. cliente, razão social, nota fiscal, crédito, vendedor ou observação), Motivo, Situação, Vendedor, Tipo, De, Até, Limpar filtros.
- **RF-02** Ordenação: Mais recentes, Mais antigas, Maior valor do crédito.
- **RF-03** Tabela: Cliente (cód + razão), NF, NF entrada, Crédito, Valor, Motivo, Situação, Início, ações.
- **RF-04** Dialog "Devolução" com abas Resumo, Histórico e "E-mail ao fiscal".
- **RF-05** Aba E-mail: Para (e-mail do fiscal, lembrado), Seu nome (assinatura), Assunto, Mensagem (gerada e editável); ações Restaurar texto, Copiar mensagem, Baixar rascunho (.eml), Abrir no programa de e-mail (mailto).
- **RF-06** Dialog "Alterar situação".
- **RF-07** Paginação de 100 em 100.

**Regras de negócio.**
- **RN-01** Mensagem padrão contém blocos CLIENTE, NOTA FISCAL DE ORIGEM, ENTRADA DA DEVOLUÇÃO, DEVOLUÇÃO; omite campos vazios.
- **RN-02** O sistema não envia e-mail sozinho: gera rascunho; anexos são adicionados no cliente de e-mail.
- **RN-03** mailto com mais de 1.900 caracteres avisa para usar Copiar ou .eml.
- **RN-04** Destinatário e assinatura ficam salvos em CliMailSettings.

**Métricas de sucesso.**
- Devoluções enviadas ao fiscal no mesmo dia do recebimento.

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

model CliMailSettings {
  id      Int    @id @default(1)
  to      String // destinatários separados por ";"
  subject String
  body    String
}
```

**Operações de dados.**
- `findMany com filtros, orderBy creditValue desc nulls last`
- `update statusId + history`
- `cliMailSettings.upsert({ where: { id: 1 } })`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/clientes/devolucoes"] --> B["Filtros e busca"] --> C["Tabela"]
  C --> D["Abrir devolução"] --> E["Dialog: Resumo"]
  E --> F["Aba Histórico"]
  E --> G["Aba E-mail ao fiscal"]
  G --> H["Mensagem gerada a partir da devolução"]
  H --> I["Editar texto"]
  I --> J["Copiar mensagem"]
  I --> K["Baixar rascunho .eml"]
  I --> L{"mailto menor que 1900 caracteres?"}
  L -->|"Sim"| M["Abrir programa de e-mail"]
  L -->|"Não"| N["Toast: use Copiar ou .eml"]
  C --> O["Alterar situação"] --> P["Salvar + histórico"] --> C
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
| `typography.table` | size: 12px | página |
| `typography.table-head` | size: 10px, weight: 700, letterSpacing: 0.5px, transform: uppercase | página |
| `color.neutral.table-head` | #faf6f2 | página |
| `radius.dialog` | 16px | página |
| `shadow.dialog` | 0 20px 80px #2a160550 | página |
| `color.feedback.info-bg` | #e8eef8 | página |
| `color.feedback.info-fg` | #2f4e7a | página |

**Layout.**
- FilterBar 2fr + 6 colunas.
- Dialog largo (max 760px) com Tabs no topo.
- Aba E-mail: grade de 2 colunas (Para, Seu nome), Assunto e Mensagem com largura total (17 linhas), rodapé de ações com quebra.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell com o menu do módulo Clientes |
| `Sonner` | Toasts |
| `DataTable` | Devoluções |
| `Select` | Filtros e ordenação |
| `Dialog + Tabs` | Devolução: Resumo / Histórico / E-mail ao fiscal |
| `Textarea` | Mensagem (spellcheck off) |
| `Input type=email` | Para |
| `Button` | Restaurar texto, Copiar, Baixar .eml, Abrir no e-mail |
| `Alert` | Nota sobre anexos |
| `Dialog` | Alterar situação |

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
| `<Search />` | `icons/search.svg` | Pesquisar |
| `<FilterX />` | `icons/filter-x.svg` | Limpar |
| `<Mail />` | `icons/mail.svg` | E-mail ao fiscal |
| `<Copy />` | `icons/copy.svg` | Copiar mensagem |
| `<FileDown />` | `icons/file-down.svg` | Baixar .eml |
| `<ExternalLink />` | `icons/external-link.svg` | Abrir no programa de e-mail |
| `<RotateCcw />` | `icons/rotate-ccw.svg` | Restaurar texto |
| `<History />` | `icons/history.svg` | Histórico |
| `<RefreshCw />` | `icons/refresh-cw.svg` | Alterar situação |

```tsx
import { LayoutDashboard, Plus, ListChecks, ChartPie, ArrowLeftRight, ChartColumn, Settings2, DatabaseBackup, Search, FilterX, Mail, Copy, FileDown, ExternalLink, RotateCcw, History, RefreshCw } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Acompanhamento de devoluções |
| Subtítulo | Consulte, filtre, atualize e envie ao fiscal cada devolução de cliente. |
| CTA | + Nova devolução |
| CTA | Limpar filtros |
| CTA | Restaurar texto |
| CTA | Copiar mensagem |
| CTA | Baixar rascunho (.eml) |
| CTA | Abrir no programa de e-mail |
| Campo · Pesquisar | placeholder "Cód. cliente, razão social, nota fiscal, crédito, vendedor ou observação" |
| Campo · Aba E-mail | Monte o e-mail para o setor fiscal com os dados desta devolução. O texto pode ser editado antes de enviar. |
| Campo · Nota anexos | Anexos (PDF das notas fiscais, por exemplo) precisam ser adicionados por você no próprio programa de e-mail. |
| Campo · Mensagem padrão | Prezados, / Solicito o tratamento fiscal da devolução de cliente abaixo. / CLIENTE … / NOTA FISCAL DE ORIGEM … / ENTRADA DA DEVOLUÇÃO … / DEVOLUÇÃO … |
| Estado vazio | Nenhuma devolução encontrada com esses filtros. |
| Toast de sucesso | Mensagem copiada. |
| Toast de sucesso | Rascunho baixado. |
| Toast de sucesso | Situação alterada para {situacao}. |
| Erro / validação | Informe o e-mail do setor fiscal. |
| Erro / validação | Mensagem longa: se o programa de e-mail cortar o texto, use Copiar mensagem ou o rascunho .eml. |

**Micro‑interações.**
- Copiar mostra check verde no botão por 1,5s.
- Restaurar texto pede confirmação se o texto foi editado.
- Tab do dialog lembrada durante a sessão.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Mensagem omite linhas de campos vazios.
- [ ] .eml abre no Outlook com assunto e corpo corretos.
- [ ] Ordenação por valor coloca nulos no fim.
- [ ] Destinatário lembrado entre sessões.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Flexibilidade e eficiência | Três formas de levar o e-mail (copiar, .eml, mailto). |
| Ajuda e documentação | Nota explicando que o sistema não envia nem anexa. |
| Controle e liberdade | Restaurar texto desfaz edições. |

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
Gere a página "Acompanhamento de devoluções" (rota /clientes/devolucoes) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
