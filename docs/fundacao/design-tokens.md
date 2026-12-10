# Design Tokens · RIOSFARMA Portal da Logística

Fonte: [design-tokens.json](design-tokens.json), extraído do CSS do protótipo (identidade branco + laranja).

## 1. Variáveis CSS para shadcn/ui (`app/globals.css`, Tailwind v4)

```css
@import "tailwindcss";

:root {
  --radius: 0.875rem;              /* 14px: cards e painéis */

  --background: #faf7f4;
  --foreground: #2b2118;
  --card: #ffffff;
  --card-foreground: #2b2118;
  --popover: #ffffff;
  --popover-foreground: #2b2118;

  --primary: #d9620a;
  --primary-foreground: #ffffff;
  --secondary: #fff1e3;            /* botões secundários, chips */
  --secondary-foreground: #b8520a;
  --muted: #faf6f2;
  --muted-foreground: #75685c;
  --accent: #fff4ea;               /* hover de itens de menu e linhas */
  --accent-foreground: #b8520a;
  --destructive: #a62727;
  --destructive-foreground: #ffffff;

  --border: #eee4da;
  --input: #ddd1c5;
  --ring: #ed9c48;

  --chart-1: #d9620a; --chart-2: #087564; --chart-3: #2f4e7a;
  --chart-4: #a62727; --chart-5: #7a5b00;

  --sidebar: #ffffff;
  --sidebar-foreground: #5b4c40;
  --sidebar-primary: #b8520a;
  --sidebar-primary-foreground: #ffffff;
  --sidebar-accent: #fff1e3;
  --sidebar-accent-foreground: #b8520a;
  --sidebar-border: #eee4da;
  --sidebar-ring: #ed9c48;

  /* extensões do produto */
  --brand-accent: #f58220;
  --brand-hover: #b8520a;
  --success: #087564;  --success-bg: #e4f4ef;  --success-fg: #096653;
  --warning-bg: #fff0df; --warning-fg: #98500b;
  --danger-bg: #fde8e8;  --danger-fg: #a62727;
  --notice-bg: #fff8ef;  --notice-border: #f0c99d; --notice-fg: #7d4b17;
  --info-bg: #e8eef8;    --info-fg: #2f4e7a;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-brand-accent: var(--brand-accent);
  --color-success: var(--success);
  --color-success-bg: var(--success-bg);
  --color-success-fg: var(--success-fg);
  --color-warning-bg: var(--warning-bg);
  --color-warning-fg: var(--warning-fg);
  --color-danger-bg: var(--danger-bg);
  --color-danger-fg: var(--danger-fg);
  --color-notice-bg: var(--notice-bg);
  --color-notice-border: var(--notice-border);
  --color-notice-fg: var(--notice-fg);
  --font-sans: "Segoe UI", Inter, Arial, sans-serif;
  --radius-sm: 7px; --radius-md: 8px; --radius-lg: 10px; --radius-xl: 14px;
}

@media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
```

## 2. Cores

| Token | Hex | Uso |
|---|---|---|
| brand.primary | `#d9620a` | Botão primário, números de métricas, 1ª coluna de tabela |
| brand.primary-hover | `#b8520a` | Hover do primário, item ativo do menu |
| brand.accent | `#f58220` | Borda inferior do header (3px), barra lateral do item ativo, cards da home |
| brand.tint-100 | `#fff1e3` | Fundo de ícones (feature-icon, metric-mark, step) |
| neutral.background | `#faf7f4` | Fundo do app |
| neutral.border | `#eee4da` | Bordas de card, tabela, separadores |
| neutral.text / text-muted | `#2b2118` / `#75685c` | Texto principal / secundário |
| feedback.success | `#e4f4ef` / `#096653` | Badge "autorizado", "Regularizado", "Entregue" |
| feedback.warning | `#fff0df` / `#98500b` | Badge padrão, "Pendente", "Aguardando" |
| feedback.danger | `#fde8e8` / `#a62727` | Erros, "Vencidas", "Sem estoque", "Não compareceu" |

Contraste (WCAG AA): `#d9620a` sobre branco = 3,7:1. Use-o para texto ≥ 18,66px bold (métricas, botões com texto bold 14px precisam de `#b8520a`, 4,6:1). Regra: **texto pequeno em laranja usa `primary-hover` (#b8520a)**.

## 3. Tipografia

| Estilo | Tamanho / peso | Tailwind |
|---|---|---|
| h1 da página | 30px / 700, tracking -0.7px, lh 1.2 | `text-[30px] font-bold tracking-[-0.7px] leading-tight` |
| h2 de painel | 16px / 700 | `text-base font-bold` |
| Eyebrow | 10px / 700, tracking 1.7px, caixa alta, muted | `text-[10px] font-bold tracking-[1.7px] uppercase text-muted-foreground` |
| Corpo | 14px / 400, lh 1.5 | `text-sm` |
| Label | 12px / 600 | `text-xs font-semibold` |
| Dica (hint) | 11px / 400, muted | `text-[11px] text-muted-foreground` |
| Métrica | 32px / 700, primary | `text-[32px] font-bold text-primary` |
| Cabeçalho de tabela | 10px / 700, caixa alta, tracking .5px | `text-[10px] font-bold uppercase tracking-wide` |

## 4. Espaçamento e layout

- Escala (px): 4 · 6 · 8 · 10 · 12 · 14 · 16 · 18 · 20 · 22 · 24 · 26 · 34 · 36 · 45.
- Sidebar fixa de 250px; header de 84px com borda inferior laranja de 3px; `main` com máx. 1600px e padding 34px/36px.
- Grade de formulário: 2 colunas com gap 20px (`grid-cols-2 gap-5`); grades de 3 e 4 colunas com gap 18px.
- Painel: padding 24px, raio 14px, margem inferior 22px. Métricas: grade de 3 colunas, gap 16px.
- Input: altura mínima 43px, raio 7px, padding 11px 12px.
- Breakpoints: 1100px (grades de 4 colunas viram 2), 1000px, 760px (1 coluna; sidebar vira menu).

## 5. Raio, sombra e movimento

- Raio: 7 (input) · 8 (botão) · 10 (aviso, card de dia) · 14 (card/painel) · 16 (dialog) · 18 (card de login) · 20 (pill/badge).
- Sombras: dialog `0 20px 80px #2a160550`; cards da home `0 10px 30px #b8520a14`.
- Movimento: transições de 180ms em fundo e transform; pressionar = `translateY(1px)`; desligar com `prefers-reduced-motion`.
