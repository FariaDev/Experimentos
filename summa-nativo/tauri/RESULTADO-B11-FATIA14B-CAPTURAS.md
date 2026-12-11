# B.11 fatia 14B — Fotos de janela por gesto e comparação byte a byte do export (GeoGebra)

Complemento de evidência da fatia 14, exigido na revisão do Duet
(18:25 UTC), **sem mudar produto**. A fatia 14 provou os dois gestos
(⌘⇧G e item de menu) dos dois lados nos dois temas, mas as fotos de
janela foram tiradas uma vez por tema, depois dos dois gestos, e o
PNG do porte nunca tinha sido salvo como arquivo (a sonda só media o
data URL). Esta fatia fecha as duas lacunas:

1. **Foto de janela própria por gesto, dos dois lados, nos dois
   temas** (8 arquivos novos em `capturas-prova-b11f14/`).
2. **Comparação byte a byte do PNG exportado da bolha** do porte
   contra o da 1.5.3 (o porte agora salva o data URL como arquivo).

Veredito em uma linha: **as fotos de janela fecham a lacuna (hashes
distintos entre temas e entre gestos, dos dois lados); o export do
porte difere do da fiel por enquadramento** — porte captura só o
gráfico, fiel captura a vista inteira do applet com o painel Álgebra
(decisão B.4 nº 2, herdada). Não há igualdade de bytes e esta fatia
não fecha nem reabre item da PARIDADE por conta própria: registra a
diferença visível para julgamento do orquestrador.

## Método

Scripts existentes adaptados aditivamente (commits `00d40ff`
sonda+casca, `32683f3` roteiros):

- `capturar-153-b11f14.mjs`: foto da janela logo após o turno do
  atalho liquidar (`153-{tema}-janela-atalho.png`, 1 bolha) e foto
  após o clique no item de menu (`153-{tema}-janela-menu.png`).
  Os PNGs de bolha extraídos seguem nos nomes da fatia 14.
- `provar-tauri-b11f14.mjs`: foto após o marco `atalho-ok`
  (`tauri-{tema}-janela-atalho.png`) e após o `fim`
  (`tauri-{tema}-janela-menu.png`); salva também os PNGs das bolhas
  (`tauri-{tema}-{atalho,menu}.png`) a partir do runtime isolado.
- Sonda `sondaGgb14` (só prova, atrás de
  `SUMMA_NATIVO_CASCA_MODO=ggb`): além de medir, grava o data URL do
  `ggbShot` (base64 sem o prefixo) via o comando real
  `casca_ggb_guardados_gravar` em `ggb-kept/sonda-b11f14b-<gesto>.json`
  do runtime **isolado** — canal já existente, sem comando novo em
  Rust e sem tocar produto. Log: `png-sonda <gesto> gravado
  b64=127880` nas quatro corridas do porte.
- Pack offline rebaixado de novo (a cópia isolada anterior tinha
  sido apagada ao fim da fatia 14):
  `download.geogebra.org/installers/5.4/geogebra-math-apps-bundle-5-4-938-0.zip`,
  33.443.047 bytes, sha256
  `b4bd731751d1e60f939481063f791ec5587eca254749d49da0659192660a6979`
  conferido contra o pin antes de descompactar. (A URL sem versão
  `download.geogebra.org/package/...` hoje redireciona para a
  documentação; a versionada responde 200 com o tamanho do pin.)
- Bundle do porte reconstruído pela trava (`comum/pesado.sh`,
  `CARGO_TARGET_DIR` do link para o HD externo) e **copiado** para
  `/tmp/summa-b11f14-prova/bundle-meu.app`; o roteiro aceita
  `SUMMA_B11F14_BUNDLE` para usá-lo. Motivo medido nesta sessão: o
  target é compartilhado e outros agentes reconstruíram o bundle
  por cima 3 vezes entre o meu build e as provas (dono da trava
  trocou de `npm run tauri -- build` para builds alheios). A cópia
  salva torna as corridas imunes a essa corrida; os assets do
  `casca.html` vão comprimidos no binário, então a prova de que o
  bundle é o meu é o próprio log `png-sonda` nas corridas.
