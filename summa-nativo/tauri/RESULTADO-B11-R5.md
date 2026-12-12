# B.11 — R5: menu i18n (retradução) + probe do idioma virgem

Fatia sobre a base `b7e3e48` (R1 + recaptura seleção/tinta mesclados).
Fecha os dois lados do achado R5 da revisão geral
(`tauri/REVISAO-GERAL-B11.md:95-111`) e do candidato registrado no
`fase-1/ESTADO.md` (default de idioma virgem).

## Veredito do probe (antes de mexer)

**Diverge de verdade — e é visível numa máquina en-US.** Não é só o
caminho de teste: nesta máquina (`AppleLocale en_BR`, primeira língua
`en-BR`) a fiel virgem resolve `en` e o porte virgem resolvia `pt-BR`,
na tela e no menu. O probe de código real (host + menu fiéis contra a
fábrica de config do porte com a fiação atual do shim) deu:

Fiel 1.5.3 (`desk/language-host.cjs` + `desk/desk-menu.cjs`, Menu fake
capturando o template; saída integral no probe da fatia):

- virgem + sistema `en-US` → `{ui:'en', chosen:false}`, menu
  `Edit/Study/View/Window/Help`, app `About Summa…Quit Summa`.
- virgem + sistema `pt-BR` → `{ui:'pt-BR', chosen:false}`, menu
  `Editar/Estudar/Visualizar/Janela/Ajuda`, app `Sobre a Summa…Sair da Summa`.
- virgem + sistema `''` → `en` (`fromSystem`: não-pt vira en).
- salvo `en` (sistema pt) → `en`, `chosen:true`; salvo `pt-BR`
  (sistema en) → `pt-BR`, `chosen:true` — salvo sempre vence.
- salvo `'fr'` (sistema en-US) → `en`, `chosen:false` (inválido vira
  não-escolhido, via `storedUi`).
- `language-set {ui:'en'}` sobre virgem pt → retorno `en` e o template
  do menu reconstruído **na hora** em inglês (`onChange → buildMenu`).

Porte antes (boot `shim-boot.mjs:42` `lang==='en'?'en':'pt-BR'` +
`config-metodos.mjs` com `idiomaAtual`/`definirIdioma` do shim):

- virgem sem `?lang=` → `pt-BR` sempre (nenhum seam de locale: o único
  `navigator` do shim era `platform` para a barra de título).
- virgem com `?lang=en` → `en` (só o caminho de harness/redirect).
- salvo `'fr'` → `{ui:'fr', tutor:'fr', chosen:true}` (salvo cru).
- `languageSet {ui:'en'}` → atualizava a variável de boot, mas **nunca**
  chamava a sincronização do menu (o menu só retraduzia em
  `saveConfig`/`setKeymap`/reboot). Confirmado: `config-metodos.mjs`
  não tinha nenhuma referência a `sincronizarMenuNativo`.

GUI de conferência (fiel isolada, semente virgem sem `uiLanguage`):
`--lang=en` + `LEARNING_DESK_LOCALE=en-US` → janela em inglês
(Explore/Notebook/Search…/Ask…) e menu `Study` aberto com
`Check Xournal++ / Check GeoGebra / Toggle tutor / Stop`;
`--lang=pt-BR` → janela e menu em português nos dois temas
(`capturas-prova-b11r5/`, ver abaixo). O porte pós-correção está provado
em GUI só no comportamento via teste de integração do shim real (abaixo);
a foto do porte exige rebuild de bundle, fora desta fatia.

## Fiel × porte (arquivo:linha)

| Peça | Fiel 1.5.3 | Porte (depois) |
| --- | --- | --- |
| Resolução do idioma | `language.core.js:71-86` `storedUi`+`resolveUi`; `language-host.cjs:42` `ui()` | `casca-real/config-shim.mjs:47-75` (espelho puro); `config-metodos.mjs:154` `idiomaResolvido` |
| Locale do sistema | `desk/main.cjs:329` `LEARNING_DESK_LOCALE \|\| app.getLocale() \|\| Intl…` | `shim-boot.mjs:49-53` `navigator.language` da webview (ou `?lang=` válido); dep `idiomaSistema` em `shim-boot.mjs:977` |
| Troca de idioma | `language-host.cjs:52-67` `change()` → `onChange`; `main.cjs:330` `onChange: () => buildMenu()` | `config-metodos.mjs:377` `deps.aoTrocarIdioma(resolvido)`; `shim-boot.mjs:978` → `sincronizarMenuNativo` |
| Rótulos do menu | `desk-menu.cjs:71-101` `buildMenu()` com `languageHost.t('menu.*')`; catálogos `src/locales/{pt-BR,en}.json` | `shim-boot.mjs:205-214` `sincronizarMenuNativo` (rótulos de `languageGet().ui`, tabelas PT/EN conferidas com os catálogos); Rust `src-tauri/src/menu.rs:121` monta |
| Salvo no redirect | host lê `desk.json` direto | `src/main.js:34` (`idiomaSalvo` → `?lang=`); Rust `lib.rs:147-152` `idioma_salvo_do_estado` (só `pt-BR`/`en`, senão `None`) — inalterado |

## O que foi corrigido

1. **Retradução (R5 original):** o `languageSet` real dispara
   `aoTrocarIdioma` após persistir e resolver; o shim ressincroniza o
   menu nativo na hora — inclusive troca só de tutor, como o
   `onChange` incondicional fiel. Set inválido rejeita sem sincronizar.
2. **Idioma virgem:** sem `?lang=` de idioma conhecido, o boot resolve
   do locale do sistema (`navigator.language`, o equivalente Tauri do
   `app.getLocale()` fiel) pelas regras do `fromSystem` — pt* vira
   pt-BR, o resto (inclusive vazio) vira en. `?lang=en|pt-BR` válido
   assume o papel de locale do sistema (redirect do salvo e harness
   que simula `--lang`, como na fiel).
