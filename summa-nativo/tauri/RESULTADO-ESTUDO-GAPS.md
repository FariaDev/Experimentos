# Resultado — fatia estudo-gaps (lacunas do pacote-estudo)

Branch `t3/estudo-gaps`, base `9d3cae0`. Fiel de referência (só leitura):
`/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153/src/study-data/statistics.cjs`
e `stats-attempts.cjs` (v1.5.3).

Progresso:
- 15/12 11:15 BRT: leitura da fiel inteira (793 linhas) e do porte
  (`casca-real/estudo-shim.mjs`, seção de estatísticas em 1224–1746).
- 15/12 11:17 BRT: 6 testes comportamentais novos escritos primeiro;
  vermelho real obtido (abaixo).
- 15/12 11:18 BRT: correções no shim + `casca.html` regenerado pelo
  gerador; verde nos testes da fatia e adjacentes, `check` e
  `verify:fidelidade` ok. Commit de código `e4baf0d`.

## O que a fiel faz (fontes/linhas)

Constantes (`statistics.cjs:48-55`): `MAX_STORE_BYTES = 4 MiB`,
`MAX_SEEN = 4000`, `MAX_SEEN_STABLE = 8000`, `MAX_PROMPTS = 20000`,
`MAX_LABELS = 8`.

1. **Caps de dedupe** — sempre cortando os mais antigos (`slice(-MAX)`):
   leitura `seen` (228) e `seenStable` filtrado por hex16 (230–233);
   acréscimo `addSeen` (265–269) e `addStableSeen` (281–287);
   reset preserva o dedupe anterior cortado nos tetos (773–774), junto com
   `createdAt`/`activeAt` (770–772).
2. **Rótulos** — leitura: `labelList` mapeia `textOf`, filtra vazios e faz
   `.slice(0, MAX_LABELS)` (131–134), usado por `normalizeBucketUsage`
   (144–145). Gravação de uso: `labelMerge` (294–301) acumula
   atual + anterior + novo sem repetir e só até 8, usado em `recordUsage`
   (473–474).
3. **Poda de escrita** — `writeStore` (241–258), uma vez só, sem laço:
   serializa `JSON.stringify(store, null, 1) + "\n"`; se passar de 4 MiB,
   poda `prompts` para os últimos `floor(MAX_PROMPTS/2) = 10000` (249);
   se o JSON compacto ainda passar de 4 MiB, poda `seenStable` para
   `floor(8000/2) = 4000` e `seen` para `floor(4000/2) = 2000` (250–253).
   Agregados por dia/matéria e o resto de `meta` ficam intactos; grava
   tmp + rename e devolve a loja podada.
4. **Tentativas** — `summarizeAttempts(prompts, keep, top = 3)`
   (`stats-attempts.cjs:46-65`): só `attempt === 1` que `keep` aceita;
   `total`, `byCourse` (Map) e exercícios com ≥2 tentativas ordenados por
   tentativas desc e exercício asc, cortados no topo. Uso vivo em
   `statistics.cjs:696` (`summary`), consumido em `totals.attempts` (697),
   `courses[].attempts` (718, 722) e `attempts: attempts.exercises` (750).

## Lacuna por lacuna (porte antes → depois)

### 1. Caps de dedupe — CORRIGIDA

Antes: leitura de `seen` cortava em 2000 (literal) e `seenStable` em 2000
(`MAX_SEEN_STABLE_STATS`); o reset descartava `seen`/`seenStable` junto.

Depois (`estudo-shim.mjs`): `MAX_SEEN_STATS = 4000` (1238) e
`MAX_SEEN_STABLE_STATS = 8000` (1239); leitura em 1376/1378 com
`slice(-MAX)` (últimos); acréscimo em `registrarPromptAceito` já cortava
em `MAX_SEEN_STABLE_STATS` (1423) — passa a valer 8000; reset (1730–1735)
lê a loja anterior e preserva `seen`/`seenStable` cortados nos tetos,
além de `createdAt` (ou agora, como a fiel) e
`activeAt = max(anterior, resetAt)`, espelhando `statistics.cjs:768-774`.
Unidade de `resetAt` mantida em segundos (convenção do porte; a fiel usa
`Date.now()` em ms na linha 771).

### 2. Rótulos `engines`/`models` — CORRIGIDA na leitura

