# Resultado: chave crua `err.freews.destAppeared` no desk.log

**Topo final (código/CI):** run CI `50379945352` —
https://github.com/FariaDev/Experimentos/actions/runs/50379945352 —
`conclusion: success`, `headSha: 534a2277d0b2de64ebf5904db53eba781df881c1`
(branch `t3/desklog-chave-crua`, workflow `summa-nativo-tauri-builds`).

Branch/worktree: `t3/desklog-chave-crua` em
`/Volumes/Hd 1tb/summa-slices/desklog-chave-crua`, base `56aa22b4`
(`sem-pkill: relatório da revisão [skip ci]`). Sem subagentes, sem abrir app,
sem captura, sem dados reais, sem `casca-real/src`, allowlist, MODULO.txt,
guarda, updater, CSP, critérios, tolerâncias ou workflow. `casca.html` pelo
gerador oficial 2× (2ª: `shim inalterado`,
sha256-a5jl9eu46s8VW9Fxtl2YObokPX9rKyG9sINr1HVgzDI=). Nenhuma linha de log
nova; nenhuma alteração em Rust (sem `cargo test`).

## Commits

- `a3b2c355d1640cf8b746e06698cafa5bff9681ab` — helper `mensagemLivre` e
  `err.freews.*` em mensagem-cabo; testes, prova 1.5.3 e script do par.
- `534a2277d0b2de64ebf5904db53eba781df881c1` — `casca.html` regenerado pelo
  gerador oficial 2× (`node scripts/gerar-shim-casca.mjs`).
- Relatório: este arquivo (`[skip ci]`).

## Como a linha chega ao desk.log (1.5.3 × porte)

- 1.5.3, promoção Livre: `desk/free-workspace-promotion.cjs:167` chama
  `fail('COLLISION', uiMsg('err.freews.destAppeared'))`; `uiMsg` é `message()`
  de `desk/src/i18n.mjs:103-132` (U+E000 + chave).
- No cenário do par (boot com diário em `committing` e pasta do aluno já no
  destino), `desk/free-boot-recovery.cjs:20-23` passa `log` para
  `desk/free-promotion.cjs:325-335`: o `commitPromotion` recusa, o `catch` loga
  em `:334` `conclusão do diário <token> recusada pelo store: ${causeText(error)}`,
  com a mensagem-cabo crua embutida. `desk/src/boot-host.mts:102` faz
  `appendLog('free', line)` → `desk/desk-log.cjs:20-37`; `logText`
  (`desk/src/language-host.cjs:75` → `i18n.mjs:258`) só traduz texto inteiro que
  COMEÇA em U+E000 (`i18n.mjs:78-85`), então a chave fica crua no `desk.log`.
- A linha do renderer (`desk/src/boot-ipc-host.mts:89`) não é usada neste
  cenário: o renderer captura o erro (`desk/src/study/free-study.mjs:150-151`) e
  mostra `translated(error.message)`; o preload limpa o prefixo do Electron
  (`desk/preload.cjs:127-139`) e preserva a mensagem-cabo.
- Porte: `casca-real/livre-promocao-store.mjs:58` agora lança
  `ErroLivre('COLLISION', mensagemLivre('err.freews.destAppeared'))` (helper em
  `casca-real/livre-shim.mjs`, U+E000+chave). `casca-real/livre-recuperacao.mjs:109`
  grava no `desk.log` a mesma linha crua; `casca-real/src/study/free-study.mjs:151`
  (`translated`) continua traduzindo a frase na tela em pt-BR e en.

## O que mudou

- `casca-real/livre-shim.mjs`: `mensagemLivre(chave)` = `\uE000` + chave, fiel
  ao `message()` da 1.5.3.
- `casca-real/livre-promocao-store.mjs`: `err.freews.notFound`, `owned`,
  `destAppeared`, `stagingGone`, `noStagingNoDest`, `notPrepared` em
  mensagem-cabo (mesmo mecanismo do cenário).
- `casca-real/livre-metodos.mjs`: `err.freews.staleNothing`, `alreadyPromoted`,
  `pending`, `notFound`, `staleCancelled` (mesmo mecanismo; chaves fora de
  `err.freews.*` intocadas).
