# RESULTADO — line-height: lacunas (CSS em .mjs, relativos e herança em DOM de JS)

Data: 18/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/p3-resync`, branch
`t3/line-height-lacunas` criada em `2535b1f16ac4cc59f21e954549a2bf9f7aa7ff90`.
Sem subagentes, sem `npm install`, sem abrir app nem rodar captura, sem dados
reais; `casca-real/src` intocado (`verify:fidelidade` ok), PARIDADE/ESTADO
intocados; sem trailer. Commits (um por grupo):

- `c996485295ca788c414b68241bb50748de469789` — grupo 1: lê CSS embutido em
  `.mjs`, remove overrides cobertos (Estatísticas, Backup, chip de Leitores) e
  regenera módulo/casca.
- `40c000e7569812b2beddb2675cfb557e3eda2386` — grupo 2: resolve tamanhos
  relativos determináveis e devolve `lacunas` com motivo.
- `1a2a35759ca22e118f377f55ccb96bdf05ec6788` — grupo 3: regras dirigidas com
  prova (`#tutor-state`, marcas e família do mascote) e proteção de herança em
  DOM montado por JS.
- `66c02af5ec81b9a2901ef823384e006417e67a57` — ajuste de não vazamento: `.mesa-bkp .mesa-bkp-check` não
  emite (herda `line-height:1.5` explícito de `#mesa-backup-panel .mesa-bkp-check`,
  `study-tools.css:51`; diálogo `#mesa-backup-panel`, `backup-panel.mjs:43`).
- `6ea2f59a0213ae380e851a641c1c7def4aac51be` — relatório (tabela, lacunas, telas e gates); CI run `50265183112` verde.

Head de código: `66c02af5ec81b9a2901ef823384e006417e67a57`; este relatório
(com o registro do run verde) fica no commit de documentação seguinte.

## Grupo 1 — CSS dentro de .mjs

O gerador agora lê, além de `casca-real/src/**/*.css`, o CSS embutido nos
`.mjs` de `casca-real/src`: constantes `CSS`/`*_CSS`, `style.textContent = \`...\``
e `setAttribute('style', ...)` com `font-size` inline em elemento com
id/classe (seletor dirigido pelo id). Arquivos encontrados (não só os citados no
pedido): `study/study-stats.mjs`, `study/study-search.mjs`,
`study/study-stats-attempts.mjs`, `study/study-stats-review.mjs`,
`pdf/pdf-notes.mjs`, `backup-panel-style.mjs` e
`settings/layout-settings.mjs` (inline `#cfg-layout-preview-toggle`,
`font-size:var(--fs-2xs)`). Também foram varrerados
`settings/layout-dom.mjs` (inline `legend` sem id/classe; o `legend` já é
coberto pela regra fiel `#cfg-layout .set-sec>legend` de `settings.css:237`)
e `sidechat/sidechat-detach.mjs` (CSS dinâmico `color-scheme`/layout sem
`font-size`/`line-height`), que não geram regra. `src` segue intocado.

Também entrou a proteção de herança em DOM montado por JS: o diálogo
`.study-dialog` de Busca/Notas é montado no módulo e `.study-dialog p`
(`study-tools.css:16`) tem `line-height:1.5` explícito; o gerador lê as classes
de contêiner `dialog/form` do `.mjs` e bloqueia `.study-search-filter-summary p`
(que herdaria 1.5), sem bloquear as regras de `.mjs` sem ancestral explícito
(`.study-stats-*` tem outro diálogo, sem `.study-dialog`).

Overrides existentes que passaram a ser cobertos (removidos no mesmo commit,
com os testes antigos ajustados para exigir o gerador no lugar do literal):

| override antigo | antes | depois (gerador) | prova |
|---|---:|---:|---|
| `aplicarEstiloEstatisticasLineHeight` (6 regras de line-height; ficou só `.study-stats-dialog .study-stats-dot{border-radius:2px}`) | `h2 20px; apoio/timer/cabeçalho/uso 16px` | `h2 19.5px; apoio/timer/thead/uso 16px` (`study-stats.mjs` e `study-stats-{review,attempts}.mjs`) | tabela medida: 15px sans fiel 19.5 × WebKit 19 (despejo arredonda 20 nos dois); 12px fiel 16 × WebKit 15; captura `capturas-line-height-normal-gerador/estatisticas-claro-fiel.json` mostra `h2` 20 (arredondado) e textos 16 |
| `aplicarEstiloBackupGeometria` (2 regras de line-height; ficou só `max-width:303px`) | `.mesa-bkp-sec[data-bkp-sec="backup"] .mesa-bkp-field>span` e `... .mesa-bkp-status strong` 16px | `.mesa-bkp .mesa-bkp-field{16px}` e `.mesa-bkp .mesa-bkp-status strong{16px}` (`backup-panel-style.mjs:24,44`) | mesmo valor 16px da tabela (12px sans) e das regras fiéis; o escopo mais amplo é o da folha fiel |
| `aplicarEstiloConfigLineHeight`: regra `#cfg-layout .cfg-layout-preview-toggle{line-height:14.6px}` | 14.6px | `#cfg-layout-preview-toggle{line-height:14.5px}` (`layout-settings.mjs:299`) | tabela 11px sans: fiel 14.5 × WebKit 14; captura `capturas-config-g4-layout/fiel-config-leitores-claro.json` span 11px rect 17 (14.5+2 borda=16.5 arredonda 17, igual ao 14.6 antigo) |

## Grupo 2 — Tamanhos relativos

O resolvedor agora resolve, sem adivinhar: `px`; `var(--fs-*, fallback)`
(usa o token do `:root` quando existe); `var(--x)` quando `--x` tem uma única
definição valorável nas folhas (ex.: `--qr-text-small/medium/large:11/12/13px`
no `.qr`); `pt` (1pt = 96/72px); `calc()` aritmético de constantes/tokens;
`min/max/clamp` quando todos os argumentos são px determinísticos. `em/rem`,
`clamp` com `cqw/vw/%`, variáveis com mais de um valor/contexto
(`--reading-*`, `--livros-zoom`, `--fit`, `--text-scale-factor`,
`--font-height`, `--fs-speech`), `inherit`, `font:inherit` e shorthand
inválido com CSS-wide keyword ficam listados em `lacunas` com o motivo; o
gerador retorna `lacunas` (além de `css/regras/porArquivo`).

