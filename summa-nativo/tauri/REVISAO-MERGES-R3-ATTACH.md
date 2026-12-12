# Revisão somente-leitura — merges R3 backup/share e attachChatPDF (2026-12-12)

Revisor: subagente Ember (só leitura de código; sem editar produto, sem
build pesado, sem lançar app). Tip conferido no início:
`619ec75` (sobre o esperado `b7a6bff`) na worktree
`t3/revisao-merges-r3-attach`. Fiel consultada em
`/tmp/summa-nativo-ref` (Summa 1.5.3, só leitura); abaixo, caminhos
`desk/…` são dessa raiz e `tauri/…` são do porte. Único arquivo tocado
por esta revisão: este documento.

## Veredito

Nenhum achado P0. Os 16 métodos, os tetos, o journal, as guardas, o
`.mesa-git`, o `.mesa-materia` e o caminho do chip do `attachChatPDF`
estão conformes nos pares conferidos. Achados: 1× P1 (`restoreConfig`)
e 6× P2 (textos de erro, diálogo de pasta, tabela de textos, resíduo
no PARIDADE). Os 3 reparos do `7fbe3ff` estão conformes e o pin pt-BR
não enfraqueceu assert algum. A virada `[x]` do `attachChatPDF` se
sustenta pelo par 2382×1526 para o gesto fotografado (anexar → chip),
com os limites já declarados no RESULTADO da fatia.

| ID | Frente | Achado |
|---|---|---|
| P1-1 | R3 restoreConfig | Executáveis do snapshot são instalados sem a guarda fiel; falha vira rollback total em vez de aviso; prefixo de erro duplicado |
| P2-1 | R3 textos EN | `err.zip.inflate` em inglês diverge da fiel |
| P2-2 | R3 erros Rust | Frases de falha de restore são paráfrases, não os textos fiéis |
| P2-3 | R3 diálogos | Diálogo de pasta sem criar pasta nova; filtro `.mesa-materia` com rótulo fora do locale |
| P2-4 | R3 textos | 4 chaves `err.pkg.local*`/`sessionOutside` fora da tabela do porte (sem uso atual por essa tabela) |
| P2-5 | attach PARIDADE | Texto residual sob o `[x]` diz o contrário do flip |
| P2-6 | R3 journal | Entrada `config.json` no journal do restoreConfig sem deduplicação |

## Frente 1 — R3 backup/share (merge `8d75360` + reparos `7fbe3ff`)

### Os 16 métodos desk.* — conforme

Fiel: `desk/preload.cjs:325-330` (16 nomes nos canais
`backup-*`/`share-*`) + host `desk/study-backup-host.cjs:13-61`.
Porte: os mesmos 16 nomes escritos no `deskReal` em
`tauri/casca-real/shim-boot.mjs:3601-3605`, sobre
`montarMetodosBackup` (`tauri/casca-real/backup-metodos-shim.mjs:130-220`)
e a fábrica `criarBackupShim` (`tauri/casca-real/backup-shim.mjs:39`).
Conferido método a método (assinatura do renderer → comando Rust):
`backupStatus:131`, `backupList:132`, `backupPickFolder:137`,
`backupConfig:142` (com `err.backup.badConfig` em patch não-objeto,
fiel `study-backup-host.cjs:20`), `backupRun:148` (label cortado em
160, fiel `:26`; idem `backup-metodos-shim.mjs:150`), `backupVerify:152`,
`backupRestorePreview:153`, `backupRestoreApply:154`,
`backupRestoreCancel:155`, `backupActiveCourse:156` (fallback
`Livre`/`Free` = `free.tab` fiel, `study-backup-host.cjs:51`),
`backupGitPush:161`, `sharePickFile:162`, `shareExportCourse:167`
(`conversations === true`, fiel `:56`), `shareImportPreview:186`,
`shareImportCourse:192`, `backupOpenFolder:212`.
A confirmação de restore mora no shim
(`backup-shim.mjs:281-300`, textos `backup.restoreNative.*`) como no
host fiel (`study-backup-host.cjs:35-41,49`); cancelar no diálogo não
chama o Rust (`backup-shim.mjs:300` × teste
`casca-b11-r3-backup.test.mjs:206-208`). Guarda de um diálogo por vez
nos dois lados (`study-backup-host.cjs:34-36` ×
`backup-shim.mjs:65,285`).

### Textos fiéis (pt/en) — conforme, com P2-1 e P2-4

