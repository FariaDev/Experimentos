# B.11 GGB-03 pré-merge — reprep2 do enquadramento sobre 558a391 (com GGB-04)

Pré-mescla da fatia GGB-03 reprep2 (enquadramento do export GeoGebra sem
permissão e fora do macOS) sobre a mainline que já inclui o merge do
GGB-04, pronta para a suíte de merge da orquestradora. Branch
`t3/b11-ggb03-premerge`, worktree `/Volumes/Hd 1tb/summa-slices/ggb03-pre`.
Este arquivo registra só o pré-merge; a fatia em si está em
`RESULTADO-B11-GGB03-ENQUADRAMENTO.md` e o repreparo em
`RESULTADO-B11-GGB03-REPREP2.md` (transplantados junto pelo merge).

## Mapa (base → merge)

| Papel | Commit |
|---|---|
| Base comum | `d6a2642` (merge de capturas-followup na mainline) |
| Lado base (já inclui GGB-04) | `558a391` — merge `4ea8828` do GGB-04 consentimento do pack (transplante limpo sobre `d6a2642`) + ESTADO MARCO `558a391` |
| Lado mesclado | `7dd5083` — GGB-03 reprep2 sobre `d6a2642` (5 commits: código `0c4a45c`, nota PARIDADE `4747dbf`, adendo `452b1ac`, RESULTADO reprep2 `17e24e3`, contenção `7dd5083`) |
| Merge | `git merge --no-ff 7dd5083` sobre `558a391`, sem push, sem fast-forward — merge commit `37fb329d600bde1dddb648e7a36317b47e209b84` (pais `558a391` + `7dd5083`) |

## Conflitos e resolução em união

Nenhum conflito textual: o `ort` auto-mesclou tudo limpo. As uniões
esperadas foram conferidas por diff nos dois sentidos (contra `558a391`
e contra `7dd5083`):

1. **`lib.rs` (auto-merge, união conferida):** contra `558a391` o diff é só
   `+mod vista;` (GGB-03); contra `7dd5083` o diff é só o lado GGB-04
   (`mod ggb_consentimento;` + espelho terminal `--geogebra-offline` em
   `run()`). Os dois lados presentes, nenhum sobrescrito.
2. **`PARIDADE.md` (auto-merge, união conferida):** contra `558a391` o
   diff é só as 9 linhas da nota GGB-03 na seção B.4 (par 1418×1168 nos
   dois temas, diff de motor) — nenhuma caixa nova, nenhuma caixa tocada;
   contra `7dd5083` o diff é só o que a base nova já trazia (notas
   GGB-04-consentimento + parágrafos followup R1/R11/R8 corrigidos).
3. **`ggb_pack.rs` / `ggb_pack_testes.rs` (esperados, sem toque):** o
   reprep2 do GGB-03 não toca esses arquivos (diff `d6a2642..7dd5083`
   sem eles); diff contra `558a391` vazio — o consentimento do pack do
   GGB-04 (`ggb_pack.rs`, `ggb_consentimento.rs` e testes,
   `public/ggb.html`) ficou byte-intacto, nada a unir.
4. **`casca.html` (gerado, lado GGB-03):** regenerado com o gerador do
   projeto (`node scripts/gerar-shim-casca.mjs` a partir de
   `summa-nativo/tauri`) — `shim inalterado
   (sha256-yLwqTU3bUzxd86s42aEQGNdFF5fGwsUOWpwC3q3rS30=)`, zero diff;
   nunca editado à mão.
5. **Demais arquivos do GGB-03** (`vista.rs` novo, `janela.rs`,
   `Cargo.toml`/`Cargo.lock`, `impressao.rs`, `conferir/mundo.rs`,
   `casca-real/ggb-quadro.mjs`, `tests/casca-fatia-janela.test.mjs` e os
   8 PNGs de `capturas-prova-janela/`): sem contraparte no GGB-04,
   entrada limpa; diff contra `7dd5083` vazio nesses arquivos (lado
   GGB-03 intacto).

