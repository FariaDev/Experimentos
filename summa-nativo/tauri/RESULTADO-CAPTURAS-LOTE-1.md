# RESULTADO — capturas-lote-1: Lote 1 fiel×porte (7 telas × 2 temas)

Data 2026-12-19. Worktree `/Volumes/Hd 1tb/summa-slices/capturas-lote-1`, branch `t3/capturas-lote-1`, base `c0b4dfdb`.
Sem subagentes, sem dados reais/credencial; nada em `casca-real/` (`src`/shim), `casca.html`, Rust, allowlist, workflow, PARIDADE/ESTADO (sem flip). Só `scripts/par-telas/*`, `tests/*.test.mjs` e este relatório.

## SHA / CI
- **Código/testes:** `eea3b750d40cc03ba31b7f3d5799c89c8cbd94f6` — run `50501951755` (`summa-nativo-tauri-builds`), `headSha` conferido, `conclusion: success` (9/9 jobs: confirmar SHA, checagem rápida ×3 SOs, testes ×3 SOs, dois monitores Linux, notificação Linux; sem instaladores/Mac suite). Este relatório vai em commit próprio `[skip ci]`.

## Build de prova e comando (em `summa-nativo/tauri`, 1 execução por vez)
- O cache `~/Library/Caches/summa-nativo/casca-relogio-prova/Summa.app` (worktree do Tutor, base 7d55a25d) embute `env!("CARGO_MANIFEST_DIR")/../testes-fakes/fake-opencode.mjs` (`src-tauri/src/tutor.rs:21-29`): o fake do Tutor é pré-Lote G e ignora `connections` → porte ficava "Não conectado".
- Build novo deste HEAD via `SUMMA_TAURI_FEATURES=prova-relogio sh scripts/build-macos-assinado.sh` (+`comum/pesado.sh`), `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`, `CARGO_TARGET_DIR=/Volumes/Hd 1tb/summa-slices/orq5/target-agentes` (log `logs/build-prova-relogio.log`).
- `export SUMMA153_REF_DESK=/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153`
  `export SUMMA_PORTE_BIN=/Volumes/Hd 1tb/summa-slices/orq5/target-agentes/release/bundle/macos/Summa.app/Contents/MacOS/summa-nativo-tauri` (2× `SUMMA_NATIVO_RELOGIO_PROVA`; fake embutido = este worktree, com `connections`)
  `node scripts/capturar-par-tela.mjs <tela> <claro|escuro>`
- Artefatos (fora do repo): `/Volumes/Hd 1tb/summa-slices/orq5/capturas-lote-1-artefatos/capturas-prova-altura-linha/<tela>-<tema>-{fiel,porte,porte-renorm}.{json,png}`, `-estrutural.txt`, `-estado.json`; logs `.../logs/<tela>-<tema>.log`.

