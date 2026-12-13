# RESULTADO B.11 — Editor P1 recheck R2 (achados 2–6)

Data: 2026-12-12. Subagente Ember 1.1 max do orquestrador da fase 1.
Branch: `t3/b11-editor-p1-recheck-r2`, criada do tip da P1
(`4798920`); a branch original da P1 e a P2 (`e5f1fae`) não foram
tocadas. Base fiel: `/tmp/summa-nativo-ref` (1.5.3), só leitura.
Método: leitura direta dos dois lados por achado (a reprovação da
R2 foi no HEAD sem a P1; aqui cada item foi reconferido contra o
código da branch P1), sondas com boot/fábrica reais antes de
corrigir, e correção só onde a sonda provou divergência fora do
dono de outra fatia.

Commits locais (sem push): correção `96b0b1f` (código, testes e
`casca.html` regenerado pela união de módulos); este resultado e a
nota datada no `fase-1/PARIDADE.md` no commit seguinte, sobre ele.

**Repreparo 2 (2026-12-12, sobre `d6a2642`):** este recheck nasceu na
prep `t3/b11-editor-rebase-prep` sobre `caa6f4f` (correção `5671ef5`,
resultado `c39feea`) e foi transplantado sem mudança de
comportamento para a base nova; mapa antigo→novo, conflito da tinta
(achado 7 tratado no P1, fora do escopo 2–6 daqui) e números
revalidados estão em `RESULTADO-B11-EDITOR-P1-REPREP2.md`. Linhas
citadas abaixo são as da prep/branch P1; os números de npm/cargo
citados neste documento são os daquela passada.

## Veredito por achado

| Achado | Veredito | Prova curta |
|---|---|---|
| 2 — `readPDF` sem portão | CONFORME (residuais D1–D3) | Fiel `boot-host.mts:247` + `pdf-host.cjs:81`; porte `shim-boot.mjs:2567`; testes `P1-1`, `P1-2` |
| 3 — Sementes sintéticas | CONFORME sob costura (D4) + quarentena da semente corrigida | Fiel `annotations.cjs:211` (nunca semeia); porte `estudo-shim.mjs:355-356,1746`; teste recheck-6 |
| 4 — Salvar injeta ref | CONFORME (D5) | Fiel `annotations.cjs:241`; porte `estudo-shim.mjs:263,391` |
| 5 — `courseLibrary` só configurado | CORRIGIDO neste recheck (D6–D8) | Fiel `pdf-host.cjs:36`, `courses.cjs:122`; porte `shim-boot.mjs:2601-2613`; testes recheck-5 |
| 6 — Loja corrompida sem cópia | CORRIGIDO nos dois buracos (D9) | Fiel `annotations.cjs:183,258`; porte `estudo-shim.mjs:300,305`, `estudo.rs:143`; testes recheck-6 + Rust |

## Achado 2 — o portão do `readPDF`

Fiel: `validPdf` exige pertinência exata ao conjunto `allowed`
(`allowed.has(p)`, `boot-host.mts:247`), alimentado pela biblioteca
e pelos caminhos dos painéis (`pdf-grants.cjs:62,79`); o handler
`read-pdf` recusa fora dele (`pdf-host.cjs:81`), e o texto é
`err.pdf.pick` localizado (`locales/en.json:955`,
`locales/pt-BR.json:955`). O tutor lê por resolvedor próprio com o
mesmo conjunto.

Porte (branch P1): o `readPDF` do renderer confere, antes do
`ler_pdf`, o conjunto união dos painéis abertos, dos caminhos
autorizados B7 e das concessões do leitor (biblioteca varrida,
painéis restaurados, abertos por diálogo/soltos) e recusa fora dele
com o mesmo texto por idioma (`shim-boot.mjs:2552-2573`, conferência
em `:2567`). O `ler_pdf` Rust segue cru de propósito
(`lib.rs:449`): é o comando interno do resolvedor do tutor
(`casca_pdf_resolver`), do import da Livre sobre arquivo escolhido
no diálogo e do `readPDF` já portado — a forma sugerida na revisão
da área. Testes da P1 mantidos: `P1-1` (nunca aberto recusa
`err.pdf.pick` nos dois idiomas sem chamar `ler_pdf`), `P1-2`
(soltos concedidos leem; o tutor resolve só o concedido).

