# RESULTADO B.11 — Atualizador: as linhas de `components` (D29)

> **Repreparo 2 (12/12/2026):** este arquivo entrou por transplante dos 5 commits
> da prep (`t3/b11-d29-rebase-prep` @ `fdcf676`, sobre a base antiga `caa6f4f`)
> para a mainline `d6a2642`, sem mudar nenhuma caixa do PARIDADE nem o
> comportamento da fatia. Mapa, conflitos e números reais do repreparo em
> `RESULTADO-B11-D29-REPREP2.md`; os números de suíte citados abaixo são os da
> base da prep.

Fatia do atualizador (D29 do Duet, inventário R12-followup): o stub provisório
do `desk.components` sai do estado "só a forma" e ganha produtor real no
porte Tauri, espelho 1:1 do host fiel 1.5.3 — mesmos fatos, mesmo formato
`{rows}`, mesmos textos nos dois idiomas. O renderer não muda um byte
(`casca-real/src/` intocado; `verificar-fidelidade-renderer` segue verde).

Base desta fatia: `t3/tauri-updater-componentes-b11` a partir de `9abf5e2`
(merge da R6). Os commits R12/followup (`257347b`, `a37bdb2`) **não** estão
nesta base: lá o stub virou `{rows:[]}` registrado; aqui ele era ainda o
mudo `async () => ({})`. Esta fatia substitui o stub nas duas bases — ao
mesclar, o orquestrador reconcilia o parágrafo do followup e a nota do
PARIDADE (não duplica a caixa).

## Veredito

- Antes: abrir o Sobre pintava as linhas "Verificando…" do renderer fiel e
  o produtor respondia pílulas vazias — o painel "O que a Mesa usa" ficava
  sem nenhuma linha (caminho **vivo**, produtor mudo).
