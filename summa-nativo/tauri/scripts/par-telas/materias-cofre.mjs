// @ts-check
/* Tela: lista de matérias da barra (#course-tabs, role=tablist "Matérias")
   com a matéria cadastrada no config e a pasta nova descoberta no cofre pelo
   `_state.md` sem cadastro (desk/courses.cjs:5,25-52,147-173; porte
   config-shim.mjs descobrirCursosConfig/cursosVisiveisConfig). Semente
   `materias-cofre`: plano vazio puro e sem revisão (sem "Plano · agora" nem
   selo "Caderno 1"); o par compara fiel 1.5.3 × porte no mesmo hash. */
import {COFRE_ROTULO_MATERIA} from '../estado-travado/nucleo.mjs';
import {escopoId} from '../par-estrutural.mjs';

const CADASTRADA = 'Estudo (B.1)';

export default {
  id: 'materias-cofre',
  nome: 'Lista de matérias (#course-tabs) com a matéria descoberta no cofre pelo _state.md',
  estado: 'materias-cofre',
  opcoesEstado: {pastaCurso: 'curso-b1'},
  escopo: escopoId('course-tabs'),
  fiel: async ({cdp, aguardar}) => {
    await cdp.esperar('matéria descoberta no cofre na lista de matérias', `(() => {
      const abas = [...document.querySelectorAll('#course-tabs button[role="tab"]')].map((b) => (b.textContent || '').trim());
      return abas.includes(${JSON.stringify(COFRE_ROTULO_MATERIA)}) && abas.includes(${JSON.stringify(CADASTRADA)})
        && document.querySelector('#course-tabs #review-count')?.textContent === '0';
    })()`, 30000);
    await aguardar(800);
  },
  porte: {ops: []},
  validar(linhas, {lado}) {
    const lista = Array.isArray(linhas) ? linhas : [];
    if (!lista.length) {
      throw new Error(`tela materias-cofre (${lado}): recebido despejo sem linhas no escopo #course-tabs; esperado a lista de matérias com ${JSON.stringify(COFRE_ROTULO_MATERIA)}`);
    }
    const tablist = lista.find((l) => l.attrs?.role === 'tablist' && l.attrs?.['aria-label'] === 'Matérias');
    if (!tablist) {
      throw new Error(`tela materias-cofre (${lado}): recebido escopo sem role="tablist" aria-label "Matérias"; esperado #course-tabs no despejo`);
    }
    const abas = lista.filter((l) => l.attrs?.role === 'tab').map((l) => String(l.texto || '').trim());
    for (const esperada of [COFRE_ROTULO_MATERIA, CADASTRADA]) {
      if (!abas.includes(esperada)) {
        throw new Error(`tela materias-cofre (${lado}): recebido abas ${JSON.stringify(abas)}; esperado a aba ${JSON.stringify(esperada)} na lista de matérias`);
      }
    }
    const contagem = lista.find((l) => l.attrs?.id === 'review-count');
    if (!contagem || String(contagem.texto || '').trim() !== '0') {
      throw new Error(`tela materias-cofre (${lado}): recebido contagem do Caderno ${JSON.stringify(contagem?.texto ?? null)}; esperado "0" (sem selo "Caderno 1")`);
    }
  },
};
