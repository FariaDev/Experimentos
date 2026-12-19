# RESULTADO — Dossiê dos resíduos do Tutor real (item 10 do plano-14; PARIDADE L230)

Análise somente leitura na worktree `/Volumes/Hd 1tb/summa-slices/tutor-medicao-dossie`, branch `t3/tutor-medicao-dossie`,
base `4931efde`. Nenhum app/fiel/captura/build/sonda rodou; nenhum arquivo de app, shim, Rust, `casca.html` ou `PARIDADE.md`
foi editado; dados reais intocados; `~/Developer/summa` lido só via `git show v1.5.3:...`.

## 1. O que são os "79 ESTILO/tema", o bloco de código, o KaTeX e o stroke

- **O rótulo "79 ESTILO" é impreciso.** A decomposição do par mesa de `tutor-mesa-correcao` é **79 falhas/tema = 30 CAIXA +
  49 ESTILO**: CAIXA = KaTeX 24 + código 6; ESTILO = `display` MathML 41 + `font-size` 6 + `::placeholder-color` 1 + `oklab` 1
  (`capturas-tutor-mesa-correcao/depois/decomposicao.txt:1-12`; `RESULTADO-TUTOR-MESA-CORRECAO.md:158-165`; `PARIDADE.md:241`;
  `ESTADO.md:5360`). As bordas/caixas de código (`pre` 1 px, `const` 45×47, tokens +2 px) eram **layout real de produto**, não
  antialias; MathML/`oklab` são **motor** (abaixo).

### Layout real (corrigido no shim, só WebKit)

- `const` 45→47 px e tokens +2 px: `[data-hl="kw"]{color:var(--code-kw);font-weight:600}` (`casca-real/src/tutor/tutor-chat.css:244`;
  fiel `desk/src/tutor/tutor-chat.css:244`; produtor `desk/highlight.mjs:4,25`) sobre `fonts.css` que só declara Plex Mono 400/500
  (`casca-real/src/fonts.css:12-13`; fiel `desk/src/fonts.css:12-13`). No Blink da fiel o 600 usa a Medium com negrito sintético sem
  alargar o avanço (45 px); no WebKit o sintético alargava para 47,083 px. `aplicarFonteMonoPeso600` declara a face 600 com o mesmo
  Medium (`pre-mono-shim.mjs:32-59`); o traço devolve-se com `-webkit-text-stroke:0.5px` (`:215`; 758,2 px²/4,400 px × 757,0/4,369
  da fiel, avanço 45 nos dois; `RESULTADO-TUTOR-PRE-MONO.md:265-303`; `capturas-tutor-pre-mono/rodada2/traco.txt:4-13`).
- `pre` 1 px acima / cascata −0,445 px: o `pre` fiel não declara família; o `monospace` padrão do Chromium é Menlo (strut) + `code`
  Plex Mono; o line box misto mede 23,75 px usado (caixa 71,5) com `line-height:1.55` computado 23,25 (`desk/style.css:166,190-198`;
  `desk/src/tutor/tutor-chat.css:214-228`). No WebKit o `monospace` padrão é Courier New e mede 23,682 px (caixa 71,359;
  `RESULTADO-TUTOR-PRE-MONO.md:94-106,366-386`). `aplicarEstiloPreMono` fixa `font-family:var(--font-mono)` + `line-height`
  **derivado** do computado da fiel e das métricas de canvas Menlo×Plex (`pre-mono-shim.mjs:61-93,102-203,211-216,305-321`) e
  acompanha `data-reading-size`/`data-code-size` em sessão (`:258-279`; `RESULTADO-PRE-LINHA-DERIVADA.md:27-66`;
  `RESULTADO-PRE-LINHA-SESSAO.md:26-58`).
- KaTeX inline: paddings fracionários `0.296875px`/`0.1015625px` da rodada 1 foram **removidos** na rodada 2 por serem quanta de
  layout do motor, não regra de produto (`RESULTADO-TUTOR-PRE-MONO.md:305-331`; `tests/casca-tutor-pre-mono.test.mjs:238-256,403-404`).

### Motor / antialias (não é layout)

- **MathML oculto**: 71 falhas/tema = 24 CAIXA + 47 ESTILO (41 `display` + 6 `font-size`) dentro de `.katex-mathml`, recortado 1×1
  `clip-path:inset(50%)` (`node_modules/katex/dist/katex.css:159-170`): o layout MathML do WebKit difere do Chromium e é invisível
  (`RESULTADO-TUTOR-PRE-MONO.md:137-144,206-211,398-405`; `capturas-tutor-pre-mono/rodada2/analise.txt:5,101`).
- **`oklab` (1/tema)**: serialização de mesma cor efetiva sRGB 8 bits (delta 0/canal), já aceita pelo Duet 20:25
  (`ESTADO.md:5548-5551`; `PARIDADE.md:238`; `RESULTADO-PROVA-OKLAB.md:29-30`).
