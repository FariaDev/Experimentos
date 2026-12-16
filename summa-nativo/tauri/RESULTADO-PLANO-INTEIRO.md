# RESULTADO — Plano de estudo: tela inteira fiel×porte (plano-inteiro)

Branch `t3/plano-inteiro` (base `f87b80f`). Item 8 da PARIDADE
(**Plano de estudo, revisões agendadas**) segue `[~]` — este
documento não marca `[x]`; `PARIDADE.md`, `ESTADO.md` e
`DEVIN.md` intocados, como manda o pedido. Fecha só com revisão
e merge do Duet.

## Progresso (datado)

- 2026-12-15 22:48–23:06 — Leitura do pedido, das regras comuns,
  de `REGRAS.md`, do `RESULTADO-CLASSIFICA-CAIXA.md`, do
  `RESULTADO-ABA-LIVROS.md` (método do par travado) e dos
  harnesses `capturar-153-b7.mjs`/`provar-tauri-b7.mjs`/
  estruturais. `study-plan.css` e `study-plan-view.mjs` do porte
  são idênticos aos da fiel (diff vazio): toda divergência é de
  métrica de motor ou de host/shim.
- 2026-12-15 23:03–23:08 — Build do `.app` da base pela trava
  (22:57, md5 `e8498379…`); semente sintética gerada numa base
  própria (`plano-inteiro-prova`, livro `a506f3df…`); par
  **antes** capturado nos dois temas: 49 falhas por tema,
  268×268 linhas, locale pt-BR nos quatro despejos.
- 2026-12-15 23:10–23:32 — Diagnóstico e correções: override de
  line-height da seção Provas no shim (teste vermelho→verde),
  cursor fora da janela no harness do porte (some o hover do
  gatilho), rótulo data/hora da sessão nova no shim do tutor
  fake (teste vermelho→verde; 1 assertiva existente atualizada
  no contrato novo). Rebuild pela trava; a primeira recaptura
  `depois` pegou o bundle da fatia paralela no
  `CARGO_TARGET_DIR` compartilhado e entrou como inválida —
  refeita após copiar o bundle certo e confirmar pelo log
  (`planoLineHeight` aplicado) e pelo rótulo da sessão.
- 2026-12-15 23:43–23:45 — Par **depois** recapturado nos dois
  temas na mesma noite: **0 CAIXA, 0 TEXTO nos dois temas**;
  restam 30 falhas por tema decompostas abaixo (27 ESTILO da
  checkbox customizada + 1 ATTR de minuto de parede da sessão
  + 1 ESTILO do placeholder do host do composer + 1 ESTILO de
  serialização `oklab`).
- 2026-12-15 23:46–23:47 — Gates finais, hash da casca 3×,
  limpeza da base de prova (49 MB removidos; nenhum app/
  `opencode serve` meu vivo), `df` final. Commit local abaixo.

Os builds rodaram pela trava `comum/pesado.sh` via
`scripts/build-macos-assinado.sh`, com o `.app` copiado para a
base própria desta fatia (nunca em `/Applications`). O
`CARGO_TARGET_DIR` compartilhado é disputado pelas fatias
paralelas: um bundle intermediário foi sobrescrito no meio da
recaptura e a cópia foi refeita conferindo md5 e o log de boot.

## Método

O das recapturas da varredura e da aba-livros:

- **Fiel 1.5.3** do fonte só-leitura
  (`/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153`) via
  `scripts/capturar-153-b7.mjs` (CDP; o passo do Plano ganhou o
  despejo opt-in `ESTRUTURA_SAIDA_PLANO` com trava de estado
  `"Plano de estudo"` e recusa de locale ≠ pt-BR — o harness
  antigo só fotografava o Plano, sem despejo).
- **Porte** via `scripts/provar-tauri-b7.mjs plano <tema>` com
  a sonda `SUMMA_NATIVO_LADO_PROVA=estrutura` (canal
  `sonda-estrutura.kept.json`, decodificado por
  `estrutural-do-log.mjs`, locale pt-BR recusado se ≠pt).
- **Comparador**: `scripts/estrutural-comparar.mjs`, página
  inteira sem escopo, tolerância de 1 px (toda linha `CAIXA`
  publicada já passou do corte; critério do Lucas).
