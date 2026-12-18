/* Portal — Estoque e Pulmão: atualização direta do WMS (somente leitura).
 * Busca o estoque no serviço local (mcp/sqlserver/servico-estoque.js), que faz só um SELECT no WMSRX.
 * O pulmão passa pela mesma validação da planilha e substitui o estoque atual; o flowrack fica à parte,
 * porque os endereços dele (05.101) não pertencem ao mapa do pulmão. */
(function (g) {
  'use strict';
  const RF = (g.PRF = g.PRF || {});
  const U = RF.util;
  const URL_WMS = 'http://127.0.0.1:4180/estoque';
  // O serviço do WMS só existe em um computador. Os outros aparelhos (coletor, celular) deixam um pedido na nuvem
  // (tabela wms_pedido), e o próprio serviço (mcp/sqlserver/nuvem.js) consulta o WMS, grava o estoque e responde.
  const AQUI = 'riosfarma.wms.aqui', PEDIDO = '/rest/v1/wms_pedido', CHAVES = ['riosfarma.pulmao.v1', 'riosfarma.pulmao.estoque.v1'];
  const temServico = () => g.localStorage.getItem(AQUI) === '1';
  const movel = () => /Android|iPhone|iPad|Mobile/i.test(g.navigator.userAgent);
  const nuvem = () => (g.RFNuvem && g.RFNuvem.api ? g.RFNuvem : null);
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  let consultadoEm = null, emCurso = false;

  async function buscar() {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 60000);
    try {
      let r;
      try { r = await fetch(URL_WMS, { signal: ctl.signal, cache: 'no-store' }); }
      catch (e) {
        throw Object.assign(new Error(ctl.signal.aborted ? 'O WMS demorou demais para responder. Tente de novo.'
          : 'Não foi possível falar com o serviço do WMS. Ele precisa estar ligado neste computador, e o navegador precisa permitir o acesso à rede local.'), { semServico: !ctl.signal.aborted });
      }
      const d = await r.json().catch(() => null);
      if (!r.ok || !d || !Array.isArray(d.linhas)) throw new Error((d && d.erro) || 'Resposta inesperada do serviço do WMS.');
      g.localStorage.setItem(AQUI, '1'); // este navegador alcança o serviço direto
      return d;
    } finally { clearTimeout(timer); }
  }

  async function aplicar(d) {
    const r = await RF.wmsDados.preparar(d, RF.auth.current());
    consultadoEm = d.consultadoEm;
    if (!r.mudou) { if (RF.db.syncFromStorage()) await RF.store.load(); return r; }
    const entrada = { ...r.lastImport, linhasDesconsideradas: r.errors, modo: 'substituição completa', snapshot: r.records };
    // o histórico guarda uma consulta por dia (a última), para não encher com cada clique
    const hoje = U.today(new Date(d.consultadoEm));
    const doDia = (await RF.store.listImports()).find((x) => x.modelo === RF.wmsDados.MODELO && U.today(new Date(x.data)) === hoje);
    await RF.db.tx(['kv', 'stock', 'imports'], (t) => {
      r.gravar(t);
      if (doDia) t.put('imports', { ...entrada, id: doDia.id });
      else t.add('imports', entrada);
    });
    await RF.store.load();
    return r;
  }

  async function atualizar() {
    if (emCurso) return;
    emCurso = true;
    RF.layout.paintTopInfo();
    if (movel() || (!temServico() && emOutroAparelho)) {
      try { await pedirEReceber(); } catch (e) { console.error(e); RF.ui.toast(e.message, 'error'); } finally { emCurso = false; RF.layout.paintTopInfo(); }
      return;
    }
    const n = (x, um, varios) => `${U.fmtNum(x)} ${x === 1 ? um : varios}`;
    try {
      const dados = await buscar();
      if (nuvem()) await nuvem().baixar(CHAVES).catch(() => {}); // parte da versão da nuvem: um coletor pode ter atualizado antes
      const r = await aplicar(dados);
      RF.ui.toast(!r.mudou ? 'Estoque já estava atualizado: nada mudou no WMS.'
        : `Estoque atualizado do WMS: ${n(r.records.length, 'registro', 'registros')} no pulmão, ${U.fmtNum(r.flowrack.length)} no flowrack${r.doca ? ` e ${U.fmtNum(r.doca.length)} na doca` : ''}. ${n(r.novos.length, 'novo', 'novos')}, ${n(r.alterados.length, 'com quantidade alterada', 'com quantidade alterada')}, ${n(r.ausentes.length, 'saiu', 'saíram')}.${r.errors.length ? ` ${n(r.errors.length, 'linha desconsiderada', 'linhas desconsideradas')} por erro (veja no Histórico).` : ''}`);
      if (r.mudou && document.body.dataset.mod === 'pul') await RF.router.refresh();
    } catch (e) {
      console.error(e);
      if (e.semServico && !temServico() && nuvem()) { // outro computador: pede pela nuvem, e nas próximas vezes vai direto
        emOutroAparelho = true;
        try { await pedirEReceber(); } catch (x) { RF.ui.toast(x.message, 'error'); }
      } else RF.ui.toast(e.message, 'error');
    } finally {
      emCurso = false;
      RF.layout.paintTopInfo();
    }
  }

  /* ---------------- pedido feito por outro aparelho ---------------- */
  let emOutroAparelho = false;
  /** Deixa o pedido na nuvem e espera o serviço do WMS responder. */
  async function pedir(avisar = RF.ui.toast) {
    const nv = nuvem();
    if (!nv) throw new Error('Sem ligação com a nuvem do portal.');
    const falha = () => new Error('Sem conexão com a nuvem. Verifique a internet do aparelho.');
    const desligado = 'O serviço do WMS está desligado. O computador da logística precisa estar ligado e com o Windows aberto. Mostrando o último estoque.';
    let ligado;
    try {
      ligado = await nv.api('/rest/v1/rpc/wms_servico_ligado', { method: 'POST', body: '{}' });
      if (ligado) await nv.api(PEDIDO + '?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ id: 1, estado: 'pendente' }) });
    } catch (e) { throw falha(); }
    if (!ligado) throw new Error(desligado);
    avisar('Pedido enviado. Consultando o WMS…');
    const inicio = Date.now();
    let estado = 'pendente';
    while (Date.now() - inicio < (estado === 'pendente' ? 15000 : 90000)) {
      await espera(1000);
      let l;
      try { l = await nv.api(PEDIDO + '?id=eq.1&select=estado,mensagem'); } catch (e) { continue; } // oscilação do Wi-Fi
      estado = (l && l[0] && l[0].estado) || estado;
      if (estado === 'ok') return l[0].mensagem;
      if (estado === 'erro') throw new Error(l[0].mensagem || 'O WMS não respondeu.');
    }
    throw new Error(estado === 'pendente' ? desligado
      : 'O WMS demorou demais para responder. Tente de novo.');
  }

  /** Pedido feito pelo botão do Estoque e Pulmão: depois da resposta, recebe o estoque da nuvem. */
  async function pedirEReceber() {
    let msg = '', erro = null;
    try { msg = await pedir(); } catch (e) { erro = e; }
    await nuvem().baixar(CHAVES).catch(() => {}); // mesmo sem resposta, mostra o último estoque da nuvem
    if (RF.db.syncFromStorage()) await RF.store.load();
    if (document.body.dataset.mod === 'pul') await RF.router.refresh();
    if (erro) throw erro;
    RF.ui.toast(msg || 'Estoque atualizado.');
  }

  /* ---------------- estoque novo vindo da nuvem ---------------- */
  // Um coletor pode atualizar o estoque a qualquer momento: a tela aberta recebe sozinha, sem recarregar a página.
  const naTela = () => document.body.dataset.mod === 'pul' && !document.hidden;
  const ocupado = () => /^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '') || !!document.querySelector('#pul-layer .modal-back');
  async function receber() {
    const nv = nuvem();
    if (!nv || emCurso || !naTela() || ocupado() || !nv.pode('pul')) return;
    try {
      if (!(await nv.baixar([CHAVES[1]])) || !RF.db.syncFromStorage()) return;
      await RF.store.load();
      if (!naTela() || ocupado()) return;
      const y = g.scrollY;
      await RF.router.refresh();
      g.scrollTo(0, y);
    } catch (e) { /* tenta na próxima */ }
  }
  if (nuvem()) {
    setInterval(receber, 60000);
    new MutationObserver(receber).observe(document.body, { attributes: true, attributeFilter: ['data-mod'] });
  }

  RF.wms = { atualizar, pedir, estado: () => ({ emCurso, consultadoEm }) };

  const btn = document.getElementById('pul-wms');
  if (btn) btn.addEventListener('click', atualizar);

  /* ---------------- tela Flowrack ---------------- */
  RF.router.register('flowrack', {
    title: 'Flowrack',
    async render(el) {
      const fl = (await RF.db.get('kv', 'flowrack')) || null;
      const { C } = RF.pagesCommon, { esc } = U;
      if (!fl) {
        el.innerHTML = `${RF.layout.heading('Flowrack', 'Produtos com saldo nos endereços de flowrack.')}<div class="alert info">ℹ O flowrack vem da consulta ao WMS. Clique em <strong>Atualizar do WMS</strong> no topo da tela.</div>`;
        return;
      }
      const pulmao = new Map();
      for (const r of RF.store.analysis().recordsPositive) pulmao.set(String(r.codigo), (pulmao.get(String(r.codigo)) || 0) + Number(r.estoque));
      const rows = fl.stock.map((r) => ({ ...r, noPulmao: pulmao.get(r.codigo) || 0 }));
      el.innerHTML = `${RF.layout.heading('Flowrack', `Produtos com saldo nos endereços de flowrack, pela consulta ao WMS de ${esc(U.fmtDateTime(fl.data))}.`)}<div id="t"></div>`;
      RF.ui.table(el.querySelector('#t'), {
        id: 'flowrack', title: 'Flowrack', rows, sort: 'endereco', ruaKey: null,
        searchKeys: ['endereco', 'codigo', 'descricao', 'fornecedor', 'lote'],
        columns: [
          { key: 'endereco', label: 'Endereço', width: '7rem' }, C.codigo, C.descricao, { ...C.fornecedor, hidden: true }, C.lote, C.validade, C.sequencia, C.estoque,
          { key: 'noPulmao', label: 'No pulmão', type: 'num', width: '6.5rem' },
        ],
      });
    },
  });
})(window);
