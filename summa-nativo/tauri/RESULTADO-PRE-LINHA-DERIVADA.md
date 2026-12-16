# RESULTADO — line-height do `pre` derivado, sem número fixo (fatia pre-linha-derivada)

16/12/2026. Branch `t3/pre-linha-derivada`, base fase-1 `b110597` (sem push).
`casca-real/src` intocado; `casca.html` só pelo gerador (2ª passagem
`shim inalterado`); `-webkit-text-stroke` intacto; gate
`plataformaUsaCorrecoesWebKit` mantido (`win32` idêntico à fiel).

## Progresso

- 2026-12-16T15:30-03:00 — implementação e testes no módulo
  `casca-real/pre-mono-shim.mjs` (derivação por métricas do motor) e
  `shim-boot.mjs` aguardando a derivação no boot; `casca.html` regenerado
  pelo gerador (2ª passagem `shim inalterado`).
- 2026-12-16T15:33-03:00 — vermelho (base com número fixo e base com o
  número fixo removido) e verde do teste da fatia salvos em
  `capturas-pre-linha-derivada/`; par fiel recapturado nos dois temas.
- 2026-12-16T16:29-03:00 — build do `.app` pela `../comum/pesado.sh`
  (`tauri build --bundles app`, identidade Learning Canvas Code Signing)
  copiado para `~/Library/Caches/summa-nativo/pre-linha-derivada-prova/SummaTauriPreLinha.app`;
  capturas do porte nos dois temas pelo `provar-tauri-tutormesa.mjs`
  (isolamento, semente sintética, `TUTORMESA_TRAVADO=1`).
- 2026-12-16T16:33-03:00 — análises (`analise.txt/json`,
  `analise-katex-codigo.txt/json`, `deltas-medicoes.txt`) e PNGs lidos.
- 2026-12-16T16:37-03:00 — `npm test` rodado em bash (saída em
  `saida-npm-test.txt`).

## A conta da derivação

O número fixo `23.75px` saiu de `casca-real/pre-mono-shim.mjs`. O que entra
no lugar é `derivarLinhaPre(linhaComputadaPx, metricasMenlo, metricasPlex)`:

1. A sonda lê o `font-size` e o `line-height` **computados da própria folha
   da fiel** (um `<pre>` oculto dentro de `.message`, antes do override):
   a 15px, `.message pre{line-height:1.55}` → `L = 15 × 1.55 = 23.25px`
   (valor lido do `getComputedStyle`, não constante no módulo).
2. `document.fonts.load('400 15px "IBM Plex Mono"')` espera a Plex Mono
   carregar (sem isso o canvas mede a fonte de fallback: em WKWebView,
   31,66px/13/4 antes de carregar contra 45px/15/4 depois).
3. O canvas do próprio WebKit mede `fontBoundingBoxAscent` e
   `fontBoundingBoxDescent` das duas fontes do line box: `Menlo` (strut do
   `pre` na fiel, `monospace` padrão do Chromium no macOS) e
   `IBM Plex Mono` (o `code` filho). As métricas das tabelas das fontes:
   - Menlo: `upem 2048`, `hhea ascent 1901`, `descent 483`, `lineGap 0` →
     15px: `A = 13,9233`, `D = 3,5376`; arredondado pelo motor `A=14, D=4`
     (Δ = A − D = 10).
   - IBM Plex Mono: `upem 1000`, `hhea ascent 1025`, `descent 275`,
     `lineGap 0` → 15px: `A = 15,375`, `D = 4,125`; arredondado `A=15, D=4`
     (Δ = 11).
   Os inteiros medidos em canvas são **idênticos em Blink (Electron) e
   WebKit (WKWebView)**, conferidos de 13 a 17px (`13: 12/3 e 13/4`;
   `14: 13/3 e 14/4`; `15: 14/4 e 15/4`; `16: 15/4 e 16/4`;
   `17: 16/4 e 17/5`).
4. Cada caixa inline recebe o mesmo meio-leading `(L − (A + D)) / 2` e as
   duas dividem a linha de base. A união vertical do line box mede
   `L + |Δ_plex − Δ_menlo| / 2`:

   ```
   altura usada = 23.25 + |11 − 10| / 2 = 23.25 + 0.5 = 23.75px
   ```

   (a 16px, degrau `large` da leitura, `L = 24.8`; Menlo 15/4 Δ11 e Plex
   16/4 Δ12 → `24.8 + 0.5 = 25.3px`; a 14px Δs iguais → `21.7px`).
