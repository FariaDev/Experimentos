# RESULTADO B.11 — openImage (resíduo MID-01/R12 do recheck GeoGebra/mídia)

Fatia do recheck (`RESULTADO-B11-RECHECK-GGB-MIDIA.md`, linha R12/MID-01
parcial): no porte, `desk.openImage` não existia — 0 definições em
`casca-real/*.mjs` e `src-tauri/src/*.rs` — e o chamador fiel caía no stub
do Proxy. Esta fatia implementa o método 1:1 sobre o comando
`casca_midia_imagem_abrir` do Rust, no módulo `midia.rs`/`midia-shim.mjs`
(o lar de `readImage`/`historyMediaRead`, R8). Nada em `casca-real/src/`
foi tocado (fidelidade 673 verde, abaixo).

## Papel fiel × porte

| Peça | Fiel (Summa 1.5.3) | Porte (esta fatia) |
|---|---|---|
| `openImage` (preload) | `desk/preload.cjs:431` — `openImage:p=>invoke('open-image',p)`, sem validar nada | `casca-real/midia-shim.mjs` `criarMetodosMidia.openImage` → comando `casca_midia_imagem_abrir {dirCasca, caminho}` |
| host do canal | `desk/pdf-host.cjs:95-101` — `readableImage(input)`; sem hit lança `err.pdf.imageGone`; SVG lança `err.pdf.svgOnly`; acerto faz `shell.openPath(hit.file)` e lança o erro do SO se houver; devolve nada | `src-tauri/src/midia.rs` `abrir_imagem`/`casca_midia_imagem_abrir` — mesma ordem de recusas, devolve `()` |
| resolução do caminho | `desk/prompt-images.cjs:24-41` `readableImage` sobre `imageCandidates` (`desk/lib.cjs:17-39`): realpath sob `learningRoot`, arquivo, ≤25 MiB, mime pela extensão (lê os bytes) | `imagens_legiveis`/`candidato_legivel` em `midia.rs` — o mesmo `readableImage` sem ler os bytes, sobre a raiz isolada (DECISÃO R8-D1, inalterada); `ler_imagem` do R8 foi refatorado para compartilhar o resolvedor |
| textos localizados | `desk/src/locales/pt-BR.json:945,966` / `en.json:945,966` — `message()` do host no idioma da UI | Rust devolve códigos `IMAGEM_NAO_ENCONTRADA`/`IMAGEM_SVG` (com recebido/esperado no texto); o shim troca pelo texto fiel verbatim no idioma vivo (`erroDeAberturaImagem` em `midia-shim.mjs`) |
| abertura no SO | Electron `shell.openPath(file)` (cross-platform; erro volta como string e o host lança essa string crua) | `abrir_com_aplicativo_padrao` em `midia.rs`: `/usr/bin/open` (macOS, o padrão de `desklog.rs`), `cmd /C start ""` (Windows), `xdg-open` (demais); falha vira erro com recebido/esperado e atravessa intacta no shim |
| chamador | `desk/src/chat/chat-assets.mjs:119` — `if(file) window.desk.openImage(file).catch(e=>toast(e.message))` (o botão ImagemOpen do diálogo; `file` vem de `img.dataset.path`/`plot`/`shot`) | o mesmo arquivo em `casca-real/src/chat/chat-assets.mjs:119`, intacto — agora cai no método real fiado no boot |

Comando registrado em `src-tauri/src/lib.rs` (`generate_handler!`, ao lado
de `casca_midia_imagem_ler`). Fiação no shim: `...metodosMidia` em
`casca-real/shim-boot.mjs` (o spread já existia; `criarMetodosMidia` ganha
o método e a dependência `idioma`). `casca.html` regenerada com
`node scripts/gerar-shim-casca.mjs` a partir de `summa-nativo/tauri` —
nenhum módulo embutido removido da lista do gerador (o diff do
`casca.html` é só o bloco do shim e o hash do CSP).

## Contrato observável (o que recebe, devolve, erros)

