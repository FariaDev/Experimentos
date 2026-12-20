# Rodada 3, tarefa 4 — Tela cheia no Windows

**Parcial: o item de menu foi corrigido; o atalho F11 com foco no WebView ainda diverge da 1.5.3.** Branch `devin/fix-tela-cheia`, base `a695f02ab0aeca994316248433b5597f954b23c0` (`origin/summa-nativo/fase-1` na abertura). Windows Server 2022 x64, perfis de teste isolados com dados sintéticos. O checklist de paridade não foi alterado.

## Referência e causa

- Na [1.5.3, `desk/desk-menu.cjs:87–98`](https://github.com/FariaDev/summa/blob/v1.5.3/desk/desk-menu.cjs#L87-L98), o menu Visualizar inclui o papel `togglefullscreen` do Electron, sem condição de plataforma. No executável da release 1.5.3, pressionei `F11` no Windows: a janela ocupou toda a tela, sem a barra de tarefas; o segundo `F11` restaurou a janela. A [rodada 2](https://github.com/FariaDev/Experimentos/blob/devin/atalhos-windows/devin/relatorios/atalhos-windows.md#l94) também mediu as duas transições na 1.5.3 e nenhuma no porte.
- Reproduzi **View → Toggle Full Screen** acinzentado no executável Tauri compilado da base, como já registrara o [relatório de funções da rodada 1](https://github.com/FariaDev/Experimentos/blob/devin/funcoes-windows/devin/relatorios/funcoes-windows.md#l41). `src-tauri/src/lib.rs:2404–2413` instala o menu durante o setup e `src-tauri/src/menu.rs:555–574` (base) inseria `PredefinedMenuItem::fullscreen` em todo SO, deixando o item customizado acionável só no macOS. O [muda 0.22.2](https://docs.rs/crate/muda/0.22.2/source/src/items/predefined.rs) não implementa o papel de tela cheia no Windows: `items/predefined.rs:310–326,504–521,658–664` inicializam esse item como desabilitado; `platform_impl/windows/mod.rs:749–762` aplica `MF_GRAYED` na barra e no popup.

## Correção e regressão

- `dd122236` adiciona um teste à suíte Node (`summa-nativo/tauri/tests/casca-b11-n36-menu-alt.test.mjs`). Ele verifica a exclusão do papel no Windows, a presença do item customizado ativo com `F11` e sua ligação ao alternador da janela principal.
- `48e4c501` muda só `summa-nativo/tauri/src-tauri/src/menu.rs:555–575`: no Windows, substitui o papel desabilitado por um único item `menu:fullscreen`, ativo, com `F11` e o mesmo rótulo traduzido. O `on_menu_event` (`lib.rs:2210–2212`) já chama `tratar_clique`; o handler lê e inverte o estado real da janela (`menu.rs:666–671`). O macOS mantém os dois itens, e o Linux não muda nesta tarefa.

```text
node --test --test-name-pattern='Tela cheia' summa-nativo/tauri/tests/casca-b11-n36-menu-alt.test.mjs
Antes: AssertionError [ERR_ASSERTION]: o papel não implementado no Windows não deve aparecer
       tests 1; pass 0; fail 1
Depois: ✔ Visualizar: no Windows, Tela cheia é um item ativo com F11
        tests 1; pass 1; fail 0
```

No executável corrigido, com `cargo build --locked --features tauri/custom-protocol`, o menu mostra um item ativo com a indicação F11. Por clique, a janela ocupou a tela inteira, sem a barra de tarefas, e voltou ao tamanho anterior pelo mesmo item. O log registrou `[casca-menu] tela cheia alternada para true` e depois `[casca-menu] tela cheia alternada para false`. Já F11 com foco no conteúdo não mudou a janela nem chamou o handler; a configuração do acelerador, coberta pelo teste estático, não prova seu despacho. Essa diferença de teclado fica para a tarefa de atalhos (#10).

Capturas na VM: `ss_9bb25ddc.png` (base, item cinza), `ss_5dd045b7.png` (item ativo), `ss_3508bda9.png` (tela cheia por clique), `ss_c7d2ebf7.png` (janela restaurada).

## Suíte no Windows

| Comando | Resultado |
| --- | --- |
| `npm test` | `tests 2252`; `pass 2236`; `fail 0`; `skipped 16` |
| `npm run verify:fidelidade` | `673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).` |
| `npm run check` | `check: sintaxe ok em 731 arquivos.`; `guarda-sementes: ok` |
| `npm run test:parity` | `3 verificadores de paridade ok.` |
| `npm run test:proof` | `ALL PROOFS CHECK`; `77 módulos vendored, 75 artefatos conferidos` com `REQUIRE_BEND=1`, Bun 1.4.2 e o Bend pinado/patcheado do CI |
| `npm run test:tear` | `200/200 passed, 0 failed (2400 steps)` |
| `npm run build` | `✓ built in 2.58s` |

`cargo test --locked --features tauri/custom-protocol` iniciou 552 testes. Interrompi a execução depois de `ggb_cache::testes_ggb_cache::ids_da_prova_da_153_gravam_e_leem_igual_em_cada_so has been running for over 60 seconds` (o teste inclui o nome reservado `con`, escopo da tarefa #5). Em nova execução isolada, excluindo apenas esse teste, saiu `test result: FAILED. 548 passed; 1 failed; 2 ignored; 0 measured; 1 filtered out; finished in 34.85s`. O teste de órfãos do OpenCode falhou em `opencode_orfaos_integracao_testes.rs:154`: `a hora de início foi anotada (4 tentativas; CIM/PowerShell não respondeu em 2 s sob carga)`. Nenhum dos dois módulos foi alterado.

Na base intocada `a695f02a`, executei o mesmo teste de órfãos por nome exato (`cargo test --locked --features tauri/custom-protocol opencode_orfaos::testes_orfaos_integracao::partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho -- --exact`) com outro perfil isolado na mesma VM. O teste falhou na mesma linha, com a mesma mensagem de CIM/PowerShell: `test result: FAILED. 0 passed; 1 failed; 0 ignored; 0 measured; 551 filtered out; finished in 33.51s`. Portanto, a falha local já existia antes da correção do menu.

## CI nos três sistemas

O [CI de `48e4c501`](https://github.com/FariaDev/Experimentos/commit/48e4c501caeed570f9a17948be4cb6db40ef3db7/checks) concluiu com **9 aprovados, 0 falhas, 0 pendentes**. Os jobs completos executaram `npm test` e `cargo test --locked --release --features tauri/custom-protocol`:

| Job completo | `npm test` | Suíte Rust |
| --- | --- | --- |
| [Windows](https://github.com/FariaDev/Experimentos/actions/runs/50646275252/job/156280685716) | `2252 tests; 2236 pass; 0 fail; 16 skipped` | `552 passed; 0 failed; 2 ignored; 0 filtered out` |
| [macOS](https://github.com/FariaDev/Experimentos/actions/runs/50646275252/job/156280685712) | `2252 tests; 2249 pass; 0 fail; 3 skipped` | `580 passed; 0 failed; 1 ignored; 0 filtered out` |
| [Linux](https://github.com/FariaDev/Experimentos/actions/runs/50646275252/job/156280685701) | `2252 tests; 2247 pass; 0 fail; 5 skipped` | `579 passed; 0 failed; 2 ignored; 0 filtered out` |

No job Windows, tanto o teste de órfãos do OpenCode quanto o teste de cache GeoGebra que bloqueou a execução local terminaram com `ok`.

Os harnesses `test:janela` e `test:atualizador` documentados no DEVIN usam respectivamente Swift/AppKit e pacotes `.app` de macOS; não foram executados localmente no Windows. Não verifiquei um instalador final, nem fiz verificação visual no macOS ou no Linux.

## Rodada 4 — F11 com foco no WebView2

**Status: parcial.** Falta rodar as suítes completas Node e Rust no macOS e no Linux e confirmar o CI nos três sistemas sobre o novo topo. F11 no chat destacado não foi exercitado na GUI. A suíte Rust local no Windows também não ficou verde: os dois bloqueios anteriores da VM se repetiram.

A branch `devin/fix-tela-cheia` foi rebaseada sem conflitos sobre `origin/summa-nativo/fase-1` (`bb477bab`). A branch base não foi alterada.

### Correção

- No Windows, `src-tauri/src/menu.rs` registra um `AcceleratorKeyPressedEventHandler` via `ICoreWebView2Controller::add_AcceleratorKeyPressed`. O registro é feito para `principal` no setup de `src-tauri/src/lib.rs` e para o chat destacado ao criar sua janela em `src-tauri/src/janela.rs`.
- O filtro puro `deve_alternar_tela_cheia_f11` aceita apenas `VK_F11` (`0x7A`) no primeiro `KEY_DOWN`, sem Ctrl, Alt ou Shift. O handler chama `SetHandled(true)` antes de inverter o estado de tela cheia da janela que recebeu o evento, evitando que o mesmo gesto dispare também o acelerador do menu.
- O clique em `menu:fullscreen` agora alterna a janela focada, com fallback para `principal`. A regressão Rust cobre o primeiro F11, repetição, soltura, cada modificador e outra tecla; a regressão Node de menu verifica o alvo e a inversão do estado.

### Verificação real no Windows

Compilei e executei o binário debug com `cargo build --locked --features tauri/custom-protocol`: ``Finished `dev` profile [unoptimized + debuginfo] target(s) in 59.19s``. Cada execução usou um perfil sintético distinto via `isolamento-captura.mjs` e abriu a matéria `Estudo Sintetico F11`. No teste de teclado, cliquei no conteúdo e confirmei a janela em primeiro plano (`foreground=true`) e foco no WebView2 (`focusClass="Chrome_WidgetWin_1"`) em todas as medições.

O monitor tinha limites `0,0,1600,1200`. Coordenadas de `GetWindowRect`: esquerda, topo, direita, base.

| Gesto | `GetWindowRect` | Novo log de tela cheia |
| --- | --- | --- |
| Antes do primeiro F11 | `40,50,956,708` | nenhum |
| F11 com foco no WebView2 | `0,0,1600,1200` | `[casca-menu] tela cheia alternada para true` |
| Segundo F11 com foco no WebView2 | `40,50,956,708` | `[casca-menu] tela cheia alternada para false` |
| Ctrl+F11 com foco no WebView2 | `40,50,956,708` | nenhum |
| Antes do clique no menu nativo | `40,50,956,739` | nenhum |
| Visualizar → Tela cheia, primeiro clique | `0,0,1600,1200` | `[casca-menu] tela cheia alternada para true` |
| Visualizar → Tela cheia, segundo clique | `40,50,956,739` | `[casca-menu] tela cheia alternada para false` |

O teclado foi testado com a barra própria padrão. Como o popup do botão ≡ não ficou visivelmente selecionável nessa execução, testei o clique no menu nativo em outra execução com `SUMMA_SYSTEM_TITLEBAR=1`, revelando a barra com Alt. Houve uma única alternância por clique. As duas instâncias fecharam pelo botão da janela, com `[casca-janela] flush concluído; fechando` e código de saída `0`.

### Suítes no Windows

- Node (`npm test`): `2237 pass, 0 fail, 16 skipped`.
- Rust: `test menu::testes_menu::f11_alterna_apenas_sem_modificador_no_primeiro_keydown ... ok`. A suíte completa foi interrompida após o teste GeoGebra travar. Excluindo apenas esse teste: `test result: FAILED. 549 passed; 1 failed; 2 ignored; 0 measured; 1 filtered out; finished in 34.55s`.
- Os dois bloqueios preexistentes na VM repetiram-se mesmo em execuções individuais: `ggb_cache::testes_ggb_cache::ids_da_prova_da_153_gravam_e_leem_igual_em_cada_so` ainda estava rodando após 60 s e foi interrompido aos 80 s; `opencode_orfaos::testes_orfaos_integracao::partida_seguinte_recolhe_so_o_orfao_do_ledger_e_preserva_o_vizinho`, com `--test-threads=1`, falhou após 33,28 s em `opencode_orfaos_integracao_testes.rs:154`: `a hora de início foi anotada (4 tentativas; CIM/PowerShell não respondeu em 2 s sob carga)`.
