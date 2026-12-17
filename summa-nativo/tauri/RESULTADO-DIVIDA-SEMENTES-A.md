# RESULTADO — dívida B de sementes, lote A (divida-sementes-a)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/divida-sementes-a`, branch
`t3/divida-sementes-a`, base `t3/guarda-sementes-ci` `04f5b62e`. Sem build, sem
abrir app/fiel, sem recapturar; `ESTADO.md`, `PARIDADE.md`, `casca-real/` e
scripts fora do lote intocados; sem push, sem stash, sem subagentes, sem trailer.

## 1. Por arquivo: o que saiu e onde ficou

Todos os presets/funções novos moram em `scripts/semente-estado-travado.mjs`
(499 linhas, sem `Date.now()`; instante recebido por `instanteMs`, default
`INSTANTE_CONGELADO_MS`). Nenhum preset existente de `montarEstadoTravado` foi
reusado porque todos gravam lojas/`studyPlan`/`estado.json` que estes roteiros
legados não gravavam — reusá-los mudaria os bytes do disco.

| Arquivo | Semente que saiu | Preset/função usada | Entrada da allowlist removida |
|---|---|---|---|
| `scripts/capturar-153-b3.mjs` | `semearRuntime()` (dirs, cópia do PDF, config/desk 2 espaços, sessão nativa via `conversations.cjs`) | `montarRuntimeEstudoB1({raiz, tema, pdfOrigem, pdfObrigatorio: true, criarSessao})` | `semearRuntime` |
| `scripts/capturar-153-b4.mjs` | `semearRuntime()` (mesmo seed da B.3, conversas de `Summa153.app`) | `montarRuntimeEstudoB1({raiz, tema, pdfOrigem, pdfObrigatorio: true, criarSessao})` | `semearRuntime` |
| `scripts/capturar-153-b5.mjs` | `semearRuntime()` (early return com `desk.json` existente, config chat, painel vazio, `pdfs: []`) | `montarRuntimeEstudoB1Chat({raiz, tema, criarSessao})` | `semearRuntime` |
| `scripts/capturar-153-b6.mjs` | `semearRuntime()` (config/desk com `idioma` pt/en, PDF opcional) | `montarRuntimeEstudoB1({raiz, tema, idioma, pdfOrigem, criarSessao})` | `semearRuntime` |
| `scripts/capturar-153-b9.mjs` | bloco inline + `pdfMinimo()` + `deskSeed` (curso-b9, config/desk, PDF sintético e `soltado-b9.pdf`, `releaseNotesSeen`, `bounds` no cenário janela) | `montarRuntimeEstudoB9({raiz, base, tema, cenario, criarSessao})` | `deskSeed` |
| `scripts/capturar-153-g4.mjs` | `semearRuntime()` (limpa runtime, config/desk com `releaseNotesSeen` 1.4.0/1.5.3) | `montarRuntimeEstudoB1({raiz, tema, pdfOrigem, limparRaiz: true, releaseNotesSeen, criarSessao})` | `semearRuntime` |
| `scripts/provar-tauri-b6.mjs` | bloco inline de PDF em `dados/`, `janela-limites.json`+`estado.json` do virgem e `if/else` do config (espelho `desk→estado` ou config/estado mínimo) | `prepararPdfPorteB6`, `montarRuntimeVirgemPorteB6`, `montarRuntimeConfigPorteB6` | `(nível do módulo)` |
| `scripts/provar-tauri-b8.mjs` | `resetarSemente()` e cópia inline inicial do runtime B.7 | `prepararRuntimeB7Porte({origem, destino, forcar})` | `(nível do módulo)` e `resetarSemente` (2) |
| `scripts/provar-tauri-g4.mjs` | `semear()` (cópia do runtime fiel + espelho `desk.json→estado.json` 2 espaços) | `montarEspelhoPorteG4({origem, destino, tema, cenario})` | `semear` |

Os chamadores continuam passando `criarSessao` com o mesmo
`createRequire(.../src/agents/conversations.cjs).createNativeConversation` de
antes (o callback só é invocado depois das checagens/escritas na mesma ordem;
na B.5 o early return continua antes de carregar o módulo de conversas). Sem
callback, o módulo grava descritor determinístico com `UUID_SESSAO_SINTETICA`
e `started = instanteMs` (coberto por teste).

## 2. Prova byte a byte e mesmo hash

