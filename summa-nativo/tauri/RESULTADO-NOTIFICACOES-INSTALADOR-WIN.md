# Resultado: notificações com instalador Windows (notificacoes-instalador-win)

Data: 2026-12-15. Branch `t3/notificacoes-instalador-win`, base `227def5`.
PARIDADE/ESTADO não editados (regra da fatia).

## Veredito curto

- **NSIS: provado no CI Windows.** O instalador registra
  `Summa.lnk` com `AppUserModelID = br.com.fariadev.mesa-de-estudos`
  (o da fiel), e a notificação de teste do app instalado foi aceita
  pelo sistema (plugin `entregou=true` e Toast WinRT direto `aceito`),
  nas runs 49630822572 e 49636030125.
- **MSI: vermelho com a mesma causa em 3 runs seguidos (8, 9, 10)**
  — a CustomAction do fragmento WiX não executa (detalhe e hipótese
  abaixo). Pela regra da orquestradora de 17:25 (ler o log inteiro,
  hipótese nova por push, parar após 3 vermelhos da mesma causa),
  **parei de empurrar: este RESULTADO vai com commit local sem push**
  e traz a **DECISÃO PARA O DUET** ao final.
- Não recomendo fechar o item 10 da PARIDADE como `[x]` ainda:
  o MSI continua registrando o bundle identifier (abaixo).

## AUMID fiel × porte (valor e fonte)

| | Valor | Fonte |
|---|---|---|
| Fiel 1.5.3 processo e janela | `br.com.fariadev.mesa-de-estudos` | `windows-shortcut.cjs:9` (`WINDOWS_APP_ID`); `main.cjs:73` `app.setAppUserModelId`; `main.cjs:201` `win.setAppDetails({appId})` |
| Fiel 1.5.3 atalho do instalador | idem | `windows-install.cjs` grava `System.AppUserModel.ID` no `Summa.lnk` via COM (o instalador fiel é esse script, sem NSIS/MSI: `%LOCALAPPDATA%\Programs\Summa`); `windows-shortcut.cjs` (`ensureStartMenuShortcut`) mantém em runtime |
| Porte, antes desta fatia | `dev.fariaexperiments.summa-nativo-tauri` nos dois instaladores (medido na run 49624657291) | NSIS: macro `SetLnkAppUserModelId` com `${BUNDLEID}` em `shell.nsh` do tauri-bundler 2.11.1 (VT_BSTR); MSI: `<ShortcutProperty Key="System.AppUserModel.ID" Value="{{bundle_id}}"/>` em `main.wxs:226` do mesmo bundler (VT_LPWSTR) |
| Porte, toast em runtime | o bundle identifier | `tauri-plugin-notification` 2.8.1: `desktop.rs:123` toma `app.config().identifier`; `desktop.rs:515` `notification.app_id(&self.identifier)` quando instalado. Sem override no plugin. |
| Porte, depois desta fatia | NSIS: fiel. MSI: identifier (pendente) | ver Mudanças |

Limitação honesta: mesmo no NSIS corrigido, o toast entregues pelo
plugin continua com AUMID = identifier (o plugin não tem como trocar).
A aceitação pelo sistema foi provada nos dois caminhos (app e WinRT
direto com o AUMID fiel); a identidade visual do banner do toast
instalado segue a do identifier. Se o Duet exigir o AUMID da fiel
também no toast, é outra fatia (delivery Windows própria, fora do
mínimo desta).

## O que o CI provou (logs reais, linhas PROVA)

Runner Windows: `sessaoId=2 explorer=presente usuario=runneradmin`
(nas runs com a prova). O passo permanente novo roda só no job
Windows e sobe o log como artefato `prova-instalador-windows`.

- NSIS (run 49636030125): `aumidInstalador=br.com.fariadev.mesa-de-estudos`
  lido do atalho **antes** de lançar o app; `diagAtalho` mostra a
  propriedade `9f4c2855-.../5 vt=31`; `definir-aumid.log` do hook
  (`hook-iniciou aumid-atalho: ...Programs\Summa.lnk = ...`);
  `entregou=true`; `toastDiretoFiel=aceito`.
- MSI (mesma run): `aumidInstalador=dev.fariaexperiments.summa-nativo-tauri`;
  app `entregou=true`; `toastDiretoFiel=aceito`. Ou seja: entrega
  aceita, registro do atalho divergente.