Comparação executada (script Node importando `backup-textos.mjs` ×
`desk/src/locales/{pt-BR,en}.json`, escopo backup/git/pkg/zip e
afins): 104 chaves no porte; **0 diferenças em pt-BR** nas chaves
cobertas; **1 diferença em en**: `err.zip.inflate` —
fiel `desk/src/locales/en.json:1118` "corrupted zip (inflate of
{name}): {detail}" × porte `tauri/casca-real/backup-textos.mjs:200`
"zip corrupted (inflate of {name}): {detail}" (P2-1; só inglês, só
esta chave).

P2-4: `err.pkg.localInvalid`, `err.pkg.localSymlink`,
`err.pkg.localUnreadable` e `err.pkg.sessionOutside` (fiel
`desk/src/locales/pt-BR.json:988-990,1000`, usadas por
`desk/src/study-data/adopt-package.cjs:25,28,29,55`) não estão em
`backup-textos.mjs`. Hoje nenhum caminho do porte pede essas chaves
à tabela do backup (a cópia byte-fiel de `adopt-package.cjs` em
`tauri/casca-real/src/` usa o `message()` dos locales completos, que
as têm); o risco é só se um caminho futuro do `backup-shim` as pedir
— aí `mensagemBackup` (`backup-textos.mjs:223-227`) devolveria a
própria chave. As demais ausências do escopo largo
(`err.idle.*` além de `operation`, `err.sidechat.*` além de `busy`)
são de outras fatias, não do R3.

### Tetos — conforme

| Teto | Fiel | Porte |
|---|---|---|
| Zip: entradas/entrada/total/razão/zip | `zipkit.cjs:95-101` (20000, 256 MiB, 2 GiB, 1000, 2 GiB) | `zipmin.rs:245-255` (iguais) |
| Zip: caminho máximo | `zipkit.cjs:41` (1024) | `zipmin.rs:170` (1024) |
| Git: timeout/buffer | `git-backup.cjs:84-85` (120000 ms, 64 MiB) | `copiagit.rs:24-25` (iguais) |
| Transcrição importada | `package-import.cjs:212` (50000) | `pacote.rs:23` + `backup-regras.mjs:271` (50000) |
| Store do pacote | `package-source.cjs:25` (8 MiB) | `pacote.rs:22` (8 MiB) |
| Label do backup / nome na importação | `study-backup-host.cjs:26,58` (160) | `backup-metodos-shim.mjs:150`, `backup-shim.mjs:381` (160) |

Ordem de conferência do leitor de zip também espelha a fiel
(tamanho da entrada antes do inflate, divergência de tamanho
comprimido, razão, CRC, total — `zipkit.cjs:171-200` ×
`zipmin.rs:339-382`). A escrita recusa >65535 entradas nos dois
(`zipkit.cjs:272` × `zipmin.rs:458-460`).

### Journal de restore — conforme (estrutura), com P2-6

Fiel: `desk/src/study-data/backup.cjs:229-231` cria
`.backup/journal/<planId>.json` antes da primeira escrita, regrava a
cada arquivo (`:279,282,292`), rollback pelo diário (`:315-354`) e
recuperação de não-finalizados (`:359-377`). Porte:
`tauri/src-tauri/src/restauracao.rs:37` (mesmo caminho),
`:784-793` (mesmos campos `planId/snapshotId/started/replaced/
created/finished/error`), gravações em `:936,947,980`, rollback em
`:1019-1066`, recuperação em `:1078+`. Planos em
`.backup/restore/<id>.json` dos dois lados (`backup.cjs:193` ×
`restauracao.rs:28-31`).

P2-6: no bloco do `restoreConfig`, o porte empurra `config.json` em
`replaced`/`created` sem a deduplicação que o laço principal faz
(`restauracao.rs:925-947` × `:966-971`); se `config.json` já estiver
no plano, o journal pode ganhar entrada repetida (rollback idempotente,
efeito só cosmético no diário).

### P1-1 — restoreConfig sem a guarda de executáveis da fiel

Fiel (`desk/src/study-data/restore-config.cjs:15-28,33-47,61-80`):
ao restaurar a config externa, preserva os executáveis salvos
(`claudePath/xournalPath/opencodePath` de `executable-host.cjs`,
`piPath` sai do arquivo), recusa config alvo simbólica, grava com
modo `0600`, remapeia matérias também na config externa, e qualquer
falha vira **aviso** (`restoreWarnings`) com os dados de antes
devolvidos — a restauração segue. Porte
(`restauracao.rs:952-975`): copia `external/mesa-config.json` verbatim
sobre `config.json` — sem preservar executáveis, sem tirar `piPath`,
sem checar symlink do alvo, sem remapear a config externa — e, se o
staging sumiu, devolve `Err` (`:959`), que faz o restore inteiro
sofrer rollback (`:797-800`) em vez de seguir com aviso. Agravante
visível: a mensagem de `:959` já começa com "a restauração falhou e
foi desfeita: ", e o chamador prefixa de novo (`:800`), então o erro
mostrado sai com o prefixo duplicado. Mitigante registrada: no porte
o `config.json` da casca isolada não é a fonte dos binários do tutor
(fake), então o caminho hostil não executa daqui — mas o contrato de
fidelidade (B-01 da fiel) e a semântica de falha ficam quebrados.

