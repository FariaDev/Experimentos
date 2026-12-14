# Resultado — fix-isolamento (orq3)

- 2026-12-14 16:41 -03 — Leitura do pedido e do REGRAS.md; mapa do Tauri 2.13/wry 0.58 (profile_identifier = data_store_identifier no macOS, perfil WebView2 no Windows, data_directory no Linux), dos roteiros de captura e do harness do updater. Desenho fechado; implementação começando.
- 2026-12-14 17:05 -03 — Rust: módulo isolamento_webview.rs (identificador sha256 do caminho absoluto, testes com vetor do shasum) ligado na principal (config em memória antes do build), lateral, impressão e material PDF (macOS/Windows profile_identifier; Linux data_directory derivado). JS: encerrar-captura.mjs (apagar validado por identificador, matar serve pelo banco na base) + gancho de saída em isolamento-captura.mjs; sonda casca_storage_prova em janela.rs/shim-boot (casca.html regenerado). 5 roteiros legados migrados. Testes de isolamento verdes (node --test nos dois arquivos).
- 2026-12-14 17:20 -03 — npm test 766 (765 pass, 1 skip Linux, 0 fail), verify:fidelidade ok (673), check ok (307), cargo test 299 pass. Bundle assinado construído e copiado para /tmp/summa-fixiso-bundle. Prova no app: passos 1–3 verdes (grava/lê null na B/lê na A reaberta); loja por perfil localizada no disco em WebsiteDataStore/<uuid minúsculo> (caminho corrigido e limpeza confirmada no disco); passo da lateral via sonda de turno estourou o teto sob carga — sonda `soltarler` adicionada (abre a lateral pelo `soltarLateralPorte` do shim), rebuild em fila na trava.

## O que mudou

1. **Armazenamento por base** — `src-tauri/src/isolamento_webview.rs` (novo):
   função pura única `identificador_armazenamento` = primeiros 16 bytes do
   SHA-256 do caminho absoluto da pasta da casca (relativo vira absoluto
   lexical, sem tocar o disco). Com `SUMMA_NATIVO_CASCA_DIR` definida e não
   vazia, o `run()` ajusta a config do contexto EM MEMÓRIA antes do build
   (`profile_identifier` na janela `principal`; título/tamanho/posição e
   ordem de criação intactos) e as janelas secundárias passam por
   `aplicar()` — lateral (`janela.rs`), impressão (`impressao.rs`) e as
   duas do material (`material_pdf.rs`, macOS e não-macOS). Sem a
   variável, nada muda. No Tauri 2.13 o `data_store_identifier` está
   deprecado em favor de `profile_identifier`, que no macOS cai no mesmo
   `WKWebsiteDataStore(forIdentifier:)` (fonte do tauri-runtime-wry lida
   no cache: `profile_identifier.or(data_store_identifier)`) e no
   Windows vira perfil nomeado do WebView2; no Linux (onde o perfil é
   ignorado) o isolamento é `data_directory` derivado
   (`<casca>/xdg-data/principal/webview-<hex>`, com `XDG_DATA_HOME`
   apontado para dentro da base antes do build).
   Conferido no disco: a loja do perfil mora em
   `~/Library/WebKit/<bundle>/WebsiteDataStore/<uuid minúsculo>`.
   Sonda de prova `casca_storage_prova` (env `SUMMA_NATIVO_STORAGE_PROVA`:
   `ler|gravar|soltarler <chave>`, validada no Rust) executada pelo shim
   da casca em qualquer janela, com o resultado no log do stderr;
   `soltarler` abre a lateral pelo `soltarLateralPorte` real do shim.
2. **Limpeza** — `scripts/encerrar-captura.mjs` (novo), re-exportado por
   `scripts/isolamento-captura.mjs`: `identificadorArmazenamentoWebview`
   (espelho exato do Rust), `caminhoArmazenamentoWebview` (macOS
   `WebsiteDataStore/<uuid>`, Windows
   `EBWebView/WV2Profile_<hex>` sob o LOCALAPPDATA, Linux
   `<casca>/xdg-data/principal/webview-<hex>`),
   `apagarArmazenamentoWebview` (valida o identificador e os pais
   esperados ANTES de apagar; nunca apaga o `WebsiteData`
   compartilhado) e `encerrarCapturaIsolada(iso, dirsCasca, opcoes)`
   (+ versão síncrona). `criarBaseIsolada` registra a base e
   `ambienteIsolado` registra as raízes/pasta efetivas; um gancho único
   de `exit` roda a limpeza síncrona no fim normal, no erro e após o
   SIGKILL do próprio roteiro. `registrarRaizDaProva`/
   `registrarDirCascaDaProva` cobrem roteiros com HOME/pasta próprios.