- **Viewport casado**: bounds 1100×700 dos dois lados (fiel
  `desk.bounds`, porte `janela-limites.json`); fotos da janela
  2200×1400 (retina), abertas e conferidas. Despejos de
  **268 linhas dos dois lados, nos dois temas, antes e
  depois**.
- **Semente (sintética, a mesma dos dois lados)**: gerada pelo
  porte numa base própria fora do cache compartilhado
  (`~/Library/Caches/summa-nativo/plano-inteiro-prova`,
  removida ao fim): livro sintético `a506f3df…` (12 páginas),
  `review.json`/`review-schedule.json` semeados pelo shim de
  estudo (`due` 20802/20803/20805), plano B.7 dos dois lados
  (3 tarefas, notas, 1 prova em hoje+3 = 18/12/2026). Cada
  corrida do porte usou uma cópia-snapshot (`semente-claro`/
  `semente-escuro`); a fiel copiou `livros/` + lojas para o
  seu runtime. Nas corridas `depois` o snapshot também perdeu
  o `tutor-sessoes.json` da semente, para a sessão do tutor
  nascer no boot com o rótulo novo — a loja antiga guardava
  `"Conversa 1"` de antes da correção.
- **Fora das caixas**: nenhum dado real — todo lançamento por
  `scripts/isolamento-captura.mjs` (`lancarAppIsolado`, bases
  temporárias, matéria `Estudo (B.1)` conferida nos dois
  lados, pt-BR forçado por processo nos dois lados).

## Estado capturado (representativo)

Popover **Plano de estudo** aberto sobre o fundo **Caderno**
(fluxo Livros → Caderno → Plano dos dois harnesses):

- título + contador `1 de 3`;
- tarefa 1 **marcada e riscada** (`Ler o capítulo 1 do livro
  sintético`), tarefa 2 **desmarcada e destacada como agora**
  (`Fazer o exercício 1.2 (f(3))`, faixa lateral + fundo),
  tarefa 3 desmarcada (`Revisar limites e continuidade`);
- `+ Nova tarefa`; **Observações** preenchidas (`Plano
  sintético da prova B.7.`);
- **Provas**: `Simulado sintético B.7` com data `18/12/2026`,
  ferramentas de editar/remover e ofertas (`Montar plano para
  a prova`, `Pedir simulado`, `Rodada sem dicas`);
- gatilho na barra: `Plano · agora: Fazer o exercício 1.2 …`;
- fundo Caderno: `Para hoje 1 de 1`, card `Qual é a derivada
  de x^2?` com tentativa `2x` e os quatro graus com retorno
  (`Volta amanhã`/`Volta em 2 dias`/`Volta em 3 dias`), lista
  de próximos, e o lateral do tutor com o botão da sessão.

**Estado vazio/desligado não capturado (lacuna, não omissão
silenciosa)**: o convite `.study-plan-empty` só aparece com
zero tarefas, e o porte repõe o plano sintético sempre que o
plano está vazio (`semearPlanoSeVazio`, DECISÃO B.7 nº 8) —
o vazio puro não é um estado alcançável no porte sem apagar
a semeadura de prova, que é comportamento de produto já
decidido. Um par de vazio exigiria semear nos dois lados um
plano sem tarefas mas com notas/provas; fica como lacuna
registrada para a revisão do Duet, sem máscara.

## Antes × depois (por tema)

Relatórios completos em `capturas-plano-inteiro/`:
`plano-<tema>-estrutural-antes.txt` e
`plano-<tema>-estrutural-depois.txt` (contagens recontadas dos
arquivos; `resumo.json` no mesmo diretório).

| tema | etapa | linhas | falhas | CAIXA | TEXTO | ATTR | ESTILO |
|---|---|---|---|---|---|---|---|
| claro | antes | 268×268 | 49 | 6 | 1 | 1 | 41 |
| escuro | antes | 268×268 | 49 | 6 | 1 | 1 | 41 |
| claro | depois | 268×268 | 30 | **0** | **0** | 1 | 29 |
| escuro | depois | 268×268 | 30 | **0** | **0** | 1 | 29 |

