# Capturas multiplataforma — capturar, comparar, ler o %

Roteiro para o porte ser medido lado a lado (fiel × porte) em
macOS, Windows e Linux. Pré-requisito nos três: Node ≥ 22
(`node --version`) e `npm ci` em `summa-nativo/tauri/`
(instala `pixelmatch` + `pngjs`, JS puro, sem binário nativo).

O que mudou na B.11 (capturas): a **fiel** ganhou captura por CDP
(`Page.captureScreenshot`, `scripts/capturar-153-cdp.mjs` sobre a
casca `scripts/captura-cdp.mjs`) — sem Swift/screencapture, o mesmo
código nos três SOs. O **porte** ganhou cliente WebDriver mínimo
para o tauri-driver (`scripts/capturar-tauri-webdriver.mjs`, HTTP
puro): funciona onde o driver tem servidor (Linux/Windows) e
imprime o bloqueio real onde não tem (macOS). A **medição**
(`scripts/comparar-capturas.mjs`) não mudou na B.11; hoje ela exige o
metadado do estado travado por `--estado` (ver Comparar). Os scripts
históricos do macOS seguem intactos valendo no Mac.

## Auditoria: o que era (e o que segue) só-macOS

Conferido por grep em `summa-nativo/tauri/scripts/*.mjs` e
`testes-janela/*.mjs` nesta fatia (regenerar: buscar
`'swift'`, `'screencapture'`, `'osascript'`, `'ditto'`, `'sips'`,
`/usr/bin/`, `/usr/sbin/` nesses arquivos).

### (a) Camada de captura de GUI histórica — só-macOS, fica no Mac

45 arquivos chamam ferramenta só-macOS. Por mecanismo:

| Mecanismo | Arquivos | Exemplar arquivo:linha |
|---|---|---|
| `screencapture` (foto da janela/tela) | 44 | `capturar-153-b11.mjs:111`, `capturar-153-b11sel.mjs:269` (`/usr/sbin/screencapture`) |
| `swift` + helper próprio (janela por pid) | 38 | `capturar-153-b11f10.mjs:160` (`janela.swift`) |
| `swift` + gestos por coordenada (clique/tecla) | 21 | `capturar-153-b11f14.mjs:274` (`gestos.swift clickabs`) |
| `ditto` (copiar a 1.5.3 / deszipar Electron) | 5+ | `capturar-153-b11-blob.mjs:40` (`/usr/bin/ditto -x -k`), `capturar-153-b11f8.mjs:47` |
| `osascript` (System Events/AX) | 1 chamada | `capturar-153-b11f7.mjs:240` |
| `sips` (ler tamanho do PNG) | 1 chamada | `provar-tauri-b11sel.mjs:220` |
| `/usr/bin/pgrep`, `/usr/bin/xattr` | 1 cada | `capturar-153-b11sel.mjs:235`, `provar-tauri-b11sel.mjs:80` |
| `swiftc` (compilar gestos.bin) | 1 | `capturar-153-b11sel.mjs:533` |

Helpers Swift: `scripts/janela.swift`, `janelas.swift`,
`gestos.swift`, `ativar-app.swift`, `achar-pilula.swift`,
`ax-arvore.swift`, `testes-janela/pixel.swift` (ImageIO).
Caminhos: `~/Library/Caches/summa-nativo/...` em 40 scripts de
captura, `/tmp/summa-...` em 30, bundle
`target-tauri/release/bundle/macos/*.app` em 16 scripts
`provar-tauri-*`. `scripts/capturar.sh` e
`testes-janela/executar.mjs` idem (binário `.app` por padrão).

Correção à versão anterior desta doc: `sips` não era zero — era
1 chamada real (`provar-tauri-b11sel.mjs:220`, tamanho do PNG);
a linha do comparador (todo par imprime `WxH`) substitui essa
leitura nos 3 SOs.

### (b) Camada de medição — já era multiplataforma