3. **Servidor OpenCode** — `ehOpencodeServeDaBase` (pura) + coleta por
   `lsof +D` nas raízes da prova e comando via `ps`: só encerra
   (SIGTERM → teto → SIGKILL) quem tem `opencode/opencode.db` aberto sob
   a própria base; `--service` e qualquer banco sob o `~/.local/share`
   real nunca encerram (sem lsof/ps, nada encerra pelo nome).
4. **Trava contra regressão** — `problemasDeIsolamentoDeRoteiro` (pura,
   em `isolamento-captura.mjs`) + teste em
   `tests/isolamento-limpeza.test.mjs` que varre os roteiros que lançam
   porte/fiel e reprova quem não importa o módulo comum ou não cria a
   base por ele. Os 5 legados sem o módulo foram migrados (abaixo).
5. **Extra (atualizador instável)** — em `updater-teste/executar.mjs`,
   os casos `sem-versao-nova` e `assinatura-invalida` agora esperam
   `primeira_pintura` com `esperarCondicao` dentro do teto do caso
   (recebido pelo `verificar`) antes de afirmar o evento.

`casca.html` foi regenerado só pelo gerador (`scripts/gerar-shim-casca.mjs`)
a partir de `casca-real/shim-boot.mjs`; `casca-real/src` intocado
(verify:fidelidade confirma). Nova prova reutilizável:
`scripts/prova-isolamento-webview.mjs`.

## Provas (saídas reais, bundle copiado para /tmp/summa-fixiso-bundle)

- `npm test` → exit 0: `tests 766, pass 765, fail 0, skipped 1` (skip = apagar no Linux, fora do macOS).
- `npm run verify:fidelidade` → `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu)`.
- `npm run check` → `sintaxe ok em 307 arquivos`.
- `cargo test` (pela trava, CARGO_TARGET_DIR compartilhado) → `299 passed; 0 failed; 1 ignored`; novos: `identificador_eh_sha256_do_caminho_absoluto`, `caminho_relativo_vira_absoluto_lexical`, `sem_pasta_da_casca_nao_ha_isolamento`, `hex_tem_32_minusculos`, `storage_prova_aceita_so_ler_e_gravar_de_um_token` — todos ok.
- Vetor cruzado Rust↔JS: `/tmp/base-a` → `496e898835828558b342d6e9032ed2b7` nos dois lados (o Rust confere contra o `shasum -a 256` independente).
- **App real** (`SUMMA_TESTE_BIN` = cópia do bundle desta árvore;
  `node scripts/prova-isolamento-webview.mjs`):
  ```
  manifesto compartilhado antes: 15 arquivos em ~/Library/WebKit/dev.fariaexperiments.summa-nativo-tauri/WebsiteData
  PASSO 1 A grava a chave (principal relê o valor gravado)
  PASSO 2 B não vê a chave de A
  PASSO 3 A reaberta conserva a chave
  PASSO 4 a janela lateral de A lê a mesma chave da principal
  PASSO 5 A e B simultâneas seguem separadas
  PASSO 6 armazenamento compartilhado intacto (manifesto igual)
  PASSO 7 limpeza apagou os dois armazenamentos (serves encerrados: 0)
  RESULTADO: 7/7 PASS
  ```
  O manifesto é caminho+tamanho+mtime de `WebsiteData` (a loja
  compartilhada) antes/depois, idêntico; as lojas dos perfis moram em
  `WebsiteDataStore/` ao lado e foram apagadas no passo 7 (conferido no
  disco com `existsSync`).
- **Fiel**: `capturar-153-g4.mjs claro paleta` (B6_BASE em /tmp próprio),
  observado por um condutor externo: ANTES `[27840, 76726, 90596]`
  (os seus, intactos ao fim, inclusive o `--service` 76726); durante a
  captura nasceu o serve novo `4997`; ao fim `NOVOS VIVOS AO FIM: []` —
  PASS. A foto da captura (matéria sintética "Estudo (B.1)", paleta ⌘K
  aberta sobre o PDF sintético de 1000 pp.) foi aberta e conferida.
  A fiel levou SIGKILL do roteiro, logo quem encerrou o 4997 foi a
  limpeza comum na saída do roteiro.
- `npm run test:janela` com a cópia deste bundle → `10/10 casos passaram em 62.8 s`, exit 0.
- `npm run test:atualizador` → **10 corridas seguidas, 3/3 PASS nas 10**
  (saída de cada corrida com `RESULTADO: 3/3 PASS`).

## Como cada teste de regressão falha sem a correção

