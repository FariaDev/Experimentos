# Segundo monitor virtual — item 11 / B9#2

Prova de campo de 14/12/2026 no head `e27d049`: Ubuntu 22.04.5 LTS
x86_64, Openbox/X11, Xvnc 1.12.0, GTK 3.24.33 e WebKitGTK 2.50.4.
Binário Tauri release de `npm run tauri build -- --no-bundle`, MD5
`dea77806db406800132e27132ebd7951`; fiel v1.5.3, `c9f15cf`,
Electron 45.6.1, extraída somente para leitura.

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
segunda saída e faça mais uma reabertura. Os quatro ensaios usaram
`isolamento-captura.mjs`, HOME e runtime próprios, o marcador
“Curso sintético B9” conferido no disco e no título, e nenhum dado real.

## Medidas e capturas

Retângulos em px, `(x,y) largura×altura`. Mesmas medidas nos temas claro
e escuro:

| App | Inicial (monitor 1) | Movida (monitor 2) | Reaberta (monitor 2 ligado) | Reaberta (monitor 2 desligado) |
| --- | --- | --- | --- | --- |
| Tauri | (120,100) 1100×700 | (1800,140) 1120×720 | (1620,20) 1100×700, monitor 2 | (20,20) 1100×700, monitor 1 |
| Electron 1.5.3 | (120,100) 1100×700 | (1800,140) 1120×720 | (120,100) 1100×700, monitor 1 | (120,100) 1100×700, monitor 1 |

As capturas mostram as duas saídas, à esquerda e à direita, sem
recorte ou redimensionamento (3200×1000):

| App | Claro | Escuro |
| --- | --- | --- |
| Tauri | [antes de fechar](capturas-prova-monitor-virtual/porte-claro-antes.png) → [reaberta](capturas-prova-monitor-virtual/porte-claro-reaberta.png) | [antes de fechar](capturas-prova-monitor-virtual/porte-escuro-antes.png) → [reaberta](capturas-prova-monitor-virtual/porte-escuro-reaberta.png) |
| Electron | [antes de fechar](capturas-prova-monitor-virtual/fiel-claro-antes.png) → [reaberta](capturas-prova-monitor-virtual/fiel-claro-reaberta.png) | [antes de fechar](capturas-prova-monitor-virtual/fiel-escuro-antes.png) → [reaberta](capturas-prova-monitor-virtual/fiel-escuro-reaberta.png) |

## Diagnóstico e controle

O porte detectou as duas saídas e selecionou corretamente a segunda
(`alvo=Some(1)`). Ao fechar, o espelho `janela-limites.json` tinha a
geometria nova; `estado.json` ainda tinha os bounds iniciais:

```text
bounds salvos: {"x":120,"y":100,"width":1100,"height":700}
espelho salvos: {"x":1800.0,"y":140.0,"width":1120.0,"height":720.0}
[casca-janela] monitores=2 fichas=[(None, true, 0, 0), (None, false, 1600, 0)] alvo=Some(1)
[casca-janela] colocada x=1620 y=20 w=1100 h=700 guardados=true fonte=estado
```

`guardar_limites_atualizados` grava o espelho quando a janela se move
ou muda de tamanho. Neste fechamento o flush chegou à UI, mas não
houve um novo save de layout; o flush do renderer só dispara um novo
save quando há um debounce pendente. No boot, `colocar_janela` dá
prioridade a `estado.json`. O retângulo antigo não é visível no
monitor escolhido, então o porte aplica o offset de 20 px com o
tamanho antigo.

Controle separado, não contado como aprovação: no claro, após fechar,
copiamos só os bounds medidos do espelho para o `estado.json`
sintético. O mesmo binário voltou exatamente para (1800,140),
1120×720; com a saída 2 desligada, voltou para (20,20), 1120×720.
Isso descarta a hipótese de que o WM ou o tamanho da área útil
impediam a restauração exata. Na fiel, o `desk.json` ficou com os
bounds iniciais; a causa da seleção do monitor na fiel não foi isolada.

**Veredito:** o porte reabre na saída correta e não perde a janela
fora da tela, mas não mantém a posição e o tamanho movidos. O aceite
completo segue `[~]`. A fiel também não passa no mesmo cenário; não
foi feita alteração de produção. Cabe ao Lucas decidir se corrigir
a retenção da geometria nesta fase pode divergir da fiel. O ensaio
não cobre Wayland, diferentes DPIs, Windows, CoreGraphics ou monitores
físicos; não altera o resultado anterior do overlay B9#3.
