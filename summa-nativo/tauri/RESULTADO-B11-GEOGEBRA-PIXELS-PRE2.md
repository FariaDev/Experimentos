# B.11 GeoGebra pixels pré-merge 2 — reprep2 sobre 4bff948

Pré-mescla 2 da fatia GeoGebra pixels reprep2 (evidência pixel a
pixel do export) sobre o tip atual da fase 1, pronta para a suíte
de merge da orquestradora. Branch `t3/b11-geogebra-pixels-pre2`,
worktree `/Volumes/Hd 1tb/summa-slices/geogebra-pixels-pre2`. Este
arquivo registra só o pré-merge 2; a evidência em si está em
`RESULTADO-B11-GEOGEBRA-PIXELS.md` e o repreparo em
`RESULTADO-B11-GEOGEBRA-PIXELS-REPREP2.md` (transplantados junto
pelo merge). Sem push, sem cargo e sem lançar o app — só npm nesta
worktree. `fase-1/ESTADO.md` intocado.

## Mapa (base → merge)

| Papel | Commit |
|---|---|
| Base comum | `d6a26426969a52992aa72c87ea78d0f5ade79d93` (merge de capturas-followup na mainline) |
| Lado base | `4bff948f570cb4f76fa28e9ce486a1936c591881` — tip da fase 1 (merge `2379e8b`, Docs fechado) |
| Lado mesclado | `2ec5eddf6d80ca1976c149196722b5b4591c8e83` — pixels reprep2 sobre `d6a2642` (2 commits: endurecimento de captura `059de4460e72a145431f72f548a3b7406079543e`, evidência pixel a pixel `2ec5edd`) |
| Merge | `git merge --no-ff 2ec5edd` sobre `4bff948`, sem push, sem fast-forward — merge commit `8b326c17501e1f3ab25d99b8e04adb45e8fe6395` (pais `4bff948` + `2ec5edd`) |

O pré-merge anterior (`6222491`/merge `1ddf355` sobre `124b351`)
excluiu o commit `4d73e12` (correção do turbofish do Windows no
`vista.rs`, CI 49048666510). Neste pré-merge 2 ele **não é trazido
pelo lado da fatia**: conferido `git merge-base --is-ancestor
4d73e12 2ec5edd` → não é ancestral do lado mesclado, e o merge não
o introduz (diff contra `4bff948` em `src-tauri/src/vista.rs` e em
`fase-1/ESTADO.md` vazio; nenhum dos dois arquivos entra no merge).
A base `4bff948` já contém `4d73e12` por ancestralidade própria da
fase 1 — fato prévio da base, não contribuição desta fatia.

## Conflitos e resolução em união

Um conflito textual (`UU`), resolvido em união conferida nos dois
sentidos:

1. **`PARIDADE.md` (conflito, união):** os dois lados inseriram
   texto no mesmo ponto — logo após a linha do achado D1/D26
   (`quadroOpenFromCourse` na nota do modo livre), sob o item PB
   offline e antes de `## Conferir`. A base trazia o parágrafo do
   GGB-03 fechado; a fatia trazia a "Nota pixels 2026-12-12".
   Resolução: parágrafo GGB-03 da base primeiro, Nota pixels da
   fatia logo depois, **ambos verbatim** (conferidos por extração
   dos dois commits e busca no arquivo mesclado: os dois trechos
   `4bff948` e `2ec5edd` presentes sem alteração). Contra
   `4bff948` o diff é só `+22` linhas (a Nota pixels); **nenhuma
   caixa tocada** — nenhum `[x]/[~]/[ ]` alterado
   (`git diff` contra a base sem linha de caixa).
2. **`casca.html` (gerado, nunca à mão):** o merge automático não
   conflitou (a fatia não toca `casca.html` nem `casca-real/`) e a
   árvore ficou com a versão da base. Mesmo assim o protocolo foi
   cumprido literalmente: `git checkout --ours -- casca.html` +
   `node scripts/gerar-shim-casca.mjs` a partir de
   `summa-nativo/tauri`, em duas passagens — as duas com
   `gerar-shim-casca: shim inalterado
   (sha256-2mpHemi8uSMM4qub2IRxjGbsKF+ABmw896NhwcncYvc=)`, zero diff
   contra `4bff948`. Nunca editado à mão.
3. **Scripts de captura/prova (limpos, sem conflito):**
   `scripts/capturar-153-fatia-janela.mjs`,
   `scripts/provar-tauri-fatia-janela.mjs` e
   `scripts/clicar-menu-ax.swift` (novo) entraram limpos — a base
   não tocou esses arquivos desde `d6a2642`. Conferência: diff
   contra `2ec5edd` nesses três arquivos vazio (lado pixels
   intacto); contra `4bff948` são só os deltas da reprep (tetos
   CDP/clique, fetch com timeout, `derrubar()` com filhos do
   `cli.js`, guarda pré-lançamento `conferirSementeSintetica(RUNTIME)`
   e menu por AXPress com 2 tentativas, `MENU_ITEM_GGB` y 74→60).
   Nenhuma linha de produto: só scripts de captura/prova.