- `casca-real/livre-materiais.mjs`: `err.freews.tooMany`, `exists`,
  `pdfUnreadable`, `notPdf`, `copyMismatch`, `writeFirst` (mesmo mecanismo).
- `scripts/provar-recuperacao-promocao-153.mjs`: o par compara as linhas de log
  cruas (removeu a tradução da marca só no lado 1.5.3 e o aviso de formato).
- Testes: novo cenário de boot em `tests/casca-b11-d2d3.test.mjs` (log cru +
  tradução pt-BR/en via `createI18n`), assertiva de mensagem-cabo no teste D3
  existente e expectativas fiéis em `tests/casca-b11-fatia19.test.mjs`.

## Vermelho / verde

- Vermelho (código sem a correção):
  `node --test tests/casca-b11-d2d3.test.mjs tests/casca-b11-fatia19.test.mjs`
  → `tests 67 / pass 63 / fail 4` (falharam: boot destino do aluno antes do
  rename; D3 pasta que aparece; importarPdf não-PDF; salvar material EMPTY).
  `node scripts/provar-recuperacao-promocao-153.mjs <v1.5.3 extraída>` →
  `14 cenários, 1 diferença semântica` (logs do cenário `destino do aluno
  apareceu antes do rename`: 1.5.3 com `\uE000err.freews.destAppeared`, porte
  com a frase), exit 1.
- Verde (código com a correção):
  - os mesmos dois testes: `tests 67 / pass 67 / fail 0`;
  - par 1.5.3 real (bancada Node, dados sintéticos, v1.5.3 extraída com
    `git archive v1.5.3 desk`): `14 cenários, 0 diferença semântica, 2
    observações de formato` (só bytes de config/desk; logs idênticos, crus,
    inclusive `\uE000err.freews.destAppeared`), exit 0.
- Gates (`summa-nativo/tauri`): `npm run check` ok (605 arquivos; guarda 58
  entradas/149 declarações); `npm test` — `tests 1858 / pass 1855 / fail 0 /
  skipped 3`; `npm run verify:fidelidade` ok (673 arquivos); `npm run test:tear`
  — 200/200, 0 falhas; `git diff --check` limpo.

## Citações 1.5.3

- `desk/free-workspace-promotion.cjs:167` —
  `fail('COLLISION', uiMsg('err.freews.destAppeared'))`.
- `desk/free-workspace-promotion.cjs:57-61,138,149,169,182` —
  `err.freews.alreadyPromoted/pending/owned/notPrepared/stagingGone/noStagingNoDest`.
- `desk/free-workspace-record.cjs:57-58,238` —
  `err.freews.alreadyPromoted/pending/notFound`.
- `desk/free-workspace-store.cjs:87,167` —
  `err.freews.staleNothing/staleCancelled`.
- `desk/free-workspace-materials.cjs:64,66,94,100,115,154,155` —
  `err.freews.tooMany/exists/pdfUnreadable/notPdf/copyMismatch/writeFirst`.
- `desk/free-promotion.cjs:325-335` (`:334`), `desk/free-boot-recovery.cjs:20-23`,
  `desk/src/boot-host.mts:102`, `desk/desk-log.cjs:20-37`,
  `desk/src/language-host.cjs:75`, `desk/src/i18n.mjs:78-85,103-132,258-260`.
- Renderer: `desk/preload.cjs:127-139`, `desk/src/study/free-study.mjs:150-151`,
  `desk/src/boot-ipc-host.mts:89`.

## Lacunas

- Outras chaves fora de `err.freews.*` no Livre continuam em texto simples no
  shim (ex.: `err.pdf.noFreeName`/`err.pdf.tooBig`, `err.free.*`,
  `err.promote.contentChanged`, `err.course.notFound`) e mensagens do Rust;
  fora do escopo deste pedido, mesmo comportamento visível em pt-BR.
- O par mantém 2 observações de formato pré-existentes (config/desk com mesmos
  dados JSON, bytes de escrita diferentes).
- Prova em bancada Node com a 1.5.3 real e módulos/shim; sem abrir app nem
  captura, conforme as regras.
