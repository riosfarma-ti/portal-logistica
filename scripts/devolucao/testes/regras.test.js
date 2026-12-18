// node --test scripts/devolucao/testes/   (dados fictícios)
const test = require('node:test');
const assert = require('node:assert/strict');
require('../regras.js');
const R = globalThis.DV.regras;

const ibs = ({ red = '', cst = '000', cl = '000001' } = {}) => `<IBSCBS><CST>${cst}</CST><cClassTrib>${cl}</cClassTrib><gIBSCBS><vBC>10.00</vBC>
 <gIBSUF><pIBSUF>0.1000</pIBSUF>${red}<vIBSUF>0.01</vIBSUF></gIBSUF><gIBSMun><pIBSMun>0.0000</pIBSMun>${red}</gIBSMun><gCBS><pCBS>0.9000</pCBS>${red}</gCBS></gIBSCBS></IBSCBS>`;
const RED = '<gRed><pRedAliq>60.0000</pRedAliq><pAliqEfet>0.0400</pAliqEfet></gRed>';
const det = (n, lotes, icms, resto) => `<det nItem="${n}"><prod><cProd>${n}</cProd><xProd>A &amp; B</xProd>${lotes.map((l) => `<rastro><nLote>${l}</nLote><dFab>2026-01-01</dFab></rastro>`).join('')}</prod><imposto><ICMS>${icms}</ICMS>${resto}</imposto></det>`;
const I00 = '<ICMS00><orig>0</orig><CST>00</CST><pICMS>12.0000</pICMS></ICMS00>';
const I20 = '<ICMS20><orig>0</orig><CST>20</CST><pRedBC>9.9000</pRedBC><pICMS>12.0000</pICMS></ICMS20>';
const nfe = (dets, { nf = '000123', chave = '1'.repeat(44) } = {}) => `<?xml version="1.0" encoding="UTF-8"?><nfeProc xmlns="http://www.portalfiscal.inf.br/nfe"><NFe><infNFe Id="NFe${chave}" versao="4.00"><ide><nNF>${nf}</nNF></ide><emit><xNome>LAB FICTÍCIO</xNome></emit>${dets}</infNFe></NFe></nfeProc>`;

test('XML: CST 00 sem redução e CST 20 com redução', () => {
  const n = R.lerXml(nfe(det(1, ['ab 1', 'AB2'], I00, ibs()) + det(2, ['C3'], I20, ibs({ red: RED, cst: '200', cl: '200032' }))));
  assert.equal(n.nf, '123'); assert.equal(n.emitente, 'LAB FICTÍCIO');
  assert.deepEqual([...n.lotes.keys()], ['AB1', 'AB2', 'C3']);
  assert.deepEqual(n.lotes.get('AB2'), { icmsCst: '00', icms: { aliquota: 12, reducao: 0 }, cst: '000', cclass: '000001', ibsUf: { aliquota: 0.1, reducao: 0 }, ibsMun: { aliquota: 0, reducao: 0 }, cbs: { aliquota: 0.9, reducao: 0 } });
  assert.deepEqual(n.lotes.get('C3'), { icmsCst: '20', icms: { aliquota: 12, reducao: 9.9 }, cst: '200', cclass: '200032', ibsUf: { aliquota: 0.1, reducao: 60 }, ibsMun: { aliquota: 0, reducao: 60 }, cbs: { aliquota: 0.9, reducao: 60 } });
});

test('XML: prefixo de namespace, lote repetido usa o primeiro item, sem IBS/CBS fica não informado', () => {
  const pref = nfe(det(1, ['L1'], I00, ibs())).replace(/<(\/?)(?=[A-Za-z])/g, '<$1n:');
  assert.equal(R.lerXml(pref).lotes.get('L1').cbs.aliquota, 0.9);
  const n = R.lerXml(nfe(det(1, ['L1'], I00, '') + det(2, ['L1'], I20, ibs())));
  assert.equal(n.lotes.get('L1').icms.reducao, 0);
  assert.equal(n.lotes.get('L1').cst, null); assert.equal(n.lotes.get('L1').cbs.aliquota, null);
});

