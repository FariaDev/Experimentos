# Revisão B.11 — fatia 11 FINAL (nº 6, 8 e 9 da fatia 2)

Revisão somente leitura do diff final da branch
`t3/b11-fatia11-executor-png-figura-revisao` (HEAD `d389fe9`) contra a
base `73d7512`, lida na worktree da fatia 11
(`/Users/would/.t3/worktrees/Experimentos/t3-1e28f145-2f0163679dbb24bb`)
e confrontada com a revisão parcial (`REVISAO-B11-FATIA11-PARCIAL.md`,
achados B1–B17, C1–C5, O1–O7) e com o `RESULTADO-B11-FATIA11.md` novo.
Nada foi editado, construído ou testado na worktree da fatia 11. O que
esta revisão executou, tudo somente leitura: `node --check` nos sete
arquivos JS novos/alterados e no teste novo (passou em todos), o
recalculo independente do hash CSP do `casca.html` (abaixo), a
conferencia pixel a pixel de tres capturas (figura escura dos dois
lados e revisao aprovada clara do porte) e scans de segredo/caminho no
diff e nos metadados PNG. `npm test`/`cargo test` **não** foram
reexecutados: a worktree desta revisão parte de outra base e não
contém o codigo da fatia 11, rodar nela não provaria nada dela; as
saidas citadas do RESULTADO (220 JS, 86 Rust) são tratadas aqui como
relatadas, não como reobservadas.

**Veredito geral: apto a mesclar, com ressalvas.** Dos 17 achados de
comportamento da revisão parcial, 13 estão corrigidos com prova no
diff (teste automatizado e/ou captura real dos dois lados), 4 estão
parciais (B8, B14, B15, B16 — todos limites nomeados, nenhum deles
devolve comportamento silenciosamente errado ao tutor) e nenhum segue
sem correção. Os três caminhos (PNG da prévia nº 6, figura do plot
nº 8, diálogo de revisão nº 9) conferem integralmente com o fiel nos
pontos que a parcial apontou, com duas exceções honestas registradas
abaixo (rol de turnos sem loja em memória, B16; prova do clique não
re reproduzível a partir do diff final, B15). Um achado novo menor
(R1) nasceu da correção do B10 e fica como follow-up recomendado.

## Veredito por achado (B1–B17)

