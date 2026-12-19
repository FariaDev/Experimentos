// @ts-check
/* Tela 3: painel Backup (#mesa-backup-panel) na seção Backup (cabeçalho,
   campos, status inicial). A prévia de restauração/lista de versões fica sem
   cobertura nesta semente: o módulo travado não tem opção para mesa-backup.json
   nem para snapshot/ledger no destino (mudar estado-travado está fora do escopo). */
import {clicarSeletorFiel, escopoId} from '../par-estrutural.mjs';

export default {
  id: 'backup',
  nome: 'Backup (#mesa-backup-panel): cabeçalho, campos e status inicial',
  estado: 'plano-congelado',
  opcoesEstado: {},
  escopo: escopoId('mesa-backup-panel'),
  lacunas: ['prévia de restauração e lista de versões: falta opção em scripts/estado-travado para mesa-backup.json/destino e snapshot do destino'],
  fiel: async ({cdp, aguardar}) => {
    await clicarSeletorFiel(cdp, '#study-menu .nav-trigger');
    await cdp.esperar('menu Estudar aberto',
      `document.querySelector('#study-menu')?.classList.contains('open') === true`, 5000);
    const clicou = await cdp.avaliar(`(() => {
      const b = [...document.querySelectorAll('#study-pop button')]
        .find((el) => (el.textContent || '').trim() === 'Backup' && !!(el.offsetWidth || el.offsetHeight));
      if (!b) return false;
      b.click();
      return true;
    })()`);
    if (!clicou) {
      throw new Error('tela backup: item Backup do menu Estudar (recebido: ausente; esperado botão visível "Backup" em #study-pop)');
    }
    await cdp.esperar('painel Backup aberto',
      `document.querySelector('#mesa-backup-panel')?.open === true`, 15000);
    await cdp.esperar('campos do Backup montados',
      `!!document.querySelector('#mesa-bkp-dest')`, 8000);
    await clicarSeletorFiel(cdp, '.mesa-bkp-head h2');
    await aguardar(800);
  },
  porte: {
    ops: [
      'activate', 'click', '0.7745', '0.0771', 'wait', '1500',
      'click', '0.6873', '0.2857', 'wait', '1800',
      'click', '0.50', '0.162', 'wait', '1000',
    ],
  },
  validar(linhas, {lado}) {
    const lista = Array.isArray(linhas) ? linhas : [];
    if (!lista.length) {
      throw new Error(`tela backup (${lado}): recebido despejo sem linhas no escopo #mesa-backup-panel; esperado painel Backup aberto`);
    }
    const textos = lista.map((l) => String(l.texto || '')).join('\n');
    for (const esperado of ['Backup e compartilhar', 'Backup local', 'Pasta de backup', 'Último:']) {
      if (!textos.includes(esperado)) {
        throw new Error(`tela backup (${lado}): recebido ${JSON.stringify(textos.slice(0, 160))}; esperado o texto ${JSON.stringify(esperado)} no painel`);
      }
    }
    const dest = lista.find((l) => l.attrs?.id === 'mesa-bkp-dest');
    if (!dest) {
      throw new Error(`tela backup (${lado}): recebido campo #mesa-bkp-dest ausente; esperado o campo de pasta do backup visível`);
    }
  },
};
