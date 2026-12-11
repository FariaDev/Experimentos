# RESULTADO B.11 — Fatia janela (placeWindow + enquadramento do ggbShot)

Base: `summa-nativo/fase-1` HEAD `77bd759` (fatias 12, 14b e 18 mescladas).
Atende aos dois pontos da revisão do Duet (20:25 UTC): (a) o porte abria no
tamanho estático da config e a 1.5.3 restaura os bounds salvos pelo
`placeWindow`; (b) o export do applet GeoGebra no porte capturava só o
gráfico (1692×1370), e a fiel exporta a vista inteira com o painel Álgebra.

## 1. JANELA — bounds restaurar/persistir como a fiel

Fiel (em `/tmp/summa-nativo-ref`, só leitura):

- `desk/lib.cjs:48` `TITLEBAR_HEIGHT=32`; `:50-62` `titleBarVisible(bounds,
  area)` (bounds salvos visíveis restauram); `:64-77` `placeWindow` (visíveis
  como estão; senão x/y = área útil + 20 e tamanho clampado em
  `min(1600, área−40) × min(1020, área−40)`, mínimos 900×650).
- `desk/main.cjs:180` chama `placeWindow(displays, primaryId, state.bounds)`;
  `:269` persiste no fechamento.
- `desk/course-state-host.cjs:146` o `deskPayload` injeta a cada `persist`:
  `bounds = miniMode ? miniBounds : win.getBounds()` dentro do mesmo JSON do
  estado (`desk.json`).

Porte (nesta fatia):

- `src-tauri/src/geometria.rs:168` `limites_do_valor` (exige x/y finitos e
  tamanho positivo, o `asBounds` fiel); `:184` `ler_guardados_do_estado` lê a
  chave `bounds` do `estado.json` (mesma chave/formato do `desk.json`);
  `:194` `mesclar_bounds_no_estado` funde os bounds atuais no JSON do estado
  sem tocar o resto; `:51` `colocar` é o clamp com offset (já existia da B.9).
- `src-tauri/src/lib.rs:743` `colocar_janela`: lê primeiro os bounds do
  estado (fonte `estado`), cai para o `janela-limites.json` da B.9 (fonte
  `arquivo`) e por último para o clamp sem salvos (fonte `nenhum`); aplica via
  `set_position`/`set_size` na área útil do monitor (`work_area`).
- `src-tauri/src/lib.rs:379` `casca_gravar_estado`: com a casca real ligada,
  funde os bounds lógicos atuais da janela no estado a cada gravação (o
  `deskPayload` fiel). O espelho imediato em `janela-limites.json` a
  move/resize (B.9) continua como reserva.

Prova (pares da seção 3): com os bounds `{x:40, y:50, width:1100, height:700}`
semeados nos dois estados, o log do porte registra
`[casca-janela] colocada x=40 y=50 w=1100 h=700 guardados=true fonte=estado`
e o `estado.json` final termina com exatamente esses bounds; a fiel termina
com `{"x":48,"y":50,"width":1100,"height":700}` (o x final difere 8px: é o
`getBounds()` do Electron após a janela abrir, contra 40 semeado — o tamanho
lógico é igual dos dois lados, 1100×700, e as fotos de janela medem
2200×1400px nos dois lados).

## 2. ENQUADRAMENTO — porte exporta a vista inteira do applet

Fiel: `desk/geogebra-host.cjs:476-486` o handler `ggb-shot` faz
`capturePage()` na WebContentsView inteira do applet (painel Álgebra
incluído); o retângulo do renderer vem de `ggbArea` (y = topo das referências
+ altura de `#ggb-bar`).

Porte (antes: só o canvas do gráfico via ponte; agora):

- `casca-real/ggb-quadro.mjs:420-435` o `ggbShot` tenta primeiro a captura da
  vista (`capturarVista` com o retângulo CSS do iframe +
  `viewportHeight: window.innerHeight`), loga `ggbShot-vista` e cai para o
  canvas da ponte em qualquer falha (`ggbShot-vista-falhou`, com o erro) — o
  congelamento pós-tutor foi intocado.
- `casca-real/shim-boot.mjs:643` liga `capturarVista` ao comando
  `casca_ggb_capturar_vista`; `casca.html` regenerado pela shim
  (`node scripts/gerar-shim-casca.mjs`).
