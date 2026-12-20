# Base da fase 2 — Windows

**Status: parcial.** Abertura e memória inicial medidas em dez rodadas
pareadas. No roteiro sem Livre, o Tauri release tem dez rodadas com
trocas validadas e memória após o roteiro. O Electron 1.5.3
não teve amostra visual validada por CDP. Faltam todas as trocas
envolvendo Livre, a memória após visitar todas as telas e a comparação
pareada da navegação. Nenhuma alteração no app ou nos critérios de paridade.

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
por interpolação linear (tipo 7). As duas métricas do Tauri nesta série
usaram WebView2 Evergreen **159.0.4402.72**.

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

## Sonda visual de navegação (release)

No Tauri, a [sonda visual](../bench-windows/visual.ps1) usa UI Automation
para localizar os controles e envia um clique do Windows ao centro do
controle. Nas tentativas mais recentes do Electron, o
[coletor](../bench-windows/medir.mjs) abre uma porta CDP em loopback e
dispara `Runtime.evaluate` → `element.click()` nos mesmos controles, sem
UI Automation. O `Stopwatch` começa imediatamente antes de injetar o
clique do Windows ou enviar a solicitação ao processo que opera CDP.
O mesmo código, em ambos os casos, confirma uma mudança estável do
conteúdo visível da janela em primeiro plano. O tempo do Electron
incluiria a entrega local por CDP; a confirmação do DOM é posterior
à captura e não define o fim da medição. A
sonda captura a área cliente (1280 × 800, DPR 1) e a reduz a 160 × 100 para
comparar os pixels; um pixel difere se algum canal variar em mais de 20
níveis. Para encerrar, exige três comparações consecutivas com pelo menos
0,5% dos pixels diferentes da referência pré-clique e no máximo 0,1%
diferente da captura anterior. Entre capturas há uma espera solicitada de
15 ms, além do custo de captura/composição e do agendamento do Windows.
Os tempos incluem essa confirmação; não equivalem ao primeiro frame nem
aos tempos do piloto CDP.

O roteiro completo tenta cobrir os 12 pares orientados das quatro abas
(Mesa, Livros, Caderno, Livre), abrir e fechar Plano a partir da Mesa e abrir Ajustes a
partir do menu de Configurações. A abertura do menu não entra no tempo de
Ajustes. A memória é lida por CIM 10 s após o roteiro, com Ajustes aberto,
usando o mesmo contador da série de abertura. A árvore agora também
exclui candidatos criados antes do processo pai observado no snapshot,
uma proteção contra reutilização de PID. A versão do WebView2 é lida do
executável dos filhos em execução. Após a descoberta abaixo, a sonda
também exige que a aba de origem e a de destino estejam selecionadas
(UI Automation no Tauri, DOM no Electron); Plano e Ajustes precisam
aparecer na árvore de acessibilidade ou no DOM. Essa confirmação não
entra no relógio; se falhar, a rodada não é aceita.

### Série final de navegação (subconjunto sem Livre)

[CSV Tauri validado](../bench-windows/amostras-visuais-tauri-sem-livre.csv):
11 lançamentos, oito transições e uma leitura de memória por lançamento,
zero incompletos. A rodada 0 é aquecimento e fica fora da tabela. Todas
as amostras Tauri abaixo usaram WebView2 Evergreen **159.0.4402.72**;
não houve política, build debug ou runtime fixo. P90 por interpolação
linear (tipo 7).

| Transição ou métrica | Electron n | Tauri n | Mediana Tauri | P90 Tauri | Mín.–máx. Tauri |
|---|---:|---:|---:|---:|---:|
| Mesa → Livros (ms) | 0 | 10 | 243,1 | 265,9 | 242,3–322,4 |
| Livros → Caderno (ms) | 0 | 10 | 416,8 | 430,8 | 400,4–497,6 |
| Caderno → Livros (ms) | 0 | 10 | 150,2 | 152,4 | 148,9–165,2 |
| Livros → Mesa (ms) | 0 | 10 | 283,5 | 300,3 | 283,0–304,7 |
| Mesa → Caderno (ms) | 0 | 10 | 217,0 | 234,6 | 216,4–250,7 |
| Caderno → Mesa (ms) | 0 | 10 | 150,5 | 151,3 | 149,2–152,3 |
| Mesa → Plano (ms) | 0 | 10 | 216,0 | 227,0 | 200,3–233,8 |
| Mesa → Ajustes (ms) | 0 | 10 | 290,7 | 326,8 | 156,0–431,7 |
| Memória após roteiro **sem Livre** (MiB) | 0 | 10 | 173,569 | 175,380 | 170,352–175,391 |
| Seis transições de/para Livre e memória após o roteiro completo | 0 | 0 | — | — | — |

