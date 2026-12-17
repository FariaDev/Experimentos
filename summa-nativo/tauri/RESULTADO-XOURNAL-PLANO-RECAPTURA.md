# Resultado — xournal-plano-recaptura (par do Plano com o helper do Conferir nos dois lados)

- Data: 2026-12-17 (America/Sao_Paulo), execução entre 10:14 e 10:29 BRT.
- Worktree/branch/base: `/Volumes/Hd 1tb/summa-slices/barra-titulo-fiel`, `t3/xournal-plano-recaptura`,
  base `b6e08dc6` (`t3/xournal-captura-fiel`; nada mesclado).
- Pedido: `/Volumes/Hd 1tb/summa-slices/orq5/pedido-xournal-plano-recaptura.md` + `summa-nativo/REGRAS.md` +
  `/Volumes/Hd 1tb/summa-slices/orq3/regras-comuns.md` + seções 3 e 6 de `RESULTADO-XOURNAL-CAPTURA-FIEL.md`.
- Sem subagentes, sem stash, sem push, sem trailer; nenhum código de produto, `ESTADO.md`, `PARIDADE.md`,
  `casca-real/src`, `scripts/semente-*`, `scripts/guarda-sementes*`, `scripts/estado-travado/` ou
  `testes-janela/` tocado; nenhum lançamento fora de `isolamento-captura.mjs`; nenhum dado real; sem rede real;
  `summa-nativo/tauri/node_modules` (symlink da fase-1) e `package.json`/lock intocados.