`scripts/comparar-capturas.mjs` (Node + `pixelmatch` + `pngjs`)
não chama `sips`/`screencapture`/Swift. Seguem no repo, para a
análise funda do GeoGebra (não para o % básico):
`comparar-export-geogebra.py` e `analisar-export-geogebra.py`
(Python + ImageMagick `magick`). `testes-janela/pixel.swift`
segue só-macOS (luminância por região do harness de janela).

## Captura automática por sistema — comando exato

Ordem nos três SOs: **preparar** a cópia isolada da fiel uma vez,
**capturar** fiel (temas claro/escuro), **capturar** o porte,
**comparar**. Os PNGs de um par têm o **mesmo tamanho** (viewport
1600×1020 CSS, dsf 1 por padrão) porque os dois lados fotografam
o viewport lógico — fiel via CDP, porte via WebDriver. Não misture
métodos num par: foto `screencapture -l` (janela com chrome, escala
Retina) × viewport CDP sai `ERRO_TAMANHOS_DIFERENTES`.

### 1. Preparar a fiel isolada (uma vez por máquina)

Pré-requisito: árvore `desk` da tag v1.5.3 legível (`--origem`).
Nesta máquina do Lucas: `/tmp/summa-nativo-ref/desk`. Copia com
`fs.cpSync` (substitui o `ditto`) e roda `npm ci` + install.js do
Electron da plataforma.

```sh
# macOS / Linux — a partir de summa-nativo/tauri/
node scripts/preparar-fiel-cdp.mjs --origem /tmp/summa-nativo-ref/desk --destino "$HOME/summa-ref153"
```

No Linux, `--origem` é o `desk/` de um checkout da tag v1.5.3.

```powershell
# Windows (PowerShell) — a partir de summa-nativo\tauri\
node scripts\preparar-fiel-cdp.mjs --origem C:\caminho\desk --destino C:\caminho\summa-ref153
```

### 2. Capturar a fiel (CDP, sem gestos nativos)

```sh
# macOS/Linux — Linux sem display: prefixar xvfb-run -a
node scripts/capturar-153-cdp.mjs claro --desk "$HOME/summa-ref153" --saida capturas-fiel/boot-claro.png
node scripts/capturar-153-cdp.mjs escuro --desk "$HOME/summa-ref153" --saida capturas-fiel/boot-escuro.png
xvfb-run -a node scripts/capturar-153-cdp.mjs claro --desk "$HOME/summa-ref153" --saida capturas-fiel/boot-claro.png
```

```powershell
# Windows (PowerShell) — as mesmas flags; $env:SUMMA_REF_DESK pode
# substituir --desk se apontar para a cópia preparada
node scripts\capturar-153-cdp.mjs claro --desk C:\caminho\summa-ref153 --saida capturas-fiel\boot-claro.png
node scripts\capturar-153-cdp.mjs escuro --desk C:\caminho\summa-ref153 --saida capturas-fiel\boot-escuro.png
```

A semente é descartável por tema sob `$TMPDIR/summa-captura-cdp`
(fundido: `--base DIR` troca). O tema vem do `desk.json` semeado
(a fiel lê o tema dali, `boot-host` — sem ele vale o tema do
sistema; medido nesta fatia: "claro" saía escuro num Mac dark).
Cena: boot da casca com o curso sintético (o "Entendi" de
novidades é clicado por DOM quando aparece).

### 3. Capturar o porte (tauri-driver/WebDriver)

Requer o binário do porte construído e o driver instalado:

```sh
cargo install tauri-driver --version '^2'   # uma vez por máquina
# macOS: cargo build de dev não serve; usar o bundle do build:
#   target/release/bundle/macos/Summa Nativo Tauri.app (só leitura)
# Linux:  src-tauri/target/release/summa-nativo-tauri (binário do build)
# Windows: src-tauri\target\release\summa-nativo-tauri.exe
```

