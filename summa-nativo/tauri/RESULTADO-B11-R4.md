# B.11 R4 — `attachChatPDF` (anexo de PDF ao chat)

Fatia R4 da revisão geral (`REVISAO-GERAL-B11.md` §R4): anexar um PDF
**novo** pela bandeja do chat nunca anexava no porte. Esta fatia porta
o caminho fiel inteiro: validar → contar páginas → conceder nesta
sessão → reautorizar no envio → tutor lê o concedido. Renderer
byte-fiel intocado (`verify:fidelidade` 673 verde, ver §Prova).

## O que o fiel faz (1.5.3, `/tmp/summa-nativo-ref/desk`)

| Etapa | Fiel (arquivo:linha) |
|---|---|
| Bandeja de chat: drop/input/chamar `attachChatPDF(file)` por PDF | `src/chat/chat-attachments.mjs:153-163` (aprox.; o `addAttachments` filtra `pdfFiles` e chama o método) |
| Diálogo de refs do tutor: drop/input com o mesmo método | `src/study/tutor-pdf-refs.mjs:80-87` (`addFiles`) |
| Preload: `webUtils.getPathForFile(file)`; sem caminho → `err.chatpdf.notFile` | `preload.cjs:356-361` |
| IPC `chat-attach-pdf` → `chatPdfHost.attach(rawPath)` | `src/boot-ipc-host.mts:98` |
| Host: `dropped` (forma/ext, stat, pasta, cabeçalho) → `measured` (stat de novo, 80 MB) → `counted` (pdf.js no renderer oculto, 1..100000) → `accept` (realpath exato + `grant`) | `chat-pdf-host.cjs:66` (`dropped`), `:89` (`measured`), `:113` (`counted`), `:102` (`accept`) |
| Contagem: `pdfPageReader.count` abre com pdf.js e devolve `numPages` | `pdf-page-text.cjs:42-53`; fiação em `src/boot-host.mts:329` |
| Concessão: `chat-pdf-grants.json`, por sessão, teto 64, gravação atômica | `chat-pdf-grants.cjs:12` (`MAX_GRANTS`), `:19` (`storeFrom`), `:54` (`save`), `:62` (`list`), `:68` (`grant`) |
| Envio: `authorizePdfs(payload.pdfs)` revalida e exige a concessão; não concedido recusa o envio, concedido ilegível sai com `onSkip` no log | `tutor-prompt-host.cjs:81`; `chat-pdf-host.cjs:135` (`authorize`), `:50` (`grantedEntry`), `:148` (`reopened`) |
| Tutor lê o PDF: `resolveTutorPdfArg` usa biblioteca + `exact: grants.exact` | `src/boot-host.mts:357` |
| O arquivo **não é copiado**: o anexo guarda `{name, path(real), pages}` e o bloco do prompt cita o caminho | `src/chat/chat-pdf.mjs` (`normalizePdfFacts`, `pdfAttachmentsBlock`) |

## O que o porte fazia (antes desta fatia)

- `attachChatPDF` ausente no shim → o Proxy resolvia `undefined` → a
  bandeja tratava como ilegível (`chat-attachments.mjs`, o
  `if(!info?.path)`/catch com toast `chatpdf.unreadable`): anexar PDF
  novo pela bandeja **sempre falhava**.
- O envio montava o bloco direto de `payload.pdfs`, sem reautorizar:
  um caminho forjado/restrito entrava no prompt sem concessão.
- O `ler_pdf` do tutor chamava o resolver Rust com `exatos: []`: PDF
  anexado fora da biblioteca era recusado na leitura.

## O que foi portado

