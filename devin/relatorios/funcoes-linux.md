# Task 3 — Funções no Linux

**Estado: parcial — preparação concluída; roteiro manual ainda não executado.**

## Ambiente e verificações

- Ubuntu 22.04; porte no topo de `summa-nativo/fase-1` em `fd7790e5`; referência da tag `v1.5.3`, commit `4ff6c306`.
- Porte: `npm ci` e `npx tauri build --debug --no-bundle` concluídos com Node 22.24.0 e Rust 1.100.0. Binário executável em `summa-nativo/tauri/src-tauri/target/debug/summa-nativo-tauri` (390.090.376 bytes; nenhuma biblioteca faltante no `ldd`). O build emitiu 51 avisos de Rust, sem erro.
- Referência: `git archive v1.5.3` da cópia local de `FariaDev/summa` para um diretório isolado, acessível nesta máquina por `/tmp/summa-153/desk`. `npm ci` instalou o binário `node_modules/electron/dist/electron`; o pacote informou Summa 1.5.3 e `electron --version` sob Xvfb informou `v45.6.1`. Nenhuma biblioteca faltante no `ldd`. O npm informou 5 vulnerabilidades moderadas na árvore histórica; as dependências da referência não foram alteradas.
- WebKitGTK / `WebKitWebDriver` 2.50.4 e `tauri-driver` 2.2.0 disponíveis; driver nativo sob Xvfb respondeu `{"value":{"ready":true,"message":"No sessions"}}`. `xvfb-run` executou com código 0, `pdftotext` informou 22.02.0 e `xdotool`, 3.20211022.1.
- A instalação do sistema precisou de `libxdo-dev` (e sua dependência `libxdo3`); os demais pré-requisitos de build já estavam disponíveis.

## O que falta

- Executar o roteiro de `summa-nativo/fase-1/DEVIN.md` §8 nos dois apps com perfis sintéticos e registrar os resultados por passo. O binário Tauri é de depuração, não um pacote instalado; esta etapa não comprova instalação, abertura da interface nem paridade funcional.
- Passos executados do roteiro: **0**. Capturas: **nenhuma**. Não houve alteração de código nem de `PARIDADE.md`.