`fase-1/ESTADO.md` não foi editado. `PARIDADE.md` só recebeu a nota que
a reprep já trazia (item 2 acima), sem caixa nova.

## Saídas reais (npm, só nesta worktree)

Provas rodadas em `summa-nativo/tauri` desta worktree (logs em
`/tmp/ggb03-premerge-*.log`):

- `npm ci`: exit 0.
- `npm test` completo: **592 pass / 0 fail** (592 tests, 8 suites), exit 0.
- `npm run verify:fidelidade`: ok — **673 arquivos** conferem com
  `desk/src` v1.5.3 (nenhum byte divergiu), exit 0.
- `npm run check`: ok — sintaxe em **251 arquivos**, exit 0.
- `npm run test:parity`: ok — **3 verificadores de paridade**
  (`CORES PASSED (60000 comparações em 20000 casos)`,
  `FIND PASSED (20000 comparações em 20000 casos)`, worklog), exit 0.
- `npm run test:proof`: **ALL PROOFS CHECK** — provas verdes
  (77 módulos vendored, 75 artefatos conferidos), exit 0.
- Gerador: `gerar-shim-casca: shim inalterado
  (sha256-yLwqTU3bUzxd86s42aEQGNdFF5fGwsUOWpwC3q3rS30=)`.

## Pendências declaradas

- **cargo pendente para a suíte do merge** — nenhum `cargo` rodado neste
  pré-merge por instrução expressa; o `target-tauri` compartilhado não
  foi usado. Nenhum número de cargo é afirmado para esta árvore.
- **test:janela/test:atualizador pendentes para a suíte do merge** —
  não rodados neste pré-merge por instrução expressa; nenhum número
  deles é afirmado para esta árvore.

## DECISÃOs herdadas da reprep GGB-03 (para julgamento do Duet — sem decisão nova)

As três decisões abaixo vêm registradas no
`RESULTADO-B11-GGB03-ENQUADRAMENTO.md` transplantado pelo merge de
`7dd5083`; este pré-merge não decide diferença de paridade por conta
própria.

### DECISÃO nº 1 — Captura primária da vista é o snapshot nativo da própria webview, sem permissão

- **1.5.3:** `capturePage` da vista inteira, sem permissão
  (`geogebra-host.cjs:481`).
- **Porte:** snapshot primeiro (macOS `takeSnapshotWithConfiguration`,
  Windows `CapturePreview`, Linux snapshot WebKitGTK), ScreenCaptureKit só
  como reserva com permissão já concedida (preflight puro, nunca pede),
  canvas do applet só se a captura da vista falhar por inteiro.
- **Recomendação registrada:** manter — é o caminho que iguala o
  enquadramento da fiel sem depender de permissão nem de casamento de
  janela, nas três plataformas.
- **Visível:** sim (enquadramento do export).

### DECISÃO nº 2 — Razão zoom/recorte derivada da largura

- **1.5.3:** `capturePage` devolve a vista já em pixels; sem razão a derivar.
- **Porte:** a faixa superior transparente faz a altura lógica ser 32 pt
  maior que a altura CSS do viewport, então a razão usa `innerWidth`
  contra a largura lógica do conteúdo (`vista.rs:28`, shim em
  `ggb-quadro.mjs:425`).
- **Recomendação registrada:** manter; a primeira prova saiu 1484×1222
  (1,0465×) pela altura e foi corrigida para 1418×1168 pela largura.
- **Visível:** sim (dimensões do export).

### DECISÃO nº 3 — Codec PNG de recorte próprio e puro em Rust

- **1.5.3:** o motor devolve a imagem recortada.
- **Porte:** decodificação/recorte/codificação PNG próprios sobre `flate2`
  (`vista.rs:255`), para Windows/Linux compartilharem a mesma lógica
  testável em unidade no macOS; a cola de plataforma espelha os idioms de
  wry/webview2-com das fontes em cache.
- **Recomendação registrada:** manter.
- **Visível:** não (interno).
