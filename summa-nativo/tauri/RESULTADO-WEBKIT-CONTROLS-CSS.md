# Controles WebKit restantes (webkit-controls-css) — 15/12/2026

Branch `t3/webkit-controls-css`, base `ceb6e1e` (já com
`recaptura-isolada` mesclada). Auditoria dos controles nativos WebKit ×
Chromium nos dois temas contra a fiel 1.5.3, com correção no shim só
onde houve causa e valor medidos. Artefatos em
`capturas-webkit-controls/` (dumps antes/depois, relatórios
estruturais, PNGs, recortes e `resumo.json`).

## Progresso

- 15/12/2026 — inventário offline sobre os dumps/PNGs existentes
  (`capturas-recaptura-isolada/`, `capturas-altura-linha/`,
  `capturas-prova-b11r3par/`): recortes de Configurações e de Backup
  com ESTILO 0 nos dois temas; duas divergências de controle restando
  (campo de pasta do Backup +12px; checkbox `.mesa-bkp-check` squircle).
- 15/12/2026 — bundle "antes" via trava (script de build direto, que
  chama `comum/pesado.sh` uma vez; embrulhar de novo trava aninhada),
  md5 `06d78e6bb48d691feb5175fbfedd5737`; par Backup recapturado ao
  vivo nos dois temas confirmando 180×192px.
- 15/12/2026 — vermelho→verde: `tests/casca-webkit-controls.test.mjs`
  (3 testes) falhando na base, verde após o shim; `casca.html` pelo
  gerador (2ª passagem: `shim inalterado`).
- 15/12/2026 — dois A/B intermediários medidos e revertidos no
  caminho: `flex-basis:180px` sozinha não moveu o campo (192px);
  sem `min-width:0`/`padding:0` a caixa pintou 20×16px.
- 15/12/2026 — bundle final md5 `95a21c84ea726efdf7761624a81da5ad`;
  recapturas isoladas depois (Backup ×2 temas, prévia do r3par ×2,
  Config-Pastas ×2, Plano ×2) e gates abaixo.

## O que foi corrigido (causa, medida, mudança)

### 1. Campo de pasta do Backup — 180 × 192px

- Medido: despejos travados dos dois temas (recaptura-isolada e os
  deste par, `antes-*-estrutura.json`): o input de texto das linhas
  `.mesa-bkp-row` fecha em **180×30 na fiel × 192×30 no porte**;
  a seção vai de 303 para 315px de largura e o botão seguinte
  desloca 12px. Todo o resto da linha (botão 115px, toggles 40×20,
  números 72px) é idêntico.
- Causa: o autor dá `flex:1;min-width:180px` ao campo
  (`backup-panel-style.mjs`, CSS vendorizado da fiel). Na fiel o
  piso de 180px manda; no WebKit o tamanho intrínseco do input
  passa do piso e alarga a contribuição da linha — nem a base flex
  de 180px moveu a medida (A/B executado, 192px mantidos).
- Mudança (`aplicarEstiloCampoPastaBackup`, escopo
  `#mesa-backup-panel .mesa-bkp-row input[type=text|url]`):
  `max-width:180px` sob `@media (min-width:640px)` — o teto fecha
  a contribuição intrínseca nos 180px da fiel; abaixo de 640px o
  painel vira coluna, a seção estica e o crescimento da fiel fica
  intacto (não medido ao vivo nessa largura; guarda por construção,
  na mesma media do CSS do autor).
- Depois: campo **180×30 nos dois lados e nos dois temas**, seção
  303px nos dois; recorte do diálogo de 21 CAIXA → **6 CAIXA**
  (claro e escuro), restando só a cadeia dy+1/dh−2 do título/nav
  (altura de linha pré-existente, fora dos controles).

### 2. Checkbox `.mesa-bkp-check` do Backup — squircle × quadrada

- Medido nas prévias do r3par dos dois lados, nos dois temas
  (`capturas-prova-b11r3par/*-r3-previa.png`, 12/12): desalinhada,
  a fiel pinta caixa de **13×13px** com recuo de 1px (2dev px) na
  1ª linha do arco (≈ raio 2px), borda rgb(118,118,118) claro /
  rgb(133,133,133) escuro e interior branco / rgb(59,59,59); o
  porte pintava squircle (recuo de 2,5px/5dev na 1ª linha, borda
  rgb(62,62,62) no claro). Mesma causa e mesmos valores da checkbox
  do Plano já corrigida (`comparador-erro-raio-2`).
