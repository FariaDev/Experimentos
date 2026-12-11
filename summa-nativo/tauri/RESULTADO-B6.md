# Resultado B.6 — Configurações, setup, i18n, diálogo nativo e título (Tauri)

A tela de Configurações inteira está funcional sobre dados reais
isolados, fiel à 1.5.3: aparência (tema claro/escuro/auto com efeito
real, acento, densidade), leitura, layout, acessibilidade, atalhos e
provedores leem e gravam o `config.json` isolado
(`SUMMA_NATIVO_CASCA_DIR`), nunca a config do usuário. O setup de
primeira abertura funciona num runtime virgem dos dois lados: criar a
matéria abre, funciona e persiste. O inglês está completo, com troca
pt→en→pt provada em tela e sem chave crua visível. O "Abrir PDF…"
usa o diálogo nativo do plugin de diálogo do Tauri (fecha a DECISÃO
B.2 nº 1), o título da janela acompanha a matéria (fecha a DECISÃO
B.2 nº 6 no título) e o cofre de chave é Keychain de verdade via FFI
(fecha a DECISÃO B.3 nº 14 no nível de comando). Atalhos de
Configurações provados (⌘, abre a tela, ⌘/ abre o Guia, editor grava
e persiste remap); o resto do menu nativo segue stub nomeado com dono
(boot/casca final). Pares lado a lado 1.5.3 × Tauri claro/escuro
commitados em `capturas/`.

## O caminho real seguido

Provado nas capturas e logs de prova da pasta isolada
`casca-b6-prova` (0 linhas `SUMMA_CASCA_ERRO` no log da rodada
principal), nesta ordem:

1. **Config real ponta a ponta.** O renderer fiel chama
   `window.desk.getConfig`/`saveConfig`
   ([config-metodos.mjs:281](casca-real/config-metodos.mjs:281) e
   [config-metodos.mjs:286](casca-real/config-metodos.mjs:286)); o shim
   invoca `casca_config_ler`/`casca_config_gravar`
   ([config.rs:85](src-tauri/src/config.rs:85) e
   [config.rs:101](src-tauri/src/config.rs:101)), que leem e gravam o
   `config.json` do diretório isolado. O efeito foi visto: tema
   Escuro aplicado e revertido a Claro na tela (pares
   `config-par-escuro`/`config-par-claro`), e a troca de idioma
   persistiu pelos reloads (EN na captura `config-tauri-en`, PT de
   volta na rodada seguinte, mesmo `config.json`).
2. **A tela inteira sobre os mesmos hosts.** Matérias, Leitores,
   Abas, Recursos da mesa, Aparência e avisos e Pastas e programas
   pintam e gravam pelas mesmas chamadas da 1.5.3 — favoritos
   (`casca_bookmarks_ler/gravar`,
   [config.rs:118](src-tauri/src/config.rs:118)/
   [config.rs:124](src-tauri/src/config.rs:124)), presets de layout
   (`layoutPresetsGet`/`layoutPresetsSave` reais no log), lista de
   PDFs do passo do setup (`casca_listar_pdfs`,
   [config.rs:216](src-tauri/src/config.rs:216)) e troca de matéria
   (`switchCourse` real). A semântica (defaults de painéis, teto de
   favoritos, forma `{mode, item:{name, path, page}}`) foi portada da
   fonte 1.5.3 e codificada em
   [casca-config.test.mjs](tests/casca-config.test.mjs) (21 testes).
3. **Setup virgem funcional dos dois lados.** Com
   `SUMMA_NATIVO_CASCA_VIRGEM=1` o Rust semeia um dir sem matérias
   ([lib.rs:146](src-tauri/src/lib.rs:146)); o `needsSetup` fiel
   (sem cofre utilizável E sem matéria nenhuma —
   [config-metodos.mjs:194](casca-real/config-metodos.mjs:194),
   [config-shim.mjs:216](casca-real/config-shim.mjs:216)) abre o
   assistente de 7 passos. Criar "Cálculo I" persistiu no
   `config.json` isolado e o boot seguinte abriu configurado, com o
   título sincronizado. Par virgem lado a lado:
   [setup-par-virgem.png](capturas/setup-par-virgem.png). Os defaults
   e a preparação de pasta vêm de `casca_primeira_defaults`/
   `casca_primeira_preparar`/`casca_primeira_resolver`
   ([config.rs:359](src-tauri/src/config.rs:359)/
   [config.rs:327](src-tauri/src/config.rs:327)/
   [config.rs:306](src-tauri/src/config.rs:306)).
