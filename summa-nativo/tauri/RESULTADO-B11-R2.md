# B.11 R2 — Biblioteca de conversas (revisão geral, achado R2)

## O que era

`window.desk.libraryChats`, `libraryChatOpen` e `libraryChatUpdate` não
existiam nos shims do porte: o Proxy de `casca-real/shim-boot.mjs`
resolvia `undefined` para os três. Efeitos, no renderer byte-fiel:

- o diálogo "Organizar sessões" abria sempre vazio
  (`casca-real/src/conversation-library.mjs:84`, refresh com fileiras
  `undefined` vira lista vazia);
- editar título/assunto/favorito fingia salvar — toast após o
  `undefined`, nada gravado (`conversation-library.mjs`, caminho de
  `salvar()` → `host.libraryChatUpdate`);
- retomar uma conversa da biblioteca não carregava nada (`main.mjs:292`,
  `resume` → `libraryChatOpen` → `loadCourse(undefined)`).

## O fiel (1.5.3, `/tmp/summa-nativo-ref`)

- Preload: `desk/preload.cjs:587-593` — `libraryChats`,
  `libraryChatOpen` (id como string ≤40), `libraryChatUpdate`
  (`asPlain` + `asString` + patch `asPlain`).
- Host: `desk/session-library-host.cjs:46-61` (autorizadas: sessões de
  cada matéria + livres não promovidas, sem título nas de matéria) e
  `:94-101` (os três handlers; abrir troca de matéria e devolve o
  `initialData`).
- Loja de rótulos: `desk/src/study-data/chat-library.cjs:1-141` —
  arquivo `chat-library.json` `{version:1, items:{chave:{title, topic,
  favorite}}}`, chave `[cursoId, caminhoRelativo]`, id
  `chat-<sha256(chave)[:32]>`, tetos 160/80, favorito booleano, escrita
  atômica 0600, lista ordenada favorito > recentes > título pt-BR com
  o título caindo para título/prévia/sem-título.

## O que foi entregue (porte)

- `casca-real/biblioteca-shim.mjs` (novo) — espelho da loja fiel:
  identidade (`:91`), montagem das fileiras (`:164`), validações do
  update (`validarPatchBiblioteca`), resolve (`:239`) e os três
  métodos (`criarBiblioteca:219`, métodos em `:255/:260/:270`). Erro
  sobe ao chamador em todos os caminhos; gravação que falha não vira
  toast de sucesso.
- `casca-real/shim-boot.mjs` — fiação: `autorizadasBiblioteca`
  (`:2127`) lê a mesma loja do método `conversations`
  (`tutor-sessoes.json`, via apoio) e o índice livre não promovido,
  marca `current` por escopo; `criarBiblioteca` (`:2179`) com leitura/
  escrita de `chat-library.json` via `casca_estudo_ler/gravar` e
  abertura (`abrirEntrada`) que troca de mesa via `switchCourse` e
  delega ao `openSession` já embrulhado (suspensão do lateral,
  geração de revisão, hidratação livre). Spread no `deskReal` em
  `:2458`. Autorizada de matéria vai sem título, como no host fiel —
  a fileira cai para a prévia.
- `src-tauri/src/estudo.rs:30` — `chat-library.json` entra na lista
  fechada de nomes do estudo (mesma pasta dos demais arquivos da
  casca).
- `scripts/gerar-shim-casca.mjs` — `biblioteca-shim.mjs` embutido no
  bloco clássico do `casca.html` (commitado, gerado).
- `tests/casca-b11-r2-biblioteca.test.mjs` (novo, 10 testes) —
  fábrica lista → abrir → editar → reler sobre fakes nomeados com as
  validações fiéis; fiação no `window.desk` real sobre invoke fake; e
  execução do bloco embutido do `casca.html` em VM.

## Regresão pega pela prova visual (corrigida na fatia)

