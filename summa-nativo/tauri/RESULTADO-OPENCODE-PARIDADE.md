# RESULTADO — paridade do OpenCode real com a 1.5.3 (opencode-paridade)

Fatia local no Mac (rede + login copiado; nada de prova ao vivo no CI).
DECISÃO do Duet (19:10 BRT) sobre as 3 divergências da fatia
`opencode-real`: **seguir a 1.5.3 em tudo**. Esta entrega corrige (a), (b)
e (c) no porte e prova de novo dos dois lados, nos dois temas, com modelo
GRÁTIS e cópia dos dados do Lucas. Nenhum segredo neste arquivo: só ids de
provedor/modelo, caminhos de captura e metadados.

## Fontes da fiel 1.5.3 (só leitura, `f1-ref153-base/ref153`)

- **(a) Catálogo**: `src/generated/freemodels.core.js` —
  `$zenProvider` na linha 124 (devolve `"opencode"`), `$isFree` na
  linha 254 (Zen + custo zero ou id `-free`/`big-pickle`) e
  `$isFreeModel` na linha 270. O observável da fiel nesta prova: o
  `connect` lista **126 modelos em 4 provedores** (`meta`, `openai`,
  `opencode-go`, `xai`) e **nenhum do provedor `opencode` (Zen)**
  (`capturas-opencode-paridade/fiel-*-modelos.json`, 0 modelos Zen,
  32 do `opencode-go`). O grátis do Zen continua acessível ao host
  (a fiel clara da fatia anterior aceitou `opencode/deepseek-v4.1-flash-free`
  no `settings`), mas não entra na lista do connect — o seletor os vê
  com o catálogo completo.
