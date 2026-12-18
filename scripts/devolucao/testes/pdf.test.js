const test = require('node:test');
const assert = require('node:assert/strict');
require('../regras.js'); require('../pdf.js');
const { regras: R, pdf } = globalThis.DV;

const trib = (icms) => ({ icmsCst: '00', icms: { aliquota: icms, reducao: 0 }, cst: '200', cclass: '200032', ibsUf: { aliquota: 0.1, reducao: 60 }, ibsMun: { aliquota: 0, reducao: 60 }, cbs: { aliquota: 0.9, reducao: 60 } });
const regra = { entidade: 'SUL/SUDESTE', tributacao: '126 - DEV ICMS NORMAL 12% (SEM RED) - AÇÃO', icms_aliquota: 12, icms_reducao_base: 9.9, ibscbs_cst: '200', ibscbs_classificacao: '200032', cbs_aliquota: 0.9, cbs_reducao: 60, ibs_estadual_aliquota: 0.1, ibs_estadual_reducao: 60, ibs_municipal_aliquota: 0, ibs_municipal_reducao: 60 };
const gerar = (n) => {
  const itens = Array.from({ length: n }, (_, i) => ({ tipo: i % 3 ? 'avaria' : 'falta', descricao: `PRODUTO FICTÍCIO ${i} (500MG) COM NOME COMPRIDO PARA QUEBRAR`, lote: i % 7 ? 'LOTE' + i : 'LOTEMUITOCOMPRIDOSEMESPACO' + i, qtd: i, codigo: String(i + 1), nf: '123' }));
  const nota = { nf: '123', emitente: 'LAB FICTÍCIO', chave: '1', lotes: new Map(itens.map((i) => [i.lote, trib(12)])) };
  const prods = itens.filter((i) => i.qtd % 5).map((i) => ({ codigo: i.codigo, situacao: 'Bloqueado', tributacao_por_entidade: i.qtd % 4 ? [regra] : [] }));
  return pdf.gerar(R.montar(itens, [nota], prods, 'SUL/SUDESTE'), { consultadoEm: '18/12/2026, 19:00:00', sobras: 2, notas: ['NF 123 (LAB FICTÍCIO)'] });
};

test('PDF: estrutura íntegra, A4 paisagem, entidade, aviso e várias páginas', () => {
  const s = Buffer.from(gerar(40)).toString('latin1');
  assert.ok(s.startsWith('%PDF-1.4') && s.endsWith('%%EOF'));
  const x = Number(s.match(/startxref\n(\d+)/)[1]);
  const pos = [...s.slice(x).matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
  pos.forEach((p, i) => assert.ok(s.slice(p).startsWith(`${i + 1} 0 obj`), `objeto ${i + 1}`));
  for (const m of s.matchAll(/\/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/g)) assert.equal(m[2].length, Number(m[1]));
  assert.match(s, /MediaBox \[0 0 841\.89 595\.28\]/);
  assert.ok(Number(s.match(/\/Count (\d+)/)[1]) > 1);
  for (const t of ['Entidade em uso: SUL/SUDESTE.', R.AVISO, 'Sistema Rios', 'XML origem', 'Consulta ao Sistema Rios em 18/12/2026']) assert.ok(s.includes(t), t);
  if (process.env.SALVAR_PDF) require('fs').writeFileSync(process.env.SALVAR_PDF, gerar(40));
});

test('PDF: sem itens também gera', () => assert.ok(gerar(0).length > 500));
