# B.11 capturas — par visual do geste `attachChatPDF` (+ imagem da bandeja)

Fatia de testes/capturas (sem produto novo além da sonda de prova e
dos roteiros): o par lado a lado 1.5.3 isolada × porte, nos dois
temas e **no mesmo tamanho dos dois lados (2382×1526 px, abertura
padrão 1191×763 lógicos)**, do gesto de anexar o PDF sintético novo
pela bandeja do chat, com o anexo visível como chip no composer.
Foto de imagem sintética da bandeja (gesto opcional do brief)
também capturada nos mesmos moldes. Data: 2026-12-12. Base:
`d8b774f` (branch de trabalho `t3/b11-attach-pdf-captures`, sobre a
`summa-nativo/fase-1`). Sem push.

## Veredito

**O par sustenta a virada `[~]` → `[x]` de `attachChatPDF` no
merge do orquestrador** (proposta na nota datada do item em
`../fase-1/PARIDADE.md`; a caixa NÃO foi flipada nesta fatia —
quem flipa é o orquestrador no merge, se aceitar o par). Nos dois
lados e temas o método real `desk.attachChatPDF` roda (host fiel
valida/conta/concede e grava o grant; host Rust do porte
valida/conta pdf.js/concede e loga `REAL ... (3 páginas)`) e o chip
`aula-sintetica.pdf · 3 páginas` aparece no composer na mesma
posição, com o mesmo texto e o mesmo × de remover. As únicas
divergências visíveis são as duas já conhecidas das fatias de
captura anteriores (barra de título no escuro e relógio da sessão,
abaixo) — nenhuma é do gesto.

## Fotos (olhadas uma a uma; tamanhos conferidos em pixels)

Todas as oito em `capturas-prova-b11attach/`, janela do app
(`screencapture -l`, sem cursor nem tela de fundo),
**2382×1526 px nos dois lados e nos dois temas** (conferido por
`sips` no roteiro — divergência aborta com erro — e de novo por
`sips` ao conferir):

| foto | lado | pixels |
|---|---|---|
| `capturas-prova-b11attach/153-claro-attach.png` | 1.5.3 claro | 2382×1526 |
| `capturas-prova-b11attach/tauri-claro-attach.png` | porte claro | 2382×1526 |
| `capturas-prova-b11attach/153-escuro-attach.png` | 1.5.3 escuro | 2382×1526 |
| `capturas-prova-b11attach/tauri-escuro-attach.png` | porte escuro | 2382×1526 |
| `capturas-prova-b11attach/153-claro-imagem.png` | 1.5.3 claro (imagem) | 2382×1526 |
| `capturas-prova-b11attach/tauri-claro-imagem.png` | porte claro (imagem) | 2382×1526 |
| `capturas-prova-b11attach/153-escuro-imagem.png` | 1.5.3 escuro (imagem) | 2382×1526 |
| `capturas-prova-b11attach/tauri-escuro-imagem.png` | porte escuro (imagem) | 2382×1526 |

Leitura das fotos (cada uma aberta e conferida antes de aceitar):

1. **O gesto nos dois lados.** Fiel: chip cinza `aula-sintetica.pdf
   · 3 páginas` com × no composer (direita, embaixo), sobre o
   placeholder `Pergunte...`. Porte: chip idêntico, mesma posição,
   mesmo texto, mesmo × — nos dois temas. O contagem `3 páginas`
   é a do PDF sintético real (o de `scripts/gerar-pdf-sintetico.mjs`,
   3 páginas, gerado fresco em cada execução).
2. **Fora o chip, o fundo é o mesmo dos dois lados** (mesma matéria
   sintética `Estudo (B.1)` / `Nenhum material` / `Pergunte aqui.` /
   `Conferir` / `automático` / barra `sqrt(16) + sin(pi/2)`) com as
   duas divergências já registradas nas fatias de captura
   anteriores, nenhuma do gesto:
   - **Barra de título no tema escuro:** a faixa nativa do Electron
     fiel é branca mesmo no escuro; a do Tauri do porte é
     cinza-escura. Divergência Electron×Tauri pré-existente
     (a registrada no par do openImage). No claro as duas são
     brancas e iguais.
   - **Relógio da sessão:** fiel carimba o instante do boot
     (`12/12, 13:17` / `13:19` nas fotos); o porte mostra o rótulo
     semeado fixo `05:57`. Artefato de semente, como nas fatias
     anteriores.
3. **Par de imagem:** miniatura do PNG sintético (gradiente
   violeta→rosa de `scripts/gerar-png-openimage.py`, mesmo gerador
   e mesmos bytes dos dois lados) com × no composer, idêntica nos
   dois lados e temas.

