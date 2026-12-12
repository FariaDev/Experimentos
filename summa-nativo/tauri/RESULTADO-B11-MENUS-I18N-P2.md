# B.11 menus/i18n P2 — resultado da fatia

Base: `summa-nativo/fase-1` @ 547464a (worktree isolada desta fatia). A
revisão de área (`REVISAO-B11-AREA-MENUS-I18N.md`, branch
`t3/review-b11-menus-i18n`) foi feita sobre base mais antiga: **cada
achado abaixo foi reconferido na base atual** contra a fiel 1.5.3 em
`/tmp/summa-nativo-ref` (só leitura). Todos os P2 restantes procederam
na base atual — nenhum estava conforme; a tabela traz os dois lados
por achado.

Fora de escopo, sem refazer (branches irmãs enfileiradas para merge):
P1-2, P1-3, P1-5, P1-6, P2-7 e P2-12 (fatia i18n P1, `9a6e830`) e
P0-1, P1-1, P1-4, P1-7 (fatia menus-conferir, `ce6b2e2`). Dependências
declaradas: o texto localizado do botão cancelar do diálogo depende
do P1-6 (`9a6e830`); a flag inicial `conferir: true` do menu depende
do P1-1 (`ce6b2e2`). As correções desta fatia não duplicam nenhuma
das duas (ver limites).

## Tabela P2 a P2

| P2 | Fiel 1.5.3 | Base atual reconferida | Correção | Prova |
|---|---|---|---|---|
| P2-1 Editar: Copiar antes de Recortar | `desk-menu.cjs:28`: cut, copy, paste | `menu.rs`: copy, depois cut | itens trocados no construtor do submenu Editar | cargo `menu_editar_recorta_antes_de_copiar` |
| P2-2 Recarregar sem accelerator | papel `reload` = `CmdOrCtrl+R` | item custom sem accelerator; `accel_de` sem `reload` | `ACCEL_RECARREGAR` fixo no `accel_de` (fora do remapeável) | cargo `recarregar_tem_accelerator_fixo_do_papel` |
| P2-3 Zoom sem painel | `pdf-zoom.mjs:62-68` consome com painel; sem painel, o Chromium zoava a janela | nenhum fallback no porte | `intencaoZoomJanela` + ouvinte no shim-boot: aplica `style.zoom` (passo 0.2, 0.25–5) só sem `defaultPrevented` | Node `P2-3 intencaoZoomJanela…` e `P2-3 shim-boot aplica…` |
| P2-4 Menu inicial em PT por um instante | `buildMenu` síncrono já resolvido no boot | `lib.rs` (setup): `rotulos` vazio → fallbacks PT até o sync do shim | menu inicial com `rotulos_do_idioma(idioma_resolvido)` (tabelas PT/EN de 23 chaves no Rust) | cargo `rotulos_iniciais_iguam_os_catalogos` (compara os catálogos reais) |
| P2-5 Virgem `en` pintando fallbacks PT | `renderer-entry.cjs:42-46`: `?lang=` resolvido sempre | `main.js:34` só com salvo; lateral abria `casca.html` crua | `ConfigInicial.idiomaResolvido` + redirect do `main.js` + `url_da_lateral("casca.html?lang=…")` | cargo `idioma_resolve_…` e `lateral_nasce_…`; Node `P2-5 redirect…` |
| P2-6 Erros do Conferir em PT no virgem `en` | `ui()` do host já resolvido | `conferir.rs:70` `textos_salvos` só com o salvo | `textos_salvos` usa `idioma_resolvido_do_processo()` (salvo > sistema) | cargo `idioma_resolve_salvo_manda_e_virgem_segue_o_sistema` |
| P2-8 Accelerator multibyte rejeitado | `desk-menu.cjs:19`: um caractere qualquer não-espaço vale | `menu.rs`: `tecla.len() == 1` (bytes) | `chars().count() == 1`; o teto de 40 também conta caracteres | cargo `tecla_multibyte_conta_caractere_nao_byte` |
| P2-9 Teto de 40 sem ordem nem erro | `normalizeKeymap`: `Object.entries(...).take(40)`; o preload lança acima | `HashMap.take(40)` (ordem de hash); `setKeymap` do shim sem teto | `preserve_order` no serde_json + mapa JSON na ordem de envio; shim lança antes de instalar | cargo `teto_de_quarenta_segue_a_ordem_de_envio`; Node `P2-9 setKeymap lanca…` e `…textos do teto…` |
| P2-10 Sair pelo menu sem flush | `main.cjs:440-466`: `before-quit` com flush e teto de 3 s | `quit` pré-definido saía direto; flush só no `CloseRequested` | `ExitRequested` adiado: emite `casca-save-flush`, o shim responde e o app sai (`SAINDO_PELO_MENU`); teto de 3 s força | cargo `saida_so_precisa_de_flush_…`; Node `P2-13/P2-14/P2-10 fiação…` |
| P2-11 Alt mostra o menu (Win/Linux) | `autoHideMenuBar` do Electron | sem handler de Alt; só o `≡` do overlay | não executado — DECISÃO B.11 nº 36 | — |
| P2-13 Ordem `[confirmar, cancelar]` | `confirm-native.mts`: `[cancelar, confirmar]`, `defaultId/cancelId: 0` | `janela.rs`: `OkCancelCustom(confirmar, cancelar)` + bool | ordem trocada + `blocking_show_with_result` interpretado pelo rótulo (só o confirmar confirma) — DECISÃO nº 33 executada | cargo `clique_no_confirmar_…`, `botoes_do_confirmar_…`; Node `P2-13/P2-14/P2-10 fiação…` |
| P2-14 Título PT fixo da lateral | filha sem título: o do documento, localizado | `.title("Chat lateral")` no builder | título removido; vale o que o shim publica (`publicarTituloLateralSoltado`, fatia 16) | cargo `lateral_nasce_com_lang_e_sem_titulo_fixo` |