test('XML: recusa arquivo quebrado ou que não é NF-e', () => {
  assert.throws(() => R.lerXml('<a><b></a>'), /inválido/);
  assert.throws(() => R.lerXml('<a/><b/>'), /inválido/);
  assert.throws(() => R.lerXml(nfe('').slice(0, -5)), /inválido/);
  assert.throws(() => R.lerXml('<CTe><ide><nCT>1</nCT></ide></CTe>'), /não é o XML de uma NF-e/);
  const latin = Buffer.from('<?xml version="1.0" encoding="ISO-8859-1"?><a>Ç</a>', 'latin1');
  assert.match(R.decodificar(new Uint8Array(latin)), /Ç/);
});

const EMAIL = `Bom dia, seguem faltas e avarias:
Laboratório: LAB FICTÍCIO
Produto: ANTES DO TITULO 10MG
Lote: Z9        Quantidade: 1 UNIDADE
COD: 000777
NF: 000123
FALTAS:
Produto: DIPIRONA 500MG
COM 30 COMPRIMIDOS
Lote: AB1        Quantidade: 03 UNIDADES
COD: 012345-6
NF: 000.123

AVARIA
Produto: SORO
Lote: C 3 Quantidade: 1.200 UNIDADES
CÓD: 222
NF: 45
SOBRAS:
Produto: SOBROU 1
Lote: X   Quantidade: 09 UNIDADES
Produto: SOBROU 2
Lote: Y`;

test('E-mail: faltas, avarias, zeros à esquerda e sobras ignoradas', () => {
  const r = R.lerEmail(EMAIL);
  assert.equal(r.laboratorio, 'LAB FICTÍCIO'); assert.equal(r.sobras, 2);
  assert.deepEqual(r.itens, [
    { tipo: 'avaria', descricao: 'ANTES DO TITULO 10MG', lote: 'Z9', qtd: 1, codigo: '777', nf: '123' },
    { tipo: 'falta', descricao: 'DIPIRONA 500MG COM 30 COMPRIMIDOS', lote: 'AB1', qtd: 3, codigo: '123456', nf: '123' },
    { tipo: 'avaria', descricao: 'SORO', lote: 'C 3', qtd: 1200, codigo: '222', nf: '45' },
  ]);
  assert.deepEqual(R.lerEmail('texto qualquer').itens, []);
});

test('PDF: remonta as linhas pela posição do texto', () => {
  const t = (str, x, y, width) => ({ str, width, transform: [10, 0, 0, 10, x, y] });
  assert.equal(R.linhasDoPdf([t('Lote: A', 10, 80, 35), t('1', 45, 80, 5), t('Quantidade: 03', 120, 80.5, 60), t('Produto: X', 10, 100, 50)]), 'Produto: X\nLote: A1 Quantidade: 03');
});

const X = { icms: { aliquota: 12, reducao: 0 }, cst: '000', cclass: '000001', ibsUf: { aliquota: 0.1, reducao: 0 }, ibsMun: { aliquota: 0, reducao: 0 }, cbs: { aliquota: 0.9, reducao: 0 } };
const REGRA = { entidade: 'SUL/SUDESTE', tributacao: 'REGRA A', icms_aliquota: 12, icms_reducao_base: null, ibscbs_cst: '000', ibscbs_classificacao: '000001', cbs_aliquota: 0.9, cbs_reducao: null, ibs_estadual_aliquota: 0.1, ibs_estadual_reducao: null, ibs_municipal_aliquota: 0, ibs_municipal_reducao: null };
const difs = (x, r) => Object.entries(R.comparar(x, R.daRegra(r))).filter(([, v]) => v).map(([k]) => k);

