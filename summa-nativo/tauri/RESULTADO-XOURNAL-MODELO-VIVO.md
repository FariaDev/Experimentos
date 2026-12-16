# RESULTADO — xournal-e2e com modelo grátis escolhido ao vivo e filtro de imagem (xournal-modelo-vivo)

Data: 16/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/xournal-modelo-vivo`, branch `t3/xournal-modelo-vivo`,
base `origin/t3/modelo-gratis-vivo` `693ae566` (partida em `7365247d`; `git merge --no-edit
origin/t3/modelo-gratis-vivo` foi fast-forward limpo, trazendo o ajuste do Windows `b487332` e a fase-1 atual).
Sem abrir o app e sem build: a escolha ao vivo e o filtro de imagem são provados por teste com `/api/model`
fake. `casca-real/src` intocado; `ESTADO.md`/`PARIDADE.md` intocados; nenhum prompt enviado; nenhum id de
modelo fixo nos scripts.

## O que mudou

### `scripts/modelo-gratis-ao-vivo.mjs` — filtro opcional de imagem (módulo único)

- `temEntradaImagem`: considera imagem quando `capabilities.input` (array) inclui `'image'`.
- `modelosCustoZeroDoCatalogo(catalogo, {imagem?})`, `escolherModeloGratis(catalogo, {imagem?})` e
  `modeloGratisDaCopia(copia, {binario?, imagem?})` ganharam o filtro opcional `{imagem: true}`; sem ele o
  comportamento é o mesmo de antes (os 8 testes antigos seguem passando sem mudança).
- O critério de custo zero continua o do `custo-zero.json` (input/output/cache leitura e escrita = 0, com
  `cost` objeto ou array de faixas e ordem determinística `provider/id`); agora o xournal também passa por
  esse critério completo — o filtro antigo de `xournal-sintetico.mjs` só olhava `input`/`output`.
- `exigirCandidato` centraliza o erro nomeado `ErroSemModeloGratis` (`codigo: 'ERRO_SEM_MODELO_GRATIS'`)
  usado pelas funções puras e pelo caminho ao vivo: sem grátis (ou sem grátis com imagem), falha com o valor
  recebido (cada modelo com custos e, com filtro ativo, `imagem=true/false`) e o formato esperado
  (`cost {input: 0, output: 0, cache: {read: 0, write: 0}}` + `capabilities.input incluindo 'image'`).

### `scripts/xournal-sintetico.mjs` — filtro duplicado apagado

- Removida `modelosGratisComImagemDaCopia` (subia o próprio `opencode serve`, lia `/api/model` e filtrava
  imagem em paralelo ao módulo) e os imports que só ela usava. O ajudante ficou só com o Xournal++ sintético
  e as utilidades de janela/prova.

### `scripts/provar-fiel-xournal-e2e.mjs`

- `modeloPedido = valor('--modelo')` sem padrão fixo: saiu `opencode/nemotron-3.5-super-vl-free`.
- O portão de custo zero + imagem antes do prompt (antes de `subir()`) usa
  `modeloGratisDaCopia(copia, {imagem: true})`; `--modelo` explícito continua sendo escolha de quem chama e
  precisa estar entre os candidatos provados (senão para com o valor recebido e a lista de provados — sem
  contorno de recuperação). A cadeia de `settings` continua `modeloPedido` (quando provado) + todos os
  grátis-com-imagem ao vivo em ordem determinística.

### `scripts/provar-tauri-xournal-e2e.mjs`

- `modeloPedido = valor('--modelo')` sem padrão fixo: saiu o mesmo `nemotron`.
- O portão foi para antes de semear/abrir o app/prompt: `modeloGratisDaCopia(copia, {imagem: true})`; sem
  `--modelo`, a semente `tutor-sessoes.json` (`selecao`) recebe o primeiro custo-zero com imagem em ordem
  determinística; com `--modelo` explícito, exige que ele esteja entre os provados, senão para com o valor
  recebido. Segue aquecendo o catálogo da cópia para o connect do app como antes.

### `tests/modelo-gratis-ao-vivo.test.mjs` — testes comportamentais (fake)

- `CATALOGO_IMAGEM_FAKE`: pago com imagem, grátis sem imagem (primeiro na ordem determinística), grátis com
  imagem e grátis com imagem mas com custo de cache de escrita > 0.
- `filtro de imagem: escolhe grátis com imagem e ignora grátis sem imagem e pago com imagem` — com filtro
  escolhe `opencode/zzz-visao-free` e lista só ele; sem filtro o grátis sem imagem (`opencode/aaa-texto-free`)
  de fato seria escolhido (par “não acontece / acontece”).
- `filtro de imagem sem nenhum grátis com imagem: falha nomeada com o valor recebido e o formato esperado` —
  `ErroSemModeloGratis`/`ERRO_SEM_MODELO_GRATIS` com `recebido: 3 modelos`, custos + `imagem=false/true` e
  `capabilities.input incluindo 'image'`; também confere que sem filtro haveria um grátis.
- `caminho ao vivo com serve fake e filtro de imagem: escolhe o grátis com imagem e devolve só os candidatos
  com imagem` — serve fake anuncia a porta no formato do `opencode serve` e serve o catálogo fake; cópia é
  pasta temporária com `xdg-data`/`xdg-config` vazios.
- `caminho ao vivo com serve fake sem grátis com imagem: falha nomeada com o valor recebido`.
- `varredura real: xournal-e2e escolhe pelo módulo com filtro de imagem, sem id fixo e sem filtro duplicado`
  — os dois scripts importam o módulo, chamam `modeloGratisDaCopia(copia, {imagem: true})`, não citam
  `nemotron` nem literal `…-free`, não usam `modelosGratisComImagemDaCopia`; `xournal-sintetico.mjs` não tem
  mais o filtro nem `/api/model`; o portão aparece antes de `subir()` (fiel) e antes do lançamento do porte.

## Prova vermelho → verde (real)

- **Vermelho** (produto revertido ao `HEAD` — módulo e scripts antigos — mantendo os testes novos):
  `node --test tests/modelo-gratis-ao-vivo.test.mjs` → **`ℹ tests 13, pass 8, fail 5`**, exit 1. As 5 falhas
  são exatamente o comportamento novo:
  - filtro puro devolveu `opencode/aaa-texto-free` onde se esperava `opencode/zzz-visao-free`;
  - `modelosCustoZeroDoCatalogo(..., {imagem: true})` devolveu `[opencode/aaa-texto-free]` onde se esperava
    `[]`;
  - caminho ao vivo com filtro devolveu `opencode/aaa-texto-free` em vez de `opencode/zzz-visao-free`;
  - caminho ao vivo sem grátis com imagem não rejeitou (`Missing expected rejection`);
  - varredura xournal: `provar-fiel-xournal-e2e.mjs: escolhe pelo módulo ao vivo`.
- **Verde** (produto corrigido): `node --test tests/modelo-gratis-ao-vivo.test.mjs
  tests/casca-xournal-e2e-sonda.test.mjs tests/casca-xournal-id-fio.test.mjs` → **`ℹ tests 19, pass 19, fail 0`**
  (`skipped 0`, `duration_ms 8855.237417`), incluindo `13/13` no arquivo do módulo.

## Gates

- `npm test` inteiro em bash (com `node_modules` copiado por `rsync -a` de
  `/Volumes/Hd 1tb/summa-slices/fase-1/summa-nativo/tauri/node_modules`, sem rede): exit 0 —
  `ℹ tests 1000, suites 9, pass 997, fail 0, cancelled 0, skipped 3, todo 0`
  (`duration_ms 24392.067292`). O primeiro `npm test` desta rodada reprovou só a guarda de lançamento
  (`guardas-ci.test.mjs`) porque o teste de varredura citava literalmente `lancarAppIsolado(`; trocado o
  marcador para `filhoPorte =`, `guardas-ci.test.mjs` passou `27/27` e a suíte inteira fechou verde.
- `npm run check`: **`check: sintaxe ok em 387 arquivos.`**
- `npm run verify:fidelidade`: **`verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`**

## Lacunas (o que só a captura real prova)

1. **Catálogo real e captura real**: a escolha ao vivo com filtro de imagem é provada com `/api/model` fake
   (puro e serve fake); não foram abertos app, fiel nem Xournal++ (pedido proíbe build/abrir o app). Qual
   id grátis-com-imagem o `/api/model` real da cópia devolve hoje, se fiel e porte escolhem o mesmo id na
   mesma corrida e se a sonda `xournale2e` segue sem `modelUnavailable` só a captura real (fiel + porte na
   mesma cópia) prova. O catálogo muda com o tempo; dentro da corrida a escolha é determinística.
2. **Custo zero mais estrito no xournal**: o filtro antigo aceitava `input/output === 0` mesmo com cache pago;
   o módulo agora exige cache leitura/escrita também zero. Se o catálogo real só tiver grátis-com-imagem com
   cache pago, o portão agora para nomeado (como manda a regra de custo zero) em vez de seguir — a captura
   real dirá se existe grátis-com-imagem com cache zero na cópia.
3. **`--modelo` explícito**: continua sendo override de quem chama, sem padrão fixo; se não for grátis com
   imagem nos provados, os dois scripts param com o valor recebido e a lista de provados (não há fallback
   silencioso).
4. **Logs e resultado históricos** (`RESULTADO-XOURNAL-E2E.md`, `capturas-xournal-e2e/`) mantêm o id antigo
   `opencode/nemotron-3.5-super-vl-free` como evidência datada da fatia anterior; não foram reescritos.
5. **`node_modules`**: a worktree partiu sem `node_modules`; copiado de `fase-1` por `rsync -a` (a primeira
   cópia aninhou em `node_modules/node_modules` e foi movida para o lugar), sem rede.

## Commit

Commit local nesta branch (hash reportado na entrega; o commit adiciona este arquivo). Sem push, sem
trailer Co-Authored-By.
