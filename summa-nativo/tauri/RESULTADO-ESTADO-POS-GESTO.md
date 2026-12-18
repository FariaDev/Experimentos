# RESULTADO — par de estado depois de um gesto (estado-pos-gesto)

17/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/guarda-sementes-ci`, branch
`t3/estado-pos-gesto` (base `t3/projecao-legado` `08b63758`). Sem subagentes,
sem stash, sem push, sem trailer, sem build, sem abrir app/fiel, sem rodar
captura, sem rede, sem dados reais; `ESTADO.md`, `PARIDADE.md`, `casca-real/src`
e `testes-janela/` intocados; `node_modules` não foi copiado/instalado.
`npm run verify:fidelidade` confirma os 673 arquivos do renderer iguais à
v1.5.3; o shim (`casca-real/shim-boot.mjs`) não mudou, então o gerador 2× não
se aplica. Arquivos de produto alterados ficaram abaixo de 500 linhas
(`pos-gesto.mjs` 185, `estado-par-captura.mjs` 252, chamadores ≤ 433).

## 1. Regra implementada (Duet 17/12 07:22 BRT)

Pares capturados depois de um gesto agora têm metadado próprio
(`tipo: 'pos-gesto'`) produzido por `metadadoDoParPosGesto`
(`scripts/estado-travado/pos-gesto.mjs`, reexportado por
`scripts/semente-estado-travado.mjs` e listado em
`scripts/estado-travado/MODULO.txt`):

1. **Antes × semente:** cada lado confere o disco ANTES do gesto contra o hash
   da semente declarada (`conferirAntesDoGesto` → `conferirEstadoTravado`) e
   registra `sementeDeclarada.{fiel,porte}`, `antes.{fiel,porte}` e
   `conferenciaAntes.{fiel,porte}`. O metadado só é válido se
   `antes.fiel === sementeDeclarada.fiel` e `antes.porte === sementeDeclarada.porte`
   com as duas conferências `ok`.
2. **Roteiro:** cada lado declara o identificador do gesto; o módulo registra
   `roteiro.{fiel,porte} = {id, hash}` (hash sha256 do identificador ou hash
   explícito de 64 hex) e exige id e hash iguais.
3. **Depois:** `gravarEstadoPosGestoLado` lê o hash pós-gesto do disco
   (`hashEstadoAtual`) no momento da foto e registra `depois.{fiel,porte}`; o
   par só é válido se `depois.porte === depois.fiel`.
4. **Registro dos dois hashes:** o metadado guarda `antes` e `depois` de cada
   lado, além da semente declarada de cada lado e do roteiro.
5. **B7#2 `importar`:** além da regra acima, `lerConjuntoLivros` lê
   `livros/` (nomes relativos ordenados, tamanho e sha256 dos bytes crus) e o
   par exige `livros.fiel` e `livros.porte` iguais (nomes e bytes). O metadado
   marca `exigirLivros: true`.

Qualquer descompasso vira `divergencias` e `valido: false`, com linha no estilo
de `camposDeBoot` nomeando o item, o valor dos dois lados e o esperado:

- `antes: fiel=<antes> (semente=<seed>) porte=<antes> (semente=<seed>); esperado antes.fiel === sementeDeclarada.fiel e antes.porte === sementeDeclarada.porte com conferência ok nos dois lados`
- `roteiro: fiel=<{id,hash}> porte=<{id,hash}>; esperado mesmo identificador e hash do roteiro`
- `depois: fiel=<hash> porte=<hash>; esperado depois.porte === depois.fiel`
- `livros: fiel=<conjunto> porte=<conjunto>; esperado mesmo conjunto de arquivos em livros/ (nomes e bytes)`

`gravarEstadoPosGestoLado` grava o metadado do lado e o combinado; na segunda
ponta, se o par sair inválido, falha com `ERRO_ESTADO_TRAVADO`
nomeando as divergências. `validarMetadadoPar` revalida o metadado pós-gesto
lido do disco (não confia em `valido`), e `estrutural-comparar.mjs` e
`comparar-capturas.mjs` o recusam sem gerar relatório/heatmap. O relatório
estrutural imprime `tipo: pos-gesto`, `roteiro`, `hashSemente*`, `hashAntes*` e
`hashDepois*`, mantendo `hashEstado`/`hashFiel`/`hashPorte` com o hash
pós-gesto para o `[x]` citar.

Observação B7#2: o fiel semeia `livros/` com a saída da importação do porte
(`casca-claro/livros`) e o porte semeia a partir da própria fixture; por isso
`sementeDeclarada`/`antes` podem diferir legitimamente entre os lados (cada um
confere com a sua semente). O que a regra exige igual é o **depois** e o
conjunto de `livros/` pós-gesto.

## 2. Chamadores migrados (arquivo:linha)

Antes (uso de `hashEstadoAtual` como hash declarado do par):

- `scripts/provar-tauri-caderno-anotacoes.mjs:18` (import) e `:247`
  (`hashDeclarado: hashEstadoAtual(...)`)
- `scripts/capturar-153-caderno-anotacoes.mjs:17` e `:89`
- `scripts/capturar-153-b11f10.mjs:22` e `:417` (cenário `rodada`)
- `scripts/provar-tauri-b11f10.mjs:18` e `:165` (cenário `rodada`)
- `tests/projecao-legado.test.mjs:18,43` usam `hashEstadoAtual` só como helper
  `hashDe` dos testes de projeção, não como hash declarado de par; mantidos.

B7#2 não usava `hashEstadoAtual`, mas declarava o hash da semente na foto depois
do gesto (`scripts/capturar-153-b11f3.mjs:286` e
`scripts/provar-tauri-b11f3.mjs:173`); migrado pela regra 5.

Depois (registro antes/depois/roteiro):

| Roteiro | Fiel (arquivo:linha) | Porte (arquivo:linha) | Roteiro registrado | livros/ |
|---|---|---|---|---|
| caderno-anotacoes (composer/reaberto/caderno) | `scripts/capturar-153-caderno-anotacoes.mjs:83` (`conferirAntesDoGesto`) e `:91` (`gravarEstadoPosGestoLado`) | `scripts/provar-tauri-caderno-anotacoes.mjs:83` e `:249` | `caderno-anotacoes/<estado>` | não |
| b11f10 rodada | `scripts/capturar-153-b11f10.mjs:98` e `:421` | `scripts/provar-tauri-b11f10.mjs:83` e `:169` | `b11f10/rodada` | não |
| B7#2 importar | `scripts/capturar-153-b11f3.mjs:70` e `:291` | `scripts/provar-tauri-b11f3.mjs:100` e `:177` | `B7#2/importar` | sim (`conferirLivros: true`) |

