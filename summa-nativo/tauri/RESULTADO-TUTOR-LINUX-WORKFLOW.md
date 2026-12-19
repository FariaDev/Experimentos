# RESULTADO — Preparação da medição do Tutor real no Linux/WebKitGTK (D2=b)

Worktree `/Volumes/Hd 1tb/summa-slices/tutor-linux-workflow`, branch `t3/tutor-linux-workflow`, base
`dc76a716`. Preparação estática: **nenhum push, nenhum CI disparado, nenhum app/build/captura local**;
nada em `casca-real/src`, `src-tauri`, `PARIDADE.md`/`ESTADO.md`, allowlist/guarda/critérios; dados reais
intocados. O commit local deste relatório é a entrega para a **DECISÃO do Duet** antes de qualquer push.

## 1. Diff preparado (local, não empurrado)

- `.github/workflows/summa-nativo-tauri-builds.yml` (+75): input `medir_tutor_linux` (boolean, `default:
  false`) e, no fim do job **existente** `dois-monitores-linux`, três passos no gate
  `workflow_dispatch && inputs.medir_tutor_linux == true`: (1) medir (Xvfb `:98` próprio, DPR 2, claro e
  escuro), (2) analisar com os comparadores do par, (3) artefato `tutor-linux-webkitgtk`. Passos
  existentes intactos; sem `continue-on-error`; push nenhum paga a medição.
- `summa-nativo/tauri/scripts/provar-tauri-tutormesa-linux.mjs` (novo, 440 linhas): semente pelo módulo
  travado, app isolado, sonda `mesacorrecao` existente, fake/resposta do par, foto X11 e decodificação de
  `sonda-pre-mono`/`sonda-estrutura`. Não decide paridade: falha nomeada só se medição/foto não sair.
- `summa-nativo/tauri/scripts/analisar-traco-pre-mono.mjs` (+9/−3): `--base <dir>` para ler a pasta
  preparada (fiel + porte Linux); o default continua `capturas-tutor-pre-mono`.
- `summa-nativo/tauri/tests/tutor-linux-workflow.test.mjs` (novo, 113 linhas): guarda o seed travado, a
  sonda, o DPR 2, a ausência de kill por nome e o gate manual do workflow.
- `RESULTADO-TUTOR-LINUX-WORKFLOW.md` (este). Diff completo também em
  `/Volumes/Hd 1tb/summa-slices/orq5/tutor-linux-workflow.diff`.

## 2. Desenho da medição (por que estes números)

- Sonda: reusa `medirPreMono` (`shim-boot.mjs:7352-7549`) e o fluxo `mesacorrecao`
  (`:8000-8050`) sem tocar no app; a mesma fonte já roda na fiel por CDP. Ela mede `document.fonts`
  (face 600), canvas (`const`, Menlo, Plex Mono), computados/retângulos do `pre`/`code`, `getClientRects`
  de linha e a estrutura do KaTeX.
- Semente: `montarEstadoTravado('plano-congelado', {lado:'porte', ...})` — curso `Estudo (B.1)`, estudo
  sintético, sessão `origin: 'mesa'`, `passivityNotice`, bounds travados; `conferirSementeSintetica`
  antes do spawn. Nenhuma escrita de estado no harness (guarda-sementes).
- Geometria: a janela da fiel é 1190×763 **externa** (32 px CSS de barra nativa macOS + 731 px de
  conteúdo); o porte no Linux usa `decorations(false)`, então a janela é 1190×**731** de conteúdo — os
  retângulos do DOM/despejo caem nas mesmas coordenadas da fiel (sem correção de y). DPR 2 por
  `GDK_SCALE=2`/`GDK_DPI_SCALE=1`; o harness exige X 2380×1462 e falha se o DPR não subir.
- Foto: `import -window` (ImageMagick) da janela sem moldura (2380×1462) + faixa superior de 64 px de
  dispositivo (32 px CSS) = 2380×1526, a mesma altura da foto da fiel. A faixa é só padding do tema; o
  comparador da mesa olha a região do markdown (84..429 CSS) e o do traço recorta `rect + 32 CSS` — os
  dois rodam **sem mudança de código**. A bruta fica no artefato (`porte-tela-*-bruta.png`).
- Referência: fiel versionada de `capturas-pre-linha-derivada/` (último par; PNG/medicao/despejo) ao lado
  do porte Linux em `provas-tutor-linux/rodada2/`. O traço compara fiel × `porte-depois` (agora Linux); as
  linhas históricas `antes`/`r1` ficam “ausentes” nessa pasta.
- Artefato: `medicao-porte-*.json`, `porte-mesa-*.json` (despejo), `porte-mesa-*.png` (com faixa),
  `porte-tela-*-bruta.png`, `desk-log-*.txt`, `analise-katex-codigo.{json,txt}`, `traco.{json,txt}` e os
  recortes ampliados.

