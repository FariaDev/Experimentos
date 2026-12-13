# Título e barra de janela do SO — B9#3

Comparação entre a fiel Electron v1.5.3 e o porte Tauri em uma janela
lógica de 1100×700, nos dois temas, com o mesmo curso sintético vazio.
O título é lido da janela do SO; não aparece como texto no overlay.

## Linux — prova de campo

Ubuntu 22.04.5 LTS x86_64, WebKitGTK 2.50.4, GTK 3.24.33,
Plasma/KWin 5.24.7 em X11 (display `:0`, monitor virtual VNC 2560×1920,
escala 1×). Não cobre Wayland nem restauração em segundo monitor.

Lançamentos, a partir de `tauri/` (uma janela por vez):

```sh
export DISPLAY=:0 XAUTHORITY="$HOME/.Xauthority"
dbus-run-session -- node scripts/prova-barra-janela.mjs fiel claro "$DESK_153"
dbus-run-session -- node scripts/prova-barra-janela.mjs porte claro "$SUMMA_BIN"
```

Repetir com `escuro`. Os cliques e o arrasto foram feitos com
`xdotool`; `wmctrl -lpG` associou janela, PID e retângulo, e
`xprop` mediu os estados maximizado/minimizado. Os PNGs mostram
a janela antes do gesto e o mesmo retângulo de tela com ≡ aberto.

No porte antes da correção, a faixa não moveu a janela com o
mesmo arrasto que a movia na fiel. O log registrou
`Command plugin:window|start_dragging not allowed by ACL`.
A permissão agora se limita à janela principal no Win/Linux
(arrasto e duplo clique da faixa). Também havia dois botões ≡:
o shim criava o fallback antes de o renderer fiel criar o dele.
Ao sincronizar o overlay, o shim agora remove o fallback se o
botão do renderer já estiver presente. As capturas finais mostram
um único botão ≡.

O resíduo da F4 era da **primeira abertura**, não da troca para
Livre. Em perfil isolado sem matéria (`virgem`, 1200×700), a
fiel publicou `Summa — Livre`, e o porte, `Summa` antes da
correção. Sem matérias, o porte agora inicia e hidrata uma sessão
Livre por trás do assistente, como a fiel. Assim, **Estudar sem
matéria → Abrir PDF** pode importar o arquivo e devolver a Mesa
atualizada sem trocar de aba.

Nos quatro lançamentos com curso, o SO mostrou
`Summa — Curso sintético B9` e, após clique em **Livre**,
`Summa — Livre`. No perfil virgem após a correção, o porte
também mostrou `Summa — Livre`. Nos dois temas, o menu abriu,
o arrasto moveu a janela de (80,80) para (170,158) na fiel e
para (185,170) no porte, minimizar marcou `HIDDEN`, maximizar
marcou `MAXIMIZED_VERT/HORZ`, e restaurar voltou à posição
pós-arrasto e a 1100×700. Clicar no botão fechar terminou os
processos com código 0.

Os oito PNGs estão em [capturas-prova-barra-janela/](capturas-prova-barra-janela/).
Todos medem 1100×700 px. O porte registrou altura de 43 px:
fundo/símbolos `#ffffff/#161616` no claro e
`#161616/#f4f4f4` no escuro. A comparação visual não é
pixel a pixel: a fiel usa os círculos nativos do Electron/GTK
nos controles; o porte usa a legenda HTML, sem círculos.
No escuro o popup é claro em ambos; a largura e as margens
do menu nativo diferem entre os toolkits.

| Par | Fiel (bytes) | Porte (bytes) |
| --- | ---: | ---: |
| Claro, barra | 39 651 | 36 464 |
| Claro, menu | 43 109 | 40 029 |
| Escuro, barra | 39 594 | 16 020 |
| Escuro, menu | 42 733 | 39 368 |

