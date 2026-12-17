# Resultado — estado-windows-atomico (escrita atômica e rename com retry no estado do Rust)

Data: 2026-12-17 (início ~09:00 BRT, gates ~09:22 BRT).
Worktree/branch: `/Volumes/Hd 1tb/summa-slices/estado-windows-atomico` / `t3/estado-windows-atomico`,
base `summa-nativo/fase-1` `7f64b4cc` (sem push, sem trailer, sem subagentes, sem stash).
Não tocados: `ESTADO.md`, `PARIDADE.md`, `casca-real/src`, `casca.html`, `package.json`,
`package-lock.json`, `scripts/semente-*`, `scripts/guarda-sementes*`, `scripts/estado-travado/`,
`testes-janela/`; `node_modules` segue symlink da fase-1 (nenhum `npm install`/`npm ci`).
Sem build de app, sem lançar app/fiel, sem rede real, sem dados reais.

Progresso (linhas datadas):
- 09:00–09:05 leitura das regras, inventário Rust × fiel 1.5.3 e testes vermelhos escritos;
- 09:05–09:12 vermelho real (exit 101, `E0599` em `geometria.rs`; compilação inicial das deps porque o `debug` estava limpo);
- 09:12–09:18 migração para `config::gravar_atomico`/`gravar_atomico_privado`/`renomear_com_retry` e deduplicação dos escritores locais;
- 09:18–09:20 verde Rust (`362 passed; 0 failed; 1 ignored`) e gates JS (`check`, `verify:fidelidade`, `npm test`);
- 09:22 `../comum/pesado.sh rm -rf "$HOME/Library/Caches/summa-nativo/target-tauri/debug"` e limpeza dos temporários dos testes.

## (a) Inventário — escritas/renames de estado no Rust × fiel 1.5.3

Caminho único do projeto: `config::gravar_atomico` / `config::gravar_atomico_privado`
(`src-tauri/src/config.rs:35,39`, costura injetável em `:60`, temporário vizinho único +
`write_all` + `sync_all` + `renomear_com_retry` + `sync_all` da pasta + limpeza do temporário
em erro) e `config::renomear_com_retry` (`config.rs:112`: 8 tentativas, espera 50ms × tentativa,
só no Windows para `PermissionDenied`/5/32/33). Equivalente fiel de referência:
`desk/json-file.cjs:38-64` (`atomicWrite`: tmp ao lado + `fsyncSync` + `renameWithWindowsRetry`
em `:100-111` + `fsyncDirBestEffort`) e `desk/config-write.cjs:30`.

Linhas Rust são as finais (pós-migração), sob `summa-nativo/tauri/src-tauri/src/`.

