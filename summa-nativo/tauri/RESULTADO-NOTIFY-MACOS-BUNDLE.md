# B9#5 — notificação do bundle instalado no macOS

Prova de campo do passo 3 da seção 7 de `DEVIN.md` (item 12 / B9#5):
entrega real de notificação nativa, clique-para-focar e supressão com
janela em foco usando o bundle macOS instalado do CI com a identidade
real `dev.fariaexperiments.summa-nativo-tauri` (fechando a DECISÃO B.11
nº 18).

## Ambiente e artefato

- **SO / arquitetura:** macOS `26.6.2` (build `25G83`), `arm64`
- **Base:** `FariaDev/Experimentos`, branch `summa-nativo/fase-1`,
  commit `f80ee87c4c9e9f47da8fb6cc2ba745beafaf6ecf`
- **CI run:** `49195346450` (job `instaladores (macos)`)
- **Artefato:** `Summa Nativo Tauri_0.1.0_aarch64.dmg`
  (SHA-256 `6ad7bdc6a5e3218e5352f1de9beb0f2439048a228dcf373f5cc871c61ab9b696`)
- **Instalação:** `/Applications/Summa Nativo Tauri.app`
- **`CFBundleIdentifier`:** `dev.fariaexperiments.summa-nativo-tauri`
  (sem cópia renomeada)
- **Assinatura:** `codesign --verify --deep --strict --verbose=2` saiu
  com código `0` (`valid on disk`, `satisfies its Designated Requirement`)
- **Isolamento:** `SUMMA_NATIVO_CASCA=1`, `SUMMA_NATIVO_CASCA_DIR`
  isolado com semente sintética (`Curso sintético B9`),
  `SUMMA_NATIVO_NOTIFICAR_FORCAR` ausente. `HOME` mantido no usuário
  limpo da VM (`/Users/devin`) para o `UNUserNotificationCenter` ler a
  permissão concedida em Ajustes → Notificações (`Allow notifications`,
  Desktop / Notification Center / Lock Screen, Alert Style: Temporary).

## Resultados

| Cenário | App em primeiro plano antes (`NSWorkspace.frontmostApplication`) | App em primeiro plano depois | Resultado |
|---|---|---|---|
| `claro` (clique no banner) | `Finder \| com.apple.finder \| pid=579` | `Summa Nativo Tauri \| dev.fariaexperiments.summa-nativo-tauri \| pid=2950` | Banner exibido; clique focou Summa |
| `escuro` (clique no banner) | `Finder \| com.apple.finder \| pid=579` | `Summa Nativo Tauri \| dev.fariaexperiments.summa-nativo-tauri \| pid=2992` | Banner exibido; clique focou Summa |
| Controle em foco | `Summa Nativo Tauri \| dev.fariaexperiments.summa-nativo-tauri \| pid=3027` | `Summa Nativo Tauri \| dev.fariaexperiments.summa-nativo-tauri \| pid=3027` | Suprimida sem banner |

### Logs reais (`stderr`)

`claro` e `escuro` (sem `SUMMA_NATIVO_NOTIFICAR_FORCAR`):

```text
[casca-notify] delegate de clique instalado
[casca-notify] prova agendada para daqui a 2,5 s
[casca-notify] prova agendada disparando
[casca-notify] prova entregou=true
[casca-notify] entregue ao centro de notificações
[casca-notify] clique na notificação; focando a janela
```

Controle com a janela em foco (sem `SUMMA_NATIVO_NOTIFICAR_FORCAR`):

```text
[casca-notify] delegate de clique instalado
[casca-notify] prova agendada para daqui a 2,5 s
[casca-notify] prova agendada disparando
[casca-notify] suprimida: janela em foco
[casca-notify] prova entregou=false
```

## Evidências

Seis capturas em tela cheia (`1600×1200`) em
[capturas-notify-macos](capturas-notify-macos/):

- [macos-bundle-ajustes.png](capturas-notify-macos/macos-bundle-ajustes.png) —
  Ajustes → Notificações com `Summa Nativo Tauri` habilitado.
- [macos-bundle-claro-banner.png](capturas-notify-macos/macos-bundle-claro-banner.png) —
  tema claro, Finder em primeiro plano e banner `Summa` / `Resumo da matéria pronto para revisar.`.
- [macos-bundle-claro-foco.png](capturas-notify-macos/macos-bundle-claro-foco.png) —
  tema claro, Summa trazida para primeiro plano após o clique no banner.
- [macos-bundle-escuro-banner.png](capturas-notify-macos/macos-bundle-escuro-banner.png) —
  tema escuro, Finder em primeiro plano e banner nativo.
- [macos-bundle-escuro-foco.png](capturas-notify-macos/macos-bundle-escuro-foco.png) —
  tema escuro, Summa trazida para primeiro plano após o clique no banner.
- [macos-bundle-controle.png](capturas-notify-macos/macos-bundle-controle.png) —
  controle com Summa em foco (sem banner).

## Mudanças de código, suíte local e limites

- **Código:** nenhuma alteração necessária em
  `src-tauri/src/notificacao.rs`; o bundle já existente no CI passou nos
  dois temas e no controle de supressão.
- **Suíte local (Linux Ubuntu 22.04):** `npm test` 698/698 pass (1
  pulado), `verify:fidelidade` 673/673, `check` 290/290, `test:parity`
  3/3, `test:proof` (`ALL PROOFS CHECK`, 77 módulos vendored, 75
  artefatos), `test:tear` 200/200, `cargo test` 276 passed / 2 ignored.
- **Limites:** o disparo usou a sonda `SUMMA_NATIVO_NOTIFICAR_PROVA`
  (mesma chamada `notificacao::mostrar` sem `FORCAR`), não um turno real
  do tutor. No Windows, a prova de toast com o instalador (NSIS/MSI)
  continua pendente (dono: Lucas), razão pela qual `notify` / B9#5 segue
  `[~]` apenas por esse item.