5. A regra emitida é
   `.message pre,.message .codeblock pre{font-family:var(--font-mono);line-height:23.75px}`
   com o valor calculado. A caixa do `pre` é `2 × 23.75 + 24×2` (padding)
   = **71.5px** nos dois temas.

Se a medição falhar (fonte não carrega ou sem canvas), o módulo registra
`preMono derivação da linha do pre falhou: …` e aplica o resto do override
(família Plex Mono + text-stroke), sem cair de volta em número mágico.

## O que mudou

- `casca-real/pre-mono-shim.mjs`: `derivarLinhaPre` (pura, valida entradas
  e recusa valor inválido nomeando o recebido), `lerLinhaComputadaFielPre`
  (sonda do `pre` da fiel), `medirMetricasFontesPre` (espera a Plex Mono e
  mede as duas fontes no canvas), `aplicarEstiloPreMono` assíncrona monta a
  regra com o valor derivado; `aplicarCorrecoesPreMonoWebKit` aguarda essa
  derivação e continua devolvendo `false` em `win32` sem tocar no DOM.
  `-webkit-text-stroke:0.5px currentColor` do `[data-hl="kw"]` inalterado.
- `casca-real/shim-boot.mjs`: o boot faz `await aplicarCorrecoesPreMonoWebKit(...)`
  para a regra estar no `<head>` antes do primeiro turno.
- `tests/casca-tutor-pre-mono.test.mjs`: documento falso ganhou canvas com
  `fontBoundingBoxAscent/Descent`, `document.fonts.load` e sonda de
  `getComputedStyle`; testes novos da conta (15px, 16px, 14px), dos erros
  nomeados e da regra derivada no bloco gerado de `casca.html` (sem
  `line-height:23.75px` literal).
- `casca.html`: regenerado por `scripts/gerar-shim-casca.mjs`; 2ª passagem
  `gerar-shim-casca: shim inalterado (sha256-WVyOvz6/cG7qIqZkOeQPOgjEwnRx0k4OMGsE+8Y+mXI=)`;
  sha256 do arquivo `0c13bbdee8b20c609e8b57560234f75ab3b7fe1c91cfd70e8938ac51c9abea17`.

## Medições — fiel × porte (claro e escuro idênticos)

Par travado da mesa (`capturar-153-tutormesa.mjs` para a fiel 1.5.3
somente-leitura via espelho próprio `pre-linha-derivada-prova/fiel153` com
o `Electron.app` copiado para o disco interno; `provar-tauri-tutormesa.mjs`
para o `.app` próprio `SummaTauriPreLinha.app`; semente sintética pt-BR
"Estudo (B.1)", `started 1797346800000`, bounds 1190×763, turno real pelo
composer, `TUTORMESA_TRAVADO=1`, isolamento por
`scripts/isolamento-captura.mjs`). Medição `medirPreMono` (sonda
`mesacorrecao`) e análises reprodutíveis:
`node scripts/analisar-tutor-pre-mono.mjs --dir capturas-pre-linha-derivada`
(e `--json`), `node scripts/analisar-tutormesa-katex-codigo.mjs --dir
capturas-pre-linha-derivada` (e `--json`); deltas em
`capturas-pre-linha-derivada/deltas-medicoes.txt`.

