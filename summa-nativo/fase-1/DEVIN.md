# DEVIN.md — passagem do porte Summa nativo (Tauri) para máquinas na nuvem

Documento autossuficiente para continuar o porte Tauri da Summa 1.5.3
com paridade 1:1. Quem mantém o histórico completo é
[`ESTADO.md`](./ESTADO.md); a fonte da verdade de paridade é
[`PARIDADE.md`](./PARIDADE.md). Leia os dois antes de mexer.

## 1. Objetivo e regra de paridade

Portar a Summa 1.5.3 (app Electron "desk") para um app Tauri
(Rust + webview do sistema) com **paridade 1:1 em UI/UX e em
funções**: mesma tela, mesmos textos, mesmos gestos, mesmos
arquivos e formatos, nos três sistemas (macOS, Windows, Linux).

Regras que valem para qualquer mudança:

- Um item só vira `[x]` em `PARIDADE.md` com prova: captura/teste
  dos dois lados (fiel 1.5.3 × porte). Item visível exige **par
  nos dois temas** (claro e escuro) e **a mesma janela lógica dos
  dois lados**. Stub ou produtor ausente dentro de `[x]` é
  defeito, não detalhe.
- Lacuna vira `[~]` com **dono nomeado** (quem fecha e como
  prova). Nunca deixe item `[~]` sem dono.
- Diferença de motor (WebKit/WKWebView × Chromium) só com prova:
  diferença de pixels só nas bordas de glifos/traços, mesmas
  caixas de texto e quebras de linha, nos dois temas, quantificada
  (pixels fortes — delta alto — fora de qualquer traço/glifo têm
  de ser zero). Sem essa prova, o item fica `[~]`.
- `summa-nativo/tauri/casca.html` é **gerado**: nunca edite à mão.
  Depois de mudar o shim, rode `node scripts/gerar-shim-casca.mjs`
  (a 2ª passagem tem de dizer "shim inalterado").
- `summa-nativo/tauri/casca-real/src/` é a cópia vendorizada da
  fiel, byte a byte (`verify:fidelidade` confere 673 arquivos).
  Não edite; o código do porte vive em `casca-real/shim-boot.mjs`
  (e módulos irmãos), `src-tauri/` (Rust) e `scripts/`.
- Uma fatia por merge, com a suíte completa verde e CI ×3
  (macOS/Linux/Windows) verde antes de declarar "mesclado".
  Fatia nova nasce em branch própria (`t3/<nome>`) e é mesclada
  depois — nunca commit direto na branch principal da fase.

## 2. Estado atual (13/12, manhã BRT)

- Repo público: `FariaDev/Experimentos`, branch
  `summa-nativo/fase-1`. Último CI verde da branch:
  run `49101557716` (tentativa 2; a 1 foi falha ambiental do
  runner Linux, registrada no ESTADO).
- Contagem do script (`summa-nativo/comum/contar-paridade.sh`):
  **44 `[x]` / 10 `[~]` / 0 `[ ]`** (só itens de topo; sub-itens
  em negrito ficam fora da conta — achado aberto F10).
