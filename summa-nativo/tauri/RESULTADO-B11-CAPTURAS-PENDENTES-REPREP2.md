# B.11 — capturas pendentes (export/mini/quadro): repreparo 2 sobre `d6a2642`

Data: 2026-12-12. Subagente da orquestradora da fase 1 (Tauri).
Worktree `/Volumes/Hd 1tb/summa-slices/capturas-pendentes-reprep2`,
branch `t3/b11-capturas-pendentes-reprep2`, sem push.
Base nova: `d6a2642` ("mescla capturas-followup", tip desta worktree).
Fonte: prep `t3/b11-capturas-pendentes-rebase-prep` @ `e20515e`, um
commit sobre `e74e13e` — par fiel export/mini/quadro, gap mini do
porte, blob B8 recapturado pelo script; DECISÕES nº 1–4.

Escopo desta fatia: só o transplante. O app não foi lançado aqui e
nada foi recapturado — PNGs, logs e scripts vêm byte a byte da prep
pelo cherry-pick. Nenhuma caixa do PARIDADE foi mudada e as
DECISÕES nº 1–4 do resultado da prep seguem verbatim.

Leitura prévia: `RESULTADO-B11-CAPTURAS-PENDENTES.md` da prep (190
linhas; 199 com a nota de proveniência do repreparo no topo), lido
inteiro antes do transplante — em especial o incidente de
isolamento e o sombreamento do `exportpend`, registrados abaixo
como limites herdados, sem resolução nesta fatia.

## Mapa antigo → novo

| Prep (`e74e13e`) | Novo (`d6a2642`) | Conteúdo |
|---|---|---|
| `e20515e` | `392c4fc` | capturas pendentes B.11 — par fiel export/mini/quadro, gap mini do porte, blob recapturado pelo script; DECISÕES nº 1–4 (39 arquivos, 1064 inserções, 1 deleção — stat idêntico ao da prep) |

Este resultado entra como segundo commit da branch, sobre
`392c4fc`. Diff total contra a base (com este documento, conferido
no commit): 40 arquivos, 1290 inserções, 1 deleção.

Dos 39 arquivos da prep, 36 ficaram byte a byte iguais aos da
prep (conferido blob a blob: scripts `capturar-153-b11pend.mjs` e
`provar-tauri-b11pend.mjs`, os 31 arquivos de
`capturas-prova-b11pend/` — 18 PNGs e 13 logs —, o
`RESULTADO-B11-CAPTURAS-PENDENTES.md`
antes da nota de proveniência e os dois PNGs do blob em
`capturas/`). Os 3 que diferem são exatamente os arquivos de
UNIÃO com a base nova, tratados em "Conflitos":

- `summa-nativo/tauri/casca-real/shim-boot.mjs` (+67 da fatia sobre
  a base, sem deleção),
- `summa-nativo/tauri/casca.html` (gerado: restaurado o da base e
  regenerado sobre o shim mesclado),
- `summa-nativo/fase-1/PARIDADE.md` (+10 da fatia +4 do repreparo,
  sem deleção e sem tocar caixa).

## Transplante e notas ajustadas

Cherry-pick de `e20515e` sobre `d6a2642`, autor e assunto
preservados; só as notas foram ajustadas (nenhum código mudou no
transplante além do delta da própria prep):

- `RESULTADO-B11-CAPTURAS-PENDENTES.md`: nota de proveniência do
  repreparo 2 no topo (transplantado de `e20515e` sobre `d6a2642`
  como `392c4fc`, sem recaptura). O corpo segue verbatim,
  inclusive o cabeçalho histórico da branch da prep e as
  DECISÕES nº 1–4.
