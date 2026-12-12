# RESULTADO B.11 — Decisões do recheck D29 (R1 retry, R2 plist binário, R3 dedup)

> **Repreparo 2 (12/12/2026):** este arquivo entrou por transplante dos 5 commits
> da prep (`t3/b11-d29-rebase-prep` @ `fdcf676`, sobre a base antiga `caa6f4f`)
> para a mainline `d6a2642`, sem mudar nenhuma caixa do PARIDADE nem o
> comportamento da fatia. Mapa, conflitos e números reais do repreparo em
> `RESULTADO-B11-D29-REPREP2.md`; os números de suíte citados abaixo são os da
> base da prep.

Implementação das três DECISÃOs registradas no recheck D29
(`RESULTADO-B11-D29-RECHECK.md`, R1–R3), item a item contra a fiel 1.5.3 em
`/tmp/summa-nativo-ref` (somente leitura) e contra o porte em
`summa-nativo/tauri/`. Base: `f795488` (`t3/b11-d29-recheck-r2`) — o tip
local de `summa-nativo/fase-1` (`75823ce`) **não** contém a fatia D29 nem o
recheck (conferido por `merge-base --is-ancestor`: os dois estão na fila de
merge do orquestrador, fora do tip), então não há onde aplicar R1–R3 naquela
árvore; esta fatia empilha sobre o recheck, no mesmo padrão dele sobre a
D29. Ordem de merge esperada: D29 → recheck → decisões.
Nenhum app/GUI lançado; nada em `casca-real/src/` (renderer byte-intocado,
`verify:fidelidade` verde). Endpoint/chave/default-on seguem `[~]` do Lucas
(D29.7): nada inventado, nenhuma feature ligada.

## Tabela fiel × antes × depois

| Item | Fiel 1.5.3 (`/tmp/summa-nativo-ref`) | Porte antes (base `f795488`) | Porte depois (esta fatia) |
|---|---|---|---|
| R1 — retry único da API | `desk/updater-check.cjs:30-49` (`defaultFetchJson`): até 2 tentativas; transitório = erro de rede/timeout ou HTTP 408/429/502/503/504; espera = `Retry-After` (segundos ou data HTTP) senão 1 s; espera `> 3 s` ou inválida desiste; nunca uma terceira | Um GET só (`sobre.rs` `buscar_json_ultimo`): falha transitória virava "não dá para conferir daqui" até o próximo clique | O mesmo laço de 2 tentativas no `buscar_json_ultimo`, com `Retry-After` em segundos (fração inclusa) e nos três formatos HTTP-date, teto de 3 s e os mesmos status transitórios |
| R2 — plist binário do bundle | `desk/components.cjs:77-87`: `PlistBuddy` e `plutil` leem o `Info.plist` — as duas ferramentas da Apple aceitam plist XML **e** binário (`bplist00`) | Leitura de texto XML (`extrair_versao_plist`); binário virava vazio (versão desconhecida) | Leitor `bplist00` próprio no Rust (dict do topo, string ASCII/UTF-16BE), despachado pela magia `bplist00` no comando do macOS; XML segue como antes |
| R3 — dedup de GETs em voo | `desk/updater-check.cjs:149-155` (`sharedFetchJson`): mapa por URL; pedidos simultâneos dividem a resposta; limpa no `finally` ao assentar | Cada clique repetia o GET da API (dois cliques rápidos = dois GETs públicos) | Voo único da costura JSON na fábrica do coletor (`criarComponentesAtualizador`): simultâneos dividem, assentado limpa no `finally` — espelho do mapa fiel (a URL mora no comando Rust; há um único GET JSON) |

## R1 — Retry único da reserva da API (fiel `defaultFetchJson`)

Prova fiel lida em `desk/updater-check.cjs:30-49`: o laço tenta no máximo
duas vezes; é transitório erro de rede (`TypeError` do fetch),
`TimeoutError`/`AbortError` ou status 408/429/502/503/504; o atraso sai do
`Retry-After` — `Number(after)` (segundos, fração inclusa) ou
`Date.parse(after) - Date.now()` para data — e sem o cabeçalho vale 1 s;
atraso não-finito ou `> 3000` ms desiste na hora (o comentário fiel: cooldown
longo do servidor pertence ao próximo clique manual, não a uma UI dormindo);
a espera usa `Math.max(0, delay)`. Só o GET JSON metadata tem a política
(prompts/ZIP fora — comentário `:28-29`); a página `releases/latest`
(`defaultFetchPage:85-87`) **não** retenta na fiel, e aqui também não.

