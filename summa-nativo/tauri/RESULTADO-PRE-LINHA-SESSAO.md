# RESULTADO — pré-linha derivada acompanha o tamanho de leitura/código na sessão (fatia pre-linha-sessao)

17/12/2026. Branch `t3/pre-linha-sessao`, base `e9531b6f` (sem push).
`casca-real/src` intocado; `casca.html` só pelo gerador; sem build/app/fiel;
sem mexer em `node_modules`, `package.json`/lock, `ESTADO.md`, `PARIDADE.md`,
`scripts/semente-*`, `scripts/guarda-sementes*`, `scripts/estado-travado/`,
`testes-janela/`.

## Progresso

- 2026-12-17T10:02-03:00 — leitura da fiel: a linha do bloco de código
  acompanha `data-reading-size`/`data-code-size` em sessão por CSS puro; no
  porte a regra derivada no boot ficava em px fixo no `<style>`.
- 2026-12-17T10:04-03:00 — testes novos escritos e vermelho na base
  (`capturas-pre-linha-sessao/saida-vermelha-testes.txt`): 7 pass / 2 fail.
- 2026-12-17T10:06-03:00 — implementação em `casca-real/pre-mono-shim.mjs`
  (observador de `data-reading-size`/`data-code-size`, mesma derivação e
  mesmo `<style>`), verde no arquivo da fatia (9/9); `casca.html` regenerado
  (2ª passagem `shim inalterado`).
- 2026-12-17T10:08-03:00 — gates `npm run check`, `npm run verify:fidelidade`
  e `npm test` completo em bash verdes.
- 2026-12-17T10:09-03:00 — vermelho refeito contra `HEAD` (cópia temporária
  em `$TMPDIR`, apagada com `trap`) com os dois testes novos: 7 pass / 2 fail;
  commit local da implementação; RESULTADO para o commit de documentação.

## O que a fiel 1.5.3 faz (só leitura em `~/Developer/summa/desk`)

A fiel **acompanha a troca em sessão, por CSS puro**; não existe script que
recalcule o line-height do `pre`:

- `~/Developer/summa/desk/style.css:156` — `--reading-size:var(--fs-xl)`;
  `:166` — `--reading-code-size:var(--reading-size)`;
  `:190-192` — `:root[data-reading-size=small|large|larger]` troca
  `--reading-size` (14/16/17px); `:197-198` —
  `:root[data-code-size=small|large]` troca `--reading-code-size`
  (`calc(var(--reading-size) - 2px)` / `+ 2px`).
- `~/Developer/summa/desk/src/tutor/tutor-chat.css:214-218` —
  `.message pre{font-size:var(--reading-code-size);line-height:1.55}` e
  `.message code{font-family:var(--font-mono);font-size:var(--reading-code-size)}`;
  `:224-228` — `.codeblock pre,.message .codeblock pre` com o mesmo
  `font-size:var(--reading-code-size);line-height:1.55`. Como `1.55` é número
  sem unidade, o line-height computado é `1.55 × font-size` corrente e a
  união de métricas do strut (`monospace`/Menlo) com o `code` (IBM Plex Mono)
  é recalculada pelo motor no mesmo recálculo de estilo quando o atributo
  muda.
- `~/Developer/summa/desk/src/settings/display-preferences.mjs:58-61` —
  `paintAttribute` escreve/apaga `root.dataset[name]`;
  `:71-81` — `applyDisplayState` aplica `readingSize`/`codeSize` em
  `data-reading-size`/`data-code-size` do `<html>`.
- `~/Developer/summa/desk/src/settings/settings-appearance.mjs:47-58` —
  o clique nos seletores de tamanho chama `applyDisplayState` na hora;
  `~/Developer/summa/desk/src/state.mjs:537` — o estado salvo é aplicado no
  carregamento.
- `~/Developer/summa/desk/tests/chat-reading-ui.mjs:136-166` — teste da fiel
  mede `codeFont` 14/15/16/17px nos quatro degraus de leitura e 13/15/17px
  nos três degraus de código trocados em sessão.

Logo a fiel acompanha; o porte tinha de acompanhar também.

## O que mudou

- `casca-real/pre-mono-shim.mjs`:
  - `lerLinhaFielPreSemOverride`: lê a sonda da fiel com o texto do
    `<style id="shim-pre-mono">` temporariamente vazio (síncrono, restaurado
    em `finally`) — no boot o `<style>` ainda não existe, mas numa troca de
    degrau ele já está no `<head>` e venceria `.message pre` da fiel no
    `line-height`.
  - `derivarLinhaPreDoDocumento`: única dona da derivação
    (`derivarLinhaPre` a partir do `font-size`/`line-height` computados da
    fiel e das métricas do canvas das duas fontes no tamanho corrente); boot e
    observador usam a mesma função.
  - `montarRegrasPreMono`, `textoLogPreMono`,
    `registrarFalhaDerivacaoPreMono`, `gravarRegrasAtualizadasPreMono`: um
    dono do texto da regra e do log; a regra do boot continua idêntica
    (mesma string de log, sem número fixo novo).
  - `instalarObservadorTamanhoPre`: `MutationObserver` em
    `document.documentElement` com `{attributes: true,
    attributeFilter: ['data-reading-size', 'data-code-size']}`; cada troca
    re-deriva e regrava o mesmo `<style id="shim-pre-mono">`; guarda de
    geração descarta resultado antigo que resolva depois do mais novo; se a
    derivação falhar, registra `preMono` e aplica o resto do override sem
    linha (igual ao boot).
  - `aplicarEstiloPreMono` agora usa `derivarLinhaPreDoDocumento` e instala o
    observador depois de anexar o `<style>`; segue idempotente.
  - `shim-boot.mjs` **intocado**: mesmo `await
    aplicarCorrecoesPreMonoWebKit(...)`, mesma ordem, mesmo efeito no boot.