```sh
# Linux (exige WebKitWebDriver no PATH e display ou xvfb)
xvfb-run -a node scripts/capturar-tauri-webdriver.mjs \
  --binario src-tauri/target/release/summa-nativo-tauri \
  --saida capturas-porte/boot-claro.png
```

```powershell
# Windows (WebView2; sessão interativa do runner/Devin)
node scripts\capturar-tauri-webdriver.mjs --binario src-tauri\target\release\summa-nativo-tauri.exe --saida capturas-porte\boot-claro.png
```

O tema claro/escuro do porte neste caminho é o do ambiente do
SO: o Devin alterna a preferência do sistema (ou a configuração
do app) antes de cada foto — o script fotografa a janela como
ela abriu. No macOS o passo **bloqueia** com saída
real (provado nesta fatia, idêntico ao `TENTATIVA-DRIVER.md`):

```text
$ node scripts/capturar-tauri-webdriver.mjs --binario <app> --saida porte.png
ERRO_DRIVER_MORREU: .../tauri-driver saiu com código 1 antes de servir; saída: tauri-driver is not supported on this platform
```

## O que o CI tenta (passos aditivos)

`.github/workflows/summa-nativo-tauri-builds.yml`, depois dos
artefatos dos instaladores (job existente intocado;
`continue-on-error` nos passos novos — o bloqueio real fica no
log e no resumo, sem derrubar o job):

1. `Checkout da fiel 1.5.3 (somente leitura)` — `FariaDev/summa`
   na tag `v1.5.3` para dentro do workspace. Nada é escrito
   naquele repo. Se o repo for privado sem token, o checkout
   falha e o passo seguinte registra o bloqueio.
2. `Captura CDP da fiel` — `preparar-fiel-cdp.mjs` +
   `capturar-153-cdp.mjs` claro/escuro (`xvfb-run -a` no Linux).
   Saída: `capturas-ci/fiel-{claro,escuro}.png`.
3. `Captura WebDriver do porte` (só Linux/Windows) — instala o
   `tauri-driver`, localiza o `WebKitWebDriver` no Linux, roda
   `capturar-tauri-webdriver.mjs` contra o binário do build e,
   havendo os dois PNGs, roda o comparador no resumo.
4. `Artefato capturas CI` — `capturas-ci-<so>.png` (warn se nenhum).

Esta fatia prova o caminho CDP localmente no macOS (fiel isolada
existente, temas conferidos por olho nos PNGs) e o bloqueio do
driver no macOS. O veredito Linux/Windows é o log terminal do run
no push — até lá o item segue `[~]` com esse motivo.

## Comparar (os três SOs, comando único)

A partir de `summa-nativo/tauri/`:

O comparador exige o metadado do estado travado do par, por
`--estado <arquivo.json>` ou `ESTADO_PAR_METADADOS=<arquivo.json>`.
O arquivo tem o contrato gravado pelos scripts de captura do par:

```json
{"estado":"mesa-limpa","hashDeclarado":"<sha256>","hashFiel":"<sha256>","hashPorte":"<sha256>","valido":true}
```

Metadado ausente, ilegível ou com `hashFiel !== hashPorte === hashDeclarado`
ou `valido !== true` imprime `ERRO_ESTADO_TRAVADO` no stderr, sai 1 e
não grava heatmap nem relatório. Com o par válido, a saída imprime
`estado:`, `hashEstado:`, `hashFiel:` e `hashPorte:` no texto e no JSON.

```sh
# macOS (Terminal) e Linux (shell qualquer) — bash/zsh
node scripts/comparar-capturas.mjs fiel.png porte.png --estado estado-claro.json
node scripts/comparar-capturas.mjs capturas-fiel capturas-porte --estado estado-claro.json
node scripts/comparar-capturas.mjs fiel.png porte.png --heatmap heatmap.png --estado estado-claro.json
node scripts/comparar-capturas.mjs capturas-fiel capturas-porte --json --estado estado-claro.json
ESTADO_PAR_METADADOS=estado-claro.json node scripts/comparar-capturas.mjs fiel.png porte.png
```

