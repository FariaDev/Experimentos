# B.11 — i18n P1: payload do tutor, religamento da ponte, títulos de diálogo e confirmações de chave

Fatia sobre a branch `t3/nativo-i18n-p1-tutor-chaves` (base
`summa-nativo/fase-1`). Fecha os achados **P1-2, P1-3, P1-5 e P1-6** da
revisão da área menus/atalhos/i18n
(`tauri/REVISAO-B11-AREA-MENUS-I18N.md`, branch
`t3/review-b11-menus-i18n`), cotejando a fiel 1.5.3 em
`/tmp/summa-nativo-ref` (só leitura) com o porte em
`summa-nativo/tauri`. Inclui, com justificativa registrada por item, os
P2 que moram nas mesmas linhas: **P2-7** (texto do erro de idioma
inválido, no mesmo validador do P1-2) e **P2-12** (diálogo de chave
único + rechecagem da chave mostrada, nas mesmas duas ações do P1-6).
Fora de escopo, como pedido: P0-1/P1-1/P1-4/P1-7 (fatia
menus/conferir) e os demais P2 — o **P2-13** (botão padrão do diálogo
de confirmação) vira DECISÃO nº 33 abaixo, sem código.

Prova: `tests/casca-b11-i18n-p1.test.mjs` (17 sondas nomeadas sobre os
caminhos reais importáveis — fábricas de config/provedores, religador
do apoio e a fiação do `shim-boot.mjs` com invoke fake nomeado). Antes
da correção: **16 falhas / 17** (só a recusa da confirmação, que já
estava certa, passava). Depois: **17/17 verdes**, suíte completa
**423/423**, `check` e `verify:fidelidade` verdes (saídas no fim).

## P1-2 — O payload do idioma devolve o tutor guardado (`follow`) e `chosen`

- **Fiel:** `language-host.cjs:43` (`tutor()` = o guardado normalizado),
  `:45` (a resolução `follow`→UI existe só para consumo:
  `tutorLanguage()`), `:49` (`payload()` =
  `{ui, tutor: tutor(), chosen: normalizeUi(...) !== ''}`). A faixa do
  renderer pinta de `language.tutor` (`src/main.mjs:411`) e o rótulo de
  `'follow'` é "Acompanhar" (`settings.tutorLanguage.follow`).
- **Porte antes:** `config-metodos.mjs:158-159` devolvia o tutor
  **resolvido** (`follow`→UI) — virgem em en-US devolvia
  `{ui:'en', tutor:'en'}`, a faixa pintava "English" em vez de
  "Acompanhar" — e o retorno do `languageSet` (`:378`) omitia `chosen`.
  O ramo legado do boot (`shim-boot.mjs`, `dadosIniciais`) tinha o
  mesmo formato errado: `{ui: idioma, tutor: idioma, chosen: false}`.
- **Porte depois:** `idiomaResolvido` (`config-metodos.mjs:167`)
  devolve `{ui resolvida, tutor: normalizarIdiomaTutor(guardado),
  chosen: salvo !== ''}` — o mesmo payload no `languageGet`, no retorno
  do `languageSet` (`:398`, com `chosen`) e nos `initialData` (config
  real já ia pelo mesmo helper; legado em `shim-boot.mjs:428`). A
  troca de tutor passou a valer com `!== undefined` como na fiel
  (`language-host.cjs:57-63`), inclusive voltar para `'follow'`.
- **P2-7 (mesmo validador):** os erros saem com os textos fiéis de
  `language-host.cjs:56,61`,
  `Idioma da interface "fr" desconhecido; esperado "pt-BR" ou "en".` /
  `Idioma do tutor "de" desconhecido; esperado "follow", "pt-BR" ou "en".`
  (`config-metodos.mjs:340,343`), valor recebido em JSON.
- **Prova:** sondas P1-2/P2-7 em `casca-b11-i18n-p1.test.mjs`
  (virgem en/pt, explícito, voltar a follow, set de UI, dois erros) +
  integração `shim-boot` pelo `window.desk` real. As expectativas
  antigas que fixavam o formato errado foram atualizadas em
  `casca-config.test.mjs:261-268`, `casca-b11-r5.test.mjs:89-105,172-181`
  e `casca-b11-r10.test.mjs:77`.