### P2-2 — frases de falha do restore no Rust são paráfrases

A tabela do porte tem os textos fiéis
(`backup-textos.mjs:30-31`, iguais a `desk/src/locales/pt-BR.json:698-699`),
mas o Rust não os usa nas falhas de aplicação:

- Fiel `desk/src/study-data/backup.cjs:307`: "restauração falhou e
  foi revertida: {detail}" / "…(rollback incompleto: {rollback})".
  Porte `restauracao.rs:800,807`: "a restauração falhou e foi
  desfeita: …" / "a restauração falhou e o rollback foi parcial: …;
  rollback: …".
- Fiel `backup.cjs:195` (`err.backup.planMissing`, sem sufixo) ×
  porte `restauracao.rs:720` "prévia não encontrada: {id} (prepare
  de novo)".

O mesmo padrão de frase curta em pt-BR aparece nos outros erros do
Rust (`copia.rs:25,44,774`). É a convenção do porte para o Rust
(registrada no RESULTADO da fatia), mas nestes dois casos o texto
**visível ao usuário** (o painel embrulha com `backup.msg.restoreFail`,
`backup-shim.mjs:313`) não é o da fiel, e em sistema en o usuário vê
pt-BR onde a fiel veria inglês. Por isso P2, não conforme.

### Guardas, .mesa-git, .mesa-materia — conforme

- Guardas de destino/git: fiel
  `desk/src/study-data/backup-services.cjs:213-258` (runtime antes
  do app nos dois guardas; `gitInApp` com clash nomeado) × porte
  `tauri/src-tauri/src/copia.rs:714-790` (mesma ordem e mesmos
  textos; a lista de raízes do app é a decisão registrada nº 2 do
  RESULTADO R3). Sanitização do remoto conferida nos dois lados:
  fiel `desk/src/study-data/git-backup.cjs:147-162` × espelho JS
  `backup-metodos-shim.mjs:8-22` e Rust `copiagit.rs:165-183`
  (remove userinfo, apara `/` final, sem guardar credencial).
- `.mesa-git`: fiel `git-backup.cjs:14` × porte `copiagit.rs:22`.
- `.mesa-materia`: fiel `desk/src/study-data/package-common.cjs:13`
  × porte `pacote.rs:17`; filtro do diálogo no porte em
  `janela.rs:845` (ver P2-3 quanto ao rótulo).
- `backupOpenFolder`: costura `SUMMA_NATIVO_CASCA_SEM_ABRIR=1` pula o
  `open` (`janela.rs:1035-1049`), como o `shell.openPath` fiel via
  costura de teste.

### P2-3 — diálogos de pasta e de matéria

- **Criar pasta:** a fiel pede `openDirectory` **com**
  `createDirectory` (`desk/study-backup-host.cjs:15`), então dá para
  criar a pasta de backup nova dentro do diálogo. O porte chama
  `blocking_pick_folder()` puro (`janela.rs:841`) — nenhum
  `can_create`/`create` no arquivo; a pasta precisa existir antes.
  Título, sim, confere (fiel `backup.pickFolder` ×
  `backup-shim.mjs:139` → `janela.rs:834-835`).
- **Rótulo do filtro:** fiel usa o locale `backup.fileFilter`
  ("Matéria da Summa" / "Summa course",
  `desk/src/locales/pt-BR.json` + `en.json`). Porte grava
  `"Summa matéria"` fixo (`janela.rs:845`) — nem pt nem en fiéis,
  visível na lista de tipos do diálogo.

### Os 3 reparos do 7fbe3ff — conforme

1. **`}` em `casca_exportar_chat`** (`janela.rs`): no merge
   `8d75360` faltava o fecha-chave e o `casca_abrir_pasta` nascia
   dentro da função anterior (não compilava). O reparo adiciona
   exatamente `}` + linha em branco; hoje
   `janela.rs:1024-1029` fecha `casca_exportar_chat` e
   `casca_abrir_pasta` é função própria em `:1035`. Sem outro efeito.
