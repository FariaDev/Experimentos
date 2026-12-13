# RESULTADO B.11 — Repreparo 2 da D29 (transplante sobre `d6a2642`)

Transplante dos 5 commits da prep `t3/b11-d29-rebase-prep` @ `fdcf676`
(sobre a base antiga `caa6f4f`) para a mainline `d6a2642`, na branch
`t3/b11-d29-reprep2` (worktree `d29-reprep2`). A base da sessão `700e56b`
nunca entrou: só os 5 commits abaixo, na ordem. Nenhum app lançado (sem
necessidade: a prova é a suíte npm + leitura das uniões; guarda de
isolamento não exercitada porque nada foi aberto). Nenhuma caixa do
PARIDADE flipada — só notas datadas. `ESTADO.md` intocado. Sem push.

**Veredito:** transplante completo com união base+fatia. Arquivos próprios
da fatia byte-idênticos à prep; os compartilhados (`shim-boot.mjs`,
`lib.rs`, `casca.html`, `PARIDADE.md`) somam as duas bases sem perder nada
de nenhum lado. Suíte npm do repreparo: 610/610, fidelidade 673, check
253. Cargo: pendência declarada (abaixo) — a prova é a suíte do merge.

## Mapa antigo → novo (cherry-pick, mesma ordem e mesmas mensagens)

| # | Prep (`caa6f4f`…) | Repreparo 2 (`d6a2642`…) | Conteúdo |
|---|---|---|---|
| 1 | `f6f8bf1` | `c5aefa9` | atualizador: produtor real do `desk.components` |
| 2 | `8edad3a` | `aa30343` | RESULTADO D29 + nota no PARIDADE |
| 3 | `1298fe2` | `e4ec3e1` | recheck: costura que rejeita + `tag_name` sem `v` |
| 4 | `c45b2e0` | `13ae4d0` | RESULTADO do recheck + nota no PARIDADE |
| 5 | `fdcf676` | `3519a93` | decisões D29: retry único, plist binário, dedup R1/R2/R3 |

Commits extras do repreparo (não existiam na prep):

- `965e24b` — alinhamento de teste (só testes): o teste R12 da base que
  afirmava o stub `{rows:[]}` passa a afirmar o produtor real (detalhe em
  Conflitos). Precedente no mesmo arquivo: alinhamentos D25/R7 e D26/R9 do
  rebase S1; e o commit irmão do reprep2 do Ambitus ("só testes").
- O commit deste RESULTADO — adendos de repreparo 2 nos três RESULTADOs da
  fatia, nota datada no PARIDADE e este arquivo. Os números de suíte dentro
  dos RESULTADOs da prep seguem os da base antiga (registro histórico); os
  do repreparo são os da seção Provas abaixo.

## Conflitos e resolução

Só dois arquivos conflitaram; todo o resto mesclou limpo (inclusive
`lib.rs`: a base nova ganhou `desklog::casca_abrir_caminho` no meio da
lista de comandos e a fatia anexou os 4 `sobre::*` no fim — auto-merge
conservou os dois).

