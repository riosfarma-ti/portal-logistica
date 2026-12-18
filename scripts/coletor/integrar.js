// Inclui o Coletor (versão para celular do "Gestão de Estoque e Pulmão") como módulo do portal.
//
// Uso: node scripts/coletor/integrar.js "<RIOSFARMA_Coletor.html>" ["<protótipo do portal>"]
//
// Aproveita só as telas de consulta e de sugestões do arquivo original, no espaço window.CRF e com o visual em .col.
// Ficam de fora: login e contas fixas, banco próprio, nuvem própria, ponte WMS, importações e telas do computador.
// O estoque é o mesmo do módulo Estoque e Pulmão (que precisa estar no portal) e aqui é somente leitura.
// Pode ser executado de novo com uma versão nova: os blocos anteriores são substituídos.
const fs = require('fs');
const path = require('path');

const SRC = process.argv[2];
const DEST = path.resolve(process.argv[3] || 'E:/Projeto de IA/RIOSFARMA-Portal-da-Logistica.html');
if (!SRC) { console.error('Informe o arquivo do Coletor.'); process.exit(1); }
const ADP = path.join(__dirname, 'adaptadores');
const adapter = (f) => fs.readFileSync(path.join(ADP, f), 'utf8');
const comum = (f) => fs.readFileSync(path.join(__dirname, '..', 'comum', f), 'utf8');
const src = fs.readFileSync(SRC, 'utf8');
let html = fs.readFileSync(DEST, 'utf8');
const fail = (m) => { console.error('ERRO: ' + m); process.exit(1); };
if (!html.includes('id="nav-pul"')) fail('inclua antes o Estoque e Pulmão (scripts/pulmao/integrar.js)');