4. **Inglês completo com troca em tela.** O idioma inicial entra por
   `?lang=` injetado no boot do shim; `languageGet`/`languageSet`
   ([config-metodos.mjs:311](casca-real/config-metodos.mjs:311))
   persistem e resolvem o idioma do tutor no modo seguir
   ([config-metodos.mjs:146](casca-real/config-metodos.mjs:146)). A
   rodada provou pt→en→pt: a captura EN mostra a tela inteira em
   inglês ("Settings", "Appearance and notices", "Theme: Light"),
   sem chave crua; a rodada seguinte voltou ao pt-BR no mesmo estado
   isolado.
5. **Diálogo nativo de arquivo.** "Abrir PDF…" chama
   `casca_escolher` ([janela.rs:148](src-tauri/src/janela.rs:148)),
   que abre o painel do plugin de diálogo do Tauri registrado em
   [lib.rs:497](src-tauri/src/lib.rs:497); o log confirma a via
   (`abrir_pdf via=dialogo-nativo`,
   [lib.rs:209](src-tauri/src/lib.rs:209)) e a captura
   [dialogo-nativo.png](capturas/dialogo-nativo.png) mostra o painel
   do SO sobre a casca, fechado com Esc na foto seguinte. O formato
   `{name, path}` do host fiel foi preservado no shim. **Fecha a
   DECISÃO B.2 nº 1.**
6. **Título da janela sincronizado.** Um `MutationObserver` sobre
   `document.title`
   ([shim-boot.mjs:706](casca-real/shim-boot.mjs:706)) espelha cada
   troca no título real da janela via `casca_titulo`
   ([janela.rs:28](src-tauri/src/janela.rs:28)). Todas as capturas
   Tauri da etapa mostram "Summa — Cálculo I" (a matéria do estado
   isolado), como na 1.5.3. **Fecha a DECISÃO B.2 nº 6 no título**;
   geometria da janela segue na parte final.
