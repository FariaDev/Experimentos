# RESULTADO — `line-height: normal` por motor (fiel Chromium × porte WebKit)

Data: 17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/fix-isolamento`,
branch `t3/sobre-par`, base `797fd7bb`. Fatia só de investigação: nenhum
código de produto, `casca-real/`, `ESTADO.md`, `PARIDADE.md` ou semente
foi tocado; `~/Developer/summa` não foi lido nem escrito; a fiel só foi
lançada pela cópia de consulta `~/Library/Caches/summa-nativo/ref153`
via `scripts/isolamento-captura.mjs` (base temporária, sem dados reais,
rede só em loopback); sem build (nada em `target-tauri` foi apagado);
sem subagentes, sem `git stash`, sem push.

## Progresso (linhas datadas)

- 2026-12-17 13:12 — Ambiente: `NSScreen.screens.count = 1`; `uptime`
  load 1.64; livre em `/` 48.059.176 KiB (48 GB). Fiel ref153 e cópia
  do porte (`casca-real/src/fonts`) com os 7 woff2 de hash SHA-256
  idênticos (seção 1.3).
- 2026-12-17 13:20 — Sonda de fonte criada (grade 3 pilhas × 27
  tamanhos × pesos = 270 células), rodada no WKWebView de sistema
  (`porte-webkit.json`, macOS 27.2.1 / WebKit 22625.2.8.11.9) e na fiel
  Electron 45.6.1 / Chrome 156 via CDP (`fiel.json`).
- 2026-12-17 13:30 — Contagem nos 150 pares de despejos estruturais
  versionados (`analise-telas.json`/`.txt`): 2192 caixas de linha
  `normal` puras, 1752 com dh −1, 440 com dh 0, nenhum outro dh.
- 2026-12-17 13:35 — Prova empírica de `ascent-override`/`descent-override`
  no WKWebView: **WebKit ignora os descritores** (controle 200%/100%
  sem efeito; CSSOM remove os campos da regra). Opção descartada com
  medição.
- 2026-12-17 13:40 — Teste comportamental novo 9/9 verde; `npm run
  check` ok em 438 arquivos; guarda-sementes ok.

## Achado principal (correção de rumo)

A frase da rodada 2 do Sobre em `RESULTADO-SOBRE-PAR.md` (“o WebKit
mede 16 px de caixa de linha e o Chromium 15 px”) está **invertida**.
Medido na sonda: para 12 px IBM Plex Sans (e Mono), o **Chromium**
resolve `normal` = **16 px** e o **WebKit** = **15 px** — coerente com
as próprias linhas `CAIXA` do r2 (`p` 16 px fiel × 15 px porte) e com a
tabela da fatia altura-linha (12 px: fiel 16, porte 15). O mesmo vale
para a escala: `--fs-xs`/`--fs-2xs` 11 px dá **14,5 px no Chromium** e
**14 px no WebKit** (o despejo arredonda 14,5→15). Nada quebra com a
correção: todas as âncoras versionadas batem com a sonda (seção 1.3).

## 1. Medição por fonte × tamanho

### 1.1 Famílias e tamanhos usados no CSS da fiel (arquivo:linha)

Faces (`@font-face`, `src/fonts.css:9-15`): IBM Plex Sans 400/500/600
(`:9`, `:10`, `:11`), IBM Plex Mono 400/500 (`:12`, `:13`), STIX Two
Text 400–700 normal/italic (`:14`, `:15`). Pilhas:

- `--font-sans`: `"IBM Plex Sans",system-ui,-apple-system,sans-serif`
  (`src/fonts.css:17`), aplicada em `style.css:178` (body),
  `src/readers.css:360`, `src/readers.css:376`.
- `--font-mono`: `"IBM Plex Mono",ui-monospace,SFMono-Regular,Menlo,"Cascadia Mono",Consolas,"Liberation Mono",monospace`
  (`src/fonts.css:23`), em 15 regras: `src/calculator.css:36,46,52,86,96`,
  `src/help-about.css:43,67,87,129,234`, `src/readers.css:224,235,240`,
  `src/release-notes.css:40`, `src/support-sidechat.css:33`.
- `--serif`: `"STIX Two Text","Iowan Old Style",Charter,Georgia,"Times New Roman",serif`
  (`src/fonts.css:18`), em `src/conversations-dividers.css:197`,
  `src/help-about.css:103`, `src/review-notebook.css:39,121`.
- KaTeX: `node_modules/katex/dist/katex.min.css` ligado em
  `index.html:11` — fora da grade (o `.katex` fixa `line-height:1.2`;
  medido 21,78 px a 18,15 px em `capturas-pre-linha-derivada`); não é
  `normal` e não entra na contagem.

Tamanhos: a escala de tokens em `style.css:136`
(`--fs-2xs:11px;--fs-xs:11px;--fs-sm:12px;--fs-md:13px;--fs-lg:14px;--fs-xl:15px;--fs-2xl:18px;--fs-3xl:22px;--fs-display:30px`),
o degrau da primeira abertura em `style.css:185` (`#setup`: 12/13/14/
15/16/18/22/30) e `--reading-size` em `style.css:156,190-191`
(14/15/16). Tamanhos fixos: 6/7/8 px em `src/model-picker.css:47,49,50,65`
e `src/header.css:171` (têm `line-height` explícito), 20 px em
`src/help-about.css:103` (`calc(var(--fs-2xl) + var(--space-0))`, STIX
com `line-height:1.3`), `clamp(13px,3.1cqw,16px)` em `src/readers.css:360`,
`calc(var(--text-scale-factor) * var(--font-height))` em
`src/readers.css:333`. Estilos inline em `.mjs` (ex.: Estatísticas) usam
os mesmos tokens `--fs-*`. Onde não há `line-height` declarado, o valor
computado é `normal` e é o objeto desta medição.

