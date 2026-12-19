# RESULTADO — dívida B de sementes, lote E (divida-sementes-e)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/sementes-modulo`, branch
`t3/divida-sementes-e`, base `t3/sementes-modulo` `61cfde5e`. Sem build, sem
abrir app/fiel, sem recapturar; `ESTADO.md`, `PARIDADE.md`, `casca-real/`,
`package.json`/lock intocados; `node_modules` é symlink (não rodei
`npm install/ci`); sem push, sem stash, sem subagentes, sem trailer.

## 1. Por arquivo: o que saiu, preset usado e o que ficou bloqueado

O pedido lista 9 arquivos e fala em 11 entradas na allowlist; nas 9 listadas a
allowlist tem **10 entradas** (conferido por script). Das 10, **1 foi migrada**
e **9 foram mantidas na allowlist com nota**, pela regra do Duet citada no
pedido: preservar o disco byte a byte impede o hash igual nos dois lados do par
(o hash de `conferirEstadoTravado` diverge entre fiel e porte; ver §2).

### 1.1 Migrada (1 entrada)

| Arquivo | Entrada removida | O que saiu | Preset usado |
|---|---|---|---|
| `scripts/capturar-fiel-153-opencode-rotulos.mjs` | `semearRuntime` | `function semearRuntime()` inline (mkdir `Estudo (B.1)`, `config.json` indent 2 + `\n`, conversa nativa via `conversations.cjs`, `desk.json`/`estado.json` indent 2 + `\n`); a chamada no topo passou a `presetOpencodeRotulosFiel({runtime, opencodePath, criarSessao})`, mantendo `criarSessao` carregando `./src/agents/conversations.cjs` de `REF_DESK` no mesmo ponto (depois do config, antes do desk/estado). `createRequire` continua importado para o callback. | `presetOpencodeRotulosFiel` em `scripts/estado-travado/presets-opencode.mjs` (41 linhas) |

Arquivos de módulo tocados para o preset novo: `scripts/estado-travado/presets-opencode.mjs`
(criado, só o preset de rótulos; constantes do curso/rótulos), `scripts/estado-travado/MODULO.txt`
(linha explícita `scripts/estado-travado/presets-opencode.mjs`) e
`scripts/semente-estado-travado.mjs` (`export *` do arquivo novo). Nenhum preset
existente foi reordenado ou editado.

### 1.2 Mantidas na allowlist com nota (9 entradas; 4 pares fiel × porte)

Nenhum dos pares abaixo pode ter hash igual nos dois lados sem mudar o que o
script grava no disco, então a semente continua inline e a entrada da allowlist
foi mantida com nota datada (só o campo `motivo` mudou; `caminho`/`simbolo`/`dono`
iguais):

| Par fiel × porte | Arquivos/entradas mantidas | Por que o hash não fecha preservando bytes |
|---|---|---|
| estrutural | `capturar-153-opencode-estrutural.mjs::semearRuntime`; `provar-tauri-opencode-estrutural.mjs::lojaSemeada`, `::semear` | A fiel grava conversa nativa em `desk.session` (projeção `tutorSessoes` com sessão); o porte grava `estudo/tutor-sessoes.json` com `sessions: []` (`tutorSessoes` null) e seleção viva em `modelRecents`/`modelLast`/`selecao`. |
| popover-rolagem | `capturar-153-opencode-popover-rolagem.mjs::semearRuntime`; `provar-tauri-opencode-popover-rolagem.mjs::semear` | Idem: fiel com sessão nativa em `desk.session` × porte com `sessions: []`, `modelRecents: {opencode: ...}`, `modelLast` e `selecao`. |
| catálogo | `provar-fiel-opencode-catalogo.mjs::semearRuntime`; `provar-tauri-opencode-catalogo.mjs::(nível do módulo)` | Fiel com sessão nativa em `desk.session`; porte com `sessions: []` e `selecao: null` em `estudo/tutor-sessoes.json`. |
| real-copia | `provar-fiel-opencode-real-copia.mjs::semearRuntime`; `provar-opencode-real-copia.mjs::(nível do módulo)` | Além da sessão nativa × `sessions: []` com `selecao` do modelo grátis, o `courseId` é diferente por lado (`curso-estudo-b1` na fiel × `curso-opencode-real` no porte) e a fiel ainda tem PDF sintético opcional. |

Nota colocada no `motivo` (resumo): "Mantida na allowlist (regra do Duet, lote
E): preservar o disco byte a byte impede hash igual fiel×porte — [motivo
específico]; a projeção de conferirEstadoTravado diverge (hash ...)."

## 2. Prova comportamental byte a byte e hashes

### 2.1 Preset migrado (`presetOpencodeRotulosFiel`)

Antes de editar o script, gerei `tests/fixtures/semente-estado-travado-e.json`
(`gerado_antes_da_mudanca: true`, base `61cfde5e`) executando o texto antigo
`function semearRuntime()` extraído de `git show HEAD:summa-nativo/tauri/scripts/capturar-fiel-153-opencode-rotulos.mjs`
em `vm`, com stub determinístico de `conversations.createNativeConversation`
(UUID `...0001`, `started: 1797065820000`) e `FAKE_OPENCODE` sintético. A
fixture guarda `dirs` e `arquivos` normalizados (`<RUNTIME>`, `<FAKE>`, `<BASE>`):
`Estudo (B.1)/`, `conversations/`, `config.json`, `desk.json`, `estado.json` e o
descritor da conversa.