## Como o gesto foi fotografado (e o que não foi)

- **Fiel (1.5.3):** cópia da consulta v1.5.3 (`/tmp/summa-nativo-ref/desk`,
  só leitura) em cache de projeto fora do repo
  (`~/Library/Caches/summa-nativo/attachpar-ref153`, limpo no fim),
  com `npm ci` + Electron. Lançada isolada (abaixo), o composer é
  anexado pelo `<input id="attach-input">` REAL via CDP
  (`DOM.setFileInputFiles` com o caminho do PDF sintético; o
  `change` do input dispara sozinho — nas quatro execuções o chip
  veio direto do `setFileInputFiles`, sem `change` manual). Daí
  em diante é tudo real: handler do renderer (`addAttachments`) →
  `desk.attachChatPDF(file)` do preload (resolve o caminho com
  `webUtils.getPathForFile`) → host Electron valida, conta as
  páginas e concede. Prova no log do roteiro: chip lido no DOM
  (`aula-sintetica.pdf · 3 páginas×`) e o grant gravado em
  `chat-pdf-grants.json` da sessão isolada.
  **Limite:** o menu Anexar e o diálogo nativo de escolha de arquivo
  não aparecem — o `setFileInputFiles` substitui só a escolha do
  arquivo no `<input>`, que é o mesmo que o menu abre.
- **Porte:** sonda de prova `attachpar` no shim (`sondarProvaAttachPar`,
  modos `attachpar`/`attachparimg` na allowlist de
  `casca_lado_prova`): com a matéria sintética visível, ela entrega
  o PDF pela **entrega real do drop nativo do shim**
  (`tratarPdfSoltado` → `alvoDropChatPdf` sobre `#chat` →
  `despacharDropPdfSolto` carimba `caminhoTauri` no `File`), e o
  handler fiel do renderer faz o resto: `addAttachments` →
  `desk.attachChatPDF` real do shim → Rust valida (cabeçalho,
  tamanho, absoluto), conta com pdf.js e concede por sessão. Prova
  no log: `REAL desk.attachChatPDF ".../aula-sintetica.pdf
  (3 páginas)"` e o chip lido no DOM pela sonda
  (`chip visivel=sim ... "aula-sintetica.pdf · 3 páginas×"`).
  **Limites:** o evento do SO (`DragDropEvent` da janela → `emit`)
  não é exercitado nesta foto (foi provado à mão na fatia B.9); a
  entrega fotografada começa onde o emit termina. A rota do picker
  nativo (arquivo sem caminho no `File`, fatia R4 nº 2) também não
  é a fotografada aqui — o gesto da foto é o drop sobre a bandeja.
- **Imagem (opcional, feito):** fiel pelo mesmo `<input>` real via
  CDP; porte pela sonda `attachparimg`, que lê os bytes do PNG pela
  `desk.readImage` real e entrega um `File` com esses bytes em drop
  DOM sobre `#chat` (o handler de imagem do renderer lê o blob e
  desenha a miniatura). **Limite:** imagem solta pelo SO não é
  roteada pelo porte (DECISÃO da R4 nº 6, já com dono) — esta foto
  prova a bandeja de imagem, não o drop do SO.
- **Não fotografado nos dois lados:** enviar a mensagem com o
  anexo (reautorização no envio — provada nos testes da R4),
  remover o chip pelo ×, anexar na bandeja do tutor nem do chat
  lateral.

## Isolamento (guarda de todas as execuções)

Todo lançamento (fiel e porte, PDF e imagem) passou por
`scripts/isolamento-captura.mjs`: base temporária sob
`~/Library/Caches/summa-nativo/iso-*` com HOME/TMPDIR/`--user-data-dir`
(fiel) ou `SUMMA_NATIVO_CASCA_DIR` (porte) apontando para dentro
dela; semente conferida com `conferirSementeSintetica` antes do
spawn; matéria sintética exigida antes do gesto e da foto
(`exigirMateriaSintetica` sobre o DOM no fiel; guarda
`guarda sintetica visivel=sim` no log da sonda no porte — sem ela,
nada é entregue nem fotografado). A instalada em `/Applications`
nunca foi lançada; a consulta em `/tmp/summa-nativo-ref` foi só
lida (cópia por `ditto`); bases foram apagadas ao fim de
cada roteiro. **Nenhum contato com dado real aconteceu** — todas
as fotos mostram somente a matéria sintética `Estudo (B.1)`
semeada (escopo limpo, sem cursos reais, com conta ou conversa).

### Incidentes medidos e contornados (honestos)