Sonda deste recheck (boot real, fakes nomeados): `/tmp/prova.pdf`,
`/private/tmp/prova.pdf` (canônico), `/tmp/./prova.pdf`,
`//tmp/prova.pdf` e `/tmp/x/../prova.pdf` LERAM;
`/tmp/NuncaAberto.pdf` RECUSOU `Choose a PDF from the library or
the file picker.` — o portão fecha o caso do achado; a aceitação
de variantes léxicas é o residual D1.

## Achado 3 — sementes sintéticas

Fiel: `readNotes` só lê e filtra (`annotations.cjs:211`);
`listCourseNotes` devolve `[]` sem pasta (`course-notes.cjs:98`).
Nada nasce no boot comum.

Porte: a semente de anotação (`nota-semeada-b7`) e as notas de
curso (`Notas/Aula 1.md`, `Aula 2.md`) só nascem com a costura de
prova ligada (`sementeDeProva` em `shim-boot.mjs:1356`, consumida
em `estudo-shim.mjs:353-356` e `:1740-1746`); as variáveis só
nascem de ambiente de prova (`tutor.rs:28`,
`SUMMA_NATIVO_TUTOR_FAKE`; `medir` idem no Rust), e sem a factory
a costura é falsa por padrão. Runtime virgem sem costura nasce sem
material — sonda da P1 refeita nos testes `P1-3` (fábrica) e
recheck-6 novo (sem costura a leitura corrompida nem escreve).
A permanência da semente sob a costura é o residual D4.

## Achado 4 — salvar sem painel

Fiel: anotação sem `ref.path` é válida e salva como veio
(`annotations.cjs:241-246`, retorno `true` para alvo vazio);
a edição que troca o material exige autorização, a que só troca o
texto não (`saveNote`).

Porte: a injeção foi removida na P1 — salvar sem painel grava a
ref vazia, sem inventar material (`estudo-shim.mjs:391-405`), com
o portão intacto para material novo ou trocado
(`assertAutorizado`, `estudo-shim.mjs:263`) e dispensado na edição
de mesmo material. Testes `P1-4` (ref vazia salva; material
não autorizado recusa nomeando o esperado, sem gravar) e as
regressões renomadas de `casca-estudo`/`casca-selecao-tinta`
seguem verdes na suíte. A comparação de caminhos sem `cwd` é o
residual D5.

## Achado 5 — `courseLibrary`

Fiel: o host varre as raízes da matéria (`Sources/`, raízes do
`_state.md` ou a própria pasta, mais `Materiais da Mesa`) via
`scanFiles` (`courses.cjs:59,122`; `file-scan.cjs:40`), dedupa por
canônico com a primeira ocorrência vencendo, ordena por nome
(`localeCompare` no host) e escolhe o `preferred` por painel com
`pickPdfs` (`config.cjs:351`). Na Livre ou sem curso devolve
biblioteca vazia e nada concede (`pdf-host.cjs:36`).

Porte: a P1 varre a pasta do curso no Rust (`estudo.rs:195`,
`listar_pdfs_curso`, com dedupe por canônico, profundidade 6 e
teto), concede a lista inteira no boot e no `courseLibrary`
(`shim-boot.mjs:2509-2513,2601-2613`) e o `initialData` entrega a
mesma varredura. O cotejo deste recheck achou três divergências
novas, todas corrigidas em `96b0b1f`:

1. **Duplicata por alias** (sonda: configurado `/tmp/prova.pdf` com
   a varredura devolvendo `/private/tmp/prova.pdf` entrava duas
   vezes na biblioteca, porque a dedupe comparava a string crua).
   Agora a dedupe resolve o canônico do configurado
   (`casca_caminho_real`) e o `preferred` é a entrada da lista,
   como no `pickPdfs` fiel (`shim-boot.mjs:634,668-677`). Teste
   `P1-recheck-5` (boot): biblioteca `[outra, prova]` canônicas,
   `preferred` canônico, e o irmão lê pelo portão.
2. **`courseLibrary` na Livre** varria e concedia a matéria
   sintética (sonda: estado `mesa-free` devolvia a biblioteca da
   matéria). O renderer byte-fiel não chama na Livre
   (`pdf.mjs:82` guarda por `hasCourseSheet`), mas o contrato do
   host fiel é vazio sem conceder: guarda nova no topo do método
   (`shim-boot.mjs:2604-2608`). Teste `P1-recheck-5` (Livre,
   último do arquivo): devolve `{library: [], preferred: []}` sem
   nova varredura. O `init`/`initialData` da Livre já eram vazios
   de matéria desde a fatia 19.