`tests/divida-sementes-e.test.mjs` (2 testes, verdes):
- chama `presetOpencodeRotulosFiel` com o mesmo stub e compara diretórios,
  arquivos e conteúdo **byte a byte** com a fixture; confere o retorno (caminho
  da sessão), o objeto entregue ao callback (`{runtime, courseId:
  'curso-rotulos-fiel', engine: 'opencode'}`) e o **mesmo sha256** da árvore
  normalizada (fixture antiga × preset novo, via `hashEstadoDados`);
- opções inválidas falham nomeando recebido e esperado.

### 2.2 Evidência dos pares bloqueados (código antigo, sem alterar disco)

Extraí as funções antigas dos scripts atuais (inalterados) em `vm`, rodei cada
lado em pasta temporária com stub determinístico de sessão e li o hash com
`conferirEstadoTravado` (`nome: 'mesa-limpa'`, só para obter o sha256 da
projeção):

| Lado | Hash da projeção |
|---|---|
| fiel estrutural / popover-rolagem / catálogo (sessão nativa em `desk.session`) | `ed5ea254d2a7519e2dee7d611f6fa71cd673933f3328cb76af51405295eb90c1` |
| porte estrutural / popover-rolagem / catálogo (sessions vazias) | `788c5b9e8f2aed15c7bee8e9da302ba0479f04c080175a5bb0acd607c555d678` |
| fiel real-copia (sem PDF, `curso-estudo-b1`) | `c2fca688f08fcf0887f92dbeaaf349105ff55fcdfbcc3ce8fb554751c2aa97a5` |
| porte real-copia (`curso-opencode-real`, sessions vazias, seleção) | `788c5b9e8f2aed15c7bee8e9da302ba0479f04c080175a5bb0acd607c555d678` |

Igualar os dois lados exigiria mudar arquivos gravados (ex.: inventar sessão no
porte ou remover a sessão da fiel / trocar `courseId`), proibido pelo item 1.

## 3. Allowlist

- Antes: **70 entradas**.
- Removida **1**: `scripts/capturar-fiel-153-opencode-rotulos.mjs::semearRuntime`.
- Depois: **69 entradas**, todas conferindo; as 9 restantes do lote foram
  mantidas e anotadas com a regra do Duet no `motivo`. Nenhuma entrada nova; a
  referência `scripts/guarda-sementes-referencia.txt` não foi editada.

## 4. Gates (saídas reais)

- **`node --test tests/divida-sementes-e.test.mjs tests/guarda-sementes.test.mjs`**:
  `tests 17 / pass 17 / fail 0 / cancelled 0 / skipped 0 / todo 0`,
  `duration_ms 91511.595833`, exit 0.
- **`npm test` inteiro em bash** (após a última edição):
  `tests 1100 / suites 9 / pass 1097 / fail 0 / cancelled 0 / skipped 3 / todo 0`,
  `duration_ms 47314.801667`, exit 0.
- **`npm run check`**:
  `check: sintaxe ok em 414 arquivos.`
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 69 entrada(s) na allowlist conferem; 145 declarações no módulo travado.`
  exit 0.
- **`npm run verify:fidelidade`**:
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
  exit 0.

## 5. Lacunas

- **9 das 10 entradas do lote seguem fora do módulo**, allowlistadas com nota
  (4 pares fiel × porte): preservar os bytes antigos mantém `tutorSessoes`/
  `courseId` divergentes entre os lados; migrar de fato e remover a entrada só
  na recaptura parte 1, quando o estado travado dos dois lados puder ser
  alinhado (mudança de semente, não desta fatia).
- **Contagem do pedido:** o pedido diz "11 entradas", mas as 9 listas têm 10
  entradas na allowlist (`capturar-153-opencode-estrutural` 1,
  `capturar-153-opencode-popover-rolagem` 1, `capturar-fiel-153-opencode-rotulos`
  1, `provar-fiel-opencode-catalogo` 1, `provar-fiel-opencode-real-copia` 1,
  `provar-opencode-real-copia` 1, `provar-tauri-opencode-catalogo` 1,
  `provar-tauri-opencode-estrutural` 2, `provar-tauri-opencode-popover-rolagem`
  1). Não há 11ª entrada nesses arquivos.
- `capturar-fiel-153-opencode-rotulos` não tem par porte no lote; o "mesmo hash
  nos dois lados" foi provado como fixture do código antigo × preset novo.
- Sem build, sem abrir app/fiel e sem recaptura (por pedido): os roteiros reais
  não foram exercitados contra Electron/Tauri; o callback real continua usando
  `conversations.cjs` da cópia da fiel (UUID/`Date.now()` como antes), e o
  teste usa stub determinístico. Os arquivos de módulo (`presets-opencode.mjs`,
  `MODULO.txt`, `semente-estado-travado.mjs`) foram tocados como parte do
  módulo travado; nenhum script de semente fora do lote foi alterado.
- Só macOS local; nada rodado em Windows/Linux.

## 6. Commit

Commit local (sem push) desta fatia; hash relatado na entrega.
