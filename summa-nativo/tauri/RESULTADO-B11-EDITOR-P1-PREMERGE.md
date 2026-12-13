# B.11 — Editor P1 (reprep2): pré-merge sobre `dccd53c`

Data: 2026-12-12. Subagente da orquestradora da fase 1 (Tauri).
Worktree `editorp1-pre`, branch `t3/b11-editorp1-premerge`, sem
push. Base: `dccd53c` (merge GGB-03 já aplicado nesta árvore).
Fonte: reprep2 do Editor P1, tip `259c760` (sobre `d6a2642`).
Leitura prévia: `RESULTADO-B11-EDITOR-P1-REPREP2.md` (e, por ele,
`RESULTADO-B11-EDITOR-P1.md` e
`RESULTADO-B11-EDITOR-P1-RECHECK-R2.md`, transplantados neste
merge); decisões e limites herdados verbatim abaixo. O app não
foi lançado nesta fatia.

## Mapa

`git merge --no-ff 259c760` sobre `dccd53c` (merge-base
`d6a2642`): os 5 commits da reprep2 entram pela união — código P1
(`6fb2c35`), resultado+nota (`43c024c`), recheck R2 (`9495196`),
resultado+nota (`94813b4`) e resultado da reprep2 (`259c760`).
Commit de merge: `10a51c1`. Diff contra a base: 13 arquivos,
1790 inserções, 70 deleções (com este documento, 14 arquivos).

| Arquivo | Lado |
|---|---|
| `casca-real/shim-boot.mjs`, `casca-real/estudo-shim.mjs` | fontes P1 (auto-merge) |
| `src-tauri/src/estudo.rs`, `src-tauri/src/lib.rs` | comandos P1 (auto-merge) |
| `casca.html` | gerado — regenerado (ver Conflitos) |
| `tests/casca-b11-editor-p1.test.mjs`, `tests/casca-b11-editor-p1-recheck.test.mjs` | testes novos |
| `tests/casca-estudo.test.mjs`, `tests/casca-b11-selecao-tinta.test.mjs` | regressões renomadas/ajustadas |
| `RESULTADO-B11-EDITOR-P1*.md` (3) | resultados transplantados |
| `fase-1/PARIDADE.md` | só as duas notas datadas da reprep2 (+28 linhas, auto-merge); **nenhuma caixa `[x]/[~]/[ ]` tocada** (grep sobre o diff vazio) |
| `fase-1/ESTADO.md` | **não editado** (diff vazio contra a base) |

## Conflitos e resolução (uniões, dois lados preservados)

Um único conflito, no artefato gerado:

1. **`casca.html` (gerado, nunca editado à mão)** — `CONFLICT
   (content)` no merge. Resolução: restaurada a versão do lado
   corrente (`--ours`, base `dccd53c`) e regenerada com
   `node scripts/gerar-shim-casca.mjs` a partir das fontes
   mescladas. Conferência da união por marcadores contados nos
   três lados (base/prep/regenerada): `readNotebookPage` 5/5/5,
   `casca_abrir_caminho` 1/1/1, `casca_estudo_quarentenar` 0/1/1,
   `casca_curso_pdfs_listar` 0/2/2, `sementeDeProva` 0/5/5,
   `pdfConfiguradoCanonico` 0/3/3, `quarentenarLojaCorrompida`
   0/3/3. Hash do CSP mudou na geração
   (`sha256-yLwqTU3b…` → `sha256-Qh19nwpo…`, 3 ocorrências);
   segunda geração idempotente ("shim inalterado").

O resto auto-mesclou e foi conferido como união pelos mesmos
marcadores: em `shim-boot.mjs` os contadores da prep entram
inteiros (`casca_curso_pdfs_listar` 0→2, `sementeDeProva` 0→1,
`pdfConfiguradoCanonico` 0→3) e os da base ficam intactos
(`ggb` 33, `quadro` 44 — lado GGB-03); o contrato da tinta da
reprep (conflito 1 dela) já vinha resolvido na fonte da prep e
auto-mesclou sem tocar o fiel da base: `ambitusInkStatus`
devolve `{enabled:false, reason:null}` (fiel,
`shim-boot.mjs:3216`) e o `ambitusInkSet` recusa o ligar com
`no-model` traduzível (`:3220`), com `readNotebookPage` intacto
logo abaixo. Em `lib.rs` (+2 linhas vs base) os comandos novos
(`casca_estudo_quarentenar`, `casca_curso_pdfs_listar`) registram
uma vez cada, no trecho distante do registro da base.