**Suíte Rust no Linux:** em `summa-nativo/fase-1` (`af326bd`),
o teste `rodar_versao_com_prazo_le_a_saida_aparada` falhou porque
`/bin/echo --version` imprime o banner do GNU coreutils. O caminho
é absoluto; não é uma diferença de `PATH`. O teste, restrito a Unix
por `#[cfg(unix)]`, agora usa `/usr/bin/printf` com espaços e quebra
de linha para verificar o mesmo corte de espaços. A suíte local
`cargo test --release` registrou 273 aprovados, 0 falhas e 2 ignorados.
O [CI Linux da base](https://github.com/FariaDev/Experimentos/actions/runs/49159587567/job/151225075482)
passou, mas não executa `cargo test`.

## Windows — prova de campo

Windows Server 2022 Standard x64 (10.0.20348.5622), WebView2
159.0.4402.55, monitor único de 1600×1200 (área útil 1600×1160),
96 DPI (100%). Build MSVC com `npm run tauri build -- --no-bundle`.
Todos os lançamentos usaram perfis isolados e dados sintéticos.

Nos quatro lançamentos com curso, o HWND principal publicou
`Summa — Curso sintético B9` e, depois de um clique em **Livre**,
`Summa — Livre`. O par `virgem` no claro também publicou
`Summa — Livre` ao abrir o assistente, sem trocar de aba nem criar
curso; esse cenário não foi fotografado.

Antes da correção, no porte `virgem`, clicar em fechar não encerrava
o app e os três controles estavam ausentes da árvore de acessibilidade
do Windows. Ao abrir o assistente, o renderer marca os filhos da Mesa
como `inert`, incluindo o overlay que o shim acrescentou ao corpo.
O shim agora remove `inert` somente do overlay. Depois do rebuild,
os três nomes reapareceram na árvore de acessibilidade e o clique em
fechar encerrou o assistente com código 0, mantendo o título
`Summa — Livre` até o fechamento.

Em cada tema e versão, um clique em ≡ abriu o popup, Esc o dispensou
e um arrasto com deslocamento de ponteiro de 105×90 px moveu a janela.
O botão minimizar marcou `IsIconic=true` no HWND original; o clique
no ícone da barra de tarefas trouxe a janela de volta. Maximizar
marcou `IsZoomed=true`, com área cliente de 1600×1160; restaurar
marcou `IsZoomed=false` e devolveu posição e tamanho pós-arrasto.
Fechar pela faixa terminou os quatro processos com código 0.

| Tema e versão | Canto Win32 antes → depois | Canto cliente antes → depois |
| --- | --- | --- |
| Claro, fiel | (72,80) → (156,152) | (80,80) → (164,152) |
| Escuro, fiel | (72,80) → (156,152) | (80,80) → (164,152) |
| Claro, porte | (80,80) → (185,170) | (88,80) → (193,170) |
| Escuro, porte | (80,80) → (185,170) | (88,80) → (193,170) |

`GetWindowRect` inclui as margens invisíveis de redimensionamento
(1116×708 px); os oito [PNGs](capturas-prova-barra-janela/) usam a
área cliente de 1100×700 px, no mesmo recorte antes e depois de abrir
o menu. Todos foram inspecionados visualmente. Ambos mostram um só ≡
e três controles sem uma faixa de título separada. A faixa tem fundo
`#ffffff` no claro e `#161616` no escuro; o porte registrou símbolos
`#161616` / `#f4f4f4` e altura de 43 px. O popup é claro nos dois
temas, com cantos arredondados e mais espaçamento na fiel, retangular
e mais compacto no porte. Os botões nativos do Electron e os botões
HTML do porte não são idênticos.

| Par | Fiel (bytes) | Porte (bytes) |
| --- | ---: | ---: |
| Claro, barra | 26 948 | 23 522 |
| Claro, menu | 33 118 | 25 213 |
| Escuro, barra | 26 965 | 23 654 |
| Escuro, menu | 31 790 | 25 209 |

**Diferenças fora desta fatia:** a fiel mostra «O tutor não atendeu.»
e `spawn EFTYPE` ao tentar executar o fake OpenCode `.mjs` diretamente;
o porte executa o fake via Node e mostra «Conversa 1». No cabeçalho da
Mesa, o porte também mostra o selo `1` em **Caderno** e trunca o nome
do curso, mas o título nativo permanece completo. Esta fatia não muda
o painel de conversa nem o layout das abas; as capturas comprovam os
gestos, não paridade pixel a pixel da tela.

**Limites:** não foram testados outros
DPIs, restauração entre monitores, tutor real, Ambitus ou atualizador.
O log do porte já registrava que a ponte Ambitus não subiu porque
`/dev/urandom` não está disponível no Windows.

**Suítes locais:** Node 685 aprovados (5 ignorados), incluindo a
regressão do overlay durante o assistente, fidelidade 673
arquivos, sintaxe 285 arquivos, três verificadores de paridade, Tear
200/200 e `ALL PROOFS CHECK` (77 módulos, 75 artefatos). Em Rust,
`cargo test --release` na árvore de código inalterada (`d01c6f0`)
teve 256 aprovados, 13 falhas e 2 ignorados; os cinco testes de
`barra_titulo` passaram. As falhas foram em outros módulos, incluindo
dependências de `/dev/urandom`, caminhos POSIX e a fixture de socket
HTTP (`WouldBlock`). As 13 falhas são preexistentes à correção
do assistente e ficam fora desta fatia; o CI Windows não executa
`cargo test`. Os harnesses de janela e atualização que exigem
Swift/`.app` não foram rodados neste Windows.

### Reprodução no Windows

Executar em um desktop Windows interativo (MSVC e WebView2 instalados),
de preferência a 100% de escala. No PowerShell, a partir da raiz de
`Experimentos`, com a tag `v1.5.3` disponível num clone somente leitura
de `FariaDev/summa` ao lado do repo:

```powershell
$summa = (Resolve-Path ../summa).Path
$base = Join-Path (Split-Path $PWD.Path) "barra-fiel-v153"
$archive = "$base.tar"
git -C $summa archive --output=$archive v1.5.3 desk
New-Item -ItemType Directory -Path $base
tar -xf $archive -C $base
$desk = Join-Path $base 'desk'
npm.cmd --prefix $desk ci
node (Join-Path $desk 'node_modules/electron/install.js')
Set-Location summa-nativo/tauri
npm.cmd ci
npm.cmd run tauri build -- --no-bundle
$porte = (Resolve-Path ./src-tauri/target/release/summa-nativo-tauri.exe).Path
```

Rodar uma linha por vez; terminar cada processo fechando a janela pelo
controle da faixa (se a janela não responder, registrar a falha antes
de encerrar o processo):

```powershell
node scripts/prova-barra-janela.mjs fiel claro $desk
node scripts/prova-barra-janela.mjs porte claro $porte
node scripts/prova-barra-janela.mjs fiel escuro $desk
node scripts/prova-barra-janela.mjs porte escuro $porte
```

Para o resíduo F4, repita um par com `virgem` depois do último
argumento. Aguarde o assistente e leia apenas `MainWindowTitle`
(esperado `Summa — Livre`); não fotografe nesse cenário sem curso.

Em outro PowerShell, leia o PID impresso pelo script:

```powershell
$summaPid = [int](Read-Host 'PID impresso pelo script')
Get-Process -Id $summaPid | Select-Object Id, MainWindowTitle, MainWindowHandle
```

Para medir posição/tamanho e confirmar minimizar/maximizar/restaurar
sem inferir o resultado pela aparência, execute uma vez no mesmo shell:

```powershell
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class BarraB9 {
  [StructLayout(LayoutKind.Sequential)] public struct Rect { public int L, T, R, B; }
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr window, out Rect rect);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr window);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr window);
}
'@
function Estado-Barra {
  $r = New-Object 'BarraB9+Rect'
  if (-not [BarraB9]::GetWindowRect($hwnd, [ref]$r)) { throw 'Janela ausente' }
  [pscustomobject]@{
    X = $r.L; Y = $r.T; Largura = $r.R - $r.L; Altura = $r.B - $r.T
    Maximizada = [BarraB9]::IsZoomed($hwnd); Minimizada = [BarraB9]::IsIconic($hwnd)
  }
}
$hwnd = (Get-Process -Id $summaPid).MainWindowHandle
Estado-Barra
```

Atualize `$summaPid` e `$hwnd` a cada lançamento, mas mantenha o
HWND original durante a minimização: no porte, `MainWindowHandle`
pode passar a apontar para uma janela auxiliar sem título. Não
repita o `Add-Type` na mesma sessão.

1. Antes de qualquer foto, exija `Curso sintético B9` no título nativo
   desse PID. Com a moldura do SO ausente, capture apenas a janela.
2. Clique em ≡; capture o menu aberto no mesmo recorte. Dispense o
   menu com Esc; arraste um trecho vazio da faixa e compare o
   canto superior esquerdo em `Estado-Barra` antes e depois do gesto.
3. Clique em **Livre** e leia novamente `MainWindowTitle`, no mesmo
   PID. Registre o texto exato. Execute minimizar (reative pela barra
   de tarefas), maximizar, restaurar e fechar pelos botões da faixa.
4. Grave os PNGs em `capturas-prova-barra-janela/` como
   `windows-{fiel,porte}-{claro,escuro}[-menu].png`. Compare dimensões
   e bytes; registre versão do Windows, escala, os títulos observados
   e quais gestos funcionaram. Não use dados reais, nem a chave real
   de assinatura. A prova de segundo monitor não faz parte destes
   passos.