- Mesclado e fechado (resumo; detalhes e run ids no ESTADO):
  capturas de followup, GGB-03/04, isolamento do harness de
  janela, Menus, Ambitus, P2-fixes, D29, Editor P1/P2, R3, Docs,
  Capturas-editor/porte/pendentes, Biblioteca, Nº36, D23,
  GeoGebra pixels (veredito de motor **aceito pelo Lucas em
  13/12** — item `[x]`), sondas honestas + guarda, Rust A2 (pending), A3
  (cofre, metade honesta), A1 (provisório, ver abaixo), A5
  (impressão multiplataforma), A4 (PDF do material no Windows
  por compilação de CI; campo Linux na fatia do item 6), F1 e F2 da
  revisão de paridade (F2 fechou pelo `[~]` honesto do B8#10).
- **capturar-Windows mesclada** (PrintWindow nativo em Rust,
  texto e disponibilidade fiéis restaurados). A **prova de
  campo** da captura no Windows ficou pendente para a máquina
  do Devin: no runner do CI o `PrintWindow` devolve `true` sem
  pintar nem enviar `WM_PRINT` (medido em 3 tentativas —
  detalhe no `RESULTADO-B11-CAPTURAR-WINDOWS.md`). Passo exato
  no item 9 da seção 6.
- Revisões de sábado (somente leitura, 82 achados): Shim (25),
  Testes (19), Rust (21), Paridade (17). Os textos completos
  ficaram em branches locais do orquestrador
  (`RESULTADO-REVISAO-*.md`, não mesclados); o apêndice da seção 8
  lista o que resta, por severidade.

## 3. Clonar, instalar e compilar

```bash
git clone https://github.com/FariaDev/Experimentos.git
cd Experimentos
git checkout summa-nativo/fase-1
cd summa-nativo/tauri
npm ci
```

Pré-requisitos por sistema (os mesmos do CI,
`.github/workflows/summa-nativo-tauri-builds.yml`):

- **Comum:** Node LTS e Rust estável (`rustup`). Sem `engines`
  travado no `package.json` — use Node atual.
- **macOS:** Xcode Command Line Tools. Build: `npx tauri build
  --bundles app` (ad-hoc). O script assinado
  `scripts/build-macos-assinado.sh` resolve a identidade:
  `$APPLE_SIGNING_IDENTITY` → "Learning Canvas Code Signing" →
  ad-hoc `-`; sem credenciais, nada é inventado.
- **Windows:** MSVC Build Tools + runtime WebView2 (já presente
  no Windows 11). Build: `npx tauri build --bundles nsis,msi`.
- **Linux:** pacotes de desenvolvimento WebKitGTK/GTK (os do
  passo "Dependencias Linux" do workflow). Build:
  `npx tauri build --bundles deb,appimage,rpm`.

Rodar em desenvolvimento: `npm run dev` (só a casca web) ou
`npm run tauri dev` (app completo). No Mac compartilhado do
orquestrador, comandos pesados de cargo passam pela trava
`summa-nativo/comum/pesado.sh` (um pesado por vez, com nice e
portão de carga); numa máquina dedicada na nuvem, `cargo` direto
está livre — a trava é proteção do Mac do Lucas, não do produto.

## 4. Suíte completa e CI

Da raiz do porte (`summa-nativo/tauri/`), nesta ordem:

```bash
npm test                    # suíte Node (683 testes no macOS)
npm run verify:fidelidade   # casca-real/src == desk/src v1.5.3 (673 arquivos)
npm run check               # sintaxe de todos os .mjs
npm run test:parity         # verificadores de paridade (cores/find/worklog)
npm run test:proof          # ALL PROOFS CHECK (módulos vendored + artefatos)
npm run test:tear           # 200 corridas determinísticas do modelo lateral
cargo test                  # de src-tauri/ (target via CARGO_TARGET_DIR se quiser)
npm run test:janela         # GUI: precisa do binário montado (abaixo)
npm run test:atualizador    # 3/3 com a chave de teste (abaixo)
```

- `test:janela`: roda os casos de janela sobre um **snapshot**
  do `.app` fora da árvore (copie o bundle para fora do repo) e
  aponte `SUMMA_TESTE_BIN` para o binário dentro da cópia;
  confira o MD5 do binário antes/depois (o teste não pode
  reescrever o artefato). Esperado: `10/10 casos passaram`.
- `test:atualizador`: exige um par de chaves de teste **fora do
  repositório** (gere com `npx tauri signer generate`, guarde a
  privada fora da árvore e a pública no campo de teste de
  `src-tauri/tauri.updater-teste.conf.json`). O passo a passo de
  restauração/prova está no §6 do `RESULTADO-B11-ATUALIZADOR.md`.
  Nunca use a chave real de produção aqui.
- CI: push que toque `summa-nativo/tauri/**` (ou
  `workflow_dispatch`) dispara 3 jobs `instaladores
  (macos|linux|windows)` — testes, provas (`ALL PROOFS CHECK`
  1× por job, confira no log), builds e artefatos por sistema.
  Aguarde o run fechar em primeiro plano; em falha ambiental de
  runner (ex.: módulo não encontrado na instalação), re-rode só
  o job falhado (`gh run rerun <id> --failed`) e registre a
  tentativa 1 e o run id final no ESTADO.
- Antes de qualquer merge, rode a suíte inteira acima na árvore
  mesclada. Depois do push, o merge só é "fechado" com CI ×3
  verde no head final — registre commit + run id no ESTADO
  (linha `MARCO:` por entrega).

## 5. Capturas lado a lado (fiel × porte)

Método obrigatório para itens visíveis:

1. **Isolamento sempre.** Todo lançamento dos dois lados passa
   por `scripts/isolamento-captura.mjs` (user-data-dir temporário,
   HOME/TMPDIR isolados, semente sintética conferida por marcador
   antes de abrir — `conferirSementeSintetica` /
   `exigirMateriaSintetica`). **Nunca** abra a 1.5.3 nem o porte
   com dados reais do usuário nestas máquinas.
2. **Cópia fiel somente-leitura.** Obtenha a 1.5.3 sem escrever
   no repo de origem: no CI há o passo "Checkout da fiel 1.5.3
   (somente leitura)"; localmente, copie/`git archive` a tag
   `v1.5.3` do `desk` para um diretório de trabalho fora do repo
   e instale com `npm ci` + `node node_modules/electron/install.js`.
   Os scripts aceitam a base por variável de ambiente
   (precedentes: `B11F15_BASE`, `B11F6_BASE`).
3. **Mesma janela lógica dos dois lados.** Precedente atual:
   1100×700 (2200×1400 px @2x). Pedidos maiores são grampeados
   pela tela lógica (`placeWindow` da fiel recorta na borda do
   display; medido: 1600 → 2460 px). Semeie os bounds dos dois
   lados (fiel: `bounds` no `desk.json` + espelho `estado.json`;
   porte: `janela-limites.json`) e a **mesma semente sintética**
   (mesmo curso/PDF/estado inicial; o porte concede o PDF pela
   semente quando o portão do leitor exige).
4. **Scripts por fatia:** `scripts/capturar-153-<fatia>.mjs`
   (fiel, gestos reais por coordenada/CDP) e
   `scripts/provar-tauri-<fatia>.mjs` (porte, sonda do shim ou
   gestos). Rode os dois temas (claro/escuro). Saída em
   `capturas/` ou `capturas-prova-<fatia>/` versionada.
5. **Confira olhando** pelo menos uma foto de cada lado/tema e
   os tamanhos em bytes/pixels (ex.: IHDR via `sips`/`magick
   identify`). Exit != 0 do harness é falha honesta: corrija a
   causa no harness ou baixe o item para `[~]` com dono — nunca
   mascare para sustentar `[x]`.
6. **Aceite:** item `[x]` só com par mesmo-tamanho nos dois
   temas exercitando o gesto de verdade. Diferença de motor só
   com a prova da seção 1 (referência de método:
   `scripts/comparar-export-geogebra.py` +
   `analisar-export-geogebra.py` — classes de pixel por distância
   a traço/glifo, contagem de fortes em fundo, separadores/
   quebras medidos; o caso GeoGebra foi aceito pelo Lucas em
   13/12 como diferença de traços — o piso fora do painel é de
   traços, não só bordas de glifo — e fica como exemplo do
   método).

## 6. Itens `[~]` e bugs abertos (ordenados)

Ordem = ordem sugerida de ataque. "Falta/prova" diz o que fecha o item.

### Da revisão de paridade (altos restantes)

1. **F3 — Livros e Plano** `[x]` apoiados no par B.7 de tamanhos
   diferentes (2384×1526 × 2464×1600); estatísticas sem fotografia.
   Falta: par mesmo-tamanho de leitura/índice de Livros e do
   Plano + foto da tela de estatísticas nos dois temas, ou
   destacar estatísticas como sub-item `[~]`.
2. **F4 — Setup virgem** `[x]` duplicado, com "par" de temas/
   idiomas trocados (escuro-en × claro-pt). Falta: par correto
   (mesmo tema/idioma dos dois lados) ou baixar com dono.
3. **F5 — Fullscreen B9#8** `[x]` sem par fiel (admitido no item).
   Falta: captura fiel do fullscreen no mesmo tamanho lógico.
4. **F6 — Material gerado/promoção** `[x]` sem menus abertos nos
   dois lados e com estados diferentes no par. Falta: recaptura
   com os menus abertos, mesmos estados dos dois lados.

### Sonda e motores (fatias futuras nomeadas)

5. **Sonda `prova` em GUI travada no `generate`** (porte): o log
   silencia depois do `examRound "generate"` nos dois temas; a
   integração Node do fake está verde (`casca-prova-b11.test.mjs`
   3/3). Destrava a recaptura do porte no B8#10 (a fiel já está
   recapturada a 2200×1336). Dono: orquestradora.
