# B.11 GeoGebra: assentamento (espera estável + bounds 1100×700 + sessões novas)

[RESULTADO-B11-FATIA-JANELA.md](RESULTADO-B11-FATIA-JANELA.md) aceitou o par
a 1100×700 como diferença de motor, mas registrou a ressalva: o `ggbShot`
podia sair antes de o applet assentar (no par antigo a 1100×700 houve
deriva real de fileira do Álgebra até +42 px). [RESULTADO-B11-GEOGEBRA-SESSOES.md](RESULTADO-B11-GEOGEBRA-SESSOES.md)
fez 2 sessões novas por lado a 1191×763 (sem deriva; fiel×fiel
byte-idêntico, porte×porte byte-idêntico) e deixou o gesto de menu da
fiel 2/4. Esta fatia, por ordem do Duet (revisão 2026-12-15), volta a
1100×700 com espera de assentamento nos dois scripts de captura/prova,
refaz 2 sessões novas por lado nos dois temas (⌘⇧G atalho×atalho) e
diagnostica o gesto de menu da fiel.

## Veredito

**Sem deriva de sessão em nenhum dos dois lados a 1100×700, com a
espera de assentamento ligada.** Porte×porte: 0 pixels diferentes nos
2 temas (exports assent1 = assent2 byte a byte). Fiel×fiel: 0 pixels
no escuro; 6 pixels no claro (100% em borda, banda 9–32, separadores
e deltas de fileira todos zero — flicker de anti-aliasing na borda do
painel, não deriva de layout). Fiel×porte (assent1, os dois gestos,
os dois temas): 96,570% de pixels idênticos (3,430% diferentes) com
o mesmo offset constante já conhecido — separadores do Álgebra
fiel `[96, 194, 372, 470]` × porte `[96, 194, 370, 468]`, ou seja
fileiras 1–2 exatas e o resto do painel 2 px acima no porte. Esse
offset **não varia entre sessões, temas nem gestos** (é idêntico nas
16 comparações cruzadas e intra-lado medidas), portanto não é deriva
de assentamento: é o offset determinístico de motor já aceito nos
pares anteriores. Pela regra da ordem, sem deriva de sessão os
números vão crus para o orquestrador decidir; o `PARIDADE.md` não foi
tocado (os itens GeoGebra seguem `[~]`, como o Duet deixou).

**Gesto de menu da fiel: par menu×menu produzido nos dois temas.**
Ele acertou 4/4 na primeira tentativa neste lote (antes: 2/4). As
fotos do menu aberto mostram o dropdown com "Conferir GeoGebra" sob
o ponto de clique nas 4 sessões fiéis, e a foto pós-clique mostra o
menu fechado. Causa provável da falha anterior: temporização do
script (a espera entre abrir o menu e clicar no item era de 700 ms;
subiu para 1000 ms, com assentamento antes do gesto e uma segunda
tentativa logada que não foi necessária). Sem evidência de defeito
da 1.5.3 neste lote.

## O que mudou (só scripts de captura/prova)

Nenhum código de produto foi tocado (`casca-real/src/` intocado;
`verify:fidelidade` ok, ver fim). Arquivos:
[scripts/capturar-153-fatia-janela.mjs](scripts/capturar-153-fatia-janela.mjs) e
[scripts/provar-tauri-fatia-janela.mjs](scripts/provar-tauri-fatia-janela.mjs).

1. **Bounds de volta a 1100×700 nos dois scripts** (eram
   `{x: 69, y: 49, width: 1191, height: 763}`):
   `{x: 40, y: 50, width: 1100, height: 700}` dos dois lados.
2. **Espera de assentamento estável antes de cada gesto**, com teto
   de 45 s; sem assentamento no teto, o script loga e segue (o shot
   sai com o que houver, como o gesto da pessoa):
   - Fiel: a assinatura de geometria do applet é lida via CDP a cada
     700 ms — tamanho da raiz, tamanhos dos canvas, elementos
     `[class*="algebra" i]` (altura de cliente/scroll e nº de
     filhos), `offsetTop`/`offsetHeight` das primeiras fileiras do
     painel e nomes dos objetos. Assentado = assinatura idêntica em
     3 leituras seguidas.
   - Porte: sem CDP na WKWebView, a sonda é externa — fotos seguidas
     da janela (`screencapture -l`, com o app ativado uma vez) com
     AE (imagemagick `compare`) medido na região direita da janela
     (x ≥ 45%, onde está o applet; o caret do composer fica fora).
     Assentado = AE ≤ 0,1% dos pixels da região em 2 comparações
     seguidas (AE=0 nas 8 medidas deste lote, tolerância 1694 px).