/* ---------------- 1) código ---------------- */
const marks = [...src.matchAll(/\/\* (js\/[\w/.-]+) \*\//g)];
const mods = {};
marks.forEach((m, i) => {
  const end = Math.min(i + 1 < marks.length ? marks[i + 1].index : Infinity, src.indexOf('</script>', m.index));
  mods[m[1]] = src.slice(m.index, end).replace(/<\/script>\s*<script[^>]*>\s*$/, '').trimEnd();
});
const ORDER = [
  'js/core/util.js', 'js/domain/physical.js', 'js/domain/suggestions.js', 'js/domain/analysis.js', 'js/domain/lookup.js', '@base.js', 'js/core/store.js',
  'js/ui/dom.js', 'js/ui/table.js', 'js/ui/map.js', '@layout.js', 'js/ui/mobile.js', 'js/pages/common.js', '@doca.js',
  'js/pages/products.js', 'js/pages/map.js', 'js/pages/empties.js', 'js/pages/irregular.js', 'js/pages/lots.js', 'js/pages/fixed.js', 'js/pages/controlled.js', 'js/pages/moves.js',
];
const PATCH = {
  'js/pages/products.js': [
    ['        <div id="t"></div>', '        <div id="doca"></div>\n        <div id="t"></div>'],
    ["      bindAddrLinks(el);", "      bindAddrLinks(el);\n      RF.doca.montar(el.querySelector('#doca'), el.querySelector('#t'), an, params);"],
  ],
  // as marcas valem pelo dia do estoque: a atualização do WMS troca o horário, não o que já foi feito
  'js/core/store.js': [
    ["const importRef = () => (state.lastImport ? state.lastImport.data : '');", "const importRef = () => (state.lastImport ? U.today(new Date(state.lastImport.data)) : '');"],
    ['    state, load, analysis,', '    importRef, state, load, analysis,'],
  ],
  'js/ui/dom.js': [
    ["$('#toasts')", "$('#col-toasts')"],
    ["box.id = 'toasts'", "box.id = 'col-toasts'"],
    ["box.setAttribute('aria-live', 'polite'); document.body.appendChild(box);", "box.setAttribute('aria-live', 'polite'); RF.layout.layer().appendChild(box);"],
    ['      document.body.appendChild(back);', '      RF.layout.layer().appendChild(back);'],
  ],
  'js/ui/mobile.js': [
    ['    if (b.dataset.goAddr) openAddress(', "    if (b.dataset.goDoca) RF.router.go('produtos', { q: b.dataset.goDoca });\n    else if (b.dataset.goAddr) openAddress("],
    ['      for (const p of RF.lookup.products(raw, an, 8))', "      for (const e of [...new Set(RF.doca.buscar(raw).map((r) => r.endereco))].slice(0, 5)) out.push(`<button type=\"button\" data-go-doca=\"${esc(e)}\">📥 <span>Doca <b>${esc(e)}</b></span></button>`);\n      for (const p of RF.lookup.products(raw, an, 8))"],
    ['if (!RF.layout.isMobile() || (e.state', 'if (!RF.layout.active() || (e.state'],
    ['if (RF.layout.isMobile()) RF.layout.syncNow(false);', 'if (RF.layout.active()) RF.layout.syncNow(false);'],
    ["document.getElementById('app')", "document.getElementById('col-root')"],
    ["document.getElementById('sidebar')", "document.getElementById('col-sidebar')"],
    ["document.getElementById('content')", "document.getElementById('col-content')"],
    ['const typing = (e) => e.target.matches', 'const typing = (e) => RF.layout.active() && e.target.matches'],
  ],
};
let js = '';
for (const item of ORDER) {
  let code;
  if (item === '@doca.js') code = comum('doca.js').replace('(g.RF = g.RF || {})', '(g.CRF = g.CRF || {})');
  else if (item[0] === '@') code = adapter(item.slice(1));
  else {
    if (!mods[item]) fail('módulo ' + item + ' não encontrado');
    code = mods[item].split('(g.RF = g.RF || {})').join('(g.CRF = g.CRF || {})');
    for (const [a, b] of PATCH[item] || []) {
      const n = code.split(a).length - 1;
      if (n !== 1) fail(`${item}: esperava 1 ocorrência de «${a.slice(0, 70)}», achei ${n}`);
      code = code.replace(a, () => b);
    }
    if (item === 'js/ui/mobile.js') code = code.split('document.body.classList').join('RF.layout.root().classList');
    if (/\bg\.RF\b/.test(code)) fail(item + ': ainda usa g.RF');
  }
  js += '\n' + code.trim() + '\n';
}
if (/eyJ[\w-]{20,}|\b[0-9a-f]{64}\b|127\.0\.0\.1|https:\/\//.test(js)) fail('sobrou credencial ou endereço externo no código');
if (js.includes('</script')) fail('o código contém </script>');
new (require('vm').Script)(js); // confere a sintaxe

/* ---------------- 2) CSS isolado em .col ---------------- */
const a0 = src.indexOf('<style>');
const css0 = src.slice(a0 + 7, src.indexOf('</style>', a0)).replace(/\/\*[\s\S]*?\*\//g, '');
const DROP = [/\[data-theme="escuro"\]/, /\bbody\.(is-login|printing)\b/, /#print-area\b/, /\.(login|login-\w+|skip|boot-error|booting|pass-wrap|qs|qs-list|qs-item|user-chip)\b/, /#login-form/, /^html\b/];
function splitTop(sel) {
  const out = []; let d = 0, cur = '';
  for (const ch of sel) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; }
  out.push(cur); return out.map((s) => s.trim()).filter(Boolean);
}
function scopeSel(head) {
  const out = [];
  for (let s of splitTop(head)) {
    if (DROP.some((re) => re.test(s)) || s === 'body.is-app') continue;
    if (s === ':root' || s === '[data-theme="vivo"]' || s === 'body') { out.push('.col'); continue; }
    s = s.replace(/#toasts\b/g, '#col-toasts').replace(/#content\b/g, '#col-content').replace('.is-app', '');
    const m = s.match(/^body((?:\.[\w-]+)*)(?=[\s:]|$)/);
    s = m ? '.col' + m[1] + s.slice(m[0].length) : '.col ' + s;
    out.push(s.replace(/^(\.col[\w.-]*) #app\b/, '$1#col-root'));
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
    i = j;
    if (/^@media\s+print/.test(head) || head.startsWith('@page')) continue; // o coletor não imprime
    // a coluna do coletor nunca passa de 720px: as regras de tela estreita valem sempre
    const mx = head.match(/^@media\s*\(max-width:\s*(\d+)px\)$/);
    if (mx && Number(mx[1]) >= 720) { out += walk(body); continue; }
    if (/^@(media|supports)/.test(head)) { const inner = walk(body); if (inner.trim()) out += `${head}{${inner}}\n`; }
    else if (head.startsWith('@')) out += `${head}{${body}}\n`;
    else { const sel = scopeSel(head); if (sel) out += `${sel}{${body.trim()}}\n`; }
  }
  return out;
}
const css = walk(css0) + adapter('portal.css') + comum('doca.css').replace(/\.NS\b/g, '.col');
if (/(^|[\s,}])body\.is-/.test(css) || /#app\b/.test(css)) fail('sobrou seletor da página original no CSS');

/* ---------------- 3) protótipo ---------------- */
function put(tag, content, anchor, where) {
  const block = `<!--coletor:${tag}-->${content}<!--/coletor:${tag}-->`;
  const re = new RegExp(`<!--coletor:${tag}-->[\\s\\S]*?<!--/coletor:${tag}-->`);
  if (re.test(html)) { html = html.replace(re, () => block); return; }
  const p = html.indexOf(anchor);
  if (p < 0 || html.indexOf(anchor, p + 1) >= 0) fail(`âncora de «${tag}» ausente ou repetida: ${anchor.slice(0, 60)}`);
  const at = where === 'after' ? p + anchor.length : p;
  html = html.slice(0, at) + block + html.slice(at);
}
function once(label, has, a, b) {
  if (html.includes(has)) return;
  const n = html.split(a).length - 1;
  if (n !== 1) fail(`${label}: âncora encontrada ${n} vezes`);
  html = html.replace(a, () => b);
}
put('css', `<style id="col-css">\n${css}</style>`, '<!--/pulmao:css-->', 'after');
put('card', '<button class="choice" type="button" data-choose="col"><span class="ico">▯</span><strong>Coletor</strong><span class="d">Para usar no celular: consultar endereços e produtos do pulmão e marcar as sugestões feitas.</span><em id="home-col-count"></em></button>', '<!--/pulmao:card-->', 'after');
put('nav', '<nav id="nav-col" aria-label="Coletor"><button type="button" data-mod="col" data-route="mapa">Coletor</button></nav>', '<!--/pulmao:nav-->', 'after');
put('section', '<section id="col-page" class="page" hidden><div class="col is-mobile" id="col-root"></div></section>', '<!--/pulmao:section-->', 'after');
put('app', `<script id="col-app">\n${js}</script>`, '<!--/pulmao:app-->', 'after');
once('MODS', 'col:{title:', "start:'#nav-pul [data-route=dashboard]'}};", "start:'#nav-pul [data-route=dashboard]'},col:{title:'| Coletor',label:'COLETOR',start:'#nav-col [data-route=mapa]'}};");
once('contadores', 'window.RF.col.paintHome', 'window.RF.pul.paintHome();}catch(x){}', 'window.RF.pul.paintHome();}catch(x){}try{window.RF&&window.RF.col&&window.RF.col.paintHome();}catch(x){}');
once('módulos dos usuários', "col:'Coletor'", "pul:'Estoque e Pulmão'},ALL=Object.keys(MODN);", "pul:'Estoque e Pulmão',col:'Coletor'},ALL=Object.keys(MODN);");
once('caixa de permissão', 'id="mu-col"', '<input id="mu-pul" type="checkbox" checked> Estoque e Pulmão</label>', '<input id="mu-pul" type="checkbox" checked> Estoque e Pulmão</label><label class="chk"><input id="mu-col" type="checkbox" checked> Coletor</label>');

fs.writeFileSync(DEST, html);
console.log(`OK: Coletor incluído em ${DEST} · código ${(js.length / 1024).toFixed(0)} KB · CSS ${(css.length / 1024).toFixed(0)} KB`);
