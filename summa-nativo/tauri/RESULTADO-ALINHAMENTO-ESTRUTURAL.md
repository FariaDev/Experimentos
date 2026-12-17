# Fatia `alinhamento-estrutural` — resultado (17/12/2026)

## Progresso datado

- 17/12/2026 12:35 BRT — `git fetch -q origin summa-nativo/fase-1 && git checkout -q -B t3/alinhamento-estrutural origin/summa-nativo/fase-1` na worktree `/Volumes/Hd 1tb/summa-slices/descritor-conversa-fiel`; leitura de `REGRAS.md`, `regras-comuns.md`, `scripts/estrutural.mjs`, `scripts/estrutural-comparar.mjs`, `scripts/comparar-capturas.mjs` e testes adjacentes. Nenhum app aberto; nenhum dado real.
- 17/12/2026 — testes escritos e rodados antes do módulo: vermelho real (`ERR_MODULE_NOT_FOUND` em `scripts/estrutural-alinhamento.mjs`).
- 17/12/2026 — módulo puro criado e ligado a `estrutural.mjs`/`estrutural-comparar.mjs`; verde focado (61/61) e `npm test` completo (1153 pass, 0 fail, 3 skipped).
- 17/12/2026 12:54 BRT — comparador novo rodado sobre os pares estruturais versionados em `capturas-*`: 154 pares, 3343 falhas `ALINHAMENTO` (só relato; nenhum par alterado).
- 17/12/2026 — gates `npm test`, `npm run check` e `npm run verify:fidelidade` verdes; commit local sem push.
- 17/12/2026 — **Caminhos 17/12**: corrigido no comparador o bug da colisão de caminho repetido no despejo (1546 de 3343 falhas ALINHAMENTO eram falsas); 3343 → 1951 falhas nos mesmos 154 pares, 0 avisos `CAMINHO-AMBIGUO`; mesma correção aplicada à comparação CAIXA/ESTILO em `estrutural.mjs` (12 pares ganham 793 CAIXA reais; nenhum par muda de aprovação). Gates rodados de novo (1162 testes, 1159 pass, 0 fail, 3 skipped). Detalhes na seção "Caminhos 17/12" abaixo.

## Caminhos 17/12

### O bug do comparador (colisão de caminho no despejo)

A classificação anterior apontou 1546 de 3343 falhas ALINHAMENTO (46%) em caminho repetido. A causa: o despejo empurra os filhos para a pilha **antes** de pular o elemento invisível (`casca-real/shim-boot.mjs:5837-5839` — `opacity:0` dos wrappers do popover de modelos, `.model-row-check`/`.model-row-star`), então o filho do wrapper invisível continua despejado com `nth` contado entre os irmãos reais e o wrapper some da árvore: dois nós distintos ganham o **mesmo caminho**, e o despejo não guarda o caminho do wrapper pulado (o `pai` da linha compacta aponta para o ancestral despejado mais próximo). O comparador indexava por caminho em `Map` (última ocorrência vence) e comparava **todas** as ocorrências da fiel contra a última do porte — nós trocados viravam ALINHAMENTO falso (no exemplo da classificação, o `path` da estrela da fiel contra o `svg` do check do porte; os retângulos nem se contêm). É bug do comparador, não do porte; corrigido só no lado do comparador, sem tocar no despejo, no shim, em `casca-real/`, em ESTADO/PARIDADE e nos pares.

### Correção e a escolha da desambiguação

Módulo puro novo `scripts/estrutural-caminhos.mjs` (`@ts-check`, JSDoc, sem I/O, sem mutar as entradas):

- `emparelharCaminhos(fiel, porte)` agrupa as ocorrências de cada caminho nos dois lados. Caminho único casa direto. Caminho repetido com **a mesma contagem** nos dois lados é ordenado pela mesma chave canônica `chaveDoNo` — `rect` primeiro, depois tag, texto, attrs e estilo (chaves ordenadas) — e casado índice a índice: a ordenação é idêntica nos dois lados e independe da ordem do despejo, então **ordem trocada não troca os nós**.
- Caminho repetido com **contagem diferente** entre os lados não dá para casar com segurança: o caminho não é comparado e vira aviso `CAMINHO-AMBIGUO <caminho>: fiel=N ocorrência(s), porte=M ocorrência(s); caminho repetido não é casado` — não conta como ALINHAMENTO nem como falha.
- `rectContem(pai, filho)` (folga de 1 px, a mesma tolerância da caixa) resolve a qual ocorrência de um contêiner repetido cada filho pertence; sem ocorrência única, o filho também vira aviso `CAMINHO-AMBIGUO`.