Detalhes:

- `capturar-153-b11f10.mjs` e `provar-tauri-b11f10.mjs` mantêm o cenário
  `passividade2` no `gravarEstadoLado` com o hash da semente (não usava
  `hashEstadoAtual` e o estado projetado não muda no gesto).
- `capturar-153-b11f3.mjs` e `provar-tauri-b11f3.mjs` mantêm o cenário
  `caderno` (B7a) no `gravarEstadoLado` com o hash da semente; só `estante` /
  `importar` (B7#2) usam o par pós-gesto com `livros/`.
- O `antes` de caderno-anotacoes é conferido no seed fresco (antes de qualquer
  boot/gesto) e reaproveitado nos três estados do mesmo run; o comando de par
  é `todos` (os filtros isolados `reaberto`/`caderno` sem seed fresco não têm
  semente declarada nesta execução).

## 3. Testes novos (`tests/estado-pos-gesto.test.mjs`, 7 testes)

Casos: par pós-gesto válido (antes confere com a semente, mesmo roteiro, depois
igual, `livros/` iguais e comparador gera relatório); gravador recusa antes
divergente e roteiro divergente com `ERRO_ESTADO_TRAVADO`; `antes ≠ semente`;
`roteiro` diferente (id diferente e mesmo id com hash diferente); pós-gesto
porte ≠ fiel; `livros/` com nome diferente; `livros/` com byte diferente. Os
cinco descompassos chamam o comparador estrutural por processo filho e exigem
saída 1, `ERRO_ESTADO_TRAVADO` nomeando item/valores/esperado e ausência de
relatório.

## 4. Vermelho / verde reais

- **Vermelho (antes da implementação):**
  `node --test tests/estado-pos-gesto.test.mjs` →
  `SyntaxError: The requested module '../scripts/estado-par-captura.mjs' does not provide an export named 'conferirAntesDoGesto'`;
  `tests 1 / pass 0 / fail 1 / duration_ms 119.572`.
- **Verde dirigido:**
  `node --test tests/estado-pos-gesto.test.mjs` →
  `tests 7 / suites 0 / pass 7 / fail 0 / cancelled 0 / skipped 0 / duration_ms 840.750208`, `EXIT_TEST=0`.
- **Verde dos módulos vizinhos:**
  `node --test tests/estado-pos-gesto.test.mjs tests/estado-par-captura.test.mjs tests/semente-estado-travado.test.mjs tests/recaptura-roteiros.test.mjs tests/comparar-capturas.test.mjs`
  → `tests 37 / suites 1 / pass 37 / fail 0 / skipped 0`.

## 5. Gates (após a última edição)

- **`npm test` inteiro em bash:** `tests 1140 / suites 9 / pass 1137 / fail 0
  / cancelled 0 / skipped 3 / todo 0`, `duration_ms 69747.0335`, `EXIT_TEST=0`.
- **`npm run check`:** `check: sintaxe ok em 425 arquivos.`
  `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs
  nem de scripts/estado-travado/MODULO.txt; 62 entrada(s) na allowlist conferem;
  229 declarações no módulo travado.` (`EXIT_CHECK=0`; `MODULO.txt` ganhou a
  linha explícita `scripts/estado-travado/pos-gesto.mjs`).
- **`npm run verify:fidelidade`:** `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).` (`EXIT_FID=0`).
- **Gerador 2×:** não rodado; `casca-real/shim-boot.mjs`/`casca.html` não
  mudaram.

## 6. Lacunas / capturas a refazer

- **Sem build/app/captura** (por pedido): os roteiros reais não foram
  exercitados contra Electron/Tauri; a prova é de módulo, gravador sintético e
  comparadores em Node.
- **Precisam ser refeitas** (metadados antigos usavam `hashEstadoAtual` ou hash
  de semente como declarado e não têm `tipo/roteiro/sementeDeclarada/antes/
  conferenciaAntes`; o validador novo os recusa):
  - `caderno-anotacoes`: os três estados (`composer`, `reaberto`, `caderno`) nos
    dois temas, fiel e porte (`capturas-caderno-anotacoes/estado-<tema>-<estado>.json`);
  - `b11f10` cenário `rodada` nos dois temas, fiel e porte
    (`capturas-prova-b11f10/estado-rodada-<tema>.json`);
  - B7#2 `importar`/`estante` nos dois temas
    (`$B11F3_BASE/estado-b7a-importar-<tema>.json`), rodando antes o porte
    `importar claro` para gerar `casca-claro/livros` e conferindo o conjunto de
    `livros/` dos dois lados.
- **`passividade2` (b11f10) e B7a `caderno` (b11f3)** não foram migrados (não
  usavam `hashEstadoAtual`; o hash da semente continua valendo como declarado).
- **Filtros isolados de caderno-anotacoes:** `reaberto`/`caderno` só têm
  `estadoMontado`/`conferenciaAntes` quando o seed fresco roda no mesmo processo
  (`todos`); executá-los isolados após outro run não tem semente declarada
  nesta execução.
- **`livros/` só é comparado nos pares que passam `conferirLivros: true`** (B7#2);
  a presença de `livros/` nos demais pares continua entrando no hash da
  projeção, mas não gera divergência explícita de conjunto.

Commit local (sem push): hash na entrega; árvore limpa.
