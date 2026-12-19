// @ts-check
/* Tela: Tutor real sessão/histórico com a lista "Sessões da matéria"
   (#conversations-pop) aberta pelo título `#session-title` — variante
   `tutor-sessao-clamp` que injeta uma pergunta longa determinística (>= 260
   caracteres, sem quebra manual) na sessão anterior para exercitar o clamp de
   duas linhas + reticências do `.conv-preview`. Mesma semente mesa-limpa +
   semRevisao + estudo + sidechat + historico com `anterior`, bounds 1190×763,
   sem semente B.7; só o `pastaCurso`, o `historico.anterior` e o `id` mudam. */
import {escopoId} from '../par-estrutural.mjs';
import {OPCOES_TUTOR_SESSAO, abrirSessoesFiel, congelarDataFiel} from './tutor-apoio.mjs';
import {validarSessao} from './tutor-validar.mjs';

/* Texto determinístico em português, numa linha só: o clamp de duas linhas do
   `.conv-preview` quebra o texto e corta com reticências. */
const PERGUNTA_ANTERIOR_CLAMP = 'Quero entender com calma por que o limite de uma função em um ponto não depende do valor que ela assume exatamente nesse ponto, e como essa ideia se liga à vizinhança, às aproximações pela esquerda e pela direita e ao exemplo da função quadrado, porque ainda me confundo quando o gráfico tem um salto ou um ponto isolado e preciso de uma explicação passo a passo que eu consiga repetir nos exercícios.';

export const OPCOES_TUTOR_SESSAO_CLAMP = Object.freeze({
  ...OPCOES_TUTOR_SESSAO,
  pastaCurso: 'curso-tutor-sessao-clamp',
  historico: Object.freeze({
    pergunta: OPCOES_TUTOR_SESSAO.historico.pergunta,
    resposta: OPCOES_TUTOR_SESSAO.historico.resposta,
    anterior: Object.freeze({
      pergunta: PERGUNTA_ANTERIOR_CLAMP,
      resposta: OPCOES_TUTOR_SESSAO.historico.anterior.resposta,
    }),
  }),
});

export default {
  id: 'tutor-sessao-clamp',
  nome: 'Tutor real sessão/histórico com .conv-preview longo na lista aberta (atual + anterior) para provar o clamp de 2 linhas',
  estado: 'mesa-limpa',
  opcoesEstado: OPCOES_TUTOR_SESSAO_CLAMP,
  escopo: escopoId('chat'),
  fiel: async ({cdp, aguardar}) => {
    await congelarDataFiel(cdp);
    await abrirSessoesFiel(cdp);
    await aguardar(800);
  },
  porte: {
    /* #session-title medido em [812,52,274,24] na viewport 1190×731; janela
       1190×763 com barra de título de 32 px → centro (949, 96) = 0.7975,0.1258. */
    ops: [
      'activate', 'click', '0.7975', '0.1258', 'wait', '1500',
    ],
  },
  validar: validarSessao,
};
