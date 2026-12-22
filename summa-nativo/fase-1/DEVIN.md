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

## 2. Estado atual (13/12, tarde BRT)

- Repo público: `FariaDev/Experimentos`, branch
  `summa-nativo/fase-1`. Último CI verde da branch: run
  `49175364235` (×3 no head `8f0d840`, `ALL PROOFS CHECK`
  1×/job — F6).
- Contagem do script (`summa-nativo/comum/contar-paridade.sh`):
  **46 `[x]` / 9 `[~]` / 0 `[ ]`** (só itens de topo; sub-itens
  em negrito ficam fora da conta — achado aberto F10).
- Mesclado e fechado (resumo; detalhes e run ids no ESTADO):
  capturas de followup, GGB-03/04, isolamento do harness de
  janela, Menus, Ambitus, P2-fixes, D29, Editor P1/P2, R3, Docs,
  Capturas-editor/porte/pendentes, Biblioteca, Nº36, D23,
  GeoGebra pixels (veredito de motor **aceito pelo Lucas em
  13/12** — item `[x]`), sondas honestas + guarda, Rust A2 (pending), A3
  (cofre; Linux provado, campo Windows pendente — item 7 da
  seção 6), A1 (texto fiel restaurado; Conferir no Windows
  `[~]` dono Devin — item 9 da seção 6), A5
  (impressão multiplataforma), A4 (PDF do material: Windows por
  compilação de CI, campo Linux na fatia do item 6), F1–F6 da
  revisão de paridade (F3: Livros `[x]` pelo override medido,
  estatísticas segue `[~]` dono orquestradora; F4: par 1200 +
  par 1100; F5: par fullscreen + dois "Tela cheia"; F6: par do
  menu de material aberto dos dois lados). Da sua fila, já
  mesclados: PR #1 (item 9, captura Windows), PR #2 (item 6,
  PDF no Linux), PR #3 (item 7, cofre Win/Linux), PR #4 (item
  10, barra/título Win/Linux) — estados conferidos item a item
  na seção 6.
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
  (`RESULTADO-REVISAO-*.md`, não mesclados); a seção 6 lista o
  que resta, por severidade.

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

1. **F3 — Livros e Plano** FECHADO em 13/12 (par B.7 refeito em
   2200×1400 dos dois lados; Livros `[x]` pelo override medido
   do placeholder). Resta só: **estatísticas sem fotografia**
   `[~]`, dono orquestradora — falta foto da tela nos dois
   temas ou manter `[~]` com dono.
2. **F4 — Setup virgem** FECHADO em 13/12 (par mesmo-tamanho/
   tema/idioma refeito a 1200×700 e acrescentado o par a
   1100×700; os dois lados empilham igual).
3. **F5 — Fullscreen B9#8** FECHADO em 13/12 (par fiel × porte
   nos dois temas, geometria `0,29,1280,803` dos dois lados;
   menu Visualizar com os dois "Tela cheia" no macOS).
4. **F6 — Material gerado/promoção** FECHADO em 13/12 (par do
   menu da sessão livre aberto dos dois lados, estados iguais,
   nos dois temas).

### Sonda e motores (fatias futuras nomeadas)

5. **Sonda `prova` em GUI travada no `generate`** (porte): o log
   silencia depois do `examRound "generate"` nos dois temas; a
   integração Node do fake está verde (`casca-prova-b11.test.mjs`
   3/3). Destrava a recaptura do porte no B8#10 (a fiel já está
   recapturada a 2200×1336). Dono: orquestradora.
6. **Material PDF no Linux** (Rust A4) **[~]**, dono: **Devin**
   (prova no Linux dele): WebKitGTK imprime em A4 sem diálogo;
   as quebras das folhas 2–3 saem um parágrafo antes da fiel
   (15/31/48/60 × 15/32/49/60), a ligadura “fl” some e o rodapé
   sai corrido. Correção de CSS (`orphans/widows: 1` Linux)
   pronta na branch `t3/item6-pdf-linux-quebras` (`a7f0336`),
   sem merge até a prova da seção 7. Quebras diferentes são
   deslocamento de layout: igualando com prova vira `[x]`;
   ligadura/rodapé seguem como motor se as quebras igualarem.
