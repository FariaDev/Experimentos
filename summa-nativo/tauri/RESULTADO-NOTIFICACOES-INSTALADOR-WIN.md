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

