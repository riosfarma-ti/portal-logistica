// Inclui o sistema "Gestão de Estoque e Pulmão" (HTML independente) como módulo do portal.
//
// Uso: node scripts/pulmao/integrar.js "<RIOSFARMA_Estoque_Pulmao_master.html>" ["<protótipo do portal>"]
//
// O que faz:
//  - aproveita o código de cálculo, importação e telas do sistema (js/domain, js/import, js/ui, js/pages);
//  - troca login, banco (IndexedDB), nuvem própria e estrutura de tela pelos adaptadores de scripts/pulmao/adaptadores;
//  - isola o visual (CSS) dentro de .pul para não alterar os outros módulos;
//  - acrescenta no protótipo: cartão da tela inicial, menu, seção, permissão "pul" e as bibliotecas SheetJS/PDF.js.
// Pode ser executado de novo com uma versão nova do sistema: os blocos anteriores são substituídos.
// Não copia contas, senhas nem dados: o arquivo original não tem dados de estoque embutidos.
const fs = require('fs');
const path = require('path');

const SRC = process.argv[2];
const DEST = path.resolve(process.argv[3] || 'E:/Projeto de IA/RIOSFARMA-Portal-da-Logistica.html');
if (!SRC) { console.error('Informe o arquivo do Estoque e Pulmão.'); process.exit(1); }
const ADP = path.join(__dirname, 'adaptadores');

const src = fs.readFileSync(SRC, 'utf8');
let html = fs.readFileSync(DEST, 'utf8');
const fail = (m) => { console.error('ERRO: ' + m); process.exit(1); };

