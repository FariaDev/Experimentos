# Roteiros de captura por tela (altura de linha) — fiel 1.5.3 × porte Tauri

Branch `t3/roteiros-altura-linha`, base `676e451e3e37fbbd06ccce2df69a4ee4ed3be18e`.
Modelo: `scripts/capturar-par-tela.mjs <tela> <claro|escuro>` faz o par num comando (fiel por CDP,
porte pela sonda `estrutura`, relógio congelado, `montarEstadoTravado` com a mesma semente nos dois
lados, `estrutural-comparar.mjs` com `ESTRUTURA_ESCOPO`); helpers comuns em `scripts/par-estrutural.mjs`;
telas em `scripts/par-telas/*.mjs` (todos < 500 linhas). Saída em
`capturas-prova-altura-linha/<tela>-<tema>-{fiel,porte,porte-renorm}.json`, PNGs, `<tema>-estrutural.txt`
e `<tema>-estado.json`. O binário do porte vem de `SUMMA_PORTE_BIN` (ou cópia de prova no cache).
Nada foi capturado neste turno (o app não foi aberto; o agente anterior parou sem commitar).
`scripts/capturar-par-estatisticas-relogio.mjs` só passou a importar os mesmos helpers; o fluxo,
saídas e metadado das Estatísticas seguem iguais (gate e teste da fatia verdes).

| tela | comando | escopo | semente | o que pode falhar na primeira execução |
|---|---|---|---|---|
| busca | `node scripts/capturar-par-tela.mjs busca claro` | `#study-search-dialog` | `plano-congelado` (padrão; sem `pdfNotes`) | `typekey`/`Input.insertText` precisa do realce/input focado em 1,2 s; status e filtros dependem do catálogo assentar (a resposta pode ser só o resultado do Caderno, `teorema`) |
| notas | `node scripts/capturar-par-tela.mjs notas claro` | `#study-notes-dialog` | `plano-congelado` + `pdfNotes` (2 cartões, `sintetico-a/b.pdf`, p. 1/2) | `readNotes` (IPC) tem de focar `#study-note-new` em 1,7 s para Tab+Espaço abrir a edição; sem clique prévio no WKWebView a travessia de foco pode não andar; foco/rolagem do textarea da composição |
| backup | `node scripts/capturar-par-tela.mjs backup claro` | `#mesa-backup-panel` (subárvore) | `plano-congelado` (padrão; sem `mesa-backup.json`) | clique (0.50, 0.162) no cabeçalho supõe o diálogo centrado na janela 1100×700; sem destino/versões o status é "Nenhum backup ainda" e a prévia não aparece |
| leitores | `node scripts/capturar-par-tela.mjs leitores claro` | `#cfg-layout` | `plano-congelado` (padrão) | seção "Leitores" em (0.1305, 0.3086) e "Dois leitores" em (0.4241, 0.2971) dependem da coluna de 720 px em 1100; `#cfg-layout` é montado por import lazy das Configurações (espera 1,5 s) |
| marcas | `node scripts/capturar-par-tela.mjs marcas claro` | `.livros-marcas` (popover; inclui `.livros-marcas-ir q`) | `plano-congelado` + `fixture.livros` = `fixtures-capturas/altura-linha/livros` | (0.6273, 0.1386) supõe o tutor do livro em 32% (leitor com 748 px); 1,8 s após "Começar" precisa dar tempo do documento PDF.js e de `livrosMarcar` resolverem antes do clique em Marcas |
| marcas-form | `node scripts/capturar-par-tela.mjs marcas-form claro` | `.livros-marcas-form` (inclui `.livros-marcas-form q`) | `plano-congelado` + `fixture.livros` (idem) | Tab×2+Espaço depois de "Começar" supõe foco em `.livros-vista` e `Guardar trecho` já habilitado em 1,8 s (render/worker do PDF.js); se o foco não andar ou o passo não estiver lido, o formulário não abre |
| tutor-state | `node scripts/capturar-par-tela.mjs tutor-state claro` | `#tutor-state` | `plano-congelado` (padrão) | o lado fiel precisa conectar o tutor fake e chegar a `data-state=none` com `p.chat-empty` "Pergunte aqui." em 30 s; a sonda despeja 10 s após o boot (estado calmo) |

