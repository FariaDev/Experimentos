# RESULTADO — caso `boot-sem-regravar` sem primeiro batimento (boot-batimento-caso)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/revisao-vazia-porte`,
branch `t3/boot-batimento-caso` criada de `469a3726`. Pedido:
`/Volumes/Hd 1tb/summa-slices/orq5/pedido-boot-batimento-caso.md`.
Sem subagentes, sem `git stash`, sem push, sem trailer, sem build/abrir
app ou fiel, sem rede real, sem dados reais, sem rodar
`node testes-janela/executar.mjs`. `node_modules` segue symlink;
`package.json`/lock, `casca-real/src`, `ESTADO.md`, `PARIDADE.md`,
`scripts/estado-travado/` e Rust não foram tocados.

## 1. Causa (arquivo:linha)

### 1.1 O batimento grava a loja, mas não acrescenta o id em `meta.seen`

- `casca-real/shim-boot.mjs:8824-8829`: o batimento é um `setInterval` de
  15 s; com `document.visibilityState === 'visible' && !document.hidden`
  chama `obterEstudoB7().metodos.studyStatsEvent({kind:'activity', visible:true})`.
- `casca-real/estudo-shim.mjs:1669-1674`: `studyStatsEvent` despacha
  `kind:'activity'` para `registrarAtividadeStats`.
- `casca-real/estudo-shim.mjs:1692-1702` (`registrarCicloVidaStats`, porta de
  `recordLifecycle`): o `show` do boot (deferido para `DOMContentLoaded` em
  `shim-boot.mjs:8838-8865`, correção de `49971fd9` já presente no HEAD)
  grava `meta.frozen:false`, `meta.lifecycle:{kind:'show',at}` e **um** UUID
  em `meta.seen` (via `adicionarSeenStats`, `:1701`).
- `casca-real/estudo-shim.mjs:1706-1741` (`registrarAtividadeStats`), antes:
  com a semente `plano-congelado` (`scripts/semente-estado-travado.mjs:131-155`:
  `timer.running:true`, `courseId:'curso-b1'`, `beats:{'curso-b1':0}`),
  `seguirCurso` (`:1627-1639`) retorna porque `timer.running` já é `true`;
  o early return de `:1712` não dispara; o relógio congelado faz
  `at === beats` → `delta = 0`; a loja é regravada em `:1740`, **sem**
  `addSeen`. Ficava `meta.seen.length === 1` (só o id do `show`) para sempre.
- Fiel: `casca-real/src/study-data/statistics.cjs:345-396`
  (`recordActivity`) chama `addSeen(store, id)` em `:393` e `writeStore` em
  `:394` sempre que chega com sessão rodando (`services.cjs:157` →
  `followCourse` → `recordActivity`); `addSeen`/`idOf` em `:263-268`
  (`MAX_ID = 120`, `MAX_SEEN = 4000`). O caso espera exatamente isso em
  `testes-janela/executar.mjs:534-539` (`meta.seen.length >= 2` por 45 s) →
  estourava com `após 45 s sem primeiro batimento gravado ...`.
- Também divergia a leitura de `meta.seen`: o porte usava
  `textoStats(v, 200)` (`trim().slice(0,200)`), a fiel usa
  `idOf` = `slice(0,120)` sem `trim` (`statistics.cjs:84,87,228`).

