// @ts-check
/* Apoio das telas de Backup/Restaurar (backup-restaurar e backup-previa):
   metadados esperados da semente backupPrevia, fluxo CDP da fiel para abrir a
   aba Restaurar e disparar a prévia, e validação do despejo estrutural no
   escopo #mesa-backup-panel. A semente mora no módulo travado
   (scripts/estado-travado/nucleo.mjs); aqui só se lê o resumo dela. */
import {BACKUP_PREVIA_SNAPSHOTS, resumoSnapshotBackupPrevia} from '../estado-travado/nucleo.mjs';
import {MARCADOR_PADRAO, clicarSeletorFiel} from '../par-estrutural.mjs';
import {validarSemMarcadoresB7} from './sidechat-apoio.mjs';

export const OPCOES_BACKUP_PREVIA = Object.freeze({backupPrevia: true});
export const PRECISA_DESTINO_BACKUP = true;

const RESUMOS = Object.freeze(BACKUP_PREVIA_SNAPSHOTS.map((snapshot) => Object.freeze(resumoSnapshotBackupPrevia(snapshot))));
const RECENTE = RESUMOS[0];
const MATERIAL_PREVIA = RECENTE.materials[0];
/* O runtime já tem config.json e mesa-backup.json (escritos pelo config e pela
   semente): esses são substituídos; o resto (nota e matéria) é novo na prévia. */
const PRESENTES_NO_RUNTIME = new Set(['config.json', 'mesa-backup.json']);
const SUBSTITUIDOS_PREVIA = RECENTE.entries.filter((entrada) => PRESENTES_NO_RUNTIME.has(entrada.path)).length;
const NOVOS_PREVIA = RECENTE.count - SUBSTITUIDOS_PREVIA;
const TROCA_PREVIA = `${SUBSTITUIDOS_PREVIA} substituído(s) · ${NOVOS_PREVIA} novo(s)`;
const ARQUIVOS_DO_MATERIAL = RECENTE.entries.filter((entrada) => entrada.kind === 'material' && entrada.path.startsWith(`${MATERIAL_PREVIA.archiveBase}/`)).length;
const LEAD = 'Confira os arquivos e materiais antes de restaurar. A Summa preserva uma cópia do estado anterior.';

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

/** Abre o painel Backup pelo menu Estudar → Backup (fiel via CDP) e espera o
 *  destino carregado; reutilizado pelas abas Restaurar e Compartilhar. */
export async function abrirPainelBackupFiel(cdp) {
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
  await cdp.esperar('destino do Backup carregado', `(() => {
    const painel = document.querySelector('#mesa-backup-panel');
    const dest = painel?.querySelector('#mesa-bkp-dest');
    return !!painel && !!dest && (dest.value || '').length > 0;
  })()`, 15000);
}

export async function abrirBackupNaAbaRestaurarFiel(cdp) {
  await abrirPainelBackupFiel(cdp);
  await cdp.esperar('versões do Backup carregadas', `(() => {
    const painel = document.querySelector('#mesa-backup-panel');
    return !!painel && painel.querySelectorAll('[data-bkp-versions] li [data-bkp-act="previa"]').length === ${RESUMOS.length};
  })()`, 15000);
  await clicarSeletorFiel(cdp, '[data-bkp-nav="restaurar"]');
  await cdp.esperar('seção Restaurar com a lista de versões', `(() => {
    const sec = document.querySelector('[data-bkp-sec="restaurar"]');
    return !!sec && !sec.classList.contains('mesa-bkp-hidden')
      && sec.querySelectorAll('[data-bkp-versions] li [data-bkp-act="previa"]').length === ${RESUMOS.length};
  })()`, 10000);
}

export async function abrirBackupNaAbaCompartilharFiel(cdp) {
  await abrirPainelBackupFiel(cdp);
  await clicarSeletorFiel(cdp, '[data-bkp-nav="compartilhar"]');
  await cdp.esperar('seção Compartilhar com a matéria ativa', `(() => {
    const sec = document.querySelector('[data-bkp-sec="compartilhar"]');
    return !!sec && !sec.classList.contains('mesa-bkp-hidden')
      && !!sec.querySelector('#mesa-bkp-share-dest')
      && (sec.textContent || '').includes(${JSON.stringify(`Matéria ativa: ${MARCADOR_PADRAO}`)});
  })()`, 15000);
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
  validarSemMarcadoresB7(contexto?.todas ?? lista, 'backup-restaurar', contexto?.lado ?? '?');
}