## Sem roteiro (itens que ficaram de fora)

- **Mascote dormindo** (pedido item 6: `g.tr-z`, `.tr-z1`, `.tr-z2`): sem roteiro. A 1.5.3 não tem
  caminho de UI para `data-humor="sono"`: `desk/src/guide.mjs:180` monta o ∇ fixo com `humor:'pensando'`
  (comentário `#101`: "não acena nem cochila"); `desk/src/mascote/mascote-humor.mjs:14,45` só devolve
  `sono` se `flags.sleepy`, e nenhum chamador o liga; `trio.css:42,58` só mostra `tr-z` com
  `data-humor="sono"`. O porte não expõe CDP para forçar o atributo e não há modo `LADO_PROVA` que o
  faça; cobrir exigiria mexer em `casca-real/src` (intocável) ou criar costura nova de prova no
  shim/Rust. Parei neste item e relatei o que falta.
- **Backup — prévia/lista de versões/importação** (pedido item 3, parte de `.mesa-bkp-preview`): a tela
  `backup` cobre só a aba Backup (cabeçalho, campos, status). A prévia de restauração/lista de versões
  mora nas abas Restaurar/Compartilhar e depende de uma pasta de destino/snapshots em
  `mesa-backup.json` e de um pacote escolhido por seletor nativo; o módulo travado não tem opção para
  esses dados (`fixture` só cobre livros/Notas). Mudar `scripts/estado-travado/*` é proibido; parei aqui.

## Vermelho → verde e citações 1.5.3

- Vermelho (estado solto do agente anterior, sem as correções): `node --test tests/par-telas.test.mjs`
  → `SyntaxError: Identifier 'linhas' has already been declared` em `scripts/par-telas/notas.mjs:77`
  (`tests 1 / fail 1`); `escopoMarcasLista` com o botão `Marcar esta página` →
  `erro: recebido popover sem botão "Marcar/Desmarcar esta página"; esperado lista de marcas aberta`.
- Verde: `node --test tests/par-telas.test.mjs` → `tests 7 / pass 7 / fail 0` (definições, < 500 linhas,
  argumentos inválidos com recebido/esperado, hash igual nos dois lados por tela, escopos das marcas,
  fixture sintética, escopo por id).
- Citações (v1.5.3, `desk/`): busca `src/study/study-search.mjs:447-516` (diálogo, input, filtros,
  status) e `:578-582` (⌘⇧F); notas `src/pdf/pdf-notes.mjs:196` (cartão), `:346` (edição),
  `:388-443` (citação/observação/composição), `:539-544` (⌘⇧N); backup
  `src/backup-panel.mjs:43,179-211` (id, campos, status); leitores
  `src/settings/layout-settings.mjs:249,298` (Leitor n, chip `#cfg-layout-preview-toggle`) e
  `layout-readers-count.mjs:25` (Um/Dois leitores); marcas `src/livros/leitor.mjs:67,98,354` e
  `src/livros/marcas-view.mjs:60,69-70,96,110` (`.livros-marcas-ir q`, `.livros-marcas-form q`);
  tutor-state `src/tutor/tutor-state.mjs:82-89` (`p.chat-empty` em `data-state=none`); lacuna do
  mascote `src/mascote/trio-art.mjs:125`, `trio.css:27-29,58,74-75`, `guide.mjs:180`,
  `mascote-humor.mjs:14,45`.
- Gates locais: `npm run check` exit 0 (`sintaxe ok em 596 arquivos`; `guarda-sementes ok`);
  `npm test` exit 0 (`tests 1819 / pass 1816 / fail 0 / skipped 3`); `npm run verify:fidelidade` exit 0
  (`673 arquivos`); `npm run test:tear` exit 0 (`200/200 passed, 0 failed`); `git diff --check` exit 0.
  Sem alteração em Rust, `scripts/estado-travado/*`, allowlist, guarda, CSP, critérios, tolerâncias,
  workflow, PARIDADE/ESTADO ou `casca-real/src`.
