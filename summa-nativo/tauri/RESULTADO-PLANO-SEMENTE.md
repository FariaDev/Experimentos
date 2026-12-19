# RESULTADO — semente B.7 do Plano × pares `[x]` do PARIDADE (parte 2 de 3)

16/12/2026. Branch `t3/plano-lacunas`, HEAD `606df54e56c5623bbc2d3ccad2fdc628774bab91`.
Tarefa de leitura (sem build, sem mudança de código, `ESTADO.md`/`PARIDADE.md`
intocados). Branch analisada: `origin/t3/opencode-catalogo` (merge-base
`7efcf683`; `606df54e` é o único commit a mais da worktree e não altera as
linhas da semente do plano — conferido por diff). Os caminhos abaixo são
relativos a `summa-nativo/tauri/`, salvo `PARIDADE.md` (`summa-nativo/fase-1/`).

Legenda das classes: **A** = não depende da semente (inclui semente sintética
própria igual dos dois lados); **B** = a captura usou a semente B.7 e precisa
recaptura na base sem semente (seja porque o par quebra sem ela, porque o lado
da fiel copia o plano, ou porque a foto/estado publicado carrega a semente que
some/muda); **C** = não dá para saber (não houve caso C).

## 1. O que a semente injeta (fase-1 × diff do `opencode-catalogo`)

**Na base (`HEAD`; linhas iguais em `7efcf683`):**

- `enriquecerB7` chama `semearPlanoSeVazio` (`casca-real/shim-boot.mjs:3746-3747`;
  o legado `dadosIniciais` chama em `:571`). `semearPlanoSeVazio`
  (`shim-boot.mjs:511-520`) só age quando `studyPlan` está ausente ou vazio
  (sem `tasks`, sem `notes` e sem `exams`): injeta `obterEstudoB7().planoSemeado()`.
- `planoSemeado` (`casca-real/estudo-shim.mjs:2017-2035`, exposto em `:2104`):
  3 tarefas (`tarefa-b7-1` marcada, `tarefa-b7-2` "Fazer o exercício 1.2
  (f(3))" desmarcada, `tarefa-b7-3` "Revisar limites e continuidade"
  desmarcada), `notes: 'Plano sintético da prova B.7.'` e 1 prova
  `prova-b7-1` `Simulado sintético B.7` para hoje+3 dias (data local).
- `enriquecerB7` também injeta `dados.review` lido da loja
  (`lerItensReview`, `shim-boot.mjs:3749-3757`) e `dados.cards` (`cardList`,
  `:3758-3760`); isso não é semente sintética, é leitura do disco.
- A semente sintética de revisão é outro mecanismo: `semearRevisao`
  (`estudo-shim.mjs:853-883`) roda em `studyReviewToday` (`:899-900`) quando
  `sementeDeProvaAtiva()` (`= sementeDeProvaB7`, `shim-boot.mjs:2688-2692`:
  `tutorFake === true || medir === true`) e a loja está vazia; cria 3 itens
  (a primeira vence hoje; as outras amanhã e em 3 dias) e o selo `Caderno 1`.
  A semente de notas sintéticas (`semearNotas`, `estudo-shim.mjs:405-408`) usa
  a mesma guarda.
- Efeito visível: gatilho `Plano · agora: Fazer o exercício 1.2 (f(3))`,
  popover do Plano com as 3 tarefas/nota/prova, selo `Caderno 1` e, com o
  Contexto aberto e tutor fake, o aviso `Simulado sintético B.7 de <matéria>
  em 3 dias · N revisão(ões) vencida(s)`.

**No diff `7efcf683..origin/t3/opencode-catalogo`:**

- `casca-real/estudo-shim.mjs`: removido `planoSemeado` (base `:2017-2035`) e
  sua exposição (`:2104`).
