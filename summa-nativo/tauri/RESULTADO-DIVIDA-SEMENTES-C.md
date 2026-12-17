# RESULTADO — dívida B de sementes, lote C (divida-sementes-c)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/divida-sementes-c`, branch
`t3/divida-sementes-c`, base `t3/guarda-sementes-ci` `04f5b62e`.
Sem build, sem abrir app/fiel, sem recapturar, sem push, sem stash, sem
subagentes, sem trailer; `ESTADO.md`, `PARIDADE.md`, `casca-real/` e scripts
fora do lote intocados. `node_modules` copiado com `rsync -a` da fase-1
(layout achatado).

## 1. O que saiu e o que entrou, por arquivo

Nada do módulo travado acima do fim foi reordenado ou editado: os presets
novos foram acrescentados no fim de `scripts/semente-estado-travado.mjs`
(498 → 893 linhas; +29 declarações, 53 → 82 no módulo). Todos os presets
recebem instante por parâmetro (`instanteMs`/`instante2Ms`) e não usam
`Date.now()`. Cada script do lote foi trocado pelo preset/função e o código
inline de semente foi apagado (imports e constantes órfãos também).

| Arquivo | Entrada removida da allowlist | Saiu do script | Preset/função do módulo |
|---|---|---|---|
| `scripts/capturar-153-b11f14.mjs` | `semearRuntime` | `semearRuntime` inline (config, conversa nativa, desk e cópia do pack em `geogebra/`); `ajustarPinDaCopia`/`prepararFonte` ficaram | `presetB11f14Fiel` (callback `criarSessao`) |
| `scripts/capturar-153-b11f15.mjs` | `sementeLeitor` | `boundsLeitor`/`sementeLeitor` inline e as duas escritas compactas em `estado.json`/`desk.json`; geração do PDF e config ficaram | `presetB11f15Fiel` |
| `scripts/capturar-153-b11f16.mjs` | `semearRuntime` | `semearRuntime` inline (config, conversa nativa e desk sem pack); `prepararFonte` ficou | `presetB11f16Fiel` (callback `criarSessao`) |
| `scripts/capturar-153-b11f19.mjs` | `semearRuntime` | `semearRuntime` inline (config, conversa nativa e desk com bounds completos); `prepararFonte` ficou | `presetB11f19Fiel` (callback `criarSessao`) |
| `scripts/capturar-153-b11follow.mjs` | `semearRuntime`, `sementeServidor` | `semearRuntime`, `mensagensHistorico` e `sementeServidor` inline; `gerarPngSintetico`/`PNG_B64` ficaram e entram por parâmetro | `presetB11followFiel`, `escreverSementeServidorB11follow` |
| `scripts/provar-tauri-b11follow.mjs` | `(nível do módulo)` | bloco de seed no nível do módulo (config, estado, tutor-sessoes, cards por modo e fake-seed do histpar); geração do PNG ficou | `presetB11followPorte` |
| `scripts/capturar-153-b11pend.mjs` | `semear` | `semear` inline (runtime/config/desk/sessão, config em `userdata` no modo diálogo e vault); `PECA_SINTETICA` e o `store.publish` da frente quadro ficaram | `presetB11pendFiel` (callback `criarSessao`) |
| `scripts/provar-tauri-b11pend.mjs` | `(nível do módulo)` | bloco de seed no nível do módulo (config, estado, tutor-sessoes) | `presetB11pendPorte` |
| `scripts/capturar-153-b11r2.mjs` | `semearRuntime` | `semearRuntime` inline (config, duas conversas nativas ajustadas, `chat-library.json` e desk); `crypto` inútil removido | `presetB11r2Fiel` (callback `criarSessao`) |
| `scripts/provar-tauri-b11r2.mjs` | `(nível do módulo)` | bloco de seed no nível do módulo (config, estado, tutor-sessoes e `chat-library.json`); `ambiente_fake_path` subiu para o topo | `presetB11r2Porte` |

Bytes preservados propositalmente: `config.json` indent 2 + `\n` (fiel com
`vaultPath: RUNTIME`, porte com `piPath`/`xournalPath`/`hiddenCourses`),
`desk.json` indent 2 + `\n`, `estado.json` compacto (b11f15) ou indent 2 +
`\n` (portes), conversa nativa compacta criada pelo callback e reescrita
indent 2 + `\n` no follow/r2, `cards/<sha256>.json` (fiel) e
`estudo/cards.json` (porte) indent 2 + `\n`, `chat-library.json` indent 2 +
`\n`, `tutor-sessoes.json` compacto, `fake-seed` compacto sem `\n` e pack do
GeoGebra copiado por `cpSync`. O callback `criarSessao` entrega a conversa
nativa real (`conversations.cjs`) no roteiro; o `pdf-notes.json` e as lojas
extras dos presets canônicos não foram inventados onde o roteiro antigo não
os gravava.

## 2. Allowlist

- Antes: **112** entradas (677 linhas).
- Removidas: **11** (as 11 entradas do lote: 8 símbolos de fiel + 3 blocos
  `(nível do módulo)` de porte).
