# B.11 — pré-merge dos P2-fixes do revisor (reprep2 sobre `558a391`)

Worktree: `/Volumes/Hd 1tb/summa-slices/p2fixes-pre`, branch
`t3/b11-p2fixes-premerge`. Base `558a391` (MARCO do merge GGB-04),
tip reprep2 `e928224` mesclado com `git merge --no-ff e928224`
(commit de merge `c2c54713a78bf8973f6c4ca0834c4173ee943a0b`),
merge-base `d6a2642`. Sem push, sem trailer de coautoria,
`summa-nativo/fase-1/ESTADO.md` intocado e nenhuma caixa
`[x]/[~]/[ ]` nova no `PARIDADE.md` — só a nota datada do Nº 27 da
reprep, por auto-merge. Nenhum cargo rodado nesta fatia; o
`target-tauri` compartilhado não foi usado.

RESULTADO de origem desta fatia:
`tauri/RESULTADO-B11-REVISOR-P2FIXES-REPREP2.md` (tip `e928224`),
com o detalhe fiel × antes × depois transplantado em
`tauri/RESULTADO-B11-REVISOR-P2FIXES.md`. As DECISÃOs D1–D5 da prep
NÃO são julgadas aqui: seguem verbatim ao fim deste arquivo, para
julgamento no merge.

## Mapa (um commit por item, mesma ordem da reprep)

| # | Reprep2 | Item | Arquivos |
|---|---|---|---|
| 1 | `4c793b4` | teto de caracteres do PDF conta unidades UTF-16 como o `length` fiel | `material_pdf.rs` |
| 2 | `1839487` | Markdown só com espaços recusa como o `trim` fiel | `material_pdf.rs` |
| 3 | `6bc97b5` | rename da escrita atômica repete no Windows como a fiel | `config.rs`, `copia.rs` |
| 4 | `1a0beed` | fusão do restore normaliza como o núcleo fiel | `restauracao.rs` |
| 5 | `8570f7b` | fase 2 do restore roda mesmo com a fase 1 falha | `restauracao.rs` |
| docs | `e928224` | RESULTADO da prep transplantado + nota Nº 27 no `PARIDADE.md` (sem caixa) | `PARIDADE.md`, 2 RESULTADOs |

Diff do merge contra `558a391`: 7 arquivos, 987 inserções,
46 deleções (`config.rs`, `copia.rs`, `material_pdf.rs`,
`restauracao.rs`, `PARIDADE.md` e os 2 RESULTADOs da reprep).

## Conflitos e resolução

Nenhum conflito. O `git merge --no-ff e928224` saiu limpo pela
estratégia ort, e a resolução é a união conferida por construção:

- Arquivos disjuntos nos dois lados desde `d6a2642`: a base
  `558a391` mexeu em `lib.rs`, `ggb_pack.rs`, `ggb.html`,
  `ESTADO.md` e `PARIDADE.md` (notas R1/R11/R8 e GGB-04); a fatia
  P2-fixes mexeu nos 4 Rust acima, nos 2 RESULTADOs e na nota do
  Nº 27 no fim do `PARIDADE.md`. Interseção: só o `PARIDADE.md`.
- `PARIDADE.md` em auto-merge como união: o diff do merge contra
  `558a391` é só `+18` linhas — a nota Nº 27 da reprep no EOF. As
  notas da base (R1/R11/R8 atualizadas pela capturas-followup e
  GGB-04-consentimento com o adendo reprep2) ficaram intactas.
  Nenhuma caixa nova, nenhuma caixa flipada.
- `ESTADO.md`: diff vazio entre `558a391` e o merge — a fatia não
  tocou o arquivo nem pelo merge.
- Artefato gerado `casca.html`: regenerado com o gerador do
  projeto (`node scripts/gerar-shim-casca.mjs` em
  `summa-nativo/tauri`), nunca editado à mão. Saída:
  `gerar-shim-casca: shim inalterado (sha256-2icSkmQ9fp3zM1r/oo4WDrA12itwcVYtPzXqWXoftHQ=)`;
  `git diff -- casca.html` vazio — nenhum lado tocou
  `casca-real/` desde `d6a2642`, logo o gerado da base está
  preservado byte a byte.

## Suítes npm (números reais deste pré-merge, logs em `/tmp/p2fixes-premerge-*.log`)

Em `summa-nativo/tauri`, nesta worktree, só npm:

- `npm ci`: exit 0 — 45 pacotes adicionados (46 auditados),
  0 vulnerabilidades (`/tmp/p2fixes-premerge-npm-ci.log`).
- `npm test`: exit 0 — `tests 592 / pass 592 / fail 0`
  (`/tmp/p2fixes-premerge-npm-test.log`).
- `npm run verify:fidelidade`: exit 0 —
  `ok — 673 arquivos conferem com desk/src v1.5.3`
  (`/tmp/p2fixes-premerge-verify.log`).
- `npm run check`: exit 0 — `sintaxe ok em 251 arquivos`
  (`/tmp/p2fixes-premerge-check.log`).
- `npm run test:parity`: exit 0 — 3 verificadores ok: CORES
  PASSED (60000 comparações em 20000 casos), FIND PASSED
  (20000 comparações em 20000 casos), worklog ok
  (`/tmp/p2fixes-premerge-parity.log`).
