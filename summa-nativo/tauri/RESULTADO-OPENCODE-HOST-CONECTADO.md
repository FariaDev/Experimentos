# RESULTADO — Host OpenCode: estado "Conectado" sintético nos provedores curados pelo fake/semente existentes (opencode-host-conectado, item 11)

**Worktree:** `/Volumes/Hd 1tb/summa-slices/opencode-host-conectado` · **branch:** `t3/opencode-host-conectado` · **base:** `dc76a716`
**Código/CI (headSha):** `dfcd6fc5fd4e81863c1073a362a1fd67f2c6ec67`
**CI:** run `50477938647` — https://github.com/FariaDev/Experimentos/actions/runs/50477938647 — `conclusion: success` (attempt 1), `headSha: dfcd6fc5fd4e81863c1073a362a1fd67f2c6ec67` (conferido). Verdes: `confirmar SHA`, `checagem rápida` (macos/windows/linux), `testes` (macos/windows/linux), `dois monitores Linux`, `notificacao Linux`. Sem instaladores (path filter); sem app/captura/Mac suite.
**Commit único do código (sem `Co-Authored-By`):** `dfcd6fc5` — fake/semente, validador, tela e testes. Este relatório entra em commit próprio `[skip ci]` no topo (mesmo código do CI).
Nada em `casca-real/src`, `casca-real` shim, `casca.html`, `src-tauri`/Rust, allowlist, `MODULO.txt`, guarda, critérios, tolerâncias, prazos ou workflow. Nenhum dado real, credencial, `auth.json`, `opencode.db` ou rede real tocados; nenhum `pkill`/captura/app aberto. PARIDADE/ESTADO intocados (`[~]` continua).

## O que foi criado (extensão mínima do fake/harness existente, sem sonda/servidor novo)
- `testes-fakes/fake-opencode.mjs`: `seedSessions` virou `seedServe` e, além de `sessions`, aplica `connections` do mesmo arquivo apontado por `FAKE_OPENCODE_SEED` (`fake-seed.json`) em `serve.connections` (o objeto que `integrationRoute` devolve em `GET /api/integration`). Campos documentados no comentário (linhas 1198-1218): `{sessions?:{<ses_…>:{messages:[…],model?}}, connections?:{<integrationId>:[{type:'credential'|'env', id, label, method}]}}` — o mesmo formato da opção `connections` e da rota; só valores sintéticos, sem token real. Nenhuma env nova (reaproveita `FAKE_OPENCODE_SEED`); chamada em `:1314`.
- `scripts/estado-travado/nucleo.mjs`: `PROVEDORES_CURADOS_OPENCODE` (ids de `CURATED` da 1.5.3) e `conexoesOpenCodeSinteticas(ids)` → `{<id>:[{type:'credential', id:'cred_sintetica_<id>', label:'Conta sintética', method:'oauth'}]}` (sem token/segredo). Opção `conectados` no preset `opencode-host` (`prepararPreset`, `:598-605`): valida lista não vazia de provedores curados, erro com `conectados=…` recebido + esperado (p.ex. `['anthropic']`, `'openai'`, `[]`). `escreverConexoesFake` (`:968-978`) grava/mergeia `fake-seed.json` na raiz da semente (após `historico`, preservando `sessions`), chamado em `:1036`; fora da projeção → hash fiel×porte igual ao default (provado em teste).
- `scripts/par-telas/opencode-apoio.mjs`: `TEXTOS_PROVEDORES_CONECTADOS`; `abrirProvedoresFiel(cdp, aguardar, {esperadoStatus})` (padrão `'Não conectado'`, telas antigas intocadas) espera `.op-status` incluso `Conectado`; `validarProvedoresConectado` exige `#cfg-opencode-providers`, `role=list` (`desk/src/opencode-providers.mjs:403`), textos "Entrar com uma conta"/lead/ChatGPT/OpenAI/Grok/xAI/`Conectado`, 2× status exato `Conectado`, 0× `Não conectado` e 0× botão `Entrar` (estrutura da linha connected, `:323-329`); erros sempre com recebido/esperado.
- `scripts/par-telas/opencode-provedores-conectado.mjs`: tela nova `id: opencode-provedores-conectado`, estado `opencode-host`, `opcoesEstado: {conectados: ['openai','xai']}`, escopo `#cfg-opencode-providers`; fiel usa `desk-open-settings {section:'pastas'}` + espera `Conectado`; porte com as mesmas ops da tela de provedores (⌘, + aba `0.10, 0.5486`). O `FAKE_OPENCODE_SEED` é posto automaticamente nos dois lados por `opcoesAmbienteDaTela` (`capturar-par-tela.mjs:100-101`) ao existir `<raiz>/fake-seed.json`; `capturar-par-tela.mjs` não mudou.
- `scripts/par-telas/index.mjs` (+1 tela) e `tests/par-telas.test.mjs` (`ESPERADAS` +1). Novo `tests/opencode-host-conectado.test.mjs` (5 testes).