Composição do **antes** (idêntica nos dois temas): 12 ESTILO
de `:hover` do gatilho do Plano (artefato de harness: o clique
HID do porte larga o cursor sobre o gatilho; a fiel clica por
CDP sem hover), 27 ESTILO da checkbox customizada (abaixo),
3 CAIXA `dy=2` dos ícones de editar/remover da prova, 5 da
sessão do tutor no fundo (1 TEXTO + 1 ATTR + 3 CAIXA do nome
`Conversa 1` × `Sessão de 15/12, HH:MM`), 1 ESTILO do
`::placeholder` do host `summa-composer` e 1 ESTILO de
serialização `oklab` — esses dois já estavam no antes e
seguem no depois.

Composição do **depois** (idêntica nos dois temas): 27 ESTILO
da checkbox (DECISÃO abaixo) + 1 ATTR do minuto de parede da
sessão (`23:24` × `23:43` no claro, `23:43` × `23:45` no
escuro — cada lado carimba `started` no seu boot; o TEXTO é
normalizado para `<HORA>` pelo comparador, o `aria-label`
não) + 1 ESTILO do placeholder do host + 1 ESTILO `oklab`.
**Zero CAIXA >1 px e zero TEXTO na tela inteira, zero
FALTA/SOBRA/ERROVISIVEL nos dois temas.**

## Causa e correção

### 1. Ícones da prova 2 px acima — line-height da seção Provas

Medição nos despejos: o título `Provas` (11px) mede h15 na
fiel × h14 no porte; nome e data da prova (12px) medem h16 ×
h15. Sem `line-height` declarado na fiel, o `normal` difere
por motor (mesma família da fatia altura-linha) e a fileira
da prova sobe 1 px no porte — os rects dos `path` internos
dos ícones de 14px arredondam para `dy=2` (3 CAIXA publicados;
button/span ficaram em `dy=1`, dentro da tolerância).
Correção no shim (`aplicarEstiloPlanoLineHeight`,
`casca-real/shim-boot.mjs:1453`, chamada no boot em
`:4009`): `line-height:15px` no `h3` e `16px` em
`.study-plan-exam-name`/`.study-plan-exam time` — só os três
valores medidos, só nas classes da seção. Depois: nenhum
CAIXA na seção nos dois temas.

### 2. Nome da sessão do tutor no fundo — rótulo inventado

O cabeçalho do lateral mostrava `Conversa 1` no porte ×
`Sessão de 15/12, HH:MM` na fiel (TEXTO + ATTR + 3 CAIXA de
largura/posição do chevron). O renderer é idêntico nos dois
lados (`session-labels.mjs`: prefixo `DD/MM, HH:MM` no rótulo
é lido como data e, sem assunto, o núcleo mostra
`"Sessão de <data, hora>"` a partir de `started`); quem
divergia era o host: a fiel grava o prefixo de data/hora no
rótulo e o porte gravava `Conversa ${counter+1}`. Correção no
shim (`novaDescricao`, `casca-real/apoio-shim.mjs:451`, rótulo
em `:458`): a sessão nova nasce com o rótulo `DD/MM, HH:MM`
local e `started` do mesmo instante — vale para o tutor fake
e para o título enviado ao servidor no tutor real (mesma
variável). Depois: TEXTO e CAIXA zerados; resta 1 ATTR por
tema só pelo minuto de parede em que cada boot carimbou a
sua sessão (as corridas não são simultâneas).

### 3. Hover do gatilho na foto e no despejo — harness

O clique HID do cenário `plano` largava o cursor sobre o
gatilho: a foto do porte saía com o fundo de hover e, na
primeira tentativa de correção, o despejo saía com hover e a
foto sem (a sonda de estrutura armava nos 2,5 s de DOM quieto
antes de o `moveabs` cair). Correção no harness
(`scripts/provar-tauri-b7.mjs:266`): o cursor sai da janela
para a direita **800 ms depois do clique**, antes da janela
de quieto da sonda, e a foto vem depois — foto e despejo
mostram o gatilho em repouso como na fiel (`mouseExited`
limpa o `:hover` do WebKit; pixel do fundo do gatilho
conferido nas duas fotos: branco nos dois lados).

### 4. Despejo da fiel no Plano — harness

`capturar-153-b7.mjs:422` ganhou o despejo opt-in
`ESTRUTURA_SAIDA_PLANO` logo após a foto do Plano (mesmo
padrão de Livros/Tinta, com trava de estado e recusa de
locale ≠ pt-BR). Sem isso o Plano só tinha prova por PNG —
foi o buraco que deixou o item 8 sem par estrutural desde a
varredura.

## Residuais honestos (DECISÃO)

