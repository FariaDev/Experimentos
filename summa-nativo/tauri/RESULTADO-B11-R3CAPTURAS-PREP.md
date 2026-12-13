# RESULTADO B.11 — rebase-prep da fatia R3 capturas (backup/share) sobre e74e13e

Adendo de preparo (branch `t3/b11-r3capturas-rebase-prep`, sem merge,
sem push): a fatia de capturas R3 foi transplantada da sua base
(`932f5a9`) para cima da mainline atual. O resultado da fatia em si
segue em `RESULTADO-B11-R3-CAPTURAS.md`; este adendo registra só o
transplante, as provas npm na árvore nova e os limites.

## Mapa velho → novo

| Origem | Transplantado | Papel |
|---|---|---|
| base `e74e13e` (`summa-nativo/fase-1`, merge S1 followup R12) | — | base nova, intocada exceto pela fatia |
| `0ed73bd` par visual R3 backup/share | `1670fab` (cherry-pick) | sonda `backuppar`, roteiros do par, fix do verificar, nota no PARIDADE |
| (ajuste de união, fora do cherry-pick) | `885aa86` | regex do teste `attachpar` aceita `backuppar` ao fim |
| este adendo | tip da branch | registro do transplante |

Diff total vs `e74e13e`: 15 arquivos (14 da fatia + o teste do
`attachpar`), zero PNG, zero toque em `casca-real/src/` (diff zero
conferido), zero mudança de caixa no `PARIDADE.md` (só a nota datada
da fatia, +14 linhas).

## Conflitos e resolução (só união)

- `casca-real/shim-boot.mjs` — os dois lados inseriram uma sonda no
  mesmo ponto (mainline: `sondarProvaAttachPar`; fatia:
  `sondarProvaBackupPar`) e um despacho no mesmo `if`. Ficaram as
  **duas funções, em sequência**, e os **dois despachos**
  (`attachpar|attachparimg` e `backuppar`); nenhuma linha da
  mainline foi apagada (diff do arquivo vs base: só adições).
- `casca.html` — `git checkout --ours` + regeneração
  (`node scripts/gerar-shim-casca.mjs`, duas passagens; a 2ª
  idempotente: "shim inalterado"). Hash CSP do bloco:
  `CBWZqzn/...` → `UILo1uNJ...`. O artefato carrega as duas sondas.
- `src-tauri/src/janela.rs` e `src-tauri/src/lib.rs` — allowlist e
  lista do teste cargo viraram união:
  `... | "attachpar" | "attachparimg" | "backuppar"`.
- Testes em conflito (`casca-b11-exportwhere`, `casca-b11-fatia15`,
  `casca-b11-openimage`) — regexes da allowlist re-escritas como
  união, com `( \| "backuppar")?` ao fim.
- `casca-b11-attachpar.test.mjs` (sem conflito, commit `885aa86`) —
  a regex ancorava o fim em `"attachparimg")`; mesma união ao fim.
  Sem isto, `npm test` falhava 1/590 neste arquivo (primeira
  corrida, `/tmp/r3prep-npm-test.log`); corrigido e reprovado.
- `PARIDADE.md` e `backup-shim.mjs` mesclaram limpos; conferidos à
  mão (abaixo).
- **Gerador intocado**: `scripts/gerar-shim-casca.mjs` não mudou;
  `MODULOS_EMBUTIDOS` segue a união da mainline (`backup-textos`,
  `backup-regras`, `backup-metodos-shim`, `backup-shim`,
  `link-confirm-shim`, `config-shim`, `quadro-abrir-shim`,
  `pdf-grants-shim`, `mini-shim`, `midia-shim` e os demais da base),
  só módulos que existem como arquivo nesta árvore. `phone-shim`,
  `menu-alt-shim` e `atualizador-componentes-shim` **não existem
  como arquivo** aqui — nada foi inventado.

## PNGs: confirmados ausentes

`git show --stat 0ed73bd` lista 14 arquivos, **zero PNG** (os 20
PNGs 2382×1526 da fatia só existiram na worktree do agente). O diff
transplantado vs `e74e13e` também tem **zero PNG**. Esta entrega
não recapturou foto alguma.

## Fix okay→ok presente no diff transplantado

`casca-real/backup-shim.mjs:258-261`: o `verificar` devolve
`{...relatorio, ok: relatorio?.okay === true, snapshotId}` — o
painel fiel lê `result.ok` e o Rust devolve `okay`; sem o
mapeamento, versão íntegra caía em "Versão com problema:" vazia.
Regressão em `tests/casca-b11-r3-backup.test.mjs`
(`assert verificado.ok === true`), herdada da fatia.

## Divergência conhecida (não corrigida aqui)

Prévia de restauração do porte **não lista os "Materiais da
versão" nem a caixa "Usar as cópias restauradas"** que a fiel
mostra. Dono: **R3**, decisão do Duet; registrada no RESULTADO da
fatia e na nota do PARIDADE **sem virar caixa** (a virada é do
orquestrador no merge). O transplante não toca nisso.

## Provas npm na árvore transplantada (saída em /tmp, nada via pipe)

- `npm ci` — exit 0.
- `npm test` — **590/590, exit 0** (1ª corrida 589/590 pelo teste
  do `attachpar` acima; reprovado após `885aa86`).
- `npm run verify:fidelidade` — **ok, 673 arquivos** conferem com
  `desk/src` v1.5.3, exit 0.
- `npm run check` — **sintaxe ok em 251 arquivos**, exit 0.
- `npm run test:parity` — exit 0 (CORES e FIND PASSED).

NÃO rodados, por desenho desta fatia: `cargo`/bundle,
`test:janela`, `test:atualizador` (suíte do orquestrador no merge).
Nenhum app foi lançado.

## Limites honestos

- Sem Rust compilado: a allowlist `backuppar` em `janela.rs`/
  `lib.rs` foi conferida por leitura e pelas regexes dos testes
  npm, não por `cargo test` (fora do escopo npm-only).
- Sem recaptura: os pares visuais seguem provados só pelo RESULTADO
  da fatia original; este transplante não re-fotografou nada.
- Disco: após o `npm ci`, `df -k /` = 26.117.944 KiB livres,
  **abaixo do piso de 26.214.400 KiB**. Nenhum `tmutil`/snapshot
  foi tocado; `node_modules`/`dist` desta worktree foram apagados
  na limpeza e o espaço volta ao orquestrador.
