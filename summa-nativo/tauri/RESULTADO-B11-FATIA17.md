# RESULTADO B.11 — Fatia 17: CI Windows verde + verificadores 1:1

Fecha a paridade de verificadores do porte Tauri com a 1.5.3 e corrige as
falhas reais do run 48835393844 (commit `f867af8`, que pôs `npm test` no CI:
verde em Linux/macOS, vermelho no Windows). Nenhum assert foi afrouxado:
as correções são de especificador de import e de fim de linha nos testes.

Commits desta fatia (sem push, sem trailer; branch do worktree
`t3/summa-b11-fatia17-paridade`, integração na `summa-nativo/fase-1` é do
orquestrador):

- `443be10` — Parte 1: portabilidade Windows dos testes.
- `ade52d6` — Parte 2: verificadores de fidelidade/provas/paridade/sintaxe
  + scripts npm + passos aditivos no CI.
- este RESULTADO (commit seguinte).

## 1. Parte 1 — CI Windows verde (run 48835393844)

### `not ok 132 — B8#9: gating por concessão espelha mesaTools`

- Causa: `tests/casca-mesa-b11.test.mjs` importava a cópia temporária por
  caminho absoluto cru — `await import(path.join(dir, 'mesa-mcp.mjs'))`.
  No Windows isso é `D:\...`, e o ESM exige URL: "On Windows, absolute
  paths must be valid file:// URLs. Received protocol 'c:'" (log do run).
- Correção: `tests/casca-mesa-b11.test.mjs:166` —
  `await import(pathToFileURL(path.join(dir, 'mesa-mcp.mjs')).href)`
  (import de `pathToFileURL` em `:14`, mesmo padrão já usado em
  `tests/casca-b11-fatia3.test.mjs:25`). Resolve porque o especificador
  vira `file:///D:/...`, válido nas três plataformas.

### `not ok 16 — casca-prova-fake-b11f6` e os `integração`/`turno de verdade`

- Causa: o mesmo defeito, quatro vezes. Os testes montam
  `caminhoFake = path.join(RAIZ, 'testes-fakes', 'fake-opencode.mjs')`
  (caminho correto — o arquivo existe e o Linux/macOS passaram) e fazem
  `await import(caminhoFake)`; no Windows o import rejeita antes de abrir
  o arquivo, o `.catch` converte em "fake-opencode.mjs não achado em
  D:\a\...\testes-fakes\fake-opencode.mjs", e no `casca-prova-fake-b11f6`
  o import é de topo (`:15`), derrubando o arquivo inteiro (`not ok 16`).
- Correção nos quatro sítios, só o especificador:
  `tests/casca-tutor.test.mjs:86`, `tests/casca-tutor-b8.test.mjs:100`,
  `tests/casca-tutor-b11.test.mjs:192`,
  `tests/casca-prova-fake-b11f6.test.mjs:15` —
  `await import(pathToFileURL(caminhoFake).href)` (import em
  `casca-tutor.test.mjs:11`, `casca-tutor-b8.test.mjs:8`,
  `casca-tutor-b11.test.mjs:21`, `casca-prova-fake-b11f6.test.mjs:11`).
  A mensagem de "não achado" segue nomeando o caminho esperado sobre
  `SUMMA_NATIVO_FAKE_OPENCODE`; muda só a forma que o Node aceita.

### `not ok 142 — bloco do shim no casca.html compila como script clássico`

- Causa: confirmada no código. `tests/casca-shim-bloco.test.mjs:20`
  procura `'<script>\n/* Shim'` no `casca.html` lido cru; o checkout
  Windows (sem `.gitattributes` no repo) converte o arquivo para CRLF e o
  marcador com `\n` some — "bloco do shim não achado no casca.html". O
  gerador já sabia do problema: `scripts/gerar-shim-casca.mjs` lê tudo por
  `lerNormalizado` (CRLF→LF) desde a correção anterior do job windows.
- Correção: normalizar na leitura do teste, espelhando o gerador —
  `tests/casca-shim-bloco.test.mjs:19` troca CRLF por LF antes da busca.
  A asserção (bloco presente e compilável como script clássico) é a mesma.
