# RESULTADO B.11 fatia 15 — gestos do leitor com paridade provada

Escopo: zoom por Ctrl+roda e por atalhos, página escura, girar página e
sumário/outline do PDF, exercitados de verdade nos dois lados (1.5.3
isolada × porte Tauri), temas claro e escuro, com captura de janela
antes/depois por gesto. Nada em `casca-real/src/` foi tocado
(`verify:fidelidade` verde ao fim).

## Recon do fiel (arquivo:linha, /tmp/summa-nativo-ref = casca-real/src)

- Zoom por Ctrl+roda: `pdf.mjs:246` — `wheel` com `ctrlKey||metaKey`
  chama `nudgeZoom(e.deltaY>0?-.2:.2)`; `nudgeZoom` em `pdf.mjs:595`
  (clamp 0.5–4, passo 0.2, rótulo `${zoom*100}%`, render após 50 ms).
- Zoom por teclado: `pdf/pdf-zoom.mjs:20-28` (`zoomIntent`: ⌘/Ctrl com
  `=`/`+` → +1, `-` → −1) e `handlePdfZoomKey` (pdf-zoom.mjs:63) aplica
  `nudgeZoom(intent*0.2)` no leitor selecionado (último clicado/rolado,
  `rememberPdfReader`); sem leitor, não consome o evento. Atalhos
  reservados em `keys.mjs:64-65` (`Mod+=`, `Mod+-`).
- Página escura: `pdf.mjs:545` `toggleInvert()` alterna a classe
  `inverted` em `.pdf-viewport` e `aria-pressed` no botão; o filtro é
  `readers.css:294` (`filter:var(--pdf-dark-filter)` no canvas/img,
  fundo `--pdf-dark-paper` na página).
- Girar: `pdf.mjs:551-558` `toggleRotation()` avança a rotação
  (`pdfPage.rotationNext`, passos de 90°), lembra por caminho, mostra
  toast (`rotateToast`) e re-renderiza; o botão troca de ícone via
  `paintRotationBtn` (pdf.mjs:561-568) preservando foco.
- Sumário: `pdf.mjs:627-647` `outline()` anda no `doc.getOutline()`
  resolvendo destinos (`getDestination`/`getPageIndex`), lista
  `{title,page,depth}` com teto de 40; o popover `.pdf-nav-pop` é
  aberto pelo item do menu Mais opções (nav.mjs:115,
  `popoverOf`) e cada entrada salta via `goto()` (pdf.mjs:648).
- O popover Mais opções fecha no clique fora (documento,
  pdf.mjs:105-110), no Esc com foco de volta (pdf.mjs:111-117) e no
  clique num item, exceto zoom +/− (delegado no popover,
  pdf.mjs:211-218).

## Lado 1.5.3 isolada (b11f15)

Cópia em `~/Library/Caches/summa-nativo/b11f15-prova/ref153`, runtime
isolado, PDF sintético próprio de 24 páginas com `/Outlines` explícito
(Capítulo 1 → p.2 com filho 1.1 → p.3, Capítulo 2 → p.12, Capítulo 3 →
p.21). Gestos por CGEvent/CDP, capturas em
`capturas-prova-b11f15/153-<tema>-*.png` (7 por tema): zoom-tecla
100%→120%→100%, zoom-roda Ctrl+roda, página escura pelo menu e volta,
sumário abrindo com as 4 entradas e salto para a p.12, girar 90° com
toast. Todos conferidos olhando as imagens.

Incidente registrado: na primeira subida da fiel isolada faltou
`LEARNING_DESK_RUNTIME` e o app leu os dados reais do usuário; as
capturas contaminadas foram apagadas, o zoom real voltou a 100% e
nenhum envio de chat ocorreu. Daí em diante o runtime isolado foi
obrigatório nas duas subidas.

## Lado porte Tauri

Corridas completas nos dois temas (build encadeado com a prova e,
depois, reuso da cópia do app em `/tmp/summa-b11f15-prova/`), janela
semeada em x=-250 pelo `janela-limites.json` do runtime descartável.
Marcos da sonda no `desk.log` (iguais nos dois temas):

- `zoom-tecla-ok zoom=120%` → `zoom-tecla-volta-ok zoom=100%` (⌘=);
- `zoom-roda-ok zoom=120%` → `zoom-roda-volta-ok zoom=100%` (Ctrl+roda);
- `escura-ok aria-pressed=true data-state=Ligada` → `escura-volta-ok`
  (página preta invertida na foto, nos dois temas);
