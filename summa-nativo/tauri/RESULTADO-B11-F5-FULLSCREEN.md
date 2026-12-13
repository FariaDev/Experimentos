# RESULTADO B.11 — F5 fullscreen (par fiel × porte, dois temas)

Fatia F5 da revisão de paridade (achado F5): o item B9#8 estava
`[x]` sem par do lado fiel, e o menu Visualizar do porte tinha um
"Tela cheia" a menos que a 1.5.3 no macOS (que mostra os dois: o
`🌐F` do papel e o `⌃⌘F`).

## Mudança de código

- `src-tauri/src/menu.rs`: no macOS, o menu Visualizar ganha um
  segundo item "Tela cheia" `⌃⌘F` (`menu:fullscreen`), logo após o
  `PredefinedMenuItem::fullscreen` (`🌐F`), com toggle em
  `tratar_clique` (`set_fullscreen(!is_fullscreen)`). Fora do macOS
  a fiel tem um só item, e o porte mantém um só. Teste
  `visualizar_tem_dois_tela_cheia_no_macos` (menu 13/13 verdes na
  fatia).
- `scripts/capturar-153-fullscreen.mjs` (novo): captura fiel pelo
  clique no menu nativo Visualizar → Tela cheia por coordenada
  lógica (`COORD_VISUALIZAR`/`COORD_ITEM`), com
  `FS_SO_MENUBAR=1` para calibrar só a barra de menus; guarda de
  isolamento em todo lançamento.
- `scripts/provar-tauri-b11f4.mjs`: cenário `fullscreen` por
  coordenada com retry ×3 conferindo a geometria a cada tentativa
  (clique de menu perdido não vira salto silencioso);
  `SUMMA_B11F4_SEM_PDF=1` para o boot padrão (sem PDF sintético,
  sem clique de aba: os dois lados no estado de boot).
- `scripts/provar-tauri-b6.mjs`: `SUMMA_B6_LARGURA` (janela por
  largura; usada na fatia do par 1100, item 3 da fila).

## Capturas (13/12, disco destravado pelo tmutil do Lucas)

Lado fiel (1.5.3, user-data-dir temporário, estado de boot):

- `153-fullscreen-claro.png` / `153-fullscreen-escuro.png`
  (2560×1606 = 1280×803 lógicos @2x), geometria `0,29,1280,803`.
- Menu aberto: `153-fullscreen-{tema}.png.menu.png` — Visualizar
  com os dois "Tela cheia" (fiel: `🌐F` e `⌃⌘F`).

Lado porte (bundle assinado reconstruído na fatia, HOME/casca
isolados, `SUMMA_B11F4_SEM_PDF=1`):

- `COORD_VISUALIZAR=352,18` (medido na foto `fsmenubar`),
  `COORD_ITEM=375,133`; engatou na 1ª tentativa nos dois temas.
- Geometria conferida pelo script: janela `40,50,1100,700` →
  fullscreen `0,29,1280,803` (idêntica à fiel, nos dois temas).
- Menu aberto do porte: Visualizar com `Buscar ações… ⌘K`,
  `Recarregar ⌘R`, `Tela cheia 🌐F`, `Tela cheia ⌃⌘F` — os dois
  itens, como a fiel.

Composites versionados em `capturas/`:

- `par-fullscreen-claro.png` / `par-fullscreen-escuro.png`
  (fiel | porte, 5120×1606)
- `par-fullscreen-menu-claro.png` / `par-fullscreen-menu-escuro.png`
  (menu Visualizar aberto dos dois lados)

## Diferenças medidas (AE, fuzz 8%, ImageMagick)

| par | total (4.111.360 px) | esquerda 70% (2.877.312 px) |
|-----|----------------------|-----------------------------|
| claro | 23.799 px (0,58%) | 10.652 px (0,37%) |
| escuro | 22.073 px (0,54%) | 9.058 px (0,31%) |

Caixas, quebras e posições iguais nos dois lados (barra de abas,
painéis, zonas de soltar e botões nas mesmas coordenadas); o
resíduo da esquerda é borda de glifo (WebKit × Chromium). O resto
do diff total está no painel direito, por estado de semente (não
é do fullscreen):

- Fiel: tutor ligado ("Pergunte aqui.", campo "Pergunte…",
  selo "automático"). Porte: tutor desligado ("O tutor está
  desligado.", campo "Ou escreva: o tutor liga para responder…",
  selo "Tutor desligado"). A semente sintética do porte é a
  padrão sem provedor configurado; o par do tutor desligado já
  está rastreado no item próprio (achado F9 da revisão).
- Cabeçalho da sessão: fiel "Sessão de 13/12, 13:22" (hora da
  captura) × porte "Sessão" — rótulo de relógio da semente.

## Veredito

- B9#8 fullscreen: **mantido `[x]`**, agora com par fiel × porte
  nos dois temas, mesma janela lógica (1280×803), mesmo menu
  Visualizar com os dois "Tela cheia" no macOS.
- Resíduo do painel direito é estado de semente, registrado
  acima e no adendo do B9#8 no PARIDADE; não é diferença de
  fullscreen.