- `casca-real/shim-boot.mjs`: removidos `semearPlanoSeVazio` (`:507-520`) e as
  duas chamadas (`:571` e `:3747`); no lugar ficou o comentário "O plano
  semeado da prova B.7 saiu (opencode-catalogo): a fiel nasce com o plano
  vazio e o gatilho mostra só 'Plano'..." (`origin/t3/opencode-catalogo:summa-nativo/tauri/casca-real/shim-boot.mjs:507-509`).
  `enriquecerB7` no branch mantém `dados.review` e `dados.cards` (branch
  `:3777-3792`); só a linha do plano saiu.
- `casca-real/apoio-shim.mjs`: o diff não toca semente — só troca o rótulo da
  sessão por `rotuloDataHoraTutor` e devolve cedo no boot da Livre
  (`alocarCaminho`).
- **Ponto que não bate com o texto do pedido (registrado, não bloqueou a
  análise):** o branch remove **só a semente do plano** (`planoSemeado` /
  `semearPlanoSeVazio`). `semearRevisao` continua no branch
  (`origin/t3/opencode-catalogo:.../estudo-shim.mjs:853-883`, chamada em
  `studyReviewToday`), e `enriquecerB7` continua injetando `dados.review` e
  `dados.cards`. Assim, pares cuja revisão é semeada pelo próprio shim
  (`Caderno 1`) não mudam com este branch; só o Plano (e o aviso de prova que
  depende dele) muda.

## 2. Tabela — itens/pares `[x]` (e o `[~]` do Plano como referência)