## Vermelho → verde e gates
- **Vermelho** antes da implementação (`node --test tests/opencode-host-conectado.test.mjs`, exit 1): `tests 5 / pass 0 / fail 5` — `AssertionError ... expected true, actual false` em `fake-seed.json escrito na raiz`; `Missing expected exception: provedor fora dos curados`; `AssertionError: tela registrada em par-telas/index.mjs`; `Error: fake serve saiu antes de anunciar (código 1; ENOENT .../fake-seed.json)`; `TypeError: Cannot read properties of undefined (reading 'validar')`.
- **Verde** depois: `tests 5 / pass 5 / fail 0` (semente conectados nos 2 temas: fake-seed igual nos dois lados, hash igual ao default e conferindo no disco, sem `sk-`/`Bearer`/token; inválidos; tela/escopo/`FAKE_OPENCODE_SEED` nos dois lados; fake executável servindo as connections + `providerView` 1.5.3 `[['openai','connected'],['xai','connected']]`; validador bom e negativos). `tests/par-telas.test.mjs` + `tests/opencode-host-recaptura.test.mjs` verdes (15/15).
- **Gates:** `git diff --check` exit 0; `npm run check` → `sintaxe ok em 682 arquivos` + `guarda-sementes: ok — 57 entrada(s) na allowlist; 199 declarações no módulo`; `npm test` → `tests 2028 / suites 9 / pass 2025 / fail 0 / skipped 3`; `npm run verify:fidelidade` → `673 arquivos conferem com desk/src v1.5.3`; `npm run test:tear` → `200/200 passed, 0 failed (2400 steps)`. Sem Rust tocado (não houve `cargo test`).

## Comandos para a orquestradora (em `summa-nativo/tauri`, binário do porte com `prova-relogio` via `SUMMA_TAURI_FEATURES=prova-relogio`; `SUMMA_PORTE_BIN` aponta o bundle/cópia)
```
node scripts/capturar-par-tela.mjs opencode-provedores-conectado claro
node scripts/capturar-par-tela.mjs opencode-provedores-conectado escuro
```
Saída em `capturas-prova-altura-linha/`; o runner confere hash igual no disco e compara a estrutura escopada `#cfg-opencode-providers`. O fake sobe nos dois lados (`LEARNING_DESK_OPENCODE` na fiel; `SUMMA_NATIVO_TUTOR_FAKE=1` no porte) com `FAKE_OPENCODE_SEED=<raiz>/fake-seed.json` levando `{connections:{openai:[...],xai:[...]}}`, sem credencial.

