// Gera public/index.html (site para a Vercel) a partir do protótipo HTML.
// Remove as bases embutidas com dados reais (NFD, Clientes, Agendamento, Pessoas):
// o site publicado começa vazio e cada usuário restaura os dados em "Backup e dados".
//
// Modo nuvem (padrão quando scripts/nuvem.json existe): login e dados no Supabase.
// Modo local (MODO=local ou sem nuvem.json): dados só no navegador, como o protótipo.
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

// Bibliotecas do Estoque e Pulmão (SheetJS e PDF.js): no protótipo ficam embutidas; no site viram arquivos
// em assets/vendor/, baixados só quando o usuário importa uma planilha ou um PDF.
const VENDOR_DIR = path.resolve(__dirname, '..', 'public', 'assets', 'vendor');
const VENDORS = { 'vendor-xlsx-full-min-js': 'xlsx.full.min.js', 'vendor-pdf-min-js': 'pdf.min.js', 'vendor-pdf-worker-min-js': 'pdf.worker.min.js' };
html = html.replace(/<!--pulmao:vendor-->[\s\S]*?<!--\/pulmao:vendor-->/, (bloco) => {
  fs.mkdirSync(VENDOR_DIR, { recursive: true });
  for (const [id, arq] of Object.entries(VENDORS)) {
    const m = bloco.match(new RegExp('<script type="text/plain" id="' + id + '">([\\s\\S]*?)</script>'));
    if (!m) { console.error('ERRO: biblioteca ' + arq + ' não encontrada'); process.exit(1); }
    fs.writeFileSync(path.join(VENDOR_DIR, arq), m[1]);
  }
  console.log('bibliotecas do Estoque e Pulmão: public/assets/vendor/');
  return '';
});
if (html.includes('id="vendor-xlsx-full-min-js"')) { console.error('ERRO: biblioteca ainda embutida no site'); process.exit(1); }

// Texto da tela de login pensado para arquivo local → versão web
const NOTE_OLD = 'Os usuários ficam salvos neste navegador, neste computador. Use o sistema baixado e aberto no Chrome ou Edge: na prévia de arquivos de outros aplicativos os dados podem não ficar guardados.';
const NOTE_NEW = 'Os usuários e os registros ficam salvos neste navegador, neste computador. Para levar os dados para outro computador, use “Backup e dados” em cada módulo.';
if (html.includes(NOTE_OLD)) html = html.replace(NOTE_OLD, NOTE_NEW);
else console.warn('aviso: texto da nota de login não encontrado');

const NUVEM_FILE = path.join(__dirname, 'nuvem.json');
const NUVEM = process.env.MODO !== 'local' && fs.existsSync(NUVEM_FILE);

if (NUVEM) {
  const cfg = JSON.parse(fs.readFileSync(NUVEM_FILE, 'utf8'));
  for (const k of ['url', 'chave', 'dominio']) if (!cfg[k]) throw new Error('nuvem.json: falta "' + k + '"');
  if (/^sb_secret_|service_role/.test(cfg.chave)) throw new Error('nuvem.json: use a chave PUBLICÁVEL (sb_publishable_...), nunca a secreta');
  const ler = n => fs.readFileSync(path.join(__dirname, 'nuvem', n), 'utf8');
  const troca = (de, para, nome) => { if (!html.includes(de)) { console.error('ERRO: não encontrei ' + nome); process.exit(1); } html = html.split(de).join(para); };

  // 1) script de usuários locais → versão nuvem
  const at = html.indexOf("const UKEY='riosfarma.users.v1'");
  const ini = html.lastIndexOf('<script>', at), fim = html.indexOf('</script>', at);
  if (at < 0 || ini < 0 || fim < 0) { console.error('ERRO: script de usuários não encontrado no HTML'); process.exit(1); }
  html = html.slice(0, ini + 8) + ler('acesso.js') + html.slice(fim);

  // 2) textos de "dados no navegador" → nuvem
  troca(NOTE_NEW, 'Os registros ficam salvos na nuvem da Riosfarma e aparecem para todos os usuários com acesso ao módulo.', 'nota de login');
  troca('<span class="local-tag">● Sem dependência de internet</span>', '<span class="local-tag">● Conectando…</span>', 'selo do cabeçalho');
  troca('● Sem dependência de internet · Seus dados ficam neste navegador', '● Dados salvos na nuvem · mesmos dados em qualquer computador', 'rodapé da tela inicial');
  troca('<i></i> Operação local<small>Seus dados, neste navegador.</small>', '<i></i> Dados na nuvem<small>Os mesmos dados em qualquer computador.</small>', 'rodapé da barra lateral');
  troca('<input id="mu-pass" type="password" minlength="6"', '<input id="mu-pass" type="password" minlength="8"', 'campo de senha');
  troca('<small>Mínimo de 6 caracteres. Depois o master pode redefinir.</small>', '<small>Mínimo de 8 caracteres. Depois o master pode redefinir.</small>', 'ajuda da senha');

  // 3) corpo do portal dentro de <template>; o carregador monta tudo depois do login
  const b0 = html.indexOf('<body>'), b1 = html.lastIndexOf('</body>');
  if (b0 < 0 || b1 < 0) { console.error('ERRO: <body> não encontrado'); process.exit(1); }
  const corpo = html.slice(b0 + 6, b1);
  if (/<\/?template/i.test(corpo)) { console.error('ERRO: o portal já usa <template>'); process.exit(1); }
  const cfgJs = 'window.__RF_NUVEM_CFG=' + JSON.stringify({ url: cfg.url, chave: cfg.chave, dominio: cfg.dominio }) + ';';
  html = html.slice(0, b0 + 6) + '<template id="rf-app">' + corpo + '</template><script>' + cfgJs + '\n' + ler('carregador.js') + '</script>' + html.slice(b1);
  console.log('modo nuvem: ' + cfg.url);
  if (fs.existsSync(path.resolve(process.env.USUARIOS_FILE || path.join(__dirname, 'usuarios.local.json'))))
    console.warn('aviso: usuarios.local.json é ignorado no modo nuvem (usuários ficam no Supabase).');
}