| Etapa | Porte (arquivo:linha) |
|---|---|
| Método real com a mesma assinatura/retorno/erro: `{name, path, pages}`, validar → contar → conceder | `casca-real/shim-boot.mjs:2459` (`attachChatPDF`) |
| Caminho do `File`: carimbo do drop nativo / mapa de pendentes / solto do leitor; PDF sem caminho → picker nativo; senão o `notFile` fiel | `casca-real/shim-boot.mjs:211` (`caminhoDoArquivoChatPdf`) |
| Contagem pdf.js da casca sobre o arquivo já validado (costura `__summaContarPaginasPdf` só dos fumos Node) | `casca-real/shim-boot.mjs:1808` (`contarPaginasChatPdf`) |
| Drop nativo do SO sobre a bandeja (`#chat`) e o diálogo de refs (`#tutor-pdf-dialog`): mesmo drop DOM fiel, sintéticos carimbados | `casca-real/shim-boot.mjs:2819` (`alvoDropChatPdf`), `:2834` (`despacharDropPdfSolto`), `:2857` (`tratarPdfSoltado`) |
| Host Rust (onde o fiel tem host nativo em Node): `solto`+`measured` → validar; realpath+grant → conceder; reautorizar → `chatpdf.rs` | `src-tauri/src/chatpdf.rs:108` (`solto`), `:149` (`medir`), `:171` (`validar`), `:301` (`anexar`), `:350` (`autorizar`), `:325` (`reabrir`); comandos em `:377-400`, registrados em `src-tauri/src/lib.rs:1266-1269` |
| Concessões: mesmo nome de arquivo, chave por sessão (`sessaoB7()`), teto 64, escrita atômica, leitura tolerante | `src-tauri/src/chatpdf.rs` (`ler_loja`/`gravar_loja`/`conceder`), reutilizando `normalizar_pdfs` de `pending.rs` (visibilidade `pub(crate)`) |
| Envio: `autorizarPdfsChat` antes do bloco; não concedido sobe como erro do `prompt`, sumido vai ao log `chatPdfAutorizar` | `casca-real/apoio-shim.mjs:461-472`; dependência no shim em `casca-real/shim-boot.mjs:2513` |
| Tutor lê o concedido: `exatos` do resolver = concessões da sessão (no `ler_pdf` e na autorização de fundo do caderno) | `casca-real/shim-boot.mjs:1618`, `:1886` via `concedidosChatPdf12` (`:1748`) |
| `casca.html` regenerado pelo gerador (CSP novo) | `casca.html` |

Comandos Rust novos (só onde o fiel tem host): `casca_chat_pdf_validar`,
`casca_chat_pdf_conceder`, `casca_chat_pdf_autorizar`,
`casca_chat_pdf_concedidos`. Nenhum outro comando novo; o picker e o
`ler_pdf` reusam os existentes.

## Prova (saídas reais desta fatia)

- Fumo novo `tests/casca-b11-r4-chatpdf.test.mjs`: **11/11** —
  caminho carimbado valida→conta→concede e devolve
  `{name, path, pages}`; File sem caminho usa o picker; picker
  cancelado e não-PDF são o `notFile` fiel sem conceder; erro de
  validação/contagem/páginas sobe fiel sem conceder; o payload do
  tutor contém o anexo reautorizado (`[PDFs anexados a esta
  mensagem]` + nome + caminho no corpo POSTado); não autorizado
  recusa sem nenhum POST; sumido sai do bloco com o motivo no log;
  sem a dependência, o bloco antigo segue (harnesses).
- `npm test`: **372 pass / 0 fail** (11 testes novos sobre a base).
- `npm run check`: sintaxe ok em 188 arquivos.
- `verify:fidelidade`: **673 arquivos conferem** com `desk/src`
  v1.5.3 — `casca-real/src/` intocado.
- `cargo test` pela trava
  (`CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri ../../comum/pesado.sh cargo test`):
  **116 passed / 0 failed / 1 ignored** (exit 0), com os 8 testes
  novos de `chatpdf::testes_chatpdf` verdes.
- Não rodei `test:janela`/`test:atualizador`/bundle (instrução da
  fatia: a suíte completa é do orquestrador no merge).

## DECISÃOs (diferenças inevitáveis)

1. **Erro em pt-BR plano, sem formatação en/NFC** (visível: sim, só o
   texto do toast/aviso em idioma en). O fiel lança mensagens
   marcadas (`\uE000chave…`) que o renderer traduz e formata
   (`{name}`, bytes em `Intl`, NFC). O porte já seguia texto plano
   pt-BR no drop do leitor (`janela.rs`) e no resolver
   (`estudo.rs`); esta fatia mantém a convenção — mesmos textos
   pt-BR do catálogo (`err.chatpdf.*`, `err.drop.*`), números de
   bytes sem agrupamento `Intl`. Trocar seria uma fatia de i18n do
   host inteiro, fora do R4.
