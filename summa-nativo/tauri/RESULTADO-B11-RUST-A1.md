# Resultado — fatia Rust A1 (Conferir: disponibilidade honesta fora do macOS)

**Achado (revisão Rust, alta):** `capturar_disponivel()` era
`macos || windows`, mas os ramos `not(macos)` de listar/capturar sempre
devolvem o erro de plataforma — no Windows o menu "Conferir" nascia
habilitado, o atalho global ⌃⇧C registrava, e o erro dizia "Conferir
está disponível no macOS e no Windows": a mensagem se contradizia na
plataforma em que aparecia. Na fiel, disponibilidade e captura andam
juntas (`boot-host.mts:238` + `capture-win.cjs`).

**Correção (opção honesta da sugestão da revisão):**

- `capturar_disponivel()` = só `macos` até existir o helper de captura
  Windows; com isso o item de menu nasce desabilitado e o global não
  registra no Windows/Linux (os dois consomem a mesma flag — menu.rs e
  `deve_registrar_global` sem mudança).
- `ERRO_PLATAFORMA`/`_EN` não prometem mais Windows ("…disponível no
  macOS." / "…available on macOS.") — divergência deliberada e
  comentada no código vs o catálogo fiel, porque o texto fiel mentiria
  no Windows do porte. Os JSONs de locale em `casca-real/src/` NÃO
  foram tocados (byte-fiéis; fidelidade segue 673).
- Nota menus-Conferir da PARIDADE atualizada (sem virar caixa): item
  desabilitado no Windows, lacuna dentro do `[~]` Conferir já existente.

**Fora do escopo (registrado, dono orquestradora):** implementar a
captura Windows (helper GDI como `capture-win.cjs`) atrás dos mesmos
comandos — fatia futura própria; até lá, nada de item habilitado sem
captura por trás.

**Provas**

- Teste Rust renomeado `disponivel_so_no_macos` (cfg por SO: no CI
  windows ele falha com o código antigo e passa com o novo — neste Mac
  os dois cfg coincidem, então a prova local da flag é a fonte).
- Regressão JS nova `tests/casca-b11-conferir-disponibilidade.test.mjs`
  (2 testes de fonte): 2/2 com a correção; mutação do cfg de volta
  para `any(macos, windows)` → 1 fail; restaurado → 2/2.
- Expectativa do teste `textos_do_conferir_seguem_o_idioma_guardado`
  atualizada para o texto corrigido (era o único teste preso à promessa
  antiga): `cargo test conferir` 7/7.
- `npm ci`/`npm test` 683/683/`check` 283 nesta worktree, exit 0.
- Suíte completa roda no merge na worktree da fase-1, como sempre.

Nenhuma caixa mudou de estado: o item Conferir segue `[~]` (a captura
Windows vira parte explícita da lacuna, sem `[x]` apoiado em stub).
