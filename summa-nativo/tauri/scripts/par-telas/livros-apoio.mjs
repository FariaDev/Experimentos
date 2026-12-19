// @ts-check
/* Apoio das telas do leitor de Livros: fixture sintética versionada, abertura
   até a página 1 com a barra de passos e localizadores do popover de Marcas
   (lista e formulário) no despejo expandido. */
import path from 'node:path';

import {RAIZ_TAURI, clicarSeletorFiel} from '../par-estrutural.mjs';

export const FIXTURE_LIVROS = path.join(RAIZ_TAURI, 'fixtures-capturas', 'altura-linha', 'livros');
export const TEXTO_LISTA = 'O teorema garante a existencia de um ponto c tal que f(c) = 0.';
export const TEXTO_FORM = 'A matriz A e diagonalizavel se possui n autovetores independentes.';

export function opcoesLivros() {
  return {fixture: {livros: FIXTURE_LIVROS}};
}

export async function abrirLeitorFiel(cdp) {
  await clicarSeletorFiel(cdp, '#livros-tab');
  await cdp.esperar('estante de Livros visível', `(() => {
    const shelf = document.querySelector('#livros-shelf');
    return !!shelf && !shelf.hidden && !!shelf.querySelector('button[data-livro-id]');
  })()`, 15000);
  await clicarSeletorFiel(cdp, '#livros-shelf button[data-livro-id]');
  await cdp.esperar('leitor de Livros aberto', `(() => {
    const leitor = document.querySelector('#livros-shelf .livros-leitor');
    return !!leitor && !!leitor.querySelector('.livros-marcas-btn');
  })()`, 15000);
  await cdp.esperar('página do livro renderizada', `(() => {
    const vista = document.querySelector('.livros-vista');
    const canvas = vista?.querySelector('canvas');
    return !!vista && !vista.hasAttribute('aria-busy') && !!canvas && canvas.width > 0;
  })()`, 30000);
  await cdp.esperar('botão Guardar trecho habilitado', `(() => {
    const b = document.querySelector('.livros-guardar');
    return !!b && b.getAttribute('aria-disabled') === 'false';
  })()`, 10000);
  console.log('fiel: leitor de Livros aberto na página 1 com passo 1 lido');
}

export function escopoMarcasLista() {
  return {
    descricao: '.livros-marcas (lista)',
    achar(linhas) {
      const btn = (Array.isArray(linhas) ? linhas : []).find((l) => l.tag === 'button'
        && /^(Des)?marcar esta página$/i.test(String(l.texto || '').trim()));
      if (!btn) {
        throw new Error('escopo .livros-marcas (lista): recebido popover sem botão "Marcar/Desmarcar esta página"; esperado lista de marcas aberta');
      }
      return String(btn.caminho).slice(0, String(btn.caminho).lastIndexOf('>'));
    },
  };
}

export function escopoMarcasForm() {
  return {
    descricao: '.livros-marcas (formulário)',
    achar(linhas) {
      const q = (Array.isArray(linhas) ? linhas : []).find((l) => l.tag === 'q'
        && String(l.texto || '').includes(TEXTO_FORM));
      if (!q) {
        throw new Error(`escopo .livros-marcas-form: recebido popover sem <q> com ${JSON.stringify(TEXTO_FORM)}; esperado formulário de trecho aberto`);
      }
      const caminho = String(q.caminho);
      const corte = caminho.lastIndexOf('>q:');
      if (corte < 0) {
        throw new Error(`escopo .livros-marcas-form: recebido caminho ${caminho}; esperado <form> ancestral de <q>`);
      }
      return caminho.slice(0, corte);
    },
  };
}
