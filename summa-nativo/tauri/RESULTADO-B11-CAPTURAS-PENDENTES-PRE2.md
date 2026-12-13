# B.11 — capturas pendentes: pré-merge 2 sobre `4a361b2`

Data: 2026-12-13. Subagente da orquestradora da fase 1 (Tauri).
Worktree `/Volumes/Hd 1tb/summa-slices/capturas-pendentes-pre2`,
branch `t3/b11-capturas-pendentes-pre2`, sem push.
Base: `4a361b2` ("MARCO Docs (merge cb26de7, suíte verde)", tip da
fase 1). Fonte: tip do repreparo 2 da fatia,
`00243c19bc02156f2c91d69255d4e4f9121653b2` (branch
`t3/b11-capturas-pendentes-reprep2`, sobre `d6a2642`: `392c4fc` +
resultado do transplante).

Escopo desta fatia: só o merge em união. O app não foi lançado aqui
e nada foi recapturado — PNGs, logs e scripts vêm byte a byte do
repreparo 2 pelo merge. Nenhuma caixa do PARIDADE foi mudada e
nenhum comportamento foi alterado: os dois registros obrigatórios
(sombreamento do `exportpend` e incidente de isolamento da prep)
seguem abaixo apenas registrados, para decisão/divulgação no merge.

Merge commit: `de54a874a781108d95e0eee0197cdcc371f53ee4`
(pais `4a361b2` + `00243c1`). Este resultado entra como o commit
seguinte, sobre `de54a87`. Diff do merge contra `4a361b2`:
40 arquivos, 1290 inserções, 1 deleção (a linha de CSP do
`casca.html` substituída pela regeneração). `ESTADO.md` ficou fora
do merge, intocado.

## Mapa

| Origem | Merge | Conteúdo |
|---|---|---|
| `392c4fc` (reprep2 sobre `d6a2642`) | via `00243c1` | capturas pendentes B.11 — par fiel export/mini/quadro, gap mini do porte, blob recapturado pelo script (39 arquivos da fatia) |
| `00243c1` (resultado do repreparo 2) | via `00243c1` | `RESULTADO-B11-CAPTURAS-PENDENTES-REPREP2.md` + notas datadas |

Dos 40 arquivos do merge, 37 ficaram byte a byte iguais aos do tip
`00243c1` (conferido blob a blob: os 31 arquivos de
`capturas-prova-b11pend/` — 18 PNGs e 13 logs —, os scripts
`capturar-153-b11pend.mjs` e `provar-tauri-b11pend.mjs`, os dois
`RESULTADO-B11-CAPTURAS-PENDENTES*.md` e os dois PNGs do blob em
`capturas/`). Os 3 que diferem são exatamente os arquivos de UNIÃO
com a base nova, tratados em "Conflitos":

- `summa-nativo/tauri/casca.html` (gerado: restaurado o da base e
  regenerado sobre o shim mesclado),
- `summa-nativo/tauri/casca-real/shim-boot.mjs` (+67 da fatia sobre
  `4a361b2`, sem deleção),
- `summa-nativo/fase-1/PARIDADE.md` (+14 da fatia sobre `4a361b2`,
  sem deleção e sem tocar caixa).

## Conflitos e resolução (união conferida nos dois sentidos)

Um único conflito, no arquivo gerado:

- `summa-nativo/tauri/casca.html` — CONFLICT (content) no bloco do
  shim embutido (hash SHA-256 no CSP). Resolvido como manda a regra
  de gerado: `git checkout --ours` (o `casca.html` de `4a361b2`) +
  `node scripts/gerar-shim-casca.mjs`, nunca editado à mão.
  Primeira geração: CSP `NVUtDmBT…` → `/IvLIOkVe…` (3 ocorrências).
  Segunda geração idempotente: "shim inalterado". União conferida
  depois: (a) cada marcador aparece no `casca.html` com a mesma
  contagem do `shim-boot.mjs` mesclado (`sondaExportPend` 12=12,
  `sondaQuadroPend` 6=6, `quadropend` 2=2, `exportpend` 2=2 — da
  fatia; `sondaFimPar` 7=7, `sondaHistPar` 4=4,
  `guardaSinteticaSonda` 4=4, `sondarProvaBackupPar` 2=2 — da base);
  (b) diff contra o `casca.html` de `4a361b2`: +68/−1, só a linha de
  CSP substituída e as +67 linhas embutidas da fatia, sem nenhuma
  linha fora do `shim-boot.mjs`/CSP e sem marcadores de conflito.