- Causa: o autor só declara
  `.mesa-bkp-check input{accent-color:var(--primary)}` (sem
  appearance) — a pintura é a do UA de cada motor.
- Mudança (`aplicarEstiloCheckboxBackup`, escopo
  `#mesa-backup-panel .mesa-bkp-check>input[type=checkbox]`):
  `appearance:none`, caixa de 13px com raio 2px (valores medidos
  acima), interior `--raised`, borda
  `light-dark(rgb(118,118,118),rgb(133,133,133))`; a primeira
  versão pintou **20×16px** (mínimo automático de item flex +
  padding de diálogo vencendo o `width`) e ganhou
  `min-width:0;min-height:0;padding:0;box-sizing:border-box`;
  marcada com `background/border-color:var(--accent-fill)` —
  `--primary` do autor é `var(--accent-fill)` — e marca
  redesenhada nos mesmos valores da do Plano, escalada de 14px
  para 13px. Custo computado: `appearance:none` × `auto` da fiel
  nessas caixas (o mecanismo; o comparador vai acusar ESTILO de
  appearance nelas em pares da prévia).
- Depois (prévias recapturadas dos dois temas,
  `depois-porte-r3previa-*.png` + recortes `crop-checkbox-*`):
  caixa de **13×13px (26dev)** com recuo de 2dev na 1ª linha =
  fiel, mesma borda/interior nos dois temas. Lacuna declarada:
  nenhuma foto tem a caixa **marcada** (o fluxo r3par não clica
  nela); preenchimento é o token do autor e a marca vem da
  correção medida do Plano (mesmo widget, mesmo token).

## Inventário auditado sem correção (o que era motor ou já estava igual)

- **Toggles/switches** (`.set-check`, `appearance:none` do autor):
  computado igual (recorte de Pastas com ESTILO 0 depois); pintura
  igual no perfil de pixels (trilho rgb(198) fiel × rgb(197) porte,
  botão branco de 26dev dos dois lados; 1 unidade de arredondamento).
- **Selects das Configurações** (`.set-select`, `appearance:none` +
  ícone SVG irmão): retângulo e computado iguais
  (ex.: 720×30 nos dois lados em Pastas, salvo a deriva de linha
  abaixo); chevron é SVG do autor.
- **Selects de diálogo** (`appearance:none` + chevron SVG em
  `dialogs.css`): Estatísticas 147×30 dos dois lados (dx=1);
  "Observação" do editorpar igual a olho nas fotos pareadas.
- **`.pdf-select`** (`field-sizing:content`): funciona no WebKit
  atual — largura ao conteúdo nas fotos dos dois lados (faixa do
  material "sintetico-1000.pdf ∨" estreita nos dois lados).
- **Radios**: não há `input[type=radio]` no renderer (só botões
  `role=radio` autorais e a regra dormente
  `.set-check input[type=radio]` no CSS da fiel).
- **Inputs number**: "p." e campos 24/30/10 já suprimidos pelo shim
  (revalidados: sem setas dos dois lados nos dois temas);
  `.pdf-printed` usa a regra da própria fiel
  (`pdf-reader-qol.css`), que vale nos dois motores.
- **Inputs date** (Estatísticas, período personalizado): ficam
  escondidos atrás do segmento — o harness não clica o segmento,
  então não foram medidos ao vivo; lido no CSS que a regra de
  altura 30px de `dialogs.css` não inclui `date`. Lacuna, sem CSS.
- **Inputs search** (busca das Configurações e filtros): vazios
  nas fotos; o botão cancelar nativo com texto não foi fotografado
  por nenhum harness — sem medida, sem regra.
- **Textarea/alça**: override prévio revalidado nas fotos do Plano
  depois (alça visível no canto, sem regressão); `resize:none`
  não renderiza o pseudo nos dois motores.
- **Botões/campos `appearance:auto` (residual de motor, com
  número)**: botão Salvar das Configurações com computado
  **4px/auto igual dos dois lados** (retângulo idêntico
  [1070,680,72,40] no claro), mas o arco pintado do porte abre
  mais: recuo da 1ª linha **4dev px na fiel × 7dev px no porte** e
  reta na linha 4 × linha 6 (crop 2×) — ~1–1,5px CSS, mesma ordem
  do residual já registrado em `comparador-erro-raio-2` (lá o A/B
  com `appearance:none` mudou zero na pintura e foi revertido).
  Sem override: afastar o computado do da fiel seria pior.
