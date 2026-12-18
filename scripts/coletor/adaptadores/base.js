/* Portal — Coletor: login, dados e nuvem vêm do portal.
 * Somente leitura do estoque: usa as mesmas chaves do Estoque e Pulmão (riosfarma.pulmao.*), alimentadas pelo botão
 * "Atualizar do WMS", e nunca grava nelas. O que o coletor grava são as marcas de "Feito":
 * neste aparelho (riosfarma.coletor.v1) e na tabela coletor_feitos da nuvem, uma linha por sugestão,
 * para vários coletores marcarem ao mesmo tempo sem conflito. */
(function (g) {
  'use strict';
  const RF = (g.CRF = g.CRF || {});
  const KCFG = 'riosfarma.pulmao.v1', KEST = 'riosfarma.pulmao.estoque.v1', KCOL = 'riosfarma.coletor.v1', APP = 'RIOSFARMA-PULMAO';
  const KEYS = [KCFG, KEST];
  const nuvem = () => (g.RFNuvem && g.RFNuvem.api ? g.RFNuvem : null);
  const portalUser = () => { const u = g.RF && g.RF.user; return u ? String(u.nome || u.login || '') : ''; };

  RF.auth = { current: () => portalUser() || 'Usuário do portal', isMobile: () => true };

  /* ---------- leitura do estoque ---------- */
  let kv = {}, stock = [], rawCfg = null, rawEst = null;
  function unpack(p) {
    if (Array.isArray(p)) return p;
    if (!p || !Array.isArray(p.cols) || !Array.isArray(p.rows)) return [];
    return p.rows.map((row) => { const o = {}; p.cols.forEach((c, i) => { if (row[i] !== null) o[c] = row[i]; }); return o; });
  }
  function ler(k) {
    const s = g.localStorage.getItem(k);
    if (!s) return null;
    let d = null;
    try { d = JSON.parse(s); } catch (_) {}
    if (!d || d.app !== APP) throw new Error('Os dados do estoque estão num formato desconhecido.');
    return d;
  }
  /** Relê as chaves do estoque. Devolve true quando mudaram. */
  function syncFromStorage() {
    const c = g.localStorage.getItem(KCFG), e = g.localStorage.getItem(KEST);
    if (c === rawCfg && e === rawEst) return false;
    const dc = ler(KCFG), de = ler(KEST);
    const k = (dc && dc.kv) || {};
    kv = { fixed: k.fixed, positions: k.positions, blocked: k.blocked, controlledCodes: k.controlledCodes, lastImport: (de && de.lastImport) || null,
      doca: de && de.doca ? { data: de.doca.data, stock: unpack(de.doca.stock) } : null };
    stock = unpack(de && de.stock);
    rawCfg = c; rawEst = e;
    return true;
  }
  function lerFeitos() { try { return JSON.parse(g.localStorage.getItem(KCOL) || 'null'); } catch (_) { return null; } }

  const soLeitura = async () => { throw new Error('O coletor só consulta o estoque. Altere pelo Estoque e Pulmão.'); };
  RF.db = {
    name: 'nuvem do portal', syncFromStorage, doca: () => kv.doca || null, tx: soLeitura,
    getAllKv: async () => { syncFromStorage(); return { ...kv, feitos: lerFeitos() }; },
    get: async (store, key) => { syncFromStorage(); return store === 'stock' && key === 'current' ? stock : undefined; },
    getAll: async () => [],
    putKv: async (key, value) => {
      if (key !== 'feitos') return soLeitura();
      g.localStorage.setItem(KCOL, JSON.stringify(value));
    },
  };

  /* ---------- nuvem ---------- */
  const feitosInfo = { erro: '', semTabela: false };
  const TABELA = '/rest/v1/coletor_feitos';
  let erroPull = '';

  /** Baixa o estoque da nuvem, se houver versão nova. */
  async function pull() {
    const n = nuvem();
    let baixou = false;
    if (n) {
      try { baixou = await n.baixar(KEYS); erroPull = ''; } catch (e) { erroPull = e.message || 'sem conexão'; throw e; }
    }
    const atualizado = syncFromStorage();
    if (atualizado) await RF.store.load();
    // o Estoque e Pulmão aberto nesta mesma página também passa a usar os dados novos
    if (baixou && g.PRF && g.PRF.store && g.PRF.store.state.loaded) { g.PRF.db.syncFromStorage(); await g.PRF.store.load(); }
    return { atualizado, vazio: !RF.store.state.lastImport };
  }

  let fila = Promise.resolve();
  function syncFeitos() {
    const run = fila.then(enviarEReceber);
    fila = run.catch(() => {});
    return run;
  }
  async function enviarEReceber() {
    const n = nuvem();
    if (!n) return { mudou: false };
    try {
      const f = RF.store.state.feitos;
      const pend = f && f.ref ? Object.entries(f.marks || {}).filter(([, v]) => v.pend) : [];
      if (pend.length) {
        await n.api(`${TABELA}?on_conflict=dia,chave`, {
          method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify(pend.map(([chave, v]) => ({ dia: f.ref, chave, feito: v.feito, em: v.em }))),
        });
        await RF.store.feitosEnviados(f.ref, pend.map(([k, v]) => [k, v.em]));
      }
      const ref = RF.store.importRef();
      let mudou = false;
      if (ref) {
        const rows = [];
        for (let de = 0; ; de += 1000) {
          const p = await n.api(`${TABELA}?dia=eq.${ref}&select=chave,feito,em,por&order=chave&limit=1000&offset=${de}`);
          rows.push(...(p || []));
          if (!p || p.length < 1000) break;
        }
        mudou = await RF.store.mergeFeitos(ref, rows);
      }
      feitosInfo.erro = '';
      return { mudou, enviados: pend.length };
    } catch (e) { feitosInfo.erro = e.message || 'sem conexão'; throw e; }
  }

  RF.cloud = { configured: () => !!nuvem(), pull, syncFeitos, feitosInfo, info: () => ({ estado: erroPull ? 'erro' : 'ok', msg: erroPull }) };
})(window);
