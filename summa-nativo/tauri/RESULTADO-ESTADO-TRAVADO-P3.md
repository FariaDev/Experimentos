# RESULTADO — phone/acessibilidade no contrato do estado travado + doc de captura (estado-travado-p3)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/estado-travado-p3`, branch
`t3/estado-travado-p3`, base `t3/estado-travado-p2` `381f5248`.
Sem build, sem abrir app/fiel, sem recapturar. `casca-real/`, `ESTADO.md`,
`PARIDADE.md`, `scripts/semente-estado-travado.mjs` e tolerâncias/critérios
intocados.

## 1. Adaptador único do metadado multi-dump

`scripts/estado-par-captura.mjs` ganhou o adaptador usado pelos três
comparadores (um metadado por par):

- `caminhoMetadadoDoPar(pasta, chave)` → `<pasta>/estado-<chave>.json`.
- `validarMetadadosDePares([{chave, caminho}])` → valida cada caminho com
  `validarMetadadoPar` e devolve todos os metadados válidos ou a primeira
  recusa no contrato `ERRO_ESTADO_TRAVADO`, nomeando o par e os hashes.
- `validarMetadadosDaPasta(pasta, chaves)` → atalho para os comparadores de
  pasta fixa.
- `linhasDoMetadadoPar(meta)` → linhas `estado:`, `hashEstado:`, `hashFiel:`
  e `hashPorte:` para os relatórios.

Cada par tem o metadado combinado
`{estado, hashDeclarado, hashFiel, hashPorte, valido}` gravado no momento da
foto por `gravarEstadoLado` (`fiel` + `porte`). Metadado ausente, ilegível,
com hash divergente ou `valido !== true` faz o comparador sair 1 com
`ERRO_ESTADO_TRAVADO` no stderr, nomeando os dois hashes, antes de ler dumps
ou gerar qualquer saída.

## 2. Comparadores migrados

| Comparador | Pares | Metadados (um por par) | Validação e saída |
|---|---|---|---|
| `scripts/comparar-phonepar.mjs` | 4: `claro-popover`, `claro-pagina`, `escuro-popover`, `escuro-pagina` | `capturas-phone-par-estrutural/estado-<tema>-<estado>.json` | valida os 4 antes de ler dumps; inválido não grava `*-estrutural.txt` nem `resumo.json`; válido imprime as 4 linhas em cada relatório, no stdout e em `pares[].estadoTravado` do `resumo.json`. Aceita `[pasta]` opcional. |
| `scripts/comparar-phone-sonda-fonte.mjs` | 2: `claro`, `escuro` | `capturas-phone-sonda-fonte/estado-<tema>.json` | valida os 2 antes de ler medições; inválido não grava `comparacao.txt`; válido imprime as 4 linhas em cada bloco `== <tema> ==` e no stdout. Aceita `[pasta]` opcional. |
| `scripts/comparar-acessmac.mjs` | 1 par por chamada (`<dir-fiel> <dir-porte>`) | `--estado <json>` ou `ESTADO_PAR_METADADOS` (um arquivo por tema, ex. `medidas/estado-claro.json`) | valida antes de ler `resumo.json`/`tabs-*.json`; inválido não imprime `ok:`/`RESULTADO:`; válido imprime as 4 linhas no stdout. |

## 3. Capturas que alimentam os comparadores

Todas passaram a montar o preset compartilhado `mesa-limpa` com
`montarEstadoTravado` e a gravar o metadado do lado no momento da foto com
`gravarEstadoLado`:

- `scripts/capturar-153-phonepar.mjs` (fiel) e
  `scripts/provar-tauri-phonepar.mjs` (porte): `mesa-limpa`, curso
  `curso-b1` / `Estudo (B.1)`, bounds `20/40/1191×763`, instante
  `SUMMA_INSTANTE_ESTADO_MS` ou `INSTANTE_CONGELADO_MS`; fiel mantém
  `desk-ui.json {sidebarWidth:392}` e `LEARNING_DESK_RUNTIME`/`OPENCODE`.
  Metadado por fase/tema em `capturas-phone-par-estrutural/estado-<tema>-<fase>.json`.
- `scripts/capturar-153-phone-sonda-fonte.mjs` (fiel) e
  `scripts/provar-tauri-phone-sonda-fonte.mjs` (porte): mesmo estado
  `mesa-limpa`/bounds/instante; metadado por tema em
  `capturas-phone-sonda-fonte/estado-<tema>.json`.
