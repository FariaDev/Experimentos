# Migração para pasta própria (Summa Nativo)

Progresso:
- 2026-12-14: inventário da 1.5.3 (`/tmp/summa-nativo-ref`, só leitura): config em `Mesa de Estudos/config.json`; resto no runtime (`config.runtimePath` ou `Mesa de Estudos/runtime`): `desk.json`, lojas (`pdf-notes`, `review`, `review-schedule`, `study-stats`, `chat-library`).json, `livros/<sha>/`, `free/<id>/`, `learning/Courses/<id>`, `conversations/`, `sidechats/`, `activities/`, `exported/`, `ggb/`, `opencode-config/`, `opencode-workspaces/`, `desk.log`, `update.json`. `compile-cache/` fica na raiz de Mesa; perfil Chromium em `electron/`. localStorage da fiel guarda só preferências de interface (densidade, notify, support, overrides de teclas) — nada do estudo mora só lá; não é copiado (perfil novo do WebKit parte virgem).
- 2026-12-14: guarda `err.runtime.cannotChange` já existe no porte via host JS compartilhado (`casca-real/src/boot-ipc-host.mts:130`, intocável) — mantida como está. Leitores Rust (`opencode_processo::raiz_runtime`) leem `config.runtimePath`; a cópia neutraliza o campo para `""`.
- 2026-12-14: vermelho com o código atual — `cargo test migracao` falha com `E0425: cannot find function migrar_para_pasta_propria` (os testes novos não têm implementação).
- 2026-12-14: merge fast-forward de `1f5e7cd` (t3/guardas-ci) antes do commit final: workflow sem o passo Rust repetido e guarda do serve corrigida no Windows.
- 2026-12-14: implementada a cópia para `Summa Nativo` (temporária irmã + conferência por contagem/tamanho/SHA-256 + rename, trava entre aberturas, reescrita de caminhos por componente, `runtimePath` neutralizado, exclusões `compile-cache`/`electron`/symlinks/`.lock`/soquetes). Teste Node antigo removido (cobertura migrou para os testes Rust em `migracao_testes.rs`); passo Node correspondente saiu do workflow. Guarda de dados reais em `scripts/encerrar-captura.mjs` inclui `Summa Nativo` (teste `guardas-ci` atualizado: sentinelas 3).
- 2026-12-14: verde — `cargo test migracao` (HOME temporário, via pesado.sh): 7 passed, 0 failed. Node: `tests/guardas-ci.test.mjs` 25 pass, 0 fail.
- Caminhos absolutos nos JSON copiados são reescritos por componente (separadores `/` e `\`; no Windows a comparação ignora maiúsculas) somente quando sobem da raiz de `Mesa de Estudos` ou do runtime efetivo; externos (cofre ou matéria fora) ficam iguais. JSON ilegível é copiado byte a byte e registrado em `json_sem_interpretacao`. Sem teto de tamanho (a conferência é por contagem/tamanho/SHA-256 da cópia temporária).

## Arquivo da 1.5.3 → lugar no porte → quem lê

| Origem (raiz/runtime) | Porte (`Summa Nativo`) | Leitura no porte |
|---|---|---|
| `config.json` (raiz) | `config.json` (`runtimePath` → `""`) | `config.rs`, JS (boot/cofre), `livre.rs` |
| `runtime/**/desk.json` | `estado.json` | `geometria.rs` (`ler_guardados_do_estado`), `lib.rs` (idioma) |
| `runtime/pdf-notes.json` | `estudo/pdf-notes.json` | `estudo.rs::ler_estudo` |
| `runtime/review.json` | `estudo/review.json` | idem |
| `runtime/review-schedule.json` | `estudo/review-schedule.json` | idem |
| `runtime/study-stats.json` | `estudo/study-stats.json` | idem |
| `runtime/chat-library.json` | `estudo/chat-library.json` | idem |
| `runtime/livros/<sha>/` | `livros/<sha>/` | `estudo.rs::listar_livros/ler_livro` |
| `runtime/free/<id>/` | `free/<id>/` | `pasta_raiz_nota` (sessão Livre), `livre.rs` |
| `runtime/learning/Courses/<id>/` | `learning/Courses/<id>/` (via `courses[].path` reescrito) | `pasta_curso_do_dir` + notas do curso |
| `runtime/{conversations,sidechats,activities,exported,ggb,opencode-config,opencode-workspaces}/`, `desk.log`, `update.json` e demais | mesmo relativo na raiz do porte | copiados; leitura própria parcial/none hoje (registrado, não perdido) |

Não copiado: `compile-cache/`, `electron/` (perfil do Chromium; localStorage guarda só preferências de interface da fiel), symlinks (registrados em `ignorados`), `*.lock` e não-regulares (soquetes/travas). Cofre dentro do runtime segue a mesma reescrita.

Lacunas:
- Ponta a ponta com o binário real não rodou nesta fatia (CI dos 3 SOs roda o cargo test completo com HOME temporário e sem `SUMMA_NATIVO_CASCA_DIR` nos testes Rust da migração).
- Pastas copiadas sem leitor no porte hoje (`conversations`, `sidechats`, `activities` etc.) ficam preservadas na cópia para quando o leitor existir.
- 2026-12-14: merge de `ebc7034` (t3/guardas-ci, `crate::caminho::canonico`): conflito só no teste de pasta do `lib.rs`, resolvido mantendo a forma `PathBuf` do merge com o nome novo `Summa Nativo` (e os asserts do legado em `PathBuf`). Pós-merge: `cargo test migracao` 7/7, `pasta_sem_env` 1/1, `guardas-ci` Node 26/26. A migração não usa `canonicalize` direto (comparação por componente de texto do caminho).

## Revisão 1 (4024f37 reprovada) — correções

- Trava do SO (`File::try_lock`), esquecida não prende mais; erros de leitura da origem abortam com caminho; links recriados sem seguir (externo igual, interno reescrito) e abortam se o SO não deixar criar; só `update.lock` do runtime é ignorado; JSON reescrito só o do app e sem troca copia os bytes originais; reescrita exige caminho absoluto (`\` só no Windows) e compara grafia dada e canônica; colisão: runtime vence, menos `config.json`/`config.*` da raiz; `fs::copy` em fluxo com permissão e data preservadas; origem conferida de novo após copiar (mudou → repete uma vez, depois erro pedindo fechar a Summa); `electron/` (raiz e runtime) e `opencode/` fora; `config.json` ilegível é erro; Mesa sem config/runtime é app novo.
- Falha mostra diálogo nativo (pt/en pelo idioma do processo) antes de sair; ignorados e JSON ilegível vão para o `desk.log` da cópia.
- `runtimePath` diferente da pasta da casca é recusado em `casca_config_gravar` com o texto fiel (pt/en); salvar sem mexer (payload com a própria pasta) e vazio continuam passando.
- E2E com binário real em `tests/migracao-pasta-e2e.test.mjs` (passo no CI após o build, HOME temporário e sem `SUMMA_NATIVO_CASCA_DIR` via `semCascaDir` do isolamento): copia, shims de estudo/livros leem da cópia, MD5 da origem igual, 2ª abertura não recopia. Inventário dos testes Rust compara SHA-256, tamanho, data, permissão e alvo de link.
- Vermelho da revisão: 7 testes novos falharam no código de 4024f37 (6 passaram). Verde: `cargo test migracao` 14/14; E2E local com binário debug desta árvore 1/1.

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
