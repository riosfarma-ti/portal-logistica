// Assistente de terminal: cadastra os usuários pré-cadastrados do site
// (grava scripts/usuarios.local.json, fora do git) e gera public/index.html.
// Uso: node scripts/criar-usuarios.js
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { execFileSync } = require('child_process');

const FILE = path.join(__dirname, 'usuarios.local.json');
const MODS = ['nfd', 'cli', 'ag', 'rh', 'emb1', 'emb2', 'emb3'];

const TTY = !!process.stdin.isTTY;
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: TTY });
let muted = false, closed = false;
// Com a senha sendo digitada, o eco vira "*"
rl._writeToOutput = s => { if (!muted) rl.output.write(s); else if (s.includes('\n')) rl.output.write('\n'); else if (s.length === 1) rl.output.write('*'); };
const queue = [], waiters = [];
rl.on('line', l => (waiters.length ? waiters.shift()(l) : queue.push(l)));
rl.on('close', () => { closed = true; while (waiters.length) waiters.shift()(null); });
const nextLine = () => (queue.length ? Promise.resolve(queue.shift()) : closed ? Promise.resolve(null) : new Promise(r => waiters.push(r)));
async function ask(q, hidden = false) {
  process.stdout.write(q);
  muted = hidden && TTY;
  const a = await nextLine();
  muted = false;
  if (a === null) throw new Error('entrada encerrada antes de terminar');
  if (!TTY) process.stdout.write(hidden ? '***\n' : a + '\n');
  return hidden ? a : a.trim();
}
const askHidden = q => ask(q, true);

async function askUser(perfilPadrao) {
  const nome = await ask('  Nome completo: ');
  let login;
  for (;;) {
    login = (await ask('  Login (ex.: maria.silva): ')).toLowerCase();
    if (/^[a-z0-9._-]{3,40}$/.test(login)) break;
    console.log('  → 3 a 40 caracteres: letras minúsculas, números, ponto, hífen ou sublinhado.');
  }
  let senha;
  for (;;) {
    senha = await askHidden('  Senha (12+ caracteres recomendados): ');
    if (senha.length < 8) { console.log('  → use pelo menos 8 caracteres.'); continue; }
    const conf = await askHidden('  Confirme a senha: ');
    if (conf === senha) break;
    console.log('  → as senhas não conferem, tente de novo.');
  }
  const u = { nome, login, senha, perfil: perfilPadrao };
  if (perfilPadrao === 'operador') {
    for (;;) {
      const m = (await ask(`  Módulos separados por vírgula (${MODS.join(', ')}): `)).split(',').map(x => x.trim()).filter(Boolean);
      if (m.length && m.every(x => MODS.includes(x))) { u.modulos = m; break; }
      console.log('  → informe ao menos um módulo válido.');
    }
  }
  return u;
}

(async () => {
  let lista = [];
  if (fs.existsSync(FILE)) {
    lista = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    console.log(`Já existem ${lista.length} usuário(s) em ${path.relative(process.cwd(), FILE)}: ${lista.map(u => u.login).join(', ')}`);
    const r = (await ask('Acrescentar usuários (a) ou começar do zero (z)? [a] ')).toLowerCase();
    if (r === 'z') lista = [];
  }
  if (!lista.some(u => u.perfil === 'master')) { console.log('\nUsuário MASTER'); lista.push(await askUser('master')); }
  for (;;) {
    const r = (await ask('\nCadastrar outro usuário? (m = master, o = operador, Enter = terminar) ')).toLowerCase();
    if (r !== 'm' && r !== 'o') break;
    const u = await askUser(r === 'm' ? 'master' : 'operador');
    if (lista.some(x => x.login === u.login)) { console.log(`  → o login ${u.login} já está na lista; ignorado.`); continue; }
    lista.push(u);
  }
  rl.close();
  fs.writeFileSync(FILE, JSON.stringify(lista, null, 2) + '\n');
  console.log(`\nSalvo em ${path.relative(process.cwd(), FILE)} (fora do git). Gerando o site...\n`);
  execFileSync(process.execPath, [path.join(__dirname, 'build-site.js'), ...process.argv.slice(2)], { stdio: 'inherit' });
  console.log('\nPronto. Agora é só enviar o public/index.html para o GitHub.');
})().catch(e => { rl.close(); console.error('Erro:', e.message); process.exit(1); });
