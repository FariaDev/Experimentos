# Resultado — fatia sobre-par (par visual do diálogo Sobre)

2026-12-17 — Veredito: **par inválido para “diff estrutural limpo”** (critério
17/12): o estado travado confere (`valido=true`) e os dois lados abrem o Sobre
pelo mesmo caminho do usuário, mas o diálogo tem **diferenças reais de
presença/texto** entre a fiel 1.5.3 rodando do código (`ref153`) e o porte
empacotado, além de uma diferença de serialização de cor (oklab) que é a mesma
cor efetiva. Nada de produto foi alterado; entrega é roteiro + artefatos +
este relatório.

## Progresso (linhas datadas)

- 2026-12-17 12:40 — Ambiente lido: `NSScreen.screens.count` = `1`;
  `UserIsActive` = `1` (pid 429 WindowServer, `com.apple.iohideventsystem.queue.tickle.nxevent`);
  `uptime` = `12:40 up 14 days, 20:59, 2 users, load averages: 2.86 4.07 3.91`.
  Base da worktree: `origin/summa-nativo/fase-1` em `t3/sobre-par`.
- 2026-12-17 12:44 — Build do porte por `./scripts/build-macos-assinado.sh`
  (trava `pesado.sh`, identidade `Learning Canvas Code Signing`, notarização
  não executada por falta de credenciais); `.app` copiado para
  `~/Library/Caches/summa-nativo/sobre-par/Summa.app` logo após o build.
- 2026-12-17 12:48 — Roteiro `scripts/capturar-par-sobre.mjs` criado
  (`@ts-check`, JSDoc, erros com recebido/esperado), primeira captura claro.
  Ajustes do próprio harness: (1) `mesa-limpa` não fecha hash após o boot
  (estudo grava `study-stats.json` com timer diferente), então o par passou a
  usar `plano-congelado` com relógio congelado nos dois lados como o par do
  Plano; (2) tooltip próprio do `×` foi neutralizado (blur na fiel, clique no
  título na porte); (3) comparador escopado em `body>dialog:nth-of-type(9)`
  (`#about-dialog`), porque o fundo tem ruído do fake do tutor (fiel mostra
  “O tutor não atendeu.”, porte mostra “Pergunte aqui.”).
- 2026-12-17 12:52 — Captura claro final; 12:53 captura escuro final;
  relatórios e PNGs em `capturas-par-sobre/`.
- 2026-12-17 12:55 — Gates (`check`, `verify:fidelidade`, guardas) e limpeza.

## Ambiente e bundle

- Telas: **1**. `UserIsActive`: **1** no início (permitiria repetição; não foi
  necessária repetição final além das reexecuções de ajuste do roteiro).
- Bundle do porte: `~/Library/Caches/summa-nativo/sobre-par/Summa.app`
  (cópia de `target-tauri/release/bundle/macos/Summa.app`).
  - `CFBundleShortVersionString`: `0.1.0`.
  - md5 do binário `Contents/MacOS/summa-nativo-tauri`:
    **`c47ea7f5e6abb7d2be9afcc2e7393628`**.
  - mtime do `Contents/Info.plist`: **2026-12-17 12:47:31 -03**
    (`2026-12-17T15:47:31.975Z`).
- Fiel: `SUMMA153_REF_DESK=$HOME/Library/Caches/summa-nativo/ref153`
  (Electron 1.5.3, `package.json` 1.5.3).
- Disco livre após o build: `40.353.796 KiB` em `/` (acima dos pisos de 25 GB
  do build e 15 GB do Lucas).

## Método do par (`scripts/capturar-par-sobre.mjs`)

- Dados do bundle lidos no início (versão do Info.plist, md5 do binário,
  mtime do Info.plist) e gravados em `capturas-par-sobre/bundle.json`.
- Cada lado roda em base isolada própria (`criarBaseIsolada` via
  `isolamento-captura.mjs`; nada de dados reais), semente sintética
  `plano-congelado` (`montarEstadoTravado`) com instante congelado
  `1797260400000` (14/12/2026 12:00 BRT) nos dois relógios: fiel com
  `Date.now` do main via inspector e do renderer via CDP; porte com
  `SUMMA_NATIVO_RELOGIO_PROVA`. Overlay de barras de rolagem por processo:
  `-AppleShowScrollBars WhenScrolling` nos dois lançamentos.