- `src-tauri/src/janela.rs:186` `casca_ggb_capturar_vista` (assíncrono,
  `spawn_blocking`; valida o retângulo e o `viewportHeight` em
  `retangulo_da_vista_valido`, `:236`, com erros nomeando recebido e
  esperado). Fora do macOS responde erro nomeado e o renderer usa o canvas.
- `src-tauri/src/conferir/mundo.rs:426` `capturar_recorte_proprio` captura a
  própria janela (pid próprio, camada 0) via ScreenCaptureKit — a mesma
  maquinaria do conferir, com `imagem_da_janela` (`:288`) extraída e reusada —
  e recorta o retângulo do applet com `CGImageCreateWithImageInRect`,
  codificando o PNG por ImageIO.

A compensação do topo (32pt): medido por pixels, o recorte inicial vinha
64px (@2x) deslocado para baixo. Cinco fontes de geometria mediram zero
(tamanhos externo/interno do Tauri, posições, frame×contentRect do AppKit,
altura do contentView, frame do WKWebView enchendo todos os ancestrais) —
a faixa superior existe nos pixels (a imagem do SCK tem 700pt lógicos
inteiros) mas não em nenhuma dessas geometrias. A fonte que fecha é a que a
captura enxerga: topo = altura lógica da imagem do SCK (700pt) −
`window.innerHeight` do renderer (668pt) = 32.0pt, somado ao y do recorte
(log `[ggb-vista] imagem=2200x1400px viewport=668.0 topo=32.0`). É o
`TITLEBAR_HEIGHT` da fiel (`desk/lib.cjs:48`), medido em vez de constante.

## 3. PROVA — pares com a mesma janela lógica

Scripts: `scripts/provar-tauri-fatia-janela.mjs` (porte) e
`scripts/capturar-153-fatia-janela.mjs` (fiel), ambos semeando
`{x:40, y:50, width:1100, height:700}` nos estados isolados (só dados
sintéticos). Gestos reais por foto: ⌘⇧G pelo teclado e clique no item
"Conferir GeoGebra" do menu Estudar do SO (as fotos `153-*-menu-so.png`
mostram o menu do SO aberto), nos temas claro e escuro, dos dois lados.
Tamanho lógico: 1100×700 dos dois lados (porte: log `colocada … fonte=estado`;
fiel: `desk.json` final). Todas as 18 fotos foram conferidas olhando uma a
uma (as bolhas de menu são byte-idênticas às de atalho de cada lado —
mesmo MD5 —, então a inspeção visual cobre o conteúdo).

Arquivos em `tauri/capturas-prova-janela/` (MD5, bytes, dimensões):

| arquivo | bytes | dims | MD5 |
|---|---|---|---|
| 153-claro-atalho.png | 74713 | 1418x1168 | ae86cfc851c85575a170a3b25ebbb534 |
| 153-claro-menu.png | 74713 | 1418x1168 | ae86cfc851c85575a170a3b25ebbb534 |
| 153-escuro-atalho.png | 74713 | 1418x1168 | ae86cfc851c85575a170a3b25ebbb534 |
| 153-escuro-menu.png | 74713 | 1418x1168 | ae86cfc851c85575a170a3b25ebbb534 |
| tauri-claro-atalho.png | 151172 | 1418x1168 | b73d61be144211920be33a160e1eb44e |
| tauri-claro-menu.png | 151172 | 1418x1168 | b73d61be144211920be33a160e1eb44e |
| tauri-escuro-atalho.png | 151172 | 1418x1168 | b73d61be144211920be33a160e1eb44e |
| tauri-escuro-menu.png | 151172 | 1418x1168 | b73d61be144211920be33a160e1eb44e |

Fotos de janela (2200×1400px os dois lados): `153-{claro,escuro}-janela-
{atalho,menu}.png` (414425/418438b claro, 413317/417562b escuro) e
`tauri-{claro,escuro}-janela-{atalho,menu}.png` (470666/489302b claro,
470850/489411b escuro), MD5 distintos por gesto/tema como esperado (o chat
acumula a segunda bolha). `153-{claro,escuro}-menu-so.png` (840×480): foto do
menu do SO aberto no gesto de menu.