| Achado | Veredito | Correção (arquivo:linha, worktree da fatia 11) | Prova |
|---|---|---|---|
| B1 | ok | `casca-real/impressao-shim.mjs:139` serializa o documento inteiro; `casca-real/shim-boot.mjs:1237` imprime e `:1252` devolve `printError` preservando avisos | testes `:275` (plot inválido imprime o aviso) e `:298` (falha preserva `warnings`/`removed`); captura `casca-b11f11-figura-escuro.png` |
| B2 | ok | `impressao-shim.mjs:46` embute estilos computados no clone inteiro, aplicado em `:144` | capturas escuras dos dois lados conferidas pixel a pixel: curva, eixos e textos claros sobre preto, sem caixa branca |
| B3 | ok | `casca-real/figura-shim.mjs:76` (`CSS_FIGURA` com `--plot-*`, teto 720px, margem e regras do svg solto fiéis) | teste `:737`; capturas 560×324 dos dois lados |
| B4 | ok | `figura-shim.mjs:113` documento próprio sem tetos de cartão; `:132` reserva de contagens; `shim-boot.mjs:1198` e `:1205` | testes `:275`, `:298`, `:756` |
| B5 | ok | `casca-real/previsao-shim.mjs:68` mede na largura do pedido (`:75` clamp); `shim-boot.mjs:1114` mesma largura em medir (`:1118`) e imprimir (`:1127`) | testes `:180` e `:196` (padrão 360, tetos 1600/240) |
| B6 | ok | `previsao-shim.mjs:15` quiet 300ms, `:16` teto 3000ms, laço em `:128` | sem teste unitário dedicado; a sonda real (§3 do RESULTADO) mediu e imprimiu a prévia pelo protocolo, e a captura da figura mostra a prévia impressa |
| B7 | ok | `previsao-shim.mjs:14` mapa de níveis, `:17` tetos 200×2000, console em `:98`, erros separados em `:145`; `shim-boot.mjs:1121` publica `consoleMessages` como veio | teste `:216` (`deepEqual` dos níveis log/erro) |
| B8 | parcial | `impressao-shim.mjs:102` resolve `blob:` para `data:` lendo na view externa (`:112` fetch, `:120` troca o `src`) | correção correta por leitura; nenhum teste exercita o ramo (o arquivo de teste nem importa `impressao-shim.mjs`; zero menções a `blob`) e a captura da prévia não distingue `blob:` de `data:` — prova incompleta |
| B9 | ok | `src-tauri/src/mesa.rs:26` `PRAZO_IMAGEM` 35s, roteado em `:40` `prazo_do_pedido` | teste Rust em `mesa.rs:404` (só asserta as constantes — tautológico, mas a correção é real: 35s > 30s do cliente fiel) |
| B10 | ok | `casca-real/revisao-shim.mjs:251` e `:275` honram o `signal`; `shim-boot.mjs:1050` mapa de controllers, `:1261` registro por pedido, `:1975` ouvinte `casca-mesa-cancelar`; `mesa.rs:281` espera em fatias sondando o socket (`peek` em `:300`, emissao em `:304`) | testes `:429` (executor: abort vira `pending/cancelled` e aprovar depois grava) e `:648` (host) |
| B11 | ok | `revisao-shim.mjs:311`–`:323` devolve `{...agente, items}`; `shim-boot.mjs:1037` `salvarItem` via `estudo.salvarItemReview` (`estudo-shim.mjs:1827`, que devolve a lista de `reviewSaveOp`) | testes `:369` (items pelo executor, pergunta relida do `review.json` falso) e `:494`; captura com toast real |
| B12 | ok | `revisao-shim.mjs:231` busca turnos antes de registrar; recheques em `:251`–`:253`; timer só em `:273`, depois da entrega | testes `:547` (sessão trocada na busca) e `:566` (prazo não corre na busca) |
| B13 | ok | `revisao-shim.mjs:266` zero entrega liquida `pending/window` na hora | teste `:593` (imediato, sem esperar o prazo) |
| B14 | parcial | conversa+geração vivos: `shim-boot.mjs:832` `escopoRevisaoAtual`, geração avança em `:333` (trocar sessão) e `:1907` (new/open session); testes `:511` e `:529` no nível do host | o `cursoId` segue constante `curso-b1` (`shim-boot.mjs:827`) por desenho do porte de curso único — nomeado no RESULTADO §5; a fiação da geração no executor não tem teste próprio (o teste usa escopo mutável falso) |
| B15 | parcial | seletor real `#review-form button[value="ok"]` usado na sonda, segundo RESULTADO §3/§5 | as capturas `casca-b11f11-revisao-aprovada-{claro,escuro}.png` mostram o toast apos o clique e o log citado fecha `status=approved saved=true` — mas o bloco TEMP da sonda foi removido do diff final (grep por `sondaF11`/`#review-ok` em `casca-real/` vazio) e o `scripts/provar-tauri-b11f11.mjs` commitado não contem o clique nem o seletor: a prova aconteceu, não é reproduzível a partir do artefato |
| B16 | parcial | falha nomeada: `revisao-shim.mjs:240` loga `turnos do aluno indisponíveis: …`; busca escopada em `shim-boot.mjs:1020` | testes `:682` (turno que é fala fica) e `:695` (falha nomeada e segue); sem a loja LRU em memória do fiel (`student-turn.mts`) — limite admitido no RESULTADO §5/§6, agora degradando com log em vez de silêncio |
| B17 | ok | `revisao-shim.mjs:24` catálogo pt-BR/en, `:126` `texto()` no idioma da UI; `shim-boot.mjs:1015` dep `idioma` | teste `:619` (erro da aba Livre sai em inglês) |

Contagem: **13 ok, 4 parciais (B8, B14, B15, B16), 0 não corrigidos.**

### Notas dos parciais

- **B8** é o único parcial de produção sem prova visual distinguível.
  O código está certo por leitura (o blob nasce no filho mas é lido na
  view externa, onde a URL ainda vive), mas se a leitura falhar, o
  `<img>` fica quebrado no print com apenas um log — o tutor não vê
  erro. Uma captura-sonda com `<img src="blob:">` de verdade fecharia
  a prova; fica como recomendação, não bloqueia.
- **B14**: no porte de curso único o risco literal (cartão salvo no
  curso errado) não se materializa; conversa e geração — os eixos que
  mudam hoje — estão cobertos. Quando houver segundo curso, o ponto
  único é `cursoAtualB7` (`shim-boot.mjs:827`), já comentado no código.
