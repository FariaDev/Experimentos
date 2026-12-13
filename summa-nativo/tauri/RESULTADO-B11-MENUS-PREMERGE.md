# B.11 menus pré-merge — sobre 558a391 (merge de 32eae60)

Branch: `t3/b11-menus-premerge` (worktree `menus-pre`).
Base nova: `558a391` (followup de capturas + merge GGB-04).
Fatia entrante: Menus P2 reprep2, tip `32eae60`
(`RESULTADO-B11-MENUS-P2-REPREP2.md` + `RESULTADO-B11-MENUS-I18N-P2.md`).
Merge-base das duas pontas: `d6a2642`.
Merge: `git merge --no-ff 32eae60` → `14b9d84` (sem push, sem
fast-forward).

## Mapa (arquivos do merge)

14 arquivos, +944/−31 sobre `558a391`:

- `fase-1/PARIDADE.md` — só a nota P2 da reprep (nenhuma caixa nova);
  `ESTADO.md` intocado.
- `tauri/RESULTADO-B11-MENUS-I18N-P2.md` e
  `tauri/RESULTADO-B11-MENUS-P2-REPREP2.md` — criados pelo merge.
- `tauri/casca-real/atalhos-shim.mjs`, `tauri/casca-real/shim-boot.mjs`,
  `tauri/casca.html`, `tauri/src/main.js`.
- `tauri/src-tauri/Cargo.toml`, `tauri/src-tauri/Cargo.lock`,
  `tauri/src-tauri/src/conferir.rs`, `tauri/src-tauri/src/janela.rs`,
  `tauri/src-tauri/src/lib.rs`, `tauri/src-tauri/src/menu.rs`.
- `tauri/tests/casca-b11-menus-i18n-p2.test.mjs` — criado pelo merge.

## Conflitos e resolução

Nenhum conflito de conteúdo: o `ort` mesclou tudo. O git registrou
auto-merge em `PARIDADE.md` e `lib.rs`; os demais sobrepostos
mesclaram limpo. Resolução como união (base nova followup+GGB-04 ×
menus), conferida nas duas pontas:

- `src-tauri/src/lib.rs`: `mod ggb_consentimento` + oferta terminal
  GGB-04 e `casca_abrir_caminho` (base) + `resolver_idioma_ui`,
  menu inicial localizado e `ExitRequested` com flush/teto de 3 s
  (menus).
- `src-tauri/src/janela.rs`: allowlist
  fimpar/histpar/notaguard/notapar (base) + `url_da_lateral`,
  ordem `[cancelar, confirmar]` pelo rótulo e título removido (menus).
- `casca-real/shim-boot.mjs`: `montarDepsCaderno`, cartão preguiçoso
  e métodos ggb (base) + import de `intencaoZoomJanela`,
  `textoErroMapa`/`textoErroAtalho` e ouvinte de zoom (menus).
- `fase-1/PARIDADE.md`: nota P2 no item do menu B.9, sem tocar
  nenhuma caixa; notas do followup e do GGB-04 intactas.
- `casca.html` (gerado): o merge já produziu a união; regeneração
  com `scripts/gerar-shim-casca.mjs` sobre as fontes mescladas →
  "shim inalterado" (mesmo sha256), sem edição à mão e sem diff.

## Números npm reais (nesta worktree, `summa-nativo/tauri`)

- `npm ci` → exit 0 (45 pacotes).
- `npm test` → exit 0, **598/598** (598 testes, 0 falhas).
- `npm run verify:fidelidade` → exit 0 (**673 arquivos** conferem
  com `desk/src` v1.5.3).
- `npm run check` → exit 0 (sintaxe ok em 252 arquivos).
- `npm run test:parity` → exit 0 (3 verificadores ok).
- `npm run test:proof` → exit 0 (ALL PROOFS CHECK; 77 módulos
  vendored, 75 artefatos conferidos). Difere da reprep, que declarou
  "test:proof não se aplica": aqui a prova foi rodada e passou.

## Pendências

- cargo pendente para a suíte do merge
- test:janela/test:atualizador pendentes para a suíte do merge

## Limites herdados

Verbatim da reprep `32eae60` (`RESULTADO-B11-MENUS-P2-REPREP2.md`,
seção Limites; e `RESULTADO-B11-MENUS-I18N-P2.md`, DECISÃO nº 35,
DECISÃO nº 36 e Limites honestos — nenhum limite novo neste
pré-merge):

## Limites

Os mesmos da prep (`RESULTADO-B11-MENUS-I18N-P2.md`): Enter/Esc do
diálogo destrutivo em runtime sem prova (DECISÃO nº 35, dono:
verificação final), Alt no Win/Linux não executado (DECISÃO nº 36,
dono: multiplataforma/janela), gesto de Sair com flush, `style.zoom`
no WKWebView e valor do `NSLocale` só com prova de unidade/fiação.
A marca `[x]` do item é da orquestradora no merge. A fatia nº 36
(Alt Win/Linux) não foi tocada.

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

