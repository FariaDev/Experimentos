# Tarefa 1 — Pergunta salva que não reaparece no Caderno (Linux)

- **Branch:** `devin/fix-caderno-pergunta` (base `summa-nativo/fase-1`, sem merge e sem PR)
- **Escopo desta sessão:** reprodução no Linux (Summa 1.5.3 × porte Tauri), causa raiz, correção mínima, teste de regressão (falha antes, passa depois) e verificação no app real no Linux.
- **Fora do escopo desta sessão:** reproduções em Windows e macOS (sessões próprias da rodada) e atualização de `devin/relatorios/RESUMO.md`.

## Ambiente Linux

- **SO:** Linux x86_64 com Xvfb (`xvfb-run -a`), WebKitGTK 2.50.4, `tauri-driver` + `WebKitWebDriver`
- **Node:** v24.22.3
- **Referência:** `FariaDev/summa` tag `v1.5.3` (somente leitura, rodando em cópia temporária isolada)
- **Porte:** `summa-nativo/tauri` (`summa-nativo-tauri` debug build)

## Fixture sintética isolada

Todos os testes usam apenas dados sintéticos em diretório temporário isolado, sem caminhos pessoais nem tokens:

- Matéria sintética: `Curso Sintetico Orion`
- Pergunta sintética: `Questao sintetica: quanto e 2 + 2?`
- Tentativa: `4`

## Reprodução no Linux (antes da correção)

### Summa 1.5.3 (Electron) — Linux

- **Boot 1 (salvar):**
  - `studyReviewToday()` antes: `all=0`, `due=0`
  - `reviewSave({ mode: 'add', ... })`: `count=1`
  - Disco (`review.json`): gravado com 1 item (`Questao sintetica: quanto e 2 + 2?`)
  - `studyReviewToday()` depois: `all=1`, `due=1`
  - UI: aba `Caderno 1` exibindo `Questao sintetica: quanto e 2 + 2?`
- **Boot 2 (fechar e reabrir no mesmo perfil isolado):**
  - `studyReviewToday()`: `all=1`, `due=1`
  - UI: aba `Caderno 1` exibindo `Questao sintetica: quanto e 2 + 2?`

### Porte Tauri — Linux (antes da correção)

- **Boot 1 (salvar):**
  - `globalThis.__summaB7.nucleos.review`: `true` (já publicado quando o WebDriver consulta a página)
  - `studyReviewToday()` antes: erro `undefined is not an object (evaluating 'statsCore.dayNumber')`
  - `reviewSave({ mode: 'add', ... })`: erro `undefined is not an object (evaluating 'reviewCore.maxItems')`
  - Disco (`estudo/review.json`): `MISSING` (não gravado)
  - `studyReviewToday()` depois: erro `undefined is not an object (evaluating 'statsCore.dayNumber')`
  - UI: aba `Caderno 0`, tela `Nada guardado ainda...`
- **Boot 2 (fechar e reabrir no mesmo perfil isolado):**
  - `studyReviewToday()`: erro `undefined is not an object (evaluating 'statsCore.dayNumber')`
  - UI: aba `Caderno 0`, tela `Nada guardado ainda...`

## Causa raiz no código

1. Em `summa-nativo/tauri/casca-real/shim-boot.mjs`, `obterEstudoB7()` fazia cache permanente da instância `estudoB7` na primeira chamada (`if (estudoB7) return estudoB7;`), mesmo quando `globalThis.__summaB7` ainda não havia sido publicado por `casca-real/nucleos-casca.mjs`:
   - `nucleosB7()` devolvia `{ nucleos: {}, ajudantes: {} }`.
   - `criarMetodosEstudo(...)` (`summa-nativo/tauri/casca-real/estudo-shim.mjs:158-171`) desestruturava `reviewCore`, `statsCore`, `scheduleCore`, `kindCore`, `annotCore`, `searchCore` e `noHintsCore` como `undefined`.
   - Mesmo após `nucleos-casca.mjs` publicar `globalThis.__summaB7`, `obterEstudoB7()` continuava retornando a instância envenenada pelo resto da vida da janela.
