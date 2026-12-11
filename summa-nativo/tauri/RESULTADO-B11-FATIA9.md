# B.11 fatia 9 — fakes do OpenCode dentro do repo (DECISÃO nº 30)

> Só a DECISÃO B.11 nº 30 (rejeitada pelo Duet em 14:25 UTC): os
> fakes de teste saem de `~/Library/Caches/summa-nativo/fakes/` e
> vão para dentro de `summa-nativo/`, para os testes rodarem em
> qualquer máquina. Base: merge da fatia 8 (`8d7b0e5`) +
> bookkeeping (`0a37ab9`). Commits desta fatia: fakes+referências e
> este registro+notas (SHAs no relatório ao orquestrador; sem push,
> sem trailer).

## Destino escolhido

`summa-nativo/tauri/testes-fakes/` (ao lado de `tests/`): serve
testes e scripts com o mesmo caminho relativo, e `tests/` segue só
com `*.test.mjs` (o glob do `npm test`).

## Hashes (origem no cache × cópia no repo, `shasum -a 256` + `cmp`)

```text
a6b66d3d3fc8d31a8fc05fb98890c032c11986255fc492008f491594b37bd694  ~/Library/Caches/summa-nativo/fakes/fake-opencode.mjs
be798f90572c8c21f0fcc30fcfcea2deef0b6673efefa0d5b5a6cbf2be19850b  ~/Library/Caches/summa-nativo/fakes/fake-opencode-catalog.mjs
a6b66d3d3fc8d31a8fc05fb98890c032c11986255fc492008f491594b37bd694  summa-nativo/tauri/testes-fakes/fake-opencode.mjs
be798f90572c8c21f0fcc30fcfcea2deef0b6673efefa0d5b5a6cbf2be19850b  summa-nativo/tauri/testes-fakes/fake-opencode-catalog.mjs
cmp: byte-idênticos
```

Os hashes do roteiro da fatia (`64e378…`/`a29dad…`) não são os do
cache atual: o fake evoluiu depois da fatia 6 (mtime 11/dez 10:49).
Copiei os bytes atuais do cache; origem→cópia idênticos provados
acima. Nenhum caminho absoluto embutido nos fakes (só
`process.cwd()` e o `argv[1]` via `import.meta.url`) — comportamento
e modos (turno, estágios da prova, catálogo) intactos por cópia
byte-idêntica, com o modo executável preservado (`cp -p`).

## Inventário antes → depois (grep)

Antes: 16 sítios de código executável apontando ao cache —
4 testes (`casca-tutor`, `casca-tutor-b11`, `casca-tutor-b8`,
`casca-prova-fake-b11f6`), 7 capturas (`capturar-153-b3` via
`BASE/fake-opencode`, `b8`, `b9`, `b11`, `b11f5`, `b11f6`, `b11f8`),
3 provas do porte (`provar-tauri-b11f5`, `b11f6`, `b11f8` ×2) e o
default do Rust em `src-tauri/src/tutor.rs` (`caminho_fake`).

Depois: cada sítio resolve
`SUMMA_NATIVO_FAKE_OPENCODE || <raiz>/testes-fakes/fake-opencode.mjs`
com a raiz via `fileURLToPath(import.meta.url)` (o padrão dos
testes vizinhos); no Rust, env ou
`CARGO_MANIFEST_DIR/../testes-fakes/fake-opencode.mjs`. Mensagens de
erro e comentários dos arquivos tocados dizem o repo.
`grep -rn "Library/Caches/summa-nativo/fakes"` em `*.mjs`/`*.rs` de
`tauri/`: **zero** (exit 1). `node --check` ok nos 14 arquivos JS
tocados.

## Prova sem cache (saída real)

Cache renomeado para `fakes-b11f9-fora` durante a suíte
(`ls` do original: "No such file or directory"), `npm test`
completo em `tauri/`:

```text
ℹ tests 180
ℹ pass 180
ℹ fail 0
ℹ duration_ms 11016.763125
```

Restaurado em seguida; `shasum` antes/depois idênticos aos hashes
acima. `cargo test` pela trava (`comum/pesado.sh`, target
compartilhado): **81 passed; 0 failed; 1 ignored** — igual à
fatia 8 (o `tutor.rs` mudou só o default do caminho). Nesta
worktree faltava `node_modules`: `npm ci` antes da prova (fora do
git).

## Fora de escopo (não tocado)

`atualizador-teste-chaves/` (chave da A.4), `atualizador-teste-work/`,
`target-tauri/`, `casca-*-prova/`, `ref153-*/` e `ggb-pack-b4/`
seguem no cache, com as referências intactas — só `fakes/` saiu.

## Limites honestos

- `fake-opencode-catalog.mjs`: nenhum código do repo o referencia
  hoje (grep vazio); copiado mesmo assim, byte-idêntico.
- O default do Rust via `CARGO_MANIFEST_DIR` embute o caminho do
  build: vale em `cargo run`/`test` do próprio checkout. Os
  scripts de prova sempre passam `SUMMA_NATIVO_FAKE_OPENCODE`,
  então o default não decide nenhuma prova GUI.
- Scripts `capturar-153-*`/`provar-tauri-*` não foram executados
  nesta fatia (grep + `node --check`); a prova GUI deles é da
  suíte do orquestrador no merge.
- Menções históricas ao cache em docs (texto da DECISÃO nº 30 e §3
  da fatia 6, `RESULTADO-B11-CHAT.md`) preservadas; FATIA6 §5 e o
  item B8#10 do `PARIDADE.md` ganharam a linha "resolvido na
  fatia 9". O grep zero acima vale para código executável.

## DECISÃO nova

Nenhuma: nenhuma diferença visível; fake byte-idêntico, mesmos
modos, mesma precedência de env.
