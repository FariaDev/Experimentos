> **Nota de repreparo 2 (2026-12-12):** documento transplantado da prep
> `t3/b11-docs-rebase-prep` (`3d7b5dd` → `939a84c`) sobre a base nova
> `d6a2642`, com o corpo intacto. O parecer abaixo descreve a mainline
> `caa6f4f` — base antiga, não revalidada contra a árvore nova.
> Ver `RESULTADO-B11-DOCS-REPREP2.md`.

# Revisão somente-leitura — mainline `caa6f4f` (R2-P2 + R3-fixes + spot-check)

Revisor somente-leitura da fatia B.11. Alvo: tip `caa6f4f` de
`summa-nativo/fase-1` (merges R2-P2 `619ec75`/`f8a23ac` e R3-fixes
`4f45461` + `0eb4f36` + `caa6f4f`, com o parecer anterior
`2cfcdfe`/`REVISAO-B11-R3FIXES-4F45461.md` relido). Esta worktree parte
de `700e56b` (divergente do tip): todo o código do porte foi lido do tip
via `git show refs/heads/summa-nativo/fase-1:<caminho>`, e a Summa fiel
1.5.3 foi lida em `/tmp/summa-nativo-ref` (somente leitura). Sem build,
sem `npm ci`, sem lançar app — nenhum comportamento foi executado.

## Veredito

**Apto com ressalvas P2. Nenhum P0, nenhum P1 novo.** As três correções
R2-P2 e o núcleo da guarda R3 conferem com o oráculo fiel arquivo:linha
dos dois lados; o P2 residual do parecer anterior (remapeio externo só
de grupos decididos) foi corrigido em `0eb4f36` e as fixtures stale
em `caa6f4f` estão coerentes com a decisão fiel. Restam divergências
P2 de borda (contagem UTF-16 do teto de caracteres, whitespace-only,
retry de rename no Windows, corrida relê-e-mescla do `estado.json`,
fase 2 do restoreConfig pulada quando a fase 1 falha, diálogo de
promoção sem criar-pasta) — todas de baixo impacto e acessibilidade
estreita, duas já declaradas nos RESULTADOs das fatias.

| Alvo | Resultado |
|---|---|
| R2-14 promoção 500 (`f423668`) | Conforme |
| R2-15 `estado.json` atômico (`bacd177`) | Conforme, com 2 ressalvas P2 (retry Windows; corrida relê-e-mescla) |
| R2-16 tetos do PDF (`9d6f220`) | Núcleo conforme; P2 astral UTF-16 (divulgado) e whitespace-only |
| R3 guarda `restoreConfig` (`4f45461`) | Núcleo conforme; P2 fase 2 pulada na falha da fase 1 + `normalize` omitido (declarado) |
| R3 remapeadas (`0eb4f36`) + fixtures (`caa6f4f`) | Conforme |
| R3 textos fiéis (`4f45461`) | Conforme no catálogo; P2 chaves `err.pkg.local*` sem emissor |
| R3 diálogo criar-pasta (`4f45461`) | Conforme no backup; P2 promoção não ligada |
| Spot-check ~15 commits | Sem achado novo além dos P2 acima; pin GeoGebra 938.0 é decisão B.4 documentada |

## R2-P2 (`f423668`, `bacd177`, `9d6f220`, merge `619ec75`)

### R2-14 — promoção tenta 500 (`promocao.rs`)

- Fiel: `MAX_ATTEMPTS = 500` em `desk/free-workspace-record.cjs:26`,
  usado nos dois laços — pasta da promoção
  (`desk/free-workspace-promotion.cjs:66`) e cópia do material
  (`desk/free-workspace-materials.cjs:108`) — com a sequência do núcleo
  `candidateName`/`candidateFolder` (`core/freeworkspaces.bend:105-114`:
  `stem+ext`, `stem-2+ext`, …; leis em `core/laws/freeworkspaces.bend:88-91`).
