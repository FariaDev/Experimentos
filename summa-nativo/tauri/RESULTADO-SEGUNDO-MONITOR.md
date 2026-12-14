# Segundo monitor virtual — item 11 / B9#2

Prova de campo de 14/12/2026: Ubuntu 22.04.5 LTS
x86_64, Openbox/X11, Xvnc 1.12.0, GTK 3.24.33 e WebKitGTK 2.50.4.
Binários Tauri release gerados com `npm run tauri build -- --no-bundle`:
base `e27d049` (MD5 `dea77806db406800132e27132ebd7951`) e correção
desta fatia (SHA-256
`6810100522e2249722f020ceb96822cb17bb9994842e9ac2b6ebd2b69bef51dc`).
Fiel v1.5.3, `c9f15cf`, Electron 45.6.1, extraída somente para leitura.

## O que foi exercitado

Em um servidor Xvnc separado, o cliente VNC ligou a segunda saída
com `SetDesktopSize`. O XRandR retornou duas saídas ativas de
1600×1000 a 96 DPI: `VNC-0` primária em +0+0, `VNC-1` em +1600+0.
O GDK também enumerou as duas saídas. Declarar dois monitores por
`xrandr --setmonitor` sobre uma só saída não serviu: o GDK continuou a
enxergar um monitor. Os testes do app usaram as duas saídas do Xvnc.

Para repetir, comece só com a primeira saída. Use o isolamento e a
semente de curso de `scripts/prova-barra-janela.mjs`; reutilize o
**mesmo** perfil sintético para as reaberturas, sem resemeá-lo.
Semeie `bounds` em (120,100), 1100×700, em `estado.json` no porte
e `desk.json` na fiel. Abra, ligue a segunda saída e mova/redimensione
a janela via gerenciador X11:

```sh
xrandr --listactivemonitors
wmctrl -lp
wmctrl -ir "$WID" -e 0,1800,140,1120,720
xwininfo -id "$WID"
```

Feche pelo × da barra, espere o processo sair normalmente e reabra.
Meça o novo ID com `xwininfo`. Após fechar novamente, desligue a
segunda saída e faça mais uma reabertura. Todos os ensaios usaram
`isolamento-captura.mjs`, HOME e runtime próprios, o marcador
“Curso sintético B9” conferido no disco e no título, e nenhum dado real.
Não edite os arquivos do perfil entre o fechamento e a reabertura.

## Medidas e capturas

Retângulos em px, `(x,y) largura×altura`. Mesmas medidas nos temas claro
e escuro:

| App | Inicial (monitor 1) | Movida (monitor 2) | Reaberta (monitor 2 ligado) | Reaberta (monitor 2 desligado) |
| --- | --- | --- | --- | --- |
| Tauri base | (120,100) 1100×700 | (1800,140) 1120×720 | (1620,20) 1100×700, monitor 2 | (20,20) 1100×700, monitor 1 |
| Tauri corrigido | (120,100) 1100×700 | (1800,140) 1120×720 | **(1800,140) 1120×720, monitor 2** | **(20,20) 1120×720, monitor 1** |
| Electron 1.5.3 | (120,100) 1100×700 | (1800,140) 1120×720 | (120,100) 1100×700, monitor 1 | (120,100) 1100×700, monitor 1 |

Capturas sem recorte nem redimensionamento: as duas saídas lado
a lado (3200×1000), ou só a primária após desligar a segunda (1600×1000).

| Tema | Antes: base reaberta | Depois: corrigido reaberto | Corrigido sem monitor 2 |
| --- | --- | --- | --- |
| Claro | [base](capturas-prova-monitor-virtual/base-claro-reaberta.png) | [corrigido](capturas-prova-monitor-virtual/corrigido-claro-reaberta.png) | [primária](capturas-prova-monitor-virtual/corrigido-claro-desconectado.png) |
| Escuro | [base](capturas-prova-monitor-virtual/base-escuro-reaberta.png) | [corrigido](capturas-prova-monitor-virtual/corrigido-escuro-reaberta.png) | [primária](capturas-prova-monitor-virtual/corrigido-escuro-desconectado.png) |

As [capturas da 1.5.3 na rodada inicial](https://github.com/FariaDev/Experimentos/tree/a82ae3b5ac42dd79e8a0371890cc20e6a2415694/summa-nativo/tauri/capturas-prova-monitor-virtual)
ficam no histórico.

## Causa e correção

Na base, o host atualizava o espelho `janela-limites.json` ao mover ou
redimensionar. O flush chegava à UI, mas, sem save de layout pendente,
não disparava nova gravação. Na reabertura, `colocar_janela` dava
prioridade a `estado.json`, que ainda tinha os bounds iniciais, e
aplicava o offset de 20 px com o tamanho antigo na segunda saída:

```text
bounds salvos: {"x":120,"y":100,"width":1100,"height":700}
espelho salvos: {"x":1800.0,"y":140.0,"width":1120.0,"height":720.0}
[casca-janela] monitores=2 fichas=[(None, true, 0, 0), (None, false, 1600, 0)] alvo=Some(1)
[casca-janela] colocada x=1620 y=20 w=1100 h=700 guardados=true fonte=estado
```

O fechamento normal agora grava os bounds lógicos em `estado.json`
depois do flush e antes de destruir a janela ou sair pelo menu, sem
depender de um save da UI. A escrita atômica preserva as outras chaves
do estado e não altera a política de colocação no boot. Logs do
binário corrigido, iguais nos dois temas:

```text
bounds salvos: {"x":1800,"y":140,"width":1120,"height":720}
[casca-janela] colocada x=1800 y=140 w=1120 h=720 guardados=true fonte=estado
[casca-janela] colocada x=20 y=20 w=1120 h=720 guardados=true fonte=estado
```

O roteiro de campo falhou na base e passou nos dois temas no binário
corrigido, sem editar o perfil entre partidas. O teste Node de
fechamento também falhou antes da correção e passou depois. A
regressão Rust verifica a leitura dos bounds novos e a preservação
do layout no disco. Para rodá-la de `summa-nativo/tauri/`:

```sh
cargo test --release --manifest-path src-tauri/Cargo.toml fechamento_atualiza_bounds_obsoletos_sem_regravar_o_layout_da_ui
```

**Veredito:** B9#2 `[x]` no Linux/X11 com dois displays virtuais.
A retenção é uma correção deliberada de falha também observada na
1.5.3. Não foram ensaiados Wayland, outros DPIs, monitores físicos
ou multimonitor no Windows/macOS. Não altera o resultado do B9#3.
