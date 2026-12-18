# Resultado — atividades-legado-lugar (18/12/2026)

Worktree `/Volumes/Hd 1tb/summa-slices/xournal-captura-fix`, branch
`t3/atividades-legado-lugar` criada sobre
`73d3b1ae414ce9f813e236f1b668c9591ef10fed` (atividades-3 + logs-3). Sem
subagentes, sem `npm install`, sem abrir o app/captura, sem dados reais, sem
tocar em `casca-real/src`, `allowlist`, `MODULO.txt`, guarda, updater, CSP,
critérios, tolerâncias, prazos ou workflow; sem skip; sem linha nova de log
fora de `SUMMA_NATIVO_DEBUG=1`. Nenhuma gravação em
`estudo/tutor-sessoes.json` ou `activities.json`.

## Commits

- `74eda5114b6b20d6488138cceabb20f145ffc25d` — loja traduz `legado:<rel>`
  para `<casca>/<rel>` num ponto só, antes da identidade; remove
  `adotarItensLegadosNaLoja`, `itemDeLojaDeLegado`, a fusão de listas, o
  fallback legado de leitura/estado e a fiação `lerAtividadesLegadas` do
  cartão; corrige a descrição da cópia em `RESULTADO-ATIVIDADES-LACUNAS-3.md`.
- `2c040f7e76f434b6d0bcd2f14ed6fb6460d671eb` — testes de regressão na pasta
  original (inclusive adoção opencode), adaptação dos testes que fixavam a
  cópia, adaptador mínimo do fake `casca_atividade_loja_*` em
  `casca-leitor-conversas.test.mjs` e script de prova com a 1.5.3 real.
- `d8003db25be3bcfd5ae31e5145046ce06217794c` — `casca.html` regenerado pelo
  gerador oficial 2× (1ª CSP
  `sha256-PqPxuRgWdyaXZzZ3gAJn0RcI/pAcKfW1fV8kV7pHPbI=` →
  `sha256-B5q2atx1s7un4yD71TR57smUEyH1qPvhklHbqFJ0awg=` (3 ocorrências); 2ª
  `shim inalterado`).
- Relatório: este arquivo (commit seguinte).

## Comportamento e citações da 1.5.3

- `portableIdentity` (`desk/activity-store.cjs:169-184`): caminho absoluto
  dentro do runtime vira `rel:<rel>`; a loja do porte agora recebe o caminho
  da sessão como a 1.5.3. `conversaDaLojaAtividade`
  (`casca-real/cartao-atividades-shim.mjs:650-669`) é o único ponto de
  tradução `legado:<rel>` → `<casca>/<rel>`; `contextoLojaAtividade`
  (`:670-679`) calcula a identidade depois da tradução. O escopo, o
  `scopeRef`, a geração, as guardas e a UI continuam com o token `legado:<rel>`.
- `sessionKey`/`legacyKey` (`:187-195`), `matchesIndex` (`:291-306`),
  `loadIndex` (`:338-347`), `locateDir` (`:363-394`: canônica → chave antiga →
  varredura limitada → canônica), `writeIndex` (`:396-398`), `list` (`:427-433`),
  `read` (`:437-446`), `publish` (`:471-503`), `stateGet` (`:533-542`,
  `typeof hash === 'string' && hash === identidade`) e `stateSave` (`:546-567`).
- `activity-host.cjs:40-52,105-137,167-181`: o `conversationId` do escopo é o
  caminho da sessão. No porte a conversa antiga chega como token
  `legado:<rel>`; a tradução da loja o transforma no mesmo caminho absoluto
  `<casca>/<rel>`, então a pasta original `activities/<sha256(rel:…)[0:24]>/`
  é achada e usada para listar, ler, obter estado, salvar estado e revisar.
- Depois da retomada (`adotarConversaLegadaOpencode`, `shim-boot.mjs:6235-6280`):
  o descritor opencode é copiado para `conversations/opencode-<uuid>.json`,
  mas o token do escopo e o caminho adotado `<casca>/conversations/opencode-<uuid>.json`
  têm a mesma identidade `rel:conversations/opencode-<uuid>.json`; a atividade
  continua na mesma pasta antes e depois (teste de integração abaixo).
- `portableId id:<uuid>` para sessão por caminho: `matchesIndex` (`:293`)
  compara `data.portableId === identity.key`; `id:<uuid>` não é `rel:<rel>`,
  então a pasta **não aparece** (lista vazia, `read`/`stateGet`/`stateSave`
  `MISSING`) e publicar cria a canônica `rel:`. Copiado e testado.
- Mantidos `montarAtividadesLegadas`/`listarAtividades` do leitor legado:
  conferido por grep e testes, `tests/casca-leitor-conversas.test.mjs:172`
  ainda exercita o parser puro (que nada grava e não alimenta mais a loja). A
  fiação que ligava o leitor à loja (`lerAtividadesLegadas` em `shim-boot.mjs`
  e no `deps` do cartão) foi removida; não há fusão nem cópia.
- Pasta `id:legado:` pré-existente (só em dado sintético; nunca foi para a
  fase-1): **não migrada nem apagada**. O teste semeia essa pasta paralela e
  confere que ela fica byte a byte intacta, não aparece na lista e a loja usa
  a pasta canônica `rel:`.
- Rust: `atividade_loja.rs:22-33` (`validar_pasta`) aceita qualquer nome de
  24 caracteres hex minúsculos, sem exigir a pasta canônica; a pasta original
  da 1.5.3 tem exatamente `sha256[0:24]` hex minúsculo. Escrita aceita nas
  pastas canônica/chave antiga/achada; **nenhuma mudança em Rust** e nenhuma
  guarda afrouxada.
- Nada é gravado em `activities/` ao abrir, listar, ler ou pegar estado; só
  ao salvar estado ou revisar/publicar.

## Prova com a 1.5.3 real (só sintético, pasta temporária)

Extraída a 1.5.3 com
`git -C ~/Developer/summa archive v1.5.3 desk | tar -x -C /tmp/prova153tmp` e
rodado `node scripts/provar-atividade-legado-153.mjs /tmp/prova153tmp`
(exit 0; o script usa `createActivityStore` real, `criarMetodosCartaoAtividades`
real com invoke ligado a disco temporário, apaga a pasta temporária no fim;
se a 1.5.3 faltar sai 2, não é skip de teste).