- Porte no tip: `MAX_TENTATIVAS = 500` (`promocao.rs:24`); laço de
  pastas em `promocao.rs:322` e laço de cópia em `promocao.rs:460`, os
  dois sobre a constante; sequência `base`, `base-2`, … em
  `promocao.rs:97-101` e `promocao.rs:461-464` — idêntica à fiel.
  Publicação exclusiva com `create_new` em
  `livre.rs:208` (`publicar_pdf`), equivalente ao `linkSync`/`COPYFILE_EXCL`
  fiel (`free-workspace-materials.cjs:108-125`): nunca sobrescreve.
  Regressão nomeada cobre 250 ocupados (publica no 251º) e o teto de
  500 (`promocao.rs:638-668`). **Conforme.** A mensagem de teto
  (`promocao.rs:489`) é pt-BR próprio do porte, não o
  `err.pdf.noFreeName`/`err.freews.noFreeFolderName` do catálogo fiel —
  ver P2 sistêmico de textos Rust abaixo.

### R2-15 — `estado.json` por escrita atômica (`config.rs`)

- Fiel: `atomicWrite` (`desk/json-file.cjs:38`): temporário vizinho
  `${file}.tmp-${pid}-${random}` (`:42`), `mkdirSync` do pai, escrita +
  `fsync` (`:49`), `renameWithWindowsRetry` e `fsyncDirBestEffort`
  (`:64`, definição `:69`); temporário removido na falha, destino
  intacto. Uso no estado em `desk/course-state-host.cjs:108`.
- Porte no tip: `gravar_atomico` (`config.rs:34`) com temporário único
  pid+relógio+contador (`config.rs:26,46`), `create_new`, escrita +
  `sync_all` (`config.rs:87`), `rename` (`config.rs:95`), `sync_all`
  da pasta em best-effort (`config.rs:104`) e limpeza do temporário em
  qualquer erro. Os dois escritores do `estado.json` passam por ele:
  `lib.rs:483` (`casca_gravar_estado`) e `janela.rs:417`
  (`gravar_mini`). O temporário de nome fixo `tmp-b6` sumiu. Regressões
  nomeadas de concorrência e de rename falho em `config.rs:509+`.
  **Conforme no essencial**, com duas ressalvas:
  - P2: sem o retry de rename do Windows. A fiel repete o rename até
    8× em `EPERM`/`EACCES`/`EBUSY` (`renameWithWindowsRetry`,
    `desk/json-file.cjs:96-110`); o porte faz um único `rename`
    (`config.rs:95`). Sob antivírus/indexador segurando o arquivo, o
    porte falha onde a fiel vence — falha segura (destino preservado,
    temporário limpo), mas é comportamento a menos no Windows. O
    padrão fiel aceita `rename`/`wait` injetáveis (`deps`), o que
    permitiria teste do retry; o porte não tem essa costura.
  - P2: a corrida relê-e-mescla permanece. `gravar_mini`
    (`janela.rs:409-417`) lê o `estado.json`, funde o patch e grava;
    `casca_gravar_estado` (`lib.rs:459-483`) grava o estado inteiro do
    renderer pelo mesmo caminho atômico. Duas threads Rust cruzadas
    perdem a atualização de uma (a fiel é JS single-thread:
    `atomicWrite` síncrono em `course-state-host.cjs:108` não
    intercala). O teste de concorrência cobre só o `gravar_atomico`
    puro, não o relê-e-mescla. Declarado como limite honesto em
    `RESULTADO-B11-R2P2.md` ("corrida relê-e-mescla restante").

### R2-16 — tetos do PDF do material (`material_pdf.rs`)

- Fiel: `MAX_MARKDOWN_CHARS = core.maxDraftChars()` = 262144
  (`desk/material-pdf.cjs:64`; `core/freeworkspaces.bend:35`) e
  `MAX_MARKDOWN_BYTES = 4×` (`material-pdf.cjs:65`); recusas em
  `material-pdf.cjs:193` (caracteres) e `:194-195` (bytes), cada uma
  com recebido e teto na mensagem (`err.pdf.tooBig`,
  `desk/src/locales/pt-BR.json:968`).
