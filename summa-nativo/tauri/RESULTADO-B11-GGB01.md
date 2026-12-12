# RESULTADO B.11 — GGB-01: o shot do GeoGebra ao tutor voltava vazio

## Causa

O `ggbShot` do porte devolve `Promise<{dataUrl}>` nos dois caminhos
(vista inteira e canvas) em
[`casca-real/ggb-quadro.mjs:417`](/Users/would/.t3/worktrees/Experimentos/t3-1f2b6296-c59e2b5b0c0c9cb0/summa-nativo/tauri/casca-real/ggb-quadro.mjs:417),
mas o chamador do tutor em
[`casca-real/shim-boot.mjs:1482`](/Users/would/.t3/worktrees/Experimentos/t3-1f2b6296-c59e2b5b0c0c9cb0/summa-nativo/tauri/casca-real/shim-boot.mjs:1482)
tratava o retorno como string (`typeof dataUrl === 'string'` sobre o
objeto), então `{png}` nascia sempre `''` e a captura do quadro para o
tutor ia sempre vazia.

Forma fiel conferida em `/tmp/summa-nativo-ref` (leitura): ao renderer o
host devolve `{dataUrl:'data:image/png;base64,…'}`
(`desk/geogebra-host.cjs:483`, handler `ggb-shot`), que o renderer lê em
`desk/src/chat/chat.mjs:378-382` (`shot.dataUrl`) e
`desk/src/ggb.mjs:264-266` (`shot?.dataUrl`) — o porte byte-fiel em
`casca-real/src/` é idêntico e o `ggbShot` do porte já devolvia essa
forma. Ao tutor, o `service.screenshot` da 1.5.3 devolve
`{png:<base64 cru>}` (`desk/geogebra-host.cjs:385-391`, rota
`/screenshot`), que é o contrato que o `mesa-mcp.mjs` do porte consome
(`data.png` como imagem MCP) e que o adaptador `geogebra-shot` deve
produzir: o payload do `dataUrl`, sem o prefixo `data:`.

## Correção

Em `casca-real/shim-boot.mjs:1480-1489` (kind `geogebra-shot`): desestruturar
`.dataUrl` do retorno do `ggbShot` e remover o prefixo
`data:image/png;base64,` quando presente, devolvendo `{png}` em base64
cru como o `service.screenshot` fiel. `casca.html` regenerado com
`node scripts/gerar-shim-casca.mjs` (CSP sha256 atualizado nas 3
ocorrências). Nenhum outro chamador tinha o mesmo desencontro: o único
consumidor tutor é este kind; o `desk.ggbShot` do renderer
(`…metodosGgbQuadro` no shim) segue com `{dataUrl}` intacto.
`casca-real/src/` não foi tocado (byte-fiel); Rust não foi tocado.

## Teste de regressão

[`tests/casca-ggb01-shot.test.mjs`](/Users/would/.t3/worktrees/Experimentos/t3-1f2b6296-c59e2b5b0c0c9cb0/summa-nativo/tauri/tests/casca-ggb01-shot.test.mjs:1)
exercita o caminho real — evento `casca-mesa-pedido` → executor do
shim-boot → `casca_mesa_responder` — com fakes nomeados em
[`testes-fakes/fake-ggb-shot.mjs`](/Users/would/.t3/worktrees/Experimentos/t3-1f2b6296-c59e2b5b0c0c9cb0/summa-nativo/tauri/testes-fakes/fake-ggb-shot.mjs:1)
(página do applet pela ponte + documento/janela mínimos do quadro;
captura da vista pelo comando Rust fake). Prova nos dois caminhos que
`png` é o payload do dataUrl (`VISTA-GGB01` pela vista, `CANVAS-GGB01`
pelo canvas quando a vista rejeita) e que `desk.ggbShot()` segue
devolvendo `{dataUrl}` cheio. Sem a correção o teste falha nos dois
casos (`png ''`, 0 pass / 2 fail); com ela, 2 pass.

## Saídas reais

- `node --test tests/casca-ggb01-shot.test.mjs`: 2 pass, 0 fail
  (logs `ggbShot-vista`, `ggbShot-vista-falhou …; usando o canvas`,
  `mesaPedido "geogebra-shot -> ok"` nos dois).
- `npm test`: 408 pass, 0 fail.
- `npm run check`: `check: sintaxe ok em 199 arquivos.`
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `cargo`: não rodado — nenhum arquivo Rust foi tocado.

PARIDADE (`summa-nativo/fase-1/PARIDADE.md`) não foi alterada: as
menções ao `ggbShot` descrevem o contrato do renderer, que não mudou.
Fora de escopo, sem mistura: GGB-03 e MID-01/GGB-02 seguem nas fatias
R8/R9 da fila.
