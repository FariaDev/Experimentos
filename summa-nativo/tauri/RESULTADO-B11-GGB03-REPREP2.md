# B.11 GGB-03 reprep2 — repreparo do enquadramento do export GeoGebra sobre d6a2642

Repreparo da fatia GGB-03 (enquadramento do export GeoGebra sem permissão e
fora do macOS) sobre a mainline atual, pronto para o merge da orquestradora.
Branch de trabalho `t3/b11-ggb03-reprep2`, criada sobre `d6a2642`
(merge de capturas-followup na mainline `summa-nativo/fase-1`: pares
R1/R11/R8, correção preguiçosa do cartão e allowlist
fimpar/histpar/notaguard/notapar). A fatia em si está descrita em
`RESULTADO-B11-GGB03-ENQUADRAMENTO.md` (transplantado junto, com o adendo
da prep anterior); este arquivo registra só o repreparo.

## Commits transplantados

Prep anterior: branch `t3/b11-ggb03-rebase-prep` @ `26d48d5` sobre
`e74e13e` (transplante de `4666850`/`c663c54` sobre `edce230`). Os três
commits da prep foram aplicados por cherry-pick sobre `d6a2642`,
preservando ordem e mensagens:

| Origem | Prep (sobre e74e13e) | Reprep2 (sobre d6a2642) |
|---|---|---|
| `4666850` (código) | `0467d3bb43e22351fef81030df625921da653995` | `0c4a45cb93383aeadb7b62f67da630e742183760` |
| `c663c54` (nota PARIDADE) | `b048fba10a042a7b81e62743e45539f9c49eb322` | `4747dbff233dd1f85c97d1a58dc0c1a0839ff907` |
| adendo RESULTADO | `26d48d5` | `452b1ac2d4ee46c103c459521168bcee5116e438` |

Diff líquido contra `d6a2642`: 20 arquivos, 1057 inserções, 36 deleções —
a mesma contagem do diff da prep contra `e74e13e`. Escopo conferido por
diff: `fase-1/ESTADO.md`, `casca-real/cartao-atividades-shim.mjs` e
`casca-real/shim-boot.mjs` (correção preguiçosa e pares R1/R11/R8 da base
nova) não são tocados. Nenhum commit tem trailer `Co-Authored-By`.

## Conflitos reais e resolução

1. **`casca.html` (gerado):** único conflito do commit de código
   (`0c4a45c`), só nas linhas do hash CSP. Resolução pela receita da prep:
   `git checkout --ours` (base nova `d6a2642`) + regeneração com
   `node scripts/gerar-shim-casca.mjs` a partir de `summa-nativo/tauri`,
   duas passagens — a 1ª trocou o hash CSP
   `sha256-2icSkmQ9fp3zM1r/oo4WDrA12itwcVYtPzXqWXoftHQ=` →
   `sha256-yLwqTU3bUzxd86s42aEQGNdFF5fGwsUOWpwC3q3rS30=` (3 ocorrências);
   a 2ª disse `shim inalterado`. Diff líquido contra `d6a2642`: só o hash
   CSP e o hunk do `ggb-quadro` (`viewportWidth`); a allowlist do followup
   (fimpar/histpar) permanece no `casca.html` regenerado.
2. **`PARIDADE.md`:** apêndice contra apêndice no item GeoGebra — união
   preservando as duas pontas: o parágrafo Followup R12 ficou na redação
   corrigida da base nova (achado D1 da revisão da união S1, commit
   `986aada`: par link-confirm mantém o real da R7), descartando a redação
   antiga da prep ("segue sem produtor"), e a nota GGB-03 da prep foi
   acrescentada em seguida, sem alterar nenhuma caixa (a marca `[x]` é da
   orquestradora no merge). Diff líquido contra `d6a2642`: só as 9 linhas
   da nota GGB-03.
3. **Sem conflito (mescla automática conferida por diff):** `janela.rs`
   (união do snapshot/SCK da fatia com a allowlist
   fimpar/histpar/notaguard/notapar da base nos dois pontos — doc e match
   de `lado_prova_de`), `lib.rs` (`mod vista;` da fatia + entradas da
   allowlist no teste da base), `Cargo.toml` (feature
   `WKPDFConfiguration` da base + dependências windows/linux da fatia),
   `Cargo.lock`, `impressao.rs`, `conferir/mundo.rs`,
   `casca-real/ggb-quadro.mjs` e `tests/casca-fatia-janela.test.mjs`.
   `vista.rs` entra como arquivo novo nos dois lados.

## Saídas reais (nesta worktree)

- `npm ci` (node_modules ausente): exit 0 (`/tmp/ggb03-reprep2-npm-ci.log`).
- `npm test` completo: **592 pass / 0 fail**, exit 0
  (`/tmp/ggb03-reprep2-npm-test.log`). A prep sobre `e74e13e` marcava
  587; a diferença vem dos testes do followup já na base nova.
