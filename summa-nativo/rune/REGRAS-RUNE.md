# Pin do Rune neste protótipo

Fixado em 10 de dezembro de 2026 (antes do primeiro build) e não trocado
depois, como manda o pedido da tarefa.

| Campo | Valor |
|---|---|
| Repositório do framework | `https://github.com/anomalyco/rune` |
| Branch | `dev` (a branch padrão; o repo não tem `main`) |
| Commit exato (HEAD no momento do pin) | `358872b72cc6ca70f1db09f2eb87984421728a24` |
| Título do commit | `Split table, editor, menubar, and glyph atlas implementations (#5877)` |
| Data do commit | 11 de dezembro de 2026, 07:59:25 +1000 (10 de dezembro à noite no horário local do Mac) |
| Tags | **nenhuma**. `git ls-remote --tags` volta vazio para `anomalyco/rune`; o pin é só por revisão da branch `dev`, como o README do Rune pede ("Pin a rev of `dev`; `dev` is never rewritten"). |

O `dev` andava rápido: minutos antes do clone o HEAD ainda era
`a1c4245cd1bc7466d27497287252dc2859f8dbf5`; o clone raso pegou o
`358872b…` acima e um `ls-remote` logo depois confirmou o mesmo valor.
Congelou-se esse commit: todo o `Cargo.toml` deste protótipo usa
`rev = "358872b72cc6ca70f1db09f2eb87984421728a24"`, nas dependências e nos
cinco patches `[patch.crates-io]` (`winit`, `sctk-adwaita`,
`parley_engine`, `wgpu-hal`, `naga`) que o `Cargo.toml` da raiz do Rune
lista na mesma revisão. Nada de versão solta no meio do caminho.

## Referência de uso real

`https://github.com/anomalyco/opencode-rune` (HEAD `dev` no dia do pin:
`bafbd81f83ebb168f5cf30c62e7ee35b05282f61`). Lido como referência — não é
dependência deste protótipo. Ele fixa outro rev do Rune
(`42822b6831c76b6ddd2ebd3fb6b7d9c6576ee5b3`, mais antigo) e embute o
navegador por um motor Chromium externo via sidecar (`crates/browser-pane`
+ `apps/browser-engine`, fora do workspace), não por `WKWebView`. Para a
Summa, o caminho avaliado aqui é o documentado em `ELECTRON.md` do Rune:
`El::native_view` hospedando uma `WKWebView` do próprio app (lacuna
acompanhada na issue #412 do Rune — sem backend Linux e sem exemplo
embutido). Ver o README deste protótipo para a evidência por item.