- Porte no tip: constantes em `material_pdf.rs:17,20`; contagem em
  caracteres (`chars().count()`, `material_pdf.rs:89`) e em bytes
  (`markdown.len()`, `material_pdf.rs:95`), cada recusa com o seu
  número e o seu teto (`material_pdf.rs:92-98`). O defeito anterior
  (bytes medidos contra o teto de caracteres, recusando acentuado
  legítimo) está corrigido e coberto por
  `validar_pedido_conta_caracteres_e_bytes_no_multibyte_como_o_fiel`
  (`material_pdf.rs:1265`). **Núcleo conforme**, com duas bordas P2:
  - P2 (divulgada): a fiel conta `markdown.length` (unidades UTF-16,
    `material-pdf.cjs:193`); o porte conta escalares Unicode. Para
    texto astral (emoji etc.) o porte aceita o que a fiel recusa pelo
    teto de caracteres — ex.: 262144 emojis passam nos dois tetos do
    porte (262144 escalares, 1048576 bytes exatos) e a fiel recusa
    (524288 unidades UTF-16). A nuance está declarada em
    `RESULTADO-B11-R2P2.md` (limites honestos), mas o teste afirma
    "aceito, como na fiel" (`material_pdf.rs:1285`) — a asserção
    cristaliza o comportamento errado contra o oráculo. Correção
    curta: contar `encode_utf16().count()`.
  - P2: markdown só com espaços. A fiel recusa `markdown.trim() === ''`
    (`material-pdf.cjs:192`); o porte recusa só `is_empty()`
    (`material_pdf.rs:83`), sem teste de whitespace-only. Um pedido
    `"   \n"` passa pela validação do porte e geraria PDF em branco;
    na fiel é `BAD_PAYLOAD` ("conteúdo do PDF está vazio",
    `pt-BR.json:942`).

## R3-fixes (`4f45461`, `0eb4f36`, `caa6f4f`)

### Guarda do `restoreConfig` (`restauracao.rs`)

- Fiel: `desk/src/study-data/restore-config.cjs` — `keepSavedExecutables`
  (`:15-20`) sobre os campos de `desk/executable-host.cjs:9,13`
  (`claudePath`, `xournalPath`, `opencodePath`, mais o legado `piPath`),
  `stripExecutableLike` (`:25-28`), merge `{...raw, ...normalize(config)}`
  com `desk`/`courses` fundidos (`:67-69`), escrita `wx`+0600+rename
  (`:70-72`), rollback dos bytes/modo anteriores quando a fusão falha
  após o restauro (`:74-80`), avisos com os prefixos
  `Configurações pessoais preservadas:` (`:47`) e
  `Não foi possível atualizar as matérias nas configurações:` (`:80`).
- Porte no tip: `CAMPOS_EXECUTAVEL` e `preservar_executaveis_salvos`
  (`restauracao.rs:392,394`) com a mesma regra (salvo se string, senão
  `""`); fusão em `fundir_config_restaurada` (`restauracao.rs:411`) com
  remoção do `piPath` ao fim; escrita 0600 com `create_new`
  (`restauracao.rs:540`); recusa do alvo symlink antes da cópia e de
  novo na fusão, com os dois textos fiéis das fases certas
  (`restauracao.rs:633-638` × `err.backup.targetSymlink`,
  `pt-BR.json:702`; e o texto da fase 2 × `restore-config.cjs:63`);
  rollback dos bytes+modo na falha da fusão. Falha de config externa
  vira aviso em `restoreWarnings`, sem rollback total — conferido no
  teste JS `revisor P1-1` (`tests/casca-b11-r3-revisor-fixes.test.mjs:99`).
  **Núcleo de segurança conforme**: snapshot hostil não planta
  executável, `piPath` salvo também sai do disco, e o porte recusa o
  symlink antes de copiar (mais cedo que a fiel, que só o recusa na
  escrita da fusão em `:63` — porte mais estrito, sem regressão).