**Nenhuma regra real nova saiu do grupo 2**: as declarações relativas que
resolvem para px determinístico caem em contexto com `line-height` explícito
(ou KaTeX/iframe): `.guide-next-name` `calc(...)` = 20px com
`line-height:1.3`; PDFs em `pt` sob `.pdf-doc` (`line-height:1.55`/1.2);
`.qr-*` em iframe com `HOST_CSS html{font:13px/1.5}`; `.review-close` 0.
O resolvedor é exercitado pelo teste sintético (var única, `calc`, `9pt`) e
as 82 declarações relativas/indeterminadas ficam na lista abaixo (o número 45
do relatório anterior contava um subconjunto de regras candidatas; a varredura
completa inclui regras protegidas/shorthands e `inherit`).

## Grupo 3 — #tutor-state e herança em DOM montado por JS

- `#tutor-state .chat-empty{line-height:16px}`: prova `tutor-state.mjs:85-90`
  (insere `p.chat-empty` em `#tutor-state`), `support-sidechat.css:75`
  (`font-size:var(--fs-sm)` sem `line-height`) e
  `capturas-opencode-popover-rolagem/fiel-claro-rolagem-fim.json` (`p` 12px,
  altura 16, normal, em `#tutor-state`; o porte media 15). A regra genérica
  `:is(.sidechat-empty,.chat-empty)` já existia do gerador anterior; a regra
  dirigida com id fixa o mesmo 16px só no `#tutor-state`.
- `.livros-marcas-ir q` e `.livros-marcas-form q` (16.5px, serif):
  `marcas-view.mjs:70` e `:110` montam `<q>` em botão/form de marcas;
  `leitor.css:60` só dá `font-family:var(--serif)`; o tamanho 13px herdado
  vem do `:root` (`style.css:175-179`, `font-size:var(--fs-md)` = 13px) e
  nenhum ancestral declara `line-height` (normal na 1.5.3). 13px STIX:
  fiel 16.5 × WebKit 16.
- `.mascote .tr-z1`/`.tr-z2`: `trio-art.mjs:125` monta os `<text>` filhos
  de `<g class="tr-z">`; `trio.css:27` dá `font-family:var(--serif)` ao `g`
  e `:28-29` os tamanhos 26/18px aos filhos. O gerador antigo usava a tabela
  sans (33.5/23.5px); agora usa serif da tabela: `32.5/22.5px` (fiel 32.5/22.5
  × WebKit 33/23).
- Ficaram de fora, com prova de `line-height` explícito herdado: `.mesa-bkp .mesa-bkp-check`
  (`#mesa-backup-panel .mesa-bkp-check{line-height:1.5}`, `study-tools.css:51`, diálogo em
  `backup-panel.mjs:43`),
  `.study-search-filter-summary p` e `.study-note-card .study-note-quote`
  (ambos `<p>` dentro de `dialog.study-dialog`, que tem `.study-dialog p{
  line-height:1.5}` em `study-tools.css:16` — não é `normal`); o teste de
  não vazamento exige a ausência deles no CSS gerado.

## Tabela de regras novas/corrigidas

| seletor | arquivo de origem | tamanho/família | altura antes → depois (fiel × WebKit) | grupo |
|---|---|---|---:|---|
| `.mesa-bkp .mesa-bkp-head h2` | `casca-real/src/backup-panel-style.mjs` | 15px sans | 19px → 19.5px (fiel 19.5 × WebKit 19) | 1 |
| `.mesa-bkp .mesa-bkp-field` | `casca-real/src/backup-panel-style.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.mesa-bkp .mesa-bkp-num` | `casca-real/src/backup-panel-style.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.mesa-bkp .mesa-bkp-status strong` | `casca-real/src/backup-panel-style.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.mesa-bkp .mesa-bkp-status span` | `casca-real/src/backup-panel-style.mjs` | 11px sans | 14px → 14.5px (fiel 14.5 × WebKit 14) | 1 |
| `.mesa-bkp ul.mesa-bkp-list li .mesa-bkp-meta b` | `casca-real/src/backup-panel-style.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.mesa-bkp ul.mesa-bkp-list li .mesa-bkp-meta span` | `casca-real/src/backup-panel-style.mjs` | 11px sans | 14px → 14.5px (fiel 14.5 × WebKit 14) | 1 |
| `.mesa-bkp .mesa-bkp-preview code` | `casca-real/src/backup-panel-style.mjs` | 11px mono | 14px → 14.5px (fiel 14.5 × WebKit 14) | 1 |
| `.mesa-bkp .mesa-bkp-mats` | `casca-real/src/backup-panel-style.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.mesa-bkp .mesa-bkp-more` | `casca-real/src/backup-panel-style.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.mesa-bkp .mesa-bkp-transcript b` | `casca-real/src/backup-panel-style.mjs` | 11px sans | 14px → 14.5px (fiel 14.5 × WebKit 14) | 1 |
| `.mesa-bkp .mesa-bkp-transcript .mesa-bkp-warn` | `casca-real/src/backup-panel-style.mjs` | 11px sans | 14px → 14.5px (fiel 14.5 × WebKit 14) | 1 |
| `.mesa-bkp .mesa-bkp-actions .mesa-bkp-live` | `casca-real/src/backup-panel-style.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.mascote .tr-z1` | `casca-real/src/mascote/trio.css` | 26px serif | 33.5px (base) → 32.5px (fiel 32.5 × WebKit 33) | 3 |
| `.mascote .tr-z2` | `casca-real/src/mascote/trio.css` | 18px serif | 23.5px (base) → 22.5px (fiel 22.5 × WebKit 23) | 3 |
| `.study-note-card .study-note-meta` | `casca-real/src/pdf/pdf-notes.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-note-actions button` | `casca-real/src/pdf/pdf-notes.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-notes-target` | `casca-real/src/pdf/pdf-notes.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-notes-dialog .study-notes-bar label` | `casca-real/src/pdf/pdf-notes.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-notes-dialog .study-notes-ref` | `casca-real/src/pdf/pdf-notes.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-notes-dialog #study-note-quote` | `casca-real/src/pdf/pdf-notes.mjs` | 13px serif | 16px → 16.5px (fiel 16.5 × WebKit 16) | 1 |
| `#cfg-layout-preview-toggle` | `casca-real/src/settings/layout-settings.mjs` | 11px sans | 14px → 14.5px (fiel 14.5 × WebKit 14) | 1 |
| `.study-search-result .study-search-meta` | `casca-real/src/study/study-search.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-search-dialog .study-search-filter-label` | `casca-real/src/study/study-search.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-search-reset` | `casca-real/src/study/study-search.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-stats-attempts h3` | `casca-real/src/study/study-stats-attempts.mjs` | 11px sans | 14px → 14.5px (fiel 14.5 × WebKit 14) | 1 |
| `.study-stats-attempts ol` | `casca-real/src/study/study-stats-attempts.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-stats-review-legend` | `casca-real/src/study/study-stats-review.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-stats-head h2` | `casca-real/src/study/study-stats.mjs` | 15px sans | 19px → 19.5px (fiel 19.5 × WebKit 19) | 1 |
| `.study-stats-field` | `casca-real/src/study/study-stats.mjs` | 11px sans | 14px → 14.5px (fiel 14.5 × WebKit 14) | 1 |
| `.study-stats-field input` | `casca-real/src/study/study-stats.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-stats-segment button` | `casca-real/src/study/study-stats.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-stats-support` | `casca-real/src/study/study-stats.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-stats-timer p` | `casca-real/src/study/study-stats.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-stats-empty` | `casca-real/src/study/study-stats.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-stats-courses` | `casca-real/src/study/study-stats.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-stats-courses th` | `casca-real/src/study/study-stats.mjs` | 11px sans | 14px → 14.5px (fiel 14.5 × WebKit 14) | 1 |
| `.study-stats-courses td` | `casca-real/src/study/study-stats.mjs` | 13px serif | 16px → 16.5px (fiel 16.5 × WebKit 16) | 1 |
| `.study-stats-courses th:first-child` | `casca-real/src/study/study-stats.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-stats-courses td:first-child` | `casca-real/src/study/study-stats.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-stats-usage summary` | `casca-real/src/study/study-stats.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-stats-usage p` | `casca-real/src/study/study-stats.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `.study-stats-warn` | `casca-real/src/study/study-stats.mjs` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 1 |
| `#tutor-state .chat-empty` | `casca-real/src/support-sidechat.css` | 12px sans | 15px → 16px (fiel 16 × WebKit 15) | 3 |
| `.livros-marcas-ir q` | `casca-real/src/livros/leitor.css` | 13px serif | 16px → 16.5px (fiel 16.5 × WebKit 16) | 3 |
| `.livros-marcas-form q` | `casca-real/src/livros/leitor.css` | 13px serif | 16px → 16.5px (fiel 16.5 × WebKit 16) | 3 |

