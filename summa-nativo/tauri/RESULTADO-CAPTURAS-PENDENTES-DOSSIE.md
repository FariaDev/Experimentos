# RESULTADO — capturas fiel×porte pendentes do plano-14 (levantamento read-only; DECISÃO PARA O DUET)

19/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/capturas-pendentes-dossie`, branch `t3/capturas-pendentes-dossie`, base `107539d1`. Somente leitura de código/relatórios; nenhum app aberto, captura/sonda executada ou código/script/PARIDADE/ESTADO tocado. Nada foi capturado/versionado com a semente nova: `capturas-prova-altura-linha/` não existe no HEAD (só a rodada em curso do Tutor tem artefatos, fora do repo).

## Pré-requisitos/comandos existentes (conferidos no HEAD)

- **Padrão para as 33 telas do runner:** `node scripts/capturar-par-tela.mjs <tela> <claro|escuro>` (2 execuções/tela; cada uma lança fiel→porte isolados, mesma semente `montarEstadoTravado`, relógio congelado, despejo estrutural e `estrutural-comparar.mjs`; exit 0 só com hash igual e 0 falhas). Exige `SUMMA153_REF_DESK` (default `/Volumes/Hd 1tb/summa-slices/f1-ref153-base/ref153`, Electron presente) e `SUMMA_PORTE_BIN` de build com `SUMMA_TAURI_FEATURES=prova-relogio` (ou cópia no cache `~/Library/Caches/summa-nativo/{casca-relogio-prova,target-tauri/...}`; presentes). O runner injeta `SUMMA_NATIVO_RELOGIO_PROVA`, congela `Date`/`Date.now` da fiel (main+renderer), passa `FAKE_OPENCODE_SEED` quando há `fake-seed.json`, cria destino `precisaDestinoBackup` e valida `locale`. Saída: `capturas-prova-altura-linha/<tela>-<tema>-{fiel,porte,porte-renorm}.json`, PNGs, `*-estrutural.txt`, `*-estado.json`.
- **Extras por tela:** `[dest]` = `precisaDestinoBackup` (backup*); `[gui]` = janela 2382×1526 + `localeSistema` via `-AppleLanguages` + `gestos.swift clickmenu` (AX/AXMenu) + crops fixos 1520×68/1000×480 (menu-en/pt); `[fake]` = fake OpenCode/`fake-seed.json` (opencode-*; tutor-mesa/sessao/lado; tutor-desligado usa env sem opencode e PATH sem binário); `opencode-popover` acrescenta `FAKE_OPENCODE_MANY_MODELS=80`. Telas `tutor-*`: janela 1190×763.
- **Roteiros especiais (existentes no HEAD):** seleção `node scripts/capturar-153-b11sel.mjs <tema>` + `node scripts/provar-tauri-b11sel.mjs <tema>` (+ `comparar-capturas.mjs --estado`): 7 tempos × 2 lados × 2 temas = 28 PNGs; precisa build `prova-relogio` e `SUMMA_NATIVO_LADO_PROVA=leitor-sel`. Foto celular: `node scripts/capturar-153-phonepar.mjs ambos` + `node scripts/provar-tauri-phonepar.mjs ambos` + `node scripts/comparar-phonepar.mjs` (10 pares no HEAD = 5 estados × 2 temas; `phone-expired-sonda` acrescenta `expired` → 12 pares, `~600 s`/lado/tema); loopback/`TEST-NET-1`, `win.show()` via inspector, sem credencial.
- **Risco/GUI:** tudo macOS com `screencapture -l` (janela) e `gestos.swift` (CGEvent/AX): sessão desbloqueada, permissão AX, serializar 1 execução por vez, sem app concorrente da mesma base e fora de `suite-mac.sh`/`capturar-par-pdf` (regra comum 8). Um par recusado para com relatório/dumps no dir de saída; ajustar só `porte.ops`/harness quando o validador nomear o alvo.

## Lista das telas (todas: falta claro+escuro; comando padrão acima)

Categorias: **H** = HEAD com código pronto e semente sem B.7 (27; inclui 5 do Tutor em rodada aprovada); **R** = HEAD com tela pronta mas semente ainda B.7, presa a ramo aguardando OK (5); **N** = tela nova só em ramo aguardando OK (1).

| cat | tela | estado/semente | item PARIDADE | já existe (legado, B.7/roteiros antigos) | falta / bloqueio/risco |
|---|---|---|---|---|---|
| H | backup-compartilhar | caderno-vazio+backupPrevia `[dest]` | L1057 (2) | capturas-prova-b11r3par | 2 temas; line-height h3/p/botões; exportar/importar = pickers nativos (lacuna) |
| H | backup-previa | caderno-vazio+backupPrevia `[dest]` | L1057 (2) | capturas-prova-b11r3par | 2 temas; line-height; confirmar/aplicar nativo fora; `new Date()` em `formatWhen` |
| H | backup-restaurar | caderno-vazio+backupPrevia `[dest]` | L1057 (2) | capturas-prova-b11r3par | 2 temas; coordenada da aba; line-height |
| H | caderno-vazio | caderno-vazio | L963 (9) | — | 2 temas; clique `0.243,0.075`; `study-stats.json` vazio congelado |
| H | livros-estante | livros-recaptura | L767 (8) | capturas-aba-livros | 2 temas; coordenadas; B7#2/B7a antigos não migrados |
| H | livros-leitura | livros-recaptura | L767 (8) | capturas/153-b7-livros-* | 2 temas; escopo exclui tutor; espera PDF.js |
| H | livros-indice | livros-recaptura | L767 (8) | capturas/b7-livros-* | 2 temas; clique no título calculado do CSS; popover Sumário |
| H | livros-arxiv | livros-recaptura | L767 (8) | capturas-aba-livros | 2 temas; placeholder inteiro; resíduo arXiv dy=1 aceito |
| H | marcas | livros-recaptura | L767 (8) | — | 2 temas; coordenada/popover; PDF.js |
| H | marcas-form | livros-recaptura | L767 (8) | — | 2 temas; Tab×2+Espaço; PDF.js |
| H | materias-cofre | materias-cofre | L1152 (3) | — | 2 temas; porte `ops:[]`; baixo risco; `#course-tabs` |
| H | menu-en | mesa-limpa+semRevisao+localeSistema `[gui]` | L55 (6) | capturas-prova-b11r5menu | 2 temas; AX/AXMenu; crops fixos; `-AppleLanguages en-US` |
| H | menu-pt | mesa-limpa+semRevisao+localeSistema `[gui]` | L55 (6) | capturas-prova-b11r5menu/b9-* | 2 temas; idem; `pt-BR` por processo nunca provado; N36 Win/Linux fora |
| H | opencode-chip | opencode-host `[fake]` | L257 (11) | capturas-opencode-catalogo/paridade | 2 temas; chip/nome do modelo |
| H | opencode-popover | opencode-host `[fake]`+80 modelos | L257 (11) | capturas-opencode-popover-rolagem | 2 temas; fração `0.9132,0.9143`; Zen lista viva na fiel |
| H | opencode-provedores | opencode-host `[fake]` | L257 (11) | capturas-opencode-paridade-estrutural | 2 temas; aba `0.10,0.5486`; Zen lista viva na fiel |
| H | plano-estudo | plano-congelado+recaptura | L833 (7) | capturas-plano-inteiro/checkbox | 2 temas; cliques Caderno/Plano; 3 tarefas feitas (sem `· agora`); só inicial |
| H | plano-vazio | plano-congelado-vazio+recaptura | L833 (7) | orq5/par-plano-*; `plano-lacunas` fora do HEAD | 2 temas; clique; vazio puro; `plano-lacunas` sem decisão |
| H | revisoes | plano-congelado+recaptura | L833 (7) | capturas-plano-inteiro | 2 temas; escopo = section inteira; só estado inicial |
| H | rodada-travada | mesa-limpa+rodada | L459 (5; B.11 f10) | capturas-prova-b11f10 | 2 temas; `#exam-round`; pós-gesto (sair da rodada) fora |
| H | sidechat-chip | mesa-limpa+semRevisao+estudo | L459 (5) | capturas/casca-b11f8-lado-* | 2 temas; clique `0.9294,0.1258`; G3 conhecido |
| H | sidechat-lateral | mesa-limpa+sidechat+lateral | L459 (5) | capturas/153-b11f5-lateral-* | 2 temas; G3 (chip +2 px, bolha +8 px, composer 4–6 px, placeholder); passividade/detach fora do runner |
| H | tutor-desligado | mesa-limpa (+estudoStats na worktree) | L242 (10) | capturas-tutor-real-tela-inteira | **EM CAPTURA**: 17 falhas (ATTR título do botão captura Xournal + cor 82×100 / 198×168) |
| H | tutor-lado | mesa-limpa+lateral `[fake]` | L242 (10) | capturas/casca-b11f5-lado-* | **EM CAPTURA**: 74 falhas + 1 aviso após correção do lateral |
| H | tutor-mesa | mesa-limpa+turno `[fake]` | L242 (10) | capturas-tutor-real-tela-inteira | **EM CAPTURA**: 81/86 falhas (CAIXA article `[812,-67,366,68]` × `[812,-159,366,160]`) |
| H | tutor-sessao | mesa-limpa+sessões `[fake]` | L242 (10) | capturas-tutor-real-tela-inteira | **EM CAPTURA**: 88/83 falhas + 2 ESTILO `display` |
| H | tutor-state | mesa-limpa vazio | L242 (10) | — | **EM CAPTURA**: passou 0 falhas/0 avisos nos 2 temas (fix `estudoStats` não commitado) |
| R | backup | plano-congelado → caderno-vazio+backupPrevia | L1058 (2) | capturas-recaptura-isolada | espera `backup-recaptura` (`522d4cea`); isenção Git no comparador; `new Date()` em `Último:` |
| R | busca | plano-congelado → plano-congelado+recaptura | fora dos 14 [~]: sweep [x], `#study-search-dialog` | — | espera `recaptura-sem-b7-restantes` (`6e7837b6`); termo/filtros no validador |
| R | leitores | plano-congelado → caderno-vazio | L1110 [x] (config) | capturas-recaptura-config-final | espera `recaptura-sem-b7-restantes`; `config-scroll-dx` clássico é outro `[~]` |
| R | notas | plano-congelado+pdfNotes → caderno-vazio | L963 (9) | capturas-prova-b11follow | espera `recaptura-sem-b7-restantes`; foco/ Tab+Espaço |
| R | phone-stopped | plano-congelado → caderno-vazio | L337 (1) | capturas-prova-b11d23phone/b11d2d3 | espera `recaptura-sem-b7-restantes`; residual 1 CAIXA/tema pode voltar |
| N | opencode-provedores-conectado | opencode-host+`conectados` `[fake]` | L257 (11) | — | espera `opencode-host-conectado` (`d41f067d`); não existe no HEAD; connections sintéticas sem token |