2. **Vírgula no `lib.rs`**: adiciona a vírgula após
   `midia_registro::casca_midia_historico_gravar` (hoje `lib.rs:1429`,
   dentro do `generate_handler!` dos comandos do R3 em
   `lib.rs:1430+`). Sem outro efeito.
3. **Pin pt-BR no teste**: diff integral do `7fbe3ff` nesse arquivo é
   só isto (3 linhas de harness, antes do import do shim-boot):

   ```diff
   +// B.11 R3 (reparo de merge 7fbe3ff): o locale da suíte é pt-BR,
   +// como o padrão de casca-b11-r4-chatpdf.test.mjs — sem o pin, o
   +// `index.html` do harness lê o idioma do sistema e o diálogo de
   +// confirmação do restore sai em inglês num Mac en.
   +Object.defineProperty(globalThis.navigator, 'language', {value: 'pt-BR', configurable: true});
   ```

   Nenhuma linha de assert foi tocada: o
   `await assert.rejects(..., /Escolha a pasta de backup/)` segue
   idêntico (hoje em `casca-b11-r3-backup.test.mjs:366`, deslocado
   pelas 3 linhas). O pin só fixa o idioma que o harness lê do
   sistema — é harness, não enfraquecimento. `node --check` passa no
   teste e nos quatro módulos JS do R3 (verificação desta revisão).

## Frente 2 — attachChatPDF (merge `a539d81` + captura `910b82f`)

### Caminho do chip — conforme

Renderer byte-fiel nos dois lados: `chat-attachments.mjs:146-162`
(chama `desk.attachChatPDF`, monta o chip com
`chatpdf.chip.one/other` de `desk/src/locales/pt-BR.json:448-449`).
A cadeia de verdade:

| Passo | Fiel | Porte |
|---|---|---|
| Caminho do File | preload `getPathForFile` (`desk/preload.cjs:356`) → IPC `chat-attach-pdf` (`desk/src/boot-ipc-host.mts:98-101`) | `caminhoDoArquivoChatPdf` (`shim-boot.mjs:286-310`): carimbo do drop / pending / solto; sem caminho, picker nativo com `err.chatpdf.notFile` no cancelar |
| Validar (arquivo, pasta, curto, cabeçalho) | `dropped()` `desk/chat-pdf-host.cjs:27-51`, textos `err.chatpdf.*`/`err.drop.*` do locale | `validar_solto` `chatpdf.rs:48-81`; textos pt-BR fixos iguais aos valores pt-BR do locale (`chatpdf.rs:23-25`) |
| Medir ≤80 MiB | `measured()` `chat-pdf-host.cjs:53-62`, teto `desk/pdf-read-path.cjs:16` | `medir()` `chatpdf.rs:127-141`; teto repetido em `shim-boot.mjs:3040-3042` (80·1024·1024 igual) |
| Contar páginas | `pdfPageReader.count` (`desk/pdf-page-text.cjs:487-490`) injetado em `desk/src/boot-host.mts:367` | `contarPaginasChatPdf` em `shim-boot.mjs:2241` (pdf.js no renderer); teto 100000 conferido em `shim-boot.mjs:3046-3047` × fiel `chat-pdf-host.cjs:19,120` |
| Conceder | `accept()` resolve exato e grava grant (`chat-pdf-host.cjs:64-70` → `desk/chat-pdf-grants.cjs:51-58`) | `casca_chat_pdf_conceder` (`chatpdf.rs:143-166`): revalida, canonicaliza exato, grava nos dois arquivos |

O porte revalida+canonicaliza uma vez a mais entre contar e
conceder (`shim-boot.mjs:3044-3051`) — endurecimento, sem mudança
visível. A mensagem de contagem inválida é a pt-BR fiel com o valor
em JSON (`shim-boot.mjs:3047` × `err.chatpdf.pages`); em sistema en
sai em pt-BR — convenção já registrada do porte (cabeçalho de
`chatpdf.rs:1-11`), pré-existente à fatia R4 e fora do que este merge
tocou, por isso observação e não achado contra o merge.

### Grant exato singles+chat — conforme

Fiel: `resolveArgs(extraExact)` devolve `[...singles, ...extraExact]`
(`desk/src/chat-pdf-grants.cjs:102-103`), chamado com a lista do chat
em `desk/chat-pdf-host.cjs:65`. Porte:
`concedidosChatPdf12` devolve `[...avulsos, ...doChat]` deduplicado
(`shim-boot.mjs:2167-2174`), mesma ordem (singles primeiro). Os
leitores dos dois lados somam singles + chat no `exact` (fiel
`desk/pdf-read-path.cjs:116,119` × porte `shim-boot.mjs:2175+`).
Nome do arquivo de grants: `chat-pdf-grants.json` dos dois lados
(`chat-pdf-grants.cjs:11` × `chatpdf.rs:30`).

