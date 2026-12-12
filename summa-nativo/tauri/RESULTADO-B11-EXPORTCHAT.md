# B.11 exportChat — exportar conversa (P0 da revisão da biblioteca)

P0-1 de `REVISAO-B11-AREA-BIBLIOTECA.md` (revisão somente-leitura da área
de biblioteca e arquivos; nesta worktree o texto foi lido do commit
`f80f70f` da revisão, que não é ancestral da base — o achado confere com
o código dos dois lados): o `exportChat` do porte **sempre lançava** e
nada era exportado, embora o `PARIDADE.md` marcasse "exportar conversa"
como `[x]`. Esta fatia entrega a exportação fiel: corpo Markdown e nome
datados da 1.5.3, rótulos nos dois idiomas, destino pelo diálogo de
salvar (o mecanismo da fiel, com o equivalente Tauri) e o contrato
`{saved:true,file}` / `{saved:false}` / erro que o renderer consome.
Renderer byte-fiel intocado (`casca-real/src/`, `verify:fidelidade` 673
verde — ver §Prova). A lista fechada do `estudo.rs` **não** foi afrouxada:
a escrita mora num comando dedicado, como a fatia sugerida da revisão.

## O que o fiel faz (1.5.3, `/tmp/summa-nativo-ref/desk`)