- `casca.html` regenerado por `node scripts/gerar-shim-casca.mjs` 2×:
  1ª `CSP sha256-U9IoMQ80mnMVOsQvUfABuvLYbepK33hxYrMMxFD40U8= ->
  sha256-CkogsDQX3A7ZemaSho4RZhCZZ8+4yHGmBTEUOt1dUMg=`; 2ª `shim inalterado
  (sha256-CkogsDQX3A7ZemaSho4RZhCZZ8+4yHGmBTEUOt1dUMg=)`. sha256 do arquivo:
  `cbfa23597d80f62a2b9a2b9b15988ed3fb16c222fc154008a02993461444ffd9`.
- `tests/casca-tutor-pre-mono.test.mjs`: o documento falso ganhou raiz com
  `data-reading-size`/`data-code-size`, `MutationObserver` falso,
  `getComputedStyle` que espelha a folha da fiel (`font-size` pela variável
  corrente, `line-height` 1,55 sem unidade, override do shim vencendo
  enquanto presente) e métricas por tabela das duas fontes; `carregarFonte`
  opcional para segurar a promessa de `document.fonts.load`. Dois testes
  novos:
  - `regra derivada acompanha data-reading-size e data-code-size trocados na
    sessão` — 15px→23,75px; `large` (16px)→25,3px; `large`+`small`
    (16−2=14px)→21,7px; `larger`+`large` (17+2=19px)→29,45px; voltar ao
    padrão→23,75px; `data-reading-width` não recalcula nem loga.
  - `trocas seguidas de tamanho: só a última geração grava a regra derivada`
    — duas derivações pendentes; a antiga resolvida depois não sobrescreve a
    mais nova.
  - Nenhuma asserção existente foi alterada; os 7 testes antigos continuam
    exatamente iguais (só o helper `criarDocumentoFalso` e os dois testes
    novos). Não há asserção mudada para citar arquivo:linha da fiel.

## Vermelho → verde

- **Vermelho** (base `HEAD` `e9531b6f`, `pre-mono-shim.mjs` sem o observador,
  testes novos; cópia temporária apagada):
  `capturas-pre-linha-sessao/saida-vermelha-testes.txt` — **7 pass / 2 fail**:
  falham `data-reading-size=large (16px) recalcula para 25,3px` e `troca
  para 16px inicia a primeira derivação`.
- **Verde** (árvore da fatia, 9 testes):
  `capturas-pre-linha-sessao/saida-verde-testes.txt` — **9 pass / 0 fail**.

## Gates

- `npm test` inteiro em bash (`capturas-pre-linha-sessao/saida-npm-test.txt`):
  **1120 tests, 1117 pass, 3 skipped, 0 fail, exit 0** (38.894,68 ms; inclui
  os 9 testes da fatia).
- `npm run check` (`saida-check.txt`): `check: sintaxe ok em 419 arquivos.` +
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs
  nem de scripts/estado-travado/MODULO.txt; 70 entrada(s) na allowlist
  conferem; 144 declarações no módulo travado.` exit 0.
- `npm run verify:fidelidade` (`saida-fidelidade.txt`):
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum
  byte divergiu).` exit 0.
- Gerador 2× (`saida-gerador.txt`): 1ª mudou CSP para
  `sha256-CkogsDQX3A7ZemaSho4RZhCZZ8+4yHGmBTEUOt1dUMg=`, 2ª `shim inalterado
  (sha256-CkogsDQX3A7ZemaSho4RZhCZZ8+4yHGmBTEUOt1dUMg=)`.

## Commit, disco e árvore limpa

- Commit de implementação: `38e71958cea36226ca79abc631fe081cf03610df`
  (`pre-linha-sessao: regra derivada do pre acompanha
  data-reading-size/data-code-size`), com código, teste, `casca.html` e
  `capturas-pre-linha-sessao/`. Este RESULTADO entra no commit de documentação
  seguinte. Sem push, sem tag, sem trailer, sem config do T3 alterada.
- `df -k /` no fechamento: **47.400.592 KiB livres** (23% usado).
- Árvore limpa após o commit de documentação (`git status --short` vazio).

## Lacunas (honestas; não decido aceite)

- Não rodei app nem fiel reais (proibido pelo pedido: sem build, sem app/fiel,
  sem rede real): a prova do porte é o teste comportamental com documento falso
  que espelha a folha da fiel e o `MutationObserver`, mais a linha da fiel
  citada acima; o recálculo do observador no WKWebView real não foi medido
  nesta fatia.
- A sonda da fiel é lida limpando o texto do `<style>` do shim de forma
  síncrona dentro do mesmo task (sem pintura intermediária); depende de
  `getComputedStyle` recalcular estilo na hora — comportamento padrão do
  WebKit, não medido ao vivo aqui.
- Quando a derivação falha na troca de degrau, a regra é regravada sem
  `line-height` (mesmo fallback do boot) e a falha vai para o `desk.log`
  (`preMono`); esse caminho de erro não foi exercitado ao vivo no WebKit.
- Windows (`win32`) segue sem override/observador (gate
  `plataformaUsaCorrecoesWebKit` intacto) e Linux (WebKitGTK) não foram
  medidos de verdade; a lacuna de fallback de fonte sem Menlo no Linux segue
  como na fatia anterior.
- As demais lacunas do inventário A33 (15 ESTILO + 1 ATTR do Xournal++ na
  base, 1450 px fracos nas bordas do `.codeblock`, Win/Linux) não são desta
  fatia e não foram mascaradas.