- Autoteste COM da prova (cria atalho, grava, relê, despeja) verde
  em todas as runs desde 49624657291.

Runs (push da branch; único vermelho do Windows é o passo novo,
steps do SO com `skipped`; Linux e macOS verdes desde a run 2):

1. [49613000071](https://github.com/FariaDev/Experimentos/actions/runs/49613000071) — guarda de isolamento reprovou o lançamento cru (1 falha nos 3 SOs, antes do passo novo). Causa: meu script não usava `lancarAppIsolado`.
2. [49613499866](https://github.com/FariaDev/Experimentos/actions/runs/49613499866) — baseline com leitor de AUMID errado (só lia VT_LPWSTR; o NSIS grava VT_BSTR): atalho "vazio", mas app `entregou=true` e toast direto `aceito` nos dois instaladores.
3. [49615926012](https://github.com/FariaDev/Experimentos/actions/runs/49615926012) — primeira correção (hook com busca + `-Command`): AUMID seguiu vazio no log (leitor ainda errado).
4. [49619240864](https://github.com/FariaDev/Experimentos/actions/runs/49619240864) — diagnóstico: despejo do `IPropertyStore` com fmtid truncado (Data1–3 zerados) e `vt=0` em tudo.
5. [49622425191](https://github.com/FariaDev/Experimentos/actions/runs/49622425191) — interop espelhando a fiel (IShellLinkW): mesmo truncamento. Causa real: marshaling das structs por ref/out neste PowerShell.
6. [49624657291](https://github.com/FariaDev/Experimentos/actions/runs/49624657291) — buffers crus: baseline real = identifier nos dois; autoteste verde; invocação direta do gravador grava a fiel; hook/CA sem marcador.
7. [49627804261](https://github.com/FariaDev/Experimentos/actions/runs/49627804261) — marcador `FileWrite`: o hook NSIS roda, mas o `nsExec` com `-Command` não executava (aspas `\"` não são escape em NSIS; o parse morria antes de qualquer comando).
8. [49630822572](https://github.com/FariaDev/Experimentos/actions/runs/49630822572) — hook/CA como `-File`: **NSIS verde** (AUMID fiel pelo instalador). MSI: CustomAction sem marcador.
9. [49632948014](https://github.com/FariaDev/Experimentos/actions/runs/49632948014) — MSI prefere Program Files, alvo registrado, log verboso do msiexec: nenhuma linha da `DefinirAumidAtalhoSumma`.
10. [49636030125](https://github.com/FariaDev/Experimentos/actions/runs/49636030125) — log inteiro relido: NSIS fiel + aceite; MSI identifier; consulta às tabelas do MSI falhou (`OpenView,Sql` nas duas queries, inconclusiva); verbose sem a CustomAction; `definir-aumid.log` da fase MSI é sobra da invocação direta do NSIS (a instalação MSI não o reescreveu).

## Hipótese da causa raiz (MSI) — sem push novo, pela regra de 17:25

A CustomAction `DefinirAumidAtalhoSumma` do fragmento
`src-tauri/windows/atalho-aumid.wxs` não executa na instalação MSI.
Evidências: log verboso sem linhas dela (runs 9–10), `definir-aumid.log`
não reescrito pela instalação (runs 8–10), atalho segue identifier.
Não distingui ainda entre: (a) fragmento não linkado no pacote
(`fragmentPaths` relativo ao cwd do bundler), (b) agendamento em
`InstallExecuteSequence` dentro de `<Fragment>` ignorado pelo linker
do WiX v3, (c) ação linkada mas `ExeCommand` morrendo antes do
redirect. A consulta às tabelas (run 10) falhou com `OpenView,Sql`
e não separou (a) de (b)/(c). São 3 vermelhos seguidos da mesma
causa (runs 8, 9, 10) — parei aqui, sem push especulativo.

## Mudanças (commits locais na branch, sem trailer)

Branch empurrada até `bf72731`; este RESULTADO é commit local
seguinte, **sem push** (regra de 17:25). Em ordem:

- `9e69cd6` CI: passo de prova do instalador no job Windows + helpers.
- `cf8b56c` lançamento do app instalado pelo isolamento comum.
- `e611dcf` correção do instalador: recurso `definir-aumid-atalho.ps1`, hook NSIS, fragmento MSI, config, guarda.
- `bd6315d` leitor aceitava só VT_LPWSTR → diagnósticos BSTR.
- `28653d1` interop espelhando a fiel (hipótese errada, medida).
- `5813cc7` buffers crus no IPropertyStore + autoteste COM; MSI após InstallFiles.
- `6fd8c92` alvo do atalho manda; gravador recursivo; marcador NSIS.
- `2e2427b` hook/CA como `-File` via cmd (sem `-Command`/`nsExec`).
- `e80aec2` fase MSI: preferência Program Files + log verboso.
- `bf72731` despejo das tabelas do MSI (query falhou: inconclusivo).

Arquivos: `src-tauri/tauri.conf.json` (`bundle.resources`, `nsis.installerHooks`, `wix.fragmentPaths`; identifier intacto), `src-tauri/resources/definir-aumid-atalho.ps1`, `src-tauri/windows/instalador-hooks.nsh`, `src-tauri/windows/atalho-aumid.wxs`, `scripts/prova-instalador-windows.mjs`(+`.ps1`), `tests/instalador-windows-aumid.test.mjs`, passo + artefato no workflow. Nada em `casca-real/src`, ESTADO ou PARIDADE.

## Gates

- CI: Linux e macOS verdes nas runs 2–10. Windows: só o passo
  `Prova instalador Windows (atalho/AUMID + notificação)` vermelho
  (assert do MSI); build NSIS/MSI, cargo test e demais steps verdes
  quando alcançados (na run 10 o job para no passo, steps seguintes
  `skipped`).
- Local (Mac, só testes da fatia): `node --check` nos helpers;
  `tests/instalador-windows-aumid.test.mjs` 4/4; `tests/nome-app.test.mjs` verde;
  `tests/isolamento-limpeza.test.mjs` 8 pass/1 skip;
  `tests/guardas-ci.test.mjs` 27/27. Suíte completa roda no CI.
- Disco final: `df -k /` = 50669492 KiB disponíveis (mínimo 28311896).

## Lacunas

- Toast visual não foi fotografado no runner (sessão 2 com explorer,
  mas sem captura de pixels do banner): a prova é a aceitação pelas
  APIs oficiais — `show()` do plugin do app instalado e
  `ToastNotificationManager.CreateToastNotifier(AUMID fiel).Show()`
  do WinRT direto, os dois sem erro. Clique-para-focar do toast do
  app **instalado** não foi exercitado no runner (provado `--no-bundle`
  na B9#5, RESULTADO-B11-NOTIFY-WIN-LINUX.md).
- AUMID do toast do plugin = identifier (limitação do plugin acima).
- MSI: causa raiz não separada entre link/agendamento/comando (§Hipótese).

## DECISÃO PARA O DUET (item 10 da PARIDADE)

O NSIS — o instalador no modelo per-user da fiel — está provado de
ponta a ponta. Falta só o MSI registrar a fiel. Opções:

A. **Runtime como a fiel (recomendado):** na abertura do app no
   Windows, garantir o atalho do Iniciar com o AUMID da fiel,
   espelhando `ensureStartMenuShortcut` da 1.5.3 (Rust, só Windows,
   ~90 linhas COM cruas + teste no CI Windows). O MSI seguiria
   registrando o identifier na instalação, mas qualquer abertura
   corrige o atalho — paridade funcional com a fiel, que também
   mantém o atalho em runtime. A prova do CI passaria a conferir o
   AUMID pós-lançamento para o MSI (registrando os dois valores
   com honestidade), mantendo o NSIS pré-lançamento como está.
B. **Insistir no fragmento WiX:** nova fatia para separar (a)/(b)/(c)
   com o MSI em mãos (template `wix.template` copiado, ou
   `componentRefs`), mais ciclos de CI Windows sem prazo.
C. **NSIS-only:** tirar o MSI do assert permanente (mantendo a
   medição no log), aceitando o identifier no MSI até nova decisão;
   a prova fica verde e o item 10 fecha com a ressalva registrada.

Recomendo A, com C como rede se A esbarrar no mesmo custo de CI.
Em qualquer opção, o `[x]` do item 10 sai só com a revisão do Duet.

## Adendo 2026-12-15 22:22 — opção A tentada, parada por regra (DECISÃO de novo)

O Duet ratificou a opção A (`pedido-notificacoes-runtime-windows.md`).
Branch sincronizada com `origin/summa-nativo/fase-1` (merge `01318ad`,
sem conflito; passo de prova preservado) antes de editar.

Implementado: `garantir_atalho_iniciar()` em `notificacao.rs` (chamada
por `instalar_foco` na abertura, como `main.cjs:172` chama a fiel):
relê o atalho, reescreve só se divergir de alvo/pasta/ícone/AUMID/
descrição, falha vira log; pula exe de `target/debug|release`.
Vermelho→verde real: testes novos da lógica pura falharam sem as
funções (6 erros de compilação), depois módulo verde (7, depois 8
testes com `achar_summa_lnk`); check/fidelidade/guardas-ci locais
verdes. O código `cfg(windows)` não compila no Mac, então antes do
push final da rodada montei sonda em `/tmp` só com `windows 0.62.2`
e as funções exatas: `cargo check --target x86_64-pc-windows-msvc`
via `pesado.sh` exit 0 (o check do crate inteiro para no build C do
`aws-lc-sys`, alheio a esta fatia).

Runs da opção A (todas com log lido inteiro antes do push seguinte;
Linux/macOS verdes em todas):

1. [49668864083](https://github.com/FariaDev/Experimentos/actions/runs/49668864083) — Build Windows: 27 erros de API da windows 0.62.2 (caminhos/assinaturas palpited) — corrigidos conferindo a fonte da crate em cache.
2. [49672256056](https://github.com/FariaDev/Experimentos/actions/runs/49672256056) — Build: 6 erros (utf16, `GetPath` gated por `Win32_Storage_FileSystem`, union `ManuallyDrop`, `PWSTR::to_string` unsafe).
3. [49681014710](https://github.com/FariaDev/Experimentos/actions/runs/49681014710) — Build: 4 erros (deref no `Anonymous` errado, `CoCreateInstance`/união fora de `unsafe`).
4. [49685935359](https://github.com/FariaDev/Experimentos/actions/runs/49685935359) — **compila e roda**; passo de prova vermelho: o runtime grava só o atalho do `%APPDATA%` (na prova, o roaming temporário do isolamento) e o `Summa.lnk` real do MSI em `%ProgramData%\...\Programs\Summa\` segue com o identifier (`aumidAposLancar=dev.fariaexperiments...`). NSIS verde; notificação aceita nos dois.
5. [49690424096](https://github.com/FariaDev/Experimentos/actions/runs/49690424096) — passo de prova vermelho de novo: ao atualizar o atalho comum do MSI, o app **crashou com `0xC0000005` (ACCESS VIOLATION)** logo depois de garantir o do usuário (`entregou=null`, `aumidPos=(vazio)` — a propriedade sumiu do atalho comum). NSIS verde; toast direto aceito.

Parei aqui pela regra (2 vermelhos seguidos no passo de prova, com
3 de build antes): commit deste adendo é **local, sem push**.

### Hipótese do crash (run 49690424096) e opções para o Duet

O crash acontece na primeira atualização do atalho comum do MSI
(`ler_detalhes_atalho`/`gravar_atalho` sobre o `Summa.lnk`
advertised em `%ProgramData%`), que não acontece na fase NSIS (sem
atalho comum). Candidatos não separados: `Load(STGM_READWRITE)`/
`GetPath` sobre shortcut advertised; escrita do `PROPVARIANT`
VT_LPWSTR com cópia `CoTaskMemAlloc` liberada após `Commit`;
`PropVariantClear` sobre valor devolvido pelo `GetValue`. A run 4
prova que garantir só o atalho do usuário funciona sem crash nos
dois instaladores (o log traz `atalho Iniciar garantido` com o
AUMID da fiel nas duas fases).

Opções:

A2. **Runtime só no atalho do usuário** (recomendado): remover a
    atualização dos comuns; o MSI mantém o identifier no atalho
    comum, mas o primeiro lançamento cria/atualiza o
    `%APPDATA%\...\Programs\Summa.lnk` com a fiel (o que o usuário
    fixa e busca). A prova do CI passa a conferir esse atalho
    pós-lançamento para o MSI (registrando pré/pós), sem tocar o
    `ProgramData`. Mudança pequena, evidência da run 4 a favor.
A1. **Depurar o crash no Windows real** (máquina do Lucas/Duet com
    o app instalado via MSI + debugger): separar ler de gravar e o
    ponto exato; depois retomar a atualização dos comuns. Mais
    ciclos de CI cegos sem isso tendem a repetir o vermelho.
C. **NSIS-only** (da decisão anterior): tirar o MSI do assert,
    mantendo a medição no log; runtime segue só com o atalho do
    usuário se o Duet quiser a paridade da fiel sem o assert.

Commits da opção A (com merge): `06d2f50`, `1a9c408`, `700f251`,
`4c3a771`, `3f5830c`. Item 10 segue `[~]` até revisão/merge do
Duet. Disco final: ver `df -k /` no relatório da entrega.

## Adendo 2026-12-16 — DECISÃO FINAL C (NSIS-only): verde

O Duet confirmou na fiel que o instalador Windows publicado é
NSIS: `scripts/build-windows-installer.mjs:2` monta o
`Summa-Setup-X.Y.Z.exe` com `makensis` sobre `scripts/summa.nsi`
(`build-windows-installer.mjs:63,91`), instalador por usuário sem
administrador (`scripts/summa.nsi:1`: `%LOCALAPPDATA%\Programs\Summa`,
menu Iniciar do usuário, HKCU). `windows-install.cjs` é o fluxo
alternativo por usuário (ADR 0005). A fiel não publica MSI — MSI
não é entregável da fiel, então a opção C fecha esta fatia:

- Prova do CI: assert permanente só no NSIS (AUMID da fiel no
  atalho antes de lançar + notificação aceita pelo plugin e pelo
  WinRT direto). O MSI segue instalado e medido no log
  (pré/pós/app/toast) **sem assert**.
- Runtime: garante somente o atalho do usuário
  (`%APPDATA%\...\Programs\Summa.lnk`), paridade com
  `ensureStartMenuShortcut` da fiel. A atualização de atalhos
  comuns foi removida (código e teste), com guarda nova
  (sem `achar_summa_lnk`, sem leitura de `%ProgramData%`).

Run verde completa:
[49706300602](https://github.com/FariaDev/Experimentos/actions/runs/49706300602)
(`success` nos três SOs; log da prova no artefato
`prova-instalador-windows`):

```
PROVA-RESUMO|aumidFiel=br.com.fariadev.mesa-de-estudos|aumidOk=true|aumidMsiPre=dev.fariaexperiments.summa-nativo-tauri|notificacaoAceitaOk=true|detalhe=nsis:aumidPre=br.com.fariadev.mesa-de-estudos/aumidPos=br.com.fariadev.mesa-de-estudos/app=true/toastDireto=true msi:aumidPre=dev.fariaexperiments.summa-nativo-tauri/aumidPos=dev.fariaexperiments.summa-nativo-tauri/app=true/toastDireto=true
```

Ou seja: NSIS com a fiel antes do lançamento; MSI medido com o
identifier pré/pós (esperado, sem assert) e **sem crash** — o app
lançado pelo MSI entregou a notificação (`app=true`) com o runtime
só no usuário.

Crash `0xC0000005` (run 49690424096, causa provável): a leitura/
escrita COM (`IShellLinkW`/`IPropertyStore`) sobre o atalho
advertised comum do MSI em `%ProgramData%` — nunca separada em
ler×gravar porque a decisão C removeu o caminho; o runtime não
toca mais atalhos comuns.

Commits desta rodada (sem trailer): merge `6c011b8` (fase-1 com
ci-rapido: concurrency/cache/fast-path/permissions, sem conflito
no workflow — passo de prova preservado) e `f4321c2` (decisão C).
Gates: node 35 testes da fatia+guardas, `npm run check` (342
arquivos), `verify:fidelidade` (673 arquivos), cargo Mac do
módulo 7 testes, sonda `cargo check --target
x86_64-pc-windows-msvc` exit 0. Disco: 41858968 KiB disponíveis
(`df -k /`). Item 10 segue `[~]` até a prova verde/revisão do
Duet (esta run é a prova; o `[x]` é do marcador).

Lacunas que ficam: banner do toast não fotografado no runner
(aceitação pelas APIs oficiais, como antes); clique-para-focar do
toast instalado não exercitado no runner; AUMID do toast do
plugin = identifier (limitação conhecida do plugin); quem
instalar o MSI não oficial mantém o atalho comum com o
identifier — o runtime garante o atalho do usuário com a fiel.