- **(b) Provedores**: `src/opencode-providers-state.mjs` — `CURATED`
  na linha 19 (só `openai` e `xai`, por nome) e `providerView` na
  linha 216 (curados primeiro; demais conectados primeiro, só os que
  têm método). A subida do servidor ao listar:
  `src/agents/opencode-serve-owner.cjs:371` (`acquireAuth`). Observável:
  `openai=connected, xai=connected` nos dois temas
  (`fiel-*-provedores.json` e `fiel-escuro-provedores.png`: "ChatGPT
  OpenAI — Conectado", "Grok xAI — Conectado").
- **(c) Título da sessão**: `src/agents/opencode-adapter.cjs:204`
  (fallback `message('opencode.session.title')`) e
  `src/locales/pt-BR.json:1967` / `en.json:1967` (`"Summa"`).
  O marcador "(fake B.3)" é do nosso desenvolvimento, não existe na fiel.

## Mudanças (arquivos)

- `casca-real/tutor-fake.mjs` — `anotarModelos` ganha `keepFree`
  (padrão `false`): sem ele, o grátis do Zen sai da lista (o
  `annotate` da fiel); com ele, fica com o selo `free`.
- `casca-real/shim-boot.mjs` — `lerCatalogoTutor(keepFree = true)`
  (o seletor/`settings` mantém o completo); o connect fresco antes
  do motor estabelecido filtra com `keepFree: false`; a retomada já
  estabelecida mantém o completo. `garantirTutor` dos provedores
  passa a subir o servidor sem a guarda `tutorReal` (como o
  `acquireAuth` fiel). Rótulo inicial da sessão do tutor:
  `'Summa'` em `label` e `title` (nunca "(fake B.3)").
  Correção posterior do chip: `lerCatalogoTutor` espera o
  catálogo aquecer quando o serve responde `data` vazio
  (até 8 tentativas de 1 s) antes de devolver a lista — sem
  isso o connect de boot resolvia a seleção salva contra o
  vazio e o chip nascia "automático" (ver Lacunas).
- `casca-real/provedores-shim.mjs` — sem ponte ligada, nada de
  `unreachable` prematuro: sobe o servidor e lê `GET /api/integration`;
  falha de subida vira `unreachable` no `catch`, como a fiel.
- `casca.html` — só pelo gerador `scripts/gerar-shim-casca.mjs`
  (hash abaixo). `casca-real/src` intocado; `ESTADO.md`/`PARIDADE.md`
  intocados.
- `tests/casca-tutor.test.mjs` — casos (a)(b)(c) comportamentais
  (abaixo).
- `scripts/provar-opencode-real-copia.mjs` /
  `scripts/provar-fiel-opencode-real-copia.mjs` /
  `scripts/ax-definir-valor.swift` — scripts de prova ao vivo
  (da fatia anterior, ajustados: mensagem "Responda apenas: ok",
  fração corrigida do clique em Configurações e despejo AX da
  tela de provedores no porte).

## Testes vermelho → verde

Verde re-executado nesta sessão (o vermelho foi do agente anterior,
antes das mudanças (a)(b)(c); as asserções novas são as dos casos):

- `node --test tests/casca-tutor.test.mjs` — **20/20**:
  catálogo do connect sem o grátis do Zen e com `keepFree` no
  seletor; `settings` mantém o grátis do Zen e o chip resolve a
  seleção salva fora do connect; provedores sobem o serve e
  devolvem a lista curada da fiel (`openai`, `xai` conectados;
  demais conectados primeiro por nome); nenhum rótulo de sessão
  com o marcador fake. Caso novo do chip: com as duas primeiras
  respostas de `/api/model` vazias (serve aquecendo), o connect
  espera a lista e `state.model` resolve a seleção salva com o
  nome do modelo — vermelho com a espera desligada e verde com
  ela ligada, re-executado nas duas condições.
- Adjacentes: `casca-retomada-legada` +
  `casca-retomada-sidechat-legado` — **14/14** (tutor+retomadas
  34/34); `casca-tutor-b8` + `casca-tutor-bolhas` +
  `casca-tutor-b11` — **20/20**.

## Modelo grátis (custo zero)

- Escolhido: `opencode-go/muse-ember-1.1-free` — existe no catálogo
  já filtrado como a fiel (`gratisNaLista=true` no connect da fiel,
  nos dois temas) e respondeu nos dois lados.
- Custo zero: id `-free` do `opencode-go`; registrado pelo agente
  anterior com serve descartável na cópia (`/api/model` com custo
  zero provado) e re-confirmado aqui pelo envio real nos dois
  lados, sem erro de cobrança no log do serve da cópia.
- Mensagem curta nos dois lados: "Responda apenas: ok" → "ok",
  com retomada após fechar e reabrir na mesma base/cópia.

## Nova prova ao vivo (2 lados × 2 temas)

Quatro corridas locais, todas com saída 0, pelo
`scripts/isolamento-captura.mjs` (base temporária, semente
sintética pt-BR, `XDG_DATA_HOME`/`XDG_CONFIG_HOME` apontando só
para as cópias):

- Porte claro (`porte-claro-chat2.png`): dois turnos "ok" na mesma
  conversa após reabrir; cabeçalho "Conversa 1" (sem "(fake B.3)");
  chip "Muse Ember 1.1 Free" (após a correção do aquecimento —
  as corridas do porte desta entrega já nasceram com o build
  corrigido).
- Porte escuro (`porte-escuro-chat2.png`): idem no tema escuro,
  com o mesmo chip; turno do tema claro persistido na cópia
  somado ao novo.
- Fiel clara (`fiel-claro-chat2.png`): dois turnos "ok" após
  reabrir; chip "Muse Ember 1.1 Free"; connect com 126 modelos
  sem Zen (`fiel-claro-modelos.json`, `fiel-claro-connect.json`).
- Fiel escura (`fiel-escuro-chat2.png`): idem no tema escuro.

Prova complementar dos provedores do porte (sonda posterior, tema
claro, cópia recriada só para isto e já apagada — seção seguinte):
`porte-claro-provedores.png` mostra Configurações → Pastas e
programas com "ChatGPT OpenAI — Conectado" e "Grok xAI —
Conectado", igual à fiel (`fiel-claro-provedores.png`), e o log do
app registra `desk.opencodeProviders "GET /api/integration do serve"`
no caminho real (sem ponte prévia, como no `acquireAuth`).
Comparação lado a lado: curados `openai=connected, xai=connected`
nos dois lados; connect da fiel com 126 modelos e 0 do Zen;
no porte, o catálogo bruto do serve da cópia medido na sonda tem
92 modelos em 6 provedores no aquecimento (contagem instável por
momento, como já registrado na fatia anterior), com o modelo
grátis no índice 5 e custo `input=0, output=0` — custo zero
re-medido, não só herdado. O teto de 200 modelos é o mesmo dos
dois lados: `catalogoDoServe` no porte e `MAX_MODELS = 200` em
`opencode-catalog.cjs:27` (aplicado na linha 146) na fiel.

Build do porte: `scripts/build-macos-assinado.sh` pela trava
(`comum/pesado.sh`), identidade "Learning Canvas Code Signing"
(sem notarização: faltam APPLE_ID/APPLE_PASSWORD/APPLE_TEAM_ID).
O `.app` foi copiado para base própria dentro da cópia temporária
(nunca `/Applications`) e apagado com ela. Incidente registrado:
o primeiro build embutiu um `dist` velho (corrida de builds na
máquina compartilhada) e as duas primeiras corridas do porte
mostraram "Tutor sem resposta" com o rótulo antigo; corrigido com
`npm run build` (dist regenerado e conferido sem o marcador) +
rebuild assinado — as corridas boas acima são desse build.

## Cópia dos dados e integridade dos reais

- Método: mestra copiada dos reais pelo agente anterior
  (`meta/antes.json`, só caminho/tamanho/mtime). Derivação
  conferida por bytes (`cmp`): `opencode.db` e `auth.json` iguais
  em `master`/`porte`/`fiel`. A derivação da `fiel` foi por clone
  APFS (`cp -cR`, mesmo volume) após um `rsync -a` interrompido
  por lentidão extrema do disco externo; a igualdade foi provada
  pelo `cmp`, não pela ferramenta.
- Cada lado usou só a sua cópia (`porte/` ou `fiel/`) via XDG;
  os reais (`~/.local/share/opencode`, `~/.config/opencode`)
  nunca foram escritos pelos processos desta fatia.
- Depois (mesma varredura de metadados):
  - `auth.json`: **idêntico** — 2.316 bytes e mesmo `mtime_ns`
    (1789229617905086667) de antes/depois.
  - `data`: 4 alterados (`opencode.db`, `opencode.db-wal`,
    `log/opencode.log`, 1 saída em `shell/`), 36 novos,
    683 removidos (13.601 → 12.954 arquivos) — escritas dos
    serves vivos do Lucas (PIDs 27840/76726/90596 intocados;
    nenhum serve desta fatia ficou vivo ao fim).
  - `config`: 3.739 arquivos, 7 alterados, todos symlinks em
    `node_modules/.bin/`; nenhum arquivo de configuração mudou.
- A cópia inteira
  (`/Volumes/Hd 1tb/summa-slices/opencode-paridade-copia-Y8OSjv`:
  master, porte, fiel, app e meta) foi **apagada** ao fim, com as
  bases temporárias em `/tmp`; diretório confirmado inexistente.
- Varredura de segredos nos arquivos commitados (só contagens,
  sem imprimir valores): 0 hits reais. Dois hits benignos
  pré-existentes: o exemplo `@example` com chave fake de 12
  caracteres no doc do sanitizador (em `casca.html`) e a senha
  fake do serve de teste em `casca-tutor.test.mjs:112`.
- Segunda cópia (só para a sonda de provedores acima): recriada
  em `/tmp` a partir dos reais com snapshot novo, `master`
  derivada para `porte` por clone APFS (`cp -cR`) com `cmp`
  igual em `opencode.db`/`auth.json`, usada só pelo porte
  isolado e **apagada ao fim** (diretório e bases em `/tmp`
  confirmados inexistentes; nenhum serve da sonda ficou vivo).
  Reais conferidos de novo: `auth.json` idêntico (2.316 bytes,
  mesmo `mtime_ns`); `data` com 3 alterados (`opencode.db`,
  `opencode.db-wal`, `log/opencode.log` — serves vivos do
  Lucas); `config` com 0 alterados. Varredura de segredos
  refeita nos artefatos novos da sonda: 0 hits.
- Terceira cópia (só para as corridas do fix do chip): mesmo
  método, em `/tmp`, já apagada. Reais conferidos: `auth.json`
  idêntico; `data` com 2 alterados (`opencode.db-wal`,
  `log/opencode.log`); `config` com 0 alterados.

## Gates

- `node --check` nos dois scripts de prova: OK.
- Testes: 20/20 + 14/14 + 20/20 (acima).
- `npm run check`: sintaxe ok em 339 arquivos.
- `npm run verify:fidelidade`: ok — 673 arquivos conferem com
  desk/src v1.5.3.
- `cargo test --manifest-path src-tauri/Cargo.toml opencode`
  pela trava: 6 passed, 0 failed (328 filtrados) — gate da
  implementação; o fix do chip não toca Rust.
- `casca.html` pelo gerador, 3× idêntica:
  `c5c9a1ebfb3086b659a1dbf92608d2e5607f1ec07cfb10b8ae5c834a105362b1`.
- Disco no fim: `/` com 43.459.572 KiB livres; `/Volumes/Hd 1tb`
  com 257.261.020 KiB livres.

## Evidências commitadas (sanitizadas)

`capturas-opencode-paridade/`: `porte-claro-chat2.png`,
`porte-escuro-chat2.png`, `porte-claro-provedores.png`,
`fiel-claro-chat2.png`,
`fiel-escuro-chat2.png`, `fiel-claro-provedores.png`,
`fiel-escuro-provedores.png`, `fiel-claro-modelos.json`,
`fiel-escuro-modelos.json`, `fiel-claro-provedores.json`,
`fiel-escuro-provedores.json`, `fiel-claro-connect.json`,
`fiel-escuro-connect.json`. Nenhum token, login ou conteúdo de
`auth.json` em qualquer artefato.

## Lacunas e decisões

- Tela de provedores do porte: **fechada** pela sonda acima —
  `porte-claro-provedores.png` mostra ChatGPT/Grok conectados no
  porte, igual à fiel, além do teste (b).
- Chip do modelo no porte: **fechado**. A causa era o catálogo
  ainda vazio no connect de boot (0 modelos nas primeiras
  sondas, 92 em ~3 s): a seleção salva resolvia contra o vazio
  e o chip nascia "automático" sem repintar. Com a espera do
  aquecimento em `lerCatalogoTutor`, as corridas novas do porte
  mostram o chip "Muse Ember 1.1 Free" nos dois temas
  (`porte-claro-chat2.png`, `porte-escuro-chat2.png`), igual à
  fiel. A resolução da seleção já tinha cobertura de teste; o
  caso novo cobre o aquecimento (vermelho sem a espera, verde
  com ela).
- `[~]` Na fiel, a detecção de resposta no DOM expirou os 60 s
  sob contenção (`resposta detectada no DOM: false` nos dois
  temas), mas as capturas de retomada mostram os dois turnos
  respondidos "ok" nos dois lados.
- `[~]` O catálogo vivo do porte não foi despejado em JSON (o
  script do porte despeja só a árvore AX do chat); a igualdade
  com a fiel está provada pelo teste (a), pelos 126 modelos sem
  Zen da fiel e pelo porte respondendo com o grátis do catálogo
  filtrado.
- Item 4 da PARIDADE (`Host OpenCode`) segue `[~]` até a
  revisão/merge desta fatia (PARIDADE não editada aqui).

## Commit

Commit local da implementação:
`3a6dd2727341c15f083eb0039303be3705f8ff3b` (sem push, sem trailer).
Este registro de hash entra num segundo commit só de documento;
a árvore fica limpa na branch `t3/opencode-paridade`.
A prova complementar de provedores/chip acima entra num terceiro
commit só de evidência sanitizada + este arquivo (sem mudança de
código); hash no `git log` da branch.
A correção do chip (espera do catálogo + teste + casca.html novo)
entra num quarto commit com este arquivo e as capturas novas do
porte; hashes no `git log` da branch.