- **Recebe** qualquer valor, como o preload fiel (sem validação lá).
  Não-string não encontra candidato no fiel (`readableImage` → `null`)
  e o host lança o texto de imagem não encontrada; no porte o shim
  lança o mesmo texto sem chamar o Rust (DECISÃO nº 2).
- **Devolve** nada no acerto (`undefined`/`()`), como o host fiel.
- **Sem hit** (ausente, fora da raiz isolada, acima de 25 MiB, sem
  prefixo local/extensão, entrada >4096): o toast mostra
  `Imagem não encontrada na área da mesa.` /
  `Image not found in the desk area.`
- **SVG** sob a raiz: `SVG fica só dentro da Summa; use PNG, JPEG, WebP ou GIF para abrir no Preview.` /
  `SVG stays inside Summa; use PNG, JPEG, WebP or GIF to open in Preview.`
  (verbatim das locales fiéis — inclusive a menção ao Preview no Windows/Linux.)
- **Falha do SO** ao abrir/lançar: o erro do Rust
  (`open-image: recebido caminho …; esperado abertura no aplicativo padrão…`)
  atravessa sem tradução, papel do `throw Error(error)` fiel.

## DECISÃOs

1. **Códigos no Rust, texto no shim.** O Rust não conhece o idioma da UI
   (convenção do porte: erros descritivos em pt-BR com
   recebido/esperado, como `erro_id` do R8). As duas recusas fiéis saem
   codificadas (`IMAGEM_NAO_ENCONTRADA:`/`IMAGEM_SVG:` + detalhe) e o
   `midia-shim.mjs` as troca pelos textos das locales no idioma vivo —
   o mesmo papel do `message()` do host fiel, com a precedência do
   mapa `NOTA_EXISTE`→locale do `estudo-shim.mjs`. O idioma chega por
   dependência `idioma()` (a expressão viva do host de revisão, B17:
   `uiLanguage || language || idioma` do boot).
2. **Não-string morre no shim.** O preload fiel passa o valor cru e o
   host devolve o desfecho `imageGone`; o porte reproduz o desfecho sem
   invoke (um argumento não-string nem deserializaria no Tauri). O
   chamador fiel só chama com `file` string não-vazia, então o caminho
   real é sempre string.
3. **Resolvedor sem bytes.** `readableImage` fiel lê os bytes mesmo para
   abrir; o porte separa `imagens_legiveis` (realpath sob a raiz,
   arquivo, teto, mime) de `ler_imagem` (lê os bytes do primeiro hit).
   Diferença observável: corrida em que o arquivo some entre o
   `metadata` e a leitura muda de “próximo candidato” (fiel/R8) para
   “próximo candidato” também em `ler_imagem` (o laço foi mantido); no
   `abrir`, o `open` do SO falha nomeado sobre o caminho resolvido.
4. **Costura das provas.** `SUMMA_NATIVO_CASCA_MIDIA_SEM_ABRIR=1` só
   registra a abertura resolvida (o padrão de
   `SUMMA_NATIVO_CASCA_LOG_SEM_ABRIR` em `desklog.rs`): os testes de
   Rust e de Node provam resolução, recusas e textos sem lançar nenhum
   aplicativo. Sem a costura, macOS usa `/usr/bin/open` com `.status()`
   (diferente do log, que só faz `spawn`: aqui a saída do programa é
   conferida porque o fiel lança o erro do `openPath`).

## Provas (saídas reais)

### Node — `tests/casca-b11-openimage.test.mjs` (novo, 10/10)

`node --test tests/casca-b11-openimage.test.mjs`: **10 pass, 0 fail**.
Fixture nomeada com PNG (assinatura sintética) e SVG gerados no teste;
`InvokeMidiaAbrirFake` resolve como o Rust e registra a abertura em vez
de lançar o app — nenhum aplicativo sobe.

- PNG absoluto sob a raiz: resolve `undefined`, abre o caminho real 1×,
  comando chamado com `{dirCasca: RAIZ, caminho}`.