No porte, `buscar_json_ultimo` (`src-tauri/src/sobre.rs`) vira o laço espelho
sobre um helper de uma tentativa (`buscar_json_uma_tentativa`): erro de envio
do reqwest (rede/timeout) é transitório como o `TypeError` fiel; status fora
da lista ou erro de leitura do corpo é final com a mesma mensagem nomeada de
antes (`casca_xournal_ultima_json: recebido HTTP …`). As decisões puras são
funções nomeadas e testadas sem rede: `status_transitorio_para_retry`,
`atraso_para_retry` (cabeçalho ausente → 1 s; número → segundos × 1000;
data HTTP → delta até ela; inválido ou `> 3 s` → `None`, sem retentar) e
`epoch_ms_de_data_http` (IMF-fixdate, RFC 850 e asctime — os três formatos
`HTTP-date` da RFC 9110). A espera é `thread::sleep` limitada a 3 s: o crate
não tem `tokio` direto (só via `tauri::async_runtime`, sem re-export de
sleep) e a espera só ocorre no caminho de falha transitória do clique manual.

Testes (loopback, sem rede externa): `json_retenta_uma_vez_apos_503_transitorio`
(503 com `Retry-After: 0` → 200 na segunda, 2 pedidos) falhou antes
(1 pedido, erro) e passa depois; guardas `json_nao_retenta_apos_403_final`
(403: 1 pedido, erro nomeado) e `json_nao_retenta_quando_retry_after_passa_de_3s`
(503 com `Retry-After: 60`: 1 pedido) passam antes e depois; unitários de
`atraso_para_retry`/`epoch_ms_de_data_http` cobrem segundos, fração, data
futura/passada/inválida e os três formatos.

## R2 — Plist binário aceito (fiel aceita: provado antes de codar)

A fiel **aceita** plist binário: em `desk/components.cjs:77-87` ela nunca lê
o arquivo como texto — roda `/usr/libexec/PlistBuddy -c "Print
:CFBundleShortVersionString"` e, se falhar, `plutil -extract
CFBundleShortVersionString raw`. As duas ferramentas da Apple parseiam XML e
binário. Prova executada nesta fatia: uma fixture `bplist00` mínima (dict de
um par, 81 bytes) foi lida pelos dois binários reais — `plutil` e
`PlistBuddy` devolveram `1.2.5`. Como a fiel aceita, o porte passa a aceitar.

O porte lê bytes (`std::fs::read`) no ramo macOS de `casca_xournal_versao` e
despacha: magia `bplist00` → `extrair_versao_plist_binario`; resto → texto
UTF-8 com o `extrair_versao_plist` de antes (comportamento XML intacto). O
leitor binário é próprio, sem dependência nova: lê o trailer (tamanho/formato
da tabela de offsets, número de objetos, objeto do topo, início da tabela),
resolve o dict do topo, compara as chaves string (ASCII ou UTF-16BE) e devolve
o valor string de `CFBundleShortVersionString`; qualquer truncamento ou tipo
inesperado devolve vazio (versão desconhecida, nunca inventada — mesma regra
do ramo XML).

Testes: `plist_binario_le_a_versao_curta` (a fixture validada nos binários da
Apple) falhou antes (stub vazio) e passa depois;
`plist_binario_truncado_ou_sem_chave_devolve_vazio` guarda os cortes.
O `.app` distribuído traz plist XML, então o caso binário segue sendo o
config exótico do recheck — *visível: não* no caso normal, como antes.

## R3 — Dedup do GET da API em voo

A fiel divide uma única resposta entre pedidos simultâneos da mesma URL no
`sharedFetchJson` (`desk/updater-check.cjs:149-155`), usado pela reserva da
API e pela lista de tags — **não** pela página (`fetchPageRelease` não passa
pelo mapa). No porte, a fábrica `criarComponentesAtualizador`
(`casca-real/atualizador-componentes-shim.mjs`) guarda um voo único da
costura JSON (`buscarJsonCompartilhado`): o primeiro pedido abre o invoke de
`casca_xournal_ultima_json`, os simultâneos recebem a mesma promise e o
`finally` limpa ao assentar, como no `finally` fiel. A URL é constante do
comando Rust, então um voo só cobre o "mesma URL" do contrato. O GET da
página segue um por pedido, como na fiel.

Teste: `D29: GETs concorrentes da API dividem uma única resposta no coletor
(dedup fiel)` com os fakes nomeados `criarInvocadorGetsConcorrentesFalso` (a
página falha na hora; o JSON só responde quando o teste libera) e
`criarFatosComponentesFalso` — dois `components({manual:true})` concorrentes
fazem 1 GET da API e os dois recebem a mesma linha; depois de assentar, o
clique seguinte busca de novo (2º GET). Antes da correção: 2 GETs
(`2 !== 1`, EXIT=1). A casca gerada foi regerada pelo
`scripts/gerar-shim-casca.mjs` (diff = módulo do atualizador + hashes CSP).