## Contagem por categoria

- **33 telas / 66 execuções** no runner (2 temas; cada execução = fiel+porte+comparador). Medido no log do Tutor: ~30–40 s por execução (≈45–75 min serial para as 66; mais triagem). **Nenhuma está capturada com a semente nova.**
- **(a) HEAD, semente limpa — 27 telas / 54 execuções:** 22 prontas para rodar sem depender de OK + 5 do Tutor em rodada ativa aprovada (1 ok, 4 recusadas para triagem/decisão).
- **(b) HEAD presas a ramo aguardando OK — 5 telas / 10 execuções:** `busca`, `leitores`, `notas`, `phone-stopped` (`recaptura-sem-b7-restantes`) e `backup` (`backup-recaptura`).
- **(c) tela nova em ramo aguardando OK — 1 tela / 2 execuções:** `opencode-provedores-conectado` (`opencode-host-conectado`).
- **(d) roteiros especiais (semente já limpa no HEAD):** `b11sel` = 4 execuções (fiel+porte × 2 temas) → 28 PNGs + comparador; `phonepar` = 10 pares no HEAD (com `expired` no ramo `phone-expired-sonda`: 12 pares, +~40 min pela ociosidade real de 600 s/lado/tema).
- **(e) só do Lucas/fora de captura:** item 13 geometria (manual `DEVIN §8` passo 16 em hardware físico; código `geometria-monitor-runtime` aguarda OK, sem captura); item 14 Xournal (B1 verde; `xournal-Bp` `f33b681e` parou em (A): plano grátis do `opencode` respondeu "Free usage limit reached" → precisa login/assinatura do Lucas; sem e2e real); item 12 tinta Ambitus real (credencial); teste final Lucas `DEVIN §8` 16–22 (notify, acessibilidade, atualizador produção, Sobre, Estudo dormir/acordar); N36 Win/Linux fora do CI; `config-scroll-dx` clássico (dono thread/Lucas); `notEncrypted` já `[x]` no Lote F (não é captura).