6. **Material PDF no Linux** (Rust A4) **[~]**: WebKitGTK
   imprime em A4 sem diálogo; campo Linux comprovado na Livre e
   numa matéria, nos dois temas. Ver ESTADO e PARIDADE para as
   diferenças de motor e a validação de merge pendente.
7. **Keyring do SO no Windows/Linux** (Rust A3): fora do macOS o
   cofre devolve `readable: false` honesto; falta a integração
   com o cofre do sistema nesses dois SOs.

### Itens `[~]` da PARIDADE (com o que falta)

8. **PB offline GeoGebra** `[x]` — veredito de motor da fatia
   pixels **aceito pelo Lucas em 13/12/2026** (“Aceito a
   diferença”): 9.892 px nos traços da grade e dos eixos, delta
   máximo 3/255, iguais nos dois temas, 0 fortes em fundo
   (números no `RESULTADO-B11-GEOGEBRA-PIXELS.md`). O item já
   voltou a `[x]` sem nova captura. Nada a fazer.
9. **Conferir — envio a provedor real** `[~]`: captura e
   anexação provadas ao vivo; envio a provedor real nunca
   exercitado (transporte provado contra fake na B.3). Falta:
   um envio real de ponta a ponta com a biblioteca do porte.
   (Disponibilidade/texto fiéis já restaurados pela fatia
   capturar-Windows.)
   **Prova de campo Windows (dono: Devin, máquina Windows com
   tela):** em `summa-nativo/tauri/src-tauri`, rode
   `cargo test captura_real_janela_do_sistema -- --ignored --nocapture`.
   O teste ignorado cria uma janela própria pintada de
   vermelho, lista pelo caminho nativo, captura com
   `PrintWindow` e confere PNG (assinatura, dimensões do
   retângulo, vermelho presente); o log tem de mostrar
   `captura_real: retangulo=...` e o teste verde. Se falhar,
   cole as linhas `captura_real diag:` do log na issue/fatia —
   elas dizem se o `WM_PRINT` chegou. Com a prova verde, o
   `[~]` Conferir no Windows fecha só pelo envio acima.