| Estado em disco | Escritor Rust (final) | Fiel 1.5.3 (equivalente) | Atômico? Retry? fsync? |
|---|---|---|---|
| `config.json` | `config.rs:377` (`gravar_atomico`) | `config.cjs:230`, `config-write.cjs:30` → `atomicWrite` | sim; sim; sim (+ pasta) |
| `bookmarks.json` | `config.rs:400` (`gravar_atomico`) | `bookmarks.cjs:97-103` | tmp+rename cru (sem retry/fsync); porte: atômico+retry+fsync |
| `estado.json` (save do renderer) | `lib.rs:824` (`gravar_atomico`) | `course-state-host.cjs:108` → `atomicWrite` | sim; sim; sim |
| `estado.json` (mini) | `janela.rs:571` (`gravar_atomico`) | `course-state-host.cjs:108` (`persist` do main) | sim; sim; sim |
| `estado.json` (bounds) | `geometria.rs:273` (`gravar_atomico`) | `course-state-host.cjs:108` | sim; sim; sim |
| `rotulos-pagina.json` + quarentena | `lib.rs:702` (`gravar_atomico`); `lib.rs:633` (`renomear_com_retry`) | `pdf-host.cjs:68-79` grava em `desk.json` via `persist` (`atomicWrite`); quarentena `annotations.cjs:183-187` renameSync cru | escrita atômica+retry+fsync; quarentena com retry (antes rename cru) |
| `history-media.json` | `midia_registro.rs:115` (`gravar_atomico`) | `history-media-host.cjs` (registro em memória; sem arquivo próprio na fiel) | sim; sim; sim (extensão do porte) |
| `estudo/*.json` | `estudo.rs:151` (`gravar_atomico`) | `annotations.cjs:205-206` tmp+rename cru; `leitura-host.cjs:83,144` / `secao-quiz.cjs:180` `atomicWrite` | sim; sim; sim |
| `livros/<sha>/*.json`/bytes | `estudo.rs:351,358` (`gravar_atomico`) | `leitura-host.cjs:83,144` → `atomicWrite` | sim; sim; sim |
| notas `.md` (privado) | `estudo.rs:730` (`gravar_atomico_privado`) | `course-notes.cjs:172,218` | sim; sim; sim (0600 no unix) |
| `activity-docs/*-vN.html` | `estudo.rs:921` (`gravar_atomico`) | `activity-store.cjs:275-279` tmp+rename cru | porte: atômico+retry+fsync |
| exportação de chat `.md` | `estudo.rs:1421` (`gravar_atomico`) | `chat-export-host.cjs:73,78` `writeFileSync` direto | porte: atômico+retry+fsync |
| `janela-limites.json` (espelho do porte) | `geometria.rs:296-301` (`gravar_atomico`; antes `fs::write` direto em `:297`) | sem arquivo espelho na fiel (bounds em `desk.json` atômico) | sim; sim; sim |
| `pending.json` | `pending.rs:424` (`gravar_atomico`; antes `fs::write:431` + `rename:432`) | `pending.cjs:243-251` tmp+rename cru | porte: atômico+retry+fsync |
| `chat-pdf-grants.json` | `chatpdf.rs:236` (`gravar_atomico`; antes `create_dir/write:243` + `rename:250`) | `chat-pdf-grants.cjs:54-59` tmp+rename cru | porte: atômico+retry+fsync |
| `resume.json` | `retomada.rs:158` (`gravar_atomico`; antes `write:165` + `rename:172`) | `resume.cjs:105-111` tmp+rename cru | porte: atômico+retry+fsync |
| `free-promotions/<token>/journal.json` e `backups/*` | `promocao_diario.rs:44` delega a `config::gravar_atomico` (antes cópia local com `rename:69`) | `free-promotion.cjs:74-82` `writeJsonAtomic` tmp+rename cru; backups `copyFileSync` | porte: atômico+retry+fsync |
| backup `manifest.json`/`excluded.json`/ledger/`.gitignore`/journal | `copia.rs:184` delega a `config::gravar_atomico` (antes cópia local com `fs::write` sem fsync); chamadores `copiacria.rs:484,489`, `copiagit.rs:383,539,569,579,608`, `restauracao.rs:52` | `backup-files.cjs`/`backup-snapshot.cjs:134-135,265`/`git-backup.cjs:382,392,419,421,438` → `atomicWrite` | sim; sim; sim |
| versão de backup (pasta staging → final) | `copiacria.rs:498` (`renomear_com_retry`; antes `fs::rename`) | `backup-snapshot.cjs:136` `renameWithWindowsRetry` | retry sim |
| restauração (arquivos finais) | `restauracao.rs:381` (`renomear_com_retry`); config mesclada `restauracao.rs:788-791` (`gravar_atomico_privado`); rollback `restauracao.rs:976` (`gravar_atomico_privado`) | `restore-config.cjs:72` tmp wx 0600 + renameSync cru; rollback `:76` `writeFileSync` direto | porte: atômico+retry+fsync |
| git backup (mover entradas e exclude) | `copiagit.rs:600` (`renomear_com_retry`); `copiagit.rs:515` (`gravar_atomico`) | `git-backup.cjs:434` renameSync cru; `:367` `writeFileSync` direto | porte: retry/atômico |
| migração (pasta temporária → destino) | `migracao.rs:407` (`renomear_com_retry`) | — (fluxo do porte) | retry sim |
| promoção Livre (palco → pasta) | `promocao.rs:385` (`renomear_com_retry`) | `free-workspace-promotion.cjs:188,203,283` renameSync cru | retry sim |
| pacote GeoGebra (pasta staging → final) | `ggb_pack.rs:217` (`renomear_com_retry`) | `geogebra-pack.cjs:140` renameSync cru | retry sim |
| construções guardadas do GeoGebra | `ggb.rs:378` (`gravar_atomico`; leitura com `ler_texto_com_retry`) | `ggb-board.cjs:133` `writeFileSync` direto | porte: atômico+retry+fsync |
| descoberta da ponte Ambitus | `ambitus.rs:178` (`renomear_com_retry`) | `ambitus-bridge-host.cjs:73` renameSync cru | retry sim |
| importação de pacote (entradas no destino) | `pacote.rs:1116` (`gravar_atomico`) | `package-common.cjs:48` `writeFileSync` | sim; sim; sim |
| ponte/scripts do MCP e config do OpenCode (runtime) | `mesa.rs:356,372,375` e `opencode_config.rs:172` (`gravar_atomico`) | arquivos de runtime do porte | sim; sim; sim |

