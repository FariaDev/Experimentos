# Migração para pasta própria (Summa Nativo)

Branch `t3/migracao-pasta` (base `summa-nativo/fase-1` `5ce4d9a`), worktree
`/Volumes/Hd 1tb/summa-slices/migracao-pasta`. Revisão 1 reprovada em
`4024f37`; correções em `8b9321f` (merge da fase-1 em `8f71557`); correções
da revisão 2 (orquestradora) no commit final desta branch.

## O que a migração faz

Na primeira abertura sem `SUMMA_NATIVO_CASCA_DIR`, o porte copia a pasta
efetiva da 1.5.3 (`Mesa de Estudos`: `config.json` da raiz + runtime, que é
`config.runtimePath` ou `Mesa de Estudos/runtime`) para a pasta própria
`Summa Nativo` ao lado, nos 3 SOs, e só grava na cópia.

- **Origem só lida:** nada é criado, alterado ou apagado em `Mesa de Estudos`
  nem no runtime apontado por `runtimePath`. Inventário de origem por
  SHA-256, tamanho, data, permissão e alvo de link antes/depois.
- **Atômica:** cópia numa pasta temporária irmã (`.Summa Nativo.migracao-tmp`),
  conferência de contagem, tamanho, SHA-256 de cada arquivo e alvo de cada
  link, depois `rename` para `Summa Nativo`. Queda no meio descarta a
  temporária na abertura seguinte. Destino já com dados nunca é copiado nem
  sobrescrito.
- **Duas aberturas:** trava do SO (`File::try_lock`) no arquivo irmão
  `Summa Nativo.migracao.lock`; a trava é do processo, então um arquivo
  esquecido por queda não prende a próxima abertura (e a trava órfã é
  detectada pelo PID morto só no script de build, não aqui: o lock do SO já
  solta sozinho).
- **Origem aberta durante a cópia:** tamanho/data/alvo de cada entrada são
  reconferidos depois de copiar; mudou → descarta a temporária e repete 1×;
  persistindo → erro pedindo fechar a Summa 1.5.3, sem criar o destino.
- **Falha:** mostra diálogo nativo (pt/en pelo idioma resolvido do processo)
  com título, o que houve e o que fazer, e encerra sem criar a pasta do
  porte. Itens ignorados e JSON ilegível vão para o `desk.log` da cópia.
- **Sem 1.5.3 instalada / Mesa só com `compile-cache`:** app novo normal.
  `config.json` existente e ilegível, ou `runtimePath` apontando para pasta
  ausente, são erro claro — nunca copia runtime velho nem abre vazio.
- **`runtimePath`:** neutralizado para `""` na cópia em todo `config.json`
  (inclusive quando o config não tem outro caminho a reescrever); na tela,
  `casca_config_gravar` recusa valor não vazio diferente da pasta da casca
  com o texto fiel `err.runtime.cannotChange` (pt/en); vazio e o payload
  inicial (`cfg.runtimePath || dirCasca()`) continuam passando.

## O que é copiado, excluído e reescrito

- **Excluído:** `compile-cache/` e `electron/` (perfil do Chromium; a
  fidelidade de localStorage só guarda preferências de interface da fiel,
  nada do estudo); `electron/` e `opencode/` dentro do runtime (binário
  baixado); `update.lock` do runtime (trava conhecida do app); não-regulares
  (soquetes/travas). `.lock` do aluno (ex.: `Cargo.lock` de matéria) copia.
- **Links simbólicos:** recriados sem seguir — alvo externo igual, alvo
  interno (absoluto ou relativo, com `.`/`..` normalizados) reescrito para o
  mapa do porte; se o SO não deixar criar, aborta com erro claro. O código
  versionado da 1.5.3 em `casca-real/src` não cria symlinks (grep sem
  `symlinkSync`/`symlink(`); os links reais de `learning/Courses/<id>`
  (`Sources`, `_state.md`, `LEARNER.md`, `TUTOR.md`, `.pi`) vêm do ambiente
  do tutor/agente externo. No Windows a recriação usa `symlink_dir`/
  `symlink_file` e pode abortar sem privilégio de link — erro claro, não
  perda silenciosa.
