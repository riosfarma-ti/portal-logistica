# Login

> **Módulo:** Acesso e navegação · **ID:** `auth-login` · **Rota:** `/login` · **Acesso:** Público

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** —  
**Descrição na tela:** Entre com seu usuário e senha.

**Objetivo.** Autenticar usuários cadastrados e iniciar a sessão com os módulos liberados.

**Problema que resolve.** Os controles têm dados sensíveis (salários, créditos) e precisam de acesso individual e auditável.

**Usuários.**
- Operadores da logística, fiscal, RH e master.

**Requisitos funcionais.**
- **RF-01** Campos Usuário e Senha, checkbox "Mostrar senha" e botão Entrar.
- **RF-02** Em caso de sucesso, criar sessão (cookie httpOnly, SameSite=Lax) e redirecionar para a Home ou para a rota de origem (`?next=`).
- **RF-03** Usuários inativos não entram.
- **RF-04** Nota de rodapé explicando onde os dados ficam.

**Regras de negócio.**
- **RN-01** Mensagem de erro genérica: não revelar se o usuário existe.
- **RN-02** Limitar tentativas: 5 falhas em 10 minutos por login+IP bloqueiam por 10 minutos.
- **RN-03** Sessão expira após 12 horas de inatividade.

**Fora de escopo.**
- SSO / login social.
- Autoatendimento de senha (o master redefine).

**Métricas de sucesso.**
- Taxa de login com sucesso na 1ª tentativa > 90%.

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

model Session {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  expiresAt DateTime
  createdAt DateTime @default(now())

  @@index([userId])
}
```

**Operações de dados.**
- `prisma.user.findUnique({ where: { login } })`
- `argon2.verify(passwordHash, senha)`
- `prisma.session.create(...)`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/login"] --> B["Digitar usuário e senha"]
  B --> C["Entrar"]
  C --> D{"Credenciais válidas e usuário ativo?"}
  D -->|"Não"| E["Usuário ou senha incorretos"] --> B
  D -->|"Bloqueado por tentativas"| F["Aguarde 10 minutos"]
  D -->|"Sim"| G["Criar sessão"]
  G --> H{"Tem ?next e acesso ao módulo?"}
  H -->|"Sim"| I["Abrir rota de origem"]
  H -->|"Não"| J["Home"]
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
| `color.brand.accent` | #f58220 | página |
| `radius.auth` | 18px | página |
| `shadow.auth` | 0 24px 70px #00000044 | página |
| `color.feedback.danger-fg` | #a62727 | página |
| `typography.hint` | size: 11px, weight: 400, color: text-muted | página |

**Layout.**
- Mesmo card do Primeiro acesso: fundo em gradiente laranja, card 420px, logo 200px.
- Nota final em 11px muted.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Card` | Card de login |
| `Input + Label` | Usuário (autocomplete=username) e Senha (current-password) |
| `Checkbox` | Mostrar senha |
| `Button` | Entrar (primário, largura total) |
| `Alert` | Erro de autenticação (role=alert) |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<LogIn />` | `icons/log-in.svg` | Botão Entrar |
| `<Eye />` | `icons/eye.svg` | Mostrar senha |
| `<EyeOff />` | `icons/eye-off.svg` | Ocultar senha |
| `<CircleAlert />` | `icons/circle-alert.svg` | Erro |

```tsx
import { LogIn, Eye, EyeOff, CircleAlert } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Portal da Logística |
| Subtítulo | Entre com seu usuário e senha. |
| CTA | Entrar |
| Campo · Nota | Seu acesso é individual. Não compartilhe sua senha. |
| Erro / validação | Usuário ou senha incorretos. |
| Erro / validação | Usuário desativado. Fale com o responsável pelo acesso master. |
| Erro / validação | Muitas tentativas. Tente de novo em 10 minutos. |

**Micro‑interações.**
- Foco inicial no campo Usuário.
- Ao errar, limpar só a senha e focá-la.
- Caps Lock ativo mostra aviso discreto abaixo da senha.
- Botão desabilitado com spinner durante a verificação.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Login inválido não informa se o usuário existe.
- [ ] Usuário inativo recebe mensagem própria após senha correta.
- [ ] 6ª tentativa falha em 10 min é bloqueada.
- [ ] Cookie de sessão é httpOnly e Secure em produção.
- [ ] ?next com módulo não liberado cai na Home.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Mostrar senha e aviso de Caps Lock. |
| Reconhecer, diagnosticar e recuperar | Mensagens claras com próximo passo (falar com o master). |
| Estética minimalista | Apenas dois campos e uma ação. |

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
Gere a página "Login" (rota /login) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
