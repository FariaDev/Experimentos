# B9#5 — notificação e clique para focar

## Linux: prova de campo

Ubuntu 22.04, Plasma 5/KWin em X11, WebKitGTK 2.50.4 e dunst 1.5
como servidor real de notificações da sessão (o Plasma desta VM
não tinha dono para `org.freedesktop.Notifications`). No porte,
`tauri-plugin-notification` 2.8.1 envia o banner por D-Bus.
O dunst foi configurado com `-mouse_left_click do_action`.

Na base `199f909`, o banner aparecia e seu clique emitia
`ActionInvoked (6, "default")` no mesmo destino do `Notify`.
O app registrava `[casca-notify] clique na notificação; focando a janela`,
mas o X11 mantinha o Chrome ativo. O Tao recebe o pedido de desminimizar
de forma assíncrona e ignora `set_focus()` enquanto o estado GTK ainda
indica janela minimizada. No Linux, o handler agora usa `GtkWindow::present`
na thread de UI para restaurar e apresentar a janela no mesmo pedido GTK.
O caminho do macOS (delegate do UNUserNotificationCenter) e o do Windows
(toast pelo mesmo plugin) não foram alterados.

Após a correção, o clique real no corpo do banner mudou
`_NET_ACTIVE_WINDOW` de `0x2800002` (Chrome) para `0x3800003`
(Summa Tauri), em claro e escuro. A fiel 1.5.3 fez a mesma transição
para a janela Electron `0x3800002`. Com Summa em foco, o porte
registrou `suprimida: janela em foco` e `prova entregou=false`.
Não foi usado `SUMMA_NATIVO_NOTIFICAR_FORCAR`.

As oito fotos em [capturas-notify-linux](capturas-notify-linux/) mostram
os banners nativos antes do clique e as janelas restauradas depois.
Desktop 1600×1200, escala 1, janelas de 1600×700 nos dois lados,
mesmo curso sintético isolado e mesmo título/corpo do banner. O dunst
desenha o banner, independentemente do tema do Summa. A prova não
mede diferenças visuais fora do banner.

## Reprodução

No desktop Linux X11 com dunst, `wmctrl`, `xdotool`, `xprop` e
`import`, com o barramento D-Bus da sessão exportado e sem outro
banner pendente:

```sh
node scripts/prova-notify-linux.mjs porte claro <binário-tauri> <destino>
node scripts/prova-notify-linux.mjs fiel claro <desk-v1.5.3-com-electron> <destino>
```

Repetir com `escuro` e, para o controle de supressão, com
`controle` como último argumento. O harness usa a sonda Rust do
boot no porte e `window.desk.notify` via CDP na fiel. Não simula
o banner nem o clique. Não exercita um turno real do tutor.

## Windows: prova de campo

Windows Server 2022 em desktop interativo 1600×1200, escala 1,
WebView2 159.0.4402.55, binário de `tauri build --no-bundle`.
No porte, `tauri-plugin-notification` 2.8.1 entrega o toast WinRT.

Na base `734bbb4`, o toast já aparecia com a Summa minimizada e o
Chrome em primeiro plano, e o clique no corpo restaurava a Summa.
O controle de supressão falhava: com a Summa em primeiro plano
(`GetForegroundWindow` = HWND da Summa), o porte registrava
`prova entregou=true`. No Windows, o `is_focused` do Tao exige que
a janela esteja ativa e tenha foco direto. Com o foco no WebView2,
a janela principal pode perder esse foco sem sair do primeiro plano. Agora,
só no Windows, `mostrar` compara o HWND da janela com
`GetForegroundWindow`. Linux e macOS seguem com `is_focused`.
O teste `foco_no_windows_eh_o_primeiro_plano` cobre a comparação.

Após a correção, em claro e escuro, o toast apareceu com o Chrome em
primeiro plano e o clique mudou `GetForegroundWindow` do Chrome
para a janela Tauri da Summa, com `IsIconic` falso. Com a Summa em
foco, o porte registrou `suprimida: janela em foco` e
`prova entregou=false`. Não foi usado `SUMMA_NATIVO_NOTIFICAR_FORCAR`.
As quatro fotos estão em [capturas-notify-windows](capturas-notify-windows/).

Reprodução, em desktop Windows interativo, sem outro toast na tela:

```sh
node scripts/prova-notify-windows.mjs claro <binário-tauri> <destino>
```

Repetir com `escuro` e, para o controle, com `controle` no fim.
O ajudante `scripts/prova-notify-windows.ps1` acha o toast por
diferença de pixels no canto da tela e clica nele com o mouse real.

## Suíte local e limites

- Node: 692 passaram, 1 pulado; fidelidade: 673; sintaxe: 288;
  paridade: 3 verificadores; Bend: `ALL PROOFS CHECK`; Tear: 200/200.
- Rust: 274 passaram, 2 ignorados.
- `test:janela` e `test:atualizador`: preflight sem os artefatos
  macOS exigidos por esses harnesses nesta VM. Nenhuma chave foi usada.
- Windows: `cargo test --release --lib testes_notificacao` passou
  (4 testes); a suíte completa não rodou nesta VM. Sem instalador, o
  toast aparece atribuído a "Windows PowerShell": o plugin usa o
  AUMID do PowerShell quando o app não foi instalado. O binário
  instalado (NSIS/MSI) não foi testado. O plugin não reporta
  cliques no toast depois que ele já foi para a Central de Ações.
  Wayland e outros servidores de notificação também não foram testados.
- No macOS, a concessão de Notificações para a identidade real do
  bundle e a prova de campo continuam com Lucas (§7 de DEVIN.md).