## Tabela — 7 telas × 2 temas (execução final, build HEAD)
| tela | tema | exit | estado/valido | hash | falhas (classes) |
|---|---|---|---|---|---|
| caderno-vazio | claro | 0 | valido=true | `53c89a69…` (todos) | 0 falhas / 0 avisos |
| caderno-vazio | escuro | 0 | valido=true | `53c89a69…` (todos) | 0 falhas / 0 avisos |
| backup-restaurar | claro | 0 | valido=true | `ae695ad0…` (todos) | 0 falhas / 0 avisos |
| backup-restaurar | escuro | 0 | valido=true | `ae695ad0…` (todos) | 0 falhas / 0 avisos |
| backup-previa | claro | 1 PAR RECUSADO | valido=true | `ae695ad0…` (todos) | 41: 30 CAIXA, 10 ESTILO, 1 TEXTO |
| backup-previa | escuro | 1 PAR RECUSADO | valido=true | `ae695ad0…` (todos) | 41: 30 CAIXA, 10 ESTILO, 1 TEXTO |
| backup-compartilhar | claro | 1 PAR RECUSADO | valido=true | `ae695ad0…` (todos) | 8: 8 ESTILO |
| backup-compartilhar | escuro | 1 PAR RECUSADO | valido=true | `ae695ad0…` (todos) | 9: 9 ESTILO |
| backup | claro | 1 PAR RECUSADO | valido=true | `ae695ad0…` (todos) | 47: 31 CAIXA, 8 ESTILO, 4 FALTA, 4 SOBRA |
| backup | escuro | 1 PAR RECUSADO | valido=true | `ae695ad0…` (todos) | 47: 31 CAIXA, 8 ESTILO, 4 FALTA, 4 SOBRA |
| materias-cofre | claro | 1 PAR INVÁLIDO | validadores OK; valido=false | decl `bc6ea0ff…`, fiel `2fb945ba…`, porte `c8a22c72…`; `divergenciaBoot=[]` | — (para antes do comparador) |
| materias-cofre | escuro | 1 PAR INVÁLIDO | validadores OK; valido=false | idem claro | — |
| opencode-provedores-conectado | claro | 1 PAR INVÁLIDO | validadores OK ("Conectado"×2); valido=false | decl=porte `b155975f…`, fiel `f316e976…`; `divergenciaBoot=[]` | — |
| opencode-provedores-conectado | escuro | 1 PAR INVÁLIDO | validadores OK ("Conectado"×2); valido=false | idem claro | — |

Hashes completos: caderno-vazio `53c89a699092930986485574f2ceb4ccebc23002ad6bc4e763daa7556f37d2c7`; backup* `ae695ad0f60c6b55f00be4e166c470ed265392070c1cac100339e995d5a76561`; materias-cofre decl `bc6ea0ffe46039258d3548190a276ddc764e067213f43d0d228abe19fe79f224`, fiel `2fb945ba60b26ce48be5e20bf4333c4afb76655d78cc21cf60093f323f4304ce`, porte `c8a22c7259ae9c32c1c3be76e036d1fcf1a4a8342eb819b5c56d7bb5161868b6`; opencode-conectado decl=porte `b155975f040533b577e4a2590564b30ab1ca8d7698676b15eff75bb45b2f308c`, fiel `f316e97689450169e430a899df4e2612bbb0f69ed788d0aac6fcefec470070e4`.

## Achados / DECISÃO (produto/shim/motor/comparador — nada consertado no app/shim)
1. **backup-previa (2 temas, 41 falhas):**
   - 30 CAIXA: largura 2 px menor no porte (cadeia `503×501` em `section:nth-of-type(2)`/prévia) quando `.mesa-bkp-body` passa a rolar com a prévia aberta: barra vertical Chromium 11 px × WebKit 13 px; CSS idêntico `desk/src/backup-panel-style.mjs:16` (`overflow:auto`; antes da prévia 514×514 nos dois). Divergência de motor, não de app/shim.
   - 9 ESTILO: checkbox nativo `#mesa-bkp-remap`: fiel `appearance:auto`, sem borda, raio `0`, bg `rgb(255,255,255)`/`rgb(22,22,22)`; porte `appearance:none`, borda `1px solid`, raio `2px`, bg `rgb(48,48,48)`/`rgb(230,230,230)`. CSS idêntico `.mesa-bkp .mesa-bkp-check input{...accent-color...}` (`desk/src/backup-panel-style.mjs:41-42`; `casca-real/src` byte-idêntico) — UA WebKit × Chromium.
   - 1 ESTILO: `border-top-color` do botão da prévia: fiel `oklab(0.758381 0.0860473 0.04446)` × porte `oklab(0.75838 0.086017 0.044444)` (claro); `oklab(0.467784 0.0763618 0.040829)` × `oklab(0.467782 0.076344 0.040819)` (escuro) — precisão de cor entre motores.
   - 1 TEXTO: `details>code` com destino `…/iso-altura-linha-<tela>-fiel-…/runtime` cortado em 120 chars no despejo (`casca-real/shim-boot.mjs`, `textoProprio: slice(0,120)`) antes de `/runtime`; `normalizarColecao` (`scripts/estrutural.mjs`) não substitui a base truncada — prefixo exibido é igual. Artefato do comparador/critério, não produto.