- Simulação local da condição Windows: converti o `casca.html` para CRLF
  inteiro, rodei só este teste (1 pass) e restaurei o arquivo byte a byte
  (`git status` limpo nele). Sem a correção, o `indexOf` falha igualzinho
  ao log.

### `.gitattributes` novo (defesa do checkout)

- `summa-nativo/tauri/.gitattributes` força `eol=lf` em `casca-real/src/**`,
  `casca-real/*.mjs`, `casca.html` e `scripts/provas-bend/**` (a mesma
  política do repo fiel, `* text=auto eol=lf` + binários), para o checkout
  Windows do CI nascer LF em vez de depender de normalização em leitura.
  Vale a partir do próximo checkout (o CI é sempre checkout novo).

### O que só o CI prova (Parte 1)

O `npm test` local (macOS) está verde (§4), mas a prova do Windows é o
próximo run: passos "Testes npm" nos três sistemas e, agora, os passos
novos da Parte 2. Build Tauri não foi rodado nesta fatia (só Node), como
pedido — o CI continua sendo a prova de Windows/Linux de instalador.

## 2. Parte 2 — verificadores 1:1 (fiel × porte)

O fiel (1.5.3) expõe em `desk/package.json:15-24`: `check` → `:15`,
`test:proof` → `:19`, `test:parity` → `:20`, `verify:bend` → `:23`,
`verify:flow` → `:24`. Não há verificador "tear" na 1.5.3 — nada foi
inventado. Cada verificador fiel foi lido antes de espelhar.

### a) Fidelidade do renderer — `verify:fidelidade` (novo)

- Fiel: `core/verify.mjs:67-92` hasheia os `*.core.js` gerados, regenera
  com bun (`:82`) e falha se qualquer byte mudar (`:88-92`) — a perna de
  reprodutibilidade do portão estrito.
- Porte: o que se copia não é rebuild, é a árvore. `scripts/verificar-
  fidelidade-renderer.mjs` hasheia os 673 arquivos de `casca-real/src/`
  (`impressaoDe` em `:24`, varredura em `:30`) contra
  `scripts/manifesto-fidelidade-renderer.json` (sha256+bytes por arquivo,
  gerado de `/tmp/summa-nativo-ref/desk/src`, somente leitura) e falha
  nomeando cada divergência: byte trocado (`:70`), sumido (`:65`), extra
  (`:74`). Roda sem a cópia de referência — o manifesto a substitui.
  `[alvo] [manifesto]` por argumento é a superfície do teste
  (`tests/verificar-fidelidade.test.mjs`, 3 casos: ok, byte trocado, some+extra).
- Na fatia, `diff -rq` fiel×porte já era vazio (673=673): o verificador
  nasce verde e fica como a trava da próxima cópia.

### b) Provas Bend — `test:proof` (novo)

- Fiel: `core/proof.mjs` faz a varredura anti-escape (`:10-14`, regras de
  `core/unsafe-scan.mjs`: `@unsafe`, def estrangeira, import por string),
  roda `bend PROOF.bend` com `BEND_NO_TELEMETRY=1` (`:15-20`), sem bend
  avisa "provas ignoradas" e sai 0 (`:21-24`) e com bend sai com o status
  dele (`:27`). É o portão tolerante (o estrito é o `verify:bend`).
- Porte: `scripts/verificar-provas-bend.mjs` espelha as três pernas na
  ordem — varredura com as mesmas três regras (`REGRAS_UNSAFE` em `:30`,
  `varreduraUnsafe` em `:52`), guarda de deriva própria do porte
  (artefato `generated/<módulo>.core.js` sem `<módulo>.bend` vendored
  reprova, `:88-90`) e o `bend` com o mesmo `ENOENT`→0 (`:98-101`) e
  atravessamento de status (`:104-107`).
- Fontes: o porte carrega só os artefatos (`casca-real/src/generated/
  *.core.js`, 75), mas a prova fiel é sobre as fontes Bend. Vendorei a
  cópia byte a byte de `core/` da 1.5.3 em `scripts/provas-bend/`
  (233 arquivos: 79 `.bend` de topo + 77 `laws/` + 77 `proofs/`;
  conferido com `diff -rq`/`cmp` contra a origem somente-leitura).
  Notas fiéis preservadas: `fold`/`search` têm prova importada no
  `PROOF.bend` (`core/PROOF.bend:20,22`) sem artefato gerado (sem entry
  em `core/build.mjs`), e `rodadasemdicas`/`sessionhandoff` têm artefato
  (entries em `core/build.mjs:38,68`) com proof vendored mas fora dos
  imports do `PROOF.bend` — lacuna do fiel, copiada como está, não
  corrigida aqui. A guarda de deriva cobre o sentido que importa ao
  porte: artefato novo sem fonte vendored = prova velha.
