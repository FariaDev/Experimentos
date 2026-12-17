# Fatia `alinhamento-estrutural` — resultado (17/12/2026)

## Progresso datado

- 17/12/2026 12:35 BRT — `git fetch -q origin summa-nativo/fase-1 && git checkout -q -B t3/alinhamento-estrutural origin/summa-nativo/fase-1` na worktree `/Volumes/Hd 1tb/summa-slices/descritor-conversa-fiel`; leitura de `REGRAS.md`, `regras-comuns.md`, `scripts/estrutural.mjs`, `scripts/estrutural-comparar.mjs`, `scripts/comparar-capturas.mjs` e testes adjacentes. Nenhum app aberto; nenhum dado real.
- 17/12/2026 — testes escritos e rodados antes do módulo: vermelho real (`ERR_MODULE_NOT_FOUND` em `scripts/estrutural-alinhamento.mjs`).
- 17/12/2026 — módulo puro criado e ligado a `estrutural.mjs`/`estrutural-comparar.mjs`; verde focado (61/61) e `npm test` completo (1153 pass, 0 fail, 3 skipped).
- 17/12/2026 12:54 BRT — comparador novo rodado sobre os pares estruturais versionados em `capturas-*`: 154 pares, 3343 falhas `ALINHAMENTO` (só relato; nenhum par alterado).
- 17/12/2026 — gates `npm test`, `npm run check` e `npm run verify:fidelidade` verdes; commit local sem push.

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

- Não abri o app (proibido pelo pedido), não rodei build/cargo/tear, não recapturei pares nem mexi em `capturas-*`/`fixtures-capturas/`; a validação de alinhamento foi por testes Node sintéticos e pelos despejos versionados.
- `scripts/comparar-capturas.mjs` (PNG) não tem árvore estrutural e não foi alterado; `--json` com `alinhamento: [...]` foi implementado no `scripts/estrutural-comparar.mjs` (que tem veredito por falhas) e `compararEstruturas` expõe `alinhamento` para os demais consumidores.
- A tabela usa a árvore inteira normalizada sem aplicar `ESTRUTURA_ESCOPO`, recorte/re-enraizamento (ex.: `capturas-recaptura-isolada`, `webkit-controls`) nem trocas de variante além das listadas; onde o relatório original era escopado, o número de `ALINHAMENTO` pode incluir nós fora do escopo original. `capturas-altura-linha` e `capturas-prova-estatisticas-relogio` aparecem com `porte.json` e `porte-renorm.json` como pares separados.
- Nenhuma correção foi feita nos pares antigos que passaram a reprovar no critério novo (relato apenas, conforme pedido).
