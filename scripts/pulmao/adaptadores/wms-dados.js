/* Portal — Estoque e Pulmão: converte a consulta do WMS nos dados gravados pelo módulo.
 * Usado pelo navegador (wms.js) e pelo serviço local (mcp/sqlserver/nuvem.js), que grava sem navegador aberto.
 * Por isso este arquivo não usa tela, RF.store nem rede. */
(function (g) {
  'use strict';
  const RF = (g.PRF = g.PRF || {});
  const U = RF.util, P = RF.physical;
  const MODELO = 'consulta WMS';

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

  /** Compara com o que está gravado (RF.db) e monta a gravação. Devolve { mudou, ..., lastImport, gravar(t) }. */
  async function preparar(d, usuario) {
    const { records, errors, flowrack, doca } = converter(d);
    if (!records.length) throw new Error('A consulta não trouxe nenhum registro do pulmão. O estoque atual foi mantido.');
    const atual = await RF.db.getAllKv();
    const stock = (await RF.db.get('stock', 'current')) || [];
    const difere = (a, b) => assinatura((a && a.stock) || []) !== assinatura(b);
    const mudou = assinatura(stock) !== assinatura(records) || difere(atual.flowrack, flowrack) || (!!doca && (!atual.doca || difere(atual.doca, doca)));
    const resumo = { mudou, ...RF.validate.compare(stock, records), errors, records, flowrack, doca };
    if (!mudou) return resumo;

    const antes = atual.lastImport;
    const lastImport = {
      data: d.consultadoEm, arquivo: 'WMS (consulta direta)', usuario, quantidade: records.length, modelo: MODELO,
      errosDesconsiderados: errors.length, unidades: records.reduce((s, r) => s + r.estoque, 0), ignorados: null, observacoes: [],
      // as marcas das sugestões valem por relatório: numa atualização do WMS elas continuam (importRef em store.js)
      refMarcas: antes ? antes.refMarcas || antes.data : d.consultadoEm,
    };
    const antigas = atual.positions || [];
    const posicoes = new Set(antigas);
    for (const r of records) if (P.isWellFormed(r.endereco) && !P.isExcludedStreet(r.endereco)) posicoes.add(r.endereco.slice(0, 5));
    const positions = [...posicoes].sort();
    const gravar = (t) => {
      t.put('stock', records, 'current');
      t.put('kv', lastImport, 'lastImport');
      t.put('kv', { data: d.consultadoEm, stock: flowrack }, 'flowrack');
      if (doca) t.put('kv', { data: d.consultadoEm, stock: doca }, 'doca');
      if (positions.join() !== antigas.join()) t.put('kv', positions, 'positions');
    };
    return { ...resumo, lastImport, gravar };
  }

  RF.wmsDados = { MODELO, converter, preparar };
})(window);