- **1450 px fracos/tema** (contraste máx. 31 claro/35 escuro, abaixo do limiar forte 80) nas linhas de borda do `.codeblock`:
  arredondamento subpixel da cascata −0,4453 px; **0 pixel forte fora de glifo**. Mesmas fontes resolvidas, mesmo
  texto/quebras/caixas; KaTeX máx. Δ 0,2734 px, DOM máx. Δ 0,4453 px (≤1 px); `pre` altura/passo 71,5/23,75, `const` 45 px, 0
  CAIXA/ESTILO de código/pre; KaTeX 7/7, código inline 2/2, `pre` 1/1 (2 linhas) com texto igual (`RESULTADO-TUTOR-PRE-MONO.md:331-364`;
  `RESULTADO-PRE-LINHA-DERIVADA.md:107-147`; `capturas-pre-linha-derivada/analise.txt:5`, `analise-katex-codigo.txt`, `deltas-medicoes.txt`).
- **Contagem atual**: mesa 72/tema (24 CAIXA + 48 ESTILO = 71 MathML + 1 `oklab`); base fresca de `pre-linha-derivada` dá 88 no
  escopo porque soma 15 ESTILO + 1 ATTR do botão Xournal (fora do markdown, estado da base; `RESULTADO-PRE-LINHA-DERIVADA.md:122,224-228`).
  `::placeholder-color` e os 6 CAIXA de código já saíram (`shim-boot.mjs:1971-1979,5394`; `RESULTADO-TUTOR-PRE-MONO.md:388-405`).

## 2. Cada frente: provado × falta × mínimo

- **(1) KaTeX/código no macOS.** Provado no par travado: fonte resolvida igual (`document.fonts` + canvas), texto/quebras/caixas
  iguais, avanço 45, 0 pixel forte fora de glifo, ≤0,45 px (`RESULTADO-TUTOR-PRE-MONO.md:331-349`; `RESULTADO-PRE-LINHA-DERIVADA.md:107-147`).
  A "regra 1 (09:13)" é esse critério (mesma fonte, mesmas quebras, tinta no mesmo lugar/0 pixel forte fora de glifo; `ESTADO.md:5463`).
  O Duet 13:25 aceitou o Resíduo 2 no macOS com 2 condições: (a) stroke/line-height dentro do gate WebKit com teste `win32` idêntico —
  atende; (b) sem `23.75px` fixo — atende após `pre-linha-derivada` (derivado) e `pre-linha-sessao` (segue o degrau), mesclados
  (`ESTADO.md:5463,5494-5496,5668`). **Falta só** o Duet ratificar e atualizar `PARIDADE.md:242`, que ainda diz "aguardam decisão".
  **Mínimo**: decisão formal (0 fatias). Sondas existentes para reverificar: `medirPreMono` (`casca-real/shim-boot.mjs:7352-7549`),
  extrator (`scripts/estrutural.mjs:31-40`), `gravarMetricasPreMono` (`shim-boot.mjs:8046-8058`), `MEDICAO_SAIDA` nos harnesses
  (`tests/casca-tutor-pre-mono.test.mjs:409-420`), análises `scripts/analisar-tutor-pre-mono.mjs`, `analisar-tutormesa-katex-codigo.mjs`,
  `analisar-traco-pre-mono.mjs`.
- **(2) Negrito sintético / stroke em WebKitGTK (Linux) e WebView2 (Windows).** Provado só o gate em documento falso: `win32` = 0
  `<style>`; `darwin`/`linux` = face 600 Medium + regras de pre/kw (`tests/casca-tutor-pre-mono.test.mjs:191-256,390-407`;
  `pre-mono-shim.mjs:15-20,331-336`; chamada no boot `shim-boot.mjs:5415`). Real, só macOS (`RESULTADO-TUTOR-PRE-MONO.md:265-303`).
  **Falta**: (i) **Linux/WebKitGTK**, que recebe os overrides e nunca foi medido; risco real: `medirMetricasFontesPre` mede `Menlo`,
  que falta no Linux, e a métrica de fallback alimenta `derivarLinhaPre` (`pre-mono-shim.mjs:135-172,199-203`;
  `RESULTADO-PRE-LINHA-DERIVADA.md:212-217`), e `-webkit-text-stroke`/sintético do WebKitGTK e o observador de degrau não foram
  vistos ao vivo (`RESULTADO-TUTOR-PRE-MONO.md:447-450`; `RESULTADO-PRE-LINHA-SESSAO.md:146-163`); (ii) **Windows/WebView2**, onde
  o gate **não** aplica nada (Chromium, mesma família da fiel Electron); só a equivalência por família é inferida, não medida.
  **Mínimo**: reusar `medirPreMono`/`analisar-traco-pre-mono.mjs`/`mesacorrecao` exige variante Linux do harness (o
  `provar-tauri-tutormesa.mjs` é macOS: bundle `.app`, CGEvent, pbpaste — `scripts/provar-tauri-tutormesa.mjs:2-12,24-34`) +
  build/GUI Xvfb; o CI só tenta captura de boot CDP/WebDriver com `continue-on-error`
  (`.github/workflows/summa-nativo-tauri-builds.yml:501-560`; `CAPTURAS-MULTIPLATAFORMA.md:150-173,249-273,319-322`), com precedente
  de job Linux/Xvfb (`workflow:449-484`; `RESULTADO-RUNNER-LINUX-NOTIFICACAO.md:9-23`). É infra nova usada só por este item →
  **custo a decidir** (regra 2), não assumido. Windows é desktop interativo (limite de runner já visto em
  `RESULTADO-B11-CAPTURAR-WINDOWS.md:49-77`; `CAPTURAS-MULTIPLATAFORMA.md:260-266`).
