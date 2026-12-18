/* Portal da Logística · camada de nuvem (Supabase)
   Injetado por scripts/build-site.js no fim do <body>. O conteúdo original do portal
   fica num <template>; este script faz o login, baixa os dados do banco para o
   localStorage e só então executa os scripts do portal, na ordem original.
   Depois, cada gravação do portal no localStorage é enviada ao banco. */
(() => {
'use strict';
const CFG = window.__RF_NUVEM_CFG;
const SK = 'riosfarma.nuvem.sessao', MARCA = 'riosfarma.nuvem.migrado';
const CHAVES = {
  'riosfarma.nfd.v2': 'nfd', 'riosfarma.cli.v2': 'cli', 'riosfarma.cli.mail': 'cli', 'riosfarma.cli.goods.v1': 'cli',
  'riosfarma.agenda.v2': 'ag', 'riosfarma.pessoas.v1': 'rh',
  'riosfarma.emb.v1': 'emb1', 'riosfarma.emb.c2.v1': 'emb2', 'riosfarma.emb.c3.v1': 'emb3', 'riosfarma.emb.names.v3': 'emb',
  'riosfarma.pulmao.v1': 'pul', 'riosfarma.pulmao.estoque.v1': 'pul'
};
const NOMES = { nfd: 'Devolução a fornecedores', cli: 'Devolução de clientes', ag: 'Agendamento de Recebimento', rh: 'Gestão de Pessoas',
  emb1: 'Embalagens 1', emb2: 'Embalagens 2', emb3: 'Embalagens 3', emb: 'Embalagens (nomes)', pul: 'Estoque e Pulmão', col: 'Coletor' };
const ls = window.localStorage, setOrig = Storage.prototype.setItem, getOrig = Storage.prototype.getItem;
const $ = id => document.getElementById(id);
// Os módulos regravam o bloco ao abrir só para atualizar o carimbo de data
// (exportedAt/savedAt); isso não é alteração de dados e não deve ir para a nuvem.
const semCarimbo = v => v == null ? v : String(v).replace(/"(?:exportedAt|savedAt)":"[^"]*",?/, '');

let sessao = null, perfil = null, ligado = false;
const versoes = {}, ultimo = {}, sujos = new Set(), travadas = new Set();
let enviando = null, timer = null, tentarDeNovo = null;

/* ---------------- sessão / API ---------------- */
function lerSessao() { try { return JSON.parse(getOrig.call(ls, SK) || 'null'); } catch (e) { return null; } }
function gravarSessao(s) { sessao = s; try { if (s) setOrig.call(ls, SK, JSON.stringify(s)); else ls.removeItem(SK); } catch (e) {} }
const erroDe = (j, r) => Object.assign(new Error((j && (j.erro || j.message || j.error_description || j.msg)) || ('HTTP ' + r.status)), { status: r.status, dados: j });

async function auth(caminho, corpo) {
  const r = await fetch(CFG.url + '/auth/v1/' + caminho, { method: 'POST', headers: { apikey: CFG.chave, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw erroDe(j, r);
  return j;
}
const montarSessao = j => ({ access_token: j.access_token, refresh_token: j.refresh_token,
  expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600), user_id: j.user.id });

let renovando = null;
function renovar() {
  if (!renovando) renovando = auth('token?grant_type=refresh_token', { refresh_token: sessao.refresh_token })
    .then(j => gravarSessao(montarSessao(j)))
    .catch(e => { if (e.status >= 400 && e.status < 500) sessaoPerdida(); throw e; })
    .finally(() => { renovando = null; });
  return renovando;
}
async function token() {
  if (!sessao) throw new Error('sem sessão');
  if (sessao.expires_at - 90 < Date.now() / 1000) await renovar();
  return sessao.access_token;
}
async function api(caminho, opcoes = {}, repetiu = false) {
  const t = await token();
  const r = await fetch(CFG.url + caminho, { ...opcoes,
    headers: { apikey: CFG.chave, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', ...(opcoes.headers || {}) } });
  if (r.status === 401 && !repetiu) { await renovar(); return api(caminho, opcoes, true); }
  const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
  if (!r.ok) throw erroDe(j, r);
  return j;
}
function sessaoPerdida() {
  if (!ligado) return;
  ligado = false; gravarSessao(null);
  aviso('Sua sessão terminou (usuário desativado ou senha alterada). Entre de novo.', [['Entrar de novo', () => location.reload()]], true);
}

/* ---------------- permissões ---------------- */
const pode = mod => !!perfil && perfil.ativo && (perfil.perfil === 'master' || perfil.modulos.includes(mod) ||
  (mod === 'emb' && perfil.modulos.some(m => /^emb[1-3]$/.test(m))));
// O Coletor lê o estoque do Estoque e Pulmão, sem poder alterar.
const podeLer = mod => pode(mod) || (mod === 'pul' && pode('col'));

/* ---------------- avisos e status ---------------- */
function estilo() {
  const s = document.createElement('style');
  s.textContent = '#rf-nuvem-aviso{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:99999;max-width:min(720px,calc(100vw - 24px));background:#fff;border:1px solid #d9620a;border-left:6px solid #d9620a;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.18);padding:14px 16px;font:14px/1.45 system-ui,sans-serif;color:#1d2939}' +
    '#rf-nuvem-aviso.erro{border-color:#af3030}#rf-nuvem-aviso p{margin:0 0 10px}#rf-nuvem-aviso div{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}' +
    '#rf-nuvem-aviso button{font:inherit;padding:6px 12px;border-radius:8px;border:1px solid #c8ced8;background:#f4f6f9;cursor:pointer}#rf-nuvem-aviso button.primario{background:#d9620a;border-color:#d9620a;color:#fff}' +
    '.local-tag.salvando{color:#8a6100}.local-tag.erro{color:#af3030}';
  document.head.append(s);
}
function aviso(texto, botoes = [], erro = false) {
  let box = $('rf-nuvem-aviso');
  if (!box) { box = document.createElement('div'); box.id = 'rf-nuvem-aviso'; box.setAttribute('role', 'alert'); document.body.append(box); }
  box.className = erro ? 'erro' : '';
  const p = document.createElement('p'); p.textContent = texto;
  const acoes = document.createElement('div');
  botoes.forEach(([rotulo, fn], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = rotulo; if (i === 0) b.className = 'primario'; b.onclick = fn; acoes.append(b); });
  if (!botoes.length) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Fechar'; b.onclick = fecharAviso; acoes.append(b); }
  box.replaceChildren(p, acoes);
}
function fecharAviso() { const b = $('rf-nuvem-aviso'); if (b) b.remove(); }
function status(txt, cls = '') {
  document.querySelectorAll('.local-tag').forEach(e => { e.textContent = '● ' + txt; e.classList.remove('salvando', 'erro'); if (cls) e.classList.add(cls); });
}
const hora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

/* ---------------- gravação ---------------- */
Storage.prototype.setItem = function (k, v) {
  setOrig.call(this, k, v);
  if (this === ls && ligado && CHAVES[k] && pode(CHAVES[k]) && semCarimbo(v) !== ultimo[k]) marcar(k);
};
function marcar(k) {
  sujos.add(k); status('Salvando…', 'salvando');
  clearTimeout(timer); timer = setTimeout(enviar, 700);
}
async function enviar() {
  if (enviando) return enviando;
  clearTimeout(tentarDeNovo);
  enviando = (async () => {
    let falhou = false;
    for (const k of [...sujos]) {
      if (travadas.has(k)) { sujos.delete(k); continue; }
      const v = getOrig.call(ls, k); sujos.delete(k);
      if (v === null || semCarimbo(v) === ultimo[k]) continue;
      try {
        versoes[k] = await api('/rest/v1/rpc/salvar_dado', { method: 'POST', body: JSON.stringify({ p_chave: k, p_conteudo: v, p_versao: versoes[k] || 0 }) });
        ultimo[k] = semCarimbo(v);
      } catch (e) {
        const msg = (e.dados && e.dados.message) || e.message;
        if (msg === 'conflito') { travadas.add(k); conflito(k); }
        else if (msg === 'sem_permissao') { travadas.add(k); aviso('Seu usuário não tem mais permissão para alterar «' + NOMES[CHAVES[k]] + '». Fale com o master.', [], true); }
        else { sujos.add(k); falhou = true; }
      }
    }
    if (falhou) { status('Sem conexão — tentando salvar de novo', 'erro'); tentarDeNovo = setTimeout(enviar, 8000); }
    else if (sujos.size) setTimeout(enviar, 0);
    else if (travadas.size) status('Alterações não salvas — veja o aviso', 'erro');
    else status('Salvo na nuvem às ' + hora());
  })().finally(() => { enviando = null; });
  return enviando;
}
function conflito(k) {
  aviso('Outra pessoa salvou alterações em «' + NOMES[CHAVES[k]] + '» enquanto você trabalhava. Suas últimas alterações nesse módulo ainda não foram para a nuvem.', [
    ['Carregar a versão da nuvem', () => { travadas.delete(k); delete ultimo[k]; location.reload(); }],
    ['Manter as minhas (substitui a da nuvem)', async () => {
      try {
        const r = await api('/rest/v1/dados?select=versao&chave=eq.' + encodeURIComponent(k));
        versoes[k] = r.length ? r[0].versao : 0; travadas.delete(k); delete ultimo[k]; fecharAviso(); marcar(k);
      } catch (e) { aviso('Não foi possível falar com o servidor. Tente de novo.', [], true); }
    }]
  ], true);
}
const pendente = () => sujos.size > 0 || !!enviando || travadas.size > 0;
window.addEventListener('beforeunload', e => { if (ligado && pendente()) { e.preventDefault(); e.returnValue = ''; } });

/* ---------------- alterações de outras pessoas ---------------- */
let avisouNovidade = false;
async function verificarNovidades() {
  if (!ligado || document.hidden || avisouNovidade) return;
  try {
    const linhas = await api('/rest/v1/dados?select=chave,versao');
    // o estoque do WMS entra sozinho no Coletor e no Estoque e Pulmão, sem aviso
    const mudou = linhas.filter(l => pode(CHAVES[l.chave]) && l.chave !== 'riosfarma.pulmao.estoque.v1' && !(CHAVES[l.chave] === 'pul' && document.body.dataset.mod === 'col') && l.versao > (versoes[l.chave] || 0) && !sujos.has(l.chave) && !travadas.has(l.chave));
    if (mudou.length) {
      avisouNovidade = true;
      const mods = [...new Set(mudou.map(l => NOMES[CHAVES[l.chave]]))].join(', ');
      aviso('Há alterações novas feitas por outras pessoas em: ' + mods + '.', [
        ['Atualizar agora', async () => { await enviar(); location.reload(); }],
        ['Depois', () => { fecharAviso(); setTimeout(() => { avisouNovidade = false; }, 5 * 60000); }]
      ]);
    }
  } catch (e) { /* tenta na próxima */ }
}
setInterval(verificarNovidades, 60000);
document.addEventListener('visibilitychange', verificarNovidades);

/* ---------------- baixar sem recarregar a página (Coletor) ---------------- */
async function baixar(chaves) {
  const linhas = await api('/rest/v1/dados?select=chave,versao');
  const novas = linhas.filter(l => chaves.includes(l.chave) && podeLer(CHAVES[l.chave]) && l.versao > (versoes[l.chave] || 0) && !sujos.has(l.chave) && !travadas.has(l.chave)).map(l => l.chave);
  if (!novas.length || enviando) return false;
  const dados = await api('/rest/v1/dados?select=chave,conteudo,versao&chave=in.(' + novas.map(k => encodeURIComponent('"' + k + '"')).join(',') + ')');
  for (const d of dados) {
    if (sujos.has(d.chave) || enviando) continue; // alterado aqui enquanto baixava: vale o que está sendo enviado
    setOrig.call(ls, d.chave, d.conteudo); versoes[d.chave] = d.versao; ultimo[d.chave] = semCarimbo(d.conteudo);
  }
  return dados.length > 0;
}

/* ---------------- dados antigos deste navegador (cópia de segurança) ---------------- */
function guardarAntigos(antigos) {
  return new Promise(res => {
    try {
      const r = indexedDB.open('riosfarma-nuvem', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('antigos');
      r.onsuccess = () => { const tx = r.result.transaction('antigos', 'readwrite'); tx.objectStore('antigos').put({ em: new Date().toISOString(), dados: antigos }, 'copia'); tx.oncomplete = () => res(true); tx.onerror = () => res(false); };
      r.onerror = () => res(false);
    } catch (e) { res(false); }
  });
}
function baixarAntigos() {
  const r = indexedDB.open('riosfarma-nuvem', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('antigos');
  r.onsuccess = () => {
    const q = r.result.transaction('antigos').objectStore('antigos').get('copia');
    q.onsuccess = () => {
      if (!q.result) { aviso('Não há cópia antiga guardada neste navegador.'); return; }
      const blob = new Blob([JSON.stringify(q.result, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'portal-dados-antigos-deste-navegador.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
  };
}

/* ---------------- carga inicial ---------------- */
async function carregar() {
  const p = await api('/rest/v1/perfis?select=*&user_id=eq.' + encodeURIComponent(sessao.user_id));
  perfil = p && p[0];
  if (!perfil || !perfil.ativo) { const e = new Error('sem_perfil'); e.semPerfil = true; throw e; }
  const linhas = await api('/rest/v1/dados?select=chave,conteudo,versao');
  const nuvem = Object.fromEntries(linhas.map(l => [l.chave, l]));
  const primeiraVez = !getOrig.call(ls, MARCA), antigos = {};
  for (const k of Object.keys(CHAVES)) {
    const local = getOrig.call(ls, k);
    if (!podeLer(CHAVES[k])) { if (local !== null) ls.removeItem(k); continue; }
    const n = nuvem[k];
    if (n) {
      if (primeiraVez && local !== null && local !== n.conteudo) antigos[k] = local;
      setOrig.call(ls, k, n.conteudo); versoes[k] = n.versao; ultimo[k] = semCarimbo(n.conteudo);
    } else {
      versoes[k] = 0;
      if (local !== null && pode(CHAVES[k])) sujos.add(k); // nada na nuvem ainda: este navegador envia o que tem
    }
  }
  if (Object.keys(antigos).length && await guardarAntigos(antigos))
    setTimeout(() => aviso('Este navegador tinha dados próprios, diferentes dos da nuvem. O portal agora mostra os dados da nuvem; uma cópia dos antigos ficou guardada aqui.',
      [['Baixar a cópia', baixarAntigos], ['Fechar', fecharAviso]]), 800);
  setOrig.call(ls, MARCA, new Date().toISOString());
  ligado = true;
}

/* ---------------- montar o portal ---------------- */
function montarDom() {
  const tpl = $('rf-app'), scripts = [];
  for (const n of [...tpl.content.childNodes]) {
    if (n.nodeName === 'SCRIPT') { scripts.push(n.textContent); continue; }
    document.body.insertBefore(document.importNode(n, true), tpl);
  }
  tpl.remove();
  return scripts;
}
function executar(scripts) {
  for (const code of scripts) { const s = document.createElement('script'); s.textContent = code; document.body.append(s); }
}

function telaLogin(msg) {
  const a = $('auth'); a.hidden = false; $('auth-setup').hidden = true; $('auth-login').hidden = false;
  ['home'].forEach(id => { const e = $(id); if (e) e.inert = true; });
  const asd = document.querySelector('aside'), ws = document.querySelector('.workspace');
  if (asd) asd.inert = true; if (ws) ws.inert = true;
  $('auth-msg').textContent = msg || '';
  setTimeout(() => $('li-user').focus(), 30);
}

async function iniciar(scripts) {
  try { await carregar(); }
  catch (e) {
    if (e.semPerfil) { gravarSessao(null); telaLogin('Seu usuário não está liberado no portal. Fale com o responsável pelo acesso master.'); return; }
    if (e.status === 401 || e.status === 400) { gravarSessao(null); telaLogin('Sua sessão expirou. Entre de novo.'); return; }
    telaLogin('Não foi possível conectar ao servidor. Verifique a internet e tente de novo.'); gravarSessao(sessao); return;
  }
  $('auth').hidden = true;
  executar(scripts);
  if (sujos.size) marcar([...sujos][0]); else status('Salvo na nuvem');
}

window.RFNuvem = {
  get perfil() { return perfil; },
  async usuarios(acao, dados = {}) {
    return api('/functions/v1/usuarios', { method: 'POST', body: JSON.stringify({ acao, ...dados }) });
  },
  api, baixar, pode: mod => pode(mod),
  salvarPendentes: () => enviar(),
  async sair() {
    if (pendente()) {
      await enviar().catch(() => {});
      if (pendente() && !confirm('Há alterações que ainda não foram salvas na nuvem. Sair mesmo assim?')) return;
    }
    ligado = false;
    try { await fetch(CFG.url + '/auth/v1/logout?scope=local', { method: 'POST', headers: { apikey: CFG.chave, Authorization: 'Bearer ' + sessao.access_token } }); } catch (e) {}
    gravarSessao(null);
    Object.keys(CHAVES).forEach(k => ls.removeItem(k));
    location.reload();
  },
  baixarAntigos
};

/* ---------------- início ---------------- */
estilo();
const scripts = montarDom();
document.querySelectorAll('.auth-note').forEach(e => { e.textContent = 'Os registros ficam salvos na nuvem da Riosfarma e aparecem para todos os usuários com acesso ao módulo.'; });
document.querySelectorAll('.home-foot:not(#home-none)').forEach(e => { if (/internet/.test(e.textContent)) e.textContent = '● Dados salvos na nuvem · mesmos dados em qualquer computador'; });
status('Conectando…');

$('auth-login').addEventListener('submit', async ev => {
  ev.preventDefault();
  const login = $('li-user').value.trim().toLowerCase(), senha = $('li-pass').value, btn = ev.submitter || $('auth-login').querySelector('button[type=submit]');
  if (!login || !senha) return;
  $('auth-msg').textContent = 'Entrando…'; if (btn) btn.disabled = true;
  try {
    gravarSessao(montarSessao(await auth('token?grant_type=password', { email: login.includes('@') ? login : login + '@' + CFG.dominio, password: senha })));
    $('auth-login').reset();
    await iniciar(scripts);
  } catch (e) {
    $('auth-msg').textContent = e.status === 400 ? 'Usuário ou senha incorretos (ou usuário desativado).' : 'Não foi possível conectar ao servidor. Verifique a internet e tente de novo.';
    $('li-pass').value = ''; $('li-pass').focus();
  } finally { if (btn) btn.disabled = false; }
});
document.querySelectorAll('#auth-login [data-show]').forEach(c => c.addEventListener('change', () => c.dataset.show.split(',').forEach(id => { $(id).type = c.checked ? 'text' : 'password'; })));

sessao = lerSessao();
if (sessao && sessao.refresh_token) iniciar(scripts); else telaLogin();
})();