10. **Título e barra de janela do SO** `[x]`: prova de campo
    do overlay em Windows e Linux/X11, nos dois temas, com menu,
    arrasto, controles e título nativo (incluindo `Summa — Livre`
    na primeira abertura). Evidências e limites em
    [RESULTADO-barra-janela.md](../tauri/RESULTADO-barra-janela.md).
11. **Geometria de janela (B.9)** `[~]` + **B9#2 multimonitor**
    `[~]` + **B9#3 overlay de barra Win/Linux** `[x]`: overlay
    provado em GUI no item 10; falta prova de restauração com
    dois monitores para B9#2/geometria.
    Dono: verificação final (Lucas/máquina com tela).
12. **`notify` fora do macOS + clique-para-focar (B9#5)** `[~]` e
    item `notify` `[~]`: banner macOS fotografado da cópia com
    identidade nova; a identidade real do bundle teve a
    permissão negada na máquina do orquestrador (DECISÃO
    B.11 nº 18). Falta: entrega real Win/Linux pelo plugin +
    permissão da identidade real (ver seção 7).
13. **Acessibilidade** `[~]`: DOM/CSS/Tab/contraste iguais à
    fiel; falta leitor de tela real (VoiceOver) e a barra
    própria Win/Linux (mesma prova do item 11).
14. **`components` do Sobre** `[~]`: produtor 1:1 já portado
    (atualizador-componentes); falta o par visual do Sobre nos
    dois temas para baixar a nota. Sem endpoint/chave reais.
15. **Atualizador em produção** `[~]`: só o Lucas (seção 7).
16. **Instaladores Win/Linux além do CI** `[~]`: só o Lucas
    (seção 7).
17. **B8#9 catálogo MCP `mesa`** (sub-item `[~]`): registro e
    gating provados; o executor da janela por ferramenta segue
    nas DECISÃOs B.11 nº 6–10. Falta: exercício por ferramenta
    contra a janela real.
18. **Nº 4 da fatia 17 (`verify:flow` × `test:janela`)**
    (sub-item `[~]`): o harness de janela não tem caso para
    todos os fluxos fiéis (tabela de gaps no item/parágrafo de
    `RESULTADO-B11-FATIA19.md` §3). Falta: casos novos ou aceite
    de equivalência registrado.

### Revisão de paridade — médias e baixas restantes

19. **F7** GeoGebra `[x]`×2 de motor: resíduo de caixa de 1 pt,
    abertura padrão só em claro, troca de métrica no GGB-03.
20. **F8** stubs/produtor ausente dentro de `[x]`
    (`onTutorMaterial`, lateral desligada, par `readNotebookPage`).
21. **F9** par visual do tutor desligado pendente dentro de
    `[x]`×2, sem baixa nos MARCOs.
22. **F10** contagem: cabeçalho do PARIDADE × script; sub-itens
    em negrito fora da conta e duplicatas dentro.
23. **F11** `[~]` com dono difuso/dissociado (telefone
    disjuntivo, `components`, título/barra, Conferir).
24. **F12** notas-promessa de captura sem baixa nos MARCOs
    (link-confirm, editor P0, backup, mini, blob, Xournal).
25. **F13** diálogo nativo, drop e dois painéis `[x]` com prova
    só do porte (leitor de PDF).
26. **F14** B7#2 arXiv `[x]` com rede real nunca exercitada.
27. **F15** texto da compactação `[x]` desatualizado.
28. **F16** seção Decisões diz "Nenhuma aceita ainda" havendo
    aceites inline no texto.
29. **F17** nota da tinta do Ambitus vencida (ponte já mesclada).

### Revisões Shim / Testes / Rust — restantes (médias e baixas)

Shim (`casca-real/shim-boot.mjs` e arredores; os 2 altos e o
2.3/2.8 já foram tratados nas sondas honestas):

- **Médias:** `switchCourse` triplo com definições mortas;
  `reviewProposalRespond` delegado B.7 morto; proxy
  `deskComStub` resolvendo `undefined` para nome ausente;
  `lerConfigCasca` inventando config em silêncio no catch;
  long-poll `/pedido-pagina` sem timer referenciado;
  `sendPage` com `janelaPresente: () => true` (sem `no-window`
  nem trazer à frente); gerador gravando CSP velho se o hash
  some do meta (0 ocorrências não falha).
- **Baixas:** embrulhos duplos de `newSession`/`openSession`,
  `onEvent`/`backup*` fora do literal, despacho de sondas com
  catch silencioso, peça testada no caminho síncrono (produção
  usa iframe), timers eternos com `unref`, `onEvent` sem dedupe,
  cancelamentos `() => {}`, varredura de topo reinvocando o
  Rust, títulos de diálogo do backup, formato do erro 500,
  caminho Windows aceito em qualquer SO, gerador por regex sem
  teste de frescor do bloco.

Testes (`tests/` e scripts de captura; altos A1/A2 e o M5 já
tratados):

- **Médias:** fake da prova testado em pedaços desconectados;
  impressão provando encanamento, não a impressão; testes de
  fonte por substring sustentando `[x]`; guarda do
  `captura-cdp` aceitando flag real e marcador opcional; portas
  CDP fixas colidindo entre scripts; sleeps fixos longos antes
  da foto nos harnesses GUI; `casca-b11-r10` correndo contra
  debounce de 600 ms com sleep de 750 ms; capturas padrão
  dentro da árvore versionada sem ignore.
- **Baixas:** fake Ambitus sem ouvir o Rust; compactação com
  fake e tradutor concordando entre si; timers `unref` em
  respostas aguardadas do fake; margem de 60 ms no teste de
  link do Ambitus; asserts de conteúdo mínimo; blob/f11/b9 sem
  guarda de matéria pós-boot; spawns vizinhos com env/clipboard
  reais; `REF_DESK` compartilhado possivelmente velho.

Rust (`src-tauri/`; altos A1–A5 tratados, A4-Linux e o keyring
do A3 seguem como itens 6–7 acima):

- **Médias:** lock envenenado virando diretório vazio
  (`config.json` no diretório corrente); rollback da restauração
  engolindo a própria falha; exportação de caderno engolindo
  falha de cópia de anexos; `copiagit` engolindo falha do
  `exclude`/limpeza; notificação macOS devolvendo `true` antes
  de entregar (id fixo substitui pendentes); updater morto no
  build padrão (feature fora do `default`); casa só via `HOME`
  (Windows sem `HOME` cai em `/tmp`); revelar exportação é
  no-op silencioso fora do macOS.
- **Baixos:** comandos registrados sem chamador
  (`casca_ggb_pack_instalar`, `casca_tutor_sse_fechar`);
  `expect`/`panic!` de invariante em handlers vivos; lock
  envenenado do Ambitus com silêncios diferentes; permissão
  `0700` da ponte nunca aplicada; persistência de geometria
  falhando em silêncio; rotação do `desk.log` zerando contador
  se o rename falhar; escritores/leitores do estado do updater
  divergindo no lock envenenado; `casca_abrir_pdf` traduzindo
  qualquer erro de diálogo em "cancelado".

## 7. Itens que só o Lucas fecha (passo exato)

Estes dependem da máquina/conta/decisão dele. Não feche por
conta própria; prepare o terreno (build, artefato, evidência) e
deixe a prova campo registrada aqui quando ele executar.

1. **Instalação real Windows/Linux** (item 16):
   baixar os artefatos do job `instaladores (windows|linux)` do
   CI (NSIS/MSI; deb/AppImage/rpm) numa máquina/VM limpa →
   instalar → abrir o app → smoke mínimo: abrir um curso,
   abrir um PDF, fechar. Registrar SO/versão e qualquer falha
   de ícone/atalho/desinstalação.
2. **Segundo monitor** (item 11): ligar o segundo monitor →
   abrir o app, mover a janela entre monitores, fechar e
   reabrir (a posição/tamanho têm de restaurar no monitor
   certo, interno/externo) → fotografar nos dois temas se
   possível. É a prova de campo do B9#2 e da geometria.
3. **Notificação do bundle real** (item 12): instalar o bundle
   macOS assinado → conceder Notificações à identidade real do
   bundle em Ajustes → disparar uma notificação com o app fora
   de foco (ex.: fim de turno do tutor com outra janela na
   frente) → clicar o banner (o clique tem de focar a janela).
   Na máquina do orquestrador a permissão dessa identidade foi
   negada (`tccutil reset` código 70, DECISÃO B.11 nº 18) — por
   isso a prova existente é da cópia com identidade nova.
4. **Atualizador de produção** (item 15): o Lucas fornece o
   endpoint HTTPS de updates, a chave privada de produção
   (fora de qualquer repo, sempre) e publica a release
   assinada; o build de produção aponta para o endpoint
   (substituindo os placeholders `.invalid` de
   `tauri.updater.conf.json`) e o fluxo
   check→download→install→relaunch é verificado a partir do
   build assim configurado. **Nunca** commitar a chave privada;
   o que está no repo hoje é só a chave pública de teste no
   config de teste.
5. **Leitor de tela real** (item 13): passar VoiceOver (macOS)
   pela janela principal, pela lateral solta e por um modal,
   nos dois temas; comparar rótulos/ordem com a 1.5.3.
6. **Veredito GeoGebra** (item 8): já aceito pelo Lucas em
   13/12/2026 — nada a decidir; o item PB offline está `[x]`.
7. **Dados reais tocados por incidente (12/12):** uma captura
   antiga rodou fora do isolamento e reescreveu arquivos
   sintéticos-equivalentes no perfil real. Decisão registrada:
   **não restaurar nada** sem o Lucas — não toque nos dados
   reais dele; fecha só com ele.

## 8. Restrições (valem para qualquer agente/máquina)

- Trabalhar **só** no repo `FariaDev/Experimentos` (branch
  `summa-nativo/fase-1` e branches `t3/*` dela).
- **Nunca escrever** no repo `FariaDev/summa` (código da fiel):
  nada de commit, push, PR ou issue lá. Ler/clonar a tag
  `v1.5.3` somente-leitura para capturas está liberado (seção 5).
- **Não usar a chave real** de assinatura do atualizador em
  teste, CI ou máquina compartilhada. Use chave de teste gerada
  fora do repo (seção 4). Release de verdade — endpoint real,
  chave de produção, publicação — fica com o Lucas.
- Sem release público, sem endpoint real de produção, sem
  certificado pago inventado: sem credencial, o build sai
  ad-hoc/placeholder **declarado**, nunca simulado.
- Sem segredos no git: nenhuma chave privada, token ou caminho
  pessoal em arquivo versionado. Antes de pushar, confira com
  `git ls-files` e o diff que nada disso entrou.
- Não abrir a 1.5.3 (nem o porte) com dados reais do usuário:
  isolamento da seção 5 em todo lançamento, sem exceção.
- Não encerrar trabalho com suíte/CI rodando: espere fechar,
  leia o resultado e registre run id + `ALL PROOFS CHECK` por
  job no `ESTADO.md` (linha `MARCO:` por entrega).

## 9. Mapa rápido do repo

- `summa-nativo/fase-1/PARIDADE.md` — itens `[x]/[~]/[ ]` com a
  prova de cada um (fonte da verdade de paridade).
- `summa-nativo/fase-1/ESTADO.md` — log de merges, CIs, decisões
  e pendências (ler o fim primeiro: o topo é passado).
- `summa-nativo/tauri/casca-real/` — casca vendorizada da 1.5.3
  (`src/`, byte-fiel) + o shim do porte (`shim-boot.mjs` e
  módulos irmãos) + `casca.html` **gerado** na raiz de `tauri/`.
- `summa-nativo/tauri/src-tauri/` — Rust (comandos `casca_*`,
  janelas, captura, impressão, PDF, atualizador).
- `summa-nativo/tauri/scripts/` — capturas/provas por fatia
  (`capturar-153-*.mjs`, `provar-tauri-*.mjs`), isolamento
  (`isolamento-captura.mjs`), gerador da casca, comparadores.
- `summa-nativo/tauri/tests/` + `testes-janela/` +
  `testes-fakes/` — suíte Node, harness de janela e fakes
  (tutor OpenCode em estágios, Ambitus, capturas).
- `summa-nativo/tauri/RESULTADO-*.md` — um por fatia: o que foi
  feito, provas com números reais e limites honestos. Leia o da
  fatia antes de mexer nela.
- `summa-nativo/comum/pesado.sh` — trava de comando pesado do
  Mac compartilhado (ver seção 3).