Fixtures geradas **antes** da mudança executando o código antigo de cada um dos
9 scripts (sessão de conversas substituída por fake determinístico de mesmo
formato e PDF de teste pequeno):
`tests/fixtures/divida-sementes-a/fixtures.json` (19 casos).

Teste comportamental novo: `tests/divida-sementes-a.test.mjs` (7 testes,
todos verdes). Ele confere, contra as fixtures, o conjunto de diretórios, o
conjunto de arquivos e o conteúdo byte a byte (normalizando apenas os caminhos
absolutos temporários `<RAIZ>/<BASE>/<ORIGEM>`):

- B.3 claro, B.4 escuro, B.6 claro/pt e escuro/en (inclusive sem PDF origem),
  G4 claro/novidades e escuro/paleta (inclusive `limparRaiz`);
- B.5 claro e o early return sem reescrever `desk.json`;
- B.9 novidades/claro e janela/escuro + `soltado-b9.pdf`;
- porte B.6 virgem (largura 1100), config mínimo (escuro) e config com
  `B6_SEED_ORIGEM` (com e sem `desk.json` na origem);
- porte B.8 reset, cópia inicial e preservação quando já existe semente; erro
  de origem ausente;
- porte G4 novidades/escuro e paleta/claro;
- mesma data/hash nos dois lados do par: espelho B.6 (`desk` × `estado` com
  `hashEstadoDados` iguais) e G4 (fiel `desk.json` × porte `estado.json`,
  projeção de dados sem tema com `hashEstadoDados` iguais);
- `instanteMs` altera o `started` da sessão determinística sem callback.

`tests/casca-estrutural.test.mjs`: a asserção de locale do config B.6 passou a
conferir `uiLanguage: 'pt-BR'` no módulo travado e a chamada
`montarRuntimeConfigPorteB6(` no roteiro; os critérios de spawn (`LC_ALL`,
`ARGV_LANGUAGES`) ficaram iguais.

## 3. Allowlist

`scripts/guarda-sementes-allowlist.json`: **112 → 102 entradas** (10 removidas:
`capturar-153-b3/b4/b5/b6/g4 semearRuntime`, `capturar-153-b9 deskSeed`,
`provar-tauri-b6 (nível do módulo)`, `provar-tauri-b8 (nível do módulo)` +
`resetarSemente`, `provar-tauri-g4 semear`). Nenhuma entrada nova; o check não
acusou órfãs.

## 4. Gates

- `npm test` inteiro em bash (após a última edição):
  `tests 1059 / suites 9 / pass 1056 / fail 0 / cancelled 0 / skipped 3 / todo 0`,
  `duration_ms 97995.256291`, exit 0.
- `npm run check` (inclui `guarda-sementes`):
  `check: sintaxe ok em 403 arquivos.` e
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs; 102 entrada(s) na allowlist conferem; 77 declarações no módulo travado.`,
  exit 0.
- `npm run verify:fidelidade`:
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`,
  exit 0.

## 5. Lacunas

- Sem build/abertura do app/fiel/recaptura (por pedido): os 9 roteiros reais
  não foram executados contra Electron/Tauri; a prova é de módulo + fixtures do
  código antigo. O descritor da sessão nos roteiros reais continua vindo do
  `conversations.cjs` do app copiado (UUID/`Date.now()` aleatórios como antes),
  então o byte a byte dele só é fixado no teste pelo fake determinístico; o
  fallback determinístico do módulo foi testado à parte.
- Pares com os dois lados no lote (B.6/config e G4) tiveram o mesmo dado/hash
  de dados conferido; B.3/B.4/B.5/B.9 não têm `provar-tauri-*` no lote e B.8
  não tem `capturar-153-b8` no lote — para esses a prova é a fixture byte a
  byte. Os lados porte B.6/G4 continuam copiando o runtime fiel (mesma semente)
  em vez de recriá-lo, como antes.
- Não foi ligado metadado/hash de estado no comparador destes roteiros (fica
  para a recaptura da parte 1; fora do escopo desta fatia).
- A allowlist ainda guarda 102 entradas de dívida B de outros scripts.
- O fixture usa PDF sintético pequeno (não o `sintetico-1000.pdf` de 1000
  páginas) e compara caminhos normalizados; nada foi rodado em Windows/Linux
  neste ambiente (só macOS; CI cobre os três SOs no `npm test`).