Antes: `normalizarBucketUso` cortava em 20. Depois: `MAX_LABELS_STATS = 8`
(1240) aplicado em 1271–1272 (`.slice(0, MAX_LABELS_STATS)`), que é a
única via do porte que grava `engines`/`models` a partir de arquivo
migrado — o porte não tem `recordUsage` (busca em `casca-real/*.mjs`:
nenhum chamador), logo não existe `labelMerge` a espelhar; a semente de
prova grava 1 rótulo por balde. Se um caminho de registro de uso for
adicionado depois, ele precisa aplicar o teto de 8 na fusão como a fiel.

### 3. Poda de escrita > 4 MiB — CORRIGIDA

`gravarStoreStats` (1389–1404) agora espelha `writeStore`: mede o texto
pretty (`null, 1` + `\n`, mesma forma de `gravarStore`) em bytes UTF-8;
acima de `MAX_STORE_BYTES` (4 MiB, constante já existente em 312) poda
`prompts` para os últimos 10000 e só então, se o compacto ainda passar,
corta `seenStable`/`seen` nas metades 4000/2000. Uma vez só, como a fiel;
a gravação seguinte lê a loja já podada. Agregados e `meta` intocados.

### 4. `resumirTentativas` morto × `summarizeAttempts` — REFUTADA (equivalente vivo)

Veredito: **não é divergência funcional; o resumo de tentativas da fiel
já está vivo no porte, inline, em outro nome/forma. Nada removido nem
expandido.**

Prova:
- `resumirTentativas` (`estudo-shim.mjs:1290-1307`) tem 2 ocorrências no
  arquivo (definição + comentário em 1273) e zero chamadores:
  `grep "resumirTentativas(" casca-real/*.mjs tests/*.mjs` devolve só a
  definição. Ela conta a forma de revisão (`attempt` truthy qualquer,
  `correct`/`wrong`/`byErrorKind`, campos que `tentativaLimpa` preserva
  de prompts migrados em 1278–1288) — não é o resumo do Conferir.
- O equivalente vivo de `summarizeAttempts` está em
  `studyStatsSummary` (`estudo-shim.mjs:1488-1561`): coleta só
  `attempt === 1` dentro da janela/filtro, `totais.attempts` (1555),
  `porCursoTent` → `courses[].attempts` (1579, 1584) e exercícios ≥2 com
  sort tentativas desc + `exercise.localeCompare` cortados em 3
  (1557–1561) — os três consumidores da fiel (697, 718/722, 750).
- O bloco `review` do resumo não vem de prompts: vem da agenda
  (`lastResult`, ~1588–1601), então `correct/wrong/byErrorKind` de
  `resumirTentativas` não alimenta nenhuma saída viva.
- Teste pré-existente prova o comportamento vivo: `estatísticas:
  tentativas contam só attempt 1, agrupadas pelo exercício (≥2)`
  (`tests/casca-estudo.test.mjs`, prompt de revisão `attempt: '2x'`
  fora da contagem).

`resumirTentativas` fica como código morto registrado (o pedido manda
não remover nesta fatia).

## Testes (vermelho → verde, saídas reais)

Novos em `tests/casca-estudo.test.mjs` (6), todos sobre o `invoke` fake
em memória, sem dados reais:

1. leitura corta `seen` (4500→4000, primeiro `v500`) e `seenStable`
   (8500→8000, primeira marca 500);
2. prompt novo com 8000 `seenStable` mantém 8000 e a marca nova entra;
3. reset preserva dedupe nos tetos, `createdAt` e `resetAt > 0`;
4. `engines`/`models` com 12 rótulos cortam nos primeiros 8;
5. escrita >4 MiB (20000 prompts com `question` de 120 chars): poda para
   os últimos 10000 (`p10001`…`nova-pergunta`) e, cabendo o compacto,
   `seen`/`seenStable` intocados;
6. escrita ainda >4 MiB após prompts (`question` de 400 chars):
   `seen` 2000 (primeiro `v2000`) e `seenStable` 4000 (primeira marca 4001).

Vermelho (antes da correção), `node --test tests/casca-estudo.test.mjs`:

