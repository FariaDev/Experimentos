# Rodada 4 · Parte B · tarefa 13 · macOS

**Parcial.** Este relatório cobre somente as linhas 1148 e 1177 de
`summa-nativo/fase-1/PARIDADE.md` no macOS. Não altera a lista de
paridade nem o aplicativo.

## Ambiente

- macOS 26.6.2 (25G83), arm64. Base do porte:
  `bb477babf9840b037f56a7297fe3ec84dd073d02`.
- Referência: fonte da tag `v1.5.3`
  (`4ff6c30692485c715875035b96467270b3e2a683`) exportado para uma
  cópia de trabalho, sem alteração no repositório Summa; Electron
  45.6.1, a versão do lockfile da tag.
- Porte: `npm ci` e `npm run tauri build -- --debug --bundles app`;
  execução pelo binário dentro do bundle `Summa.app`.
- Perfis separados via `isolamento-captura.mjs`, com flag
  `--user-data-dir` no Electron, HOME/TMPDIR isolados e
  `SUMMA_NATIVO_CASCA_DIR` isolado no porte. O curso/PDF é sintético;
  a guarda conferiu o marcador `Estudo (B.9)` na árvore AX antes
  da primeira captura. Preset B.9 para o curso/PDF, sem a semente
  de atalhos B.7, sem credenciais reais.
- Janela externa pedida: 1100×700 pontos; interface pt-BR, tema do
  app explícito. Preferência de rolagem do macOS: Sempre
  (`AppleShowScrollBars=Always`).
