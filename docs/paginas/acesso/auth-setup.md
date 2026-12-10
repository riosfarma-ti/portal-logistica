# Primeiro acesso

> **Módulo:** Acesso e navegação · **ID:** `auth-setup` · **Rota:** `/setup` · **Acesso:** Público, somente quando não existe nenhum usuário

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** —  
**Descrição na tela:** Crie o usuário master. Ele poderá cadastrar e gerenciar os demais usuários.

**Objetivo.** Inicializar o sistema criando o primeiro usuário com perfil MASTER e acesso a todos os módulos.

**Problema que resolve.** Sem um administrador inicial ninguém consegue liberar módulos para a equipe.

**Usuários.**
- Responsável pela logística que instala o portal pela primeira vez.

**Requisitos funcionais.**
- **RF-01** Exibir a tela somente se `User.count() === 0`; caso contrário redirecionar para `/login`.
- **RF-02** Campos: Nome completo, Usuário, Senha, Confirmar senha, checkbox "Mostrar senha".
- **RF-03** Criar o usuário com perfil MASTER, todos os módulos e ativo, e já abrir a sessão.
- **RF-04** Após criar, ir para a Home (`/`).

**Regras de negócio.**
- **RN-01** Usuário: 3 a 40 caracteres, apenas `a-z 0-9 . _ -`, convertido para minúsculas.
- **RN-02** Senha: mínimo 6 caracteres; confirmação deve ser idêntica.
- **RN-03** Hash de senha com argon2id no servidor (nunca trafegar ou guardar a senha pura).
- **RN-04** Operação idempotente: se dois navegadores enviarem ao mesmo tempo, só o primeiro cria (transação com verificação de contagem).

**Fora de escopo.**
- Recuperação de senha por e-mail.

**Métricas de sucesso.**
- Setup concluído em menos de 1 minuto.
- Zero sistemas sem master ativo.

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
- `prisma.user.count()`
- `prisma.user.create({ data: { nome, login, passwordHash, perfil: "MASTER", modulos: [todos] } })`
- `prisma.session.create(...)`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["Abrir o portal"] --> B{"Existe algum usuário?"}
  B -->|"Sim"| L["Redirecionar para /login"]
  B -->|"Não"| C["Tela Primeiro acesso"]
  C --> D["Preencher nome, usuário, senha e confirmação"]
  D --> E{"Validação ok?"}
  E -->|"Não"| F["Mensagem no campo e no alerta do card"] --> D
  E -->|"Sim"| G["Criar usuário MASTER com todos os módulos"]
  G --> H["Abrir sessão"] --> I["Home: escolher controle"]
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
| `typography.label` | size: 12px, weight: 600 | página |

**Layout.**
- Tela cheia com gradiente 135° de #f58220 para #d9620a; card branco centralizado com largura min(420px, 100%), padding 34px 32px.
- Logo de 200px no topo do card, centralizado.
- Form em grade de 1 coluna com gap 14px; botão primário de largura total.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Card` | Card de autenticação |
| `Form + Input + Label` | Campos do master |
| `Checkbox` | Mostrar senha (alterna type dos dois campos) |
| `Button` | Criar acesso master (primário, largura total) |
| `Alert` | Mensagem de erro role="alert" |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<ShieldCheck />` | `icons/shield-check.svg` | Selo do perfil master no título |
| `<Eye />` | `icons/eye.svg` | Mostrar senha |
| `<EyeOff />` | `icons/eye-off.svg` | Ocultar senha |
| `<CircleAlert />` | `icons/circle-alert.svg` | Erro de validação |

```tsx
import { ShieldCheck, Eye, EyeOff, CircleAlert } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Primeiro acesso |
| Subtítulo | Crie o usuário **master**. Ele poderá cadastrar e gerenciar os demais usuários. |
| CTA | Criar acesso master |
| Campo · Usuário | placeholder "ex.: ismael" |
| Campo · Senha | mínimo 6 caracteres |
| Toast de sucesso | Acesso master criado. Bem-vindo(a), {nome}! |
| Erro / validação | As senhas não conferem. |
| Erro / validação | Use de 3 a 40 caracteres: letras, números, ponto, hífen ou sublinhado. |
| Erro / validação | A senha precisa de pelo menos 6 caracteres. |

**Micro‑interações.**
- Foco automático no campo Nome ao abrir.
- Mostrar senha alterna os dois campos ao mesmo tempo.
- Botão mostra spinner e fica desabilitado durante o envio.
- Enter no último campo envia o formulário.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Com usuários existentes, /setup redireciona para /login.
- [ ] Senhas diferentes bloqueiam o envio e focam a confirmação.
- [ ] Usuário com maiúsculas é salvo em minúsculas.
- [ ] Hash gravado é argon2id; senha não aparece em logs.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Confirmação de senha e regras do usuário exibidas antes do envio. |
| Visibilidade do status | Spinner e toast ao concluir. |
| Ajuda e documentação | Subtítulo explica o papel do master. |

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
Gere a página "Primeiro acesso" (rota /setup) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