| Item (PARIDADE.md) | Captura / par (a captura usou semente?) | Evidência (arquivo:linha) | Classe |
|---|---|---|---|
| `[x]` Menu nativo do SO e atalhos (B.9) (`PARIDADE.md:55-121`; nota R5MENU `:78-90`) | `capturas-prova-b11r5menu/*` (`capturar-153-b11r5menu.mjs` × `provar-tauri-b11r5menu.mjs`). **Sim, só no porte**: "Plan · now: Fazer o exercício 1.2 (f(3))" da semente do planner; fiel sem plano | `RESULTADO-B11-CAPTURAS-R5MENU.md:95-100` ("diferenças de semente dos dois lados... selo 1 no Notebook e o texto 'Plan · now: Fazer o exercício 1.2 (f(3))' da semente sintética do planner"; par é menu/locale). Sem dependência do menu; o resíduo sai quando o plano não é semeado | **B** (foto com resíduo da semente no porte; recapturar na base sem semente para foto limpa) |
| `[x]` Seleção de texto e tinta (`PARIDADE.md:185-204`) | `capturas-prova-b11sel/*` (`capturar-153-b11sel.mjs` × `provar-tauri-b11sel.mjs`). **Sim, só no porte**: fiel e porte nascem sem `studyPlan`; o boot do porte semeia o plano B.7. PNG `tauri-claro-antes.png` mostra `Plano · agora: Fazer o exercício 1.2 (f(3))` e selo `Caderno 1`; `153-claro-antes.png` mostra `Plano` seco | Fiel sem `studyPlan`: `scripts/capturar-153-b11sel.mjs:83-98`; porte sem `studyPlan`: `scripts/provar-tauri-b11sel.mjs:59-67` → `shim-boot.mjs:3747,511-520`; fotos `capturas-prova-b11sel/{153,tauri}-claro-antes.png`; resultado só cita o cabeçalho `Conversa 1`: `RESULTADO-B11-RECAPTURA-SELECAO.md:36-39`; supressão só de `pdf-notes`: `RESULTADO-B11-FATIA-SELECAO.md:165-169` | **B** (captura usou semente no porte; recapturar na base sem semente; o comportamento provado não depende dela) |
| `[x]` Anexos do envio / `attachChatPDF` (`PARIDADE.md:274-298`) | `capturas-prova-b11attach/*` (`capturar-153-b11attach.mjs` × `provar-tauri-b11attach.mjs`). **Não depende**: porte usa semente própria de mesa limpa (uma tarefa vazia marcada, sem "agora", revisão +30 dias), que bloqueia o B.7; fiel nasce com `desk.json` sem `studyPlan` e renderiza limpa | Porte: `scripts/provar-tauri-b11attach.mjs:104-109`; `scripts/semente-mesa-limpa.mjs:18-29,39-42`; fiel: `scripts/capturar-153-b11attach.mjs:199-205` (sem `studyPlan`) | **A** |
| `[x]` Biblioteca de conversas, retomar, exportar conversa (`PARIDADE.md:299-369`) | Par final `capturas-prova-b11exportwhere/*` (`capturar-153-exportwhere.mjs` × `provar-tauri-exportwhere.mjs`). **Não depende**: mesa limpa própria igual dos dois lados (plano só marcado, revisão futura); o par antigo `capturas-prova-b11*` de export tinha resíduo e foi refeito | `scripts/provar-tauri-exportwhere.mjs:6-8,132-136`; `scripts/capturar-153-exportwhere.mjs:101-129`; `RESULTADO-B11-EXPORT-WHERE.md:16,23-31,72-74`; resíduo antigo: `RESULTADO-B11-CAPTURAS-PORTE.md:108-117` | **A** |
| `[x]` Sidechat e passividade (inclui DECISÃO B.11 nº 28, rodada/prova sem dicas) (`PARIDADE.md:392-447`, `:1817-1825`) | `capturas/*b11f5*`, `*b11f8*`, `capturas-prova-b11f10/*`. **Sim, só no porte** (`b11f5`/`b11f8`/`b11f10`): porte copia a `virgem`/template B.7 e semeia o plano; fiel nasce sem `studyPlan`. No par `b11f10` a foto do porte mostra `Plano · agora: Fazer o exercício 1.2 (f(3))`, selo `Caderno 1` e `Simulado sintético B.7 de Cálculo ILucas em 3 dias · 1 revisão vencida`; a fiel mostra só `Plano`. `par-fatia13-solta-*` usa mesa limpa própria (`provar-tauri-r3par.mjs:179`) e não depende | `provar-tauri-b11f5.mjs:96-104` (copia `VIRGEM`) × `capturar-153-b11f5.mjs:61-97` (sem `studyPlan`); `provar-tauri-b11f8.mjs:119-127` (estado sem `studyPlan`) × `capturar-153-b11f8.mjs:79-98` (sem `studyPlan`); `provar-tauri-b11f10.mjs:33,57-73` (copia template da fatia 8) × `capturar-153-b11f10.mjs:69-86`; PNGs `capturas-prova-b11f10/casca-b11f10-rodada-travada-claro.png` × `153-b11f10-rodada-travada-claro.png`; `RESULTADO-B11-FATIA10.md:136-146` ("sobre a semente da fatia 8"); `RESULTADO-VARREDURA-G3.md:180-181` (cabeçalho fiel seco × porte semeado), `:231-237` (pede alinhar plano/selo na recaptura completa) | **B** para `b11f5`/`b11f8`/`b11f10` (captura usou semente no porte; recapturar na base sem semente para par limpo; toast/recusa provados não dependem) |
| `[x]` Aba Livros: estante, leitura, índice de exercícios/figuras (`PARIDADE.md:699-762`; fechamento `:730-747`) | `capturas-aba-livros/*` e `capturas/par-livros-*` (`provar-tauri-b7.mjs livros` × `capturar-153-b7.mjs`; F3). **Sim, nos dois lados**: o porte depende da semente do shim (estado sem `studyPlan`); a fiel recebe cópia fixa de `planoSemeado` no `desk.json`. Os dois despejos trazem `"· agora: Fazer o exercício 1.2 (f(3))"` | Fiel: `scripts/capturar-153-b7.mjs:38-53` (cópia de `planoSemeado`) e `:93-99` (grava `studyPlan`); porte: `scripts/provar-tauri-b7.mjs:47-49` (estado sem `studyPlan`), cenário `:245-252`, boot `shim-boot.mjs:3747,511-520`; despejos `capturas-aba-livros/fiel-claro.json:1323` e `capturas-aba-livros/porte-claro.json:1323`; `RESULTADO-ABA-LIVROS.md:154-171`; `RESULTADO-B11-LIVROS-ARXIV.md:10-15`; `RESULTADO-B11-F3-B7-TAMANHO.md:40,52-59` | **B** (sem a semente o porte fica com `Plano` seco e a fiel com plano; recapturar na base sem semente, com os dois secos ou com semente própria igual — a fiel também precisa deixar de copiar `planoSemeado`) |
| `[~]` Plano de estudo, revisões agendadas — par antigo (`PARIDADE.md:764-768`; referência, **não é `[x]`**) | `capturas/153-b7-plano-{claro,escuro}.png` × `casca-b7-plano-{claro,escuro}.png` (`capturar-153-b7.mjs` × `provar-tauri-b7.mjs plano`). **Sim, nos dois lados** (fiel com cópia de `planoSemeado` no `desk.json`; porte pela semente do shim; data da prova dinâmica hoje+3) | `scripts/capturar-153-b7.mjs:38-53,93-99`; `scripts/provar-tauri-b7.mjs:47-49,245-270`; `RESULTADO-B11-F3-B7-TAMANHO.md:40,55-59,82-84` | **B** (só se este par antigo for reutilizado; recapturar na base sem semente) |
| `[~]` Plano de estudo, revisões agendadas — pares finais (`PARIDADE.md:764-768`; referência) | `capturas-plano-inteiro/*`, `capturas-plano-checkbox/*`, `capturas-plano-lacunas/*` (`capturar-par-plano-checkbox.mjs`, `capturar-par-plano-lacunas.mjs`). **Semente própria igual dos dois lados**, não a do shim: `planoCongelado()` (3 tarefas, nota, prova em +3 dias congelada) escrita no `desk.json`/`estado.json` dos dois lados + `sementeRevisao()` própria; não passa por `enriquecerB7` | `scripts/capturar-par-plano-checkbox.mjs:88-120,141-142,181`; `scripts/capturar-par-plano-lacunas.mjs:106-166,202` (modo vazio em `:107-111` usa notas para não ser reposto na base antiga); `RESULTADO-PLANO-CHECKBOX.md:56-63`; `RESULTADO-PLANO-LACUNAS.md:59-66` | **A** (a semente do plano é do próprio harness, igual dos dois lados) |
| `[x]` Estatísticas de estudo (`PARIDADE.md:770-797`) | Par final `capturas-prova-estatisticas-relogio/*` (`capturar-par-estatisticas-relogio.mjs`). **Semente própria igual dos dois lados**: `planoCongelado()` congelado no instante fixo + `sementeRevisao()` própria + `study-stats.json` congelado. Os dois despejos trazem o mesmo `"· agora: Fazer o exercício 1.2 (f(3))"` | `scripts/capturar-par-estatisticas-relogio.mjs:87-101` (`planoCongelado`), `:109-114` (lojas próprias), `:137-139` (fiel), `:163-165` (porte); despejos `capturas-prova-estatisticas-relogio/estatisticas-claro-fiel.json:832` e `...-porte.json:832`; `RESULTADO-ESTATISTICAS-RESTANTES.md:128-133`; o par F3 anterior, que usava a mesma semente B7, foi invalidado pelo relógio vivo (`RESULTADO-B11-F3-ESTATISTICAS.md:51-54`; `PARIDADE.md:778-788`) e substituído | **A** |
| `[x]` Atividades e peças (`activity-*`), cards de estudo (`PARIDADE.md:877-884`) | `capturas-prova-b11f12/*` (`capturar-153-b11f12.mjs` × `provar-tauri-b11f12.mjs`). **Não usa a semente do Plano/revisão**: peça sintética própria publicada pela loja/rota de cada lado, documento em tela cheia (sem cabeçalho/Plano/revisão na foto). `enriquecerB7` segue injetando `cards` no branch, mas sem semente | `RESULTADO-B11-FATIA12.md:95-115`; fiel `scripts/capturar-153-b11f12.mjs:38-96` (fixture própria); porte `scripts/provar-tauri-b11f12.mjs:28,48-76` (sonda publica a peça); `shim-boot.mjs:3758-3760` (cards; branch `:3777-3792`) | **A** |
| `[x]` Tela de configurações inteira (`PARIDADE.md:1005-1031`) | Par final `capturas-recaptura-config-final/*` (`capturar-153-b6.mjs` × `provar-tauri-g4.mjs`), escopo no diálogo. **Não depende**: o PNG do diálogo cobre o cabeçalho (sem gatilho do Plano visível); o despejo do porte ainda carrega a linha `"· agora: Fazer…"` fora do escopo comparado (`ESTRUTURA_ESCOPO`) | `RESULTADO-RECAPTURA-CONFIG-FINAL.md:68-76` (escopo `body>dialog...`); artefatos `capturas-recaptura-config-final/porte-config-recursos-claro.json:1921` (e demais `porte-config-*.json`; fiel sem) e `capturas-config-g4-layout/porte-config-abas-claro.json:1940` × `fiel-config-abas-claro.json`; PNG `capturas-config-g4-layout/porte-config-abas-claro.png` sem cabeçalho | **A** (não depende; a remoção só limpa o despejo fora do escopo) |
| `[x]` B7#2 indexação de PDF arbitrário/arXiv (`PARIDADE.md:1582-1613`) | Par da estante `capturas/153-b11f3-estante-{claro,escuro}.png` × `capturas/casca-b11f3-estante-depois-{claro,escuro}.png` (`capturar-153-b11f3.mjs` × `provar-tauri-b11f3.mjs importar`). **Sim**: a fiel recebe cópia fixa de `planoSemeado`; o porte depende da semente do shim (só a revisão é semeada à parte, igual dos dois lados). O próprio resultado registra a assimetria do subtítulo do Plano ("agora: Fazer o exercício 1.2 (f(3))") entre porte e fiel | `scripts/capturar-153-b11f3.mjs:46-63,105-106` (cópia do plano B.7; comentário `:46-48` diz que sem ela a fiel saía seca e o porte com "Plano · agora", par inválido); `scripts/provar-tauri-b11f3.mjs:78,94-100` (estado sem `studyPlan`, revisão própria); `RESULTADO-B11-FATIA3.md:128-145,187-192` | **B** (recapturar na base sem semente; hoje o script depende dos dois lados terem o plano; atualizar a fiel para não copiar `planoSemeado` e recapturar com os dois secos, ou semente própria igual) |
| `[x]` B7a "vencendo hoje" (`PARIDADE.md:1614-1626`; lacuna visual `:1477-1482`) | Par `capturas/153-b11f3-caderno-{claro,escuro}.png` × `capturas/casca-b11f3-caderno-{claro,escuro}.png` (`capturar-153-b11f3.mjs` × `provar-tauri-b11f3.mjs caderno`). **Revisão:** semente própria igual dos dois lados (`semente-b11f3.mjs:44-60`, gravada nos dois scripts). **Plano/gatilho da foto:** mesma dependência do B7#2 — fiel com cópia de `planoSemeado`, porte pela semente do shim; a foto publicada traz o gatilho `Plano · agora…` do lado do porte (assimetria declarada em `:187-191`) | `scripts/capturar-153-b11f3.mjs:46-63,73-74,105-106`; `scripts/provar-tauri-b11f3.mjs:78,94-100`; `RESULTADO-B11-FATIA3.md:134-145,187-192`; `PARIDADE.md:1614-1626` | **B** (o recorte de revisão `due=2` é semente própria e não depende do branch — `semearRevisao` continua; a foto do Caderno precisa recaptura na base sem semente para o gatilho/estado do Plano não depender da semente) |
| `[x]` B9#8 fullscreen fotografado (`PARIDADE.md:1801-1816`) | `capturas/par-fullscreen-{claro,escuro}.png`, `capturas/casca-b11f4-fullscreen-{claro,escuro}.png` (`capturar-153-fullscreen.mjs` × `provar-tauri-b11f4.mjs fullscreen`). **Sim, nos dois lados**: fiel copia `planoSemeado` no `desk.json`; porte copia a `virgem` B.7. As duas metades de `par-fullscreen-claro.png` mostram `Plano · agora: Fazer o exercício 1.2 (f(3))` e selo `Caderno 1` | Fiel: `scripts/capturar-153-fullscreen.mjs:36-51,90-94`; porte: `scripts/provar-tauri-b11f4.mjs:37,97-99` (copia `VIRGEM`); PNG `capturas/par-fullscreen-claro.png` e `capturas/casca-b11f4-fullscreen-claro.png`; `RESULTADO-B11-F5-FULLSCREEN.md:64-85` (cita semente só no painel direito, não no Plano) | **B** (sem a semente o porte fica seco e a fiel com plano; recapturar na base sem semente e atualizar a fiel) |
| `[x]` Nº 3 da fatia 17 — espaços livres (`PARIDADE.md:1839-1921`) | `capturas-prova-b11f19/*` (`capturar-153-b11f19.mjs` × `provar-tauri-b11f19.mjs`). **Não depende do plano**: na Livre não há aba `Plano` (PNGs `153-claro-livre.png` × `tauri-claro-livre.png` sem gatilho/selo); o que a fatia mexeu foi a semente de revisão (`semearRevisao`), barrada em `ehCursoLivreEstudo` (guarda que continua no branch) | `RESULTADO-B11-FATIA-CURTA.md:32-39,56-62`; `casca-real/estudo-shim.mjs:853-857` (guarda no branch também); PNGs `capturas-prova-b11f19/153-claro-livre.png` e `tauri-claro-livre.png` | **A** |