3. **Arquivo chamado só `.pdf`**: o `isMatch` fiel é regex no nome
   (`courses.cjs:128`), mas o porte checava `extension()`, que
   para `.pdf` é `None` no Rust. A checagem passou a nome
   terminado em `.pdf` sem caso (`estudo.rs:227-231`), com o
   arquivo no teste Rust `biblioteca_varre_pdfs_com_folder_e_recusas`.

Raiz varrida, `preferred` sem `prefer`, forma canônica/ordem/teto
seguem como DECISÃOs D6–D8.

## Achado 6 — loja corrompida

Fiel: `readStore` marca `corrupt` em JSON ilegível, link, não
arquivo ou >4 MiB (`annotations.cjs:42,165`); no persistir, o
`backupCorrupt` renomeia para `pdf-notes.corrupt-<carimbo>.json`
antes de regravar (`annotations.cjs:183,258-260`); a leitura,
sozinha, nunca escreve.

Porte: a leitura marca `corrupt` sem lançar e sem escrever
(`estudo-shim.mjs:280`), e o persistir quarentena antes de gravar
(`estudo-shim.mjs:300-305`, comando Rust em `estudo.rs:143`) —
conforme desde a P1 (testes `P1-6`/`P1-6b`). O recheck achou dois
buracos que a P1 não via, corrigidos em `96b0b1f`:

1. **A semente sob a costura sobrescrevia o corrompido sem
   quarentena** (sonda de fábrica: loja `{isso não é json`,
   costura ligada → semente gravada, `quarentenaCalls=0`, backup
   AUSENTE). `studyNotesRead` agora repassa `corrupt` à semente,
   que quarentena antes de gravar (`estudo-shim.mjs:300,365-377`),
   com o carimbo extraído para uso comum com o persistir. Teste
   `P1-recheck-6`: backup único com o conteúdo intacto e loja nova
   válida; e, sem costura, leitura corrompida não escreve nem
   quarentena (o arquivo fica para o persistir, como na fiel).
2. **O quarentenar Rust só renomeava arquivo regular**
   (`is_file()` segue link e recusa pasta): uma pasta no lugar da
   loja bloquearia a gravação seguinte, onde a fiel renomeia o que
   houver no caminho. Passou a renomear qualquer item existente
   (`symlink_metadata`, `estudo.rs:143-150`). Teste Rust novo
   `quarentena_renomeia_diretorio_no_lugar_da_loja`: pasta com
   conteúdo sai inteira para o nome quarentenado.

Teto 4 MiB, recusa de link e modo `0600` são o residual D9.

## DECISÃOs deste recheck

Formato: fiel 1.5.3 × porte P1 (+recheck) × recomendação × visível.

**D1 — Exatidão do portão do `readPDF` (achado 2).** Fiel:
pertinência exata ao conjunto (`boot-host.mts:247`). Porte:
igualdade após normalização léxica de segmentos
(`shim-boot.mjs:2567` e `caminhoLeitorNormalizado:103`), que
aceita `/./`, `//` e `x/../` do arquivo autorizado (sonda acima).
Recomendação: convergir na canonização da fatia do achado 15 —
dono P2, cujo tip `e5f1fae` já troca para exato-após-NFC; não
duplicar aqui. Visível: **não** (o renderer passa caminhos da
lista e dos painéis; a variante só alcança o mesmo arquivo).

**D2 — Rótulos de página sem portão (achado 2, vizinho).** Fiel:
`pdf-page-labels-get/save` com `validPdf` (`pdf-host.cjs:64,68`).
Porte: `pdfPageLabelsGet/Save` diretos ao Rust
(`shim-boot.mjs:2593-2600`). Recomendação: dono P2 achado 9 (o tip
`e5f1fae` já fecha portão+teto+quarentena dos rótulos).
Visível: **não** no fluxo normal; sim só para chamador direto do
shim, fora do modelo do renderer byte-fiel.