## Lacunas do gerador (lista completa de `lacunas`)

Total 82 declarações relativas/indeterminadas; 20 têm valor px resolvido (coluna "resolvido") mas não emitem por contexto explícito/iframe. Nenhum tamanho literal/`--fs-*` fora da tabela foi interpolado; tamanhos resolvidos fora da tabela medida aparecem com esse motivo.

| seletor | arquivo | declaração | resolvido | motivo |
|---|---|---|---:|---|
| `textarea` | `casca-real/src/composer/composer.css` | `font-size: var(--reading-size)` | — | varia com :root[data-reading-size] (14/15/16/17px; style.css:156,190-192); line-height explícito no bloco (font/line-height) |
| `.composer-box .composer-field` | `casca-real/src/composer/composer.css` | `font-size: var(--reading-size)` | — | varia com :root[data-reading-size] (14/15/16/17px; style.css:156,190-192); line-height explícito no bloco (font/line-height) |
| `summa-composer .cm-editor` | `casca-real/src/composer/composer.css` | `font: inherit` | — | herda a fonte do elemento pai (contexto não único) |
| `.guide-next-link` | `casca-real/src/help-about.css` | `font: inherit` | — | herda a fonte do elemento pai (contexto não único) |
| `.guide-next-name` | `casca-real/src/help-about.css` | `font-size: calc(var(--fs-2xl) + var(--space-0))` | 20px | line-height explícito no bloco (font/line-height) |
| `.livros-texto` | `casca-real/src/livros/leitor.css` | `font-size: calc(var(--fs-2xl) * var(--livros-zoom,1))` | — | definida inline por leitor.mjs (zoom variável); line-height explícito no bloco (font/line-height) |
| `.livros-texto h2` | `casca-real/src/livros/leitor.css` | `font-size: 1.35em` | — | 1.35em depende do font-size do pai/raiz (contexto não único); line-height explícito no bloco (font/line-height); line-height explícito herdado/casado de .livros-texto |
| `.livros-texto pre` | `casca-real/src/livros/leitor.css` | `font-size: 0.8em` | — | 0.8em depende do font-size do pai/raiz (contexto não único); line-height explícito no bloco (font/line-height); line-height explícito herdado/casado de .livros-texto |
| `.livros-texto-nota` | `casca-real/src/livros/leitor.css` | `font-size: 0.92em` | — | 0.92em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .livros-texto |
| `.pdf-doc .pdf-model[data-model="apostila"] h2` | `casca-real/src/materials/pdf-model-apostila.css` | `font-size: 1.3em` | — | 1.3em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .pdf-doc .pdf-model[data-model="formulario"] |
| `.pdf-doc .pdf-model[data-model="apostila"] h3` | `casca-real/src/materials/pdf-model-apostila.css` | `font-size: 1.12em` | — | 1.12em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .pdf-doc .pdf-model[data-model="formulario"] |
| `.pdf-doc .pdf-model[data-model="apostila"] .math-display[data-eq]::after` | `casca-real/src/materials/pdf-model-apostila.css` | `font-size: .95em` | — | .95em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .pdf-doc .pdf-model[data-model="formulario"] |
| `.pdf-doc .pdf-model[data-model="apostila"] table` | `casca-real/src/materials/pdf-model-apostila.css` | `font-size: .95em` | — | .95em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .pdf-doc .pdf-model[data-model="formulario"] |
| `.pdf-doc .pdf-model[data-model="formulario"]` | `casca-real/src/materials/pdf-model-formulario.css` | `font-size: calc(10.5pt * var(--fit,1))` | — | definida inline por template-page.mjs (escala variável); line-height explícito no bloco (font/line-height) |
| `.pdf-doc .pdf-model[data-model="formulario"] h1.pdf-title` | `casca-real/src/materials/pdf-model-formulario.css` | `font-size: 1.5em` | — | 1.5em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .pdf-doc .pdf-model[data-model="formulario"] |
| `.pdf-doc .pdf-model[data-model="formulario"] .pdf-cols :is(h2,h3)` | `casca-real/src/materials/pdf-model-formulario.css` | `font-size: .95em` | — | .95em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .pdf-doc .pdf-model[data-model="formulario"] |
| `.pdf-doc .pdf-model[data-model="lista"] .pdf-gabarito>:is(h2,h3)` | `casca-real/src/materials/pdf-model-lista.css` | `font-size: 1.05em` | — | 1.05em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .pdf-doc .pdf-model[data-model="formulario"] |
| `.pdf-doc .pdf-model[data-model="resumo"] h1.pdf-title` | `casca-real/src/materials/pdf-model-resumo.css` | `font-size: 19pt` | 25.333333px | line-height explícito herdado/casado de .pdf-doc .pdf-model[data-model="formulario"] |
| `.pdf-doc .pdf-model[data-model="resumo"] :is(h2,h3)` | `casca-real/src/materials/pdf-model-resumo.css` | `font-size: 1.1em` | — | 1.1em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .pdf-doc .pdf-model[data-model="formulario"] |
| `.pdf-doc .pdf-model[data-model="simulado"] .pdf-ficha span` | `casca-real/src/materials/pdf-model-simulado.css` | `font-size: .9em` | — | .9em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .pdf-doc .pdf-model[data-model="formulario"] |
| `.pdf-doc .pdf-model[data-model="simulado"] .pdf-q-v` | `casca-real/src/materials/pdf-model-simulado.css` | `font-size: .92em` | — | .92em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .pdf-doc .pdf-model[data-model="formulario"] |
| `.pdf-doc .pdf-model` | `casca-real/src/materials/pdf-models.css` | `font-size: calc(11.5pt * var(--fit,1))` | — | definida inline por template-page.mjs (escala variável); line-height explícito no bloco (font/line-height); line-height explícito herdado/casado de .pdf-doc .pdf-model[data-model="formulario"] |
| `.pdf-doc .pdf-model h1.pdf-title` | `casca-real/src/materials/pdf-models.css` | `font-size: 17pt` | 22.666667px | line-height explícito herdado/casado de .pdf-doc .pdf-model[data-model="formulario"] |
| `.pdf-doc .pdf-model h2` | `casca-real/src/materials/pdf-models.css` | `font-size: 1.1em` | — | 1.1em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .pdf-doc .pdf-model[data-model="formulario"] |
| `.pdf-doc .pdf-model h3` | `casca-real/src/materials/pdf-models.css` | `font-size: 1.02em` | — | 1.02em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .pdf-doc .pdf-model[data-model="formulario"] |
| `.pdf-doc .pdf-run` | `casca-real/src/materials/pdf-models.css` | `font-size: 9pt` | 12px | line-height explícito herdado/casado de .pdf-doc |
| `.pdf-doc` | `casca-real/src/materials/pdf-template.css` | `font: 11pt/1.55 var(--serif)` | — | font shorthand com line-height explícito (/); line-height explícito no bloco (font/line-height) |
| `.pdf-doc h1` | `casca-real/src/materials/pdf-template.css` | `font-size: 20pt` | 26.666667px | line-height explícito herdado/casado de .pdf-doc |
| `.pdf-doc h2` | `casca-real/src/materials/pdf-template.css` | `font-size: 14.5pt` | 19.333333px | line-height explícito herdado/casado de .pdf-doc |
| `.pdf-doc h3` | `casca-real/src/materials/pdf-template.css` | `font-size: 12.5pt` | 16.666667px | line-height explícito herdado/casado de .pdf-doc |
| `.pdf-doc h4` | `casca-real/src/materials/pdf-template.css` | `font-size: 11pt` | 14.666667px | line-height explícito herdado/casado de .pdf-doc |
| `.pdf-doc h5` | `casca-real/src/materials/pdf-template.css` | `font-size: 11pt` | 14.666667px | line-height explícito herdado/casado de .pdf-doc |
| `.pdf-doc h6` | `casca-real/src/materials/pdf-template.css` | `font-size: 11pt` | 14.666667px | line-height explícito herdado/casado de .pdf-doc |
| `.pdf-doc table` | `casca-real/src/materials/pdf-template.css` | `font-size: .95em` | — | .95em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .pdf-doc |
| `.pdf-doc code` | `casca-real/src/materials/pdf-template.css` | `font-size: .9em` | — | .9em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .pdf-doc |
| `.pdf-doc pre` | `casca-real/src/materials/pdf-template.css` | `font-size: .86em` | — | .86em depende do font-size do pai/raiz (contexto não único); line-height explícito no bloco (font/line-height); line-height explícito herdado/casado de .pdf-doc |
| `.pdf-doc pre code` | `casca-real/src/materials/pdf-template.css` | `font-size: 1em` | — | 1em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .pdf-doc |
| `.pdf-doc .katex` | `casca-real/src/materials/pdf-template.css` | `font-size: 1.03em` | — | 1.03em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .pdf-doc; KaTeX com line-height explícito (1.2) |
| `.pdf-doc .math-error` | `casca-real/src/materials/pdf-template.css` | `font-size: .85em` | — | .85em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de .pdf-doc |
| `.material-status button` | `casca-real/src/materials/pdf-template.css` | `font: inherit` | — | herda a fonte do elemento pai (contexto não único) |
| `.pdf-doc .plot-warning` | `casca-real/src/materials/pdf-template.css` | `font: 9.5pt/1.45 -apple-system,"Helvetica Neue",Arial,sans-serif` | — | font shorthand com line-height explícito (/); line-height explícito no bloco (font/line-height); line-height explícito herdado/casado de .pdf-doc |
| `.pdf-doc .plot-warning-got` | `casca-real/src/materials/pdf-template.css` | `font-size: 9pt` | 12px | line-height explícito herdado/casado de .pdf-doc |
| `.pdf-doc .plot-warning-want` | `casca-real/src/materials/pdf-template.css` | `font-size: 9pt` | 12px | line-height explícito herdado/casado de .pdf-doc |
| `.model-connect` | `casca-real/src/model-picker.css` | `font: inherit` | — | herda a fonte do elemento pai (contexto não único) |
| `.note-status .note-open-notebook` | `casca-real/src/notebook-notes.css` | `font-size: inherit` | — | herda/valor global de fonte (contexto não único) |
| `.notebook-note-editor` | `casca-real/src/notebook-notes.css` | `font: inherit` | — | herda a fonte do elemento pai (contexto não único); line-height explícito no bloco (font/line-height) |
| `.wordmark` | `casca-real/src/phone/phone-page.css` | `font-size: 1.3125em` | — | 1.3125em depende do font-size do pai/raiz (contexto não único); line-height explícito no bloco (font/line-height); arquivo declara line-height em body/html/:root (todos herdam) |
| `.phone-main[data-state=sending] h1` | `casca-real/src/phone/phone-page.css` | `font-size: 1.5em` | — | 1.5em depende do font-size do pai/raiz (contexto não único); line-height explícito herdado/casado de h1; arquivo declara line-height em body/html/:root (todos herdam) |
| `.qr-read` | `casca-real/src/quadro/kit-roteiro/roteiro.css` | `font: var(--qr-text-small) var(--mesa-font-mono)` | 11px | folha do iframe de atividades: HOST_CSS html{font:13px/1.5} dá line-height explícito (não é normal) |
| `.qr-code` | `casca-real/src/quadro/kit-roteiro/roteiro.css` | `font: var(--qr-text-medium)/1.6 var(--mesa-font-mono)` | — | font shorthand com line-height explícito (/); line-height explícito no bloco (font/line-height); folha do iframe de atividades: HOST_CSS html{font:13px/1.5} dá line-height explícito (não é normal) |
| `.est-val` | `casca-real/src/quadro/kit-roteiro/roteiro.css` | `font-size: var(--qr-text-large)` | 13px | folha do iframe de atividades: HOST_CSS html{font:13px/1.5} dá line-height explícito (não é normal) |
| `.est-no-t` | `casca-real/src/quadro/kit-roteiro/roteiro.css` | `font-size: var(--qr-text-large)` | 13px | folha do iframe de atividades: HOST_CSS html{font:13px/1.5} dá line-height explícito (não é normal) |
| `.est-idx` | `casca-real/src/quadro/kit-roteiro/roteiro.css` | `font-size: var(--qr-text-small)` | 11px | folha do iframe de atividades: HOST_CSS html{font:13px/1.5} dá line-height explícito (não é normal) |
| `.est-nome` | `casca-real/src/quadro/kit-roteiro/roteiro.css` | `font-size: var(--qr-text-medium)` | 12px | folha do iframe de atividades: HOST_CSS html{font:13px/1.5} dá line-height explícito (não é normal) |
| `.est-ptr-t` | `casca-real/src/quadro/kit-roteiro/roteiro.css` | `font-size: var(--qr-text-medium)` | 12px | folha do iframe de atividades: HOST_CSS html{font:13px/1.5} dá line-height explícito (não é normal) |
| `.qr-chamada` | `casca-real/src/quadro/kit-roteiro/roteiro.css` | `font: var(--qr-text-medium)/1.4 var(--mesa-font-mono)` | — | font shorthand com line-height explícito (/); line-height explícito no bloco (font/line-height); folha do iframe de atividades: HOST_CSS html{font:13px/1.5} dá line-height explícito (não é normal) |
| `.qr-var` | `casca-real/src/quadro/kit-roteiro/roteiro.css` | `font: var(--qr-text-medium)/1.4 var(--mesa-font-mono)` | — | font shorthand com line-height explícito (/); line-height explícito no bloco (font/line-height); folha do iframe de atividades: HOST_CSS html{font:13px/1.5} dá line-height explícito (não é normal) |
| `.qr-code` | `casca-real/src/quadro/kit-roteiro/roteiro.css` | `font-size: var(--qr-text-small)` | 11px | line-height explícito herdado/casado de .qr-code; folha do iframe de atividades: HOST_CSS html{font:13px/1.5} dá line-height explícito (não é normal) |
| `.qr-quadro-legenda` | `casca-real/src/quadro/kit-roteiro/roteiro.css` | `font: var(--qr-text-small)/1.4 var(--mesa-font-mono)` | — | font shorthand com line-height explícito (/); line-height explícito no bloco (font/line-height); folha do iframe de atividades: HOST_CSS html{font:13px/1.5} dá line-height explícito (não é normal) |
| `.qr-quadro-texto` | `casca-real/src/quadro/kit-roteiro/roteiro.css` | `font: var(--qr-text-small)/1.5 var(--mesa-font-mono)` | — | font shorthand com line-height explícito (/); line-height explícito no bloco (font/line-height); folha do iframe de atividades: HOST_CSS html{font:13px/1.5} dá line-height explícito (não é normal) |
| `.textLayer :is(span,br)` | `casca-real/src/readers.css` | `font-size: calc(var(--text-scale-factor) * var(--font-height))` | — | variável --text-scale-factor: variável --total-scale-factor sem definição única nas folhas (o fallback 1 não prova o contexto de runtime); line-height explícito herdado/casado de .textLayer |
| `.reader-sheet` | `casca-real/src/readers.css` | `font-size: clamp(13px,3.1cqw,16px)` | — | clamp()/unidade cqw\|cqh depende da largura do contêiner (contexto não único): 3.1cqw; line-height explícito no bloco (font/line-height) |
| `.reader-sheet .sheet-drop strong` | `casca-real/src/readers.css` | `font-size: var(--reading-size)` | — | varia com :root[data-reading-size] (14/15/16/17px; style.css:156,190-192); line-height explícito herdado/casado de .reader-sheet |
| `.review-close` | `casca-real/src/review-notebook.css` | `font-size: 0` | 0px | line-height explícito herdado/casado de .review-close::before |
| `#first-run-language button` | `casca-real/src/setup/first-run.css` | `font: inherit` | — | herda a fonte do elemento pai (contexto não único); arquivo declara line-height em body/html/:root (todos herdam) |
| `.setup-speech` | `casca-real/src/setup/first-run.css` | `font-size: var(--fs-speech,var(--fs-lg))` | — | definida só em body[data-first-run] #setup (style.css:186; first-run.css excluída pelo line-height global); line-height explícito no bloco (font/line-height); arquivo declara line-height em body/html/:root (todos herdam) |
| `.setup-login code` | `casca-real/src/setup/first-run.css` | `font-size: .95em` | — | .95em depende do font-size do pai/raiz (contexto não único); arquivo declara line-height em body/html/:root (todos herdam) |
| `.study-plan-exam-form input` | `casca-real/src/study/study-plan.css` | `font: inherit` | — | herda a fonte do elemento pai (contexto não único) |
| `.study-stats-toggle` | `casca-real/src/study/study-stats.mjs` | `font: 600 var(--fs-sm) inherit` | — | font shorthand inválido (CSS-wide keyword misturado com tamanho/família) |
| `#sidechat-messages .message` | `casca-real/src/support-sidechat.css` | `font-size: var(--reading-size)` | — | varia com :root[data-reading-size] (14/15/16/17px; style.css:156,190-192); line-height explícito herdado/casado de .message |
| `.message` | `casca-real/src/tutor/tutor-chat.css` | `font-size: var(--reading-size)` | — | varia com :root[data-reading-size] (14/15/16/17px; style.css:156,190-192); line-height explícito no bloco (font/line-height) |
| `.message.user .body` | `casca-real/src/tutor/tutor-chat.css` | `font-size: var(--reading-size)` | — | varia com :root[data-reading-size] (14/15/16/17px; style.css:156,190-192); line-height explícito no bloco (font/line-height); line-height explícito herdado/casado de .message |
| `.message h1` | `casca-real/src/tutor/tutor-chat.css` | `font-size: var(--reading-h1-size)` | — | calc(var(--reading-size) + 2px) sobre variável que muda por data-reading-size; line-height explícito herdado/casado de h1 |
| `.message h2` | `casca-real/src/tutor/tutor-chat.css` | `font-size: var(--reading-h2-size)` | — | calc(var(--reading-size) + 1px) sobre variável que muda por data-reading-size; line-height explícito herdado/casado de .message |
| `.message :is(h3,h4)` | `casca-real/src/tutor/tutor-chat.css` | `font-size: var(--reading-size)` | — | varia com :root[data-reading-size] (14/15/16/17px; style.css:156,190-192); line-height explícito herdado/casado de .message |
| `.message pre` | `casca-real/src/tutor/tutor-chat.css` | `font-size: var(--reading-code-size)` | — | varia com data-reading-size/data-code-size (style.css:166,197-198); line-height explícito no bloco (font/line-height); line-height explícito herdado/casado de .message |
| `.message code` | `casca-real/src/tutor/tutor-chat.css` | `font-size: var(--reading-code-size)` | — | varia com data-reading-size/data-code-size (style.css:166,197-198); line-height explícito herdado/casado de .message |
| `.codeblock pre` | `casca-real/src/tutor/tutor-chat.css` | `font-size: var(--reading-code-size)` | — | varia com data-reading-size/data-code-size (style.css:166,197-198); line-height explícito no bloco (font/line-height) |
| `.message .codeblock pre` | `casca-real/src/tutor/tutor-chat.css` | `font-size: var(--reading-code-size)` | — | varia com data-reading-size/data-code-size (style.css:166,197-198); line-height explícito no bloco (font/line-height); line-height explícito herdado/casado de .message |
| `.message .katex` | `casca-real/src/tutor/tutor-chat.css` | `font-size: var(--reading-math-size)` | — | 1.09em/1.21em/1.33em e KaTeX com line-height:1.2 explícito; line-height explícito herdado/casado de .message; KaTeX com line-height explícito (1.2) |
| `.message table` | `casca-real/src/tutor/tutor-chat.css` | `font-size: var(--reading-table-size)` | — | calc(var(--reading-size) - 3px) sobre variável que muda por data-reading-size; line-height explícito herdado/casado de .message |
| `.quiz-free` | `casca-real/src/tutor/tutor-chat.css` | `font-size: inherit` | — | herda/valor global de fonte (contexto não único); line-height explícito no bloco (font/line-height) |

