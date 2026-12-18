/* Portal — Estoque e Pulmão: persistência.
 * Substitui o IndexedDB do sistema original mantendo a mesma interface (RF.db):
 *   kv e stock → localStorage, em duas chaves que o portal sincroniza com a nuvem:
 *     riosfarma.pulmao.estoque.v1 → estoque atual (compacto), última importação, flowrack e doca
 *     riosfarma.pulmao.v1         → cadastro fixo, posições, bloqueios, controlados, configurações e marcas
 *   imports (histórico com cópias do estoque) → IndexedDB próprio, só neste computador. */
(function (g) {
  'use strict';
  const RF = (g.PRF = g.PRF || {});
  const KCFG = 'riosfarma.pulmao.v1', KEST = 'riosfarma.pulmao.estoque.v1', APP = 'RIOSFARMA-PULMAO';
  const LOCAL_ONLY = new Set(['users', 'schema', 'migration', 'legacy']); // não vão para a nuvem
  const EST_KV = new Set(['lastImport', 'flowrack', 'doca']);
  const HIST_DB = 'riosfarma-portal-pulmao-historico';

  let kv = {}, stock = [], memo = {}, rawCfg = null, rawEst = null;

  /* ---------- estoque compacto: colunas + linhas ---------- */
  function pack(list) {
    const cols = [];
    const seen = new Set();
    for (const r of list) for (const k of Object.keys(r)) if (!seen.has(k)) { seen.add(k); cols.push(k); }
    return { cols, rows: list.map((r) => cols.map((c) => (r[c] === undefined ? null : r[c]))) };
  }
  function unpack(p) {
    if (Array.isArray(p)) return p;
    if (!p || !Array.isArray(p.cols) || !Array.isArray(p.rows)) return [];
    return p.rows.map((row) => { const o = {}; p.cols.forEach((c, i) => { if (row[i] !== null) o[c] = row[i]; }); return o; });
  }

  /* ---------- leitura das chaves ---------- */
  function readStorage() {
    const c = g.localStorage.getItem(KCFG), e = g.localStorage.getItem(KEST);
    if (c === rawCfg && e === rawEst) return false;
    let dc = null, de = null;
    try { dc = c ? JSON.parse(c) : null; } catch (_) { dc = null; }
    try { de = e ? JSON.parse(e) : null; } catch (_) { de = null; }
    if (c && (!dc || dc.app !== APP)) throw new Error('Os dados do Estoque e Pulmão salvos neste navegador estão num formato desconhecido.');
    if (e && (!de || de.app !== APP)) throw new Error('O estoque salvo neste navegador está num formato desconhecido.');
    kv = { ...memo, ...((dc && dc.kv) || {}) };
    kv.lastImport = (de && de.lastImport) || null;
    kv.flowrack = de && de.flowrack ? { data: de.flowrack.data, stock: unpack(de.flowrack.stock) } : null;
    kv.doca = de && de.doca ? { data: de.doca.data, stock: unpack(de.doca.stock) } : null;
    stock = unpack(de && de.stock);
    rawCfg = c; rawEst = e;
    return true;
  }
  /** Relê as chaves se outra aba ou a nuvem as alterou. Devolve true quando mudou. */
  function syncFromStorage() {
    try { return readStorage(); } catch (e) { console.error(e); return false; }
  }

  function writeCfg() {
    const pub = {};
    for (const [k, v] of Object.entries(kv)) if (!LOCAL_ONLY.has(k) && !EST_KV.has(k)) pub[k] = v;
    const s = JSON.stringify({ app: APP, version: 1, savedAt: new Date().toISOString(), kv: pub });
    g.localStorage.setItem(KCFG, s);
    rawCfg = s;
  }
  function writeEst() {
    const s = JSON.stringify({ app: APP, version: 1, savedAt: new Date().toISOString(), lastImport: kv.lastImport || null, stock: pack(stock),
      ...(kv.flowrack ? { flowrack: { data: kv.flowrack.data, stock: pack(kv.flowrack.stock) } } : {}),
      ...(kv.doca ? { doca: { data: kv.doca.data, stock: pack(kv.doca.stock) } } : {}) });
    g.localStorage.setItem(KEST, s);
    rawEst = s;
  }

  /* ---------- histórico (IndexedDB local) ---------- */
  let hp = null;
  function hist() {
    if (hp) return hp;
    hp = new Promise((res, rej) => {
      if (!g.indexedDB) return rej(new Error('Este navegador não oferece IndexedDB. Use Chrome ou Edge atualizados.'));
      const q = g.indexedDB.open(HIST_DB, 1);
      q.onupgradeneeded = () => { if (!q.result.objectStoreNames.contains('imports')) q.result.createObjectStore('imports', { keyPath: 'id', autoIncrement: true }); };
      q.onsuccess = () => res(q.result);
      q.onerror = () => rej(q.error);
    });
    hp.catch(() => { hp = null; });
    return hp;
  }
  const reqP = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

  async function get(store, key) {
    if (store === 'kv') { syncFromStorage(); return kv[key]; }
    if (store === 'stock') { syncFromStorage(); return key === 'current' ? stock : undefined; }
    const d = await hist();
    return reqP(d.transaction(store).objectStore(store).get(key));
  }
  async function getAll(store) {
    if (store === 'kv') { syncFromStorage(); return Object.values(kv); }
    if (store === 'stock') { syncFromStorage(); return [stock]; }
    const d = await hist();
    return reqP(d.transaction(store).objectStore(store).getAll());
  }
  async function getAllKv() { syncFromStorage(); return { ...kv }; }

  /** Várias operações de uma vez. kv/estoque só são gravados se tudo der certo. */
  async function tx(stores, fn) {
    const st = { kv: { ...kv }, stock, kvTouched: new Set(), stockTouched: false };
    const commit = () => {
      const prevKv = kv, prevStock = stock;
      kv = st.kv; stock = st.stock;
      for (const k of st.kvTouched) if (LOCAL_ONLY.has(k)) memo[k] = kv[k];
      try {
        if (st.stockTouched || [...st.kvTouched].some((k) => EST_KV.has(k))) writeEst();
        if ([...st.kvTouched].some((k) => !LOCAL_ONLY.has(k) && !EST_KV.has(k))) writeCfg();
      } catch (e) {
        kv = prevKv; stock = prevStock;
        throw /quota/i.test(e && e.name + e.message) ? new Error('O navegador não tem mais espaço para guardar o estoque. Fale com o responsável pelo portal.') : e;
      }
    };
    const local = (t, setOut) => ({
      put: (s, v, k) => {
        if (s === 'kv') { st.kv[k] = v; st.kvTouched.add(k); return null; }
        if (s === 'stock') { st.stock = v; st.stockTouched = true; return null; }
        return k === undefined ? t.objectStore(s).put(v) : t.objectStore(s).put(v, k);
      },
      add: (s, v) => t.objectStore(s).add(v),
      del: (s, k) => {
        if (s === 'kv') { delete st.kv[k]; st.kvTouched.add(k); return null; }
        if (s === 'stock') { st.stock = []; st.stockTouched = true; return null; }
        return t.objectStore(s).delete(k);
      },
      clear: (s) => {
        if (s === 'kv') { for (const k of Object.keys(st.kv)) st.kvTouched.add(k); st.kv = {}; st.kvTouched.add('lastImport'); return null; }
        if (s === 'stock') { st.stock = []; st.stockTouched = true; return null; }
        return t.objectStore(s).clear();
      },
      get: (s, k) => (s === 'kv' ? Promise.resolve(st.kv[k]) : s === 'stock' ? Promise.resolve(st.stock) : reqP(t.objectStore(s).get(k))),
      getAll: (s) => (s === 'kv' ? Promise.resolve(Object.values(st.kv)) : s === 'stock' ? Promise.resolve([st.stock]) : reqP(t.objectStore(s).getAll())),
      setResult: setOut,
      abort: () => { if (t) t.abort(); else throw new Error('Transação cancelada'); },
    });
    syncFromStorage();
    st.kv = { ...kv }; st.stock = stock;
    if (!stores.includes('imports')) {
      let out;
      const r = fn(local(null, (v) => (out = v)));
      if (r && typeof r.then === 'function') await r;
      commit();
      return out;
    }
    const d = await hist();
    return new Promise((res, rej) => {
      const t = d.transaction(['imports'], 'readwrite');
      let out;
      t.oncomplete = () => { try { commit(); res(out); } catch (e) { rej(e); } };
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error || new Error('Transação cancelada'));
      try {
        const r = fn(local(t, (v) => (out = v)));
        if (r && typeof r.then === 'function') r.catch((e) => { try { t.abort(); } catch (_) {} rej(e); });
      } catch (e) { try { t.abort(); } catch (_) {} rej(e); }
    });
  }

  const putKv = (key, value) => tx(['kv'], (t) => t.put('kv', value, key));

  RF.db = {
    open: () => Promise.resolve(true), get, getAll, getAllKv, tx, putKv, syncFromStorage, doca: () => kv.doca || null,
    readLegacy: () => Promise.resolve(null), useDatabase() {}, name: 'nuvem do portal', DB_NAME_DEFAULT: 'nuvem do portal', KEYS: [KCFG, KEST],
  };
})(window);
