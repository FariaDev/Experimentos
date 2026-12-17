# RESULTADO — relógio fixo nos presets dos roteiros e teto do MODULO.txt (sementes-relogio)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/sementes-modulo`, branch
`t3/sementes-relogio`, base `t3/divida-sementes-e` `7cc7e071`. Sem build, sem
abrir app/fiel, sem recaptura; `ESTADO.md`, `PARIDADE.md`, `casca-real/` e
`package.json`/lock intocados; `node_modules` é symlink (sem `npm install/ci`);
sem push, sem stash, sem subagentes, sem trailer.

## 1. Relógio fixo nos chamadores do módulo

Padrão aplicado (mesmo dos scripts que já liam o env): instante congelado do
módulo, sobrescrevível pela variável de estado:

```js
const instanteMs = Number(process.env.SUMMA_INSTANTE_ESTADO_MS) || INSTANTE_CONGELADO_MS;
```

- `scripts/provar-tauri-nota-markdown.mjs`: `semearRuntimeNotaMarkdown` deixa de
  receber `Date.now()` e passa `instanteMs` congelado.
- `scripts/provar-pdf-escala.mjs`: `semearRuntimePdfEscala(runtime, instanteMs)`
  deixa de receber `Date.now()`.
- `scripts/provar-mediabox-n37.mjs`: `semearRuntimeMediaboxN37(RUNTIME, instanteMs)`
  deixa de receber `Date.now()`.
- **Outros chamadores do módulo que passavam `Date.now()` (achados e corrigidos
  porque gravam dado de estudo):**
  - `scripts/provar-tauri-b11f3.mjs:81`: `montarEstadoTravado('revisao-b7a', ...)`
    gravava `review.json`/`review-schedule.json`/`desk.json`/`estado.json` com
    `Number(process.env.SUMMA_INSTANTE_ESTADO_MS) || Date.now()`; fallback trocado
    por `INSTANTE_CONGELADO_MS`.
  - `scripts/capturar-153-b11f3.mjs:49`: idem no lado fiel (`semearRuntime()`).
- As demais ocorrências de `Date.now()` nesses arquivos e no restante de
  `scripts/` são só de timeout/polling (`limite`, `fim`, `while`, `esperar`) e
  não são passadas a função do módulo.
- **Observação (não é `Date.now()` literal, fora do critério pedido):** há
  chamadores do módulo que derivam instante de `new Date()` e gravam `started`/
  rótulo/`agoraIso`: `provar-tauri-b11d23phone.mjs:47`,
  `provar-tauri-b11attach.mjs:50`, `capturar-153-b11attach.mjs:52`,
  `provar-tauri-r3par.mjs:55`, `capturar-153-r3par.mjs:56`,
  `provar-tauri-openimage.mjs:47`, `capturar-153-openimage.mjs:46`,
  `provar-tauri-exportwhere.mjs:48`, `capturar-153-exportwhere.mjs:47`,
  `capturar-153-b11d2d3.mjs:113` (`agoraIso`). Ficaram como estavam;
  registrados nas lacunas. Scripts com semente inline/própria e `new Date()`
  (`capturar-153-b11d23phone.mjs`, `capturar-153-phonepar.mjs`,
  `capturar-153-phone-sonda-fonte.mjs`, `provar-tauri-phonepar.mjs`,
  `provar-tauri-phone-sonda-fonte.mjs`, `provar-tauri-b11d2d3.mjs`) também
  não passam pelo módulo nesse ponto.

## 2. Teto do `MODULO.txt` contra `origin/summa-nativo/fase-1`

- `scripts/guarda-sementes-referencia.mjs` ganhou
  `conferirEncolhimentoDeLista(raiz, {arquivo, linhasAtuais, lerBase, mensagem})`,
  que concentra a consulta a `origin/summa-nativo/fase-1` (`git rev-parse` +
  `git show`, comparação por conjunto de linhas). `conferirEncolhimento` da
  referência da allowlist passou a chamar a mesma função (sem mudar mensagem
  nem comportamento).