**O que medir no app (tamanhos resolvidos fora da tabela, todos hoje em contexto de `line-height` explícito):** 19pt = 25.333333px (resumo `h1.pdf-title`), 17pt = 22.666667px (pdf-models `h1.pdf-title`), 20pt = 26.666667px (pdf-template `h1`), 14.5pt = 19.333333px (pdf-template `h2`), 12.5pt = 16.666667px (pdf-template `h3`), 11pt = 14.666667px (pdf-template `h4/h5/h6` e base `.pdf-doc`), 9.5pt = 12.666667px (`.plot-warning` shorthand), `calc(10.5pt * var(--fit,1))` = 14px×fit e `calc(11.5pt * var(--fit,1))` = 15.333333px×fit (PDF models, `--fit` dinâmico). `9pt=12px` está na tabela mas só aparece sob `.pdf-doc`/`.plot-warning` explícitos. `--qr-text-*` resolve 11/12/13px (tabela), fora por o iframe de atividades ter `HOST_CSS html{font:13px/1.5}` (não é `normal`). Não há família fora das três medidas (sans/mono/serif do Plex/STIX).

## Testes (vermelho em 2535b1f1 → verde depois)

`tests/gerar-line-height-normal.test.mjs` ganhou 6 testes (2 por grupo: caso +
não vazamento): CSS embutido em `.mjs` (regras de Estatísticas/Busca/Notas/
Backup/chip + ausência de vazamento), relativos (fixture com var única, calc,
pt; em/clamp/var reading listados; ausência de vazamento e poda), regras
dirigidas (`#tutor-state`, marcas, mascote) e não vazamento de herança
(`.study-search-filter-summary p`, `.study-note-card .study-note-quote`,
`.study-note-body` etc).