| Medida (CSS px) | Fiel 1.5.3 | Porte derivado | Δ |
| --- | --- | --- | --- |
| `pre` caixa `[x, y, w, h]` | `[813, 356.6484, 364, 71.5]` | `[813, 356.2031, 364, 71.5]` | `[0, −0.4453, 0, 0]` |
| `pre` altura / padding | 71.5 / 12px | **71.5** / 12px | **0** |
| `pre` `font-family` / `font-size` | `monospace` (Menlo) / 15px | `IBM Plex Mono, …` / 15px | como no r1 |
| `pre` line-height computado (declarado) | 23.25px (`1.55`) | **23.75px derivado** | +0.5px no declarado; usado igual |
| `pre` passo das linhas (topos de `preTexto`) | 23.75 (`370.1484 → 393.8984`) | **23.75** (`370.3282 → 394.0782`) | **0** |
| `pre` linhas / texto | 2 linhas / texto igual | 2 linhas / texto igual | `linhas [2]`, `textoIgual=true` |
| `pre > code` caixa | `[825, 370.1484, 270, 43.25]` | `[825, 370.3282, 270, 43.2498]` | `[0, +0.1798, 0, −0.0002]` |
| token `const` avanço / caixa | 45 / `[825, 370.1484, 45, 19.5]` | 45 / `[825, 370.3282, 45, 19.4998]` | avanço **0**; y +0.1798 |
| KaTeX raízes (7/7 blocos, linhas `[1,1,1,1,1,1,1]`, texto igual) máx \|Δ(x,y,w,h)\| | — | — | `[0.0300, **0.2734**, 0.0156, 0.1737]` |
| blocos DOM máx \|Δ(x,y,w,h)\| | — | — | `[0.0115, **0.4453**, 0, 0.2734]` **≤ 0,45px** |
| `p` display `lim` (`katex#4`) altura | 29.5078 | 29.6094 | +0.1016 |
| `katex#0` inline altura | 21.5 | 21.3263 | −0.1737 |
| `pre`/código no estrutural | — | — | **0** CAIXA/ESTILO de código/pre |
| estrutura escopo (claro e escuro) | 88 falhas | 88 falhas | 71 MathML oculto + 1 `oklab` + 15 ESTILO + 1 ATTR do botão Xournal da base (fora do markdown); janela cheia 112/112 |

O `pre` do porte tem `pre`, `preTexto`, `katex` e `blocos` **iguais aos da
`capturas-tutor-pre-mono/rodada2` depois** (comparado campo a campo nos
JSONs de medição): a derivação dá exatamente o mesmo usado que o número
fixo anterior, agora sem número fixo. O `desk.log` dos dois temas registra
`pre Plex Mono/23.75px derivado` (`capturas-pre-linha-derivada/preMono-desk-log.txt`).
O Δ de y de `−0.4453px` é a cascata conhecida do residual do KaTeX inline
(ver abaixo), não da linha do `pre` (passo e altura idênticos).

Pixel diff da região do markdown visível (DOM x 812..1178, y 84..432; DPR
2; `pixelmatch` threshold 0.1, AA fora; PNGs em `capturas-pre-linha-derivada/`):

| Tema | total | perto de glifo | fora de glifo | força máx fora | **pixel forte (>80) fora de glifo** |
| --- | --- | --- | --- | --- | --- |
| claro | 3073 | 1623 | 1450 | 31 | **0** |
| escuro | 2974 | 1524 | 1450 | 35 | **0** |

Os 1450 px fracos fora de glifo por tema são as linhas de borda do
`.codeblock` (716 px no topo yDevice 716, 724 px na base yDevice 921) e 10
px de canto, contraste 31 (claro) / 35 (escuro), abaixo do limiar de tinta
forte 80 — mesma lacuna de rasterização registrada na rodada 2; **nenhum
pixel forte fora de glifo**. A análise `analise-katex-codigo.txt` confirma
KaTeX 7/7, código inline 2/2 e `pre` 1/1 com `textoIgual=true`,
`maxDeltaCaixa=[0,0,0,1]` e `maxDeltaToken=[0,0,0,1]` no `pre` (arredondado
ao px), nos dois temas.

## Vermelho → verde

Teste da fatia (`tests/casca-tutor-pre-mono.test.mjs`, 7 testes):

- **Vermelho A — base `b110597` com o número fixo `23.75px`**
  (`capturas-pre-linha-derivada/saida-vermelha-numero-fixo-base.txt`):
  **5 pass / 2 fail** — `derivação da linha do pre` falha em
  `AssertionError: função de derivação exportada` (`actual: 'undefined'`,
  `expected: 'function'`) e `shim chama o módulo…` falha em
  `gate fiado em plataformaAtual() no boot (aguardando a derivação)`.
- **Vermelho B — base com o número fixo removido da regra, sem derivação**
  (`saida-vermelha-numero-fixo-removido.txt`): **4 pass / 3 fail** —
  `overrides WebKit` falha com o diff real
  `+ '.message pre,.message .codeblock pre{font-family:var(--font-mono);}…'`
  contra `- '.message pre,.message .codeblock pre{font-family:var(--font-mono);line-height:23.75px}…'`;
  `derivação…` falha idem A e `shim chama o módulo…` falha idem A.
- **Verde — árvore da fatia** (`saida-verde-testes.txt`): **7/7 pass,
  0 fail**.