7. **Keyring do SO no Windows/Linux** (Rust A3): integração
   feita (Credential Manager / GNOME Keyring) e compilação
   verde no CI; Linux provado em sessão D-Bus isolada. Resta a
   prova de campo no Windows (teste real com
   `SUMMA_TESTE_COFRE_REAL=1`, ver o RESULTADO-A3 e a seção 7)
   — sub-item `[~]`, dono orquestradora/máquina Windows.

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
    `[x]` no Linux/X11 virtual + **B9#3 overlay de barra Win/Linux**
    `[x]`: overlay provado em GUI no item 10. O porte agora
    restaura posição e tamanho na segunda saída e volta visível
    à primária se ela for desligada. Correção deliberada de falha
    também presente na 1.5.3. Wayland, outros DPIs, monitores
    físicos e multimonitor no Windows/macOS seguem sem prova
    (dono: Lucas). [Prova de campo](../tauri/RESULTADO-SEGUNDO-MONITOR.md).
12. **`notify` fora do macOS + clique-para-focar (B9#5)** `[~]` e
    item `notify` `[~]`: macOS provado no bundle instalado do CI
    (`dev.fariaexperiments.summa-nativo-tauri`, permissão em
    Ajustes → Notificações, banner + clique-para-focar nos dois
    temas e supressão em foco — DECISÃO B.11 nº 18 fechada;
    [prova macOS](../tauri/RESULTADO-NOTIFY-MACOS-BUNDLE.md));
    Linux/X11 e Windows (`--no-bundle`) provados em
    [RESULTADO-B11-NOTIFY-WIN-LINUX.md](../tauri/RESULTADO-B11-NOTIFY-WIN-LINUX.md).
    Falta só a prova no Windows instalado (NSIS/MSI) (dono: Lucas).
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

## 7. Provas de campo nas máquinas da nuvem (passo exato)

Desde 13/12/2026 estes itens **não precisam mais do Lucas em
pessoa**: as suas máquinas na nuvem (macOS, Windows e Linux com
tela) provam tudo abaixo, menos os dois itens marcados
“SÓ O LUCAS” no fim. Registre cada prova com SO/versão, run/
commit e evidência (foto/log) no `ESTADO.md`; o que passar vira
`[x]` no PARIDADE, o que falhar vira `[~]` com dono e o passo
que faltou.

1. **Instalação real Windows/Linux** (item 16) — VM limpa:
   - Baixar os artefatos do job `instaladores
     (windows|linux)` do CI do head a provar:
     `gh run download <run-id> --dir artifacts` (ou pela UI do
     Actions). Windows: `.exe` NSIS e `.msi`; Linux: `.deb`,
     `.AppImage`, `.rpm`.
   - Numa VM limpa (Windows 11 sem o app; Ubuntu 22.04+ sem o
     app): instalar com duplo clique/`dpkg -i`, abrir pelo
     menu/atalho criado, smoke mínimo — abrir um curso, abrir
     um PDF, trocar de tema, fechar — e desinstalar.
   - Aceite: instala, abre, usa e desinstala limpo nos dois
     SOs, sem erro de DLL/dependência e sem resíduo de ícone
     quebrado. Registrar SO/versão e qualquer falha.
2. **Segundo monitor com display virtual** (item 11/B9#2) —
   se a VM suportar dois displays (headless virtual, QEMU/VNC
   com 2 saídas ou equivalente):
   - Abrir o app no monitor 1, mover a janela para o 2, fechar
     e reabrir: a janela tem de restaurar no monitor 2, com o
     mesmo tamanho (interno/externo não trocam a lógica).
   - Fotografar nos dois temas se possível.
   - Aceite: restaura no monitor certo, sem janela perdida fora
     da tela. Se a VM não suportar 2º display, registrar a
     limitação como evidência e deixar o resto com o Lucas
     (Wayland/outros DPIs/2 monitores reais são dele — B9#3).
3. **Notificação do bundle instalado** (item 12) — macOS da
   nuvem:
   - Instalar o bundle macOS assinado do CI; em Ajustes →
     Notificações, conceder permissão à identidade **desse**
     bundle instalado (não à cópia de teste).
   - Com outra janela na frente, disparar uma notificação do
     app (ex.: fim de turno do tutor) e clicar o banner.
   - Aceite: o banner aparece e o clique foca a janela do app.
     (Na máquina do orquestrador essa permissão foi negada —
     DECISÃO B.11 nº 18; na nuvem, conceda pela Ajustes.)
4. **Leitor de tela real** (item 13):
   - macOS: VoiceOver (`⌘F5`) pela janela principal, pela
     lateral solta e por um modal, nos dois temas.
   - Windows: NVDA pelo app instalado, mesmos alvos e temas.
   - Linux: Orca (GNOME) pelo app instalado, mesmos alvos.
   - Comparar rótulos e ordem de navegação com a 1.5.3.
   - Aceite: navegação completa sem área muda nem rótulo
     errado; qualquer divergência vira item `[~]` com o trecho
     e o leitor usado.
5. **Prova do item 6 no Linux** (PDF do Material, quebras):
   - `git checkout t3/item6-pdf-linux-quebras` numa worktree
     própria; compilar o binário Linux (o bundle `.app` é só
     macOS; no Linux use o `cargo build`/equivalente do job
     `instaladores (linux)` do CI).
   - Gerar o PDF do porte com a mesma semente sintética de 60
     parágrafos da prova A4, pela sonda do app isolado
     (`SUMMA_NATIVO_LADO_PROVA=d2d3` via
     `scripts/provar-tauri-b11d2d3.mjs`); gerar o PDF da fiel
     com o mesmo material (`scripts/sondar-fiel-material-pdf.cjs`,
     printToPDF A4).
   - Contar parágrafos por folha dos dois lados:
     `pdftotext -layout <pdf> - | <seu contador por página>`
     (meta fiel: cumulativo 15/32/49/60).
   - Aceite: porte = 15/32/49/60 → reportar de volta para o
     merge virar `[x]` (ligadura “fl” e rodapé corrido seguem
     como diferença de motor). Diferente → reportar a contagem
     por folha dos dois lados e qual parágrafo mudou de folha;
     não tentar novo ajuste cego (volta como decisão).

6. **Pasta própria do porte com cópia da 1.5.3** (item A da
   migração) — Windows e Linux da nuvem:
   - O porte usa a pasta própria `Summa Nativo` ao lado da
     `Mesa de Estudos` da 1.5.3 (Windows `%APPDATA%`, Linux
     `XDG_CONFIG_HOME`/`.config`; provado em teste Rust dos
     3 SOs). Na primeira abertura sem a pasta do porte, ele
     copia a pasta efetiva da 1.5.3 (`config.json` + runtime,
     via `runtimePath` ou `Mesa de Estudos/runtime`) para a
     cópia, sem tocar na origem. Confirmar em campo: semear
     a 1.5.3 sintética, abrir o porte uma vez e conferir
     `Summa Nativo/config.json` criado e os dados legíveis;
     a origem segue idêntica (MD5 antes/depois). Nunca
     apontar para dados reais do Lucas nestas máquinas.
   - Aceite: os dois SOs criam/usam exatamente essas pastas,
     a matéria persiste entre aberturas e a 1.5.3 fica
     intacta. Pasta diferente → reportar o caminho observado
     dos dois lados (porte e 1.5.3) sem tentar corrigir por
     conta própria.

SÓ O LUCAS (não transferir; preparar o terreno e parar):

7. **Atualizador de produção** (item 15): endpoint HTTPS real,
   chave privada de produção (fora de qualquer repo, sempre) e
   publicação da release assinada são dele. O build de
   produção aponta para o endpoint substituindo os
   placeholders `.invalid` de `tauri.updater.conf.json`.
   **Nunca** commitar a chave privada; no repo só a chave
   pública de teste no config de teste.
8. **Dados reais tocados por incidente (12/12):** uma captura
   antiga rodou fora do isolamento e reescreveu arquivos
   sintéticos-equivalentes no perfil real. Decisão registrada:
   **não restaurar nada** sem o Lucas — não toque nos dados
   reais dele; fecha só com ele.
9. **Veredito GeoGebra** (item 8): já aceito pelo Lucas em
   13/12/2026 — nada a fazer; o item PB offline está `[x]`.

## 8. Roteiro do Lucas — teste manual final (antes de publicar)

Rode no build candidato instalado (não no `cargo run`), perfil
novo ou limpo. Passe = tudo sem crash nem perda de dados;
anote qualquer desvio com foto curta.

1. Instalar o `.dmg` e abrir o app: o assistente de
   boas-vindas aparece em pt-BR, tema claro selecionável.
2. Começar e criar uma matéria/curso de teste; o nome aparece
   na aba e persiste ao reabrir.
3. Abrir um PDF na matéria (arrastar ou Abrir): páginas
   renderizam, rolar e trocar de página funcionam.
4. Trocar o tema claro↔escuro: a interface inteira acompanha
   sem reiniciar.
5. Passar pelas abas Caderno, GeoGebra, Livros e Plano: nenhuma
   tela branca nem travamento.
6. No Caderno, inserir uma questão pelo teclado e salvar;
   reabrir a matéria e conferir que ela está lá.
7. Buscar (campo Buscar / ⌘K) por um termo conhecido: acha o
   item certo; `Esc` fecha.
8. Na sessão livre, mandar uma pergunta ao tutor e receber a
   resposta; salvar o material e gerar o PDF pelo menu
   (“Montar PDF”): o PDF abre fora do app, legível, sem texto
   cortado.
9. Abrir o PDF do material: 4 folhas A4, título e parágrafos
   inteiros em todas.
10. Minimizar e restaurar; entrar em tela cheia (botão verde ou
    Visualizar → Tela cheia) e sair: sem cortes nem barras
    duplicadas.
11. Fechar o app e reabrir: matéria, tema e posição/tamanho da
    janela restauram como estavam.
12. Com o app em segundo plano, disparar uma notificação (fim
    de turno do tutor): o banner aparece; clicar nele foca a
    janela.
13. VoiceOver rápido (`⌘F5`): navegar título → abas → campo de
    busca ouvindo rótulos coerentes, sem zona muda.
14. Primeira abertura com a 1.5.3 já usada: o porte cria a pasta
    própria `Summa Nativo` ao lado de `Mesa de Estudos` (mesma
    plataforma-base), copia tudo para lá e abre já com matérias,
    livros, revisões e sessões livres da 1.5.3. Confira a pasta
    nova no Finder/Explorer (config, estado, estudo/, livros/,
    free/) e que `Mesa de Estudos` continua intacta: abra a
    1.5.3 em seguida e veja os mesmos dados lá. Salve algo no
    porte, feche e reabra a 1.5.3: a mudança fica só no porte.
15. Falha de cópia (disco cheio/permissão ao abrir a primeira
    vez): o porte encerra com erro claro e **não** cria a pasta
    `Summa Nativo` — livre espaço ou permissão e abra de novo;
    a cópia recomeça do zero.
16. **Multimonitor e geometria de janela (macOS/Windows/Linux + Wayland/DPI)**:
    faça em cada SO com 2 monitores físicos e um perfil isolado/sintético (nunca
    dados reais), build instalado (`.dmg` macOS, NSIS/MSI Windows, Linux
    instalado). **macOS:** TV estendida (HDMI/AirPlay); arraste a janela para a
    TV; feche o app; desligue/desconecte a TV; reabra e confira que a janela volta
    inteira na tela do Mac (`placeWindow` offset 20,20/clamp 900×650–1600×1020 na
    primária); repita com a TV ligada (reabre nos bounds da TV); com
    `SUMMA_NATIVO_DEBUG=1` confira no `desk.log`
    `monitores=2 fichas=[(Some(false),...),(Some(true),...)]`; teste mini na TV
    e fechar maximizada. **Windows:** monitores estendidos com 100% + 150% DPI;
    arraste para o 2º, feche, desconecte/reconecte e reabra — espere
    posição/tamanho intactos se visíveis, senão +20/clamp 900×650–1600×1020 na
    tela escolhida (externo→não-primário); teste mini, overlay/arrasto/menu na 2ª
    tela; reporte desvios com foto. **Linux:** Wayland (GNOME/KDE) e X11 com 2
    monitores e DPI 125%/150%; confira posição inicial (Wayland pode não honrar
    `set_position` — registre), barra overlay/sem decoração,
    fechar/desligar/reabrir e retorno à primária; compare com a 1.5.3 lado a lado;
    registre esperado×obtido por SO. **Hotplug/DPI com o app aberto (3 SOs):**
    com a janela na 2ª tela, desconecte o monitor externo ou mude escala/DPI
    (resolução, arranjo ou área útil) sem fechar o app — a janela principal fora
    de todas as telas volta sozinha para a primária (offset 20,20, clamp
    900×650–1600×1020) e o `desk.log` (área `janela`, nível `info`) ganha a linha
    `janela fora da tela; voltou para a primária (W×H)` (ex.: `1500×900`); se a
    barra de título segue visível em alguma tela, não mexe nem loga. Com o modo
    mini ligado, se a barra some de todas as telas ela volta ao canto da
    primária (360×480, margem 16), sem log; o chat lateral solto sem título
    visível fica limitado à primária com folga de 120 px, sem log. A escuta é por
    SO (`monitores.rs:213-351`): macOS
    `NSApplicationDidChangeScreenParametersNotification`; Windows
    `WM_DISPLAYCHANGE`/`WM_SETTINGCHANGE` (`SPI_SETWORKAREA`); Linux sinais GDK
    `monitor-added`/`monitor-removed`/`monitors-changed`. (Fecha o item 13 da
    PARIDADE — geometria de janela do SO; a reação em runtime a monitor/escala/DPI
    está coberta por `monitores.rs` + `geometria.rs:561-618`; prova física de
    hotplug/DPI Windows/Linux e DPI mista/Wayland segue como lacuna com dono,
    fora do Roteiro do Lucas — o Lucas só tem Mac.)
17. **Publicar o atualizador (comando único; item 15)**: com o
    endpoint HTTPS real, a chave pública (`.pub`) e a chave privada
    de produção FORA do repo (pasta ex. `~/.config/summa-nativo/`),
    rode:
    ```
    SUMMA_ATUALIZADOR_ENDPOINT=https://HOST/summa-nativo/latest.json \
    SUMMA_ATUALIZADOR_PUBKEY_FILE=$HOME/.config/summa-nativo/atualizador.pub \
    TAURI_SIGNING_PRIVATE_KEY=$HOME/.config/summa-nativo/atualizador.key \
    SUMMA_ATUALIZADOR_DESTINO_DIR=/caminho/de/transferencia \
    npm run publicar-atualizador
    ```
    O comando monta o overlay de produção na hora (endpoint + pubkey
    do ambiente, sem nada embutido), builda assinado pela trava
    (`--features atualizador`), gera o `latest.json` e copia
    manifesto + `.app.tar.gz` + `.sig` para o destino; subir ao HOST
    é o `rsync`/`rclone` do Lucas sobre essa pasta. Opcional:
    `SUMMA_ATUALIZADOR_NOTAS`, `-- --simular`. **Senha da chave:** se a
    chave privada tiver senha, exporte também
    `TAURI_SIGNING_PRIVATE_KEY_PASSWORD=...` no mesmo comando (sem
    senha, a CLI Tauri assume senha vazia). **Caminho ou conteúdo:**
    o script `publicar-atualizador.mjs` resolve
    `TAURI_SIGNING_PRIVATE_KEY` como **caminho de arquivo** (confere
    que existe e passa o caminho ao `tauri build`, que aceita
    caminho nesse env — provado na A.4). Nunca commitar a chave
    privada.
18. **Notificações (macOS e Windows instalado) — passo final do Lucas**
    (Duet 18/12; não automatizar mais): com o bundle instalado
    (`dev.fariaexperiments.summa-nativo-tauri`) e permissão em Ajustes →
    Notificações, deixe a janela em segundo plano e dispare a notificação
    de fim de turno do tutor. Esperado (1.5.3): banner aparece em claro e
    escuro; clicar foca a janela; com a janela em foco nada aparece. No
    Windows, instale o NSIS/MSI gerado e confira o atalho/AUMID
    `br.com.fariadev.mesa-de-estudos` e a notificação pelo app instalado
    (banner + clique-para-focar). Provas macOS e Win/Linux em
    `../tauri/RESULTADO-NOTIFY-MACOS-BUNDLE.md` e
    `RESULTADO-B11-NOTIFY-WIN-LINUX.md`.
19. **Leitores de tela — VoiceOver (macOS), NVDA (Windows NSIS), Orca
    (Linux) — passo final do Lucas** (Duet 18/12; não automatizar mais):
    abra a janela principal, um modal (Configurações) e a lateral solta;
    percorra com VoiceOver (⌘F5), NVDA no NSIS ou Orca 42 no Linux
    instalado. Esperado (1.5.3): barra própria, modal e lateral
    anunciados no idioma da UI; foco inicial no compositor da lateral
    (4/4 na fiel); pop-ups recolhidos anunciados; foco restaurado ao
    fechar; no Windows sem “Tauri App” no título da lateral. Diferenças
    já registradas e pendências de reteste em
    `../tauri/RESULTADO-LEITORES-DE-TELA.md` e na nota do item no
    `PARIDADE.md`. Decisão do Duet 20/12 (`L1160`/`#1148`): a divergência
    de Orca/WebKitGTK é bug upstream WebKit `#318228`; **não** usar
    contorno `no-haspopup`; o reteste de leitor de tela fica neste passo
    do Roteiro (o item L1167 fecha pelo resto: relink `#1148` + regime
    clássico + PNG).
20. **Atualizador em produção — passo final do Lucas** (Duet 18/12; não
    automatizar mais): use o comando único do passo 17 com endpoint
    HTTPS real, chave pública (`.pub`) e chave privada de produção fora
    do repo; suba manifesto + `.app.tar.gz` + `.sig` ao HOST. Esperado
    (1.5.3): o app instalado encontra a atualização, mostra
    progresso/resultado no Sobre, baixa, instala e relança na versão
    nova; o build normal sem feature/overlay segue sem endpoint nem
    chave. Evidências de teste em `../tauri/RESULTADO-ATUALIZADOR*.md` e
    `RESULTADO-B10-FINAL.md`.
21. **Sobre — `components` (linhas de versão) e par visual — passo final
    do Lucas** (Duet 18/12; não automatizar mais): abra o diálogo Sobre
    no bundle instalado e confira as linhas de versão dos componentes
    (OpenCode, Xournal++ sob clique/cache 24 h, etc.), o diálogo nos dois
    temas e o estado do atualizador de produção. Esperado (1.5.3): mesmas
    linhas/formatação do `components.cjs`, última do Xournal++ só sob
    clique/cache 24 h, diálogo com o mesmo layout nos dois temas,
    integrado ao atualizador em produção. Evidências em
    `../tauri/RESULTADO-SOBRE-COMPONENTES.md`.

22. **Estudo — dormir/acordar e ociosidade ≥120 s — teste manual nos 3 SOs
    (macOS, Windows e Linux)** (Duet 19/12; não automatizar): com o
    cronômetro de estudo rodando, suspenda a máquina e acorde — esperado
    `meta.lifecycle.kind='suspend'` com `frozen:true` ao dormir, `resume`/
    `frozen:false` e contagem retomada ao acordar; deixe mouse/teclado parados
    >120 s — o batimento de 15 s deve marcar `visible:false` e não somar
    segundos; minimizada/suspenso/encerrando não emite nem grava. No Linux
    Wayland sem XWayland depende do D-Bus de sessão (Mutter/ScreenSaver) e sem
    systemd-logind não há evento de suspensão (mesma via do Electron).
    Evidências de código/testes em `../tauri/RESULTADO-ESTUDO-SONO-OCIOSO.md`;
    o item segue `[~]`/sem `[x]` novo até esta prova.

23. **Barra de título com o Mac em modo escuro** (Duet 19/12; não mudar a
    aparência do Mac em teste automático): em Ajustes → Aparência, escolha
    Escuro com o app aberto — esperado a faixa do título virar escura na hora
    (45,45,45, como na 1.5.3), com título e botões legíveis, sem mudar o tema
    de dentro do app; volte para Claro e a faixa fica branca, com a linha fina
    embaixo. O modo claro já foi conferido por captura (`23bf5a19`).

24. **Configurações — regime clássico da barra de rolagem (macOS) — passo
    final do Lucas** (Onda 0; item L1167): com mouse conectado ou em
    Ajustes → Aparência → “Mostrar barras de rolagem: Sempre” (regime
    clássico, barra fixa 11 px na fiel × 13 px no porte, compensada pelo
    shim; reverter a preferência ao fim), abra
    Configurações nas seções que rolam (Aparência e Pastas) nos dois temas
    (claro/escuro), janela no tamanho de prova (1191×763 ou equivalente) e
    compare com a 1.5.3 lado a lado; esperado: sem deslocamento >1 px nos
    controles ancorados à direita entre fiel e porte, inclusive com
    viewport ±1 px (a compensação condicional
    `ajustarLarguraCorpoConfig`/`shim-boot.mjs:2468` usa o respiro medido;
    ver `PARIDADE.md:1181-1214` e `../tauri/RESULTADO-CONFIG-SCROLL-DX.md`).
    Registrar foto/medida e devolver a preferência; sem essa prova o item
    L1167 segue `[~]`.

25. **OpenCode — chave real no cofre (Keychain) pela UI — passo final do
    Lucas** (Onda 0; item L1167; decisão do Duet 21/12 09:21, item 8):
    com o app instalado e, quando possível, base/perfil isolado
    (`SUMMA_NATIVO_CASCA_DIR` próprio; o serviço do cofre deriva da pasta),
    abra Configurações → “Pastas e programas” → “Modelos gratuitos
    (OpenCode Zen)”, cole uma chave de teste válida e descartável (nunca a
    principal; **nunca** em CI/automação) e clique em “Testar e guardar”
    (Salvar). Esperado: status “A chave foi guardada…”, campo somente
    leitura com a máscara genérica `••••` (o status não lê a chave; já é
    `••••` imediatamente após salvar) e “Testar”/“Remover” visíveis;
    feche e reabra o app **com o mesmo `SUMMA_NATIVO_CASCA_DIR`** (no
    perfil padrão vale o item do perfil padrão), volte ao bloco e confira o
    campo salvo/somente leitura com `••••` — persistiu no Keychain. Ao
    final, clique em “Remover”, confirme e confira o campo vazio com
    “Testar e guardar” de volta (chave de teste apagada; limpe também a
    área de transferência). Não usar `auth.json`, `opencode.db`, “Usar a
    chave do OpenCode deste computador” nem dados reais.
    **Automação (DeepSeek):** fica na Opção D (teste DOM/FFI com `invoke`
    fake); as Opções A/B/C (script novo, costura Rust no teste do HTTPS
    real, chave real em CI) foram descartadas pelo Duet. Sem essa prova o
    item L1167 segue `[~]`.

26. **Caderno — enviar uma página ao tutor pela UI (D22) — passo final do
    Lucas** (Onda 0; item L1020; decisão do Duet 21/12 11:15, item 4):
    com o app instalado, perfil/base isolado quando possível
    (`SUMMA_NATIVO_CASCA_DIR` próprio), o tutor ligado em um modelo que
    aceite imagens (um grátis serve; **sem exigir chave do cofre**) e o
    Ambitus (`/Applications/Ambitus.app`) aberto e ligado à Summa, abra
    nele um `.xopp` sintético de 2 páginas com uma anotação visível —
    dados sintéticos, nunca dados reais ou pessoais — e use o gesto de
    enviar a página ao tutor (botão de enviar página do Ambitus); o
    cartão do caderno (“pág. N”) aparece na bandeja do tutor. **Feche e
    reabra o app** com o mesmo perfil (o cartão volta do `pending` e o
    envio relê a página pelo `readNotebookPage`, como no estado
    reaberto), escreva uma pergunta curta e envie ao tutor uma vez com o
    cartão. Esperado: a imagem da página aparece na mensagem enviada,
    sem imagem quebrada nem toast de erro; se o modelo tiver visão, a
    resposta menciona o conteúdo sintético. Registro: foto da mensagem
    com a imagem visível; se o app for aberto pelo terminal com
    `SUMMA_NATIVO_DEBUG=1`, o `desk.log` do perfil registra
    `SUMMA_CASCA REAL desk.readNotebookPage` com o caminho do `.xopp` e
    `p.N` — é a prova direta do gesto de UI que o par visual não
    exercitou. Se a página não render ou o envio falhar, registre foto e
    o item L1020 volta a critério do Duet.

27. **Chat lateral em outra janela:** abra o chat lateral, solte-o pelo
    menu `···` e mande uma pergunta. Clique em "Mandar ao tutor" numa
    resposta: ela cai como citação no campo da janela principal. Troque
    de matéria na principal: a janela solta acompanha. Feche o app com
    ela solta e reabra: ela volta solta. Traga-a de volta: a conversa
    continua inteira.

## 9. Restrições (valem para qualquer agente/máquina)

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

## 10. Mapa rápido do repo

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
