# Resultado — estado-windows-leitura (leitura com retry no Windows)

Data: 2026-12-15 (início ~17:25 BRT, gates ~17:56 BRT).
Worktree/branch: `estado-windows-leitura` / `t3/estado-windows-leitura`, base `bd87713`
(sobre o merge `4a23ddf` da fase-1, cujo CI no Windows falhou em
`config::testes::gravar_atomico_publica_sem_leitura_rasgada_sob_concorrencia` com
`PermissionDenied`/`ERROR_ACCESS_DENIED` (5) em `read_to_string` durante a troca atômica).
Commit do código: `2cb73e3385583e364279614192a8dece1d928c98` ("Leitura com retry no Windows
para arquivos do gravar_atomico", sem trailer, sem push). Este RESULTADO entra no commit
seguinte, o HEAD da branch no momento da leitura.
Não tocados: `ESTADO.md`, `PARIDADE.md`, `casca-real/src`, `casca.html`.

Progresso (linhas datadas):
- 17:25–17:40 inventário Rust+JS e comparação com a fiel 1.5.3;
- ~17:45 teste vermelho registrado (exit 101, `E0425`);
- ~17:50 helper + aplicação nos leitores e correções de perda de dados;
- 17:56 gates Rust/JS verdes, `df` final conferido.

## (a) Inventário — escritores e leitores

Linhas citadas são as finais (pós-correção), arquivos sob `src-tauri/src/`.

Escritor central: `config::gravar_atomico` (`config.rs:35`, miolo
`gravar_atomico_com_privacidade:43`; variante privada `gravar_atomico_privado`).

| Arquivo em disco | Escritor (chamador) | Leitor(es) | Retry |
|---|---|---|---|
| `config.json` | `config.rs:354` (`casca_config_gravar`) | `ler_json_objeto` `config.rs:235` → `casca_config_ler`, `vault_path_do_dir`, `pasta_curso_do_dir` | sim |
| `bookmarks.json` | `config.rs:377` | `ler_json_objeto:235` → `casca_bookmarks_ler` | sim |
| `estado.json` (save do renderer) | `lib.rs:815` (`casca_gravar_estado`) | anterior do save `lib.rs:792`; boot `lib.rs:457`; idioma `lib.rs:315`; bounds `geometria.rs:185`; mini `janela.rs:500` | sim |
| `estado.json` (mini) | `janela.rs:529` (`gravar_mini`) | `lib.rs:792,457,315`, `geometria.rs:185`, `janela.rs:500` | sim |
| `estado.json` (bounds) | `geometria.rs:227` (`gravar_bounds_no_estado`) | idem | sim |
| `rotulos-pagina.json` | `lib.rs:699` (`casca_rotulos_save`) | `mapa_rotulos_de` `lib.rs:610` (get+save) | sim |
| `history-media.json` | `midia_registro.rs:115` | `registro_historico` `midia.rs:313` → `ler_midia_historico` | sim |
| `estudo/*.json` | `estudo.rs:151` (`gravar_estudo`) | `ler_estudo` `estudo.rs:88` (leitura `:118`) | sim |
| livros por sha (`*.json`/bytes) | `estudo.rs:351,358` (`gravar_livro`) | `ler_livro` `estudo.rs:311` (leitura `:313`) | sim |
| notas `.md` (privado) | `estudo.rs:825` (`gravar_nota`) | `ler_nota` `estudo.rs:776` | sim |
| `activity-docs/*-vN.html` | `estudo.rs:1016` | protocolo `mesa-activity://` `estudo.rs:1201` | sim |
| exportação de chat `.md` | `estudo.rs:1516` | nenhum leitor interno (caminho do usuário) | — |
| `janela-limites.json` | `geometria.rs:245` (`fs::write` direto, NÃO atômico) | `ler_guardados` `geometria.rs:232` | sim |

Segundo escritor homônimo (mesmo regime tmp+rename, teto próprio):
`copia::gravar_atomico` (`copia.rs:184`) grava manifesto/excluídos
(`copiacria.rs:484,489`), ledger/journal/`.gitignore`
(`copiagit.rs:383,539,569,579,608`) e planos da restauração
(`restauracao.rs:52`, via `gravar_json`). Todos os leitores desses arquivos passam por
`ler_json_tolerante` (`copia.rs:176`) → `ler_bytes_limitado` (`copia.rs:150`), agora com
retry dentro (metadata+abertura+leitura na costura). Chamadores desse caminho:
`ler_manifesto` (`copia.rs:200`), `ler_ledger` (`copiagit.rs:521`), journal
(`copiagit.rs:797`), restauração (ex.: `restauracao.rs:860,928,948,996,1060,1366,1648`)
e pacote (`pacote.rs:186,207,285,399,1706,1752`).

Escritores locais análogos (tmp+rename cru, sem `renomear_com_retry` — ver lacunas):
`promocao_diario::gravar_atomico:45` (journal em `:97`) lido por `ler_journal:76`;
`pending` (grava `:411`, rename `:432`) lido por `ler_loja:389`;
`chatpdf` (grava `:233`, rename `:250`) lido por `ler_loja:201`;
`retomada` (grava `:155`, rename `:172`) lido por `ler_loja:133`.
Nos três leitores de loja e no journal apliquei o retry de leitura.

JS/shim: nenhum leitor direto de disco no renderer ou no shim — a casca lê esses arquivos
só pelos comandos Rust (`casca_config_ler`, `casca_bookmarks_ler`,
`casca_gravar_estado`, `casca_rotulos_*`, `casca_estudo_ler`, ...)
via `invoke`. Os `readFileSync` nos `scripts/provar-*.mjs`/`capturar-*.mjs` são harness
de prova/captura fora do app; não foram tocados.

## (b) Achados — erro de leitura virando vazio/default regravado

Perda de dados possível ANTES da correção (corrigidos):

1. `janela.rs` `gravar_mini` (antes: `read_to_string(...).unwrap_or_else(|_| "{}")`):
   qualquer erro de leitura (inclusive o transitório do Windows) fazia o save fundir
   `miniBounds`/`miniAlwaysOnTop` num `"{}"` e regravar — apagando o `estado.json`
   inteiro. Correção: `NotFound` → `"{}"` (primeiro save, legítimo); qualquer outro
   erro, após o retry, recusa o save com erro nomeado (novo `janela.rs:519`).
2. `lib.rs` `casca_gravar_estado` (antes: `read_to_string(...).unwrap_or_default()`):
   erro de leitura fingia estado anterior vazio; o save regravava sem ressuscitar
   `bounds` nem os campos mini do disco — perda parcial silenciosa a cada save.
   Correção idêntica: `NotFound` → `""`; outro erro recusa o save (novo `lib.rs:792`).

Risco mitigado pelo retry, com o contrato tolerante mantido (erro permanente segue
colapsando como na fiel, mas o transitório não chega mais ao chamador):

3. `config.rs` `ler_json_objeto` (`.ok()?` → `None`): `casca_bookmarks_ler` devolve `{}`
   e `casca_config_ler` devolve `existe=false` em qualquer erro — um transitório podia
   virar loja vazia regravada pelo shim. Agora lê com retry (`config.rs:235`).
4. `copia.rs` `ler_bytes_limitado` (`.ok()?` → `None`): ledgers read-modify-write
   fundiam `None` num default e regravavam por cima (`copiagit.rs` `gravar_ledger`
   sobre `ler_ledger:521`; fusões da restauração com `unwrap_or(json!({}))`). Agora o
   retry cobre metadata+open+read (`copia.rs:150`); erro permanente segue `None`.
5. `lib.rs` `mapa_rotulos_de`: erro ≠ `NotFound` já era marcado "corrompido" (mapa vazio
   + quarentena antes de regravar — desenho do achado 9/P2). Com o retry, o transitório
   não é mais declarado corrompido. Residual: a quarentena ainda usa `fs::rename` cru
   (`lib.rs:624`, `quarentenar_rotulos_em`), que no Windows pode falhar em
   silêncio e deixar o `gravar_atomico` sobrescrever o arquivo "corrompido" — lacuna
   registrada abaixo, fora do escopo de leitura desta fatia.

Já corretos antes (só faltava o retry): `geometria.rs` `gravar_bounds_no_estado`
(`NotFound` → `"{}"`, outro erro → `Err`, mantido em `geometria.rs:221`);
`estudo.rs` `ler_estudo`/`ler_livro` (`NotFound` → `Ok(None)`, outro → `Err`);
`ler_nota` (propaga); `promocao_diario.rs` `ler_journal` (propaga);
`restauracao.rs:870` (`Err` → "configurações atuais ilegíveis: nada foi restaurado").

Leitura pura tolerante (erro → vazio/`None` sem regravação a partir daí; retry aplicado
para não devolver vazio falso): `midia.rs` `registro_historico:313` (o registro é
substituído inteiro a cada abertura, papel fiel), `config` via `ler_json_objeto`,
`lib.rs:315` (idioma salvo), `lib.rs:457` (`estado_json` do boot),
`geometria.rs:185` (bounds do estado), `geometria.rs:232` (limites espelhados),
`janela.rs:500` (`mini_salvo`), `copiagit.rs:379` (`.gitignore` gerado, determinístico).

Comparação com a fiel 1.5.3 (`/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153`, só leitura):

- `json-file.cjs:19-25`: `readJson` faz `readFileSync`+`parse` num `try/catch` que
  devolve `null` para tudo — ausente, corrompido e `EACCES`/`EBUSY` do Windows colapsam
  no mesmo `null`. Não há retry de leitura em lugar nenhum da fiel.
- `json-file.cjs:38-65`: `atomicWrite` (temporário ao lado + fsync + rename) é o regime
  que o porte espelha em `gravar_atomico`.
- `json-file.cjs:79-85,100-111`: `renameWithWindowsRetry` repete só no `win32` para
  `EPERM`/`EACCES`/`EBUSY`, 8 tentativas, espera `50ms × tentativa` — o molde do retry
  de leitura desta fatia (o porte já o espelhava no escritor).
- O risco de perda por leitura colapsada existe na própria fiel, nos mesmos moldes:
  `src/study-data/git-backup.cjs` (`readLedger` devolve default `{version:1,...}` e
  `writeLedger` grava por cima fundindo o patch), `src/study-data/backup-snapshot.cjs:263-265`
  (`writeStatus`: `current` ilegível → `{...patch}` regravado) e `config-write.cjs:16,30`
  (catch silencioso "ausente ou ilegível: segue sem os campos extras" → `atomicWrite`
  do mesclado). Logo, o retry de leitura é divergência deliberada do porte (pedida pelo
  Duet), não espelho: onde o contrato fiel é tolerante (`Option`/`null`), mantive o
  colapso para erro permanente; onde o save depende do conteúdo anterior (`gravar_mini`,
  `casca_gravar_estado`), o porte agora é mais estrito que a fiel e recusa gravar.

## (c) Mudança — helper único de leitura com retry

Em `config.rs`, ao lado de `renomear_com_retry` (cujo comportamento não mudou; só o
predicado compartilhado foi renomeado para `erro_transitorio_windows:82`):

- `ler_com_retry_costura:138` — costura injetável (`eh_windows`, `ler`, `dormir`), como
  `renomear_com_retry_costura`: repete no máximo 8 tentativas com espera crescente de
  `50ms × tentativa`, só com `eh_windows` e erro transitório
  (`ErrorKind::PermissionDenied` ou `raw_os_error` 5/32/33 — `ERROR_ACCESS_DENIED`,
  `ERROR_SHARING_VIOLATION`, `ERROR_LOCK_VIOLATION`). Esgotado, devolve o erro real da
  última tentativa — nunca vazio.
- `ler_bytes_com_retry:163` e `ler_texto_com_retry:173` — fachadas sobre
  `std::fs::read`/`read_to_string` com `cfg!(target_os = "windows")` e `thread::sleep`.

Aplicado aos leitores do inventário (a): `config` (config/bookmarks e teste concorrente
em `config.rs:717,749`), `lib.rs` (idioma, estado do boot, rótulos, anterior do save),
`janela.rs` (mini salvo e save do mini), `geometria.rs` (bounds do estado, save de
bounds, limites espelhados), `midia.rs` (registro do histórico), `copia.rs`
(`ler_bytes_limitado` inteiro na costura), `estudo.rs` (estudo, livro, nota, documento
do protocolo), `copiagit.rs` (`.gitignore`), `promocao_diario.rs` (journal),
`restauracao.rs` (bytes da config atual) e as lojas `pending.rs`, `chatpdf.rs`,
`retomada.rs`. Treze arquivos Rust no diff do código (203 inserções, 38 remoções).

## (d) Teste vermelho → verde

Testes novos em `config.rs` (antes da implementação, só os testes):

- `ler_com_retry_repete_no_windows_ate_passar_com_esperas_crescentes` (`config.rs:830`):
  erro 5 transitório 2×, sucesso na 3ª → devolve o conteúdo, 3 tentativas, esperas
  `[50ms, 100ms]`.
- `ler_com_retry_esgotado_devolve_o_erro_real_nao_vazio` (`config.rs:857`): erro 32
  sempre → 8 tentativas, 7 esperas, `Err` com `raw_os_error == 32` (nunca `Ok(vazio)`).
- `ler_com_retry_nao_repete_fora_do_windows_nem_erro_permanente` (`config.rs:874`):
  fora do Windows 1 tentativa; `NotFound` no Windows 1; `InvalidData` 1.

Vermelho real (registrado antes do helper, via `comum/pesado.sh`, HOME temporário):
`cargo test --manifest-path src-tauri/Cargo.toml --lib ler_com_retry` → exit 101,
`error[E0425]: cannot find function 'ler_com_retry_costura' in this scope` (×5),
`could not compile ... due to 5 previous errors; 3 warnings emitted` (warnings
pré-existentes: rustls deprecated, `estudo.rs` unused, `vista.rs`).

Verde real (mesma trava e HOME temporário):

- `cargo test --lib config::` → `12 passed; 0 failed`, incluindo os 3 novos e o
  concorrente `gravar_atomico_publica_sem_leitura_rasgada_sob_concorrencia`
  (`config.rs:703`), cujo leitor agora usa `ler_texto_com_retry` (`config.rs:717`)
  em vez do `read_to_string` cru que falhou na CI `4a23ddf`.
- `cargo test --lib` (suíte completa) → `336 passed; 0 failed; 1 ignored`
  (+ os binários doc/integração com 1 teste cada, verdes).

Limite declarado: a prova é determinística pela costura injetada em qualquer SO; o
Windows real (corrida de rename × leitura com antivírus/indexador de verdade) só o CI
mostra. Não empurrei a branch: o pedido permite, mas a costura prova o contrato
(transitório→conteúdo, esgotado→erro real, permanente→1 tentativa) sem depender da CI.
Se o rerun pós-merge voltar a falhar no Windows, este commit é o primeiro suspeito a
conferir no log (pode ser o rename cru residual das lacunas abaixo, não a leitura).

## Gates

- `cargo test` pela trava `summa-nativo/comum/pesado.sh`, um por vez, com
  `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=/Users/would/Library/Caches/summa-nativo/target-tauri`,
  `CARGO_PROFILE_DEV_DEBUG=line-tables-only` e `HOME` temporário (apagado ao fim de
  cada rodada; `RUSTUP_HOME` preservado para o toolchain): vermelho exit 101 →
  `config::` 12/12 → suíte `--lib` 336 passed, 0 failed. Avisos de compilação são os
  pré-existentes da base (rustls deprecated em `lib.rs`, `agora_ms` dead code, unused
  em `estudo.rs`/`vista.rs`); nenhum aviso novo nos trechos tocados.
- `npm run check` → exit 0, "sintaxe ok em 335 arquivos".
- `npm run verify:fidelidade` → exit 0, "673 arquivos conferem com desk/src v1.5.3".
- JS adjacentes/guardas: `node --test tests/verificar-sintaxe.test.mjs
  tests/verificar-fidelidade.test.mjs tests/guardas-ci.test.mjs
  tests/casca-config.test.mjs tests/casca-fatia-janela.test.mjs` → 65 pass, 0 fail.
- `casca.html` não tocado (mudança só em Rust); nenhum lançamento de app/fiel nesta
  fatia (nada para isolar via `scripts/isolamento-captura.mjs`).

## Lacunas

1. Windows real não exercitado (ver limite em (d)); nenhum push feito.
2. Quarentenas com rename cru permanecem: `quarentenar_rotulos_em` (`lib.rs:624`) e a
   quarentena do estudo — no Windows, falha silenciosa da quarentena + regravação
   sobrescreve o arquivo marcado. Correção natural: usar `renomear_com_retry`
   (fatia futura, fora do escopo "leitura" desta).
3. Escritores locais com rename cru permanecem: `promocao_diario.rs:69`,
   `pending.rs:432`, `chatpdf.rs:250`, `retomada.rs:172` (as leituras deles agora
   repetem; as escritas não). Idem `geometria.rs:245` (`fs::write` direto em
   `janela-limites.json`, truncando sem atômico — a leitura já repete).
4. Nas lojas `pending`/`retomada`, o `metadata` prévio à leitura continua fora do
   retry (só o `read_to_string` entrou na costura); um transitório aí ainda degrada
   para loja vazia naquela rodada, sem perda (o save seguinte relê).
5. Leitores tolerantes de contrato fiel (`Option`/default) seguem colapsando erro
   permanente — comportamento deliberado, espelho do `readJson` da fiel; só o
   transitório do Windows deixou de chegar neles.

## Disco e limpeza

- `df -k /` final: 50.199.660 KiB livres (≥ 28.311.896 KiB exigidos); carga 1 min 3.40.
- Árvore limpa após o commit deste RESULTADO; nenhum processo iniciado por esta fatia
  ficou vivo (builds só pela trava, HOMEs temporários removidos).