- Mesmo caminho do usuário nos dois lados: **paleta de comandos** →
  “Sobre” → comando. Na fiel via CDP (clique no botão “Buscar”, item “Sobre”
  da paleta); no porte via gestos HID reais (`⌘K`, `Sobre`, Enter). O diálogo
  `#about-dialog` abriu nos dois lados; conferido no despejo.
- Sem rede real: na fiel o `fetch` do processo principal é trocado por recusa
  offline via inspector (`rede bloqueada pelo harness sobre-par`) e o renderer
  tem `http://*`/`https://*` bloqueados pelo CDP (`navigator.onLine=true`,
  estado `UpdateFailed`); no porte o build normal recusa
  `verificar_atualizacao` sem a feature `atualizador` e o ambiente isolado
  leva `SUMMA_NATIVO_SEM_REDE=1` (estado `UpdateFailed`). Nenhum endpoint real
  foi tocado; os dois pintam “Não foi possível verificar agora. Tente de novo
  quando quiser.”.
- Despejo: estrutura compacta + estilo resolvido (`getComputedStyle`: cores,
  fundo, bordas, fonte, display, opacidade, raios etc.) nos dois temas; PNG
  da janela só no tema claro.
- Comparador: `estrutural-comparar.mjs` por tema, escopado no diálogo
  (`ESTRUTURA_ESCOPO=body>dialog:nth-of-type(9)`); pixel claro por
  `comparar-capturas.mjs --json --estado claro-estado.json`.

## Hashes de estado (travado)

Estado `plano-congelado`; `hashDeclarado = hashFiel = hashPorte` nos dois
temas, `camposDeBoot` iguais (`studyStats.meta.frozen=false`), `valido=true`:

- Claro (`capturas-par-sobre/claro-estado.json`):
  `1b5ce580b0847a718d6360abd57ba860eafba46aed591d6283274aea84057568`.
- Escuro (`capturas-par-sobre/escuro-estado.json`):
  `1b5ce580b0847a718d6360abd57ba860eafba46aed591d6283274aea84057568`.

## Comparador

### Estrutura + estilo resolvido (claro e escuro)

- Claro (`capturas-par-sobre/claro-estrutural.txt`): **falhas=63**,
  avisos de métrica=0.
- Escuro (`capturas-par-sobre/escuro-estrutural.txt`): **falhas=63**,
  avisos de métrica=0.
- Composição das 63 falhas (idêntica nos dois temas): 41 `CAIXA` (deslocamento
  de y/altura do diálogo e dos blocos por causa das diferenças de conteúdo
  abaixo; alturas de linha diferem 1 px, dentro da tolerância), 12
  `FALTA-NO-PORTE` (botão de troca para DMG + linha Node + subárvore Xournal
  renumerada), 4 `SOBRA-NO-PORTE` (linha “Versão oficial” + botão “Abrir o
  site” da linha Xournal renumerada), 4 `TEXTO` (Node vs Xournal na mesma
  posição da árvore) e 2 `ESTILO` (um é o fundo do ícone `warn` por
  serialização oklab; o outro é o ponto verde da linha Node comparado ao ponto
  cinza da linha Xournal pela troca de posição).
- Fora essas diferenças de conteúdo, texto, aria, presença/ordem e estilos
  resolvidos coincidem (lead “Versão 1.5.3 · licença GPL-3.0”, linha de
  atualização, OpenCode 2.2.4 “em dia”, Xournal++ 1.3.4 “não dá para conferir
  daqui”, rodapé e título do botão fechar).

### Cores pelo estilo resolvido

