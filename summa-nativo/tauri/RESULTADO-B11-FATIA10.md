# RESULTADO B.11 — Fatia 10: DECISÃOs nº 27 (stat do mtime) e nº 28 (recusa de rodada)

Fecha as duas DECISÃOs devolvidas pelo Duet (revisão de 14:25 UTC, item 3)
na nota sidechat/passividade do `fase-1/PARIDADE.md`:

- **nº 27** — comando Rust de stat somente leitura do mtime do `.xopp` do
  estado, exposto no shim com o contrato do host fiel e ligado ao
  `passividade-shim.mjs`. O caminho "estudou no caderno" (mudança de mtime
  conta como tentativa e zera a sequência) estava morto no porte.
- **nº 28** — superfície completa `roundsLocked`/`recusaRodada` reproduzida
  no porte sem editar o renderer fiel (`casca-real/src/` byte-fiel).

Commits desta fatia (sem push, sem trailer):

- `45f4f31` — nº 27: Rust + shims + testes.
- `af6c51c` — nº 28: superfície da rodada + testes.
- o commit de capturas + este RESULTADO + o PARIDADE (SHA no fim do arquivo
  quando este texto for relido no histórico).

## 1. Diagnóstico fiel × porte

### Nº 27 — quem lê o mtime no fiel

- `/tmp/summa-nativo-ref/desk/passivity-host.cjs:8-11` — `notebookMtime(file)`:
  devolve `fs.statSync(file).mtimeMs` só se o caminho está no conjunto
  `allowedXopp` **e** termina em `.xopp`; qualquer falha devolve `null`.
- `passivity-host.cjs:28` — chamado com `state().study?.xopp` a cada fato de
  passividade (o núcleo Bend compara com o mtime anterior e conta tentativa).
- Quem autoriza: `desk/study.cjs:16-22` (`authorizeRestoredStudy`, no boot a
  partir do estudo restaurado — chamado em `course-state-host.cjs:234`,
  dentro de `initialData`) e o diálogo `#pick-xopp`
  (`src/main.mjs:120`, o host autoriza o caminho escolhido).
  `desk/xopp-authorization.cjs` guarda caminho cru **e** canônico (realpath).
- O save do estado zera o que não está autorizado:
  `desk/desk-state-host.cjs` (`save()`): `if (study.xopp && !allowedXopp.has(study.xopp)) study.xopp = ''`.
- O boot monta o estado vivo do `study` do **nível superior** do `desk.json`
  (`src/boot-host.mts`, `loadBootState` + `sanitizeState`); o
  `courseStates[curso].study` entra depois, no `applyCourse`. A semente da
  prova 1.5.3 precisou dos dois (ver §3).

No porte, antes desta fatia: não havia comando de stat; o `mtime` da
passividade era sempre nulo e o caminho "tentativa no caderno" nunca contava.

### Nº 28 — a superfície da recusa no fiel

- `desk/no-hints-host.cjs:53-56` — `locked()` consulta o núcleo Bend
  (`rodadasemdicas`): `recusaMensagem(Rodada.<fase>)` é verdadeira em
  `Tentando`, falsa em `Entregue`/`Abandonada`.
- `desk/main.cjs:146` — `roundsLocked: () => rounds.locked()` exposto ao
  renderer/hosts.
- `desk/src/boot-host.mts:250` — `roundRefusal` ligado ao sidechat;
  `desk/sidechat-manager.cjs:548-552` — prompt recusado devolve
  `{sent: false, retryable: false, error}` sem enviar.
- `desk/tutor-prompt-host.cjs:44` — o `pi-prompt` do tutor principal **lança**
  `Error(texto)` quando travado; `:164` — o `deliver` também recusa.
- Renderer (byte-fiel, o mesmo nos dois lados): `src/no-hints-round.mjs:17-20`
  (`roundLocked()` via `examRound('view')` → toast) e `:42-48`; uso em
  `src/chat.mjs:282` e `src/context-dock.mjs:99` (linha do dock).
- Texto: `exam.round.noHints` — pt-BR "Sem dicas até você entregar"
  (`locales/pt-BR.json:3`), en "No hints until you submit" (`en.json:3`).

No porte, antes desta fatia: sem `roundsLocked`, propor/enviar com a rodada
travada se comportava diferente da fiel (só o toast do renderer existia).

