// Inclui o módulo "Conferência de devolução" no protótipo do portal.
//
// Uso: node scripts/devolucao/integrar.js ["<protótipo do portal>"]
// Rode depois de scripts/pulmao/integrar.js e scripts/coletor/integrar.js. Pode ser executado de novo: os blocos são substituídos.
const fs = require('fs');
const path = require('path');

const DEST = path.resolve(process.argv[2] || 'E:/Projeto de IA/RIOSFARMA-Portal-da-Logistica.html');
const ler = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
const fail = (m) => { console.error('ERRO: ' + m); process.exit(1); };
let html = fs.readFileSync(DEST, 'utf8');
if (!html.includes('id="nav-col"')) fail('inclua antes o Coletor (scripts/coletor/integrar.js)');

const js = ['regras.js', 'pdf.js', 'tela.js'].map(ler).join('\n');
if (js.includes('</script')) fail('o código contém </script>');
new (require('vm').Script)(js); // confere a sintaxe

function put(tag, content, anchor) {
  const block = `<!--devolucao:${tag}-->${content}<!--/devolucao:${tag}-->`;
  const re = new RegExp(`<!--devolucao:${tag}-->[\\s\\S]*?<!--/devolucao:${tag}-->`);
  if (re.test(html)) { html = html.replace(re, () => block); return; }
  if (html.split(anchor).length !== 2) fail(`âncora de «${tag}» ausente ou repetida: ${anchor}`);
  html = html.replace(anchor, () => anchor + block);
}
function once(label, has, a, b) {
  if (html.includes(has)) return;
  const n = html.split(a).length - 1;
  if (n !== 1) fail(`${label}: âncora encontrada ${n} vezes`);
  html = html.replace(a, () => b);
}
put('css', `<style id="dev-css">\n${ler('tela.css')}</style>`, '<!--/coletor:css-->');
put('card', '<button class="choice" type="button" data-choose="dev"><span class="ico">≟</span><strong>Conferência de devolução</strong><span class="d">Compara o XML da nota de origem com a tributação de devolução do Sistema Rios, item a item.</span></button>', '<!--/coletor:card-->');
put('nav', '<nav id="nav-dev" aria-label="Conferência de devolução"><button type="button" data-mod="dev">≟ <span>Conferência</span></button></nav>', '<!--/coletor:nav-->');
put('section', ler('tela.html').trim(), '<!--/coletor:section-->');
put('app', `<script id="dev-app">\n${js}</script>`, '<!--/coletor:app-->');
once('MODS', 'dev:{title:', "start:'#nav-col [data-route=mapa]'}};", "start:'#nav-col [data-route=mapa]'},dev:{title:'| Conferência de devolução',label:'CONFERÊNCIA DE DEVOLUÇÃO',start:'#nav-dev button'}};");
once('módulos dos usuários', "dev:'Conferência de devolução'", "col:'Coletor'},ALL=Object.keys(MODN);", "col:'Coletor',dev:'Conferência de devolução'},ALL=Object.keys(MODN);");
once('caixa de permissão', 'id="mu-dev"', '<input id="mu-col" type="checkbox" checked> Coletor</label>', '<input id="mu-col" type="checkbox" checked> Coletor</label><label class="chk"><input id="mu-dev" type="checkbox" checked> Conferência de devolução</label>');

fs.writeFileSync(DEST, html);
console.log(`OK: Conferência de devolução incluída em ${DEST} · código ${(js.length / 1024).toFixed(0)} KB`);
