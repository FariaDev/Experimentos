// @ts-check
/* Ponto de entrada do módulo compartilhado de estado travado. A implementação
   mora em scripts/estado-travado/ (arquivos listados em
   scripts/estado-travado/MODULO.txt); este arquivo só reexporta a API para os
   chamadores existentes. */
export {
  NOMES_ESTADO_TRAVADO, INSTANTE_CONGELADO_MS, CURSO_ID, CURSO_ID_CONGELADO, UUID_SESSAO_SINTETICA,
  TEXTO_PDF_NOTES_VAZIO, CAMPOS_DE_BOOT, CAMPOS_VOLATEIS_POR_PROCESSO, separarCamposDeBoot, diaLocalDe, diaCongelado, sementeRevisao,
  sementeRevisaoFutura, escreverSementeRevisao, planoLimpo,
  escreverSementeMesaLimpa, planoCongelado, montarStoreStatsCongelado,
  ESTADO_LIVROS_RECAPTURA, TITULO_LIVRO_RECAPTURA, FRASES_LIVRO_RECAPTURA, SECOES_LIVRO_RECAPTURA, RESPOSTAS_LIVRO_RECAPTURA,
  PREFIXO_STATS_LIVRO_RECAPTURA,
  indiceLivroRecaptura, leituraLivroRecaptura, marcasLivroRecaptura, tutorLivroRecaptura, gerarPdfLivroRecaptura,
  pngCapaLivroRecaptura, idLivroRecaptura,
  TAREFAS_PLANO_RECAPTURA, NOTAS_PLANO_RECAPTURA, NOME_PROVA_RECAPTURA, PERGUNTAS_REVISAO_RECAPTURA,
  PREFIXO_STATS_RECAPTURA, planoEstudoRecaptura, sementeRevisaoRecaptura,
  textoStoreStatsCongelado, hashEstadoDados, montarEstadoTravado,
  conferirEstadoTravado, metadadoDoPar, hashEstadoAtual,
} from './estado-travado/nucleo.mjs';
export * from './estado-travado/presets-estudo.mjs';
export * from './estado-travado/presets-pares-b11.mjs';
export * from './estado-travado/presets-b11-captura.mjs';
export * from './estado-travado/presets-roteiros.mjs';
export * from './estado-travado/presets-opencode.mjs';
export {
  TIPO_PAR_POS_GESTO, lerConjuntoLivros, metadadoDoParPosGesto, validarMetadadoPosGesto,
} from './estado-travado-pos-gesto.mjs';
