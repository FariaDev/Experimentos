// @ts-check
/* Apoio das telas de Backup/Restaurar (backup-restaurar e backup-previa):
   metadados esperados da semente backupPrevia, fluxo CDP da fiel para abrir a
   aba Restaurar e disparar a prévia, e validação do despejo estrutural no
   escopo #mesa-backup-panel. A semente mora no módulo travado
   (scripts/estado-travado/nucleo.mjs); aqui só se lê o resumo dela. */
import {BACKUP_PREVIA_SNAPSHOTS, resumoSnapshotBackupPrevia} from '../estado-travado/nucleo.mjs';
import {clicarSeletorFiel} from '../par-estrutural.mjs';

export const OPCOES_BACKUP_PREVIA = Object.freeze({backupPrevia: true});
export const PRECISA_DESTINO_BACKUP = true;

const RESUMOS = Object.freeze(BACKUP_PREVIA_SNAPSHOTS.map((snapshot) => Object.freeze(resumoSnapshotBackupPrevia(snapshot))));
const LEAD = 'Confira os arquivos e materiais antes de restaurar. A Summa preserva uma cópia do estado anterior.';
/* Na prévia do snapshot mais novo: config.json e mesa-backup.json existem nos
   dois layouts (substituídos) e backup-sintetico/nota.txt é novo nos dois. */
const TROCA_PREVIA = '2 substituído(s) · 1 novo(s)';

/** Mesmo formato de bytes da fiel (backup-panel.mjs:50-61). */
export function bytesDaTela(bytes) {
  const valor = Number(bytes) || 0;
  if (valor < 1024) return `${valor} B`;
  const unidades = ['KB', 'MB', 'GB', 'TB'];
  let escalado = valor / 1024;
  let indice = 0;
  while (escalado >= 1024 && indice < unidades.length - 1) {
    escalado /= 1024;
    indice += 1;
  }
  return `${escalado.toFixed(escalado >= 10 ? 0 : 1)} ${unidades[indice]}`;
}

function rotuloMotivoBackup(motivo) {
  if (motivo === 'manual') return 'manual';
  if (motivo === 'auto') return 'automático';
  if (motivo === 'pre-update') return 'antes de atualizar';
  if (motivo === 'import') return 'importação';
  return String(motivo || '—');
}

export function metaVersaoBackup(resumo) {
  const arquivos = resumo.count === 1 ? 'arquivo' : 'arquivos';
  return `${resumo.id} · ${rotuloMotivoBackup(resumo.reason)} · ${resumo.count} ${arquivos} · ${bytesDaTela(resumo.bytes)}`;
}

export function versoesBackupEsperadas() {
  return RESUMOS.map(metaVersaoBackup);
}

export async function abrirBackupNaAbaRestaurarFiel(cdp) {
  await clicarSeletorFiel(cdp, '#study-menu .nav-trigger');
  await cdp.esperar('menu Estudar aberto', `document.querySelector('#study-menu')?.classList.contains('open') === true`, 5000);
  const clicou = await cdp.avaliar(`(() => {
    const b = [...document.querySelectorAll('#study-menu .nav-pop button')]
      .find((el) => (el.textContent || '').trim() === 'Backup' && !!(el.offsetWidth || el.offsetHeight));
    if (!b) return false;
    b.click();
    return true;
  })()`);
  if (!clicou) {
    throw new Error('tela backup (fiel): recebido item Backup ausente em #study-menu .nav-pop; esperado botão visível "Backup"');
  }
  await cdp.esperar('painel Backup aberto', `document.querySelector('#mesa-backup-panel')?.open === true`, 15000);
  await cdp.esperar('destino e versões do Backup carregados', `(() => {
    const painel = document.querySelector('#mesa-backup-panel');
    const dest = painel?.querySelector('#mesa-bkp-dest');
    const previas = painel ? painel.querySelectorAll('[data-bkp-versions] li [data-bkp-act="previa"]').length : 0;
    return !!painel && !!dest && (dest.value || '').length > 0 && previas === ${RESUMOS.length};
  })()`, 15000);
  await clicarSeletorFiel(cdp, '[data-bkp-nav="restaurar"]');
  await cdp.esperar('seção Restaurar com a lista de versões', `(() => {
    const sec = document.querySelector('[data-bkp-sec="restaurar"]');
    return !!sec && !sec.classList.contains('mesa-bkp-hidden')
      && sec.querySelectorAll('[data-bkp-versions] li [data-bkp-act="previa"]').length === ${RESUMOS.length};
  })()`, 10000);
}