## Notas por achado

- **P2-3**: a decisão (Mod+=/+ aumenta, Mod+- diminui, Mod+0 reseta,
  Alt anula) é o `zoomIntent` fiel de `pdf-zoom.mjs` estendido ao
  reset do `keys.mjs`. O shim-boot escuta em bolha e confere o
  `defaultPrevented` num `setTimeout(0)`: o renderer copiado só marca
  a tecla quando há leitor selecionado, então tecla consumida não
  zoa a janela. Os passos são os do leitor (0.2), não a escada fina
  de níveis do Chromium — limite registrado abaixo.
- **P2-4**: as tabelas Rust são conferidas contra
  `casca-real/src/locales/{pt-BR,en}.json` no teste — se o catálogo
  mudar um texto de menu, o cargo quebra em vez de o flash voltar.
- **P2-5/P2-6/P2-4** compartilham um único resolvedor:
  `resolver_idioma_ui(salvo, locale_sistema)` no `lib.rs`, espelho do
  `resolveUi` fiel. O locale do sistema no macOS sai do
  `NSLocale::currentLocale()` (Foundation, sem subprocesso); fora do
  macOS, de `LEARNING_DESK_LOCALE`/`LC_ALL`/`LANG`.
- **P2-9**: o `setKeymap` do shim valida contagens (>40 em `menu` ou
  em `keys`), accelerator de id válido >40 caracteres e id válido
  >40 — lançando os textos do catálogo (`err.preload.keymap`/
  `err.preload.shortcut`) no idioma corrente, injetados pelo
  shim-boot — sem tocar o estado anterior. Ids foram aos fora do
  mapa do menu seguem o salto fiel (não disparam o corte).
- **P2-10**: o flush reaproveita o circuito da B.10
  (`casca-save-flush` → `descarregarEFechar` → `casca_fechar_janela`);
  com `SAINDO_PELO_MENU` ligado, a resposta sai o app inteiro em vez
  de só destruir a principal — como o `before-quit` fiel, que fechava
  todas as janelas. O teto de 3 s em thread espelha o `setTimeout`
  fiel e o do próprio shim.
- **P2-13**: lido no fonte do rfd 0.18 (a versão do `Cargo.lock`): os
  botões são adicionados na ordem do vetor (macOS `addButtonWithTitle`
  em sequência; Windows `TASKDIALOG_BUTTON` na ordem), sem
  `keyEquivalent` explícito no macOS. O plugin 2.9 expõe
  `blocking_show_with_result()` devolvendo o rótulo do botão clicado
  (`MessageDialogResult::Custom`) — por isso a troca de ordem não
  inverte o significado pelo booleano de posição: quem confirma é
  somente o rótulo do confirmar; cancelar, Esc/fechar sem botão e
  qualquer outro resultado valem como cancelamento.

## DECISÃO B.11 nº 35 — P2-13: prova de runtime do Enter/Esc pendente