## DECISÃO PARA O DUET — lotes econômicos (ordem, custo, risco; o que não depende de OK)

Recomendação: rodar **lotes 1–5 em série sem esperar OK** (geram só evidência; não mudam PARIDADE/ESTADO/produto; saída arquivada fora do repo). **Não** rodar os ramos R/N antes do merge para não repetir captura com semente B.7 ou tela ausente. Após OK/merge: lote 6 (6 telas / 12 execuções ≈ 7–10 min) + `phone-expired-sonda` (~40 min, build com `casca.html` do ramo).

1. **Lote 0 — Tutor (em curso, aprovado; não duplicar):** worktree ativa `/Volumes/Hd 1tb/summa-slices/tutor-real-captura-macos` (base `7d55a25d`; 4 arquivos de harness modificados + testes; artefatos em `orq5/tutor-real-captura-macos-artefatos/capturas-prova-altura-linha/`). Primeira passada no HEAD deu PAR INVÁLIDO (study-stats do boot); com o fix em curso: `tutor-state` 0/0 nos 2 temas; `tutor-desligado` 17 falhas (título/cor do botão de captura Xournal); `tutor-mesa` 81/86 CAIXA (article/bolha); `tutor-sessao` 88/83 + `display: flow-root × -webkit-box`; `tutor-lado` 74 falhas + 1 aviso. Custo já pago; precisa commit/MARCO + triagem se é harness ou produto (não é captura nova).
2. **Lote 1 — barato, sem OK (5 telas / 10 execuções ≈ 6–10 min):** `materias-cofre`, `caderno-vazio`, `backup-restaurar`, `backup-previa`, `backup-compartilhar`. Sem gesto arriscado (`materias-cofre` sem ops no porte); `[dest]` nas 3 de Backup; riscos: line-height h3/p/botões e sufixo relativo de `Último:` (`new Date()`); confirmar/aplicar/exportar/importar nativos ficam fora (lacuna).
3. **Lote 2 — Livros + Plano, sem OK (9 telas / 18 execuções ≈ 12–18 min):** `livros-estante/leitura/indice/arxiv` + `marcas`/`marcas-form` (12) e `plano-estudo/plano-vazio/revisoes` (6). Coordenadas do porte derivadas (validador nomeia e ajusta `porte.ops`); `revisoes` escopa a section inteira (triagem); `plano-estudo` só inicial com 3 tarefas feitas; B7#2/B7a antigos não migrados (fora).
4. **Lote 3 — Sidechat + OpenCode, sem OK (6 telas / 12 execuções ≈ 10–15 min):** `sidechat-lateral`, `sidechat-chip`, `rodada-travada` (6) + `opencode-chip`, `opencode-provedores`, `opencode-popover` (6). Fake/`fake-seed`; G3 conhecido no lateral; na fiel a lista Zen ao vivo pode marcar "Pode ter saído do plano gratuito" nas linhas grátis (caveat já registrado); popover com 80 modelos.
5. **Lote 4 — Menu nativo, sem OK, sozinho (2 telas / 4 execuções ≈ 5–10 min; risco GUI/AX alto):** `menu-en`, `menu-pt`. Exige AX (`clickmenu`/AXMenu), crops fixos, janela 2382×1526 e locale por processo; rodar isolado dos demais (janela grande/AX).
6. **Lote 5 — roteiros especiais, sem OK:** seleção `b11sel` (4 execuções ≈ 5–10 min → 28 PNGs; comparar com `--estado`; `leitor-sel`; `new Date()` do main fiel continua sem congelar) e `phonepar` (2 execuções `ambos` + comparador; 10 pares ≈ 10–15 min no HEAD).
7. **Espera OK/merge (não capturar antes):** `recaptura-sem-b7-restantes` (4 telas = 8 execuções), `backup-recaptura` (1×2 = 2), `opencode-host-conectado` (1×2 = 2); `phone-expired-sonda` (`expired` ≈ 40 min + build novo de `casca.html`); `tutor-linux-workflow` é DECISÃO local sem push (se aprovada, `workflow_dispatch -f medir_tutor_linux=true` ≈ +3–5 min); `geometria-monitor-runtime` é código (sem captura); `xournal-Bp` espera login do Lucas.
- **Total:** ~66 execuções par-tela ≈ 45–75 min + seleção/phonepar ≈ 20–55 min; com triagem/revisão ~2–3 h em 5–6 janelas GUI, 1 execução por vez, sem dados reais/credencial, saída só em `capturas-prova-altura-linha/` (untracked; arquivar fora do repo conforme regra).

