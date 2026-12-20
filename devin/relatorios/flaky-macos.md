# Tarefa 4 — testes instáveis do porte Tauri no macOS

**Parcial — 2 de 10 rodadas Node concluídas.** Nenhum teste falhou na série Node até aqui. A medição de PDF falhou nas quatro primeiras rodadas.

- Base testada: `fd7790e5a38ffacbb1bd07a22828a9bff5834b37`, ponta de `summa-nativo/fase-1` na coleta.
- Ambiente: macOS 26.6.2 (25G83), arm64; Node v22.24.0 (mesma série do CI), npm 10.8.3, Bun 1.4.2, Cargo e rustc 1.99.0, Xcode 26.6 (17F113).
- Instalação única: `npm ci` em `summa-nativo/tauri`. A série `npm test` roda sem binário apontado, com diretórios de dados isolados e apenas os dados sintéticos do repositório. Duração de parede medida com `/usr/bin/time -p`.

| Rodada | Passaram | Falharam | Pulados | Cancelados | Duração (s) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 2.201 | 0 | 3 | 0 | 62,23 |
| 2 | 2.201 | 0 | 3 | 0 | 60,70 |

Os três pulados são B16 com a cópia fiel 1.5.3, limpeza do webview exclusiva do Linux e migração E2E sem binário. A migração será medida separadamente com o binário.

## Verificadores e suites complementares

- `npm run verify:fidelidade`: 673 arquivos conferidos; `npm run check`: sintaxe de 726 arquivos e guarda de sementes; `npm run test:parity`: 3 verificadores aprovados.
- `REQUIRE_BEND=1 BEND_BIN=… npm run test:proof`: `ALL PROOFS CHECK` com Bun 1.4.2 e Bend `9e8d7b7958ebb3bb72464dfb6b6b5f06949fbcad` com o patch do workflow; 77 módulos e 75 artefatos.
- `npm run test:tear`: 200/200 em cada uma das duas primeiras rodadas (55,77 s e 55,87 s).
- `cargo test --locked --release --features tauri/custom-protocol` em `src-tauri/`: 567 passaram, 0 falharam e 1 ignorado (Keychain real) por rodada, nas quatro primeiras. Tempos 65,22 s (inclui compilação), 4,81 s, 4,34 s e 4,20 s. Não somei os subprocessos filtrados do próprio harness.
- `E2E_MIGRACAO_EXIGIR=1 node --test tests/migracao-pasta-e2e.test.mjs` com `SUMMA_NATIVO_BINARIO_E2E` apontando para o bundle ad-hoc de release: 1/1 nas quatro primeiras rodadas (4,73 s; 4,16 s; 4,10 s; 3,66 s).
- `node scripts/provar-pdf-escala.mjs --binario … --saida … --ref scripts/pdf-escala-referencia.json --png` (Poppler 26.12.0): 0/1 nas quatro primeiras rodadas (8,53 s; 8,12 s; 7,75 s; 8,26 s). Todas retornaram código 1: `VIOLACAO inicio X: 45.47 pt vs ~39.84 pt (desvio > 3 pt)`. Diferença de 5,63 pt, consistente até aqui, não intermitente.

Uma tentativa preliminar de Node com `umask 077` não integra a série: `casca-descritor-lateral-fiel.test.mjs:190` recebeu 0600 (384) quando esperava 0644 (420). Com a configuração normal desta máquina (`umask 022`), a rodada 2 passou.

Ainda faltam as demais rodadas e os testes de janela/atualizador. Logs e provas sintéticas de PDF estão na pasta de trabalho local, fora do repositório (`summa-flaky-macos/pdf-01/folha-*.png` e equivalentes por rodada).