- **Caminhos absolutos em JSON do app:** reescritos por componente (nunca
  por prefixo de texto), nas grafias dada e canônica das raízes (`/var` ×
  `/private/var`); `\` só separa caminho no Windows e a comparação ignora
  maiúsculas; `.`/`..` são normalizados; caminho externo (cofre, matéria
  fora) fica igual. Se nenhum caminho muda, os bytes originais são copiados
  sem passar por `Value` (formatação, números grandes e chaves repetidas
  preservados). JSON do aluno em `learning/Courses/**` e `free/**` (fora
  `workspace.json`) não é reescrito nem reserializado.
- **Lista de JSON do app reescritos** (`eh_json_do_app`, extraída do código
  da 1.5.3): `config.json`, `estado.json` (o `desk.json`), `bookmarks.json`,
  `resume.json`, `pending.json`, `update.json`, `installed-app.json`,
  `ggb-bridge.json`; as cinco lojas em `estudo/` (`pdf-notes.json`,
  `review.json`, `review-schedule.json`, `study-stats.json`,
  `chat-library.json`); `livros/<id>/{indice,leitura,marcas}.json`;
  `free/<id>/workspace.json`. `pdf-drafts.json` guarda chave relativa e
  rascunho (sem caminho absoluto da origem); `tutor.json`, `quiz-secoes.json`,
  `provas-capitulos.json` e `exercicios.json` guardam só conteúdo/estado sem
  caminho da origem; `mesa-backup.json`/`auto.json` ficam fora do runtime ou
  guardam destino externo de backup.
- **`file://` e `.jsonl`:** o código da 1.5.3 não grava `file://` em JSON de
  estado (as URI `file://` de `opencode-images.mts` são anexo efêmero do
  prompt, não arquivo do aluno). `pi-*.jsonl`, `conversations/`,
  `sidechats/` e demais `.jsonl` são copiados byte a byte, sem reescrita; se
  houver caminho da origem dentro deles, ele continua apontando para a
  origem — o porte ainda não lê esses arquivos (tabela abaixo).
- **Colisão de nomes** (versões antigas do porte gravaram `estado.json`/
  `estudo/` na raiz de `Mesa de Estudos`): o runtime vence, menos
  `config.json` e `config.*`, que são da raiz. `config.json` e `config.*` da
  raiz também vencem colisão com o runtime.
- **Permissão e data:** `fs::copy` em fluxo (sem carregar arquivo inteiro na
  memória) + permissão preservada e mtime reposto; arquivos reescritos
  recebem modo e mtime da origem.

## Arquivo da 1.5.3 → lugar no porte → quem lê

| Origem (raiz/runtime) | Porte (`Summa Nativo`) | Leitura no porte |
|---|---|---|
| `config.json` (raiz) | `config.json` (`runtimePath` → `""`) | `config.rs`, JS (boot/cofre), `livre.rs` |
| `runtime/desk.json` | `estado.json` | `geometria.rs`, `lib.rs` (idioma) |
| `runtime/{pdf-notes,review,review-schedule,study-stats,chat-library}.json` | `estudo/<nome>.json` | `estudo.rs::ler_estudo` |
| `runtime/livros/<sha>/` | `livros/<sha>/` | `estudo.rs::listar_livros/ler_livro` |
| `runtime/free/<id>/` | `free/<id>/` | `pasta_raiz_nota` (sessão Livre), `livre.rs` |
| `runtime/learning/Courses/<id>/` | `learning/Courses/<id>/` (via `courses[].path` reescrito) | `pasta_curso_do_dir` + notas do curso |
| `runtime/{conversations,sidechats,activities,exported,ggb,opencode-config,opencode-workspaces}/`, `desk.log`, `update.json` e demais | mesmo relativo na raiz do porte | copiados; leitura própria parcial/nenhuma hoje (registrado, não perdido) |

## O que o aluno tem na 1.5.3 e (ainda) não vê no porte

Copiado e preservado na cópia, mas sem leitor no porte hoje:

| Na 1.5.3 | Recurso da tela |
|---|---|
| `conversations/pi-*.jsonl` e conversas Claude | histórico do Chat do tutor |
| `sidechats/` | chat lateral (janela desanexada) |
| `activities/` | ponte de atividades/painel de presença |
| `pi-ui.jsonl`, `opened-links.jsonl` | rastro de UI/links abertos |
| `exported/` | exportações feitas (PDF/chat) |
| `update.json` | estado do atualizador da fiel |
| `desk.log` (histórico) | log de diagnóstico (o porte anexa o seu) |
| `opencode-workspaces/`, `opencode-config/` na raiz da cópia | o porte procura workspaces em `<casca>/runtime/`; nada é lido da raiz copiada |
| `radicais/` | exercícios de radicais (tela de estudo) |

## Correções da revisão 1 (4024f37 → 8b9321f)

1. Trava do SO (`File::try_lock`); arquivo esquecido não prende.
2. Erros de leitura da origem abortam com o caminho na mensagem (coleta e
   conferência propagam `Result`, sem `.flatten()`).
3. Links recriados sem seguir (externo igual, interno reescrito; falha
   aborta). Revisão 2: também relativos e com `.`/`..`.
4. Só `update.lock` do runtime é ignorado; `.lock` do aluno copia.
5. JSON reescrito só nos arquivos do app listados acima; sem troca, copia os
   bytes originais. Revisão 2: `config.json` sempre regrava quando
   `runtimePath` era preenchido.
6. Exige caminho absoluto; `\` só no Windows; `.jsonl` copia cru; `.`/`..`
   normalizados.
7. Colisão: runtime vence, menos `config.json`/`config.*` da raiz.
8. `fs::copy` em fluxo + permissão e data preservadas.
9. Origem reconferida pós-cópia; mudou → repete 1×, depois erro pedindo
   fechar a Summa.
10. `electron/` (raiz e runtime) e `opencode/` fora.
11. `config.json` ilegível é erro, sem criar destino.
12. Mesa sem config/runtime (ou só `compile-cache`) é app novo.
13. Grafia dada e canônica (`crate::caminho::canonico`) na reescrita, na
    comparação de raízes e na exclusão da subárvore do runtime dentro de Mesa.
14. Diálogo nativo pt/en bloqueante antes de sair; ignorados e JSON ilegível
    vão para o `desk.log` da cópia. Revisão 2: a leitura do idioma
    (`idioma_salvo_do_estado`) e a construção do estado inicial não criam
    mais a pasta do porte antes da migração (nem no caminho de falha).
15. Recusa de `runtimePath` diferente da pasta da casca em
    `casca_config_gravar` com o texto fiel pt/en; intacto/vazio passam.
16. E2E com binário real em `tests/migracao-pasta-e2e.test.mjs`, passo no CI
    após o build nos 3 SOs, HOME/APPDATA/XDG temporários e sem
    `SUMMA_NATIVO_CASCA_DIR` (`semCascaDir` do isolamento). Revisão 2: a
    semente do E2E passou a usar a mesma base do ambiente isolado no Linux
    (`XDG_CONFIG_HOME`) e no Windows (`APPDATA`) — antes só casava no macOS.
17. Inventário Rust e E2E por SHA-256, tamanho, data, permissão (Unix) e alvo
    de link; shims reais de estudo e livros leem da cópia no E2E.
18. Lista do que é copiado e ainda não lido acima (só lista, sem implementar).

## Correções da revisão 2 (orquestradora, sobre 8b9321f)

Achados na revisão item por item e corrigidos no commit final desta branch,
com teste novo em `migracao_testes.rs`/`migracao-pasta-e2e.test.mjs`:

- **`runtimePath` não neutralizado quando o config não tinha outra troca:**
  `copiar_arquivo` limpava `runtimePath` no `Value`, mas decidia copiar os
  bytes originais por `trocas == 0`; um `config.json` só com `runtimePath`
  (ou com cursos externos) saía com o caminho antigo apontando para a
  origem. Agora a neutralização força a regravação; teste
  `config_so_com_runtime_path_neutraliza_na_copia`.
- **Pasta `Summa Nativo` criada antes da migração (e na falha):**
  `ler_config_inicial` (avaliado antes do `setup`) chama
  `idioma_salvo_do_estado`, que usava `dir_casca()` (criava a pasta), e o
  próprio diálogo de falha repetia isso. Agora `idioma_salvo_do_estado` lê
  com `dir_casca_sem_criar()`; teste filho
  `idioma_salvo_do_estado_nao_cria_pasta_do_porte`.
- **E2E com base errada fora do macOS:** `semear153` usava
  `caminhosDeDadosReais` sem `appdata`/`xdgConfig`, semeando em
  `homeIso/.config` (Linux) e `homeIso/AppData/Roaming` (Windows) enquanto
  o app isolado usa `base/xdg-config` e `base/roaming`. Agora usa o mesmo
  `ambienteIsolado(..., {semCascaDir: true})` do filho.
- **Inventário do E2E:** passou de MD5 só de conteúdo para SHA-256 +
  tamanho + data (segundos) + permissão (fora do Windows) + alvo de link,
  com executável de data antiga e permissão 0755 na semente; confere
  permissão/data preservadas, `runtimePath` neutralizado e origem intacta.
- **Links relativos:** alvo relativo interno (inclusive com `..`) agora é
  resolvido contra a pasta do link na origem e aponta para o caminho do
  mapa no destino; relativo externo mantém o alvo; componente `.`/`..` é
  normalizado antes da reescrita; teste
  `links_relativos_internos_sao_reescritos_para_o_mapa_do_porte`.
- **Raiz com link (`/var` × `/private/var`):** `mesmo_caminho` passou a
  comparar canonicalizado quando os dois existem, e a exclusão da subárvore
  do runtime dentro de Mesa usa a comparação canônica; teste
  `origem_por_link_canonico_nao_duplica_runtime`.
- **Origem mudando durante a coleta:** teste direto de `origem_alterada`
  (`origem_alterada_reprova_mudanca_durante_a_coleta`); o fluxo de
  retentativa 1× foi revisado por leitura, sem teste concorrente
  determinístico (lacuna declarada).
- **Comparação de caminhos nos testes Rust no Windows:** os asserts de
  `config.json` e de `pdf-notes.json` comparavam texto com `/` fixo, mas o
  caminho reescrito sai com separador nativo (`\`) no Windows; passaram a
  comparar `Path`/`PathBuf` (e o `pdf-notes.json` é interpretado em vez de
  `contains`). CI `49434917733` reprovou só nesses dois asserts de teste no
  Windows (macOS e Linux verdes, E2E verde nos dois).
- **E2E dentro do `npm test` em runner sem display:** com o target em cache,
  o `npm test` do Linux encontrou o binário release antes do build e tentou
  abrir o app sem display (`Failed to initialize GTK`), reprovando o CI
  `49437416756` (macOS e Windows verdes, E2E verde nos dois). Agora o E2E
  só roda com `E2E_MIGRACAO_EXIGIR=1` (passo do CI depois do build, com
  `xvfb-run` no Linux) ou com `SUMMA_NATIVO_BINARIO_E2E` explícito; no
  `npm test` comum fica `skipped` declarando o motivo.
- **Cobertura Node dos shims trazida de volta:** `tests/migracao-pasta-shims.test.mjs`
  roda em `npm test` sem binário/GUI e prova os shims reais de estudo e
  livros lendo `estudo/`, `livros/<id>/` e `free/` da cópia no layout do
  porte, inclusive `marcas.json`, salvar página anterior preservando o
  `leuAte` e marcar trecho depois de revisitar página lida. O E2E também
  passou a conferir marcas e a preservação do `leuAte` na cópia real.

Vermelho/verde medidos: no código de 4024f37 a revisão 1 registrou 7 falhas
comportamentais novas (32 s, trava velha); no código de 8b9321f os 14 testes
de `cargo test migracao` passavam. Na revisão 2, os novos testes foram
escritos para falhar em 8b9321f por comportamento (não foi refeita a
compilação do código antigo; o vermelho é por construção: o config só com
`runtimePath` copiava bytes originais, `idioma_salvo_do_estado` chamava
`dir_casca()`, links relativos ficavam com `desk.json`, e a raiz por link
duplicava a subárvore `runtime/`). Verde medido no commit final:
`cargo test --locked --release --features tauri/custom-protocol migracao`
19/19; `node --test tests/guardas-ci.test.mjs tests/migracao-pasta-shims.test.mjs`
27/27; `node scripts/verificar-sintaxe.mjs` ok em 315 arquivos.

CI da branch: `49434917733` (macOS e Linux verdes com E2E verde; Windows
reprovou só dois asserts de texto com `/` nos testes, corrigidos);
`49437416756` (macOS e Windows verdes com cargo test completo e E2E verde
no Windows; Linux reprovou o `npm test` porque o E2E sem gating tentou abrir
binário cacheado sem display, corrigido). O run final é o do commit desta
revisão.

## Lacunas

- E2E nos 3 SOs: verde no CI da branch nos três (Linux/macOS em
  `49434917733`, Windows em `49437416756`); a prova local de macOS com o
  bundle release desta árvore final é a parte do Mac desta entrega.
- Diálogo nativo de falha não exercitado em tela (headless); caminho de
  erro coberto pelos testes de `migrar_para_pasta_propria` e pelo teste de
  não criação da pasta.
- Retentativa quando a origem muda durante a cópia tem só o detector testado
  (`origem_alterada`), não a corrida com a 1.5.3 gravando.
- Symlinks no Windows: `symlink_dir`/`symlink_file` exigem privilégio de
  link; sem ele a migração aborta com erro claro. O teste de links da
  suíte Rust é `#[cfg(unix)]`; o E2E tenta criar link com `junction` só no
  Windows quando permitido.
- Pastas copiadas sem leitor no porte hoje (`conversations`, `sidechats`,
  `activities`, `exported`, `opencode-config`, `opencode-workspaces`,
  `radicais`, etc.) ficam preservadas na cópia para quando o leitor existir.
