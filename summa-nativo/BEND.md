# A regra do Bend na fatia

Escolha: **`core/find.bend`**, o contador e o ciclo da busca do PDF ("Buscar neste PDF…").

- Arquivos na cópia de consulta: `/tmp/summa-nativo-ref/core/find.bend`, as leis em `core/laws/find.bend`, as provas em `core/proofs/find.bend` e o artefato JS gerado em `desk/src/generated/find.core.js`. Quem usa na Summa: `desk/src/pdf/pdf-find.mjs`.
- Por que esta: é pura, tem lei e prova, e cai dentro da fatia (a busca de `quaterniao` no leitor). O app entrega as páginas com ocorrências (`PageHits{page, count}`) e a página atual; a regra devolve o alvo do "próximo" (`nextHit`) e o que o contador mostra (`FindCount`: `Hidden`, `All{total}`, `Shown{index, total}`).
- Na fatia, a busca de cada protótipo usa a regra de verdade para o contador ("1 de 3") e para o botão "próximo". A extração do texto continua no motor de PDF de cada um.

Como ela chega a cada app (cada agente confirma e anota no README dele):

| Protótipo | Caminho |
|---|---|
| Tauri | JS embutido: o próprio `find.core.js` gerado, importado pelo renderer. |
| GPUI | A decidir com dados entre: (a) o `find.core.js` num motor JS embutido (boa, rquickjs); (b) um backend nativo do Bend, se o Bend 2.0.39 gerar C ou Rust que dê para ligar; (c) reimplementação em Rust, com as leis de `laws/find.bend` viradas em testes de propriedade e conferidas contra o `find.core.js` nos mesmos casos. |

Toolchain da Summa: `bend 2.0.39` e `bun 1.4.2` (estão em `~/.bend/bin` e `~/.bun/bin`). Não regenere nada dentro de `/tmp/summa-nativo-ref`.
