# Base da fase 2 — Windows

**Status: parcial.** Abertura e memória inicial medidas em dez rodadas
pareadas. Sem série comparável de trocas de tela nem memória após navegar:
o WebView2 do executável release não disponibilizou o CDP nos pilotos.
Nenhuma alteração no app ou nos critérios de paridade.

## Ambiente e executáveis

- Windows Server 2022 Standard, build 20348, VM cloud-hypervisor x64,
  Intel Xeon Platinum 8559C, 8 vCPU, 32 GiB, tela 1600 × 1200 px.
- Node 24.22.2, npm 11.19.1. A imagem inicial não tinha Rust, MSVC/SDK nem
  WebView2 detectável. Foram instalados Rust 1.100.1, Visual Studio 2022 Build
  Tools 17.14.47 (MSVC 14.44.35207, SDK 10.0.26100.0) e WebView2 Evergreen
  159.0.4402.72.
- Electron: instalador oficial `Summa-Setup-1.5.3.exe` de
  [v1.5.3](https://github.com/FariaDev/summa/releases/tag/v1.5.3), Electron
  45.6.1. SHA-256 do instalador:
  `423c2f49d5a94251f6bbb5fabcd472b628463750f96235a8ef02d0c62b2b5488`.
- Tauri: `fd7790e5a38ffacbb1bd07a22828a9bff5834b37`
  (topo de `summa-nativo/fase-1` no fetch), `npm ci` e
  `npm.cmd run tauri -- build --no-bundle` no PowerShell de desenvolvedor do
  VS. A primeira tentativa durante o provisionamento falhou com
  `LINK : fatal error LNK1181: cannot open input file 'kernel32.lib'`;
  a segunda concluiu o perfil **release** otimizado em 2m41s. Sem instalador
  Tauri e sem assinatura nesta medição.

## Método e resultados

O [coletor](../bench-windows/medir.mjs) usa o isolamento de captura do
repositório, a mesma matéria sintética vazia e tutor fake, tema claro,
janela solicitada de 1280 × 800, um aquecimento e dez relançamentos por app,
em ordem intercalada (A/B, B/A). Perfis novos para cada processo, caches do
sistema não expurgados: não é partida a frio estrita. A largura e altura
efetivas em CSS e o DPR são registrados em cada execução para conferir a
igualdade (retângulo cliente no modo nativo; viewport CSS no modo CDP).
Não há PDFs, conversa, dados de usuário ou GeoGebra.

No modo `BENCH_NATIVE_ONLY=1`, o monitor nativo é inicializado antes de
lançar o app. A abertura vai até detectar a janela visível e não minimizada,
com o nome da matéria sintética no título. A sondagem é a cada ~15 ms,
mais o custo da chamada: não mede a composição do primeiro frame. A memória
é a soma de `Win32_PerfRawData_PerfProc_Process.WorkingSetPrivate` por PID
da árvore via CIM, 10 s após a detecção. É memória residente privada, não
RSS nem commit, e inclui os auxiliares na árvore, inclusive o tutor
sintético. Nenhum app foi instrumentado com CDP nesse modo.

[CSV bruto](../bench-windows/amostras-nativas.csv): 22 lançamentos;
zero incompletos; todas as janelas com área cliente de 1280 × 800 e
DPR 1. A rodada 0 de cada app é aquecimento e fica fora da tabela. P90
por interpolação linear (tipo 7).

| Métrica | Aplicativo | n | Mediana | P90 | Mín. | Máx. |
|---|---|---:|---:|---:|---:|---:|
| Abertura (ms) | Electron 1.5.3 | 10 | 1.288,0 | 1.338,0 | 1.234,0 | 1.356,0 |
| Abertura (ms) | Tauri release | 10 | 2.307,5 | 2.485,8 | 2.042,0 | 2.637,0 |
| Memória inicial (MiB) | Electron 1.5.3 | 10 | 205,449 | 249,841 | 202,832 | 624,301 |
| Memória inicial (MiB) | Tauri release | 10 | 172,206 | 174,527 | 171,070 | 174,773 |

O Tauri levou cerca de 1,02 s a mais na mediana para atingir o título
sintético visível. Na memória, a rodada 4 do Electron registrou 95 PIDs
e 624,301 MiB, contra 7 PIDs nas demais. O CSV não guarda a lista de
PIDs; não foi possível saber se foi atividade transitória ou associação
indevida por reutilização de PID no snapshot. O valor foi mantido. Sem
esse par (n=9), a memória do Electron fica em mediana 205,363 MiB
(p90 206,725; mín.–máx. 202,832–208,234) e a do Tauri em 172,395 MiB
(p90 174,555; mín.–máx. 171,070–174,773). O Tauri teve 9 PIDs em todas
as amostras (6 processos WebView2). O p90 do Electron com n=10 é sensível
à amostra anômala.

Para reproduzir na raiz, com os caminhos dos executáveis em `$electron`
e `$tauri` e `$destino` uma pasta ainda inexistente:

```powershell
$env:BENCH_NATIVE_ONLY = '1'
node devin/bench-windows/medir.mjs $electron $tauri $destino 10
```

## Evidência dos pilotos e pendências

- **Electron/CDP:** CDP em loopback encontrou o renderer; nele havia abas
  renderizadas, a matéria sintética estava presente e `summa:interactive`
  havia sido registrada. A página reportou `visibilityState: hidden` e não
  registrou `summa:first-paint`; por isso não foi contado como pintura.
  A habilitação experimental de flags de oclusão também não produziu
  amostra válida. O fake `.mjs` direto falhou com `spawn EFTYPE` no Electron;
  foi substituído no coletor por um lançador `.cmd`, sem editar a aplicação.
  Após fechar a janela de sistema “Shutdown Event Tracker”, um piloto
  registrou abertura pela marca da página (1.461,6 ms), memória inicial
  (234,926 MiB, 8 processos) e as trocas para Livros (33,6 ms), Caderno
  (88,6 ms) e Livre (183,2 ms). A volta à Mesa não completou o piloto.
  Os [dados do piloto](../bench-windows/piloto-cdp-electron.csv) não entram
  na série nativa nem sustentam uma comparação de telas.
- **Tauri/CDP:** o WebView2 Evergreen e o runtime fixo 155.0.4283.62, inclusive
  com uma política temporária só para o executável de teste, terminaram com
  `no application page over loopback CDP`. No piloto com runtime fixo foram
  observados a janela sintética e os processos WebView2; o processo principal
  do WebView2 não continha a flag de porta. A política foi removida e não foi
  usada na série nativa.
- **Faltou medir:** trocas de tela em série (clique DOM até o marcador de
  destino visível + dois `requestAnimationFrame`, no relógio
  `performance.now()`) e memória 10 s após visitar Livros, Caderno, Livre,
  Mesa, Plano e Ajustes. Não houve capturas publicáveis.
- **Limpeza:** o módulo comum avisou que o verificador `lsof/ps` não está
  disponível no Windows. O coletor encerrou a árvore por PID com
  `taskkill /T /F`; a consulta CIM pós-série não encontrou processos do
  cenário nem do fake.
- **Precedentes:** [método da fase 0](../../summa-nativo/medidas/METODO.md),
  [resultados](../../summa-nativo/medidas/RESULTADOS.md) e scripts da mesma
  pasta são medições de PDF e da abertura no macOS, com ferramentas e
  contadores diferentes. Não foram reaproveitados como números do Windows.
  [DEVIN §5](../../summa-nativo/fase-1/DEVIN.md) dá as regras de perfil,
  semente e janela; ESTADO/PARIDADE não definem um benchmark Windows pareado
  de abertura, memória e troca de tela.
