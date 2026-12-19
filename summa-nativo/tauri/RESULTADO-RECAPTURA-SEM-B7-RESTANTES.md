# RESULTADO — recaptura-sem-b7-restantes (busca, leitores, notas e phone-stopped sem B.7)

Data: 19/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/recaptura-sem-b7-restantes`,
branch `t3/recaptura-sem-b7-restantes`, base `435cb233`. Sem subagentes, sem abrir app/captura, sem dados reais;
`backup.mjs` e as demais telas intocados; `casca-real/src`, `casca.html`, shim, Rust, allowlist, `MODULO.txt`,
guarda, critérios, workflow, PARIDADE (`[~]` continua) e gate `prova-relogio` intocados; sem ferramenta/sonda
nova; commits sem `Co-Authored-By`.

## SHA / CI
- **Código/testes/CI:** `9a79ce0ad4bf3e464b3143c9e2f9fcaada9f73d6` — run
  [`50480980177`](https://github.com/FariaDev/Experimentos/actions/runs/50480980177) (`summa-nativo-tauri-builds`),
  `headSha` conferido `9a79ce0ad4bf3e464b3143c9e2f9fcaada9f73d6`, `status: completed`, `conclusion: success`;
  9/9 jobs verdes (`dois monitores Linux (Xvfb + RandR)`, `confirmar SHA já verificado em t3/*`,
  `checagem rápida (linux|macos|windows)`, `notificacao Linux (dbus-monitor)`, `testes (linux|macos|windows)`);
  sem Mac suite. Este relatório vai em commit próprio `[skip ci]`.
- Diff do app (sem `casca.html`): **vazio** — 0 arquivos em `casca-real/`, `casca.html` ou `src-tauri/`
  (só `scripts/par-telas/`, `tests/` e este relatório; `verify:fidelidade` 673).

## O que mudou
- `scripts/par-telas/busca.mjs`: `estado: 'plano-congelado'` + `opcoesEstado: OPCOES_PLANO_RECAPTURA`
  (`recaptura: true`): plano sem tarefa pendente (gatilho "Plano"), notas/prova sem B.7 e revisão de recaptura com
  "O que diz o teorema do valor intermediário?" (`teorema` continua casando com 1 item do Caderno). Validador com
  `todas`: `validarCabecalho(...,'busca')` + `validarSemMarcadoresB7` de `plano-apoio.mjs`; mantém
  `#study-search-input`, status "resultado", filtros Matéria/Conteúdo e o termo nos resultados.
- `scripts/par-telas/leitores.mjs`: `estado: 'caderno-vazio'` (plano vazio, sem review/agenda, stats vazio
  congelado); validador chama `validarSemMarcadoresB7` de `sidechat-apoio.mjs` em `todas`, mantendo
  `#cfg-layout-preview-toggle`, "Leitores de PDF", "Leitor 1"/"Leitor 2".
- `scripts/par-telas/notas.mjs`: `estado: 'caderno-vazio'` com o mesmo `opcoesEstado.pdfNotes` (`NOTAS_PDF`:
  2 cartões em `curso-b1`, citação e observação sintéticas, `sintetico-a/b.pdf` págs. 1/2); validador chama
  `validarSemMarcadoresB7` em `todas`, mantendo `#study-note-quote`/`#study-note-note`, ids da barra/lista/
  composição e todos os textos.
- `scripts/par-telas/phone-stopped.mjs`: `estado: 'caderno-vazio'` com
  `opcoesEstado: {bounds: {x: 20, y: 40, width: 1191, height: 763}}` (viewport do phonepar preservado);
  validador mantém `validarPhoneEstado('stopped')` e chama `validarSemMarcadoresB7` em `todas`.
- Testes: `tests/recaptura-sem-b7-restantes.test.mjs` (novo, 6 testes: definições/escopo/fluxo/porte, hash
  fiel × porte e zero marcadores B.7 nos dois temas com o cenário preservado — "teorema", pdfNotes, bounds — e os
  4 validadores aceitando o despejo esperado e recusando ausências e marcadores B.7/Caderno 1/Plano · agora);
  `tests/phone-estados-par.test.mjs`: último teste exige `caderno-vazio`, bounds inalterados e recusa Plano ·
  agora em `todas`.

## Vermelho → verde
- **Vermelho (base `435cb233`):** `node --test tests/recaptura-sem-b7-restantes.test.mjs
  tests/phone-estados-par.test.mjs` → `tests 11 / pass 4 / fail 7` (exit 1): `phone-estados-par`
  (`Expected 'plano-congelado' to equal 'caderno-vazio'`); `definicoes` (`leitores: estado sem semente B.7`:
  recebido `plano-congelado`, esperado `caderno-vazio`); `semente` (tarefas recebidas `'Ler o capítulo 1 do livro
  sintético'`, `'Fazer o exercício 1.2 (f(3))'`, `'Revisar limites e continuidade'`; esperadas `'Ler a introdução
  do capítulo'`, `'Fazer a lista 1 de exercícios'`, `'Revisar as anotações da aula'`); validadores busca/
  leitores/notas/phone-stopped (`Missing expected exception: ... recusa Plano · agora no despejo completo`).
- **Verde:** `node --test tests/recaptura-sem-b7-restantes.test.mjs tests/phone-estados-par.test.mjs
  tests/par-telas.test.mjs` → `tests 19 / pass 19 / fail 0` (exit 0), incluindo `semente: cada tela da o mesmo
  hash nos dois lados e confere no disco`.

## Gates (saída exata)
- `git diff --check` → exit 0.
- `npm run check` → `check: sintaxe ok em 681 arquivos.` + `guarda-sementes: ok — ... 57 entrada(s) na allowlist
  conferem; 196 declarações no módulo travado.`
- `npm test` → `tests 2029 / suites 9 / pass 2026 / fail 0 / skipped 3`.
- `npm run verify:fidelidade` → `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm run test:tear` → `200/200 passed, 0 failed (2400 steps)`. Sem Rust/`casca.html`; sem captura/Mac suite.

## Comandos da orquestradora (captura; em `summa-nativo/tauri`)
```
export SUMMA153_REF_DESK=<ref153>
export SUMMA_PORTE_BIN=<binário do porte com prova-relogio via SUMMA_TAURI_FEATURES=prova-relogio ou cópia no cache>
node scripts/capturar-par-tela.mjs busca claro
node scripts/capturar-par-tela.mjs busca escuro
node scripts/capturar-par-tela.mjs leitores claro
node scripts/capturar-par-tela.mjs leitores escuro
node scripts/capturar-par-tela.mjs notas claro
node scripts/capturar-par-tela.mjs notas escuro
node scripts/capturar-par-tela.mjs phone-stopped claro
node scripts/capturar-par-tela.mjs phone-stopped escuro
```
Cada comando monta a mesma semente sem B.7 nos dois lados (`INSTANTE_CONGELADO_MS` e tema; `busca` =
plano-congelado+recaptura; `leitores`/`notas`/`phone-stopped` = caderno-vazio, com `pdfNotes`/`bounds` quando da
tela), valida por texto/aria/role/ids no escopo e em `todas` e grava em `capturas-prova-altura-linha/`
(`<tela>-<tema>-{fiel,porte,porte-renorm}.json`, PNGs, `<tema>-estrutural.txt`, `<tema>-estado.json`). O gate
`prova-relogio` fica como está (build local com `SUMMA_TAURI_FEATURES=prova-relogio` ou cópia do cache).

## Citações 1.5.3 (arquivo:linha)
- **Busca:** `desk/src/study/study-search.mjs:452,484,506,578` (input/lista/diálogo/atalho Ctrl/Cmd+Shift+F);
  `desk/src/study-data/search-sources.cjs:281-285` (`reviewCandidate`: `review.json` é a fonte `caderno`);
  `desk/src/study-data/search-extract.cjs:73-110` (`extractReview`: indexa `question`/`attempt`/`difficulty`,
  título = pergunta); `desk/src/study-data/search.cjs:130` (escopo estrito de `caderno`);
  `desk/src/locales/pt-BR.json:3005-3006,3385` (`tabs.review.title.one/other` e `plan.now` "· agora: {text}").
- **Leitores:** `desk/src/settings/layout-settings.mjs:249-250,264-270,298` (legenda "Leitores de PDF", nome do
  leitor, toggle `cfg-layout-count-2`/`cfg-layout-toggle-2`, chip `#cfg-layout-preview-toggle`);
  `desk/src/locales/pt-BR.json:2497-2498,2535`; `desk/src/header-tabs.mjs:69-89,294` (selo = revisões devidas;
  sem revisão fica 0 e o rótulo é `tabs.review.title.none`).
- **Notas:** `desk/src/pdf/pdf-notes.mjs:388-399,402,414-415,443` (`#study-note-quote`, `#study-note-kind`,
  `#study-note-page`, `#study-notes-list`, `#study-note-new`, `#study-note-compose-title`, `.study-notes-compose`,
  `#study-note-cancel-edit`, `#study-note-save`, `#study-notes-dialog`); `desk/src/study-data/annotations.cjs:4,40,165`
  (`pdf-notes.json`/`readStore`); `desk/src/locales/pt-BR.json:186` (`annot.new` "Nova anotação").
- **Foto por celular:** `desk/phone-host.cjs:125` (`createPhoneHost`); `desk/src/phone/phone-photo.mjs:59-65,82,88-89,208-209`
  (`stateText` com `phone.state.stopped`, `#phone-state`, `#phone-stop`/`#phone-restart`);
  `desk/src/locales/pt-BR.json:2157,2164,2166` ("Ligar de novo", "Parado. Nenhum celular envia mais nada.", "Parar").

## Lacunas / riscos (captura não executada aqui)
- `porte.ops` não mudou; se o WebKit medir outro retângulo/estado, o `validar` nomeia recebido/esperado e o ajuste
  é só em `porte.ops`. `leitores`/`notas` só trocaram a semente de fundo para `caderno-vazio` (mesmo
  `pdf-notes.json` e mesma tela); `busca` troca 1 pergunta de revisão por outra também com "teorema";
  `phone-stopped` mantém 20/40/1191×763 e a conversa semeada.
- `caderno-vazio` grava `study-stats.json` vazio congelado (o `show`/batimento do boot não mudam o hash);
  `busca` usa `recaptura` (`semente-estudo-*`). `backup.mjs` fica com a fatia `backup-recaptura`;
  `plano-estudo`/`plano-vazio`/`revisoes` já eram sem B.7 (intocados). PARIDADE e caixas `[~]` intocados;
  revisão visual e flip de caixa ficam com a orquestradora/Duet.
