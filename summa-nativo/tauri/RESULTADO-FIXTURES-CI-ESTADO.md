# RESULTADO — fixtures PNG da CI com metadados de estado travado (fixtures-ci-estado)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/fixtures-ci-estado`,
branch `t3/fixtures-ci-estado` (base `t3/recaptura-roteiros` `3db2f720`).
Sem build, sem app/fiel, sem rede real, sem dados reais, sem subagentes, sem
stash, sem push, sem trailer, sem `cargo`; `ESTADO.md`, `PARIDADE.md`,
`casca-real/src`, `package.json`/lock e `node_modules` intocados.

## Causa

O passo "Comparador de capturas (fixtures nos três SOs)" do workflow
`.github/workflows/summa-nativo-tauri-builds.yml:226-232` chamava o
comparador nas linhas 230-231 sem `--estado`/metadado:

```
node scripts/comparar-capturas.mjs fixtures-capturas/iguais-a.png fixtures-capturas/iguais-b.png
node scripts/comparar-capturas.mjs fixtures-capturas/dif-a.png fixtures-capturas/dif-b.png --heatmap heatmap-fixture.png
```

`scripts/comparar-capturas.mjs` exige o metadado do estado travado antes de
comparar (`principal` chama `validarMetadadoPar`, que devolve ausente quando
o caminho está vazio) e falha no Linux e no macOS com a linha do log da CI
run 50019653131:

```
ERRO_ESTADO_TRAVADO: metadados do estado travado ausentes (recebido: ausente; esperado caminho JSON {estado, hashDeclarado, hashFiel, hashPorte, valido})
```

Reprodução local antes da correção:

```
$ node scripts/comparar-capturas.mjs fixtures-capturas/iguais-a.png fixtures-capturas/iguais-b.png
ERRO_ESTADO_TRAVADO: metadados do estado travado ausentes (recebido: ausente; esperado caminho JSON {estado, hashDeclarado, hashFiel, hashPorte, valido})
EXIT=1
```

## Estado das fixtures e como recalcular o hash

As fixtures PNG `fixtures-capturas/iguais-*.png` e `dif-*.png` representam o
preset travado **`mesa-limpa`** no instante congelado
`INSTANTE_CONGELADO_MS` (`2026-12-14T15:00:00.000Z` = `1797260400000`),
montado nos dois lados (`fiel` e `porte`) pelo módulo
`scripts/semente-estado-travado.mjs` (hash sha256 do JSON canônico do estado
de dados, sem campos de boot). O metadado versionado é
`fixtures-capturas/estado-fixture-ci.json`, marcado `"origem": "fixture-ci"`,
com `estado`/`preset` = `mesa-limpa`, `hashDeclarado` = `hashFiel` =
`hashPorte` = `e97d482afcf79fc2d7964417373d48973141182b2e49e89be39a62ee62ad8639`
e `valido: true`.

Recalcular a partir de `summa-nativo/tauri/`:

```sh
node scripts/gerar-estado-fixtures-ci.mjs
```

O gerador monta `mesa-limpa` (fiel e porte) pelo módulo travado, confere os
hashes no disco com `gravarEstadoLado` e reescreve
`fixtures-capturas/estado-fixture-ci.json`; o teste novo roda o gerador em
pasta temporária e compara byte a byte com o arquivo versionado, além de
recalcular o hash pelo módulo.

## O que mudou

- **Workflow** `.github/workflows/summa-nativo-tauri-builds.yml:230-231`:
  mesmas linhas de comando com `--estado fixtures-capturas/estado-fixture-ci.json`
  acrescentado (mudança mínima, duas linhas; passo 3 continua
  `node --test tests/comparar-capturas.test.mjs`).
- **Validador do par** `scripts/estado-par-captura.mjs`: exporta
  `ORIGEM_FIXTURE_CI = 'fixture-ci'`. `validarMetadadoPar` (evidência de
  paridade/relatório estrutural/`[x]`) recusa `origem:"fixture-ci"` com
  `ok:false` e mensagem "par marcado como fixture-ci não sustenta [x] nem
  entra na contagem de paridade"; `validarMetadadoParComparador` aceita o
  par marcado fixture-ci só no comparador de capturas. Sem metadado, ou com
  hash divergente, os dois continuam recusando com `ERRO_ESTADO_TRAVADO`.
- **Comparador de capturas** `scripts/comparar-capturas.mjs`: usa
  `validarMetadadoParComparador` e imprime `origem: fixture-ci` no relatório
  quando presente; nenhuma tolerância, limiar ou critério mudou.
- **Gerador** `scripts/gerar-estado-fixtures-ci.mjs` (novo) e metadado
  `fixtures-capturas/estado-fixture-ci.json` (novo).
- **Documentação** `fixtures-capturas/README.md`: estado representado,
  hash e comando de recálculo.
