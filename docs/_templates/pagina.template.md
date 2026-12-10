# {Título da página}

> **Módulo:** {módulo} · **ID:** `{id}` · **Rota:** `{rota}` · **Acesso:** {quem acessa}
> **Menu:** {glifo} {rótulo do menu}

## 1. PRD

**Eyebrow:** {EYEBROW EM CAIXA ALTA}
**Descrição na tela:** {texto abaixo do h1}

**Objetivo.** {o que a página permite fazer, em uma frase}

**Problema que resolve.** {dor atual}

**Usuários.**
- {persona}

**Requisitos funcionais.**
- **RF-01** {requisito verificável}

**Regras de negócio.**
- **RN-01** {regra, com fórmula quando houver}

**Fora de escopo.**
- {o que não fazer}

**Métricas de sucesso.**
- {métrica}

## 2. Schema Prisma (recorte)

```prisma
// models e enums usados pela página, copiados de fundacao/schema.prisma
```

**Operações de dados.**
- `prisma.{model}.{operação}(...)`

## 3. Fluxo UX

```mermaid
flowchart TD
  A["Entrada"] --> B{"Decisão?"}
  B -->|"Sim"| C["Ação"]
  B -->|"Não"| D["Alternativa"]
```

## 4. Design Tokens

| Token | Valor | Escopo |
|---|---|---|
| `color.brand.primary` | #d9620a | global |

**Layout.**
- {grade, colunas, ordem dos blocos}

## 5. Componentes (shadcn/ui)

| Componente | Uso nesta página |
|---|---|
| `Card` | {uso} |

## 6. Ícones (Lucide)

| React | SVG (lucide-static) | Uso |
|---|---|---|
| `<Plus />` | `icons/plus.svg` | {uso} |

## 7. Copy e micro‑interações

| Elemento | Texto |
|---|---|
| Título (h1) | {texto} |
| CTA | {texto} |
| Estado vazio | {texto} |
| Toast de sucesso | {texto} |
| Erro / validação | {texto} |
| Confirmação | {texto} |

**Micro‑interações.**
- {gatilho → resposta, duração}

## 8. QA e heurísticas

**Critérios de aceite desta página.**
- [ ] {teste verificável}

**Heurísticas de Nielsen aplicadas.**

| Heurística | Como a página atende |
|---|---|
| {heurística} | {aplicação} |

**Checklist base (todas as páginas).** ver `_gerador/base.js → qaBase`
