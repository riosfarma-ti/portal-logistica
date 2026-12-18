/* Portal — Estoque e Pulmão: atualização direta do WMS (somente leitura).
 * Busca o estoque no serviço local (mcp/sqlserver/servico-estoque.js), que faz só um SELECT no WMSRX.
 * O pulmão passa pela mesma validação da planilha e substitui o estoque atual; o flowrack fica à parte,
 * porque os endereços dele (05.101) não pertencem ao mapa do pulmão. */
(function (g) {
  'use strict';
  const RF = (g.PRF = g.PRF || {});
  const U = RF.util, P = RF.physical;
  const URL_WMS = 'http://127.0.0.1:4180/estoque';
  const MODELO = 'consulta WMS';
  // O serviço do WMS só existe em um computador. Os outros aparelhos (coletor, celular) deixam um pedido na nuvem
  // (tabela wms_pedido) e o navegador desse computador, com o portal aberto, consulta o WMS e responde.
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
      g.localStorage.setItem(AQUI, '1'); // este navegador alcança o serviço: pode atender os pedidos dos coletores
      return d;
    } finally { clearTimeout(timer); }
  }

  /** Separa pulmão e flowrack e valida o pulmão com as mesmas regras da planilha. */
  function converter(d) {
    const ix = Object.fromEntries(d.colunas.map((c, i) => [c, i]));
    const doSetor = (s) => d.linhas.filter((l) => l[ix.Classificacao] === s);
    const raw = [d.colunas, ...doSetor('PULMAO')];
    const sheet = { name: 'Base de Dados', raw, text: raw.map((l) => l.map((v) => (v == null ? '' : String(v)))) };
    const v = RF.validate.validateStock(sheet, 0, RF.mapping.mapHeader(d.colunas, RF.mapping.STOCK_FIELDS));
    const txt = (l, c) => String(l[ix[c]] == null ? '' : l[ix[c]]).trim();
    const flowrack = doSetor('FLOWRACK').map((l) => ({
      endereco: txt(l, 'Endereco'), codigo: txt(l, 'CodigoProduto'), descricao: txt(l, 'DescricaoProduto'), fornecedor: txt(l, 'Fornecedor'),
      lote: txt(l, 'Lote'), validade: U.parseDate(l[ix.ValidadeLote]) || null, sequencia: l[ix.Sequencia], estoque: Number(l[ix.Estoque]), grupo: txt(l, 'Grupo'),
    }));
    // doca (DC…): itens conferidos à espera de guardar, com a sequência que terão no pulmão
    const daDoca = (l) => ({
      endereco: txt(l, 'Endereco'), codigo: txt(l, 'CodigoProduto'), descricao: txt(l, 'DescricaoProduto'), fornecedor: txt(l, 'Fornecedor'),
      lote: txt(l, 'Lote'), validade: U.parseDate(l[ix.ValidadeLote]) || null, sequencia: l[ix.Sequencia], estoque: Number(l[ix.Estoque]), grupo: txt(l, 'Grupo'), idLote: l[ix.IdLote],
    });
    const doca = ix.IdLote == null ? null // serviço antigo ainda ligado: sem doca
      : RF.doca.prever(doSetor('DOCA').map(daDoca), doSetor('PULMAO').map((l) => ({ codigo: txt(l, 'CodigoProduto'), idLote: l[ix.IdLote], validade: U.parseDate(l[ix.ValidadeLote]) || null, estoque: l[ix.Estoque] })));
    return { records: v.records, errors: v.errors, flowrack, doca };
  }

  const CAMPOS = ['endereco', 'codigo', 'descricao', 'fornecedor', 'lote', 'validade', 'sequencia', 'estoque', 'grupo', 'seqPrevista', 'aFrente'];
  const assinatura = (l) => l.map((r) => CAMPOS.map((c) => (r[c] == null ? '' : r[c])).join('|')).sort().join('\n');

  async function aplicar(d) {
    const { records, errors, flowrack, doca } = converter(d);
    if (!records.length) throw new Error('A consulta não trouxe nenhum registro do pulmão. O estoque atual foi mantido.');
    if (RF.db.syncFromStorage()) await RF.store.load();
    const st = RF.store.state;
    const flAtual = (await RF.db.get('kv', 'flowrack')) || { stock: [] };
    const cmp = RF.validate.compare(st.stock, records);
    const mudouPulmao = assinatura(st.stock) !== assinatura(records);
    const mudouFlow = assinatura(flAtual.stock) !== assinatura(flowrack);
    const dcAtual = RF.db.doca();
    const mudouDoca = !!doca && (!dcAtual || assinatura(dcAtual.stock) !== assinatura(doca));
    consultadoEm = d.consultadoEm;
    const resumo = { mudou: mudouPulmao || mudouFlow || mudouDoca, ...cmp, errors, records, flowrack, doca };
    if (!resumo.mudou) return resumo;

    const refAntiga = st.lastImport ? st.lastImport.data : '';
    const lastImport = {
      data: d.consultadoEm, arquivo: 'WMS (consulta direta)', usuario: RF.auth.current(), quantidade: records.length, modelo: MODELO,
      errosDesconsiderados: errors.length, unidades: records.reduce((s, r) => s + r.estoque, 0), ignorados: null, observacoes: [],
    };
    const entrada = { ...lastImport, linhasDesconsideradas: errors, modo: 'substituição completa', snapshot: records };
    // o histórico guarda uma consulta por dia (a última), para não encher com cada clique
    const hoje = U.today(new Date(d.consultadoEm));
    const doDia = (await RF.store.listImports()).find((x) => x.modelo === MODELO && U.today(new Date(x.data)) === hoje);
    const posicoes = new Set(st.positions);
    for (const r of records) if (P.isWellFormed(r.endereco) && !P.isExcludedStreet(r.endereco)) posicoes.add(r.endereco.slice(0, 5));
    const positions = [...posicoes].sort();
    await RF.db.tx(['kv', 'stock', 'imports'], (t) => {
      t.put('stock', records, 'current');
      t.put('kv', lastImport, 'lastImport');
      t.put('kv', { data: d.consultadoEm, stock: flowrack }, 'flowrack');
      if (doca) t.put('kv', { data: d.consultadoEm, stock: doca }, 'doca');
      if (positions.join() !== st.positions.join()) t.put('kv', positions, 'positions');
      // as marcas das sugestões valem por relatório: numa atualização do WMS elas continuam
      for (const k of ['sugMarks', 'feitos']) if (st[k] && st[k].ref === refAntiga) t.put('kv', { ...st[k], ref: lastImport.data }, k);
      if (doDia) t.put('imports', { ...entrada, id: doDia.id });
      else t.add('imports', entrada);
    });
    await RF.store.load();
    return resumo;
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
      const r = await aplicar(await buscar());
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
  /** Deixa o pedido na nuvem e espera o computador do WMS responder. */
  async function pedir(avisar = RF.ui.toast) {
    const nv = nuvem();
    if (!nv) throw new Error('Sem ligação com a nuvem do portal.');
    const falha = () => new Error('Sem conexão com a nuvem. Verifique a internet do aparelho.');
    try {
      await nv.api(PEDIDO + '?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ id: 1, estado: 'pendente' }) });
    } catch (e) { throw falha(); }
    avisar('Pedido enviado. Consultando o WMS…');
    const inicio = Date.now();
    let estado = 'pendente';
    while (Date.now() - inicio < (estado === 'pendente' ? 30000 : 90000)) {
      await espera(2000);
      let l;
      try { l = await nv.api(PEDIDO + '?id=eq.1&select=estado,mensagem'); } catch (e) { continue; } // oscilação do Wi-Fi
      estado = (l && l[0] && l[0].estado) || estado;
      if (estado === 'ok') return l[0].mensagem;
      if (estado === 'erro') throw new Error(l[0].mensagem || 'O WMS não respondeu.');
    }
    throw new Error(estado === 'pendente' ? 'O computador do WMS não respondeu. Ele precisa estar ligado e com o portal aberto. Mostrando o último estoque.'
      : 'O WMS demorou demais para responder. Tente de novo.');
  }

  /** Pedido feito pelo botão do Estoque e Pulmão: depois da resposta, recebe o estoque da nuvem. */
  async function pedirEReceber() {
    const msg = await pedir();
    await nuvem().baixar(CHAVES);
    if (RF.db.syncFromStorage()) await RF.store.load();
    if (document.body.dataset.mod === 'pul') await RF.router.refresh();
    RF.ui.toast(msg || 'Estoque atualizado.');
  }

  /** No computador do WMS: atende o pedido que estiver esperando. */
  async function atender() {
    const nv = nuvem();
    if (emCurso || !nv || movel() || !temServico() || !nv.pode('pul')) return;
    emCurso = true;
    const responder = (estado, mensagem) => nv.api(PEDIDO + '?id=eq.1&estado=eq.fazendo', { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ estado, mensagem: mensagem.slice(0, 300) }) });
    let peguei = false;
    try {
      const recente = encodeURIComponent(new Date(Date.now() - 5 * 60000).toISOString());
      const filtro = PEDIDO + '?id=eq.1&estado=eq.pendente&pedido_em=gte.' + recente;
      if (!((await nv.api(filtro + '&select=id')) || []).length) return;
      // só um navegador fica com o pedido
      peguei = !!((await nv.api(filtro, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ estado: 'fazendo' }) })) || []).length;
      if (!peguei) return;
      RF.layout.paintTopInfo();
      const dados = await buscar();
      await nv.baixar(CHAVES); // parte sempre da versão da nuvem, para não dar conflito
      const r = await aplicar(dados);
      for (let i = 0; i < 5 && nv.pendente(); i++) { await nv.salvarPendentes(); if (nv.pendente()) await espera(1000); }
      if (nv.pendente()) throw new Error('O estoque foi consultado, mas não foi salvo na nuvem. Veja o aviso no computador do WMS.');
      await responder('ok', r.mudou ? 'Estoque atualizado do WMS.' : 'Estoque já estava atualizado: nada mudou no WMS.');
      const ocupado = /^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '') || document.querySelector('#pul-layer .modal-back');
      if (r.mudou && document.body.dataset.mod === 'pul' && !ocupado) await RF.router.refresh();
    } catch (e) {
      if (peguei) { console.error(e); await responder('erro', e.semServico ? 'O serviço do WMS está desligado no computador.' : e.message).catch(() => {}); }
    } finally {
      emCurso = false;
      if (peguei) RF.layout.paintTopInfo();
    }
  }
  // O relógio fica num worker porque o navegador atrasa os da página quando a aba está em segundo plano.
  if (nuvem() && !movel()) {
    try {
      const w = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},5000)'], { type: 'text/javascript' })));
      w.onmessage = atender;
    } catch (e) { setInterval(atender, 5000); }
  }

  RF.wms = { atualizar, pedir, atender, temServico, estado: () => ({ emCurso, consultadoEm }) };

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