- **B15**: o caminho de produção está provado pela suíte (`:369`
  grava pelo `reviewProposalRespond` real do shim) e pelas capturas;
  o que se perdeu foi só a reprodutibilidade da sonda GUI.
- **B16**: falha degrada com log nomeado e os campos de
  tentativa/dificuldade seguem dependentes da busca no serve — a
  paridade com o fiel (leitura sem modo de falha) só fecha com a loja
  em memória, trabalho futuro nomeado.

## Cosméticos (C) e observações (O) da parcial

- **C1 — corrigido.** `figura-shim.mjs:20` é o `describeReceived`
  completo; teste `:729`.
- **C2 — corrigido.** `revisao-shim.mjs:188` sai pelo
  `err.bridge.badPayload` do catálogo; teste na linha do `:619` em en.
- **C3 — corrigido.** `screenshot{width,height}` e `capturedHeight`
  em `shim-boot.mjs:1132`–`:1135` (prévia) e `:1251` (figura);
  asserts no teste `:180`.
- **C4 — limite mantido.** Logs `mesaImpressao`/`mesaFigura` seguem com
  texto próprio do porte; só observável em log.
- **C5 — corrigido.** `scripts/capturar-153-b11f11.mjs:62` fixa
  `marked@18.4.1`/`dompurify@3.5.1` exatos (o `package.json` fiel pede
  `^18.4.0`/`^3.5.1` na cópia de consulta — conferido).
- **O1 — limite mantido e medido.** Impressora sem `sandbox`
  (`impressao-shim.mjs:219`, com o porquê medido no comentário),
  medidor sem `sandbox` pré-existente (B.7/B.8) e `reviewProposalRespond`
  sem `allowSender`, mitigado pelo id opaco. Registrado no RESULTADO §5.
- **O2 — registrado.** Corpo não-objeto vira pedido vazio no Rust
  (erro de validação do executor) em vez de 400 `BAD_INPUT`; nenhuma
  trava de entrada foi afrouxada.
- **O3 — limite mantido.** Sem fila serial entre pedidos concorrentes;
  iframe e mapa próprios por pedido.
- **O4 — corrigido.** `dark`/`light` aceitos em `shim-boot.mjs:1109`;
  teste `:208`.
- **O5 — limite mantido.** `ehSessaoLivre` (`shim-boot.mjs:1053`)
  segue heurística: na prática só `studyContext === false` bloqueia.
- **O6 — corrigido.** `scripts/provar-tauri-b11f11.mjs:59` resolve
  pid→window id pelo `janela.swift` antes do `screencapture -l`.
- **O7 — mitigado.** Impressora real, medidor real pelo protocolo e
  clique no diálogo real foram exercitados pelas sondas e viraram
  capturas dos dois lados nos dois temas; a suíte continua fake-based
  por desenho (a impressora/medidor reais seguem sem cobertura
  automatizada — ver B8).

## Achados novos desta revisão final

- **R1 (menor, latente) — escrita HTTP em socket não-bloqueante.**
  A espera do B10 poe o fluxo em `set_nonblocking(true)`
  (`mesa.rs:281`) e nunca restaura; `responder_http` (`mesa.rs:209`)
  faz `write_all` ignorando o erro. Se o buffer de envio encher no
  meio de uma resposta grande (payload com PNG base64 das rotas de
  imagem), o resto se perde em silêncio e o cliente MCP recebe JSON
  truncado. Nas cargas observadas nas sondas (PNGs de dezenas de KB,
  cliente lendo em loopback) não se manifesta; mesmo assim é o tipo
  de intermitência difícil de reproduzir depois. Correção de uma
  linha (voltar ao modo bloqueante antes de responder, ou laço com
  `WouldBlock`) recomendada antes da próxima fatia que tocar
  `mesa.rs`. Não bloqueia este merge.
- **R2 (observação) — lados de prova mortos.** A whitelist
  `figura11`/`revisao11` (`src-tauri/src/janela.rs:32`) não tem mais
  leitor no boot depois da remoção dos blocos TEMP; só o script de
  prova os seta. Inofensivo, mas é código morto voltado a prova.
