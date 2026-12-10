# Home · Escolha do controle

> **Módulo:** Acesso e navegação · **ID:** `home` · **Rota:** `/` · **Acesso:** Usuário autenticado

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** —  
**Descrição na tela:** Escolha o controle para começar.

**Objetivo.** Ponto de entrada após o login: mostrar somente os módulos liberados para o usuário e levar ao painel de cada um.

**Problema que resolve.** O portal reúne 7 controles independentes; cada pessoa usa só alguns.

**Usuários.**
- Todos os usuários autenticados.

**Requisitos funcionais.**
- **RF-01** Cards de módulo: Devolução a fornecedores, Devolução de clientes, Agendamento de recebimento, Gestão de pessoas e os 3 controles de embalagem (nome editável pelo master).
- **RF-02** Cada card mostra ícone, kicker (ex.: CONTROLE DE EMBALAGENS), nome, descrição curta e contador (ex.: "1.071 ocorrências", "12 produtos").
- **RF-03** Mostrar só os módulos de `user.modulos`; master vê todos.
- **RF-04** Bloco do usuário: "Olá, {nome}", badge do perfil, botões Usuários e permissões (só master) e Sair.
- **RF-05** Se nenhum módulo estiver liberado, mostrar mensagem orientando a falar com o master.
- **RF-06** Rodapé com indicador "Sem dependência de internet · Seus dados ficam neste navegador" (protótipo) ou status do servidor (produção).

**Regras de negócio.**
- **RN-01** Clicar em um card abre a página inicial do módulo (dashboard, agenda, painel ou estoque).
- **RN-02** O último módulo usado fica salvo e é destacado.

**Métricas de sucesso.**
- Tempo até abrir o módulo < 3 s.
- Nenhum card visível sem permissão.

## 2. Schema Prisma (recorte)

Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).

```prisma
enum Perfil {
  MASTER   // gerencia usuários e tem acesso total
  OPERADOR // usa apenas os módulos liberados
}

enum Modulo {
  NFD        // Devolução a fornecedores
  CLI        // Devolução de clientes
  AG         // Agendamento de recebimento
  RH         // Gestão de pessoas
  EMB_1      // Embalagens · slot 1 (padrão: Isopor)
  EMB_2      // Embalagens · slot 2 (padrão: Caixa)
  EMB_3      // Embalagens · slot 3 (padrão: Fita/Etiqueta)
}

model User {
  id           String    @id @default(cuid())
  nome         String    @db.VarChar(80)
  login        String    @unique @db.VarChar(40) // ^[a-z0-9._-]{3,40}$
  passwordHash String    // argon2id (o protótipo usa sha256 x500 + salt)
  perfil       Perfil    @default(OPERADOR)
  modulos      Modulo[]
  ativo        Boolean   @default(true)
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt
  sessions     Session[]
}

model EmbControl {
  slot      Int           @id // 1 | 2 | 3  → Modulo.EMB_1..3
  nome      String        @db.VarChar(40) // renomeável pelo master
  products  EmbProduct[]
  suppliers EmbSupplier[]
  entries   EmbEntry[]
  exits     EmbExit[]
}
```

**Operações de dados.**
- `getSession() → user.modulos`
- `contagens: prisma.nfdOccurrence.count(), prisma.cliReturn.count(), prisma.agSchedule.count({ where: { agendamento: hoje } }), prisma.employee.count({ where: { ativo: true } }), prisma.embProduct.count({ where: { slot } })`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["Login ok"] --> B["Home"]
  B --> C{"Usuário tem módulos?"}
  C -->|"Não"| D["Mensagem: fale com o master"]
  C -->|"Sim"| E["Cards dos módulos liberados"]
  E --> F["NFD → /nfd"]
  E --> G["Clientes → /clientes"]
  E --> H["Agendamento → /agendamento"]
  E --> I["Pessoas → /pessoas"]
  E --> J["Embalagens slot 1, 2, 3 → /embalagens/slot"]
  B --> K{"Perfil master?"}
  K -->|"Sim"| M["Botão Usuários e permissões → /admin/usuarios"]
  B --> N["Sair → encerra sessão → /login"]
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
| `color.brand.tint-100` | #fff1e3 | página |
| `shadow.card-home` | 0 10px 30px #b8520a14 | página |
| `color.brand.accent` | #f58220 | página |
| `radius.xl` | 14px | página |
| `typography.eyebrow` | size: 10px, weight: 700, letterSpacing: 1.7px, transform: uppercase, color: text-muted | página |

**Layout.**
- Fundo branco com borda superior de 8px #f58220; conteúdo centralizado verticalmente.
- Hero: logo 210px, separador laranja curto, h1 "Portal da Logística", lead "Escolha o controle para começar".
- Cards em linha flexível com quebra (até 6 por linha em 1180px); cada card com borda superior 4px laranja e sombra suave.
- Bloco do usuário centralizado abaixo dos cards; rodapé com ponto verde.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Card (como button)` | Card de módulo clicável inteiro |
| `Badge` | Perfil do usuário e contador do módulo |
| `Button` | Usuários e permissões / Sair |
| `Skeleton` | Contadores carregando |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<PackageX />` | `icons/package-x.svg` | Devolução a fornecedores |
| `<Undo2 />` | `icons/undo-2.svg` | Devolução de clientes |
| `<CalendarClock />` | `icons/calendar-clock.svg` | Agendamento de recebimento |
| `<Users />` | `icons/users.svg` | Gestão de pessoas |
| `<Snowflake />` | `icons/snowflake.svg` | Embalagens · Isopor |
| `<Package />` | `icons/package.svg` | Embalagens · Caixa |
| `<Tag />` | `icons/tag.svg` | Embalagens · Fita/Etiqueta |
| `<ShieldCheck />` | `icons/shield-check.svg` | Usuários e permissões |
| `<LogOut />` | `icons/log-out.svg` | Sair |
| `<CircleDot />` | `icons/circle-dot.svg` | Indicador de dados locais/online |

```tsx
import { PackageX, Undo2, CalendarClock, Users, Snowflake, Package, Tag, ShieldCheck, LogOut, CircleDot } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Portal da Logística |
| Subtítulo | Escolha o controle para começar. |
| CTA | Usuários e permissões |
| CTA | Sair |
| Campo · Card NFD | Devolução a fornecedores — Do registro da NFO à coleta. |
| Campo · Card Clientes | Devolução de clientes — Do recebimento ao crédito. |
| Campo · Card Isopor | Caixas de isopor e baterias: estoque, entradas, saídas por região e picking. |
| Estado vazio | Seu usuário ainda não tem nenhum módulo liberado. Fale com o responsável pelo acesso master. |

**Micro‑interações.**
- Hover no card: sobe 2px e reforça a sombra (180ms).
- Card focado por teclado mostra outline laranja; Enter abre.
- Contadores aparecem com fade após carregar.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Operador com 2 módulos vê exatamente 2 cards.
- [ ] Nome renomeado de embalagem aparece no card.
- [ ] Botão Usuários e permissões só para master.
- [ ] Sair invalida a sessão no servidor.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Reconhecer em vez de lembrar | Cada card tem ícone, nome e descrição do que faz. |
| Controle e liberdade | Sair e trocar de controle sempre visíveis. |
| Consistência | Mesma ordem dos módulos na Home e no menu. |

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
Gere a página "Home · Escolha do controle" (rota /) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
