# RESULTADO B.11 — F4 (revisão de paridade): setup virgem mesmo tamanho/tema/idioma

Data: 2026-12-13. Base: `c60ad77` (após F3 + aceite GeoGebra). Worktree
`/Volumes/Hd 1tb/summa-slices/f4-setup-virgem`, branch
`t3/f4-setup-virgem`.

## O que estava errado (achado F4 da revisão somente-leitura)

O item do Setup estava `[x]` com um "par" duplicado de temas/idiomas
trocados (escuro-en de um lado × claro-pt do outro) e tamanhos de
janela diferentes. Um par assim não prova o item: tema e idioma
precisam ser os mesmos dos dois lados, nos dois temas.

## O que foi feito

- **Fiel** (`scripts/capturar-153-virgem.mjs`, novo): runtime 1.5.3
  isolado (guarda `isolamento-captura.mjs`, user-data-dir temporário),
  semente mínima só com `bounds` 1200×700 no desk.json, locale pt-BR
  forçado por processo (`-AppleLanguages (pt-BR)`), espera o texto
  "Boas-vindas à Summa" via CDP e clica Português + Claro/Escuro no
  seletor do próprio assistente. Nada além do bounds é semeado.
- **Porte** (`scripts/provar-tauri-b6.mjs`, cenário `virgem`): bounds
  1200×700 via `janela-limites.json` (mecanismo F1), idioma pt-BR pela
  semente `estado.json {uiLanguage}` (o `-AppleLanguages` não move o
  WKWebView — medido) e clique de tema por gestos nas frações medidas
  na foto (Claro 0,476/0,513; Escuro 0,525/0,513).
- **1200, não 1100**: o `first-run.css` empilha hero+card em coluna a
  ≤1100px (`@media (max-width:1100px)`); a 1100 o porte perdia a
  coluna do hero (∫ + "Vamos preparar a Summa.") que a fiel mostrava
  (medido nas duas fotos). A 1200 os dois lados mostram o layout em
  linha. Geometria confirmada nos logs dos dois lados (fiel
  `49,50,1200,700`; porte `colocada x=40 y=50 w=1200 h=700`).
- **Ícone da marca quebrado no porte (corrigido nesta fatia)**: a
  barra do assistente referenciava `assets/app-icon/...`, mas só
  existia `integral-light-graphite-128.png` sob
  `casca-real/assets/app-icon/` e nada copiava assets para o
  `publicDir` do Vite — no bundle o ícone aparecia como placeholder
  quebrado nos dois temas, e no escuro também faltava a variante
  `dark-graphite` que o `accent-state.mjs` pede. Correções:
  (1) os outros três variantes de 128px (`dark-graphite`,
  `light-violet`, `dark-violet`) copiados byte-idênticos da fiel
  1.5.3 (MD5 conferidos; o `light-graphite` existente já era
  idêntico); (2) `scripts/copiar-pdfjs.mjs` (passo de cópia do
  prebuild/predev) passou a copiar `casca-real/assets/app-icon/`
  para `public/assets/app-icon/` (+ `.gitignore`). Bundle refeito
  pela trava e par recapturado: ƒ visível nos dois temas dos dois
  lados.

## Veredito por par (fotos conferidas olhando)

Pares 2400×1400 (janela lógica 1200×700) em
`capturas/setup-{153,tauri}-virgem-{claro,escuro}.png`, composites
`setup-par-virgem.png` e `setup-par-virgem-escuro.png`:

- **Claro**: hero ∫ + "Vamos preparar a Summa.", passo 1
  "Boas-vindas à Summa.", Português selecionado, Claro selecionado,
  acento Grafite — iguais dos dois lados.
- **Escuro**: idem em escuro, Escuro selecionado — iguais dos dois
  lados.
- As fotos antigas (`setup-153-virgem.png`, `setup-tauri-virgem.png`,
  o par trocado) foram removidas do repo; ficam no histórico git.

## Limites honestos

- **Título da janela**: porte "Summa" × fiel "Summa — Livre" no
  virgem. É o resíduo do item de título [~] já aberto na PARIDADE
  (dono: orquestradora); não bloqueia o item do Setup, que é sobre o
  assistente.
- O clique de tema do porte usa frações medidas na foto 1200×700
  (mesmo padrão dos demais cenários do harness); se o layout do
  assistente mudar, as frações precisam ser remendidas.
- Nenhuma caixa da PARIDADE mudou nesta fatia: os dois itens do
  Setup já eram `[x]`; o que muda é a prova visual deles, agora com
  par mesmo-tamanho/tema/idioma nos dois temas.

## Provas

Suíte da fatia (worktree `f4-setup-virgem`, bundle refeito pela
trava com os ícones): `npm test` 683/683; `verify:fidelidade` ok,
673 arquivos; `check` ok, 284 arquivos; `test:parity` 3
verificadores ok; `test:proof` ok (77 módulos, 75 artefatos);
`test:tear` 200/200; `cargo test` 272 passed, 1 ignored;
`test:janela` 10/10 (44,2 s) sobre o bundle com MD5
`50d6c26c…` igual antes/depois; `test:atualizador` 3/3 PASS.
Contagem da PARIDADE inalterada: 45 [x] / 10 [~] / 0 [ ].
Suíte completa do merge e CI ×3 registrados no MARCO do ESTADO.