## P1-3 — Trocar o idioma do tutor religa a ponte ociosa (e avisa `busy`)

- **Fiel:** `main.cjs:332-337` — sem ponte `{relinked:false}`; ocupada
  `{relinked:false, busy:true}` sem derrubar nada; ociosa
  `persist()` + `stopBridge('idioma do tutor trocado')` +
  `{relinked:true}` (o renderer reconecta: `src/main.mjs:478-484`).
  A mesma decisão serve às trocas de chave/modelo via
  `tutor-relink.cjs:16-21`.
- **Porte antes:** os dois deps `relinkTutor` do shim eram
  `async () => ({relinked: false})` fixos (`shim-boot.mjs:1099` config
  e `:1144` provedores, numeração da revisão) — trocar o idioma nunca
  religava; e o `languageRelink` da fábrica traduzia o ocupado para
  `{reason:'busy'}`, campo que o renderer copiado nunca lê (ele lê
  `outcome.busy`, `src/main.mjs:479-480`): a troca seguia em silêncio.
- **Porte depois:** a decisão mora em `criarReligadorPonteTutor`
  (`apoio-shim.mjs:857`), espelho do fiel — sem ponte
  `{relinked:false}`, ocupada `{relinked:false, busy:true}` sem gravar
  nem parar, ociosa grava (`casca_gravar_estado` via
  `gravarEstadoComAviso('relinkTutor')`) e só então para. A fiação
  (`shim-boot.mjs:565-590`) embrulha o `garantirTutor` do transporte
  para marcar `ponteTutorSubida` (o `bridge` fiel: o fake só existe
  depois da primeira subida), e a parada é o comando Rust real
  `casca_tutor_parar` + `tradutorTutor.fecharSse()`; ocupado =
  `tradutorTutor.ocupado() || compactando()`. O mesmo religador
  alimenta os dois deps (`shim-boot.mjs:1151` config e `:1198`
  provedores — consequência direta: é o mesmo `tutor-relink.cjs`
  fiel), e o `languageRelink` da fábrica repassa `{busy:true}`
  (`config-metodos.mjs:406`).
- **Prova:** sondas da decisão (sem ponte / ocupada sem tocar /
  ociosa grava-e-para, ordem conferida), do mapeamento da fábrica
  (busy fiel, desligado não consulta a ponte) e de fiação pelo
  `shim-boot` real: `languageRelink()` antes da subida →
  `{relinked:false}` sem `casca_tutor_parar`; depois de
  `newSession()` subir o fake → `{relinked:true}`, parada registrada
  e `casca_gravar_estado` antes dela na lista de comandos.
  Limite: ocupado pela **lateral** (tradutor próprio) não entra no
  `busy` — a fiel também pergunta só ao host principal
  (`toolHost.isBusy()`); o turno lateral em curso não é derrubado
  porque a parada do Rust mata o servidor fake inteiro… ver limites.

## P1-5 — Títulos dos diálogos de arquivo: catálogo ou nenhum

- **Fiel:** com título do catálogo só o seletor de executável
  (`executable-host.cjs:50`, `settings.pickExecutable.*`) e o PDF da
  Livre (`free-host.cjs:41`, `free.dialog.openPdf`). O resto abre **sem
  título** (default do SO): pasta da primeira vez
  (`first-run.cjs:134` e `:158`, `pickDirectory()`), pasta da matéria
  (`boot-ipc-host.mts:110`) e `.xopp` (`:117`, só o filtro).
- **Porte antes:** PT fixo em tudo — `'Escolher pasta de dados'`,
  `'Escolher pasta da matéria'`, `'Escolher pasta'`, `'Escolher arquivo
  do Xournal++'` (`config-metodos.mjs:448,454,466,471` na numeração da
  revisão) e `'Escolher um PDF'` nos dois pickers do shim
  (`shim-boot.mjs:274` chat e `:947` Livre) — em inglês, a UI inteira
  em EN com o painel em PT.
