# Tarefa 4 — testes instáveis do porte Tauri no macOS

**macOS — 10 rodadas por suíte concluídas.** Nenhuma falha intermitente observada. Duas falhas foram consistentes (10/10): a prova de escala do PDF e o caso `boot-sem-regravar` da suíte de janela.

- Base testada: `fd7790e5a38ffacbb1bd07a22828a9bff5834b37`, ponta de `summa-nativo/fase-1` na coleta.
- Ambiente: macOS 26.6.2 (25G83), arm64; Node v22.24.0 (mesma série do CI), npm 10.8.3, Bun 1.4.2, Cargo e rustc 1.99.0, Tauri CLI 2.13.0, Xcode 26.6 (17F113).
- Instalação única: `npm ci` em `summa-nativo/tauri` (Node da máquina, v24.21.0). As 10 execuções de `npm test` foram sequenciais entre si, com Node 22, sem binário do app apontado, com diretórios de dados isolados e apenas dados sintéticos. Duração de parede medida com `/usr/bin/time -p`; séries independentes puderam se sobrepor, então os tempos não são um benchmark.

| Rodada | Passaram | Falharam | Pulados | Cancelados | Duração (s) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 2.201 | 0 | 3 | 0 | 62,23 |
| 2 | 2.201 | 0 | 3 | 0 | 60,70 |
| 3 | 2.201 | 0 | 3 | 0 | 60,84 |
| 4 | 2.201 | 0 | 3 | 0 | 59,68 |
| 5 | 2.201 | 0 | 3 | 0 | 59,46 |
| 6 | 2.201 | 0 | 3 | 0 | 61,11 |
| 7 | 2.201 | 0 | 3 | 0 | 59,85 |
| 8 | 2.201 | 0 | 3 | 0 | 59,37 |
| 9 | 2.201 | 0 | 3 | 0 | 59,64 |
| 10 | 2.201 | 0 | 3 | 0 | 59,46 |

Os três pulados são B16 com a cópia fiel 1.5.3 (indisponível nesta coleta), limpeza do webview exclusiva do Linux e migração E2E sem binário. A migração foi rodada separadamente com o binário.

## Verificadores e suítes complementares

- `npm run verify:fidelidade`: 673 arquivos conferidos; `npm run check`: sintaxe de 726 arquivos e guarda de sementes; `npm run test:parity`: 3 verificadores aprovados.
- `REQUIRE_BEND=1 BEND_BIN=… npm run test:proof`: `ALL PROOFS CHECK` com Bun 1.4.2 e Bend `9e8d7b7958ebb3bb72464dfb6b6b5f06949fbcad` com o patch do workflow; 77 módulos e 75 artefatos.
- Comparador do CI, `node scripts/comparar-capturas.mjs` sobre as duas fixtures: 0% e 4% de diferença, como previsto; `node --test tests/comparar-capturas.test.mjs`: 15/15.
- `npm run test:tear`: 200/200 (0 falhas) por rodada.
- `cargo test --locked --release --features tauri/custom-protocol` em `src-tauri/`: 567 passaram, 0 falharam e 1 ignorado (Keychain real) por rodada. Não somei os subprocessos filtrados do próprio harness.
- `E2E_MIGRACAO_EXIGIR=1 node --test tests/migracao-pasta-e2e.test.mjs` com `SUMMA_NATIVO_BINARIO_E2E` apontando para o bundle de release: 1/1 por rodada. Bundle ad-hoc criado com `npx tauri build --config '{"bundle":{"macOS":{"signingIdentity":"-"}}}' --bundles app`.
- `node scripts/provar-pdf-escala.mjs --binario … --saida … --ref scripts/pdf-escala-referencia.json --png` (Poppler 26.12.0): 0/1 por rodada. Todas retornaram código 1: `VIOLACAO inicio X: 45.47 pt vs ~39.84 pt (desvio > 3 pt)`. Diferença de 5,63 pt; não é uma falha intermitente na amostra, nem uma comparação nova com a 1.5.3 executada nesta máquina.
- `npm run test:atualizador`: 4/4 (0 falhas) por rodada, usando `SUMMA_ATUALIZADOR_WORK`, builds de teste 0.1.0 e 0.1.1 com `--features atualizador`, configuração externa e chave descartável (apagada depois do build). Nenhuma chave de produção foi usada.

| Rodada | tear (s) | Rust (s) | Migração (s) | PDF (s) | Atualizador (s) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 55,77 | 65,22¹ | 4,73 | 8,53 | 11,53 |
| 2 | 55,87 | 4,81 | 4,16 | 8,12 | 14,24 |
| 3 | 54,57 | 4,34 | 4,10 | 7,75 | 11,66 |
| 4 | 54,04 | 4,20 | 3,66 | 8,26 | 11,22 |
| 5 | 53,87 | 4,36 | 4,18 | 8,14 | 10,83 |
| 6 | 55,22 | 4,56 | 3,93 | 8,21 | 10,76 |
| 7 | 55,55 | 4,20 | 3,64 | 7,47 | 10,79 |
| 8 | 53,78 | 4,25 | 3,64 | 6,58 | 10,87 |
| 9 | 53,96 | 4,08 | 3,99 | 6,52 | 10,59 |
| 10 | 53,47 | 4,07 | 3,64 | 6,84 | 10,24 |

¹ Inclui a compilação dos testes Rust.

Uma tentativa preliminar de Node com `umask 077` não integra a série: `casca-descritor-lateral-fiel.test.mjs:190` recebeu 0600 (384) quando esperava 0644 (420). As 10 rodadas Node usaram a configuração normal desta máquina (`umask 022`). No Rust, na migração e na prova de PDF, as rodadas 1–4 usaram 077 e as demais 022; os resultados desses comandos não mudaram entre os dois grupos.

## Janela empacotada

`npm run test:janela` com `SUMMA_TESTE_BIN` apontando para uma cópia do bundle fora da árvore e `SUMMA_TESTE_PDF` para um PDF sintético de 1.000 páginas gerado por `python3 -I ../comum/gerar_pdf.py`. O MD5 do binário da cópia ficou inalterado (`db947601a686040b33486b04adc7d97b`). Capturas automáticas locais em `summa-flaky-macos/janela-01/*.png` e equivalentes por rodada, não versionadas.

| Rodada | Passaram | Falharam | Duração (s) |
| ---: | ---: | ---: | ---: |
| 1 | 16 | 1 | 177,50 |
| 2 | 16 | 1 | 170,95 |
| 3 | 16 | 1 | 168,50 |
| 4 | 16 | 1 | 169,28 |
| 5 | 16 | 1 | 167,99 |
| 6 | 16 | 1 | 169,49 |
| 7 | 16 | 1 | 170,18 |
| 8 | 16 | 1 | 169,23 |
| 9 | 16 | 1 | 168,94 |
| 10 | 16 | 1 | 169,18 |

`boot-sem-regravar` (10/10): “após 60 s sem linha SUMMA_CASCA REAL desk.caderno.boot no stderr”; recebeu o evento `primeira_pintura`, sem retratos. Todas as rodadas retornaram código 1 e os outros 16 casos passaram.

## O que ficou aberto

Não foi investigada a causa das duas falhas consistentes; nenhuma delas, por si só, altera o estado de paridade. O fluxo B16 com a cópia fiel da 1.5.3 e o Keychain real não foram exercitados. Windows e Linux não fazem parte deste relatório. Logs e provas sintéticas de PDF ficaram na pasta de trabalho local, fora do repositório (`summa-flaky-macos/pdf-01/folha-*.png` e equivalentes por rodada).
