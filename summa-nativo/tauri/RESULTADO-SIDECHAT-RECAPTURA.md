# RESULTADO — sidechat-recaptura (semente sem B.7 e telas/validadores b11f5/b11f8/b11f10)
Branch `t3/sidechat-recaptura`, base `2d603718`, worktree `/Volumes/Hd 1tb/summa-slices/sidechat-recaptura`. Nada foi capturado/aberto (a orquestradora roda); sem tocar `casca-real/src`, `casca.html`, Rust, allowlist, `MODULO.txt`, guarda, critérios, tolerâncias ou workflow; PARIDADE segue `[~]`. Sem `Co-Authored-By`.
**SHA de código/CI:** `582a3d1a821ab7d49f70d470b9557e231f92d53f` — run [`50435805634`](https://github.com/FariaDev/Experimentos/actions/runs/50435805634) (`summa-nativo-tauri-builds`), `headSha` = `582a3d1a821ab7d49f70d470b9557e231f92d53f`, `conclusion: success`; 9/9 jobs verdes (checagem rápida linux/macos/windows, testes linux/macos/windows, dois monitores Linux, notificação Linux, confirmar SHA t3/*), sem Mac suite. Este relatório vai em commit próprio `[skip ci]`.

## O que cada cena é (lido nos scripts existentes)
- `b11f5` (`capturar-153-b11f5.mjs:232-343` × `provar-tauri-b11f5.mjs`): `lado` (chat lateral anexado com turno liquidado), `detach` (janela solta `mesa-sidechat`, foto de tela) e `passividade` (envios curtos até "As 4 últimas respostas vieram sem tentativa sua.").
- `b11f8`: `lado` (chip `OpenCode` no cabeçalho do lateral, `chatWidth` 390/`pdfSplit` 0.5, cabeçalho ~400 px) e `detach` (pino "Sempre por cima" ligado/desligado na janela solta) — não é cartões/rodada travada.
- `b11f10` (`capturar-153-b11f10.mjs:276-419`): `passividade2` (aviso na 5ª resposta; mtime do `.xopp` sintético +60 s e a resposta seguinte não dispara) e `rodada` (rodada `Tentando`, recusa "Sem dicas até você entregar", "Sair da rodada" destrava).

## O que foi criado
- `scripts/estado-travado/nucleo.mjs` — opções semânticas em `montarEstadoTravado`: `semRevisao` (não grava `review.json`/`review-schedule.json` -> sem selo do Caderno/revisão vencida); `estudo {title, xopp?}` (mesmo `study` no topo do `desk.json`, em `courseStates[curso]` e no `estado.json`; `xopp` relativo cria o `.xopp` sintético na pasta do curso com mesmos nome/bytes); `sidechat {chatWidth, pdfSplit, passivityNotice, sidechatAlwaysOnTop, sidechatDetached}` (flags iguais nos dois lados); `lateral {pergunta, resposta}` (descritor `sidechats/sc-00000000-0000-4000-8000-000000000002.json`, `delivery:null`, `context.key` já entregue, índice por sessão e conversa nativa `conversations/opencode-...2.json`); `rodada {phase?, exam?}` (`exam-rounds/<sha256([curso, basename(sessão)])>.json` na fiel; `estudo/exam-rounds.json` com `{"": registro}` no porte). Constantes `ID_LATERAL_SINTETICO`, `UUID_CONVERSA_LATERAL_SINTETICA`, `TEXTO_XOPP_SINTETICO`. `estado-travado-projecao.mjs` e `capturar-par-tela.mjs` intocados: a projeção já cobre sidechats/exam-rounds/xopp e o runner já passa tema/`INSTANTE_CONGELADO_MS`/escopo/validadores.
- `scripts/par-telas/sidechat-apoio.mjs` + `sidechat-lateral.mjs`, `sidechat-chip.mjs`, `rodada-travada.mjs` e registro em `par-telas/index.mjs`: estado `mesa-limpa` + `semRevisao` + `estudo` + `sidechat` + `lateral`/`rodada`; escopo `#sidechat`/`#exam-round`; a fiel abre o lateral por CDP (clique real em `#sidechat-toggle`, 2 `.sidechat-msg`, chip `OpenCode`) ou espera `#exam-round`; o porte faz um lançamento de gestos (clique no alternador em 0.9294,0.1258; `[]` na rodada). Validadores conferem texto/aria/role do painel e, em `contexto.todas`, ausência de `· agora`/`B.7`/`Simulado sintético B.7` e do selo `Caderno 1` (`#review-count` vazio/0; `#review-tab` sem dígitos no aria-label).
- `tests/sidechat-recaptura.test.mjs` (7 testes) e `tests/par-telas.test.mjs` (ESPERADAS +3).

## Vermelho → verde
- Vermelho antes da implementação (`node --test tests/sidechat-recaptura.test.mjs tests/par-telas.test.mjs`): `tests 14 / pass 6 / fail 8` — ESPERADAS sem as 3 telas, telas/definições ausentes, opções antigas não criavam descritor/índice/nativo/rodada/xopp, validadores ausentes.
- Verde depois (mesmo comando): `tests 14 / pass 14 / fail 0 / skipped 0` (exit 0): hash fiel×porte igual nos dois temas, `conferirEstadoTravado` ok, sem `Plano · agora`/`Caderno 1`/`Simulado ... B.7`, descritor+índice+nativo, rodada com data coerente com `INSTANTE_CONGELADO_MS` (+3 dias locais), `.xopp` sintético e validadores.

## Gates (saída exata)
- `npm run check`: `check: sintaxe ok em 638 arquivos.`; `guarda-sementes: ok — nenhuma semente fora de scripts/semente-estado-travado.mjs nem de scripts/estado-travado/MODULO.txt; 57 entrada(s) na allowlist conferem; 161 declarações no módulo travado.`
- `npm test`: `tests 1918 / suites 9 / pass 1915 / fail 0 / cancelled 0 / skipped 3 / todo 0` (`duration_ms 81405.961667`, exit 0).
- `npm run verify:fidelidade`: `ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm run test:tear`: `200/200 passed, 0 failed (2400 steps)`; `git diff --check`: exit 0. Sem Rust/shim/`casca.html` (cargo test não se aplica); sem Mac suite (por pedido).

## Comandos da orquestradora (em `summa-nativo/tauri`)
```
export SUMMA153_REF_DESK=<ref153>  # padrão: /Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153
export SUMMA_PORTE_BIN=<binário do porte com prova-relogio/debug>  # ou cópia no cache de prova
node scripts/capturar-par-tela.mjs sidechat-lateral claro
node scripts/capturar-par-tela.mjs sidechat-lateral escuro
node scripts/capturar-par-tela.mjs sidechat-chip claro
node scripts/capturar-par-tela.mjs sidechat-chip escuro
node scripts/capturar-par-tela.mjs rodada-travada claro
node scripts/capturar-par-tela.mjs rodada-travada escuro
```
Cada comando monta a mesma semente nos dois lados com `INSTANTE_CONGELADO_MS` (14/12/2026 15:00 UTC), congela o relógio do renderer pelo build de prova (gate intocado) e grava em `capturas-prova-altura-linha/` `<tela>-<tema>-{fiel,porte,porte-renorm}.json`, PNGs, `<tela>-<tema>-estrutural.txt` e `<tela>-<tema>-estado.json`.

## Citações 1.5.3 (arquivo:linha)
- `desk/sidechat-store.cjs:19,104-117,143-199` (ID `sc-<uuid>`, índice por sessão, descritor válido, `claude`↔`nativePath`, leitura/escrita atômica); `desk/sidechat-manager.cjs:128-141,312-330,387-437,465-497,499-503` (open/read sem regravar, payload, mensagens do registro nativo, `recoversTo`); `desk/sidechat-engine.cjs:87-99`; `desk/src/agents/conversations.cjs:154-175,177-200,230-266` (nativo opencode, `messages`, `preview`, uuid).
- `desk/src/agents/native-persistence.cjs:21-27,52-54` (`preview` = primeira fala); `desk/no-hints-host.cjs:22,45-51,53-56` (`exam-rounds/<sha256([curso, basename(sessão)])>.json`, `view`, `locked`); `desk/index.html:178` (`#exam-round` no composer); `desk/src/study/no-hints-round.mjs:63-96,110-111` (status "Sem dicas até você entregar", botões Gerar simulado/Sair da rodada, `view` no boot); `desk/src/locales/pt-BR.json:7,10`.
- `desk/src/sidechat/sidechat.mjs:84-108,643-652,677-690` (`#sidechat`/`#sidechat-title`/`#sidechat-engine`/`#sidechat-prompt`/`#sidechat-send`, chip `OpenCode`, aria-labels); `desk/src/sidechat/sidechat-detach.mjs:102-113` (pino só solto+e topo); `desk/src/support.mjs:136-160,448-461` (toggle, `sidechatDetached`, `alwaysOnTop`).
- `desk/src/study/study-plan.mjs:69-70,251-256` (sem tarefa pendente não há "· agora"; sem prova não há aviso de exame); `desk/src/header-tabs.mjs:65-76` e `desk/src/conversations-dividers.css:58-65` (contagem do Caderno só com revisões devidas); `desk/passivity-host.cjs:8-11,28` (`notebookMtime`); `desk/src/chat/passivity.mjs:53-92` e `desk/src/chat/passivity-notice.mjs:60-75` (aviso em memória do renderer).

## Lacunas / o que pode falhar na primeira execução
- **Passividade (b11f5 `passividade`; b11f10 `passividade2`) não tem tela estática**: o aviso nasce do rastreador em memória (`passivity.mjs:53-92`) após ~5 respostas sem tentativa; não há loja persistida para semear. O envio muda `conversations[].preview` na fiel (1ª mensagem com bloco de contexto, até 160 chars) e no porte (texto cru, até 120 chars) — diverge do seed e entre os lados —, então o hash de semente do `capturar-par-tela` (e o `gravarEstadoLado` dos scripts antigos) reprova. Exige modo pós-gesto no runner ou decisão sobre `preview`; não criei sonda nova nesta fatia.
- **Janela solta/pino (b11f5/b11f8 `detach`; `mesa-sidechat`, "Sempre por cima")** e foto de tela inteira não cabem no `capturar-par-tela` atual (despejo/foto só da janela principal; o pino só aparece solto+e topo em `sidechat-detach.mjs:105`). Precisa de suporte a segunda janela; `sidechat-chip` cobre o chip no anexado.
- **b11f10 `passividade2` (mtime +60 s / aviso some) e `rodada` destravada** exigem gesto/estado pós-semente (avançar mtime; sair da rodada grava `Abandonada`); a tela cobre só o estado travado inicial. O comando Rust de stat (`casca_xopp_mtime`) e o gate `prova-relogio` ficaram intocados.
- **Divergências conhecidas do painel `#sidechat`** (G3): chip 2 px mais largo, bolha 8 px mais alta, composer 4–6 px, placeholder `shim-placeholder-padrao`; sem PDF semeado o rodapé `leitura-teste.pdf p. 1` da G3 não entra. O comparador pode recusar por CAIXA/ESTILO (triagem de produto); foco no textarea ao abrir o lateral pode diferir entre motores.
- **Coordenada do clique do porte** no alternador: derivada de `#sidechat-toggle=[1092,50,28,28]` em viewport 1190×731 + barra de título 32 px -> janela 1190×763: centro (1106,96) = (0.9294,0.1258). Se o WebKit medir outro retângulo, ajustar só `porte.ops` em `scripts/par-telas/sidechat-lateral.mjs`/`sidechat-chip.mjs`.
- **Janela**: as três telas usam 1190×763 (a PNG antiga `casca-b11f8-lado-claro.png` é 2384×1526 = 2× 1192×763, com painel 399 px e chip visível; `153-b11f10-rodada-travada-*` idem). O seed antigo do b11f8 pedia 1600×1020; se o Duet exigir, trocar `BOUNDS_B11`/`porte.ops`. Sem captura/Mac suite nesta fatia.
