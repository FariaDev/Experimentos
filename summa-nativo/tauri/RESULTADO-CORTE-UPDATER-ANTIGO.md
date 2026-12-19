# RESULTADO — Corte #8: atualizador próprio Electron + legacy-bundle `Mesa de Estudos.app`

Data: 18/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/corte-updater-antigo`, branch
`t3/corte-updater-antigo`, base `a46d7ea8`. Sem build, sem app/fiel, sem captura, sem dados
reais, sem subagentes, sem `npm install`; `casca-real/src/` não editado; nenhum arquivo de
código tocado; `casca.html` não regenerado; commits sem `Co-Authored-By`.

## Decisão

Decisão do Lucas (Duet 18/12), candidato #8 de `orq5/candidatos-corte.md`: cortar do porte o
**atualizador próprio Electron** (update-host/legacy flow) e o **legacy-bundle
`Mesa de Estudos.app`** (symlink/redirect do bundle antigo). O **atualizador Tauri segue**
como planejado (item `teste final do Lucas — Atualizador Tauri em produção` no PARIDADE,
`tauri-plugin-updater`/`scripts/publicar-atualizador.mjs`/`updater-teste`).

Fontes 1.5.3 (só leitura em `~/Developer/summa/desk`): `desk/update-host.cjs` (454 linhas;
`:7-21` imports de `updater.cjs`, `update-origin.cjs`, `install-location.cjs`,
`legacy-bundle.cjs`, `installer-switch.cjs`, `installed-app-redirect.cjs`),
`desk/legacy-bundle.cjs:2-8,24-84` (`LEGACY_BUNDLE_NAME='Mesa de Estudos.app'`,
`legacyBundlePath:24-26`, `ensureLegacyBundleLink:46-56`, `removeLegacyBundle:67-82`),
`desk/main.cjs:52,168` (require e `removeLegacyBundle` no boot),
`desk/installed-app-redirect.cjs:140`, `desk/macos-switch-backfill.cjs:62`,
`desk/switch-alias-cleanup.cjs:48`, `desk/update-origin.cjs:153`,
`desk/install-location.cjs:34`, `desk/installer-switch.cjs:119`.

## Prova de ausência (base a46d7ea8)

`git grep -n -I -E 'legacy-bundle|legacyBundle|LEGACY_BUNDLE|Mesa de Estudos\.app|update-host|updater-host|installed-app-redirect|macos-switch-backfill|installer-switch|bundle-electron'`
em todos os arquivos versionados: **não há nenhum arquivo de implementação** no porte
(nenhum `update-host.cjs`, `updater.cjs`, `legacy-bundle.cjs`, `installed-app-redirect.cjs`,
`macos-switch-backfill.cjs`, `switch-alias-cleanup.cjs`, `installer-switch.cjs`,
`update-origin.cjs`, `install-location.cjs` ou `bundle-electron.cjs`; os únicos nomes são
`casca-real/src/installer-switch.mjs` vendorizado e o `session-switcher.mjs` sem relação).
Correspondências fora de docs:

- `casca-real/shim-boot.mjs:4888` e `casca.html:42388` — comentário de procedência
  (`update-host.cjs` + `about-update.mjs` da 1.5.3) em `checarAtualizacao()`, que chama
  `invoke('verificar_atualizacao')` e `atualizador_resultado`/`atualizador_progresso` (fluxo
  Tauri, preservado).
- `src-tauri/src/desklog.rs:3` — comentário (`open-log` fiel do `update-host.cjs`).
- `src-tauri/src/lib.rs:1536,1561` — comentários do formato do painel Sobre
  (`updateResult`/`updateProgressState`/`publishFailure` do `update-host.cjs`).
- `casca-real/src/open-external-host.mts:1,62` — comentário de procedência (vendorizado).
- `casca-real/src/boot-host.mts:81,83,85` — chamadas a `installed-app-redirect.cjs`,
  `macos-switch-backfill.cjs` e `switch-alias-cleanup.cjs` **na cópia vendorizada** (Electron
  main da 1.5.3, byte-fiel no `verify:fidelidade`); o boot do porte é shim/Rust e não as invoca.
- `casca-real/src/about-update.mjs:9` — import de `installer-switch.mjs` (renderer Tauri
  preservado; arquivo vendorizado intocável).
- `scripts/manifesto-fidelidade-renderer.json:327,1263` — entradas `boot-host.mts` e
  `installer-switch.mjs` (vendorizados).
- `scripts/sobre-par-apoio.mjs:64,70-78,90,99` e `tests/casca-sobre-line-height-normal.test.mjs:94`
  — sonda de captura do modo instalado da 1.5.3 e seletor CSS `.about-installer-switch` do Sobre.
- Docs históricos: `fase-1/ESTADO.md:4314,4501,5954`, `fase-1/PASSAGEM-ATUALIZACAO.md`,
  `fase-1/passagem-atualizacao-electron-para-tauri.patch`, `tauri/RESULTADO-*.md`,
  `capturas-opencode-catalogo/rodada3/fila-removida.diff`.

**Ausência de chamadores:** grep por `require`/`requireLocal`/`import` dos módulos do updater
Electron/legacy-bundle em `casca-real/*.mjs` (não-`src`), `src-tauri/src`, `scripts` e `tests`
→ só o import vendorizado `about-update.mjs:9` → `installer-switch.mjs` (`casca-real/src/`).
Grep por `redirectToInstalled|removeReplacedAlias|ensureLegacy|~/Applications` → nada.
Grep por `updateSwitchTarget|updateSwitch|switchNote|installed-app` no shim/Rust → nada
(só o texto vendorizado/`installed-app.json` na lista de exclusão de backup/cópia).
`casca-real/shim-boot.mjs:5961` tem `updateOrigin` devolvendo
`{kind:'normal',path:'',worktree:false}` — ponte do Sobre Tauri, não do updater Electron.
Nada foi removido; `casca-real/src/` e `casca.html` ficaram intocados.

## Preservado (decisão/pedido)

- **Atualizador Tauri**: `src-tauri/src/lib.rs` (resultado/progresso/`verificar_atualizacao`,
  `atualizador_resultado`/`atualizador_progresso`), `src-tauri/src/sobre.rs`,
  `tauri.updater.conf.json`, `tauri.updater-teste.conf.json`,
  `tauri.updater-teste-0.1.1.conf.json`, `scripts/publicar-atualizador.mjs`,
  `updater-teste/executar.mjs`, `tests/casca-b11-updater-componentes.test.mjs`,
  `tests/publicar-atualizador.test.mjs`, `about-update.mjs` do renderer Tauri, `components` do
  Sobre.
- **PARIDADE**: `teste final do Lucas — Atualizador Tauri em produção` e `components` do Sobre
  intactos; nenhum `[~]` ligado ao updater antigo existia para remover (os `[~]` das notas da
  seção são do atualizador Tauri em produção e do par visual do Sobre). Novo bloco
  `fora: cortado pelo Lucas 18/12 — atualizador próprio Electron + legacy-bundle Mesa de
  Estudos.app` na seção `## Atualizador e instaladores (parte final)`; linha 98
  (`Mesa de Estudos` = pasta de dados da 1.5.3) mantida. Contagem mecânica inalterada:
  44 `[x]` / 14 `[~]` / 0 `[ ]`.
- **Dados do usuário**: `PASTA_DE_DADOS_153 = "Mesa de Estudos"` (`src-tauri/src/lib.rs:146`),
  migração/cópia da pasta de dados da 1.5.3 (`migracao.rs`, `migracao_coleta.rs`,
  `migracao_reescrita.rs`, `src-tauri/src/lib.rs:2693,2736-2740`) e
  `tests/nome-app.test.mjs:63-64` intocados; nenhum dado apagado/alterado.

## Diff do app

Vazio (só docs). Commit toca `summa-nativo/fase-1/PARIDADE.md` (1 bloco novo) e este relatório.
Sem `casca.html`.

## Gates

- `git diff --check`: ok.
- `npm run check`: `sintaxe ok em 624 arquivos`; `guarda-sementes: ok` (57 entradas, 149 declarações).
- `npm test`: `tests 1888 / pass 1885 / fail 0 / skipped 3`.
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu)`.
- `npm run test:tear`: `PASS test lateral-entrega — 200/200 passed, 0 failed (2400 steps)`.
- Sem Rust alterado (cargo não exigido). Sem geração de `casca.html` (shim não tocado).
- CI: o push toca `summa-nativo/tauri/**`, que dispara `summa-nativo-tauri-builds.yml`
  (checagem rápida + testes nos 3 SOs); run e `headSha` serão conferidos e reportados na
  resposta final (não neste relatório, como no corte #1). Sem Mac suite/captura.

## Lacunas

- Não havia código a cortar: a decisão fica registrada no PARIDADE/relatório. Pontes do
  renderer vendorizado (`installer-switch.mjs`, `about-update.mjs`) seguem byte-fiéis e
  inalcançáveis para o host Electron no porte (`window.desk.updateSwitchTarget` ausente).
- Scripts de sonda do modo instalado da 1.5.3 (`scripts/sobre-par-apoio.mjs`,
  `scripts/capturar-par-sobre.mjs`) seguem intactos e comparam a fiel Electron (fora do pedido).
- Sem app/Mac suite/captura (pedido).