export function validarBackupPrevia(linhas, contexto = {}) {
  const {lista, textos} = validarBaseBackup(linhas, contexto, 'backup-previa');
  const lado = contexto?.lado ?? '?';
  if (!lista.some((linha) => linha.attrs?.role === 'region' && linha.attrs?.['aria-label'] === 'Prévia da restauração')) {
    throw new Error(`tela backup-previa (${lado}): recebido despejo sem a região role="region" aria-label "Prévia da restauração"; esperado .mesa-bkp-preview aberta`);
  }
  for (const esperado of [
    'Prévia de ',
    `${RECENTE.count} arquivos · ${bytesDaTela(RECENTE.bytes)} · ${TROCA_PREVIA}`,
    'Materiais da versão (as pastas originais são preservadas):',
    MATERIAL_PREVIA.name,
    `${ARQUIVOS_DO_MATERIAL} arquivo`,
    'origem ausente',
    'Usar as cópias restauradas (a pasta original não é tocada)',
    'Detalhes', 'Restaurar agora', 'Confira a prévia antes de confirmar.',
  ]) {
    if (!textos.includes(esperado)) {
      throw new Error(`tela backup-previa (${lado}): recebido ${recebido({textos})}; esperado o texto ${JSON.stringify(esperado)} na prévia`);
    }
  }
  if (!lista.some((linha) => linha.attrs?.id === 'mesa-bkp-remap')) {
    throw new Error(`tela backup-previa (${lado}): recebido ${recebido({textos})}; esperado a caixa #mesa-bkp-remap ("Usar as cópias restauradas") na prévia`);
  }
  if (textos.includes('Restaurar também minhas configurações e matérias')) {
    throw new Error(`tela backup-previa (${lado}): recebido caixa de restaurar configurações; esperado sem configAvailable (config dentro do runtime na semente)`);
  }
  validarSemMarcadoresB7(contexto?.todas ?? lista, 'backup-previa', lado);
}

export function validarBackupCompartilhar(linhas, contexto = {}) {
  const lista = Array.isArray(linhas) ? linhas : [];
  const lado = contexto?.lado ?? '?';
  const tela = 'backup-compartilhar';
  if (!lista.length) {
    throw new Error(`tela ${tela} (${lado}): recebido despejo sem linhas no escopo #mesa-backup-panel; esperado painel Backup na aba Compartilhar`);
  }
  const secao = lista.find((linha) => linha.tag === 'section' && linha.attrs?.['aria-label'] === 'Compartilhar');
  if (!secao) {
    throw new Error(`tela ${tela} (${lado}): recebido despejo sem section aria-label "Compartilhar"; esperado a seção Compartilhar visível`);
  }
  const textos = lista.map((linha) => String(linha.texto || '')).join('\n');
  for (const esperado of [
    'Backup e compartilhar', 'Compartilhar matéria', `Matéria ativa: ${MARCADOR_PADRAO}`,
    'Pasta de exportação', 'Escolher pasta…', 'Incluir sessões no pacote',
    'Exportar matéria…', 'Importar arquivo…', 'Cancelar',
  ]) {
    if (!textos.includes(esperado)) {
      throw new Error(`tela ${tela} (${lado}): recebido ${recebido({textos})}; esperado o texto ${JSON.stringify(esperado)} na aba Compartilhar`);
    }
  }
  const dest = lista.find((linha) => linha.attrs?.id === 'mesa-bkp-share-dest');
  if (!dest) {
    throw new Error(`tela ${tela} (${lado}): recebido despejo sem #mesa-bkp-share-dest; esperado o campo da pasta de exportação`);
  }
  if (dest.attrs?.['aria-label'] !== 'Pasta de exportação' || dest.attrs?.placeholder !== 'Nenhuma pasta escolhida') {
    throw new Error(`tela ${tela} (${lado}): recebido campo de exportação ${JSON.stringify(dest.attrs ?? null)}; esperado aria-label "Pasta de exportação" e placeholder "Nenhuma pasta escolhida"`);
  }
  if (!String(dest.attrs?.value || '').replace(/\\/g, '/').endsWith('backup-destino')) {
    throw new Error(`tela ${tela} (${lado}): recebido valor ${JSON.stringify(dest.attrs?.value ?? null)} em #mesa-bkp-share-dest; esperado a pasta de destino da semente (…/backup-destino)`);
  }
  if (!lista.some((linha) => linha.attrs?.id === 'mesa-bkp-conv')) {
    throw new Error(`tela ${tela} (${lado}): recebido despejo sem #mesa-bkp-conv; esperado a caixa "Incluir sessões no pacote"`);
  }
  for (const texto of ['Exportar matéria…', 'Importar arquivo…']) {
    if (!lista.some((linha) => linha.tag === 'button' && String(linha.texto || '').trim() === texto)) {
      throw new Error(`tela ${tela} (${lado}): recebido despejo sem o botão ${JSON.stringify(texto)} na aba Compartilhar`);
    }
  }
  if (textos.includes('Prévia da importação')) {
    throw new Error(`tela ${tela} (${lado}): recebido caixa de prévia de importação visível; esperado sem pacote escolhido (prévia oculta)`);
  }
  validarSemMarcadoresB7(contexto?.todas ?? lista, tela, lado);
}
