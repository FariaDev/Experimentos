# B.11 R2P2 — correções R2-14, R2-15 e R2-16 da revisão geral rodada 2

Revisão: `REVISAO-GERAL-B11-R2.md` @ `a4a804e` (itens R2-14, R2-15,
R2-16). Fiel 1.5.3 só leitura em `/tmp/summa-nativo-ref`. Porte na branch
`t3/fase1-tauri-correcoes-r2-p2`. Um commit por correção, cada um com
teste nomeado de regressão provado vermelho antes do fix e verde depois.
Nenhum app foi lançado; nenhum JS, shim ou `casca.html` foi tocado;
todos os testes usam diretórios temporários sintéticos.

## 1. R2-14 — Promoção desistia na 200ª tentativa (fix `f423668`)

- **Fiel:** `desk/free-workspace-record.cjs:26` define
  `MAX_ATTEMPTS = 500`; o laço da cópia para o curso o usa em
  `desk/free-workspace-materials.cjs:108` e o laço de pastas da promoção
  em `desk/free-workspace-promotion.cjs:66`.
- **Antes (porte):** `promocao.rs:23` tinha `MAX_TENTATIVAS = 200` (com o
  comentário dizendo ser o `MAX_ATTEMPTS` fiel), usado na cópia em
  `promocao.rs:459`; o laço de pastas usava o literal `0..500` (`:321`).
  Após 200 colisões de nome na pasta do curso a cópia desistia onde a
  fiel tenta 500.
- **Depois (porte):** `MAX_TENTATIVAS = 500` em `promocao.rs:24`, com o
  comentário citando `free-workspace-record.cjs:26`; os dois laços leem a
  mesma constante (pastas `promocao.rs:322`, cópia `promocao.rs:460`),
  como na fiel.
- **Teste:** `copia_material_tenta_ate_o_teto_fiel_de_500`
  (`promocao.rs`, módulo `testes`). Com 250 nomes ocupados, publica
  `Aula-251.pdf`; com os 500 ocupados, recusa com "após 500 tentativas".
  Vermelho antes do fix: pânico no `unwrap` com
  `...após 200 tentativas.` (0 passed, 1 failed). Verde depois:
  `1 passed` em 0,09 s.

## 2. R2-15 — `estado.json` sem escrita atômica (fix `bacd177`)

- **Fiel:** o escritor do estado (`desk.json`) é o `atomicWrite` de
  `desk/json-file.cjs:38` — temporário vizinho único
  `` `${file}.tmp-${process.pid}-${randomBytes}` `` (`:42`), escrita +
  fsync, rename e fsync da pasta (`:64`, função em `:69`) — chamado em
  `desk/course-state-host.cjs:108`
  (`atomicWrite(stateFile, payload)`, com o comentário do regime logo
  acima). Nota de conferência: a revisão R2 citava
  `renderer-save-host.cjs`, mas esse arquivo fiel é o flush ao fechar a
  janela (teto de 1500 ms), não o escritor; o escritor atômico real é o
  `course-state-host` via `json-file.cjs`, lido no corpo.
- **Antes (porte):** dois escritores reais truncavam o mesmo
  `<casca>/estado.json` com `std::fs::write` direto:
  `casca_gravar_estado` (`lib.rs:474`) e `gravar_mini` (`janela.rs:415`).
  O helper compartilhado `config::gravar_atomico` já fazia
  temporário+rename, mas com nome fixo (`with_extension("tmp-b6")`,
  `config.rs:24`): dois escritores simultâneos colidem no mesmo
  temporário.
- **Depois (porte):** `config::gravar_atomico` (`config.rs:34`) segue o
  padrão fiel — temporário vizinho único (pid + relógio + contador),
  `create_new`, escrita + `sync_all`, rename, sync da pasta em
  best-effort (`gravar_temporario`, `config.rs:66`), remoção do
  temporário na falha e criação da pasta pai. Os dois escritores chamam
  o helper com os seus contextos de erro preservados
  (`lib.rs:476`, `janela.rs:416`). O teste de exportação do `estudo.rs`
  que citava o nome `tmp-b6` passou a varrer sobras `*.tmp-*`.
- **Testes:** `gravar_atomico_publica_sem_leitura_rasgada_sob_concorrencia`
  (duas threads escrevendo payloads JSON de 300 KiB alternados, 40
  gravações cada; a thread leitora só enxerga um payload inteiro ou o
  outro) e
  `gravar_atomico_rename_falhando_preserva_destino_e_limpa_temporario`
  (destino é pasta: erro nomeado, destino intacto, sem temporário órfão),
  ambos em `config.rs`, módulo `testes`. Vermelho antes do fix:
  0 passed, 2 failed — na corrida, `escrita B: gravar_atomico: ...
  estado.tmp-b6 ... esperado rename para .../estado.json: No such file
  or directory` (o temporário compartilhado foi renomeado pelo outro
  escritor). Verde depois: 2 passed em 0,44 s; `mini_gravar_e_reler` e
  `exportacao_grava_markdown_atomico` seguem ok.