- **Porte depois:** pasta/`.xopp`/primeira vez passam `''` (o Rust já
  filtra título vazio em `escolher_nativo`, `janela.rs`) —
  `config-metodos.mjs:471,478,491,497`; executável usa a tabela
  `TITULOS_EXECUTAVEL_METODOS` (`:28`) no idioma resolvido da UI via
  `tituloDoExecutavel` (`:176`), aplicada em `:509`; PDF da Livre usa
  `free.dialog.openPdf` no idioma resolvido da casca
  (`shim-boot.mjs:1025`, helper em `:255`); o picker do PDF do chat
  passa `''` (`shim-boot.mjs:286`) — DECISÃO nº 32.
- **Prova:** sondas de fábrica capturando os args do `casca_escolher`
  nos dois idiomas (títulos iguais aos do catálogo do porte, lidos de
  `casca-real/src/locales/*.json` na sonda) e sondas de fiação dos
  dois pickers do shim (chat sem título; Livre com
  `Open a PDF in the Explore session` em boot EN).

## P1-6 — Confirmações de chave pelo catálogo (+ Cancelar localizado)

- **Fiel:** `confirm-native.mts:12-39` monta o pedido de
  `freeModels.removeNative.*` / `freeModels.useFileNative.*` +
  `common.cancel` no idioma da UI; o host chama com a máscara fixa
  `••••••••` (remoção, `opencode-host.cjs:277`) e o caminho exibido do
  auth.json (uso, `:236`); os botões são `[cancelar, confirmar]` com
  `defaultId: 0` (`confirm-native.mts:34-39`) — o P2-13 da revisão.
- **Porte antes:** strings PT próprias e diferentes
  (`'Remover a chave do Zen'` / `'A chave guardada (••••••••) será
  apagada deste computador. Remover?'` / `'Remover'` e `'Usar a chave
  do auth.json'` / … / `'Usar a chave'`, `provedores-shim.mjs:255-259,297-301`
  na numeração da revisão), sem `cancelar` no pedido — o botão caía no
  `'Cancelar'` fixo do Rust (`janela.rs:535`). Achado lateral provado
  na sonda de fiação: o embrulho `confirmarNativoB6` lia
  `resposta?.confirmado`, mas o comando Rust devolve o **bool direto**
  (`casca_confirmar` → `Result<bool>`): no caminho real, o "sim" do
  diálogo era lido como recusa e a remoção/uso nunca prosseguia.
- **Porte depois:** tabela `TEXTOS_CONFIRMACAO_CHAVE_PROVEDORES`
  (`provedores-shim.mjs:39`) com os textos exatos do catálogo 1.5.3
  EN/PT (título, detalhe com `{masked}`/`{file}`, confirmar) escolhidos
  por `deps.idioma()` (fiação em `shim-boot.mjs:1199`, via
  `idiomaResolvidoDaCasca`); o pedido ganha `cancelar` localizado
  (`common.cancel`) repassado ao Rust em `confirmarNativoB6`
  (`shim-boot.mjs:955`), e o retorno aceita o bool direto (`:957`).
  Os dois idiomas têm o mesmo conjunto — provado ponta a ponta.
- **P2-12 (mesmas ações):** `confirmarChaveNativa`
  (`provedores-shim.mjs:135`) é o diálogo único fiel
  (`confirmKeyAberto`, `opencode-host.cjs:85-90`): a segunda pede e
  volta cancelada sem abrir outro diálogo. E a remoção relê a máscara
  depois do "sim" (`mascaraGuardadaAgora` `:147`, conferência em
  `:315`): trocou entre mostrar e confirmar, cancela sem apagar —
  DECISÃO nº 34 (aqui a máscara, porque o segredo nunca volta ao
  renderer por desenho do porte).
