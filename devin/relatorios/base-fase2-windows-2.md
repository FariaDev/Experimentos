# Base da fase 2 no Windows — rodada 2

**Parcial.** O porte completou dez rodadas com as seis trocas envolvendo
Livre e memória após todas as telas, usando uma grafia alternativa do
caminho do perfil isolado. O perfil padrão do porte continua bloqueado na
entrada da Livre. A 1.5.3 completou o piloto visual após o ajuste do
coletor; a série pareada ainda está em andamento. Nenhuma alteração no
produto nem em PARIDADE.md.

Base do porte: `6384810d4ce092569d96d52cf860602cc15726dd`
(`summa-nativo/fase-1`). Referência: instalador oficial Windows de
[Summa 1.5.3](https://github.com/FariaDev/summa/releases/tag/v1.5.3), com
SHA-256 `423c2f49d5a94251f6bbb5fabcd472b628463750f96235a8ef02d0c62b2b5488`.
Windows Server 2022 build 20348, 8 vCPU, Node 24.22.2,
WebView2 Evergreen 159.0.4402.72.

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
