// Servidor estático mínimo (sem dependências).
// Uso: node docs/_gerador/serve.js [porta] [pasta] [arquivo-inicial]
//   sem pasta → serve docs/; com arquivo-inicial → "/" abre esse arquivo.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.argv[2] || process.env.PORT || 4173);
const ROOT = path.resolve(process.argv[3] || path.join(__dirname, '..'));
const INDEX = process.argv[4] || '';
const TYPES = {
  '.md': 'text/plain; charset=utf-8', '.json': 'application/json; charset=utf-8', '.js': 'text/plain; charset=utf-8',
  '.prisma': 'text/plain; charset=utf-8', '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png',
};
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (rel === '/' && INDEX) rel = '/' + INDEX;
  const file = path.resolve(ROOT, '.' + rel);
  if (!file.startsWith(ROOT)) { res.writeHead(403).end('Proibido'); return; }
  fs.stat(file, (err, st) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Não encontrado'); return; }
    if (st.isDirectory()) {
      const base = rel.endsWith('/') ? rel : rel + '/';
      const items = fs.readdirSync(file, { withFileTypes: true }).sort((a, b) => (b.isDirectory() - a.isDirectory()) || a.name.localeCompare(b.name));
      const li = items.map(d => `<li><a href="${esc(base + d.name)}${d.isDirectory() ? '/' : ''}">${esc(d.name)}${d.isDirectory() ? '/' : ''}</a></li>`).join('');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><meta charset="utf-8"><title>docs${esc(base)}</title><body style="font:14px/1.6 'Segoe UI',Arial,sans-serif;max-width:900px;margin:32px auto;color:#2b2118"><h1 style="font-size:22px">docs${esc(base)}</h1>${base !== '/' ? '<p><a href="../">↑ voltar</a></p>' : ''}<ul>${li}</ul>`);
      return;
    }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
}).listen(PORT, () => console.log(`docs em http://localhost:${PORT}`));