```
=== 1.5.3 cria a loja ===
conversa=/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/summa-prova-atividade-legado-153-BfP7Li/casca/conversations/opencode-22222222-2222-4222-8222-222222222222.json
pasta=f2e5a91f72f81122cf64b986
item=act-f4f43e4581 v1 hash=sha256:8ad83b1c96f4b262e71f565502be904bfad11c60c0599bd495046e809708846f
arquivos: activities/f2e5a91f72f81122cf64b986/docs/act-f4f43e4581-v1.json (246 bytes, sha256=fa98399c0c6c815d) | activities/f2e5a91f72f81122cf64b986/index.json (800 bytes, sha256=7fc6754f5fb5d33d)

=== porte (legado:<rel>) salva estado e revisa ===
stateSave={"saved":true,"updatedAt":5000} revisão=act-f4f43e4581@v2 conversationId=/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/summa-prova-atividade-legado-153-BfP7Li/casca/conversations/opencode-22222222-2222-4222-8222-222222222222.json
pastas=f2e5a91f72f81122cf64b986 (antes=f2e5a91f72f81122cf64b986)
gravações do porte: activities/f2e5a91f72f81122cf64b986/state.json, activities/f2e5a91f72f81122cf64b986/docs/act-f4f43e4581-v2.json, activities/f2e5a91f72f81122cf64b986/index.json, activity-docs/act-f4f43e4581-v2.html

=== 1.5.3 reaberta lê o que o porte gravou ===
stateGet.state={"values":{"passo":4,"entradas":{"alvo":"40"}},"attempt":{"tentativa":1}} updatedAt=5000
list=act-f4f43e4581@v2,act-f4f43e4581@v1
read v2.title=Contador revisado read v1.title=Contador legado

=== 1.5.3 grava a mesma operação ===
revisão=act-f4f43e4581@v2 arquivos: activities/f2e5a91f72f81122cf64b986/docs/act-f4f43e4581-v1.json (246 bytes, sha256=fa98399c0c6c815d) | activities/f2e5a91f72f81122cf64b986/docs/act-f4f43e4581-v2.json (257 bytes, sha256=428a47b25bd61882) | activities/f2e5a91f72f81122cf64b986/index.json (1279 bytes, sha256=95ffdc79baefe591) | activities/f2e5a91f72f81122cf64b986/state.json (214 bytes, sha256=b8cfe43e9ff25bfc)

=== porte reaberto lê o que a 1.5.3 gravou ===
list=act-f4f43e4581@v2,act-f4f43e4581@v1
read v2.title=Contador revisado stateGet.state={"values":{"passo":4,"entradas":{"alvo":"40"}},"attempt":{"tentativa":1}} updatedAt=5000
mapa de bytes de activities/ antes/depois de abrir/listar/ler/estado: f9b86c0c3aa7506037260b816356521e292e1e12fa1ba84d67af135a3fe5995d -> f9b86c0c3aa7506037260b816356521e292e1e12fa1ba84d67af135a3fe5995d

=== comparação byte a byte (porte × 1.5.3) ===
IGUAL activities/f2e5a91f72f81122cf64b986/docs/act-f4f43e4581-v1.json (246 bytes)
IGUAL activities/f2e5a91f72f81122cf64b986/docs/act-f4f43e4581-v2.json (257 bytes)
IGUAL activities/f2e5a91f72f81122cf64b986/index.json (1279 bytes)
IGUAL activities/f2e5a91f72f81122cf64b986/state.json (214 bytes)

=== mapa de bytes de activities/ antes/depois de abrir/listar/ler (loja inicial) ===
f62d3a81384d67cccb982382131a51628aedb4a7c10187d1c38a06c774b19e04 -> f62d3a81384d67cccb982382131a51628aedb4a7c10187d1c38a06c774b19e04

OK: interoperabilidade e bytes conferem; pasta temporária apagada no fim.
pasta temporária removida: true (/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/summa-prova-atividade-legado-153-BfP7Li)
```

Saída acima: 1.5.3 cria a loja → porte salva estado e revisa →
1.5.3 reaberta lê o estado novo (`passo=4, entradas.alvo=40, attempt`),
`updatedAt=5000`, versão 2 e mesma lista, sem pasta nova; inverso (1.5.3 grava,
porte lê) com os mesmos valores; `index.json`, `state.json`,
`docs/<id>-v1.json` e `docs/<id>-v2.json` **IGUAIS byte a byte** (4/4); mapa
de bytes de `activities/` antes/depois de abrir/listar/ler/estado idêntico
(`f9b8… -> f9b8…` e `f62d… -> f62d…`), sem gravação do porte na leitura.

## Testes: vermelho no `73d3b1ae`, verde depois

Comando: `node --test tests/casca-atividades-lacunas-3-legado.test.mjs tests/casca-atividades-legado-lugar.test.mjs tests/casca-atividades-legado-lugar-adocao.test.mjs`.