**Por que índice de ocorrência no despejo não:** a ordem do despejo é a ordem DOM de cada lado e não há garantia de que seja igual entre fiel e porte — o teste "ordem trocada" mostra que casar ocorrência i com ocorrência i gera ALINHAMENTO falso quando as ordens diferem. **Por que caminho do wrapper não:** o despejo não guarda o caminho do ancestral pulado. Os nós repetidos reais (check/estrela ocultos, base e limite do `\lim` KaTeX) têm tag, attrs e texto iguais — a única identidade estável disponível no dado é a **geometria + identidade não geométrica**, que é o que a chave canônica ordena, da mesma forma nos dois lados. Quando nem isso casa (contagens diferentes), aviso em vez de falha: nunca afirmamos uma relação que o dado não sustenta.

Ligações:

- `scripts/estrutural-alinhamento.mjs`: `compararAlinhamentoDetalhado(fiel, porte)` devolve `{falhas, avisos}`; `compararAlinhamento` continua devolvendo `string[]` com só as falhas (API preservada). Contêiner repetido é comparado **por ocorrência**: folgas de cada filho até a ocorrência que o contém e bordas entre irmãos da mesma ocorrência.
- `scripts/estrutural.mjs` (`compararEstruturas`): TEXTO/ATTR/CAIXA/ESTILO passam a comparar **todas** as ocorrências casadas de caminho repetido (antes o `Map` descartava todas menos a última); o `paiIgual` da métrica de fonte resolve o pai por contenção quando o caminho do pai se repete; os avisos `CAMINHO-AMBIGUO` entram em `avisos` e não no veredito. `scripts/estrutural-comparar.mjs` não mudou (já imprimia avisos e `--json`); `scripts/classificar-alinhamento.mjs` passou a usar `compararAlinhamentoDetalhado` e a contar os avisos à parte.

### Testes (vermelho → verde)

Vermelho real antes da implementação (o export novo não existia):

```
$ node --test tests/estrutural-alinhamento.test.mjs
SyntaxError: The requested module '../scripts/estrutural-alinhamento.mjs' does not provide an export named 'compararAlinhamentoDetalhado'
ℹ tests 1
ℹ pass 0
ℹ fail 1
 (exit 1)
```

E o comportamento de ontem gerava as falhas falsas que os testes novos proíbem (mesma entrada, código antigo):

```
ALINHAMENTO SIMETRIA-H body>div:nth-of-type(1) (contêiner body): fiel esquerda=20 direita=20; porte esquerda=10 direita=30   ← falso: dois nós com mesmo caminho em ordem trocada
CAIXA body>div:nth-of-type(1): fiel=[50,10,20,20] porte=[10,10,20,20]                                                          ← falso: últimas ocorrências trocadas
```

Verde (6 testes novos + os 6 anteriores + `casca-estrutural`):

```
$ node --test tests/estrutural-alinhamento.test.mjs tests/casca-estrutural.test.mjs
ℹ tests 31
ℹ pass 31
ℹ fail 0
```

Os testes novos cobrem: dois nós com mesmo caminho em ordem trocada não geram ALINHAMENTO falso; desalinhamento real de 1 px em nó **não ambíguo** (com caminho repetido presente na mesma árvore) continua reprovando; desalinhamento real de 1 px em caminho repetido continua reprovando após o pareamento por geometria; contêiner **e** filho com caminho repetido pareados por contenção (a falha real de 1 px é apontada na ocorrência certa); contagem diferente de ocorrências vira aviso `CAMINHO-AMBIGUO` sem contar como ALINHAMENTO (nem como CAIXA); CAIXA/ESTILO em caminho repetido compara todas as ocorrências e ignora a ordem do despejo (2 px reais na primeira ocorrência reprovam; ordem trocada sem diferença passa).

### Pares versionados — números novos

`compararAlinhamento` sobre os mesmos 154 pares: **3343 → 1951 falhas ALINHAMENTO** (−1392), **0 avisos `CAMINHO-AMBIGUO`** (as 5912 instâncias de caminho repetido dos pares versionados têm contagem igual nos dois lados e contenção única — todas desambiguadas pela chave canônica). 154 das 1951 falhas ficam em caminho repetido e agora são reais: 100 `SIMETRIA-V path em svg` (delta 2, arredondamento de SVG nos ícones ocultos do popover de modelos/rolagem) e 54 `span em span` KaTeX.

O que sumiu e o que apareceu (os demais 32 grupos ficaram com as mesmas contagens):

- `SIMETRIA-V | path em svg`: 1482 → 110. As 1472 falhas por colisão (nós trocados) desapareceram; 100 falhas reais delta 2 apareceram nos ícones ocultos (check/estrela) agora pareados certo, somando às 10 do check visível — todas em `capturas-opencode-popover-rolagem` (11 por par nos 10 pares da raiz).
- `SIMETRIA-H | span em span`: 20 → 0 (delta 1, 20 pares mesa/lado): a fórmula com `\lim` tem spans duplicados (base e limite); comparados contra a última ocorrência do porte, geravam falha falsa; pareados por geometria, a relação se mantém.