```powershell
# Windows (PowerShell) — as mesmas linhas, sem trocar barras nem flags
node scripts/comparar-capturas.mjs fiel.png porte.png --estado estado-claro.json
node scripts/comparar-capturas.mjs capturas-fiel capturas-porte --estado estado-claro.json
node scripts/comparar-capturas.mjs fiel.png porte.png --heatmap heatmap.png --estado estado-claro.json
node scripts/comparar-capturas.mjs capturas-fiel capturas-porte --json --estado estado-claro.json
$env:ESTADO_PAR_METADADOS = 'estado-claro.json'; node scripts/comparar-capturas.mjs fiel.png porte.png
```

- Par único: dois PNGs. Pasta: duas pastas; cada PNG casa pelo nome
  entre fiel e porte (sem recursão) e o total sai na última linha.
- `--limiar 0..1` (padrão `0.1`): distância de cor máxima para
  contar como igual (pixelmatch). `--incluir-aa`: conta também
  pixels de antialiasing, que o padrão exclui.
- `--heatmap saida.png`: só com par único. `--json`: saída legível
  por máquina (um objeto; em modo pastas, `pares[]` + totais).
- `--estado estado.json`: obrigatório (ou `ESTADO_PAR_METADADOS`). Os
  scripts de captura de par gravam o metadado com `gravarEstadoLado`
  (`scripts/estado-par-captura.mjs`); a captura genérica CDP/WebDriver
  ainda não o emite.

### Pares de phone e acessibilidade (um metadado por par)

Estes comparadores leem vários dumps/diretórios e usam o mesmo
adaptador `validarMetadadosDePares` de `scripts/estado-par-captura.mjs`.
Cada par tem o seu `estado-<chave>.json` no contrato acima. Metadado
ausente ou inválido falha nomeando os dois hashes antes de ler os dumps
e não grava relatório.

```sh
# Phone par estrutural: metadados em capturas-phone-par-estrutural/
# estado-<tema>-<estado>.json (4 pares: claro/escuro × popover/pagina)
node scripts/capturar-153-phonepar.mjs ambos
node scripts/provar-tauri-phonepar.mjs ambos
node scripts/comparar-phonepar.mjs

# Sonda de fonte do popover: metadados em capturas-phone-sonda-fonte/
# estado-<tema>.json (2 pares: claro/escuro)
node scripts/capturar-153-phone-sonda-fonte.mjs ambos
node scripts/provar-tauri-phone-sonda-fonte.mjs ambos
node scripts/comparar-phone-sonda-fonte.mjs

# Acessibilidade no macOS: um metadado por tema em
# capturas-prova-acessibilidade-mac/medidas/estado-<tema>.json
node scripts/provar-ax-mac.mjs fiel claro capturas-prova-acessibilidade-mac/medidas/fiel-claro
node scripts/provar-ax-mac.mjs porte claro capturas-prova-acessibilidade-mac/medidas/porte-claro
node scripts/comparar-acessmac.mjs capturas-prova-acessibilidade-mac/medidas/fiel-claro capturas-prova-acessibilidade-mac/medidas/porte-claro --estado capturas-prova-acessibilidade-mac/medidas/estado-claro.json
```

- `comparar-phonepar.mjs [pasta]` e `comparar-phone-sonda-fonte.mjs [pasta]`:
  sem argumento usam a pasta de saída padrão; com pasta, comparam os dumps
  e metadados dela.
- `comparar-acessmac.mjs <dir-fiel> <dir-porte> --estado <json>`: o
  metadado pode vir de `--estado` ou de `ESTADO_PAR_METADADOS`.
- `provar-ax-mac.mjs` grava o metadado em
  `<pasta-pai-da-saida>/estado-<tema>.json`; `--estado <json>` troca o
  caminho. O relatório da comparação (stdout) imprime `estado:`,
  `hashEstado:`, `hashFiel:` e `hashPorte:`.