7. **Atalhos provados.** ⌘, (tecla HID real via CGEvent) abre
   Configurações; ⌘/ abre o Guia da Mesa. No editor ("Personalizar
   atalhos…"), "Gravar" capturou ⌘J para "Conferir Xournal++" com o
   feedback fiel ('"Conferir Xournal++" agora é ⌘J'); um ⌘K tentado
   antes foi recusado com o conflito real ('"Buscar ações" já usa
   ⌘K'). A persistência é a fiel (localStorage do renderer,
   `keys.mjs` da 1.5.3): relançado o app, a linha segue ⌘J —
   [atalhos-editor-remap.png](capturas/atalhos-editor-remap.png). O
   `setKeymap`
   ([atalhos-shim.mjs:198](casca-real/atalhos-shim.mjs:198)) alimenta
   o transdutor de remap da janela e guarda o mapa de menu para os
   accelerators do boot final.
8. **Provedores e cofre de chave reais.** `casca_cofre_status`/
   `casca_cofre_gravar`/`casca_cofre_apagar`/`casca_cofre_testar`
   ([cofre.rs:279](src-tauri/src/cofre.rs:279)/
   [cofre.rs:292](src-tauri/src/cofre.rs:292)/
   [cofre.rs:308](src-tauri/src/cofre.rs:308)/
   [cofre.rs:353](src-tauri/src/cofre.rs:353)) falam com o Keychain
   por FFI própria (gravar em [cofre.rs:146](src-tauri/src/cofre.rs:146),
   ler em [cofre.rs:175](src-tauri/src/cofre.rs:175)); o status dos
   provedores sai por atributos, sem segredo
   ([provedores-shim.mjs:214](casca-real/provedores-shim.mjs:214)).
   O teste real `cofre_real_grava_le_apaga`
   ([cofre.rs:532](src-tauri/src/cofre.rs:532)), ignorado por padrão
   e guardado por `SUMMA_TESTE_COFRE_REAL=1`, gravou, leu e apagou do
   Keychain de verdade nesta rodada (1 passed). **Fecha a DECISÃO
   B.3 nº 14 no nível de comando+FFI.**

## Chamadas `desk.*` de config: reais × stub

| Chamadas | No porte Tauri |
|---|---|
| `getConfig` / `saveConfig` | REAL — `config.json` isolado via Rust |
| `languageGet` / `languageSet` | REAL — persiste e resolve o idioma do tutor |
| favoritos, presets de layout, `switchCourse`, `courseLibrary` | REAL — mesma forma e tetos da 1.5.3 |
| `firstRunDefaults` / `firstRunPrepare` / `firstRunResolve*` / `firstRunPickDataFolder` | REAL — setup virgem funcional |
| `opencodeStatus` / `opencodeProviders` / `opencodeKeySave` / `opencodeKeyTest` / `opencodeKeyRemove` | REAL — status e cofre Keychain; chave digitada/colada testada sem chamar provedor |
| `opencodeClipboardPeek` / `opencodeClipboardAccept` / `opencodeAuthFileUse` / `opencodeProviderLogin*` | REAL — fluxo fiado sobre clipboard/auth.json/login |
| `setKeymap` / `setKeyCapture` / `onCaptureKey` | REAL — transdutor + captura do editor; mapa de menu guardado |
| título da janela, `setUiScale`, `setBadge`, `openExternal`, `pickFolder`, `pickExecutable`, `pickXopp` | REAL — comandos Rust `casca_*` |
| `openPDF` (escolher) / confirmação destrutiva | REAL — diálogo nativo / painel de confirmação do plugin |
| `notify` | STUB nomeado (DECISÃO B.6 nº 7) — dono: boot/casca final |
| `openLog` | STUB nomeado (DECISÃO B.6 nº 7) — dono: boot/casca final |
| menu nativo do SO (itens fora de Configurações/Guia) | STUB nomeado (DECISÃO B.6 nº 4) — dono: boot/casca final |
| `traySave` | STUB nomeado da B.1 — sem relação com esta etapa |

## DECISÃOs numeradas

1. **Diálogo nativo pelo plugin, costura de prova por env.** O
   `casca_escolher`/`casca_confirmar` abrem sempre o painel de
   verdade; as variáveis `SUMMA_NATIVO_CASCA_ESCOLHA` e
   `SUMMA_NATIVO_CASCA_CONFIRMAR` só respondem sem painel quando os
   harnesses as injetam (mesmo regime dos envs de prova das etapas
   B.1–B.5). Sem env, o caminho é o painel nativo — provado com a
   captura da rodada. Fecha a DECISÃO B.2 nº 1.
2. **Título por observador de `document.title`.** O renderer fiel já
   escreve o título da matéria em `document.title`; o shim só
   espelha para a janela do SO, sem host novo nem toque no renderer.
   Fecha a DECISÃO B.2 nº 6 no título. Geometria de janela e barra
   própria da 1.5.3 seguem para a parte final (item próprio no
   PARIDADE).
3. **Idioma inicial por `?lang=` no boot.** O catálogo EN do
   renderer fiel é o mesmo da 1.5.3 (nada foi traduzido de novo); o
   shim injeta `?lang=` a partir da config salva e a troca em tela
   recarrega a casca com o novo idioma — o mesmo ciclo de reload que
   a 1.5.3 faz, provado pt→en→pt sem chave crua.
4. **Keymap fiel em duas camadas: localStorage + memória.** A
   persistência do remap é a do renderer fiel (`localStorage`, como
   no `keys.mjs` da 1.5.3 — provada no relaunch); o `setKeymap` do
   host é em memória, como no `desk-menu.cjs` fiel, alimentando o
   transdutor desta casca e guardando o mapa de accelerators. O menu
   nativo com accelerators remapeados é do boot/casca final (dono
   nomeado); nesta etapa, ⌘, e o ⌘/ do Guia disparam de verdade e o
   resto do menu segue stub declarado.
5. **Cofre Keychain por FFI própria, sem crate.** Serviço derivado
   do dir da casca (isolado em prova, real em produção), status por
   atributos sem nunca devolver o segredo, e teste real ignorado por
   padrão com guarda de env — a suíte comum nunca toca o Keychain do
   usuário. Fecha a DECISÃO B.3 nº 14 no nível de comando+FFI;
   gravar a chave pela tela de provedores continua dependente do
   login do serve do adapter (parte chat/hosts de agente, B.3).
6. **Semântica portada da fonte, não inventada.** `needsSetup`,
   defaults de painéis, forma e teto de favoritos e a guarda do
   executável só no save foram lidos no código 1.5.3 antes de
   codar; os 21 testes de `casca-config.test.mjs` travam essa regra
   (uma primeira versão dos testes codificava outra semântica e foi
   reescrita contra a fonte, não o código ajustado ao teste).
7. **`notify` e `openLog` seguem stub nomeado com dono.** Notificação
   nativa e abrir-log-no-editor são do boot/casca final; as chamadas
   estão fiadas e logadas como stub declarado
   ([config-metodos.mjs:475](casca-real/config-metodos.mjs:475)),
   nunca corte silencioso.
8. **Lado 1.5.3 por cópia isolada com `ditto` (mesma DECISÃO B.5
   nº 9).** Cópia de `/tmp/summa-nativo-base/Summa.app` no cache
   isolado, HOME/`TMPDIR`/`LEARNING_DESK_RUNTIME` próprios,
   `env -u ELECTRON_RUN_AS_NODE`; o virgem usou runtime novo vazio.
   Método em [capturar-153-b6.mjs](scripts/capturar-153-b6.mjs) e
   [provar-tauri-b6.mjs](scripts/provar-tauri-b6.mjs)/
   [provar-tauri-b6b.mjs](scripts/provar-tauri-b6b.mjs).
9. **Instrumentação `configModo`/`configLerFalha` nomeada.** As duas
   linhas de log do caminho de leitura da config
   ([config-metodos.mjs:98](casca-real/config-metodos.mjs:98)) são só
   log, da mesma família dos `registrarReal` de prova de todas as
   etapas; saem junto com os demais logs de prova no fechamento da
   casca. Declarado aqui para não virar resíduo silencioso.

## Paridade item a item (config do `PARIDADE.md`)

- [x] **"Tela de configurações inteira"** — aparência (tema
  claro/escuro/auto com efeito real, acento, densidade), leitura,
  layout, acessibilidade, atalhos e provedores funcionais sobre
  dados reais isolados, nos pares claro/escuro/en commitados.
- [x] **"Inglês completo com troca de idioma em tela"** — pt→en→pt
  provado em tela cheia, persistido no estado isolado, sem chave
  crua visível em nenhum dos lados.
- [x] **"Setup de primeira abertura funcional"** — runtime virgem
  dos dois lados; criar a matéria persiste; boot seguinte
  configurado (fecha também o item da seção da casca).
- [~] **"Atalhos de teclado todos iguais aos da 1.5.3"** — ⌘, abre
  Configurações, ⌘/ abre o Guia, editor grava/conflita/persiste
  remap provados; o menu nativo restante segue stub nomeado do
  boot/casca final (DECISÃO nº 4), por isso parcial.
- [~] **"Acessibilidade: foco, leitores, contraste"** — a seção de
  acessibilidade da tela é funcional sobre preferências reais;
  auditoria de foco/leitores de tela não foi exercitada nesta etapa.
- [x] **Título "Summa — \<matéria\>" (destino B.2 nº 6)** — sincronizado
  nas duas capturas de tema e no boot configurado pós-setup.
- [x] **Diálogo nativo no "Abrir PDF…" (destino B.2 nº 1)** — painel
  do SO aberto e fechado com Esc, via plugin de diálogo do Tauri.
- [x] **Cofre de chave (destino B.3 nº 14)** — Keychain real por FFI,
  provado por teste real (grava/lê/apaga) e pelo status sem segredo;
  o fluxo de gravação pela UI depende do serve (B.3), registrado na
  DECISÃO nº 5.

## Capturas lado a lado (1.5.3 × Tauri)

Pares montados das capturas finais, abertos e conferidos um a um
(esquerda 1.5.3, direita Tauri):

- Configurações: [config-par-claro.png](capturas/config-par-claro.png),
  [config-par-escuro.png](capturas/config-par-escuro.png) e
  [config-par-en.png](capturas/config-par-en.png) — mesma árvore,
  mesmos controles e seleções; tema troca de verdade nos dois lados.
- Setup virgem: [setup-par-virgem.png](capturas/setup-par-virgem.png)
  — mesmo assistente de 7 passos no passo 1, os dois lados em
  runtime recém-criado.
- Individuais: [config-153-claro.png](capturas/config-153-claro.png),
  [config-153-escuro.png](capturas/config-153-escuro.png),
  [config-153-en.png](capturas/config-153-en.png),
  [config-tauri-claro.png](capturas/config-tauri-claro.png),
  [config-tauri-escuro.png](capturas/config-tauri-escuro.png),
  [config-tauri-en.png](capturas/config-tauri-en.png),
  [setup-153-virgem.png](capturas/setup-153-virgem.png),
  [setup-tauri-virgem.png](capturas/setup-tauri-virgem.png).
- Provas de gesto sem par 1.5.3 (são da casca, não da tela):
  [dialogo-nativo.png](capturas/dialogo-nativo.png) (painel nativo do
  SO sobre a casca) e
  [atalhos-editor-remap.png](capturas/atalhos-editor-remap.png)
  (editor após relaunch, com o remap ⌘J persistido).

Método do lado 1.5.3 (isolado, sem a Summa.app instalada 1.5.2):
cópia da 1.5.3 de `/tmp/summa-nativo-base` no cache isolado via
`ditto`, HOME/`TMPDIR`/`LEARNING_DESK_RUNTIME` próprios,
`env -u ELECTRON_RUN_AS_NODE`, tema pela semente `theme` no
`desk.json`, fotografia da janela. Lado Tauri: bundle de prova com
estado isolado, gestos HID reais (cliques por fração da janela e
⌘, ⌘/ por CGEvent), fotografia da tela. Diferenças visíveis e
conhecidas: a semente do runtime Tauri tinha idioma do tutor `pt`
fixo e a da 1.5.3 tinha "acompanhar minhas mensagens" (dado de
semente, comportamento fiel nos dois); o par do setup opõe o locale
do SO em en + tema escuro (System) do lado 1.5.3 ao pt + claro
(System) do Tauri, pelo ambiente de cada sonda — o assistente é o
mesmo. A foto do Tauri é a tela cheia (com Dock e barra de menu) e a
da 1.5.3 é só a janela, como nas etapas anteriores.

## Regressão (saídas reais desta rodada)

- `npm test`: **79/79** (inclui `tests/casca-config.test.mjs`, 21
  testes da semântica de config portada da fonte 1.5.3).
- `cargo test` pela trava (`CARGO_TARGET_DIR` do cache): **18
  passed, 1 ignored, 0 failed** — o ignorado é o teste real de
  Keychain, provado à parte com `SUMMA_TESTE_COFRE_REAL=1`:
  **1 passed** (gravou, leu e apagou de verdade).
- `npm run test:janela`: **8/8**.
- `npm run test:atualizador`: **3/3**.
- Boots de prova da rodada com o binário final do bundle: 0 linhas
  `SUMMA_CASCA_ERRO` no log principal (`tauri-b6b.log`); hosts reais
  vistos no log incluem `getConfig`, `languageSet`, `setKeymap`,
  `opencodeStatus`, `layoutPresetsGet`, `setUiScale` e `badge`.

## Limites honestos

- **O clique em Salvar do harness errou a borda do botão.** A
  persistência do `saveConfig` foi provada pelos reloads de idioma
  (en→pt no mesmo estado), pelo `config.json` isolado com a matéria
  criada no setup e pelo boot configurado seguinte — não pelo clique
  específico de Salvar da sonda, que errou o alvo por fração de
  pixel. Registrado como medido no harness, sem impacto no caminho.
- **Painel "Nenhum material" logo após criar a matéria.** No shot
  final do setup, o PDF resolvido do passo não abriu sozinho na
  mesa; a persistência está provada pelo `config.json` e pelo boot
  seguinte, mas a abertura automática do material recém-escolhido
  não foi isolada nesta etapa.
- **Arrasto de PDF continua sem caminho.** O fluxo provado é o botão
  "Abrir PDF…" com diálogo nativo; soltar PDF na janela esbarra no
  mesmo fato da DECISÃO B.2 nº 3 (WKWebView não expõe o caminho do
  `File`), que segue com dono no boot/casca final.
- **Editor de atalhos gestuado só com ⌘+tecla.** O harness posta
  ⌘+keycode; combos com Shift/Option não foram gestuados. Captura,
  recusa de conflito e remap estão provados com ⌘J (gravado) e ⌘K
  (recusado por colisão real).
- **Cofre provado no comando, não na tela de provedores.** O teste
  real do Keychain passou sem diálogo de permissão no binário de
  teste, e o status na UI lê sem segredo; digitar/guardar a chave
  pela tela até o fim depende do login do serve do adapter (B.3).
- **Menu nativo, `notify` e `openLog`.** Seguem stub nomeado com
  dono (boot/casca final), nas DECISÃOs nº 4 e nº 7 — fiados e
  logados, nunca silenciosos.
- **Disco ao fim da etapa:** 36 Gi livres na conferência pré-regressão
  (nada de novo abaixo do piso de 25 Gi); cópia 1.5.3 isolada e
  sondas de `/tmp` removidas ao fim, pasta de prova mantida em
  `casca-b6-prova`.