## O que pode falhar na primeira execução
- **Fração do porte:** `0.10, 0.5486` é a mesma da 6ª aba "Pastas e programas" da tela `opencode-provedores` (a 2ª aba medida em `leitores.mjs` é `0.1305, 0.3086`; 40 px + 2 px por linha sobre a barra de título ~32 px); se o centro da aba deslocar, o clique erra o alvo e `validar` nomeia recebido/esperado — ajustar `porte.ops`.
- **Espera da fiel:** `abrirProvedoresFiel` exige os dois `.op-status` com `Conectado` (substring); o fake precisa ter recebido `FAKE_OPENCODE_SEED` (o env chega ao filho do app como no par `tutor-real`; se não chegar, o painel fica em "Não conectado" e a espera nomeia o estado).
- **Lista Zen ao vivo na fiel:** o caveat do `RESULTADO-OPENCODE-HOST-RECAPTURA.md` continua valendo (o estado `opencode-host` não usa `DESK_TEST`); nada mudou nessa fatia.

## Citações 1.5.3 (arquivo:linha)
- Integração: `desk/opencode-providers-host.cjs:82` (`GET /api/integration`), `:103` (`providerView`); porte lê a mesma rota em `casca-real/provedores-shim.mjs:444-463` e `casca-real/apoio-shim.mjs:1812-1818` (só leitura, nada alterado).
- Estado: `desk/src/opencode-providers-state.mjs:19-21` (`CURATED` openai/xai), `:90-96` (`statusOf`: `credential`/`env` → connected; `needs_auth` → expired), `:100-102` (`usesEnvironment` só `env`), `:115-123` (`integrationOf` lê `connections`), `:216-223` (`providerView`).
- UI: `desk/src/opencode-providers.mjs:71-75` (`statusText` → `Conectado`), `:318` (`.op-status`), `:323-329` (linha `connected` não desenha "Entrar"/chave), `:403` (lista `role=list`); `desk/index.html:604,634` (`#settings-sec-pastas`, `#cfg-opencode-providers`); `desk/src/locales/pt-BR.json:3300` (`"Conectado"`), `:3303` (`"Não conectado"`), `:3297-3298` (título/lead).
- Fake/semente: `testes-fakes/fake-opencode.mjs:1198-1218,1314` (`seedServe`/`connections`), `:1018-1021,1023-1029` (formato da connection e `/api/integration`); `scripts/capturar-par-tela.mjs:99-102` (`FAKE_OPENCODE_SEED` automático).

## Lacunas
- Captura, PNGs, comparador, triagem de CAIXA/line-height, aceite e `[~]` do item 11 ficam com a orquestradora/Duet; nenhum app/captura foi aberto. PARIDADE/ESTADO intocados.
- O par de origem tinha "Conectado" via cópia de login real; aqui é o mesmo estado visual (`Conectado`, linha `connected`, sem "Entrar") com connection sintética `type:'credential'` sem token — não é conta real nem valida credencial.
- O default das telas existentes não muda: sem `conectados`, `fake-seed.json` não é escrito (teste prova) e `opencode-provedores` segue em "Não conectado".
- Se a captura real mostrar estrutura divergente na linha conectada (p.ex. outro texto/atributo além de `Conectado`), o validador acusa recebido/esperado; ajuste restrito a `opencode-apoio.mjs`/`opencode-provedores-conectado.mjs`.

## Diff do app (sem `casca.html`)
App (`casca-real/`, `src-tauri/`, `casca.html`): **vazio** (nenhum byte; só `scripts/`, `testes-fakes/` e `tests/`). `git diff --stat dc76a716..dfcd6fc5 -- summa-nativo/tauri ':(exclude)summa-nativo/tauri/casca.html'`:
```
 summa-nativo/tauri/scripts/estado-travado/nucleo.mjs        |  38 +++-
 summa-nativo/tauri/scripts/par-telas/index.mjs              |   2 +
 summa-nativo/tauri/scripts/par-telas/opencode-apoio.mjs     |  41 +++-
 summa-nativo/tauri/scripts/par-telas/opencode-provedores-conectado.mjs | 38 ++++
 summa-nativo/tauri/testes-fakes/fake-opencode.mjs           |  21 +-
 summa-nativo/tauri/tests/opencode-host-conectado.test.mjs   | 211 +++++++++++++++++++++
 summa-nativo/tauri/tests/par-telas.test.mjs                 |   2 +-
 7 files changed, 341 insertions(+), 12 deletions(-)
```