3. **Menu fiel**: espera pós-abertura 700 ms → 1000 ms; foto da
   região do menu também depois do clique no item
   (`153-<tema>-menu-so-depois*.png`, evidencia menu fechado ×
   ainda aberto); assentamento refeito antes do gesto; até 2
   tentativas de clique, cada uma logada (a segunda nunca foi usada).
4. **`BASE_PROVA` via env** `SUMMA_FATIA_JANELA_PROVA` nos dois
   scripts (default inalterado `/tmp/summa-fatia-janela-prova`):
   permitiu rodar as cópias isoladas no HD externo
   (`/Volumes/Hd 1tb/summa-geo-assent-prova`, apagada no fim),
   porque o disco interno abriu a fatia com 26.672.272 KiB livres
   (piso 26.214.400) e a cópia da fonte 1.5.3 com `npm ci` não cabia
   com folga em `/tmp`.

## Método

- Fonte fiel: cópia isolada de `/tmp/summa-nativo-ref` (leitura
  apenas) em `BASE_PROVA/ref153`, com `npm ci` próprio (cache npm
  também sob `BASE_PROVA`) e o pin do pack ajustado na cópia para
  5.4.938.0 — o mecanismo das fatias anteriores.
- Pack 938: baixado da URL oficial
  `https://download.geogebra.org/installers/5.4/geogebra-math-apps-bundle-5-4-938-0.zip`
  — 33.443.047 bytes, sha256
  `b4bd731751d1e60f939481063f791ec5587eca254749d49da0659192660a6979`
  conferido (o do pin B.4). Extraído para `BASE_PROVA/pack938` com
  `pack.json` `{version, sha256, url}` no formato que o `installPack`
  da fiel e o `pack_instalado` do porte leem. Os scripts linkam a
  pasta no runtime (não copiam).
- Bundle do porte: cópia do `.app` do target compartilhado
  (`~/Library/Caches/summa-nativo/target-tauri`, binário de
  11/12 23:31) para `BASE_PROVA/bundle-salvo` **antes** de outro
  build alheio sobrescrever o bundle — a trava pesada estava com
  outro build quando a fatia abriu e foi ocupada por um segundo
  build logo depois. Nenhum rebuild nesta fatia (nenhum código de
  produto tocado); os runs usaram a cópia via `SUMMA_B11F14_BUNDLE`.
- 8 sessões novas (processo novo, runtime/HOME novos por run):
  2 por lado × 2 temas, gesto ⌘⇧G (atalho×atalho), exports
  1418×1168 dos dois lados. Saídas renomeadas para
  `*-assent{1,2}.png` ao fim de cada run e as bases restauradas
  (`git checkout`) — nenhum arquivo das fatias anteriores foi
  sobrescrito. Medidas com
  [scripts/comparar-export-geogebra.py](scripts/comparar-export-geogebra.py)
  e [scripts/analisar-export-geogebra.py](scripts/analisar-export-geogebra.py)
  sobre os exports de 1418×1168.
- Cada captura de janela foi aberta e olhada; os exports olhados
  diretamente foram os byte-idênticos entre sessões (os demais são
  os mesmos bytes por lado, conferidos por MD5).

## Resultados

### Assentamento e bounds, por sessão

Nas 8 sessões a espera fechou antes do gesto, sem bater no teto:
fiel `ESTÁVEL após 3 leituras` (atalho e menu, 4 sessões) e porte
`ESTÁVEL após 3 amostras (AE=0)` (atalho e menu, 4 sessões) — 16
esperas, 16 estáveis. Bounds finais conferidos nos logs:
`bounds-finais desk.json: {"x":48,"y":50,"width":1100,"height":700}`
na fiel (x+8 do Electron, como sempre) e
`bounds-finais estado.json: {"height":700,"width":1100,"x":40,"y":50}`
no porte, com `[casca-janela] colocada x=40 y=50 w=1100 h=700 guardados=true fonte=estado`.