## Números reais (npm, nesta worktree, após o merge)

Trabalho só com npm em `summa-nativo/tauri`; cargo não rodado
(abaixo). Todos os comandos uma vez, saída real:

- `npm ci`: concluiu (45 pacotes, 0 vulnerabilidades; aviso de
  install-script do `fsevents` fora da allowlist, sem efeito —
  o mesmo da reprep2).
- `npm test`: **605 testes, 605 pass, 0 fail, 0 skipped**
  (40,5 s). Cortes: a reprep2 registrou 602 na base `d6a2642`;
  os +3 são da base nova `dccd53c` (GGB-03/GGB-04), não desta
  fatia.
- Desfecho de `casca-b11-r1-resume`: **passou na suíte cheia
  nesta corrida** (0 fail no total) — o flaky não disparou.
  Isolado, o mesmo arquivo passa 4/4 (conferido à parte,
  1,6 s); a fatia não toca o arquivo (diff vazio contra
  `dccd53c`). Fica a discriminação da reprep2 para próximas
  ocorrências: flaky pré-existente da base, isolado 4/4, diff
  vazio vs base; a base já o registra em `fase-1/ESTADO.md:1952-1960`
  (CI run 48997691073, rerun verde sem mudança de código, dono:
  verificação final).
- `npm run verify:fidelidade`: **ok — 673 arquivos conferem com
  `desk/src` v1.5.3** (nenhum byte divergiu).
- `npm run check`: **sintaxe ok em 253 arquivos**.
- `npm run test:parity`: **3 verificadores de paridade ok**.
- `npm run test:proof`: **ALL PROOFS CHECK** — provas verdes
  (77 módulos vendored, 75 artefatos conferidos).

## Pendências

- **cargo pendente para a suíte do merge** — nenhum `cargo`
  rodado aqui; os testes Rust da fatia (`estudo.rs`: quarentena
  de qualquer item com rename e varredura
  `casca_curso_pdfs_listar`) são os da reprep/prep, transplantados
  sem alteração de fonte, e a prova deles é a suíte do merge.
- **test:janela/test:atualizador pendentes para a suíte do merge**.

## Limites herdados (verbatim da reprep2)

- DECISÃOs P1 nº 1–6 e R2 D1–D9 seguem com os mesmos donos — em
  especial: exatidão do portão (D1, dono P2), rótulos de página sem
  portão (D2, dono P2 achado 9), `ler_pdf` Rust cru (D3, residual
  sem fatia P1), comparação sem `cwd` (D5, dono P2), raiz varrida e
  `preferred` sem `prefer` (D6/D7, dono fatia curso real), forma e
  teto da biblioteca (D8), teto/link/modo da loja (D9, donos nas
  fatias P2). Textos integrais nos dois RESULTADOs transplantados.
- Par visual abrir→anotar nos dois temas segue pendente — dono:
  fatia de capturas/sonda GUI da B.11; a marca é do orquestrador no
  merge (o app não foi lançado aqui).
- A metade B (Editor P2) não foi transplantada: `bb4b25e` e
  `5db09bf` continuam só na prep, para a fatia P2 própria prever
  os conflitos mapeados no recheck R2.
- `casca.html` continua artefato gerado: qualquer edição futura nas
  fontes exige regenerar com `scripts/gerar-shim-casca.mjs`, nunca
  editar à mão (foi o procedimento do conflito desta fatia).
- O `cargo test` da reprep2 ficou pendente declarado pela trava
  (log em `/tmp/editorp1-cargo-test.log`); nada disso foi relançado
  aqui, por instrução desta fatia (só npm).