- **Varredura de roteiros** (`todo roteiro que lança porte ou fiel...`):
  sem o módulo comum, `problemasDeIsolamentoDeRoteiro` devolve as duas
  faltas (saída real sobre um roteiro sintético novo):
  `["sem import de ./isolamento-captura.mjs", "sem criarBaseIsolada( (isolamento e limpeza comuns)"]`.
  Antes da migração, os 5 legados (capturar-153-b11editor, capturar-153-b11pend,
  provar-tauri-b11editor, provar-tauri-b11pend, provar-tauri-b11porte)
  apareciam sem import nenhum no levantamento.
- **Identificador/vetor** (Rust e JS): sem a função pura derivada do
  caminho, a prova do app real quebra no passo 2 ou 3 — B lendo o valor
  de A (loja compartilhada por bundle-id, o incidente relatado) ou A
  reaberta lendo `null`. Não rodei o binário pré-correção para reproduzir
  o passo 2 vermelho; o mecanismo pré-fix é o do problema (uma prova
  nasceu em "Compacta" por preferência herdada).
- **Apagar validado**: o teste monta `WebsiteData/Default` e uma loja
  vizinha e afirma que só a pasta do identificador sai; uma limpeza que
  apagasse `WebsiteData` ou a pasta errada falharia nessas asserções
  (e o manifesto do passo 6 da prova real pegaria o compartilhado mexido).
- **Matriz do serve** (`ehOpencodeServeDaBase` + processo real): sem a
  identificação pelo banco, `--service` e o banco em `~/.local/share`
  seriam encerráveis por nome, ou nada seria encerrado — o comportamento
  pré-fix medido no pedido (38 órfãos) e o contra-exemplo vivo desta
  prova (o 4997 só morreu pela limpeza; a fiel tinha levado SIGKILL).
- **`storage_prova_de`** (Rust): sem a validação, qualquer verbo/forma
  passaria para o shim executar no `localStorage`; o teste lista as
  recusas (`apagar`, sem chave, tokens a mais).

## O que não foi verificado

- **Windows e Linux em execução**: não há máquina aqui. Os caminhos
  derivam da fonte do Tauri 2.13/wry 0.58.2 lida no cache do Cargo
  (perfil WebView2 `WV2Profile_<hex>` sob `EBWebView`; `data_directory`
  no Linux). O código `cfg(linux)` do Rust não foi compilado neste Mac
  (`cargo check` daqui não o cobre); o teste de apagar no Linux roda em
  CI (skipado no macOS). No Windows sem `lsof`, a coleta devolve [] e
  nada é encerrado pelo nome (a limpeza do armazenamento funciona).
- O passo da lateral usa a sonda `soltarler` (abre a lateral pelo
  `soltarLateralPorte` real do shim, o mesmo comando do clique de
  soltar) em vez da sonda de turno em modo `detach`: esta estourou o
  teto de 420 s sob carga/janela oculta em duas corridas (a principal
  lia certo; a lateral nunca chegava a abrir). A janela lateral é a
  real, criada pelo Rust, e quem lê a chave é o shim dela.
- `profile_identifier` substitui o `data_store_identifier` citado no
  pedido: no 2.13 o segundo está deprecado e os dois caem no mesmo
  `WKWebsiteDataStore` no macOS (mesma pasta no disco, conferida).
- Roteiros legados fora da família varrida (bibliotecas como
  `captura-cdp.mjs`, que recebe base pronta do chamador) não são
  cobertos pela trava; todos os que lançam porte/fiel por si estão.

## Roteiros cobertos (81)

Família `scripts/capturar-153-*.mjs` (40), `scripts/provar-tauri-*.mjs`
(37) e `scripts/prova-*.mjs` (4: barra-janela, notify-linux,
notify-windows e a nova prova-isolamento-webview): todos importam
`./isolamento-captura.mjs` e criam a base por `criarBaseIsolada`, logo
passam pelo isolamento e pela limpeza comuns (gancho de saída + ambiente
registrado). Migrados nesta fatia (estavam sem o módulo):
`capturar-153-b11editor.mjs`, `capturar-153-b11pend.mjs`,
`provar-tauri-b11editor.mjs`, `provar-tauri-b11pend.mjs`,
`provar-tauri-b11porte.mjs` — bases próprias preservadas, com
`registrarRaizDaProva`/`registrarDirCascaDaProva` apontando o gancho
para as raízes e pastas que eles já usavam. `testes-janela/executar.mjs`
e `updater-teste/executar.mjs` já usavam o módulo e ganham a limpeza
pelo mesmo gancho.

Disco livre no fim: 37429240 KiB em `/`.
