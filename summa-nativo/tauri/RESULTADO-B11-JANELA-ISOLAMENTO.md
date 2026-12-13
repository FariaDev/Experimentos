# RESULTADO B.11 — Isolamento entre casos da suíte de janela

Base `558a391`, branch `t3/b11-janela-isolamento`, worktree
`/Volumes/Hd 1tb/summa-slices/janela-iso`. Só
`testes-janela/executar.mjs` mudou (499 linhas, REGRAS <500). Nomes de
casos, regiões, asserções e o contrato de saída intactos.

## Causa diagnosticada

No merge GGB-04 a suíte completa deu 8/10 em 4 corridas:
`casca-livre`/`casca-curso` fotografadas em tema escuro com mesa uniforme
(media 22, desvio 0), mas os mesmos casos passavam 2/2 isolados
(`SUMMA_TESTE_SO=casca-livre,casca-curso`: mesa 254/desvio 10-12, barra
252/246). Interferência entre casos em sequência: o fim do caso mandava
SIGTERM/SIGKILL e dormia tempos fixos sem provar a morte, e a foto saía
~1,3 s após a linha de boot — janela de outro caso (instância única) ou
mesa ainda não pintada.

## Mudanças

1. **Morte provada, não presumida** — `aguardarProcessoMorto(pid, prazo,
   rótulo)`: sonda `process.kill(pid, 0)` e `kill(-pid, 0)` a cada
   200 ms até ESRCH nos dois (EPERM conta como vivo); estourado o prazo,
   `FalhaCaso` legível (recebido/esperado). Portão pré-lançamento em
   `principal()`: sem ESRCH do caso anterior (prazo 10 s), o caso nem
   sobe — entra como ✗ nomeado, nenhuma foto alheia.
2. **`matar()` escala sondando** — SIGTERM no grupo com espera de ESRCH
   até 3 s; persistindo, SIGKILL com espera até 5 s. Acabaram os
   `dormir(1500)`/`dormir(400)` como prova de morte.
3. **Casos casca esperam a mesa pintar** — `aguardarMesaPintada(nome)`:
   sonda a região `livre` via `pixels()` em fotos temporárias
   (`<caso>-sonda.png`) até `desvio > 3`, prazo 30 s, erro legível com o
   último desvio. Só então a foto definitiva e as asserções de sempre.

Para caber nas 499 linhas, comentários antigos foram só reescritos mais
curtos e três linhas em branco da classe saíram — nenhuma linha de
lógica ou asserção foi tocada além do descrito.

## Provas (números reais)

Binário snapshot existente (nada compilado):
`~/Library/Caches/summa-nativo/target-tauri/release/bundle/macos/Summa Nativo Tauri.app/Contents/MacOS/summa-nativo-tauri`,
via `SUMMA_TESTE_BIN`. App só pelo harness, com `ambienteIsolado`.

- `npm run check`: sintaxe ok em 251 arquivos.
- Suíte completa, corrida 1: **10/10 em 74,2 s** (exit 0).
  `casca-livre` 16,8 s — livre media=255 desvio=7, barra media=252;
  `casca-curso` 23,2 s — livre media=254 desvio=12, barra media=246.
- Suíte completa, corrida 2 (mesmo binário, logo em seguida):
  **10/10 em 53,8 s** (exit 0). `casca-livre` 12,6 s — livre media=243
  desvio=9, barra media=252; `casca-curso` 5,9 s — livre media=254
  desvio=12, barra media=246.
- Depois das corridas: nenhum processo `summa-nativo-tauri` vivo.
- `npm test` não é prova desta fatia (nenhum arquivo coberto foi
  tocado); a tentativa mostra `ERR_MODULE_NOT_FOUND: @anomaly/tear` —
  esta worktree nunca teve `node_modules`, falha pré-existente de
  ambiente, sem relação com a mudança.

## Limites

- Se o SIGKILL ainda assim não matar em 5 s, o erro legível aparece no
  portão pré-lançamento do caso seguinte (ou, no último caso, o
  processo fica órfão visível no `pgrep` — nunca silenciosamente
  reaproveitado).
- A sonda da mesa fotografada a cada ~1,5 s alonga os casos casca
  (5,9-23,2 s observados); é o custo de fotografar só a mesa pintada.
- Prova viva feita sobre o snapshot atual do cache; o merge deve
  repetir a suíte 2× sobre o binário da sua própria árvore antes de
  declarar o 10/10 estável.