- Único `ESTILO` de cor real no diálogo é o fundo do ícone `warn`
  (`div:nth-of-type(2)>span:nth-of-type(1)`), diferença de **serialização**
  entre motores, mesma cor efetiva (conferido com
  `comparar-cor-efetiva.mjs --conta`):
  - Claro: fiel `oklab(0.665845 0.0827062 0.133972 / 0.22)` × porte
    `oklab(0.66584 0.082678 0.133963 / 0.22)` → ambos
    `rgb(217, 119, 6)` alfa `56.10/255`, deltas `r=0 g=0 b=0 alfa=0`,
    classe **serializacao**.
  - Escuro: fiel `oklab(0.836863 0.0160027 0.163654 / 0.22)` × porte
    `oklab(0.836861 0.015963 0.163645 / 0.22)` → ambos
    `rgb(251, 191, 36)` alfa `56.10/255`, deltas `r=0 g=0 b=0 alfa=0`,
    classe **serializacao**.
- O inventário `comparar-cor-efetiva.mjs` confirma as duas ocorrências em
  `capturas-par-sobre/*-estrutural.txt` como `serializacao` (sem `correcao`).

### Pixel (só tema claro)

- `capturas-par-sobre/claro-pixel.json`:
  `2200x1400`, total `3080000` px, **diferentes=375359 (12.187%)**,
  bbox `0,0..2199,1372` (`2200x1373`), limiar 0.1, AA excluído.
- O diff inclui o fundo fora do escopo do diálogo (estado do tutor fake
  divergente entre os lados) e o deslocamento vertical do diálogo pelas
  diferenças de conteúdo listadas abaixo; os PNGs são
  `capturas-par-sobre/claro-fiel.png` e `claro-porte.png`.

## Lista de diferenças (arquivo:linha da fiel 1.5.3)

1. **Botão “Instalar a versão para macOS (DMG)” só na fiel.**
   - Fiel: `desk/src/about-update.mjs:181-186` (`refreshAbout` chama
     `refreshInstallerSwitch`) e `:199` (`openAbout` chama `refreshAbout(false)`);
     `desk/src/installer-switch.mjs:27-45` cria o botão se
     `window.desk.updateSwitchTarget()` devolver `dmg`;
     `desk/update-host.cjs:81-85` (`switchTarget`) devolve `dmg` quando
     `usesSystemNode` é verdadeiro; `desk/update-host.cjs:69` calcula
     `usesSystemNode = !(… || isMacosRelease({deskDir,platform}))`;
     `desk/macos-release.cjs:18-20` só reconhece instalação DMG com
     `release-install.json` (`kind: 'macos-dmg'`). A cópia `ref153` não tem
     `release-install.json`, então a fiel roda como “do código” e mostra a
     oferta; no porte o shim não expõe `updateSwitchTarget` (log
     `STUB desk.updateSwitchTarget`) e a linha fica oculta.
   - Lacuna: é diferença de **modo de execução da fiel** (fonte × bundle DMG),
     não necessariamente de produção; a fiel instalada por DMG teria
     `usesSystemNode=false` e também esconderia o botão.

2. **Linha “Versão oficial” (`#about-origin`) só no porte.**
   - Fiel: `desk/src/about-update.mjs:119-123` (`readOrigin` →
     `renderAboutOrigin`), `desk/src/dialogs.mjs:152-171`
     (`aboutOriginFacts`/`renderAboutOrigin`), `desk/update-origin.cjs:155`
     (`if(!packaged) return {kind:'source'…}`) e
     `desk/src/generated/dialogsview.core.js:1098-1106` (`originShown` é
     falso para `OriginSource`). O porte devolve
     `{kind:'normal'}` em `casca-real/shim-boot.mjs:4815-4818`, então
     `OriginNormal` aparece (`dialogsview.core.js:1099`).
   - Lacuna: também é modo de execução da fiel (`app.isPackaged=false` em
     `ref153`); na fiel instalada por DMG (`release-install.json`) o
     `originFacts` de `desk/update-host.cjs:70-76` devolve `normal` e a linha
     apareceria igual ao porte.