## 2. O que mudou

### Nº 27 (commit `45f4f31`)

- Rust — `src-tauri/src/janela.rs:44` `mtime_de_arquivo` e `:67` comando
  `casca_xopp_mtime`: stat **somente leitura**; devolve o mtime (ms desde a
  época, o mesmo `mtimeMs` do host fiel) só para arquivo regular com
  extensão `.xopp` (case-insensitive); ausente/ilegível/errado → `None`.
  Nunca escreve, nunca cria, nunca lança para o renderer. Registrado em
  `src-tauri/src/lib.rs:1171` no padrão `casca_*`.
- `casca-real/passividade-shim.mjs:108` — `fatosPassividade` virou async e
  consome o `mtimeXopp` real (o host fiel usa `statSync`; o invoke do Tauri
  é async, então o await mora no shim; `apoio-shim` já era async).
- `casca-real/shim-boot.mjs:411` — conjunto `xoppAutorizados` nos papéis do
  `allowedXopp` fiel: nasce do `estado.study.xopp` restaurado (papel do
  `authorizeRestoredStudy`) e aceita o caminho que o renderer grava no
  dataset do `#pick-xopp` após o diálogo (`autorizarXoppEscolhido`, `:417`;
  as mesmas duas fontes de autorização da fiel). O gate fica em `:457-458`:
  fora do conjunto, o invoke nem é chamado. O Rust ainda exige `.xopp`
  regular — duas camadas, como na fiel (autorização no host + extensão).

### Nº 28 (commit `af6c51c`)

- `casca-real/estudo-shim.mjs:1560` — `rodadaTravada()`: registro da sessão
  corrente + `noHintsCore.recusaMensagem({$: 'Rodada.<fase>'})` (o mesmo
  núcleo Bend puro que a fiel usa). `:1566` — `recusaRodada()` devolve o
  texto `exam.round.noHints` (pt/en via `deps.textoSemDicas`; `:1829-1830`
  exporta os dois).
- `casca-real/sidechat-shim.mjs` — o prompt faz `await deps.recusaRodada()`
  e, travado, devolve `{sent:false, retryable:false, error}` (espelho do
  manager fiel), sem enviar.
- `casca-real/apoio-shim.mjs` — o prompt do tutor principal lança
  `Error(recusa)` antes de contatar o tutor (espelho do `pi-prompt` fiel
  citado acima). O renderer transplantado já toasta via `roundLocked()`;
  a camada de host é a segunda linha, como na fiel.
- `casca-real/shim-boot.mjs` — passa `textoSemDicas` (pt/en literais dos
  locales fiéis, pelo idioma da UI) e liga `recusaRodada` ao lateral e ao
  tutor.

Renderer fiel intacto: nenhuma edição em `casca-real/src/`.

## 3. Sondas e saídas reais

Scripts: `scripts/provar-tauri-b11f10.mjs` (porte, bundle com env
`SUMMA_NATIVO_CASCA_DIR`/`SUMMA_NATIVO_TEMA`, HOME/TMPDIR isolados, fake do
repo) e `scripts/capturar-153-b11f10.mjs` (1.5.3 isolada por CDP, cópia
própria `ditto` de `/tmp/summa-nativo-ref/desk`, apagada ao fim da fatia).
Sondas novas dentro de `sondarProvaLateral` no shim-boot (`passividade2` e
`rodada`), com marcos `sondaF10` no log.

### Nº 27 — aviso na 5ª sem tentativa; toque no `.xopp` sintético some com o aviso

Manipulação de fixture **nomeada**: avançar o mtime do `.xopp` sintético da
semente isolada com `utimesSync` (+60 s) nos dois lados. Desenhar de verdade
no Xournal++ não foi exercitado (o que o núcleo lê é o mtime; o desenho só
muda o mtime).

- Porte (log da sonda): `mtime-base 1797002387705.3303` (valor real vindo do
  comando Rust); aviso-sim → toque detectado → aviso-nao, nos dois temas.
