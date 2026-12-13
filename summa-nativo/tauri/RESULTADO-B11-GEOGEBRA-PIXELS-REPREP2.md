# RESULTADO B.11.GeoGebra pixels — transplante reprep2 (adendo)

Data: 2026-12-12. Transplante da evidência pixel a pixel produzida
sem commit na branch `t3/geogebra-export-pixel-evidence` (base antiga
`700e56b`, worktree de origem intocada) para a mainline `d6a2642`
nesta worktree (`t3/b11-geogebra-pixels-reprep2`). O corpo de
`RESULTADO-B11-GEOGEBRA-PIXELS.md` fica intacto (só o cabeçalho
registra a origem); este adendo guarda o mapa e a conferência.
Nenhuma linha de produto mudou e o app não foi lançado — sem cargo
nesta fatia.

## Mapa origem → destino

| origem (sem commit) | destino (esta worktree) |
|---|---|
| `tauri/RESULTADO-B11-GEOGEBRA-PIXELS.md` | mesmo caminho (cabeçalho ajustado) |
| 43 PNGs untracked em `tauri/capturas-prova-janela/` | mesmos nomes, nenhum pré-existente colidindo |
| `tauri/scripts/clicar-menu-ax.swift` (novo na origem) | mesmo caminho, verbatim |
| diff em `scripts/capturar-153-fatia-janela.mjs` | deltas transplantados (abaixo) |
| diff em `scripts/provar-tauri-fatia-janela.mjs` | deltas transplantados (abaixo) |
| nota datada no `fase-1/PARIDADE.md` (+22 linhas) | mesmo item GeoGebra, após o item PB offline; nenhuma caixa `[x]/[~]/[ ]` alterada |

## Conferência de contagem e MD5

- `git status` da origem: 43 PNGs untracked em
  `capturas-prova-janela/`; destino após a cópia: os mesmos 43.
  MD5 dos 43 origem × destino: todos iguais (diff vazio).
- Exports (1418×1168) conferidos contra a tabela do RESULTADO:

| arquivo | MD5 | bytes |
|---|---|---|
| `153-claro-atalho-r1.png` | `ae86cfc851c85575a170a3b25ebbb534` | 74.713 |
| `153-claro-atalho-r2.png` | `4fab9a41cb795fa177c46947a1adde49` | 75.226 |
| `153-escuro-atalho-r1.png` | `2908da8048320bab10b92fd5a7ebc721` | 74.719 |
| `153-escuro-atalho-r2.png` | `5b359ddbdff961ea9b82a47fd148899f` | 75.221 |
| `tauri-claro/escuro-atalho-r1/r2.png` (×4) | `b73d61be144211920be33a160e1eb44e` | 151.172 cada |

- `RESULTADO-B11-GEOGEBRA-PIXELS.md` copiado com MD5
  `47353e86702482431563b6f5a90c2763` dos dois lados (antes do ajuste
  de cabeçalho); `clicar-menu-ax.swift` MD5
  `c2299cd30a891949b2adb1bab03627d9` dos dois lados.

## Scripts: transplantado × mantido da base

A base `d6a2642` já tinha o isolamento de captura (commit `3b24489`),
então a fiação da base foi mantida e só faltou transplantar o
endurecimento da rodada:

- `scripts/isolamento-captura.mjs`: **idêntico** nos dois lados
  (MD5 `694454c89e63407b85309d7aab55e9e5`) — mantido o da base.
- `tests/isolamento-captura.test.mjs`: base **mais nova** (uma linha
  `plataforma: 'linux'` a mais) — mantido o da base; a cópia da
  origem não foi transplantada.
- `scripts/capturar-153-fatia-janela.mjs`: mantidos `criarBaseIsolada`
  genérico, `ambienteIsolado` e a guarda de DOM pós-boot
  (`exigirMateriaSintetica`) da base; transplantados teto CDP
  60 s→480 s com fetch de 5 s por tentativa, clique 30 s→180 s,
  guarda pré-lançamento `conferirSementeSintetica(RUNTIME)` e
  `derrubar()` matando os filhos diretos do `cli.js` do Electron.
- `scripts/provar-tauri-fatia-janela.mjs`: mantida a fiação da base;
  transplantados o gesto de menu por AXPress
  (`clicar-menu-ax.swift`, títulos pt/en), o laço de 2 tentativas e
  `MENU_ITEM_GGB` y 74→60 com o comentário da barra em inglês.

## Suíte nesta worktree (`summa-nativo/tauri/`)

- `npm ci`: 45 pacotes, 0 vulnerabilidades.
- `npm test`: **592 testes / 8 suítes — 592 pass, 0 fail** (33,1 s).
- `npm run verify:fidelidade`: ok — 673 arquivos conferem.
- `npm run check`: sintaxe ok em 251 arquivos.

## Limites

- A evidência foi produzida sobre a base antiga `700e56b` com o
  bundle da época; o transplante não recapturou nada — os PNGs são
  os arquivos da rodada, conferidos por MD5.
- Os scripts transplantados foram validados por sintaxe e suíte,
  não exercitados ao vivo nesta fatia (sem lançamento de app).
- O gesto de menu do porte segue não-viável nesta máquina, nos
  termos do RESULTADO transplantado.
