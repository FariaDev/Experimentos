# RESULTADO B.11 — Fatia curta: paridade Nº3 espaços livres, determinismo GeoGebra (export) e par blob mesmo tamanho

Branch `t3/paridade-espacos-geogebra-blob` (base `summa-nativo/fase-1` atual),
sem push. Bundle local de prova em
`~/Library/Caches/summa-nativo/target-tauri/release/bundle/macos/Summa Nativo Tauri.app`
(build via `summa-nativo/comum/pesado.sh`, shared target via `CARGO_TARGET_DIR`).

## 1) Nº3 espaços livres — causa corrigida no shim, par refeito no mesmo tamanho

### Diagnóstico (arquivo:linha, dois lados)

Causa é **texto/lógica do porte**, não semente divergente:

- Fiel: `freeSessionList()` (`/tmp/summa-nativo-ref/desk/free-session-host.cjs:157`)
  rotula a sessão nova com `Sessão livre` (`defaultTitle` :150 =
  `t('free.title.placeholder')`, pt-BR `Sessão livre`) e o renderer
  byte-fiel `paintSessionTitle`
  (`casca-real/src/session-labels.mjs:56`) cai para `Sessão`
  (`t('session.untitled')`) no ramo livre. As cargas iniciais servem a
  lista livre em `courseSessions()` (`course-state-host.cjs:64`).
- Porte: o índice livre já rotula igual
  (`livroSessoes.indice()` em `casca-real/livre-metodos.mjs:348`,
  rótulo `Sessão livre` em `shim-boot.mjs` :834), mas o `connect` do
  apoio/tutor servia a sessão da loja fake rotulada `Conversa N`
  (`casca-real/apoio-shim.mjs:313`, `sessaoCorrenteCompleta`) e o
  renderer a anunciava logo após o boot. Correção aditiva mínima em
  `casca-real/shim-boot.mjs` (bloco da Livre, logo após o
  `deskReal.switchCourse`): o `connect` embrulhado troca
  `session`/`sessions` pelo registro/índice da Livre quando
  `estadoEmMemoria.courseId === ID_LIVRE`, espelhando o
  `courseSessions()` fiel. Sem tocar `casca-real/src/`.
- Selo `Caderno 1`: a semente sintética B.7 de revisão
  (`semearRevisao`) corria também no escopo `mesa-free`, semeando 3 itens
  com o primeiro vencido hoje → selo 1. O fiel devolve `[]` de curso na
  Livre (`course-state-host.cjs:192`). Correção em
  `casca-real/estudo-shim.mjs`: `ehCursoLivreEstudo` tira o escopo livre
  da semente, da fila e do resumo; + guarda em `enriquecerB7`
  (`shim-boot.mjs`) para balde antigo não vazar. Regressão em
  `tests/casca-estudo.test.mjs` (fila vazia, `due=0`, sem `review.json`).

### Tamanho igual e par refeito

- Harness `testes-janela/executar.mjs` (`semearCascaJanela`): saiu a
  semente `janela-limites.json` 1600×1020 (nascia cortada em
  1600×803 lógicos = 3200×1606 px); entram bounds forçados
  `{x:69,y:49,width:1191,height:763}` no `estado.json` seedado.
- Scripts do par (`scripts/capturar-153-b11f19.mjs`: bounds completos
  1191×763 no `desk.json`; `scripts/provar-tauri-b11f19.mjs`: mesmos
  bounds no `estado.json`, sem limites 1600×1020).
- Ativação antes da foto nos scripts de captura
  (`scripts/ativar-app.swift`, novo; chamado em `provar-tauri-b11f19`,
  `provar-tauri-b11f11`, `provar-tauri-fatia-janela` e no harness
  `executar.mjs`): com a janela oculta o WKWebView não pinta e saía
  foto preta — provado com a base sem as correções (mesma tela preta;
  ativando, pinta e mostra o defeito original).

Tamanhos (`sips`, 2026-12-11 22:0x):
`capturas-prova-b11f19/153-claro-livre.png` 2382×1526,
`tauri-claro-livre.png` 2382×1526, `153-escuro-livre.png` 2382×1526,
`tauri-escuro-livre.png` 2382×1526 (janela 69,49,1191,763 dos dois lados).
Olhadas as quatro: cabeçalho `Sessão` nos dois lados e dois temas,
selo `Caderno` sem número nos dois lados e dois temas.

Caso `casca-livre` reprovado com a foto nova:
`SUMMA_TESTE_SO=casca-livre npm run test:janela` →
`✓ casca-livre (7.8 s) ... livre_px media=255 desvio=8 barra media=252`,
1/1, foto 2382×1526 (antes 3200×1606).

### D2/D3 — seguem `[~]` (dono nomeado)

Material gerado pelo tutor (DECISÃO D2, sem `printToPDF` no WKWebView) e
promoção/cópia sobre cursos reais (DECISÃO D3) **não foram provados
nesta fatia** — nenhuma captura/teste novo os fecha. Permanecem `[~]`
com dono na fatia do material PDF/promotion (nota no `PARIDADE.md`).