- popover do sumário com as 4 entradas do outline e
  `sumario-ok pagina=12` no primeiro ponto tentado da entrada
  Capítulo 2 (dx=16), com foto do depois em 12/24;
- `girar-ok` com título "Girar 90° — orientação atual: 90°", caixa
  da página trocada (592x418) e toast "Orientação: 90°" na foto.

Capturas em `capturas-prova-b11f15/tauri-<tema>-*.png` (7 por tema:
antes, zoom-tecla, zoom-roda, escura, sumario-painel, sumario-depois,
girar), todas abertas e conferidas. As de zoom mostram a barra de
rolagem horizontal em 120% que o antes não tem.

## Bloqueios do porte e correções

1. **Allowlist do modo de prova sem `leitor`** (correção de porte):
   `lado_prova_de` em `src-tauri/src/janela.rs` só aceitava os modos
   conhecidos anteriores, então a sonda do leitor nunca ativava no
   porte. Correção: `"leitor"` entra na lista (8 modos) com o teste
   `lado_prova_sem_env_e_vazio_e_so_os_modos_conhecidos_passam` em
   `src-tauri/src/lib.rs`. Regressão: `cargo test` verde e o novo
   `tests/casca-b11-fatia15.test.mjs`; a assertion da fatia 14 que
   fixava o fim da lista (`"ggb")`) foi ajustada para a lista nova.
2. **Clique HID no WKWebView** (método de prova, sem mudança de
   comportamento do porte): clique direto e `postToPid` entregam só
   `pointerdown`/`mousedown` à webview (medido pelos gravadores
   `evento-*` da sonda); um drag HID de ponto zero no mesmo lugar
   sintetiza a sequência completa. O arnês de prova
   (`scripts/provar-tauri-b11f15.mjs` + `scripts/gestos.swift`, ops
   `ctrlscroll`/`ctrlkey`) usa esse drag-como-clique com repetições
   até o marco da sonda.
3. **Zona morta de tela na faixa das entradas do sumário** (ambiente,
   sem mudança de porte): com a janela em x=-420, os pontos das
   entradas caíam em tela x∈[14,326], y≈309-334, cobertos pelo Dock
   e pela janela do driver Wacom (layer 25, listada por
   `CGWindowListCopyWindowInfo`); os 7 pontos tentados nas entradas
   p.12 e p.2 não entregaram nenhum evento à webview (zero linhas
   `evento-*` no `desk.log`), enquanto o controle na mesma altura
   (tela 780,309) clicou na página. A foto da faixa
   (`tauri-claro-diag-faixa.png`) mostra o Dock sobre o ponto.
   Semear o runtime da prova com x=-250 tirou a faixa da zona morta:
   a entrada p.12 respondeu em dx=16 nos dois temas. A sonda também
   passou a aceitar o salto para a p.2 (entrada Capítulo 1) como
   prova do mesmo gesto, o que não foi necessário.

## Saídas reais

- `npm run verify:fidelidade` — "verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu)".
- `npm test` — 206 tests, 206 pass, 0 fail (rodada após corrigir a
  assertion da fatia 14 e adicionar `casca-b11-fatia15.test.mjs`; a
  primeira rodada falhou só nessa assertion da lista de modos).
- `cargo test` (via `comum/pesado.sh`, `CARGO_TARGET_DIR` pelo symlink
  `~/Library/Caches/summa-nativo/target-tauri`) — 83 passed, 0 failed,
  1 ignored.
- Build macOS assinado (build14) — BUILD-OK; corridas da prova claro
  e escuro com todos os gestos `ok` (saída do arnês: zoom-tecla ok,
  zoom-roda ok, escura ok e volta ok, sumario p.12 dx=16 ok, girar ok).

## Pendências

- Seleção de texto ("Citar" → enviar ao tutor) e anotações em tinta
  seguem `[~]` na PARIDADE, fora do escopo desta fatia.
- Cosmético observado nas primeiras corridas do porte: o chat lateral
  mostrava "Não foi possível abrir o chat lateral: Referência
  inválida" porque o PDF de prova abre por `material/` fora da
  biblioteca; não afeta nenhum gesto do leitor.
- A op `dragativado` de `gestos.swift` e a instrumentação `evento-*`
  da sonda ficam no arnês/shim só para o modo `leitor`; não são
  caminho de produção.
