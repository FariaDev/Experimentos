# RESULTADO — fatia pacote-estudo (2026-12-15)

Worktree `/Volumes/Hd 1tb/summa-slices/pacote-estudo`, branch `t3/pacote-estudo`,
base `37db6c3`. Fiel 1.5.3 só leitura em
`/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153`. Nenhum app lançado; nenhum
dado real tocado. Commit do código: `efca3bd` (este relatório vai no commit
seguinte, o HEAD da branch).

## Achado 1 — `pacote.rs`: review/pdf-notes na raiz x `estudo/` — REFUTADO

O que a fiel faz:

- Exportação: `STORE_FILES` tem nomes nus —
  `review: 'review.json'`, `bookmarks: 'bookmarks.json'`,
  `resume: 'resume.json'`, `annotations: 'pdf-notes.json'`
  (`src/study-data/package-source.cjs:24`). A montagem grava
  `add('store', file, …)` (`src/study-data/packages.cjs:80`), ou seja
  `archivePath: payload/store/review.json`, `rel: review.json`. A origem no
  runtime também é a raiz (`runtime/review.json`, fatiado por matéria).
- Importação: `storeDir = <destino>/mesa` (`package-import.cjs:100`) e grava
  `writeInside(storeDir, entry.rel, …)` (`package-import.cjs:153`) — logo
  `mesa/review.json` e `mesa/pdf-notes.json`. A contagem de notas relê
  `mesa/pdf-notes.json` (`package-import.cjs:162`).
- O teste da própria fiel asserta exatamente isso:
  `tests/study-packages.test.mjs:101` lê `storeDir/review.json` e `:109` lê
  `storeDir/pdf-notes.json`. Rodei esse teste na fiel (fixtures em pasta
  temporária): **30/30 passam**.

O porte já espelha a fiel, sem mudança:

- Exportação: `pacote.rs:1403-1424` adiciona `review.json`/`pdf-notes.json`
  como `store`; `adicionar` (`pacote.rs:1284`, `:1294`) monta
  `payload/store/<rel>`. Idêntico à fiel.
- Importação: `gravar_dentro(&mesa_dir, &rel, …)` (`pacote.rs:1693`) grava
  `mesa/review.json`; a contagem relê `mesa/pdf-notes.json`
  (`pacote.rs:1706`, `:1752`). Idêntico à fiel.
- A cópia vendorizada em `casca-real/src/study-data/` de `packages.cjs`,
  `package-source.cjs` e `package-import.cjs` é byte a byte igual à fiel
  (`cmp` limpo nos três).

Veredito: **nenhuma mudança em `pacote.rs`**. O relato do Devin #29 não se
confirmou contra a fiel 1.5.3.

Nuance menor, sem impacto de caminho: o export de notas do porte não emite o
campo `scope` que a fiel emite (`annotations.cjs:391-402`); a importação fiel
ignora `scope` (lê só `items`), então não há divergência observável. Registrada
como lacuna, não corrigida (fora do achado).

## Achado 2a — teto de prompts no `estudo-shim.mjs` — CONFIRMADO (valor), direção refutada

O que a fiel faz (`src/study-data/statistics.cjs`):

- `MAX_PROMPTS = 20000` (`:51`).
- Leitura (`readStore`, `:194`): o laço `break` **guarda os primeiros 20000**
  da ordem do array — a direção do porte estava certa.
- Gravação (`recordPrompt`, `:420`): `slice(-MAX_PROMPTS)` guarda os
  **últimos** 20000 (os mais novos, fim do array em ordem cronológica).
- `writeStore` (`:249`): se o arquivo passar de 4 MiB, poda para os últimos
  10000 antes de gravar.

O porte usava `MAX_PROMPTS_STATS = 5000` nos dois pontos (leitura com
`break`, gravação com `slice(-5000)`): direção fiel, teto errado. Um
`study-stats.json` migrado da fiel (cópia byte a byte na migração,
`migracao.rs:32`) com mais de 5000 prompts perdia os mais novos no resumo e,
na primeira regrava, no disco.

Correção: `MAX_PROMPTS_STATS = 20000` em `casca-real/estudo-shim.mjs:1235`
(os dois usos — leitura `:1344` e gravação `:1404` — seguem a constante).

## Achado 2b — contagens legadas de uso ignoradas — CONFIRMADO

