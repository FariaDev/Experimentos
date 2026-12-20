# Tarefa 4 — testes instáveis do porte Tauri no macOS

**Parcial — 1 de 10 rodadas Node concluída.** Nenhum teste falhou na rodada 1.

- Base testada: `fd7790e5a38ffacbb1bd07a22828a9bff5834b37`, ponta de `summa-nativo/fase-1` na coleta.
- Ambiente: macOS 26.6.2 (25G83), arm64; Node v22.24.0 (mesma série do CI), npm 10.8.3, Bun 1.4.2, Cargo e rustc 1.99.0, Xcode 26.6 (17F113).
- Instalação única: `npm ci` em `summa-nativo/tauri`. A série `npm test` roda sem binário apontado, com diretórios de dados isolados e apenas os dados sintéticos do repositório. Duração de parede medida com `/usr/bin/time -p`.

| Rodada | Passaram | Falharam | Pulados | Cancelados | Duração (s) |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 2.201 | 0 | 3 | 0 | 62,23 |

Os três pulados são B16 com a cópia fiel 1.5.3, limpeza do webview exclusiva do Linux e migração E2E sem binário. A migração será medida separadamente com o binário.

Na primeira rodada, `npm run verify:fidelidade` conferiu 673 arquivos, `npm run check` validou sintaxe e guarda de sementes, e `npm run test:parity` aprovou os 3 verificadores. Provas Bend, tear, Rust e testes que exigem o app ainda sem resultado neste ponto. Não houve captura visual nesta rodada; apenas logs locais, não versionados.
