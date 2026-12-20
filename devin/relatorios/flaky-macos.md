# Tarefa 4 — testes instáveis do porte Tauri no macOS

**Parcial — 7 de 10 rodadas Node concluídas.** Nenhum teste falhou na série Node até aqui. A medição de PDF falhou nas 10 rodadas, e a primeira rodada do teste de janela teve uma falha.

- Base testada: `fd7790e5a38ffacbb1bd07a22828a9bff5834b37`, ponta de `summa-nativo/fase-1` na coleta.
- Ambiente: macOS 26.6.2 (25G83), arm64; Node v22.24.0 (mesma série do CI), npm 10.8.3, Bun 1.4.2, Cargo e rustc 1.99.0, Xcode 26.6 (17F113).
- Instalação única: `npm ci` em `summa-nativo/tauri`. A série `npm test` roda sem binário apontado, com diretórios de dados isolados e apenas os dados sintéticos do repositório. Duração de parede medida com `/usr/bin/time -p`.

| Rodada | Passaram | Falharam | Pulados | Cancelados | Duração (s) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 2.201 | 0 | 3 | 0 | 62,23 |
| 2 | 2.201 | 0 | 3 | 0 | 60,70 |
| 3 | 2.201 | 0 | 3 | 0 | 60,84 |
| 4 | 2.201 | 0 | 3 | 0 | 59,68 |
| 5 | 2.201 | 0 | 3 | 0 | 59,46 |
| 6 | 2.201 | 0 | 3 | 0 | 61,11 |
| 7 | 2.201 | 0 | 3 | 0 | 59,85 |

Os três pulados são B16 com a cópia fiel 1.5.3, limpeza do webview exclusiva do Linux e migração E2E sem binário. A migração será medida separadamente com o binário.

## Verificadores e suítes complementares

- `npm run verify:fidelidade`: 673 arquivos conferidos; `npm run check`: sintaxe de 726 arquivos e guarda de sementes; `npm run test:parity`: 3 verificadores aprovados.
- `REQUIRE_BEND=1 BEND_BIN=… npm run test:proof`: `ALL PROOFS CHECK` com Bun 1.4.2 e Bend `9e8d7b7958ebb3bb72464dfb6b6b5f06949fbcad` com o patch do workflow; 77 módulos e 75 artefatos.
- Comparador do CI, `node scripts/comparar-capturas.mjs` sobre as duas fixtures: 0% e 4% de diferença, como previsto; `node --test tests/comparar-capturas.test.mjs`: 15/15.
- `npm run test:tear`: 200/200 em cada uma das sete primeiras rodadas.
- `cargo test --locked --release --features tauri/custom-protocol` em `src-tauri/`: 567 passaram, 0 falharam e 1 ignorado (Keychain real) por rodada. Não somei os subprocessos filtrados do próprio harness.
- `E2E_MIGRACAO_EXIGIR=1 node --test tests/migracao-pasta-e2e.test.mjs` com `SUMMA_NATIVO_BINARIO_E2E` apontando para o bundle de release: 1/1 por rodada. Bundle ad-hoc criado com `npx tauri build --config '{"bundle":{"macOS":{"signingIdentity":"-"}}}' --bundles app`.
- `node scripts/provar-pdf-escala.mjs --binario … --saida … --ref scripts/pdf-escala-referencia.json --png` (Poppler 26.12.0): 0/1 por rodada. Todas retornaram código 1: `VIOLACAO inicio X: 45.47 pt vs ~39.84 pt (desvio > 3 pt)`. Diferença de 5,63 pt; não é uma falha intermitente na amostra, nem uma comparação nova com a 1.5.3 executada nesta máquina.

| Rodada | tear (s) | Rust (s) | Migração (s) | PDF (s) |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 55,77 | 65,22¹ | 4,73 | 8,53 |
| 2 | 55,87 | 4,81 | 4,16 | 8,12 |
| 3 | 54,57 | 4,34 | 4,10 | 7,75 |
| 4 | 54,04 | 4,20 | 3,66 | 8,26 |
| 5 | 53,87 | 4,36 | 4,18 | 8,14 |
| 6 | 55,22 | 4,56 | 3,93 | 8,21 |
| 7 | 55,55 | 4,20 | 3,64 | 7,47 |
| 8 | — | 4,25 | 3,64 | 6,58 |
| 9 | — | 4,08 | 3,99 | 6,52 |
| 10 | — | 4,07 | 3,64 | 6,84 |

¹ Inclui a compilação dos testes Rust.

Uma tentativa preliminar de Node com `umask 077` não integra a série: `casca-descritor-lateral-fiel.test.mjs:190` recebeu 0600 (384) quando esperava 0644 (420). Com a configuração normal desta máquina (`umask 022`), a rodada 2 passou.

## Janela empacotada

`npm run test:janela` com `SUMMA_TESTE_BIN` apontando para uma cópia do bundle fora da árvore e `SUMMA_TESTE_PDF` para um PDF sintético de 1.000 páginas gerado por `python3 -I ../comum/gerar_pdf.py`: 16 passaram, 1 falhou (177,50 s; código 1). Falhou `boot-sem-regravar`: “após 60 s sem linha SUMMA_CASCA REAL desk.caderno.boot no stderr”; recebeu o evento `primeira_pintura`, sem retratos. O MD5 do binário da cópia ficou inalterado (`db947601a686040b33486b04adc7d97b`). Capturas automáticas locais em `summa-flaky-macos/janela-01/*.png`, não versionadas.

Ainda faltam as demais rodadas Node/tear e o resultado do atualizador. Logs e provas sintéticas de PDF estão na pasta de trabalho local, fora do repositório (`summa-flaky-macos/pdf-01/folha-*.png` e equivalentes por rodada).
