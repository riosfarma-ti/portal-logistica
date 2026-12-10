// Gera docs/paginas/<modulo>/<id>.md e .json a partir de _gerador/paginas/*.js
// Uso: node docs/_gerador/render.js
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'paginas');
const tokens = JSON.parse(fs.readFileSync(path.join(ROOT, 'fundacao/design-tokens.json'), 'utf8'));
const prismaSrc = fs.readFileSync(path.join(ROOT, 'fundacao/schema.prisma'), 'utf8');
const base = require('./base');

// ---------- Prisma: blocos por nome ----------
const blocks = {};
for (const m of prismaSrc.matchAll(/^(model|enum)\s+(\w+)\s*\{[\s\S]*?^\}/gm)) blocks[m[2]] = m[0];
function prismaFor(names) {
  const want = new Set(names);
  // inclui enums referenciados pelos models escolhidos
  for (const n of names) {
    const b = blocks[n];
    if (!b) throw new Error('Model/enum inexistente no schema: ' + n);
    for (const line of b.split('\n').slice(1)) {
      const t = (line.trim().split(/\s+/)[1] || '').replace(/[\[\]?]/g, '');
      if (blocks[t] && blocks[t].startsWith('enum')) want.add(t);
    }
  }
  const ordered = Object.keys(blocks).filter(k => want.has(k));
  return ordered.map(k => blocks[k]).join('\n\n');
}

// ---------- Tokens: resolver caminhos "color.brand.primary" ----------
function tok(p) {
  let v = p.split('.').reduce((o, k) => (o == null ? undefined : o[k]), tokens);
  if (v === undefined) throw new Error('Token inexistente: ' + p);
  if (v && typeof v === 'object' && '$value' in v) v = v.$value;
  if (v && typeof v === 'object' && v.bg && v.fg) v = `bg ${v.bg.$value} · fg ${v.fg.$value}`;
  if (Array.isArray(v)) v = `bg ${v[0]} · fg ${v[1]}`;
  if (v && typeof v === 'object') v = Object.entries(v).filter(([k]) => !k.startsWith('$')).map(([k, x]) => `${k}: ${x}`).join(', ');
  return String(v);
}
const kebab = s => s.replace(/([a-z])([A-Z0-9])/g, '$1-$2').replace(/([A-Z])([A-Z][a-z])/g, '$1-$2').toLowerCase();

// ---------- Render ----------
function table(head, rows) {
  const esc = c => String(c).replace(/\|/g, '\\|').replace(/\n/g, '<br>');
  return ['| ' + head.join(' | ') + ' |', '|' + head.map(() => '---').join('|') + '|', ...rows.map(r => '| ' + r.map(esc).join(' | ') + ' |')].join('\n');
}
const list = a => (a || []).map(x => '- ' + x).join('\n');
const num = (pfx, a) => (a || []).map((x, i) => `- **${pfx}-${String(i + 1).padStart(2, '0')}** ${x}`).join('\n');

function toJson(p) {
  return {
    $schema: '../../_templates/pagina.schema.json',
    id: p.id, modulo: p.modulo, moduloNome: base.modulos[p.modulo].nome, rota: p.rota,
    acesso: p.acesso || base.modulos[p.modulo].acesso,
    navegacao: p.nav || null,
    prd: { titulo: p.titulo, eyebrow: p.eyebrow, descricao: p.descricao, ...p.prd },
    dados: { models: p.models, prisma: prismaFor(p.models), operacoes: p.operacoes || [] },
    fluxoUX: { mermaid: p.fluxo.trim() },
    designTokens: {
      globais: base.tokensGlobais.map(t => ({ token: t, valor: tok(t) })),
      pagina: (p.tokens || []).map(t => ({ token: t, valor: tok(t) }))
    },
    layout: p.layout || [],
    componentes: (p.componentes || []).map(([nome, uso]) => ({ nome, uso })),
    icones: (p.icones || []).map(([nome, uso]) => ({ lucide: nome, svg: kebab(nome), uso })),
    copy: p.copy,
    microInteracoes: p.micro || [],
    qa: { especificos: p.qa || [], heuristicas: (p.heuristicas || []).map(([h, a]) => ({ heuristica: h, aplicacao: a })), base: base.qaBase },
  };
}