- GUI compartilhada: antes de cada captura, ciclos de
  `sleep 45` + `ps aux | grep -E 'provar-tauri|capturar-153'`.
  A 1.5.3 rodou na primeira sessão com a GUI livre após espera; o
  porte claro saiu no ciclo 3 da continuação (ps vazio) e o escuro
  no ciclo 14, com sondagem a cada 5 s. Entre os dois, a fatia 12
  voltou à GUI e a corrida em curso foi terminada, sem matar nada.

## Fotos de janela por gesto (8 arquivos novos)

MD5 e tamanhos medidos na árvore; dimensões por `sips`.

| Lado | Tema | Gesto | Arquivo | MD5 | Bytes | Dimensões |
|---|---|---|---|---|---|---|
| 1.5.3 | claro | atalho | 153-claro-janela-atalho.png | aa50dbb5678d48e35caadd1a7297aed3 | 445.406 | 2384×1526 |
| 1.5.3 | claro | menu | 153-claro-janela-menu.png | 5a943b83077775d1c8878e63c97369ae | 446.345 | 2384×1526 |
| 1.5.3 | escuro | atalho | 153-escuro-janela-atalho.png | a6f24dc305a941e5c593fc9b18d32011 | 444.894 | 2384×1526 |
| 1.5.3 | escuro | menu | 153-escuro-janela-menu.png | e06805e477c7e52ecf210d1cc0d5f29a | 445.131 | 2384×1526 |
| porte | claro | atalho | tauri-claro-janela-atalho.png | 5bd109fdd1f443f810f082a64a81c590 | 545.129 | 3200×1606 |
| porte | claro | menu | tauri-claro-janela-menu.png | 214a0248e8d660a8e976bd762f5f2242 | 562.494 | 3200×1606 |
| porte | escuro | atalho | tauri-escuro-janela-atalho.png | 1347220999698c80d709be77810dde04 | 540.957 | 3200×1606 |
| porte | escuro | menu | tauri-escuro-janela-menu.png | 56754f5828ea209cf15af106db9c1509 | 560.790 | 3200×1606 |

Os 8 hashes são dois a dois distintos: diferem entre temas (a casca
troca de fundo) e entre gestos (a conversa acumulou a segunda
bolha e a resposta do tutor). Detalhe: `tauri-claro-janela-menu.png`
tem o mesmo MD5 (214a0248…) da foto final da fatia 14
(`tauri-claro-janela.png`) — é o mesmo estado final determinístico,
fotografado de novo por gesto.

### O que cada foto mostra (conferidas uma a uma)

- **153 claro/escuro, atalho**: aba GeoGebra do applet offline,
  painel Álgebra com A/B/f cortados à direita ("A = (1", "B = (4",
  "f: Ret…" — a janela 1600×1020 da 1.5.3 é mais estreita que o
  painel), gráfico com A, B e a reta, e à direita a **primeira**
  bolha "Conferir GeoGebra" com a miniatura da figura inteira e a
  resposta do tutor fake. Tema certo por arquivo.
- **153 claro/escuro, menu**: mesmo quadro; a conversa rolou até o
  fim, então o visível é a **segunda** bolha com a figura e a
  resposta do segundo turno ("...só ogebra (state) se precisar dos
  detalhes" — texto do fake). No DOM são 2 bolhas (log
  `bolhas com captura=2`); na foto aparece só a última.