- 1.5.3 isolada (log do script): `aviso de passividade: apareceu` →
  `desk.json study.xopp antes do toque: <caminho do .xopp sintético>` →
  `aviso após o toque: sumiu (tentativa contada)`, nos dois temas.
  Diagnóstico do caminho: sem o `study` no nível superior do `desk.json`
  semeado, o save da fiel zerava `xopp` (`allowedXopp` sem o caminho) e o
  stat lia nulo — a semente passou a gravar o mesmo estudo nos dois lugares,
  como um `desk.json` gravado pela fiel. O script também reaplica o dataset
  do `#pick-xopp` via CDP antes do toque (fixture nomeada no código),
  garantindo que o snapshot do save leve o caminho ao host.

### Nº 28 — mesmo estado travado dos dois lados

- Porte: a sonda abre a rodada pela UI (aba Plano) sobre a semente da fatia 8;
  travada-recusada (toast, texto recusado intacto no composer, linha do dock)
  → depois destravada-enviada com a resposta do fake, nos dois temas.
- 1.5.3 isolada: registro semeado em `exam-rounds/` no formato do host fiel
  (sha256 de `[curso, basename da sessão]`, fase `Tentando`). Log:
  `recusa visível ao abrir: sim`, `recusa após enviar: visível`,
  `sair da rodada: clicou Sair da rodada`, `envio destravado: clicou #send`,
  nos dois temas. Nas fotos `153-*-rodada-livre-*` a rodada saiu (painel
  some, volta a "Questão ativa"); a linha da resposta do fake ficou fora da
  dobra do composer nessas duas fotos — o caminho destravado com resposta
  pintada está nas fotos do porte (`casca-b11f10-rodada-livre-*`).

### Capturas (16, só janela, todas olhadas antes do commit)

`tauri/capturas-prova-b11f10/`:

- Nº 27 porte: `casca-b11f10-passividade2-{aviso,semaviso}-{claro,escuro}.png`
- Nº 27 fiel: `153-b11f10-passividade2-{aviso,semaviso}-{claro,escuro}.png`
  (nas fotos sem-aviso da fiel o composer guarda o texto "e agora?" do envio
  seguinte; o ponto provado é o aviso ausente — o bloco volta a "Questão ativa")
- Nº 28 porte: `casca-b11f10-rodada-{travada,livre}-{claro,escuro}.png`
- Nº 28 fiel: `153-b11f10-rodada-{travada,livre}-{claro,escuro}.png`

## 4. Testes

- `npm test` — **185 pass / 0 fail** (HEAD da fatia 9: 180; +5 em
  `tests/casca-b11-fatia10.test.mjs`: fatos de passividade com mtime
  real/nulo; tracker do renderer — mudança de mtime conta tentativa, zera a
  sequência e limpa o aviso; `rodadaTravada`/`recusaRodada` em
  Tentando/Entregue/Abandonada/sem registro; lateral travado/destravado;
  prompt principal travado lança sem contatar o tutor e destravado passa).
  `tests/casca-b11-fatia5.test.mjs` atualizado para o `await` em
  `fatosPassividade`.
- `cargo test` pela trava (`comum/pesado.sh`, `CARGO_TARGET_DIR` no cache
  tauri) — **83 passed / 0 failed / 1 ignored** (HEAD: 81/0/1; +2 em
  `janela.rs`: presente devolve mtime > 0 sem modificar o arquivo —
  mtime/conteúdo conferidos antes/depois; ausente ou extensão errada → `None`).

## 5. Limites honestos

- O toque no caderno foi provado por manipulação do mtime do `.xopp`
  sintético (fixture nomeada), não desenhando no Xournal++. O contrato
  exercitado é o mesmo que o desenho real produz (mtime muda).
- A autorização do porte espelha as duas fontes fiéis (estudo restaurado e
  `#pick-xopp`); o diálogo nativo de escolha do arquivo não foi clicado nas
  sondas — o caminho do dataset foi semeado/reaplicado como fixture.
- Nas fotos livres da fiel (§3) a resposta do fake não aparece em quadro;
  a saída da rodada e o clique de envio estão no log do script.
- Nenhuma diferença visível inevitável restou: **não há DECISÃO B.11 nº 31**
  nesta fatia.

## 6. Marca no PARIDADE

Nº 27 e nº 28 fechados com pares dos dois temas dos dois lados: a nota
sidechat/passividade vira `[x]` e a contagem do cabeçalho passa a
**45 `[x]`, 15 `[~]`, 0 `[ ]`**. O orquestrador confere as fotos antes do
merge e pode reverter a marca.

