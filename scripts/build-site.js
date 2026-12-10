// Gera public/index.html (site para a Vercel) a partir do protótipo HTML.
// Remove as bases embutidas com dados reais (NFD, Clientes, Agendamento, Pessoas):
// o site publicado começa vazio e cada usuário restaura os dados em "Backup e dados".
//
// Uso: node scripts/build-site.js ["caminho/do/RIOSFARMA-Portal-da-Logistica.html"]
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(process.argv[2] || 'E:/Projeto de IA/RIOSFARMA-Portal-da-Logistica.html');
const OUT = path.resolve(__dirname, '..', 'public', 'index.html');

let html = fs.readFileSync(SRC, 'utf8');
const before = html.length;

const strip = [
  ['base NFD', /<script type="application\/json" id="initial-backup">[\s\S]*?<\/script>/],
  ['base Clientes', /<script type="application\/json" id="initial-backup-cli">[\s\S]*?<\/script>/],
  ['base Agendamento', /<script>window\.__AG_SEED=[\s\S]*?<\/script>/],
  ['base Pessoas', /<script>window\.__RH_SEED=[\s\S]*?<\/script>/],
];
for (const [nome, re] of strip) {
  if (!re.test(html)) { console.warn(`aviso: ${nome} não encontrada (já removida?)`); continue; }
  html = html.replace(re, '');
  console.log(`removida: ${nome}`);
}

// Texto da tela de login pensado para arquivo local → versão web
const NOTE_OLD = 'Os usuários ficam salvos neste navegador, neste computador. Use o sistema baixado e aberto no Chrome ou Edge: na prévia de arquivos de outros aplicativos os dados podem não ficar guardados.';
const NOTE_NEW = 'Os usuários e os registros ficam salvos neste navegador, neste computador. Para levar os dados para outro computador, use “Backup e dados” em cada módulo.';
if (html.includes(NOTE_OLD)) html = html.replace(NOTE_OLD, NOTE_NEW);
else console.warn('aviso: texto da nota de login não encontrado');

// Garantia: nenhuma base pode sobrar no arquivo publicado
for (const marker of ['id="initial-backup"', 'id="initial-backup-cli"', 'window.__AG_SEED=', 'window.__RH_SEED=']) {
  if (html.includes(marker)) { console.error('ERRO: ainda contém ' + marker); process.exit(1); }
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, html);
console.log(`OK: ${path.relative(process.cwd(), OUT)} (${(before / 1e6).toFixed(2)} MB → ${(html.length / 1e6).toFixed(2)} MB)`);
