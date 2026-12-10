# Colaboradores

> **Módulo:** Gestão de pessoas · **ID:** `rh-colaboradores` · **Rota:** `/pessoas/colaboradores` · **Acesso:** Usuário com módulo RH ou master
> **Menu:** ☷ Colaboradores

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** CADASTRO  
**Descrição na tela:** Mês de aniversário, experiência e próxima avaliação de nível são calculados a partir das datas.

**Objetivo.** Cadastrar e manter colaboradores com função, salário, datas, lotação e situação; registrar avaliações de nível.

**Problema que resolve.** Planilha de colaboradores sem cálculo automático de prazos e sem vínculo com setor/organograma.

**Usuários.**
- Encarregada de logística
- RH

**Requisitos funcionais.**
- **RF-01** Passo 1 "Novo colaborador": Nome*, Função* (link "Cadastrar ou editar funções"), Salário individual (vazio = base da função), Data de admissão*, Aniversário (nascimento)*, Mês de férias, Prorrogação da experiência (1–60 dias), Início do período aquisitivo em aberto (auto pela admissão), Lotação (setor), Ocupação (posto no setor), Superior imediato (auto), Observação da lotação, Situação (Ativo/Desligado), Data de desligamento.
- **RF-02** Painel "Avaliação de nível" (abre por colaborador): Data*, Resultado* (Aprovado/Reprovado), Observação, histórico (Data, Resultado, Observação, excluir).
- **RF-03** Passo 2 "Colaboradores cadastrados": filtros Pesquisar (nome, função ou ocupação), Função, Lotação, Situação (Ativos/Desligados/Todos), "Mostrar salários", Limpar.
- **RF-04** Tabela: Nome, Função, Lotação, Admissão, Tempo de casa, Mês de férias, Aniversário, Mês aniversário, Experiência, Avaliação de nível, Salário atual, Ações (Editar, Avaliação, Desligar).
- **RF-05** Métricas: Ativos, Em experiência, Folha mensal (oculta sem "Mostrar salários").

**Regras de negócio.**
- **RN-01** Experiência: 1º período de 30 dias a partir da admissão; prorrogação de até 60 dias, sem passar de 90 dias no total.
- **RN-02** Avaliação de nível: a primeira vence 1 ano e 6 meses após a admissão; entre uma aprovação e a próxima, 1 ano e 6 meses; se reprovar, nova tentativa em 6 meses; cada função define quantas avaliações existem (0 = não se aplica).
- **RN-03** Salários são dados sensíveis (LGPD): ocultos por padrão (blur) e só exibidos ao marcar "Mostrar salários"; nunca entram em logs.
- **RN-04** Superior imediato automático: líder do setor; se o colaborador é o líder, a quem o setor responde.
- **RN-05** Ocupação lista os postos previstos do setor escolhido.
- **RN-06** Desligado exige data de desligamento (padrão hoje) e sai das listas de prazos.
- **RN-07** Salário atual = individual > da função > piso.

**Métricas de sucesso.**
- Cadastro completo (datas e lotação) para 100% dos ativos.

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

enum EvalResult {
  APROVADO
  REPROVADO
}