## Provas (saídas reais)

Comandos em `summa-nativo/tauri/` (servidor de saída completo em arquivo;
`EXIT=` lido do arquivo ao fim de cada um):

- **R3 vermelho:** `node --test --test-name-pattern="GETs concorrentes"
  tests/casca-b11-updater-componentes.test.mjs` → `2 !== 1`, `EXIT=1`.
  **Verde** depois da dedup: mesmo comando → 1 pass, `EXIT=0`; arquivo
  inteiro → **18 pass / 0 fail** (17 anteriores intactos + 1 novo).
- **R2 vermelho:** `cargo test --lib sobre` (via `comum/pesado.sh`) com o
  stub vazio → `plist_binario_le_a_versao_curta ... FAILED`. A mesma corrida
  expôs um defeito da fixture do retry (o `join` esperava um segundo pedido
  que o código antigo nunca fazia): a fixture virou accept não-bloqueante
  com prazo de ociosidade, sem mudar nenhuma asserção.
- **R1 vermelho:** `cargo test --lib
  json_retenta_uma_vez_apos_503_transitorio` (via pesado) →
  `0 passed; 1 failed`, `EXIT=101`, com a mensagem
  `casca_xournal_ultima_json: recebido HTTP 503; esperado 200 …` (o GET único
  antigo devolvendo o 503 sem retentar).
- **Verde direcionado Rust:** `cargo test --lib sobre` (via pesado) →
  **16 passed, 0 failed, `EXIT=0`** (os 7 novos desta fatia:
  `plist_binario_le_a_versao_curta`,
  `plist_binario_truncado_ou_sem_chave_devolve_vazio`,
  `plist_de_bytes_aceita_xml_e_binario`,
  `retry_atraso_respeita_segundos_data_e_teto`,
  `json_retenta_uma_vez_apos_503_transitorio`,
  `json_nao_retenta_apos_403_final`,
  `json_nao_retenta_quando_retry_after_passa_de_3s`).
- `node scripts/gerar-shim-casca.mjs` → `EXIT=0` (hash CSP do módulo em 3
  ocorrências; diff da casca = dedup + hashes, nada mais).
- `npm test` → **477 pass / 0 fail**, `EXIT=0` (476 da base + 1 novo do R3).
- `npm run check` → sintaxe ok em 212 arquivos, `EXIT=0`.
- `npm run verify:fidelidade` → 673 arquivos conferem com `desk/src`
  v1.5.3, `EXIT=0` (renderer intacto; `casca-real/src/` sem diff).
- `cargo test` completo (via `comum/pesado.sh`, `CARGO_TARGET_DIR`
  compartilhado) → **139 passed, 0 failed, 1 ignored**, `EXIT=0`
  (132 da base + 7 novos desta fatia).

## Limites honestos

- `Date.parse` da fiel aceita formatos de data além dos três `HTTP-date` da
  RFC 9110; um `Retry-After` exótico nesses formatos não retenta aqui (na
  fiel retentaria). GitHub e proxies HTTP falam os três formatos — divergência
  residual nomeada, não silenciosa.
- A espera do retry é `thread::sleep` na tarefa async do comando (≤ 3 s, só
  sob falha transitória no clique): sem `tokio` direto no crate, é o custo
  aceito para não adicionar dependência; o runtime multi-thread do Tauri não
  trava por causa dela no caminho normal (sem falha, sem espera).
- O leitor binário cobre dict do topo com valores string ASCII/UTF-16BE —
  exatamente o formato do `CFBundleShortVersionString`. Plist binário com
  outra forma (dict aninhado, chave UTF-8 — não existe em bplist —, valor não
  string) devolve vazio, como o XML sem a chave.
- Rede real do GitHub não foi exercida: retry e dedup provados em loopback
  (Rust) e fakes nomeados (JS), como nas fatias D29/recheck.
- Par visual do Sobre e Windows/Linux seguem donos das fatias próprias
  (D29.8); o ramo de plist só existe no macOS, como antes.

## Não-verificado

- Par visual claro/escuro × pt/en do Sobre com as linhas reais (sem GUI
  nesta fatia, D29.8).
- Windows/Linux: alvo e `--version` fora do macOS seguem verificação final.
- Comportamento sob rede real (redirect/JSON verdadeiros, `Retry-After`
  verdadeiro do GitHub): só fixture loopback e fakes.
