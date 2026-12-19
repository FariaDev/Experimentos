# RESULTADO — backup-recaptura (aba Backup sem B.7 e validadores pós-corte Git)

Worktree `/Volumes/Hd 1tb/summa-slices/backup-recaptura`, branch `t3/backup-recaptura`, base `dc76a716`. Sem subagentes, sem abrir app/captura, sem dados reais; `casca-real/src`, app/shim (`casca-real/*.mjs`), Rust, `casca.html`, allowlist, `MODULO.txt`, guarda, critérios, tolerâncias e workflow intocados. `PARIDADE` sem flip (`[~]` continua em L1035/L1036). Commits sem `Co-Authored-By`.

## SHA / CI
- **Código/testes/CI:** `5b9ced989ee3d42d3a7da55e5197300f8d766e90` — run [`50477952946`](https://github.com/FariaDev/Experimentos/actions/runs/50477952946) (`summa-nativo-tauri-builds`), `headSha` conferido `5b9ced989ee3d42d3a7da55e5197300f8d766e90`, `conclusion: success`; 9/9 jobs verdes (`confirmar SHA`, `checagem rápida` ×3, `testes` linux/macos/windows, dois monitores Linux, notificação Linux); sem instaladores/Mac suite. Este relatório vai em commit próprio `[skip ci]`.

## O que mudou
- `scripts/par-telas/backup.mjs`: estado `plano-congelado` (B.7) → `caderno-vazio`; `opcoesEstado: OPCOES_BACKUP_PREVIA` (`{backupPrevia: true}`); `precisaDestinoBackup: true`; `validar: validarBackupBase`; `lacunas` obsoleto removido. Fiel abre `#study-menu .nav-pop` (mesmo seletor das irmãs) e espera `#mesa-bkp-dest` preenchido + `snap-20261214T145900000Z-a1b2c3` no painel + `#mesa-bkp-intervalo`; `porte.ops` mantido (clique `(0.50, 0.162)` cai no cabeçalho do diálogo pós-corte, topo 100/altura 532).
- `scripts/par-telas/backup-apoio.mjs`: `SNAPSHOT_RECENTE_BACKUP`, `ULTIMA_VERSAO_BACKUP` (`snap-20261214T145900000Z-a1b2c3 · 195 B`), `validarCorteGitBackup` e `validarBackupBase`: exige seção `aria-label="Backup"`, textos (`Backup e compartilhar`, `Backup local`, `Pasta de backup`, `Backup automático`, `Escolher pasta…`, `Fazer backup agora`, `Último:`, `Cancelar`, `Salvar configurações`), abas `Restaurar`/`Compartilhar`, `#mesa-bkp-dest` (aria-label/placeholder/valor `…/backup-destino`), `#mesa-bkp-auto`, `#mesa-bkp-intervalo`/`-parado`/`-guardar` (24/30/10), botão `Fazer backup agora` com title `Até 10 versões antigas.`, `Último:` + última versão da lista/ledger; recusa controles de Git no porte (ids `mesa-bkp-git*` e textos `Versionar no Git`/`Pasta do repositório de backup`/`Enviar agora`/`Remoto do Git`/`Repositório:`/`Último envio`), exige o controle `Versionar no Git` da 1.5.3 no fiel e chama `validarSemMarcadoresB7(todas)`.
- `scripts/par-telas/sidechat-apoio.mjs`: `B7_PROIBIDOS` ganha padrões explícitos `Caderno 1` e `Simulado[^\n]*B\.7` (antes `Caderno 1` só caía por selo/aria-label; `B.7` genérico continua recusando qualquer resíduo).
- Testes: novo `tests/backup-recaptura.test.mjs` (5 testes: definições das 4 telas; semente/hash fiel×porte nos dois temas, plano vazio, sem review/agenda, `study-stats` vazio congelado, tema/instante gravados, sem marcadores B.7, instante muda hash; hash igual nas 4 telas; validador base com Git fiel×porte, B.7 e ausências nos dois temas; `validarSemMarcadoresB7`); `tests/backup-previa-estado.test.mjs` e `tests/caderno-recaptura.test.mjs` reforçados (marcadores B.7 e selo `Caderno 1` nos dois temas).
- **Diff do app (sem `casca.html`): vazio** — 0 arquivos em `casca-real/`, `casca.html` ou `src-tauri/`; só `scripts/par-telas/*.mjs`, `tests/*.test.mjs` e este relatório.

## Vermelho → verde (saídas reais)
- **Vermelho (base `dc76a716`, com os testes finais):** `node --test tests/backup-recaptura.test.mjs tests/backup-previa-estado.test.mjs tests/caderno-recaptura.test.mjs` → `tests 14 / pass 7 / fail 7` (exit 1): `estado`: `+ 'plano-congelado' - 'caderno-vazio'`; `destino normalizado`: `+ undefined - '<destino:backup-destino>'`; `Missing expected exception: porte com Versionar no Git`; `Missing expected exception: Caderno 1: deveria recusar como marcador B.7`; `Missing expected exception: backup-restaurar: recusa marcador B.7 "Caderno 1"`; `backup-compartilhar: recusa marcador B.7 "Caderno 1"`.
- **Verde:** mesmo comando → `tests 14 / pass 14 / fail 0`. Adjacentes (`backup-recaptura`, `backup-previa-estado`, `caderno-recaptura`, `par-telas`, `semente-estado-travado`, `plano-recaptura`, `sidechat-recaptura`, `menu-recaptura`, `casca-corte-git-backup`) → `tests 64 / pass 64 / fail 0`.
- **Conferência sem app:** `renderBackupPanelView`/`buildBackupPanelView` (1.5.3) com os dados da semente `caderno-vazio`+`backupPrevia` confere `#mesa-bkp-dest=/tmp/base/backup-destino`, `#mesa-bkp-auto`, `24/30/10`, `title="Até 10 versões antigas."`, `Último:`, `snap-20261214T145900000Z-a1b2c3 · 195 B`, `Versionar no Git`/`#mesa-bkp-git` no HTML cru (fiel); o corte do shim remove esses nós no porte (teste existente `casca-corte-git-backup`).

## Gates (saída exata)
- `git diff --check` → exit 0.
- `npm run check` → `check: sintaxe ok em 681 arquivos.` + `guarda-sementes: ok — ... 57 entrada(s) na allowlist conferem; 196 declarações no módulo travado.`
- `npm test` → `tests 2028 / suites 9 / pass 2025 / fail 0 / cancelled 0 / skipped 3 / todo 0`.
- `npm run verify:fidelidade` → `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm run test:tear` → `PASS test lateral-entrega ... 200/200 passed, 0 failed (2400 steps)`.
- Sem Rust/`casca.html` (cargo test não se aplica); sem captura/Mac suite.

## Citações 1.5.3 (arquivo:linha)
- `desk/src/backup-panel.mjs:117-165` (`buildBackupPanelView`: destination/settings defaults/status `lastAt`/`lastId`/`lastSize`/versions); `:168-217` (nav Backup/Restaurar/Compartilhar; aba Backup: `#mesa-bkp-dest` `:183`, `#mesa-bkp-auto` `:187`, `#mesa-bkp-intervalo`/`#mesa-bkp-parado`/`#mesa-bkp-guardar` `:189-191`, Git `:193-205`, `Fazer backup agora` + title `Até {keep} versões antigas.` `:208`, `Último: {at}` + `id · size` `:211-212`); `:220-232` (aba Restaurar, `[data-bkp-versions]`).
- `desk/src/study-data/backup-services.cjs:141-195` (`settings`/`status`: destination/config/status/versions/last); `desk/src/study-data/backup-config.cjs:30-54` (`resolveSettings`); `desk/src/study-data/backup-files.cjs:23-25` (`DEFAULT_KEEP=10`, `DEFAULT_IDLE_MINUTES=30`, `DEFAULT_INTERVAL_HOURS=24`); `desk/study-backup-host.cjs:12,17-19,26` (`<runtime>/mesa-backup.json` e canais `backup-status`/`backup-list`/`backup-config`/`backup-run`); `desk/src/main.mjs:328-329` (`window.desk.backupStatus/backupList/backupActiveCourse`, `obterConfig = backupStatus().settings`); `desk/src/locales/pt-BR.json:210,219,220,244,246,306,345,356` (textos da aba).
- Corte Git no porte (fora da 1.5.3): `casca-real/corte-git-backup.mjs:1-61` (`SELETORES_CONTROLES_GIT_BACKUP`, CSS, `podarControlesGitBackup`, `instalarCorteGitBackup`), `casca-real/shim-boot.mjs:96,5402`; prova `tests/casca-corte-git-backup.test.mjs:88-107,110-250`.

## Comandos de captura da orquestradora (em `summa-nativo/tauri`)
```
export SUMMA153_REF_DESK=<ref153>
export SUMMA_PORTE_BIN=<binário do porte com prova-relogio/debug ou cópia no cache>
node scripts/capturar-par-tela.mjs backup claro
node scripts/capturar-par-tela.mjs backup escuro
```
O runner cria `summa-par-tela-backup-<tema>-destino-*/backup-destino` (`precisaDestinoBackup`), monta a MESMA semente `caderno-vazio` + `backupPrevia` nos dois lados (`INSTANTE_CONGELADO_MS`, tema), valida o despejo por texto/aria/role/id e grava em `capturas-prova-altura-linha/` `<tela>-<tema>-{fiel,porte,porte-renorm}.json`, PNGs, `<tema>-estrutural.txt` e `<tema>-estado.json`. As irmãs do item 2 seguem: `node scripts/capturar-par-tela.mjs backup-restaurar|backup-previa|backup-compartilhar claro|escuro`.

## Lacunas / o que pode falhar na primeira execução
- **Corte Git no par estrutural:** a fiel 1.5.3 ainda emite o rótulo/checkbox `Versionar no Git` (`#mesa-bkp-git`, visível; campos `data-bkp-git-fields` ficam `display:none` com `git:false`) e o porte remove (CSS + poda). O validador exige o controle no fiel e recusa no porte; o comparador estrutural vai acusar `FALTA-NO-PORTE` no caminho do rótulo/checkbox da fiel (diferença deliberada do corte 18/12) — revisão/aceite da orquestradora/Duet; não alterei comparador/critérios.
- **`formatWhen` usa `new Date()`:** o sufixo relativo do `Último:` (`hoje`/`há N dias`) depende do dia real da captura (fiel e porte na mesma máquina); o validador confere só o prefixo `Último:` e a linha `snap-20261214T145900000Z-a1b2c3 · 195 B`, não o sufixo.
- **`porte.ops`:** mantidos os cliques atuais; se o WebKit medir outra caixa do diálogo pós-corte, ajustar só `porte.ops`.
- **Ações fora da aba:** prévia/aplicar restauração e exportar/importar seguem com as lacunas anteriores (diálogos nativos/pickers), registradas em `RESULTADO-CADERNO-RECAPTURA.md`/`RESULTADO-PREVIA-BACKUP-ESTADO.md`; `backup` cobre a aba Backup.
- Item 2/L1035 e a recaptura da tela `backup`/L1036 seguem `[~]`; captura, revisão visual e flip ficam com a orquestradora/Duet.
