# Atalhos no Windows — rodada 3 (parcial)

Branch `devin/fix-atalhos-windows`, iniciada em `origin/summa-nativo/fase-1` (`bb477bab`). Referência somente leitura: `FariaDev/summa` `v1.5.3` (`4ff6c306`). As medições comparativas abaixo vêm da [rodada 2](https://github.com/FariaDev/Experimentos/blob/devin/atalhos-windows/devin/relatorios/atalhos-windows.md). Os caminhos de código são relativos a `summa-nativo/tauri/`.

## Ctrl+F com Ajuda aberta no PDF ou chat — `c184cba4`, `c1f06d26`

A 1.5.3 manteve o foco na busca do Guia; o porte abriu **Find on Page**. O renderer retorna com o diálogo aberto sem cancelar a tecla (`casca-real/src/main.mjs:215–217`), deixando o padrão do WebView2 disponível. O listener adicionado em `casca-real/shim-boot.mjs:3636–3641` roda no Windows, na fase de propagação até `window`, e chama `casca-real/atalhos-shim.mjs:148–152`: somente Ctrl+F sem outros modificadores, com diálogo aberto e evento ainda não cancelado, tem o padrão bloqueado. O commit de compatibilidade protege a instalação em ambientes de teste com DOM parcial.

Regressão em `tests/casca-atalhos-windows.test.mjs`, antes da implementação:

```text
SyntaxError: The requested module '../casca-real/atalhos-shim.mjs' does not provide an export named 'bloquearBuscaWebviewNoDialogo'
```

Depois, incluindo o teste existente de boot:

```text
✔ Ctrl+F não abre a busca do WebView2 quando um diálogo está aberto
✔ sem diálogo ou com outra combinação, a busca do WebView2 não é interceptada
✔ Ctrl+F já consumido pelo app não é interceptado de novo
ℹ tests 4
ℹ pass 4
ℹ fail 0
```

## Alt sozinho — `decf6f62`

A 1.5.3 abriu o menu da barra própria; o porte revelou a barra nativa. O renderer só instala a barra própria em `overlay` (`casca-real/src/title-bar.mjs:74–79`), mas o shim também repassava Alt ao Rust. `casca-real/menu-alt-shim.mjs:71–73` agora não envia o evento nativo em `overlay`; `casca-real/shim-boot.mjs:7090` fornece o mesmo `deskReal.titleBarMode` consultado pelo renderer. O caminho nativo continua disponível em `system`.

Regressão em `tests/casca-b11-n36-menu-alt.test.mjs:63`: antes, o esperado era `[]`, mas o teste recebeu `casca_menu_alt` para `keydown`, `keyup` e `click` em `overlay`. Depois:

```text
✔ Alt isolado não revela o menu nativo com a barra própria ativa
✔ N36: bloco embutido do casca.html liga o Alt isolado a casca_menu_alt no modo system
ℹ tests 19
ℹ pass 19
ℹ fail 0
```

Nas mudanças dos shims, a segunda execução de `node scripts/gerar-shim-casca.mjs` confirmou `shim inalterado`. `casca.html` é gerado; `casca-real/src/` não foi editado.

## F11 — `1e7ac5cd`

A 1.5.3 expandiu e restaurou a janela; o porte não mudou a geometria. `PredefinedMenuItem::fullscreen` é documentado como não suportado no Windows pelo Muda 0.22.2. `src-tauri/src/menu.rs:559–565` preserva o item predefinido fora do Windows; `:578–587` cria o item ativo F11 no Windows com id `menu:fullscreen`. O fluxo existente em `src-tauri/src/lib.rs:2210–2212` encaminha ao toggle de `src-tauri/src/menu.rs:677–684`.

Regressão Rust em `src-tauri/src/menu.rs:1009`. Antes:

```text
o papel fullscreen não é suportado no Windows
test visualizar_windows_tem_f11_e_despacha_tela_cheia ... FAILED
test result: FAILED. 0 passed; 1 failed
```

Depois, executando isoladamente com `rustc --test` os dois testes Rust que inspecionam o código-fonte do menu:

```text
test visualizar_tem_dois_tela_cheia_no_macos ... ok
test visualizar_windows_tem_f11_e_despacha_tela_cheia ... ok
test result: ok. 2 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
```

Isso verifica a configuração e o caminho de despacho no fonte, não o binário Tauri nem a entrega do acelerador pelo Windows.

## Suíte e pendências

- Windows Server 2022, `npm test`: `ℹ tests 2256`, `ℹ pass 2240`, `ℹ fail 0`, `ℹ skipped 16`.
- `npm run verify:fidelidade`: `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- `npm run check`: `check: sintaxe ok em 732 arquivos.` A guarda de sementes conferiu 57 entradas e 205 declarações.
- `npm run test:parity`: `test:parity: 3 verificadores de paridade ok.`
- `cargo test`: bloqueado no Windows GNU. Inicialmente `error calling dlltool 'dlltool.exe': program not found`; após incluir o diretório da toolchain no PATH, `dlltool.exe: CreateProcess` impediu compilar `getrandom`.
- `npm run test:proof`: `bend não encontrado; provas ignoradas (instale: https://bend-lang.com)`.
- `npm run test:tear`: `error: can't run bun for TypeScript tests: program not found`.
- Não executados: testes de janela/atualizador, reprodução visual das três correções, suítes macOS/Linux, demais diferenças e resolução das 19 linhas inconclusivas da rodada 2.
- A primeira correção exigiu um segundo commit para corrigir a compatibilidade com testes de boot; o histórico publicado não foi reescrito. As três correções estão na branch indicada, sem PR ou alteração na base.
