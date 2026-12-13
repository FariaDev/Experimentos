# RESULTADO B.11 — repreparo 2 da biblioteca restante (transplante sobre `d6a2642`)

Transplante dos 3 commits da vencedora `t3/b11-biblioteca-rebase-prep`
@ `c40aa35` (sobre `e74e13e`) para a mainline `d6a2642`, na branch
`t3/b11-biblioteca-reprep2` (worktree `biblioteca-reprep2`). A versão
perdedora `27e330b` (semântica de `payloadAtivo` errada — revisão
`63a9a0a`) não entrou: nenhum arquivo dela foi transplantado. Nenhum
app lançado (a prova é a suíte npm + cargo; a guarda de isolamento
não foi exercitada porque nada foi aberto). Nenhuma caixa do
PARIDADE mudou — só notas datadas ajustadas para o repreparo 2.
`ESTADO.md` intocado. Sem push.

**Veredito:** transplante completo com união base+fatia. Arquivos
próprios da fatia byte-idênticos à vencedora; os compartilhados
(`shim-boot.mjs`, `casca.html`, `PARIDADE.md`) somam as duas bases
sem perder nada de nenhum lado. Suíte do repreparo: npm 598/598,
fidelidade 673, check 252; cargo pela trava 191 passed, 1 ignored
(sem pendência).

## Mapa antigo → novo (cherry-pick, mesma ordem e mesmas mensagens)

| # | Vencedora (`e74e13e`…) | Repreparo 2 (`d6a2642`…) | Conteúdo |
|---|---|---|---|
| 1 | `ca1d28b` | `63a938c` | biblioteca restante: soltar na Livre importa, escopo de sessões, motor nomeado, prévia/quadro (P1-3/P1-7/P2-8/P2-9/P2-11) |
| 2 | `b93c16a` | `8986902` | `chat-library.json` simbólico recusa com erro nomeado no Rust (P2-10) |
| 3 | `c40aa35` | `ff9dcbd` | RESULTADO da biblioteca restante + notas no PARIDADE sem mudar caixas + cabeçalho de livros (P2-14) |

Commit extra do repreparo (não existia na vencedora): o commit deste
RESULTADO — notas do PARIDADE ajustadas para "repreparo 2 sobre
`d6a2642`" (datadas de 2026-12-12, nenhuma caixa tocada), adendo de
repreparo no topo de `RESULTADO-B11-BIBLIOTECA-RESTANTE.md` (corpo
intacto, registro histórico da prep) e este arquivo. Os números de
suíte dentro do RESULTADO da prep seguem os da base antiga; os do
repreparo são os da seção Provas abaixo.

## Conflitos e resolução

Só `casca.html` conflitou (picks 1 e 3); todo o resto mesclou limpo.
A base nova (`e74e13e` → `d6a2642`) só tinha tocado, nos arquivos da
fatia, o `shim-boot.mjs` (cartão preguiçoso em `gravarNotaCurso` +
sondas de capturas-followup no fim) e o `PARIDADE.md` (correção do
link-confirm + nota de capturas-followup) — hunks distantes dos da
fatia (snapshot/prévia ~1221, `autorizadasBiblioteca` ~2730,
`openDroppedPDF` ~3040, `openSession`/`conversations` ~3390), então
o auto-merge conservou os dois lados nos dois arquivos.

1. **`casca.html` (picks 1 e 3)** — arquivo gerado: nunca editado à
   mão. Em cada pick, restaurei a versão da base do pick
   (`git checkout --ours`) e regenerei com
   `node scripts/gerar-shim-casca.mjs` a partir das fontes mescladas.
   Hashes CSP em cadeia: `2icS…` (base) → `Q7nr…` (pick 1) →
   `BXHk…` (pick 3), 3 ocorrências cada. Conferência da união: o
   regerado mantém as sondas da base (`sondarProvaFimPar/HistPar/
   NotaPar`, `nucleosAgora` do cartão preguiçoso) e ganha a fatia
   (`importarPdfSoltado`, ramo Livre do soltar, embrulho de
   `conversations`, cabeçalho de livros do pick 3); a regeneração
   final é idempotente (`shim inalterado`).