Vermelho em `2535b1f1` (com o teste novo, módulo/shim/gerador da base):

```
✔ tabela medida: 12px Plex difere (16×15), 13px Plex empata, 13px STIX difere (0.690458ms)
✔ gera line-height da tabela só onde fiel ≠ WebKit, resolvendo tokens --fs-* e literais (1.131708ms)
✔ escolhe a família da regra (sans, mono e serif) e preserva contexto @media/@container (0.165625ms)
✔ fica fora line-height explícito (propriedade ou font com /), KaTeX e herança de ancestral (0.629167ms)
✔ arquivo com line-height em body/:root fica fora e soma de fontes relativas não quebra (0.167333ms)
✔ tamanho fora da tabela erra com o valor recebido e os tamanhos esperados (0.319125ms)
✔ régua de cascata rejeita seletor ancestral e mantém o que é normal (0.189916ms)
✔ saída versionada e casca.html atualizadas — padrão "shim inalterado" (1060.964833ms)
✖ grupo 1: CSS embutido em .mjs gera regras (Estatísticas, Busca, Notas, Backup e chip inline) (0.441333ms)
✖ grupo 1: não vaza para elemento com line-height explícito ou herdado (0.11675ms)
✖ grupo 2: resolve tamanhos relativos determináveis e lista o resto com motivo (0.397667ms)
✔ grupo 2: não vaza para line-height explícito e mantém a poda por especificidade (0.14125ms)
✖ grupo 3: regra dirigida para #tutor-state e herança em DOM montado por JS (0.064792ms)
✖ grupo 3: não vaza para herança de line-height explícito em DOM montado por JS (0.049958ms)
ℹ tests 14
ℹ suites 0
ℹ pass 9
ℹ fail 5
```