1. **Bundle compartilhado sobrescrito no meio da fatia:** a cópia
   do bundle em `~/Library/Caches/summa-nativo/target-tauri/...`
   foi substituída por um build externo (~13:24, mtime do binário)
   sem os modos `attachpar*`; duas tentativas do porte-imagem
   caíram nisso (`sondaDispatch modo=""`). Contorno: rebuild do
   porte com `scripts/build-macos-assinado.sh` direto (load < 7,
   `CARGO_TARGET_DIR` no compartilhado) e cópia privada do bundle
   em cache (`attachpar-bundle.app`, limpa no fim) via
   `SUMMA_ATTACH_BUNDLE_APP` para as capturas do porte.
2. **`fetch(data:)` rejeitado no WKWebView:** a primeira sonda de
   imagem decodificava o `dataUrl` do `readImage` com
   `fetch(...).blob()` e o log mediu `sondaAttachPar "erro: Load
   failed"`. Correção na sonda: decodificar o base64 à mão
   (`atob` → bytes → `File`), rebuild e recaptura — chip `sim` nos
   dois temas depois disso.

## Arquivos da fatia

- Sonda: `casca-real/shim-boot.mjs` (`sondarProvaAttachPar` + dispatch
  dos modos `attachpar`/`attachparimg`), allowlist Rust em
  `src-tauri/src/janela.rs` + lista em `src-tauri/src/lib.rs` (teste
  cargo), artefato `casca.html` regerado.
- Roteiros: `scripts/capturar-153-b11attach.mjs` (fiel),
  `scripts/provar-tauri-b11attach.mjs` (porte) — os dois com a
  guarda de isolamento, gesto `pdf|imagem` e temas `claro|escuro|ambos`.
- Teste: `tests/casca-b11-attachpar.test.mjs` (fiação da sonda +
  guarda dos roteiros) e as regexes de allowlist estendidas em
  `tests/casca-b11-exportwhere.test.mjs`,
  `tests/casca-b11-fatia15.test.mjs` e
  `tests/casca-b11-openimage.test.mjs` (precedente da fatia do
  openImage).
- Fotos: `capturas-prova-b11attach/*.png` (8, acima).
- Nota proposta (sem flipar) em `../fase-1/PARIDADE.md` e este
  resultado.

## Comandos exatos

Build do porte (só o necessário para a sonda nova entrar; direto,
nunca embrulhado em pesado externo; load conferido < 7 antes):

```
cd summa-nativo/tauri
npm ci --no-audit --no-fund
CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri" ./scripts/build-macos-assinado.sh
```

Capturas (fiel prepara a cópia 1.5.3 na primeira execução e a
reusa nas seguintes; porte usa `SUMMA_ATTACH_BUNDLE_APP` quando o
bundle compartilhado não é o desta fatia):

```
node scripts/capturar-153-b11attach.mjs claro pdf
node scripts/capturar-153-b11attach.mjs escuro pdf
node scripts/capturar-153-b11attach.mjs ambos imagem
SUMMA_ATTACH_BUNDLE_APP="$HOME/Library/Caches/summa-nativo/attachpar-bundle.app" node scripts/provar-tauri-b11attach.mjs ambos pdf
SUMMA_ATTACH_BUNDLE_APP="$HOME/Library/Caches/summa-nativo/attachpar-bundle.app" node scripts/provar-tauri-b11attach.mjs ambos imagem
sips -g pixelWidth -g pixelHeight capturas-prova-b11attach/*.png
```

Verificação final (saídas reais):

```text
$ npm test
ℹ tests 553
ℹ pass 553
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 14074.682833

$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).

$ CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri" CARGO_NET_OFFLINE=true ../comum/pesado.sh cargo test --manifest-path src-tauri/Cargo.toml lado_prova
running 1 test
test test_costuras_inertes::lado_prova_sem_env_e_vazio_e_so_os_modos_conhecidos_passam ... ok
test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 166 filtered out; finished in 0.00s
```

(553 = 551 da base + 2 testes novos desta fatia.)

## Limpeza

`node_modules` do porte removido ao fim, `dist` se houver, cache da
fonte 1.5.3 (`attachpar-ref153`) e cópia privada do bundle
(`attachpar-bundle.app`) apagados; bases isoladas já eram apagadas
por cada roteiro. Árvore limpa exceto os arquivos da fatia acima.
Disco interno ao fim: 28.187.168 KiB livres (limite do brief:
26.214.400 KiB; nunca ameaçado — o mínimo medido durante a fatia
foi 28.918.600 KiB, depois dos builds e da cópia da fonte).