3. **Salvo normalizado:** `languageGet`/`languageSet` seguem o
   `storedUi`/`tutor` do núcleo: salvo fora de `pt-BR|en` vale como não
   escolhido (e cai no sistema); `chosen` reflete o valor normalizado.
4. **Fonte única dos rótulos:** `sincronizarMenuNativo` rotula o menu
   pela resolução do `languageGet` (salvo > sistema), não só pela
   variável de boot — mesma disciplina do `t()` único do host fiel.

Nenhum byte de `casca-real/src/` mudou (`verify:fidelidade` 673 verde);
`casca.html` regenerado pelo gerador (CSP atualizada; a lista de
imports removíveis do gerador ganhou `config-shim`).

## Provas

- Probe pós-correção nos dois lados da resolução (salvo en, salvo pt,
  virgem en-US, virgem pt-BR, salvo inválido, troca ao vivo): a tabela
  do porte agora coincide com a da fiel em `ui`/`chosen` (o `tutor` do
  payload do porte segue resolvido `follow→ui`, forma pré-existente
  que o renderer copiado espera; a fiel devolve `follow` cru).
- `tests/casca-b11-r5.test.mjs` (9 testes): puros do núcleo espelhado,
  fábrica com fakes (virgem/salvo/inválido + callback) e integração
  pelo `shim-boot.mjs` real — boot virgem com `navigator en-US` sobe
  pedindo menu com os 23 rótulos EN; `desk.languageSet({ui:'pt-BR'})`
  emite novo `casca_menu_atualizar` com os 23 rótulos PT, sem reboot.
- Suítes: `npm test` 370/370 (361 + 9 novos), `verify:fidelidade` 673,
  `check` 188 arquivos, `test:parity` 3 ok; `cargo test` pela trava
  (`../../comum/pesado.sh`, `CARGO_TARGET_DIR` no cache compartilhado):
  exit 0 — suíte lib **108 passed, 0 failed, 1 ignored** (main/doc 0).

## Capturas

Lado fiel produzido (`capturas-prova-b11r5/`, roteiro
`scripts/capturar-153-b11r5.mjs`, bounds 1191×763 semeados, semente
virgem de idioma, papel do sistema por `--lang`+`LEARNING_DESK_LOCALE`):

- Menu `Estudar/Study` aberto: `153-<claro|escuro>-<en|pt-BR>-menu.png`,
  região fixa `-R150,28,500,240` → **1000×480 nos dois temas e idiomas**;
  itens conferidos nas quatro fotos (Conferir/Check Xournal++ e
  GeoGebra, Alternar tutor/Toggle tutor, Parar/Stop + accelerators).
- Janela cheia `153-<tema>-<lang>-janela.png` **2382×1526** nos quatro
  casos (sips conferido). Faixas da barra de menus em
  `153-claro-<lang>-faixa.png` mostram `Edit/Study/View/Window/Help` ×
  `Editar/Estudar/Visualizar/Janela/Ajuda`.
- Artefato de harness: o menu do app sai como `Electron` (o nome do
  binário isolado), não `Summa` — vale para qualquer captura da fiel
  isolada; os rótulos internos conferem.

Lado porte: **par mesmo-tamanho não produzido** (exige rebuild do
bundle com o shim novo; esta fatia não roda bundle). Comportamento
provado pelos testes de integração acima. Nota com dono no
`fase-1/PARIDADE.md` (item do menu nativo): dono = fatia de
capturas/sonda GUI da B.11, com região e bounds já fixados no roteiro.

## DECISÃOs

1. Retradução via `aoTrocarIdioma` no fim do `languageSet` (deps no
   molde de `aoSalvarConfig`), espelhando `onChange: buildMenu`.
   Visível: **sim**.
2. Locale do sistema do porte virgem = `navigator.language` da
   webview; `?lang=` válido (redirect do salvo/harness) assume esse
   papel. Nenhuma mudança no Rust (`idioma_salvo` segue só o redirect).
   Visível: **sim** (máquina en nasce em inglês).
3. Salvo/tutor normalizados pelo espelho do núcleo fiel em
   `config-shim.mjs`; payload do `languageGet` mantém a forma resolvida
   pré-existente do porte. Visível: **não** (só estado corrompido à mão).
4. Rótulos do menu pedidos ao Rust saem de `languageGet().ui`
   (salvo > sistema), fonte única como o `t()` fiel. Visível: **sim**
   quando salvo e boot divergem (semente sem `?lang=`).
5. Strings EN/PT do menu conferidas chave a chave com os catálogos
   fiéis (`menu.*`/`chrome.study`); nenhuma string nova. Visível: **não**
   (só a troca de idioma delas).
6. Par visual do porte pendente por falta de bundle nesta fatia; item
   do PARIDADE segue `[x]` da B.9 pela prova comportamental, com a
   pendência e o dono registrados. Visível: **sim** (foto pendente).

## Limites

- Textos auxiliares do shim com o padrão antigo
  (`uiLanguage==='en'?'en':'pt-BR'`) seguem com fallback pt-BR fixo
  diante de salvo inválido — só ocorre com `estado.json` corrompido à
  mão; o caminho normal (salvo via `languageSet` validado e o virgem)
  está coberto pela resolução nova.
- GUI do porte pós-correção (Win/Linux idem) não exercitada; o
  `navigator.language` segue o sistema em cada webview, mas só o
  macOS foi medido (fiel) e provado por teste (porte).
- Suítes não rodadas por instrução da fatia: `bundle`, `test:janela`,
  `test:atualizador`.
