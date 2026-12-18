/* Portal — Coletor: estrutura da tela (cabeçalho, busca, menu em gaveta e barra de baixo) em #col-root.
 * Ocupa a tela toda enquanto o módulo está aberto. As rotas usam o endereço (#/mapa, #/produtos?q=...). */
(function (g) {
  'use strict';
  const RF = (g.CRF = g.CRF || {});
  const { esc } = RF.util;
  const $ = (id) => document.getElementById(id);

  const MENU = [
    ['mapa', '🗺', 'Mapa do pulmão'], ['produtos', '📦', 'Produtos'], ['vazios', '⬜', 'Endereços vazios'], ['movimentar', '🔔', 'Sugestões'],
    ['fora', '↪', 'Fora do endereço'], ['sequencia', '⚠', 'Sequência irregular'], ['lotes', '🧩', 'Lotes em vários endereços'],
    ['fixos', '★', 'Endereços fixos'], ['controlados', '🔒', 'Controlados'],
  ];
  const KEYS = MENU.map((m) => m[0]);
  const TABS = [['mapa', '🗺', 'Mapa'], ['produtos', '📦', 'Produtos'], ['vazios', '⬜', 'Vazios'], ['movimentar', '🔔', 'Sugestões']];

  const pages = {};
  let current = null, mounted = false, loaded = false;
  const active = () => document.body.dataset.mod === 'col';
  const isMobile = () => true;
  const root = () => $('col-root');

  /* Camada para janelas e avisos (fica no <body>, com o visual do módulo). */
  function layer() {
    let l = $('col-layer');
    if (!l) { l = document.createElement('div'); l.id = 'col-layer'; l.className = 'col is-mobile'; document.body.appendChild(l); }
    return l;
  }

  const setOpen = (o) => { root().classList.toggle('menu-open', o); $('col-menu').setAttribute('aria-expanded', String(o)); };

  function mount() {
    if (mounted) return;
    mounted = true;
    root().innerHTML = `
      <div class="topbar" role="banner">
        <button type="button" class="btn ghost sm menu-btn" id="col-menu" aria-controls="col-sidebar" aria-expanded="false" title="Menu" aria-label="Menu">☰</button>
        <div class="brand"><div><strong>COLETOR</strong></div></div>
        <div class="top-info" id="col-top-info"></div>
        <button type="button" class="btn ghost sm" id="col-sync" title="Buscar o estoque atualizado" aria-label="Atualizar dados">🔄</button>
        <div class="top-actions"><button type="button" class="btn ghost sm" id="col-sair" title="Voltar para a tela inicial do portal">Portal</button></div>
      </div>
      <form class="addr-go" id="addr-go" role="search" autocomplete="off">
        <label class="sr" for="addr-in">Endereço, código, produto ou lote</label>
        <button class="btn secondary" type="button" id="addr-kb">ABC</button>
        <input id="addr-in" type="text" inputmode="decimal" enterkeyhint="search" maxlength="60" autocapitalize="off" placeholder="📍 Endereço ou produto" spellcheck="false">
        <button class="btn primary" type="submit">Ver</button>
        <div class="addr-list" id="addr-list" hidden></div>
      </form>
      <nav class="sidebar" id="col-sidebar" aria-label="Telas do coletor"><ul>${MENU.map(([k, i, l]) => `<li><a href="#/${k}" data-route="${k}"><span class="mi" aria-hidden="true">${i}</span><span>${esc(l)}</span><span class="badge" data-badge="${k}" hidden></span></a></li>`).join('')}</ul></nav>
      <div id="col-content" tabindex="-1"></div>
      <nav class="tabbar" aria-label="Atalhos">${TABS.map(([k, i, l]) => `<a href="#/${k}" data-route="${k}"><span aria-hidden="true">${i}</span>${l}<b class="badge" data-badge="${k}" hidden></b></a>`).join('')}</nav>`;
    $('col-menu').onclick = () => setOpen(!root().classList.contains('menu-open'));
    $('col-sidebar').addEventListener('click', (e) => { if (e.target.closest('a[data-route]')) setOpen(false); });
    $('col-sync').onclick = () => syncNow(true);
    $('col-sair').onclick = () => { const b = $('go-home'); if (b) b.click(); };
    g.addEventListener('hashchange', () => { if (active() && /^#\//.test(location.hash)) renderRoute(); });
    RF.store.onChange(() => paintTopInfo());
    RF.mobile.init(setOpen);
    setInterval(() => { if (active() && !document.hidden) syncNow(false); }, 120000);
    document.addEventListener('visibilitychange', () => { if (active() && !document.hidden) syncNow(false); });
  }

  /* ---------------- rotas ---------------- */
  function parseHash() {
    const [path, qs] = location.hash.replace(/^#\/?/, '').split('?');
    const params = {};
    if (qs) for (const part of qs.split('&')) { const [k, v] = part.split('='); if (k) params[decodeURIComponent(k)] = decodeURIComponent(v || ''); }
    return { key: pages[path] && KEYS.includes(path) ? path : 'mapa', params };
  }
  function go(key, params) {
    const qs = params ? Object.entries(params).filter(([, v]) => v != null && v !== '').map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&') : '';
    const target = `#/${key}${qs ? '?' + qs : ''}`;
    document.querySelectorAll('#col-layer .modal-back').forEach((m) => m.remove());
    if (location.hash === target) renderRoute();
    else location.hash = target;
  }

  let seq = 0;
  async function renderRoute() {
    mount();
    const my = ++seq;
    const content = $('col-content');
    const { key, params } = parseHash();
    current = { key, params };
    document.querySelectorAll('.page').forEach((s) => { s.hidden = s.id !== 'col-page'; });
    for (const a of root().querySelectorAll('a[data-route]')) {
      const on = a.dataset.route === key;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
    try {
      if (!loaded) { await RF.store.load(); loaded = true; }
      else if (RF.db.syncFromStorage()) await RF.store.load();
    } catch (e) { console.error(e); content.innerHTML = `<div class="alert error">Não foi possível ler o estoque: ${esc(e.message)}</div>`; return; }
    if (my !== seq || !active()) return;
    content.innerHTML = '';
    try { pages[key].render(content, params); }
    catch (e) { console.error(e); content.innerHTML = `<div class="alert error">Erro ao abrir a página: ${esc(e.message)}</div>`; }
    paintTopInfo();
    content.scrollTop = 0;
  }

  /* ---------------- atualização ---------------- */
  const aparelhoMovel = () => /Android|iPhone|iPad|Mobile/i.test(g.navigator.userAgent);
  const podeConsultarWms = () => !aparelhoMovel() && !!(g.PRF && g.PRF.wms) && (!g.RFNuvem || g.RFNuvem.pode('pul'));
  let sincronizando = false;
  /** Recebe o estoque e as marcas da nuvem. No computador, o botão antes consulta o WMS, igual ao Estoque e Pulmão. */
  async function syncNow(manual) {
    if (sincronizando || !loaded) return;
    sincronizando = true;
    const b = $('col-sync');
    if (b && manual) { b.disabled = true; b.textContent = '⏳'; }
    try {
      const antes = RF.store.state.version;
      const pede = manual && !podeConsultarWms() && !!g.RFNuvem && !!(g.PRF && g.PRF.wms);
      let resposta = '', falha = '';
      if (pede) { try { resposta = await g.PRF.wms.pedir(RF.ui.toast); } catch (e) { falha = e.message; } } // o computador do WMS consulta e devolve pela nuvem
      else if (manual && podeConsultarWms()) await g.PRF.wms.atualizar(); // avisa na tela se o serviço estiver desligado
      await RF.cloud.syncFeitos().catch(() => {}); // antes de trocar os dados, envia o que foi marcado aqui
      const r = await RF.cloud.pull();
      if (r.atualizado) await RF.cloud.syncFeitos().catch(() => {});
      const ocupado = document.querySelector('#col-layer .modal-back') || /^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '');
      if (active() && RF.store.state.version !== antes && (manual || !ocupado)) {
        const topo = $('col-content').scrollTop;
        await renderRoute();
        if (!manual) $('col-content').scrollTop = topo;
      }
      if (falha) RF.ui.toast(falha, 'error');
      else if (pede) RF.ui.toast(resposta || 'Estoque atualizado.');
      else if (manual && !podeConsultarWms()) RF.ui.toast(r.atualizado ? 'Dados atualizados.' : r.vazio ? 'Ainda não há estoque na nuvem.' : 'Os dados já estão atualizados.');
    } catch (e) {
      console.error(e);
      if (manual) RF.ui.toast('Sem conexão com a nuvem. Mostrando os últimos dados deste aparelho.', 'error');
    } finally {
      sincronizando = false;
      if (b) { b.disabled = false; b.textContent = '🔄'; }
      paintTopInfo();
    }
  }

  function paintTopInfo() {
    const el = $('col-top-info');
    if (!el || !RF.store.state.loaded) return;
    const li = RF.store.state.lastImport;
    el.innerHTML = li
      ? `<span title="Data do estoque exibido">Estoque de <strong>${esc(RF.util.fmtDateTime(li.data))}</strong>${RF.cloud.info().estado === 'erro' ? ' · <span class="warn-text">sem conexão</span>' : ''}</span>`
      : '<span class="warn-text">Sem estoque — toque em 🔄</span>';
    const an = RF.store.analysis();
    const badges = {
      movimentar: an.hasImport ? RF.store.pendingSuggestions(an).length : 0, fora: an.outOfPlace.length, sequencia: an.seqIrregular.length,
      lotes: an.multiLots.length, controlados: an.controlledOutside.length, fixos: an.fixedWrong.length + an.fixedEmpty.length,
    };
    for (const b of root().querySelectorAll('[data-badge]')) {
      const n = badges[b.dataset.badge];
      b.textContent = n ? (n > 999 ? '999+' : String(n)) : '';
      b.hidden = !n;
    }
  }

  const heading = (title, desc, actions) => `<div class="page-head"><div><h1>${esc(title)}</h1>${desc ? `<p class="lead">${desc}</p>` : ''}</div><div class="page-actions">${actions || ''}</div></div>`;
  const noImportNotice = () => (RF.store.state.lastImport ? '' : '<div class="alert info">ℹ Ainda não há estoque. Toque em 🔄 para buscar do WMS.</div>');

  /* ---------------- entrada e saída do módulo ---------------- */
  // Os dois módulos usam os mesmos ids dentro das telas: ao trocar, a tela do outro é esvaziada.
  new MutationObserver(() => {
    if (active()) { const p = $('pul-content'); if (p) p.innerHTML = ''; return; }
    if (!mounted) return;
    setOpen(false);
    $('col-content').innerHTML = '';
    document.querySelectorAll('#col-layer .modal-back').forEach((m) => m.remove());
  }).observe(document.body, { attributes: true, attributeFilter: ['data-mod'] });

  // o portal clica em #nav-col ao entrar no módulo
  const start = $('nav-col');
  if (start) start.addEventListener('click', async (e) => {
    if (!e.target.closest('[data-route]')) return;
    if (location.hash !== '#/mapa') history.replaceState(history.state, '', '#/mapa'); // não deixa a tela de outro módulo no "Voltar"
    await renderRoute();
    syncNow(false);
  });

  function homeSummary() {
    try {
      const raw = g.localStorage.getItem('riosfarma.pulmao.estoque.v1');
      const li = raw && JSON.parse(raw).lastImport;
      return li ? 'Estoque de ' + RF.util.fmtDateTime(li.data) : 'Nenhum estoque disponível';
    } catch (_) { return ''; }
  }

  RF.router = { register: (k, d) => { pages[k] = d; }, go, refresh: renderRoute, get current() { return current; } };
  RF.layout = { heading, noImportNotice, paintTopInfo, isMobile, syncNow, layer, root, active, aoReceberFeitos() {} };
  g.RF = g.RF || {};
  g.RF.col = { paintHome() { const el = $('home-col-count'); if (el) el.textContent = homeSummary(); } };
})(window);
