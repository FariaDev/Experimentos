# RESULTADO — `livrosCorrigirBlocos` (livros-corrigir-blocos)

## Progresso (datado)

- 2026-12-15 — Leitura da fiel 1.5.3 e do porte; divergência confirmada só no
  erro `livro não aberto`. Teste vermelho escrito e observado.
- 2026-12-15 — Correção no porte (gate de livro aberto), setups `abrir`
  ajustados nos testes existentes, suítes verdes. Commit `79b5d4a`.

## O que a fiel faz (fontes/linhas, ref153)

- `src/livros/leitura-host.cjs:147` — `corrigir(id, ops)`: busca em `abertos`
  (Map em memória); sem entrada lança `livros: livro não aberto` (linha 149),
  **antes** de validar as operações. `abertos` só é populado por `abrir`
  (linha 133) e atualizado pelo próprio `corrigir` (linha 164).
- Validação: página de `ops[0]` inteira entre 1 e `total`, senão
  `livros: correção inválida`; cada operação passa por `operacaoValida`
  (todas na mesma página, alvos `tipo`+`caixa[4]`, `juntar` ≥2 alvos,
  `tirar` ≥1, `separar` 1 alvo + `linha` finita); `ajustarBlocos` em
  sequência, sem efeito (mesma referência) → `livros: bloco não encontrado`.
- Persiste anexando `operacoes` à base via `guardarIndice` (linha 76), que
  grava `indice.json` (base serializada) com `leituraBase` remapeado
  (`remapearPonto`) e `revisao` nova; devolve
  `{indice: novo.indice, leitura: normalizar(novo.base.leituraBase, novo.total, novo.passos)}`
  (linha 165). `normalizar` devolve `{pagina, leuAte: {$:'Ponto', pagina, passo},
  inverter, largura, zoom, texto, ativa}`.
- Fiiação: `livros-host.cjs:163` (`livros-corrigir-blocos` →
  `leitor.corrigir`), `preload.cjs:461` (`livrosCorrigirBlocos`).
- Renderer fiel (`src/livros/leitor.mjs:362-365`): usa `salvo.indice` e
  `salvo.leitura.leuAte`; ao montar o ponto para o núcleo, espalha
  `{$:'Ponto', ...leuAte}` (linhas 194 e 308).
- Contrato em teste da fiel (`tests/livros-blocos.test.mjs:119`):
  `corrigir` antes de `abrir` lança `/livro não aberto/`; depois valida,
  aplica, persiste `operacoes` no disco e devolve passos/índice/leuAte novos.

## Divergência: confirmada (1) / refutada (4)

1. **CONFIRMADA — livro não aberto.** O porte (`corrigirBlocosDoLivro` em
   `casca-real/livros-shim.mjs`) chamava `prepararLivro(id)` direto do disco:
   corrigia livro nunca aberto nesta sessão e, para id inexistente, lançava
   `livros: índice inválido` em vez de `livros: livro não aberto`. Corrigido
   (abaixo).
2. **REFUTADA — formato de retorno.** O porte já devolvia
   `{indice, leitura}` com os mesmos campos: `indice` de
   `preparar`+`leituraBase` (via `guardarIndice`) e `leitura` normalizada de
   `novo.base.leituraBase` (ponto remapeado). Única diferença textual: a fiel
   carrega `$:'Ponto'` em `leuAte` e o porte devolve `{pagina, passo}` puro.
   O renderer reconstrói a etiqueta por spread, então é inobservável no
   fluxo; os testes existentes do porte asseram `{pagina, passo}` com
   `deepEqual`. Sem mudança (não inventar campo).
3. **REFUTADA — erros de validação/sem bloco.** Mesmas mensagens, mesma
   ordem, `operacaoValida` e limpeza de alvos (`{tipo, caixa}` +
   `linha` só em `separar`) idênticos aos da fiel.
4. **REFUTADA — persistência.** `guardarIndice` do porte grava `indice.json`
   com as `operacoes` anexadas e a `leituraBase` remapeada com revisão nova,
   como o `atomicWrite` da fiel; `leitura.json` não é tocado pela correção
   (o ponto remapeado vai na base, e o próximo `salvar`/`abrir` o lê pela
   revisão) — comportamento já coberto pelos testes existentes de
   fila/`leuAte` em `casca-estudo`, preservados sem alteração de assertiva.
