// @ts-check
/* Tela: Backup → aba Restaurar (#mesa-backup-panel) com a lista de versões do
   destino sintético semeado (dois snapshots válidos) e a caixa de prévia
   ainda oculta. Mesmo estado nos dois lados: plano-congelado + backupPrevia. */
import {escopoId} from '../par-estrutural.mjs';
import {
  OPCOES_BACKUP_PREVIA, PRECISA_DESTINO_BACKUP, abrirBackupNaAbaRestaurarFiel, validarBackupRestaurar,
} from './backup-apoio.mjs';

export default {
  id: 'backup-restaurar',
  nome: 'Backup → Restaurar (#mesa-backup-panel): lista de versões do destino sintético',
  estado: 'plano-congelado',
  opcoesEstado: OPCOES_BACKUP_PREVIA,
  precisaDestinoBackup: PRECISA_DESTINO_BACKUP,
  escopo: escopoId('mesa-backup-panel'),
  fiel: async ({cdp, aguardar}) => {
    await abrirBackupNaAbaRestaurarFiel(cdp);
    await aguardar(800);
  },
  porte: {
    ops: [
      'activate', 'click', '0.7745', '0.0771', 'wait', '1500',
      'click', '0.6873', '0.2857', 'wait', '1800',
      'click', '0.2591', '0.2839', 'wait', '1800',
    ],
  },
  validar: validarBackupRestaurar,
};