**Desfecho curto:** o build e as duas capturas (`claro`/`escuro`) rodaram; os dois lados mostram o `#check`
disponível nos dois temas; porém **os dois pares são inválidos** (o hash do porte difere do declarado e o
`studyStats.meta.frozen` de boot diverge), o comparador **recusou** os dois pares e não gerou relatório
estrutural. Parei nesse ponto conforme o pedido ("Se algo não bater, pare e relate"; "nunca afrouxe
tolerância"): nada foi corrigido nem afrouxado, e os artefatos/esta página ficam como prova do estado real.

## 1. Build do porte

- **Forma de chamada:** rodei `./scripts/build-macos-assinado.sh` diretamente, com
  `CARGO_HOME="/Volumes/Hd 1tb/summa-slices/cargo-home"` e
  `CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri"`, em background com log. O pedido
  listava `../comum/pesado.sh ./scripts/build-macos-assinado.sh`, mas "a forma certa de chamar" é **sem**
  embrulhar: `build-macos-assinado.sh:82` já chama `../comum/pesado.sh ./node_modules/.bin/tauri build`
  internamente — embrulhar aninharia a trava (mesmo dono esperando o próprio lock; regras-comuns: "nunca
  aninhado (`build-macos-assinado.sh` já usa a trava)"). O script fez a guarda de disco e a assinatura antes.
- **Log:** `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/xournal-plano-recaptura-build.log`.
  - Disco na entrada do script: `44725200 KiB livres (>= 24414063)` (passou na guarda de 25 GB).
  - Assinatura: `APPLE_SIGNING_IDENTITY=Learning Canvas Code Signing`; notarização não executada (faltam
    `APPLE_ID APPLE_PASSWORD APPLE_TEAM_ID`, normal no Mac local).
  - A trava esperou outro agente (`cargo test ... aparencia::`) sair; depois rodou o `tauri build`
    (`--bundles app dmg`, como o script define) e terminou com `Finished 2 bundles`:
    `Summa.app (25.78 MiB)` e `Summa_0.1.0_aarch64.dmg (11.59 MiB)`.
  - O build rodou `gerar-shim-casca.mjs`: `gerar-shim-casca: shim inalterado
    (sha256-YRM46AYyZ1nusyrDWlcSJsOMgyDL7VYNvuJ0Mxt+kqE=)`.
- **Cópia para prova:** `~/Library/Caches/summa-nativo/xournal-plano-prova/Summa.app` (`cp -cR` logo após o
  build; apagada no fim).
  - `Info.plist` e binário recém-gerados: mtime **2026-12-17 10:18:59** (o `Summa.app` anterior no
    `target-tauri/release/bundle/macos/` era de 09:55:12 — a cópia é deste build).
  - Binário `Summa.app/Contents/MacOS/summa-nativo-tauri`:
    - sha256 `a996b05aa8013e593bbb81ea1d39df8a8ac9cb2f664bef193447333265850539`
    - md5 `48195780825691d257b002456407959e`
  - `CFBundleShortVersionString` `0.1.0`; `codesign -dv`: `dev.fariaexperiments.summa-nativo-tauri`, assinado
    em `17 Dec 2026 at 10:18:59`.

## 2. Par do Plano (`depois-helper`) nos dois temas

- ref153 usado: `SUMMA153_REF_DESK="$HOME/Library/Caches/summa-nativo/ref153"` (com `.copia-completa`;
  helper em `~/Library/Caches/summa-nativo/visual-check/windows`, sha256
  `76bd21d3288e71ae202bce44c647cf28f5917dcc2c818700b0175c5d76604ce1`).
- Comandos (cwd `summa-nativo/tauri`):
  - `SUMMA153_REF_DESK=... SUMMA_PORTE_BIN=.../Summa.app/Contents/MacOS/summa-nativo-tauri node scripts/capturar-par-plano-checkbox.mjs claro depois-helper`
  - idem `escuro depois-helper`
- **`#check` disponível nos dois lados e nos dois temas (confirmado no despejo e nas 4 PNGs lidas):**
  linha `id=check`, `aria-label="Conferir Xournal++"`, título
  `Anexar a captura do Xournal++ à mensagem (⌘⇧C)` nos dois lados; rect `[767,555,75,32]` idêntico.
  Cor computada do botão: claro `rgb(82, 82, 82)` nos dois lados; escuro `rgb(198, 198, 198)` nos dois lados
  (a cor habilitada; desabilitado seria `rgb(100,100,100)`). No log do porte:
  `desk.onCaptureAvailability "captureAvailable=true ambitusLinked=false"` e
  `[casca-menu] atualizado accelerators=7 conferir=true`.
- Despejos com 266 linhas, locale `pt-BR`, nos dois lados/temas (3 checkboxes "Feita" ok).

### Hashes de estado (`depois-helper-{tema}-estado.json`)

| tema | hash declarado | hash fiel | hash porte | válido | campos de boot (fiel × porte) |
|---|---|---|---|---|---|
| claro | `1b5ce580b0847a718d6360abd57ba860eafba46aed591d6283274aea84057568` | `1b5ce580b0847a718d6360abd57ba860eafba46aed591d6283274aea84057568` | `e03a07eb4bf39cf4baca3619aca280a01a5abd1ac6fc119161e4a43fcfc19aa4` | **false** | `studyStats.meta.frozen`: fiel `false` × porte `true` |
| escuro | `1b5ce580b0847a718d6360abd57ba860eafba46aed591d6283274aea84057568` | `1b5ce580b0847a718d6360abd57ba860eafba46aed591d6283274aea84057568` | `34a36932523e1ec96b80a86dc11fffa875276f0062f0cb0c1c9be5f2c2da0f7f` | **false** | `studyStats.meta.frozen`: fiel `false` × porte `true` |

O que diverge (das projeções gravadas no momento da foto, `depois-helper-{tema}-projecao-*.json`):

- **Fiel:** idêntica ao declarado em tudo, salvo o campo de boot `studyStats.meta.frozen` (`true` declarado →
  `false` no boot, comportamento esperado da fiel: `recordActivity` do boot grava `false`). Como
  `CAMPOS_DE_BOOT` sai do hash, o hash fiel bate com o declarado nos dois temas.
- **Porte (ambos os temas):** não gravou `meta.frozen:false` (ficou `true`) e **regravou
  `review-schedule.json` no boot**, acrescentando `errorKind:"none"` e `ref.refState:"ok"` aos 4 itens de
  `reviewSchedule.courses.curso-b1.items`; isso já basta para o hash do porte diferir do declarado.
- **Porte (só claro):** além disso, regravou `estudo/study-stats.json` sem `version` (projetado `null`) e com
  `question:""`, `correct:false`, `errorKind:""` nos 4 prompts; no escuro esse rewrite do `study-stats.json`
  não apareceu (arquivo ficou igual ao semeado, salvo `frozen:true`).
- **Causa de base (não é desta fatia):** o commit de passagem da base, `eafc0256`, diz explicitamente
  "estado travado recusa pares ate boot-sem-regravar". O commit `f3921b13` ("boot-sem-regravar: boot não
  regrava review-schedule e grava study-stats como a fiel") existe no repositório mas **não é ancestral do
  HEAD** (`git merge-base --is-ancestor f3921b13 HEAD` → rc 1). Ou seja, nesta base o par é recusado por
  construção até `boot-sem-regravar` ser mesclado.

### Resultado do comparador (por tema)

- **claro:** código 1 —
  `ERRO_ESTADO_TRAVADO: estado="plano-congelado" hashDeclarado="1b5ce580…57568" hashFiel="1b5ce580…57568" hashPorte="e03a07eb…19aa4" valido=false camposDeBoot=["studyStats.meta.frozen: fiel=false porte=true"]; esperado hashFiel === hashPorte === hashDeclarado com valido=true`
- **escuro:** código 1 —
  `ERRO_ESTADO_TRAVADO: estado="plano-congelado" hashDeclarado="1b5ce580…57568" hashFiel="1b5ce580…57568" hashPorte="34a36932…a0f7f" valido=false camposDeBoot=["studyStats.meta.frozen: fiel=false porte=true"]; esperado hashFiel === hashPorte === hashDeclarado com valido=true`
- Em ambos os temas o script terminou em erro (`Exit code: 1`, `comparador não gerou relatório em
  .../capturas-plano-checkbox/depois-helper-{tema}-estrutural.txt`) e **não existe relatório estrutural**
  (`depois-helper-{tema}-estrutural.txt`) nem contagem de falhas para registrar. Não repeti a captura (a
  máquina não estava ocupada; a divergência é determinística do estado/boot) e não forcei o comparador.
- Logs das capturas:
  - `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/xournal-plano-recaptura-claro.log`
  - `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/xournal-plano-recaptura-escuro.log`

### Artefatos em `summa-nativo/tauri/capturas-plano-checkbox/`

- Claro: `depois-helper-fiel-claro.png`, `depois-helper-porte-claro.png`, `depois-helper-fiel-claro.json`,
  `depois-helper-porte-claro.json`, `depois-helper-claro-estado.json`,
  `depois-helper-claro-projecao-{declarada,fiel,porte}.json`.
- Escuro: `depois-helper-fiel-escuro.png`, `depois-helper-porte-escuro.png`,
  `depois-helper-fiel-escuro.json`, `depois-helper-porte-escuro.json`, `depois-helper-escuro-estado.json`,
  `depois-helper-escuro-projecao-{declarada,fiel,porte}.json`.
- As 4 PNGs (2200×1400) foram lidas: Plano aberto com as 3 tarefas (1 marcada + 2 desmarcadas), botão
  `Conferir` visível e habilitado nos dois lados/temas. Não há PNG de `antes` novo; os de `antes`/`depois`
  antigos de `capturas-plano-checkbox/` ficaram intactos.

## 3. Só relato: os 4 roteiros que forçam `SUMMA_NATIVO_CAPTURA_FIXTURE: '0'`

Todos foram escritos quando o ref153 não tinha o helper: a fiel anunciava captura indisponível e o `'0'` no
porte igualava o estado (para não divergir a dica de provedores etc.). **Agora que o ref153 tem
`visual-check/windows`**, a fiel passa a anunciar `captureAvailable=true`; no porte desta branch, sem a
variável, o macOS já responde `true` pela captura nativa compilada (`capturar_disponivel_em` →
`captura_nativa_compilada()`), então o `'0'` passou a criar divergência (não mais a removê-la): o porte
mostra Conferir desabilitado/aviso "A captura de janela não está disponível neste computador" enquanto a
fiel mostra habilitado. Em todos, o ajuste é **remover o `'0'`** (não trocar por `'1'`: sem a env o macOS
já fica `true`). O que cada um pede de recaptura:

1. `scripts/provar-tauri-opencode-estrutural.mjs:116-121` (comentário "A fiel roda do ref153 sem o helper"
   ficou obsoleto). Alimenta o par estrutural `capturas-opencode-paridade-estrutural/` (estados `chip`,
   `provedores`, `modelos`, nos dois temas; fiel via `capturar-153-opencode-estrutural.mjs`). Recaptura
   pedida: os 6 pares (3 estados × 2 temas), sobretudo `provedores`, onde a dica de captura já tinha gerado
   os 48 CAIXA anteriores.
2. `scripts/provar-tauri-opencode-popover-rolagem.mjs:106`. O comparador com escopo do popover não lê o
   composer, mas as PNGs de página inteira e o despejo completo incluem o `#check` do composer; com o `'0'`
   a fiel (helper) e o porte ficam em estados diferentes nesse canto. Recaptura pedida: o par de rolagem do
   popover nas 5 posições (`topo`, `y1200`, `y2400`, `y3600`, `fim`) × 2 temas
   (`capturas-opencode-popover-rolagem/`, lembrando que esse roteiro usa build com a feature `prova-zen`).
   O veredito do recorte do popover não depende disso, mas a próxima rodada não deve carregar o `'0'`.
3. `scripts/provar-tauri-opencode-catalogo.mjs:65`. Só mede `connect`, refresh de `settings({})`,
   `#session-title`, `.study-plan-trigger` e `.study-plan-now` — não lê `captureAvailable` nem o `#check`
   (o `'0'` é inerte para o que ele compara). Ainda assim, para refletir o mesmo estado da fiel, remover o
   `'0'`. Recaptura pedida: nenhuma obrigatória para os campos medidos; se a evidência de UI do catálogo for
   refeita, repetir o par fiel × porte de `capturas-opencode-catalogo/` (o roteiro depende de rede e cópia do
   login, fora do "sem rede real" desta fatia).
4. `scripts/provar-tauri-g4.mjs:140`. Semeia o `'0'` depois de `...envExtras`; era o par do aviso de captura
   indisponível e dos itens "Conferir Xournal++"/"Escolher outra janela…" desabilitados. Com o helper na
   fiel, o porte com `'0'` diverge em Configurações/Paleta. **Atenção:** `tests/casca-fix-pastas-fixture.test.mjs:45-47`
   (`o harness G4 semeia SUMMA_NATIVO_CAPTURA_FIXTURE '0' no filho`) exige literalmente
   `SUMMA_NATIVO_CAPTURA_FIXTURE: '0'` no script; tirar o `'0'` exige atualizar esse teste (código, fora
   deste relato). Recaptura pedida: os pares G4 fiel × porte que mostram o diálogo de Configurações/Paleta —
   os 10 pares de `capturas-recaptura-config-final/` (Leitores, Abas, Recursos, Aparência e Pastas × 2 temas)
   e o par da paleta de `capturas-recaptura-isolada/` (onde o aviso e os itens de captura foram medidos);
   conferir também `capturas-config-g4-layout/` se for reaproveitada como evidência.

Nenhum desses 4 scripts foi alterado nesta fatia.

## 4. Lacunas / pendências

- **Par do Plano `depois-helper` inválido nos dois temas** (hash do porte difere do declarado; `meta.frozen`
  fiel `false` × porte `true`): comparador recusou (`ERRO_ESTADO_TRAVADO`, código 1) e não houve comparação
  estrutural nem contagem de falhas. Para fechar o objetivo 2 é preciso mesclar `boot-sem-regravar`
  (`f3921b13` ou equivalente) na base, reconstruir o `.app` e repetir `capturar-par-plano-checkbox.mjs`
  `claro`/`escuro`; sem isso o par continua recusado por regra.
- O rewrite de `study-stats.json` pelo porte apareceu só no tema claro (no escuro o arquivo ficou igual ao
  semeado, salvo `frozen`); ambos já estavam inválidos por `review-schedule` + `frozen`. Registrar ao
  conferir `boot-sem-regravar`.
- Item 3 é só relato: nenhum dos 4 roteiros foi reexecutado (os de opencode exigem rede/login copiado;
  este pedido proíbe rede real) e o G4 não foi recapturado.
- Não rodei testes (nenhum código mudou; a fatia pede só build/captura/relato).
- Janela/tema provados só no macOS (darwin), como o resto da fase.

## 5. Limpeza e disco

- Apaguei as 4 bases `iso-*` que criei (`iso-capturar-par-plano-fiel-VGRpkP`,
  `iso-capturar-par-plano-porte-uGefYH`, `iso-capturar-par-plano-fiel-XZoBJH`,
  `iso-capturar-par-plano-porte-1Q7Cbf`); as `iso-capturar-par-plano-*` antigas (06:38/06:39, de outra
  execução) ficaram intactas.
- `~/Library/Caches/summa-nativo/xournal-plano-prova/` removido (`ls` → No such file or directory).
- Pela trava (`../comum/pesado.sh rm -rf ...`): `target-tauri/release` e `target-tauri/debug` removidos
  (`ls` → No such file or directory nos dois; log
  `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/xournal-plano-recaptura-limpeza.log`).
- Nenhum processo meu vivo (`capturar-par-plano-checkbox`, `summa-nativo-tauri`, Electron) e `pesado.trava`
  livre.
- Disco/carga no fim: `df -k /` → **46.972.176 KiB livres**; `uptime` 10:29 load 4.26.

## 6. Entrega

- Este documento e os 16 artefatos novos de `capturas-plano-checkbox/` vão em commit local único (sem push,
  sem trailer); o hash do commit é o `git log -1` da branch nesta entrega (informado na resposta).
- Árvore limpa conferida com `git status` após o commit.

## Rodada 2 — 17/12/2026 ~11:00 BRT (orquestradora 5, base `a666b509` com boot-sem-regravar e boot-batimento-caso)

- Build: `./scripts/build-macos-assinado.sh` na base `a666b509`; binário md5 `0bd1e1ec69918a16299844cead30a9a9`, `Info.plist` 17/12 10:56:13;
  cópia em `~/Library/Caches/summa-nativo/xournal-plano-prova/` (apagada ao fim). Fiel: `SUMMA153_REF_DESK=~/Library/Caches/summa-nativo/ref153`
  (helper `visual-check/windows` sha256 `76bd21d3…`). Isolamento: bases `iso-*` por `mkdtemp` sob `~/Library/Caches/summa-nativo/`.
- `capturar-par-plano-checkbox.mjs <tema> depois-helper-r2`, claro e escuro:
  - hash declarado = fiel = porte = `1b5ce580b0847a718d6360abd57ba860eafba46aed591d6283274aea84057568`, `valido=true` nos dois temas.
  - `#check` nos dois lados e temas: título `Anexar a captura do Xournal++ à mensagem (⌘⇧C)`, sem `disabled`.
  - Comparador: 104 falhas por tema = 76 CAIXA (maior desvio 2 px, ≤2 px = diferença de motor) + 28 ESTILO (as mesmas 28 da rodada `antes`:
    checkbox/input por construção do motor). Nenhuma diferença de cor fora dessas 28.
- Item segue `[~]` até a revisão visual do Duet (PNG em `capturas-plano-checkbox/depois-helper-r2-{fiel,porte}-{claro,escuro}.png`).

## Rodada 3 (overlay) — 17/12/2026 ~12:25 BRT (orquestradora 5, HEAD `1b887720`)

- **Ambiente antes de tudo (12:09):** `NSScreen.screens.count` = **1** tela; `pmset -g assertions | grep UserIsActive` = `UserIsActive 0`; `uptime` load 1 min 1.52 (14 dias, 20:28); `df -k /` 41.466.924 KiB livres (≥ 24.414.063 KiB; guarda interna do build viu 41.465.116 KiB na entrada às 12:09).
- **Build:** `./scripts/build-macos-assinado.sh` direto (com `CARGO_HOME="/Volumes/Hd 1tb/summa-slices/cargo-home"` e `CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri"`), sem embrulhar em `pesado.sh` porque o próprio script já chama `../comum/pesado.sh ./node_modules/.bin/tauri build` (chamar por fora aninharia a trava; forma conferida em `pesado.sh`). Log em `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/xournal-plano-r3-build.log`. `gerar-shim-casca: shim inalterado`; assinatura `Learning Canvas Code Signing`; notarização não executada (faltam `APPLE_ID APPLE_PASSWORD APPLE_TEAM_ID`); terminou com `Finished 2 bundles`: `Summa.app` (25.78 MiB) e `Summa_0.1.0_aarch64.dmg` (11.60 MiB), às 12:21.
  - Cópia para prova: `~/Library/Caches/summa-nativo/xournal-plano-r3/Summa.app` (apagada ao fim, ver limpeza).
  - Binário `Contents/MacOS/summa-nativo-tauri`: md5 **`411ef7aab0754b470657a941aa508857`**, sha256 `660db27ce4c294bbccaf8f9b5d2ed39dc8fb72749585ff809318e14aec88a25e`; `Info.plist` mtime **2026-12-17 12:21:03**; `codesign -dv` assinado em `17 Dec 2026 at 12:21:04`.
- **Par nos dois temas** (`SUMMA153_REF_DESK="$HOME/Library/Caches/summa-nativo/ref153"`, `SUMMA_PORTE_BIN=<cópia>/Contents/MacOS/summa-nativo-tauri`, cwd `summa-nativo/tauri`):
  - `node scripts/capturar-par-plano-checkbox.mjs claro overlay-r3` (log `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/xournal-plano-r3-claro.log`): `fiel: calha de rolagem=0px (0 = overlay)`; estado travado hash **`1b5ce580b0847a718d6360abd57ba860eafba46aed591d6283274aea84057568`**, `hashDeclarado = hashFiel = hashPorte = 1b5ce580…57568`, `valido=true`, `divergenciaBoot=[]`, `camposDeBoot` `studyStats.meta.frozen=false` nos dois lados.
  - `node scripts/capturar-par-plano-checkbox.mjs escuro overlay-r3` (log `/private/var/folders/fm/lz1skly97bd4xw55p7hr9ytr0000gn/T/opencode/xournal-plano-r3-escuro.log`): `fiel: calha de rolagem=0px (0 = overlay)`; mesmo hash `1b5ce580…57568` com `valido=true` e mesmos `camposDeBoot`. No início às 12:23 `UserIsActive=1` (tickle do próprio `swift-frontend` dos gestos HID); **nenhum caso falhou**, então não houve repetição.
  - Metadado `rolagem` gravado nos dois `overlay-r3-{claro,escuro}-estado.json`: `{"argumento":"-AppleShowScrollBars WhenScrolling","calhaFielPx":0,"nosDoisLados":true}`.
- **Comparador por tema** (`overlay-r3-{claro,escuro}-estrutural.txt`):
  - **claro:** `falhas: 28` = **0 CAIXA** + **28 ESTILO** (0 diferenças de pixel/cor fora delas), `avisos de métrica: 0`, código 1.
  - **escuro:** `falhas: 28` = **0 CAIXA** + **28 ESTILO** (idem), `avisos de métrica: 0`, código 1.
  - As **28 ESTILO são exatamente as mesmas da r2** nos dois temas: `diff` ordenado entre as linhas `ESTILO` de `depois-helper-r2-{tema}-estrutural.txt` e de `overlay-r3-{tema}-estrutural.txt` vazio (rc 0); 27 são `input:nth-of-type(1)` e 1 é `button:nth-of-type(3)` (as mesmas propriedades de checkbox/input por construção do motor: appearance, background-color, borda e raio).
- **Diferença r2 → r3:** por tema, falhas caíram de **104** (76 CAIXA + 28 ESTILO) para **28** (0 CAIXA + 28 ESTILO); os **76 CAIXA** de 2 px (calha de barra de rolagem clássica) **desapareceram** com `-AppleShowScrollBars WhenScrolling` nos dois processos; nenhuma tolerância mudou e as 28 ESTILO permanecem idênticas.
- **Capturas (4 PNGs 2200×1400 lidas):** `overlay-r3-{fiel,porte}-{claro,escuro}.png` mostram o popover Plano aberto com as 3 tarefas (1 marcada + 2 desmarcadas), botão `Conferir` visível nos dois lados/temas; despejos com 266 linhas, locale `pt-BR` nos dois lados/temas. MD5s: fiel-claro `1ba43ff898a1255a54cb27b387afa598`, porte-claro `2c0d7a2020da46e718825aa31faa26b5`, fiel-escuro `31ec0ccdf81797e3bd1701688296f566`, porte-escuro `ce1d4bfc35eda394284ae6a5a67e5edd`.
- **Artefatos novos em `capturas-plano-checkbox/`:** `overlay-r3-{claro,escuro}-estado.json`, `overlay-r3-{claro,escuro}-estrutural.txt`, `overlay-r3-{claro,escuro}-projecao-{declarada,fiel,porte}.json`, `overlay-r3-{fiel,porte}-{claro,escuro}.json`, `overlay-r3-{fiel,porte}-{claro,escuro}.png` (18 arquivos).
- **Lacunas:** restam as **28 ESTILO** por tema (mesmas de `antes`/r2, checkbox/input por construção do motor; o comparador sai com código 1 por causa delas, como na r2); par só provado em macOS (darwin), sem rodar testes (nenhum código mudou nesta rodada); o build pelo script gerou também o `.dmg` (script padronizado), descartado junto com `target-tauri/release`.
- **Limpeza:** apagados `~/Library/Caches/summa-nativo/xournal-plano-r3/`, as 4 bases `iso-capturar-par-plano-{fiel-8HOC2q,porte-A2L9ew,fiel-oOQjsL,porte-xERPWS}` criadas nesta rodada e, pela trava, `target-tauri/release` e `target-tauri/debug`.