### Como ler o %

- `diferentes=N (P%)`: N pixels contados como diferentes pelo
  pixelmatch com o limiar dado, sobre o total de pixels. É o
  número para comparar fiel × porte.
- `bbox=x0,y0..x1,y1 (WxH)`: menor retângulo inclusivo que cobre
  todos os pixels diferentes; `bbox=nenhuma` quando `P = 0%`.
  Bbox grande/espalhada sugere deslocamento de layout; bbox só
  sobre texto/traço sugere diferença de rasterização (confirme
  no heatmap: vermelho = delta > 32, magenta = delta 1..32 sobre
  a imagem fiel esmaecida).
- Método: pixelmatch v8 (distância OKLab HyAB, limiar padrão
  0.1, AA excluído salvo `--incluir-aa`); PNG decodificado por
  `pngjs`. Os % novos **não** são comparáveis aos dos scripts
  Python antigos (aqueles contavam todo delta > 0, incluindo AA).
- Erros nomeados no stderr, saída 1 (o valor recebido e o formato
  esperado vêm na mesma linha):

| código | significado |
|---|---|
| `ERRO_TAMANHOS_DIFERENTES` | PNGs de tamanhos distintos — não comparáveis; iguale janela/escala e recapture |
| `ERRO_ARQUIVO_SEM_PAR` | PNG de um lado sem nome igual no outro |
| `ERRO_SEM_PNGS` | nenhuma pasta tem PNG |
| `ERRO_ARQUIVO_NAO_ACHADO` | caminho inexistente |
| `ERRO_PNG_INVALIDO` | arquivo não é PNG válido |
| `ERRO_TIPOS_DIFERENTES` | um lado arquivo, outro pasta |
| `ERRO_HEATMAP_PASTAS` | `--heatmap` com duas pastas |
| `ERRO_ESTADO_TRAVADO` | metadado do estado travado ausente ou inválido; a mensagem nomeia os hashes |
| `ERRO_USO` | argumentos/limiar fora do formato |

### Fluxo do Devin (capturar → comparar → ler o %)

1. **Capturar** fiel e porte nos dois temas (claro/escuro), com a
   mesma janela lógica e a mesma escala nos dois lados, em PNG.
   Gravar com **nomes iguais** nas duas pastas, ex.:
   `capturas-fiel/boot-claro.png`, `capturas-porte/boot-claro.png`.
   Se um par sair de tamanhos diferentes, o comparador reprova com
   `ERRO_TAMANHOS_DIFERENTES` — corrija a captura, não o número.
   O par precisa do metadado do estado travado
   (`{estado, hashDeclarado, hashFiel, hashPorte, valido}`) para o
   `--estado`; scripts de captura de par o gravam com `gravarEstadoLado`.
2. **Comparar** com o comando de pastas acima, sempre com
   `--estado estado-claro.json` (acrescente `--json` se for colar em
   relatório estruturado).
3. **Ler o %**: `0,000%` = idêntico sob o limiar; por arquivo, a
   bbox diz onde a diferença mora. Par com % alto ou bbox cobrindo
   a tela inteira = deslocamento real para investigar; gere o
   heatmap desse par (`--heatmap`) e anexe à entrega.
4. **Reportar**: cole a saída do comparador (texto ou JSON) no
   relatório, com o comando de captura usado em cada SO.

## Quando a automática não sai — manual por sistema (honesto)

O par manual vale se os **dois lados usarem o mesmo método** e o
mesmo tamanho final (recorte/redimensione igual dos dois lados
antes de comparar; anote no relatório que foi manual).

- **macOS**: caminho automático é o histórico (`capturar-153-*` /
  `provar-tauri-*`, Swift + `screencapture`) e o CDP desta fatia
  para a fiel. Manual de emergência: abrir cada app isolado já
  semeado pelos scripts e `screencapture -x -o -l <window id>`
  (janela) — nunca a tela inteira com dados reais.