- **Prova:** sondas de fábrica nos dois idiomas para as duas ações
  (pedido inteiro montado do catálogo do porte + `common.cancel`),
  recusa sem tocar cofre/auth, rechecagem com máscara trocada,
  concorrência com o primeiro diálogo pendurado; sonda de fiação pelo
  `shim-boot` real conferindo os args do `casca_confirmar` (com
  `cancelar: 'Cancel'` em boot EN), o bool `true` confirmando e o
  `casca_cofre_apagar` chamado uma vez.

## DECISÃOs

- **DECISÃO B.11 nº 32** — picker do PDF do chat sem título. Fiel
  1.5.3: o host do chat de PDF não tem diálogo próprio (o caminho vem
  do `File` do preload) e os irmãos abrem sem `title`
  (`pdf-host.cjs:18`, `livros-host.cjs:113`). Porte: picker próprio só
  quando o `File` não tem caminho (fallback da DECISÃO de R4 sobre o
  picker por falta de path), agora sem título como eles
  (`shim-boot.mjs:286`). Recomendação: manter assim; se um dia o
  picker do chat ganhar título na fiel, copiar daí. Visível: sim, só
  no fallback sem caminho nativo.
- **DECISÃO B.11 nº 33** — padrão do botão das confirmações (P2-13,
  não executado). Fiel 1.5.3: botões `[cancelar, confirmar]` com
  `defaultId: 0` e `cancelId: 0` (`confirm-native.mts:34-39`) — Enter
  e Esc cancelam. Porte: `OkCancelCustom(confirmar, cancelar)` do rfd
  0.18 (`janela.rs`), cujo primeiro botão é o "ok" (padrão do NSAlert
  por construção da biblioteca, lido no fonte do rfd em
  `~/.cargo/registry`, sem `keyEquivalent`): a tendência é Enter
  confirmar o destrutivo. Recomendação: inverter no Rust para
  `OkCancelCustom(cancelar, confirmar)` invertendo o bool devolvido,
  **com prova em runtime** (Enter/Esc reais nas três plataformas)
  antes de valer — sem essa prova, mexer às cegas pode inverter o
  sentido do retorno. Visível: sim (teclado no diálogo).
- **DECISÃO B.11 nº 34** — rechecagem por máscara, não pela chave.
  Fiel: compara a chave crua lida antes/depois (`peek()`). Porte: a
  chave nunca volta ao renderer (máscara do núcleo no Rust), então a
  rechecagem compara a máscara (`provedores-shim.mjs:147,315`).
  Recomendação: manter — duas chaves distintas com a mesma máscara
  (mesmos 3+4) passariam, mas o `casca_cofre_status` não expõe mais
  que isso sem vazar o segredo; se o núcleo ganhar um token opaco de
  versão do cofre, trocar a comparação para ele. Visível: não.

## Limites honestos

- Nenhum `.rs` mudou (os textos e o Cancelar chegam por argumento; o
  Rust já aceitava `cancelar` e já filtrava título vazio) — por isso
  **cargo não rodou**: não há comando/título novo no Rust para a trava
  `pesado.sh` provar. O default do botão destrutivo (P2-13) segue sem
  prova em runtime de nenhum dos lados: DECISÃO nº 33.
- Os diálogos nativos reais (painel do SO, alerta do macOS) não foram
  dirigidos em janela nesta fatia: as sondas param na costura
  `casca_escolher`/`casca_confirmar` com invoke fake nomeado, que é
  onde o porte decide título/texto/botões. A pintura real do painel
  (título vazio = default do SO) é a do `rfd` já exercitada nas
  fatias de diálogo anteriores.
- O consumo do idioma do tutor nas **instruções do prompt**
  (`instrucoes-tutor.mjs` recebe o guardado, inclusive `'follow'`) é
  pré-existente e não é o P1-2 (que é o payload): com a UI em EN e o
  tutor em `follow`, a linha de idioma do prompt segue a do `follow`
  em vez de "responda em inglês" como na fiel. Não toquei: muda o
  texto que vai ao modelo, fora dos quatro itens; fica registrado
  para a fatia do tutor se quiser fechar.