Limite honesto: neste lote a geometria já estava estável na
primeira leitura útil (assinatura idêntica desde a leitura 1 na
fiel, contada após `__ggbReady` + comandos + 1,2 s; AE=0 já na
primeira comparação no porte, após a sonda de objetos). A espera
**confirmou** estabilidade com 3 leituras iguais antes de cada
disparo — que é a garantia que faltava ao par antigo — mas nenhum
transiente visível foi esperado até assentar nestas 8 cargas, e o
caminho "não assentou no teto de 45 s" não foi exercitado.

### Sessões novas (exports 1418×1168, MD5 por lado/gesto)

| lado/tema | assent1 atalho | assent2 atalho | assent1 menu | assent2 menu |
|---|---|---|---|---|
| fiel claro | `ae86cfc8…b534` | `2908da80…e721` | `ae86cfc8…b534` | `2908da80…e721` |
| fiel escuro | `ae86cfc8…b534` | `ae86cfc8…b534` | `ae86cfc8…b534` | `ae86cfc8…b534` |
| porte claro | `b20acc20…596d` | `b20acc20…596d` | `b20acc20…596d` | `b20acc20…596d` |
| porte escuro | `b20acc20…596d` | `b20acc20…596d` | `b20acc20…596d` | `b20acc20…596d` |

O export da fiel (74713 bytes) e o do porte (147071 bytes) são os
mesmos números do par aceito em [RESULTADO-B11-FATIA-JANELA.md](RESULTADO-B11-FATIA-JANELA.md)
(o porte é byte-idêntico ao export de lá; a fiel do escuro e a
claro assent1 também). A única exceção é a fiel claro assent2:
74719 bytes, 6 pixels de diferença (abaixo). Exports de menu =
exports de atalho por lado/sessão (mesmos MD5), como nas fatias
anteriores (a cena não muda entre os dois gestos).

### Comparações (comparar-export-geogebra.py)

Intra-lado (assent1 × assent2, exports do atalho):

- fiel claro: diferentes=6 (0,000%; 100,000% idênticos na casa
  impressa), banda 9–32=6, fortes>32=0, terço-esquerdo=6,
  painel x<440=0. Heatmap: `diff-assent-153-claro-s1s2.png`.
- fiel escuro: diferentes=0 (100,000% idênticos).
  Heatmap: `diff-assent-153-escuro-s1s2.png`.
- porte claro: diferentes=0. Heatmap: `diff-assent-tauri-claro-s1s2.png`.
- porte escuro: diferentes=0. Heatmap: `diff-assent-tauri-escuro-s1s2.png`.

Fiel × porte (par assent1 dos dois lados, 1418×1168):

| par | idênticos | diferentes | bandas 1–8 / 9–32 / 33–128 / 129–255 | tol8 |
|---|---|---|---|---|
| claro atalho | 96,570% | 3,430% (56814) | 42831 / 5195 / 8295 / 493 | 99,156% |
| escuro atalho | 96,570% | 3,430% (56814) | idêntico | 99,156% |
| claro menu | 96,570% | 3,430% (56814) | idêntico | 99,156% |
| escuro menu | 96,570% | 3,430% (56814) | idêntico | 99,156% |

Heatmaps: `diff-assent-153-tauri-claro-assent1.png`,
`diff-assent-153-tauri-escuro-assent1.png` (atalho) e
`diff-assent-menu-153-tauri-claro.png`,
`diff-assent-menu-153-tauri-escuro.png` (menu) em
[capturas-prova-janela/](capturas-prova-janela). Olhados: o padrão
é o de sempre — magenta nas linhas de grade, nos separadores e no
texto do painel; sem borrão de faixa de fileira.

### Análise de fileiras (analisar-export-geogebra.py)

Fiel × porte (a mesma leitura nos 4 pares cruzados):

- separadores: fiel `[0, 96, 194, 372, 470, 1166]` × porte
  `[0, 96, 194, 370, 468, 1166]`;
- fileiras 1 (A) e 2 (B): delta-topo/base/alt/círculo todos zero;
- fileira 3 (f, 2 linhas): base −2 no porte (alt 175 × 177);
- fileira 4 (Entrada): topo e base −2 no porte (alt igual);
- fileira 5 (resto): topo −2 no porte (alt +2);
- raio 2: 83,5% dos diferentes a até 2 px de uma borda nos dois
  lados; 15,0% sem borda perto, todos fracos (fortes>32=0);
  borda-só-de-um-lado 1,5%.