- Fatia + adjacentes em bash (25 arquivos, incluindo `casca-tutor*`,
  `casca-estrutural`, `casca-altura-linha`, `casca-materias-2px`,
  `casca-mesa-b11`, `casca-platform`, `casca-shim*`, `guardas-ci`,
  `isolamento-*`, `verificar-*`, `tear-tutor`):
  `capturas-pre-linha-derivada/saida-verde-fatia-adjacentes.txt` —
  **191 testes, 190 pass, 1 skipped, 0 fail**.

## npm test, check e fidelidade

- `npm test` rodado em bash (`capturas-pre-linha-derivada/saida-npm-test.txt`):
  **981 testes, 978 pass, 3 skipped, 0 fail, exit 0** (204,0 s; inclui o
  teste da fatia 7/7 e os adjacentes).
- `npm run check` / `node scripts/verificar-sintaxe.mjs`:
  `check: sintaxe ok em 381 arquivos.`
- `node scripts/verificar-fidelidade-renderer.mjs`:
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `casca.html` sha256:
  `0c13bbdee8b20c609e8b57560234f75ab3b7fe1c91cfd70e8938ac51c9abea17`.

## Build, capturas e limpeza

- Build pela trava (`../comum/pesado.sh`, `nice`, um por vez):
  `tauri build --config '{"bundle":{"macOS":{"signingIdentity":"Learning Canvas Code Signing"}}}' --bundles app`;
  `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`,
  `CARGO_PROFILE_DEV_DEBUG=line-tables-only`; `.app` copiado com `ditto`
  para pasta própria logo após o build (nunca `/Applications`).
- Capturas em `capturas-pre-linha-derivada/`:
  `fiel-mesa-{claro,escuro}.{json,png}`,
  `medicao-fiel-{claro,escuro}.json`, `porte-mesa-{claro,escuro}.{json,png}`,
  `medicao-porte-{claro,escuro}.json`, `probe-{fiel,porte}-*`,
  `analise.txt/json`, `analise-katex-codigo.txt/json`,
  `deltas-medicoes.txt`, `preMono-desk-log.txt`, saídas de teste.
## Hash, disco e árvore limpa

- Commit de implementação: `ad2ffbfb6cde9db4b564fe4b0f3cb2fb4058cf79`
  (código, testes, `casca.html` e `capturas-pre-linha-derivada/`); este
  RESULTADO entra no commit de documentação seguinte.
- `df -k /` após a limpeza: **47.891.340 KiB livres** (22% usado).
- Árvore limpa após o commit de documentação (`git status --short` vazio);
  sem push, sem tag, sem trailer `Co-Authored-By`, sem tocar em `ESTADO.md`
  nem `PARIDADE.md`.

## Lacunas (honestas; não decido aceite)

- Não rodei Windows (WebView2) nem Linux (WebKitGTK) reais: o gate `win32`
  é provado pelo teste comportamental com plataforma `win32`/`darwin`/`linux`
  e pelo `plataformaUsaCorrecoesWebKit`; a derivação mede `Menlo` (strut do
  Chromium no macOS) e `IBM Plex Mono` e foi provada no WKWebView real no
  macOS. Em Linux, sem Menlo do sistema, a métrica medida seria a do
  fallback — fica registrado, não medido.
- A regra é derivada no boot com o `font-size` computado corrente (15px no
  par travado): mudar o degrau de leitura (`data-reading-size`/
  `data-code-size`) em sessão não recalcula o `<style>` (o valor está
  calculado para o `font-size` lido; a função pura é testada com 16px/14px).
  Antes o número fixo também não acompanhava; fica como melhoria fora desta
  fatia.
- O par fresco acusa 15 ESTILO + 1 ATTR do botão de anexar Xournal++
  (fora do markdown, entre os 88 do escopo) porque a base `b110597` já traz
  estado diferente desse botão entre fiel e porte; não é desta fatia e não
  foi mascarado. O residual estrutural de 71 MathML oculto e 1 `oklab` segue
  como decisão de motor/serialização já registrada.
- 1450 px fracos (contraste 31/35) nas bordas do `.codeblock` continuam
  fora de glifo; **0 pixel forte (>80)** fora de glifo nos dois temas.
- Processos próprios (apps de captura/build) encerrados; `.tmp-*`, bases
  próprias, espelho da fiel e `.app` de prova em
  `~/Library/Caches/summa-nativo/pre-linha-derivada-prova/` removidos após
  as capturas; as provas ficam em `capturas-pre-linha-derivada/`.
