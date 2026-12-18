# RESULTADO — adoção de pacote importado fiel à 1.5.3 (`adocao-pacote-fiel`)

Data: 18/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/adocao-pacote-fiel`,
branch `t3/adocao-pacote-fiel`, base `91b65083` (materias-descoberta-cofre).
Pedido `/Volumes/Hd 1tb/summa-slices/orq5/pedido-adocao-pacote-fiel.md` +
`comum-regras.md` (CARGO_TARGET_DIR=`/Volumes/Hd 1tb/summa-slices/orq5/target-agentes`,
relatório curto sem diff). Sem subagentes, sem abrir o app/captura, sem dados
reais, sem `npm install`, sem `pkill`/`killall`/`kill` por nome; `casca-real/src`
intocável; `casca.html` só pelo gerador (2x, a 2ª "shim inalterado"). A
allowlist encolheu 1 entrada órfã (ver §2); nenhuma linha nova.

Implementação: `b1f5e6f42833e150145e36f7c0aa2b1a8a9133cc` (commits
`06e012071b9f9831308bc34ddbfa8855532e79dd` Rust e `b1f5e6f4...` shim/prova/casca;
o relatório é commit posterior). CI (push na branch): run `50359677951` —
`success`, headSha `b1f5e6f42833e150145e36f7c0aa2b1a8a9133cc` —
https://github.com/FariaDev/Experimentos/actions/runs/50359677951 — `checagem
rápida` (windows/macos/linux) e `instaladores` (macos/windows/linux) verdes.

## 1. Tabela: passo da 1.5.3 | porte hoje (antes) | o que muda

| Passo da 1.5.3 (arquivo:linha) | Porte antes | O que muda |
|---|---|---|
| `adopt-package.cjs:22-31` `readLocal` (lstat, link, JSON ilegível/inválido) | `adotarMaterial` só lia `pdf-notes.json` via `casca_estudo_ler`; review/bookmarks/resume não eram lidos; erros engolidos | `casca_adocao_ler_local` (Rust, `lstat` sem seguir link) + parse/validação no módulo; mensagens `err.pkg.localSymlink`/`localUnreadable`/`localInvalid` com `describeReceived` fiel (`desk/src/locales/pt-BR.json:988-990`) |
| `:32-36` `put` (temp+rename 0600, backup bytes/`null`) | sem escrita transacional; `casca_estudo_gravar` sem backup | `casca_adocao_gravar_loja`: backup único por loja em memória e `gravar_atomico_privado` (0600) |
| `:39-51` loop dos 4 stores (`resolveNoteStore`, `{...old,[courseId]:slice}`, xopp) | só `pdf-notes` via `annotationsItems` (concat no array); review/bookmarks/resume não fundiam; xopp não filtrado | `adocao-pacote.mjs` funde os 4 `{...old,[courseId]:slice}`; anotações reancoradas (`package-source.cjs:42-95` + `annotations.cjs:407-422` portados); `casca_adocao_dentro_raizes` apaga `resume.xopp` fora de materialsDir/learningDir |
| `:43` raízes `materialsDir`/`learningDir` | resultado do import já traz os campos | mesmos campos; `casca_adocao_resolver_caminho`/`eh_absoluto`/`dentro_raizes` espelham `path.resolve`/`isAbsolute`/`insideRoots` |
| `:53-64` conversas (path check, só claude/opencode, create/update, sessions) | `record.conversations` ignorado | `casca_adocao_conversa_dentro` valida `conversas/` (`err.pkg.sessionOutside`, `:1000`); claude/opencode viram transcrição (`normalizarMensagensLegadas` + `criarConversaNativa`/`aplicarPatchConversa`) e `casca_adocao_criar_conversa` grava `conversations/<engine>-<uuid>.json` (nome derivado do descritor, nunca da webview); `pi` pulada sem ler |
| `:65` `writeConfiguration()` por último | `adotarCursoImportado` gravava a config PRIMEIRO | `adotarPacote` chama `escreverConfiguracao` (callback de `adotarCursoImportado`) após lojas e conversas |
| `:67-70` rollback (bytes de antes/remove + apaga criadas) | nenhum | `casca_adocao_desfazer` restaura bytes originais ou remove lojas novas e apaga as conversas criadas (`remover_conversa`); chamado em qualquer falha |
| `main.cjs:281` id repetido | checagem só dentro de `adotarCursoImportado` (na hora de gravar a config) | `verificarCursoImportado` chamado antes de qualquer leitura/escrita; `adotarCursoImportado` repete a guarda |
| `main.cjs:282` `next=normalize({...config,courses:[...,course]})` | `adotarCursoImportado` normaliza + `casca_config_gravar` | mantido sem mudar o formato do config atual |
| `main.cjs:283-284` `mergeCourses`, `courseStates[sessions/session]`, `persist(true)`, `initialData()` | não setava `courseStates`/sessions; retornava `{courses,state}` parcial | grava `courseStates[curso]=sanitizarEstadoCurso({sessions,session})` no `estado.json`, `gravarEstadoDaMesa` (falha só loga, como `persist`) e retorna `dadosMesaCorrente()` + pendentes |
| Layout dos dados (adaptação pedida) | 1.5.3: `runtime/review.json`, `runtime/pdf-notes.json`, `desk.json` | porte: `estudo/review.json` e `estudo/pdf-notes.json` (`casca_estudo_*`), `bookmarks.json`/`resume.json` na raiz, `conversations/` igual, sessões em `estado.json`; formatos atuais preservados (chave por `courseId`, `resume.pages/xopp`, array em `pdf-notes`) |
| Sem escrita em `estudo/tutor-sessoes.json`/`activities.json` | não havia | nada grava esses arquivos; prova e teste conferem ausência |

Citações extras da 1.5.3: `desk/src/study-data/adopt-package.cjs:1-73` inteiro;
`desk/main.cjs:280-285`; conversas nativas `desk/src/agents/conversations.cjs:230-340`
(`createNativeConversation`/`updateNativeConversation`).

## 2. Implementação

- `casca-real/adocao-pacote.mjs` (232 linhas): `adotarPacote` (ordem lojas →
  conversas → config; rollback em `catch`) + `hostAdocaoTauri` (só nome fechado
  de loja, destino do pacote e JSON do descritor; nenhum caminho de escrita).
- `casca-real/config-metodos.mjs:839-870`: `verificarCursoImportado` novo;
  `adotarCursoImportado` chama-o e continua gravando o config normalizado.
- `casca-real/shim-boot.mjs:6873-6912`: `adotarMaterial` fino (verifica id →
  `adotarPacote` → `courseStates`/estado → `dadosMesaCorrente`/pendentes).
- `scripts/gerar-shim-casca.mjs:99,224`: embute o módulo; `casca.html` gerado 2x.
- `src-tauri/src/adocao.rs` (466 linhas) com 11 comandos `casca_adocao_*`
  registrados em `lib.rs:2261-2272` (`mod adocao` em `lib.rs:21`): caminhos de
  escrita resolvidos de `dir_casca()` + lista fechada `LOJAS` e conversa em
  `conversations/<engine>-<id>.json`; `adocao_testes.rs` (174 linhas) com 5
  testes (link/layout/backup/rollback/desconto de conversa/path).
- Guarda-sementes: removida apenas a entrada órfã `casca-real/shim-boot.mjs
  backupPreguicoso` (a escrita de `pdf-notes.json` saiu de `backupPreguicoso`
  para o módulo/host); nenhuma entrada nova (57 conferem).

## 3. Prova contra a 1.5.3 real (`scripts/provar-adocao-pacote-153.mjs`)

`node scripts/provar-adocao-pacote-153.mjs <pasta desk da 1.5.3>` rodou com a
cópia somente leitura da v1.5.3, o `adoptPackage` real e a fiação real do porte
(`shareImportCourse` no shim + `adocao-pacote.mjs` + `config-metodos.mjs` sobre
a bancada Node que espelha os comandos Rust), no mesmo pacote sintético:

```
ok   sucesso — 4 lojas + 2 conversas + config + courseStates iguais; xopp interno preservado
ok   store-ja-com-outras-materias — outra matéria preservada nas 4 lojas e conversa existente intacta
ok   resume-xopp-fora-das-raizes — xopp externo vira "" nos dois lados (antes existia no destino)
ok   link-simbolico — mensagem igual: Dados locais review.json são um link simbólico; importação não aplicada.
ok   json-invalido — mensagens iguais (ilegível, objeto inválido) e rollback do já escrito
ok   conversa-fora-da-pasta — mensagem igual e tudo revertido (0 lojas, 0 conversas sobrando)
ok   falha-ao-gravar-config — erro igual; bytes de antes preservados nos dois lados
ok   id-repetido — erro igual antes de qualquer leitura/escrita da adoção
provar-adocao-pacote-153: 8 caso(s) ok contra a 1.5.3 real (desk)
```

Teste novo `tests/casca-adocao-pacote-fiel.test.mjs` (7 casos, shim real):
vermelho no código sem a correção (6 falhas: `initialData` ausente; merge de
outras matérias `Cannot read properties of undefined (reading 'length')`;
ordem config/conversa; `Missing expected rejection` em link simbólico, JSON
inválido e conversa fora; `id repetido` já passava) e verde depois:
`tests 7 / pass 7 / fail 0` (7/7).

## 4. Gates

- `npm run check`: sintaxe ok 590 arquivos; guarda-sementes 57 entradas ok.
- `npm test`: 1826 testes, 1823 pass, 0 fail, 3 skipped (inclui os 7 novos).
- `npm run verify:fidelidade`: ok — 673 arquivos iguais à v1.5.3.
- `npm run test:tear`: 200/200 passed.
- `git diff --check`: ok.
- `cargo test --lib --offline` via `../comum/pesado.sh` com
  `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home` e
  `CARGO_TARGET_DIR=/Volumes/Hd 1tb/summa-slices/orq5/target-agentes`:
  `453 passed; 0 failed; 1 ignored` (os 5 `adocao::testes_adocao` ok). O
  primeiro build acusou E0308 em `&mut trava()?` (guard) e foi corrigido antes
  do commit.

## 5. Lacunas

- Imagens de conversa adotadas ficam inline no descritor do porte (o Rust já
  documenta essa diferença em `pacote.rs`); a 1.5.3 externaliza anexos. A prova
  usa mensagens de texto.
- `casca_config_gravar` grava o config normalizado sem o merge de extras crus de
  `writeConfigPreservingExtras` (comportamento anterior do porte); na prova os
  JSONs finais normalizados ficaram iguais.
- O filtro de autorização de `resume.xopp` na leitura do payload continua no
  `conjuntoXopp` do porte; o `resume.json` gravado preserva o xopp interno como
  na 1.5.3.
