# RESULTADO — Tutor Linux: JSON estrutural da fiel 1.5.3 no mesmo run (716 px)

19/12/2026. Fatia `tutor-linux-fiel-json` (branch `t3/tutor-linux-fiel-json-y716`, base
`origin/summa-nativo/fase-1` `aa908472`). **Sem código de app**: só scripts/harness, workflow,
testes e este relatório — `src-tauri/src/` e `casca-real/` intocados. `PARIDADE.md`/`ESTADO.md`
intocados; sem merge; sem dispatch.

## 1. Ponto de partida (artefato `orq5/tutor-linux-webkitgtk-r3-artefato/`, run 50514556964)

- O job `dois-monitores-linux` mede o **porte** Linux (`provar-tauri-tutormesa-linux.mjs`, Xvfb `:98`,
  DPR 2 via `GDK_SCALE=2`) e grava `porte-mesa-<tema>.json/png` + `medicao-porte-<tema>.json` em
  `provas-tutor-linux/`.
- A análise `analisar-tutormesa-katex-codigo.mjs --dir rodada2` copia a fiel versionada de
  `capturas-pre-linha-derivada/` (medição/PNG/JSON do **macOS**) ao lado do porte Linux. O
  `rodada2/fiel-mesa-claro.json` do artefato é **byte-idêntico** ao versionado
  (`sha256 8fa0db75…3348ee083`), ou seja: **não** é uma medição da fiel no Linux/do mesmo run.
- O que faltava: capturar a própria fiel 1.5.3 (Electron/Chromium) no Linux, no mesmo job/run,
  claro e escuro, e compará-la com o porte no mesmo ambiente — sem isso, um deslocamento de motor
  (Chromium macOS × WebKitGTK Linux) não se distingue de um deslocamento do porte.

### Os 716 px e a linha yDevice=716 (yCss=358)

- `linhasFora` do artefato: `yDevice=716`, `yCss=358` (foto / 2), `pixels=716`, nos dois temas.
- A foto do par (fiel macOS 2380×1526 e porte Linux 2380×1462 + faixa de 64 px de dispositivo)
  começa o **conteúdo** 32 px CSS abaixo do topo. Logo `yDevice=716` = **conteúdo CSS 326**:
  a **borda de topo do `.codeblock`** (pai do `pre`), em x 814..1175,5 (dentro da coluna do
  markdown 812..1178).
  - fiel macOS: `.codeblock` `[812,327,366,103]`, `pre` `[813,357,364,72]` (medido cru:
    `pre.y=356,6484`);
  - porte Linux: `.codeblock` `[812,326,366,103]`, `pre` `[813,356,364,72]` (`pre.y=356`);
  - Δ = 1 px arredondado (0,6484 px cru) para cima no porte → a borda do porte pinta em
    `yDevice=716` (o do fiel pinta em 717/718; a linha 718 é fraca demais para o pixelmatch).
- A coincidência apontada no `porte-mesa-claro.json` — `[70, 6, 2, 'Formulário & apoio', {},
  [775, 358, 16, 109], 39]` — é a coordenada **yCss=358 do despejo** (sem a faixa), de um
  elemento **fora da região do pixel diff** (x 775..791 < 812). O rótulo lateral mede
  `[775,360,16,106]` na fiel macOS × `[775,358,16,109]` no porte (Δy=2, Δh=3): é outra coisa,
  não explica os 716 px.

## 2. Mudança (branch `t3/tutor-linux-fiel-json-y716`)

Nenhum byte em `src-tauri/src/` ou `casca-real/`; `verify:fidelidade` 673 arquivos ok.