### 1.2 Método

- **Página de sonda mínima** (`scripts/sonda-line-height-normal.mjs`):
  um `<div>` vazio e as 7 `@font-face` copiadas de `src/fonts.css`
  apontando para os woff2; a sonda cria, por célula (família × peso ×
  itálico × tamanho), um bloco de uma linha `line-height:normal` sem
  padding/borda/margem com texto `Summa ág Hxg çÇ 012`, força o
  carregamento das faces (`document.fonts.load` antes da 1ª medição),
  lê `getBoundingClientRect().height` (caixa de linha exata, fracionária),
  `getComputedStyle().lineHeight` e `measureText('Hxg')` →
  `fontBoundingBoxAscent/Descent`.
- **Fiel (Chromium)**: `scripts/capturar-153-sonda-lineheight.mjs`
  lança o Electron da ref153 isolado (`criarBaseIsolada` +
  `lancarAppIsolado` + `ambienteIsolado`, HOME/TMPDIR temporários, rede
  externa ausente), serve a página num HTTP de loopback 127.0.0.1
  (file:// bloqueia `@font-face` por CORS no Chromium), conecta por CDP
  e avalia a função de sonda. UA: Chrome/156.0.8078.129, Electron/45.6.1.
  Saída: `capturas-line-height-normal/fiel.json`.
- **Porte (WebKit)**: o mecanismo de sonda existente do porte (modo de
  prova `SUMMA_NATIVO_LADO_PROVA` + kept JSON no shim) só mede elementos
  do próprio app e exigiria editar `casca-real/` para uma página
  arbitrária — proibido nesta fatia. A grade foi medida no **WKWebView
  de sistema do macOS** (mesmo framework que o porte liga em runtime:
  WebKit 22625.2.8.11.9, macOS 27.2.1), por
  `scripts/medir-webkit-sonda-lineheight.mjs` +
  `scripts/sonda-webkit-lineheight.swift`: mesma página de sonda, mesma
  função (fonte única), mesmos woff2 do porte (`casca-real/src/fonts`).
  Saída: `capturas-line-height-normal/porte-webkit.json`. **Âncora ao
  porte real**: as alturas previstas reproduzem exatamente os despejos
  versionados do porte (seção 1.3) — 2192 caixas em 150 telas, 0
  divergência.
- **Hash das fontes** (SHA-256, idênticos fiel × porte, registrados nos
  dois JSON): `IBMPlexSans-Regular` `ba711a30…`, `IBMPlexSans-Medium`
  `5660f8a6…`, `IBMPlexSans-SemiBold` `f7804803…`, `IBMPlexMono-Regular`
  `ba204497…`, `IBMPlexMono-Medium` `33faf307…`, `STIXTwoText`
  `012f53ad…`, `STIXTwoText-Italic` `1fe19705…`.
- Repetição: uma leitura por motor; as células são determinísticas por
  construção (layout síncrono, sem relógio/rede). DPR 2 nos dois.

### 1.3 Resultado (px; peso não muda métrica; Mono = Sans; itálico STIX = normal)

Medido: os três pesos de Sans/Mono dão células idênticas (0 diferença
em 270/270), `IBM Plex Mono` = `IBM Plex Sans` em todas as células
(0 diferença), STIX itálico = normal (0 diferença). Modelo verificado:
**Chromium arredonda asc e desc cada um para o meio px mais próximo e
soma** (asc 1,025·s, desc 0,275·s); **WebKit arredonda cada um para o
inteiro mais próximo e soma** (ex.: 12 px → Chromium 12,5+3,5=16;
WebKit 12+3=15; 13 px → 13,5+3,5=17 × 13+4=17, iguais; 18 px →
18,5+5=23,5 × 18+5=23). Canvas `fontBoundingBoxAscent/Descent`: no
fiel fracionário em `measureText` mas já arredondado no relatório de
11 px (11/3; 12 px 12/3; 15 px 15/4; 18 px 18/5; 22 px 23/6); no WebKit
inteiro (12 px 12/3; 22 px 23/6; STIX 12 px 9/3 — o canvas do STIX não
é a métrica de linha, a caixa 15 vem do motor). A caixa de linha
medida é a fonte da verdade.

| px | Plex fiel | Plex porte | Δ | STIX fiel | STIX porte | Δ |
|---:|---:|---:|---:|---:|---:|---:|
| 6 | 7.5 | 8 | +0.5 | 7.5 | 8 | +0.5 |
| 7 | 9 | 9 | 0 | 9 | 9 | 0 |
| 8 | 10 | 10 | 0 | 10 | 10 | 0 |
| 9 | 11.5 | 11 | -0.5 | 11.5 | 11 | -0.5 |
| 10 | 12.5 | 13 | +0.5 | 12.5 | 13 | +0.5 |
| 11 | 14.5 | 14 | -0.5 | 14 | 14 | 0 |
| 11.5 | 15 | 15 | 0 | 14.5 | 15 | +0.5 |
| 12 | 16 | 15 | -1 | 15 | 15 | 0 |
| 12.5 | 16.5 | 16 | -0.5 | 15.5 | 16 | +0.5 |
| 13 | 17 | 17 | 0 | 16.5 | 16 | -0.5 |
| 13.5 | 17.5 | 18 | +0.5 | 17 | 16 | -1 |
| 14 | 18.5 | 18 | -0.5 | 17.5 | 18 | +0.5 |
| 14.5 | 19 | 19 | 0 | 18 | 18 | 0 |
| 15 | 19.5 | 19 | -0.5 | 19 | 19 | 0 |
| 15.5 | 20.5 | 20 | -0.5 | 19.5 | 20 | +0.5 |
| 16 | 21 | 20 | -1 | 20 | 20 | 0 |
| 17 | 22 | 22 | 0 | 21.5 | 21 | -0.5 |
| 18 | 23.5 | 23 | -0.5 | 22.5 | 23 | +0.5 |
| 19 | 24.5 | 24 | -0.5 | 24 | 24 | 0 |
| 20 | 26 | 25 | -1 | 25 | 25 | 0 |
| 21 | 27.5 | 28 | +0.5 | 26.5 | 26 | -0.5 |
| 22 | 28.5 | 29 | +0.5 | 27.5 | 28 | +0.5 |
| 24 | 31 | 32 | +1 | 30 | 30 | 0 |
| 26 | 33.5 | 34 | +0.5 | 32.5 | 33 | +0.5 |
| 28 | 36 | 37 | +1 | 35 | 35 | 0 |
| 30 | 38.5 | 39 | +0.5 | 37.5 | 38 | +0.5 |
| 32 | 42 | 42 | 0 | 40 | 40 | 0 |

Na escala que o app usa sem `line-height` (11/12/13/14/15/18/22 px
Plex; 14/15/16 de leitura): 11→14,5×14 (−0,5), 12→16×15 (**−1**),
13→17×17 (0), 14→18,5×18 (−0,5), 15→19,5×19 (−0,5), 16→21×20 (−1),
18→23,5×23 (−0,5), 22→28,5×29 (+0,5). O despejo arredonda a caixa
(`Math.round`): 14,5→15, 18,5→19, 19,5→20, 23,5→24, 28,5→29 — por
isso 12 px é o caso que vira −1 no despejo (16×15), e 11/14/15/18
também viram −1 depois do arredondamento (15×14, 19×18, 20×19,
24×23), enquanto 13 px fica igual (17×17). Bate célula a célula com a
tabela inferida em `RESULTADO-ALTURA-LINHA.md` e com o r2 do Sobre.

## 2. Contagem por tela (despejos versionados `capturas-*`)

Método (`scripts/analisar-line-height-normal.mjs`): para cada par
`*fiel*.json` × `*porte*.json` de uma pasta `capturas-*`, expande os
dois despejos (`expandirDespejo`), pareia por caminho DOM e classifica
um elemento como **caixa de linha `normal` pura** quando tem texto
próprio, família da grade (Plex Sans/Mono ou STIX), tamanho medido, e a
altura arredondada dos dois lados é `n × altura normal prevista` do
respectivo motor com o mesmo `n` (1 a 12 linhas). Elementos com
`line-height` explícito não casam a previsão e ficam fora; contêineres
sem texto próprio (ex.: `p.update-text`, cuja altura deriva dos filhos)
também não entram, para não contar em dobro a mesma caixa — a cascata
deles aparece nas falhas `CAIXA` do comparador estrutural.

Totais: **150 telas** (45 pares ignorados por não serem despejo
estrutural — medições, metadados, projeções), **108.084 linhas
pareadas**, **2.192 caixas `normal` puras**: **1.752 com dh ≠ 0 (todas
dh = −1)** e **440 com dh = 0** (13 px nos dois motores). Nenhum outro
dh entre as caixas normais. Distribuição por fonte/tamanho (soma das
150 telas):

| fonte / peso / px | caixas normal | com dh≠0 |
|---|---:|---:|
| mono / 400 / 15 | 180 | 180 |
| mono / 600 / 15 | 20 | 20 |
| sans / 400 / 11 | 94 | 94 |
| sans / 400 / 12 | 529 | 529 |
| sans / 400 / 13 | 290 | 0 |
| sans / 400 / 14 | 466 | 466 |
| sans / 500 / 11 | 14 | 14 |
| sans / 500 / 14 | 4 | 4 |
| sans / 600 / 11 | 134 | 134 |
| sans / 600 / 12 | 128 | 128 |
| sans / 600 / 13 | 138 | 0 |
| sans / 600 / 14 | 149 | 149 |
| sans / 600 / 15 | 6 | 6 |
| sans / 600 / 18 | 4 | 4 |
| sans / 700 / 12 | 4 | 4 |
| sans / 700 / 13 | 12 | 0 |
| sans / 700 / 15 | 20 | 20 |

Sobre r2 (`capturas-par-sobre/r2-{claro,escuro}`): **18 caixas normais
por tema, 18 com dh −1** — 9 dentro do diálogo e 9 no fundo (cabeçalho/
lateral, fora do recorte): diálogo = `p.about-lead` (“Versão 1.5.3 ·
licença GPL-3.0”), `h3` da seção (“O que a Summa usa”), 6 spans das
linhas de componentes (OpenCode, 2.2.4, em dia, Xournal++, 1.3.4,
“não dá para conferir daqui”) e `span` do `.about-by` (“Feita por
Lucas Faria”), todos Plex Sans 12 px (400/600): 16 px fiel × 15 px
porte. O `p.update-text` (16×15) tem texto só nos filhos e entra na
cascata `CAIXA` do r2, não nesta contagem estrita. As 18 `CAIXA`/tema
do r2 incluem ainda os contêineres que herdam essas alturas (form,
`.about-head`, `.component-main`, `.component-row`, rodapé etc.).

### Tabela completa por tela (150 pares com despejo estrutural)

| pasta | par | pareadas | caixas normal | normal com dh≠0 | normal sem dh | qualquer dh≠0 |
|---|---|---:|---:|---:|---:|---:|
| capturas-aba-livros | lado-claro.json | 73 | 6 | 6 | 0 | 12 |
| capturas-aba-livros | lado-escuro.json | 73 | 6 | 6 | 0 | 12 |
| capturas-altura-linha | configuracoes-claro-lado.json | 165 | 8 | 8 | 0 | 10 |
| capturas-altura-linha | configuracoes-escuro-lado.json | 165 | 8 | 8 | 0 | 10 |
| capturas-altura-linha | curso-claro-lado.json | 182 | 31 | 17 | 14 | 19 |
| capturas-altura-linha | curso-escuro-lado.json | 182 | 31 | 17 | 14 | 19 |
| capturas-altura-linha | estatisticas-claro-lado.json | 268 | 36 | 23 | 13 | 35 |
| capturas-altura-linha | estatisticas-escuro-lado.json | 268 | 36 | 23 | 13 | 35 |
| capturas-altura-linha | leitor-claro-lado.json | 73 | 6 | 6 | 0 | 12 |
| capturas-altura-linha | leitor-escuro-lado.json | 73 | 6 | 6 | 0 | 12 |
| capturas-altura-linha | mesa-claro-lado.json | 184 | 31 | 18 | 13 | 23 |
| capturas-altura-linha | mesa-escuro-lado.json | 184 | 31 | 18 | 13 | 23 |
| capturas-caderno-anotacoes | lado-claro-caderno.json | 190 | 31 | 18 | 13 | 23 |
| capturas-caderno-anotacoes | lado-claro-composer.json | 155 | 10 | 10 | 0 | 12 |
| capturas-caderno-anotacoes | lado-claro-reaberto.json | 155 | 10 | 10 | 0 | 12 |
| capturas-caderno-anotacoes | lado-escuro-caderno.json | 190 | 31 | 18 | 13 | 23 |
| capturas-caderno-anotacoes | lado-escuro-composer.json | 155 | 10 | 10 | 0 | 12 |
| capturas-caderno-anotacoes | lado-escuro-reaberto.json | 155 | 10 | 10 | 0 | 12 |
| capturas-comparador-caixa | lado-backup-claro-estrutura.json | 1264 | 10 | 9 | 1 | 12 |
| capturas-comparador-caixa | lado-backup-escuro-estrutura.json | 1264 | 10 | 9 | 1 | 12 |
| capturas-config-g4-layout | lado-config-abas-claro.json | 1290 | 8 | 8 | 0 | 1015 |
| capturas-config-g4-layout | lado-config-abas-escuro.json | 1290 | 8 | 8 | 0 | 1015 |
| capturas-config-g4-layout | lado-config-aparencia-claro.json | 1355 | 9 | 9 | 0 | 1016 |
| capturas-config-g4-layout | lado-config-aparencia-escuro.json | 1355 | 9 | 9 | 0 | 1016 |
| capturas-config-g4-layout | lado-config-leitores-claro.json | 1296 | 10 | 8 | 2 | 1016 |
| capturas-config-g4-layout | lado-config-leitores-escuro.json | 1296 | 10 | 8 | 2 | 1016 |
| capturas-config-g4-layout | lado-config-pastas-claro.json | 1326 | 10 | 8 | 2 | 1015 |
| capturas-config-g4-layout | lado-config-pastas-escuro.json | 1326 | 10 | 8 | 2 | 1015 |
| capturas-config-g4-layout | lado-config-recursos-claro.json | 1318 | 8 | 8 | 0 | 1015 |
| capturas-config-g4-layout | lado-config-recursos-escuro.json | 1318 | 8 | 8 | 0 | 1015 |
| capturas-config-scroll-dx | lado-config-abas-claro.json | 1290 | 8 | 8 | 0 | 10 |
| capturas-config-scroll-dx | lado-config-abas-escuro.json | 1290 | 8 | 8 | 0 | 11 |
| capturas-config-scroll-dx | lado-config-aparencia-claro.json | 1355 | 9 | 9 | 0 | 12 |
| capturas-config-scroll-dx | lado-config-aparencia-escuro.json | 1355 | 9 | 9 | 0 | 11 |
| capturas-config-scroll-dx | lado-config-leitores-claro.json | 1296 | 10 | 8 | 2 | 11 |
| capturas-config-scroll-dx | lado-config-leitores-escuro.json | 1296 | 10 | 8 | 2 | 11 |
| capturas-config-scroll-dx | lado-config-pastas-claro.json | 1326 | 10 | 8 | 2 | 10 |
| capturas-config-scroll-dx | lado-config-pastas-escuro.json | 1326 | 10 | 8 | 2 | 10 |
| capturas-config-scroll-dx | lado-config-recursos-claro.json | 1318 | 8 | 8 | 0 | 10 |
| capturas-config-scroll-dx | lado-config-recursos-escuro.json | 1317 | 7 | 7 | 0 | 11 |
| capturas-opencode-paridade-estrutural | lado-claro-chip.json | 151 | 9 | 9 | 0 | 11 |
| capturas-opencode-paridade-estrutural | lado-claro-provedores.json | 250 | 11 | 9 | 2 | 11 |
| capturas-opencode-paridade-estrutural | lado-escuro-chip.json | 151 | 9 | 9 | 0 | 11 |
| capturas-opencode-paridade-estrutural | lado-escuro-provedores.json | 250 | 11 | 9 | 2 | 11 |
| capturas-opencode-popover-rolagem | lado-claro-rolagem-fim.json | 1160 | 11 | 11 | 0 | 106 |
| capturas-opencode-popover-rolagem | lado-claro-rolagem-topo.json | 1160 | 11 | 11 | 0 | 152 |
| capturas-opencode-popover-rolagem | lado-claro-rolagem-y1200.json | 1160 | 11 | 11 | 0 | 149 |
| capturas-opencode-popover-rolagem | lado-claro-rolagem-y2400.json | 1160 | 11 | 11 | 0 | 126 |
| capturas-opencode-popover-rolagem | lado-claro-rolagem-y3600.json | 1160 | 11 | 11 | 0 | 113 |
| capturas-opencode-popover-rolagem | lado-escuro-rolagem-fim.json | 1160 | 11 | 11 | 0 | 106 |
| capturas-opencode-popover-rolagem | lado-escuro-rolagem-topo.json | 1160 | 11 | 11 | 0 | 152 |
| capturas-opencode-popover-rolagem | lado-escuro-rolagem-y1200.json | 1160 | 11 | 11 | 0 | 149 |
| capturas-opencode-popover-rolagem | lado-escuro-rolagem-y2400.json | 1160 | 11 | 11 | 0 | 126 |
| capturas-opencode-popover-rolagem | lado-escuro-rolagem-y3600.json | 1160 | 11 | 11 | 0 | 113 |
| capturas-opencode-popover-rolagem | r2/lado-claro-rolagem-fim.json | 1137 | 11 | 11 | 0 | 104 |
| capturas-opencode-popover-rolagem | r2/lado-claro-rolagem-topo.json | 1137 | 11 | 11 | 0 | 110 |
| capturas-opencode-popover-rolagem | r2/lado-claro-rolagem-y1200.json | 1137 | 11 | 11 | 0 | 110 |
| capturas-opencode-popover-rolagem | r2/lado-claro-rolagem-y2400.json | 1137 | 11 | 11 | 0 | 110 |
| capturas-opencode-popover-rolagem | r2/lado-claro-rolagem-y3600.json | 1137 | 11 | 11 | 0 | 104 |
| capturas-opencode-popover-rolagem | r2/lado-escuro-rolagem-fim.json | 1137 | 11 | 11 | 0 | 104 |
| capturas-opencode-popover-rolagem | r2/lado-escuro-rolagem-topo.json | 1137 | 11 | 11 | 0 | 110 |
| capturas-opencode-popover-rolagem | r2/lado-escuro-rolagem-y1200.json | 1137 | 11 | 11 | 0 | 110 |
| capturas-opencode-popover-rolagem | r2/lado-escuro-rolagem-y2400.json | 1137 | 11 | 11 | 0 | 110 |
| capturas-opencode-popover-rolagem | r2/lado-escuro-rolagem-y3600.json | 1137 | 11 | 11 | 0 | 104 |
| capturas-opencode-popover-rolagem | r3/lado-claro-rolagem-fim.json | 1197 | 11 | 11 | 0 | 110 |
| capturas-opencode-popover-rolagem | r3/lado-claro-rolagem-topo.json | 1197 | 11 | 11 | 0 | 110 |
| capturas-opencode-popover-rolagem | r3/lado-claro-rolagem-y1200.json | 1197 | 11 | 11 | 0 | 110 |
| capturas-opencode-popover-rolagem | r3/lado-claro-rolagem-y2400.json | 1197 | 11 | 11 | 0 | 110 |
| capturas-opencode-popover-rolagem | r3/lado-claro-rolagem-y3600.json | 1197 | 11 | 11 | 0 | 110 |
| capturas-opencode-popover-rolagem | r3/lado-escuro-rolagem-fim.json | 1197 | 11 | 11 | 0 | 110 |
| capturas-opencode-popover-rolagem | r3/lado-escuro-rolagem-topo.json | 1197 | 11 | 11 | 0 | 110 |
| capturas-opencode-popover-rolagem | r3/lado-escuro-rolagem-y1200.json | 1197 | 11 | 11 | 0 | 110 |
| capturas-opencode-popover-rolagem | r3/lado-escuro-rolagem-y2400.json | 1197 | 11 | 11 | 0 | 110 |
| capturas-opencode-popover-rolagem | r3/lado-escuro-rolagem-y3600.json | 1197 | 11 | 11 | 0 | 110 |
| capturas-opencode-popover-rolagem | r3/texto-lado-claro-fim.json | 0 | 0 | 0 | 0 | 0 |
| capturas-opencode-popover-rolagem | r3/texto-lado-claro-topo.json | 0 | 0 | 0 | 0 | 0 |
| capturas-opencode-popover-rolagem | r3/texto-lado-claro-y1200.json | 0 | 0 | 0 | 0 | 0 |
| capturas-opencode-popover-rolagem | r3/texto-lado-claro-y2400.json | 0 | 0 | 0 | 0 | 0 |
| capturas-opencode-popover-rolagem | r3/texto-lado-claro-y3600.json | 0 | 0 | 0 | 0 | 0 |
| capturas-opencode-popover-rolagem | r3/texto-lado-escuro-fim.json | 0 | 0 | 0 | 0 | 0 |
| capturas-opencode-popover-rolagem | r3/texto-lado-escuro-topo.json | 0 | 0 | 0 | 0 | 0 |
| capturas-opencode-popover-rolagem | r3/texto-lado-escuro-y1200.json | 0 | 0 | 0 | 0 | 0 |
| capturas-opencode-popover-rolagem | r3/texto-lado-escuro-y2400.json | 0 | 0 | 0 | 0 | 0 |
| capturas-opencode-popover-rolagem | r3/texto-lado-escuro-y3600.json | 0 | 0 | 0 | 0 | 0 |
| capturas-paleta-caixa | lado-paleta-claro-estrutura.json | 1476 | 47 | 8 | 39 | 12 |
| capturas-paleta-caixa | lado-paleta-escuro-estrutura.json | 1476 | 47 | 8 | 39 | 11 |
| capturas-par-sobre | claro-lado.json | 189 | 18 | 18 | 0 | 36 |
| capturas-par-sobre | escuro-lado.json | 189 | 18 | 18 | 0 | 36 |
| capturas-par-sobre | r2-claro-lado.json | 193 | 18 | 18 | 0 | 36 |
| capturas-par-sobre | r2-escuro-lado.json | 193 | 18 | 18 | 0 | 36 |
| capturas-phone-par-estrutural | lado-claro-pagina.json | 31 | 0 | 0 | 0 | 0 |
| capturas-phone-par-estrutural | lado-claro-popover.json | 155 | 8 | 8 | 0 | 15 |
| capturas-phone-par-estrutural | lado-escuro-pagina.json | 31 | 0 | 0 | 0 | 0 |
| capturas-phone-par-estrutural | lado-escuro-popover.json | 155 | 8 | 8 | 0 | 15 |
| capturas-plano-checkbox | antes-lado-claro.json | 266 | 33 | 19 | 14 | 27 |
| capturas-plano-checkbox | antes-lado-escuro.json | 266 | 33 | 19 | 14 | 27 |
| capturas-plano-checkbox | depois-lado-claro.json | 266 | 33 | 19 | 14 | 27 |
| capturas-plano-checkbox | depois-lado-escuro.json | 266 | 33 | 19 | 14 | 27 |
| capturas-plano-inteiro | lado-antes-claro.json | 268 | 36 | 23 | 13 | 35 |
| capturas-plano-inteiro | lado-antes-escuro.json | 268 | 36 | 23 | 13 | 35 |
| capturas-plano-inteiro | lado-depois-claro.json | 268 | 33 | 20 | 13 | 31 |
| capturas-plano-inteiro | lado-depois-escuro.json | 268 | 33 | 20 | 13 | 31 |
| capturas-pre-linha-derivada | lado-mesa-claro.json | 318 | 18 | 18 | 0 | 82 |
| capturas-pre-linha-derivada | lado-mesa-escuro.json | 318 | 18 | 18 | 0 | 82 |
| capturas-prova-estatisticas-relogio | estatisticas-claro-lado.json | 261 | 31 | 17 | 14 | 23 |
| capturas-prova-estatisticas-relogio | estatisticas-escuro-lado.json | 261 | 31 | 17 | 14 | 23 |
| capturas-recaptura-config-final | lado-config-abas-claro.json | 1290 | 8 | 8 | 0 | 11 |
| capturas-recaptura-config-final | lado-config-abas-escuro.json | 1290 | 8 | 8 | 0 | 11 |
| capturas-recaptura-config-final | lado-config-aparencia-claro.json | 1355 | 9 | 9 | 0 | 12 |
| capturas-recaptura-config-final | lado-config-aparencia-escuro.json | 1355 | 9 | 9 | 0 | 12 |
| capturas-recaptura-config-final | lado-config-leitores-claro.json | 1296 | 10 | 8 | 2 | 11 |
| capturas-recaptura-config-final | lado-config-leitores-escuro.json | 1296 | 10 | 8 | 2 | 12 |
| capturas-recaptura-config-final | lado-config-pastas-claro.json | 1326 | 10 | 8 | 2 | 10 |
| capturas-recaptura-config-final | lado-config-pastas-escuro.json | 1326 | 10 | 8 | 2 | 11 |
| capturas-recaptura-config-final | lado-config-recursos-claro.json | 1318 | 8 | 8 | 0 | 10 |
| capturas-recaptura-config-final | lado-config-recursos-escuro.json | 1318 | 8 | 8 | 0 | 11 |
| capturas-recaptura-isolada | lado-backup-claro-estrutura.json | 1264 | 12 | 11 | 1 | 1026 |
| capturas-recaptura-isolada | lado-backup-escuro-estrutura.json | 1264 | 12 | 11 | 1 | 1026 |
| capturas-recaptura-isolada | lado-config-pastas-claro-estrutura.json | 1326 | 28 | 26 | 2 | 1050 |
| capturas-recaptura-isolada | lado-config-pastas-escuro-estrutura.json | 1326 | 28 | 26 | 2 | 1050 |
| capturas-recaptura-isolada | lado-paleta-claro-estrutura.json | 1476 | 52 | 13 | 39 | 1030 |
| capturas-recaptura-isolada | lado-paleta-escuro-estrutura.json | 1476 | 52 | 13 | 39 | 1030 |
| capturas-tutor-bolhas | antes/lado-claro.json | 187 | 10 | 10 | 0 | 12 |
| capturas-tutor-bolhas | antes/lado-escuro.json | 187 | 10 | 10 | 0 | 12 |
| capturas-tutor-mesa-correcao | antes/lado-mesa-claro.json | 316 | 18 | 18 | 0 | 84 |
| capturas-tutor-mesa-correcao | antes/lado-mesa-escuro.json | 316 | 18 | 18 | 0 | 84 |
| capturas-tutor-mesa-correcao | depois/lado-mesa-claro.json | 318 | 18 | 18 | 0 | 84 |
| capturas-tutor-mesa-correcao | depois/lado-mesa-escuro.json | 318 | 18 | 18 | 0 | 84 |
| capturas-tutor-pre-mono | antes/lado-mesa-claro.json | 318 | 18 | 18 | 0 | 84 |
| capturas-tutor-pre-mono | antes/lado-mesa-escuro.json | 318 | 18 | 18 | 0 | 84 |
| capturas-tutor-pre-mono | depois/lado-mesa-claro.json | 318 | 18 | 18 | 0 | 82 |
| capturas-tutor-pre-mono | depois/lado-mesa-escuro.json | 318 | 18 | 18 | 0 | 82 |
| capturas-tutor-pre-mono | rodada2/lado-mesa-claro.json | 318 | 18 | 18 | 0 | 82 |
| capturas-tutor-pre-mono | rodada2/lado-mesa-escuro.json | 318 | 18 | 18 | 0 | 82 |
| capturas-tutor-real-tela-inteira | antes/lado-desligado-claro.json | 147 | 7 | 7 | 0 | 9 |
| capturas-tutor-real-tela-inteira | antes/lado-desligado-escuro.json | 147 | 7 | 7 | 0 | 9 |
| capturas-tutor-real-tela-inteira | antes/lado-lado-claro.json | 346 | 21 | 21 | 0 | 102 |
| capturas-tutor-real-tela-inteira | antes/lado-lado-escuro.json | 346 | 21 | 21 | 0 | 87 |
| capturas-tutor-real-tela-inteira | antes/lado-mesa-claro.json | 316 | 18 | 18 | 0 | 84 |
| capturas-tutor-real-tela-inteira | antes/lado-mesa-escuro.json | 316 | 18 | 18 | 0 | 84 |
| capturas-tutor-real-tela-inteira | depois/lado-desligado-claro.json | 147 | 7 | 7 | 0 | 9 |
| capturas-tutor-real-tela-inteira | depois/lado-desligado-escuro.json | 147 | 7 | 7 | 0 | 9 |
| capturas-tutor-real-tela-inteira | depois/lado-lado-claro.json | 288 | 18 | 18 | 0 | 83 |
| capturas-tutor-real-tela-inteira | depois/lado-lado-escuro.json | 346 | 21 | 21 | 0 | 87 |
| capturas-tutor-real-tela-inteira | depois/lado-mesa-claro.json | 313 | 18 | 18 | 0 | 85 |
| capturas-tutor-real-tela-inteira | depois/lado-mesa-escuro.json | 313 | 18 | 18 | 0 | 84 |
| capturas-webkit-controls | antes-lado-backup-claro-estrutura.json | 1264 | 12 | 11 | 1 | 22 |
| capturas-webkit-controls | antes-lado-backup-escuro-estrutura.json | 1263 | 12 | 11 | 1 | 21 |
| capturas-webkit-controls | depois-lado-config-pastas-claro-estrutura.json | 1326 | 28 | 26 | 2 | 46 |
| capturas-webkit-controls | depois-lado-config-pastas-escuro-estrutura.json | 1326 | 28 | 26 | 2 | 45 |

## 3. Opções de correção (só no porte, sem tocar `casca-real/src`)

### A. Regras de `line-height` no shim, por seletor (padrão da fatia altura-linha) — recomendada

Efeito esperado: para cada seletor afetado, fixar o px que o Chromium
resolve (12 px Plex → `line-height:16px`; 11 px → `14.5px`; 14 px →
`18.5px`; 15 px → `19.5px`; 18 px → `23.5px`; 13 px não precisa — 17
nos dois). No Sobre, as regras mínimas (12 px → 16 px) são
`.about-lead`, `.about-update .update-text`, `.about-section-head h3`,
`.component-head`, `.about-by` (mais `.component-ahead`,
`.component-wait`, `.run-command`, `.about-repo` → 14,5 px se
quiserem o fs-xs; e os 9 elementos do fundo já têm donos próprios em
outras fatias). Recupera a caixa 16 px dos 10 textos/linhas do diálogo
(9 folhas classificadas + `p.update-text`), o `.about-head` volta de 98
para 99 px e o diálogo de 358 para 362 px
(centro vertical alinhado). É exatamente o que `aplicarEstilo*LineHeight`
já faz em Matérias/Próximos/Leitor/Estatísticas (0 `CAIXA` depois).

Risco: baixo e local — só mexe nos seletores listados, sem efeito em
outros textos; valores saem da tabela medida (não são chute). Custo:
enumeração por tela; telas não listadas continuam com o dh −1 (a
contagem da seção 2 mostra 1.752 caixas em 150 pares — o padrão é
repetitivo e cada fatia de tela fecha a sua lista). Teste: um teste
comportamental como os das fatias altura-linha (falha sem a regra no
shim e na casca gerada).

### B. Passe global no shim por elemento (JS no boot + MutationObserver)

Efeito esperado: varrer os elementos com `getComputedStyle(el).lineHeight
=== 'normal'` e fixar inline `lineHeight` no px que o Chromium resolve
para o `(família, font-size)` computado (tabela da seção 1.3, com o
modelo de arredondamento do Chromium para tamanhos fora da grade);
repetir em nós novos. Cobre todas as telas e o DOM dinâmico de uma vez,
inclusive tamanhos futuros.

Risco: médio-alto. `line-height` é herdado e o valor depende do
font-size do próprio elemento, então não dá para aplicar só na raiz;
inline vence folha de estilo, congelando qualquer `line-height` que o
CSS mude por estado/hover/media (ex.: `[data-reading-size]`, primeira
abertura); MutationObserver + escrita de estilo inline exige guarda de
reentrância e teste de desempenho nas telas grandes (Configurações tem
~1.300 linhas de despejo); font-size fracionário (`clamp(13px,3.1cqw,16px)`
dos Leitores) cai entre degraus de arredondamento. Precisa de fatia
própria com capturas de regressão de várias telas.

### C. Métricas de fonte no `@font-face` — reprovada por medição

`ascent-override`/`descent-override`/`line-gap-override` seriam a
correção de raiz (WebKit passaria a resolver `normal` igual ao
Chromium para todo seletor): busca offline achou `ascent-override:104.7%`
+ `descent-override:26.4%` (com `line-gap-override:0%`) que, no modelo
WebKit verificado (arredonda cada métrica para inteiro e soma), acerta
os 10 tamanhos da escala (11,12,13,14,15,16,18,20,22,30) e 24/27 da
grade inteira. **Mas o WebKit deste macOS (22625.2.8.11.9) ignora os
descritores**: a prova empírica (`scripts/provar-override-metricas-webkit.mjs`,
`capturas-line-height-normal/override-webkit-104.7-26.4.json` e o
controle `override-webkit-200-100.json`) dá caixas idênticas às da base
em todas as células, e o CSSOM devolve a regra sem os campos
(`getPropertyValue('ascent-override') === ''`). Não é opção neste motor.

Variante C2 (não recomendada): trocar os woff2 por cópias re-encodadas
com as métricas `hhea`/`OS2` ajustadas para 104,7%/26,4% e declarar
essas faces só no WebKit (gate de plataforma como `pre-mono-shim.mjs`).
Efeito esperado igual ao C (todo `normal` do app vira o alvo do
Chromium nos tamanhos da escala; falha só em 9/12,5/15,5 px fracionários
da grade, que o app não usa). Risco: alto — arquivos de fonte binários
novos no repo (OFL permite modificação, mas é ativo novo), a linha de
base do texto desloca (WebKit passaria a 13 px de subida a 12 px contra
12,5 do Chromium: 0,5 px a mais no deslocamento dos glifos em todo o
app, podendo mexer no comparador de pixel de telas hoje verdes), e o
`fontBoundingBox`/seleção de fallback muda em todo lugar. Se algum dia
for adotada, precisa de suíte inteira de capturas antes.

### Recomendação

**A** para fechar o Sobre já (mesmo mecanismo e mesmo padrão de teste
da fatia altura-linha, risco restrito aos seletores do diálogo e
valores medidos: 16 px nos textos de 12 px, 14,5 px nos de 11 px). Se a
meta for zerar o dh −1 em todas as telas de uma vez, abrir fatia própria
para **B**, com o teste de reentrância e a regressão de capturas antes
de ligar; **C está fora** porque este WebKit não honra os descritores, e
**C2** fica registrada como possível, porém de maior risco.

## Lacunas / o que não foi verificado

- A grade não inclui as famílias KaTeX (o `.katex` fixa `line-height:1.2`;
  a sonda `pre` da fatia anterior já mediu 21,78 px a 18,15 px) nem as
  fontes de sistema puras (`system-ui`/`ui-monospace`), porque as pilhas
  da fiel sempre resolvem primeiro para Plex/STIX carregadas; se uma
  face falhar em carregar, o fallback cai fora da tabela.
- A sonda WebKit roda no WKWebView de sistema, não dentro do processo do
  app porte (que não foi lançado nesta fatia — o mecanismo de sonda do
  porte não carrega página arbitrária sem editar `casca-real/`). A
  âncora é a reprodução exata das alturas dos despejos versionados do
  porte em 2.192 caixas (0 divergência) e do r2 do Sobre (16×15).
- A contagem é por caixas de texto próprias (folhas/flex items); caixas
  contêineres e `p.update-text` não são contadas para não duplicar, e
  elementos com `line-height` explícito não são classificados.
- Nada foi corrigido no porte (fatia só de investigação); nenhum build
  rodou; nenhum app do porte foi lançado.

## Artefatos e reprodução

- Sondas: `scripts/sonda-line-height-normal.mjs`,
  `scripts/capturar-153-sonda-lineheight.mjs`,
  `scripts/medir-webkit-sonda-lineheight.mjs`,
  `scripts/sonda-webkit-lineheight.swift`,
  `scripts/provar-override-metricas-webkit.mjs`,
  `scripts/analisar-line-height-normal.mjs`;
  teste `tests/line-height-normal.test.mjs`.
- Medições: `capturas-line-height-normal/fiel.json`,
  `porte-webkit.json`, `override-webkit-104.7-26.4.json`,
  `override-webkit-200-100.json`, `analise-telas.json`,
  `analise-telas.txt`.
- Comandos (na worktree):
  `node scripts/capturar-153-sonda-lineheight.mjs`;
  `node scripts/medir-webkit-sonda-lineheight.mjs`;
  `node scripts/provar-override-metricas-webkit.mjs 104.7% 26.4%`;
  `node scripts/analisar-line-height-normal.mjs`;
  `node --test tests/line-height-normal.test.mjs`.

## Fecho

- 2026-12-17 13:45 — Relatório, artefatos, teste e check prontos;
  commit local a seguir. Disco livre em `/` no fim: ver saída do commit
  (≈ 48 GB, nenhum build).