1. **`casca-real/shim-boot.mjs` (pick 1, 2 trechos)** — a base nova tinha
   o stub do followup R12 (`components` → `{rows:[]}` logado, vizinhos
   `openXournal` real e `phone*` D23) e a fatia substitui o stub pelo
   produtor real. Resolução = união: o stub virou
   `components: componentesAtualizador.components` (comportamento da
   fatia) e todo o resto do followup ficou (a fábrica do atualizador
   entrou ao lado de `snapshotPhoneDesligado`, sem remover nenhum dos
   dois). Os flips `usesSystemNode: true → false` (3 payloads, regra
   #148) mesclaram limpos.
2. **`casca.html` (picks 1, 3 e 5)** — arquivo gerado: nunca editado à
   mão. Em cada pick, restaurei a versão da base (`git checkout --ours`)
   e regenerei com `node scripts/gerar-shim-casca.mjs` a partir das
   fontes mescladas. Conferência da união: o diff do regerado contra
   `d6a2642` só remove a meta CSP, os três `usesSystemNode: true` e o
   stub do followup — exatamente as trocas da fatia sobre a base; o
   módulo `atualizador-componentes-shim.mjs` entra em `MODULOS_EMBUTIDOS`
   sem remover nenhum módulo da base nova. Hashes CSP em cadeia:
   `2icS… → 0hzj…` (pick 1), `→ obTF…` (pick 3), `→ ixhP…` (pick 5),
   3 ocorrências cada.
3. **`PARIDADE.md` (picks 2, 4, 5)** — auto-merge limpo nas três notas da
   fatia (a nota de capturas-followup da base nova ficou intacta acima).
   Diff total contra `d6a2642`: só inserções (31 linhas antes dos adendos
   deste commit); os `[~]` do diff são prosa das notas — nenhuma caixa
   tocada.
4. **Teste stale da base (não é conflito de merge)** — `npm test` acusou
   1 vermelho: `components: stub nomeado com a forma fiel {rows:[]}` em
   `tests/casca-r12-followup.test.mjs:152`, que afirmava o stub que esta
   fatia substitui. Alinhado à ponte real no commit `965e24b` (só testes):
   afirma as linhas do bundle (`opencode`, `xournal`), a forma fiel das
   linhas, `canUpdate: false`, degradação `unknown` com o invoke fakeado
   sem os comandos do atualizador, e o log `REAL desk.components` —
   nunca o stub, como nos alinhamentos D25/R7 e D26/R9 do mesmo arquivo.

Verificação de equivalência com a prep: `git diff` prep→repreparo nos
arquivos próprios da fatia (`atualizador-componentes-shim.mjs`, `sobre.rs`,
`config-metodos`, `gerar-shim-casca.mjs`, testes D29, três RESULTADOs) =
**0 linhas**. Nos compartilhados, o diff contra a prep é só o que a base
nova já tinha (followup R12/S1 + capturas-followup). Totais contra
`d6a2642`: 2555 inserções (as mesmas da prep) e 18 deleções (6 a mais que
as 12 da prep: o corpo do stub do followup removido e a linha CSP).

## Provas (saídas reais, `summa-nativo/tauri/`)

- `npm ci` → `EXIT=0`.
- `node --test tests/casca-b11-updater-componentes.test.mjs` → **18/18**
  (os 14 da D29 + 3 do recheck + 1 da dedup, intactos).
- `npm test` antes do alinhamento → 609/610 (1 falha: o teste stale da
  base, acima); depois do commit `965e24b` → **610 pass / 0 fail**,
  `EXIT=0`.
- `npm run verify:fidelidade` → ok, **673 arquivos** conferem com
  `desk/src` v1.5.3, `EXIT=0` (renderer byte-intocado, como na prep).
- `npm run check` → sintaxe ok em **253 arquivos**, `EXIT=0` (a base nova
  tem mais arquivos que os 212 da base da prep).
- **Cargo — pendência declarada.** Tentativa única pela trava, comando
  da tarefa (`CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri`,
  `CARGO_INCREMENTAL=0`, saída em `/tmp/d29-cargo-test.log`): enfileirou
  na trava congestionada e não terminou em tempo razoável (> 5 min de
  espera + o restante desta sessão de documentação). Não repetida, sem
  loop, nenhum processo de outra fatia tocado. A prova do cargo é a
  suíte do merge do orquestrador; o código Rust transplantado é
  byte-idêntico ao da prep (`sobre.rs` com diff 0), onde a suíte fecha
  139+1 (`RESULTADO-B11-D29-DECISOES.md`).

## Limites herdados da prep (inalterados pelo transplante)

- **D29.7 segue `[~]` do Lucas:** endpoint/chave reais do atualizador
  assinado e default-on não decididos; nada inventado, feature
  `atualizador` segue desligada por padrão. O item do atualizador no
  PARIDADE continua `[~]` — as notas só registram.
- **Sem par visual do Sobre** (claro/escuro × pt/en com as linhas reais):
  nenhuma GUI aberta nas três fatias (D29.8); dono é a fatia de capturas.
- **OpenCode fora do PATH** não é detectado (sem prime por mtime da fiel);
  a linha diz "Não está instalado." mesmo havendo OpenCode fora do PATH
  do app (D29.3/D29.7). Tutor real segue transferência.
- **Retry fora dos três formatos HTTP-date** da RFC 9110 não retenta
  (a fiel, via `Date.parse`, aceitaria); custo aceito e nomeado nas
  DECISÃOs. Espera do retry é `thread::sleep` ≤ 3 s no caminho de falha
  do clique manual.
- **Plist binário** além do dict do topo com string ASCII/UTF-16BE devolve
  vazio (versão desconhecida); caso real é config exótico (o `.app`
  distribuído traz plist XML).
- **Windows/Linux:** alvo padrão, ramo plist e `<alvo> --version` fora do
  macOS seguem verificação final; `platform: 'darwin'` fixo na fiação é
  convenção da fatia. Rede real do GitHub não exercida (loopback + fakes).
- **Cache da última do Xournal++ na webview:** limpar os dados do app
  volta o "anteriormente conferido" a desconhecido até o próximo clique.
