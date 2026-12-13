# B.11 Rust A5 — `casca_mesa_imprimir` fora do macOS (impressão multiplataforma)

Achado alto da revisão Rust (21/12): fora do macOS o comando devolvia
erro incondicional, embora o host fiel imprima em qualquer sistema
(`capturePage` do Electron). Os primitivos de snapshot já existiam
(`capturar_snapshot_windows`/`capturar_snapshot_linux` em `vista.rs`,
privados); faltava ligar a impressão a eles.

## O que mudou

- `vista.rs`: `capturar_snapshot_windows` (async) e
  `capturar_snapshot_linux` viram `pub(crate)` — sem mudança de corpo.
- `impressao.rs` (291→~330 linhas):
  - a abertura da janela escondida virou `abrir_janela_escondida`
    (neutra, URL por parâmetro; o macOS continua nascendo em
    `about:blank` e carregando via WKWebView como antes);
  - `png_para_base64` extrai o rabo comum (valida PNG, codifica);
  - fora do macOS, `capturar_wl` monta a página embrulho, vira URL
    `data:` com `url_da_pagina` (percent-encode conservador sobre os
    bytes UTF-8), abre a janela já na página, espera a pintura e tira
    o snapshot pela plataforma (janela escondida fechada ao fim, como
    no macOS);
  - o ramo "só existe no macOS" sumiu: o comando despacha macOS →
    `capturar`, demais → `capturar_wl`.

## Provas

- `cargo test impressao` 3/3, incluindo o teste novo
  `url_da_pagina_escapa_o_que_quebraria_a_url` (<, #, ç escapados;
  texto comum legível). O teste pegou na primeira corrida um intervalo
  errado meu (`0..=z` em vez de `0..=9`, que deixava `<`/`>` literais)
  — corrigido e verde.
- `cargo test` completo: 271 passed, 0 failed, 1 ignored.
- `npm test` 683/683 (nenhum teste npm afirmava o erro antigo).

## Limites honestos (não escondidos)

- A compilação Windows/Linux é provada pelo CI da fusão (×3); o
  comportamento em campo nessas plataformas NÃO foi exercitado aqui:
  a espera de pintura fora do macOS é fixa (800 ms; não há `isLoading`
  portável) e janela escondida no WebKitGTK pode não alocar tamanho —
  se um deles falhar em campo, o erro nomeado aparece e a fatia é
  revisitada com prova GUI Win/Linux. Nada de `[x]` novo por isto.
- Cap de 8 MiB do SVG continua: com percent-encode, o pior caso (tudo
  escapado) triplica o tamanho da URL `data:` — dentro do teto, ~24
  MB de URL; o limite prático do WebView2/WebKitGTK para URL é
  desconhecido e fica no mesmo item de campo acima.