Sem conflito de texto, por automerge aditivo conferido nos dois
lados (linhas adicionadas byte a byte idênticas às do intervalo
`d6a2642..00243c1`, e nenhum marcador de qualquer lado perdido):

- `casca-real/shim-boot.mjs`: automerge aplicou os +67 da fatia
  (blocos inline `exportpend`/`quadropend` dentro de
  `sondarProvaLateral`, antes do `#sidechat-toggle`; no mesclado:
  `sondarProvaLateral` linha 4293, inline `exportpend` linha 5054,
  inline `quadropend` linha 5079, alternador linha 5121) sem apagar
  nada da base: a standalone `sondarProvaExportPend` (linha 5204),
  `guardaSinteticaSonda`, `sondarProvaFimPar`, `sondarProvaHistPar`,
  `sondarProvaNotaPar`, `sondarProvaOpenImagePar`,
  `sondarProvaAttachPar` e `sondarProvaBackupPar` seguem presentes,
  e o despachante conserva `exportpend → sondarProvaExportPend`
  (linha 5527) seguido de `fimpar`/`histpar`/`notaguard`/`notapar`/
  `openimagepar`/`attachpar`/`backuppar` da base. Diff contra
  `4a361b2`: +67/−0, um único bloco inserido.
- `fase-1/PARIDADE.md`: automerge limpo no mesmo ponto do item
  B8#9 (depois da nota MID-02, antes do item B8#10): as notas
  datadas da fatia (capturas pendentes + adendo do repreparo 2)
  entraram verbatim, +14/−0 contra `4a361b2`. **Nenhuma caixa
  `[x]/[~]/[ ]` foi tocada**: as linhas de item
  (`^\s*- \[(x|~| )\ ]`) somam 54 antes e 54 depois; as ocorrências
  a mais de `[x]` (+1) e `[~]` (+2) são menções em prosa dentro das
  notas adicionadas. O item B8#9 segue `[~]` até decisão do
  orquestrador no merge.

## Sombreamento do `exportpend` (destaque — segue para o merge)

A fatia inseriu um bloco inline `if (modo === 'exportpend') {...}`
dentro de `sondarProvaLateral` (no mesclado, linha 5054). Mas o
despachante da mainline intercepta o modo antes:
`if (modo === 'exportpend') await sondarProvaExportPend();`
(linha 5527) chama a sonda standalone (linha 5204) e nunca chega a
`sondarProvaLateral` com esse modo. O bloco inline da fatia fica
INALCANÇÁVEL por esse despacho — sombreamento herdado da prep e do
repreparo 2, preservado de propósito neste pré-merge.

**Não resolvido aqui, sem mudar comportamento.** Proposta herdada
para decisão no merge: descartar o bloco inline e manter a sonda
standalone `sondarProvaExportPend` (com guarda sintética e espera
de toast de 90s). A alternativa é a inline da fatia (sem guarda,
com exceção) ou a fusão das duas — decisão da orquestradora no
merge; este pré-merge mantém as duas, como veio.

Estado factual da allowlist nesta base (sem tocar na DECISÃO
nº 4): `lado_prova_de` (`src-tauri/src/janela.rs`, intocado por
este merge) já aceita `"exportpend"`, mas ainda NÃO aceita
`"quadropend"` nem `"minipend"` — a sonda `quadropend` da fatia
continua bloqueada na costura Rust até a extensão prevista nas
fatias de correção, no merge.

## Incidente de isolamento da prep (destaque — segue para o MARCO)

Herdado do resultado da prep, transcrito fielmente (não é evento
desta fatia; aqui nenhum app foi lançado):

> Na primeira tentativa do diálogo do fiel, sem `--user-data-dir`,
> o Electron leu o `userData` real: as fotos mostravam a matéria
> real do usuário e um Return salvou
> `Mesa — Alemão — 2026-12-12 05.55.md` (59 bytes, só cabeçalho, sem
> conteúdo de conversa) no vault real
> `/Users/would/Documents/Obsidian Vault/Summa/`.
> Remediação imediata: arquivo exportado apagado, as duas fotos
> vazadas apagadas, e toda captura seguinte passou a exigir
> `--user-data-dir` temporário + guarda dura (aborta antes de
> fotografar se a matéria sintética "Estudo (B.1)" não estiver
> visível). Resíduo sem restauração possível: no boot, o app fiel
> reescreveu o próprio `desk.json`/`study-stats.json` do runtime
> real (estado interno dele mesmo, nenhuma edição manual).
> Nenhuma foto aceita nesta fatia mostra dado real; as únicas
> ocorrências de tema real foram as duas fotos apagadas na hora.