- **Porte claro/escuro, atalho**: aba GeoGebra do porte com painel
  Álgebra legível por inteiro (A = (1, 2), B = (4, 1),
  f: Reta(A, B) = x + 3y = 7 — a janela larga 1600×803-style do
  bundle), gráfico maior, e a primeira bolha "Conferir GeoGebra"
  cuja miniatura é **só o gráfico** (sem painel). A foto é logo
  após o marco: o tutor ainda está "pensando" ("O tutor está
  pensando…", botão Parar visível). Tooltip "GeoGebra" sobre a aba.
- **Porte claro/escuro, menu**: conversa rolada, segunda bolha com
  o gráfico e a resposta fake do segundo turno; composer liberado.
  Tooltip "Abrir o Caderno de revisão — 1 item" (o cosmético já
  registrado na fatia 14).

Nenhuma foto mostra pasta real do usuário: curso sintético
"Cálculo ILucas", conversa fake, HOME/runtime isolados.

## Comparação do export da bolha (porte × fiel)

| Lado | Arquivos | MD5 | Bytes | Dimensões | naoBrancos 64×64 (sonda) |
|---|---|---|---|---|---|
| 1.5.3 | 153-{claro,escuro}-{atalho,menu}.png (4) | a95cdb1a4e74837566bf99c0474571bd (os 4) | 84.544 | 1602×1294 | 795/4096 |
| porte | tauri-{claro,escuro}-{atalho,menu}.png (4) | e008fda9808fde249a858bfa56c146bc (os 4) | 95.908 | 1692×1370 | 754/4096 |

Dentro de cada lado, os 4 exports são byte-idênticos (o export é
determinístico e independente de tema e de gesto, como a fatia 14
já tinha medido na fiel). **Entre os lados, diferem**: MD5, tamanho
e dimensões distintos. Contagem de pixels não-brancos na resolução
nativa (soma RGB < 735, via ImageMagick): porte 454.652/2.318.040
(19,6%), fiel 337.960/2.072.988 (16,3%).

A diferença é de **enquadramento**, conferida visualmente nos dois
PNGs:

- **Fiel (1602×1294)**: a vista inteira do applet — painel Álgebra
  à esquerda (valores cortados), ícones de ferramentas, engrenagem
  no topo do gráfico, botões de zoom no canto inferior direito;
  o gráfico ocupa a direita e mostra x de −5,5 a 5,5 aprox.
- **Porte (1692×1370)**: só o maior canvas visível (o gráfico),
  sem painel nem botões; x de −8 a 8,5 aprox., mesma figura
  A/B/reta com grade, eixos e rótulos legíveis.

É a decisão B.4 nº 2 herdada ("capturar só o maior canvas visível
do quadro, nunca o painel Álgebra ou a barra de ferramentas"),
já registrada como limite na fatia 14 — agora **provada byte a
byte**: não é igualdade. Igualar exigiria mudar o enquadramento
da captura do porte (produto), fora do escopo desta fatia.

Nuances de medida: o `naoBrancos` das sondas (desenho em canvas
64×64 dentro da página) deu 795 (fiel) e 754 (porte); a mesma
contagem refeita fora, com `magick -resize 64x64!`, deu 619 e 516
— métodos de redução diferentes, mesma ordenação. A largura da
fiel re-extraída é 1602 (fatia 14: 1606): 4 px a menos de vista
nesta sessão; o conteúdo é o mesmo.

## Limites honestos

- **Conversa rolada**: nas fotos do gesto de menu, dos dois lados,
  só a última bolha está na viewport; o nº de bolhas no DOM (1 →
  2) é do log do roteiro, não da foto. A diferença entre gestos na
  foto é a resposta do tutor e a posição da bolha.
- **Foto do atalho no porte** sai com o turno ainda em curso
  ("O tutor está pensando…"): é o estado logo após o gesto, como
  pedido; a resposta completa aparece na foto do menu.
- **Nomes**: `tauri-{tema}-menu.png` agora guarda o **PNG da
  bolha** do gesto de menu; o recorte da barra de menus da fatia
  14 com esse nome foi sobrescrito no working tree (permanece no
  histórico git). O recorte do menu segue em `tauri-{tema}-menu-so.png`.
- **Bundle compartilhado**: sem a cópia salva
  (`SUMMA_B11F14_BUNDLE`), um rebuild alheio entre build e prova
  trocaria o `casca.html` sob a prova — medido 3 vezes nesta
  sessão. Build+prova seguem precisando ser atômicos por agente.
- Deliverable intacto; executor único; nenhum processo de prova
  meu vivo ao fim; `casca-real/src/` intocado (a sonda vive em
  `shim-boot.mjs`, fora de `src/`).