52 pares mudaram de contagem ALINHAMENTO (todos reduziram; nenhum ganhou):

| pares | ALINHAMENTO antes → depois |
|---|---|
| `capturas-opencode-paridade-estrutural` modelos, claro e escuro (2 pares) | 55 → 9 |
| `capturas-opencode-popover-rolagem` raiz (10 pares) | 56 → 20 |
| `capturas-opencode-popover-rolagem/r2` (10 pares) | 56 → 9 |
| `capturas-opencode-popover-rolagem/r3` (10 pares) | 54 → 9 |
| `capturas-pre-linha-derivada` fiel-mesa claro/escuro (2 pares) | 31 → 30 |
| `capturas-tutor-mesa-correcao` antes e depois, claro e escuro (4 pares) | 32 → 31 |
| `capturas-tutor-pre-mono` antes claro/escuro (2) / depois claro/escuro (2) / rodada2 claro/escuro (2) | 32 → 31 / 29 → 28 / 31 → 30 |
| `capturas-tutor-real-tela-inteira` antes: lado-claro, lado-escuro, mesa claro, mesa escuro / depois: idem (8 pares) | 46→45, 31→30, 32→31, 32→31 / 29→28, 31→30, 32→31, 32→31 |

### CAIXA/ESTILO — mesmo problema, mesma correção

Sim, afetava: o `Map` por caminho (última ocorrência vence) descartava todas as ocorrências repetidas menos a última — o check oculto, por exemplo, nunca era comparado — e, se a ordem do despejo diferisse entre os lados, compararia nós trocados (provado no teste vermelho→verde acima). A mesma correção foi aplicada: `compararEstruturas` agora compara todas as ocorrências casadas por `emparelharCaminhos`.

Nos 154 pares versionados a ordem das ocorrências é idêntica nos dois lados e as contagens são iguais (medido: sequências de rank iguais nas 5912 instâncias), então **nenhum par perde falha e nenhum muda de aprovação/reprovação**; 12 pares ganham falhas CAIXA reais de ocorrências que antes nem eram comparadas (+793 no total; os 12 já reprovavam por outras categorias):

| par (fiel × porte) | CAIXA novas | falhas totais antes → depois |
|---|---:|---|
| `capturas-opencode-paridade-estrutural/fiel-claro-modelos-estrutural.json` × `porte-claro-modelos.json` | +154 | 793 → 901 |
| `capturas-opencode-paridade-estrutural/fiel-escuro-modelos-estrutural.json` × `porte-escuro-modelos.json` | +154 | 793 → 901 |
| `capturas-opencode-popover-rolagem/fiel-claro-rolagem-topo.json` × `porte-claro-rolagem-topo.json` | +96 | 555 → 615 |
| `capturas-opencode-popover-rolagem/fiel-claro-rolagem-y1200.json` × `porte-claro-rolagem-y1200.json` | +90 | 531 → 585 |
| `capturas-opencode-popover-rolagem/fiel-claro-rolagem-y2400.json` × `porte-claro-rolagem-y2400.json` | +42 | 339 → 345 |
| `capturas-opencode-popover-rolagem/fiel-claro-rolagem-y3600.json` × `porte-claro-rolagem-y3600.json` | +12 | 204 → 180 |
| `capturas-opencode-popover-rolagem/fiel-escuro-rolagem-topo.json` × `porte-escuro-rolagem-topo.json` | +96 | 554 → 614 |
| `capturas-opencode-popover-rolagem/fiel-escuro-rolagem-y1200.json` × `porte-escuro-rolagem-y1200.json` | +90 | 530 → 584 |
| `capturas-opencode-popover-rolagem/fiel-escuro-rolagem-y2400.json` × `porte-escuro-rolagem-y2400.json` | +42 | 338 → 344 |
| `capturas-opencode-popover-rolagem/fiel-escuro-rolagem-y3600.json` × `porte-escuro-rolagem-y3600.json` | +12 | 203 → 179 |
| `capturas-tutor-real-tela-inteira/antes/fiel-lado-claro.json` × `porte-lado-claro.json` | +2 | 219 → 220 |
| `capturas-tutor-real-tela-inteira/depois/fiel-lado-claro.json` × `porte-lado-claro.json` | +3 | 318 → 320 |

Nenhum par versionado foi alterado; a tabela é só relato.

### Gates (rodados de novo após a correção)

```
$ npm test
ℹ tests 1162
ℹ pass 1159
ℹ fail 0
ℹ skipped 3
 (exit 0)

$ npm run check
check: sintaxe ok em 433 arquivos.
guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 62 entrada(s) na allowlist conferem; 148 declarações no módulo travado.
 (exit 0)

$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
 (exit 0)
```

## Regra implementada

Módulo puro novo `scripts/estrutural-alinhamento.mjs` (`@ts-check`, JSDoc, funções pequenas, sem I/O):