(o recorte acima é o início; resumo real: `tests 14 / pass 9 / fail 5`; falham
os casos dos grupos 1, 2 e 3 e os controles dos não vazamentos; o teste de não
vazamento do grupo 2 é guarda de regressão e já passava na base).

Verde depois (`node --test tests/gerar-line-height-normal.test.mjs`):

```
tests 14
pass 14
fail 0
skipped 0
```

## Gates (saídas reais)

- Gerador 2×: `gerar-line-height-normal: inalterado (367 regras em 37 arquivos)`
  nas duas execuções; `gerar-shim-casca.mjs` 2×: 1ª regenerou CSP
  `sha256-Jt0hG20MBRybpVuC/7NQIrFBe4O89A62HHJ89d8WNM8= ->
  sha256-dmQ91gbyi1MqrYOgndC2DVMLeuXGtyDKH4q113JzGnI=`, 2ª
  `gerar-shim-casca: shim inalterado
  (sha256-dmQ91gbyi1MqrYOgndC2DVMLeuXGtyDKH4q113JzGnI=)`.
- `npm run check`: exit 0; `check: sintaxe ok em 569 arquivos.`;
  `guarda-sementes: ok — ... 58 entrada(s) na allowlist conferem; 148
  declarações no módulo travado.`
- `npm test`: exit 0; `tests 1735 / pass 1732 / fail 0 / skipped 3`
  (`duration_ms 72403.296792`), incluindo os 14/14 do gerador e os testes
  antigos ajustados.