- P2 residual 1 (não declarado no RESULTADO): quando a fase 1 falha
  (staging ilegível, config atual ilegível, alvo symlink), a fiel ainda
  remapeia os grupos decididos na config atual e grava a fusão — a fase
  2 (`restore-config.cjs:49-60`) fica fora do `try` da fase 1. O porte
  concentra as duas fases em `restaurar_config_externa`
  (`restauracao.rs:589`): qualquer `Err` inicial volta como aviso e
  nenhuma remapeação externa acontece; os `path` das matérias na
  config externa seguem apontando para as pastas velhas (inexistentes)
  mesmo com as cópias restauradas no runtime. É o item (ii) do parecer
  anterior (`2cfcdfe`), que o `0eb4f36` não tratou (ele corrigiu a
  *largura* dos grupos, não a separação de fases). Sem teste para
  "fase 1 falha, fase 2 remapeia".
- P2 residual 2 (declarada): a fusão vai sem o `normalize` do núcleo
  (`restore-config.cjs:67`, `desk/config.cjs:192-213`): a fiel coage
  tipos (`stringFact`), normaliza `courses`/`hiddenCourses`/`desk`
  com defaults e descarta o que não é do esquema; o porte
  (`restauracao.rs:411`) funde os objetos crus. Em snapshot
  patológico (sem `desk`, `courses` não-lista, ids numéricos) o arquivo
  final diverge do que a fiel gravaria. Declarado em
  `RESULTADO-B11-R3-REVISOR-FIXES.md` (limites honestos: "sem o
  `normalize` do núcleo"); o caminho de leitura subsequente do porte
  não foi rastreado aqui, então o impacto prático fica como divergência
  de arquivo final.

### Remapeio só de grupos decididos (`0eb4f36`) e fixtures (`caa6f4f`)

- Fiel: a decisão entra em `materialsRemapped` quando
  `changed || decided`, com `decided = remapStrings && courseId && files > 0`
  e `remapStrings` = modo `remap` ou (≠`keep` e `stale`)
  (`desk/src/study-data/backup.cjs:240-267,303`); só essa lista remapeia
  a config externa (`restore-config.cjs:49`).
- Porte no tip: mesma fórmula em `restauracao.rs:1200`
  (`remapear_textos`), `:1267-1271` (`decidido`, `mudou || decidido`);
  a chamada da config externa passou de `&grupos` para `&remapeadas`
  (`restauracao.rs:1306`, correção de `0eb4f36`). O teste nomeado
  (`restauracao.rs:1678`) cobre decidido, não-decidido por `files=0` e
  não-stale em `auto`. O `caa6f4f` só ajusta fixtures `stale` dos
  testes do revisor anterior (origem inexistente ⇒ `stale=true`, como o
  plano fiel marca em `backup.cjs` prepare/`grupos_material` do porte)
  — diff só em `mod testes`, nenhum código de produto. **Conforme**;
  os dois itens (i) e (iii) do parecer anterior estão fechados (o
  item (ii), fase 2 na falha da fase 1, segue aberto como P2 acima).

### Textos fiéis (`backup-textos.mjs`)

- As 4 chaves novas conferem caractere a caractere nos dois locales:
  pt-BR `backup-textos.mjs:68-71` × `desk/src/locales/pt-BR.json:988-990,1000`;
  en `backup-textos.mjs:180-183` × `desk/src/locales/en.json:988-990,1000`;
  e `err.zip.inflate` en (`backup-textos.mjs:208`) ×
  `desk/src/locales/en.json:1118` ("corrupted zip (inflate of …)").
  **Conforme no catálogo.**
- P2 residual: nenhuma chave `err.pkg.local*`/`err.pkg.sessionOutside`
  tem emissor no Rust do porte (busca no tip: só catálogos e
  `casca.html` gerado). Na fiel quem emite é
  `desk/src/study-data/adopt-package.cjs:25-29,55` (leitura do store
  local: symlink recusado, ilegível recusado, não-objeto recusado;
  sessão fora de `conversations/` recusada) com rollback dos stores.
  No porte, a importação (`pacote.rs`) valida por caminhos próprios
  com textos próprios em pt-BR e não tem guarda equivalente de leitura
  de store local com esses textos — o comportamento (recusar ou
  transformar) não foi comparado condição a condição nesta fatia;
  o que se afirma aqui é só que as chaves entraram na tabela sem
  produtor, como o parecer anterior já registrara ("sem uso atual por
  essa tabela"). Lacuna de texto/comportamento da adoção, com dono
  natural na fatia de paridade do `pacote.rs`.

### Diálogo com criar-pasta (`4f45461`)

- Fiel: `backup-pick-folder` com `openDirectory`+`createDirectory` e
  título `backup.pickFolder` (`desk/study-backup-host.cjs:15`;
  `pt-BR.json:307`); filtro `.mesa-materia` com o rótulo
  `backup.fileFilter` (`pt-BR.json:218` = "Matéria da Summa", en =
  "Summa course").
- Porte no tip: o shim pede `tipo: 'pasta-criar'`
  (`shim-boot.mjs:3541`) e o filtro com rótulo do locale vigente
  (`shim-boot.mjs:3545`); `janela.rs:841-862` liga
  `set_can_create_directories(true)` só para `pasta-criar` e a costura
  aceita o tipo como pasta (`janela.rs:818`); rótulo com default pt-BR
  em `janela.rs:832`. Testes nos dois lados (`janela.rs:1364+`, teste
  JS `revisor P2-3` em `casca-b11-r3-revisor-fixes.test.mjs:143`).
  **Conforme para o diálogo de backup**, com duas ressalvas P2:
  - O diálogo da promoção (matéria nova a partir da Mesa livre) não
    foi ligado: `escolherPastaPromocao` pede `tipo: 'pasta'`
    (`shim-boot.mjs:1173-1174`), sem criar-pasta, e o título é pt-BR
    fixo ("Onde criar a nova matéria?"). A fiel usa
    `openDirectory`+`createDirectory` também ali
    (`desk/free-host.cjs:124`) com título do locale
    `free.dialog.pickCourseFolder` ("Escolha a pasta que vai receber a
    matéria", `pt-BR.json:1228`). A infraestrutura `pasta-criar`
    existe desde o `4f45461`; só falta ligá-la nesse chamador (e
    passar o título pelo locale).
  - O título do diálogo de backup perde as reticências do catálogo:
    porte "Escolher pasta"/"Choose folder" (`shim-boot.mjs:3541`) ×
    fiel "Escolher pasta…"/"Choose folder…" (`pt-BR.json:307` /
    `en.json:307`). Cosmético.

## Spot-check — últimos ~15 commits de `summa-nativo/tauri`

Lidos via `git show` no tip (diff completo em `7fbe3ff`, `cf39ba6`,
`36c39cf`; stats + hunks-chave nos merges; só stats nos commits de
captura):

- `7fbe3ff` (merge-fixes do R3: chave de fechamento em `janela.rs`,
  vírgula final no `generate_handler!` em `lib.rs`, pin de locale
  `pt-BR` no harness do teste JS antes do import). Trivial e correto;
  confirma que a união do merge `8d75360` não deixou duplicata de
  handler (conferido no tip: nenhum comando repetido no
  `generate_handler!`).
- `cf39ba6` (MID-02, retry da figura): `capturarComRetry` em
  `impressao-shim.mjs` espelha o `captureWithRetry` fiel
  (`desk/figure-preview.cjs`, 5 tentativas, pausas 100–400 ms, erro não
  transitório sai na hora) com tokens WKWebView somados e documentados
  no comentário do código. Conforme.
- `36c39cf` (GGB-04, `ggb_pack.rs`): pin diverge da fiel
  (`5.4.932.1`, `desk/geogebra-pack.cjs:23-29` × porte `5.4.938.0`,
  `ggb.rs:18,21`) — mas é a DECISÃO B.4 nº 1 documentada no próprio
  código (`ggb.rs:13-17`: a URL da 932.1 responde 404 hoje; o pin
  acompanha o upstream, mesma estrutura). Não é achado; registra-se a
  divergência intencional. O fluxo (download, tamanho+sha,
  extração em vizinha `.parte`, troca só após conferir a entrada)
  foi conferido no nível do commit; `ggb.rs`/`ggb_pack.rs` inteiros
  não foram relidos nesta fatia.
- Merges `8d75360` (R3) e `619ec75` (R2-P2) e `f43f4c7`/`d9b0c61`
  (GGB-04/05): sem duplicidade óbvia de handlers/comandos no tip;
  `casca.html` contém o `pasta-criar` gerado uma única vez (união do
  `shim-boot` refletida). A regeneração completa do `casca.html` não
  foi refeita (sem build, por instrução da fatia).
- Commits só de captura (`910b82f`, `3e6c7cf`, `0a650c5`, merges
  `a539d81`, `bbef6d6`, `49e2b70`): imagens não inspecionadas; nada de
  código além de scripts de sonda novos, não relidos em profundidade.
- `caa6f4f`: só testes + `ESTADO.md` (conferido por diff).

## Achados consolidados

### P0

Nenhum.

### P1

Nenhum novo. (O P1-1 da revisão dos merges R3+attach — `restoreConfig`
sem guarda — segue corrigido no tip, conforme a seção R3 acima.)

### P2

1. **Fase 2 do restoreConfig pulada na falha da fase 1.**
   `restauracao.rs:589` × `desk/src/study-data/restore-config.cjs:49-60`.
   Sem teste. (Não declarado no RESULTADO da fatia.)
2. **Fusão sem `normalize`.** `restauracao.rs:411` ×
   `restore-config.cjs:67` + `desk/config.cjs:192-213`. Declarado em
   `RESULTADO-B11-R3-REVISOR-FIXES.md` (limites honestos).
3. **Teto de caracteres em escalares, não UTF-16.**
   `material_pdf.rs:89,1285` × `desk/material-pdf.cjs:193`. Declarado
   em `RESULTADO-B11-R2P2.md`; a asserção do teste ("como na fiel")
   está incorreta contra o oráculo.
4. **Whitespace-only aceito.** `material_pdf.rs:83` ×
   `desk/material-pdf.cjs:192` (`trim() === ''`). Sem teste.
5. **Rename sem retry no Windows.** `config.rs:95` ×
   `desk/json-file.cjs:96-110` (`renameWithWindowsRetry`). Falha
   segura, mas falha onde a fiel vence.
6. **Corrida relê-e-mescla do `estado.json`.** `janela.rs:409-417` +
   `lib.rs:459-483` × `desk/course-state-host.cjs:108` (single-thread
   síncrono). Declarado em `RESULTADO-B11-R2P2.md`.
7. **Diálogo de promoção sem criar-pasta e com título pt-BR fixo.**
   `shim-boot.mjs:1173-1174` × `desk/free-host.cjs:124` +
   `free.dialog.pickCourseFolder` (`pt-BR.json:1228`). Inclui o
   cosmético das reticências em `shim-boot.mjs:3541` ×
   `backup.pickFolder` (`pt-BR.json:307`).
8. **Chaves `err.pkg.local*`/`sessionOutside` sem emissor.**
   `backup-textos.mjs:68-71,180-183` × emissores fiéis em
   `desk/src/study-data/adopt-package.cjs:25-29,55`; `pacote.rs` usa
   textos próprios.
9. **Textos de erro do Rust em pt-BR fixo (sistêmico, declarado).**
   Ex.: `promocao.rs:489`, `material_pdf.rs:92-98` × catálogo fiel
   (`err.pdf.noFreeName` `pt-BR.json:951`, `err.pdf.tooBig` `:968`).
   Em locale en o usuário vê pt-BR nos erros do host. Convenção já
   registrada em `RESULTADO-B11-R3-REVISOR-FIXES.md` (limites
   honestos); listada aqui porque o R2-P2 adicionou instâncias novas.
10. **Arquivos muito acima de 500 linhas.** No tip:
    `restauracao.rs` 1732 (cresceu ~669 linhas no `4f45461` sem
    fatiar), `pacote.rs` 1775, `janela.rs` 1390, `material_pdf.rs`
    1288, `promocao.rs` 671, `config.rs` 574 (este declarado no
    RESULTADO R2P2). Regra do projeto: arquivo abaixo de 500 linhas.
    Manutenibilidade/revisão — `restauracao.rs` é o caso novo desta
    rodada; os demais são pré-existentes.
11. **(Menor) `publicar_pdf` deixa arquivo parcial em falha de
    escrita.** `livre.rs:208` grava direto no nome candidato com
    `create_new`; erro no meio deixa um PDF truncado no destino
    (a próxima tentativa usa o nome seguinte). A fiel escreve
    temporário e publica por link (`free-workspace-materials.cjs:108-125`),
    sem resíduo. Sem teste de falha de escrita.

## O que foi lido

- Oráculo fiel: `free-workspace-record.cjs`, `free-workspace-promotion.cjs`,
  `free-workspace-materials.cjs`, `core/freeworkspaces.bend` (+ leis),
  `desk/json-file.cjs`, `desk/course-state-host.cjs`,
  `desk/material-pdf.cjs`, `desk/src/study-data/restore-config.cjs`,
  `desk/src/study-data/backup.cjs` (decisão), `desk/executable-host.cjs`,
  `desk/config.cjs` (`normalize`/`readConfig`),
  `desk/study-backup-host.cjs`, `desk/free-host.cjs`,
  `desk/src/study-data/adopt-package.cjs`, `desk/figure-preview.cjs`,
  `desk/geogebra-pack.cjs`, locales `pt-BR.json`/`en.json` (chaves
  citadas). Caminhos `desk/…` da cópia de consulta 1.5.3.
- Porte no tip `caa6f4f` (via `git show`): `promocao.rs`, `livre.rs`
  (`publicar_pdf`), `config.rs`, `material_pdf.rs` (`validar_pedido`),
  `janela.rs` (`gravar_mini`, `escolher_nativo`, costura), `lib.rs`
  (escritor do estado, handler), `restauracao.rs` (guarda, fusão,
  decisão, escrita 0600, testes do revisor), `pacote.rs` (só a
  ausência dos emissores e o mapa de funções), `ggb.rs` (pin),
  `backup-textos.mjs`, `shim-boot.mjs` (diálogos),
  `backup-shim.mjs` (via diff do `4f45461`),
  `REVISAO-B11-R3FIXES-4F45461.md`, `RESULTADO-B11-R2P2.md`,
  `RESULTADO-B11-R3-REVISOR-FIXES.md`, e os diffs de `f423668`,
  `bacd177`, `9d6f220`, `4f45461`, `0eb4f36`, `caa6f4f`, `7fbe3ff`,
  `cf39ba6`, `36c39cf` (stats+hunks).

## O que NÃO foi coberto

- `copia.rs`, `copia_auxiliar.rs`, `copiacria.rs`, `copiagit.rs`
  (o grosso do merge R3 `8d75360`): revisados por
  `REVISAO-MERGES-R3-ATTACH.md`, não relidos aqui além de stats e da
  ausência de duplicatas no handler.
- `ggb_pack.rs`/`ggb.rs`/`ggb-shim`/`ggb-quadro` inteiros (GGB-04/05),
  `impressao.rs`, ramos de `material_pdf.rs` além de `validar_pedido`
  (MediaBox `14cbc50` é anterior à janela de ~15 commits e não foi
  relido), `export-where` (`33ea401`) além do stat.
- Conteúdo pixel a pixel das capturas B.11 dos commits de par visual
  e regeneração do `casca.html` (exige build/gerador, fora da fatia).
- Comportamento em execução: nenhum teste foi rodado, app nenhum foi
  lançado; CI Linux/Windows não consultado. Números de suíte citados
  nos RESULTADOs são claims dos commits, não observações desta revisão.
- O caminho de leitura da config do porte após a fusão sem
  `normalize` (quem consome `desk`/`courses` e quais defaults aplica)
  — afirmou-se apenas a divergência do arquivo gravado.
- `ESTADO.md`/`PARIDADE.md` no tip além das notas dos commits
  conferidos; o texto exato da nota do `0eb4f36` no PARIDADE não foi
  relido.

Disco ao fim da revisão: ver relatório da fatia (`df -k /`); nenhum
processo vivo deixado por esta revisão (só leitura e `git show`).