## 3. Custo

| Item | Custo |
| --- | --- |
| Runner/build | **0 novo**: reusa apt/Node/Rust/npm/`tauri build --debug` do job `dois-monitores-linux` |
| Dispatch manual (`-f medir_tutor_linux=true`) | ≈ **+3–5 min** (ImageMagick ~20 s; Xvfb; 2 boots/sondas; análises) |
| Push em `t3/*`/fase-1 | **0**: gate por input; passos nem entram |
| Job novo equivalente | +8–12 min por dispatch (apt/Rust/npm/build duplicados) — não escolhido |
| Artefato | ~8–12 MB (2 PNGs 2380×1526 + JSONs + recortes) |

## 4. Riscos e mitigação

- **Menlo ausente (principal)**: `medirMetricasFontesPre` mede `Menlo`; no Linux o canvas cai no fallback
  do fontconfig, e `derivarLinhaPre` pode não dar 23,75/71,5. É achado real: se acontecer, **vira
  correção** (medir a métrica esperada do strut da fiel quando a fonte não existe) — app/shim só com OK do
  Duet; esta fatia para e reporta.
- **DPR 2**: se `GDK_SCALE=2` não refletir em `devicePixelRatio`, a janela vem 1190×731 e o harness
  **falha nomeada** (nunca mede recorte errado). Alternativa a investigar na fatia de medição.
- **`-webkit-text-stroke` no WebKitGTK**: se a tinta ficar no patamar do r1 macOS (~545 px²/3,25 px) o
  traço não aplicou → correção; se ficar perto da fiel (~757/4,37), o override funciona.
- **Xvfb sem WM**: precedente do job `dois-monitores-linux` (mesma janela, sem moldura). Toolbar própria é
  DOM; sem barra nativa no Linux.
- **Antialias FreeType × CoreText**: área/largura de tinta e caixas incluem diferença de rasterização de
  motor; o critério abaixo conta isso. Flakiness do turno fake: timeout de 240 s, sem retry, dispatch manual.

## 5. Condição de sucesso / ponto de parada

- **Harness (duro)**: os dois temas produzem medição + despejo + foto bruta (2380×1462) + foto com faixa
  (2380×1526) + logs; senão o passo reprova sem inventar número.
- **Paridade medida (não reprova o passo; decide o Duet)**: face 600 carregada e avanço `const` = 45,0;
  `pre` linha = 23,75 px e altura = 71,5; tinta do `const` ≥ 700 px² e largura média ≥ 4,0 px (r1 =
  545/3,25; fiel = 757/4,37, tolerância para FreeType); KaTeX/código com mesmo texto/quebras/contagem e
  Δ de caixa visível ≤ 1 px; sem pixel forte fora de glifo além do residual macOS já aceito.
- **Vira correção**: linha/altura do `pre`, avanço/síntese, traço/tinta abaixo do piso, caixa visível de
  código/KaTeX > 1 px, quebra/ texto diferente. **Vira diferença de motor**: `.katex-mathml` oculto,
  `oklab`, pixels fracos de antialias e diferença de rasterização dentro da tolerância — registrados, não
  reabertos (o macOS já os ratificou).
- **Parada**: se a correção do Menlo (ou qualquer outra) for necessária, esta fatia **não patcheia** o
  app; volta com a medição e a proposta para o Duet. Se a medição não rodar, volta com o bloqueio real.

## 6. DECISÃO PARA O DUET

| # | Opção | Efeito |
| --- | --- | --- |
| **a** | **Aprovar push da branch + dispatch manual** `gh workflow run summa-nativo-tauri-builds.yml --ref t3/tutor-linux-workflow -f medir_tutor_linux=true` e revisar o artefato | Fecha a lacuna “Linux nunca medido” com os comparadores do par; +3–5 min só no dispatch; nada muda em push |
| b | Ajustar escopo antes (sem foto/tinta, só DOM) | Mais barato, mas não responde stroke/tinta — justamente o risco do Linux |
| c | Não medir e declarar lacuna de motor | Contraria a decisão D2=(b) do Duet de 19/12 |

Recomendação: **(a)**. Depois da medição, decidir se os passos gated ficam (custo 0 em push) ou saem.

## 7. Registro

- Gates locais: `npm run check` (sintaxe 682 arquivos + guarda-sementes ok), `npm test` (2027 testes,
  2024 pass / 3 skip / 0 fail), `npm run verify:fidelidade` (673 arquivos), `npm run test:tear` (200/200),
  `git diff --check` limpo.
- Sem app/Rust/`casca-real/src`/`casca.html`, sem dados reais, sem `pkill`/`pgrep -f`, sem push.
- Commit local (sem `Co-Authored-By`): topo de `t3/tutor-linux-workflow`.
