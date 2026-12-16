# RESULTADO — Caderno e anotações: par travado da tela e do gesto no composer (caderno-anotacoes)

Branch `t3/caderno-anotacoes` (base `f87b80f`). Item 9 da PARIDADE
(**Caderno e anotações de curso**) segue `[~]` até revisão/merge do
Duet — `PARIDADE.md`, `ESTADO.md` e `DEVIN.md` intocados, como manda
o pedido. Nada em `casca-real/src`; `casca.html` só pelo gerador.

## Progresso (datado)

- 2026-12-15 23:0x — Leitura do pedido, das regras comuns e do
  `REGRAS.md`; mapa do item 9, dos harnesses B.7/estruturais e do
  gesto de anexar caderno (ponte Ambitus → bandeja do composer).
- 2026-12-15 23:1x — `npm ci` na worktree; build baseline pela trava
  `comum/pesado.sh` (via `scripts/build-macos-assinado.sh`), `.app`
  copiado para a base da fatia (nunca `/Applications`).
- 2026-12-15 23:1x — Harnesses próprios escritos
  (`scripts/capturar-153-caderno-anotacoes.mjs`,
  `scripts/provar-tauri-caderno-anotacoes.mjs`): três boots por lado
  e tema no mesmo runtime/diretório isolado — composer anexado pela
  ponte Ambitus real, reaberto do `pending`, Caderno pela aba real.
- 2026-12-15 23:2x — Fiel 1.5.3 recapturada nos dois temas (semente
  sintética "Estudo (B.1)", bounds 1100×700, locale pt-BR):
  `mandar-pagina {ok:true}`, pending salvo e cartão restaurado na
  reabertura, aba Caderno pelo clique CDP real. Baseline porte
  (semente template): composer 155×155 com 8 falhas fora do cartão;
  Caderno 190×184 com 29 falhas só no painel do tutor (bandeja
  perdida na reabertura + cascatas) — quadro do Caderno sem falha.
- 2026-12-15 23:3x — Causa da bandeja perdida provada em código,
  no disco e em teste: o `pendingInit` lia com o descritor inicial
  (`summa-nativo-b3`) antes de o connect adotar a sessão corrente da
  loja; o `traySave` grava depois, chaveado por `tutor/<ses>`.
  Teste novo vermelho → correção no shim (adotar a sessão da loja
  antes de ler o pending) → verde. Semente do rótulo de sessão
  alinhada dos dois lados (sem assunto, instante fixo 15/12 14:32).
  `::placeholder` do `<summa-composer>` fixado por `inherit` no shim
  (UA do WebKit × computado da fiel). `casca.html` pelo gerador.

## Método

- Fiel 1.5.3 do fonte `/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153`
  (só leitura), harness próprio sobre o padrão B.7 (CDP + despejo
  estrutural opt-in recusando locale ≠ pt-BR e estado ≠ par).
- Porte Tauri do build baseline/depois pela trava, harness próprio
  com a sonda `estrutura` (canal `sonda-estrutura.kept.json`
  decodificado por `estrutural-do-log.mjs`).
- Gesto nos dois lados pela ponte Ambitus real: ouvinte do host
  (Electron fiel / Rust do porte) escreve `ambitus-bridge.json`;
  o cliente fake nomeado (`testes-fakes/fake-ambitus-cliente.mjs`)
  posta `POST /mandar-pagina` com o PNG sintético de 4×4 e o
  `.xopp` sintético de 2 páginas (mesmos bytes dos dois lados):
  cartão "Caderno sintético — pág. 2" na bandeja do composer.
  O salvar é conferido no disco (`pending.json` com o nome) antes
  de matar; a reabertura relança o mesmo diretório/runtime.
- Semente sintética "Estudo (B.1)" do template B.7 (livro de
  12 páginas, 3 itens de revisão com tentativa/nota, plano B.7),
  copiada para base própria por lado/tema; rótulo de sessão sem
  assunto com instante fixo (15/12, 14:32) nos dois lados.
- Viewport casado: bounds 1100×700 dos dois lados (fiel
  `desk.bounds`, porte `janela-limites.json`); fotos 2200×1400.
- Todo lançamento por `scripts/isolamento-captura.mjs` (bases
  temporárias, matéria sintética conferida antes da foto).

## Estados capturados (por tema)

| estado | gesto | prova |
|---|---|---|
| composer | `/mandar-pagina` real → cartão na bandeja | pending.json no disco |
| reaberto | matar e relançar o mesmo diretório | cartão restaurado do pending |
| caderno | clique real na aba Caderno | quadro com tentativa/nota e Próximos |

## Antes × depois

Comparador `scripts/estrutural-comparar.mjs`, página inteira, sem
recorte. Linhas: composer/reaberto 155×155, caderno 190×190 (depois;
antes o porte tinha 149/184 sem o cartão). Viewport dos dois lados
`{locale: pt-BR, viewport: 1100×700}`.

