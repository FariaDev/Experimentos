# RESULTADO B.11 — Recheck GeoGebra e mídia (revisão de área × mainline atual)

Revisão somente-leitura do porte Tauri, branch `t3/recheck-ggb-midia`.
Único arquivo tocado por este recheck: este documento.

- **Objeto rechecados:** `REVISAO-B11-AREA-GEOGEBRA-MIDIA.md` (8 achados:
  P0 MID-01, GGB-01, GGB-02; P1 GGB-03, GGB-04, GGB-05; P2 MID-02,
  DOC-01), na forma commitada em `7e995a5` (branch
  `t3/revisao-b11-geogebra-midia`; a revision original fôra escrita
  sobre `97e527a`), mais o recorte GeoGebra/mídia da revisão geral
  `REVISAO-GERAL-B11.md` (R7, R8, R9, linhas de mídia do R12 e a
  fatia do pack do R16).
- **Porte hoje:** `summa-nativo/tauri` em `582eb9a`
  ("merge i18n P1, suíte verde"). A `summa-nativo/fase-1` está um
  commit à frente (`4d2bd7f`, só registro de fatias paralelas em
  ESTADO) — nada de produto muda nesse trecho, então o recheck vale
  para a mainline atual.
- **Fiel:** cópia somente-leitura da 1.5.3 em `/tmp/summa-nativo-ref`
  (nada executado nela).
- **Método:** leitura dos dois lados (porte × fiel) por achado, com
  linhas da mainline atual; cruzamento com os RESULTADO correlatos
  (GGB01, R7, R8, R8-followup, R9) e com `summa-nativo/fase-1/PARIDADE.md`.
  Nenhum app foi lançado em janela; nenhum teste foi rodado nesta
  revisão (a prova é leitura de código + saídas registradas nos
  RESULTADO); nenhum build pesado. Os testes Node das fatias citadas
  são unitários com fakes nomeados e não lançam app — as saídas
  transcritas são as dos commits de cada fatia.
- **Vocabulário:** *corrigido* = defeito corrigido e mesclado na
  mainline, com prova em código atual; *ainda aberto* = defeito
  presente na mainline hoje (correção em branch não mesclada conta
  como aberto, com a branch nomeada); *não reproduzível* = o defeito
  não se sustenta na leitura atual.

## Resumo

| Frente | Corrigidos | Ainda abertos | Não reproduzíveis |
|---|---|---|---|
| Revisão de área (8 achados) | 2 (GGB-01, GGB-02) | 6 (MID-01 parcial, GGB-03, GGB-04, GGB-05, MID-02, DOC-01) | 0 |
| Cruzados da revisão geral (6 linhas) | 3 (R7, R8, R9) | 3 (`openImage` do R12, phone do R12, pack do R16) | 0 |

**P0 abertos: nenhum.** O P0 MID-01 foi corrigido em 2 de 3 métodos
(`readImage`, `historyMediaRead`); o resíduo (`openImage`) é quebra
parcial de uma ação (rebaixado a P1 na fila abaixo), não mais o P0
composto. GGB-01 e GGB-02 (P0) estão corrigidos e mesclados.

## Tabela — revisão de área