- `npm run test:proof`: exit 0 — `ALL PROOFS CHECK`
  (77 módulos vendored, 75 artefatos conferidos).

Os números são os mesmos da reprep2 (592 / 673 / 251): a fatia é
só Rust, e a base `558a391` já carregava os testes JS da GGB-04.

## Pendências (suíte do merge)

- `cargo pendente para a suíte do merge` — nenhum cargo rodado
  aqui, por ordem; o `target-tauri` compartilhado não foi usado.
  Prova herdada: na prep o mesmo código passou `cargo test --lib`
  com 196 passed, 0 failed, 1 ignored sobre `e74e13e`; sobre
  `d6a2642` os testes Rust novos da base são a lista de lados de
  prova em `lib.rs` e o consentimento GGB-04, sem sobreposição
  com estes 4 arquivos.
- `test:janela/test:atualizador pendentes para a suíte do merge`
  — não rodados aqui, por ordem.
- DECISÃOs D1–D5 abaixo: julgadas no merge, não aqui.

Limite deste pré-merge em si: é mescla mecânica provada nas
suítes npm acima. Os testes nomeados de cada item foram provados
vermelho→verde no oráculo v1.5.3 na prep (detalhe no RESULTADO
transplantado); a prova Rust correspondente é o cargo do merge.
Nenhum lançamento de app, nenhuma captura visual nova nesta fatia.

## DECISÃOs D1–D5 herdadas (verbatim da prep, pendentes de julgamento no merge)

Texto integral copiado de
`tauri/RESULTADO-B11-REVISOR-P2FIXES.md` (transplantado pela
reprep2), sem edição e sem julgamento:

- **D1 (item 3, mapeamento Windows).** Os códigos do Node
  (`EPERM`/`EACCES`/`EBUSY`) são classificados no Rust por
  `ErrorKind::PermissionDenied` ou os códigos brutos 5
  (`ERROR_ACCESS_DENIED`), 32 (`ERROR_SHARING_VIOLATION`) e 33
  (`ERROR_LOCK_VIOLATION`)
  ([config.rs:73](/Users/would/.t3/worktrees/Experimentos/t3-e683810b-380518c970c50eb4/summa-nativo/tauri/src-tauri/src/config.rs:73)).
  Não houve execução em Windows nesta fatia: a costura espelha as deps
  injetáveis da fiel e está coberta por testes com fakes em macOS;
  a validação real em Windows fica para CI/máquina Windows. O
  `gravar_atomico` de `copia.rs` foi incluído por reutilizar a mesma
  costura (mesma classe do P2); os renames do caminho de restauração
  (`copiar_via_temporario`, escrita 0600 da fusão) permanecem sem retry
  porque a fiel também renomeia sem retry nesse caminho
  (`restore-config.cjs:72`, `renameSync` direto).
- **D2 (item 4, aproximações do normalize).** O `String.trim` do núcleo
  Bend é aproximado pelo `trim` do Rust (propriedade `White_Space`);
  a coerção número→texto de ids/paths usa a exibição do `serde_json`
  (inteiros e decimais comuns; a formatação exponencial do JS para
  magnitudes ≥ 1e21 não é espelhada); o basename segue o sabor do SO de
  compilação (`cfg!(windows)`); o `console.warn` de cor inválida da
  fiel não é emitido (sem efeito no arquivo); a ordem das chaves no
  JSON gravado não é significativa. Nada disso muda o arquivo nos
  casos provados nas sondas.
- **D3 (item 1, símbolo e diário).** A recusa precoce de `config.json`
  simbólico na fase 1 do porte continua mais estrita que a fiel (que
  copiaria na fase 1 e recusaria na fusão com rollback); sem grupos
  decididos o comportamento observável é o mesmo de antes (aviso
  único, arquivo intacto), e com grupos o porte emite o aviso da
  fase 1 mais o da fusão. É a divergência já aceita na revisão
  (P2-1: “porte mais estrito, sem regressão”), preservada. O registro
  no diário antes da cópia é maquinário de rollback do porte sem
  contrapartida na fiel; falha da fase 1 depois dele cai no fallback
  da fase 2 como as demais.
- **D4 (itens 2 e 5, textos).** As mensagens de `validar_pedido`
  seguem paráfrases pt-BR do porte (não as frases do locale fiel);
  apenas os valores comparados (unidades UTF-16, trim) passaram a ser
  os da fiel. Texto é o P2-9 sistêmico da revisão, fora desta fatia.
- **D5 (`restauracao.rs` não dividido).** O arquivo foi a 2106 linhas
  nesta fatia e, por ordem expressa, não foi dividido aqui; fica a
  nota para o orquestrador (P2-6 da revisão: extrair módulos).

Fora do escopo herdado (P2s da revisão não atribuídos): guarda de
caminho relativo na fronteira (P2-4, pergunta em aberto,
bloqueante para o orquestrador), divisão de `restauracao.rs`
(P2-6/D5), `medir` (P2-8), `ensureDataDir` (P2-9), textos pt-BR
(sistêmico), menu de contexto (P2-10), defaults da config da casca
(P2-11), `apagaTmp` parcial (P2-12), `piPath` da config da casca
(P2-13) e limpeza do comando `testar` (P2-14).