2. **Picker nativo como equivalente do `getPathForFile`** (visível:
   sim). No WKWebView o `File` do `<input type=file>` não tem caminho
   (o Electron resolvia via webUtils), então PDF sem carimbo abre o
   diálogo nativo da casca (`casca_escolher`, o mesmo dos livros)
   para escolher de novo; cancelar cai no `notFile` fiel. Sem isto o
   gesto do picker nunca anexaria no porte. O drop nativo do SO não
   abre diálogo nenhum (caminho carimbado pelo evento Tauri).
3. **Contagem no shim entre dois comandos Rust** (visível: não). O
   fiel conta no host (pdf.js no renderer oculto); o porte conta no
   shim (pdf.js da casca) entre `casca_chat_pdf_validar` e
   `casca_chat_pdf_conceder`, preservando a ordem fiel: nenhuma
   recusa de validação concede, e falha de contagem não concede.
4. **Chave da concessão = `sessaoB7()` do porte** (visível: não). O
   fiel chaveia pelo caminho da sessão do pi (`live.session`); o
   porte usa o id/caminho da conversa corrente do tutor fake
   (`sessaoB7()`), consistente entre anexar, enviar e ler. O arquivo
   `chat-pdf-grants.json` guarda a mesma forma `{sessão: [caminhos]}`.
5. **Envio sem a dependência mantém o bloco direto** (visível: não).
   `prompt` só reautoriza quando `autorizarPdfsChat` foi injetado
   (o shim-boot sempre injeta); harnesses Node antigos que montam
   `criarMetodosTutor` sem a dep seguem com o comportamento anterior.
6. **Imagem solta pelo SO sobre chat/diálogo não é roteada**
   (visível: sim, só esse gesto). O drop nativo só carimba caminho
   em PDF; imagem pelo SO continua fora (picker/colar seguem como
   antes), registrado no log `pdfSoltado`.
7. **Páginas do fato fora dos números crus** (visível: não). A
   normalização reusada (`pending.rs`) lê `pages` numérico (o formato
   que o renderer guarda); string numérica, que o fiel aceitaria via
   `Number(...)`, vira 1. O renderer real sempre grava número.

## Limites honestos

- **Sem par fotográfico 1.5.3 × porte nesta fatia**: a fiação muda
  comportamento visível (chip na bandeja/toast), mas `test:janela`
  estava fora do escopo (rodar é do orquestrador no merge) e as
  capturas GUI exigem o app montado. O sub-item `attachChatPDF` do
  `PARIDADE.md` segue `[~]` com nota de dono; `[x]` só com o par
  mesmo-tamanho (2382×1526) provado — ver R14.
- A **contagem pdf.js real em WKWebView** (arquivo grande/corrompido
  de verdade) não foi exercitada em janela nesta fatia; está provada
  por contrato nos fumos (costura) e pelo mesmo loader do `ler_pdf`
  já provado em B.9/B.8. O harness de janela pode cobrir no merge.
- O `ler_pdf` do tutor aceita o concedido via `exact` do resolver
  Rust (provado em cargo antes desta fatia); a ligação
  `exatos: await concedidosChatPdf12()` é exercitada só até o
  comando no Node (o fake de invoke não lista concessões reais).
- Nomes de arquivo iguais em drops sucessivos: o mapa de pendentes
  é limpo a cada entrega e consumido por nome na mesma entrega
  (precedente do `pendenteSolto` B.9, agora por nome).

## Arquivos

- `src-tauri/src/chatpdf.rs` (novo): host das concessões + 8 testes cargo.
- `src-tauri/src/lib.rs`: `mod chatpdf` + 4 comandos no handler.
- `src-tauri/src/pending.rs`: `normalizar_pdfs` vira `pub(crate)`.
- `casca-real/shim-boot.mjs`: `attachChatPDF`, caminho/contagem,
  drop para bandeja/diálogo, `exatos` no resolver, dep do prompt.
- `casca-real/apoio-shim.mjs`: reautorização antes do bloco de PDFs.
- `casca.html`: regenerado (`node scripts/gerar-shim-casca.mjs`).
- `tests/casca-b11-r4-chatpdf.test.mjs` (novo): 11 fumos.
- `summa-nativo/fase-1/PARIDADE.md`: nota no sub-item `attachChatPDF`.