model LevelEvaluation {
  id         String     @id @default(cuid())
  employeeId String
  employee   Employee   @relation(fields: [employeeId], references: [id], onDelete: Cascade)
  data       DateTime   @db.Date
  resultado  EvalResult
  obs        String?    @db.VarChar(160)

  @@index([employeeId, data])
}
```

**Operações de dados.**
- `employee.create/update`
- `levelEvaluation.create/delete`
- `employee.findMany({ where: filtros, include: { role, sector, avaliacoes } })`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/pessoas/colaboradores"] --> B["Novo colaborador"]
  B --> C["Escolher função"]
  B --> D["Admissão preenche início aquisitivo"]
  B --> E["Escolher lotação"] --> F["Ocupação lista postos do setor"] --> G["Superior imediato automático"]
  B --> H["Cadastrar"] --> I["Tabela"]
  I --> J["Editar"] --> B
  I --> K["Avaliação"] --> L["Painel Avaliação de nível"] --> M["Registrar resultado"] --> N["Recalcular próxima avaliação"]
  I --> O["Desligar"] --> P["Data de desligamento"] --> I
  I --> Q["Mostrar salários"] --> R["Remove o blur dos valores"]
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
| `color.brand.tint-300` | #f6d2b0 | página |
| `color.feedback.success-bg` | #e4f4ef | página |
| `color.feedback.warning-bg` | #fff0df | página |
| `color.feedback.danger-bg` | #fde8e8 | página |
| `typography.hint` | size: 11px, weight: 400, color: text-muted | página |
| `layout.input-min-height` | 43px | página |

**Layout.**
- StepPanel 1 em grade de 4 colunas (rh-grid4); dicas abaixo dos campos.
- Painel de avaliação aparece entre o formulário e a lista com borda laranja 2px.
- StepPanel 2 com FilterBar (2fr 1fr 1fr auto auto) e DataTable com rolagem horizontal.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Sidebar` | AppShell do módulo Gestão de Pessoas |
| `Sonner` | Toasts |
| `Form` | Colaborador |
| `Select` | Função, Mês de férias, Lotação, Ocupação, Superior, Situação |
| `MoneyInput` | Salário individual |
| `Input type=number` | Prorrogação |
| `Card` | Painel Avaliação de nível |
| `Table` | Histórico de avaliações e colaboradores |
| `Checkbox` | Mostrar salários |
| `Badge` | Experiência e avaliação |
| `AlertDialog` | Desligar |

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
| `<UserPlus />` | `icons/user-plus.svg` | Cadastrar |
| `<Star />` | `icons/star.svg` | Avaliação de nível |
| `<Hourglass />` | `icons/hourglass.svg` | Experiência |
| `<Eye />` | `icons/eye.svg` | Mostrar salários |
| `<EyeOff />` | `icons/eye-off.svg` | Ocultar salários |
| `<UserX />` | `icons/user-x.svg` | Desligar |
| `<Pencil />` | `icons/pencil.svg` | Editar |

```tsx
import { LayoutDashboard, ListChecks, BriefcaseBusiness, Network, TableProperties, Flag, Cake, TreePalm, Clock, Percent, DatabaseBackup, UserPlus, Star, Hourglass, Eye, EyeOff, UserX, Pencil } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Colaboradores |
| Subtítulo | Mês de aniversário, experiência e próxima avaliação de nível são calculados a partir das datas. Avaliação de nível: 1 ano e 6 meses entre uma e outra; se reprovar, nova tentativa em 6 meses. A quantidade de avaliações de cada função fica em Funções. |
| CTA | Cadastrar colaborador |
| CTA | Cancelar edição |
| CTA | Registrar avaliação |
| CTA | Fechar |
| CTA | Limpar |
| Campo · Salário individual | placeholder "Usa o base da função" · dica "Deixe vazio para usar o salário base da função." |
| Campo · Prorrogação | placeholder "Definir depois" · dica "1º período de 30 dias. A prorrogação vem depois, até completar 90 dias." |
| Campo · Início aquisitivo | dica "Preenchido sozinho pela admissão. Ajuste se as férias anteriores já foram tiradas." |
| Campo · Superior imediato | dica "Automático: o líder do setor ou a quem o setor responde." |
| Campo · Observação da lotação | placeholder "Ex.: licença, cobertura" |
| Campo · Pesquisar | placeholder "Nome, função ou ocupação" |
| Estado vazio | Nenhum colaborador encontrado. |
| Toast de sucesso | {nome} cadastrado(a). |
| Toast de sucesso | Cadastro atualizado. |
| Toast de sucesso | Avaliação registrada. Próxima: {data}. |
| Erro / validação | Informe nome, função, admissão e nascimento. |
| Erro / validação | Prorrogação deve ficar entre 1 e 60 dias. |
| Erro / validação | Data de desligamento anterior à admissão. |
| Confirmação | Desligar {nome} em {data}? Ele(a) sai dos alertas e do quadro de lotação. |

**Micro‑interações.**
- Salários com filtro blur(6px) e user-select none até marcar "Mostrar salários".
- Ao escolher lotação, ocupação e superior se atualizam com destaque.
- Experiência mostra "1º período até dd/mm" ou "Prorrogado até dd/mm".

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Salário nunca aparece sem o toggle (nem em tooltip).
- [ ] Reprovação agenda nova avaliação em 6 meses.
- [ ] Função com 0 níveis mostra "Não se aplica".
- [ ] Desligado some do organograma e do quadro.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Campos automáticos (aquisitivo, superior). |
| Privacidade/segurança | Salários ocultos por padrão. |
| Ajuda e documentação | Dicas sob os campos com as regras. |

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
Gere a página "Colaboradores" (rota /pessoas/colaboradores) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
