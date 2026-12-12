# Resultado B.11 — R16: defaults da transferência do porte

Escopo: `REVISAO-GERAL-B11.md` item R16 ("os defaults da transferência do
porte") + checklist da tarefa (config virgem, caminhos, feature flags,
endpoint/chaves de teste fora do build normal, seeds de harness fora do
produto). Estado desejado: o binário **sem nenhuma `SUMMA_NATIVO_*`**
comporta-se como o app instalado 1.5.3 — casca real ligada, setup e flush
incondicionais, pastas de produção nomeadas, config virgem nascendo em
`needsSetup`. Prova de boot real: bundle normal (sem features), `env -i`
com `HOME` sintético em `/tmp` — nenhuma escrita na pasta/vault reais.

## Tabela ponto a ponto

| Ponto | 1.5.3 (fiel) | Porte antes | Porte depois | Prova |
|---|---|---|---|---|
| P1 Gate `SUMMA_NATIVO_CASCA` (janela/menu/foco/barra atrás dele) | Sem gate: app é sempre a casca (`desk/main.cjs`, setup direto) | Só `=1` ligava; sem env abria o calço | Default ligado; só `=0` (aparado) desliga. `casca_real_ligada_de` em [lib.rs:698](src-tauri/src/lib.rs:698) | Teste puro `casca_ligada_por_default_e_so_o_zero_desliga` ([lib.rs:1566](src-tauri/src/lib.rs:1566)); boot limpo abaixo (`[casca-janela] colocada` sem env) |
| P2 Flush no fechamento (`CloseRequested` → `casca_fechar_janela`) | Incondicional (`onSaveFlush` do boot fiel) | Atrás do mesmo gate `=1` | Mesmo braço, agora por default (mesma função pura de P1) | Boot loga `desk.onSaveFlush "ouvindo para o fechamento da janela (B.10)"` sem env; fechamento GUI ver Limites |
| P3a Pasta de dados (`SUMMA_NATIVO_CASCA_DIR`) | `defaultUserDataDirectory`: `<appData>/Mesa de Estudos` (`desk/user-data.cjs`) | `~/Library/Caches/summa-nativo/casca-b1` em tudo | Produção fiel por plataforma (`Mesa de Estudos`: `Library/Application Support` / `%APPDATA%` / `XDG_CONFIG_HOME`\|`.config`). `dir_casca_de` em [lib.rs:83](src-tauri/src/lib.rs:83), nome em [lib.rs:76](src-tauri/src/lib.rs:76) | Teste puro `pasta_sem_env_e_a_de_producao_fiel` ([lib.rs:1587](src-tauri/src/lib.rs:1587)); boot criou `Mesa de Estudos/` sob o `HOME` sintético |
| P3b Pack GeoGebra (`SUMMA_NATIVO_GGB_PACK`) | Instalada: `runtime/geogebra`; fonte: `desk/.runtime/geogebra` (`geogebra-pack.cjs`) | `~/Library/Caches/summa-nativo/ggb-pack-b4` (mac) / `~/.cache/...` | `<pasta de dados>/geogebra`; env continua mandando. `diretorio_do_pack_de` em [ggb.rs:34](src-tauri/src/ggb.rs:34) | Teste puro `pack_sem_env_mora_na_pasta_de_dados` ([ggb.rs:362](src-tauri/src/ggb.rs:362)) |
| P4 Config virgem (`SUMMA_NATIVO_CASCA_VIRGEM`) | Sem `config.json`: `needsSetup` (boot-config fiel) | Só `=1` forçava virgem; sem env, sem config já caía na semente em modo config | Default virgem; só `=0` desliga. `virgem_de` em [lib.rs:710](src-tauri/src/lib.rs:710) | Teste puro ([lib.rs:1577](src-tauri/src/lib.rs:1577)) + boot JS real `criarMetodosConfig` sem config → `needsSetup=true`, `courses=[]`, com e sem o campo (`tests/casca-b11-r16-defaults.test.mjs`) |
| P5 Feature flags do atualizador | Updater sempre ligado (host Electron) | `default-features=false`: plugin só com `--features atualizador{,-teste}` | **Sem mudança de default** (ver D-R16-4): produção segue opt-in com overlay nomeado | `cargo test` 121/0/1; teste JS varre `Cargo.toml`/`tauri.conf.json` (abaixo) |
| P6 Endpoint/chave de teste no build normal | — (produção é a única) | Chave/endpoint `127.0.0.1` só em `tauri.updater-teste.conf.json` + feature `atualizador-teste` | **Sem mudança**: continua fora; agora com guarda de regressão | Teste JS lê a credencial do overlay de teste e falha se ela ou o endpoint aparecerem em `tauri.conf.json`, `Cargo.toml`, `src/*.js`, `src-tauri/src/*.rs`, `vite.config.js`, `index.html`; base sem `plugins.updater` |
| P7 Seeds de harness fora do produto | Ferramentas de prova fora do bundle | `testes-janela/`, `updater-teste/`, `scripts/provar-*`, `fixtures-capturas/` fora dos inputs do Vite (só `index.html`+`casca.html`) | **Sem mudança estrutural**; harnesses do calço ganharam `CASCA=0`+dir tmp explícitos (ver abaixo) | `vite.config.js` (inputs), `dist/` do build normal sem pastas de harness; suítes verdes |
| P8 Demais costuras sem env (tutor fake, arXiv, PDF da casca, medir/rolar/tema, espelho debug, atualizador envs, notificações, zen fake, comando GeoGebra, log sem abrir, lado de prova) | Sem equivalentes (são costuras do porte) | Inertes sem a env (conferido na B.11) | **Sem mudança** | `test_costuras_inertes` (Rust) + `test:parity`; nenhum default novo vazou |
| P9 Busca no vault real (B7#5) | `vaultPath` da config do usuário | Sempre corpus isolado (pasta de prova) | Habilitado por P3a (o `vaultPath` de produção é lido); prova real segue pendente | Nota no item B7#5 do [PARIDADE.md](../fase-1/PARIDADE.md) (sem mexer em caixas); prova aqui só com `HOME`/vault sintéticos |

Harnesses do calço que passaram a pedir `SUMMA_NATIVO_CASCA=0` + pasta tmp
(os de casca já pediam `=1`+dir e seguem iguais): `testes-janela/executar.mjs`
(base da `SessaoApp`, casos da fatia), `updater-teste/executar.mjs` e
`summa-nativo/medidas/rodada-generica.mjs`. Shim tocado só em comentário
(`casca-real/shim-boot.mjs`), `casca.html` regenerado; `casca-real/src/`
intocado (fidelidade 673).

## DECISÕEs

- **D-R16-1 (gate invertido).** 1.5.3: sem gate · porte antes: `=1` opt-in ·
  recomendação: aceitar a inversão da fatia sugerida da R16 (implementado);
  o calço vira opt-out explícito `=0` · **visível: sim** — boot sem env abre
  a casca (paridade com a fiel; é o comportamento que a R16 pede).
- **D-R16-2 (pasta compartilhada, layout plano).** 1.5.3: `Mesa de Estudos/`
  com `runtime/` dentro · porte: pasta única plana (`config.json`,
  `estado.json`, …) · recomendação: nomear a produção agora mantendo o
  layout plano; unificar o split `configDir`+`runtime` (e rename
  `identifier`/`productName`) na transferência, no repo da Summa ·
  **visível: não** (mesma tela; migração de dados é do dono).
- **D-R16-3 (modo legado sintético).** 1.5.3: nunca inventa curso ·
  porte: `dadosLegadosB1` só se `casca_config_ler` falhar — inalcançável no
  binário real (o comando sempre responde a forma válida) ·
  recomendação: remover ou virar `needsSetup` no repo da Summa ·
  **visível: não** no binário atual.
- **D-R16-4 (atualizador de produção).** 1.5.3: ligado com endpoint real ·
  porte: feature opt-in + overlay de produção com placeholder inválido
  nomeado (B.10) · recomendação: Lucas define endpoint/chave reais e decide
  o default neste repo; aqui só a guarda de teste fora do build normal ·
  **visível: não** (tempo de build).
- **D-R16-5 (pack no cache antigo).** Quem guardou o pacote em
  `Library/Caches/summa-nativo/ggb-pack-b4` precisa movê-lo para
  `<dados>/geogebra` ou setar `SUMMA_NATIVO_GGB_PACK` · **visível: não**
  (sem pacote o fallback já era o applet web, como na fiel).

## Limites honestos

- **Fechamento com flush não foi exercitado pela GUI nesta sessão:**
  `osascript` sem autorização de AppleEvents (`-1743`); provados o boot
  limpo, o setup incondicional e o registro `onSaveFlush`. O braço
  `CloseRequested` é o mesmo provado na B.12 com `=1` — a R16 só vira o
  default do gate que o protege.
- O binário cru (sem `.app`) aborta no `UNUserNotificationCenter`
  (`bundleProxyForCurrentProcess is nil`, pré-existente da B.8). A prova
  usa o bundle, como todos os harnesses.
- Caminhos Windows/Linux são provados por teste puro (host macOS); os
  bundles CI cobrem a compilação, não o boot.
- Layout plano vs. split fiel `configDir`+`runtime/` fica para a
  transferência (D-R16-2); a prova contra o vault real segue `[~]` do
  B7#5 (P9), sem tocar dado real.

## Saídas reais (worktree `t3/r16-defaults-transferencia-porte`)

```
npm test            → ℹ tests 401 · pass 401 · fail 0   (antes: 397; +4 da R16)
npm run check       → check: sintaxe ok em 196 arquivos.
verify:fidelidade   → ok — 673 arquivos conferem com desk/src v1.5.3
test:parity         → test:parity: 3 verificadores de paridade ok.
test:proof          → ok — provas verdes (77 módulos vendored, 75 artefatos)
test:tear           → PASS lateral-entrega — 200/200 (2400 steps)
cargo test (trava)  → test result: ok. 121 passed; 0 failed; 1 ignored
tauri build (normal)→ Finished 1 bundle (22.22 MiB), exit:0
boot env -i, HOME sintético, bundle normal:
  [casca-janela] monitores=1 … alvo=Some(0)
  [casca-janela] colocada x=69 y=49 w=1191 h=763 guardados=false fonte=nenhum
  [casca-menu] atualizado accelerators=6 conferir=true
  arquivos criados sob <HOME sintético>/Library/Application Support/Mesa de Estudos/:
  janela-limites.json, estado.json, desk.log, estudo/, livros/
```