Vermelho (código do `73d3b1ae` restaurado temporariamente, testes novos
mantidos): `tests 15`, `pass 2`, `fail 13` — falharam os 13 testes novos ou
adaptados (lista única/ordem, `stateGet` na pasta original, `stateSave` na
pasta original, pasta canônica × chave antiga sem fusão, revisão na pasta
original, adoção opencode, `portableId rel:` em varredura, POSIX de outro
computador, Windows com `\`, `legacyKey`, `id:<uuid>` não aparece, pasta
`id:legado:` preservada, adoção token × caminho adotado). Exemplos colados:

```
✖ legado: lista usa a loja única da pasta original, ordena createdAt desc e preserva metadados da 1.5.3
  AssertionError [ERR_ASSERTION]: store.list 1.5.3 ordena por createdAt desc direto do índice da pasta original (activity-store.cjs:427-433)
  actual: []  expected: [ 'act-legado1', 'act-conflito1', 'act-legado2', 'act-quebrado1' ]
✖ lugar: portableId rel: em pasta fora da canônica é achado pela varredura; ler/listar/estado não gravam e salvar grava ali
  AssertionError [ERR_ASSERTION]: locateDir encontra por portableId rel: na varredura limitada (activity-store.cjs:387-392)
  actual: []  expected: [ 'act-legado1' ]
✖ lugar: portableId id:<uuid> não aparece para sessão por caminho e publicar cria a canônica rel:
  actual: 'legado:conversations/claude-61111111-1111-4111-8111-111111111111.json'
  expected: '/tmp/casca-legado-lugar-iduuid/conversations/claude-61111111-1111-4111-8111-111111111111.json'
✖ lugar: pasta id:legado: antiga não é migrada nem apagada e fica fora da loja da sessão
  actual: [ 'Cópia antiga' ]  expected: [ 'Original' ]
✖ adoção legada opencode: atividade continua na mesma pasta original e o estado grava ali
  AssertionError [ERR_ASSERTION]: lista lê a pasta original activities/<sha256(rel:…)>/
ℹ tests 15
ℹ pass 2
ℹ fail 13
```

(log completo em `/tmp/atividades-legado-lugar-vermelho-final.log`).

Verde depois (branch atual):

```
✔ legado: montarAtividadesLegadas pula arquivo ilegível sem perder os itens legíveis
✔ legado: lista usa a loja única da pasta original, ordena createdAt desc e preserva metadados da 1.5.3
✔ legado: stateGet exige hash string igual ao item (STALE) como o store fiel
✔ legado: stateSave grava state.json na pasta original, preserva os demais arquivos e não cria pasta nova
✔ legado: pasta canônica da sessão vence a chave antiga sem fundir listas e não toca na outra pasta
✔ legado: revisão por activityId publica a nova versão na pasta original sem criar pasta nova
✔ adoção legada opencode: atividade continua na mesma pasta original e o estado grava ali
✔ lugar: portableId rel: em pasta fora da canônica é achado pela varredura; ler/listar/estado não gravam e salvar grava ali
✔ lugar: índice sem portableId com conversationId absoluto POSIX de outro computador acha a pasta original
✔ lugar: índice sem portableId com conversationId absoluto Windows (barra invertida) acha a pasta original
✔ lugar: pasta com a chave antiga (legacyKey) da conversa é achada e recebe estado/revisão
✔ lugar: portableId id:<uuid> não aparece para sessão por caminho e publicar cria a canônica rel:
✔ lugar: pasta id:legado: antiga não é migrada nem apagada e fica fora da loja da sessão
✔ lugar: abrir/listar/ler/estado em loja vazia não grava nada em activities/; salvar sem item também não
✔ lugar: conversa antiga antes e depois da adoção (token legado: × caminho adotado) usa a mesma pasta
ℹ tests 15
ℹ pass 15
ℹ fail 0
```

## Testes de `casca-atividades-lacunas-3-legado.test.mjs` que fixavam a cópia (antes → depois)

| antes (73d3b1ae) | depois (1.5.3) | citação 1.5.3 |
|---|---|---|
| `legado: lista fundida ordena por createdAt desc e preserva os metadados do item 1.5.3`: semeava loja viva paralela + legado e esperava `['act-novo1','act-legado1','act-conflito1','act-legado2']`, `conversationId` token, `act-quebrado1` fora da lista | `legado: lista usa a loja única da pasta original, ordena createdAt desc e preserva metadados da 1.5.3`: um só índice na pasta original; ordem `['act-legado1','act-conflito1','act-legado2','act-quebrado1']`, `conversationId` = caminho absoluto, `act-quebrado1` aparece na lista e `read` dele dá `CORRUPT` | `list` lê só o índice e ordena `createdAt` desc (`desk/activity-store.cjs:427-433`); `read` lê o doc e `readJson` inválido vira `CORRUPT corruptFile` (`:257-263,437-446`); item guarda `conversationId` recebido (`:452-503`) |
| `legado: stateSave grava na loja viva, preserva o legado byte a byte e não grava activities.json`: esperava adoção em `activities/<hash(id:legado:…)>/` e pasta legada intacta | `legado: stateSave grava state.json na pasta original, preserva os demais arquivos e não cria pasta nova`: grava `state.json` na pasta original, demais arquivos byte a byte, nenhuma pasta nova, outro estado preservado | `stateSave` lê `state.json` da pasta achada, atualiza a chave e grava no mesmo lugar (`:546-567`); `writeIndex`/`stateFile` na mesma pasta (`:394-410`) |
| `legado: conflito de id e arquivo ilegível não perdem dados nem sobrescrevem o legado`: conflito entre pasta legada e loja viva com "loja viva vence" | `legado: pasta canônica da sessão vence a chave antiga sem fundir listas e não toca na outra pasta`: `locateDir` acha a canônica primeiro; pasta da chave antiga fica intacta e fora da lista, sem fusão | `locateDir`: canônica → `legacyKey` → varredura limitada → canônica (`:363-394`); `matchesIndex` por `portableId`/caminho (`:291-306`) |
| `legado: revisão por activityId adota as versões legadas na loja viva e publica a nova versão`: v2 em pasta `hash(id:legado)` e legado intacto | `legado: revisão por activityId publica a nova versão na pasta original sem criar pasta nova`: v2 em `docs/` e `index.json` da pasta original, `state.json`/v1 e demais arquivos intactos, nenhuma pasta nova | `publish` revisa no mesmo índice/pasta, cria `docs/<id>-v<versão>.json` e regrava `index.json` (`:471-503`); estado v1 preservado (`:533-542`) |
| `legado: stateGet exige hash string igual ao item (STALE) como o store fiel`: corpo/assertivas iguais; fixture mudou de `lerAtividadesLegadas` para o índice da pasta original | mesmo teste, mesmo comportamento `STALE`, agora lendo a loja única | `stateGet` exige `typeof hash === 'string' && hash === item.hash` (`:533-535`) |
| `legado: montarAtividadesLegadas pula arquivo ilegível...` | inalterado (parser puro do leitor legado; não alimenta a loja) | `:257-263,338-347` (itens ilegíveis fora da lista do parser) |

Fora desse arquivo, `tests/casca-leitor-conversas.test.mjs` recebeu apenas o
adaptador mínimo no fake `invoke` para `casca_atividade_loja_*` ler o mesmo
`legadoVirtual`; assertivas e teste de integridade byte a byte continuam os
mesmos.

## Testes novos

- `tests/casca-atividades-legado-lugar.test.mjs` (8): portableId `rel:` em
  pasta fora da canônica achado pela varredura e gravação ali; índice sem
  `portableId` com `conversationId` absoluto de outro computador POSIX e
  Windows `\`; pasta com `legacyKey`; `portableId id:<uuid>` não aparece para
  sessão por caminho (e publicar cria a canônica `rel:`); pasta `id:legado:`
  antiga preservada byte a byte; loja vazia sem gravação em
  abrir/listar/ler/estado; conversa antiga antes/depois de adotada (token ×
  caminho absoluto) na mesma pasta.
- `tests/casca-atividades-legado-lugar-adocao.test.mjs` (1): boot real do
  shim-boot, `desk.openSession('legado:…opencode…')` chama
  `adotarConversaLegadaOpencode`, copia o descritor, e a atividade continua em
  `activities/<sha256(rel:…)>/`; `activityList/Read/StateSave` usam a pasta
  original e gravam `state.json` nela.

## Gravações em disco (lista completa)

- Código do app (quando a loja é acionada por salvamento/revisão):
  - `activityStateSave` → `casca_atividade_loja_gravar_state` em
    `<casca>/activities/<pasta original>/state.json` (a pasta é a achada pela
    1.5.3: canônica `rel:<rel>`, `legacyKey` ou varredura).
  - `publicarAtividadeDaPonte`/revisão → `casca_atividade_loja_gravar_doc` em
    `<casca>/activities/<pasta original>/docs/<id>-v<versao>.json`,
    `casca_atividade_loja_gravar_index` em
    `<casca>/activities/<pasta original>/index.json` e
    `casca_atividade_doc_gravar` em
    `<casca>/activity-docs/<id>-v<versao>.html` (fora de `activities/`).
    Se a revisão for de peça com estado anterior, também
    `casca_atividade_loja_gravar_state` na mesma pasta original.
  - Leitura/listagem/`stateGet`/abertura: **zero** gravação.
- Script de prova (`scripts/provar-atividade-legado-153.mjs`): somente dentro
  de `fs.mkdtempSync(os.tmpdir()/summa-prova-atividade-legado-153-*)`:
  1.5.3 inicial grava `activities/<pasta>/index.json` e
  `docs/<id>-v1.json`; porte grava `activities/<pasta>/state.json`,
  `docs/<id>-v2.json`, `index.json` e `activity-docs/<id>-v2.html`; a
  comparação não grava; a pasta temporária é removida no `finally`
  (`pasta temporária removida: true`). A extração `/tmp/prova153tmp` foi
  apagada ao fim. Nenhum dado real foi tocado.
- Testes: só memória (fake `criarLojaAtividadesFake` e mapas virtuais); nenhuma
  gravação em disco do usuário. `casca.html` é o único artefato de repo gerado
  pelo script oficial (2×).

## Gates

- Gerador 2×: 1ª CSP `sha256-PqPxuRgWdyaXZzZ3gAJn0RcI/pAcKfW1fV8kV7pHPbI=` →
  `sha256-B5q2atx1s7un4yD71TR57smUEyH1qPvhklHbqFJ0awg=` (3 ocorrências); 2ª
  `gerar-shim-casca: shim inalterado (sha256-B5q2atx1s7un4yD71TR57smUEyH1qPvhklHbqFJ0awg=)`.
- `npm run check`: exit 0; `check: sintaxe ok em 582 arquivos.`;
  `guarda-sementes: ok — ... 58 entrada(s) na allowlist conferem; 148 declarações no módulo travado.`
- `npm test`: exit 0; `tests 1796`, `suites 9`, `pass 1793`, `fail 0`,
  `cancelled 0`, `skipped 3`, `duration_ms 99683.656875`. (Numa execução
  simultânea ao `test:tear`, o build Vite de `pdf-estilos-dist.test.mjs`
  estourou 240 s sob carga; a reexecução isolada passou em 38 s e a suíte
  completa seguinte, sozinha, passou como acima.)
- `npm run verify:fidelidade`: exit 0; `673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu)`.
- `npm run test:tear`: exit 0; `200/200 passed, 0 failed (2400 steps)`.
- `git diff --check`: exit 0.
- Rust: não alterado (sem `cargo test` obrigatório); conferência de
  `atividade_loja.rs:22-33` registrada acima.

## CI

Push normal em `t3/atividades-legado-lugar`; run
`50289373361` (`https://github.com/FariaDev/Experimentos/actions/runs/50289373361`),
commit `d8003db25be3bcfd5ae31e5145046ce06217794c`: `conclusion: success`, todos
os jobs verdes (inclusive `instaladores (macos)`, `instaladores (windows)`,
`instaladores (linux)`, `checagem rápida` nos três SOs, `cargo test completo`,
`Testes npm (suíte Node nos três sistemas)`, `Testes tear de modelo`).