- `compararAlinhamento(fiel, porte)` recebe as duas árvores normalizadas (cada nó com `caminho` e `rect [x, y, w, h]`), casa por `caminho` e devolve `string[]` de falhas `ALINHAMENTO ...`; não muta as entradas.
- Validação na fronteira (`validarArvoreAlinhamento`): entrada precisa ser array de nós com `caminho` string não vazia e `rect` com 4 números finitos; erro nomeia o valor **recebido** e o formato **esperado**.
- Para cada contêiner presente nos dois lados (mesmo `caminho`, com `rect` nos dois):
  1. **Folgas de cada filho casado até o contêiner**: `esquerda = filho.x - pai.x`, `direita = pai.x + pai.w - (filho.x + filho.w)`, `topo = filho.y - pai.y`, `base = pai.y + pai.h - (filho.y + filho.h)`. Se na fiel `esquerda === direita` e no porte não (diferença de 1 px já reprova), falha `ALINHAMENTO SIMETRIA-H <caminho do filho> (contêiner <caminho do pai>): fiel esquerda=... direita=...; porte esquerda=... direita=...`. Idem `topo === base` → `ALINHAMENTO SIMETRIA-V ...`.
  2. **Bordas entre irmãos casados** do mesmo contêiner: para cada par e cada borda (`esquerda = x`, `direita = x + w`, `topo = y`, `base = y + h`), se na fiel as bordas coincidem (`borda(a) === borda(b)`) e no porte não coincidem (1 px já reprova), falha `ALINHAMENTO BORDA-ESQUERDA|DIREITA|TOPO|BASE <caminho a> x <caminho b> (contêiner <caminho>): fiel=va,vb; porte=pa,pb`.
- A regra é na direção fiel → porte: relação presente na 1.5.3 tem de permanecer no porte; relação ausente na fiel não gera falha nova (caso `assimétrico na fiel × simétrico no porte` coberto em teste). Tolerância de alinhamento é 0 px (exata); `CAIXA` continua com tolerância de 1 px como hoje — nada foi afrouxado.
- Falha nova fica separada por prefixo `ALINHAMENTO` no mesmo array `falhas` (categoria distinta de `CAIXA`), contando no veredito.
- Ligação: `compararEstruturas` em `scripts/estrutural.mjs` chama `compararAlinhamento(fiel, porte)` e devolve `{falhas, avisos, alinhamento}` (com as falhas `ALINHAMENTO` também em `falhas`). `scripts/estrutural-comparar.mjs` aceita `--json`: imprime JSON com `alinhamento: [...]`, `falhas: [...]`, `avisos: [...]` e contagens (`totalFalhas`, `totalAlinhamento`, `totalAvisos`), mantém o relatório textual com as linhas `ALINHAMENTO` e a linha `alinhamento: N`, e sai 1 quando há falhas. `scripts/comparar-capturas.mjs` é comparador de PNG (não recebe árvore estrutural) e ficou inalterado; o JSON com `alinhamento` vive no comparador estrutural.

## Testes (vermelho → verde)

Vermelho real (teste escrito antes do módulo):

```
$ node --test tests/estrutural-alinhamento.test.mjs
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '.../summa-nativo/tauri/scripts/estrutural-alinhamento.mjs' imported from .../tests/estrutural-alinhamento.test.mjs
ℹ tests 1
ℹ pass 0
ℹ fail 1
 (exit 1)
```

Verde focado após implementação:

```
$ node --test tests/estrutural-alinhamento.test.mjs tests/casca-estrutural.test.mjs tests/estado-par-captura.test.mjs tests/fixtures-ci-estado.test.mjs tests/semente-estado-travado.test.mjs tests/comparar-capturas.test.mjs
ℹ tests 61
ℹ pass 61
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

`tests/estrutural-alinhamento.test.mjs` (novo) cobre: simétrico na fiel × assimétrico por 1 px no porte (horizontal e vertical) → `ALINHAMENTO`; ambos assimétricos iguais → passa; irmãos alinhados na fiel × desalinhados no porte → `ALINHAMENTO`; entrada inválida com recebido e esperado; resíduo de 2 px em `CAIXA` sem efeito de alinhamento → continua só `CAIXA`; `estrutural-comparar.mjs --json` com `alinhamento`, relatório e exit 1 no par com alinhamento quebrado, exit 0 no par simétrico. `tests/casca-estrutural.test.mjs` atualizado para o novo campo `alinhamento: []` no retorno de `compararEstruturas` (demais asserções intactas).

## Pares versionados × ALINHAMENTO

Método: para cada par `fiel × porte` de despejos estruturais versionados em `capturas-*`, rodar `compararAlinhamento(normalizarColecao(fiel, []), normalizarColecao(porte, []))` sobre a árvore inteira (sem escopo/renormalização/re-enraizamento; `*-renorm.json` e `*-antes.json` entram como pares próprios quando presentes; em `capturas-tutor-bolhas` e `capturas-webkit-controls` entram também os pares cruzados `antes/fiel × depois/porte` usados pelos relatórios). `capturas-config-scroll-dx/cruzados` (estados cruzados intencionais) ficaram fora. `fixtures-capturas/` só tem PNGs e `estado-fixture-ci.json`, sem despejo estrutural → 0 pares. Total: **154 pares, 3343 falhas ALINHAMENTO** (só relato; nenhum par foi alterado).

### capturas-aba-livros

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `fiel-claro.json` × `porte-claro-antes.json` | 5 |
| `fiel-claro.json` × `porte-claro.json` | 5 |
| `fiel-escuro.json` × `porte-escuro-antes.json` | 5 |
| `fiel-escuro.json` × `porte-escuro.json` | 5 |

### capturas-altura-linha

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `configuracoes-claro-fiel.json` × `configuracoes-claro-porte.json` | 6 |
| `configuracoes-escuro-fiel.json` × `configuracoes-escuro-porte.json` | 6 |
| `curso-claro-fiel.json` × `curso-claro-porte.json` | 12 |
| `curso-escuro-fiel.json` × `curso-escuro-porte.json` | 12 |
| `estatisticas-claro-fiel.json` × `estatisticas-claro-porte-renorm.json` | 13 |
| `estatisticas-claro-fiel.json` × `estatisticas-claro-porte.json` | 12 |
| `estatisticas-escuro-fiel.json` × `estatisticas-escuro-porte-renorm.json` | 13 |
| `estatisticas-escuro-fiel.json` × `estatisticas-escuro-porte.json` | 12 |
| `leitor-claro-fiel.json` × `leitor-claro-porte.json` | 5 |
| `leitor-escuro-fiel.json` × `leitor-escuro-porte.json` | 5 |
| `mesa-claro-fiel.json` × `mesa-claro-porte.json` | 12 |
| `mesa-escuro-fiel.json` × `mesa-escuro-porte.json` | 12 |

### capturas-caderno-anotacoes

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `fiel-claro-caderno.json` × `porte-claro-caderno-antes.json` | 12 |
| `fiel-claro-caderno.json` × `porte-claro-caderno.json` | 12 |
| `fiel-claro-composer.json` × `porte-claro-composer-antes.json` | 9 |
| `fiel-claro-composer.json` × `porte-claro-composer.json` | 9 |
| `fiel-claro-reaberto.json` × `porte-claro-reaberto-antes.json` | 9 |
| `fiel-claro-reaberto.json` × `porte-claro-reaberto.json` | 9 |
| `fiel-escuro-caderno.json` × `porte-escuro-caderno-antes.json` | 12 |
| `fiel-escuro-caderno.json` × `porte-escuro-caderno.json` | 12 |
| `fiel-escuro-composer.json` × `porte-escuro-composer-antes.json` | 9 |
| `fiel-escuro-composer.json` × `porte-escuro-composer.json` | 9 |
| `fiel-escuro-reaberto.json` × `porte-escuro-reaberto-antes.json` | 9 |
| `fiel-escuro-reaberto.json` × `porte-escuro-reaberto.json` | 9 |

### capturas-comparador-caixa

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `fiel-backup-claro-estrutura.json` × `porte-backup-claro-estrutura.json` | 6 |
| `fiel-backup-escuro-estrutura.json` × `porte-backup-escuro-estrutura.json` | 6 |

### capturas-config-g4-layout

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `fiel-config-abas-claro.json` × `porte-config-abas-claro.json` | 7 |
| `fiel-config-abas-escuro.json` × `porte-config-abas-escuro.json` | 7 |
| `fiel-config-aparencia-claro.json` × `porte-config-aparencia-claro.json` | 6 |
| `fiel-config-aparencia-escuro.json` × `porte-config-aparencia-escuro.json` | 6 |
| `fiel-config-leitores-claro.json` × `porte-config-leitores-claro.json` | 6 |
| `fiel-config-leitores-escuro.json` × `porte-config-leitores-escuro.json` | 6 |
| `fiel-config-pastas-claro.json` × `porte-config-pastas-claro.json` | 6 |
| `fiel-config-pastas-escuro.json` × `porte-config-pastas-escuro.json` | 6 |
| `fiel-config-recursos-claro.json` × `porte-config-recursos-claro.json` | 9 |
| `fiel-config-recursos-escuro.json` × `porte-config-recursos-escuro.json` | 9 |

### capturas-config-scroll-dx

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `fiel-config-abas-claro.json` × `porte-config-abas-claro.json` | 7 |
| `fiel-config-abas-escuro.json` × `porte-config-abas-escuro.json` | 7 |
| `fiel-config-aparencia-claro.json` × `porte-config-aparencia-claro.json` | 6 |
| `fiel-config-aparencia-escuro.json` × `porte-config-aparencia-escuro.json` | 6 |
| `fiel-config-leitores-claro.json` × `porte-config-leitores-claro.json` | 6 |
| `fiel-config-leitores-escuro.json` × `porte-config-leitores-escuro.json` | 6 |
| `fiel-config-pastas-claro.json` × `porte-config-pastas-claro.json` | 6 |
| `fiel-config-pastas-escuro.json` × `porte-config-pastas-escuro.json` | 6 |
| `fiel-config-recursos-claro.json` × `porte-config-recursos-claro.json` | 9 |
| `fiel-config-recursos-escuro.json` × `porte-config-recursos-escuro.json` | 9 |

### capturas-opencode-paridade-estrutural

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `fiel-claro-chip.json` × `porte-claro-chip.json` | 8 |
| `fiel-claro-modelos-estrutural.json` × `porte-claro-modelos.json` | 55 |
| `fiel-claro-provedores.json` × `porte-claro-provedores.json` | 8 |
| `fiel-escuro-chip.json` × `porte-escuro-chip.json` | 8 |
| `fiel-escuro-modelos-estrutural.json` × `porte-escuro-modelos.json` | 55 |
| `fiel-escuro-provedores.json` × `porte-escuro-provedores.json` | 8 |

### capturas-opencode-popover-rolagem

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `fiel-claro-rolagem-fim.json` × `porte-claro-rolagem-fim.json` | 56 |
| `fiel-claro-rolagem-topo.json` × `porte-claro-rolagem-topo.json` | 56 |
| `fiel-claro-rolagem-y1200.json` × `porte-claro-rolagem-y1200.json` | 56 |
| `fiel-claro-rolagem-y2400.json` × `porte-claro-rolagem-y2400.json` | 56 |
| `fiel-claro-rolagem-y3600.json` × `porte-claro-rolagem-y3600.json` | 56 |
| `fiel-escuro-rolagem-fim.json` × `porte-escuro-rolagem-fim.json` | 56 |
| `fiel-escuro-rolagem-topo.json` × `porte-escuro-rolagem-topo.json` | 56 |
| `fiel-escuro-rolagem-y1200.json` × `porte-escuro-rolagem-y1200.json` | 56 |
| `fiel-escuro-rolagem-y2400.json` × `porte-escuro-rolagem-y2400.json` | 56 |
| `fiel-escuro-rolagem-y3600.json` × `porte-escuro-rolagem-y3600.json` | 56 |
| `r2/fiel-claro-rolagem-fim.json` × `r2/porte-claro-rolagem-fim.json` | 56 |
| `r2/fiel-claro-rolagem-topo.json` × `r2/porte-claro-rolagem-topo.json` | 56 |
| `r2/fiel-claro-rolagem-y1200.json` × `r2/porte-claro-rolagem-y1200.json` | 56 |
| `r2/fiel-claro-rolagem-y2400.json` × `r2/porte-claro-rolagem-y2400.json` | 56 |
| `r2/fiel-claro-rolagem-y3600.json` × `r2/porte-claro-rolagem-y3600.json` | 56 |
| `r2/fiel-escuro-rolagem-fim.json` × `r2/porte-escuro-rolagem-fim.json` | 56 |
| `r2/fiel-escuro-rolagem-topo.json` × `r2/porte-escuro-rolagem-topo.json` | 56 |
| `r2/fiel-escuro-rolagem-y1200.json` × `r2/porte-escuro-rolagem-y1200.json` | 56 |
| `r2/fiel-escuro-rolagem-y2400.json` × `r2/porte-escuro-rolagem-y2400.json` | 56 |
| `r2/fiel-escuro-rolagem-y3600.json` × `r2/porte-escuro-rolagem-y3600.json` | 56 |
| `r3/fiel-claro-rolagem-fim.json` × `r3/porte-claro-rolagem-fim.json` | 54 |
| `r3/fiel-claro-rolagem-topo.json` × `r3/porte-claro-rolagem-topo.json` | 54 |
| `r3/fiel-claro-rolagem-y1200.json` × `r3/porte-claro-rolagem-y1200.json` | 54 |
| `r3/fiel-claro-rolagem-y2400.json` × `r3/porte-claro-rolagem-y2400.json` | 54 |
| `r3/fiel-claro-rolagem-y3600.json` × `r3/porte-claro-rolagem-y3600.json` | 54 |
| `r3/fiel-escuro-rolagem-fim.json` × `r3/porte-escuro-rolagem-fim.json` | 54 |
| `r3/fiel-escuro-rolagem-topo.json` × `r3/porte-escuro-rolagem-topo.json` | 54 |
| `r3/fiel-escuro-rolagem-y1200.json` × `r3/porte-escuro-rolagem-y1200.json` | 54 |
| `r3/fiel-escuro-rolagem-y2400.json` × `r3/porte-escuro-rolagem-y2400.json` | 54 |
| `r3/fiel-escuro-rolagem-y3600.json` × `r3/porte-escuro-rolagem-y3600.json` | 54 |

### capturas-paleta-caixa

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `fiel-paleta-claro-estrutura.json` × `porte-paleta-claro-estrutura.json` | 49 |
| `fiel-paleta-escuro-estrutura.json` × `porte-paleta-escuro-estrutura.json` | 49 |

### capturas-phone-par-estrutural

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `fiel-claro-pagina.json` × `porte-claro-pagina.json` | 0 |
| `fiel-claro-popover.json` × `porte-claro-popover.json` | 6 |
| `fiel-escuro-pagina.json` × `porte-escuro-pagina.json` | 0 |
| `fiel-escuro-popover.json` × `porte-escuro-popover.json` | 6 |

### capturas-plano-checkbox

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `antes-fiel-claro.json` × `antes-porte-claro.json` | 12 |
| `antes-fiel-escuro.json` × `antes-porte-escuro.json` | 12 |
| `depois-fiel-claro.json` × `depois-porte-claro.json` | 12 |
| `depois-fiel-escuro.json` × `depois-porte-escuro.json` | 12 |

### capturas-plano-inteiro

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `fiel-antes-claro.json` × `porte-antes-claro.json` | 12 |
| `fiel-antes-escuro.json` × `porte-antes-escuro.json` | 12 |
| `fiel-depois-claro.json` × `porte-depois-claro.json` | 12 |
| `fiel-depois-escuro.json` × `porte-depois-escuro.json` | 12 |

### capturas-pre-linha-derivada

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `fiel-mesa-claro.json` × `porte-mesa-claro.json` | 31 |
| `fiel-mesa-escuro.json` × `porte-mesa-escuro.json` | 31 |

### capturas-prova-estatisticas-relogio

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `estatisticas-claro-fiel.json` × `estatisticas-claro-porte-renorm.json` | 13 |
| `estatisticas-claro-fiel.json` × `estatisticas-claro-porte.json` | 13 |
| `estatisticas-escuro-fiel.json` × `estatisticas-escuro-porte-renorm.json` | 13 |
| `estatisticas-escuro-fiel.json` × `estatisticas-escuro-porte.json` | 13 |

### capturas-recaptura-config-final

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `fiel-config-abas-claro.json` × `porte-config-abas-claro.json` | 7 |
| `fiel-config-abas-escuro.json` × `porte-config-abas-escuro.json` | 7 |
| `fiel-config-aparencia-claro.json` × `porte-config-aparencia-claro.json` | 6 |
| `fiel-config-aparencia-escuro.json` × `porte-config-aparencia-escuro.json` | 6 |
| `fiel-config-leitores-claro.json` × `porte-config-leitores-claro.json` | 6 |
| `fiel-config-leitores-escuro.json` × `porte-config-leitores-escuro.json` | 6 |
| `fiel-config-pastas-claro.json` × `porte-config-pastas-claro.json` | 6 |
| `fiel-config-pastas-escuro.json` × `porte-config-pastas-escuro.json` | 6 |
| `fiel-config-recursos-claro.json` × `porte-config-recursos-claro.json` | 9 |
| `fiel-config-recursos-escuro.json` × `porte-config-recursos-escuro.json` | 9 |

### capturas-recaptura-isolada

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `fiel-backup-claro-estrutura.json` × `porte-backup-claro-estrutura.json` | 6 |
| `fiel-backup-escuro-estrutura.json` × `porte-backup-escuro-estrutura.json` | 6 |
| `fiel-config-pastas-claro-estrutura.json` × `porte-config-pastas-claro-estrutura.json` | 12 |
| `fiel-config-pastas-escuro-estrutura.json` × `porte-config-pastas-escuro-estrutura.json` | 10 |
| `fiel-paleta-claro-estrutura.json` × `porte-paleta-claro-estrutura.json` | 18 |
| `fiel-paleta-escuro-estrutura.json` × `porte-paleta-escuro-estrutura.json` | 16 |

### capturas-tutor-bolhas

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `antes/fiel-claro.json` × `antes/porte-claro.json` | 6 |
| `antes/fiel-claro.json` × `depois/porte-claro.json` | 6 |
| `antes/fiel-escuro.json` × `antes/porte-escuro.json` | 6 |
| `antes/fiel-escuro.json` × `depois/porte-escuro.json` | 6 |

### capturas-tutor-mesa-correcao

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `antes/fiel-mesa-claro.json` × `antes/porte-mesa-claro.json` | 32 |
| `antes/fiel-mesa-escuro.json` × `antes/porte-mesa-escuro.json` | 32 |
| `depois/fiel-mesa-claro.json` × `depois/porte-mesa-claro.json` | 32 |
| `depois/fiel-mesa-escuro.json` × `depois/porte-mesa-escuro.json` | 32 |

### capturas-tutor-pre-mono

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `antes/fiel-mesa-claro.json` × `antes/porte-mesa-claro.json` | 32 |
| `antes/fiel-mesa-escuro.json` × `antes/porte-mesa-escuro.json` | 32 |
| `depois/fiel-mesa-claro.json` × `depois/porte-mesa-claro.json` | 29 |
| `depois/fiel-mesa-escuro.json` × `depois/porte-mesa-escuro.json` | 29 |
| `rodada2/fiel-mesa-claro.json` × `rodada2/porte-mesa-claro.json` | 31 |
| `rodada2/fiel-mesa-escuro.json` × `rodada2/porte-mesa-escuro.json` | 31 |

### capturas-tutor-real-tela-inteira

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `antes/fiel-desligado-claro.json` × `antes/porte-desligado-claro.json` | 8 |
| `antes/fiel-desligado-escuro.json` × `antes/porte-desligado-escuro.json` | 8 |
| `antes/fiel-lado-claro.json` × `antes/porte-lado-claro.json` | 46 |
| `antes/fiel-lado-escuro.json` × `antes/porte-lado-escuro.json` | 31 |
| `antes/fiel-mesa-claro.json` × `antes/porte-mesa-claro.json` | 32 |
| `antes/fiel-mesa-escuro.json` × `antes/porte-mesa-escuro.json` | 32 |
| `depois/fiel-desligado-claro.json` × `depois/porte-desligado-claro.json` | 8 |
| `depois/fiel-desligado-escuro.json` × `depois/porte-desligado-escuro.json` | 8 |
| `depois/fiel-lado-claro.json` × `depois/porte-lado-claro.json` | 29 |
| `depois/fiel-lado-escuro.json` × `depois/porte-lado-escuro.json` | 31 |
| `depois/fiel-mesa-claro.json` × `depois/porte-mesa-claro.json` | 32 |
| `depois/fiel-mesa-escuro.json` × `depois/porte-mesa-escuro.json` | 32 |

### capturas-webkit-controls

| par (fiel × porte) | ALINHAMENTO |
|---|---:|
| `antes-fiel-backup-claro-estrutura.json` × `antes-porte-backup-claro-estrutura.json` | 6 |
| `antes-fiel-backup-claro-estrutura.json` × `depois-porte-backup-claro-estrutura.json` | 6 |
| `antes-fiel-backup-escuro-estrutura.json` × `antes-porte-backup-escuro-estrutura.json` | 6 |
| `antes-fiel-backup-escuro-estrutura.json` × `depois-porte-backup-escuro-estrutura.json` | 6 |
| `depois-fiel-config-pastas-claro-estrutura.json` × `depois-porte-config-pastas-claro-estrutura.json` | 10 |
| `depois-fiel-config-pastas-escuro-estrutura.json` × `depois-porte-config-pastas-escuro-estrutura.json` | 10 |

## Gates

```
$ npm test
ℹ tests 1156
ℹ suites 9
ℹ pass 1153
ℹ fail 0
ℹ cancelled 0
ℹ skipped 3
ℹ todo 0
ℹ duration_ms 56097.523375
 (exit 0)