5. **PARCIAL — cache `abertos`.** A fiel mantém o livro em memória e um
   `corrigir` seguinte parte dele; o porte relê `indice.json` a cada chamada
   (desenho stateless do shim). Em fluxo normal o resultado observável é o
   mesmo, porque `guardarIndice` persiste antes de devolver. Diverge apenas
   se o disco mudar/corromper entre chamadas — lacuna registrada abaixo;
   portar o cache mudaria todos os métodos e está fora desta fatia.

## Mudança (commit `79b5d4a`, sem push, sem trailer)

- `summa-nativo/tauri/casca-real/livros-shim.mjs`:
  - novo conjunto `livrosAbertos` (ids abertos nesta sessão; porta do
    `abertos` da fiel só como conjunto de ids — o conteúdo continua relido
    do disco, como já era);
  - `livrosAbrir` registra o id após `regenerarIndiceSeAntigo` ter sucesso;
  - `corrigirBlocosDoLivro` lança `livros: livro não aberto` antes de
    `prepararLivro`, na mesma ordem da fiel (aberto → validação).
- `summa-nativo/tauri/tests/casca-estudo.test.mjs`:
  - teste novo `corrigir blocos sem abrir o livro recusa como a 1.5.3 e
    não grava` (livro existente sem abrir + id inexistente recusam sem
    gravar; após abrir, a mesma operação vale);
  - três testes existentes ganharam `livrosAbrir` no setup (os que
    corrigiam sem abrir, fora do contrato fiel); nenhuma assertiva mudou.
- Nada em `casca-real/src`, `casca.html`, `ESTADO.md` ou `PARIDADE.md`;
  layout da estante intocado.

## Testes (vermelho → verde, saídas reais)

Vermelho (antes da correção, só o teste novo):

```
✖ livros: corrigir blocos sem abrir o livro recusa como a 1.5.3 e não grava
  AssertionError [ERR_ASSERTION]: Missing expected rejection.
  expected: /livros: livro não aberto/
```

Verde (depois):

```
node --test tests/casca-estudo.test.mjs tests/casca-livros-arxiv.test.mjs \
  tests/casca-livros-regenerar-indice.test.mjs
ℹ tests 53  ℹ pass 53  ℹ fail 0

node --test tests/guardas-ci.test.mjs
ℹ tests 27  ℹ pass 27  ℹ fail 0

npm run check            → check: sintaxe ok em 334 arquivos.
npm run verify:fidelidade → ok — 673 arquivos conferem com desk/src v1.5.3
```

Adjacentes com o shim de livros: `casca-b11-fatia12` (21 pass, 1 fail),
`casca-b11-fatia3` (7 pass, 5 fail) e `migracao-pasta-*` (passam).
As falhas são `Cannot find module 'pdfjs-dist/legacy/build/pdf.mjs'`
(`node_modules` desta worktree sem `pdfjs-dist`); repetem idênticas na base
`e64ae05` sem esta mudança (provado com checkout temporário dos dois
arquivos) — pré-existentes/ambientais, não desta fatia. O CI instala as
dependências.

## Lacunas / fora de escopo

- `livrosSalvarLeitura` e marcas também não exigem livro aberto no porte
  (a fiel exige em `salvar` e `estado`, `leitura-host.cjs:138,170`).
  Não gateados aqui: a fatia é só `livrosCorrigirBlocos` e gatear o salvar
  quebraria o desenho stateless/ fila já corrigido em `0956690`.
- Cache de conteúdo do `abertos` da fiel não portado (item 5 acima).
- App não lançado: a mudança é contrato JS interno coberto por testes de
  comportamento sobre invoke fake; nenhum dado real foi tocado.
- Layout da estante (outra metade do `[~]` da PARIDADE) intocado, como pede
  o pedido.

## Disco

- `df -k /` ao fim: 53.420.840 KiB livres (mínimo exigido 28.311.896).
  Carga no início da verificação: 2,59 (1 min).

## Arquivos

- `summa-nativo/tauri/casca-real/livros-shim.mjs` (correção)
- `summa-nativo/tauri/tests/casca-estudo.test.mjs` (teste novo + setups)
- `summa-nativo/tauri/RESULTADO-LIVROS-CORRIGIR-BLOCOS.md` (este arquivo;
  vai no commit seguinte ao `79b5d4a`)
