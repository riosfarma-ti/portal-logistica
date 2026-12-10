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

// ---------- Usuários pré-cadastrados ----------
// Lidos de scripts/usuarios.local.json (fora do git) ou do arquivo em USUARIOS_FILE.
// No site, cada navegador recebe os usuários que ainda não existem nele (por login);
// quem já existe no navegador não é alterado (a senha trocada localmente continua valendo).
const USERS_FILE = path.resolve(process.env.USUARIOS_FILE || path.join(__dirname, 'usuarios.local.json'));
const MODS = ['nfd', 'cli', 'ag', 'rh', 'emb1', 'emb2', 'emb3'];
const crypto = require('crypto');
const sha256 = s => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
const hashPw = (pw, s) => { let h = s + '|' + pw; for (let i = 0; i < 500; i++) h = sha256(h + '|' + s); return h; }; // igual ao portal

if (fs.existsSync(USERS_FILE)) {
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
