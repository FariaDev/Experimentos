# RESULTADO — modelo grátis escolhido ao vivo nos scripts de captura do opencode (modelo-gratis-vivo)

Data: 16/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/modelo-gratis-vivo`, branch `t3/modelo-gratis-vivo`,
base fase-1 `77caccb2` (árvore limpa na partida; o agente anterior não chegou a tocar em nada). Sem abrir o
app e sem build (a trava está disputada): a escolha ao vivo é provada por teste com `/api/model` fake, como
pede o pedido. `casca-real/src` intocável; `ESTADO.md`/`PARIDADE.md` intocados; nada lido dos dados reais do
opencode; nenhum prompt.

## O que mudou

### Novo: `scripts/modelo-gratis-ao-vivo.mjs`

Módulo único da escolha ao vivo, duas partes:

- **Puras** (`escolherModeloGratis(catalogo)`, `modelosCustoZeroDoCatalogo(catalogo)`): recebem o JSON do
  `GET /api/model` (o corpo completo `{data:[…]}` ou a lista `data` direto) e devolvem o modelo custo-zero a
  usar — `input`, `output` e `cache` (leitura e escrita) todos `0`, o mesmo critério do `custo-zero.json`
  das fatias opencode; `cost` como objeto ou como array de faixas (formato que o serve também devolve);
  ordem determinística por `provider/id` em código de caractere (a ordem crua do serve varia entre
  processos — medido na fatia opencode-catalogo, então a escolha não pode depender dela); número ausente ou
  não numérico é custo desconhecido e nunca conta como zero. Sem custo zero: `ErroSemModeloGratis`
  (`codigo: 'ERRO_SEM_MODELO_GRATIS'`) com o valor recebido (cada modelo com os custos que o reprovaram) e o
  formato esperado. Catálogo fora do formato: erro com o valor recebido e o JSON esperado.
- **Ao vivo** (`modeloGratisDaCopia(copia, {binario?})`): sobe um `opencode serve` efêmero com `XDG_*`
  apontando só para a cópia (base isolada própria por `criarBaseIsolada`, senha aleatória só no ambiente do
  filho, nunca impressa), lê o `/api/model` com retentativa (o catálogo nasce vazio no aquecimento e enche
  em ~1 s — medido na fatia opencode-catalogo) e aplica a mesma escolha pura. Devolve `{modelo, candidatos}`:
  o modelo a usar e **todos** os custo-zero em ordem determinística, para a cadeia de fallback. Mesmo padrão
  de `xournal-sintetico.mjs` (lá com filtro de imagem); não foi reusado de lá para não mexer em código de
  captura real já provado que esta fatia não pode re-rodar. Nenhum prompt é enviado — é o portão antes de
  qualquer envio.

### `scripts/capturar-153-opencode-estrutural.mjs` (lado fiel do par estrutural)

- Sai o fixo `MODELO_GRATIS = 'opencode/muse-ember-1.1-free'` e `NOME_GRATIS = 'Muse Ember 1.1 Free'`.
- Entra `modeloGratisDaCopia(copia)` antes de subir a Electron: `MODELO_GRATIS`/`NOME_GRATIS` passam a vir
  da escolha ao vivo e são logados. O resto do fluxo (pick pelo popover por nome + "Sem informação de
  privacidade", chip, despejos) não mudou — só a origem do id/nome.

### `scripts/provar-tauri-opencode-estrutural.mjs` (lado porte do par estrutural)

- Sai o mesmo fixo (linhas 29-30) e os ids cravados da semente.
- Entra `modeloGratisDaCopia(copia)` antes de `semear()`: a semente de `estado.json` nasce com
  `modelRecents: {[provider]: [[provider, id]]}` e `modelLast: {provider, id, effort: 'default'}` do modelo
  escolhido ao vivo; a semente da loja (`selecao: MODELO_GRATIS`) e o sinal "pronto" idem. Mesma escolha da
  fiel (mesmo módulo, mesma cópia, mesma ordem determinística) — semente `modelLast`/`modelRecents`/seleção
  iguais nos dois lados, como pede o objetivo 2. Âncoras AX/despejo (`estadoNaAx`, `estadoNoDespejo`) passam
  a conferir o nome ao vivo.

### `scripts/provar-fiel-opencode-real-copia.mjs`

- Sai o padrão fixo de `--modelo` (`'opencode/deepseek-v4.1-flash-free'`, linha 36) e o fallback fixo
  `'opencode-go/muse-ember-1.1-free'` da `cadeiaValida` (linha 331).
- Entra `modeloGratisDaCopia(copia)` antes de subir a fiel: sem `--modelo`, o modelo é o custo-zero ao vivo;
  com `--modelo` (escolha explícita de quem chama, não fixa no script), ele segue primeiro. A
  `cadeiaValida` do `settings` vira `pedido + todos os custo-zero ao vivo em ordem determinística` — sem
  nenhum id de modelo escrito no script.

### `scripts/provar-opencode-real-copia.mjs` (lado porte da prova com cópia — mesma falha)

- O pedido nomeou três scripts, mas este quarto tinha a mesma instância do padrão (`--modelo` com padrão
  fixo `'opencode/deepseek-v4.1-flash-free'` semeado em `selecao` da loja, linha 34/69). Corrigido igual:
  `modeloGratisDaCopia(copia)` antes de semear; `--modelo` continua como override explícito. Fix the
  pattern, not the instance.

## Prova (vermelho → verde) — tudo com `/api/model` fake

- **Vermelho 1** (testes novos, produto ainda sem o módulo): `node --test tests/modelo-gratis-ao-vivo.test.mjs`
  → `ℹ tests 1, pass 0, fail 1` com `ERR_MODULE_NOT_FOUND` de `scripts/modelo-gratis-ao-vivo.mjs`.
- **Vermelho 2** (módulo pronto, scripts ainda com id fixo): `ℹ tests 8, pass 7, fail 1` — os 7 testes do
  módulo passam (incluindo o caminho ao vivo inteiro com serve fake); reprova só a varredura:
  `scripts/capturar-153-opencode-estrutural.mjs: escolhe o modelo pelo módulo ao vivo`.
- **Verde** (scripts migrados): `ℹ tests 8, pass 8, fail 0`, inclusive:
  - `✔ escolhe o modelo custo-zero (input/output/cache = 0) entre pagos, em ordem determinística`
  - `✔ ignora o pago e o que tem custo de cache; cost em array de faixas conta como o objeto`
  - `✔ mesma escolha para a mesma entrada, mesmo com a ordem crua do serve diferente`
  - `✔ sem custo zero: falha nomeada com o valor recebido e o formato esperado`
  - `✔ catálogo fora do formato falha com o valor recebido e o formato esperado`
  - `✔ caminho ao vivo com serve fake: escolhe o grátis do /api/model da cópia e devolve os candidatos`
    (binário fake que anuncia a porta no mesmo formato do `opencode serve` e serve o catálogo fake; a
    "cópia" é uma pasta com `xdg-data`/`xdg-config` — nenhum dado real)
  - `✔ caminho ao vivo com serve fake sem grátis: falha nomeada com o valor recebido`
  - `✔ varredura real: os scripts de captura do opencode escolhem o modelo ao vivo; nenhum id fixo sobra`
    (os quatro scripts importam o módulo; nada de `muse-ember`; nenhum literal `'…/-free'`)

## Gates

- Testes da fatia: `node --test tests/modelo-gratis-ao-vivo.test.mjs` — **8/8 pass, 0 fail** (verde acima).
- `npm test` inteiro (bash, com `node_modules` copiado de `fase-1` — ver lacuna 5): exit 0 —
  `ℹ tests 994, suites 9, pass 991, fail 0, cancelled 0, skipped 3, todo 0` (`duration_ms 40788`).
  Antes da cópia do `node_modules`, a mesma suíte deu `tests 742, pass 679, fail 61` e todas as 61 falhas
  eram `ERR_MODULE_NOT_FOUND` de dependências ausentes (`@anomaly/tear`, pdf.js etc.), nenhuma de código.
- `npm run check`: **`check: sintaxe ok em 387 arquivos.`**
- `npm run verify:fidelidade`: **`verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3
  (nenhum byte divergiu).`**

## Lacunas (o que só uma captura real provaria)

1. **A escolha ao vivo contra o serve real da cópia**: o caminho ao vivo é provado com serve fake (anúncio
   de porta, `/api/model`, escolha) e o padrão de serve efêmero é o mesmo, já medido, de
   `xournal-sintetico.mjs`; mas qual modelo o catálogo real devolve hoje, e se a fiel e o porte concordam
   com o mesmo id na mesma corrida, só a captura real (fiel + porte na mesma cópia) prova. O catálogo do
   serve varia no tempo (124/126 → 90/92 na fatia opencode-catalogo): entre duas corridas a escolha pode
   mudar junto — dentro da corrida ela é determinística.
2. **Pick pelo nome no popover da fiel** com o novo modelo escolhido (o item "Sem informação de privacidade"
   disambigúa o grátis do Zen): a âncora é genérica (nome ao vivo), mas o clique real só a captura prova.
3. **Âncora `DeepSeek`** em `provar-tauri-opencode-estrutural.mjs:300` (`estadoNoDespejo` do estado
   modelos): não é id de modelo selecionado, é âncora de conteúdo do catálogo no despejo (prova que a lista
   encheu). Ficou como está — se o catálogo vivo perder a marca DeepSeek, a âncora precisa ser reavaliada na
   próxima captura.
4. **Scripts xournal-e2e** (`provar-tauri-xournal-e2e.mjs:36`, `provar-fiel-xournal-e2e.mjs:40`) ainda têm
   `--modelo` com padrão fixo (`opencode/nemotron-3.5-super-vl-free`): fora do escopo nomeado do pedido, e
   eles já têm portão ao vivo próprio (`modelosGratisComImagemDaCopia` aborta/recusa antes do prompt, com
   cadeia filtrada pelos provados) — não travam capturas. Proposta: migrar para este módulo quando ele
   ganhar o filtro de imagem.
5. **node_modules**: a worktree partiu sem `node_modules` (as 61 falhas do primeiro `npm test` eram todas
   `ERR_MODULE_NOT_FOUND` de dependências); copiado por `rsync -a` da worktree `fase-1` (mesmo commit
   `77caccb2`, `package.json` idêntico), sem rede. A suíte completa rodou com essa cópia.

## Commit

Commit local nesta branch (o hash é o do commit que adiciona este arquivo; reportado na entrega).
Sem push, sem trailer Co-Authored-By.
