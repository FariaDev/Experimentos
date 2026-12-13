# B.11 — repreparo 2 dos P2-fixes do revisor (transplante sobre `d6a2642`)

Base: `d6a2642` (tip da mainline `summa-nativo/fase-1` no HD ao criar
esta worktree), branch `t3/b11-revisor-p2fixes-reprep2`. Prep de
origem: branch `t3/b11-revisor-p2-fixes-prep` @ `f30da13`, sobre a
base antiga `e74e13e`, com o RESULTADO detalhado no commit `f30da13`
(arquivo `tauri/RESULTADO-B11-REVISOR-P2FIXES.md`, transplantado
nesta branch no commit de docs). As DECISÃOs D1–D5 da prep NÃO são
julgadas aqui: seguem para a orquestradora no merge.

Sem push, sem trailer de coautoria, `summa-nativo/fase-1/ESTADO.md`
intocado e nenhuma caixa `[x]/[~]/[ ]` mudada no `PARIDADE.md` — só
a nota datada do Nº 27, ajustada para este repreparo. Nenhum
lançamento de app aconteceu nesta fatia (os testes usam diretórios
temporários próprios); a guarda `scripts/isolamento-captura.mjs`
não foi acionada por isso.

## Mapa antigo → novo (um commit por item, mesma ordem da prep)

| # | Prep (`t3/b11-revisor-p2-fixes-prep`) | Este repreparo | Item |
|---|---|---|---|
| 1 | `6409db9` | `4c793b4` | teto de caracteres do PDF conta unidades UTF-16 como o `length` fiel (`material_pdf.rs`) |
| 2 | `9a4fa9a` | `1839487` | Markdown só com espaços recusa como o `trim` fiel (`material_pdf.rs`) |
| 3 | `6654f85` | `6bc97b5` | rename da escrita atômica repete no Windows como a fiel (`config.rs`, `copia.rs`) |
| 4 | `36896ce` | `1a0beed` | fusão do restore normaliza como o núcleo fiel (`restauracao.rs`) |
| 5 | `c4c02b3` | `8570f7b` | fase 2 do restore roda mesmo com a fase 1 falha (`restauracao.rs`) |
| docs | `f30da13` | commit de docs que fecha esta branch | RESULTADO da prep transplantado + nota Nº 27 no `PARIDADE.md` ajustada (repreparo 2 sobre `d6a2642`, sem mudar caixa) |

Diff total dos 5 commits de código contra `d6a2642`: 4 arquivos
(`config.rs`, `copia.rs`, `material_pdf.rs`, `restauracao.rs`),
581 inserções, 46 deleções — byte a byte o mesmo conteúdo da prep,
sem edição manual no transplante.

## Conflitos e resolução

Nenhum conflito nos 5 commits de código nem no commit de docs
(cherry-pick simples, aplicado limpo).

Por quê: entre a base da prep (`e74e13e`) e esta base (`d6a2642`)
a mainline mexeu em `janela.rs`/`lib.rs` (lista de lados de prova),
nos shims da casca, em `casca.html`, em capturas e em testes JS —
não tocou `config.rs`, `copia.rs`, `material_pdf.rs` nem
`restauracao.rs`. No `PARIDADE.md`, as mudanças da base estão nas
linhas ~467 e ~537 e a nota da prep entra no fim do arquivo
(contextos disjuntos; o texto da nota foi ajustado à mão para
dizer repreparo 2 sobre `d6a2642`, com os hashes novos e os
números deste repreparo).

`summa-nativo/tauri/casca.html` (arquivo gerado): intocado neste
transplante. A prep não mudou nenhum shim, logo o gerado não muda;
`git diff d6a2642..HEAD -- casca.html` é vazio — a versão da base
nova está preservada byte a byte e não houve regeneração com
`scripts/gerar-shim-casca.mjs` porque não houve fonte mesclada
nova. Se um conflito futuro tocar isoladamente esse arquivo, a
regra segue: nunca resolver à mão — restaurar a versão da base e
regenerar a partir das fontes mescladas, conferindo a união.

## Suítes (números reais deste repreparo, logs em `/tmp/p2fixes-reprep2-*.log`)

Em `summa-nativo/tauri`, nesta worktree:

- `npm ci`: exit 0 — 45 pacotes, 0 vulnerabilidades
  (`/tmp/p2fixes-reprep2-npm-ci.log`).
- `npm test`: exit 0 — `tests 592 / pass 592 / fail 0`
  (`/tmp/p2fixes-reprep2-npm-test.log`). A prep registrou 569 na
  base antiga; os 23 a mais são testes que a base nova trouxe
  (ex.: `casca-b11-followpar.test.mjs`), não desta fatia.
- `npm run verify:fidelidade`: exit 0 —
  `ok — 673 arquivos conferem com desk/src v1.5.3`
  (`/tmp/p2fixes-reprep2-verify.log`).
- `npm run check`: exit 0 — `sintaxe ok em 251 arquivos`
  (`/tmp/p2fixes-reprep2-check.log`).