- **Foco/anéis**: regras `:focus-visible` do autor iguais nos
  recortes (ESTILO 0); anel/tooltip do × é estado de captura do
  harness (o SOBRA "Fechar" do escuro antes não se repetiu depois).
- **Scrollbar**: o corpo das Configurações reserva dx=−1
  (seção em x=373 porte × 374 fiel); `::-webkit-scrollbar{width}`
  é inerte na WKWebView (medido na fatia irmã config-g4-layout).
  Residual de motor, sem CSS.
- **Progress** (`.livros-barra`, setup): pseudos
  `::-webkit-progress-*` do autor nos dois motores; sem
  divergência medida.
- **Deriva de caixa (CAIXA) nas seções de Configurações**: o
  recorte de Pastas depois fecha em **66 CAIXA / 0 ESTILO nos dois
  temas**, idêntico à recaptura-isolada — é a deriva de
  `line-height: normal` da fatia irmã `config-g4-layout`
  (`9e9904c`, **não mesclada nesta base** `ceb6e1e`: conferido por
  `git merge-base --is-ancestor`), não duplicada aqui.

## Revalidação das correções anteriores

- Checkbox do Plano: par claro/escuro recapturado depois
  (`depois-*-plano-*.png`, lidos) — quadrada marcada e desmarcada.
- Spinner do Backup e do "p.": regra intacta (teste estrutural) e
  fotos do Backup depois sem setas dos dois lados, nos dois temas.
- Alça, line-heights (Matérias/Próximos/Leitor/Estatísticas),
  paleta e Pastas: testes adjacentes verdes (abaixo) e recorte de
  Pastas depois idêntico ao da recaptura-isolada (66 CAIXA, ESTILO 0).

## Provas

- Testes: `tests/casca-webkit-controls.test.mjs` novo (3 testes,
  vermelho na base → verde); adjacentes + guardas:
  `node --test tests/guardas-ci.test.mjs
  tests/casca-webkit-controls.test.mjs tests/casca-estrutural.test.mjs
  tests/casca-config.test.mjs tests/casca-shim.test.mjs
  tests/casca-materias-2px.test.mjs
  tests/casca-fix-pastas-fixture.test.mjs` → **88 pass, 0 fail**.
- `npm run check` → `check: sintaxe ok em 334 arquivos.`
- `npm run verify:fidelidade` →
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3`.
- Recapturas isoladas (`lancarAppIsolado` via harnesses b6/g4/b7/
  r3par, semente sintética pt-BR "Estudo (B.1)", estado travado,
  bundle próprio em `casca-webkit-prova/` — nunca `/Applications`):
  Backup claro/escuro antes/depois, prévia do r3par depois ×2,
  Config-Pastas depois ×2, Plano depois ×2. Números em
  `capturas-webkit-controls/resumo.json` e nos `.txt` estruturais.
  Uma corrida do porte em Pastas-escuro saiu sem o diálogo (gesto
  perdido) e foi repetida; o dump válido é o da repetição.
- Limpeza: bases próprias (`casca-webkit-prova/` e os `iso-*` das
  corridas desta fatia) removidas; nenhum app iniciado ficou vivo
  (os `opencode serve` da máquina são de outros processos e não
  foram tocados); `capturas-prova-b11r3par/` restaurada após as
  fotos do r3par (as cópias estão em `capturas-webkit-controls/`).
- Disco no fim: `df -k /` = 53.727.976 KiB livres (≥ 28.311.896).
- Commit local na branch, sem push e sem trailer; o hash vai na
  mensagem de entrega (não cabe dentro do próprio commit).

## Lacunas declaradas

- Checkbox do Backup **marcada** sem medida direta (token do autor
  + marca do Plano, acima); checkbox desabilitada idem.
- Inputs `type=date` das Estatísticas e `type=search` com texto:
  não fotografados pelos harnesses atuais; inventariados do CSS.
- Campo de pasta abaixo de 640px: comportamento preservado por
  construção (guarda de media), não medido ao vivo.
- Arco de raio ~1–1,5px CSS maior no WebKit em `appearance:auto`
  e reserva de scrollbar dx=−1: residuais de motor, com número.
- Deriva CAIXA de 66 em Pastas: fatia irmã `config-g4-layout`
  ainda não mesclada nesta base.
- Fundo (mesa atrás dos diálogos) segue divergindo no comparador
  cheio como antes; os vereditos são dos recortes declarados.