2. **backup-compartilhar (claro 8 / escuro 9 ESTILO):** mesmo checkbox nativo `#mesa-bkp-conv` (fiel `appearance:auto`/sem borda/raio 0 × porte `appearance:none`/`1px solid`/raio `2.5px`; claro borda `rgb(22,22,22)`×`rgb(118,118,118)`; escuro + bg `rgb(22,22,22)`×`rgb(59,59,59)`). CSS idêntico (`backup-panel-style.mjs:41-42`).
3. **backup (2 temas, 47 falhas):** corte Git deliberado (18/12). O fiel emite `section:nth-of-type(1)>label:nth-of-type(2)` "Versionar no Git" + `div:nth-of-type(3)` oculto (24+12=36 px); o porte poda (`casca-real/corte-git-backup.mjs` `podarControlesGitBackup`). A isenção `isencaoComparadorFiel` (só rótulo + `#mesa-bkp-git`) remove as 2 linhas, mas `nth-of-type` segue contando o DOM: "Fazer backup agora" fiel `div4`×porte `div3` e status fiel `div5`×porte `div4` → 4 FALTA-NO-PORTE + 4 SOBRA-NO-PORTE (`Último: 14/12/2026, <HORA> (hoje)` já igual); diálogo 569×533 px centrado (y +18) → 31 CAIXA; 8 ESTILO alinham `div4` fiel (vazio) × status do porte (bg/borda/raio 8). DECISÃO: estender isenção/critério (reindexar ou tolerar o corte) ou aceitar; não alterado.
4. **materias-cofre (2 temas, PAR INVÁLIDO):** semente `stats:false` (`scripts/estado-travado/nucleo.mjs:592`): declarado/porte sem cronômetro (`running:false, courseId:'', startedAt:0`); no boot o fiel cria `study-stats.json` com `running:true, courseId:'curso-b1', startedAt:1797260400000` (e `beats`/`lifecycle`) → hash fiel ≠ declarado ≠ porte. Mesma classe do fix não mesclado do Tutor `f608ddf7` (`estudoStats:'iniciado-congelado'`, `mesa-limpa`). DECISÃO: semente de `study-stats` iniciado/congelado em `nucleo.mjs` (fora de `scripts/par-telas/*`; não corrigido). Com os validadores OK, as abas `Física I` e `Estudo (B.1)` ficaram visíveis nos dois lados.
5. **opencode-provedores-conectado (2 temas, PAR INVÁLIDO):** validadores OK nos 2 lados ("Conectado"×2, 0 "Entrar", fake `connections` lido do build novo); semente `opencode-host` `stats:'vazio'` (`nucleo.mjs:606`): declarado/porte ociosos, fiel no boot liga `running:true, courseId:'curso-b1', startedAt:1797260400000` → `hashPorte=hashDeclarado` (`b155975f…`), `hashFiel` `f316e976…`. Mesmo DECISÃO do item 4.