- Cargo: PENDENTE — ver seção abaixo.

### Cargo (pendência declarada)

Uma única tentativa, pela trava, exatamente como mandado:

`CARGO_TARGET_DIR="$HOME/Library/Caches/summa-nativo/target-tauri" CARGO_INCREMENTAL=0 ../comum/pesado.sh cargo test --manifest-path src-tauri/Cargo.toml > /tmp/p2fixes-cargo-test.log 2>&1`
(a partir de `summa-nativo/tauri`).

A trava estava congestionada no lançamento e continuou: a dona
passou de um `cargo test` de fatia irmã para um `tauri build` de
outra fatia (dono `39628` no arquivo da trava), com mais um
`pesado.sh cargo test` de fatia irmã (log
`/tmp/d29-cargo-test.log`) já enfileirado. O `pesado.sh` desta
fatia (wrapper pid 85283, pesado pid 85284, desde as 20:24) ficou
só esperando a trava — o log de saída ficou com 0 bytes, o cargo
nem chegou a rodar. Depois de mais de 5 minutos de espera
(incluindo o tempo de escrever esta nota), o processo foi
encerrado com SIGKILL só no próprio (wrapper + pesado próprios,
conferidos pela linha de comando completa antes do sinal; a
fatia irmã e o dono da trava ficaram intactos, conferido depois)
e NÃO foi rodado de novo, por ordem expressa. Detalhe para quem
encerrar esperas futuras: SIGKILL, não TERM — o `trap` de
`comum/pesado.sh` apaga o diretório da trava também num waiter
que nunca a adquiriu, e um TERM no waiter derrubaria a trava do
dono atual. A prova do cargo é a suíte do merge: na prep, o
mesmo código (byte a byte) passou `cargo test --lib` com
196 passed, 0 failed, 1 ignored sobre `e74e13e`; sobre `d6a2642`
os testes Rust novos da base são só a lista de lados de prova em
`lib.rs`, sem sobreposição com estes arquivos.

## Limites herdados da prep (DECISÃOs D1–D5 pendentes de julgamento)

Texto integral das decisões em
`tauri/RESULTADO-B11-REVISOR-P2FIXES.md` (transplantado). Resumo:

- D1 (item 3, mapeamento Windows): `EPERM`/`EACCES`/`EBUSY` do Node
  classificados no Rust por `ErrorKind::PermissionDenied` ou
  códigos brutos 5/32/33; sem execução em Windows nesta fatia —
  costura espelha as deps injetáveis da fiel e está coberta por
  fakes em macOS; validação real em CI/máquina Windows. O
  `gravar_atomico` de `copia.rs` entrou por reutilizar a costura;
  renames do caminho de restauração seguem sem retry, como na
  fiel.
- D2 (item 4, aproximações do normalize): `String.trim` do núcleo
  Bend aproximado pelo `trim` do Rust (`White_Space`); coerção
  número→texto pela exibição do `serde_json` (sem formatação
  exponencial do JS para ≥ 1e21); basename no sabor do SO de
  compilação (`cfg!(windows)`); `console.warn` de cor inválida da
  fiel não emitido (sem efeito no arquivo); ordem das chaves no
  JSON gravado não significativa.
- D3 (item 1, símbolo e diário): a recusa precoce de `config.json`
  simbólico na fase 1 segue mais estrita que a fiel (divergência
  já aceita na revisão, P2-1, preservada); o registro no diário
  antes da cópia é maquinário de rollback do porte sem
  contrapartida na fiel.
- D4 (itens 1–2 da prep, textos): as mensagens de `validar_pedido`
  seguem paráfrases pt-BR do porte; só os valores comparados
  (unidades UTF-16, trim) passaram a ser os da fiel. Texto é o
  P2-9 sistêmico, fora desta fatia.
- D5 (`restauracao.rs` não dividido): o arquivo foi a 2106 linhas
  na prep e, por ordem expressa lá, não foi dividido; fica a nota
  para o orquestrador (P2-6 da revisão: extrair módulos).

Fora do escopo (P2s da revisão não atribuídos, herdados da prep):
guarda de caminho relativo na fronteira (P2-4, pergunta em aberto,
bloqueante para o orquestrador), divisão de `restauracao.rs`
(P2-6/D5), `medir` (P2-8), `ensureDataDir` (P2-9), textos pt-BR
(sistêmico), menu de contexto (P2-10), defaults da config da casca
(P2-11), `apagaTmp` parcial (P2-12), `piPath` da config da casca
(P2-13) e limpeza do comando `testar` (P2-14).

Limite deste repreparo em si: é transplante mecânico provado nas
suítes JS acima. Os testes nomeados de cada item foram provados
vermelho→verde no oráculo v1.5.3 na prep (detalhe e logs históricos
no RESULTADO transplantado); aqui a prova Rust correspondente é o
cargo do merge, pela pendência declarada acima. Nenhum lançamento
de app, nenhuma captura visual nova nesta fatia.
