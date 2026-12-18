/* Conferência de devolução: tela do módulo.
 * Os XMLs e o PDF são lidos aqui e não saem do navegador; só os códigos dos produtos vão para a consulta.
 * Nada é gravado: ao recarregar a página a conferência recomeça. */
(function (g) {
  'use strict';
  const DV = g.DV, R = DV.regras;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const DESLIGADO = 'A consulta ao Sistema Rios está desligada. O computador da logística precisa estar ligado e com o Windows aberto.';

  let notas = [], email = { itens: [], sobras: 0, laboratorio: '' }, consulta = null, entidade = '', resultado = null, vez = 0;

  const aviso = (id, msg, tipo = '') => { const e = $(id); e.textContent = msg; e.className = 'dv-msg ' + tipo; e.hidden = !msg; };

  /* ---------------- entrada ---------------- */
  function mudou() { // arquivos ou texto novos: o resultado antigo deixa de valer
    vez++; consulta = null; entidade = ''; resultado = null;
    $('dv-res').hidden = true; aviso('dv-msg-conf', '');
    pintarEntrada();
  }

  async function receberXml(arquivos) {
    const erros = [];
    for (const f of arquivos) {
      try {
        if (f.size > 20e6) throw new Error('Arquivo grande demais.');
        const n = R.lerXml(R.decodificar(new Uint8Array(await f.arrayBuffer())));
        if (notas.some((x) => x.nf === n.nf && x.chave === n.chave)) throw new Error('Esta nota já foi enviada.');
        notas.push(n);
      } catch (e) { erros.push(`${f.name}: ${e.message}`); }
    }
    $('dv-xml').value = '';
    mudou();
    aviso('dv-msg-xml', erros.join(' · '), 'erro');
  }

  async function receberPdf(f) {
    if (!f) return;
    aviso('dv-msg-pdf', 'Lendo o PDF…');
    try {
      const lib = await g.PRF.vendor.load('pdf');
      const doc = await lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()), isEvalSupported: false, disableFontFace: true }).promise;
      const pag = [];
      for (let p = 1; p <= doc.numPages; p++) pag.push(R.linhasDoPdf((await (await doc.getPage(p)).getTextContent()).items));
      const t = pag.join('\n');
      if (!/produto\s*:/i.test(t)) { aviso('dv-msg-pdf', 'Não encontrei "Produto:" no PDF. Ele deve ser uma imagem digitalizada. Copie o texto do e-mail e cole no campo abaixo.', 'erro'); return; }
      $('dv-txt').value = t;
      aviso('dv-msg-pdf', `${f.name} lido. Confira os itens abaixo.`);
      lerTexto();
    } catch (e) {
      console.error(e);
      aviso('dv-msg-pdf', /password/i.test(e && e.name) ? 'O PDF está protegido por senha.' : 'Não consegui ler este PDF. Cole o texto do e-mail no campo abaixo.', 'erro');
    } finally { $('dv-pdf').value = ''; }
  }

  function lerTexto() { email = R.lerEmail($('dv-txt').value); mudou(); }

  function pintarEntrada() {
    $('dv-notas').innerHTML = notas.map((n, i) => `<li><span><b>NF ${esc(n.nf)}</b> · ${esc(n.emitente)} · ${n.lotes.size} lote(s)</span><button type="button" data-tirar="${i}" aria-label="Remover a NF ${esc(n.nf)}">Remover</button></li>`).join('');
    const { itens, sobras } = email, rep = R.notasRepetidas(notas);
    $('dv-itens').hidden = !itens.length && !sobras;
    $('dv-itens-tab').innerHTML = !itens.length ? '<p class="muted">Nenhuma falta ou avaria no texto.</p>' : `<div class="table-scroll"><table class="dv-lidos"><thead><tr><th>Tipo</th><th>Produto</th><th>Lote</th><th>Qtd.</th><th>Cód.</th><th>NF</th><th>XML</th></tr></thead><tbody>${itens.map((i) => {
      const ok = R.montar([i], notas, [], '').tabelas.some((t) => t.linhas.some((l) => l.xml.cel));
      const c = (v) => (v || v === 0 ? esc(v) : '<b class="dv-falta">não lido</b>');
      return `<tr><td>${i.tipo === 'falta' ? 'Falta' : 'Avaria'}</td><td>${c(i.descricao)}</td><td>${c(i.lote)}</td><td>${c(i.qtd)}</td><td>${c(i.codigo)}</td><td>${c(i.nf)}</td><td>${ok ? 'Encontrado' : 'Não enviado'}</td></tr>`;
    }).join('')}</tbody></table></div>`;
    $('dv-itens-info').textContent = `${email.laboratorio ? 'Laboratório: ' + email.laboratorio + ' · ' : ''}${itens.length} item(ns) lido(s)${sobras ? ` · ${sobras} sobra(s) ignorada(s)` : ''}. Se algo estiver errado, corrija no texto acima.`;
    aviso('dv-msg-rep', rep.length ? `Há duas notas com o número ${rep.join(', ')}. Remova a que não é desta devolução.` : '', 'erro');
    $('dv-conferir').disabled = !itens.length || !!rep.length;
  }

  /* ---------------- consulta (pela nuvem do portal, respondida pelo computador da logística) ---------------- */
  async function consultar(itens) {
    const nv = g.RFNuvem, URL_ = '/rest/v1/devolucao_consulta';
    if (!nv || !nv.api) throw new Error('A consulta ao Sistema Rios só funciona no portal publicado, com login.');
    const grupos = R.lotesDeCodigos(itens);
    if (!grupos.length) return { em: new Date(), produtos: [] };
    let ligado;
    try { ligado = await nv.api('/rest/v1/rpc/devolucao_servico_ligado', { method: 'POST', body: '{}' }); } catch (e) { throw new Error('Não consegui falar com a nuvem do portal. Confira a internet e tente de novo.'); }
    if (!ligado) throw new Error(DESLIGADO);
    const criados = await nv.api(URL_ + '?select=id', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(grupos.map((codigos) => ({ codigos }))) });
    const ids = criados.map((c) => c.id), limite = Date.now() + 60000 + 10000 * grupos.length;
    while (Date.now() < limite) {
      await espera(1000);
      let l;
      try { l = await nv.api(`${URL_}?id=in.(${ids.join(',')})&select=estado,mensagem,resposta`); } catch (e) { continue; } // oscilação da rede
      const erro = l.find((x) => x.estado === 'erro');
      if (erro) throw new Error(erro.mensagem || 'O Sistema Rios não respondeu à consulta. Tente de novo.');
      if (l.length === ids.length && l.every((x) => x.estado === 'ok')) {
        return { em: new Date(Math.min(...l.map((x) => Date.parse(x.resposta.consultado_em)))), produtos: l.flatMap((x) => x.resposta.produtos) };
      }
    }
    throw new Error('O Sistema Rios demorou demais para responder. Tente de novo.');
  }

  async function conferir() {
    const minha = ++vez, b = $('dv-conferir');
    b.disabled = true; $('dv-res').hidden = true; resultado = null;
    aviso('dv-msg-conf', 'Consultando o Sistema Rios…');
    try {
      const c = await consultar(email.itens);
      if (minha !== vez) return;
      consulta = c; entidade = R.entidades(c.produtos).padrao;
      aviso('dv-msg-conf', '');
      pintarResultado();
      $('dv-res').scrollIntoView({ block: 'start' });
    } catch (e) {
      if (minha === vez) aviso('dv-msg-conf', e.message, 'erro');
    } finally { if (minha === vez) b.disabled = false; }
  }

  /* ---------------- resultado ---------------- */
  function tabela(t) {
    const lado = (d) => (d.msg ? `<td colspan="8" class="dv-nota">${esc(d.msg)}</td>`
      : `<td class="dv-trib">${esc(d.trib)}</td>${d.cel.map((v, k) => `<td${d.dif && d.dif[k] ? ' class="dv-dif"' : ''}>${esc(v)}</td>`).join('')}`);
    const corpo = t.linhas.map((l) => {
      const sit = l.situacao ? `<small>${esc(l.situacao)}</small>` : '';
      const x = l.diverge ? '<span class="dv-x" role="img" aria-label="Diverge">X</span>' : l.comparado ? '' : '<span title="Sem comparação">—</span>';
      return `<tbody><tr>${l.fixas.map((v, i) => `<td rowspan="2"${i === 2 ? ' class="dv-prod"' : ''}>${esc(v)}${i === 2 ? sit : ''}</td>`).join('')}<th scope="row">XML origem</th>${lado(l.xml)}<td rowspan="2" class="dv-c">${x}</td></tr><tr><th scope="row">Sistema Rios</th>${lado(l.rios)}</tr></tbody>`;
    }).join('');
    return `<h3>${esc(t.titulo)} <small>${esc(t.detalhe)}</small></h3>${t.linhas.length ? `<div class="table-scroll"><table class="dv-tab"><thead><tr>${R.COLUNAS.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>${corpo}</table></div>` : '<p class="muted">Nenhum item.</p>'}`;
  }

  function pintarResultado() {
    const e = R.entidades(consulta.produtos);
    $('dv-res').hidden = false;
    $('dv-ent').innerHTML = `${entidade ? '' : '<option value="">Escolha a entidade</option>'}${e.opcoes.map((o) => `<option value="${esc(o)}"${o === entidade ? ' selected' : ''}>${esc(o)}${e.doFornecedor.includes(o) ? ' (fornecedor)' : ''}</option>`).join('')}`;
    $('dv-ent').classList.toggle('dv-destaque', !!entidade && entidade === e.padrao);
    const semEntidade = !entidade && e.opcoes.length > 0;
    aviso('dv-ent-aviso', entidade ? `Entidade em uso: ${entidade}. Confirme se é a entidade certa para esta devolução.`
      : semEntidade ? (e.doFornecedor.length > 1 ? `Os produtos têm entidades de fornecedor diferentes (${e.doFornecedor.join(', ')}). Escolha a entidade desta devolução.` : 'Os produtos não têm entidade do fornecedor no cadastro. Escolha a entidade desta devolução.')
        : 'Nenhum dos produtos foi encontrado no Sistema Rios.', entidade ? 'atencao' : 'erro');
    $('dv-baixar').disabled = semEntidade;
    if (semEntidade) { resultado = null; $('dv-tabelas').innerHTML = ''; return; }
    resultado = R.montar(email.itens, notas, consulta.produtos, entidade);
    $('dv-tabelas').innerHTML = resultado.tabelas.map(tabela).join('')
      + `<div class="dv-rodape"><p><b>${esc(R.AVISO)}</b></p><p>Consulta ao Sistema Rios em ${esc(consulta.em.toLocaleString('pt-BR'))}.${email.sobras ? ` ${email.sobras} sobra(s) ignorada(s).` : ''}</p><p>${esc(R.IGNORADOS)}</p></div>`;
  }

  function baixar() {
    if (!resultado) return;
    const usadas = new Set(email.itens.map((i) => i.nf));
    const bytes = DV.pdf.gerar({ ...resultado, entidade: entidade || 'nenhuma' }, {
      consultadoEm: consulta.em.toLocaleString('pt-BR'), sobras: email.sobras, notas: notas.filter((n) => usadas.has(n.nf)).map((n) => `NF ${n.nf} (${n.emitente})`),
    });
    const a = document.createElement('a'), d = new Date();
    a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    a.download = `conferencia-devolucao-${[d.getFullYear(), d.getMonth() + 1, d.getDate()].map((v) => String(v).padStart(2, '0')).join('-')}.pdf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  /* ---------------- ligação com o portal ---------------- */
  function abrir() {
    document.querySelectorAll('.page').forEach((s) => { s.hidden = s.id !== 'dev-page'; });
    const gm = $('go-master'); if (gm) gm.classList.remove('active');
    const b = document.querySelector('#nav-dev button'); b.classList.add('active'); b.setAttribute('aria-current', 'page');
  }
  function soltar(id, entrada, fn) {
    const z = $(id);
    z.addEventListener('click', () => $(entrada).click());
    for (const ev of ['dragenter', 'dragover']) z.addEventListener(ev, (e) => { e.preventDefault(); z.classList.add('sobre'); });
    for (const ev of ['dragleave', 'drop']) z.addEventListener(ev, (e) => { e.preventDefault(); z.classList.remove('sobre'); });
    z.addEventListener('drop', (e) => fn(e.dataTransfer.files));
    $(entrada).addEventListener('change', (e) => fn(e.target.files));
  }
  document.querySelector('#nav-dev button').addEventListener('click', abrir);
  soltar('dv-solta-xml', 'dv-xml', (f) => receberXml([...f]));
  soltar('dv-solta-pdf', 'dv-pdf', (f) => receberPdf(f[0]));
  $('dv-notas').addEventListener('click', (e) => { const b = e.target.closest('[data-tirar]'); if (b) { notas.splice(Number(b.dataset.tirar), 1); mudou(); } });
  let t; $('dv-txt').addEventListener('input', () => { clearTimeout(t); t = setTimeout(lerTexto, 300); });
  $('dv-conferir').addEventListener('click', conferir);
  $('dv-ent').addEventListener('change', (e) => { entidade = e.target.value; pintarResultado(); });
  $('dv-baixar').addEventListener('click', baixar);
  $('dv-limpar').addEventListener('click', () => { notas = []; $('dv-txt').value = ''; aviso('dv-msg-xml', ''); aviso('dv-msg-pdf', ''); lerTexto(); });
  pintarEntrada();
})(window);