Escritas que continuam diretas por serem temporário/staging/log, não estado final visível:
`ggb_pack.rs:190,204,409` (staging antes do rename final com retry), `migracao.rs:196`
(cópia reescrita dentro da pasta temporária antes do rename final), `estudo.rs:1271`
(cópia temporária do `.xopp` para o Xournal++), `desklog.rs:39,102` (log/rotação),
`restauracao.rs:369` `copiar_arquivo` (backups `pre`/staging; a aplicação final usa
`copiar_via_temporario` com retry) e os `fs::copy` de staging em `copia.rs`/`copiacria.rs`/`copiagit.rs`.

## (b) O que mudou

- `config.rs`: `gravar_atomico_com_privacidade` agora delega a `gravar_atomico_costura`
  (deps injetáveis `escrever`/`renomear`; produção = `write_all`+`sync_all` e
  `renomear_com_retry`), mantendo o temporário único, fsync do arquivo e da pasta e limpeza
  em qualquer erro. Nenhuma duplicação nova.
- Migrados para o caminho único: `promocao_diario.rs` (removida a cópia local de
  `gravar_atomico`), `pending.rs`, `chatpdf.rs`, `retomada.rs`, `geometria.rs`
  (`gravar_guardados` agora devolve `Result<(), String>`; o chamador em `lib.rs:1287` ignora
  como antes), `lib.rs` (quarentena dos rótulos), `estudo.rs` (quarentena e `.bak` de livro),
  `copia.rs` (cópia local de `gravar_atomico` removida), `restauracao.rs` (config 0600,
  rollback e arquivos finais), `copiacria.rs`, `copiagit.rs`, `migracao.rs`, `promocao.rs`,
  `ggb_pack.rs`, `ambitus.rs`, `ggb.rs`, `pacote.rs`, `mesa.rs`, `opencode_config.rs`.
- Erros novos/mantidos nomeiam o valor recebido e o esperado (ex.: `gravar_atomico: recebido
  caminho ...; esperado gravar e sincronizar ...`, e os wrappers `pending_gravar`,
  `casca_chat_pdf_conceder`, `casca_retomada_gravar` prefixam o comando e o destino).

## (c) Testes — vermelho → verde

Vermelho real (antes de implementar; `cargo test --manifest-path src-tauri/Cargo.toml --lib`
pela trava `../comum/pesado.sh`, `HOME` temporário): exit 101,
`error[E0599]: no method named 'unwrap'/'unwrap_err' found for unit type '()'` em
`src/geometria.rs:712` e `:723` (`could not compile ... due to 2 previous errors`), porque o
teste novo cobra o `Result` de `gravar_guardados`; o teste do journal em
`promocao_diario.rs` e os de `pending/chatpdf/retomada` também foram escritos antes e cobram
limpeza do temporário e mensagem recebido/esperado.

Verde real (mesma trava, `HOME` temporário):
`test result: ok. 362 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out; finished in 1.65s`.

Testes novos (comportamento, diretório temporário, falha por injeção de dependência):
- `config.rs:940` `gravar_atomico_escrita_interrompida_preserva_destino_e_limpa_temporario`:
  escritor injetado grava metade e falha; destino antigo fica inteiro, erro cita recebido e
  esperado, sem temporário sobrando.
