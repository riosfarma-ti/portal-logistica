/* Conferência de devolução: gera o PDF (A4 paisagem) sem biblioteca externa, com as fontes padrão do PDF. */
(function (g) {
  'use strict';
  const DV = (g.DV = g.DV || {});
  // larguras da Helvetica e da Helvetica-Bold, do caractere 32 ao 126 (milésimos do corpo)
  const L = [
    [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584],
    [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584],
  ];
  const limpar = (s) => String(s).normalize('NFC').replace(/[—–]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/…/g, '...').replace(/\s/g, ' ').replace(/[^\x20-\x7e\xa1-\xff]/g, '?');
  const largura = (s, corpo, neg) => {
    let w = 0;
    for (const ch of s) {
      const c = ch.normalize('NFD').charCodeAt(0);
      w += (c >= 32 && c <= 126 ? L[neg ? 1 : 0][c - 32] : 556);
    }
    return (w * corpo) / 1000;
  };
  function quebrar(s, max, corpo, neg) {
    const out = [];
    let cur = '';
    for (let p of limpar(s).split(' ')) {
      const junto = cur ? cur + ' ' + p : p;
      if (largura(junto, corpo, neg) <= max) { cur = junto; continue; }
      if (cur) out.push(cur);
      while (largura(p, corpo, neg) > max && p.length > 1) { // palavra maior que a coluna
        let n = p.length - 1;
        while (n > 1 && largura(p.slice(0, n), corpo, neg) > max) n--;
        out.push(p.slice(0, n)); p = p.slice(n);
      }
      cur = p;
    }
    out.push(cur);
    return out;
  }

  const LARG = 841.89, ALT = 595.28, M = 24;
  const COLS = [40, 38, 118, 48, 26, 46, 111, 42, 36, 34, 42, 60, 60, 60, 32.8];
  const X = COLS.reduce((a, w) => [...a, a[a.length - 1] + w], [M]);
  const CORPO = 6.6, LIN = 8, PAD = 3;

  /** res = DV.regras.montar(...); info = { consultadoEm, sobras, notas: [texto] }. Devolve Uint8Array. */
  function gerar(res, info) {
    const R = DV.regras, paginas = [];
    let ops, y;
    const cor = (c, t) => `${c.map((v) => (v / 255).toFixed(3)).join(' ')} ${t}`;
    const ret = (x, yy, w, h, c) => ops.push(`${cor(c, 'rg')} ${x.toFixed(2)} ${(ALT - yy - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
    const borda = (x, yy, w, h) => ops.push(`0.80 0.74 0.68 RG 0.5 w ${x.toFixed(2)} ${(ALT - yy - h).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`);
    const txt = (s, x, yy, corpo, { neg = false, c = [43, 33, 24] } = {}) => ops.push(`BT /${neg ? 'F2' : 'F1'} ${corpo} Tf ${cor(c, 'rg')} ${x.toFixed(2)} ${(ALT - yy).toFixed(2)} Td (${limpar(s).replace(/[\\()]/g, '\\$&')}) Tj ET`);
    const pagina = () => { ops = []; paginas.push(ops); y = M; };
    const paragrafo = (s, corpo, opt = {}) => { for (const l of quebrar(s, LARG - 2 * M, corpo, opt.neg)) { if (y + corpo * 1.35 > ALT - M - 12) pagina(); y += corpo * 1.35; txt(l, M, y, corpo, opt); } };
    const celula = (linhas, i, yy, h, opt = {}, ate = i + 1) => {
      const w = X[ate] - X[i];
      if (opt.fundo) ret(X[i], yy, w, h, opt.fundo);
      borda(X[i], yy, w, h);
      const ini = yy + (h - linhas.length * LIN) / 2 + LIN - 2;
      linhas.forEach((l, n) => txt(l, X[i] + PAD, ini + n * LIN, CORPO, opt));
    };
    const cabem = (s, i, neg, ate = i + 1) => quebrar(s, X[ate] - X[i] - 2 * PAD, CORPO, neg);
    const cabecalho = () => {
      const ls = R.COLUNAS.map((c, i) => cabem(c, i, true));
      const h = Math.max(...ls.map((l) => l.length)) * LIN + 5;
      ls.forEach((l, i) => celula(l, i, y, h, { neg: true, c: [255, 255, 255], fundo: [200, 90, 8] }));
      y += h;
    };

    pagina();
    y += 14; txt('Conferência de devolução', M, y, 15, { neg: true }); y += 4;
    paragrafo(`Entidade em uso: ${res.entidade}. Confirme se é a entidade certa para esta devolução.`, 9, { neg: true });
    if (info.notas && info.notas.length) paragrafo('Notas de origem: ' + info.notas.join('; '), 8);
    paragrafo(R.AVISO, 9, { neg: true, c: [165, 74, 6] });

    for (const t of res.tabelas) {
      if (y + 80 > ALT - M - 12) pagina();
      y += 20; txt(t.titulo, M, y, 11, { neg: true });
      txt(`(${t.detalhe})`, M + largura(limpar(t.titulo), 11, true) + 6, y, 8, { c: [117, 104, 92] }); y += 6;
      if (!t.linhas.length) { paragrafo('Nenhum item.', 8); continue; }
      cabecalho();
      for (const l of t.linhas) {
        const fixas = l.fixas.map((v, i) => cabem(i === 2 && l.situacao ? `${v} (${l.situacao})` : v, i));
        const lado = (d) => (d.msg ? [cabem(d.msg, 6, false, 14)] : [cabem(d.trib, 6), ...d.cel.map((v, k) => cabem(v, 7 + k, !!(d.dif && d.dif[k])))]);
        const a = lado(l.xml), b = lado(l.rios);
        let ha = Math.max(...a.map((v) => v.length)) * LIN + 5, hb = Math.max(...b.map((v) => v.length)) * LIN + 5;
        const hf = Math.max(...fixas.map((v) => v.length)) * LIN + 5;
        if (hf > ha + hb) { const s = (hf - ha - hb) / 2; ha += s; hb += s; }
        if (y + ha + hb > ALT - M - 12) { pagina(); cabecalho(); }
        fixas.forEach((v, i) => celula(v, i, y, ha + hb));
        const desenhar = (nome, d, cs, yy, h) => {
          celula([nome], 5, yy, h, { neg: true });
          if (d.msg) celula(cs[0], 6, yy, h, { c: [117, 104, 92] }, 14);
          else cs.forEach((v, k) => celula(v, 6 + k, yy, h, k && d.dif && d.dif[k - 1] ? { neg: true, c: [176, 20, 20], fundo: [253, 224, 224] } : {}));
        };
        desenhar('XML origem', l.xml, a, y, ha); desenhar('Sistema Rios', l.rios, b, y + ha, hb);
        borda(X[14], y, COLS[14], ha + hb);
        const ym = y + (ha + hb) / 2;
        if (l.diverge) txt('X', X[14] + (COLS[14] - largura('X', 17, true)) / 2, ym + 6, 17, { neg: true, c: [200, 20, 20] });
        else if (!l.comparado) txt('-', X[14] + 12, ym + 3, 9);
        y += ha + hb;
      }
    }
    y += 10;
    paragrafo(`Consulta ao Sistema Rios em ${info.consultadoEm}.${info.sobras ? ` ${info.sobras} sobra(s) ignorada(s).` : ''}`, 8);
    paragrafo(R.IGNORADOS, 8);
    paginas.forEach((p, i) => { ops = p; txt(`Página ${i + 1} de ${paginas.length}`, LARG - M - 52, ALT - 14, 7, { c: [117, 104, 92] }); });

    /* montagem do arquivo: um byte por caractere (WinAnsi) */
    const n = paginas.length;
    const obj = ['<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Count ${n} /Kids [${paginas.map((_, i) => `${5 + 2 * i} 0 R`).join(' ')}] >>`,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
    paginas.forEach((p, i) => {
      const s = p.join('\n');
      obj.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${LARG} ${ALT}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + 2 * i} 0 R >>`, `<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
    });
    let out = '%PDF-1.4\n';
    const pos = obj.map((o, i) => { const p = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; });
    const xref = out.length;
    out += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${pos.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return Uint8Array.from(out, (c) => c.charCodeAt(0));
  }
  DV.pdf = { gerar };
})(typeof window === 'undefined' ? globalThis : window);