| ID (sev. orig.) | Estado hoje | Prova no porte (mainline `582eb9a`) | Prova na fiel (1.5.3) | Correção / dono |
|---|---|---|---|---|
| MID-01 (P0) | **Aberto parcial** — `readImage` e `historyMediaRead` corrigidos; `openImage` segue ausente | Reais: `casca-real/midia-shim.mjs:199-206` (id validado em `:20`), Rust `src-tauri/src/midia.rs` + `midia_registro.rs`, comandos em `src-tauri/src/lib.rs:1360-1362`, fiação em `casca-real/shim-boot.mjs:3057`. `openImage`: 0 ocorrências em `casca-real/*.mjs` e `src-tauri/src/*.rs` (busca vazia); o chamador segue em `casca-real/src/chat/chat-assets.mjs:119` | `desk/preload.cjs:431` (`readImage`/`openImage`), `:433-437` (`historyMediaRead`, id `hm-<32 hex>`); host do `open-image` em `desk/pdf-host.cjs:95`; registro em `desk/history-media-host.cjs` | 997d40b + merge 00e706c (R8) e 0f75760 + merge 604a16e (R8-followup: markerize popula `history-media.json` ao abrir) — ambos mesclados. Resíduo `openImage`: fatia "abrir imagem" (ver fila) |
| GGB-01 (P0) | **Corrigido** | `casca-real/shim-boot.mjs:1788-1796`: desestrutura `.dataUrl` do `ggbShot` e strippa `data:image/png;base64,` antes de `{png}`; retorno do quadro em `casca-real/ggb-quadro.mjs:432,445`; consumo MCP em `src-tauri/src/mesa-mcp.mjs:310` | `desk/geogebra-host.cjs:385-391` (`service.screenshot` devolve `{png}` base64 cru); ao renderer, `{dataUrl}` em `desk/geogebra-host.cjs:483` | 5dc29ea + fceea78 (regressão), merge edce230 — mesclado. Teste `tests/casca-ggb01-shot.test.mjs` (2 pass nos dois caminhos, registrado em RESULTADO-B11-GGB01) |
| GGB-02 (P0) | **Corrigido** | `casca-real/quadro-abrir-shim.mjs:244` (`quadroOpenFromCourse`), delegado em `casca-real/shim-boot.mjs:3224-3226`; embutido em `casca.html` (ocorrências presentes) | `desk/preload.cjs:484`; entrada em `desk/src/study/quadro/quadro-open.mjs:16`; host `desk/quadro-open-host.cjs` (`openFromCourse`) | 4979680 + merge b471c21 (R9) — mesclado. Teste `tests/casca-b11-r9-quadro.test.mjs` (7/7, RESULTADO-B11-R9). Limites registrados: par visual pendente; bloco ao tutor da Livre (D5 do R9) não portado |
| GGB-03 (P1) | **Ainda aberto** na mainline; correção pronta e **não mesclada** | Vista primeiro, canvas de reserva: `casca-real/ggb-quadro.mjs:424-445`. Gates intactos: permissão + janela própria + heurística em `src-tauri/src/conferir/mundo.rs:435-444,453-462`; fora do macOS erro nomeado em `src-tauri/src/janela.rs:731-739`. PARIDADE confirma o regime atual (`summa-nativo/fase-1/PARIDADE.md:343-354`: "Fora do macOS a captura da vista cai para o canvas como antes") | `desk/geogebra-host.cjs:389` — `capturePage()` da vista, sem permissão nem casamento de janela | Correção em `4666850` (branch `t3/ggb03-export-enquadramento`, **fora** da fase-1: `src-tauri/src/vista.rs` novo, snapshot da webview nas 3 plataformas; ponta `c663c54` com nota no PARIDADE). Dono: merge dessa branch (ver fila) |
| GGB-04 (P1) | **Ainda aberto** (resíduo idêntico ao da revisão) | Pin 5.4.938.0 e leitura de `pack.json` em cache próprio: `src-tauri/src/ggb.rs:17,29-64` (`pack_instalado` só lê conferência; `diretorio_do_pack` = cache ou `SUMMA_NATIVO_GGB_PACK`). Busca negativa: nenhum `installPack`/download do pack em `src/`, `src-tauri/`, `casca-real/*.mjs`, `public/` | Pin 5.4.932.1 + URL em `desk/geogebra-pack.cjs:22-24`; `installPack` (download+extração) em `desk/geogebra-pack.cjs:122`, exposto só via script `desk/scripts/geogebra-offline.mjs` | Misto como na revisão: o pin fiel 404 é defeito da fiel (aceito no PARIDADE, B.4 nº 1, `fase-1/PARIDADE.md:596-600`); falta ao porte o fluxo de obtenção do pack. Dono: fatia setup/pack (ver fila) |
| GGB-05 (P1) | **Ainda aberto** | Loader em `public/ggb.html:69` (`mesa-ggb://` × `geogebra.org`); nenhuma guarda de rede equivalente: buscas por `ggbOnlineAllowed`/`blockNetwork`/sessão online em `src-tauri/` e `casca-real/*.mjs` = 0. A guarda do R7 (abaixo) é de link externo clicado, não a de rede da aba | `desk/ggb-pack-protocol.cjs:105` (`ggbOnlineAllowed`), `:129-136` (`blockNetwork`/`installOnlineSession`/`installOfflineSession`) | Dono: fatia da janela/sessão WKWebView da aba GeoGebra (ver fila) |
| MID-02 (P2) | **Ainda aberto** | `casca-real/figura-shim.mjs` valida e compõe, mas a captura vai à impressão escondida (`src-tauri/src/impressao.rs`) sem retry; `casca-real/src/figures/` segue sem `figure.html` (listagem atual: só arquivos `.mjs`, nenhum `.html`) | Retry de 5 tentativas p/ `UnknownVizError` em `desk/figure-preview.cjs:57-76` (`captureWithRetry`, janela oculta); `desk/src/figures/figure.html` existe | Dono: fatia da impressão/`ver_figura` (ver fila). Sem prova de quebra em runtime — robustez, como na revisão |
| DOC-01 (P2) | **Ainda aberto** (documental) | Os textos seguem como estavam: "o porte captura só o maior canvas" em `RESULTADO-B11-FATIA14.md:135-140` e "porte captura só o gráfico (…) decisão B.4 nº 2" em `RESULTADO-B11-FATIA14B-CAPTURAS.md:17-19,132-146`. O código atual é vista-primeiro (`casca-real/ggb-quadro.mjs:424-445`) | — (documento do porte) | Fecha junto do merge do GGB-03: corrigir os dois RESULTADO ou marcá-los como retratos da época (ver fila) |

