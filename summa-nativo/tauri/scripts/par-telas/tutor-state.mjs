// @ts-check
/* Tela 7: #tutor-state com a conversa vazia (p.chat-empty "Pergunte aqui.").
   Semente plano-congelado; o tutor fake dos dois lados fica online e a sessão
   sintética não tem mensagens. escopo: #tutor-state. */
import {escopoId} from '../par-estrutural.mjs';

const TEXTO = 'Pergunte aqui.';

export default {
  id: 'tutor-state',
  nome: '#tutor-state com a conversa vazia',
  estado: 'plano-congelado',
  opcoesEstado: {},
  escopo: escopoId('tutor-state'),
  fiel: async ({cdp, aguardar}) => {
    await cdp.esperar('tutor-state com a conversa vazia', `(() => {
      const e = document.querySelector('#tutor-state');
      return !!e && !e.hidden && (e.textContent || '').includes(${JSON.stringify(TEXTO)});
    })()`, 30000);
    await aguardar(1200);
  },
  porte: {ops: []},
  validar(linhas, {lado}) {
    const lista = Array.isArray(linhas) ? linhas : [];
    if (!lista.length) {
      throw new Error(`tela tutor-state (${lado}): recebido despejo sem linhas no escopo #tutor-state; esperado #tutor-state visível com "${TEXTO}"`);
    }
    const textos = lista.map((l) => String(l.texto || '')).join('\n');
    if (!textos.includes(TEXTO)) {
      throw new Error(`tela tutor-state (${lado}): recebido "${textos.slice(0, 120)}"; esperado "${TEXTO}" em #tutor-state`);
    }
    if (!lista.some((l) => l.attrs?.id === 'tutor-state')) {
      throw new Error(`tela tutor-state (${lado}): recebido escopo sem #tutor-state; esperado o elemento #tutor-state no despejo`);
    }
  },
};