| par | antes | depois |
|---|---|---|
| composer claro | 3 ESTILO | 2 ESTILO (oklab motor) |
| composer escuro | 3 ESTILO | 2 ESTILO (oklab motor) |
| reaberto claro | 24 (6 CAIXA, 6 FALTA, 12 ESTILO) | 2 ESTILO (oklab motor) |
| reaberto escuro | 24 (6 CAIXA, 6 FALTA, 12 ESTILO) | 2 ESTILO (oklab motor) |
| caderno claro | 25 (1 ATTR, 6 CAIXA, 6 FALTA, 12 ESTILO) | 2 ESTILO (oklab motor) |
| caderno escuro | 25 (1 ATTR, 6 CAIXA, 6 FALTA, 12 ESTILO) | 2 ESTILO (oklab motor) |

Relatórios em `capturas-caderno-anotacoes/*-estrutural-{antes,depois}.txt`;
resumo legível em `capturas-caderno-anotacoes/resumo.json`.
**Meta atingida com residual de motor:** 0 CAIXA/TEXTO/ATTR/FALTA/
SOBRA/ERROVISIVEL >1 px nos seis pares finais; restam 2 ESTILO por
par, os dois `oklab` de serialização de cor (mesma cor, mais casas
no Chromium que no WebKit — a classe `setup-virgem` da
varredura `RESULTADO-CLASSIFICA-CAIXA.md`, conferida de novo aqui
nos dois fundos translúcidos do painel do tutor). Não é falha de
produto nem de medida: é a serialização computada dos motores.

O quadro do Caderno em si já estava igual no antes (zero falha na
região do quadro): as 24–25 falhas do antes moravam no painel do
tutor — o cartão perdido na reabertura (FALTA ×6, CAIXA ×6 em
cascata, botão Enviar sem o estado de bandeja cheia ×9 ESTILO), o
`title` da aba (ATTR ×1, só no Caderno ativo) e o placeholder.

## Causa e correção

Três correções, todas em `casca-real/shim-boot.mjs` (fora de `src`),
`casca.html` regenerado pelo gerador depois de cada uma:

1. **Bandeja perdida na reabertura (FALTA/CAIXA/ESTILO em cascata).**
   Causa: o `pending` em disco chaveia pela sessão
   (`tutor/<id>`), e o `traySave` grava depois que o connect adota a
   sessão corrente da loja; o `pendingInit` do boot lia antes dessa
   adoção, com o descritor inicial `summa-nativo-b3`, e recebia a
   bandeja vazia — o cartão de caderno (e qualquer anexo) sumia ao
   reabrir. Correção: `adotarSessaoCorrenteDaLoja`
   ([shim-boot.mjs:2235](casca-real/shim-boot.mjs:2235)) adota a
   sessão corrente de `tutor-sessoes.json` antes da leitura do
   pending em `restaurarPendentesDaMesa` (chamada em
   [shim-boot.mjs:2250](casca-real/shim-boot.mjs:2250)); sem tutor
   ligado ou já adotada, não faz nada. Teste novo
   `tests/casca-caderno-anotacoes.test.mjs`: vermelho com a sessão
   lida `summa-nativo-b3`, verde com `tutor/ses_local_1` e os
   notebooks de volta. Prova real: boot de reabertura do porte
   depois despeja 155 linhas com `pág. 2` (antes 149 sem o cartão).
2. **`::placeholder` do `<summa-composer>` (ESTILO ×1 por par).**
   Sem regra de autor, o Chromium computa a cor do próprio elemento
   (rgb(22) claro, rgb(244) escuro, medidos na fiel) e o WebKit, o
   cinza padrão dele (rgb(169)); o placeholder visível é o
   `.cm-placeholder` do CodeMirror (`var(--faint)` nos dois lados).
   Correção: `aplicarEstiloPlaceholderComposer`
   ([shim-boot.mjs:1403](casca-real/shim-boot.mjs:1403), chamada em
   [shim-boot.mjs:4043](casca-real/shim-boot.mjs:4043)):
   `summa-composer::placeholder{color:inherit}` — repõe o computado
   da fiel sem número novo. Depois: rgb(22)/rgb(244) nos dois temas.
3. **`title` da aba Caderno (ATTR ×1, só com o Caderno ativo).**
   O núcleo escreve o mesmo texto no `title` e no `aria-label`; no
   porte, com o Caderno ativo, o botão fica só com o aria-label
   (composer/reaberto têm os dois; renderer, núcleo gerado e
   observadores do shim conferidos um a um — nenhum remove o
   atributo; o ponto exato da perda no render ativo ficou sem
   isolamento, ver Lacunas). Correção mínima do shim:
   `sincronizarTituloAbaCaderno`
   ([shim-boot.mjs:1419](casca-real/shim-boot.mjs:1419)) repõe o
   `title` do aria-label que o núcleo escreveu, via
   `instalarSincroniaTituloAbaCaderno`
   ([shim-boot.mjs:1425](casca-real/shim-boot.mjs:1425), chamada no boot em
   [shim-boot.mjs:4060](casca-real/shim-boot.mjs:4060)).