- `npm run verify:fidelidade`: exit 0; `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu)`.
- `npm run test:tear`: exit 0; `PASS test lateral-entrega — 200/200 passed,
  0 failed (2400 steps)`.
- `git diff --check`: exit 0. Rust não alterado; `cargo test` não rodado.

## CI

Run `50265183112` — https://github.com/FariaDev/Experimentos/actions/runs/50265183112
(commit `6ea2f59a0213ae380e851a641c1c7def4aac51be`, que inclui o código de
`66c02af5ec81b9a2901ef823384e006417e67a57`): **conclusão success**; todos os
jobs verdes (checks dos 3 SOs, dois monitores, notificação Linux e instaladores
macOS/Windows/Linux).

## Telas afetadas (recaptura; não abri o app)

- **Estatísticas** (diálogo claro/escuro, revisão e tentativas): regras novas de
  `study-stats.mjs`, `study-stats-review.mjs`, `study-stats-attempts.mjs`;
  overrides antigos de line-height removidos. Capturas existentes
  `capturas-line-height-normal-gerador/estatisticas-claro-*` e
  `capturas-prova-estatisticas-relogio/estatisticas-{claro,escuro}-*`.
- **Busca de estudos** (`#study-search-dialog`: resultados, filtros, status,
  reset) — sem captura estrutural versionada do diálogo; recapturar claro/escuro.
- **Anotações de PDF** (`#study-notes-dialog`: cards, meta, ações, ref, barra,
  textarea de citação, composição) — sem captura estrutural versionada do
  diálogo; recapturar claro/escuro.
- **Backup** (`#mesa-backup-panel` / `.mesa-bkp`: cabeçalho, campos, status,
  prévia, importação/transcrição, ações; e avisos que usem `.mesa-bkp-*`) —
  capturas `capturas-comparador-caixa/lado-backup-*`,
  `capturas-recaptura-isolada/backup-*`.
- **Configurações → Leitores** (chip `#cfg-layout-preview-toggle` e Legend):
  capturas `capturas-config-g4-layout/fiel-config-leitores-*` e
  `capturas-config-scroll-dx/fiel-config-leitores-*`.
- **Leitor de Livros → popover Marcas** (`.livros-marcas-ir q`,
  `.livros-marcas-form q`): sem captura estrutural versionada do popover;
  confirmar em captura claro/escuro (regra baseada na fonte 1.5.3).
- **Mascote** (`<g class="tr-z">` com `.tr-z1/.tr-z2`; humor sono): sem
  captura estrutural versionada do SVG; confirmar em captura (mudança de
  sans 33.5/23.5 para serif 32.5/22.5).
- **#tutor-state** (conversa vazia com `p.chat-empty`): captura existente
  `capturas-opencode-popover-rolagem/fiel-claro-rolagem-fim.json` prova o
  normal 16 da fiel; recapturar a coluna vazia claro/escuro para o novo CSS
  dirigido (mesmo valor da regra genérica já gerada).

## Diff do app (casca-real, sem casca.html)

`casca-real/line-height-normal-gerado.mjs` é uma linha com o CSS gerado
(323→367 regras; o stat abaixo mostra a mudança); `casca-real/src` não foi
tocado. Diff de `casca-real/shim-boot.mjs`:

```diff
diff --git a/summa-nativo/tauri/casca-real/shim-boot.mjs b/summa-nativo/tauri/casca-real/shim-boot.mjs
index e4920002..d189a046 100644
--- a/summa-nativo/tauri/casca-real/shim-boot.mjs
+++ b/summa-nativo/tauri/casca-real/shim-boot.mjs
@@ -2060,11 +2060,12 @@ function aplicarEstiloBackupGeometria() {
   if (document.getElementById('shim-backup-geometria')) return;
   const estilo = document.createElement('style');
   estilo.id = 'shim-backup-geometria';
-  estilo.textContent = '.mesa-bkp-sec[data-bkp-sec="backup"] .mesa-bkp-field>span{line-height:16px}'
-    + '.mesa-bkp-sec[data-bkp-sec="backup"] .mesa-bkp-status strong{line-height:16px}'
-    + '.mesa-bkp-sec[data-bkp-sec="backup"]{max-width:303px}';
+  /* Os line-height de 16px do rótulo e do `strong` do status agora saem do
+     gerador (backup-panel-style.mjs: `.mesa-bkp .mesa-bkp-field` e
+     `.mesa-bkp .mesa-bkp-status strong`); aqui fica só a largura medida. */
+  estilo.textContent = '.mesa-bkp-sec[data-bkp-sec="backup"]{max-width:303px}';
   document.head.appendChild(estilo);
-  registrarReal('backupGeometria', 'override de geometria do Backup aplicado (line-height 16px; coluna 303px da fiel)');
+  registrarReal('backupGeometria', 'override de geometria do Backup aplicado (coluna 303px da fiel)');
 }
 
 /** Alça de redimensionar do textarea (revisão de campo, 14/12;
@@ -2247,9 +2248,11 @@ function aplicarEstiloEstatisticasLineHeight() {
   if (document.getElementById('shim-estatisticas-line-height')) return;
   const estilo = document.createElement('style');
   estilo.id = 'shim-estatisticas-line-height';
-  estilo.textContent = '.study-stats-head h2{line-height:20px}.study-stats-support{line-height:16px}.study-stats-timer p{line-height:16px}.study-stats-courses th:first-child{line-height:16px}.study-stats-usage summary{line-height:16px}.study-stats-usage p{line-height:16px}.study-stats-dialog .study-stats-dot{border-radius:2px}';
+  /* Os line-height das Estatísticas saem do gerador (study-stats.mjs e
+     study-stats-review/attempts.mjs); aqui fica só o raio medido do marcador. */
+  estilo.textContent = '.study-stats-dialog .study-stats-dot{border-radius:2px}';
   document.head.appendChild(estilo);
-  registrarReal('estatisticasLineHeight', 'override das Estatísticas aplicado (line-height 20px/16px, raio do marcador 2px)');
+  registrarReal('estatisticasLineHeight', 'override das Estatísticas aplicado (raio do marcador 2px)');
 }
 
 /** Paleta ⌘K (recaptura isolada, 15/12): sem `line-height`
@@ -2345,7 +2348,7 @@ function aplicarEstiloConfigLineHeight() {
   if (document.getElementById('shim-config-line-height')) return;
   const estilo = document.createElement('style');
   estilo.id = 'shim-config-line-height';
-  estilo.textContent = '#settings-sec-abas .set-head h3,#settings-sec-mesa .set-head h3,#settings-sec-avisos .set-head h3,#settings-sec-pastas .set-head h3,#settings-sec-leitores .set-head h3{line-height:24px}#settings-sec-abas .set-text>span:first-child,#settings-sec-mesa .set-text>span:first-child,#settings-sec-avisos .set-text>span:first-child,#settings-sec-pastas .set-text>span:first-child{line-height:18.5px}#settings-sec-pastas .cfg-conferir-label{line-height:18.5px}#settings-sec-pastas .set-text{line-height:18.5px}#settings-sec-abas .set-group-label,#settings-sec-mesa .set-group-label,#settings-sec-avisos .set-group-label,#settings-sec-pastas .set-group-label{line-height:16px}#settings-sec-avisos #accent-mode>.set-group-label{line-height:18.5px}#settings-sec-mesa .fine:not(.set-desc),#settings-sec-pastas .fine:not(.set-desc){line-height:16px}#settings-sec-pastas .op-others summary{line-height:16px}#settings-sec-pastas .op-name{line-height:17px}#settings-sec-pastas .op-sub,#settings-sec-pastas .op-status,#settings-sec-pastas .provider-mono{line-height:14.6px}#cfg-layout .set-sec>legend{line-height:16px;width:fit-content}#cfg-layout .cfg-layout-panel>label,#cfg-layout .cfg-layout-prefer-title{line-height:16px}#cfg-layout .fine{line-height:16px}#cfg-layout .cfg-layout-preview-toggle{line-height:14.6px}#settings-dialog .settings-hint{line-height:16px}';
+  estilo.textContent = '#settings-sec-abas .set-head h3,#settings-sec-mesa .set-head h3,#settings-sec-avisos .set-head h3,#settings-sec-pastas .set-head h3,#settings-sec-leitores .set-head h3{line-height:24px}#settings-sec-abas .set-text>span:first-child,#settings-sec-mesa .set-text>span:first-child,#settings-sec-avisos .set-text>span:first-child,#settings-sec-pastas .set-text>span:first-child{line-height:18.5px}#settings-sec-pastas .cfg-conferir-label{line-height:18.5px}#settings-sec-pastas .set-text{line-height:18.5px}#settings-sec-abas .set-group-label,#settings-sec-mesa .set-group-label,#settings-sec-avisos .set-group-label,#settings-sec-pastas .set-group-label{line-height:16px}#settings-sec-avisos #accent-mode>.set-group-label{line-height:18.5px}#settings-sec-mesa .fine:not(.set-desc),#settings-sec-pastas .fine:not(.set-desc){line-height:16px}#settings-sec-pastas .op-others summary{line-height:16px}#settings-sec-pastas .op-name{line-height:17px}#settings-sec-pastas .op-sub,#settings-sec-pastas .op-status,#settings-sec-pastas .provider-mono{line-height:14.6px}#cfg-layout .set-sec>legend{line-height:16px;width:fit-content}#cfg-layout .cfg-layout-panel>label,#cfg-layout .cfg-layout-prefer-title{line-height:16px}#cfg-layout .fine{line-height:16px}#settings-dialog .settings-hint{line-height:16px}';
   document.head.appendChild(estilo);
   registrarReal('configLineHeight', 'override de line-height das Configurações aplicado (24px/18.5px/16px, legend fit-content)');
 }
```

`git diff --stat 2535b1f1..HEAD` (inclui `casca.html`, gerado pelo script oficial; o relatório entra no commit seguinte):

```
.../tauri/casca-real/line-height-normal-gerado.mjs |   2 +-
 summa-nativo/tauri/casca-real/shim-boot.mjs        |  17 +-
 summa-nativo/tauri/casca.html                      |  21 +-
 .../tauri/scripts/gerar-line-height-normal.mjs     | 540 ++++++++++++++++++---
 .../tauri/tests/casca-altura-linha.test.mjs        |  21 +-
 .../tauri/tests/casca-config-g4-layout.test.mjs    |   6 +-
 summa-nativo/tauri/tests/casca-estrutural.test.mjs |  12 +-
 .../tauri/tests/gerar-line-height-normal.test.mjs  | 111 +++++
 8 files changed, 650 insertions(+), 80 deletions(-)
```
