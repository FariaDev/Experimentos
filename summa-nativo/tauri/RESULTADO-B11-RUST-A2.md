# Resultado — fatia Rust A2 (`pending`: falha de escrita marcada como gravada)

**Achado (revisão Rust, alta):** em `src-tauri/src/pending.rs`,
`gravar_loja` inseria a carga no cache de dedupe `ULTIMA_CARGA` **antes**
de escrever; se o `fs::write` falhava, o rename era pulado em silêncio e,
se o rename falhava, o `let _ =` engolia. Nas duas hipóteses a carga já
estava no cache: a firma seguinte idêntica caía no retorno antecipado e
nunca tentava de novo; o comando respondia `Ok` com a bandeja/fila
"firmadas" só em memória — perda silenciosa no restart.

**Correção (padrão de `chatpdf.rs:233`/`retomada.rs:155`):**

- `gravar_loja` agora devolve `Result<(), String>`: escreve o tmp e faz o
  rename com `map_err` nomeado (`pending_gravar: recebido dir … com N
  bytes; esperado escrita aceita em …: <erro>`); a dedupe continua
  consultada antes (retorno antecipado só para carga já gravada) e a
  carga só **entra** no cache depois de escrita+rename com sucesso.
- `firmar` propaga `Result` (`gravar_loja(...)?` antes de
  `marcar_tocada`); `casca_tray_gravar` e `casca_fila_gravar` devolvem o
  erro nomeado em vez de `Ok(firmar(...))` sempre. Divergência só no
  caminho de falha de IO, onde antes havia perda silenciosa de dados.

**Provas**

- Teste de regressão novo
  `falha_de_escrita_retorna_erro_e_a_firma_seguinte_refaz`: dir impossível
  (o pai é um arquivo) → `Err` nomeado; o mesmo dir vira pasta real e a
  mesma carga é firmada de novo → grava e relê com o anexo.
  - Com a correção: `cargo test pending` 8/8 ok (269 no crate com o novo).
  - Só o teste enxertado no código antigo: FAILED — o código antigo
    devolve `Ok(ResultadoPending { attachments: […], … })` na escrita
    impossível, exatamente o defeito.
- `npm ci`/`npm test` 681/681/`check` 282 nesta worktree, exit 0.
- Suíte completa (cargo integral, bundle, janela, atualizador, tear,
  parity, proof) roda no merge na worktree da fase-1, como sempre.

**Fora do escopo:** os demais achados da revisão Rust (A1, A3–A5, M1–M8,
B1–B8) seguem em fatias próprias; nenhuma caixa da PARIDADE mudou.