function toMd(p) {
  const j = toJson(p);
  const c = p.copy || {};
  const L = [];
  L.push(`# ${p.titulo}`);
  L.push('');
  L.push(`> **Módulo:** ${j.moduloNome} · **ID:** \`${p.id}\` · **Rota:** \`${p.rota}\` · **Acesso:** ${j.acesso}`);
  if (p.nav) L.push(`> **Menu:** ${p.nav}`);
  L.push('');
  L.push('Documento autocontido para geração zero‑shot desta página. Fundação comum: [tokens](../../fundacao/design-tokens.md) · [componentes](../../fundacao/componentes.md) · [ícones](../../fundacao/icones.md) · [schema completo](../../fundacao/schema.prisma).');
  L.push('');
  L.push('## 1. PRD');
  L.push('');
  L.push(`**Eyebrow:** ${p.eyebrow}  `);
  L.push(`**Descrição na tela:** ${p.descricao}`);
  L.push('');
  L.push(`**Objetivo.** ${p.prd.objetivo}`);
  L.push('');
  L.push(`**Problema que resolve.** ${p.prd.problema}`);
  L.push('');
  L.push('**Usuários.**');
  L.push(list(p.prd.usuarios));
  L.push('');
  L.push('**Requisitos funcionais.**');
  L.push(num('RF', p.prd.requisitos));
  L.push('');
  L.push('**Regras de negócio.**');
  L.push(num('RN', p.prd.regras));
  if (p.prd.naoObjetivos && p.prd.naoObjetivos.length) { L.push(''); L.push('**Fora de escopo.**'); L.push(list(p.prd.naoObjetivos)); }
  L.push('');
  L.push('**Métricas de sucesso.**');
  L.push(list(p.prd.metricas));
  L.push('');
  L.push('## 2. Schema Prisma (recorte)');
  L.push('');
  L.push('Models usados por esta página. Relações com models fora do recorte (e o `datasource`/`generator`) estão no [schema completo](../../fundacao/schema.prisma).');
  L.push('');
  L.push('```prisma');
  L.push(j.dados.prisma);
  L.push('```');
  if (j.dados.operacoes.length) { L.push(''); L.push('**Operações de dados.**'); L.push(list(j.dados.operacoes.map(o => '`' + o + '`'))); }
  L.push('');
  L.push('## 3. Fluxo UX');
  L.push('');
  L.push('```mermaid');
  L.push(j.fluxoUX.mermaid);
  L.push('```');
  L.push('');
  L.push('## 4. Design Tokens');
  L.push('');
  L.push(table(['Token', 'Valor', 'Escopo'], [...j.designTokens.globais.map(t => ['`' + t.token + '`', t.valor, 'global']), ...j.designTokens.pagina.map(t => ['`' + t.token + '`', t.valor, 'página'])]));
  if (j.layout.length) { L.push(''); L.push('**Layout.**'); L.push(list(j.layout)); }
  L.push('');
  L.push('## 5. Componentes (shadcn/ui)');
  L.push('');
  L.push(table(['Componente', 'Uso nesta página'], j.componentes.map(x => ['`' + x.nome + '`', x.uso])));
  L.push('');
  L.push('## 6. Ícones (Lucide)');
  L.push('');
  L.push(table(['React', 'SVG (lucide-static)', 'Uso'], j.icones.map(x => ['`<' + x.lucide + ' />`', '`icons/' + x.svg + '.svg`', x.uso])));
  L.push('');
  L.push('```tsx');
  L.push('import { ' + [...new Set(j.icones.map(x => x.lucide))].join(', ') + ' } from "lucide-react";');
  L.push('```');
  L.push('');
  L.push('## 7. Copy e micro‑interações');
  L.push('');
  const copyRows = [];
  if (c.titulo) copyRows.push(['Título (h1)', c.titulo]);
  if (c.subtitulo) copyRows.push(['Subtítulo', c.subtitulo]);
  (c.ctas || []).forEach(x => copyRows.push(['CTA', x]));
  (c.campos || []).forEach(([k, v]) => copyRows.push(['Campo · ' + k, v]));
  if (c.vazio) copyRows.push(['Estado vazio', c.vazio]);
  (c.sucesso || []).forEach(x => copyRows.push(['Toast de sucesso', x]));
  (c.erros || []).forEach(x => copyRows.push(['Erro / validação', x]));
  (c.confirmacoes || []).forEach(x => copyRows.push(['Confirmação', x]));
  L.push(table(['Elemento', 'Texto'], copyRows));
  L.push('');
  L.push('**Micro‑interações.**');
  L.push(list(j.microInteracoes));
  L.push('');
  L.push('## 8. QA e heurísticas');
  L.push('');
  L.push('**Critérios de aceite desta página.**');
  L.push((p.qa || []).map(x => '- [ ] ' + x).join('\n'));
  L.push('');
  L.push('**Heurísticas de Nielsen aplicadas.**');
  L.push(table(['Heurística', 'Como a página atende'], j.qa.heuristicas.map(x => [x.heuristica, x.aplicacao])));
  L.push('');
  L.push('**Checklist base (todas as páginas).**');
  L.push(base.qaBase.map(x => '- [ ] ' + x).join('\n'));
  L.push('');
  L.push('---');
  L.push('');
  L.push('### Prompt zero‑shot sugerido');
  L.push('');
  L.push('```text');
  L.push(`Gere a página "${p.titulo}" (rota ${p.rota}) em Next.js 15 App Router + TypeScript + Tailwind v4 + shadcn/ui + lucide-react + Prisma.`);
  L.push('Siga exatamente este documento: requisitos RF/RN, recorte do schema Prisma, fluxo Mermaid, tokens, componentes, ícones e textos (pt-BR).');
  L.push('Use Server Actions para escrita, validação com zod, toasts com sonner e estados de carregando/vazio/erro. Entregue: page.tsx, componentes da página e actions.ts.');
  L.push('```');
  L.push('');
  return L.join('\n');
}