2. **`shim-boot.mjs` / `PARIDADE.md` / `estudo.rs`** — sem conflito.
   Equivalência com a vencedora conferida por diff: arquivos
   próprios (`apoio-shim.mjs`, `livre-materiais.mjs`,
   `livre-metodos.mjs`, `livros-shim.mjs`, `estudo.rs`, teste BIB)
   = 0 linhas de diferença contra `c40aa35`; o diff do `shim-boot`
   é exatamente o acréscimo da base nova (cartão preguiçoso + sondas)
   e o do `PARIDADE.md` é exatamente o diff `e74e13e..d6a2642`
   (link-confirm + capturas-followup) — nada da fatia perdido e
   nada da base pisado. A semântica vencedora do `payloadAtivo`
   (sem argumento, vale o `quadroOpen` lembrado no layout — nunca
   o default errado da perdedora) é a que está na árvore, provada
   pelo teste `BIB-P2-11`.

## Provas (saídas reais desta árvore)

- `npm ci`: ok (45 pacotes, 0 vulnerabilidades).
- `node --test tests/casca-b11-biblioteca-restante.test.mjs`:
  6 pass, 0 fail (BIB-P1-3, BIB-P1-7, BIB-P2-8, BIB-P2-9, BIB-P2-11
  — fábrica e boot).
- `npm test`: 598 pass, 0 fail.
- `npm run verify:fidelidade`: ok — 673 arquivos conferem.
- `npm run check`: ok, 252 arquivos.
- `cargo test` pela trava (`comum/pesado.sh`, target compartilhado,
  log em `/tmp/biblioteca-cargo-test.log`): exit 0 — 191 passed,
  0 failed, 1 ignored, incluindo
  `estudo::testes::chat_library_simbolica_recusa`. A trava estava
  com a fatia capturas-editor quando este wrapper entrou na fila;
  ela terminou, este cargo adquiriu a trava e rodou — nenhuma
  pendência de cargo.

## Limites herdados (sem julgamento novo)

- **DECISÃOs BIB-1..4 seguem pendentes de julgamento da
  orquestradora** — transcritas sem reabrir no
  `RESULTADO-B11-BIBLIOTECA-RESTANTE.md`: BIB-1 (P1-4, promoção
  Livre→matéria, recusa `DECISAO_F19_D3`; visível sim), BIB-2
  (P1-5, gerar PDF de material, recusa `DECISAO_F19_D2`; visível
  sim), BIB-3 (P2-8, restore de layout por conversa na matéria;
  visível sim) e BIB-4 (P2-10, identidade da biblioteca sobre
  `tutor/ses_local_N`; visível não). Nenhuma foi julgada aqui.
- Sem captura nova e sem mudança de caixa: os itens tocados já têm
  dono de par visual no merge (Biblioteca) ou estavam `[x]`/`[~]`
  com dono (Modo livre, D2/D3). `test:janela` não rodado.
- O escopo de `conversations()` na matéria exclui os caminhos dos
  registros livres vivos; sessão alocada pela Livre cuja ficha
  tenha sido apagada voltaria a aparecer (no porte não há curso
  dono no descritor do tutor fake; no fiel há).
- A prévia do índice vem do layout persistido; as listas vivas
  enriquecem da loja do tutor no ato. Sessão livre sem turno nem
  persistência lista prévia vazia — como o fiel.
- O teto de painéis do soltar é `max(2, pdfs.length)`; o fiel usa
  `config().desk.panels.length` (boot sintético monta sempre 2).
- `openSession` na matéria segue o payload da B.3 (existência e
  escopo corrigidos; o restore por sessão é a DECISÃO BIB-3).
- Achados cobertos por branch enfileirada na prep (P0-1
  `exportChat`, P1-2/P2-12 editor P1, P1-6 backup/share R3) seguem
  só marcados — este transplante não os reimplementa nem os perde.