- **Windows**: fiel — abrir a cópia preparada com runtime
  temporário (`LEARNING_DESK_RUNTIME=<dir vazio>` no ambiente),
  alternar claro/escuro em Configurações, fotografar a janela com
  Win+Shift+S (Ferramenta de Recorte) e salvar PNG com o nome do
  par. Porte — abrir o `.exe` do build, mesmo tema, mesma foto.
  Motivo do manual: CDP/WebDriver dependem de sessão interativa
  e, no porte, do WebView2 acessível ao driver.
- **Linux**: fiel — `xvfb-run -a` sobe o Electron; a foto manual
  usa a ferramenta do ambiente (`grim` em Wayland/wlroots,
  `scrot -u` ou `maim` em X11, `gnome-screenshot -w`) sobre a
  janela, nos dois temas. Porte — abrir o binário do build na
  mesma sessão gráfica e repetir a ferramenta. Motivo: sem
  `WebKitWebDriver` no PATH ou sem display, a sessão WebDriver
  não abre — o script imprime isso em vez de fingir sucesso.

Cenas além do boot (PDF aberto, chat, diálogos nativos) **não**
foram portadas: os scripts de cenário das fatias seguem
só-macOS. Dirigi-las por CDP (`Runtime.evaluate`/`Input`) é
possível — a casca já expõe `avaliar`/`esperar` — mas cada cena
precisa de semente e condição próprias; fica como `[~]` dono
verificação final, não como automação fingida.

## Prova desta camada

- CDP local (macOS, esta fatia): `capturar-153-cdp.mjs` sobre a
  cópia isolada existente produziu os dois temas 1600×1020
  (conferidos por olho; claro × escuro =
  `diferentes=1594788 (97.720%)`, bbox cheia — temas opostos
  de verdade). Sem ele, o claro saía escuro (tema do sistema),
  achado corrigido com o `desk.json` semeado.
- Driver local (macOS): `capturar-tauri-webdriver.mjs` imprime
  `ERRO_DRIVER_MORREU ... tauri-driver is not supported on this
  platform` (exit 1) — bloqueio real, já documentado em
  `testes-janela/TENTATIVA-DRIVER.md`.
- Comparador intacto: fixtures do repo seguem
  `iguais = 0 (0.000%)` e `dif = 4 (4.000%) bbox=3,2..4,3 (2x2)`,
  idênticos à versão anterior desta doc — os % macOS conhecidos
  não mudaram, porque nem o comparador nem os scripts históricos
  foram tocados.
- Fixtures determinísticas em `fixtures-capturas/` (geradas por
  `scripts/gerar-fixtures-capturas.mjs`).
- Testes: `tests/comparar-capturas.test.mjs` e
  `tests/captura-cdp.test.mjs` (13 casos puros: binário do
  Electron e ambiente isolado por plataforma, args com erro
  nomeado) — no `npm test` e nos passos do workflow nos três SOs.

## Limites honestos

- O comparador **não captura tela**: ele só mede PNGs prontos.
- CDP fotografa o **viewport** (1600×1020 @ dsf 1 por padrão);
  `screencapture -l` fotografa a **janela com chrome** em escala
  Retina. São pares diferentes — não misture métodos num par.
- Tamanhos diferentes são erro, nunca comparação parcial.
- Com o limiar padrão, diferença de cor mínima (ex.: 1 unidade)
  pode contar como igual; para o exato, use
  `--limiar 0 --incluir-aa` e declare isso no relatório.
- Modo pastas não é recursivo e casa por nome exato do arquivo.
- Imagens com alpha: a contagem é a do pixelmatch sobre os
  canais RGBA; só o heatmap achata sobre branco.
- Porte por WebDriver só foi **tentado** (CI); até o run terminal
  verde nos três SOs, o item de captura multiplataforma segue
  `[~]` com os motivos acima — nenhum `[x]` novo sem par
  mesmo-tamanho provado.