// ---------- Usuários pré-cadastrados (só no modo local) ----------
// Lidos de scripts/usuarios.local.json (fora do git) ou do arquivo em USUARIOS_FILE.
// No site, cada navegador recebe os usuários que ainda não existem nele (por login);
// quem já existe no navegador não é alterado (a senha trocada localmente continua valendo).
const USERS_FILE = path.resolve(process.env.USUARIOS_FILE || path.join(__dirname, 'usuarios.local.json'));
const MODS = ['nfd', 'cli', 'ag', 'rh', 'emb1', 'emb2', 'emb3', 'pul', 'col', 'dev'];
const crypto = require('crypto');
const sha256 = s => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
const hashPw = (pw, s) => { let h = s + '|' + pw; for (let i = 0; i < 500; i++) h = sha256(h + '|' + s); return h; }; // igual ao portal

if (NUVEM) {
  // nada: usuários ficam no Supabase
} else if (fs.existsSync(USERS_FILE)) {
  const lista = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
  if (!Array.isArray(lista) || !lista.length) throw new Error(`${USERS_FILE}: esperado uma lista de usuários`);
  const now = new Date().toISOString(), logins = new Set();
  const seed = lista.map((u, i) => {
    const login = String(u.login || '').trim().toLowerCase(), perfil = u.perfil === 'operador' ? 'operador' : 'master';
    const where = `usuário ${i + 1} (${login || 'sem login'})`;
    if (!String(u.nome || '').trim()) throw new Error(`${where}: informe o nome`);
    if (!/^[a-z0-9._-]{3,40}$/.test(login)) throw new Error(`${where}: login deve ter 3 a 40 caracteres (a-z 0-9 . _ -)`);
    if (logins.has(login)) throw new Error(`${where}: login repetido`);
    if (String(u.senha || '').length < 8) throw new Error(`${where}: use uma senha com pelo menos 8 caracteres`);
    const modulos = perfil === 'master' ? MODS : (u.modulos || []);
    if (!modulos.length || modulos.some(m => !MODS.includes(m))) throw new Error(`${where}: módulos válidos são ${MODS.join(', ')}`);
    logins.add(login);
    const salt = crypto.randomBytes(16).toString('hex');
    return { id: 'usr-pre-' + login, nome: String(u.nome).trim(), login, salt, hash: hashPw(String(u.senha), salt), perfil, modulos, ativo: true, createdAt: now, updatedAt: now };
  });
  if (!seed.some(u => u.perfil === 'master')) throw new Error(`${USERS_FILE}: inclua pelo menos um usuário master`);
  const inject = `<script>/* usuários pré-cadastrados (gerado por scripts/build-site.js) */(()=>{try{const K='riosfarma.users.v1',P=${JSON.stringify(seed)};let d=null;try{d=JSON.parse(localStorage.getItem(K)||'null');}catch(e){}if(!d||d.app!=='RIOSFARMA-USUARIOS'||!Array.isArray(d.users))d={app:'RIOSFARMA-USUARIOS',version:1,users:[]};const have=new Set(d.users.map(u=>u.login));const add=P.filter(u=>!have.has(u.login));if(add.length){d.users=d.users.concat(add);localStorage.setItem(K,JSON.stringify(d));}}catch(e){console.error('Usuários pré-cadastrados:',e);}})();</script>`;
  const at = html.indexOf("const UKEY='riosfarma.users.v1'");
  const scriptStart = at < 0 ? -1 : html.lastIndexOf('<script>', at);
  if (scriptStart < 0) { console.error('ERRO: script de usuários não encontrado no HTML'); process.exit(1); }
  html = html.slice(0, scriptStart) + inject + html.slice(scriptStart);
  console.log(`usuários pré-cadastrados: ${seed.map(u => `${u.login} (${u.perfil})`).join(', ')}`);
} else {
  console.warn(`aviso: ${path.relative(process.cwd(), USERS_FILE)} não existe — o site abrirá em "Primeiro acesso" em cada navegador.`);
}

// Garantia: nenhuma base pode sobrar no arquivo publicado
for (const marker of ['id="initial-backup"', 'id="initial-backup-cli"', 'window.__AG_SEED=', 'window.__RH_SEED=']) {
  if (html.includes(marker)) { console.error('ERRO: ainda contém ' + marker); process.exit(1); }
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, html);
console.log(`OK: ${path.relative(process.cwd(), OUT)} (${(before / 1e6).toFixed(2)} MB → ${(html.length / 1e6).toFixed(2)} MB)`);