- `.github/workflows/summa-nativo-tauri-builds.yml` (+78): 4 passos novos **no job
  `dois-monitores-linux`**, todos no gate `github.event_name == 'workflow_dispatch' &&
  inputs.medir_tutor_linux == true` (push nenhum paga nada; sem token/secrets):
  1. `Checkout da fiel 1.5.3 (somente leitura)` — `FariaDev/summa` (público) tag `v1.5.3` em
     `ref153-src` (mesmo padrão do job `testes`; checkout tolerante a falha, o próximo passo
     registra o bloqueio nomeado);
  2. `Preparar a fiel 1.5.3 para CDP (Linux)` — `preparar-fiel-cdp.mjs` (`npm ci` + Electron
     Linux) em `ref153`; instala `libnss3 libgbm1 libasound2t64 libxss1 libxtst6` (runtime do
     Electron no ubuntu-24.04; o `apt-get update` já rodou no job);
  3. `Medir fiel 1.5.3 no Linux/WebKitGTK (Xvfb + DPR 2)` — Xvfb próprio `:97` (o `:98` do porte
     morre com o passo dele), `for tema in claro escuro` →
     `capturar-153-tutormesa-linux.mjs --desk "$GITHUB_WORKSPACE/ref153" --tema "$tema" --saida
     provas-tutor-linux`;
  4. `Comparar fiel 1.5.3 Linux × porte (mesmo run)` — hard-fail nomeado se faltar
     `fiel-mesa-<tema>.json/png` ou `porte-mesa-<tema>.json/png`; roda o analisador da mesa agora
     com `--dir provas-tutor-linux` (`analise-katex-codigo-fiel-linux.{json,txt}`, sem mudar o
     critério existente em `rodada2`) e o comparador novo (`comparacao-fiel-linux.{json,txt}`);
     tudo no artefato `tutor-linux-webkitgtk` (mesma pasta).
- `summa-nativo/tauri/scripts/capturar-153-tutormesa-linux.mjs` (novo, 418 linhas): sobe a fiel
  1.5.3 no Xvfb via `lancarAppIsolado`/`criarBaseIsolada`/`argumentosElectronIsolados`, com a
  **mesma semente travada do porte** (`montarEstadoTravado('plano-congelado', {lado:'fiel', …,
  instanteMs: INSTANTE_CONGELADO_MS, bounds: LIMITES_FIEL_CONTEUDO})` + `conferirSementeSintetica`)
  e o fake/resposta do par; viewport 1190×731 CSS a DPR 2 por
  `Emulation.setDeviceMetricsOverride` (valida `body [0,0,1190,731]` antes de aceitar o despejo);
  dirige o turno por CDP (Entendi, título, composer, resposta), trava como o par (bolha na vista,
  rolagem ao fundo, hover real na resposta), despeja com `extrairFonteDespejo` (a mesma função do
  porte), mede com `extrairFonteMedicaoPreMono`, clica o copiar e tira a foto por
  `Page.captureScreenshot` + faixa de 32 px CSS (`preencherBarraTitulo`) → grava
  `fiel-mesa-<tema>.json/png` (2380×1526) e `medicao-fiel-<tema>.json` na mesma pasta do porte.
  Recusa fora do Linux e sem DISPLAY; falha nomeada (locale ≠ pt*, corpo fora de 1190×731, foto
  fora de 2380×1462+64, sem `dom.pre`, resposta não liquidada); sem `pkill`/nome e sem ferramenta
  só-macOS.
- `summa-nativo/tauri/scripts/comparar-fiel-porte-linux.mjs` (novo, 389 linhas): lê
  `fiel-mesa-<tema>.json` e `porte-mesa-<tema>.json` (e `medicao-*.json` quando há), reusa
  `expandirDespejo`/`normalizarColecao`/`compararEstruturas` com tolerância **2 px** (regra da fase
  1) e separa: **sumindo** (fiel sem porte), **sobrando** (porte sem fiel), **andou mais de 2 px**
  (CAIXA), **texto diferente** (relógio normalizado `<HORA>`), attrs/estilos/aviso. Compara ainda
  a linha **yDevice=716**: `yCss` da foto 358 → **conteúdo 326** (borda do `.codeblock`/`pre`) e a
  coordenada `yCss=358` do despejo (rótulo lateral), com caixa dos dois lados e delta; imprime as
  frações cruas do `pre` das medições.
- `summa-nativo/tauri/scripts/provar-tauri-tutormesa-linux.mjs` (+23/−3): **correção de harness**
  achada no artefato — `estacionarMouse` mirava o centro da janela (CSS 595, área dos PDFs) e o
  `:hover` de `.message` nunca disparava (log `travado hover=1` pelo sinal, mas
  `horaOp=0 copiarOp=0`). Agora `ALVO_HOVER_RESPOSTA_CSS = {x: 995, y: 250}` (aside
  800..1190, markdown visível 84..429) convertido por `pontoHoverResposta` (CSS × DPR 2 sobre a
  geometria do xdotool). Sem mudar o critério nem o resto da sonda.
- `summa-nativo/tauri/tests/tutor-linux-fiel-json.test.mjs` (novo, 306 linhas) e
  `tests/tutor-linux-workflow.test.mjs` (gate 3 → 7 passos, mesma asserção): guardam argumentos,
  validação do despejo/medição, semente travada lado fiel, sem ferramenta macOS/kill por nome,
  comparador (sumindo/sobrando/>2 px/texto/hora normalizada/faixas y=326 e y=358/medição), hover
  na resposta, e o workflow (checkout público sem token, `:97`, dois temas, hard-fail,
  `continue-on-error` só no checkout).