- `config.rs:970` `gravar_atomico_substitui_destino_existente_inteiro`: rename sobre destino
  existente troca o conteúdo inteiro sem sobra.
- `config.rs:925` (existente reforçado): rename falhando (destino pasta) preserva destino,
  cita recebido/esperado e limpa temporário.
- `promocao_diario.rs:345`, `pending.rs:785`, `chatpdf.rs:555`, `retomada.rs:462`,
  `geometria.rs:721`: destino como pasta → rename falha, destino preservado, erro com
  recebido/esperado, nenhum `.tmp` sobrando (vermelho antes nas quatro lojas/diário pelo
  temporário órfão; em geometria pelo tipo de retorno).

## Gates (saídas reais)

- `cargo test` pela trava `../comum/pesado.sh` (com
  `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri`,
  `CARGO_PROFILE_DEV_DEBUG=line-tables-only`, `HOME` temporário apagado no trap):
  vermelho exit 101 (`E0599` em `geometria.rs:712,723`); verde
  `test result: ok. 362 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out; finished in 1.65s`.
  Avisos só os pré-existentes (rustls deprecated, `estudo.rs` unused, `vista.rs`); o aviso
  novo de import não usado em `copia.rs` foi removido antes do verde.
- Limpeza da trava ao fim: `../comum/pesado.sh rm -rf "$HOME/Library/Caches/summa-nativo/target-tauri/debug"`
  → exit 0 (`debug` ausente depois).
- `npm run check` → exit 0:
  `check: sintaxe ok em 408 arquivos.` e
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs; 112 entrada(s) na allowlist conferem; 55 declarações no módulo travado.`
- `npm run verify:fidelidade` → exit 0:
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm test` inteiro em bash → exit 0:
  `ℹ tests 1071 / ℹ suites 9 / ℹ pass 1068 / ℹ fail 0 / ℹ cancelled 0 / ℹ skipped 3 / ℹ todo 0 / ℹ duration_ms 140992.778875`.
- `git diff --check` → sem saída (exit 0). Temporários dos testes novos removidos
  (`summa-atomico-*`, `summa-diario-*`, `summa-pending-rename-falha*`, `mesa-retomada-*`,
  `summa-geometria-teste`); os temporários alheios pré-existentes não foram tocados.

## Lacunas

1. O runner Windows real da CI é a prova de plataforma (rename preso por antivírus/indexador,
   leitura concorrente); aqui a prova é a costura injetável determinística em qualquer SO.
   Nenhum push foi feito.
2. Resíduos de load/save da linha A20 (`sidechatDetachedBounds`/`sidechatBounds`, `studyPlan`
   do topo, `sanitizeState` após restauração, `setBackgroundColor`/`appIcon.apply`, etc.) não
   foram tratados: esta fatia cobre o objetivo 1–4 do pedido (escrita atômica/rename com
   retry); A20 segue aberta.
3. A fiel tem módulos que gravam com tmp+rename cru sem fsync/retry (`pending.cjs:249-250`,
   `resume.cjs:109-110`, `chat-pdf-grants.cjs:57-58`, `bookmarks.cjs:101-102`,
   `free-promotion.cjs:77-79`, `annotations.cjs:205-206`); o porte é deliberadamente mais
   estrito nesses pontos (caminho atômico único com retry e fsync), divergência de robustez
   já assumida pela fatia de leitura.
4. `geometria::gravar_guardados` passou a devolver `Result`, mas o chamador em `lib.rs:1287`
   segue ignorando o erro (`let _ = ...`) para não mudar o comportamento de UI; se quiser
   aviso ao usuário, é uma decisão de produto fora desta fatia.
5. Escritas em staging/temporário/log listadas no fim de (a) continuam diretas por não serem
   o estado final visível; o rename final de todas elas que troca a pasta/arquivo visível já
   usa `renomear_com_retry` quando aplicável.

## Disco e limpeza

- `df -k /` final: 48.463.792 KiB livres (~46,2 GiB; ≥ 14.648.438 KiB exigidos); carga 1 min
  5.18. `debug` do `target-tauri` removido pela trava; nenhum processo iniciado por esta
  fatia ficou vivo; nenhum `target/` criado na worktree.