Não há mediana ou P90 visual do Electron nesta série.

### Por que Livre → Mesa foi invalidada

Os 1.965,3 ms do piloto eram **um falso positivo do critério visual,
não tempo de troca de aba**. A [repetição diagnóstica sem validação de
destino](../bench-windows/diagnostico-tauri-sem-validacao.csv) detectou
novamente uma mudança perto de 2 s. Em uma repetição com capturas ao
longo da troca, os quadros reduzidos de 0, 250, 750 e 1.517 ms eram
idênticos. Aos 2.117 ms, a única diferença na imagem de 160 × 100
estava na área do aviso (x=129…159, y=66…72): [antes](../bench-windows/tauri-livre-mesa-toast-antes.png)
e [depois](../bench-windows/tauri-livre-mesa-toast-depois.png). O probe
estava cronometrando o desaparecimento do aviso.

Com confirmação da aba selecionada, a primeira tentativa de entrar
na Livre (Caderno → Livre) falhou em dois lançamentos. O
[quadro em resolução original](../bench-windows/tauri-livre-destino-nao-atingido.png)
mostra a Mesa ainda selecionada e o aviso **“caminho nativo da sessão
inválido”**. O caminho de código é `selectTab` → `switchCourse` →
`trocarCursoLivre` → `livreSessoes.garantirAtivo`; a mensagem vem da
validação de `nativePath` em `caminhoNativoLivre`. O valor recusado
não foi capturado: o validador aceita prefixo absoluto `/`, mas não é
possível afirmar só pelo aviso que recebeu caminho absoluto do Windows.
Nenhuma troca envolvendo Livre nem memória do roteiro completo foi
aceita da rodada sem validação.

**Electron por CDP:** três pilotos não conseguiram validar sequer a
primeira troca, Mesa → Livros. Nos dois pilotos instrumentados, o DOM
confirmou Livros selecionada após o clique; a sonda registrou 146 e 141
capturas, respectivamente, sem nenhuma mudança de pixels. As PNGs
reduzidas do último antes/depois eram idênticas (mesmo SHA-256) e uma
[captura adicional por `PrintWindow`](../bench-windows/electron-cdp-janela-sem-pintura.png)
também mostra apenas a moldura com a área sem conteúdo, mesmo após
`Page.bringToFront`. Isso verifica o resultado do clique no DOM e a
ausência de mudança na janela capturada, mas não identifica o motivo da
ausência de pintura. Não substituí a métrica visual por um tempo de DOM.

### Pilotos anteriores (exploratórios, não validados)

Dados: [Electron](../bench-windows/piloto-visual-electron.csv) e
[Tauri](../bench-windows/piloto-visual-tauri.csv). São saídas isoladas
da sonda antiga, sem confirmação de destino, e não entram na série final
ou numa comparação entre apps.
O piloto Tauri usou WebView2 Evergreen **159.0.4402.72**; nenhum número
foi coletado em debug nem com WebView2 fixo.

Para repetir a série Tauri sem Livre no console interativo, sem sobrepor
outras janelas, com as mesmas variáveis da seção anterior:

```powershell
Remove-Item Env:BENCH_NATIVE_ONLY -ErrorAction SilentlyContinue
$env:BENCH_VISUAL = '1'
$env:BENCH_VISUAL_SEM_LIVRE = '1'
node devin/bench-windows/medir.mjs '-' $tauri $destino 10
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
  usada na série nativa. Na retomada, a página oficial de download oferecia
  Fixed Version 155.x a 159.x, não 149.x; as entradas 149.x do Update Catalog
  eram atualizações do runtime, não o pacote Fixed Version. Não foi aplicado
  novo override: as chaves `BrowserExecutableFolder` estavam ausentes em
  HKLM e HKCU.
- **Tentativa anterior com UI Automation no Electron:** o piloto chegou a todos os destinos,
  mas em três outras execuções a primeira aba de destino não veio da árvore
  UI Automation: `UI Automation control not found: troca_mesa_livros`. A
  repetição com espera de até 5 s e solicitação de acessibilidade no renderer
  também falhou no Electron. O primeiro teste Tauri falhou ao capturar a
  janela em primeiro plano; o piloto Tauri isolado completou após explicitar
  o foco nativo. A causa da ausência intermitente da aba no Electron não foi
  isolada; uma captura da janela e uma leitura da árvore no instante da falha
  ajudariam a distinguir um estado de UI diferente de ausência do controle
  no provedor de acessibilidade. Não houve teste na build debug.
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