**Não resolvido aqui.** Neste pré-merge nada foi restaurado: os
`desk.json`/`study-stats.json` reais reescritos seguem sem
restauração, por decisão do Duet registrada na prep. A divulgação
no MARCO do merge é da orquestradora. Nesta fatia a guarda foi
respeitada por construção: nenhuma captura nova foi feita e nenhum
dos dois binários foi aberto.

## Provas corridas (nesta worktree, sobre o merge `de54a87`)

Todas em `summa-nativo/tauri`, com
`npm_config_cache=/Volumes/Hd 1tb/summa-slices/capturas-pendentes-pre2/.npm-cache`
em todo comando npm:

- `npm ci` → exit 0 ("added 45 packages, and audited 46 packages",
  "found 0 vulnerabilities"; script de install do `fsevents`
  bloqueado pela allowlist do npm, sem efeito nos testes).
- `npm test` → **658 pass, 0 fail** (tests 658, suites 8,
  ~15,5s). Sem quebra de costura pelas sondas novas no shim: os
  testes de âncoras do despachante/allowlist da base passam com os
  dois lados presentes.
- `npm run verify:fidelidade` → exit 0,
  `ok — 673 arquivos conferem com desk/src v1.5.3` (mesmo número do
  repreparo 2; nenhum byte divergiu).
- `npm run check` → exit 0, `sintaxe ok em 271 arquivos`.
  `node --check` explícito nos três arquivos novos/tocados
  (`capturar-153-b11pend.mjs`, `provar-tauri-b11pend.mjs`,
  `shim-boot.mjs` mesclado): OK.
- `npm run test:parity` → exit 0: cores PASSED (60000 comparações
  em 20000 casos), find PASSED (20000 comparações em 20000 casos),
  worklog ok — "3 verificadores de paridade ok".
- `npm run test:proof` → exit 0, `ALL PROOFS CHECK` (77 módulos
  vendored, 75 artefatos conferidos).
- `casca.html` regenerado e idempotente na segunda geração
  ("shim inalterado"; detalhes em "Conflitos").
- Cargo: **pendente para a suíte do merge** (proibido nesta fatia:
  `target-tauri` compartilhado e `comum/pesado.sh`). Este merge não
  toca nenhum Rust (`src-tauri/` fora do diff) — a suíte do merge
  cobre. `test:janela` e `test:atualizador` idem: proibidos aqui,
  pendentes declarados para a suíte do merge.

## Limites herdados (as DECISÕES nº 1–4 seguem no resultado da prep)

- **DECISÃO nº 1 — exportChat no porte sem par.** Dono:
  orquestrador no merge da correção do exportChat + recaptura com
  `provar-tauri-b11pend.mjs export {claro,escuro}`. O par fiel
  (diálogo + toast, dois temas) veio byte a byte, sem recaptura.
- **DECISÃO nº 2 — R6 mini no porte é gap, não paridade.** A janela
  não encolhe (`STUB desk.miniMode`). Dono: fatia R6; após o merge,
  recapturar `mini {claro,escuro}` esperando 720×960.
- **DECISÃO nº 3 — R9 quadro no porte sem par.** `quadropend`
  pronta mas fora da allowlist (ver estado factual acima). Dono:
  fatia R9; após o merge, recapturar `quadro {claro,escuro}`.
- **DECISÃO nº 4 — allowlist de sondas.** Nesta base, `exportpend`
  já passa e `quadropend`/`minipend` ainda não (registro em
  "Sombreamento"). Estender é mudança de produto das fatias de
  correção, no merge.
- **B8 blob: condição cumprida, caixa intacta.** O par
  mesmo-tamanho (2382×1526, dois temas, xadrez magenta nos dois
  lados, DOM `figura-ok: true`) veio byte a byte; a proposta de
  `[x]` segue para decisão do orquestrador no merge — este
  pré-merge não flipa caixa.
- Sombreamento do `exportpend` (acima) e incidente de isolamento
  (acima): ambos pendentes de decisão/divulgação no merge, por
  instrução expressa — nada foi resolvido nem restaurado aqui.
- Fotos de mesa estática do porte com locale `en` (estado semeado
  sem `uiLanguage`), como na prep; diálogo fiel escuro aparece
  claro (aparência do sistema).