## Lacunas / observações

- Pasta `id:legado:` antiga não é migrada nem apagada (por desenho e teste);
  nenhum dado real a contém (nunca foi para a fase-1).
- `montarAtividadesLegadas`/`listarAtividades` do leitor legado permanecem
  como parser/API pura testada, sem nenhum consumidor na loja de atividades.
- Nenhuma lacuna de comportamento conhecida nos casos pedidos.

## Diff do app (sem `casca.html`)

```diff
diff --git a/summa-nativo/tauri/casca-real/cartao-atividades-shim.mjs b/summa-nativo/tauri/casca-real/cartao-atividades-shim.mjs
index 33045cd7..f273ddb6 100644
--- a/summa-nativo/tauri/casca-real/cartao-atividades-shim.mjs
+++ b/summa-nativo/tauri/casca-real/cartao-atividades-shim.mjs
@@ -453,8 +453,7 @@ ${abreScript}${escaparScriptInline(spec.js)}${fechaScript}
  *   cursoAtual?: () => ({id?: string} | undefined),
  *   enviarTextoTutor?: (texto: string) => Promise<any>,
  *   gravarNotaCurso?: (titulo: string, conteudo: string) => Promise<{title: string, rel: string, path: string}>,
- *   temaAtual?: () => string,
- *   lerAtividadesLegadas?: () => Promise<{items: Record<string, any>[], states: Record<string, any>}>}} deps
+ *   temaAtual?: () => string}} deps
  */
 function criarMetodosCartaoAtividades(deps) {
   /* Guarda de navegação/mutação fiéis injetadas pelo shim-boot (a loja
@@ -570,6 +569,7 @@ function criarMetodosCartaoAtividades(deps) {
      atômica; aqui mora a decisão (identidade portátil, revisão, estado). */
   const MAX_SCAN_DIRS_ATIVIDADE = 500;
   const MAX_CONVERSAO_ATIVIDADE = 512;
+  const PREFIXO_TOKEN_LEGADO = 'legado:';
   /* Rascunhos fiéis (`desk/activity-preview-drafts.cjs:24-45,70-120`): TTL,
      teto 32 e escopo por conversa; nascem só da medição real
      (`activity-preview.cjs:268` → `registrarPreviaMedida`). `deps.rascunhosPrevia`
@@ -647,6 +647,36 @@ function criarMetodosCartaoAtividades(deps) {
     }
     return {kind: 'abs', value: resolvido, key: `abs:${resolvido}`};
   }
+  /**
+   * Único ponto que traduz o token legado da conversa para o caminho da
+   * sessão que a loja da 1.5.3 usa (`desk/activity-host.cjs`, escopo
+   * capturado): `legado:<rel>` → `<casca>/<rel>`. Os demais identificadores
+   * (ids opacos, caminhos absolutos) passam intactos. O escopo, o `scopeRef`,
+   * a geração e a UI seguem com o token.
+   * @param {unknown} conversationId
+   * @returns {unknown} caminho absoluto para conversa legada, ou o valor recebido
+   */
+  function conversaDaLojaAtividade(conversationId) {
+    if (typeof conversationId !== 'string' || !conversationId.startsWith(PREFIXO_TOKEN_LEGADO)) {
+      return conversationId;
+    }
+    const rel = conversationId.slice(PREFIXO_TOKEN_LEGADO.length).replace(/\\/g, '/').replace(/^\/+/, '');
+    const casca = diretorioCascaAtividade();
+    if (!casca || !rel) return conversationId;
+    const separador = casca.includes('\\') && !casca.includes('/') ? '\\' : '/';
+    const base = casca.replace(/[\\/]+$/, '');
+    return resolverCaminhoAtividade(`${base}${separador}${rel.split('/').join(separador)}`);
+  }
+  /**
+   * Traduz a conversa e calcula a identidade portátil uma vez, antes de
+   * localizar a pasta (`activity-store.cjs:169-184,363-394`).
+   * @param {unknown} conversationId token do escopo ou caminho/id da conversa
+   * @returns {{conversationId: any, identidade: {kind: string, value: string, key: string}}}
+   */
+  function contextoLojaAtividade(conversationId) {
+    const conversa = conversaDaLojaAtividade(conversationId);
+    return {conversationId: conversa, identidade: identidadePortatilAtividade(conversa)};
+  }
   const chaveSessaoAtividade = (chaveIdentidade) => sha256HexTexto(chaveIdentidade).slice(0, 24);
   const chaveLegadaAtividade = (conversationId) => sha256HexTexto(String(conversationId)).slice(0, 24);
   const matchesIndiceAtividade = (data, conversationId, identidade) => {
@@ -711,13 +741,16 @@ function criarMetodosCartaoAtividades(deps) {
     if (texto == null) return false;
     try { return matchesIndiceAtividade(JSON.parse(texto), conversationId, identidade); } catch { return false; }
   }
-  async function localizarPastaAtividade(conversationId) {
-    const identidade = identidadePortatilAtividade(conversationId);
+  async function localizarPastaAtividade(conversationId, contexto = null) {
+    const conversa = contexto ? contexto.conversationId : conversaDaLojaAtividade(conversationId);
+    const identidade = contexto ? contexto.identidade : identidadePortatilAtividade(conversa);
     const canonica = chaveSessaoAtividade(identidade.key);
-    if (await indexConfereAtividade(canonica, conversationId, identidade)) return {pasta: canonica, identidade};
-    const legada = chaveLegadaAtividade(conversationId);
-    if (legada !== canonica && await indexConfereAtividade(legada, conversationId, identidade)) {
-      return {pasta: legada, identidade};
+    if (await indexConfereAtividade(canonica, conversa, identidade)) {
+      return {pasta: canonica, identidade, conversationId: conversa};
+    }
+    const legada = chaveLegadaAtividade(conversa);
+    if (legada !== canonica && await indexConfereAtividade(legada, conversa, identidade)) {
+      return {pasta: legada, identidade, conversationId: conversa};
     }
     /* A lista é array: `invocarLojaAtividade` só devolve string e a converteria em null. */
     const pastas = await deps.invoke('casca_atividade_loja_listar_pastas', {});
@@ -727,10 +760,12 @@ function criarMetodosCartaoAtividades(deps) {
         if (vistas >= MAX_SCAN_DIRS_ATIVIDADE) break;
         if (typeof pasta !== 'string' || pasta === canonica || pasta === legada) continue;
         vistas += 1;
-        if (await indexConfereAtividade(pasta, conversationId, identidade)) return {pasta, identidade};
+        if (await indexConfereAtividade(pasta, conversa, identidade)) {
+          return {pasta, identidade, conversationId: conversa};
+        }
       }
     }
-    return {pasta: canonica, identidade};
+    return {pasta: canonica, identidade, conversationId: conversa};
   }
   async function carregarIndiceAtividade(pasta, conversationId, identidade) {
     const texto = await lerIndexAtividade(pasta);
@@ -763,8 +798,9 @@ function criarMetodosCartaoAtividades(deps) {
     /* `store.read`/`stateGet`/`stateSave` fiéis (`desk/activity-store.cjs:437-440,
        533-537,550-553`): localizam e carregam o índice antes de `requireItem`
        validar id/versão; índice corrompido vence id/versão inválidos. */
-    const {pasta, identidade} = await localizarPastaAtividade(conversationId);
-    const data = await carregarIndiceAtividade(pasta, conversationId, identidade);
+    const contexto = contextoLojaAtividade(conversationId);
+    const {pasta, identidade} = await localizarPastaAtividade(contexto.conversationId, contexto);
+    const data = await carregarIndiceAtividade(pasta, contexto.conversationId, identidade);
     const normalizada = validarIdVersaoAtividade(id, version);
     const item = data.items.find((entry) => entry && entry.id === id && Number(entry.version) === normalizada) || null;
     if (!item) throw erroCatalogo('MISSING', 'missing');
@@ -819,49 +855,30 @@ function criarMetodosCartaoAtividades(deps) {
     const bytes = bytesUtf8(JSON.stringify(clean));
     const cleanToolCall = typeof toolCallId === 'string' ? toolCallId.slice(0, 160) : '';
     const cleanCallRef = typeof callRef === 'string' ? callRef.slice(0, 64) : '';
-    const identity = identidadePortatilAtividade(conversationId);
+    const contexto = contextoLojaAtividade(conversationId);
+    const conversa = contexto.conversationId;
+    const identity = contexto.identidade;
     let total = 400;
     let recorded;
     const write = () => comTravaLojaAtividade(identity.key, async () => {
-      const {pasta, identidade} = await localizarPastaAtividade(conversationId);
-      /** @type {Record<string, any>} */
-      let data = await carregarIndiceAtividade(pasta, conversationId, identidade);
+      const {pasta, identidade} = await localizarPastaAtividade(conversa, contexto);
+      const data = await carregarIndiceAtividade(pasta, conversa, identidade);
       const gen = Number.isFinite(Number(generation)) ? Number(generation) : 0;
       const sameCall = data.items.find((item) => (
         (cleanToolCall && item.toolCallId === cleanToolCall && item.hash === hash)
         || (cleanCallRef && item.callRef === cleanCallRef && item.hash === hash)
       ));
       if (sameCall) return {...sameCall, reused: true};
-      const legados = await itensLegadosDaConversa(conversationId);
-      const mesmoChamadoLegado = legados.find((item) => (
-        (cleanToolCall && item.toolCallId === cleanToolCall && item.hash === hash)
-        || (cleanCallRef && item.callRef === cleanCallRef && item.hash === hash)
-      ));
-      if (mesmoChamadoLegado) return {...itemDeLojaDeLegado(mesmoChamadoLegado), reused: true};
       if (activityId && !idAtividadeSeguro(activityId)) throw erroCampoAtividade('activityId', activityId, 'act-[a-z0-9-]{3,64}');
-      const itensMesclados = [...data.items];
-      for (const legado of legados) {
-        if (!itensMesclados.some((entry) => entry && entry.id === legado.id && Number(entry.version) === Number(legado.version))) {
-          itensMesclados.push(legado);
-        }
-      }
-      const totalMesclado = itensMesclados.length;
-      if (activityId) {
-        const existeRevisao = itensMesclados.some((entry) => entry && entry.id === activityId);
-        if (!existeRevisao) throw erroCatalogo('MISSING', 'reviewMissing');
-        if (totalMesclado >= MAX_ITENS_ATIVIDADE) {
-          throw erroCatalogo('LIMIT', 'limitReview', {max: MAX_ITENS_ATIVIDADE});
-        }
-        const adotado = await adotarItensLegadosNaLoja(
-          conversationId, {id: activityId, todos: true, legados}, {pasta, identidade, data},
-        );
-        if (adotado?.data) data = adotado.data;
-      }
       const revision = activityId ? data.items.filter((entry) => entry.id === activityId) : [];
+      if (activityId && !revision.length) throw erroCatalogo('MISSING', 'reviewMissing');
       if (revision.length) {
+        if (data.items.length >= MAX_ITENS_ATIVIDADE) {
+          throw erroCatalogo('LIMIT', 'limitReview', {max: MAX_ITENS_ATIVIDADE});
+        }
         const version = Math.max(...revision.map((entry) => Number(entry.version) || 0)) + 1;
         const item = {
-          id: activityId, version, hash, conversationId, generation: gen,
+          id: activityId, version, hash, conversationId: conversa, generation: gen,
           toolCallId: cleanToolCall, callRef: cleanCallRef, kind: 'activity',
           title: clean.title, objective: clean.objective, createdAt: Number(createdAt) || Date.now(),
           bytes, katex: clean.katex === true,
@@ -871,7 +888,7 @@ function criarMetodosCartaoAtividades(deps) {
           const anterior = revision.find((entry) => Number(entry.version) === version - 1) || null;
           let antigo = null;
           if (anterior) {
-            const lido = await lerAtividadeDaLoja(conversationId, activityId, Number(anterior.version));
+            const lido = await lerAtividadeDaLoja(conversa, activityId, Number(anterior.version));
             antigo = lido.spec?.peca || null;
           }
           if (!antigo) throw erroCampoAtividade('pecaId', activityId, 'id de peça');
@@ -893,10 +910,10 @@ function criarMetodosCartaoAtividades(deps) {
         }
         await gravarDocAtividade(pasta, item, {schema: 1, hash, spec: clean});
         data.items.push(item);
-        await gravarIndexAtividade(pasta, conversationId, identity, data.items);
+        await gravarIndexAtividade(pasta, conversa, identity, data.items);
         return {...item, reused: false, revision: true};
       }
-      if (totalMesclado >= MAX_ITENS_ATIVIDADE) {
+      if (data.items.length >= MAX_ITENS_ATIVIDADE) {
         throw erroCatalogo('LIMIT', 'limitActivities', {max: MAX_ITENS_ATIVIDADE});
       }
       let id;
@@ -904,7 +921,7 @@ function criarMetodosCartaoAtividades(deps) {
         id = idAleatorioAtividade();
       } while (data.items.some((entry) => entry.id === id));
       const item = {
-        id, version: 1, hash, conversationId, generation: gen,
+        id, version: 1, hash, conversationId: conversa, generation: gen,
         toolCallId: cleanToolCall, callRef: cleanCallRef, kind: 'activity',
         title: clean.title, objective: clean.objective, createdAt: Number(createdAt) || Date.now(),
         bytes, katex: clean.katex === true,
@@ -913,7 +930,7 @@ function criarMetodosCartaoAtividades(deps) {
       };
       await gravarDocAtividade(pasta, item, {schema: 1, hash, spec: clean});
       data.items.push(item);
-      await gravarIndexAtividade(pasta, conversationId, identity, data.items);
+      await gravarIndexAtividade(pasta, conversa, identity, data.items);
       return {...item, reused: false, revision: false};
     });
     if (!recordPiece) return write();
@@ -925,165 +942,14 @@ function criarMetodosCartaoAtividades(deps) {
     }
   }
 
-  /* Atividades históricas da 1.5.3 (`activities/` legado lido pelo leitor
-     legado para tokens `legado:…`): fusão só em memória; a loja fiel acima é
-     a dona do disco. Spec legado fora do contrato é pulado, não inventado. */
-  /** @type {{items: Record<string, any>[], states: Record<string, any>} | null} */
-  let legadasEmCache = null;
-  async function carregarLegadoAtividades() {
-    if (legadasEmCache) return legadasEmCache;
-    if (typeof deps.lerAtividadesLegadas !== 'function') {
-      legadasEmCache = {items: [], states: {}};
-      return legadasEmCache;
-    }
-    try {
-      const lidas = await deps.lerAtividadesLegadas();
-      legadasEmCache = {
-        items: Array.isArray(lidas?.items) ? lidas.items : [],
-        states: ehObjetoCartao(lidas?.states) ? lidas.states : {},
-      };
-    } catch {
-      legadasEmCache = {items: [], states: {}};
-    }
-    return legadasEmCache;
-  }
-  async function itensLegadosDaConversa(conversationId) {
-    const cache = await carregarLegadoAtividades();
-    const saida = [];
-    for (const item of cache.items) {
-      if (!ehObjetoCartao(item) || typeof item.id !== 'string' || !item.id) continue;
-      if (item.conversationId !== conversationId) continue;
-      /** @type {any} */
-      let spec;
-      try { spec = normalizarSpecAtividade(item.spec, idiomaAtividade()); } catch { continue; }
-      const version = Number.isInteger(item.version) && item.version >= 1 ? item.version : 1;
-      saida.push({
-        id: item.id,
-        version,
-        hash: typeof item.hash === 'string' ? item.hash : '',
-        conversationId: item.conversationId,
-        generation: Number.isInteger(item.generation) ? item.generation : 1,
-        toolCallId: typeof item.toolCallId === 'string' ? item.toolCallId : '',
-        ...(typeof item.callRef === 'string' ? {callRef: item.callRef} : {}),
-        ...(typeof item.pieceCallId === 'string' && item.pieceCallId ? {pieceCallId: item.pieceCallId} : {}),
-        ...(typeof item.kind === 'string' ? {kind: item.kind} : {}),
-        createdAt: Number.isFinite(item.createdAt) ? item.createdAt : 0,
-        title: typeof item.title === 'string' ? item.title : spec.title,
-        objective: typeof item.objective === 'string' ? item.objective : spec.objective,
-        ...(Number.isFinite(item.bytes) ? {bytes: item.bytes} : {bytes: bytesUtf8(JSON.stringify(spec))}),
-        ...(typeof item.katex === 'boolean' ? {katex: item.katex} : {katex: spec.katex === true}),
-        ...(typeof item.view === 'string' ? {view: item.view} : (spec.kind ? {view: spec.kind} : {})),
-        ...(Array.isArray(item.heights) ? {heights: item.heights} : {}),
-        spec,
-      });
-    }
-    return saida;
-  }
-  function estadoLegadoDeItem(item) {
-    const entrada = legadasEmCache?.states?.[chaveEstadoAtividade(item)];
-    if (!entrada) return {state: null, updatedAt: 0};
-    if (ehObjetoCartao(entrada.state)) {
-      return {state: structuredClone(entrada.state), updatedAt: Number.isFinite(entrada.updatedAt) ? entrada.updatedAt : 0};
-    }
-    /** @type {Record<string, any>} */
-    const state = {};
-    if (entrada.values !== undefined) state.values = entrada.values;
-    if (entrada.attempt !== undefined) state.attempt = entrada.attempt;
-    return {state, updatedAt: Number.isFinite(entrada.updatedAt) ? entrada.updatedAt : 0};
-  }
-  function itemDeLojaDeLegado(item) {
-    const {spec: _spec, ...resto} = item;
-    return resto;
-  }
   async function listarItensDaLoja(conversationId) {
-    const {pasta, identidade} = await localizarPastaAtividade(conversationId);
-    const data = await carregarIndiceAtividade(pasta, conversationId, identidade);
+    const contexto = contextoLojaAtividade(conversationId);
+    const {pasta, identidade} = await localizarPastaAtividade(contexto.conversationId, contexto);
+    const data = await carregarIndiceAtividade(pasta, contexto.conversationId, identidade);
     return data.items.slice().sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)).map((item) => ({...item}));
   }
-  /* Fusão fiel (`activity-store.cjs:427-446`): lista da loja viva (já
-     ordenada por createdAt desc) + itens legados sem duplicar id+versão,
-     reordenada como o `store.list` (createdAt desc), sem truncar a lista
-     (o teto de 200 é só da publicação, `:476-481,503-505`). */
-  async function itensDaConversaAtividade(conversationId) {
-    const proprios = await listarItensDaLoja(conversationId);
-    const legados = await itensLegadosDaConversa(conversationId);
-    const itens = [...proprios];
-    for (const item of legados) {
-      if (itens.some((proprio) => proprio.id === item.id && proprio.version === item.version)) continue;
-      itens.push(item);
-    }
-    return itens.sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
-  }
-  /* Adota itens legados na loja viva ao gravar estado/revisar: a pasta
-     legada (`casca_legado_*`) fica somente leitura e byte a byte; os novos
-     arquivos (`docs/<id>-v<versao>.json`, `state.json`, `index.json`) vão
-     para a pasta da loja viva (`activities/<hash(id:legado:…)>/`), nunca
-     para `activities.json` (`activity-store.cjs:267-287,452-568`). Em
-     conflito de id+versão a loja viva vence e o arquivo legado é preservado. */
-  async function adotarItensLegadosNaLoja(conversationId, filtro = {}, lojaAtual = null) {
-    const id = typeof filtro.id === 'string' ? filtro.id : '';
-    if (!idAtividadeSeguro(id)) return null;
-    const versaoPedida = filtro.versao === undefined ? null : Number(filtro.versao);
-    if (!filtro.todos && (!Number.isInteger(versaoPedida) || versaoPedida < 1 || versaoPedida > 1000000)) return null;
-    const legados = Array.isArray(filtro.legados) ? filtro.legados : await itensLegadosDaConversa(conversationId);
-    const candidatos = legados.filter((item) => (
-      item.id === id && (filtro.todos || Number(item.version) === versaoPedida)
-    ));
-    if (!candidatos.length) return null;
-    const {pasta, identidade} = lojaAtual || await localizarPastaAtividade(conversationId);
-    const data = lojaAtual?.data || await carregarIndiceAtividade(pasta, conversationId, identidade);
-    if (filtro.hash !== undefined && !data.items.some((entry) => entry && entry.id === id && Number(entry.version) === versaoPedida)) {
-      const alvo = candidatos.find((item) => Number(item.version) === versaoPedida);
-      if (alvo && (typeof filtro.hash !== 'string' || filtro.hash !== alvo.hash)) {
-        throw erroCatalogo('STALE', 'stale');
-      }
-    }
-    const estados = candidatos.map((item) => ({item, estado: estadoLegadoDeItem(item)}));
-    const precisaEstado = estados.some(({estado}) => estado.state !== null && ehObjetoCartao(estado.state));
-    const estadoArquivo = precisaEstado ? await carregarStateAtividade(pasta) : null;
-    /** @type {Record<string, any>[]} */
-    const novos = [];
-    let mudouEstado = false;
-    for (const {item, estado} of estados) {
-      const existe = data.items.some((entry) => entry && entry.id === item.id && Number(entry.version) === Number(item.version));
-      if (existe) continue;
-      const lojaItem = itemDeLojaDeLegado(item);
-      await gravarDocAtividade(pasta, lojaItem, {schema: 1, hash: lojaItem.hash, spec: item.spec});
-      if (estadoArquivo && estado.state !== null && ehObjetoCartao(estado.state)) {
-        const chave = chaveEstadoAtividade(lojaItem);
-        if (!ehObjetoCartao(estadoArquivo.items[chave])) {
-          estadoArquivo.items[chave] = {state: estado.state, updatedAt: estado.updatedAt};
-          mudouEstado = true;
-        }
-      }
-      novos.push(lojaItem);
-    }
-    if (!novos.length) return {pasta, identidade, data};
-    if (mudouEstado && estadoArquivo) await gravarStateAtividade(pasta, estadoArquivo);
-    const itens = [...data.items, ...novos];
-    await gravarIndexAtividade(pasta, conversationId, identidade, itens);
-    return {pasta, identidade, data: {...data, items: itens}};
-  }
-  async function lerAtividadeComLegado(conversationId, id, version) {
-    try {
-      return await lerAtividadeDaLoja(conversationId, id, version);
-    } catch (erro) {
-      if (!(erro && erro.code === 'MISSING')) throw erro;
-      const normalizada = validarIdVersaoAtividade(id, version);
-      const legado = (await itensLegadosDaConversa(conversationId))
-        .find((item) => item.id === id && item.version === normalizada) || null;
-      if (legado) {
-        const {spec: _spec, ...item} = legado;
-        return {item, spec: legado.spec};
-      }
-      throw erro;
-    }
-  }
   async function lerAtividadeParaQuadro(conversationId, id, version) {
-    const {item, spec} = await lerAtividadeComLegado(conversationId, id, version);
-    if (!spec) {
-      throw erroCatalogo('CORRUPT', 'docMissing', {id: item.id, version: item.version});
-    }
+    const {item, spec} = await lerAtividadeDaLoja(conversationId, id, version);
     return {item, spec: structuredClone(spec)};
   }
 
@@ -1205,7 +1071,7 @@ function criarMetodosCartaoAtividades(deps) {
     /* `list` fiel (`activity-host.cjs:174` via `current()`): estabelece/renova
        o escopo e recusa com `err.session.changed` durante navegação/encerramento. */
     const escopo = escopoCorrenteAtividade();
-    const itens = await itensDaConversaAtividade(escopo.conversationId);
+    const itens = await listarItensDaLoja(escopo.conversationId);
     return {items: itens.map((item) => ({...itemLeve(item), scopeRef: escopo.scopeRef}))};
   }
 
@@ -1213,7 +1079,7 @@ function criarMetodosCartaoAtividades(deps) {
     /* `requireScope` fiel (`activity-host.cjs:49-52,170`): confere o
        `scopeRef` recebido antes de qualquer leitura. */
     const escopo = await requireScopeAtividade(consulta);
-    const resultado = await lerAtividadeComLegado(escopo.conversationId, consulta.id, consulta.version);
+    const resultado = await lerAtividadeDaLoja(escopo.conversationId, consulta.id, consulta.version);
     const lembrar = typeof deps.lembrarDocumento === 'function' ? deps.lembrarDocumento : lembrarDocumentoAtividade;
     if (!resultado.spec || !lembrar(resultado.item, resultado.spec)) {
       throw erroTexto('documentInvalid', {id: resultado.item.id, version: resultado.item.version});
@@ -1273,33 +1139,19 @@ function criarMetodosCartaoAtividades(deps) {
 
   async function activityStateGet(consulta = {}) {
     const escopo = await requireScopeAtividade(consulta);
-    try {
-      const {pasta, item} = await itemComIndiceAtividade(escopo.conversationId, consulta.id, consulta.version);
-      if (typeof consulta.hash !== 'string' || consulta.hash !== item.hash) {
-        throw erroCatalogo('STALE', 'stale');
-      }
-      /* Overlay de leitura-depois-escrita (`desk/activity-store.cjs:314-317,
-         538-539`): o último save em voo/recém-gravado vale sobre o disco. */
-      const sobreposto = estadoOverlay.get(`${pasta}|${chaveEstadoAtividade(item)}`);
-      if (sobreposto) return {item: {...item}, state: sobreposto.state, updatedAt: sobreposto.updatedAt};
-      const estado = estadoDeItemArquivo(await carregarStateAtividade(pasta), item);
-      /* `store.stateGet` fiel devolve `{item, state, updatedAt}`
-         (`desk/activity-store.cjs:533-542`; `desk/activity-host.cjs:175`); o
-         renderer lê `result.state` (`desk/src/activity.mjs:281-284`). */
-      return {item: {...item}, state: estado.state, updatedAt: estado.updatedAt};
-    } catch (erro) {
-      if (!(erro && erro.code === 'MISSING')) throw erro;
-      const normalizada = validarIdVersaoAtividade(consulta.id, consulta.version);
-      await carregarLegadoAtividades();
-      const legado = (await itensLegadosDaConversa(escopo.conversationId))
-        .find((item) => item.id === consulta.id && item.version === normalizada) || null;
-      if (!legado) throw erro;
-      if (typeof consulta.hash !== 'string' || consulta.hash !== legado.hash) {
-        throw erroCatalogo('STALE', 'stale');
-      }
-      const estado = estadoLegadoDeItem(legado);
-      return {item: itemLeve({...legado}), state: estado.state, updatedAt: estado.updatedAt};
+    const {pasta, item} = await itemComIndiceAtividade(escopo.conversationId, consulta.id, consulta.version);
+    if (typeof consulta.hash !== 'string' || consulta.hash !== item.hash) {
+      throw erroCatalogo('STALE', 'stale');
     }
+    /* Overlay de leitura-depois-escrita (`desk/activity-store.cjs:314-317,
+       538-539`): o último save em voo/recém-gravado vale sobre o disco. */
+    const sobreposto = estadoOverlay.get(`${pasta}|${chaveEstadoAtividade(item)}`);
+    if (sobreposto) return {item: {...item}, state: sobreposto.state, updatedAt: sobreposto.updatedAt};
+    const estado = estadoDeItemArquivo(await carregarStateAtividade(pasta), item);
+    /* `store.stateGet` fiel devolve `{item, state, updatedAt}`
+       (`desk/activity-store.cjs:533-542`; `desk/activity-host.cjs:175`); o
+       renderer lê `result.state` (`desk/src/activity.mjs:281-284`). */
+    return {item: {...item}, state: estado.state, updatedAt: estado.updatedAt};
   }
 
   async function activityStateSave(consulta = {}) {
@@ -1312,11 +1164,8 @@ function criarMetodosCartaoAtividades(deps) {
       const escopo = await escopoVigentePara(consulta.scopeRef);
       if (!escopo) throw erroTexto('sessionChangedNotSaved');
       const limpo = validarEstadoAtividade(consulta.state, idiomaAtividade());
-      const identidade = identidadePortatilAtividade(escopo.conversationId);
-      return comTravaLojaAtividade(identidade.key, async () => {
-        await adotarItensLegadosNaLoja(escopo.conversationId, {
-          id: consulta.id, versao: consulta.version, hash: consulta.hash,
-        });
+      const contexto = contextoLojaAtividade(escopo.conversationId);
+      return comTravaLojaAtividade(contexto.identidade.key, async () => {
         const {pasta, item} = await itemComIndiceAtividade(escopo.conversationId, consulta.id, consulta.version);
         if (typeof consulta.hash !== 'string' || consulta.hash !== item.hash) {
           throw erroCatalogo('STALE', 'stale');
@@ -1528,7 +1377,7 @@ function criarMetodosCartaoAtividades(deps) {
         || (specResolvido && typeof specResolvido === 'object'
           && typeof /** @type {any} */ (specResolvido).previaId === 'string'
           ? /** @type {any} */ (specResolvido).previaId : '');
-      const alvo = alvoDaRevisao(await itensDaConversaAtividade(escopoAtual.conversationId), {
+      const alvo = alvoDaRevisao(await listarItensDaLoja(escopoAtual.conversationId), {
         activityId, previaId: previaIdResolvida,
       });
       /* 6. Normalização (`desk/activity-host.cjs:124` → `activity-store.cjs:453`):
@@ -1622,7 +1471,7 @@ function criarMetodosCartaoAtividades(deps) {
      do renderer não alcança: a fonte mora na matéria, a cópia na Livre. */
 
   async function listarAtividadesDaConversa(conversationId) {
-    return (await itensDaConversaAtividade(conversationId)).map((item) => itemLeve({...item}));
+    return (await listarItensDaLoja(conversationId)).map((item) => itemLeve({...item}));
   }
 
   async function estadoDeItem(item) {
diff --git a/summa-nativo/tauri/casca-real/shim-boot.mjs b/summa-nativo/tauri/casca-real/shim-boot.mjs
index 33505f8d..a2fbb8b7 100644
--- a/summa-nativo/tauri/casca-real/shim-boot.mjs
+++ b/summa-nativo/tauri/casca-real/shim-boot.mjs
@@ -4710,9 +4710,6 @@ function obterCartaoB7() {
     sessaoAtual: () => (escopoLegadoVar
       ? {sessionId: escopoLegadoVar.token, conversationId: escopoLegadoVar.token}
       : {sessionId: sessaoB7(), conversationId: sessaoB7()}),
-    lerAtividadesLegadas: () => (leitorLegado
-      ? leitorLegado.listarAtividades()
-      : Promise.resolve({items: [], states: {}})),
     cursoAtual: () => {
       const curso = cursoAtualB7();
       return {id: curso.id, name: curso.name, pastaCurso: curso.pastaCurso};
```