export async function abrirPreviaRestauracaoFiel(cdp) {
  await clicarSeletorFiel(cdp, '[data-bkp-versions] li [data-bkp-act="previa"]');
  await cdp.esperar('prévia da restauração aberta', `(() => {
    const caixa = document.querySelector('[data-bkp-preview]');
    return !!caixa && !caixa.classList.contains('mesa-bkp-hidden')
      && !!caixa.querySelector('[data-bkp-act="aplicar"]')
      && (caixa.textContent || '').includes('Prévia de');
  })()`, 15000);
}

function recebido(ctx) {
  return JSON.stringify(String(ctx?.textos ?? '').slice(0, 160));
}

function validarBaseBackup(linhas, contexto, tela) {
  const lista = Array.isArray(linhas) ? linhas : [];
  const lado = contexto?.lado ?? '?';
  if (!lista.length) {
    throw new Error(`tela ${tela} (${lado}): recebido despejo sem linhas no escopo #mesa-backup-panel; esperado painel Backup na aba Restaurar`);
  }
  const textos = lista.map((linha) => String(linha.texto || '')).join('\n');
  if (!lista.some((linha) => linha.attrs?.['aria-label'] === 'Versões do backup')) {
    throw new Error(`tela ${tela} (${lado}): recebido despejo sem a lista aria-label "Versões do backup"; esperado a lista de versões na aba Restaurar`);
  }
  for (const esperado of ['Backup e compartilhar', 'Restaurar uma versão', LEAD, 'Ver versões', 'Conferir', 'Prévia', ...versoesBackupEsperadas()]) {
    if (!textos.includes(esperado)) {
      throw new Error(`tela ${tela} (${lado}): recebido ${recebido({textos})}; esperado o texto ${JSON.stringify(esperado)} no painel #mesa-backup-panel`);
    }
  }
  return {lista, textos};
}

export function validarBackupRestaurar(linhas, contexto = {}) {
  const {lista} = validarBaseBackup(linhas, contexto, 'backup-restaurar');
  if (lista.some((linha) => linha.attrs?.['aria-label'] === 'Prévia da restauração')) {
    throw new Error(`tela backup-restaurar (${contexto?.lado ?? '?'}): recebido caixa de prévia visível; esperado só a lista de versões com a prévia oculta`);
  }
}

export function validarBackupPrevia(linhas, contexto = {}) {
  const {lista, textos} = validarBaseBackup(linhas, contexto, 'backup-previa');
  const lado = contexto?.lado ?? '?';
  if (!lista.some((linha) => linha.attrs?.role === 'region' && linha.attrs?.['aria-label'] === 'Prévia da restauração')) {
    throw new Error(`tela backup-previa (${lado}): recebido despejo sem a região role="region" aria-label "Prévia da restauração"; esperado .mesa-bkp-preview aberta`);
  }
  const recente = RESUMOS[0];
  for (const esperado of [
    'Prévia de ',
    `${recente.count} arquivos · ${bytesDaTela(recente.bytes)} · ${TROCA_PREVIA}`,
    'Detalhes', 'Restaurar agora', 'Confira a prévia antes de confirmar.',
  ]) {
    if (!textos.includes(esperado)) {
      throw new Error(`tela backup-previa (${lado}): recebido ${recebido({textos})}; esperado o texto ${JSON.stringify(esperado)} na prévia`);
    }
  }
}