Os 30 por tema do depois não são todos da mesma natureza;
nenhum foi mascarado (sem normalização nova no comparador,
sem regra cosmética de estilo computado):

- **27 ESTILO da checkbox do Plano — DECISÃO (pintura
  externa × pintura interna de UA).** A fiel não tem regra de
  autor para a caixa além de `accent-color`: o Chromium pinta
  a caixa de 14px quadrada internamente e o estilo computado
  exporta fundo transparente, borda `0px/none`, raio `0px` e
  `appearance:auto`. No WebKit a pintura nativa é squircle,
  então o porte já redesenhava a caixa com
  `appearance:none` (fatia comparador-erro-raio-2, medida por
  pixels, `aplicarEstiloCheckboxPlano`): o computado diverge
  por construção — fundo/borda/raio são a pintura externa.
  Igualar o computado (`appearance:auto`, sem borda/fundo)
  reintroduz o squircle e quebra a paridade de pixels.
  Prova visual: recortes ampliados 6× da caixa marcada em
  `capturas-plano-inteiro/crop-checkbox-{fiel,porte}-antes-
  {claro,escuro}.png` — mesma caixa escura de ~28 device px e
  marca. As caixas (rect) da checkbox são iguais a ≤1 px nos
  dois temas (só o estilo computado diverge). Esta fatia não
  muda o override já aprovado; registra o custo.
- **1 ATTR do minuto da sessão — relógio de parede.** Cada
  lado carimba `started` no próprio boot (fiel na semeadura,
  porte no connect) e as corridas são sequenciais; o
  `aria-label` carrega `HH:MM` sem normalização. Congelar
  relógio exigiria pré-sear `started` nos dois hosts — fora
  do escopo do Plano e do padrão das demais recapturas (o
  TEXTO do mesmo botão já é normalizado para `<HORA>`).
- **1 ESTILO `::placeholder-color` do host
  `summa-composer` — motor.** O pseudoelemento medido é o do
  elemento host (não é campo; o placeholder que pinta é o do
  `textarea` interno, com regra própria `var(--faint)` igual
  dos dois lados desde o fix `dcef461`): o Chromium devolve a
  cor herdada do host e o WebKit devolve o cinza padrão de
  placeholder. Declarar cor no pseudo do host só para
  maquiar o computado foi recusado.
- **1 ESTILO `oklab` — motor de serialização.** Mesma cor
  (`0.309184 … / 0.11` × `0.309186 0 0 / 0.11` no claro;
  idem no escuro), outra grafia de casas decimais — a mesma
  classe aceita como motor no par do setup-virgem da
  varredura G4.

## Testes e gates (saídas reais)

Novos testes (vermelho→verde observados nas duas correções de
produto):

```
# line-height da seção Provas (tests/casca-estrutural.test.mjs:306)
✖ plano inteiro: line-height da seção Provas repõe os 15px/16px medidos na fiel (ícones dy=2)
  AssertionError: guarda de idempotência presente (shim-plano-line-height)
→ após o override no shim + casca pelo gerador: ✔ pass 1

# rótulo da sessão (tests/casca-tutor.test.mjs:247)
✖ sessão nova do tutor fake nasce com o rótulo data/hora do host fiel
  AssertionError [ERR_ASSERTION]: prefixo DD/MM, HH:MM …
→ após o rótulo em novaDescricao: suíte do tutor 18/18
  (1 assertiva existente atualizada no contrato novo:
   títulos do POST /api/session no tutor real passam a ser o
   prefixo data/hora, não mais 'Conversa 1'/'Conversa 2' —
   tests/casca-tutor.test.mjs:368)
```

Bateria adjacente completa (estudo, estrutural, webkit-controls,
altura-linha, shim, shim-bloco, matérias-2px, paleta-caixa,
tutor ×4, r2-biblioteca, exportchat, retomada ×2,
leitor-conversas):

