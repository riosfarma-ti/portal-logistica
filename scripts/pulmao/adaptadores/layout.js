/* Portal — Estoque e Pulmão: estrutura dentro do portal.
 * O menu é o do portal (#nav-pul); as telas são desenhadas em #pul-content. A rota fica no endereço
 * (#/mapa, #/produtos?q=...) como no sistema original, para os links internos continuarem funcionando. */
(function (g) {
  'use strict';
  const RF = (g.PRF = g.PRF || {});
  const { esc } = RF.util;

  const MENU = [
    { key: 'dashboard', label: 'Dashboard', icon: '▦' },
    { key: 'alertas', label: 'Alertas e sugestões', icon: '⚑' },
    { key: 'produtos', label: 'Produtos', icon: '☷' },
    { key: 'mapa', label: 'Mapa do pulmão', icon: '⌗' },
    { key: 'flowrack', label: 'Flowrack', icon: '▤' },
    { key: 'vazios', label: 'Endereços vazios', icon: '□' },
    { key: 'fora', label: 'Fora do endereço', icon: '↪' },
    { key: 'sequencia', label: 'Sequência irregular', icon: '⚠' },
    { key: 'lotes', label: 'Lotes em vários endereços', icon: '⧉' },
    { key: 'fixos', label: 'Endereços fixos', icon: '★' },
    { key: 'controlados', label: 'Controlados', icon: '⊘' },
    { key: 'relatorios', label: 'Relatórios', icon: '⎙' },
    { key: 'validades', label: 'Validades', icon: '⏳' },
    { key: 'importar', label: 'Importar relatórios', icon: '⬆' },
    { key: 'historico', label: 'Histórico de importações', icon: '↺' },
    { key: 'configuracoes', label: 'Backup e Dados', icon: '⇄' },
  ];
  const KEYS = MENU.map((m) => m.key);

  const pages = {};
  let current = null, mounted = false, loaded = false;
  const $ = (id) => document.getElementById(id);
  const active = () => document.body.dataset.mod === 'pul';

  const logoSrc = () => '';
  const isMobile = () => false;

  /* Camada para janelas e avisos (fica no <body>, com o visual do módulo). */
  function layer() {
    let l = $('pul-layer');
    if (!l) { l = document.createElement('div'); l.id = 'pul-layer'; l.className = 'pul'; document.body.appendChild(l); }
    return l;
  }

  async function ensureLoaded() {
    if (!loaded) { await RF.store.load(); loaded = true; return; }
    if (RF.db.syncFromStorage()) await RF.store.load();
  }

  /* ---------------- montagem (uma vez) ---------------- */
  function mount() {
    if (mounted) return;
    mounted = true;
    $('pul-content').addEventListener('click', (e) => {
      if (e.target.closest('[data-print-page]')) {
        const h = $('pul-content').querySelector('.page-head h1');
        RF.ui.printPage($('pul-content'), h ? h.textContent : document.title);
      }
    });
    g.addEventListener('hashchange', () => { if (active() && /^#\//.test(location.hash)) renderRoute(); });
    RF.store.onChange(() => paintTopInfo());
    quickSearch();
  }

  /** Mostra a seção do módulo no portal e marca o item do menu. */
  function showSection(key) {
    document.querySelectorAll('.page').forEach((s) => { s.hidden = s.id !== 'pul-page'; });
    const gm = $('go-master'); if (gm) gm.classList.remove('active');
    for (const b of document.querySelectorAll('#nav-pul [data-route]')) {
      const on = b.dataset.route === key;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
  }

  /* ---------------- rotas ---------------- */
  function parseHash() {
    const h = location.hash.replace(/^#\/?/, '');
    const [path, qs] = h.split('?');
    const params = {};
    if (qs) for (const part of qs.split('&')) { const [k, v] = part.split('='); if (k) params[decodeURIComponent(k)] = decodeURIComponent(v || ''); }
    return { key: pages[path] && KEYS.includes(path) ? path : 'dashboard', params };
  }

  function go(key, params) {
    mount();
    const qs = params ? Object.entries(params).filter(([, v]) => v != null && v !== '').map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&') : '';
    const target = `#/${key}${qs ? '?' + qs : ''}`;
    document.querySelectorAll('#pul-layer .modal-back').forEach((m) => m.remove());
    if (location.hash === target) renderRoute();
    else location.hash = target; // hashchange desenha a tela
  }

  let seq = 0;
  async function renderRoute() {
    mount();
    const my = ++seq;
    const content = $('pul-content');
    const { key, params } = parseHash();
    current = { key, params };
    showSection(key);
    try { await ensureLoaded(); }
    catch (e) { console.error(e); content.innerHTML = `<div class="alert error">Não foi possível ler os dados do Estoque e Pulmão: ${esc(e.message)}</div>`; return; }
    if (my !== seq) return;
    const page = pages[key];
    content.innerHTML = '';
    try { page.render(content, params); }
    catch (e) { console.error(e); content.innerHTML = `<div class="alert error">Erro ao abrir a página: ${esc(e.message)}</div>`; }
    paintTopInfo();
    g.scrollTo(0, 0);
  }

  function register(key, def) { pages[key] = def; }

  /* ---------------- topo: último relatório e busca rápida ---------------- */
  function paintTopInfo() {
    const el = $('pul-top-info');
    const li = RF.store.state.lastImport;
    if (el) el.innerHTML = li
      ? `<span title="Último relatório aplicado">📄 Último relatório: <strong>${esc(RF.util.fmtDateTime(li.data))}</strong>${li.arquivo ? ' · ' + esc(li.arquivo) : ''}</span>`
      : '<span class="warn-text">⚠ Nenhum relatório de estoque aplicado</span>';
    const w = RF.wms && RF.wms.estado(), btn = $('pul-wms');
    if (el && w && w.consultadoEm) el.insertAdjacentHTML('beforeend', `<span class="pul-conf"> · conferido no WMS em ${esc(RF.util.fmtDateTime(w.consultadoEm))}</span>`);
    if (btn && w) { btn.disabled = w.emCurso; btn.textContent = w.emCurso ? '⏳ Consultando o WMS…' : '🔄 Atualizar do WMS'; }
    if (!RF.store.state.loaded) return;
    const an = RF.store.analysis();
    const nPend = an.hasImport ? RF.store.pendingSuggestions(an).length : 0;
    const badges = {
      alertas: nPend, fora: an.outOfPlace.length, sequencia: an.seqIrregular.length,
      lotes: an.multiLots.length, validades: an.validity.length, controlados: an.controlledOutside.length,
      fixos: an.fixedWrong.length + an.fixedEmpty.length,
    };
    for (const b of document.querySelectorAll('#nav-pul [data-badge]')) {
      const n = badges[b.dataset.badge];
      b.textContent = n ? (n > 999 ? '999+' : String(n)) : '';
      b.hidden = !n;
    }
  }

  function quickSearch() {
    const inp = $('pul-qs');
    const list = $('pul-qs-list');
    if (!inp || !list) return;
    const U = RF.util;
    let items = [], sel = -1;
    const close = () => { list.hidden = true; sel = -1; };
    const openItem = (it) => {
      close(); inp.blur();
      if (it.addr) RF.ui.map.showAddress(it.addr);
      else go('produtos', { q: it.q });
    };
    const paint = () => {
      list.innerHTML = items.map((it, i) => `<button type="button" role="option" class="qs-item ${i === sel ? 'on' : ''}" data-i="${i}" aria-selected="${i === sel}">${it.html}</button>`).join('');
      list.hidden = !items.length;
    };
    const search = () => {
      const raw = inp.value.trim();
      if (raw.length < 2 || !RF.store.state.loaded) { items = []; paint(); return; }
      const an = RF.store.analysis();
      const q = U.fold(raw);
      const out = [];
      const addrQ = raw.replace(/[^0-9]/g, '');
      if (/^[0-9.\s-]+$/.test(raw) && addrQ.length >= 4) {
        for (const a of an.addresses) if (a.endereco.replace(/\./g, '').startsWith(addrQ)) { out.push({ addr: a.endereco, html: `📍 <b>${esc(a.endereco)}</b> <span class="muted">${a.status === 'vazio' ? (a.fixo ? 'Fixo vazio' : 'vazio') : `${a.produtos.length} produto(s)`}</span>` }); if (out.length >= 5) break; }
      }
      const seen = new Set();
      for (const r of an.recordsPositive) {
        const k = String(r.codigo);
        if (seen.has(k)) continue;
        if (U.fold(`${r.codigo} ${r.descricao} ${r.lote}`).includes(q)) { seen.add(k); out.push({ q: String(r.lote || '') && U.fold(String(r.lote)).includes(q) && !U.fold(`${r.codigo} ${r.descricao}`).includes(q) ? String(r.lote) : k, html: `📦 <b>${esc(k)}</b> ${esc(r.descricao || '')}` }); }
        if (out.length >= 9) break;
      }
      out.push({ q: raw, html: `🔎 Ver todos os resultados para “<b>${esc(raw)}</b>” em Produtos` });
      items = out; sel = -1; paint();
    };
    inp.addEventListener('input', RF.util.debounce(search, 120));
    inp.addEventListener('focus', () => { if (inp.value.trim().length >= 2) search(); });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); paint(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(-1, sel - 1); paint(); }
      else if (e.key === 'Escape') { close(); inp.blur(); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        const raw = inp.value.trim();
        if (!raw) return;
        if (sel >= 0) return openItem(items[sel]);
        const an = RF.store.analysis();
        const m = raw.match(/^(\d{2})[.\s-]?(\d{2})[.\s-]?(\d{2})$/);
        if (m && an.addrIndex.has(`${m[1]}.${m[2]}.${m[3]}`)) return openItem({ addr: `${m[1]}.${m[2]}.${m[3]}` });
        openItem({ q: raw });
      }
    });
    list.addEventListener('mousedown', (e) => { const b = e.target.closest('[data-i]'); if (b) { e.preventDefault(); openItem(items[Number(b.dataset.i)]); } });
    inp.addEventListener('blur', () => setTimeout(close, 150));
    document.addEventListener('keydown', (e) => { if (active() && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); inp.focus(); inp.select(); } });
  }

  /** Cabeçalho padrão de página. */
  function heading(title, desc, actionsHtml) {
    const printBtn = `<button class="btn secondary sm" data-print-page title="Imprimir ou salvar em PDF os dados desta página">🖨 Imprimir página</button>`;
    return `<div class="page-head"><div><p class="eyebrow">ESTOQUE E PULMÃO</p><h1>${esc(title)}</h1>${desc ? `<p class="lead">${desc}</p>` : ''}</div><div class="page-actions">${actionsHtml || ''}${printBtn}</div></div>`;
  }

  function noImportNotice() {
    return RF.store.state.lastImport ? '' : `<div class="alert info">ℹ Nenhum relatório de estoque foi aplicado ainda. As ocupações e os vazios só são conhecidos depois da primeira importação. <a href="#/importar">Importar relatório</a></div>`;
  }

  /** Resumo para o cartão da tela inicial do portal. */
  function homeSummary() {
    try {
      RF.db.syncFromStorage();
      const raw = g.localStorage.getItem('riosfarma.pulmao.estoque.v1');
      if (!raw) return 'Nenhum relatório de estoque aplicado';
      const d = JSON.parse(raw), li = d && d.lastImport;
      return li ? 'Último relatório: ' + RF.util.fmtDateTime(li.data) + ' · ' + RF.util.fmtNum(li.quantidade || 0) + ' registros' : 'Nenhum relatório de estoque aplicado';
    } catch (_) { return ''; }
  }

  /* o menu do portal funciona desde o início (o portal clica em "Dashboard" ao entrar no módulo) */
  const navEl = $('nav-pul');
  if (navEl) navEl.addEventListener('click', (e) => { const b = e.target.closest('[data-route]'); if (b) go(b.dataset.route); });

  const noop = () => {};
  RF.router = { register, go, refresh: renderRoute, get current() { return current; }, MENU };
  RF.layout = { showLogin: noop, startShell: () => go('dashboard'), heading, paintTopInfo, noImportNotice, logoSrc, isMobile, syncNow: noop, MOBILE_KEYS: [], layer, homeSummary, MENU };
})(window);