- Relativo `./saida/figura-openimage.png`: abre.
- SVG: rejeita com o texto pt-BR verbatim de `svgOnly`; nada abre.
- Ausente/fora da raiz/sem prefixo: rejeita com `imageGone` pt-BR verbatim.
- Não-string (42/null/undefined): rejeita com `imageGone`; 0 invokes.
- Inglês: `svgOnly`/`imageGone` verbatim das locales `en`.
- Falha do SO encenada: a mensagem atravessa intacta.
- Boot inteiro: `desk.openImage` do shim-boot abre o PNG da fixture e
  recusa SVG/ausente com texto localizado (regex dos dois idiomas);
  o log mostra `REAL desk.openImage`.

### Node — regressão dos vizinhos

- `tests/casca-b11-r8-media.test.mjs` + `tests/casca-b11-r8-popular-historico.test.mjs`:
  **14 pass, 0 fail** (o resolvedor refatorado preserva `readImage`).
- `npm run verify:fidelidade`: **exit 0 — 673 arquivos conferem com
  `desk/src` v1.5.3 (nenhum byte divergiu)**; `casca-real/src/` intacto.
- `npm run check`: **exit 0 — sintaxe ok em 225 arquivos**.

### Rust — `cargo test` pela trava

`pesado.sh cargo test` com `CARGO_TARGET_DIR` no cache compartilhado
(log completo em arquivo, exit ao fim): **EXIT 0 — 153 passed, 0 failed,
1 ignored** (154 testes; os 3 novos de `midia::testes_midia` ok):

- `abrir_imagem_aceita_png_e_relativo_sob_a_raiz_sem_lancar_app`
- `abrir_imagem_recusa_svg_com_o_codigo_que_o_shim_localiza`
- `abrir_imagem_recusa_ausente_fora_da_raiz_e_acima_do_teto_nomeando_o_recebido`
  (ausente, `..` fora da raiz, PNG esparso de 26 MiB, sem prefixo e
  relativo ausente — todos `IMAGEM_NAO_ENCONTRADA` com o caminho recebido
  nomeado)

Nenhum warning novo em `midia.rs` (os avisos do build são pré-existentes
em `conferir.rs`/`mesa.rs`/`tutor.rs`/`lib.rs`). A suíte Node inteira
(`node --test tests/*.test.mjs`) também passou: **536 pass, 0 fail**.

## Limites honestos

- **Nenhum app foi lançado nas provas** (costura + fake): o gesto real
  (Preview abrindo o PNG pelo diálogo do chat) não tem par visual nesta
  fatia — dono: capturas/sonda GUI, como os limites do R8.
- **Windows/Linux sem prova de runtime**: o abridor é `cfg`-split
  (`cmd /C start ""` / `xdg-open`) provado só por compilação; o macOS é
  o caminho exercido pelas outras fatias (`/usr/bin/open`). O texto de
  SVG continua nomeando o Preview nas três plataformas, como o fiel.
- **Falha do programa abridor** (saída não-zero/lançamento) não tem
  teste automatizado: exigiria um abridor falso no PATH, fora do padrão
  das fatias; o caminho está coberto por leitura e pelo teste de
  atravessamento da mensagem no shim.
- A checagem de remetente do IPC fiel não tem equivalente (o Tauri só
  entrega o invoke à webview principal) — o mesmo limite já registrado
  no R8 para `historyMediaRead`.

## Arquivos

- `src-tauri/src/midia.rs` — `imagens_legiveis`/`candidato_legivel`
  (resolvedor compartilhado), `abrir_imagem`, `abrir_com_aplicativo_padrao`,
  comando `casca_midia_imagem_abrir`, 3 testes novos.
- `casca-real/midia-shim.mjs` — `openImage` em `criarMetodosMidia`,
  `TEXTOS_ABERTURA_IMAGEM`/`erroDeAberturaImagem`, dependência `idioma`.
- `casca-real/shim-boot.mjs` — fiação do `idioma` vivo e comentários.
- `src-tauri/src/lib.rs` — registro do comando.
- `casca.html` — regenerada pelo gerador.
- `tests/casca-b11-openimage.test.mjs` — 10 testes Node.
- `fase-1/PARIDADE.md` — nota no item 7 de mídia local, **sem** virar a
  caixa: MID-01 segue `[~]` até o merge.