2. O gatilho no boot real do porte vinha de `emitirCicloEstudo` (`shim-boot.mjs:10659-10669`), acionado por `DOMContentLoaded` (`acompanharCicloEstudo`) ou pelo evento Tauri `casca-estudo-ciclo` antes de o bundle ESM do renderer concluir a publicação de `globalThis.__summaB7`. Como `emitirCicloEstudo` engolia o erro em `.catch(() => {})`, a falha inicial passava despercebida, mas deixava `estudoB7` permanentemente quebrado para `init()` (`enriquecerB7`), `reviewSave` e `studyReviewToday`.
3. O teste anterior `tests/casca-revisao-vazia-porte.test.mjs` não detectava a corrida porque atribuía `globalThis.__summaB7 = { nucleos, ajudantes }` manualmente antes de disparar `DOMContentLoaded`.

## Correção mínima

Arquivos alterados:

- `summa-nativo/tauri/casca-real/shim-boot.mjs`:
  - `obterEstudoB7()` passa a rastrear `estudoB7ComNucleos = Boolean(globalThis.__summaB7?.nucleos?.review)` e reconstrói `estudoB7` assim que os núcleos Bend estiverem publicados, em vez de reutilizar permanentemente um cache criado com núcleos vazios.
  - `emitirCicloEstudo` retorna cedo (`Promise.resolve()`) enquanto `!globalThis.__summaB7?.nucleos?.studystats`.
- `summa-nativo/tauri/casca.html`:
  - Regenerado via `node scripts/gerar-shim-casca.mjs` (segunda passada confirmou `shim inalterado`).
- `summa-nativo/tauri/tests/casca-caderno-pergunta-persistencia.test.mjs`:
  - Novo teste de regressão cobrindo os dois gatilhos antes de `__summaB7` (`DOMContentLoaded` e `casca-estudo-ciclo`), gravação em `estudo/review.json` e recarga em um segundo boot (`init().review` e `studyReviewToday()`).

## Evidência do teste de regressão (falha antes, passa depois)

Comando:

```sh
cd summa-nativo/tauri && node --test tests/casca-caderno-pergunta-persistencia.test.mjs
```

- **Antes da correção:** `2 fail / 0 pass` — ambos os cenários falham com:
  ```text
  TypeError [Error]: Cannot read properties of undefined (reading 'maxItems')
      at normalizarListaReview (casca-real/estudo-shim.mjs:535:38)
      at lerItensReview (casca-real/estudo-shim.mjs:557:12)
      at async reviewSaveOp (casca-real/estudo-shim.mjs:573:19)
  ```
- **Depois da correção:** `2 pass / 0 fail` (e `tests/casca-revisao-vazia-porte.test.mjs` segue passando: `3 pass / 0 fail`).

## Verificação no app Tauri real no Linux (depois da correção)

Após `npm run build` e `npx tauri build --debug --no-bundle`, executando o mesmo fluxo sintético no binário real sob `xvfb-run -a` + `tauri-driver`:

- **Boot 1 (salvar):**
  - `studyReviewToday()` antes: `count=0`, `err=null`
  - `reviewSave({ mode: 'add', ... })`: `count=1`, `err=null`
  - Disco (`estudo/review.json`): gravado com 1 item (`Questao sintetica: quanto e 2 + 2?`)
  - `studyReviewToday()` depois: `count=1`, `err=null`
  - UI: aba `Caderno 1` exibindo `Para hoje 1 de 1 ... Questao sintetica: quanto e 2 + 2?`
- **Boot 2 (fechar e reabrir no mesmo perfil isolado):**
  - `studyReviewToday()`: `count=1`, `err=null`
  - UI: aba `Caderno 1` exibindo `Para hoje 1 de 1 ... Questao sintetica: quanto e 2 + 2?`

## Suítes executadas no Linux

```sh
cd summa-nativo/tauri
npm test && npm run check && npm run verify:fidelidade && npm run test:parity && npm run test:proof
```

- `npm test`: `2243 tests`, `2238 pass`, `0 fail` (5 skipped pré-existentes)
- `npm run check`: ok (`verificar-sintaxe.mjs` + `guarda-sementes.mjs`)
- `npm run verify:fidelidade`: ok (`673 arquivos conferem com desk/src v1.5.3`)
- `npm run test:parity`: ok (`3 verificadores de paridade ok`)
- `npm run test:proof`: ignorado neste ambiente (`bend não encontrado`)

## Não testado nesta sessão

- Reprodução e verificação no Windows e no macOS (cobertas por sessões dedicadas desta rodada).
- Provas Bend (`bend` não instalado nesta VM Linux).