- `scripts/provar-ax-mac.mjs`: monta `mesa-limpa` no lado pedido (`fiel` ou
  `porte`), curso `curso-b9` / `Curso sintético B9`, bounds
  `80/80/1100×700`, `passivityNotice` nos dois lados; grava o metadado em
  `<pai-da-saida>/estado-<tema>.json` (ou `--estado <json>`) antes de
  `resumo.json`. `semearRuntime` de `medir-acessibilidade-mac.mjs` ficou
  como estava (usado por `provar-foco-lateral-mac.mjs` e pelo teste do módulo).

## 4. Documentação

`CAPTURAS-MULTIPLATAFORMA.md` atualizado:

- seção Comparar com `--estado estado-claro.json` (e
  `ESTADO_PAR_METADADOS`) em todos os comandos macOS/Linux e PowerShell;
- contrato do metadado, recusa `ERRO_ESTADO_TRAVADO` sem saída e linhas de
  hash impressas no relatório/JSON;
- tabela de erros com `ERRO_ESTADO_TRAVADO`;
- seção nova "Pares de phone e acessibilidade (um metadado por par)" com os
  comandos copiáveis de captura e comparação dos três pares e os caminhos
  dos metadados;
- fluxo do Devin passa a exigir o metadado no passo de comparação.

Nenhum outro doc de captura vigente cita esses comandos; os `RESULTADO-*`
históricos não foram alterados.

## 5. Testes e vermelho/verde

Novo `tests/comparadores-multidump.test.mjs` (7 testes comportamentais sem
app, via processo filho e pasta temporária):

- para cada um dos três comparadores: par válido passa e imprime o hash;
  par com hash diferente falha com `ERRO_ESTADO_TRAVADO` nomeando os dois
  hashes e sem gerar saída; `comparar-acessmac` também cobre metadado
  ausente.

Vermelho/verde reais:

- Vermelho (ambiente): primeira rodada dirigida antes de o `rsync` de
  `node_modules` terminar → `tests 22 / pass 21 / fail 1` (`comparar-capturas.test.mjs`
  não achou `pngjs/index.js`; não foi critério alterado).
- Verde dirigido depois do `rsync`: `node --test
  tests/comparar-capturas.test.mjs tests/comparadores-multidump.test.mjs
  tests/estado-par-captura.test.mjs` → `tests 21 / suites 1 / pass 21 /
  fail 0 / skipped 0`.
- Verde final do gate completo em bash (`bash -c 'npm test'`):
  `tests 1047 / suites 9 / pass 1044 / fail 0 / cancelled 0 / skipped 3 /
  todo 0` (EXIT 0).
- `npm run check` → `check: sintaxe ok em 402 arquivos.`
- `npm run verify:fidelidade` → `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`

## 6. Lacunas

- **Capturas históricas sem metadado**: os arquivos já versionados em
  `capturas-phone-par-estrutural/`, `capturas-phone-sonda-fonte/` e
  `capturas-prova-acessibilidade-mac/medidas/` não têm
  `estado-*.json`; os comparadores agora recusam esses pares até a
  recaptura com os scripts migrados (pedido não pedia recapturar).
- **Sem app/build**: nenhum hash pós-boot real foi exercitado. Na recaptura
  validar se o app atualiza campos projetados (timer de `study-stats`,
  `preview` de `tutor-sessoes`, etc.) antes de `gravarEstadoLado`; se
  atualizar, a conferência falha nomeando os hashes como no contrato.
- **Instante congelado**: os scripts de phone passaram a usar
  `INSTANTE_CONGELADO_MS` por padrão (`SUMMA_INSTANTE_ESTADO_MS`
  sobrescreve), como os pares da p2; o rótulo da sessão sintética passa a
  derivar desse instante em vez do relógio do dia.
- **Captura genérica CDP/WebDriver**: `capturar-153-cdp.mjs` e
  `capturar-tauri-webdriver.mjs` ainda não gravam metadado; o
  `--estado` do `comparar-capturas.mjs` precisa vir de um par que use
  `gravarEstadoLado` ou de um JSON no contrato. Documentado na doc.
- **`provar-foco-lateral-mac.mjs` / `semearRuntime`**: continuam com a
  semente antiga de mesa limpa (fora do comparador `comparar-acessmac`).
- **Residual conhecido do phonepar**: 1 `CAIXA>1px` por tema no popover
  segue como diferença de motor provada; nenhuma tolerância ou critério
  foi mudado. Os testes novos usam fixtures mínimas sem residual para
  provar o contrato de hash.