Semente (só harness, sem produto): o rótulo da sessão vinha
"Conversa 1" no porte (label da loja do template) contra a data
formatada da fiel; os dois harnesses travam sem assunto com o
mesmo instante fixo (15/12, 14:32) — fiel no `started` do
descritor, porte no `label` já formatado da loja semeada.

## Testes e gates

- `tests/casca-caderno-anotacoes.test.mjs` (novo): vermelho →
  verde com a correção 1 (sessão lida no boot).
- Adjacentes finais: 186/186 em
  `casca-estudo`, `casca-notas-args`, `casca-shim`,
  `casca-shim-bloco`, `casca-r12-followup`,
  `casca-caderno-anotacoes`, `guardas-ci`,
  `migracao-pasta-shims`, `casca-b11-fatia12`,
  `casca-b11-fatia13`, `casca-b11-editor-p1`,
  `casca-b11-editor-p2`, `casca-biblioteca-boot`,
  `casca-b11-selecao-tinta` (o subconjunto pré-correção fez
  144/144 na linha base).
- Contratos do pedido: `readNotebookPage/{image}` sem regressão
  pelo teste da followup R12 no conjunto acima (e `estudo-shim`
  intocado); `studyNotesRead/Save` exercitados nos boots reais
  (`studyNotesSave REAL` repetido nos logs depois) e cobertos por
  `casca-estudo`/`casca-biblioteca-boot` verdes.
- `npm run check`: sintaxe ok em 343 arquivos.
- `npm run verify:fidelidade`: ok — 673 arquivos conferem com
  `desk/src` v1.5.3 (renderer intocado).
- Rust: intocado (`git diff -- src-tauri casca-real/src` vazio) —
  sem `cargo test` nesta fatia, pela regra da trava.
- `casca.html` pelo gerador, hash conferido 3× idêntico:
  sha256 `54ae17f5500305b6f1785988c14e817eb9304ac87d5a0ef9ffa0feb9575e402f`
  (CSP do shim `sha256-7+vp0cEC+oXGBu89jOU2VG9VOjcjvOjH5QP6eqe4YZw=`).
- Builds só pela trava (`scripts/build-macos-assinado.sh` →
  `comum/pesado.sh`), baseline e depois, com o `.app` copiado
  para a base da fatia (nunca `/Applications`).

## Lacunas / DECISÃO

- **DECISÃO (motor):** 2 ESTILO `oklab` por par nos seis pares
  finais — mesma cor, serialização com mais casas decimais no
  Chromium. Sem correção possível no produto (o computado é o
  fundo translúcido fiel); registrado para a varredura consolidar.
  Meta de CAIXA >1 px cumprida: 0 nos dois temas.
- **DECISÃO (title da aba):** a perda do `title` só no render com
  o Caderno ativo não foi isolada a um agente nomeado (renderer,
  núcleo gerado idênticos nos hashes; observadores do shim sem
  remoção). A correção é a sincronia mínima do shim; se a
  varredura preferir investigar o núcleo, o sintoma está medido
  (presente em composer/reaberto, ausente só no Caderno ativo).
- O popover **Anexar** do composer não foi recapturado: o gesto
  do caderno no composer é a ponte Ambitus → bandeja (capturado
  nos dois lados, com salvar e reabertura); o popover é renderer
  puro já coberto pela B.11-attach.
- A **tinta do leitor** (diálogo da anotação nos Livros, par
  `tinta` da B.7) não foi recapturada nesta fatia: aqui a tinta
  aparece como nota de tentativa/dificuldade no quadro do
  Caderno (semente com tentativa), e `studyNotesRead/Save` rodou
  nos boots reais; o par visual da tinta segue o da B.7.
- Item 9 **segue `[~]`**: nada de `[x]` aqui; o Duet decide na
  revisão/merge. `ESTADO.md`/`PARIDADE.md`/`DEVIN.md` intocados.

## Disco e limpeza

- Antes dos builds: carga 3,24 e 43.045.148 KiB livres em `/`
  (gate ≥ 8 / 28.311.896 KiB, ok); builds pela trava com
  `CARGO_HOME`/`CARGO_TARGET_DIR` dos caminhos comuns.
- Limpeza total da fatia: base temporária
  `~/Library/Caches/summa-nativo/caderno-anotacoes-prova`
  (72M: runtimes×2, diretórios do porte×2, `SummaTauriCaderno.app`
  e `SummaTauriCadernoAntes.app`) removida; nenhum processo dos
  boots vivo (`pgrep` vazio), nenhuma base isolada `*caderno*` em
  `/tmp`. O cache compartilhado de build (`target-tauri`) fica —
  é dos builds seguintes, não desta fatia.
- Final: carga 2,42 e 41.897.648 KiB livres em `/` (df -k),
  acima do backstop. Árvore limpa após o commit local (sem push).