| Etapa | Fiel (arquivo:linha) |
|---|---|
| Preload: `exportChat:()=>invoke('export-chat')` | `preload.cjs:450` |
| Quem chama no renderer: `exportSession()` — `r?.saved` → toast `session.exported` com o basename de `r.file`; erro → toast `e.message`; comando da paleta idem | `src/main.mjs:294`, `:728` |
| Nome da matéria: curso corrente ou o id, senão `export.fallbackCourse` | `chat-export-host.cjs:35` |
| Caminho Pi: lê o JSONL da sessão (ilegível → loga e segue vazio), só `user`/`assistant`, texto + `[imagem anexada]`, envio só-imagem sem a marca (#109) | `chat-export-host.cjs:36-54` |
| Caminhos nativos (claude/opencode): `exportConversationMarkdown` sobre as mensagens resolvidas; registro ausente → `err.opencode.recordMissing` | `chat-export-host.cjs:55-65` (`:60` o erro) |
| Formato nativo: `# Summa — <curso>`, `Exportado em <iso>`, `## Você`/`## Claude`/`## OpenCode`/`## Pi`, texto trimado, imagem marcada em `![alt](data:…;base64,…)` com alt escapado, imagem comum `[imagem anexada]` | `src/agents/history.cjs:405-428` (nomes `:376`, escape `:380-382`, só-imagem `:414`) |
| Rótulos no idioma da interface (`export.you`, `export.imageAttached`, `export.exportedOn`, `talk.imageMarkedPage*`) | `chat-export-host.cjs:29-34`; `src/locales/pt-BR.json:1130-1134,3013-3014`, `en.json` idem |
| Nome do arquivo: `Mesa — <curso seguro> — AAAA-MM-DD HH.mm.md` (local) | `chat-export-host.cjs:66-68` |
| Destino: `<vaultPath>/Summa` se o cofre existe, senão `runtime/exported`; em runtime de teste grava direto e devolve `{saved:true,file}` | `chat-export-host.cjs:69-75` |
| Fora do teste: diálogo de salvar (`defaultPath` = o alvo acima); cancelar → `{saved:false}`; salvar → grava no caminho escolhido, revela no gerenciador e devolve `{saved:true,file}` | `chat-export-host.cjs:76-80` |
| Testes fiéis do host (Pi, nativo com imagem marcada, só-imagem) | `tests/chat-export-host.test.mjs:18,43,67` |

## O que o porte fazia (antes desta fatia) — a causa do P0

- `exportChat` (`casca-real/apoio-shim.mjs:628-641`): formato próprio
  (`# <rótulo da sessão>`, `**Aluno:** …`, assistente cru, sem data, sem
  rótulos i18n, sem filtro de imagem, sem imagem marcada), nome fixo
  `exportacao-chat.md`, gravado via
  `invoke('casca_estudo_gravar', {nome, texto})`.
- O comando recusava **sempre**, por duas portas independentes:
  `src-tauri/src/estudo.rs:22` (a lista `NOMES_ESTUDO` não contém
  `exportacao-chat.md`, recusa em `:57-59`) e `:116-118` (`gravar_estudo`
  exige JSON válido — Markdown nunca passa). Logo todo
  `desk.exportChat()` rejeitava e o renderer nunca recebia
  `{saved,file}`.
- Prova/captura: zero ocorrências de `exportChat` em `tests/*.mjs` e
  nenhuma captura — a afirmação do item "Biblioteca de conversas …
  exportar conversa" do `PARIDADE.md` não se sustentava para o exportar
  (ver a nota no PARIDADE desta fatia).

## O que foi portado

| Etapa | Porte (arquivo:linha) |
|---|---|
| `exportChat` com o mesmo contrato: sem sessão na loja ou histórico ilegível → erro fiel `err.opencode.recordMissing` no idioma da UI (nunca cria sessão vazia fingindo sucesso); senão monta o corpo fiel sobre o histórico convertido e chama o comando dedicado; devolve `{saved:true,file}` ou `{saved:false}` | `casca-real/apoio-shim.mjs:730` |
| Rótulos dos dois idiomas (`export.*`, `talk.imageMarkedPage*`, `recordMissing`, textos exatos dos locales 1.5.3), corpo no formato do `exportConversationMarkdown` (só-imagem filtrado, ferramenta/pensamento fora, imagem marcada em data URL com alt escapado) e nome datado fiel — espelhos locais, porque o bloco embutido remove imports fora da lista do gerador | `casca-real/apoio-shim.mjs:140` (rótulos), `:198` (`corpoMarkdownExportacao`), `:223` (`nomeArquivoExportacao`) |
| Fiação nova do idioma da UI e da matéria corrente (o `languageHost`/`courses` fiéis); matéria sintética com o mesmo nome do `dadosIniciais` | `casca-real/shim-boot.mjs:2625` (`idiomaUi`), `:2626` (`fatosExportacao`) |
| Comando dedicado `casca_exportar_chat`: valida o nome sugerido, costura de prova grava direto no caminho configurado (espelho do `envRuntime` fiel, sem diálogo/revelação; costura inválida é erro nomeado), senão abre o diálogo nativo de salvar sugerindo `<casca_dir>/exported/<nome>` (o `runtime/exported` fiel); cancelar → `{saved:false}`; salvar → escrita atômica + revelar; retorno `{saved,file}` | `src-tauri/src/janela.rs:593` (retorno `:555`, revelação `:565`) |
| Tipo `salvar` no diálogo genérico (costura: absoluto `.md` ainda inexistente; nativo: `blocking_save_file` com filtro Markdown) | `src-tauri/src/janela.rs:472` (costura), `:492` (nativo) |
| Escrita confinada e atômica do Markdown: caminho absoluto `.md`, nunca diretório, teto de 32 MiB, pais criados, temporário+rename como os demais comandos; nome sugerido validado como nome puro `.md` | `src-tauri/src/estudo.rs:1248` (`gravar_exportacao`), `:1238` (`nome_exportacao_valido`), `:1232` (teto) |
| Registro do comando no handler | `src-tauri/src/lib.rs:1248` |
| `casca.html` regenerado pelo gerador (CSP novo) | `casca.html` |

Comando Rust novo: só `casca_exportar_chat` (e o tipo `salvar` no
`casca_escolher` existente). A lista `NOMES_ESTUDO` e a exigência de JSON
do `casca_estudo_gravar` ficam intactas — nenhum `.md` genérico entra no
estudo. `casca-real/src/` não foi tocado.

## Prova (saídas reais desta fatia)

- **Teste novo** `tests/casca-b11-exportchat.test.mjs` (7/7), fakes
  nomeados, um tripwire de regressão em cada nível (`casca_estudo_gravar`
  neste caminho falha o teste):
  1. fábrica: conversa sintética (pergunta, resposta com
     pensamento+ferramenta de leitura com página marcada, envio
     só-imagem, resposta) → arquivo existe no destino com o nome
     `Mesa — Cálculo-1 — AAAA-MM-DD HH.mm.md`, corpo com
     `# Summa — Cálculo/1`, `Exportado em <iso>`, `## Você`,
     `## OpenCode` (texto sem pensamento/ferramenta), imagem marcada
     `![Página 2 de Aula 1.pdf com marcas do tutor](data:image/png;base64,QUJD)`,
     marca/frase do só-imagem ausentes; retorno `{saved:true,file}`.
  2. Fábrica: diálogo cancelado → `{saved:false}` e nenhum arquivo novo.
  3. Fábrica: loja sem conversa → o erro fiel exato, em pt-BR e em en.
  4. Fábrica: tutor desligado → stub nomeado `exportChat` (resolve
     `undefined` logado, sem fingir sucesso).
  5. `window.desk` real (shim-boot): exporta a conversa da loja com o
     cabeçalho `Estudo (B.1)`.
  6. `window.desk` real: sem sessão corrente, rejeita com o erro fiel
     (não cria sessão vazia).
  7. Bloco embutido do `casca.html` em VM: o `exportChat` novo está no
     artefato e rejeita com o erro fiel na loja vazia.
  
  O caminho inteiro que o renderer usa está coberto por teste: o
  renderer chama só `window.desk.exportChat()` (`src/main.mjs:294`) e
  consome `{saved,file}`/erro — provado nos três níveis acima, com a
  escrita do comando exercitada pelo fake nomeado que grava como o Rust
  e a escrita Rust em si provada em cargo (abaixo). O que o teste não
  cobre é só o painel nativo do SO (§Limites).
- **`npm test` completo**: `tests 395, pass 395, fail 0` (inclui os 7
  novos).
- **`verify:fidelidade`**: `ok — 673 arquivos conferem com desk/src
  v1.5.3 (nenhum byte divergiu)` — `casca-real/src/` intocado.
- **`cargo test --lib`** pela trava (`comum/pesado.sh`,
  `CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri`, carga
  2,78 no início): `118 passed; 0 failed; 1 ignored`, com o teste novo
  `estudo::testes::exportacao_grava_markdown_atomico_e_recusa_fora_do_contrato`
  verde (nome datado Markdown byte a byte sem temporário sobrando;
  recusas de caminho relativo, extensão errada, diretório como alvo e
  texto acima do teto, com o valor recebido e o esperado no erro —
  mesmo aviso pré-existente de variável não usada em `estudo.rs:1117`,
  fora desta fatia).
- Disco no início: 41.626.112 KiB livres (≥ piso de 26.214.400 KiB);
  carga 1,34. Sem `tmutil`. `node_modules` instalado para a suíte é
  removido ao fim (artefato local, não commitado).

## Limites honestos

- **Diálogo nativo de salvar e revelação não exercitados em GUI**:
  o painel `blocking_save_file` do Tauri e o `open -R` de revelação não
  foram abertos em janela nesta fatia (o mesmo tipo de lacuna das
  fatias anteriores; `test:janela` é da suíte do orquestrador no
  merge). **Dono: suíte GUI no merge.** A costura de prova
  (`SUMMA_NATIVO_CASCA_ESCOLHA`) grava sem painel, como o runtime de
  teste fiel — é por ela (e pelo fake nomeado dela no JS) que o caminho
  é provado sem GUI.
- **Pasta sugerida é a da casca, não o cofre**: sugere-se
  `<casca_dir>/exported/` (o `runtime/exported` fiel). Escrever em
  `<vaultPath>/Summa` quebraria o isolamento da casca e é da fatia de
  transferência para produção (R16 da revisão geral); no diálogo a
  pessoa escolhe o destino final, como no fiel.
- **Revelação só no macOS** (`open -R`): em Windows/Linux o arquivo é
  gravado e o retorno é o mesmo, sem revelar no gerenciador (o fiel
  revela em todos; sem novo plugin nesta fatia).
- **Marcas de turno recusado (#551) não entram**: o fiel nativo injeta
  `> <marca>` após a pergunta dona; o porte não produz turn marks no
  histórico convertido (pré-existente no `converterHistoricoTutor`),
  então a exportação não tem o que injetar. Fora desta fatia.
- **Imagens de usuário não chegam à exportação**: o
  `converterHistoricoTutor` (pré-existente) só carrega texto das falas
  do aluno, então imagem comum de usuário não vira `[imagem anexada]`
  neste caminho — limitação do conversor, não do exportChat. As
  imagens marcadas de página (do tutor) saem em data URL como no fiel,
  e o filtro do envio só-imagem está provado.
- **Teto de 32 MiB no Rust** (o fiel não tem teto na escrita): guarda
  do porte; acima dele o erro sobe ao renderer como os demais erros do
  comando (toast com a mensagem).
- **Tutor desligado** mantém o padrão do porte (stub nomeado resolve
  `undefined`, logado): o histórico vem do servidor do tutor e, sem ele,
  não há conversa a exportar. O fiel não tem esse estado (o host está
  sempre presente); registrado no teste como terceiro desfecho.
- **Matéria sintética**: o cabeçalho e o nome saem da matéria corrente
  da casca (`Estudo (B.1)`/`Livre`, a mesma fonte do `dadosIniciais`);
  lista de matérias real é da transferência.

## Arquivos

- `casca-real/apoio-shim.mjs`: `exportChat` fiel + rótulos/corpo/nome.
- `casca-real/shim-boot.mjs`: fiação `idiomaUi`/`fatosExportacao`.
- `src-tauri/src/janela.rs`: `casca_exportar_chat`, tipo `salvar` no diálogo.
- `src-tauri/src/estudo.rs`: `gravar_exportacao` + `nome_exportacao_valido` + 1 teste cargo.
- `src-tauri/src/lib.rs`: comando registrado no handler.
- `casca.html`: regenerado (`node scripts/gerar-shim-casca.mjs`).
- `tests/casca-b11-exportchat.test.mjs` (novo): 7 fumos.
- `summa-nativo/fase-1/PARIDADE.md`: nota no item de exportar conversa.