test('Comparação: redução ausente vale 0 e tolerância de 0,0001', () => {
  assert.deepEqual(difs(X, REGRA), []);
  assert.deepEqual(difs(X, { ...REGRA, icms_aliquota: 12.0001, cbs_aliquota: 0.89995 }), []);
  assert.deepEqual(difs(X, { ...REGRA, icms_aliquota: 12.0002 }), ['icmsAliq']);
  assert.deepEqual(difs(X, { ...REGRA, icms_reducao_base: 9.9, cbs_reducao: 60, ibscbs_cst: '200' }), ['icmsRed', 'cst', 'cbs']);
  assert.deepEqual(difs({ ...X, cbs: { aliquota: null, reducao: 0 } }, REGRA), ['cbs']);
});

test('Formato das alíquotas e reduções', () => {
  assert.deepEqual([R.fAliq(0.1), R.fAliq(12), R.fAliq(0.0375), R.fAliq(null), R.fRed(60), R.fRed(9.34), R.fRed(0)], ['0,10%', '12,00%', '0,0375%', 'não informado', '60%', '9,34%', 'Sem']);
});

const prod = (codigo, forn, regras) => ({ codigo, descricao: 'P', situacao: 'Ativo', entidade_do_fornecedor: forn, tributacao_por_entidade: regras });
test('Entidade: vem a do fornecedor; com fornecedores diferentes não escolhe', () => {
  const a = prod(1, 'SUL/SUDESTE', [REGRA]), b = prod(2, 'LOCAL BRUTO', []);
  assert.equal(R.entidades([a]).padrao, 'SUL/SUDESTE');
  assert.deepEqual([R.entidades([a, b]).padrao, R.entidades([a, b]).opcoes], ['', ['LOCAL BRUTO', 'SUL/SUDESTE']]);
});

test('Resultado: divergência, mensagens e totais por tabela', () => {
  const nota = R.lerXml(nfe(det(1, ['L1'], I00, ibs())));
  const it = (o) => ({ tipo: 'avaria', descricao: 'P', lote: 'l1', qtd: 1, codigo: '1', nf: '123', ...o });
  const r = R.montar([it(), it({ codigo: '2' }), it({ nf: '9' }), it({ lote: 'L2' }), it({ codigo: '3' }), it({ codigo: '4', tipo: 'falta' })], [nota],
    [prod(1, 'SUL/SUDESTE', [REGRA]), prod(3, 'SUL/SUDESTE', []), prod(4, 'SUL/SUDESTE', [{ ...REGRA, icms_aliquota: 7 }])], 'SUL/SUDESTE');
  const [av, fa] = r.tabelas;
  assert.equal(av.titulo, 'Avarias: 0 itens com divergência'); assert.equal(av.detalhe, '5 no total · 4 sem comparação');
  assert.equal(fa.titulo, 'Faltas: 1 item com divergência'); assert.deepEqual(fa.linhas[0].rios.dif, [true, false, false, false, false, false, false]);
  assert.equal(av.linhas[1].rios.msg, 'produto não encontrado no Sistema Rios');
  assert.equal(av.linhas[2].xml.msg, 'XML não enviado'); assert.match(av.linhas[3].xml.msg, /^XML não enviado para este lote/);
  assert.equal(av.linhas[4].rios.msg, 'sem NF Tributação preenchida para a devolução');
});

test('Códigos em grupos de 30, sem repetir; notas com o mesmo número', () => {
  const itens = Array.from({ length: 65 }, (_, i) => ({ codigo: String(i % 62 + 1) }));
  assert.deepEqual(R.lotesDeCodigos([...itens, { codigo: '' }]).map((l) => l.length), [30, 30, 2]);
  const n = (chave) => R.lerXml(nfe('', { chave }));
  assert.deepEqual(R.notasRepetidas([n('1'.repeat(44)), n('2'.repeat(44))]), ['123']);
  assert.deepEqual(R.notasRepetidas([n('1'.repeat(44))]), []);
});
