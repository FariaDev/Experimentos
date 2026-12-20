# Base da fase 2 no Windows — rodada 2

**Parcial: série pareada completa, perfil padrão do porte ainda
bloqueado.** Foram dez pares com todas as 14 trocas por app, seis delas
envolvendo Livre, e memória pós-roteiro mediana de **216,168 MiB na
1.5.3** e **197,445 MiB no porte**. O porte só completou o roteiro com
uma grafia alternativa do caminho do perfil isolado; o perfil padrão
ainda falha ao entrar na Livre. Nenhuma alteração no produto nem em
PARIDADE.md.

Base do porte: `6384810d4ce092569d96d52cf860602cc15726dd`
(`summa-nativo/fase-1`). Referência: instalador oficial Windows de
[Summa 1.5.3](https://github.com/FariaDev/summa/releases/tag/v1.5.3), com
SHA-256 `423c2f49d5a94251f6bbb5fabcd472b628463750f96235a8ef02d0c62b2b5488`.
Windows Server 2022 build 20348, 8 vCPU, Node 24.22.2,
WebView2 Evergreen 159.0.4402.72.

As medições de abertura e memória inicial continuam sendo as da
[primeira rodada](https://github.com/FariaDev/Experimentos/blob/devin/base-fase2-windows/devin/relatorios/base-fase2-windows.md);
não são substitutos para as leituras pós-roteiro.

Reutilizei o [coletor](../bench-windows/medir.mjs) e a
[sonda visual](../bench-windows/visual.ps1) da
[primeira rodada](https://github.com/FariaDev/Experimentos/blob/devin/base-fase2-windows/devin/relatorios/base-fase2-windows.md):
tema claro, área cliente 1280 × 800, DPR 1, perfis novos com matéria
sintética vazia e tutor fake. A sonda cronometra a mudança estável dos
pixels em primeiro plano (três comparações seguidas com pelo menos 0,5%
dos pixels diferentes do quadro anterior ao clique e no máximo 0,1%
diferente do quadro precedente; capturas reduzidas a 160 × 100, limiar
de 20 níveis por canal). Depois, exige a confirmação do destino pela UI
Automation no porte ou pelo DOM na 1.5.3. A memória é a soma de
`Win32_PerfRawData_PerfProc_Process.WorkingSetPrivate` da árvore de
processos, lida 10 segundos depois do roteiro, com Ajustes aberto.

## Pilotos

- Electron via CDP: um piloto passou pelas verificações de Mesa → Livros e
  Livros → Caderno, mas `Runtime.evaluate` expirou em Caderno → Livre.
  A rodada não foi aceita. Em outro, Livros ficou selecionada no DOM mas
  133 capturas não registraram nenhuma mudança de pixels (fração máxima
  0,00000), e o quadro de `PrintWindow` mostrou só a moldura. O piloto por
  UI Automation não expôs o estado de seleção da Mesa. Um teste adicional
  com captura CDP antes da sonda desenhou a Mesa, mas não resolveu a
  leitura da troca: 128 quadros, nenhuma mudança, Livros selecionada no DOM.
- Tauri: `npm ci` instalou 45 pacotes. `npm.cmd run tauri -- build --no-bundle`,
  com MSVC/SDK carregados pelo PowerShell de desenvolvedor do VS, concluiu o
  perfil **release** otimizado em 3m29s. Sem instalador nem assinatura.
- **Porte, perfil padrão:** a sonda rejeitou Caderno → Livre
  (`UI Automation tab is not selected: livre`), e
  [a captura da janela](../bench-windows/rodada-2-tauri-livre-bloqueada.png)
  mostra a Mesa ativa e o aviso “caminho nativo da sessão inválido”.
  O diretório isolado continha um descritor recém-criado para `mesa-free`.
  Na casca, `criarRegistro` aloca o descritor e passa seu caminho a
  `gravarRegistro`; o construtor usa o diretório recebido da configuração,
  e `caminhoNativoLivre` recusa caminhos por letra de unidade
  (aceita prefixo `/`, `free-session:` ou `tutor/`).
- **Ensaio separado do porte:** `BENCH_TAURI_CASCA_COM_RAIZ=1` envia
  ao porte a mesma pasta sintética com `/…` a partir da raiz do drive,
  sem letra de unidade e com barras normais. O coletor verifica que a
  grafia resolve para o runtime isolado tanto no diretório do coletor
  quanto no do binário; não muda a aplicação, o fake, a sonda, os
  limites de estabilidade nem as confirmações de destino. O piloto
  validou 14/14 trocas e leu **198,512 MiB** com Ajustes aberto. O caminho
  do descritor salvo na sessão Livre do piloto começava com `/`, sem
  letra de unidade. O ensaio não representa a entrada na Livre usando o
  perfil padrão.

### Causa da falha visual na 1.5.3

O piloto controlado, com a janela em primeiro plano e sem as duas
opções de oclusão, parou em **Mesa → Livros**. O renderer reportou
`{"visibility":"hidden","focus":true}` mesmo com foco. Após o clique,
o CDP confirmou a seleção de `/livros`, mas o quadro da janela ficou
sem conteúdo atualizado: `frames=147; max diff=0.00000; CDP=ok, selected=ok`.
Outro piloto com `--disable-direct-composition` não corrigiu o sintoma.

Mantendo o mesmo CDP, seletores, capturas da tela e limites de estabilidade,
o piloto com `--disable-features=CalculateNativeWinOcclusion` e
`--disable-backgrounding-occluded-windows` reportou
`{"visibility":"visible","focus":true}`, passou por **14/14 trocas**
(inclusive Caderno → Livre, 282,698 ms) e mediu **210,270 MiB** após
Ajustes. O teste A/B isola o bloqueio reproduzível no tratamento de
oclusão do Chromium neste desktop Windows, não no clique em Livros
nem no critério da sonda. As opções foram testadas juntas: não se
atribui a falha a uma delas em particular, nem se conclui que o
timeout isolado anterior em Livre tenha a mesma causa. O coletor
aplica as opções somente no lançamento visual da 1.5.3.

### Causa da falha da Livre no perfil padrão

**Bug do porte, não falta de configuração do tutor nem clique errado.**
O clique em Livre chegou ao app (aviso na captura). Na execução que
falhou, o runtime sintético continha um descritor novo de OpenCode
com `courseId: "mesa-free"`, nome correspondente ao ID do descritor
e caminho absoluto com letra de unidade. A gravação desse arquivo
confirma que a configuração com tutor fake alcançou a alocação.

A cadeia é `trocarCursoLivre` → `garantirAtivo` →
`criarRegistro` → `novoCaminhoNativo` → `newSession` com
`alocarCaminho: true` → `novaSessao`. O Rust devolve o diretório
configurado sem reescrevê-lo (`ler_config_casca`), o construtor
`caminhoDoDescritorConversa` o combina com o arquivo e
`gravarRegistro` chama `caminhoNativoLivre` com o código
`BAD_PATH`. A sonda independente, importando esses dois módulos
do porte e usando um ID e diretório sintéticos, reproduziu:

```text
default C:\synthetic\runtime\conversations\opencode-00000000-0000-4000-8000-000000000007.json BAD_PATH caminho nativo da sessão inválido
rooted /synthetic/runtime/conversations/opencode-00000000-0000-4000-8000-000000000007.json accepted
```

O mesmo binário, tutor fake e semente passaram quando só a grafia do
diretório mudou; o registro salvo pela Livre então continha um caminho
iniciado por `/`. Acrescentar um motor ou alterar o clique não resolve
o conflito entre o construtor e o validador. Corrigir a entrada da Livre
com a grafia padrão exigiria mudar código do app, fora do escopo.

## Série do porte — caminho do perfil enraizado

[CSV bruto](../bench-windows/rodada-2-amostras-tauri-raiz.csv): 11
lançamentos completos, com 14 trocas e uma leitura de memória em cada.
A rodada 0 é aquecimento e não entra na tabela. Nas dez rodadas
contadas, foram **140 trocas validadas, 60 envolvendo Livre**.
A memória somou 10 processos em cada rodada (7 do WebView2
Evergreen 159.0.4402.72). P90 por interpolação linear (tipo 7).

| Troca ou métrica | n | Mediana | P90 | Mín.–máx. |
|---|---:|---:|---:|---:|
| Mesa → Livros (ms) | 10 | 250,7 | 274,6 | 240,7–276,2 |
| Livros → Caderno (ms) | 10 | 416,1 | 425,6 | 399,1–433,3 |
| Caderno → Livre (ms) | 10 | 169,3 | 316,9 | 149,4–317,8 |
| Livre → Livros (ms) | 10 | 149,1 | 151,6 | 148,5–166,6 |
| Livros → Livre (ms) | 10 | 183,4 | 193,2 | 179,5–220,0 |
| Livre → Caderno (ms) | 10 | 216,2 | 233,3 | 199,0–239,8 |
| Caderno → Livros (ms) | 10 | 149,6 | 165,8 | 148,4–169,3 |
| Livros → Mesa (ms) | 10 | 325,0 | 336,1 | 182,3–366,7 |
| Mesa → Caderno (ms) | 10 | 224,5 | 243,4 | 214,3–249,1 |
| Caderno → Mesa (ms) | 10 | 150,6 | 184,4 | 149,1–199,4 |
| Mesa → Livre (ms) | 10 | 257,8 | 269,4 | 234,1–282,5 |
| Livre → Mesa (ms) | 10 | 296,5 | 305,3 | 282,5–312,0 |
| Mesa → Plano (ms) | 10 | 227,1 | 235,6 | 214,7–249,4 |
| Mesa → Ajustes (ms) | 10 | 299,0 | 324,1 | 150,6–331,4 |
| Memória após o roteiro (MiB) | 10 | 201,955 | 204,167 | 196,176–204,895 |

Para reproduzir na raiz, com `$tauri` apontando ao binário release e
`$destino` a uma pasta ainda inexistente, no mesmo drive. Execute no
desktop interativo, sem janelas sobrepostas:

```powershell
$env:BENCH_VISUAL = '1'
$env:BENCH_TAURI_CASCA_COM_RAIZ = '1'
node devin/bench-windows/medir.mjs - $tauri $destino 10
```

O roteiro cobre Mesa, Livros, Caderno, Livre, Plano e Ajustes como na
primeira rodada Windows, sem GeoGebra. O clique que fecha Plano não é
cronometrado. A outra grafia da pasta e o roteiro mais longo tornam esta
série distinta da série antiga do porte sem Livre. Não use a memória
inicial da 1.5.3 da primeira rodada como se fosse memória após todas as
telas, nem substitua as trocas visuais da 1.5.3 por tempo de DOM. O
coletor encerrou cada árvore por PID; a consulta CIM após a série não
encontrou processos do cenário ou do fake. O verificador Unix do
isolamento emitiu `AVISO_SERVE_NAO_VERIFICAVEL` no Windows, como na
primeira rodada.

## Comparação pareada — 1.5.3 e porte com caminho enraizado

Neste ensaio, o mesmo coletor roda os dois apps na mesma máquina com
perfis novos, alternando a ordem a cada rodada. O número da rodada é
a chave do par; a rodada 0 é aquecimento. A captura dos pixels, o
critério de estabilidade, o roteiro e o intervalo para medir memória
são comuns. A 1.5.3 usa CDP para clicar e confirmar o destino
e é lançada com as opções de oclusão citadas acima. O porte usa UI
Automation, com a grafia enraizada do diretório sintético. Logo, a
comparação não representa os dois lançamentos sem ajustes de bancada.

O [CSV da série pareada](../bench-windows/rodada-2-amostras-pareadas.csv)
contém 330 medições, incluindo o aquecimento. Nos dez pares contados
são 280 trocas validadas, 120 envolvendo Livre, e 20 amostras de
memória. A memória inclui 7 processos da 1.5.3 e 10 do porte
(7 do WebView2 Evergreen 159.0.4402.72) por rodada. Uma consulta CIM
ao fim não encontrou processos restantes identificados pelo caminho
do ensaio.

Cada coluna de app mostra mediana / P90 (tipo 7) / mín.–máx.
A última coluna é a mediana das diferenças dentro de cada par
(1.5.3 menos porte), não a diferença entre as duas medianas.
Tempos em ms, salvo a última linha.

| Troca ou métrica | Electron 1.5.3 | Porte (caminho enraizado) | Diferença pareada |
|---|---:|---:|---:|
| Mesa → Livros | 212,0 / 228,7 / 159,0–258,1 | 290,1 / 313,1 / 251,9–358,1 | −82,2 |
| Livros → Caderno | 416,4 / 437,4 / 383,5–449,1 | 412,3 / 434,1 / 249,9–438,4 | −6,2 |
| Caderno → Livre | 314,5 / 332,9 / 266,0–333,1 | 184,1 / 331,9 / 149,5–349,8 | +116,3 |
| Livre → Livros | 149,2 / 154,8 / 132,0–182,2 | 149,6 / 179,6 / 148,3–180,2 | −0,5 |
| Livros → Livre | 195,8 / 405,1 / 165,7–450,3 | 199,9 / 218,9 / 180,9–228,2 | +11,8 |
| Livre → Caderno | 206,6 / 220,1 / 183,4–249,7 | 230,6 / 273,1 / 214,9–282,9 | −22,2 |
| Caderno → Livros | 146,2 / 171,9 / 132,2–174,6 | 158,6 / 186,7 / 148,3–195,4 | −10,3 |
| Livros → Mesa | 286,5 / 334,1 / 233,5–353,8 | 334,8 / 383,4 / 199,6–387,7 | −74,7 |
| Mesa → Caderno | 180,7 / 201,9 / 166,1–214,4 | 218,4 / 248,4 / 212,9–263,8 | −36,4 |
| Caderno → Mesa | 166,3 / 183,4 / 132,8–183,6 | 173,7 / 207,7 / 149,2–226,3 | −2,1 |
| Mesa → Livre | 241,1 / 275,7 / 199,8–278,2 | 266,7 / 339,4 / 245,5–346,5 | −33,3 |
| Livre → Mesa | 260,6 / 291,1 / 217,0–299,9 | 316,0 / 365,1 / 166,0–366,0 | −57,8 |
| Mesa → Plano | 167,9 / 206,5 / 149,4–220,7 | 233,0 / 284,0 / 213,9–289,6 | −56,8 |
| Mesa → Ajustes | 272,4 / 314,8 / 232,0–321,4 | 303,0 / 318,5 / 281,9–328,8 | −35,5 |
| Memória pós-roteiro (MiB) | 216,168 / 219,726 / 210,355–219,754 | 197,445 / 198,710 / 190,094–203,242 | +19,060 |

A 1.5.3 foi mais rápida em 12 das 14 trocas pela mediana das
diferenças pareadas; o porte foi mais rápido em Caderno → Livre
e Livros → Livre e usou menos memória após o roteiro. São resultados
deste cenário sintético e não incluem medição com o perfil padrão do
porte.

Para reproduzir na raiz, com `$electron` apontando à 1.5.3 instalada,
`$tauri` ao binário release do porte e `$destino` a uma pasta nova
no mesmo drive:

```powershell
$env:BENCH_VISUAL = '1'
$env:BENCH_TAURI_CASCA_COM_RAIZ = '1'
node devin/bench-windows/medir.mjs $electron $tauri $destino 10
```