4. **43 PNGs novos de `capturas-prova-janela/` (limpos):**
   nenhum pré-existente colidindo na base; conferência por
   `git hash-object` no arquivo mesclado contra o blob de
   `2ec5edd` em cada caminho: **43/43 byte-idênticos**.
5. **Demais arquivos da fatia**
   (`RESULTADO-B11-GEOGEBRA-PIXELS.md`,
   `RESULTADO-B11-GEOGEBRA-PIXELS-REPREP2.md`): novos na base,
   entrada limpa. Total do merge contra `4bff948`: 49 arquivos
   (43 PNGs + `PARIDADE.md` + 2 RESULTADOs + 3 scripts), 512
   insertions, 25 deletions.

`fase-1/ESTADO.md` não foi editado e não entra no merge.
`casca.html` sai byte-idêntico ao da base (item 2 acima).

## Saídas reais (npm, só nesta worktree)

Provas rodadas em `summa-nativo/tauri` desta worktree, todas com
`npm_config_cache=/Volumes/Hd 1tb/summa-slices/geogebra-pixels-pre2/.npm-cache`
(disco interno no piso), todas exit 0:

- `npm ci`: exit 0 — 45 pacotes adicionados/auditados, 0
  vulnerabilidades (`fsevents` com install scripts bloqueados pelo
  allowScripts, sem efeito nas provas).
- `npm test` completo: **658 testes / 8 suítes — 658 pass, 0 fail**
  (cancelled 0, skipped 0, todo 0), exit 0.
- `npm run verify:fidelidade`: ok — **673 arquivos** conferem com
  `desk/src` v1.5.3 (nenhum byte divergiu), exit 0.
- `npm run check`: ok — sintaxe em **271 arquivos**, exit 0.
- `npm run test:parity`: ok — **3 verificadores de paridade**,
  exit 0.
- `npm run test:proof`: **ALL PROOFS CHECK** — provas verdes
  (77 módulos vendored, 75 artefatos conferidos), exit 0.
- Gerador (2 passagens): `gerar-shim-casca: shim inalterado
  (sha256-2mpHemi8uSMM4qub2IRxjGbsKF+ABmw896NhwcncYvc=)`.

Nenhuma falha a discriminar: as provas pedidas verdes na árvore
mesclada, sem isolado nem flaky a registrar.

## Pendências declaradas

- **cargo pendente para a suíte do merge** — nenhum `cargo` rodado
  neste pré-merge por instrução expressa (`target-tauri`
  compartilhado e pesado); nenhum número de cargo é afirmado para
  esta árvore.
- **test:janela/test:atualizador pendentes para a suíte do merge**
  — não rodados neste pré-merge por instrução expressa; nenhum
  número deles é afirmado para esta árvore. O app não foi lançado
  em nenhuma prova desta fatia.

## Registro do veredito (sem mudar comportamento)

O veredito **"diferença de motor aceitável"** dos resíduos de
caixa segue para julgamento da orquestradora no merge. Este
pré-merge 2 apenas o registra, sem mudar comportamento e sem
mudar caixa alguma: o veredito vem provado na fatia transplantada
(`RESULTADO-B11-GEOGEBRA-PIXELS.md` §Veredito) — piso constante de
26.858 px fora do painel (1,621%, idêntico em todos os pares) +
29.956 px de painel com fileira alinhada (total assentado 56.814 =
3,430%), excesso até 3,975% explicado pela deriva de altura de
fileira do painel Álgebra entre sessões, presente também na fiel
(fiel×fiel 15.828 px = 0,956%, 100% no painel; porte×porte 0,000%
nas quatro sessões), zero pixel forte em fundo em todos os pares.
A Nota pixels no `PARIDADE.md` mantém a marca como decisão do
orquestrador ("sem virar caixa — a marca é do orquestrador");
nenhum enquadramento é reaberto aqui.

## Limites herdados (verbatim da reprep)

Da reprep2 (`RESULTADO-B11-GEOGEBRA-PIXELS-REPREP2.md`, §Limites):

- A evidência foi produzida sobre a base antiga `700e56b` com o
  bundle da época; o transplante não recapturou nada — os PNGs são
  os arquivos da rodada, conferidos por MD5.
- Os scripts transplantados foram validados por sintaxe e suíte,
  não exercitados ao vivo nesta fatia (sem lançamento de app).
- O gesto de menu do porte segue não-viável nesta máquina, nos
  termos do RESULTADO transplantado.
