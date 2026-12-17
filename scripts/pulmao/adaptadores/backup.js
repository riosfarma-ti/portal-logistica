/* Portal — Estoque e Pulmão: Backup e Dados (substitui "Configurações" e "Minha conta" do sistema original). */
(function (g) {
  'use strict';
  const RF = (g.PRF = g.PRF || {});
  const U = RF.util;
  const { esc } = U;

  RF.router.register('configuracoes', {
    title: 'Backup e Dados',
    render(el) {
      const st = RF.store.state;
      el.innerHTML = `
        ${RF.layout.heading('Backup e Dados', 'Cópia de segurança e restauração do Estoque e Pulmão.')}
        <section class="panel">
          <h2>Onde ficam os dados</h2>
          <p>O estoque atual, a última importação, os endereços fixos, os controlados, os bloqueios e as sugestões marcadas ficam na <strong>nuvem do portal</strong> e são os mesmos para todos os usuários com acesso a este módulo.</p>
          <p class="small muted">O histórico de importações (com as cópias do estoque usadas para comparar relatórios) fica só neste computador.</p>
          <p class="small">Agora: ${U.fmtNum(st.stock.length)} registros de estoque · ${U.fmtNum(Object.keys(st.fixed || {}).length)} endereços fixos · ${U.fmtNum(Object.keys(st.controlledCodes || {}).length)} controlados.</p>
        </section>
        <section class="panel">
          <h2>Backup completo</h2>
          <p>Baixa um arquivo com o estoque, o cadastro fixo, os controlados, as configurações e o histórico de importações deste computador.</p>
          <p class="small warn-text">⚠ O backup contém dados da empresa: guarde-o em local seguro.</p>
          <button class="btn primary" id="pbk-make" type="button">⬇ Baixar backup completo</button>
        </section>
        <section class="panel">
          <h2>Restaurar backup</h2>
          <p>Aceita backups do portal e do sistema “Gestão de Estoque e Pulmão” (versão atual e anteriores). O arquivo é validado e um resumo é exibido antes da confirmação.
          <strong>Restaurar substitui os dados do módulo para todos os usuários.</strong> Contas e senhas do sistema antigo são ignoradas: o acesso é o do portal.</p>
          <input type="file" id="pbk-file" accept=".json,application/json">
          <div id="pbk-info"></div>
        </section>`;
      el.querySelector('#pbk-make').onclick = async () => {
        try {
          const b = await RF.store.buildBackup();
          RF.ui.download(`RIOSFARMA_estoque_pulmao_backup_${U.today()}.json`, JSON.stringify(b), 'application/json');
          RF.ui.toast('Backup gerado.');
        } catch (e) { RF.ui.toast('Não foi possível gerar o backup: ' + e.message, 'error'); }
      };
      el.querySelector('#pbk-file').onchange = async (ev) => {
        const f = ev.target.files[0];
        const info = el.querySelector('#pbk-info');
        info.innerHTML = '';
        if (!f) return;
        try {
          const obj = JSON.parse(await f.text());
          const sum = RF.store.inspectBackup(obj);
          info.innerHTML = `<div class="alert info"><strong>Backup válido (${esc(sum.tipo)})</strong>${sum.criadoEm ? ` · criado em ${esc(U.fmtDateTime(sum.criadoEm))}` : ''}<br>Registros de estoque: ${U.fmtNum(sum.estoque)} · Endereços fixos: ${U.fmtNum(sum.fixos)} · Importações no histórico: ${U.fmtNum(sum.historico)}</div><button class="btn primary" id="pbk-go" type="button">Restaurar este backup</button>`;
          info.querySelector('#pbk-go').onclick = async () => {
            if (!(await RF.ui.confirm('Restaurar backup', 'O estoque, o cadastro fixo, os controlados e o histórico deste computador serão substituídos pelos do backup, para todos os usuários do módulo. Continuar?', 'Restaurar', true))) return;
            try {
              await RF.store.restoreBackup(sum);
              RF.ui.toast('Backup restaurado.');
              RF.router.go('dashboard');
            } catch (e) { RF.ui.toast('Não foi possível restaurar: ' + e.message, 'error'); }
          };
        } catch (e) {
          info.innerHTML = `<div class="alert error">${esc(e.message)}</div>`;
        }
      };
    },
  });
})(window);
