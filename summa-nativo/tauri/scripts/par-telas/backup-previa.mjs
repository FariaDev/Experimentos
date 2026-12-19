// @ts-check
/* Tela: Backup → Restaurar → Prévia da restauração (.mesa-bkp-preview) aberta
   no snapshot mais recente do destino sintético (lista, resumo, detalhes e
   "Restaurar agora"). Mesmo estado nos dois lados: plano-congelado + backupPrevia. */
import {escopoId} from '../par-estrutural.mjs';
import {
  OPCOES_BACKUP_PREVIA, PRECISA_DESTINO_BACKUP, abrirBackupNaAbaRestaurarFiel,
  abrirPreviaRestauracaoFiel, validarBackupPrevia,
} from './backup-apoio.mjs';

export default {
  id: 'backup-previa',
  nome: 'Backup → Restaurar → Prévia da restauração (.mesa-bkp-preview)',
  estado: 'plano-congelado',
  opcoesEstado: OPCOES_BACKUP_PREVIA,
  precisaDestinoBackup: PRECISA_DESTINO_BACKUP,
  escopo: escopoId('mesa-backup-panel'),
  fiel: async ({cdp, aguardar}) => {
    await abrirBackupNaAbaRestaurarFiel(cdp);
    await abrirPreviaRestauracaoFiel(cdp);
    await aguardar(800);
  },
  porte: {
    ops: [
      'activate', 'click', '0.7745', '0.0771', 'wait', '1500',
      'click', '0.6873', '0.2857', 'wait', '1800',
      'click', '0.2591', '0.2839', 'wait', '1800',
      'click', '0.7675', '0.5532', 'wait', '1800',
    ],
  },
  validar: validarBackupPrevia,
};