- Depois: `desk.components({manual})` devolve as linhas reais do bundle —
  `opencode` (achado no PATH + `opencode --version` no Rust) e `xournal`
  (instalada medida no alvo da config; última sob clique ou do cache de
  24 h, pela página de releases do GitHub com a API de reserva). Sem linha
  de Node no bundle (#148 fiel do instalador): os três payloads declaram
  `usesSystemNode: false`, então a pintura "Verificando…" e as linhas
  concordam.
- Nenhuma caixa do PARIDADE flipada por esta fatia (a nota só registra).

## Quem produz e quem consome na fiel 1.5.3 (arquivo:linha)

Consulta em `/tmp/summa-nativo-ref` (somente leitura). O contrato é
`{rows: [{id, label, version, state, latest, note, hint, link, linkLabel,
canUpdate}]}` — o renderer nunca mede nada; só desenha.

| Papel fiel | Onde |
|---|---|
| Produtor (`collect`) | `desk/components.cjs:61-188`: carrega config (`desk/config.cjs:43` via `config()`), lê o cache `update.json` (`desk/updater-core.cjs:22,27`), monta por id e devolve `componentIds` |
| Ordem das linhas | `core/dialogsview.bend:839-844`: `opencode`, `node`, `xournal` — a **Mesa entra no mapa mas é filtrada fora** (a versão dela vai no `updateCheck`, não nas linhas). Corrige o atalho "Mesa/Node/Xournal/OpenCode" do followup R12 §2.8 |
| Linha OpenCode | `desk/components.cjs:91-112`: fato injetado `opencodeFacts()` (`desk/update-host.cjs:75-85`, alimentado pelo prime do boot em `desk/main.cjs:437-444` + `desk/src/agents/opencode-version.cjs:44-64`, `opencode --version` síncrono com cache por mtime). `parseVersion` em `components.cjs:22-26`; major `< 2` → warn com a nota do corte (`core/dialogsview.bend:830-837`); não achado → hint "Não está instalado." |
| Linha Node | `desk/components.cjs:30-35,116-143`: `node --version` do sistema (timeout 8 s, `defaultRun` `:28`) ou, sem sistema, o embutido do Electron; corte 22.19 no núcleo (`dialogsview.bend:846-854`). **Só existe quando `systemNode`** (`desktop/update-host.cjs:86` + regra #148 de `desk/components.cjs:13-18`: instalador AppImage/.exe/DMG não tem Node de sistema — o updater roda no app) |
| Linha Xournal++ | `desk/components.cjs:37-57,145-183`: alvo = `config.xournalPath` ou `/Applications/Xournal++.app` no macOS; instalada pelo `CFBundleShortVersionString` (PlistBuddy/plutil) ou `<alvo> --version`; última pelo `xournalLatest` (`desk/updater-check.cjs:183-208`): sem clique, cache fresco de 24 h (`desk/updater-core.cjs:27`); com clique, redirect de `…/releases/latest` validado mesma-origem/repo/tag `vX.Y.Z` (`updater-check.cjs:129-181`, `:205-208`), API pública como reserva (`XOURNAL_RELEASES_URL`, `updater-core.cjs:32`). Só informa: `canUpdate: false` sempre |
| Estados | `desk/components.cjs:59` (`rowState`) → `compOk/CompWarn/CompOutdated/CompUnknown/CompOffline` do núcleo (`core/dialogsview.bend:856-883`); o host traduz para `ok/warn/outdated/unknown` |
| Fiação host | `desk/update-host.cjs:396-404` registra `components` (+ `opencodeFacts`) com `registrar.handle`; `desk/preload.cjs:587` expõe `desk.components` |
| Consumidor | `desk/src/about-update.mjs:157-168` (`refreshComponents`: `desk.components({manual})`, `?.rows \|\| []`, erro com toast só no manual), `:117-127` (pinta "Verificando…" antes), `:170-183` (`openAbout`) → `desk/src/tool-notices.mjs:16-20` → `desk/src/dialogs.mjs:211-252` (`renderComponentRows`) e `:254-329` (detalhe/estado/desc/link) |
| Tela | `desk/index.html:666-720`: o diálogo `#about-dialog` ("O que a Mesa usa", `#component-rows:686`, botão "Verificar agora" `:696`). Entradas vivas: menu Ajuda → Sobre, comando `about`, `onMenuAbout` e `CheckUpdate` da faixa (`about-update.mjs:129-155`) |
| Textos do produtor | `desk/src/locales/pt-BR.json` e `en.json`, chaves `component.*` (rótulo do Node, hints, "Abrir o site/Open the website", notas dos cortes). Os textos de estado ("em dia/up to date", "não dá para conferir daqui/cannot be checked from here") são do renderer/núcleo, intactos no porte |

O caminho no porte **antes** desta fatia: vivo e mudo. O renderer fiel
chamava `desk.components({manual:false})` ao abrir o Sobre (e `manual:true`
no "Verificar agora"); o shim respondia o stub e o painel esvaziava. A
forma já era a fiel; só faltava o produtor — é o que esta fatia porta.

## O que o porte faz agora (arquivo:linha)

| Papel porte | Onde |
|---|---|
| Produtor (espelho puro) | `casca-real/atualizador-componentes-shim.mjs:177` (`coletarComponentes`): a mesma montagem do `collect` fiel nas três linhas emitidas, com as costuras nomeadas injetadas; `ultimaVersaoXournalConhecida:119` (cache fresco/manual/página→API, tag estrita, grava pela costura), `tagDaUltimaPaginaXournal:90` (mesma validação de origem/repo), `alvoXournalComponente:77`, semver estrito e `isNewer` fiéis, textos `component.*` pt/en das locales 1.5.3 |
| Fatos do host | `src-tauri/src/sobre.rs`: `casca_xournal_versao:109` (plist direto no macOS; `<alvo> --version` com prazo de 8 s fora dele), `casca_opencode_fatos:135` (o `opencode_no_caminho` da B.6 em `config.rs:368` + `opencode --version` de 3 s em `spawn_blocking`, teto de 4096 bytes como na fiel), `casca_xournal_ultima_pagina:223` (GET com redirect manual, 10 s) e `casca_xournal_ultima_json:229` (reserva, 10 s) — registrados em `src-tauri/src/lib.rs:1339-1342`, módulo declarado em `lib.rs:25` |
| Fiação | `casca-real/shim-boot.mjs:54` (import), `:2497` (fábrica com idioma da UI, `xournalPath` da config isolada e cache em `localStorage` com a forma/TTL fiéis), `:2885` (`components: componentesAtualizador.components`, substituindo o stub); `usesSystemNode: false` nos payloads em `shim-boot.mjs:425,2635` e `config-metodos.mjs:241` |
| Casca gerada | `node scripts/gerar-shim-casca.mjs` com o módulo novo em `MODULOS_EMBUTIDOS` (`gerar-shim-casca.mjs:65`) e na regex de imports (`:90`) — **união preservada**: o diff do gerador só adiciona; `config-shim`, `pdf-grants-shim`, `link-confirm-shim`, `mini-shim` e os demais seguem embutidos. (Nesta base não existem `phone-shim`/`menu-alt-shim` — `ls casca-real/` sem os arquivos; quando as fatias deles mesclarem, entram pela mesma lista sem remover este.) |
| Consumidor | O `desk/src/about-update.mjs` fiel, byte a byte (`npm run verify:fidelidade` verde). Nada em `casca-real/src/` foi tocado |

## DECISÃOs (herda a numeração D29 do Duet; visível = muda o que se vê)

- **D29.1 Produtor portado como módulo irmão + comandos Rust; renderer intacto.**
  O `collect` fiel vira `coletarComponentes` puro com costuras injetadas e a
  produção liga nos `casca_*` de `sobre.rs` — o mesmo desenho de costuras dos
  testes da fiel. *Visível: não* (antes o painel nascia vazio pelo stub; o
  formato desenhado é o da 1.5.3).
- **D29.2 Node: o bundle não tem a linha (regra #148).** `systemNode: false`
  na fábrica e nos três payloads: o atualizador do porte é o plugin Tauri e
  não usa Node do sistema — igual ao instalador fiel (DMG/.exe/AppImage). O
  ramo do Node segue no coletor e é provado por fakes (é o modo-código da
  fiel). *Visível: sim* — duas linhas no bundle contra três do Electron em
  modo-código; igual ao artefato instalável da 1.5.3.
- **D29.3 OpenCode pelo fato real do porte.** Achado = binário no PATH (a
  detecção da B.6, `config.rs:368`) e versão = `opencode --version` lido na
  hora (3 s), sem o prime-cache por mtime da fiel. *Visível: não* — as
  linhas e estados são os mesmos; difere apenas no caso-limite "binário
  removido depois de um prime", que o porte não tem (não há prime).
- **D29.4 Xournal++ instalada sem PlistBuddy.** No macOS o Rust lê o
  `Info.plist` direto e extrai o `CFBundleShortVersionString`; fora do
  macOS, `<alvo> --version` com prazo, como na fiel. Mesmo alvo, mesma
  config, mesmo vazio-quando-ilegível. *Visível: não.*
- **D29.5 Última do Xournal++ pelos GETs do Rust; cache na webview.** O
  `connect-src 'self'` da casca (`casca.html`) veda o `fetch` direto do
  GitHub no shim — a página (redirect manual) e a API rodam no Rust com
  10 s, como o `https` do processo principal fiel; a validação
  origem/repo/tag fica no JS, espelho do `releaseFromRedirect`. O cache
  de 24 h mora no `localStorage` da webview (mesma forma `{version, at}`)
  em vez do `runtime/update.json` — o porte não tem esse arquivo. *Visível:
  não* (armazenamento e latência internos; os estados são os mesmos).
- **D29.6 Mesa fora das linhas, sem computar a linha morta.** A fiel monta a
  Mesa no mapa e a filtra por `componentIds`; o porte monta direto as três
  linhas emitidas. A versão da Mesa continua dona da faixa de atualização
  (`desk.updateCheck`), fora desta fatia. *Visível: não.*
- **D29.7 Residual nomeado — nada de dado de produção inventado.** Endpoint
  e chave reais do atualizador assinado e o default-on seguem decisão do
  Lucas (`RESULTADO-ATUALIZADOR.md`: `.invalid` + assinatura desligada até
  ele liberar; *visível: não* — nada muda no painel). A detecção ampla do
  OpenCode da fiel (prime por mtime, caminhos além do PATH) e o tutor real
  são transferência: se o binário viver fora do PATH do app, a linha diz
  "Não está instalado." mesmo havendo OpenCode na máquina (*visível: sim*,
  dono transferência). Nenhum endpoint, chave ou versão foi chutado: binário
  ausente ⇒ `encontrado: false`; GET falho ⇒ última desconhecida; tag não
 estável ⇒ nunca vira versão.
- **D29.8 Sem captura GUI nova (precedente do followup R12 §4).** A prova é
  de contrato: coletor puro nos dois idiomas com fakes nomeados + o caminho
  real `desk.components` pelo `shim-boot` inteiro. O par visual
  claro/escuro × pt/en do Sobre segue dono da verificação/fatia de
  capturas. *Visível: não* (método de prova, não de produto).

## O que o porte NÃO faz (limites honestos)

- Não mede Node do sistema no bundle (D29.2) e não detecta OpenCode fora do
  PATH nem faz prime de versão no boot (D29.3/D29.7). O tutor do porte segue
  o fake de medição; a linha do OpenCode descreve o binário real quando ele
  existe no PATH, não o fake que o chat usa no harness.
- A última do Xournal++ nunca é buscada ao abrir o Sobre (só clique manual
  ou cache < 24 h) — fiel em ambos os lados; e a busca é rede pública do
  GitHub (sem chave), não o endpoint do atualizador.
- O cache da última vive na webview: limpar os dados do app zera o
  "anteriormente conferido" (a última volta a desconhecida até o próximo
  clique). Nenhum arquivo novo no disco do usuário.
- `platform: 'darwin'` na fiação segue a convenção atual dos payloads do
  porte (a casca de medição é macOS): no Windows/Linux o alvo padrão do
  Xournal++ e o ramo do plist são verificação final (`RESULTADO-B11-R6`),
  não desta fatia.
- Sem par visual novo: quem abrir o Sobre na GUI de medição vê as duas
  linhas reais, mas esta fatia não produziu foto (guarda de dados sintéticos
  intacta; nenhuma GUI foi aberta).

## Provas (saídas reais desta fatia)

- `tests/casca-b11-updater-componentes.test.mjs` — **14 testes novos, todos
  verdes**: coletor puro com os fakes nomeados (`criarBuscadorLocalizacaoUltimaFalso`,
  `criarBuscadorJsonUltimaFalso`, `criarLeitorVersaoXournalFalso`,
  `criarGravadorUltimaXournalFalso`, `criarMedidorNodeSistemaFalso`)
  cobrindo ordem do núcleo, pt-BR e en (hints, rótulos, notas dos cortes
  2.x/22.19), OpenCode ok/warn/unknown-sem-hint, Node sistema/embutido/removido
  (#148, com contador provando que nada mede), Xournal++ manual
  outdated+persistência, página→API, tag inválida/fork nunca vira versão,
  cache sem rede, cache fresco de 24 h do `xournalLatest`, e os utilitários
  (inclusive o ramo `CompOffline` do `rowState` que o `collect` não exercita).
  Mais o `shim-boot` inteiro sobre `criarInvocadorComponentesFalso` (o
  contrato no fio dos `casca_*`): linhas do bundle sem Node, clique que busca
  e o cache em memória que dispensa a rede seguinte, e `usesSystemNode: false`
  nos payloads de `init`/`getConfig`.
- Rust (`src-tauri/src/sobre.rs`, fixture HTTP em loopback, sem rede
  externa): parse do plist (com/sem chave), resolução `.app`, redirect da
  página e JSON da API ponta a ponta nos helpers que os comandos chamam.
- Suíte da fatia (saída completa em arquivo, builds pela trava em
  `comum/pesado.sh`, `CARGO_TARGET_DIR` compartilhado):
  `npm test` → **473 pass / 0 fail** (459 anteriores + 14 novos);
  `npm run check` → sintaxe ok em 212 arquivos;
  `npm run verify:fidelidade` → 673 arquivos conferem com `desk/src` v1.5.3;
  `cargo test` → **129 passed, 1 ignored** (4 novos de `sobre`; a primeira
  corrida expôs um `Content-Length` da fixture errado — corrigido e verde).

## Não-verificado

- Par visual do Sobre (claro/escuro × pt/en) com as linhas reais na GUI —
  dono verificação/fatia de capturas (D29.8). Nenhuma GUI aberta nesta fatia.
- Windows/Linux: alvo, plist e spawn do Xournal++ fora do macOS são
  verificação final (mesmo limite das fatias anteriores).
- O comportamento com rede real do GitHub (redirect/JSON verdadeiros) só
  foi exercido contra a fixture local; o caminho de erro nomeado está
  provado por fakes dos dois lados (JS e Rust).

