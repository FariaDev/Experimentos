# Base da fase 2 — Windows

**Status: parcial.** Os pilotos por CDP não produziram uma série comparável de
trocas de tela. O coletor passou a usar uma sonda nativa para medir abertura e
memória inicial nos dois executáveis, sem depender de CDP. Nenhuma alteração
no app ou nos critérios de paridade.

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

## Protocolo preparado

O [coletor](../bench-windows/medir.mjs) usa o isolamento de captura do
repositório, a mesma matéria sintética vazia e tutor fake, tema claro,
janela solicitada de 1280 × 800, um aquecimento e dez relançamentos por app,
em ordem intercalada (A/B, B/A). Perfis novos para cada processo, caches do
sistema não expurgados: não é partida a frio estrita. A largura e altura
efetivas em CSS e o DPR são registrados em cada execução para conferir a
igualdade (retângulo cliente no modo nativo; viewport CSS no modo CDP).
Não há PDFs, conversa, dados de usuário ou GeoGebra.

| Métrica | Critério de coleta | Electron 1.5.3 | Tauri release |
|---|---|---|---|
| Abertura | Relógio imediatamente antes do lançamento até detectar a janela nativa visível e não minimizada, com o nome da matéria sintética no título | série em andamento | série em andamento |
| Memória inicial | 10 s após detectar a abertura, somar `WorkingSetPrivate` (MiB) por PID da árvore via CIM/PerfProc | série em andamento | série em andamento |
| Troca de tela | `performance.now()` antes do clique DOM até o marcador de destino visível + dois `requestAnimationFrame`, sem incluir a abertura dos menus de acesso | n=0 | n=0 |
| Memória após telas | Mesmo contador e árvore (inclui filhos `msedgewebview2.exe` no Tauri), 10 s depois de Livros → Caderno → Livre → Mesa → Plano → Ajustes | n=0 | n=0 |

No modo `BENCH_NATIVE_ONLY=1`, o monitor nativo é inicializado antes de
lançar o app. A sondagem é a cada ~15 ms, mais o custo da chamada; mede
uma janela identificável, não a hora exata de composição do primeiro frame.
Não há sessão CDP nem em Electron nem em Tauri nesse modo. A contagem é a
memória residente privada, não RSS, commit ou memória total do SO. Inclui
os processos auxiliares na árvore, inclusive o tutor sintético. Não houve
capturas publicáveis.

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
  usada na série nativa. Trocas de tela e memória pós-telas ficam sem comparação.
- **Precedentes:** [método da fase 0](../../summa-nativo/medidas/METODO.md),
  [resultados](../../summa-nativo/medidas/RESULTADOS.md) e scripts da mesma
  pasta são medições de PDF e da abertura no macOS, com ferramentas e
  contadores diferentes. Não foram reaproveitados como números do Windows.
  [DEVIN §5](../../summa-nativo/fase-1/DEVIN.md) dá as regras de perfil,
  semente e janela; ESTADO/PARIDADE não definem um benchmark Windows pareado
  de abertura, memória e troca de tela.
