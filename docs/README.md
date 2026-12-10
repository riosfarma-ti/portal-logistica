# RIOSFARMA · Portal da Logística — Documentação por página

Documentação gerada a partir do protótipo `RIOSFARMA-Portal-da-Logistica.html` (HTML único, dados em `localStorage`). Cada página do app tem um documento **autocontido** para geração zero‑shot, nas 8 seções pedidas:

1. **PRD**: objetivo, problema, usuários, requisitos (RF), regras (RN), fora de escopo, métricas
2. **Schema Prisma**: recorte com os models e enums da página
3. **Fluxo UX**: diagrama Mermaid
4. **Design Tokens**: tokens globais + os da página, com valores resolvidos
5. **Componentes**: shadcn/ui e compostos do produto
6. **Ícones**: Lucide (React + nome do SVG)
7. **Copy e micro‑interações**: textos pt-BR reais do protótipo + estados
8. **QA e heurísticas**: critérios de aceite, Nielsen e checklist base

Cada página sai em **Markdown** (`.md`) e **JSON** (`.json`, validável por [`_templates/pagina.schema.json`](_templates/pagina.schema.json)).

## Estrutura

```
docs/
├─ README.md                    ← este arquivo
├─ fundacao/
│  ├─ schema.prisma             ← schema completo (PostgreSQL)
│  ├─ design-tokens.json        ← tokens (formato W3C DTCG)
│  ├─ design-tokens.md          ← variáveis CSS shadcn/Tailwind v4 + tabelas
│  ├─ componentes.md            ← instalação shadcn + componentes compostos
│  └─ icones.md                 ← mapa glifo → Lucide
├─ paginas/
│  ├─ INDEX.md                  ← índice das 40 páginas
│  ├─ acesso/  admin/  nfd/  cli/  emb/  ag/  rh/
│  │  └─ <id>.md + <id>.json
├─ _templates/
│  ├─ pagina.template.md        ← modelo em branco
│  └─ pagina.schema.json        ← JSON Schema da saída
└─ _gerador/
   ├─ render.js                 ← gera paginas/** a partir das specs
   ├─ base.js                   ← módulos, tokens globais, checklist base
   └─ paginas/*.js              ← spec de cada página (fonte da verdade)
```

## Páginas (40)

| Módulo | Páginas |
|---|---|
| Acesso | Primeiro acesso · Login · Home |
| Admin | Usuários e permissões |
| NFD (devolução a fornecedores) | Dashboard · Nova ocorrência · Acompanhamento · Gráficos · Motivos e status · Backup |
| Clientes | Dashboard · Nova devolução · Acompanhamento (+ e-mail ao fiscal) · KPIs · Mercadorias c/ vendedores · Gráficos · Cadastros · Backup |
| Embalagens (3 controles: Isopor, Caixa, Fita/Etiqueta) | Estoque · Entradas · Saídas · Produtos · Fornecedores · Backup |
| Agendamento | Agenda · Novo agendamento · Indicadores · Laboratórios e transportadoras · Backup |
| Pessoas | Painel · Colaboradores · Funções · Organograma · Quadro de lotação · Lotações · Aniversariantes · Férias · Jornada · Reajuste anual · Backup |

Lista completa com links: [paginas/INDEX.md](paginas/INDEX.md).

## Como usar (zero‑shot)

Entregue ao gerador **um** arquivo de página (`.md` ou `.json`). Cada documento termina com um prompt sugerido. Stack-alvo: Next.js 15 (App Router) + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma/PostgreSQL. Para gerar o projeto inteiro, comece por `fundacao/` (schema, `globals.css`, `AppShell`) e depois uma página por vez.

## Como regenerar

As specs ficam em `_gerador/paginas/*.js`. Depois de editar uma spec, o schema ou os tokens:

```powershell
node docs/_gerador/render.js
```

O gerador recorta o Prisma por nome de model, resolve os valores dos tokens e falha se um model ou token citado não existir.

## Decisões e premissas

- **Persistência:** o protótipo grava em `localStorage` (`riosfarma.nfd.v2`, `riosfarma.cli.v2`, `riosfarma.agenda.v2`, `riosfarma.pessoas.v1`, `riosfarma.emb.*`, `riosfarma.users.v1`). A documentação assume servidor com PostgreSQL. As páginas de Backup mantêm export/import JSON e CSV para migrar dados do protótipo.
- **Senhas:** o protótipo usa sha256 ×500 com salt no navegador; a especificação pede argon2id no servidor.
- **Textos, listas e regras** (motivos, situações, status do agendamento, tipos de jornada, tolerância de 30 min, regras de experiência, avaliação e férias) foram extraídos do código do protótipo. Itens novos para produção (limite de tentativas de login, desfazer reajuste, criptografia da cópia de RH, exclusão só para master) estão nos RN de cada página e precisam ser validados com a operação.
- **Ícones:** os glifos Unicode do protótipo foram mapeados para Lucide; os SVGs vêm do pacote `lucide-static` (não incluídos aqui).
- **Contraste:** o laranja `#d9620a` com texto branco tem contraste 3,7:1. O checklist base pede `#b8520a` para texto pequeno.
