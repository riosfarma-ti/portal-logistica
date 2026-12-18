/* Conferência de devolução: leitura do XML e do e-mail, comparação e formatação.
 * Sem tela, rede ou armazenamento; os testes rodam este mesmo arquivo no Node. */
(function (g) {
  'use strict';
  const DV = (g.DV = g.DV || {});

  /* ---------------- textos ---------------- */
  const soDigitos = (s) => String(s ?? '').replace(/\D/g, '');
  const semZeros = (s) => soDigitos(s).replace(/^0+(?=\d)/, '');
  const normLote = (s) => String(s ?? '').replace(/\s+/g, '').toUpperCase();
  const semAcento = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  /* ---------------- XML ---------------- */
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  const texto = (s) => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (t, e) => {
    if (e[0] !== '#') return ENT[e] ?? t;
    const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1));
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : t;
  });

  /** Árvore simples { nome (sem namespace), attrs, filhos, texto }. Recusa XML malformado e não interpreta DTD. */
  function lerArvore(xml) {
    const RE = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<(\/?)([^\s<>\/!?]+)((?:\s+[^\s=<>\/]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
    const raiz = { nome: '', attrs: {}, filhos: [], texto: '' };
    const pilha = [raiz];
    const s = String(xml).replace(/^\uFEFF/, '');
    let m, pos = 0;
    while ((m = RE.exec(s))) {
      if (m.index !== pos) break;
      pos = RE.lastIndex;
      const topo = pilha[pilha.length - 1];
      if (m[1] !== undefined) topo.texto += m[1];
      else if (m[6] !== undefined) topo.texto += texto(m[6]);
      else if (m[3]) {
        if (m[2]) {
          if (pilha.length < 2 || topo.tag !== m[3]) throw new Error('XML inválido ou incompleto.');
          pilha.pop();
        } else {
          const no = { tag: m[3], nome: m[3].replace(/^.*:/, ''), attrs: {}, filhos: [], texto: '' };
          for (const a of m[4].matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) no.attrs[a[1]] = texto(a[2] ?? a[3]);
          topo.filhos.push(no);
          if (!m[5]) pilha.push(no);
        }
      }
    }
    if (pos !== s.length || pilha.length !== 1 || raiz.filhos.length !== 1) throw new Error('XML inválido ou incompleto.');
    return raiz;
  }
  const filho = (no, nome) => (no ? no.filhos.find((f) => f.nome === nome) : undefined);
  function todos(no, nome, out = []) {
    for (const f of no ? no.filhos : []) { if (f.nome === nome) out.push(f); todos(f, nome, out); }
    return out;
  }
  const primeiro = (no, nome) => todos(no, nome)[0];
  const valor = (no, nome) => { const f = filho(no, nome); const t = f ? f.texto.trim() : ''; return t || null; };
  const numero = (no, nome) => { const t = valor(no, nome); const n = t === null ? NaN : Number(t); return Number.isFinite(n) ? n : null; };

  function tributos(det) {
    const icms = (filho(filho(det, 'imposto'), 'ICMS') || { filhos: [] }).filhos[0];
    const ibs = primeiro(det, 'IBSCBS');
    const par = (grupo, campo) => {
      const no = primeiro(ibs, grupo);
      return { aliquota: numero(no, campo), reducao: numero(filho(no, 'gRed'), 'pRedAliq') ?? 0 };
    };
    return {
      icmsCst: valor(icms, 'CST') || valor(icms, 'CSOSN'),
      icms: { aliquota: numero(icms, 'pICMS'), reducao: numero(icms, 'pRedBC') ?? 0 },
      cst: valor(ibs, 'CST'), cclass: valor(ibs, 'cClassTrib'),
      ibsUf: par('gIBSUF', 'pIBSUF'), ibsMun: par('gIBSMun', 'pIBSMun'), cbs: par('gCBS', 'pCBS'),
    };
  }

  /** Lê uma NF-e: { nf, emitente, chave, lotes: Map(lote → tributos) }. Lote repetido na nota: vale o primeiro item. */
  function lerXml(xml) {
    const inf = primeiro(lerArvore(xml), 'infNFe');
    const nf = semZeros(valor(primeiro(inf, 'ide'), 'nNF'));
    if (!inf || !nf) throw new Error('O arquivo não é o XML de uma NF-e.');
    const lotes = new Map();
    for (const det of todos(inf, 'det')) {
      const trib = tributos(det);
      for (const r of todos(det, 'rastro')) {
        const lote = normLote(valor(r, 'nLote'));
        if (lote && !lotes.has(lote)) lotes.set(lote, trib);
      }
    }
    return { nf, emitente: valor(filho(inf, 'emit'), 'xNome') || '', chave: soDigitos(inf.attrs.Id), lotes };
  }

  /** Bytes do arquivo → texto, respeitando a codificação declarada no XML. */
  function decodificar(bytes) {
    const ini = new TextDecoder('latin1').decode(bytes.slice(0, 200));
    const enc = (ini.match(/encoding\s*=\s*["']([\w-]+)["']/i) || [])[1] || 'utf-8';
    try { return new TextDecoder(enc).decode(bytes); } catch (e) { return new TextDecoder('utf-8').decode(bytes); }
  }

  /* ---------------- e-mail do recebimento ---------------- */
  const TITULO = /^(FALTA|AVARIA|SOBRA)S?\s*:?$/i;
  const ROTULO = /\b(LABORATORIO|PRODUTO|LOTE|QUANTIDADE|QTDE?|COD(?:IGO)?|NF)\.?\s*:/gi;
  const CAMPO = { LABORATORIO: 'lab', PRODUTO: 'descricao', LOTE: 'lote', QUANTIDADE: 'qtd', QTD: 'qtd', QTDE: 'qtd', COD: 'codigo', CODIGO: 'codigo', NF: 'nf' };

  /** Devolve { laboratorio, itens: [{ tipo: 'falta'|'avaria', descricao, lote, qtd, codigo, nf }], sobras }. */
  function lerEmail(txt) {
    const itens = [];
    let tipo = 'avaria', item = null, sobras = 0, laboratorio = '', continua = false;
    for (const bruta of String(txt ?? '').replace(/\u00a0/g, ' ').split(/\r?\n/)) {
      const linha = bruta.normalize('NFC').trim(), plana = semAcento(linha);
      if (!linha) { continua = false; continue; }
      const t = plana.match(TITULO);
      if (t) { tipo = t[1].toLowerCase(); item = null; continua = false; continue; }
      const rot = [...plana.matchAll(ROTULO)];
      if (!rot.length) { // descrição quebrada em duas linhas
        if (continua && item) item.descricao += ' ' + linha;
        continue;
      }
      rot.forEach((r, i) => {
        const campo = CAMPO[r[1].toUpperCase()];
        const v = linha.slice(r.index + r[0].length, i + 1 < rot.length ? rot[i + 1].index : undefined).trim();
        continua = false;
        if (campo === 'lab') { laboratorio = laboratorio || v; return; }
        if (campo === 'descricao') {
          item = { tipo, descricao: v, lote: '', qtd: null, codigo: '', nf: '' };
          if (tipo === 'sobra') sobras++; else itens.push(item);
          continua = true;
        } else if (item) {
          if (campo === 'lote') item.lote = v;
          else if (campo === 'qtd') { const q = v.match(/\d{1,3}(?:\.\d{3})+(?!\d)|\d+/); item.qtd = q ? Number(q[0].replace(/\./g, '')) : null; }
          else item[campo] = semZeros((v.match(/\d[\d.\-]*/) || [''])[0]);
        }
      });
    }
    return { laboratorio, itens, sobras };
  }

  /** Textos soltos do PDF.js → linhas na ordem de leitura. */
  function linhasDoPdf(itens) {
    const its = itens.filter((i) => i.str && i.str.trim()).map((i) => ({ x: i.transform[4], y: i.transform[5], w: i.width || 0, h: Math.abs(i.transform[3]) || 10, s: i.str }));
    its.sort((a, b) => b.y - a.y || a.x - b.x);
    const linhas = [];
    for (const it of its) {
      const l = linhas[linhas.length - 1];
      if (l && Math.abs(l.y - it.y) < 3) l.itens.push(it); else linhas.push({ y: it.y, itens: [it] });
    }
    return linhas.map((l) => {
      let out = '', fim = null;
      for (const it of l.itens.sort((a, b) => a.x - b.x)) {
        if (fim !== null && it.x - fim > it.h * 0.15) out += ' ';
        out += it.s; fim = it.x + it.w;
      }
      return out.replace(/\s+/g, ' ').trim();
    }).join('\n');
  }

  /* ---------------- comparação ---------------- */
  const TOLERANCIA = 0.0001;
  const igualNum = (a, b) => (a === null || b === null ? a === b : Math.abs(a - b) <= TOLERANCIA + 1e-9);
  const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
  const txt = (v) => (v === null || v === undefined ? null : String(v).trim() || null);

  /** Linha do Sistema Rios no mesmo formato da leitura do XML. Redução nula = sem redução. */
  const daRegra = (r) => ({
    tributacao: txt(r.tributacao),
    icms: { aliquota: num(r.icms_aliquota), reducao: num(r.icms_reducao_base) ?? 0 },
    cst: txt(r.ibscbs_cst), cclass: txt(r.ibscbs_classificacao),
    ibsUf: { aliquota: num(r.ibs_estadual_aliquota), reducao: num(r.ibs_estadual_reducao) ?? 0 },
    ibsMun: { aliquota: num(r.ibs_municipal_aliquota), reducao: num(r.ibs_municipal_reducao) ?? 0 },
    cbs: { aliquota: num(r.cbs_aliquota), reducao: num(r.cbs_reducao) ?? 0 },
  });

  /** Campos que diferem, na ordem das colunas: { icmsAliq, icmsRed, cst, cclass, ibsUf, ibsMun, cbs }. */
  function comparar(x, r) {
    const par = (a, b) => !igualNum(a.aliquota, b.aliquota) || !igualNum(a.reducao, b.reducao);
    return {
      icmsAliq: !igualNum(x.icms.aliquota, r.icms.aliquota), icmsRed: !igualNum(x.icms.reducao, r.icms.reducao),
      cst: x.cst !== r.cst, cclass: x.cclass !== r.cclass,
      ibsUf: par(x.ibsUf, r.ibsUf), ibsMun: par(x.ibsMun, r.ibsMun), cbs: par(x.cbs, r.cbs),
    };
  }

  /* ---------------- formatação ---------------- */
  const NAO = 'não informado';
  const fAliq = (v) => (v === null ? NAO : v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 }) + '%');
  const fRed = (v) => (v ? v.toLocaleString('pt-BR', { maximumFractionDigits: 4 }) + '%' : 'Sem');
  const fPar = (p) => `${fAliq(p.aliquota)} / ${fRed(p.reducao)}`;
  const celulas = (t) => [fAliq(t.icms.aliquota), fRed(t.icms.reducao), t.cst || NAO, t.cclass || NAO, fPar(t.ibsUf), fPar(t.ibsMun), fPar(t.cbs)];
  const CAMPOS = ['icmsAliq', 'icmsRed', 'cst', 'cclass', 'ibsUf', 'ibsMun', 'cbs'];

  const COLUNAS = ['NF', 'Cód.', 'Produto', 'Lote', 'Qtd.', 'Fonte', 'Tributação ICMS', 'Alíq. ICMS', 'Red. ICMS', 'CST IBS', 'cClass Trib', 'IBS UF (alíq. / red.)', 'IBS Mun. (alíq. / red.)', 'CBS (alíq. / red.)', 'Diverge'];
  const IGNORADOS = 'Não entram na comparação: datas de fabricação e validade, origem da mercadoria, fuso horário, total com IBS/CBS (vNFTot), CST de PIS/COFINS, autorização na SEFAZ, valores e bases de cálculo.';
  const AVISO = 'Aponta diferenças; a decisão é do fiscal ou do contador.';

  /* ---------------- entidades ---------------- */
  /** { opcoes, padrao }: sem padrão quando os fornecedores dos produtos têm entidades diferentes. */
  function entidades(produtos) {
    const forn = new Set(), todas = new Set();
    for (const p of produtos) {
      if (p.entidade_do_fornecedor) { forn.add(p.entidade_do_fornecedor); todas.add(p.entidade_do_fornecedor); }
      for (const t of p.tributacao_por_entidade) todas.add(t.entidade);
    }
    return { opcoes: [...todas].sort((a, b) => a.localeCompare(b, 'pt-BR')), doFornecedor: [...forn], padrao: forn.size === 1 ? [...forn][0] : '' };
  }

  /** Notas com o mesmo número e chaves diferentes: o usuário precisa dizer qual vale. */
  function notasRepetidas(notas) {
    const por = new Map();
    for (const n of notas) por.set(n.nf, (por.get(n.nf) || new Set()).add(n.chave));
    return [...por].filter(([, c]) => c.size > 1).map(([nf]) => nf);
  }

  /* ---------------- resultado (usado pela tela e pelo PDF) ---------------- */
  function montar(itens, notas, produtos, entidade) {
    const porCodigo = new Map(produtos.map((p) => [String(p.codigo), p]));
    const linha = (it) => {
      const lote = normLote(it.lote), nota = notas.find((n) => n.nf === it.nf && n.lotes.has(lote));
      const x = nota && nota.lotes.get(lote);
      const p = porCodigo.get(it.codigo);
      const regra = p && p.tributacao_por_entidade.find((t) => t.entidade === entidade);
      const r = regra && daRegra(regra);
      const dif = x && r ? comparar(x, r) : null;
      return {
        fixas: [it.nf || '—', it.codigo || '—', it.descricao, it.lote || '—', it.qtd === null ? '—' : String(it.qtd)],
        situacao: p && p.situacao && !/^ativo$/i.test(p.situacao) ? p.situacao : '',
        xml: x ? { trib: x.icmsCst ? 'CST ' + x.icmsCst : NAO, cel: celulas(x) }
          : { msg: notas.some((n) => n.nf === it.nf) ? 'XML não enviado para este lote (a NF enviada não tem o lote)' : 'XML não enviado' },
        rios: r ? { trib: r.tributacao || NAO, cel: celulas(r), dif: CAMPOS.map((c) => !!dif && dif[c]) }
          : { msg: p ? 'sem NF Tributação preenchida para a devolução' : 'produto não encontrado no Sistema Rios' },
        comparado: !!dif, diverge: !!dif && CAMPOS.some((c) => dif[c]),
      };
    };
    const tabela = (titulo, tipo) => {
      const linhas = itens.filter((i) => i.tipo === tipo).map(linha);
      const n = linhas.filter((l) => l.diverge).length, s = linhas.filter((l) => !l.comparado).length;
      return { titulo: `${titulo}: ${n} ${n === 1 ? 'item' : 'itens'} com divergência`, detalhe: `${linhas.length} no total${s ? ` · ${s} sem comparação` : ''}`, linhas };
    };
    return { entidade, tabelas: [tabela('Avarias', 'avaria'), tabela('Faltas', 'falta')] };
  }

  /** Códigos únicos e válidos, em grupos de até 30. */
  function lotesDeCodigos(itens, tam = 30) {
    const c = [...new Set(itens.map((i) => i.codigo).filter((x) => /^[1-9]\d{0,9}$/.test(x)))], out = [];
    for (let i = 0; i < c.length; i += tam) out.push(c.slice(i, i + tam));
    return out;
  }

  DV.regras = { lerXml, decodificar, lerEmail, linhasDoPdf, comparar, daRegra, entidades, notasRepetidas, montar, lotesDeCodigos, fAliq, fRed, COLUNAS, IGNORADOS, AVISO };
})(typeof window === 'undefined' ? globalThis : window);
