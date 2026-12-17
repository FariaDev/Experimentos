# RESULTADO — janela-gestos-rects: gestos do test:janela por rect do DOM

Data: 2026-12-17 06:08 -03. Worktree `/Volumes/Hd 1tb/summa-slices/guarda-sementes-ci`,
branch `t3/janela-gestos-rects` (base `07cbe369`, `t3/janela-fluxos`), sem push.

## 1. Frações fixas encontradas (antes)

Todas em `summa-nativo/tauri/testes-janela/executar.mjs` (`FRACOES_CASCA`, `:40-45`;
calibradas em 1200×700 para a primeira abertura e 1191×763 para Configurações/tutor):

| Fração (arquivo:linha) | Valor | Elemento que mira | Uso |
|---|---|---|---|
| `testes-janela/executar.mjs:41` (`setupNext`) | `[0.877, 0.924]` | botão `#setup-next` ("Próximo") do rodapé de `#setup-card` | cliques do wizard em `:517` e `:527` |
| `testes-janela/executar.mjs:42` (`setupPick`) | `[0.667, 0.435]` | botão/área `#first-run-pick` (escolher pasta de PDFs) do passo `folder` | clique em `:523` |
| `testes-janela/executar.mjs:43` (`settingsAvisos`) | `[0.10, 0.425]` | aba `#settings-tabs [data-sec=avisos]` do diálogo `#settings-dialog` | clique em `:550` |
| `testes-janela/executar.mjs:44` (`composer`) | `[0.84, 0.78]` | campo `#composer-field` (`<summa-composer>`) do tutor | clique em `enviarPrompt` (`:49`), usado por `modelo-recusado`, `conta-recusada`, `erro-generico`, `compactacao-falha` |

As demais frações de `test:janela` são regiões de pixel da captura (`REGIOES`,
`:29-36`) ou códigos de tecla virtuais (`cmd 43`, `⌘,`), não coordenadas de clique.
Todos os quatro alvos de clique têm elemento no DOM; nenhum controle nativo precisou
manter fração fixa.

## 2. O que mudou

- `casca-real/shim-boot.mjs` (`instalarEspelhoCasca`, ligado só com
  `SUMMA_NATIVO_DEBUG=1`): publica uma linha nova `SUMMA_CASCA REAL desk.espelhoAlvos`
  com `janela: {innerW, innerH, dpr}` e, para cada alvo (`setupNext`, `setupPick`,
  `settingsAvisos`, `composer`), `{seletor, rect}` lido por
  `getBoundingClientRect()` em CSS px (ou `rect: null` quando o elemento não existe;
  elemento oculto/ausente publica `{x:0,y:0,w:0,h:0}`). O payload fica abaixo do
  truncamento de 500 caracteres do `registrar_log` (~472 caracteres no pior caso
  sintético com os quatro rects presentes).
- `testes-janela/rect-tela.mjs` (novo): conversão pura `rect → ponto de tela`:
  - `quadroDaJanela(janela, viewport)`: `escala = janela.w / innerW`,
    `origemX = janela.x`, `origemY = janela.y + (janela.h - innerH * escala)`
    (desconta a barra de título real; 32 pt no macOS desta máquina em 1×).
  - `centroDoRectNaTela(rect, quadro, seletor)`: centro do rect multiplicado pela
    escala e somado à origem; rect nulo/vazio/inválido lança erro com o seletor e o
    `JSON.stringify(rect)` recebido, sem devolver ponto.
  - `dpr` do espelho é publicado como dado real da janela (2 no Retina), mas a
    conversão usa a razão real `janela.w / innerW` porque `janela.swift`/CGEvent
    trabalham em pontos lógicos de tela; em zoom 1 essa razão é 1× e em geometria
    em pixels físicos/zoom 2 é 2× (coberto nos testes unitários).
- `testes-janela/executar.mjs`: removida `FRACOES_CASCA`; os quatro gestos usam
  `SessaoApp.clicarAlvo(nome)`/`pontoDoAlvo(nome)`, que esperam o rect válido no
  espelho (até 5 s), leem `janela.swift` (`lerJanela`: `wid x,y,w,h`), convertem e
  disparam `gestos.swift clickabs <x> <y>`. `enviarPrompt` mantém `activate`,
  `wait`, `typekey`, `key return`. Falha de posição (processo morto, elemento
  ausente ou rect vazio após o prazo) sai como `FalhaCaso` clara com nome, seletor e
  rect recebido, sem chamar `clickabs` no vazio. `fotografar` passou a reusar
  `lerJanela`.
- `casca.html`: regenerado por `scripts/gerar-shim-casca.mjs` (SHA do CSP atualizado);
  `casca-real/src`, `scripts/*`, `package*.json` e afins intocados.

## 3. Vermelho / verde

- Vermelho (teste escrito antes do módulo, `node --test tests/janela-rect-tela.test.mjs`):
  `Error [ERR_MODULE_NOT_FOUND]: Cannot find module '.../testes-janela/rect-tela.mjs'`
  — `tests 1 / pass 0 / fail 1`.
- Verde direcionado (`node --test tests/janela-rect-tela.test.mjs`, 5 testes):
  `tests 5 / pass 5 / fail 0 / skipped 0` (cobre 1×, 2×, origem deslocada negativa,
  rect vazio/ausente com seletor e valor recebido, janela/viewport inválidos).

## 4. Gates (saídas reais)

- `bash -c 'npm test'` (worktree `summa-nativo/tauri`):
  `tests 1062 / pass 1059 / fail 0 / cancelled 0 / skipped 3`.
- `npm run check`: `check: sintaxe ok em 405 arquivos.`
- `npm run verify:fidelidade`:
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador 2×: 1ª `gerar-shim-casca: CSP sha256-YRM46AYyZ1nusyrDWlcSJsOMgyDL7VYNvuJ0Mxt+kqE= -> sha256-qG0x/KGPTvHzUW+6OagBHzJebHYP3ic3f092iyeEsQc= (3 ocorrências)`;
  2ª `gerar-shim-casca: shim inalterado (sha256-qG0x/KGPTvHzUW+6OagBHzJebHYP3ic3f092iyeEsQc=)`.
  `casca.html` commitado.
- Não rodei build, não abri app/fiel, não rodei `test:janela` e não usei rede/dados
  reais (ordem da fatia; a orquestradora roda a suíte de janela depois).

## 5. Lacunas honestas

- **`test:janela` não executado nesta fatia:** os 4 cliques novos só serão provados
  contra o `.app` empacotado na rodada da orquestradora; o espelho `espelhoAlvos`
  depende de o binário ser reconstruído (o build/prebuild roda o gerador e embute o
  shim novo). Se o alvo ainda não estiver visível/presente após 5 s, falha com
  nome, seletor e rect recebido em vez de clicar.
- **Geometria:** a escala é derivada de `janela.w / innerW` e o topo do viewport de
  `janela.h - innerH * escala` (barra de título do sistema; medida histórica de 32 pt
  no macOS). `janela.swift` devolve `x,y,w,h` inteiros (truncamento pré-existente),
  então pode haver até ~1 pt de arredondamento na origem. Em zoom/geometria 2× a
  conversão foi coberta por teste unitário, não por rodada real.
- **`REGIOES` de pixel e `cmd 43`:** continuam sendo frações de imagem/tecla, não
  alvos de clique; `gerador`/`casca.html` foram regenerados só pelo shim.
- **Sem alvo nativo:** todos os alvos tinham elemento DOM; nenhuma fração fixa de
  clique foi mantida.