- `scripts/guarda-sementes.mjs` chama a mesma função para
  `scripts/estado-travado/MODULO.txt`, reutilizando a normalização de linha do
  módulo (`\` → `/`, CRLF, `#` comentário) e o mesmo fallback: sem o ref ou sem
  o arquivo na base, a comparação é pulada (checkout raso do CI e árvore atual,
  onde `MODULO.txt` ainda não existe em `origin/summa-nativo/fase-1`).
- Linha nova em relação à base falha com a linha recebida e o formato esperado:
  `scripts/estado-travado/MODULO.txt: lista do módulo ganhou linha "<linha>" em
  relação a origin/summa-nativo/fase-1; recebido <linha>; esperado somente
  remover linhas da lista ou edição explícita no ref (formato
  scripts/estado-travado/<arquivo>, uma por linha).`

## 3. Testes comportamentais novos

- `tests/semente-relogio.test.mjs` (3 testes):
  - `nota-markdown`, `pdf-escala` e `mediabox-n37` chamados duas vezes com
    `INSTANTE_CONGELADO_MS` gravam o mesmo dado byte a byte em cada execução;
  - sem instante explícito, os três usam `INSTANTE_CONGELADO_MS` (mesmos bytes
    do instante passado);
  - `revisao-b7a` no fiel e no porte, duas vezes com `INSTANTE_CONGELADO_MS`,
    grava bytes iguais e devolve o mesmo hash.
- `tests/guarda-sementes.test.mjs`: teste novo do teto do `MODULO.txt` em repo
  git temporário com `origin/summa-nativo/fase-1` — linha nova falha nomeando
  recebido e formato; remover a linha volta a passar; sem o ref pula.

## 4. Vermelho / verde

- **Vermelho real do teto (guarda antiga vs cenário):** cenário temporário em
  repo git com `origin/summa-nativo/fase-1`, base com `MODULO.txt` listando só
  `nucleo.mjs`, depois `presets-novo.mjs` criado e acrescentado à lista:
  - guarda do `HEAD` (`7cc7e071`): `VELHO_EXIT=0`,
    `guarda-sementes: ok — ... 0 entrada(s) na allowlist conferem; 2 declarações no módulo travado.`
  - guarda nova: `NOVO_EXIT=1`,
    `scripts/estado-travado/MODULO.txt: lista do módulo ganhou linha "scripts/estado-travado/presets-novo.mjs" em relação a origin/summa-nativo/fase-1; recebido scripts/estado-travado/presets-novo.mjs; esperado somente remover linhas da lista ou edição explícita no ref (formato scripts/estado-travado/<arquivo>, uma por linha).`
    rodapé `guarda-sementes: 0 semente(s) fora do módulo travado, 0 entrada(s) órfã(s), 1 erro(s) de allowlist/módulo.`
- **Vermelho/verde do relógio (comportamento dos presets):**
  `semearRuntimeNotaMarkdown` duas vezes com `Date.now()` consecutivos →
  `bytes iguais: false`; duas vezes com `INSTANTE_CONGELADO_MS` →
  `bytes iguais: true`.
- **Testes da fatia verdes:** `node --test tests/guarda-sementes.test.mjs tests/semente-relogio.test.mjs`
  → `tests 19 / suites 0 / pass 19 / fail 0 / cancelled 0 / skipped 0 / todo 0`
  (exit 0). Inclui os 12 testes anteriores da guarda + 4 da lista + 3 do relógio.

## 5. Gates (após a última edição)

- **`npm test` inteiro em bash** (`node --test tests/*.test.mjs`):
  `tests 1104 / suites 9 / pass 1101 / fail 0 / cancelled 0 / skipped 3 / todo 0`,
  `duration_ms 205188.66475`, `EXIT_TEST=0`.
- **`npm run check`**:
  `check: sintaxe ok em 415 arquivos.`
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 69 entrada(s) na allowlist conferem; 145 declarações no módulo travado.`
  `EXIT_CHECK=0`.
- **`npm run verify:fidelidade`**:
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
  `EXIT_FID=0`.

## 6. Lacunas

- Sem build, abertura de app/fiel, captura ou recaptura (por pedido): os
  roteiros reais de janela não foram executados; a prova é de presets do
  módulo + guarda + diff dos chamadores. O override por
  `SUMMA_INSTANTE_ESTADO_MS` nesses chamadores foi conferido por leitura/diff,
  não por teste de processo (os scripts iniciam driver/app).
- Chamadores que usam `new Date()` (lista na seção 1) continuam dependendo do
  relógio de parede no rótulo/`started`/`agoraIso`; não são `Date.now()` literal
  e não foram alterados nesta fatia. `capturar-153-b11d23phone.mjs`,
  `capturar-153-phonepar.mjs`, `capturar-153-phone-sonda-fonte.mjs` e
  `provar-tauri-b11d2d3.mjs` têm semente inline ou cálculo próprio fora do
  módulo; seguem como estavam.
- A comparação do teto do `MODULO.txt` contra `origin/summa-nativo/fase-1`
  fica pulada enquanto `MODULO.txt` não existir na base e em checkout raso sem
  o ref; o ramo ativo é coberto pelo teste com repo git temporário. Nada rodado
  em Windows/Linux neste ambiente (só macOS).