- O `busy` do religamento cobre o tradutor principal (turno +
  compactação); um turno da **lateral** em curso no mesmo fake não
  marca ocupado — mas a parada via `casca_tutor_parar` derruba o
  servidor fake inteiro. Na fiel o `isBusy` também é só do host
  principal e a ponte é por-processo, então a lateral fiel sobrevive
  ao relink e a do porte não: diferença do fake compartilhado,
  pré-existente à fatia; o renderer reconecta a principal em seguida
  e a lateral religa no próximo uso dela.
- A sonda de fiação da Livre sobe pelo `switchCourse('mesa-free')`
  real do shim com invoke fake; o título é capturado no
  `casca_escolher` antes de qualquer leitura de bytes.

## Saídas reais

```
$ npm ci --ignore-scripts --no-audit --no-fund   (deps de teste; removidos no fim)
added 45 packages in 962ms

$ node --test tests/casca-b11-i18n-p1.test.mjs   (antes da correção)
ℹ tests 17 / pass 1 / fail 16

$ node --test tests/casca-b11-i18n-p1.test.mjs   (depois)
✔ P1-2 sonda: virgem devolve tutor follow guardado (en e pt-BR), não o resolvido
✔ P1-2 sonda: tutor explícito volta como guardado; voltar a follow restaura follow
✔ P1-2 sonda: languageSet de ui devolve ui, tutor guardado e chosen
✔ P2-7 sonda: erro de idioma inválido sai com o texto fiel (valor JSON + formatos)
✔ P1-3 sonda: languageRelink ocupado devolve busy do renderer, ocioso religa, desligado não chama
✔ P1-3 sonda: sem ponte não religa; ocupada avisa busy sem gravar nem parar; ociosa grava e para
✔ P1-5 sonda: pasta e xopp abrem sem título (default do SO), como na fiel
✔ P1-5 sonda: executável usa o título do catálogo no idioma da interface (EN e PT)
✔ P1-6 sonda: remover a chave pede pelo catálogo EN e PT, com Cancelar localizado
✔ P1-6 sonda: usar a chave do arquivo pede pelo catálogo EN e PT, com Cancelar localizado
✔ P1-6 sonda: recusar na confirmação não toca o cofre nem o auth.json
✔ P2-12 sonda: chave trocada entre mostrar e confirmar recusa a remoção (rechecagem)
✔ P2-12 sonda: segunda confirmação concorrente volta cancelada sem abrir outro diálogo
✔ P1-3 sonda de fiação: com a ponte subida e ociosa, languageRelink grava e para o tutor de verdade
✔ P1-5 sonda de fiação: picker do PDF do chat abre sem título (fiel não tem diálogo aí)
✔ P1-5 sonda de fiação: PDF da Livre usa o título do catálogo no idioma da casca
✔ P1-6 sonda de fiação: confirmar repassa textos e Cancelar do catálogo; bool do Rust confirma
ℹ tests 17 / pass 17 / fail 0

$ npm test
ℹ tests 423 / pass 423 / fail 0

$ npm run check
check: sintaxe ok em 198 arquivos.

$ npm run verify:fidelidade
verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).

$ npm run test:proof
test:proof: ok — provas verdes (77 módulos vendored, 75 artefatos conferidos).

$ node scripts/gerar-shim-casca.mjs
gerar-shim-casca: CSP sha256-Siq2c5mFkULtNoXXupPD+TI5oOBhHuU4R5VtKALg9+M= -> sha256-UL+zYa96cljM2NpwFEtKqWHHIyHewbSj2R3X/9f4ALc= (3 ocorrências)
```

Cargo: não rodado — nenhum arquivo `.rs` no diff (ver `git diff
--stat` dos commits da fatia); a trava `comum/pesado.sh` não tinha o
que provar.

Nota no `fase-1/PARIDADE.md` (bullets da R5, sem mexer em caixas):
payload do tutor guardado com `chosen`, religamento real da ponte,
títulos por catálogo ou ausentes e confirmações de chave localizadas,
com esta prova apontada.