3. **Linha “Node (sistema) 26.13.1 · em dia” só na fiel; Xournal++ sobe de
   posição (conteúdo da linha Xournal++ é igual).**
   - Fiel: `desk/src/about-update.mjs:192` chama
     `renderComponentChecking({systemNode:S.usesSystemNode})`;
     `desk/update-host.cjs:69` dá `usesSystemNode=true` rodando do código;
     `desk/src/dialogs.mjs:244-250` inclui a linha `node`;
     `desk/components.cjs:108-178` monta a ordem opencode → node → xournal
     (`component.node.system` = “Node (sistema)”, dica “Roda as atualizações
     da Summa.”); `desk/src/generated/dialogsview.core.js:1386-1387` fixa a
     ordem. No porte, `casca-real/shim-boot.mjs:613`, `:4151-4172` e `:4370`
     usam `systemNode:false` (regra #148/D29), então a linha não existe.
   - Lacuna: mesma causa de modo de execução (fiel fonte tem Node embutido do
     Electron; DMG instalada usa `systemNode:false` como o porte). A linha
     Xournal++ em si bate em texto, estado e estilos; só muda de
     `div:nth-of-type(3)` para `div:nth-of-type(2)`.

4. **Serialização de cor do ícone `warn` (oklab) — mesma cor efetiva.**
   - Fiel: `desk/src/help-about.css:136`
     (`.update-icon[data-state="warn"]{background:color-mix(in oklab,var(--warn) 22%,transparent)}`)
     e `desk/src/generated/dialogsview.core.js:1342` (`UpdateFailed` usa
     `updateIcon("warn","!")`). Chromium e WebKit serializam o `color-mix`
     com arredondamento diferente (claro/escuro acima), mas a cor sRGB 8 bits
     efetiva é idêntica (deltas 0); classe `serializacao` no
     `comparar-cor-efetiva.mjs`, não `correcao`.

## Gates e verificações

- `npm run check` (`verificar-sintaxe.mjs` + `guarda-sementes.mjs`):
  `check: sintaxe ok em 430 arquivos`; `guarda-sementes: ok — nenhuma semente
  fora de scripts/semente-estado-travado.mjs nem de
  scripts/estado-travado/MODULO.txt; 62 entrada(s) na allowlist conferem;
  148 declarações no módulo travado`.
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu)`.
- `node --test tests/guardas-ci.test.mjs tests/guarda-sementes.test.mjs`:
  `43 pass, 0 fail`.
- `ALINHAMENTO`: **não existe** no comparador da base
  (`grep -rn ALINHAMENTO scripts tests` sem ocorrências) — registrado como
  lacuna do critério 17/12; não foi rodado.

## Lacunas

- **Critério “diff estrutural limpo” não fecha** neste par: 63 falhas por
  tema, concentradas nas três diferenças de conteúdo acima (modo de execução
  da fiel fonte × porte bundle) e na serialização oklab; nenhuma correção de
  produto foi feita (fora do escopo desta fatia).
- `ALINHAMENTO` ausente no comparador base (registrado).
- A comparação estrutural ficou escopada no `#about-dialog`
  (`body>dialog:nth-of-type(9)`); a página inteira tem divergência de fundo
  causada pelo tutor fake (fiel: “O tutor não atendeu.”; porte: “Pergunte
  aqui.”) e por isso não serve de par limpo nesta semente.
- A fiel foi rodada de `ref153` (fonte, sem `release-install.json`), não como
  DMG instalada; as diferenças 1–3 podem sumir numa fiel instalada, o que não
  foi verificado (proibido instalar/alterar a consulta).
- Pixel só no tema claro, por critério; o escuro tem só estrutura + estilo
  resolvido. O diff de pixel é da janela inteira e inclui o fundo fora do
  diálogo.
- Sem alteração em `casca-real/src`, `ESTADO.md`, `PARIDADE.md`, sementes,
  `scripts/estado-travado/` ou código de produto. Sem push, sem trailer, sem
  subagentes, sem `git stash`.
- Limpeza feita ao fim: `~/Library/Caches/summa-nativo/sobre-par/` e as bases
  `iso-capturar-par-sobre-*` desta fatia apagadas; `target-tauri/release` não
  foi tocado.

## Entrega

- Roteiro novo: `scripts/capturar-par-sobre.mjs`.
- Artefatos: `capturas-par-sobre/` (`bundle.json`, `claro-*`/`escuro-*`
  despejos, relatórios, estados, projeções, PNGs do claro e `claro-pixel.json`).
- Este relatório: `RESULTADO-SOBRE-PAR.md`.
- Commit local único desta fatia (sem push, sem trailer); hash no retorno
  final e em `git log -1`; árvore limpa após o commit.