```
node --test tests/casca-estudo.test.mjs tests/casca-estrutural.test.mjs \
  tests/casca-webkit-controls.test.mjs tests/casca-altura-linha.test.mjs \
  tests/casca-shim-bloco.test.mjs tests/casca-shim.test.mjs \
  tests/casca-materias-2px.test.mjs tests/casca-paleta-caixa.test.mjs \
  tests/casca-tutor.test.mjs tests/casca-tutor-b11.test.mjs \
  tests/casca-tutor-b8.test.mjs tests/casca-tutor-bolhas.test.mjs \
  tests/casca-b11-r2-biblioteca.test.mjs tests/casca-b11-exportchat.test.mjs \
  tests/casca-retomada-legada.test.mjs \
  tests/casca-retomada-sidechat-legado.test.mjs \
  tests/casca-leitor-conversas.test.mjs
ℹ tests 175  ℹ pass 175  ℹ fail 0

npm run check            → check: sintaxe ok em 340 arquivos.
npm run verify:fidelidade → ok — 673 arquivos conferem com desk/src v1.5.3
node scripts/gerar-shim-casca.mjs ×3 → sha256 casca.html idêntico:
  e7cb6939604a811d238d1c14be54059effae80cd58064e434d502c80b10ad0bf
  (CSP sha256-Nkvx5DVtwTJqbM/jeWuoZguEE+HX9p4ivbmDSvbCYfE=)
```

Nenhum Rust foi tocado (só JS/CSS da casca e harnesses): sem
suíte Rust nesta fatia, como na aba-livros. Baseline antes
das correções: as mesmas suítes de estudo/estrutural/webkit/
altura já estavam verdes (76/76 na primeira rodada).

## Lacunas e não verificado

- Estado vazio puro do Plano não capturado (DECISÃO B.7 nº 8
  repõe o plano no porte; ver seção de estados).
- Os 30 residuais por tema acima: 27 ESTILO de checkbox
  (DECISÃO de pintura), 1 ATTR de minuto de parede, 2 ESTILO
  de motor (placeholder do host, `oklab`). **0 CAIXA >1 px e
  0 TEXTO nos dois temas** — a meta de caixas do pedido está
  cumprida; o zero absoluto de falhas esbarra nas quatro
  causas registradas, nenhuma mascarável sem quebrar a
  paridade de pixels ou inventar dado.
- A captura `depois` do claro reusou o despejo da fiel das
  23:24 com o porte recapturado às 23:43 (mesma noite, mesma
  prova `18/12/2026` e mesmos rótulos relativos dos dois
  lados — conferido no relatório: zero TEXTO). O escuro foi
  fiel+porte colados (23:43–23:45).
- Teste de regressão novo cobre o shim por contrato de fonte
  (padrão das suítes irmãs) e o rótulo por comportamento
  (`desk.connect`); a prova de caixa é o par estrutural
  travado, não um teste unitário de layout.

## Arquivos

- `casca-real/shim-boot.mjs` — `aplicarEstiloPlanoLineHeight`
  (`:1453`) + chamada no boot (`:4009`).
- `casca-real/apoio-shim.mjs` — rótulo data/hora em
  `novaDescricao` (`:451`, rótulo em `:458`).
- `casca.html` — só pelo gerador (hash acima).
- `scripts/capturar-153-b7.mjs` — despejo `ESTRUTURA_SAIDA_PLANO`
  (`:422`).
- `scripts/provar-tauri-b7.mjs` — cursor fora da janela antes
  da sonda no cenário `plano` (`:266`).
- `tests/casca-estrutural.test.mjs` — teste do override
  (`:306`); `tests/casca-tutor.test.mjs` — teste do rótulo
  (`:247`) + assertiva do título no servidor (`:368`).
- `capturas-plano-inteiro/` — despejos antes/depois ×2 temas,
  PNGs, relatórios estruturais, logs, recortes da checkbox e
  `resumo.json` (33 arquivos).
- Nada em `casca-real/src` (CSS/view fiéis idênticos à
  fiel), nada em Rust, nada em ESTADO/PARIDADE/DEVIN.

## Commit e disco

- Commit local do código+testes+harnesses+capturas:
  `282d6af` (este RESULTADO vai no commit seguinte, como no
  precedente da aba-livros; sem push, sem trailer).
- Limpeza: base própria `plano-inteiro-prova` removida
  (49 MB); nenhum processo de app/fiel meu vivo ao fim
  (conferido por cmdline; os `opencode serve` da máquina são
  de outras fatias e ficaram intocados); `.app` nunca em
  `/Applications`.
- Disco final: `df -k /` → 42.109.180 KiB livres
  (≥ 28.311.896 KiB exigidos; ponto de partida 43.303.816
  KiB, carga 1–4 durante a fatia).