- Depois: **101** entradas, todas conferindo (`guarda-sementes: ok — nenhuma
  semente fora de scripts/semente-estado-travado.mjs; 101 entrada(s) na
  allowlist conferem; 82 declarações no módulo travado.`).

## 3. Prova byte a byte (fixture gerada antes da mudança)

Antes de editar os scripts, `tests/fixtures/sementes-lote-c/*.json` (10
arquivos) foi gerado executando o **código antigo** (blocos inline copiados
dos scripts do HEAD, em base temporária, com stub determinístico de
`conversations.cjs` porque `/tmp/summa-nativo-ref` não existe neste ambiente).
O fixture guarda `dirs` e `arquivos` (conteúdo UTF-8) de cada passo,
normalizando apenas caminhos/instantes/chaves variáveis: `__BASE__`,
`__REPO__`, `__INICIO__`, `__T1__`, `__T2__`, `__CHAVE__`. O gerador foi
conferido contra o código antigo (corrigido o `bounds` x/y do b11f19 antes do
commit; os demais passos saíram idênticos).

`tests/semente-lote-c.test.mjs` (11 testes, todos verdes) chama cada preset
novo e compara a árvore real (pastas + arquivos) com o fixture antigo:
`assert.deepEqual` + `hashEstadoDados` da árvore normalizada (mesmo sha256
nos dois lados: fixture do código antigo × preset novo). Cobre:

- b11f14/b11f16/b11f19 fiel nos dois temas; b11f15 fiel nos dois temas;
- b11follow fiel (nota claro/escuro, histórico, fim do dia, servidor) e
  porte (fimpar, notapar, notaguard, histpar);
- b11pend fiel (com/sem diálogo, dois temas) e porte (dois temas);
- b11r2 fiel e porte (dois temas);
- instantes por parâmetro mudando o estado gravado;
- `b11follow` notaguard × notapar com mesma árvore/hash; `follow` fimpar e
  histpar com o mesmo hash da projeção fiel × porte; `b11pend` e `b11r2`
  porte compartilhando os mesmos bytes de `tutor-sessoes.json`; `follow`
  fiel/porte com as mesmas mensagens do fake server e os mesmos dados do
  cartão de nota; `b11f15` com `estado.json` idêntico a `desk.json`.

## 4. Gates

- **`npm test` inteiro em bash** (`node --test tests/*.test.mjs`, rodado após
  a última edição): `tests 1063 / suites 9 / pass 1060 / fail 0 / cancelled 0
  / skipped 3 / todo 0`, `duration_ms 305724`, exit 0. Inclui os 11 testes
  novos de `tests/semente-lote-c.test.mjs`.
- **`npm run check`**: `check: sintaxe ok em 403 arquivos.` e
  `guarda-sementes: ok — nenhuma semente fora de
  scripts/semente-estado-travado.mjs; 101 entrada(s) na allowlist conferem;
  82 declarações no módulo travado.`, exit 0.
- **`npm run verify:fidelidade`**: `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`, exit 0.

## 5. Lacunas e divergências

- **“Mesmo hash nos dois lados” (fiel × porte) não é atingível preservando o
  disco byte a byte neste lote:** no `b11follow` notapar/notaguard o fiel
  grava o cartão em `cards/<sha256>.json` e o porte em `estudo/cards.json`
  (a projeção lê o `cards.json` da raiz no fiel); no `b11pend` e no `b11r2`
  o fiel tem uma sessão nativa em `desk.session` e o porte grava duas sessões
  em `estudo/tutor-sessoes.json`. Onde o disco antigo já coincidia
  (`b11follow` fimpar/histpar) o mesmo hash fiel × porte é testado; os
  demais ficam para a recaptura/decisão da orquestradora, como no lote B.
- **Contrapartes de porte fora do lote:** `provar-tauri-b11f14.mjs`,
  `provar-tauri-b11f15.mjs`, `provar-tauri-b11f16.mjs` e
  `provar-tauri-b11f19.mjs` não estão na allowlist nem no lote e não foram
  tocados; os presets de fiel preservam os bytes antigos deles (mesmo dado
  lógico), mas a migração do lado porte desses pares não foi feita aqui.
- Sem build, sem abrir app/fiel e sem recaptura (por pedido): os roteiros
  completos contra Electron/Tauri reais não foram exercitados; o
  `store.publish` da frente `quadro` do `b11pend` fiel continua no roteiro
  (depende de `activity-store.cjs` da cópia fiel) e não entra no fixture; a
  geração de PDF/PNG (`gerarPdfComOutline`, `gerarPngSintetico`) permaneceu
  nos roteiros e é passada por parâmetro ao módulo.
- O módulo `scripts/semente-estado-travado.mjs` passou de 498 para 893 linhas
  (acima do guia de 500) porque o pedido manda acrescentar presets no fim
  sem mexer/reordenar os existentes; os presets novos podem ser extraídos
  depois para arquivo próprio se o guia for cobrado.