Veredito byte a byte do export: **as dimensões e o enquadramento são iguais;
os bytes não são idênticos entre os lados.** Dentro de cada lado, os quatro
exports (2 gestos × 2 temas) são byte-idênticos. Entre lados, o porte grava
PNG RGBA via ImageIO (151172 B) e a fiel grava PNG RGB via Chromium
`capturePage` (74713 B) — encoders e rasterizadores diferentes. A comparação
pixel a pixel do par claro (1418×1168) mede: melhor escala afim 1.000 com
dy=0 (o deslocamento de 64px sumiu), 65831/1656224 px diferentes (3,97%),
delta médio 0,917 — ruído de rasterização/encoder, sem deslocamento nem
escala. O par escuro tem as mesmas entradas byte a byte (bolhas iguais às do
claro dos dois lados), logo os mesmos números. Visualmente: os dois exports
mostram a vista inteira do applet (painel Álgebra à esquerda, teclado e
botões de zoom no rodapé), sem a faixa superior da casca.

## 4. TESTES

- `npm test`: 241 pass / 0 fail (baseline 237 + 4). Arquivo novo:
  `tests/casca-fatia-janela.test.mjs` (vista usada quando presente;
  fallback para o canvas quando a captura da vista rejeita; sem
  `capturarVista` o caminho antigo segue; contratos de fonte do
  `viewportHeight` e da fiação no shim).
- `cargo test` pela trava: 88 passed / 0 failed / 1 ignored (baseline
  84/0/1 + 4).

Testes Rust novos: `geometria.rs` — `bounds_do_estado_exige_xy_e_tamanho_
positivo`, `estado_sem_bounds_validos_cai_no_clamp_com_offset`,
`mesclar_bounds_preserva_o_estado_e_sobrescreve_os_bounds`; `janela.rs` —
`retangulo_da_vista_exige_finito_e_tamanho_positivo`.

Fora desta fatia (orquestrador no merge): bundle assinado completo,
`test:janela`, `test:atualizador`.

## 5. PARIDADE (proposta)

Baseline `77bd759`: 38 `[x]`, 12 `[~]`, 0 `[ ]`.

- Geometria de janela (linha 41): segue `[~]` — a semântica
  `placeWindow` está implementada e provada no macOS, mas restam a prova com
  2 monitores e o GUI Win/Linux nomeados no item.
- GeoGebra "Quadro real da casca…" (linha 191): volta a `[x]` — pares com a
  mesma janela lógica dos dois lados, os dois gestos e temas.
- GeoGebra "PB offline e snapshot/figuras" (linha 204): volta a `[x]` pelo
  par nos dois temas com enquadramento igual (limites abaixo nomeados).

Proposta: **40 `[x]`, 10 `[~]`, 0 `[ ]`**.

## Limites honestos

- MD5 entre lados difere (RGB × RGBA; o PNG do porte tem alfa mínimo 0 em
  algum pixel — o ImageIO grava a camada com alfa). O enquadramento é o
  mesmo (dimensões, dy=0, 96,03% dos pixels idênticos), não a codificação.
- Fora do macOS, `casca_ggb_capturar_vista` responde erro nomeado e o
  `ggbShot` volta ao canvas do gráfico (enquadramento antigo) — a prova
  visual desta fatia é macOS.
- O gesto de menu no harness de prova é intermitente (clique por coordenadas
  pode cair sob o banner de update da 1.5.3 isolada; nas rodadas finais do
  build provado os dois gestos fecharam nos dois temas e dos dois lados).
- O x final persistido pela fiel (48) difere do semeado (40) por 8px do
  `getBounds()` do Electron; o tamanho lógico (1100×700) é o mesmo dos dois
  lados, que é o que a comparação exige.

## Commits

- `(janela)` — `geometria.rs` + a parte de bounds de `lib.rs`.
- `(enquadramento)` — `mundo.rs`/`conferir.rs`/`janela.rs` + `ggb-quadro.mjs`,
  `shim-boot.mjs`, `casca.html`, teste novo e o registro do comando.
- `(capturas+RESULTADO+PARIDADE)` — scripts de prova, `capturas-prova-janela/`,
  este arquivo e `fase-1/PARIDADE.md`.
