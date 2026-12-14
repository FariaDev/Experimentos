# RESULTADO B.11 — Estatísticas (F3): resumo fiel + par recapturado

Fatia da orquestradora em worktree própria
(`estatisticas-resumo`, branch `t3/estatisticas-resumo`), inline
porque o disco interno está abaixo de 27 GiB (medido
24.552.752 KiB em 13/12 ~22:17, acima do piso 24.414.063 KiB;
limpeza só pela lista PODE do ESTADO: `~/.npm/_cacache` e
`~/.cargo/registry/{cache,src,index}`, df antes/depois no
ESTADO). Diagnóstico completo no ESTADO (13/12): três causas
comparadas frente a frente com `statistics.cjs`,
`stats-attempts.cjs` e `services.cjs` da 1.5.3 (ref153).

## O que mudou

- `casca-real/estudo-shim.mjs`:
  - tentativas com a semântica fiel (`summarizeAttempts`): só
    `attempt === 1` conta; exercícios agrupados por
    (matéria, exercício da captura), filtro ≥2, topo 3,
    ordenação tentativas desc/exercício asc — forma
    `{courseId, exercise, attempts}` como a da fiel;
  - `tentativaLimpa` preserva `attempt: 1`/`exercise` (até 120
    caracteres) na normalização da loja, como o `cleanAttempt`
    fiel, mantendo os campos de revisão que o porte já lê;
  - `studyStatsControl` espelha o `control` fiel (start/resume/
    pause/idle/stop, `held` do usuário em pause/stop, sessão só
    qualifica com `qualifiesSession` do núcleo);
  - `studyStatsEvent` de atividade aplica o `followCourse`
    fiel (liga/retoma o cronômetro da matéria corrente, fecha
    o da anterior, `held` segura) e só conta tempo com a
    sessão rodando, somando ao `timer.seconds`;
  - o `timer` do resumo virou o `timerOf` fiel (inclui `label`);
  - a semente (`semearStats`) grava prompts na forma fiel
    (`attempt: 1`, sem exercício) em vez da forma de revisão.
- `casca-real/shim-boot.mjs`: batimento de estudo do host a cada
  15 s com a janela visível (o `createStudyHeartbeat` fiel),
  chamando o evento de atividade — sem ele o cronômetro nunca
  ligava sozinho no porte.
- `scripts/provar-tauri-b7.mjs`: semente da matéria com o id da
  fiel (`curso-b1`, não `curso-b7`) para o rótulo casar; espera
  do cenário `estatisticas` até o batimento ligar o cronômetro
  antes de abrir o painel e cursor fora do botão fechar.
- `casca.html` regenerado (2 passagens, `shim inalterado`).
- Testes: `casca-estudo.test.mjs` ganha a semântica de
  tentativas (grupo ≥2, forma de revisão fora), o batimento
  que liga (`followCourse` + `held`) e as asserções da semente
  (totais.attempts 4, exercícios []). Sem a correção os 3
  falham (21 pass/3 fail); com ela, 24/24.

## Par recapturado (2200×1400, bounds 1100×700 dos dois lados)

Fotos em `capturas/`: `153-b7-estatisticas-{claro,escuro}.png`
(fiel) × `casca-b7-estatisticas-{claro,escuro}.png` (porte),
mesma semente B7 (id `curso-b1`), fluxo Caderno → Plano →
⌘K → Estatísticas.

Nos dois temas, conferido olhando: título, período (7 dias),
totais da semente (12 blocos, 4 perguntas, melhor dia quinta
60 min), barras seg–dom, linha da matéria ("Estudo (B.1)",
3 h 30 min, 12, 4, Tentativas 4), "Nenhuma revisão no Caderno
neste período.", seção "Uso do tutor no período" e o bloco
do cronômetro ("Contando agora" + Pausar/Encerrar) iguais.

Único resíduo: o contador ao vivo. As duas capturas de cada
tema são sequenciais e cada lado acumula segundos reais de
estudo durante a própria captura (dom/hoje: porte claro 30 ×
fiel 31; totais 3 h 30 min × 3 h 31 min nos dois temas;
rótulo do bloco "menos de 1 min" × "1 min"). É o relógio de
parede das capturas, não divergência de resumo: com a mesma
semente e o mesmo instante, o algoritmo (portado da fiel)
devolve o mesmo número — os testes determinísticos cobrem
essa igualdade sem relógio. Item volta a `[x]` com esta nota;
se o Duet exigir igualdade numérica das fotos ao vivo, volta
a `[~]` sem custo.

## Limites

- O Δ de 1 min ao vivo acima.
- Reprodução: base no HD (`B7_BASE`), guarda de isolamento
  dos scripts; `B7_SEED_DIR=$B7_BASE/virgem node
  scripts/provar-tauri-b7.mjs livros claro` (gera a semente),
  `estatisticas <tema>` (porte) e `capturar-153-b7.mjs <tema>`
  (fiel).