**D3 — `ler_pdf` Rust cru (achado 2).** Fiel: a única leitura IPC
é o `read-pdf` portado. Porte: `ler_pdf` aceita qualquer `.pdf`
existente (`lib.rs:449`); o portão mora no `readPDF` do shim, no
resolvedor Rust do tutor e no diálogo da Livre. Recomendação:
manter (é a forma sugerida na revisão da área); mover ao Rust só
se o renderer ganhar `invoke` direto. Visível: **não**.

**D4 — Semente só sob costura (achado 3).** Fiel: nunca semeia.
Porte: semeia anotação e `Notas/` apenas com
`SUMMA_NATIVO_TUTOR_FAKE`/`medir` (`shim-boot.mjs:1356`;
`estudo-shim.mjs:355,1746`). Recomendação: manter cerceada para as
capturas; nunca promover ao boot comum. Visível: **não** no boot
comum; sim sob as variáveis (é o material das capturas).

**D5 — Comparação de caminhos sem `cwd` (achado 4).** Fiel:
`path.resolve` dos dois lados (`annotations.cjs:241-246`).
Porte: normalização léxica sem resolver relativo contra o
processo (`estudo-shim.mjs:60-68,263`). Recomendação: convergência
do achado 15 (P2). Visível: **não** (o renderer grava ref com path
absoluto da biblioteca/painel).

**D6 — Raiz da varredura (achado 5).** Fiel: `Sources/`, raízes do
`_state.md` ou a pasta, mais `Materiais da Mesa`
(`courses.cjs:59,122`). Porte: pai do PDF configurado, pois a
matéria sintética única não tem `pastaCurso`
(`shim-boot.mjs:636,1271`). Recomendação: portar `sourceRoots`
quando o porte ganhar matéria real multipasta. Visível: **sim**
para curso real com `Sources/`; nulo na matéria sintética única.

**D7 — `preferred` sem `prefer` dos painéis (achado 5).** Fiel:
`pickPdfs` respeita `panel.prefer` por nome (`config.cjs:351`;
padrão Enunciado/`Limites`, `core/config.bend:211`). Porte:
`[configurado-ou-primeiro, null]` (`shim-boot.mjs:675-677`) e
painéis sem campo `prefer` (`shim-boot.mjs:396-398`).
Recomendação: espelhar o `pickPdfs` quando os painéis ganharem
`prefer` (fatia de painéis do leitor). Visível: **sim** quando há
PDF homônimo ao `prefer` e o configurado é outro; hoje os painéis
salvos do porte não carregam `prefer`.

**D8 — Forma canônica, ordem e teto da biblioteca (achado 5).**
Fiel: path não-canônico da varredura, folder léxico, desempate
pela ordem de varredura, sem teto (`file-scan.cjs:40`;
`courses.cjs:90,117`). Porte: path e folder canônicos, desempate
por path (`shim-boot.mjs:676`), teto de 2000 (`estudo.rs:188`).
Recomendação: aceitar (o canônico é o que a dedupe consome; o teto
protege a pasta-pai ampla do porte). Visível: **sim** na ordem de
homônimos e acima de 2000 PDFs; não no conteúdo.

**D9 — Teto, link e modo da loja (achado 6).** Fiel: >4 MiB ou
link vira `corrupt` (`annotations.cjs:42,165-181`), escrita com
modo `0600` (`annotations.cjs:205`). Porte: teto 8 MiB
(`estudo.rs:50`), link seguido na leitura, `gravar_atomico` com
modo padrão (`config.rs:23`). Recomendação: teto/link
são do achado 16 (tip `e5f1fae` já fecha); modo `0600` na fatia de
I/O da casca. Visível: **não**, exceto loja >4 MiB e <8 MiB ou
linkada, que a fiel quarentena e o porte lê até o merge da P2.

## Verificações executadas (números reais dos logs)

Saídas integrais em arquivo, totais por contagem; nada via `tail`.
Antes do cargo: disco com 29.027.740 KiB livres (piso 26.214.400),
carga de 1 min 2,01.

- `npm test` (tauri): **421 testes, 421 pass, 0 fail** — inclui os
  9 da P1 e os 4 novos `P1-recheck-5/6` de
  `tests/casca-b11-editor-p1-recheck.test.mjs` (+4 sobre a base
  417). `npm run check`: sintaxe ok em 201 arquivos.
  `npm run verify:fidelidade`: 673 arquivos conferem com
  `desk/src` v1.5.3 — `casca-real/src/` byte-fiel intocado; o
  `casca.html` foi regenerado por `scripts/gerar-shim-casca.mjs`
  (CSP rotacionada, união de módulos preservada).