## Mudanças de harness/testes (só `scripts/par-telas/*`; citações 1.5.3; vermelho→verde)
- `backup-apoio.mjs` (`abrirPainelBackupFiel`) e `backup.mjs` (`fiel`): `congelarDataFiel(cdp)` no início — `formatWhen(iso, now = new Date())` (`desk/src/backup-panel.mjs:63`) usa o relógio real no fiel e o porte roda com `SUMMA_NATIVO_RELOGIO_PROVA`. Antes: `fiel="14/12/2026, <HORA> (há 4 dias)"` × `porte="…(hoje)"` e `(há 6 dias)`×`(ontem)`; depois: `(hoje)`/`(ontem)` iguais. `backup-restaurar` foi 2→0 falhas (exit 0) nos 2 temas; `backup-previa` caiu 44→41 (removeu os 3 TEXTO de data).
- `materias-cofre.mjs`: `opcoesEstado.bounds={x:40,y:50,width:1220,height:700}` — `nucleo.mjs:106` (`BOUNDS_PADRAO` 1100×700) + `desk/src/header-tabs.mjs:138-147` (`TABS_COMPACT_MAX=1100`; `window.innerWidth<=1100` compacta) + `desk/src/header.css:45-49` (compact esconde abas de matéria e mostra `#course-menu`); 1220 cabe na área útil (NSScreen 1280×832; visibleFrame 49,0,1231,803). Validador fiel ao zero: `#review-tab` `role=tab` com aria-label/title `Abrir o Caderno de revisão` (`desk/src/generated/tabsview.core.js:429-431`; `pt-BR.json:3004` `tabs.review.title.none`) e nenhum `#review-count` visível (`desk/src/conversations-dividers.css:63-65`; recusa rótulo com contagem/selo "Caderno 1"). A validação antiga exigia `#review-count` "0" visível, impossível na 1.5.3 (é `display:none` no zero).
- Testes: `tests/backup-recaptura.test.mjs` (+1 caso: as 4 telas congelam `Date.now`/`new Date()`); `tests/materias-cofre-estado.test.mjs` (bounds>1100 gravados nos 2 lados; validador fiel ao zero + negativos). **Vermelho** (`logs/test-vermelho-harness.log`): `tests 20 / fail 3` — `backup: Date.now da fiel 1797689934802; esperado o instante congelado 1797260400000 do porte`; `opcoesEstado.bounds=null; esperado largura > 1100 para o cabeçalho não compactar (header-tabs.mjs:138-147 TABS_COMPACT_MAX=1100)`; `recebido contagem do Caderno null; esperado "0" (sem selo "Caderno 1")`. **Verde** (`logs/test-verde-harness.log`): `tests 20 / pass 20 / fail 0`.

## Gates (em `summa-nativo/tauri`)
- `git diff --check` → exit 0.
- `npm run check` → `check: sintaxe ok em 684 arquivos.`; `guarda-sementes: ok — … 57 entrada(s) na allowlist conferem; 199 declarações no módulo travado.`
- `npm test` → `tests 2045 / suites 9 / pass 2042 / fail 0 / cancelled 0 / skipped 3 / todo 0` (exit 0).
- `npm run verify:fidelidade` → `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm run test:tear` → `PASS test lateral-entrega (tests/tear-lateral.tear.ts) — 200/200 passed, 0 failed (2400 steps)`.
- **Diff do app (sem `casca.html`): vazio** (0 arquivos em `casca-real/`, `casca.html`, `src-tauri/`); só `scripts/par-telas/{backup-apoio,backup,materias-cofre}.mjs`, `tests/{backup-recaptura,materias-cofre-estado}.test.mjs` e este relatório.

## Limpeza / integridade
- Bases `~/Library/Caches/summa-nativo/iso-altura-linha-*` dos 7 nomes removidas (0 restantes); nenhum processo do runner sobrevivente (PIDs próprios encerrados por `derrubarArvore`); artefatos só em `orq5/capturas-lote-1-artefatos/`.
- `auth.json` md5 `88d48f1bcb067fe661e242ef3cfeadf4` inalterado; `opencode.db` mudou de md5/mtime por dois `opencode serve` reais pré-existentes (PIDs 27840/90596, desde 07/12) que o mantêm aberto — capturas isoladas (HOME/XDG/user-data próprios) não o tocaram.

## Lacunas
- `materias-cofre` e `opencode-provedores-conectado` aguardam DECISÃO da semente (`study-stats` iniciado/congelado em `nucleo.mjs`, como `f608ddf7`); o harness atual já valida os dois lados.
- `backup-previa`/`backup-compartilhar`/`backup`: achados de motor/UA/corte Git/comparador acima aguardam DECISÃO (nenhum critério/tolerância/isenção alterado).
- `backup`: confirmar/aplicar/exportar/importar nativos (pickers) seguem fora do runner (lacuna de desenho).
- Outras telas `opencode-host` (chip/popover/provedores) herdam o bloqueio de `study-stats` e precisam do build de prova novo (fake embutido).