## 2) GeoGebra — determinismo do export (nenhuma marca mexida)

Método: exports PNG da bolha (1418×1168) já regenerados das duas
sessões — atalho e menu, claro e escuro, dos dois lados — em
`capturas-prova-janela/` (fatia janela); diff pixel a pixel (exato e
tolerância 8; concentrações por terços). Lacuna honesta: **não rodei
duas sessões novas por lado** (orquestrador mandou fechar); os pares
abaixo são atalho×menu dentro da mesma sessão por lado, que é o par de
gestos que a medição de 3,901% usou.

| Par | Pixels diferentes (exato) | Tol. 8 | Onde concentra |
|---|---|---|---|
| fiel×fiel claro (atalho×menu) | **0 (0,000%)** | 0 | — (MD5 igual `5b359ddb…`) |
| fiel×fiel escuro (atalho×menu) | **0 (0,000%)** | 0 | — |
| porte×porte claro (atalho×menu) | **0 (0,000%)** | 0 | — (MD5 igual `b20acc20…`) |
| porte×porte escuro (atalho×menu) | **0 (0,000%)** | 0 | — |
| fiel×porte claro (atalho×atalho) | **64613 (3,901%)** | 22280 (1,345%) | terço esquerdo 45350 (8,214%) — painel Álgebra; meio 8084 (1,464%); direita 11179 (2,025%) |
| fiel×porte escuro (atalho×atalho) | **65831 (3,975%)** | 22773 (1,375%) | esquerdo 46568 (8,435%); meio 8084; direita 11179 |

Saídas reais: `diferentes(exato)=64613 (3.901%)` no claro reproduz o
número das evidências da fatia janela (`RESULTADO-B11-JANELA-EVIDENCIAS.md`).
Veredito: dentro da sessão, os dois lados são determinísticos (0,000%
entre gestos); a deriva de 3,9% é **entre lados**, concentrada no terço
do painel Álgebra — não é ruído de captura repetida do mesmo lado
nestes pares. A regeneração entre sessões novas dos dois lados (o par
que as evidências comparou) não foi refeita aqui; fica como lacuna com
dono (orquestrador/fatia GeoGebra) antes de qualquer `[x]` — as marcas
dos itens GeoGebra e B8#9 **não foram alteradas** (nota no `PARIDADE.md`).

## 3) Par blob — fiel no mesmo tamanho; porte recaptura travada no ambiente

Fiel (`scripts/capturar-153-b11-blob.mjs`, janela 1191×795 → conteúdo
1191×763): `capturas/casca-b11-blob-153-claro.png` **2382×1526** e
`...-escuro.png` **2382×1526** (antes 1800×1336), com
`pixelMagenta=true` nos dois temas na saída do script.

Porte (`scripts/provar-tauri-b11f11.mjs figura11`): script ajustado
(bounds forçados 1191×763 fundidos no `estado.json`, semente
config/curso, ativação em laço durante a sonda que imprime). A sonda
`figura-ok: true png=true pixelMagenta=true previewed=true` foi provada
em sonda manual isolada com o mesmo ambiente do script (log em
`/tmp` da sessão), mas **pela via do script o marco não afirmou** nas
tentativas (impressão trava com a janela oculta; a foto do porte em
`capturas/casca-b11-blob-figura-*.png`, 2382×1526, é de 21:45 — run do
agente paralelo, não desta fatia). Lacuna honesta: par blob do porte
não recapturado por esta fatia; tamanhos batem (2382×1526 dos dois
lados nos arquivos em disco), conteúdo `blob:` provado no fiel e no
caminho de impressão do porte pela sonda manual. Nenhuma marca de
B8#9/blob foi alterada por esta fatia (nota no `PARIDADE.md`).

## Provas corridas nesta fatia

- `npm test` completo antes do build: **337 pass, 0 fail** (inclui a
  regressão nova de `tests/casca-estudo.test.mjs`).
- `node --test tests/casca-estudo.test.mjs`: 22 pass.
- `SUMMA_TESTE_SO=casca-livre npm run test:janela`: 1/1 verde, foto
  2382×1526 com `Sessão`.
- Capturas do par Nº3 nos dois temas (mesmo tamanho, olhadas uma a uma)
  e do blob fiel nos dois temas (`pixelMagenta=true`).
- Diffs GeoGebra da tabela acima (ferramenta em `/tmp` da sessão;
  reconstrói os 3,901% exatos do fiel×porte).

Fora por desenho (orquestrador, no merge): bundle assinado completo,
`test:janela` inteiro e `test:atualizador`.

## Limites honestos

- GeoGebra entre sessões novas não regenerado (só atalho×menu na mesma
  sessão); D2/D3 sem prova nova; blob do porte não recapturado pelo
  script (sonda manual verde, foto em disco é do agente paralelo).
- O `connect` embrulhado troca as listas servidas ao renderer na mesa
  livre; a sessão interna da loja fake do tutor continua existindo
  (mesma arquitetura da fatia 19) — só o anúncio ao renderer é o do
  índice livre, como no fiel.
- `test:janela` completo não rodado (só `casca-livre`, por instrução).