- Teste do verificador: `tests/verificar-provas.test.mjs` (4 casos:
  escape reprova sem bend, órfão reprova, bend ausente sai 0, bend falso
  nomeado verde/vermelho atravessa status; o falso é shell script, pulado
  no Windows).

### c) Paridade — `test:parity` (novo)

- Fiel: `desk/tests/parity.mjs` varre `tests/*-parity.mjs` (`:13`), roda
  cada um com cwd na raiz do app (`:27`) e trata saída 77 como pulo
  (`SKIP` em `:22`, `:29`). Os verificadores comparam referência antiga
  inline × núcleo Bend gerado e saem ≠0 na divergência.
- Porte: `tests/parity.mjs` é cópia do runner fiel (byte a byte) e os
  aplicáveis foram copiados para `tests/` com só o caminho ajustado
  (`../src/...` → `../casca-real/src/...`, mais a menção "pasta tauri" no
  cabeçalho); a lógica comparada é a mesma:
  - `tests/cores-parity.mjs` — `courses`/`study` (60.000 comparações).
  - `tests/find-parity.mjs` — busca no PDF (20.000 comparações).
  - `tests/worklog-parity.mjs` — roteiro determinístico do worklog; como
    no fiel, imprime o JSON da projeção (ver DECISÃO nº 5).
  - `tests/worklog-history-parity.test.mjs` — não é `*-parity.mjs` puro:
    no fiel roda dentro do `npm test` (`tests/*.test.mjs`); copiado com o
    mesmo destino no porte, importa `casca-real/src/worklog/worklog.mjs`
    e `casca-real/src/agents/opencode-events.cjs`, ambos na árvore fiel.
- Não aplicáveis ao porte (DECISÕES nº 2 e nº 3): `state-parity.mjs`
  (`require('../state-adapter.cjs')` em `desk/tests/state-parity.mjs:17`)
  e `freeworkspaces-parity.mjs` (`require('../free-workspaces.cjs')` e
  `require('../material-pdf.cjs')` em `:9-10`) comparam o host CJS do
  processo main do Electron — arquivos fora de `desk/src/` que o porte
  não carrega (o host aqui é Rust/shim). Sem o host, não há o que
  comparar sem inventar um adaptador novo.

### d) Syntax check — `check` (novo)

- Fiel: `desk/tests/syntax-check.mjs` compila sem executar
  (`parseSyntax` em `:20`: vm.Script no `.cjs` com o embrulho para
  `return` no topo, SourceTextModule no resto; coleta em `:50`;
  relança com `--experimental-vm-modules` em `:65`).
- Porte: `scripts/verificar-sintaxe.mjs` espelha o parse (`:23`), a
  coleta (`:37`) e o relançamento (`:67`), com escopo adaptado ao que o
  porte mantém: raiz, `scripts/` (recursivo), `tests/`, `testes-fakes/`,
  `testes-janela/`, `updater-teste/`, `src/` (recursivo) e shims soltos
  de `casca-real/` — a subárvore `casca-real/src/` fica com a fidelidade
  (a) e com o check do próprio fiel. Diferença consciente: sem workers
  (o fiel paraleliza ~1,5 mil arquivos; aqui o parse em processo cobre
  137 arquivos em menos de um segundo). Teste em
  `tests/verificar-sintaxe.test.mjs` (2 casos, árvore temporária).

### Scripts npm e CI

- `package.json:17-20` (só aditivo): `verify:fidelidade`, `test:proof`,
  `test:parity`, `check` — as chaves do fiel (`desk/package.json:15,19,20`;
  o `verify:bend` estrito vira `verify:fidelidade`+`test:proof`, ver
  DECISÃO nº 1).