/* ---------------- 1) módulos do sistema ---------------- */
const marks = [...src.matchAll(/\/\* (js\/[\w/.-]+) \*\//g)];
if (!marks.length) fail('módulos js/... não encontrados no arquivo do Estoque e Pulmão');
const mods = {};
marks.forEach((m, i) => {
  const next = i + 1 < marks.length ? marks[i + 1].index : Infinity;
  const end = Math.min(next, src.indexOf('</script>', m.index));
  mods[m[1]] = src.slice(m.index, end).replace(/<\/script>\s*<script[^>]*>\s*$/, '').trimEnd();
});
const need = (n) => { if (!mods[n]) fail('módulo ' + n + ' não encontrado'); return mods[n]; };
function edit(name, code, pairs) {
  for (const [a, b] of pairs) {
    const n = code.split(a).length - 1;
    if (n !== 1) fail(`${name}: esperava 1 ocorrência de «${a.slice(0, 70)}», achei ${n}`);
    code = code.replace(a, () => b);
  }
  return code;
}
const ns = (code) => code.split('(g.RF = g.RF || {})').join('(g.PRF = g.PRF || {})');
const adapter = (f) => fs.readFileSync(path.join(ADP, f), 'utf8');
const comum = (f) => fs.readFileSync(path.join(__dirname, '..', 'comum', f), 'utf8');

const ORDER = [
  'js/core/util.js', '@shims.js', 'js/domain/physical.js', 'js/domain/suggestions.js', 'js/domain/analysis.js', 'js/domain/lookup.js',
  '@db.js', 'js/core/migrate.js', 'js/core/store.js', 'js/core/vendor.js',
  'js/import/mapping.js', 'js/import/validate.js', 'js/import/readers.js',
  'js/ui/dom.js', 'js/ui/table.js', 'js/ui/map.js', '@layout.js',
  'js/pages/common.js', '@doca.js', 'js/import/review.js', 'js/pages/dashboard.js', 'js/pages/alerts.js', 'js/pages/products.js', 'js/pages/map.js',
  'js/pages/empties.js', 'js/pages/irregular.js', 'js/pages/lots.js', 'js/pages/validity.js', 'js/pages/fixed.js', 'js/pages/controlled.js',
  'js/pages/imports.js', 'js/pages/settings.js', '@backup.js', '@wms-dados.js', '@wms.js', '@portal.js',
];
// fora: auth.js, cloud.js e theme.js (shims.js), db.js (adaptador), layout.js (adaptador), mobile.js e moves.js (coletor),
// pages/cloud.js (nuvem própria) e app.js (inicialização com conta fixa).
const SKIP = ['js/core/auth.js', 'js/core/cloud.js', 'js/core/theme.js', 'js/core/db.js', 'js/ui/layout.js', 'js/ui/mobile.js', 'js/pages/moves.js', 'js/pages/cloud.js', 'js/app.js'];
for (const k of Object.keys(mods)) if (!ORDER.includes(k) && !SKIP.includes(k)) fail('módulo novo não previsto: ' + k + ' (atualize ORDER ou SKIP)');

const PATCH = {
  'js/pages/products.js': [
    ['        <div id="t"></div>', '        <div id="doca"></div>\n        <div id="t"></div>'],
    ["      bindAddrLinks(el);", "      bindAddrLinks(el);\n      RF.doca.montar(el.querySelector('#doca'), el.querySelector('#t'), an, params);"],
  ],
  'js/core/migrate.js': [[/const STANDARD_ACCOUNT = \{[^}]*\};/, "const STANDARD_ACCOUNT = { salt: '', hash: '' };"]],
  'js/core/store.js': [
    // a atualização do WMS mantém as marcas das sugestões; só uma planilha nova as zera
    ["const importRef = () => (state.lastImport ? state.lastImport.data : '');", "const importRef = () => (state.lastImport ? state.lastImport.refMarcas || state.lastImport.data : '');"],
    ["      if (!Array.isArray(obj.kv.users) || !obj.kv.users.length) throw new Error('Backup sem contas de acesso.');\n", ''],
    ["      for (const u of obj.kv.users) if (!u.username || !u.salt || !u.hash) throw new Error('Backup com conta de acesso inválida.');\n", ''],
    ["      if (!m.users.length) throw new Error('Backup antigo sem contas de acesso válidas.');\n", ''],
    ["usuarios: obj.kv.users.length,", 'usuarios: 0,'],
    ["        t.put('kv', RF.migrate.normalizeUsers(d.kv.users), 'users');\n", ''],
    ["        t.put('kv', m.users, 'users');\n", ''],
    ["        for (const [k, v] of Object.entries(d.kv)) t.put('kv', v, k);", "        for (const [k, v] of Object.entries(d.kv)) if (k !== 'users') t.put('kv', v, k);"],
  ],
  'js/ui/dom.js': [
    ["box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }", "box.setAttribute('aria-live', 'polite'); RF.layout.layer().appendChild(box); }"],
    ['      document.body.appendChild(back);', '      RF.layout.layer().appendChild(back);'],
    ["area.id = 'print-area'; document.body.appendChild(area); }", "area.id = 'print-area'; area.className = 'pul'; document.body.appendChild(area); }"],
  ],
};

const codigos = {};
let js = '';
for (const item of ORDER) {
  let code;
  if (item.startsWith('@')) code = item === '@portal.js' ? PORTAL_JS() : item === '@doca.js' ? ns(comum('doca.js')) : adapter(item.slice(1));
  else {
    code = ns(need(item));
    for (const [a, b] of PATCH[item] || []) {
      if (a instanceof RegExp) { if (!a.test(code)) fail(item + ': padrão não encontrado ' + a); code = code.replace(a, b); }
      else code = edit(item, code, [[a, b]]);
    }
  }
  if (!item.startsWith('@') && /\bg\.RF\b/.test(code)) fail(item + ': ainda usa g.RF');
  codigos[item] = code.trim();
  js += '\n' + code.trim() + '\n';
}
// o serviço local do WMS usa este mesmo código para gravar o estoque pedido pelos coletores
const SERVICO = path.join(__dirname, '..', '..', 'mcp', 'sqlserver');
if (fs.existsSync(SERVICO)) {
  const partes = ['js/core/util.js', 'js/domain/physical.js', 'js/domain/lookup.js', '@db.js', 'js/import/mapping.js', 'js/import/validate.js', '@doca.js', '@wms-dados.js'];
  fs.writeFileSync(path.join(SERVICO, 'portal-dados.js'), '// GERADO por scripts/pulmao/integrar.js. Não edite aqui.\n' + partes.map((p) => codigos[p]).join('\n\n') + '\n');
}
if (/Master@|'master'/.test(js)) fail('sobrou referência à conta master do sistema original');
if (js.includes('</script')) fail('o código contém </script>');
new (require('vm').Script)(js); // confere a sintaxe

function PORTAL_JS() {
  return `/* Portal — Estoque e Pulmão: ligação com a tela inicial do portal. */
(function (g) {
  'use strict';
  const RF = g.PRF;
  g.RF = g.RF || {};
  g.RF.pul = {
    go: (k, p) => RF.router.go(k || 'dashboard', p),
    paintHome() { const el = document.getElementById('home-pul-count'); if (el) el.textContent = RF.layout.homeSummary(); },
  };
})(window);`;
}

/* ---------------- 2) CSS isolado em .pul ---------------- */
const css0 = (() => {
  const a = src.indexOf('<style>');
  const b = src.indexOf('</style>', a);
  if (a < 0 || b < 0 || a > src.indexOf('<body')) fail('CSS do sistema não encontrado');
  return src.slice(a + 7, b);
})();
const DROP = [/\[data-theme="escuro"\]/, /\bbody\.(is-mobile|is-login|is-app|kb-open|menu-open)\b/, /(^|[\s>+~,(])\.(topbar|sidebar|tabbar|login|login-card|login-brand|login-note|login-msg|skip|brand|user-chip|menu-btn|addr-go|addr-list|top-actions|cloud-chip|boot-error|booting)\b/, /#app\b/, /^html\b/];
function splitTop(sel) {
  const out = []; let d = 0, cur = '';
  for (const ch of sel) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; }
  out.push(cur); return out.map((s) => s.trim()).filter(Boolean);
}
function scopeSel(head) {
  const out = [];
  for (let s of splitTop(head)) {
    if (DROP.some((re) => re.test(s))) continue;
    if (/^body\.printing\b/.test(s) || /^#print-area\b/.test(s)) { out.push(s); continue; }
    if (s === ':root' || s === '[data-theme="vivo"]' || s === 'body') { out.push('.pul'); continue; }
    s = s.replace(/#content\b/g, '#pul-content');
    out.push('.pul ' + s);
  }
  return [...new Set(out)].join(', ');
}
function walk(css) {
  let out = '', i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i);
    if (open < 0) break;
    const head = css.slice(i, open).trim();
    let d = 1, j = open + 1;
    while (j < css.length && d) { if (css[j] === '{') d++; else if (css[j] === '}') d--; j++; }
    const body = css.slice(open + 1, j - 1);
    if (/^@(media|supports)/.test(head)) { const inner = walk(body); if (inner.trim()) out += `${head}{${inner}}\n`; }
    else if (head.startsWith('@')) out += `${head}{${body}}\n`;
    else { const sel = scopeSel(head); if (sel) out += `${sel}{${body.trim()}}\n`; }
    i = j;
  }
  return out;
}
const css = walk(css0.replace(/\/\*[\s\S]*?\*\//g, '')) + fs.readFileSync(path.join(ADP, 'portal.css'), 'utf8') + comum('doca.css').replace(/\.NS\b/g, '.pul');

/* ---------------- 3) bibliotecas (SheetJS e PDF.js) ---------------- */
const vendors = ['vendor-xlsx-full-min-js', 'vendor-pdf-min-js', 'vendor-pdf-worker-min-js'].map((id) => {
  const a = src.indexOf(`<script type="text/plain" id="${id}">`);
  if (a < 0) fail('biblioteca ' + id + ' não encontrada');
  const b = src.indexOf('</script>', a);
  return src.slice(a, b + 9);
}).join('\n');

/* ---------------- 4) protótipo ---------------- */
const block = (tag, content) => `<!--pulmao:${tag}-->${content}<!--/pulmao:${tag}-->`;
function put(tag, content, anchor, where) {
  const re = new RegExp(`<!--pulmao:${tag}-->[\\s\\S]*?<!--/pulmao:${tag}-->`);
  if (re.test(html)) { html = html.replace(re, () => block(tag, content)); return; }
  if (where === 'last') { const p = html.lastIndexOf(anchor); if (p < 0) fail('âncora ' + anchor); html = html.slice(0, p) + block(tag, content) + html.slice(p); return; }
  const n = html.split(anchor).length - 1;
  if (n !== 1) fail(`âncora de «${tag}» encontrada ${n} vezes: ${anchor.slice(0, 60)}`);
  html = html.replace(anchor, () => (where === 'before' ? block(tag, content) + anchor : anchor + block(tag, content)));
}
// «ja»: trecho que mostra que o ajuste já foi feito (o módulo Coletor acrescenta o dele depois deste)
function once(label, a, b, ja) {
  if (html.includes(ja || b)) return;
  const n = html.split(a).length - 1;
  if (n !== 1) fail(`${label}: âncora encontrada ${n} vezes`);
  html = html.replace(a, () => b);
}

const MENU = [
  ['dashboard', '▦', 'Dashboard'], ['alertas', '⚑', 'Alertas e sugestões'], ['produtos', '☷', 'Produtos'], ['mapa', '⌗', 'Mapa do pulmão'],
  ['flowrack', '▤', 'Flowrack'],
  ['vazios', '□', 'Endereços vazios'], ['fora', '↪', 'Fora do endereço'], ['sequencia', '⚠', 'Sequência irregular'], ['lotes', '⧉', 'Lotes em vários endereços'],
  ['fixos', '★', 'Endereços fixos'], ['controlados', '⊘', 'Controlados'], ['relatorios', '⎙', 'Relatórios'], ['validades', '⏳', 'Validades'],
  ['importar', '⬆', 'Importar relatórios'], ['historico', '↺', 'Histórico de importações'], ['configuracoes', '⇄', 'Backup e Dados'],
];
const nav = `<nav id="nav-pul" aria-label="Navegação principal">${MENU.map(([k, i, l]) => `<button type="button" data-mod="pul" data-route="${k}">${i} <span>${l}</span><b class="pul-badge" data-badge="${k}" hidden></b></button>`).join('')}</nav>`;
const section = `<section id="pul-page" class="page" hidden><div class="pul" id="pul-root"><div class="pul-top"><div class="top-info" id="pul-top-info"></div><button type="button" class="btn primary sm" id="pul-wms" title="Busca no WMS o estoque atual do pulmão e do flowrack (somente consulta)">🔄 Atualizar do WMS</button><div class="qs" role="search"><input id="pul-qs" type="search" autocomplete="off" placeholder="🔎 Buscar código, produto, lote ou endereço (Ctrl+K)" aria-label="Busca rápida: código, produto, lote ou endereço" aria-controls="pul-qs-list"><div class="qs-list" id="pul-qs-list" role="listbox" hidden></div></div></div><div id="pul-content" tabindex="-1"></div></div></section>`;
const card = `<button class="choice" type="button" data-choose="pul"><span class="ico">⌗</span><strong>Estoque e Pulmão</strong><span class="d">Estoque do pulmão por endereço: mapa, vazios, fora do endereço, validades, controlados e sugestões de movimentação.</span><em id="home-pul-count"></em></button>`;

put('css', `<style id="pul-css">\n${css}</style>`, '</head>', 'before');
put('vendor', '\n' + vendors + '\n', '</head>', 'before');
put('card', card, '<em id="home-emb3-count"></em></button>', 'after');
put('nav', nav, '<div class="aside-foot">', 'before');
put('credito', '<small class="pul-credito-top">criado por Paulo Sergio</small>', '<span id="mod-title">| Controle de NFD</span></strong>', 'after');
put('section', section, '</section></main>', 'before');
put('app', `<script id="pul-app">\n${js}</script>`, '</body>', 'last');

// a seção entra antes do fechamento da última seção: corrige para ficar depois dela
html = html.replace(/<!--pulmao:section-->([\s\S]*?)<!--\/pulmao:section--><\/section><\/main>/, (m, c) => `</section><!--pulmao:section-->${c}<!--/pulmao:section--></main>`);

once('menu oculto fora do módulo', 'body:not([data-mod=rh]) #nav-rh{display:none}', 'body:not([data-mod=rh]) #nav-rh,body:not([data-mod=pul]) #nav-pul{display:none}');
once('MODS', "emb3:{title:'| Embalagens · Fita/Etiqueta',label:'EMBALAGENS · FITA/ETIQUETA',start:'#nav-emb [data-page=emb-stock]'}};",
  "emb3:{title:'| Embalagens · Fita/Etiqueta',label:'EMBALAGENS · FITA/ETIQUETA',start:'#nav-emb [data-page=emb-stock]'},pul:{title:'| Estoque e Pulmão',label:'ESTOQUE E PULMÃO',start:'#nav-pul [data-route=dashboard]'}};", 'pul:{title:');
once('contadores da tela inicial', 'try{window.RF&&window.RF.rh&&window.RF.rh.paintHome();}catch(x){}}', 'try{window.RF&&window.RF.rh&&window.RF.rh.paintHome();}catch(x){}try{window.RF&&window.RF.pul&&window.RF.pul.paintHome();}catch(x){}}', 'window.RF.pul.paintHome');
once('módulos dos usuários', "emb3:'Embalagens · Fita/Etiqueta'},ALL=Object.keys(MODN);", "emb3:'Embalagens · Fita/Etiqueta',pul:'Estoque e Pulmão'},ALL=Object.keys(MODN);", "pul:'Estoque e Pulmão'");
once('caixa de permissão', '<span data-modname="3">Embalagens · Fita/Etiqueta</span></label>', '<span data-modname="3">Embalagens · Fita/Etiqueta</span></label><label class="chk"><input id="mu-pul" type="checkbox" checked> Estoque e Pulmão</label>');

fs.writeFileSync(DEST, html);
console.log(`OK: Estoque e Pulmão incluído em ${DEST}`);
console.log(`   código ${(js.length / 1024).toFixed(0)} KB · CSS ${(css.length / 1024).toFixed(0)} KB · bibliotecas ${(vendors.length / 1024).toFixed(0)} KB`);
