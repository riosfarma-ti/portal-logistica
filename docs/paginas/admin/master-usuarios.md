# Usuários e permissões

> **Módulo:** Administração · **ID:** `master-usuarios` · **Rota:** `/admin/usuarios` · **Acesso:** Somente perfil MASTER

Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).

## 1. PRD

**Eyebrow:** ACESSO MASTER  
**Descrição na tela:** Cadastre quem pode usar o sistema e defina o perfil e os módulos de cada pessoa.

**Objetivo.** Permitir ao master criar, editar, desativar usuários, redefinir senhas e liberar módulos.

**Problema que resolve.** Cada área deve ver só os controles que usa; o acesso precisa ser revogável sem apagar histórico.

**Usuários.**
- Master (gestor da logística).

**Requisitos funcionais.**
- **RF-01** Métricas: Usuários cadastrados, Masters ativos, Operadores ativos.
- **RF-02** Formulário (passo 1): Nome completo, Usuário (login), Senha inicial, Perfil (Operador/Master) e checkboxes de Módulos liberados (7).
- **RF-03** Lista (passo 2): nome, login, perfil, módulos, situação e ações Editar, Redefinir senha, Ativar/Desativar.
- **RF-04** Editar carrega o formulário com "Cancelar edição"; login não é editável.
- **RF-05** Master tem todos os módulos automaticamente (checkboxes desabilitados e marcados).

**Regras de negócio.**
- **RN-01** Login único, regex ^[a-z0-9._-]{3,40}$.
- **RN-02** Senha inicial mínima de 6 caracteres; ao redefinir, sessões do usuário são encerradas.
- **RN-03** Marcar pelo menos um módulo para operador.
- **RN-04** Deve existir sempre pelo menos um master ativo.
- **RN-05** O master não pode retirar o próprio perfil master nem se desativar.
- **RN-06** Usuários não são excluídos, apenas desativados (preserva autoria do histórico).

**Métricas de sucesso.**
- 0 incidentes de acesso indevido.
- Liberação de módulo em menos de 30 s.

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
- `prisma.user.findMany({ orderBy: { nome: "asc" } })`
- `prisma.user.create / update`
- `prisma.session.deleteMany({ where: { userId } }) ao redefinir senha ou desativar`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["/admin/usuarios"] --> B{"Perfil master?"}
  B -->|"Não"| X["Home com aviso de acesso negado"]
  B -->|"Sim"| C["Métricas + formulário + lista"]
  C --> D["Cadastrar usuário"]
  D --> E{"Login válido e único, senha com 6 ou mais caracteres, módulo marcado?"}
  E -->|"Não"| F["Erro no campo"] --> D
  E -->|"Sim"| G["Criar usuário"] --> C
  C --> H["Editar"] --> I{"Mantém um master ativo e não rebaixa a si mesmo?"}
  I -->|"Não"| J["Toast de erro"]
  I -->|"Sim"| K["Salvar alterações"] --> C
  C --> L["Redefinir senha"] --> M["Dialog com nova senha"] --> N["Encerrar sessões do usuário"] --> C
  C --> O["Desativar"] --> P["Confirmar"] --> C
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
| `color.feedback.success-bg` | #e4f4ef | página |
| `color.feedback.danger-bg` | #fde8e8 | página |
| `color.brand.tint-200` | #ffe1c6 | página |
| `typography.metric` | size: 32px, lineHeight: 1.2, weight: 700, color: brand.primary | página |
| `layout.input-min-height` | 43px | página |

**Layout.**
- PageHeader + MetricGrid de 3.
- StepPanel 1 com form-grid de 2 colunas; fieldset de módulos em linha flexível com gap 18px.
- StepPanel 2 com DataTable.

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Card` | MetricCard e StepPanel |
| `Form, Input, Label, Select` | Dados do usuário e perfil |
| `Checkbox` | Módulos liberados (fieldset/legend) |
| `Table` | Usuários cadastrados |
| `Badge` | Perfil (master/operador) e situação (ativo/inativo) |
| `Dialog` | Redefinir senha |
| `AlertDialog` | Desativar usuário |
| `Sonner` | Toasts |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<ShieldCheck />` | `icons/shield-check.svg` | Eyebrow / perfil master |
| `<UserPlus />` | `icons/user-plus.svg` | Cadastrar usuário |
| `<Pencil />` | `icons/pencil.svg` | Editar |
| `<KeyRound />` | `icons/key-round.svg` | Redefinir senha |
| `<UserX />` | `icons/user-x.svg` | Desativar |
| `<UserCheck />` | `icons/user-check.svg` | Reativar |

```tsx
import { ShieldCheck, UserPlus, Pencil, KeyRound, UserX, UserCheck } from "lucide-react";
```

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | Usuários e permissões |
| Subtítulo | Cadastre quem pode usar o sistema e defina o perfil e os módulos de cada pessoa. |
| CTA | Cadastrar usuário |
| CTA | Salvar alterações |
| CTA | Cancelar edição |
| CTA | Redefinir senha |
| CTA | Desativar |
| CTA | Reativar |
| Campo · Usuário (login) | placeholder "ex.: maria.silva" · dica "Letras, números, ponto, hífen ou sublinhado." |
| Campo · Senha inicial | dica "Mínimo de 6 caracteres. Depois o master pode redefinir." |
| Campo · Perfil | "Operador · usa os módulos liberados" / "Master · gerencia usuários e tem acesso total" |
| Toast de sucesso | Usuário {nome} cadastrado. |
| Toast de sucesso | Alterações salvas. |
| Toast de sucesso | Senha redefinida. A pessoa deverá entrar novamente. |
| Erro / validação | Informe o nome. |
| Erro / validação | Marque pelo menos um módulo para este usuário. |
| Erro / validação | Esse usuário já existe. |
| Erro / validação | É preciso manter pelo menos um usuário master ativo. |
| Erro / validação | Você não pode retirar o seu próprio acesso master. |
| Confirmação | Desativar {nome}? A pessoa perde o acesso agora; o histórico continua. |

**Micro‑interações.**
- Ao escolher Master, os checkboxes de módulo ficam marcados e desabilitados.
- Ao entrar em edição, o formulário rola para o topo e o título muda para "Editar usuário".
- Linha recém-salva pisca em laranja claro por 1,2 s.

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] Operador acessando /admin/usuarios é redirecionado.
- [ ] Último master ativo não pode ser rebaixado/desativado.
- [ ] Login duplicado bloqueado (case-insensitive).
- [ ] Redefinir senha derruba as sessões abertas do usuário.
- [ ] Nomes dos controles de embalagem refletem EmbControl.nome.

**Heurísticas de Nielsen aplicadas.**
| Heurística | Como a página atende |
|---|---|
| Prevenção de erros | Regras do último master e autoexclusão validadas antes de salvar. |
| Controle e liberdade | Desativar em vez de excluir; reativação possível. |
| Visibilidade do status | Métricas de masters/operadores ativos sempre no topo. |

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
Gere a página "Usuários e permissões" (rota /admin/usuarios) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.
Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).
Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.
```
