/* Portal — Doca: produtos conferidos que ainda estão nos endereços DC… do WMS, com a sequência que terão no pulmão
 * e onde guardar. Usado pelo Estoque e Pulmão e pelo Coletor (cada integrador troca o espaço de nomes).
 *
 * Sequência prevista: o WMS numera os lotes do produto por validade e, no empate, pelo lote cadastrado primeiro,
 * separado por área — por isso a sequência da doca não serve. Aqui a conta junta os lotes do pulmão e os da doca.
 * Destino (regras escolhidas pelo usuário em 17/12/2026):
 *  - cada produto da doca tem o seu destino, mesmo quando dividem o endereço;
 *  - primeiro o endereço que já tem o mesmo lote, se a altura servir; depois um vazio;
 *  - sequência 1 até a altura 04; da 2 em diante, o vazio mais alto permitido. */
(function (g) {
  'use strict';
  const RF = (g.RF = g.RF || {});
  const U = RF.util, P = RF.physical;
  const { esc } = U;
  const so = (s) => String(s == null ? '' : s).toUpperCase().replace(/[^A-Z0-9]/g, '');

  /** Calcula a sequência prevista. Listas com { codigo, idLote, validade (AAAA-MM-DD), estoque }. */
  function prever(doca, pulmao) {
    const porProduto = new Map();
    const lote = (r) => {
      const c = String(r.codigo);
      if (!porProduto.has(c)) porProduto.set(c, new Map());
      const m = porProduto.get(c);
      if (!m.has(r.idLote)) m.set(r.idLote, { id: Number(r.idLote), validade: String(r.validade || ''), un: 0 });
      return m.get(r.idLote);
    };
    for (const r of pulmao) lote(r).un += Number(r.estoque);
    for (const r of doca) lote(r).un += Number(r.estoque);
    return doca.map(({ idLote, ...r }) => {
      const lotes = [...porProduto.get(String(r.codigo)).values()].sort((a, b) => (a.validade < b.validade ? -1 : a.validade > b.validade ? 1 : a.id - b.id));
      const i = lotes.findIndex((l) => l.id === Number(idLote));
      return { ...r, seqPrevista: i + 1, aFrente: lotes.slice(0, i).reduce((s, l) => s + l.un, 0) };
    });
  }

  const lista = () => { const d = RF.db.doca(); return (d && d.stock) || []; };

  /** Itens da doca com { alturas, mesmoLote: [...], vazio, motivo }. Cada vazio é sugerido uma única vez. */
  let cache = { an: null, itens: null, v: null };
  function sugestoes(an) {
    const base = lista();
    if (cache.an === an && cache.itens === base) return cache.v;
    const fixed = RF.store.state.fixed || {};
    const usados = new Set();
    const v = [...base].sort((a, b) => a.seqPrevista - b.seqPrevista || (a.endereco < b.endereco ? -1 : 1)).map((it) => {
      const ctrl = an.isControlledProduct(it);
      const seq = it.seqPrevista;
      const alturas = RF.analysis.allowedHeights(seq, ctrl).filter((h) => !ctrl || h >= P.CONTROLLED_MIN_HEIGHT);
      const alt = (a) => P.parse(a).alt;
      const livre = (a) => !fixed[a] || String(fixed[a].codigo) === String(it.codigo);
      const serve = (a) => P.isOperational(a) && livre(a) && P.isControlledArea(a) === ctrl && alturas.includes(alt(a));
      const altura = (a, b) => (seq === 1 ? alt(a) - alt(b) : alt(b) - alt(a));

      const doProduto = an.recordsPositive.filter((r) => String(r.codigo) === String(it.codigo) && P.isOperational(r.endereco));
      const igual = doProduto.filter((r) => String(r.lote || '') === String(it.lote || '') && String(r.validade || '') === String(it.validade || ''));
      const soDele = (a) => { const x = an.addrIndex.get(a); return x && x.produtos.length === 1 ? 0 : 1; };
      const mesmoLote = igual.filter((r) => serve(r.endereco))
        .sort((a, b) => soDele(a.endereco) - soDele(b.endereco) || altura(a.endereco, b.endereco) || b.estoque - a.estoque)
        .slice(0, 3).map((r) => ({ endereco: r.endereco, estoque: r.estoque, misturado: !!soDele(r.endereco) }));

      // perto de onde o produto já está; a Rua 06 só em último caso
      const ref = (mesmoLote.length ? [mesmoLote[0].endereco] : doProduto.map((r) => r.endereco)).map((a) => P.parse(a));
      const dist = (a) => { const p = P.parse(a); return ref.length ? Math.min(...ref.map((o) => Math.abs(p.rua - o.rua) * 100 + Math.abs(p.pos - o.pos))) : p.rua * 100 + p.pos; };
      const ultimo = (a) => (a.slice(0, 2) === '06' && !ref.some((o) => o.rua === 6) ? 1 : 0);
      const proprio = (a) => (fixed[a] ? 0 : 1);
      const vazio = an.empties.map((e) => e.endereco).filter((a) => !usados.has(a) && serve(a))
        .map((a) => [a, dist(a)]).sort((a, b) => proprio(a[0]) - proprio(b[0]) || ultimo(a[0]) - ultimo(b[0]) || altura(a[0], b[0]) || a[1] - b[1] || (a[0] < b[0] ? -1 : 1))
        .map((x) => x[0])[0] || null;
      if (vazio) usados.add(vazio);
      return { ...it, controlado: ctrl, alturas, mesmoLote, vazio, vazioFixo: !!(vazio && fixed[vazio]), loteForaDaAltura: igual.length > 0 && !mesmoLote.length ? igual[0].endereco : '' };
    }).sort((a, b) => (a.endereco < b.endereco ? -1 : a.endereco > b.endereco ? 1 : a.seqPrevista - b.seqPrevista));
    cache = { an, itens: base, v };
    return v;
  }

  /** Procura por endereço da doca (com ou sem pontos), código, nome ou lote. */
  function buscar(q, itens) {
    itens = itens || lista();
    const t = U.fold(String(q || '').trim());
    if (!t) return itens;
    if (/^dc/i.test(t)) {
      const exato = itens.filter((r) => so(r.endereco) === so(q));
      return exato.length ? exato : itens.filter((r) => so(r.endereco).startsWith(so(q)));
    }
    return t.length < 2 ? [] : itens.filter((r) => U.fold(`${r.codigo} ${r.descricao} ${r.lote}`).includes(t));
  }

  const faixa = (alts) => (alts.length ? (alts.length === 1 ? `altura ${U.pad2(alts[0])}` : `alturas ${U.pad2(alts[0])} a ${U.pad2(alts[alts.length - 1])}`) : 'nenhuma altura');
  const un = (n) => `${U.fmtNum(n)} un.`;

  function cartao(s) {
    const link = (a) => RF.pagesCommon.addrLink(a);
    const opcoes = [];
    if (s.mesmoLote.length) opcoes.push(`<b>Juntar ao mesmo lote:</b> ${s.mesmoLote.map((m) => `<span class="dc-op">${link(m.endereco)} <small>${un(m.estoque)}${m.misturado ? ' · com outros produtos' : ''}</small></span>`).join('')}`);
    if (s.vazio) opcoes.push(`<b>${s.vazioFixo ? 'Endereço fixo vazio do produto' : 'Endereço vazio'}:</b> <span class="dc-op">${link(s.vazio)}</span>`);
    return `<article class="dc-item"><h4>${esc(s.descricao)}${s.controlado ? ' 🔒' : ''}</h4>
      <p>${esc(s.codigo)} · lote ${esc(s.lote || '—')} · validade ${s.validade ? esc(U.fmtDate(s.validade)) : '—'} · <strong>${un(s.estoque)}</strong></p>
      <p class="dc-seq"><span class="dc-prev">Sequência provável <strong>${s.seqPrevista}</strong></span> <span class="muted">na doca: ${s.sequencia == null ? '—' : esc(s.sequencia)} · ${s.aFrente > 0 ? `${un(s.aFrente)} vencem antes` : 'nenhum lote vence antes'}</span></p>
      <p>Guardar em <strong>${faixa(s.alturas)}</strong></p>
      ${opcoes.length ? `<ol class="dc-ops">${opcoes.map((o) => `<li>${o}</li>`).join('')}</ol>` : '<p class="warn-text">Nenhum endereço compatível agora.</p>'}
      ${s.loteForaDaAltura ? `<p class="small muted">O mesmo lote está em ${link(s.loteForaDaAltura)}, que não serve para esta sequência.</p>` : ''}</article>`;
  }

  /** Painel da doca na tela Produtos. Acompanha o texto digitado na busca da tabela. */
  function montar(box, tabela, an, params) {
    if (params.endereco) return;
    const pintar = (q) => {
      const d = RF.db.doca();
      const pedeDoca = /^dc/i.test(String(q || '').trim());
      if (!d) { box.innerHTML = pedeDoca ? '<div class="alert info">A doca ainda não foi carregada. Atualize o estoque (🔄 no Coletor ou <strong>Atualizar do WMS</strong> no Estoque e Pulmão).</div>' : ''; return; }
      const itens = buscar(q, sugestoes(an));
      if (!itens.length) { box.innerHTML = pedeDoca ? `<div class="alert info">Nenhum produto em “${esc(q)}” na doca (conferido no WMS em ${esc(U.fmtDateTime(d.data))}).</div>` : ''; return; }
      const grupos = new Map();
      for (const s of itens) grupos.set(s.endereco, [...(grupos.get(s.endereco) || []), s]);
      const html = [...grupos].map(([e, l]) => `<div class="dc-grupo"><h3>📥 ${esc(e)} <small class="muted">${l.length} ${l.length === 1 ? 'produto' : 'produtos'}</small></h3>
        ${l.length > 1 ? '<p class="dc-aviso">Mais de um produto neste endereço: separe e guarde cada um no seu destino.</p>' : ''}
        <div class="dc-lista">${l.map(cartao).join('')}</div></div>`).join('');
      box.innerHTML = `<details class="panel dc-doca" ${q ? 'open' : ''}><summary><strong>Na doca, para guardar</strong> <span class="muted">${itens.length} ${itens.length === 1 ? 'item' : 'itens'} em ${grupos.size} ${grupos.size === 1 ? 'endereço' : 'endereços'}</span></summary>${html}
        <p class="small muted">Situação da doca em ${esc(U.fmtDateTime(d.data))}. Confira no local se a carga cabe no endereço.</p></details>`;
    };
    pintar(params.q || '');
    tabela.addEventListener('input', (e) => { if (e.target.matches('input[type=search]')) pintar(e.target.value); });
  }

  RF.doca = { prever, sugestoes, buscar, montar, lista };

  // busca do coletor: endereço DC… ou produto que só existe na doca abre a tela Produtos
  const original = RF.lookup.interpret;
  RF.lookup.interpret = (input, an) => {
    const raw = String(input || '').trim();
    if (/^dc/i.test(raw)) return buscar(raw).length ? { tipo: 'lista', q: raw } : { tipo: 'nada' };
    const r = original(input, an);
    return r.tipo === 'nada' && buscar(raw).length && !/^\d{1,2}[.,]/.test(raw) ? { tipo: 'lista', q: raw } : r;
  };
})(window);