Os 6 pixels da fiel claro assent1×assent2: 100% em borda nos dois
lados (raio 1 e 2), banda 9–32, separadores idênticos e todos os
deltas de fileira zero. Não é deriva de fileira do Álgebra (que no
par antigo movia a fileira inteira); é variação de anti-aliasing
numa borda já existente.

## Gesto de menu da fiel (diagnóstico)

O par menu×menu foi produzido nos dois temas (exports de menu
acima, mesmo 1418×1168 dos dois lados, medidos na tabela cruzada).
No lote, o clique de menu da fiel acertou **4/4 na primeira
tentativa** (claro assent1/assent2, escuro assent1/assent2), contra
2/4 na fatia das sessões. Evidência olhada por sessão:
`153-<tema>-menu-so-assent{1,2}.png` mostra o dropdown "Estudar"
aberto com "Conferir GeoGebra ⌘⇧G" na linha do clique
(212,12 → 270,74 medidos na máquina), e
`153-claro-menu-so-depois-assent1.png` mostra o menu fechado após
o clique. Diagnóstico: **causa provável no script, não na 1.5.3** —
as coordenadas estavam certas (o item está sob o clique nas
fotos); o que mudou foi a temporização (700 ms → 1000 ms entre
abrir e clicar, assentamento antes do gesto, `gestos.swift` ativa
o app a cada chamada). A segunda tentativa logada e a foto
pós-clique ficam como rede para a próxima falha, se houver; o
caminho de retry não foi exercitado neste lote (4/4 na primeira).

## Limites honestos

- 2 sessões por lado/tema/gesto. Apertar fileira até +42 px, como
  no par antigo, não voltou — mas a espera ter confirmado
  estabilidade desde a primeira leitura nas 8 cargas também
  significa que este lote não prova o comportamento do teto de
  45 s nem captura um transiente em curso.
- O offset constante fiel×porte (+2 px a partir da fileira f) não
  foi reexplicado aqui; segue a hipótese das fatias anteriores
  (arredondamento de layout entre Chromium e WKWebView) e a
  aceitação já registrada. Esta fatia só prova que ele é estável
  entre sessões — não é assentamento pendente de nenhum lado.
- Bundle do porte reusado por cópia (23:31 do target compartilhado),
  sem rebuild: nenhum código de produto mudou, então o binário é o
  mesmo das fatias anteriores; se o orquestrador quiser o par com
  bundle reconstruído da branch, é uma corrida de
  `../comum/pesado.sh` fora desta fatia.
- Foto de janela do porte é tirada logo após o `…-ok` da sonda
  (antes da resposta do tutor terminar), como nas fatias
  anteriores; o que ela prova é a bolha com a figura, não a
  conversa encerrada.

## Arquivos desta fatia

- [scripts/capturar-153-fatia-janela.mjs](scripts/capturar-153-fatia-janela.mjs),
  [scripts/provar-tauri-fatia-janela.mjs](scripts/provar-tauri-fatia-janela.mjs):
  bounds 1100×700, espera de assentamento, menu fiel reforçado,
  `BASE_PROVA` via env.
- Em [capturas-prova-janela/](capturas-prova-janela): exports e
  fotos de janela `*-assent{1,2}.png` (fiel e porte, claro e
  escuro, atalho e menu), fotos do menu fiel
  `153-<tema>-menu-so-assent{1,2}.png` e
  `153-<tema>-menu-so-depois-assent{1,2}.png`, e os 8 heatmaps
  `diff-assent-*.png` citados acima. Nenhum arquivo das fatias
  anteriores foi sobrescrito (bases restauradas por `git checkout`
  após cada run).
- Este relatório. `PARIDADE.md` intocado, por ordem.

Conferência final da fatia (rodado na worktree, após `npm ci`):
`npm test` 349/349 (gate do `casca-fatia-janela` e os demais
verdes), `npm run verify:fidelidade` ok (673 arquivos, nenhum
byte divergiu), `node --check` nos dois scripts editados, disco
interno final com 46.711.644 KiB livres. Cópias isoladas em
`/Volumes/Hd 1tb/summa-geo-assent-prova` apagadas ao fim; nenhum
processo das sessões vivo e nenhuma trava pesada pendurada desta
fatia (a trava pode estar com build de fatia paralela, que não é
desta fatia tocar).