O primeiro par de capturas do porte abriu o diálogo vazio: o log dizia
`STUB desk.libraryChats`. Causa: o import usava alias
(`ARQUIVO_ROTULOS as ARQUIVO_ROTULOS_BIBLIOTECA`), que existe em
módulo mas não no bloco clássico concatenado — só o nome exportado do
módulo irmão resolve. Em VM o bloco lançava `ReferenceError:
ARQUIVO_ROTULOS_BIBLIOTECA is not defined` ao listar. Correção: nome
original no import/uso + o teste de VM acima, que executa o bloco
embutido e lista a loja semeada. O sufixo `_BIBLIOTECA` também saiu de
`MAX_ID` (colidia com o `const MAX_ID` de
`casca-real/src/opencode-providers-state.mjs` no mesmo escopo).

## Prova

- `node --test tests/casca-b11-r2-biblioteca.test.mjs` → 10 pass.
- `npm test` completo → 371 pass, 0 fail.
- `npm run verify:fidelidade` → `ok — 673 arquivos conferem com
  desk/src v1.5.3`.
- `cargo test` pela trava (`CARGO_TARGET_DIR=~/Library/Caches/
  summa-nativo/target-tauri ../../comum/pesado.sh cargo test`) →
  108 passed, 0 failed, 1 ignored.
- Capturas do diálogo nos dois temas, MESMO tamanho (2382×1526,
  bounds lógicos 1191×763 semeados iguais nos dois runtimes):
  `capturas-prova-b11r2/153-claro-biblioteca.png`,
  `153-escuro-biblioteca.png`, `tauri-claro-biblioteca.png`,
  `tauri-escuro-biblioteca.png` (logs irmãos com o estado lido).
  Scripts: `scripts/capturar-153-b11r2.mjs` (cópia própria da 1.5.3,
  duas sessões nativas + rótulo favorito/assunto semeados, clique em
  `#conv-library` por CDP) e `scripts/provar-tauri-b11r2.mjs` (bundle
  real, cliques por gestos.swift no título da sessão e no item
  "Organizar sessões...", log `REAL desk.libraryChats "2 conversa(s)
  autorizada(s) com rótulos"` nos dois temas).
  Conferência pessoal das quatro fotos: o diálogo é idêntico nos dois
  lados nos dois temas — mesma fileira favorita no topo com título do
  rótulo ("Equações — treino"), assunto-chip "Equação", prévia, data
  (29/05 e 28/05, 17:26) e a sessão atual sem assunto. Fora do
  diálogo, o fundo é o sintético conhecido do porte (selos da barra
  "Caderno 1"/"Plano · agora:…", título "Conversa 1" do apoio), igual
  às demais fatias.
- Item "Biblioteca de conversas…" do `fase-1/PARIDADE.md` virou de
  `[~]` para `[x]` citando este par.

## Limites honestos

- A identidade do porte hasheia o descritor da sessão
  (`tutor/ses_local_N`, `free-session:<id>` ou o caminho nativo do
  índice livre), não o caminho absoluto relativo ao runtime como a
  fiel. O id continua opaco, estável e validado por
  `^chat-[a-f0-9]{32}$`; o renderer nunca vê o caminho.
- A loja de rótulos é o mesmo `chat-library.json`, mas a leitura/
  escrita passa pelos comandos Rust da casca (lista fechada, teto de
  8 MiB no Rust; sem o `lstat` anti-symlink e o rename 0600 do host
  fiel — a validação de formato/tetos é a mesma, linha a linha).
- Abrir pela biblioteca delega ao `openSession` do porte (com tutor
  desligado, o stub resolve `undefined` e o método lança
  "Sessão não encontrada nesta matéria." — nunca sucesso fingido).
  Sessão livre promovida não entra na lista, como na fiel; abrir
  outra matéria troca de mesa pela troca de curso do porte.
- `libraryChatUpdate` devolve a fileira relida; se a entrada sumir
  entre o resolve e a relista, devolve `undefined` como a fiel.
- Não rodei bundle assinado, `test:janela` nem `test:atualizador`
  (o orquestrador roda no merge, como pedido).