### O par 2382×1526 e a virada [x] — conforme, com P2-5

Conferido nesta revisão: as 8 fotos de `capturas-prova-b11attach/`
medem 2382×1526 (`sips -g pixelWidth/pixelHeight`), e abri as 4 do
attach (`153/tauri` × `claro/escuro`): o chip
`aula-sintetica.pdf · 3 páginas` aparece no composer nos dois
temas, na mesma posição e com o mesmo texto dos dois lados; as
únicas diferenças visíveis são as já declaradas no RESULTADO da
fatia (barra de título do SO escura no porte em tema escuro;
relógio da sessão). O gesto fotografado é o método real nos dois
lados (sonda CDP/`setFileInputFiles` chama o `attachChatPDF` de
produção, `shim-boot.mjs:4598+`), não um chip desenhado à mão —
conduta documentada em `tauri/RESULTADO-B11-CAPTURAS-ATTACH.md`.

**A virada `[x]` se sustenta para o escopo do sub-item** (o gesto de
anexar pela bandeja e o chip), que é o que o item descreve. Ressalva
já honesta no RESULTADO e que esta revisão só repete: menu/clique do
clipe, diálogo do SO e drop real não foram fotografados (limite da
sonda CDP), e reautorização no envio e remoção pelo × não estão nas
fotos — estão provados por teste/log da fatia R4, não pelo par.
Nada disso estava escondido; o pai `[~]` segue aberto por outros
sub-itens.

P2-5: o texto residual sob o `[x]` em
`summa-nativo/fase-1/PARIDADE.md:169-180` ainda diz "Segue `[~]` só
pela foto" e "a caixa NÃO foi flipada aqui; quem flipa é o
orquestrador" — resíduo da união dos dois lados do merge, contradiz
o flip na mesma entrada. Só documentação; a caixa `[x]` e a nota de
virada estão certas.

## Segredos e placeholders — conforme

Varredura nos arquivos dos merges (`backup-*.mjs`, `copia*.rs`,
`restauracao.rs`, `pacote.rs`, `copiagit.rs`, `zipmin.rs`,
`chatpdf.rs`, trechos do `shim-boot.mjs`): nenhum segredo, token ou
credencial presente; único casamento de "password" é a rejeição
explícita de campo na config (`copia.rs:44`, texto fiel
`err.backup.badConfig`). Nenhum TODO/FIXME/placeholder novo: os
`TODO` achados são comentários históricos da fiel copiados. O
sanitizador de remoto (acima) não guarda nem ecoa credencial.

## O que foi lido e o que não foi coberto

Lido com par arquivo:linha dos dois lados: os 16 métodos
(preload/host × shim-boot/métodos/fábrica), `backup-textos.mjs`
inteiro × locales pt/en (comparação executada por script),
`backup-regras.mjs` e os tetos de `zipmin.rs` × `zipkit.cjs`,
journal/plano/staging de `restauracao.rs` × `backup.cjs` +
`restore-config.cjs`, guardas e sanitizador (`backup-services.cjs`,
`git-backup.cjs` × `copia.rs`, `copiagit.rs`,
`backup-metodos-shim.mjs`), `janela.rs` (diálogos, exportar chat,
abrir pasta) × host fiel, os 3 reparos no diff e no estado atual, o
teste R3 (asserts e o pin), a cadeia inteira do `attachChatPDF`
(renderer × preload/host fiel × shim/Rust do porte), o RESULTADO
das duas frentes, o PARIDADE do sub-item e as fotos do par
(dimensões das 8; pixels das 4 do attach). `node --check` passou em
`backup-metodos-shim.mjs`, `backup-textos.mjs`, `backup-shim.mjs`,
`backup-regras.mjs` e `casca-b11-r3-backup.test.mjs`.

Não coberto, por desenho desta revisão: nenhum build (nem
`cargo test`/`cargo clippy`, nem a suíte Node) foi rodado — só
leitura e `node --check`, como pedido; o corpo integral de
`pacote.rs`/`copiagit.rs`/`copia.rs` foi amostrado nos pontos de
teto/guarda/erro/marcador, não linha a linha; comportamento em
runtime (diálogos reais do SO, push git real, restauração real de
snapshot) não foi exercitado — app não foi lançado; as fotos
`imagem` do par attach não foram abertas (fora do gesto revisado;
dimensões conferidas); e o locale en em runtime não foi exercitado
(a divergência P2-1 é de tabela, provada por comparação de strings).

