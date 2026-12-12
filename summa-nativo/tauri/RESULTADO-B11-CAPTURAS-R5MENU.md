# B.11 — par visual do menu no locale do sistema (R5)

Fatia de capturas sobre a base `21defa6`. Fecha a pendência visual
registrada em `RESULTADO-B11-R5.md` (§Capturas: "par mesmo-tamanho não
produzido") e no item do menu nativo do `fase-1/PARIDADE.md`: com o
locale do sistema em inglês, os dois lados mostram a interface e o menu
em inglês, nos dois temas, em fotos de mesmo tamanho conferidas uma a
uma olhando.

## Veredito

**Par produzido dos dois lados, nos dois temas, pela via do locale do
sistema** — sem `--lang`, sem `LEARNING_DESK_LOCALE` e sem `?lang=`
(os atalhos de harness da fatia R5). Nenhum produto foi tocado: só
roteiros de captura novos, fotos e este relatório.

## Como o locale foi forçado e provado

Máquina: `defaults read -g AppleLanguages` = `(en-BR, pt-BR)`,
`AppleLocale en_BR` — o sistema já é inglês. A força por-processo (a
mesma nos dois lados) foi a preferência de idioma do macOS:

- argv `-AppleLanguages (en-US)` no spawn do binário;
- env `LANG=en_US.UTF-8`.

Semente virgem nos dois lados (sem `uiLanguage` salvo), via
`scripts/isolamento-captura.mjs` (`--user-data-dir` temporário,
HOME/TMPDIR sintéticos; guarda sobre o DOM via CDP na fiel e sobre os
JSONs da semente no porte — matéria sintética "Curso B11 R5" exigida
antes da primeira foto nos dois lados). Nenhuma foto mostra pasta real
do usuário; o único tropeço (1ª rodada escura da fiel, foto do menu na
área de trabalho) foi sobrescrito pela recaptura e o roteiro ganhou
reativação do app logo antes do clique.

Prova do idioma resolvido:

- **Fiel** (`capturas-prova-b11r5menu/153-<tema>-en-idioma.json`, lida
  via CDP antes das fotos, nos dois temas):
  `navigatorLanguage "en-US"`, `languageGet {ui:"en", tutor:"follow",
  chosen:false}` — virgem resolvendo `en` pelo sistema, como no probe
  do R5.
- **Porte**: o bundle não tem linha de log com o `ui` resolvido
  (`languageGet` não é registrado no `desk.log` — 0 ocorrências). A
  cadeia de prova é: semente virgem conferida antes do spawn e
  re-lida depois (`estado.json` pós-boot com `uiLanguage`
  vazio/não-escolhido, 0 menções a `?lang=` no log), boot com
  `REAL desk.menuNativo "sincronizado accelerators=6 conferir=true"`
  no `desk.log` dos dois temas (`tauri-<tema>-en-desklog.txt`), fotos
  da faixa/janela/menu em inglês, e o teste de integração do R5
  (`tests/casca-b11-r5.test.mjs`, na suíte verde abaixo) provando
  virgem + `navigator en-US` → pedidos de menu EN.

## Fiel × porte (arquivo:linha)

| Peça | Fiel 1.5.3 | Porte |
| --- | --- | --- |
| Locale do sistema | `desk/main.cjs:329` `LEARNING_DESK_LOCALE \|\| app.getLocale() \|\| Intl…` — sem a env, vale o `app.getLocale()` do Chromium, que lê o `-AppleLanguages` do processo | `casca-real/shim-boot.mjs:69-72` `navigator.language` da webview (o WKWebView lê o mesmo `-AppleLanguages`); `?lang=` válido assume o papel em `shim-boot.mjs:69` |
| Resolução | `desk/language-host.cjs:42` `resolveUi(storedUi, systemLocale)`; ponte `desk/preload.cjs:393` `languageGet` | `casca-real/config-shim.mjs` (`idiomaDoLocaleSistema`, `shim-boot.mjs:29`); `languageGet` em `config-metodos.mjs:390` |
| Rótulos do menu | `desk/desk-menu.cjs` `buildMenu()` com `t('menu.*')` | `casca-real/shim-boot.mjs:239` `ROTULOS_MENU_EN`, pedidos em `sincronizarMenuNativo` (`shim-boot.mjs:327-346`) e montados em `src-tauri/src/menu.rs:268` `casca_menu_atualizar` |
| Salvo no redirect | host lê `desk.json` direto | `src/main.js:34` (`idiomaSalvo` → `?lang=`; virgem não ganha `?lang=`); Rust `lib.rs:191` `idioma_salvo_do_estado` — inalterado |

## Capturas (`capturas-prova-b11r5menu/`)

Roteiros: `scripts/capturar-153-b11r5menu.mjs` (fiel) e
`scripts/provar-tauri-b11r5menu.mjs` (porte). Bounds semeados
1191×763 em 69,49 dos dois lados; o roteiro confere o tamanho de cada
PNG por dentro (`dimensoesPng`) e aborta se divergir.

| Foto | Fiel | Porte |
| --- | --- | --- |
| Janela cheia (`-l<id>`) | `153-<claro\|escuro>-en-janela.png` **2382×1526** | `tauri-<claro\|escuro>-en-janela.png` **2382×1526** |
| Menu Study aberto (região fixa `-R150,28,500,240`) | `153-<tema>-en-menu.png` **1000×480** | `tauri-<tema>-en-menu.png` **1000×480** |
| Faixa da barra de menus | `153-<tema>-en-faixa.png` 1520×68 | `tauri-<tema>-en-faixa.png` 1520×68 |

Conferido olhando, foto a foto (os 12 PNGs foram abertos):

- Menu aberto nos dois lados e temas: `Check Xournal++`,
  `Check GeoGebra`, `Toggle tutor`, `Stop` — legíveis, em inglês.
- Faixa nos dois lados: `Edit / Study / View / Window / Help` em
  inglês. O centro do `Study` foi medido na faixa (projeção de tinta):
  fiel 212 pt (clique do roteiro), porte 263 pt (o título do app é
  mais longo e empurra os itens).
- Janelas: abas e chrome em inglês dos dois lados
  (Explore/Notebook/GeoGebra/Books/Plan, Ask here/Ask…, Search…).

## Limites e divergências honestos

1. **Título do app na barra**: fiel isolada sai como `Electron` (nome
   do binário — artefato já registrado no R5); porte sai como
   `Summa Nativo Tauri` (product name). Os itens seguintes coincidem
   em texto; só a posição muda.
2. **Accelerator do Check Xournal++**: fiel `⇧⌘C`, porte `⌘J` (mapa
   padrão da B.9 — fora desta fatia, que não toca produto). Os
   rótulos coincidem; os accelerators não.
3. **Conteúdo da janela além do menu**: diferenças de semente dos dois
   lados que não são de locale — porte mostra cabeçalho "Conversa 1"
   (fiel: "Session from 12/12, …"), selo `1` no Notebook e o texto
   "Plan · now: Fazer o exercício 1.2 (f(3))" da semente sintética do
   planner. O par desta fatia é o menu/locale; essas diferenças são
   de conteúdo semeado, registradas para não virarem surpresa.
4. **Bundle do porte**: o do cache compartilhado
   (`target-tauri/release/bundle/macos`, build de 12/12 11:23, logo
   após o regen `a837481` da `casca.html`), recopiado para a área de
   prova. Nenhum rebuild foi preciso: o comportamento virgem-em-inglês
   está na foto. Se um rebuild futuro mudar o mapa de accelerators,
   o limite nº 2 precisa de reavaliação.
5. GUI Win/Linux não exercitado (só macOS); suítes `bundle`,
   `test:janela` e `test:atualizador` não rodadas (instrução da
   fatia).

## Suítes (saídas reais, 2026-12-12)

- `npm test`: **539/539 pass, 0 fail** (exit 0).
- `npm run verify:fidelidade`: **ok — 673 arquivos** conferem com
  `desk/src` v1.5.3 (exit 0).
- `npm run check`: **sintaxe ok em 233 arquivos** (exit 0).
- Sem Cargo: nenhum Rust tocado.
