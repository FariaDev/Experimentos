# PASSAGEM-ATUALIZACAO — da 1.5.3 (Electron) para o porte Tauri

> Documento do projeto Experimentos (`summa-nativo/fase-1`),
> escrito só com leitura do código da Summa 1.5.3 (ref153).
> Nada aqui foi aplicado no repo `FariaDev/summa`. O patch
> sugerido está em `passagem-atualizacao-electron-para-tauri.patch`
> (mesma pasta), para o Lucas ou o orquestrador da Summa
> aplicarem na última versão Electron.

> **Atualizado em 25/12/2026. Não aplique o patch antigo.** O que vale está
> nesta seção; o texto abaixo dela é o levantamento original, mantido como
> histórico. O patch desta pasta renomeia os instaladores para nomes que o
> app novo já não usa.

## O que vale hoje

A última versão Electron está preparada na branch `claude/project-thread-prj5ne`
de `FariaDev/summa` (sem tag, release nem versão nova no `package.json`).

O que mudou em relação ao plano original:

- **Nomes:** o CI do app novo agora entrega `Summa-{v}.dmg`,
  `Summa-Setup-{v}.exe` e `Summa-{v}-x86_64.AppImage`, os mesmos que a 1.5.3
  já procura (`scripts/nomear-instaladores.mjs`). Nada a renomear no Electron.
- **Versão:** o app novo é 2.0.0. A ponte trata `major >= 2` como app nativo.
- **Mac:** a 1.5.3 exige `Contents/Resources/app` no DMG e recusaria o app
  novo. A ponte confere a versão no `Info.plist`.
- **Windows:** o Setup novo instala em `%LOCALAPPDATA%\Summa`, não grava
  `Summa.ready` e, com `/UPDATE`, não cria atalho. A ponte roda `/S`, confere
  o registro e abre o app depois de sair.
- **Linux:** a troca espera `SUMMA_APPIMAGE_READY_FILE`; o app novo passou a
  gravá-lo quando os dados abrem e a janela carrega (`aviso_abertura.rs`); no
  Windows vale o mesmo com `SUMMA_READY_FILE`.
- **Zip e clone:** a ponte recusa a 2.x e aponta para o instalador.
- **Dados:** o app novo não usa a pasta antiga no lugar. Ele copia
  `Mesa de Estudos` para `Summa Nativo` na primeira abertura; a original fica.

Quem está numa versão anterior à ponte e recebe direto a 2.0.0 não perde nada:
no Mac a troca é recusada; no Windows o app novo é instalado ao lado e a antiga
avisa erro; no Linux a antiga atualiza normalmente (o aviso existe no app novo).
Por isso a ponte precisa sair e ficar um tempo como `releases/latest` antes da
2.0.0.

Para publicar (com a chave do Lucas):

1. Número da ponte (sugestão 1.6.0), entrada no CHANGELOG e release normal.
2. Release 2.0.0 com `mesa-manifest-v2.0.0.json` + `.sig` no formato atual. O
   manifesto continua exigindo `zipSha256/zipBytes`, então precisa de um zip.
3. Sem certificado da Apple a troca funciona em princípio: o DMG é baixado
   pelo app, a ponte tira a quarentena e o `codesign --verify` aceita a
   assinatura ad-hoc. A primeira instalação pelo site mostra o aviso do macOS.

Só dá para ver em máquina de verdade: a troca ponte → 2.0.0 nos três sistemas,
com os estudos aparecendo depois. No Windows, a pasta antiga
`%LOCALAPPDATA%\Programs\Summa` sobra no disco.

## Como o atualizador da 1.5.3 funciona hoje

É um updater próprio (não é `electron-updater`), em três camadas:

1. **Checagem** (`updater-check.cjs`, via `updater.cjs`): lê a
   release pública mais nova no GitHub (`releases/latest`, com
   fallback para a API e para a página de tags) e exige versão
   anunciada mais nova que a instalada. A checagem automática
   roda 1×/dia e mantém o aviso no cabeçalho; a manual é o
   botão "Atualizar e reiniciar" do Sobre.
2. **Manifesto assinado** (`updater-signature.cjs`): toda release
   publica `mesa-manifest-v{X.Y.Z}.json` + `.sig` (Ed25519,
   chave embutida no código e em `update-signing-key.pub`). O
   manifesto declara `version`, `commit`, `zipSha256/zipBytes`
   (obrigatórios) e, por formato, `exeSha256/exeBytes`,
   `appImageSha256/appImageBytes`, `dmgSha256/dmgBytes`. Os
   nomes dos assets são **derivados da versão por convenção**:
   `Summa-Setup-{v}.exe`, `Summa-{v}.dmg`,
   `Summa-{v}-x86_64.AppImage`, `mesa-estudos-{v}.zip`.
3. **Aplicação por origem** (`update-host.cjs` +
   `installer-switch.cjs`): conforme a instalação de origem
   (zip, instalador nativo por formato, repo antigo — ver
   `update-origin.cjs`), o app baixa o asset do formato,
   confere tamanho/SHA-256 contra o manifesto verificado,
   marca a troca pendente, lança o instalador (ou troca o
   AppImage/`.app`) e reabre. O caminho "troca para o
   instalador" (`switchTarget` → exe/dmg/appimage) já troca o
   formato da cópia em uso mantendo os dados no lugar
   (`keepStudyPaths`), inclusive registrando o app instalado
   para a cópia antiga parar de abrir (`recordInstalledApp`).