Prova com o shim real em Node + invoke fake + semente `plano-congelado`
(sem app), antes da correção: após o `show`, `meta.seen.length === 1`
(`lifecycle.kind='show'`, `frozen:false`, `beats:{'curso-b1':<agora>}`);
disparado o callback do intervalo de 15 s, os bytes de `study-stats.json`
mudam (a loja é regravada), mas `meta.seen.length` continua `1` e
`meta.lifecycle` some. O teste novo
`tests/casca-boot-sem-regravar.test.mjs` ("shim-boot real com semente
plano-congelado...") reproduz isso e falha com `1 !== 2` antes da correção.

### 1.2 O comparador do caso esperava `meta.lifecycle.kind === 'show'` depois do batimento, algo que a fiel não faz

`testes-janela/lojas-boot.mjs` (antes `:176-178`) exigia
`meta.lifecycle.kind === 'show'`. Mas, na fiel, o primeiro batimento lê a
loja com `readStore` (`statistics.cjs:151-237`), cujo `freshStore`
(`:97-115`) não tem `meta.lifecycle` e não o restaura; `recordActivity`
grava em `:394` sem esse campo. Conferido rodando o módulo vendorizado
`casca-real/src/study-data/statistics.cjs` sobre a semente:

```
after show lifecycle { kind: 'show', at: 1797260400000 } seen 1
after beat lifecycle undefined seen 2
```

Ou seja, depois do primeiro batimento a fiel não tem `meta.lifecycle`
(embora `meta.frozen:false` permaneça). O caso, que só compara depois de
`meta.seen.length >= 2`, esperava um campo que a fiel não mantém nesse
estado. O comparador passou a exigir `meta.lifecycle` **ausente** (continua
estrito: se sobrar, falha nomeando o campo e o valor; `meta.frozen` continua
sendo o `CAMPOS_DE_BOOT` que pega o `show` faltante).

### 1.3 Por que `retrato=null` e só `primeira_pintura` nos eventos

- `SessaoApp.retrato` só é preenchido pela linha `SUMMA_TESTE_ESTADO`
  (`testes-janela/executar.mjs:246-252`), emitida apenas pelo renderer não
  casca em `src/main.js:135-159` (`config.debug`). Com `SUMMA_NATIVO_CASCA=1`
  o `main` redireciona para `casca.html` (`src/main.js:25-39`) e nunca
  emite esse retrato; `retrato=null (retratos recebidos: 0)` é esperado.
- `eventos` só recebe JSON do stdout do contrato; o caso roda sem PDF
  (`args: []`, `executar.mjs:521`), então só há `primeira_pintura`, sem
  `primeira_pagina_pdf`/`rolagem_fim`.
- O espelho do Caderno (`shim-boot.mjs:8867-8883`) publica
  `SUMMA_CASCA REAL desk.caderno.boot ...` via `registrarReal` →
  `registrar_log` (stderr), coletado em `s.casacaLinhas`, não em
  `eventos`/`retrato`. O timeout do log é o **segundo** `aguardar`
  (`executar.mjs:534-539`), logo o primeiro (`:523-527`, linha do Caderno
  com `total=4 hoje=2 selo=2`) já tinha passado.

## 2. Decisão (a) com prova; e ajuste (b) na expectativa do comparador

- **Batimento: (a) o porte diverge da fiel e precisa de correção.** A fiel
  acrescenta o UUID em `meta.seen` em todo `recordActivity` com sessão
  rodando (`statistics.cjs:393`); o porte não. Corrigido na raiz em
  `casca-real/estudo-shim.mjs` (porta de `addSeen`/`idOf`, usado no ciclo de
  vida e no batimento com `timer.running`), com teste que falha antes.
- **Sobre `t3/boot-batimento-fiel`**: o commit `a2689110` tem exatamente a
  mesma correção de `estudo-shim` (`adicionarSeenStats`, `seen` em 120,
  `addSeen` no batimento), mas a branch nasceu de `f3921b13`; tentativa de
  `git cherry-pick --no-commit a2689110` sobre `469a3726` conflita em
  `casca-real/shim-boot.mjs` e `casca.html` (e traz mudanças de
  ciclo/Tauri/Rust não necessárias a este caso; o `show` deferido do HEAD
  já está em `49971fd9`). Não basta mesclá-la como está; foi portada só a
  parte de `estudo-shim` que é a causa raiz, mais os testes.
- **Comparador: (b) o caso esperava algo que a fiel também não faz nesse
  estado** (`meta.lifecycle.kind === 'show'` após o batimento; ver §1.2).
  Ajustado para exigir `meta.lifecycle` ausente, sem afrouxar `meta.frozen`,
  `review-schedule` byte a byte, ordem de chaves ou campos fora da lista.

## 3. O que mudou

- `casca-real/estudo-shim.mjs`:
  - `:1335`: leitura de `meta.seen` corta em 120 sem `trim` (como `idOf`).
  - `:1681-1688`: `adicionarSeenStats` (porta de `addSeen` + `idOf`).
  - `:1701`: `registrarCicloVidaStats` usa `adicionarSeenStats`.
  - `:1737`: `registrarAtividadeStats` chama `adicionarSeenStats(store,
    uuid())` quando `timer.running` (como `statistics.cjs:393`).
- `testes-janela/lojas-boot.mjs`: `meta.lifecycle` ausente após o batimento
  (comentário em `:31-35`; checagem em `:179-180`).
- `tests/casca-boot-sem-regravar.test.mjs`:
  - `mascararVolateis` preserva o tamanho de `meta.seen`;
  - teste de UUID/teto 4000 no `show` e no batimento contra a fiel;
  - teste de corte em 120 sem trim na leitura;
  - teste do shim-boot real em Node com invoke fake e semente
    `plano-congelado` (arquivos temporários), disparando o intervalo de
    15 s e conferindo `compararLojasBoot` e bytes contra a fiel.
- `tests/lojas-boot.test.mjs`: estado simulado passa a ser o pós-`show` +
  batimento (sem `meta.lifecycle`); regressão testa `lifecycle` sobrando.
- `tests/casca-estudo.test.mjs:897`: o teste de corte de `seen` usava
  `studyStatsEvent({kind:'activity'})` só para normalizar; com o `addSeen`
  fiel o batimento acrescenta UUID e desloca a janela — passa a usar
  `studyStatsControl({action:'pause'})` (normaliza sem `addSeen`).
- `casca.html`: regenerado só pelo gerador 2× (sha256
  `d1fc0627eaf29e745f02afdc734cdaa4e89a4c2924abd41f9002069cbf64c852`).

## 4. Vermelho / verde (saídas reais)

**Vermelho** (`node --test tests/casca-boot-sem-regravar.test.mjs`,
`capturas-boot-batimento-caso/vermelho-casca-boot-sem-regravar.txt`), exit 1:

```
✖ boot plano-congelado: porte não regrava review-schedule e grava study-stats como a fiel (14.805792ms)
✔ batimento sem sessão rodando e janela escondida não regrava study-stats (como a fiel) (1.189459ms)
✖ meta.seen: show do boot e batimento acrescentam UUID no teto de 4000 (como a fiel) (9.521209ms)
✖ meta.seen: leitura corta id em 120 sem trim (idOf da fiel) (1.657375ms)
✖ shim-boot real com semente plano-congelado: show grava 1 seen e o batimento de 15 s grava o 2º UUID (como a fiel) (109.284084ms)
ℹ tests 5 / pass 1 / fail 4
```

O vermelho do shim real: `AssertionError: batimento acrescenta o 2º id em
meta.seen (como recordActivity fiel, statistics.cjs:393) — 1 !== 2`.

**Verde** (`node --test tests/casca-boot-sem-regravar.test.mjs
tests/lojas-boot.test.mjs`, `capturas-boot-batimento-caso/verde-target.txt`),
exit 0:

```
✔ boot plano-congelado: porte não regrava review-schedule e grava study-stats como a fiel (14.143416ms)
✔ batimento sem sessão rodando e janela escondida não regrava study-stats (como a fiel) (1.216625ms)
✔ meta.seen: show do boot e batimento acrescentam UUID no teto de 4000 (como a fiel) (7.515167ms)
✔ meta.seen: leitura corta id em 120 sem trim (idOf da fiel) (1.416292ms)
✔ shim-boot real com semente plano-congelado: show grava 1 seen e o batimento de 15 s grava o 2º UUID (como a fiel) (41.885ms)
ℹ tests 10 / pass 10 / fail 0
```

`node --test tests/casca-estudo.test.mjs` (`verde-casca-estudo.txt`),
exit 0: `ℹ tests 49 / pass 49 / fail 0`.

## 5. Gates (saídas reais)

- **`npm test` inteiro em bash** (`capturas-boot-batimento-caso/npm-test.txt`),
  exit 0: `tests 1079 / suites 9 / pass 1076 / fail 0 / cancelled 0 /
  skipped 3 / todo 0 / duration_ms 147427.105083`.
- **`npm run check`** (`capturas-boot-batimento-caso/check.txt`), exit 0:
  `check: sintaxe ok em 410 arquivos.`
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs; 112 entrada(s) na allowlist conferem; 55 declarações no módulo travado.`
- **`npm run verify:fidelidade`** (`capturas-boot-batimento-caso/fidelidade.txt`),
  exit 0: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`
- **Gerador 2×** (`gerador-1.txt`/`gerador-2.txt`), exit 0:
  1ª `gerar-shim-casca: CSP sha256-scZ26rXSjAk3nl67bgJCLpTcABtsWn9KbbOOI6XVWeQ= -> sha256-+hdoGmHvux/iW8AYWhJCPKwY4tXHUpGfcCUxNzrBjUo= (3 ocorrências)`;
  2ª `gerar-shim-casca: shim inalterado (sha256-+hdoGmHvux/iW8AYWhJCPKwY4tXHUpGfcCUxNzrBjUo=)`.
  `casca.html` sha256 `d1fc0627eaf29e745f02afdc734cdaa4e89a4c2924abd41f9002069cbf64c852`.
- **Rust**: não alterado; nenhum cargo/build rodado.
- `node testes-janela/executar.mjs` não rodado aqui (pedido).
- Disco livre em `/`: 46 GiB.

## 6. Lacunas

- O caso `boot-sem-regravar` contra o `.app` não foi executado aqui
  (proibido no pedido): a rodada real fica para a orquestradora. O que foi
  provado em Node é o mesmo caminho do shim (shim-boot real + invoke fake +
  semente travada + intervalo de 15 s + `compararLojasBoot`).
- O batimento continua dependendo de `document.visibilityState === 'visible'`
  (`shim-boot.mjs:8825-8826`); janela oculta/coberta no Mac não dispara o
  batimento e o caso estoura os 45 s (risco já registrado no
  `RESULTADO-SUITE-BOOT-BYTES.md`, não é skip).
- Não foram mescladas as mudanças de ciclo de vida/Tauri de
  `t3/boot-batimento-fiel` (`casca-estudo-ciclo`, `freeze` no fechar,
  `lib.rs`): não são necessárias para este caso e conflitam com o HEAD; a
  lacuna de `suspend/resume` no desktop daquela fatia permanece como lá.
- O comparador agora exige `meta.lifecycle` ausente porque a chamada ocorre
  depois do primeiro batimento; se alguém reutilizar `compararLojasBoot`
  imediatamente após o `show` (sem batimento), a fiel ainda teria
  `meta.lifecycle` e a função precisaria de outro modo/estado.
- O teste novo do shim real usa DOM falso mínimo (não prova o espelho de DOM
  do Caderno nem pintura); a prova de pintura/espelho segue nos casos da
  suíte de janela.