## 3. Observações para a parte 3 (fora dos `[x]`, mas atingidos pela semente)

- **`[~]` Caderno e anotações de curso** (`PARIDADE.md:885-957`): o script
  `scripts/capturar-153-caderno-anotacoes.mjs:48-...` também copia
  `planoSemeado` para a fiel (`:119-120`) e o porte depende da semente do shim;
  se o item subir a `[x]` sem trocar a semente, cai no mesmo caso **B**.
- **`[~]` B8#10 captura da prova** (`PARIDADE.md:1748-1770`): a fiel
  `scripts/capturar-153-b11f6.mjs:81-89` semeia um plano próprio com prova em
  +3 dias (texto diferente, "Revisar derivadas"/"Simulado B.11f6"); o porte
  `scripts/provar-tauri-b11f6.mjs:73` depende de `semearPlanoSeVazio` para
  nascer com a prova e o botão "Rodada sem dicas" existirem. Na base sem
  semente esse roteiro precisa semear o plano no porte também (já está `[~]`
  por outro motivo — sonda `prova` e tamanho do par).
- **`[~]` Plano de estudo, revisões agendadas**: o item segue `[~]` no
  PARIDADE (não é `[x]`); os pares finais `plano-inteiro`/`plano-checkbox`/
  `plano-lacunas` já usam semente própria igual dos dois lados (**A**), mas o
  par antigo `*-b7-plano-*` é **B**. A remoção da semente no branch só ajuda o
  estado vazio puro (antes o porte repunha o plano B.7).
- **`[~]` B7#4 (captura da página da prova para itens) e B7#5 (busca no vault
  real)** não têm par visual fechado; não há o que recapturar desta semente.

## 4. Resumo

Dos 13 itens `[x]` analisados, **7 usaram a semente B.7 e precisam de
recaptura na base sem semente** (Aba Livros, B7#2, B7a, B9#8 fullscreen, Menu
nativo/R5MENU, Seleção/tinta, Sidechat/passividade — os quatro primeiros
dependem dos dois lados por a fiel copiar `planoSemeado`; os três últimos
mostram a semente só no porte). **6 não dependem da semente** (Estatísticas,
Atividades/cards, Anexos/attachChatPDF, Biblioteca/exportar final,
Configurações, espaços livres — Estatísticas, Anexos, Biblioteca/exportar e
Configurações usam semente própria/limpa igual dos dois lados; Atividades e
Livres não exibem Plano). O item `[~]` do Plano tem par antigo **B** e pares
novos **A**. Nenhum caso **C**.