- `cargo test` via `comum/pesado.sh`, target compartilhado:
  **120 passed, 0 failed, 1 ignored** (121 na lib), com
  `quarentena_renomeia_diretorio_no_lugar_da_loja` e
  `biblioteca_varre_pdfs_com_folder_e_recusas` verdes.
- Sondas pré-correção (boot/fábrica reais com fakes nomeados,
  fora da árvore): duplicata `/private/tmp/prova.pdf` +
  `/tmp/prova.pdf` na biblioteca; `courseLibrary` na Livre com a
  biblioteca da matéria; semente sobre loja corrompida com
  `quarentenaCalls=0` e backup ausente. Pós-correção, as mesmas
  sondas mostram biblioteca sem duplicata, quarentena única com
  backup íntegro e recusa do nunca aberto.

## Limites honestos

- Nenhuma captura GUI nem lançamento de app nesta fatia: a prova
  é boot real do shim com fakes nomeados + testes Rust. O par
  visual abrir→anotar nos dois temas segue pendente com o dono
  registrado na nota P1 (fatia de capturas/sonda GUI da B.11) —
  não reaberto aqui.
- O alias `/tmp`→`/private/tmp` foi provado com fake nomeado do
  `casca_caminho_real` espelhando o `canonicalize` Rust; a
  varredura canônica em si é coberta pelo teste Rust em diretório
  temporário real. Nenhum dado real foi tocado: nenhum lançamento
  de app, HOME/vault reais intactos, fakes só em memória.
- A guarda da Livre foi provada salvando estado `mesa-free` no
  boot de matéria, não pela troca de sessão Livre inteira na GUI.
- Itens com dono P2 (D1, D2, D9 e o `n-<uuid>` do achado 17, fora
  do escopo 2–6) foram lidos por diff no tip `e5f1fae`, não
  executados nesta branch.

## Conflitos previsíveis com a branch P2 (`e5f1fae`)

Lidos por `git diff 4798920..e5f1fae`, sem tocar a branch:

- **`casca.html`**: as duas branches regeneram — conflito certo.
  Resolução: mesclar os shims e regenerar pelo script, nunca
  mesclar o HTML à mão.
- **`shim-boot.mjs`, portão do leitor**: a P2 troca a comparação
  léxica por exato-após-NFC (D1). Este recheck não tocou o portão;
  manter a versão da P2 no merge.
- **`shim-boot.mjs`, `courseLibrary`**: a guarda da Livre deste
  recheck (`:2604-2608`) fica vizinha do hunk da P2 em
  `revealCourseFolder` — conflito textual pequeno provável;
  resolução: manter as duas (guarda + pasta real).
- **`estudo-shim.mjs`, `studyNotesRead`**: a P2 insere a captura
  de escopo na mesma função que este recheck altera para repassar
  `corrupt` (`:374-377`) — conflito pequeno provável; resolução:
  manter escopo capturado e `corrupt` para a semente.
- **`estudo.rs`**: a P2 recusa link na leitura (`@@ -87`) e
  acrescenta teste no módulo (`@@ -1428`); este recheck mexe em
  `quarentenar_corrompido` (`:143`), na checagem de nome da
  varredura (`:227`) e em testes após o da quarentena — costura
  provável no módulo de testes; resolução: manter os dois lados
  (recusa de link na leitura convive com o rename de qualquer item
  na quarentena, como na fiel).
- **`fase-1/PARIDADE.md`**: a P2 insere a nota dela logo após a
  nota P1, mesma âncora desta nota de recheck — conflito trivial;
  manter as três notas.
- Testes: arquivos disjuntos (`casca-b11-editor-p1-recheck` aqui,
  `casca-b11-editor-p2` lá), sem conflito.

## Estado final

Árvore limpa após este commit; `node_modules` local removido ao
fim (regenerável com `npm install`); nenhum processo desta fatia
vivo; a trava `pesado.sh` foi liberada ao fim do `cargo test`
(ocupada depois por build de outra thread, alheia a esta fatia).
Sem push, sem tag.