## Lacunas e observações

- **Legado existente** é todo B.7/roteiros antigos (não substitui a recaptura): `capturas-prova-b11sel` (28), `capturas-prova-b11r5menu`, `capturas-prova-b11f10`, `capturas-prova-b11d23phone`/`b11d2d3`, `capturas-prova-b11r3par`, `capturas-aba-livros`, `capturas-plano-inteiro`/`plano-checkbox`, `capturas-caderno-anotacoes`, `capturas-tutor-real-tela-inteira`/`tutor-mesa-correcao`/`tutor-pre-mono`/`tutor-bolhas`, `capturas-opencode-*` (popover-rolagem, paridade-estrutural, catálogo), `capturas-phone-par-estrutural`/`sonda-fonte`, `capturas-prova-b11follow`, `capturas/153-b11f5-*`/`casca-b11f5-*`/`casca-b11f8-*`/`153-b7-livros-*`/`casca-b7-*`/`b9-*` e `orq5/par-plano-*`.
- **Lacunas por desenho do runner:** passividade do sidechat (aviso em memória após 5 respostas) e janela solta/pino (2ª janela) não têm tela estática; backup confirmar/aplicar/exportar/importar (diálogos nativos; porte lê 1 caminho de `SUMMA_NATIVO_CASCA_ESCOLHA`) ficam fora; streaming em voo/pós-gesto (sair da rodada, editar tarefa, gravar nota) fica fora do estado travado; `b11sel` mantém `new Date()` do main fiel sem congelar; opencode fiel pode consultar a rede (Zen) e marcar linhas grátis.
- **`plano-lacunas`** (ramo local 16/12, 334 arquivos +413k, mexe `janela.rs`/allowlist; `plano-pdfs-autorizados` já está no HEAD) não foi integrado: cobre `:focus-visible`/hover/disabled do Plano+Backup e checkbox 13 px; sem decisão de integrar/refazer, esses estados ficam fora das telas atuais; pela regra de decisão, não lançar sozinho.
- **`tutor`:** classificar as falhas acima (o botão de captura Xournal difere em título/cor; article/bolha e `display` podem ser seed/harness ou produto) antes de qualquer `[x]`; `tutor-linux-workflow` (D2=(b)) aguarda OK e não foi pushado; Windows/WebView2 fica como está (D2=(a)); `tutor-real-recaptura` já mesclado no Lote E.
- **`phone`:** o residual de 1 CAIXA>1 px/tema do popover pode reaparecer em `phone-stopped`/`expired` (métrica aceita em `waiting`); o comparador não mascara — residual vira DECISÃO. `phone-expired-sonda` muda `casca-real/shim-boot.mjs`/`casca.html`; precisa OK + build.
- **PARIDADE:** 45 `[x]` / 14 `[~]` / 0 `[ ]` (contar-paridade); nenhuma caixa foi flipada nem alterada por este levantamento. CI docs-only no sha deste relatório será informado no retorno.