Consequência para a troca de motor: **o mecanismo já troca o
app inteiro mantendo os dados**. Falta só a última versão
Electron apontar os nomes de asset para os instaladores Tauri
e a release Tauri publicar manifesto+assinatura no mesmo
formato, com a chave de update que já existe.

## Opções

### A (recomendada): ponte pela troca de instalador existente

A última build Electron sai com o patch anexo (só nomes de
asset + nome do `.app` dentro do dmg; conferido com
`git apply --check` sobre os arquivos da 1.5.3). Daí em diante, quando
uma versão Tauri for anunciada em `releases/latest` com
manifesto assinado no formato atual, o app Electron oferece a
troca pelo caminho que já usa hoje: baixa o instalador Tauri
do formato, confere contra o manifesto, instala por cima e
reabre — o usuário não troca de pasta de dados nem de app à
mão (o item A da migração se resolve sozinho, ver abaixo).

Pré-requisitos do lado da release Tauri (Lucas, com a chave
de update existente — nunca a chave de teste do porte):

- assets com os nomes que o patch deriva (conferir o nome
  exato de exe/AppImage na primeira release Tauri e ajustar
  as três funções se o default do Tauri mudar);
- `mesa-manifest-v{v}.json` com `version`, `commit` (SHA do
  Experimentos), `zipSha256/zipBytes` da `mesa-estudos-{v}.zip`
  (asset zip da release; para a ponte ele só precisa existir
  e conferir — o modo zip sobre app Tauri não deve ser
  oferecido: ver "Riscos") e `exe/dmg/appImage` hashes dos
  instaladores Tauri;
- `mesa-manifest-v{v}.sig` Ed25519 sobre o manifesto exato.

### B (reserva simples): aviso para baixar manualmente

Sem patch de nomes: a última Electron ganha só um aviso novo
no Sobre ("há uma versão nova nativa; baixe o instalador") com
link para a release. Mais código de UI/locales, o usuário
instala por cima na mão (os instaladores Tauri substituem o
app no mesmo lugar) e nada é verificado por manifesto.
Serve se a opção A esbarrar na assinatura.

### C (descartada): zip-update direto para o app Tauri

Entregar o `.app`/pasta Tauri pelo caminho zip existente
exigiria o app gerenciar a própria troca de binário fora do
instalador — o porte já tem atualizador próprio
(`tauri-plugin-updater`, com chave de teste hoje), então
seria duplicar assinatura e lógica sem ganho sobre a A.

## Recomendação

**Opção A**, com o patch anexo aplicado **só na última build
Electron** (build-ponte). O patch muda 3 funções de nome em
`updater-signature.cjs`, 1 linha em `installer-switch.cjs`
(nome do `.app` dentro do dmg) e os asserts correspondentes
em `tests/updater-signature.test.mjs`. Nada da verificação de
assinatura muda: continua Ed25519 com a chave vigente.

## Como o porte Tauri reconhece que veio da 1.5.3 (casa com o item A)

Não precisa de marca nova: o porte já lê e escreve na **mesma
pasta de dados** da 1.5.3 (a antiga "Mesa de Estudos" sob
`~/Library/Application Support` no macOS, `%APPDATA%` no
Windows e `XDG_CONFIG_HOME`/`.config` no Linux — `dir_casca_de`
no `lib.rs` do porte espelha o `defaultUserDataDirectory` do
`user-data.cjs` fiel, com testes dos 3 SOs). Na troca pela
opção A, a config preservada (`keepStudyPaths`) já aponta
para essa pasta, então o Tauri abre com matérias, sessões e
estudo no lugar. O resíduo fora dessa pasta é só preferência
de renderer (`localStorage`: densidade da UI e rascunhos do
sidechat), que recomeça vazia — investigado na fatia do item
A, sem dado de estudo envolvido.

## Riscos e limites honestos

- **Modo zip**: quem instalou pelo zip recebe atualização pelo
  caminho zip (`mesa-estudos-{v}.zip` sobre a pasta do app).
  A ponte não cobre esse modo: ou a release ponte troca o
  zip para a pasta Tauri **e** aceita que o zip não é caminho
  suportado, ou esses usuários ficam na opção B. Decidir com
  o Lucas antes de publicar a ponte.
- **Ready-signal do Windows**: a troca espera o instalador
  sair e o app novo sinalizar; o NSIS Tauri sai com código 0,
  que o fluxo já aceita como prova (`allowCompleted`).
- **Nomes de asset Tauri**: os do patch seguem o default do
  Tauri v2 com `productName` "Summa Nativo Tauri" (o dmg foi
  conferido em build real; exe/AppImage conferidos por
  convenção do gerador — validar na primeira release e
  ajustar as três funções, que são o único ponto de contato).
- **Assinatura**: sem a chave de update real (que fica com o
  Lucas), nenhuma release Tauri passa na verificação da
  ponte. O patch não embute chave nenhuma.

## Verificação sugerida no repo Summa (antes de publicar a ponte)

```sh
# com o patch aplicado na árvore da última versão Electron:
node --test tests/updater-signature.test.mjs tests/installer-switch.test.mjs
node --test tests/about-update.test.mjs
```

E um teste de campo: instalar a build-ponte, publicar uma
release Tauri de teste com manifesto assinado pela chave de
teste do updater (em ambiente controlado), confirmar a troca
nos 3 SOs e que os dados continuam no lugar.