// ---------- Main ----------
const files = fs.readdirSync(path.join(__dirname, 'paginas')).filter(f => f.endsWith('.js')).sort();
const all = files.flatMap(f => require('./paginas/' + f));
const ids = new Set();
fs.rmSync(OUT, { recursive: true, force: true });
for (const p of all) {
  if (ids.has(p.id)) throw new Error('ID duplicado: ' + p.id);
  ids.add(p.id);
  const dir = path.join(OUT, p.modulo);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, p.id + '.md'), toMd(p));
  fs.writeFileSync(path.join(dir, p.id + '.json'), JSON.stringify(toJson(p), null, 2) + '\n');
}

// Índice
const byMod = {};
all.forEach(p => (byMod[p.modulo] = byMod[p.modulo] || []).push(p));
const idx = ['# Índice de páginas', '', `${all.length} páginas, cada uma com \`.md\` e \`.json\` (mesmo conteúdo).`, ''];
for (const [m, ps] of Object.entries(byMod)) {
  idx.push(`## ${base.modulos[m].nome}`, '');
  idx.push(table(['Página', 'ID', 'Rota', 'Markdown', 'JSON'], ps.map(p => [p.titulo, '`' + p.id + '`', '`' + p.rota + '`', `[md](${m}/${p.id}.md)`, `[json](${m}/${p.id}.json)`])));
  idx.push('');
}
fs.writeFileSync(path.join(OUT, 'INDEX.md'), idx.join('\n'));
console.log('OK:', all.length, 'páginas geradas em', OUT);