- `fase-1/PARIDADE.md`: a nota datada das capturas pendentes
  (B8#9, blob) ganhou o adendo datado do repreparo 2 nomeando
  este resultado e o `392c4fc`. **Nenhuma caixa `[x]/[~]/[ ]` foi
  tocada** — conferido por grep sobre o diff: nenhuma linha de
  item adicionada ou removida; o item segue `[~]` até decisão do
  orquestrador no merge, como a prep já propunha.

## Conflitos e resolução

Um único conflito, no arquivo gerado:

- `summa-nativo/tauri/casca.html` — CONFLICT (content) no bloco
  único da linha de CSP (hash SHA-256 do bloco embutido). Resolvido
  como manda a regra de gerado: restaurado o `casca.html` da base
  (`d6a2642`) e regenerado com `node scripts/gerar-shim-casca.mjs`
  sobre o `shim-boot.mjs` já mesclado. União conferida depois:
  (a) cada marcador das duas fatias aparece no `casca.html` com a
  mesma contagem do `shim-boot.mjs` mesclado (`sondaExportPend`
  12=12, `sondaQuadroPend` 6=6, `quadropend` 2=2, `exportpend`
  2=2 — da fatia; `sondaFimPar` 7=7, `sondaHistPar` 4=4,
  `sondaNotaPar` 1=1, `guardaSinteticaSonda` 4=4 — da base);
  (b) segunda geração idempotente ("shim inalterado");
  (c) diff contra o `casca.html` da base: só a linha de CSP
  (hash `2icSkmQ9…` → `0whEj94u…`, 3 ocorrências) e as +67 linhas
  embutidas da fatia (+68/−1). Nenhuma linha de módulo irmão
  (config-shim, pdf-grants-shim, link-confirm-shim etc.) foi
  perdida ou tocada.

Sem conflito, por automerge aditivo conferido nos dois lados:

- `casca-real/shim-boot.mjs`: o automerge aplicou os +67 da fatia
  (blocos inline `exportpend`/`quadropend` dentro de
  `sondarProvaLateral`, antes do `#sidechat-toggle`) sem apagar
  nada da base: `sondarProvaExportPend` standalone, `guardaSinteticaSonda`,
  `sondarProvaFimPar`, `sondarProvaNotaPar` e `sondarProvaHistPar`
  seguem presentes, e o despachante conserva `exportpend →
  sondarProvaExportPend` seguido de `fimpar`/`histpar`/
  `notaguard`/`notapar` da base. Diff contra `d6a2642`: +67/−0.
  O sombreamento resultante está registrado em destaque abaixo —
  não foi resolvido aqui, por instrução expressa da fatia.
- `fase-1/PARIDADE.md`: a nota da fatia (B8#9) e as notas da base
  (followup R12, nota das capturas-followup) estão em trechos
  distintos; automerge limpo, +10/−0 contra `d6a2642` antes do
  adendo do repreparo.

## Sombreamento do `exportpend` (destaque — segue para o merge)

A prep inseriu um bloco inline `if (modo === 'exportpend') {...}`
dentro de `sondarProvaLateral` (no shim mesclado, linha 4550).
Mas o despachante da mainline intercepta o modo antes:
`if (modo === 'exportpend') await sondarProvaExportPend();`
(linha 4927) chama a sonda standalone (linha 4700) e nunca chega a
`sondarProvaLateral` com esse modo. O bloco inline da prep fica
INALCANÇÁVEL por esse despacho — sombreamento herdado da prep,
preservado de propósito neste transplante.

**Não resolvido aqui.** Decisão para o merge da orquestradora:
qual das duas implementações de `exportpend` fica (a standalone da
mainline, com guarda sintética e espera de toast de 90s, ou a
inline da prep, sem guarda e com exceção), ou a fusão das duas.

Estado factual da allowlist nesta base (sem tocar na DECISÃO
nº 4): `lado_prova_de` (`src-tauri/src/janela.rs`) em `d6a2642`
já aceita `"exportpend"` (22 modos), mas ainda NÃO aceita
`"quadropend"` — a sonda `quadropend` da fatia continua bloqueada
na costura Rust até a extensão prevista na DECISÃO nº 4 (dono:
fatia da correção R9, no merge). Registro irmão para o merge: a
fatia `t3/b11-capturas-porte-reprep2` (tip `ac544c6`) traz o seu
próprio bloco inline de `exportpend` no mesmo ponto de
`sondarProvaLateral`, mais `minipend`/`quadropend`, e já estendeu
a allowlist com `minipend | quadropend` ao fim — no merge, os
dois `quadropend` (esta fatia e a capturas-porte) colidem no
mesmo ponto e pedem a mesma decisão de união.

## Incidente de isolamento da prep (destaque — segue para o merge)

Herdado do resultado da prep, transcrito fielmente (não é evento
desta fatia; aqui o app nem foi lançado):

> Na primeira tentativa do diálogo do fiel, sem `--user-data-dir`,
> o Electron leu o `userData` real: as fotos mostravam a matéria
> real do usuário e um Return salvou `Mesa — Alemão — 2026-12-12
> 05.55.md` (59 bytes, só cabeçalho, sem conteúdo de conversa) no
> vault real `/Users/would/Documents/Obsidian Vault/Summa/`.
> Remediação imediata: arquivo exportado apagado, as duas fotos
> vazadas apagadas, e toda captura seguinte passou a exigir
> `--user-data-dir` temporário + guarda dura (aborta antes de
> fotografar se a matéria sintética "Estudo (B.1)" não estiver
> visível). Resíduo sem restauração possível: no boot, o app fiel
> reescreveu o próprio `desk.json`/`study-stats.json` do runtime
> real (estado interno dele mesmo, nenhuma edição manual).
> Nenhuma foto aceita nesta fatia mostra dado real; as únicas
> ocorrências de tema real foram as duas fotos apagadas na hora.

**Não resolvido aqui.** A divulgação no MARCO é da orquestradora,
no merge. Nesta repreparo a guarda foi respeitada por construção:
nenhuma captura nova foi feita e nenhum dos dois binários foi
aberto.

## Provas corridas (nesta worktree, sobre `392c4fc`)

- `npm ci` em `summa-nativo/tauri` → exit 0 ("found 0
  vulnerabilities"; script de install do `fsevents` bloqueado
  pela allowlist do npm, sem efeito nos testes).
- `npm test` → **592 pass, 0 fail** (tests 592, suites 8,
  ~18,4s). Sem quebra de costura pelo `quadropend` novo no shim:
  o teste `casca-b11-followpar` da base (âncoras do despachante e
  da allowlist) passa com os dois lados presentes.
- `npm run verify:fidelidade` → `ok — 673 arquivos conferem com
  desk/src v1.5.3` (mesmo número da prep; `casca-real/src/`
  intocado).
- `npm run check` → `sintaxe ok em 253 arquivos`. `node --check`
  explícito nos três arquivos novos/tocados (`capturar-153-b11pend.mjs`,
  `provar-tauri-b11pend.mjs`, `shim-boot.mjs`): OK.
- `casca.html` regenerado e idempotente na segunda geração
  (detalhes em "Conflitos").
- Cargo: **pendente para a suíte do merge**. O teste foi lançado
  pela trava (`comum/pesado.sh`, `CARGO_TARGET_DIR` compartilhado,
  log em `/tmp/capturas-pendentes-cargo-test.log`) e ficou na fila
  desde as 20:44:36 atrás de outras fatias; o log fechou com 0
  bytes e nenhum teste rodou nesta fatia. O transplante não toca
  nenhum Rust (`src-tauri/` fora do diff) — a suíte do merge cobre.

## Limites herdados (as DECISÕES nº 1–4 seguem verbatim na prep)

- **DECISÃO nº 1 — exportChat no porte sem par.** Dono:
  orquestrador no merge da correção `9f24987` + recaptura com
  `provar-tauri-b11pend.mjs export {claro,escuro}`. O par fiel
  (diálogo + toast, dois temas) está pronto e foi transplantado
  sem recaptura.
- **DECISÃO nº 2 — R6 mini no porte é gap, não paridade.** A
  janela não encolhe (`STUB desk.miniMode`). Dono: fatia R6
  (correção `47e31a9` na fila); após o merge, recapturar
  `mini {claro,escuro}` esperando 720×960.
- **DECISÃO nº 3 — R9 quadro no porte sem par.** `quadropend`
  pronta mas fora da allowlist (ver estado factual acima). Dono:
  fatia R9 (correção `0db2392` na fila); após o merge, recapturar
  `quadro {claro,escuro}`.
- **DECISÃO nº 4 — allowlist de sondas.** Na prep, `exportpend` e
  `quadropend` devolviam `""`. Nesta base, `exportpend` já passa
  e `quadropend` ainda não (registro em "Sombreamento"). Estender
  é mudança de produto das fatias de correção, no merge.
- **B8 blob: condição cumprida, caixa intacta.** O par
  mesmo-tamanho (2382×1526, dois temas, xadrez magenta nos dois
  lados, DOM `figura-ok: true`) foi transplantado byte a byte; a
  proposta de `[x]` segue para decisão do orquestrador no merge —
  esta fatia não flipa caixa.
- Sombreamento do `exportpend` (acima) e incidente de isolamento
  (acima): ambos pendentes de decisão/divulgação no merge, por
  instrução expressa — nada foi resolvido aqui.
- Fotos de mesa estática do porte com locale `en` (estado
  semeado sem `uiLanguage`), como na prep; diálogo fiel escuro
  aparece claro (aparência do sistema). Resíduo do incidente
  (`desk.json`/`study-stats.json` reais reescritos) sem
  restauração possível, como registrado na prep.