O que a fiel faz: cada balde de `usage` guarda contadores-objeto
`{available, count}` (`normalizeCount` em `statistics.cjs:126`,
`normalizeBucketUsage:136`, `tokenInput:428`). O `tokenAdd` do núcleo soma os
`count` (`studystats.core.js:292`). Um `study-stats.json` escrito pela fiel
(ou migrado byte a byte) traz esse formato.

O porte lia o balde com `inteiroStats(raw.input)` — `Number(objeto)` vira
`NaN`, vira 0: **as contagens legadas zeravam no resumo**.

Correção: `contagemUso` (`estudo-shim.mjs:1257`) aceita as duas formas —
número puro (forma que o porte grava) e objeto `{available, count}` da fiel
(lê `count`; array volta 0, como o `tokenInput` fiel). `normalizarBucketUso`
(`:1262`) passa a usá-la nos três contadores.

O outro legado citado, `attempt: true`, já estava certo nos dois lados
(`cleanAttempt` fiel em `stats-attempts.cjs:31`; `tentativaLimpa` do porte em
`estudo-shim.mjs:1274` aceita `1` e `true`; o teste existente `t2` em
`casca-estudo.test.mjs` já cobria). Sem mudança nesse ponto.

## Arquivos alterados

- `casca-real/estudo-shim.mjs` — teto 20000 + `contagemUso`
  (14 linhas no diff).
- `casca.html` — só pelo gerador (`scripts/gerar-shim-casca.mjs`; CSP
  atualizado nas 3 ocorrências).
- `tests/casca-estudo.test.mjs` — 4 testes comportamentais novos.
- `pacote.rs` — **sem mudança** (achado 1 refutado).

## Testes vermelho → verde (saídas reais)

Vermelho (antes da correção, mesmos testes):

```
✖ estatísticas: arquivo com 6000 prompts conta todos (teto 20000 da fiel)
✖ estatísticas: prompt novo com 6000 gravados preserva os antigos e entra
    5000 !== 6001
✖ estatísticas: leitura acima de 20000 guarda os primeiros 20000 do arquivo
    5000 !== 20000
✖ estatísticas: contagens de uso no formato {available,count} da fiel somam
    actual {input: 0, output: 0, cache: 0} ≠ expected {input: 10, output: 4, cache: 0}
```

Verde (depois da correção):

```
$ node --test tests/casca-estudo.test.mjs
ℹ tests 41 / pass 41 / fail 0
```

Adjacentes: `casca-estatisticas-restantes.test.mjs` +
`relogio-estatisticas.test.mjs` passam. `casca-b11-r3-backup.test.mjs`:
9/9 testes comportamentais passam; a falha é de arquivo, depois do fim dos
testes — `ERR_MODULE_NOT_FOUND: Cannot find package '@tauri-apps/api'`
importado de `casca-real/shim-boot.mjs` (não toquei nesse arquivo) porque
esta worktree não tem `node_modules/@tauri-apps`. Ambiental, pré-existente
nesta worktree; o CI instala as dependências.

Gates:

```
$ npm run check
check: sintaxe ok em 329 arquivos.

$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
```

Rust não foi tocado, então `cargo test` e `tests/guardas-ci.test.mjs` não
rodaram (condicional do pedido; ficam para o CI).

## Lacunas observadas (fora dos achados, não corrigidas)

- Dedupes: porte guarda `seen` em 2000 e `seenStable` em 2000; a fiel usa
  4000 (`MAX_SEEN`) e 8000 (`MAX_SEEN_STABLE`). Depois de migrar, um id muito
  antigo pode ser contado de novo no porte.
- Rótulos `engines`/`models`: porte guarda até 20; a fiel, 8
  (`MAX_LABELS`).
- A poda de escrita da fiel (arquivo > 4 MiB → últimos 10000 prompts,
  `statistics.cjs:249`) não é espelhada; o porte apoia-se no teto externo
  de 8 MiB do Rust (`estudo.rs`). Com 20000 prompts curtos da fiel o arquivo
  fica bem abaixo disso.
- `resumirTentativas` (`estudo-shim.mjs:1286`) é código morto (nenhum
  chamador em `casca-real/`); não removido para manter o diff mínimo.
- `casca-b11-r3-backup.test.mjs` não fecha limpo nesta worktree por falta de
  `node_modules` (acima).

## Estado final

- Disco: `df -k /` = 44040608 KiB livres (≥ 28311896 exigidos); carga
  3.08 (`uptime`).
- Árvore limpa; commit local do código `efca3bd`, este relatório no commit
  seguinte; sem push, sem trailer.