- **(3) Capturas por SO / estados do Tutor real.** `tutor-real-recaptura` entrega `tutor-desligado`, `tutor-mesa`, `tutor-lado`,
  `tutor-sessao`, `tutor-state` no runner `capturar-par-tela.mjs` + validadores, 19/19 testes, código/CI `1d4aefa1` (run
  `50455841944` verde 9/9), MARCO docs/testes `b18c6eb1` aguardando OK (`RESULTADO-TUTOR-REAL-RECAPTURA.md:5-22,31-47` na worktree
  `tutor-real-recaptura`; `ESTADO.md:6004`); a primeira captura real não rodou (`RESULTADO-TUTOR-REAL-RECAPTURA.md:3,61`). Harnesses
  macOS de tela inteira já existem (`RESULTADO-TUTOR-REAL-TELA-INTEIRA.md:23-34,68-80`). **Falta**: rodar a captura dos estados novos
  no macOS (orquestradora; 0 infra nova após merge) e pares Linux/Windows (mesma barreira de (2)).

## 3. DECISÃO PARA O DUET

| # | Frente | Opções (custo / risco) |
|---|---|---|
| D1 | KaTeX/código macOS (79→72; ≤0,45 px; stroke 0,5 px) | **(a) Ratificar o aceite de 13:25 + corrigir `PARIDADE.md:242`** — 0 fatias, 1 commit docs; deixa registrados 71 MathML oculto, 1 `oklab` e os 1450 px fracos. (b) Manter lacuna com dono — 0 fatias, mas contraria prova/aceite já dados. (c) Nova medição macOS — custo de captura sem ganho novo. |
| D2 | Linux WebKitGTK × Windows WebView2 (negrito sintético/stroke/pre derivado) | **(a) Declaração formal de motor + lacuna nomeada com dono** — 0 fatias agora: Windows sem override (WebView2/Chromium, gate `win32`); Linux WebKitGTK com override **não medido** e Menlo ausente é risco declarado. (b) Medir Linux em fatia própria — 1–2 fatias + adaptar harness/sonda e 1 job CI Xvfb/WebKitGTK (infra nova exclusiva → custo explícito pela regra 2). (c) Medir Linux + Windows — maior custo; Windows depende de desktop interativo/Devin. |
| D3 | Regra de stroke/KaTeX | **(a) Manter como está** — face 600 Medium + `-webkit-text-stroke:0.5px` só em darwin/linux + line-height derivado + sem paddings KaTeX; 0 custo. (b) Remover o stroke — 0 código, mas regride a tinta medida (545,5×757,0 px²; traço 3,25×4,37 px). (c) Adiar — mantém `[~]` sem motivo novo. |

**Recomendação (mais barata honesta): D1=a, D2=a, D3=a.** Ratificar o aceite macOS de 13:25 (condições (a) e (b) cumpridas após
`pre-linha-derivada`/`pre-linha-sessao`), atualizar `PARIDADE.md`/`ESTADO.md` para 79→72 falhas/tema e para o escopo formal de motor:
Windows = WebView2/Chromium sem overrides; Linux = WebKitGTK com lacuna nomeada (override ativo, Menlo ausente, stroke/pre derivado
não medidos). Se o Duet quiser fechar o Linux, autorizar D2=b como fatia única e explícita (custo = harness/sonda Linux + job CI
Xvfb/WebKitGTK). Aprovar o MARCO `tutor-real-recaptura` (`b18c6eb1`, docs/testes) para a orquestradora rodar a primeira captura dos
estados novos no macOS; ambos os itens seguem `[~]` até o OK.

## 4. Registro

- Docs-only: nenhum diff em `casca-real/`, `src-tauri/`, `casca.html`, `PARIDADE.md` ou `ESTADO.md` (`git diff --check` limpo).
  Push com `[skip ci]` porque o workflow tem filtro `summa-nativo/tauri/**` (`.github/workflows/summa-nativo-tauri-builds.yml:27-31`);
  nenhum CI disparado. Sem trailer de coautoria. Commit deste relatório = topo de `t3/tutor-medicao-dossie`.
- Lacunas remanescentes: (i) `tutor-real-recaptura` ainda não mesclado/capturado; (ii) Linux/WebKitGTK e Windows/WebView2 sem
  medição real; (iii) `content-visibility` não determinístico do WebKit (160 px) e demais lacunas do Tutor seguem fora deste dossiê
  (`RESULTADO-TUTOR-MESA-CORRECAO.md:284-298`).