- **Corrida restante, nomeada:** os dois escritores continuam no regime
  relê-e-mescla (o mini relê o disco antes de fundir; o save relê os
  campos mini do disco), então a janela lógica entre ler e gravar segue
  estreita como antes — o que sumiu é a leitura rasgada e o estado
  truncado por queda no meio. Não há trava interprocessos, como
  também não há na fiel (lá o estado vivo é único no processo main).

## 3. R2-16 — Teto do PDF do material em bytes (fix `9d6f220`)

- **Fiel:** `desk/material-pdf.cjs:64` define
  `MAX_MARKDOWN_CHARS = Number(core.maxDraftChars())` (262144, pinado em
  `core/freeworkspaces.bend:34-35`) e `:65`
  `MAX_MARKDOWN_BYTES = MAX_MARKDOWN_CHARS * 4` (1048576). As checagens
  ficam em `:193` (caracteres: `markdown.length > MAX_MARKDOWN_CHARS`)
  e `:195` (bytes: `Buffer.byteLength(markdown, 'utf8') >
  MAX_MARKDOWN_BYTES`), cada uma com o seu número na mensagem.
- **Antes (porte):** `material_pdf.rs:83` comparava `markdown.len()`
  (bytes) contra 262144 e a mensagem dizia "caracteres" contando bytes
  (`:85-86`). Texto acentuado legítimo entre 262144 bytes e 1 MiB era
  recusado no porte e aceito na fiel.
- **Depois (porte):** `MAXIMO_CARACTERES = 262144`
  (`material_pdf.rs:17`) e `MAXIMO_BYTES = MAXIMO_CARACTERES * 4`
  (`:20`); `validar_pedido` (`:82`) recusa primeiro acima de 262144
  caracteres contados em caracteres (`:90`) e depois acima de 1048576
  bytes (`:95`), com cada limite na sua mensagem.
- **Teste:** `validar_pedido_conta_caracteres_e_bytes_no_multibyte_como_o_fiel`
  (`material_pdf.rs`, módulo `testes`): `"é" × 262144` (262144
  caracteres, 524288 bytes) é aceito; `"é" × 262145` recusa pelo teto
  de caracteres com os dois números na mensagem; caractere astral
  (4 bytes) × 262144 fica exatamente no teto de bytes e é aceito, como
  na fiel (a regra recusa o que passa do teto, não o teto). Vermelho
  antes do fix (o `"é" × 262144` era recusado); verde depois, e o teste
  antigo `validar_pedido_recusa_vazio_e_acima_do_teto` segue ok.
- **Nuance honesta:** a fiel conta `markdown.length` (unidades UTF-16);
  o porte conta escalares Unicode (`chars().count()`), a convenção dos
  demais tetos de caracteres do porte. As duas contagens só divergem
  para texto com muitos caracteres astrais (acima de 131072 emojis, a
  fiel recusa pelo teto UTF-16 onde o porte aceita dentro dos dois
  tetos). O teto de bytes é defensivo nos dois lados: com o teto de
  caracteres valendo, nenhum texto o estoura (máx. 4 bytes por escalar
  no porte; máx. 3 bytes por unidade BMP na fiel).

## Suítes (saídas reais desta sessão)

Comandos pela trava `comum/pesado.sh`, saída completa em arquivo
(`/tmp/r2p2-*.log`), totais conferidos por grep no arquivo:

- `cargo test --lib` completo: **170 passed; 0 failed; 1 ignored**
  (0,65 s de testes). Inclui os 4 testes novos desta fatia e os
  vizinhos `mini_gravar_e_reler_bounds_e_topo_no_estado` e
  `exportacao_grava_markdown_atomico_e_recusa_fora_do_contrato`.
- `npm test`: **551 pass, 0 fail** (12,4 s) — nenhum arquivo JS tocado
  nesta fatia; a suíte é a regressão do porte inteiro.
- `node scripts/verificar-fidelidade-renderer.mjs`: 673 arquivos
  conferem (nenhum byte divergiu) — renderer byte-fiel intacto.
- `node scripts/verificar-sintaxe.mjs`: sintaxe ok em 237 arquivos.

## Limites honestos

- Sem lançamento de app e sem captura de tela: as três correções são de
  constante, escrita em disco e validação de entrada, provadas por
  testes Rust que exercitam o caminho real (cópia com colisões em disco,
  escritas concorrentes em arquivo, validação do pedido do PDF). Nenhum
  dado real foi tocado.
- Fora do escopo, intactos: R2-17 (concessão do chat-PDF × NFC) e os
  demais P1/P2 da revisão R2.
- `config.rs` ficou com 574 linhas (helper + testes novos); acima da
  meta de 500 do `REGRAS.md`, no mesmo porte dos arquivos vizinhos
  (`promocao.rs`, `janela.rs` já excedem) — não quebrei módulo coeso só
  pelo número.
- Contagem do PARIDADE inalterada por esta fatia: a nota datada não vira
  caixa; quem julga caixa é o orquestrador no merge.