- `npm run verify:fidelidade`: ok — **673 arquivos** conferem com
  `desk/src` 1.5.3 (`/tmp/ggb03-reprep2-fidelidade.log`).
- `npm run check`: ok — sintaxe em **251 arquivos**
  (`/tmp/ggb03-reprep2-check.log`; a prep marcava 248, +3 arquivos do
  followup na base nova).
- `cargo test` pela trava `summa-nativo/comum/pesado.sh` com
  `CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri"`,
  saída em `/tmp/ggb03-reprep2-cargo.log`: **não concluído nesta
  repreparação** (ver "Cargo parado por disco e fila da trava" abaixo);
  nenhum número de cargo é afirmado para esta árvore.
- Disco interno antes das tentativas: 26.963.816 KiB livres em `/`
  (acima do piso de 26.214.400 KiB); carga de 1 min 2,02.

### Cargo parado por disco e fila da trava

A trava é única e as fatias irmãs em repreparo disputavam-na em
simultâneo. Duas tentativas, nenhuma concluída:

1. A 1ª tomou a trava e chegou a compilar `summa-nativo-tauri`;
   terminou com SIGTERM (exit 143, log com só 2 linhas) antes do fim.
2. A 2ª ficou em fila na trava por cerca de 17 minutos (log vazio: o
   cargo nunca iniciou), atrás de um
   `cargo test --manifest-path src-tauri/Cargo.toml` de outra fatia
   (dono `85024`, 20+ minutos de execução). Interrompi a fila quando
   `df -k /` caiu para **25.341.940 KiB livres**, abaixo do piso de
   26.214.400 KiB (25 GB): o cache `target-tauri` compartilhado encheu
   com os builds das fatias irmãs. A fila desta fatia foi parada;
   nenhum build alheio foi tocado.

O cargo da fatia fica como terminal da suíte de merge (com disco
liberado), como já era o desenho da prep — lá o cargo sobre `e74e13e`
fechou exit 0, 124 testes, 123 passed, 1 ignored.

Disposição da orquestradora (continuação, 2026-12-12): o cargo desta
fatia segue **pendente para a suíte completa do merge da
orquestradora**, por contenção da trava. Segundo a orquestradora, ela
matou o cargo órfão desta fatia para liberar a trava `pesado.sh`
(mesmo stall de incremental no HD externo que travou a suíte do merge
do followup); na conferência desta continuação nenhum processo de
cargo desta worktree estava rodando, e a trava seguia com o cargo da
suíte do followup (dono `85024`). Nenhum cargo ou npm foi rerodado
nesta continuação; os números acima são os da corrida original.

## DECISÃOs herdadas da prep (para julgamento do Duet — sem decisão nova)

As três decisões abaixo vêm registradas no
`RESULTADO-B11-GGB03-ENQUADRAMENTO.md` transplantado; este repreparo não
decide diferença de paridade por conta própria.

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

## Limites honestos

- **Sem permissão provado por caminho, não por negação de TCC** (prep): a
  cadeia de desenvolvimento desta máquina tem a concessão de Gravação de
  Tela; a prova é o código do caminho primário sem nenhum
  preflight/pedido (log `via=snapshot`) somado à propriedade documentada
  dos snapshots. Não houve corrida com a permissão negada no sistema.
- **Windows/Linux sem compilação local** (prep): não há SDK WebView2 nem
  GTK nesta máquina; as assinaturas foram conferidas contra as fontes em
  cache. A compilação dessas colas é terminal de CI no merge e pode
  exigir ajustes de assinatura.
- **Zoom de acessibilidade ≠ 100%, vista oculta/minimizada e lado fiel
  arquivado** (prep): a derivação pela largura foi provada a 100%;
  snapshot de iframe oculto pode vir em branco (cai para o canvas); o
  lado fiel do par visual é o export arquivado da fatia janela, não uma
  corrida Electron nova. Gesto de menu falhou por coordenada nesta
  sessão da prep (atalho ⌘⇧G provou o mesmo caminho); registrado como
  limite de prova, não como defeito da fatia.
- **Cargo não concluído neste repreparo** (disco abaixo do piso e fila
  da trava, ver "Cargo parado por disco e fila da trava" acima):
  terminal da suíte de merge com o disco liberado.
- **Deste repreparo:** sem recaptura visual nova e sem lançamento do app
  (provas são de teste); vale o par arquivado da prep
  (1418×1168 nos dois temas, diff só de motor 0,70% claro / 0,73%
  escuro). Nenhum lançamento fora da guarda de isolamento foi feito.
- **PARIDADE:** nota transplantada sem tocar a caixa do item;
  `fase-1/ESTADO.md` não foi editado.