- **Testes**: `tests/fixtures-ci-estado.test.mjs` (novo: hash do módulo nos
  dois lados, gerador reproduz o arquivo, `validarMetadadoPar` recusa
  fixture-ci, comparador estrutural recusa e não gera relatório) e
  `tests/comparar-capturas.test.mjs` (aceita metadado fixture-ci nas
  fixtures; remover o metadado continua falhando com `ERRO_ESTADO_TRAVADO`;
  hash divergente em metadado fixture continua falhando nomeando os dois
  hashes).

## Vermelho / verde

- **Vermelho dirigido** (testes escritos antes da implementação, com os
  arquivos novos ainda ausentes):
  `node --test tests/comparar-capturas.test.mjs tests/fixtures-ci-estado.test.mjs`
  → `tests 18 / pass 12 / fail 6 / skipped 0`, `EXIT_TEST=1`: falharam os
  3 casos novos de fixture em `comparar-capturas` (metadado ausente) e os 4
  de `fixtures-ci-estado` (metadado/gerador ausentes; validador não recusava
  `origem:"fixture-ci"`).
- **Verde dirigido**:
  `node --test tests/comparar-capturas.test.mjs tests/fixtures-ci-estado.test.mjs tests/estado-par-captura.test.mjs tests/semente-estado-travado.test.mjs`
  → `tests 34 / pass 34 / fail 0 / skipped 0`, `EXIT_TEST=0`.

## Saída local exata do passo da CI

Em `summa-nativo/tauri`, após a correção:

```
$ node scripts/comparar-capturas.mjs fixtures-capturas/iguais-a.png fixtures-capturas/iguais-b.png --estado fixtures-capturas/estado-fixture-ci.json
origem: fixture-ci
estado: mesa-limpa
hashEstado: e97d482afcf79fc2d7964417373d48973141182b2e49e89be39a62ee62ad8639
hashFiel: e97d482afcf79fc2d7964417373d48973141182b2e49e89be39a62ee62ad8639
hashPorte: e97d482afcf79fc2d7964417373d48973141182b2e49e89be39a62ee62ad8639
A=fixtures-capturas/iguais-a.png B=fixtures-capturas/iguais-b.png 10x10 total=100
diferentes=0 (0.000%) identicos=100 (100.000%) bbox=nenhuma
limiar=0.1 incluir-aa=false
EXIT_1=0

$ node scripts/comparar-capturas.mjs fixtures-capturas/dif-a.png fixtures-capturas/dif-b.png --heatmap heatmap-fixture.png --estado fixtures-capturas/estado-fixture-ci.json
origem: fixture-ci
estado: mesa-limpa
hashEstado: e97d482afcf79fc2d7964417373d48973141182b2e49e89be39a62ee62ad8639
hashFiel: e97d482afcf79fc2d7964417373d48973141182b2e49e89be39a62ee62ad8639
hashPorte: e97d482afcf79fc2d7964417373d48973141182b2e49e89be39a62ee62ad8639
A=fixtures-capturas/dif-a.png B=fixtures-capturas/dif-b.png 10x10 total=100
diferentes=4 (4.000%) identicos=96 (96.000%) bbox=3,2..4,3 (2x2)
limiar=0.1 incluir-aa=false
heatmap=heatmap-fixture.png
EXIT_2=0

$ node --test tests/comparar-capturas.test.mjs
tests 14 / suites 1 / pass 14 / fail 0 / cancelled 0 / skipped 0 / todo 0
duration_ms 2869.119208
EXIT_3=0
```

`heatmap-fixture.png` e o log temporário foram apagados depois.

## Gates

- **`npm test` inteiro em bash** (`node --test tests/*.test.mjs`):
  `tests 1128 / suites 9 / pass 1125 / fail 0 / cancelled 0 / skipped 3 / todo 0`,
  `duration_ms 136155.977`, `EXIT_TEST=0`.
- **`npm run check`**:
  `check: sintaxe ok em 421 arquivos.`
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 62 entrada(s) na allowlist conferem; 148 declarações no módulo travado.`
  `EXIT_CHECK=0`.
- **`npm run verify:fidelidade`**:
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
  `EXIT_FID=0`.

## Lacunas

- Sem build, app, fiel ou captura (por pedido): a prova é de módulo, processo
  Node e comparadores locais no macOS; o workflow não rodou nos runners
  Linux/macOS do GitHub (sem push). A mudança do workflow é só o acréscimo de
  `--estado` nas linhas 230-231.
- Os PNGs das fixtures são sintéticos 10×10; o metadado declara o estado
  travado que o par representa (`mesa-limpa`), não proveniência de uma
  captura real. O comparador de capturas aceita `origem:"fixture-ci"` para
  esse uso da CI; `validarMetadadoPar` e o comparador estrutural (caminho de
  relatório/`[x]`) recusam, então o par fixture não entra em paridade.
- `tamanho-menor.png` não participa de par comparado no passo da CI (segue
  sem metadado próprio; o erro de tamanho é testado no teste Node).