A ordem e a interpretação pelo rótulo estão executadas e provadas
em cargo/Node (acima). O gesto em runtime — Enter caindo no primeiro
botão (cancelar) e Esc/fechar nunca confirmando, nas três
plataformas — **não foi observado nesta fatia**. Motivo exato: o
harness de janela desta base dirige a webview por gestos e
capturas; a via WebDriver/`tauri-driver` não tem suporte a macOS
(provado na A.2 e registrado em `testes-janela/TENTATIVA-DRIVER.md`),
e o diálogo modal nativo fica fora da webview — exercitá-lo exigiria
automação de teclado do sistema operacional (Enter/Esc no painel do
SO) com GUI longa, fora do alcance da fatia. Fica para a verificação
final nas três plataformas (dono: verificação final (Lucas/máquina)),
com o log `[casca-confirmar] via=nativo rotulo=… confirmado=…` como
rastro. Nenhuma caixa do PARIDADE muda por isto.

## DECISÃO B.11 nº 36 — P2-11 (Alt no Win/Linux) não executado

Na fiel, o Alt mostrava a barra de menu oculta (`autoHideMenuBar`)
no lugar, com os accelerators já vivos por trás. No porte, o
Tauri/mudae não tem equivalente a `autoHideMenuBar`: a barra própria
do overlay (botão `≡` com popup) já é a via nessas plataformas. Um
Alt-que-abre-popup seria uma interação diferente da faixa fiel (e
sem máquina Win/Linux nesta fatia para provar posição/efeito), então
o achado fica registrado em vez de simulado. Dono sugerido:
multiplataforma/janela, com a verificação final Win/Linux. Os
accelerators seguem vivos sem a barra aberta, como na fiel.

## Limites honestos

- Não observados em runtime nesta fatia (provas de unidade e de
  fiação, por teste nomeado): a pintura e o Enter/Esc do diálogo
  destrutivo (DECISÃO nº 35), o gesto de Sair pelo menu com o flush
  (P2-10), o `style.zoom` pintando no WKWebView (P2-3) e o valor do
  `NSLocale` em runtime (a função pura do resolvedor está provada;
  a leitura do SO, só compilada). Donos: verificação final
  (Lucas/máquina) e capturas/sonda GUI da B.11.
- P2-3: os passos de zoom são de 0.2 (os do leitor), não a escada
  de níveis do Chromium (25%–500% em degraus próprios).
- P2-4: a flag inicial `conferir: true` do menu segue como estava —
  é o P1-1 da branch `ce6b2e2`, fora do escopo aqui.
- P2-13: sem o P1-6 (`9a6e830`), o texto do cancelar segue o
  `Cancelar` fixo do Rust quando o chamador não o envia; a ordem e
  a interpretação por rótulo não dependem desse texto.
- Fora do macOS, o locale do sistema vem só do ambiente
  (`LEARNING_DESK_LOCALE`/`LC_ALL`/`LANG`): sessão gráfica
  Windows/Linux sem locale no ambiente resolve para `en` até o
  primeiro sync do shim — o flash, só nesse caso.
- `casca.html` regenerada pelo `gerar-shim-casca.mjs` a partir do
  shim-boot atual (união de módulos mantida, com `config-shim` e
  `pdf-grants-shim`); o conflito mecânico no merge é esperado.
- Compilação Win/Linux não exercitada aqui (máquina macOS); o CI
  cobre a compilação, não o GUI.

## Suítes desta fatia (saídas reais)

- `npm ci --ignore-scripts` + `npm test` → exit 0, **434/434**
  (6 testes novos em `tests/casca-b11-menus-i18n-p2.test.mjs`).
- `npm run check` → exit 0 (sintaxe ok em 206 arquivos).
- `npm run verify:fidelidade` → exit 0 (**673 arquivos** conferem
  com `desk/src` v1.5.3; `casca-real/src/` intocado).
- `npm run test:parity` → exit 0 (3 verificadores ok).
- `cargo test` pela trava (`comum/pesado.sh`, `CARGO_TARGET_DIR`
  partilhado no HD externo) → exit 0, **127 passed, 0 failed,
  1 ignored** (10 testes novos nomeados na tabela). Um warning de
  variável não usado em `estudo.rs` é pré-existente, sem relação.
- `test:proof` não se aplica: nenhuma captura foi produzida ou
  alterada nesta fatia.