```text
✖ estatísticas: leitura corta seen em 4000 e seenStable em 8000 (últimos)
✖ estatísticas: prompt novo com 8000 seenStable mantém 8000 e entra no fim
✖ estatísticas: reset preserva seen/seenStable nos tetos da fiel
✖ estatísticas: engines/models do arquivo cortam em 8 na leitura
✖ estatísticas: escrita >4MiB poda prompts para os últimos 10000
✖ estatísticas: escrita ainda >4MiB após prompts corta seen/seenStable ao meio
ℹ tests 47
ℹ pass 41
ℹ fail 6
```

Verde (depois), fatia + adjacentes (`casca-estudo`,
`casca-estatisticas-restantes`, `relogio-estatisticas`, `guardas-ci`):

```text
ℹ tests 81
ℹ pass 81
ℹ fail 0
```

Gates: `node scripts/gerar-shim-casca.mjs` (CSP atualizada, 3
ocorrências), `npm run check` → `check: sintaxe ok em 331 arquivos.`;
`npm run verify:fidelidade` → `verify:fidelidade: ok — 673 arquivos
conferem com desk/src v1.5.3 (nenhum byte divergiu).`

## Arquivos alterados

- `summa-nativo/tauri/casca-real/estudo-shim.mjs` — constantes 4000/8000/8,
  corte de rótulos na leitura, poda em `gravarStoreStats`, reset fiel.
- `summa-nativo/tauri/casca.html` — só pelo gerador
  (`scripts/gerar-shim-casca.mjs`).
- `summa-nativo/tauri/tests/casca-estudo.test.mjs` — 6 testes novos.
- `summa-nativo/tauri/RESULTADO-ESTUDO-GAPS.md` — este arquivo.

Commit local do código: `e4baf0d` ("estudo-gaps: tetos seen
4000/seenStable 8000, rotulos 8 e poda de escrita >4MiB nas
estatisticas"), sem trailer, sem push. `ESTADO.md`, `PARIDADE.md` e
`casca-real/src` intocados; nenhum Rust alterado; nenhum app lançado.

## Lacunas restantes (achados fora das 4 declaradas, não tocados)

1. **Teto de leitura de 4 MiB**: a fiel descarta arquivo >4 MiB como loja
   vazia (`statistics.cjs:157`). O porte não tem teto de leitura de
   4 MiB em `lerStoreStats` — a guarda externa é a do Rust, 8 MiB
   (`src-tauri/src/estudo.rs:50`, leitura em 120–122, escrita em
   138–140). Com a poda de escrita acima, um arquivo migrado >4 MiB é
   lido (mais tolerante que a fiel) e regravado já podado.
2. **Poda única × teto Rust de 8 MiB**: como a fiel, a poda roda uma vez
   e pode deixar o arquivo >4 MiB; se passar de 8 MiB, o comando Rust
   recusa a escrita onde a fiel (fs do Node) gravaria — e a própria
   leitura fiel descartaria esse arquivo depois. Sem laço de repoda,
   igual à fiel.
3. **`seen` nunca é acrescentado no porte**: não há `addSeen` nem
   `seen.push` em `casca-real/estudo-shim.mjs` (o batimento do porte não
   carrega id de dedupe, ao contrário de `recordActivity` fiel). O teto
   de 4000 vale na leitura, no reset e na poda; o caminho de acréscimo
   continua ausente (fora das lacunas declaradas).
4. **`attempt: true` no prompt vivo**: `registrarPromptAceito` aceita só
   `attempt === 1` (1418), onde `cleanAttempt` fiel aceita também
   `true` (`stats-attempts.cjs:32`). Hoje é inalcançável: o único
   chamador vivo envia `attempt: 1` (`casca-real/apoio-shim.mjs:703`),
   como o `attemptOf` fiel (`stats-attempts.cjs:22`), e arquivos
   migrados com `true` são normalizados por `tentativaLimpa`. Registrado,
   não corrigido por escopo.
5. **`resumirTentativas` morto** permanece (ver item 4 acima): remoção
   é limpeza futura, proibida pelo pedido nesta fatia.
6. **`labelMerge` na gravação de uso** não existe no porte porque não
   há registro de uso em tempo real (ver item 2); o teto de 8 está
   aplicado na leitura/normalização, única via viva de escrita de
   `engines`/`models` além da semente (1 rótulo).

Disco ao fim: `df -k /` = 58.233.472 KiB livres (≥ 28.311.896 KiB
exigidos, conferido a cada etapa; carga 1 min < 8, nenhum build/cargo
rodado nesta fatia). Árvore limpa após o commit deste resultado.
