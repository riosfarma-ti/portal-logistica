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
  let consultadoEm = null, emCurso = false;

  async function buscar() {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 60000);
    try {
      let r;
      try { r = await fetch(URL_WMS, { signal: ctl.signal, cache: 'no-store' }); }
      catch (e) {
        throw new Error(ctl.signal.aborted ? 'O WMS demorou demais para responder. Tente de novo.'
          : 'Não foi possível falar com o serviço do WMS. Ele precisa estar ligado neste computador, e o navegador precisa permitir o acesso à rede local.');
      }
      const d = await r.json().catch(() => null);
      if (!r.ok || !d || !Array.isArray(d.linhas)) throw new Error((d && d.erro) || 'Resposta inesperada do serviço do WMS.');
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
    const n = (x, um, varios) => `${U.fmtNum(x)} ${x === 1 ? um : varios}`;
    try {
      const r = await aplicar(await buscar());
      RF.ui.toast(!r.mudou ? 'Estoque já estava atualizado: nada mudou no WMS.'
        : `Estoque atualizado do WMS: ${n(r.records.length, 'registro', 'registros')} no pulmão, ${U.fmtNum(r.flowrack.length)} no flowrack${r.doca ? ` e ${U.fmtNum(r.doca.length)} na doca` : ''}. ${n(r.novos.length, 'novo', 'novos')}, ${n(r.alterados.length, 'com quantidade alterada', 'com quantidade alterada')}, ${n(r.ausentes.length, 'saiu', 'saíram')}.${r.errors.length ? ` ${n(r.errors.length, 'linha desconsiderada', 'linhas desconsideradas')} por erro (veja no Histórico).` : ''}`);
      if (r.mudou && document.body.dataset.mod === 'pul') await RF.router.refresh();
    } catch (e) {
      console.error(e);
      RF.ui.toast(e.message, 'error');
    } finally {
      emCurso = false;
      RF.layout.paintTopInfo();
    }
  }

  RF.wms = { atualizar, estado: () => ({ emCurso, consultadoEm }) };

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