- Workflow: dois passos aditivos depois de "Testes npm"
  (`.github/workflows/summa-nativo-tauri-builds.yml:103` —
  fidelidade+sintaxe+paridade; `:112` — provas Bend, que no runner sem
  bend sai 0 avisando, como no fiel). YAML validado localmente (ruby).

## 3. DECISÕES numeradas (o que não tem equivalente 1:1)

1. **`verify:bend` estrito não portado como portão único.** O fiel exige
   bun+bend e pin de toolchain (`core/verify.mjs:28,35,39,50-60`,
   `core/toolchain.json`: bend 2.0.39 + plugin sha256 + bun 1.4.2),
   regenera com bun e reprova qualquer byte mudado. O porte não compila
   Bend nem tem bun no fluxo: as pernas têm equivalente separado —
   identidade/reprodutibilidade vira `verify:fidelidade` (byte contra o
   manifesto da tag) e provas viram `test:proof` tolerante como o fiel.
   O pin de versão não foi copiado porque não há compilação a pinar;
   quem rebuildar é o fiel, e o manifesto detecta o artefato novo.
2. **`state-parity` não aplicável.** Compara `desk/state-adapter.cjs`
   (host main CJS, fora de `desk/src/`) × `state.core.js`. O porte não
   carrega esse host (estado é Rust/shim); portar exigiria um adaptador
   novo só para o teste — fora do escopo só-Node desta fatia.
3. **`freeworkspaces-parity` não aplicável.** Compara
   `desk/free-workspaces.cjs` + `desk/material-pdf.cjs` (hosts main CJS)
   × `freeworkspaces.core.js`. Mesma razão da nº 2: o porte não carrega
   esses hosts.
4. **`verify:flow` não portado.** O fiel abre o app Electron real via
   Playwright contra o harness de testes de janela
   (`desk/scripts/verify-flow.mts:22,30` — `ElectronApplication`).
   O equivalente do porte já existe e não é Node puro: `test:janela`
   (`testes-janela/executar.mjs`, fluxo em janela Tauri real). Esta
   fatia é só-Node por instrução; nada foi simulado no lugar.
5. **`worklog-parity` mantém a semântica fiel de snapshot impresso.**
   No fiel ele só imprime a projeção JSON (a comparação era contra um
   snapshot da implementação antiga em `$TMPDIR`, artefato da migração,
   inexistente hoje). O porte roda igual (importa e projeta, sai 0);
   inventar um assert novo mudaria o verificador copiado.

## 4. Saídas reais (máquina local, macOS)

`npm ci` limpo; `npm test` completo antes (só Parte 1) e depois (tudo):

```
ℹ tests 185 / pass 185 / fail 0   (baseline da Parte 1, 10,9s)
ℹ tests 197 / pass 197 / fail 0   (final: +3 fidelidade, +4 provas,
                                   +2 sintaxe, +3 history-parity)
```

Cada verificador novo, via npm:

```
$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).

$ npm run check
check: sintaxe ok em 137 arquivos.

$ npm run test:parity
CORES PASSED (60000 comparações em 20000 casos)
parity ok cores-parity.mjs (0.2s)
FIND PASSED (20000 comparações em 20000 casos)
parity ok find-parity.mjs (0.1s)
parity ok worklog-parity.mjs (0.1s)
test:parity: 3 verificadores de paridade ok.

$ npm run test:proof        (bend local presente)
ALL PROOFS CHECK
Use --verdict for mathematical validity.
test:proof: ok — provas verdes (77 módulos vendored, 75 artefatos conferidos).

$ BEND_BIN=/inexistente/bend-fatia17 npm run test:proof
bend não encontrado; provas ignoradas (instale: https://bend-lang.com)   (exit 0)
```

Simulação CRLF da Parte 1 (arquivo único, restaurado depois):
`casca-shim-bloco` 1 pass sobre o `casca.html` convertido para CRLF.

## 5. Fechamento desta fatia

- `df -h .` na escrita: 47 GiB livres (228 GiB, 77% usado).
- Nenhum build Tauri rodado (só Node, como pedido); nenhum processo
  desta fatia vivo ao fim; árvore limpa após o commit deste arquivo.
- Pendente só no CI: o run verde completo nos três sistemas (testes +
  verificadores novos + builds), que é a prova definitiva do Windows.