$ npm run check
check: sintaxe ok em 431 arquivos.
guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 62 entrada(s) na allowlist conferem; 148 declarações no módulo travado.
 (exit 0)

$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).
 (exit 0)
```

## Lacunas / o que não foi verificado

- As tabelas da seção "Pares versionados × ALINHAMENTO" acima foram geradas **antes** da correção da colisão de caminho (commit anterior); os números vigentes são os da seção "Caminhos 17/12" (1951 falhas nos mesmos 154 pares; 52 pares mudaram de contagem, nenhum ganhou).
- Não abri o app (proibido pelo pedido), não rodei build/cargo/tear, não recapturei pares nem mexi em `capturas-*`/`fixtures-capturas/`; a validação de alinhamento foi por testes Node sintéticos e pelos despejos versionados.
- `scripts/comparar-capturas.mjs` (PNG) não tem árvore estrutural e não foi alterado; `--json` com `alinhamento: [...]` foi implementado no `scripts/estrutural-comparar.mjs` (que tem veredito por falhas) e `compararEstruturas` expõe `alinhamento` para os demais consumidores.
- A tabela usa a árvore inteira normalizada sem aplicar `ESTRUTURA_ESCOPO`, recorte/re-enraizamento (ex.: `capturas-recaptura-isolada`, `webkit-controls`) nem trocas de variante além das listadas; onde o relatório original era escopado, o número de `ALINHAMENTO` pode incluir nós fora do escopo original. `capturas-altura-linha` e `capturas-prova-estatisticas-relogio` aparecem com `porte.json` e `porte-renorm.json` como pares separados.
- Nenhuma correção foi feita nos pares antigos que passaram a reprovar no critério novo (relato apenas, conforme pedido).