## Tabela cruzada — revisão geral (recorte GeoGebra/mídia)

R8 é o mesmo defeito do MID-01 (2 de 3 métodos) e R9 é o GGB-02;
as linhas abaixo não somam defeitos novos nesses casos — só
registram o estado do ID da revisão geral.

| ID (sev. orig.) | Estado hoje | Prova no porte (mainline `582eb9a`) | Prova na fiel (1.5.3) | Correção / dono |
|---|---|---|---|---|
| R7 (P1) — link externo do GeoGebra sem confirmação (#81) | **Corrigido** (com limites declarados) | Host real em `casca-real/link-confirm-shim.mjs`; `onLinkConfirm`/`linkConfirmRespond` reais em `casca-real/shim-boot.mjs:3348-3351`; guarda na página do applet em `public/ggb.html` (bloco da ponte) + roteamento em `casca-real/ggb-shim.mjs`/`casca-real/ggb-quadro.mjs`; abertura pelo Rust `casca_abrir_externo` existente | `desk/web-guards.cjs:59-73` (`guardPage` + `isExternalLink`); fiação em `desk/geogebra-host.cjs:127`; diálogo confirmado em `desk/src/main.mjs:641-647` | 0818e76 + merge a2a607b — mesclado. Teste `tests/casca-b11-r7-linkconfirm.test.mjs` (13/13, RESULTADO-B11-R7). Limites que seguem: navegação programática/submit não interceptados; sem par visual do diálogo (dono: capturas/sonda GUI). Nota no PARIDADE em `fase-1/PARIDADE.md:320-327` |
| R8 (P1) — mídia local do histórico não carrega | **Corrigido** (= MID-01 nos 2 métodos da revisão geral) | Idem MID-01 acima: `midia-shim.mjs` + `midia.rs`/`midia_registro.rs` + markerize ao abrir a conversa | `desk/preload.cjs:431,433-437`; `desk/history-media-host.cjs:195-231` (`markerize`/`read`) | 997d40b/00e706c + followup 0f75760/604a16e — mesclados. Testes `casca-b11-r8-media` (6/6) e `casca-b11-r8-popular-historico` (8/8). O `openImage` do MID-01/R12 não fazia parte do R8 |
| R9 (P1) — "abrir no quadro" não abre | **Corrigido** (= GGB-02) | Idem GGB-02 acima | `desk/preload.cjs:484`; `desk/src/study/quadro/quadro-open.mjs:16` | 4979680/b471c21 — mesclado (ver GGB-02) |
| R12 (P2) — `openImage` no stub | **Ainda aberto** (= resíduo do MID-01) | 0 ocorrências de definição de `openImage` no porte (busca em `casca-real/*.mjs`, `src-tauri/src/*.rs`); chamador em `casca-real/src/chat/chat-assets.mjs:119` (`desk.openImage(file).catch(…toast)`) cai no stub nomeado do Proxy | `desk/preload.cjs:431` (`open-image`); host em `desk/pdf-host.cjs:95` | Fatia "abrir imagem" (ver fila). Já declarado como limite em RESULTADO-B11-R8.md e RESULTADO-B11-R8-POPULAR-HISTORICO.md |
| R12 (P2) — `phoneStart`/`phoneStop` inertes | **Ainda aberto**; correção pronta e **não mesclada** | 0 ocorrências de `casca_phone` em `casca.html` e nenhum `phoneStart`/`phoneStop` em `casca-real/*.mjs`/`src-tauri/src/*.rs` na mainline | Host de foto por celular da fiel (canais `phone-*` do preload; consumidor `desk/src/phone/phone-photo.mjs`, conforme a revisão geral) | Correção em `240f071`/`f69fab9` (branch `t3/tauri-phone-host-b11`, **fora** da fase-1). Dono: merge dessa branch (ver fila) |
| R16 (P1) — fatia pack: default em cache de prova | **Ainda aberto**; correção pronta e **não mesclada** | Sem `SUMMA_NATIVO_GGB_PACK`, o pack vive no cache isolado: `src-tauri/src/ggb.rs:29-41` (`~/Library/Caches/summa-nativo/ggb-pack-b4` no macOS) | `desk/geogebra-pack.cjs:33` — `desk/.runtime/geogebra` dentro do clone instalado | Correção da transferência em `a44f03f` (branch `t3/r16-defaults-transferencia-porte`, **fora** da fase-1) — mesclar na fatia de transferência (ver fila). Só a fatia do pack está neste recheck; o resto do R16 é de outra área |

## Conformes — o que mudou desde a revisão de área

As 10 linhas de conformes da revisão de área foram relidas à luz da
mainline; nenhuma virou achado novo neste recheck:

- Loader web × offline, aba/menu/atalho ⌘⇧G, renderer copiado,
  plot/SVG do executor e anexos por colar/arrastar: sem mudança de
  código nos caminhos citados (o renderer `casca-real/src/` segue
  byte-fiel — nenhuma fatia R8/R9/GGB-01 o tocou, fato registrado nos
  RESULTADO correlatos).
- Núcleo do Quadro (bend): presente como antes; a lacuna de
  verificação da revisão (guardado de construções ×
  `desk/ggb-board.cjs:45,107`) pôde ser fechada por leitura agora:
  o porte tem o teto de 400.000 caracteres em
  `src-tauri/src/ggb.rs:27,193` e o corte por contagem
  (`keptLimit`) espelhado em `casca-real/ggb-shim.mjs:15-16,204`
  (`GGB_LIMITE_GUARDADAS = 3`). Resta sem prova numérica o valor do
  `keptLimit` do núcleo gerado (`ggbboard.core.js`) × o 3 do shim —
  ver "não coberto".
- Áudio/vídeo e "Figuras Marx": buscas negativas da revisão seguem
  válidas nos caminhos relidos; nada novo encontrado.

## O que foi lido × o que NÃO foi coberto

**Lido (com citação):** a revisão de área (`7e995a5`) e o recorte da
revisão geral (R7, R8, R9, R12, R16) em `REVISAO-GERAL-B11.md`;
RESULTADO-B11-GGB01, RESULTADO-B11-R7, RESULTADO-B11-R8,
RESULTADO-B11-R8-POPULAR-HISTORICO, RESULTADO-B11-R9; os itens
GeoGebra/mídia de `summa-nativo/fase-1/PARIDADE.md` (`:263-370`,
`:554-565`, `:595-600`, `:1070-1076`); no porte, `ggb-quadro.mjs`,
`ggb-shim.mjs`, `ggb.rs`, `janela.rs` (captura da vista), `conferir/mundo.rs`
(gates), `midia-shim.mjs`, `midia.rs`/`midia_registro.rs` (via lib.rs),
`quadro-abrir-shim.mjs`, `link-confirm-shim.mjs`, trechos de
`shim-boot.mjs` e de `mesa-mcp.mjs`, `figura-shim.mjs`/`impressao.rs`,
`public/ggb.html`; na fiel, `preload.cjs`, `geogebra-host.cjs`,
`geogebra-pack.cjs`, `ggb-pack-protocol.cjs`, `web-guards.cjs`,
`figure-preview.cjs`, `pdf-host.cjs` (trechos citados).

**Não coberto (sem afirmação):**

- Nenhum dos dois lados foi executado em janela: comportamento real
  do applet em WKWebView/Electron, permissão de gravação de tela e a
  guarda de rede do GGB-05 em runtime seguem sem prova — só leitura.
- Nenhum teste foi rodado nesta revisão: os estados "corrigido"
  apoiam-se no código atual + saídas transcritas nos RESULTADO de
  cada fatia (GGB-01: 2 pass; R7: 13 pass; R8: 6/6 e followup 8/8;
  R9: 7/7). Rodar a suíte é do orquestrador.
- Pares visuais pendentes declarados nas fatias e não rechecados
  aqui: diálogo de link do R7, histórico com imagem real (R8),
  fluxo pendente do quadro (R9) — todos com dono "capturas/sonda GUI".
- Valor numérico do `keptLimit` do núcleo bend (`ggbboard.core.js`)
  × `GGB_LIMITE_GUARDADAS = 3` do shim: só a forma foi conferida.
- O caminho do executor (`_resolveImages`) até o provedor de imagens
  do prompt no runtime do porte: segue sem traçado além de
  `mesa-mcp.mjs`, como na revisão de área.
- O host fiel do Conferir (captura de janela/Xournal) linha a linha:
  fora do recorte de linhas lido — a linha de conforme da revisão de
  área permanece como estava.
- `casca.html` é gerado: as presenças citadas valem para o arquivo
  commitado nesta mainline, não para regeneração futura.
- Branches não mescladas foram avaliadas só pelo commit de correção
  (diffstat/estatística e mensagem): o conteúdo de `vista.rs`
  (GGB-03), do host de celular (phone) e dos defaults (R16) não foi
  relido linha a linha nesta revisão.

## Fila sugerida dos abertos (para virar fatia)

Ordem sugerida; severidade é a do resíduo hoje, não a original.

1. **P1 — GGB-03: mesclar `t3/ggb03-export-enquadramento`**
   (`4666850` + nota `c663c54`). Correção pronta (snapshot da
   webview sem permissão, nas três plataformas); é a única fatia
   cujo merge fecha um P1 inteiro. Junto, o DOC-01 (item 7).
2. **P1 — MID-01/R12 residual: `openImage` real.** Método no shim +
   comando Rust espelhando `desk/pdf-host.cjs:95`, com o mesmo
   contrato do chamador (`chat-assets.mjs:119`). Fecha o
   último terço do P0 MID-01.
3. **P1 — GGB-05: guarda de rede da aba GeoGebra.** Espelhar
   `ggbOnlineAllowed`/`blockNetwork` (`ggb-pack-protocol.cjs:105,129`)
   na sessão da webview do Tauri: offline fecha a sessão online;
   online só `geogebra.org` (e o que a fiel permite).
4. **P1 — GGB-04 (+ fatia pack do R16): obtenção do pack offline.**
   Fluxo baixar/instalar/conferir dentro do porte (o porte hoje só
   lê `pack.json` pinado em cache próprio) e default de produção
   para a pasta do pack — este último já corrigido fora da mainline
   em `a44f03f` (`t3/r16-defaults-transferencia-porte`), a mesclar
   junto da fatia de transferência. O pin fiel 404 é defeito da
   fiel, aceito no PARIDADE; não propagar.
5. **P2 — R12/phone: mesclar `t3/tauri-phone-host-b11`**
   (`f69fab9` + `240f071`). Correção pronta fora da mainline;
   merge fecha a linha de mídia do R12.
6. **P2 — MID-02: retry da captura de `ver_figura`.** Espelhar o
   retry de 5 tentativas da fiel (`figure-preview.cjs:57-76`) na
   impressão do porte; `figure.html` presente na fiel e ausente no
   porte é parte do mesmo retrato, avaliar na fatia.
7. **P2 — DOC-01: corrigir os retratos.** Emendar
   `RESULTADO-B11-FATIA14.md` e `RESULTADO-B11-FATIA14B-CAPTURAS.md`
   (ou nota de errata datada) para dizer que descrevem o regime
   "só canvas" já revertido na mainline. Barato; fazer com o item 1.

## Contagem

- Área: **2 corrigidos** (GGB-01, GGB-02), **6 ainda abertos**
  (MID-01 parcial, GGB-03, GGB-04, GGB-05, MID-02, DOC-01),
  **0 não reproduzíveis**.
- Cruzados (revisão geral): **3 corrigidos** (R7, R8, R9 — R8/R9 são
  os mesmos defeitos de MID-01/GGB-02), **3 ainda abertos**
  (`openImage` do R12, phone do R12, pack do R16).
- **P0 abertos: 0.** Dos abertos, 3 têm correção pronta em branch
  não mesclada (GGB-03, phone, R16-pack) e 1 é resíduo de método
  único (`openImage`).