## 3. O que o comparador já mostra no par existente (fiel macOS × porte Linux)

Rodado localmente sobre `rodada2/` do artefato r3 (só para provar o comparador; o par do mesmo
run sai no dispatch):

- claro e escuro (idênticos): 318 linhas fiel × 324 porte; **sumindo 5** (hora `15:34` + botão
  copiar/svg/rect/path — o hover do porte não disparava; corrigido acima), **sobrando 11**
  (botão ≡ e chips do header do porte vs fiel macOS sem `custom-titlebar`, 3 botões de legenda
  `– ▢ ✕`), **andou >2 px 84** (header 138 px de reserva da barra própria, `kbd` `⌘K` × `Ctrl+K`,
  etc.), **texto 2** (`⌘K` × `Ctrl+K`; sessão `15/12` × `14/12` — sementes diferentes), **attrs 4**
  (`— 4 itens`, `Anexar (⌘V)` × `Ctrl+V`), **estilos 47** (MathML/`display` de motor, cores do
  hover), **avisos 5**.
- linha do 716 px: faixa conteúdo 326 — `.codeblock` fiel `[812,327,366,103]` × porte
  `[812,326,366,103]` Δy=1; `pre` `[813,357,364,72]` × `[813,356,364,72]` Δy=1; medição crua
  `pre.y` 356,6484 × 356 (Δy=0,6484). Faixa despejo y=358 — `Formulário & apoio`
  `[775,360,16,106]` × `[775,358,16,109]` Δy=2 Δh=3; `pre` Δy=1.

No mesmo run Linux, a fiel usa a **mesma semente** do porte (`INSTANTE_CONGELADO_MS`, plano,
revisão, `sidechat.passivityNotice`, bounds 1190×731) e o mesmo motor de plataforma (Linux):
espera-se que o ruído de semente/plataforma (sessão, `⌘`/`Ctrl`, chips, ≡) suma e que sobrem só
diferenças reais de motor/porte — em particular se a borda do `.codeblock` da fiel Linux cai em
326 (aí os 716 px são do motor macOS da referência, não do porte) ou em 327 (o porte está
0,5 px acima); o mesmo para o rótulo lateral (360/106 × 358/109). Os 3 botões `#summa-caption-controls`
do porte (DOM) × controles nativos do overlay do Electron (fora do DOM) devem aparecer como
sobrando conhecido de host; o resto é o que o Duet decide.

## 4. Custos, riscos e condição de pronto

| Item | Custo/risco |
| --- | --- |
| Push em `t3/*`/fase-1 | **0**: tudo no gate `medir_tutor_linux=true` |
| Dispatch manual | checkout fiel (~10 s) + `npm ci`/Electron (~5–10 s medidos no job `testes`) + libs (~10 s) + Xvfb `:97` + 2 temas (~25–35 s) + análises (<3 s) ≈ **+1 a 1,5 min** |
| Artefato | +~2 MB (JSON/PNG/medição da fiel + comparação no mesmo `tutor-linux-webkitgtk`) |
| Riscos | Electron no ubuntu-24.04 (libs extras instaladas; se faltar alguma o passo falha nomeado no log); hover por CDP no Electron Linux (se não revelar hora/copiar, o log mostra `hover={"horaOp":…}` e o comparador lista os elementos — não mascara); `navigator.language` precisa começar com `pt` (`--lang=pt-BR` + `LANG=pt_BR.UTF-8`; recusa nomeada se não) |

Gates locais: `node --test` nos 2 arquivos tocados 8/8; `guardas-ci` 27/27 (inclui varredura dos
arquivos versionados que lançam app e dos `run:` do workflow); `npm test` 2116 (2113 pass / 0 fail
/ 3 skip); `npm run check` 713 arquivos + guarda-sementes ok; `npm run verify:fidelidade` 673
arquivos; YAML do workflow carregado ok (5 jobs, passos na ordem). Semente lado fiel exercitada em
diretório temporário descartável (config/desk/conversa/`started` iguais ao porte).

**Pronto para dispatch após OK do Duet** (`gh workflow run summa-nativo-tauri-builds.yml --ref
t3/tutor-linux-fiel-json-y716 -f medir_tutor_linux=true`); sem merge em `summa-nativo/fase-1` e
sem dispatch nesta fatia.