- **R3 (observação) — `contentHeight` 0 na falha de medição da
  figura.** Com a medição falhada, `plots`/`svgs`/`warnings` caem
  para o corpo impresso (correto), mas `contentHeight` sai 0 em vez
  da altura real/24 do fiel (`shim-boot.mjs`, retorno do
  `figure-inspect`). Caminho raro (só quando o documento não mede) e
  o print, quando sai, carrega a altura impressa no screenshot.

## Invariantes conferidos

- **`casca-real/src/` byte-fiel intocado: confere.**
  `git diff 73d7512..HEAD -- summa-nativo/tauri/casca-real/src/` vazio
  e `git status` sobre a pasta vazio na worktree da fatia 11. Nenhum
  texto fiel foi tocado; tudo entra por shims, Rust e o `renderer.mjs`
  que só ganhou um import (`figura-publicar.mjs`).
- **`casca.html` regenerado com hash CSP conferindo: confere.**
  Recalculo independente do SHA-256 do bloco clássico embutido:
  `jNONZ+2GlXHuIAJKJLU4ohKT1uU9LrAiseYN90R+8Zo=`, igual às 3
  ocorrências no CSP do `<head>` (na base era `ia9m4Wb…`). Os símbolos
  novos estão embutidos exatamente uma vez cada
  (`criarImpressora`, `criarHostRevisao`, `validarPedidoFigura`,
  `montarCorpoFigura`, `montarAvisosFigura`, `medirDocumento`).
- **Nenhuma captura com caminho/dado real: confere.** Conferidas
  pixel a pixel a figura escura do porte, a figura escura 1.5.3
  (560×324) e a revisão aprovada clara: só conteúdo sintético
  ("Sonda fatia 11", "Texto da prévia sonda", onboarding) e a questão
  sintética "Quanto é 7 × 8?" das sondas. Os scripts de captura
  (`capturar-153-b11f11.mjs`, `provar-tauri-b11f11.mjs`) só alimentam
  fontes sintéticas, com HOME/TMPDIR/sessão isolados. Metadados PNG
  sem `/Users/`. A unica ocorrência de caminho no diff de texto é o
  caso de teste fictício `'/Users/ana/x.pdf'` (máscara do
  `descreverRecebido`), dado inventado de teste.
- **Nenhum segredo no diff: confere.** Scan por chaves/tokens
  (excluídos PNG e `casca.html` gerado) só achou falsos positivos:
  o nome de variável `token` da ponte e um `file://` de stylesheet do
  harness 1.5.3. `Cargo.toml` só ganha `objc2-web-kit`/`objc2-app-kit`
  (já no grafo via wry, pelo `Cargo.lock`).
- **Sem resíduo TEMP em produção: confere.** Grep por `sondaF11`,
  `mesaImpressaoTemp`, `impressao-temp` e `#review-ok` em
  `casca-real/`, `src-tauri/src/` e `tests/` do HEAD final: vazio.
  Os blocos de sonda saíram antes das capturas finais, como afirma o
  RESULTADO §3.

## Veredito geral

**Apto a mesclar.** A fatia entrega os três caminhos com executor
real (impressão nativa escondida fora do medidor, figura pelo markup
fiel do chat, diálogo do host gravando de verdade), par de capturas
dos dois lados nos dois temas conferido nesta revisão, e suíte
ampliada cobrindo exatamente os ramos que a revisão parcial apontou
como sem teste (plot inválido que imprime o aviso, falha que preserva
avisos, abort `cancelled`, fantasma pós-busca, `pending/window`,
`items` no responder, tentativa que é fala do aluno). Os parciais
restantes são limites nomeados com degradação honesta (B16 sem loja
em memória, B14 curso único por desenho), lacunas de prova sem
risco de produção novo (B8, B15) e um risco latente menor (R1) —
nenhum deles devolve ao tutor o comportamento errado que a parcial
documentou. O `PARIDADE.md` segue `[~]` corretamente (faltam nº 7 e
nº 10, fatia 12) e o RESULTADO não promete mais do que o diff mostra,
exceto na reprodutibilidade da sonda do clique (B15), já registrada
acima.

Contagem final: **13 ok, 4 parciais (B8, B14, B15, B16), 0 não
corrigidos**; C1–C3 e C5 corrigidos, C4 mantido como limite; O4 e O6
corrigidos, O7 mitigado, O1/O3/O5 mantidos como limites nomeados.
Invariantes (renderer intocado, CSP, capturas sintéticas, sem
segredos) todos conferem.
