# Resultado — atualizador do Tauri em teste local (Etapa A.4)

O plugin updater do Tauri 2 (`tauri-plugin-updater` 2.14.1, com a CLI
2.13.0) foi exercitado **de ponta a ponta em local, na 127.0.0.1**: check →
download → verificação de assinatura → instalação → relaunch na versão
nova (0.1.1), mais dois negativos (sem versão nova; assinatura corrompida
recusada com o app utilizável). Tudo provado com saídas reais do harness
`updater-teste/` (3/3 em duas rodadas seguidas) e o build normal da fatia
reconstruído e bootado ao fim, sem o plugin.

| Passo | Prova |
|---|---|
| Update disponível (0.1.0 → 0.1.1) | `PASS atualiza-0.1.1` no harness; GETs registrados no servidor local |
| Download + instalação | 1 GET do `.app.tar.gz`; linhas `[atualizador]` no stderr |
| Relaunch na versão nova | pid novo do mesmo binário + `Info.plist` da cópia em 0.1.1 + GET do relaunch |
| Sem versão nova | `PASS sem-versao-nova`: nenhum download, mirror `sem-update` |
| Assinatura inválida | `PASS assinatura-invalida`: `The signature verification failed`, plist segue 0.1.0 |
| Build normal intacto | boot com `primeira_pintura`+`primeira_pagina_pdf`; A.2 8/8; `npm test` 13/13; `cargo test` 2/2 |

## 1. Arquitetura do teste

Nada de endpoint público, push ou release: um servidor HTTP mínimo do
próprio harness em `http://127.0.0.1:18765/summa-nativo-teste/` serve
`latest.json` e o artefato. O plugin está **só no build de teste**, por
dois mecanismos independentes (sem qualquer um deles, o build normal não
muda):

- **Feature Cargo** `atualizador-teste` (`src-tauri/Cargo.toml`):
  `atualizador-teste = ["atualizador", "prova-boot", "prova-sondas"]`.
  `tauri-plugin-updater` é dependência *opcional*. Sem a feature, o crate
  nem entra no grafo; os comandos `verificar_atualizacao` /
  `instalar_atualizacao` de `src-tauri/src/lib.rs` existem sempre, mas sem
  a feature respondem erro dizendo o build esperado (e o JS só os chama
  com a env ligada). Os grupos `prova-boot`/`prova-sondas` mantêm vivas as
  envs do harness neste build release de teste
  (`SUMMA_NATIVO_ATUALIZADOR`, `SUMMA_NATIVO_ATUALIZAR_INSTALAR`,
  `SUMMA_NATIVO_DEBUG`, `SUMMA_NATIVO_CASCA`, `SUMMA_NATIVO_TEMA`);
  produção segue com `--features atualizador` (ou sem feature).
- **Overlay de config** `src-tauri/tauri.updater-teste.conf.json`
  (passado com `--config` só nos builds de teste, no mesmo padrão do
  `tauri.macos.conf.json` da A.3): `plugins.updater` com o endpoint local,
  a chave **pública** de teste e
  `dangerousInsecureTransportProtocol: true` (necessário e suficiente:
  sem a flag, o plugin recusa endpoint `http://` em build release —
  `validate_endpoints` em `config.rs` do crate; em debug ele só avisa);
  e `bundle.createUpdaterArtifacts: true`, para o bundler gerar e assinar
  o `.app.tar.gz` + `.sig` a cada build. A versão nova usa um segundo
  overlay mínimo, `tauri.updater-teste-0.1.1.conf.json`
  (`{"version": "0.1.1"}`), sobreposto ao primeiro.

**Chaves.** O par de teste foi gerado com
`tauri signer generate --ci -w <chave> -p ""` (sem senha) e mora **fora
do git e fora deste repo**, em
`~/Library/Caches/summa-nativo/atualizador-teste-chaves/`
(`atualizador-teste.key`, modo 600, e o `.pub` ao lado). Só a pública está
commitada, dentro do overlay. Os builds recebem a privada por
`TAURI_SIGNING_PRIVATE_KEY=<caminho>` (a CLI aceita caminho nesse env para
`build`; sem senha, ela assume vazia: `Info No updater private key
password provided, assuming an empty password`). Regenerar = rodar o
`signer generate` de novo nesse caminho e atualizar o campo `pubkey` do
overlay com o novo `.pub` — sem isso, builds novos assinam com uma chave
que os apps velhos não reconhecem (e o caso assinatura-inválida vira o
comportamento de todos).

**Direção e leitura (sem clicar em nada).** No espírito do harness da
A.2, o fluxo é dirigido
pelo contrato de env do protótipo, lido no Rust (`config_inicial`):
`SUMMA_NATIVO_ATUALIZADOR=1` liga check no boot (depois da abertura do
PDF); `SUMMA_NATIVO_ATUALIZAR_INSTALAR=1` soma download+install+relaunch.
O renderer chama os comandos Rust (que usam a API Rust do plugin,
`UpdaterExt::check`/`download_and_install` — o mesmo caminho que a API JS
usa por baixo) e publica cada passo como linha `SUMMA_ATUALIZADOR …` no
stderr (`registrar_log`) e como campos `versaoApp`/`atualizador` do espelho
`SUMMA_TESTE_ESTADO` (com `SUMMA_NATIVO_DEBUG=1`). O Rust também imprime
`[atualizador] baixando …`, `chunk de … bytes`, `download concluído` e
`instalado …; reiniciando…` no stderr. O harness
(`updater-teste/executar.mjs`, `npm run test:atualizador`) sobe cópias do
`.app` em `~/Library/Caches/summa-nativo/atualizador-teste-work/casos/`,
reescreve o `latest.json` entre casos e afirma sobre essas três fontes:
linhas do stderr, espelho e o log de pedidos do servidor.

Por que comandos Rust e não a API JS do plugin (`@tauri-apps/plugin-updater`)?
A API JS é *plugin command* e exigiria permissão ACL (`updater:default`)
num arquivo de capabilities — que valeria também para o build normal.
Comando próprio não precisa de capability, então o build normal fica com
zero mudança de ACL. A descoberta custou um caso: a primeira versão lia a
versão com `getVersion()` de `@tauri-apps/api/app` (comando `core:app`),
que este app sem capabilities nega — o espelho marcou `versaoApp:
"desconhecida"` e os casos de negativo estouraram o teto com o resto
certo. Correção: `config_inicial` recebe o `AppHandle` e preenche
`versaoApp` via `package_info().version` (a versão do config mesclado,
overlay incluído — por isso o marcador distingue 0.1.0 de 0.1.1).

Por que a prova do relaunch é externa (plist + pid + GET)? No macOS o
`restart` do Tauri **não** herda stdio: a fonte do crate
(`tauri::process::restart_macos_app`) relança via
`/usr/bin/open -n -g <bundle> --args …`, com o comentário explícito
*“stdio on /dev/null”* eLaunchServices dono do processo (sessão e grupo
próprios). O primeiro boot provou isso na prática: instalou, reiniciou,
fez o check de novo (GET no servidor) e nada mais escreveu nos pipes do
harness. Então o caso afirma as três testemunhas independentes do 2º
boot: `CFBundleShortVersionString` da cópia instalada = 0.1.1, pid novo
do mesmo caminho de binário, e o 3º GET de `latest.json` da rodada
(check do processo relançado). Efeito colateral honesto: o relançado não
morre com o grupo do harness — a limpeza mata também por caminho exato do
binário (`pgrep -f`), e ao fim dos casos não restou processo nenhum
(conferido com `pgrep`), nem o servidor (porta 18765 livre).

**Formato do `latest.json`.** Lido da fonte do plugin 2.14.1
(`RemoteRelease` em `updater.rs`), formato *Static*: `version`, `notes`,
`pub_date` (RFC3339) e `platforms` indexado pela chave-alvo
(`darwin-aarch64`, com `darwin-aarch64-app` por garantia — o updater
procura `{os}-{arch}-{bundle}` antes de `{os}-{arch}`), cada entrada com
`url` e `signature` (o conteúdo integral do `.sig`). O `.sig` do bundler
vincula a versão no comentário confiado (`version: 0.1.1`), mas a flag
`requireSignedVersion` do plugin está desligada por padrão — não foi
ligada aqui (ver limites).

## 2. Prova passo a passo (saídas reais)

Builds de teste pela trava, com `CARGO_TARGET_DIR` compartilhado (trechos):

```text
$ tauri build --features atualizador-teste --config src-tauri/tauri.updater-teste.conf.json --bundles app
    Bundling …/Summa Nativo Tauri.app.tar.gz (updater) (7.81 MiB)
    Finished 1 updater signature at: …/Summa Nativo Tauri.app.tar.gz.sig

$ tauri build --features atualizador-teste --config …updater-teste.conf.json --config …updater-teste-0.1.1.conf.json --bundles app
    Finished 1 bundle at: …/Summa Nativo Tauri.app (18.21 MiB)
                           …/Summa Nativo Tauri.app.tar.gz (updater) (7.81 MiB)
```

Os artefatos foram preservados em
`~/Library/Caches/summa-nativo/atualizador-teste-work/`
(`pacote-0.1.0.app`, `pacote-0.1.1.app.tar.gz` + `.sig`), porque os dois
builds escrevem no mesmo caminho de bundle. `Info.plist` do 0.1.0 e do
0.1.1 conferidos com `plutil` (0.1.0 / 0.1.1).

Duas rodadas completas do harness (a segunda após corrigir a redação do
log de progresso), mesma saída:

```text
$ npm run test:atualizador
servidor local: http://127.0.0.1:18765/summa-nativo-teste/latest.json
PASS atualiza-0.1.1 (2.5s) — 0.1.0 → download → instalado 0.1.1 → relaunch (pid 41918 → 42127), plist 0.1.1, GETs tar=1
PASS sem-versao-nova (1.3s) — latest 0.1.0 = atual: sem download, app utilizável
PASS assinatura-invalida (1.3s) — recusado: erro instalar_atualizacao: download/instalação recusados: The signature verification failed
pedidos ao servidor local:
  GET /summa-nativo-teste/latest.json
  GET /summa-nativo-teste/latest.json
  GET /summa-nativo-teste/summa-nativo-tauri_0.1.1_aarch64.app.tar.gz
  GET /summa-nativo-teste/latest.json
  GET /summa-nativo-teste/latest.json
  GET /summa-nativo-teste/latest.json
  GET /summa-nativo-teste/latest.json
  GET /summa-nativo-teste/summa-nativo-tauri_0.1.1_aarch64.app.tar.gz
RESULTADO: 3/3 PASS
```

Leitura dos pedidos: no caso 1 são 2× `latest.json` (check do renderer +
check interno do comando de instalar) e 1× o tar; o 4º GET (primeiro do
bloco seguinte) é o check do processo **relançado** já na 0.1.1. No caso
3, o tar é baixado por inteiro antes da recusa (a verificação do plugin
roda sobre os bytes baixados, antes de instalar qualquer coisa).

Stderr do caso 1 (trechos, boot inicial):

```text
[summa-nativo-tauri] SUMMA_ATUALIZADOR verificando
[summa-nativo-tauri] SUMMA_ATUALIZADOR disponivel 0.1.1; instalando
[atualizador] baixando http://127.0.0.1:18765/summa-nativo-teste/summa-nativo-tauri_0.1.1_aarch64.app.tar.gz …
[atualizador] download concluído; verificando e instalando…
[atualizador] instalado 0.1.1; reiniciando…
```

Negativos, com o que cada um afirma além do PASS:

- **sem-versao-nova** (`latest.json` em 0.1.0, instalar ligado): mirror
  `sem-update versao_atual=0.1.0`, nenhuma linha `[atualizador] baixando`,
  `primeira_pintura` emitida, `Info.plist` da cópia segue 0.1.0. O gate é
  o comparador de versão do plugin (só instala `remote > current`).
- **assinatura-invalida** (`latest.json` 0.1.1 com um caractere trocado
  no meio da linha interna da assinatura): download tentado, instalação
  recusada com o erro literal
  `erro instalar_atualizacao: download/instalação recusados: The signature verification failed`
  (o `Display` de `minisign_verify`), mirror segue em `versaoApp 0.1.0`,
  `primeira_pintura` presente e nenhum relaunch (sem GET extra, plist
  0.1.0). Defeito achado e corrigido no caminho: a primeira corrupção
  mexia na posição 60 do *blob externo* base64 e caiu fora da assinatura
  (comentário) — a instalação passou e o caso falhou mostrando plist
  0.1.1, o que expôs o erro de teste. A versão final decodifica o `.sig`,
  troca um caractere da linha da assinatura minisign e recodifica.

Logs completos por caso em `updater-teste/saida/<caso>.log` (regeneráveis,
ignorados no git).

## 3. O build normal não foi prejudicado

Reconstruído sem feature nem overlay ao fim (`tauri build --bundles app`),
com o fonte já modificado:

- Tamanho: **14,46 MiB** contra 18,19 MiB do build de teste — o plugin e
  suas dependências (reqwest/rustls/zip/minisign) saem do binário;
  `strings` do binário normal: **0 ocorrências** de `127.0.0.1:18765`.
- Boot a partir de cópia do `.app` normal, PDF sintético de 1000 pp.:

```text
{"evento":"primeira_pintura","epoch_ms":1796947390169}
{"evento":"primeira_pagina_pdf","epoch_ms":1796947390261}
BOOT_NORMAL_OK
```

- `npm run test:janela` (A.2) contra esse `.app`: **8/8 em 38,3 s**
  (inclui o espelho com os campos novos `versaoApp`/`atualizador`).
- `npm test` 13/13; `cargo test` 2/2 (base64 do `ler_pdf`).
- `cargo check --release` sem a feature passou antes dos builds.

## 4. Diferenças para o fluxo assinado da Summa (referência, só leitura)

Conferido em `/tmp/summa-nativo-ref/desk/{updater-signature,updater-core,update-host}.cjs`.
Não portado — contraste para a decisão de arquitetura de uma migração real:

| Eixo | Tauri (provado aqui) | Summa 1.5.3 (referência) |
|---|---|---|
| Manifesto | `latest.json` estático por alvo (plataformas), servido de um endpoint; `version/notes/pub_date` | `mesa-manifest-v<versão>.json` **assinado** (versão, commit, SHA-256, tamanho) + `.sig` separado por versão, nas assets da Release |
| Assinatura | minisign do artefato (`.app.tar.gz.sig`, vinculado à versão no comentário); verificada sobre os bytes baixados, antes de instalar | Ed25519 próprio sobre o manifesto; updater só aplica o que confere manifesto+hash+commit; sem manifesto ou divergente, recusa |
| Artefato por SO | `.app.tar.gz` no macOS (nativo); NSIS/MSI e deb/AppImage nos outros (não exercitados) | zip de código (`git archive`) sobre a pasta de origem; `.exe`, `.dmg` e AppImage têm fluxos próprios com troca de instalador (`installer-switch`) |
| Chave pública | string no `tauri.conf.json` commitado (`plugins.updater.pubkey`) | arquivo `update-signing-key.pub` commitado **e** cópia PEM embutida em `updater-signature.cjs` — trocar a chave exige trocar as duas (há teste que compara) |
| Chave privada (produção) | fora do repo: secret do runner de release (`TAURI_SIGNING_PRIVATE_KEY`/`_PASSWORD`); quem assina é o CI, nunca uma máquina de usuário | só com o autor, fora do código; o download público não precisa dela |
| Descoberta | GET no endpoint configurado a cada `check()` (sem cache próprio) | página `releases/latest` + API do GitHub como secundária, com cache `update.json` de 24 h |
| Aplicação/rollback | plugin extrai o tar sobre o `.app` (temp no mesmo mount; se a troca falhar no meio, ele move o app anterior de volta — `PreviousAppNotRestored`), depois relaunch via LaunchServices. Sem lista do que substituir: o bundle inteiro é trocado | aplica uma lista explícita de arquivos/pastas sobre a origem registrada, protegendo `config.json`, sessões, vault e `.runtime/`; rehearsal dedicado (`update-native-rehearsal.test.mjs`) antes de valer em produção |
| Downgrade | bloqueado por padrão (só `allowDowngrades` libera); com `requireSignedVersion` (não ligado aqui), o plugin recusa versão anunciada ≠ versão assinada, fechando o pareamento de manifesto adulterado com artefato antigo válido | semver estrito `X.Y.Z`: prerelease/build nunca vira “atualização disponível”; commit do manifesto amarra o artefato à origem |

Ou seja: o Tauri troca o manifesto confiado pela assinatura do *artefato*
(mais simples, bundle-atômico, endpoint trivial), e a Summa troca pela
assinatura do *manifesto* com hash e commit (mais superfície de auditoria,
porque ela aplica código sobre uma pasta viva com estado do usuário).
Numa migração, o desenho de chave/descoberta do Tauri é o caminho curto;
o nível de rehearsal e de proteção de dados da Summa não vem junto.

## 5. Limites honestos

- **Só macOS local (arm64/WKWebView)**, em cópias sob `~/Library/Caches`,
  com endpoint `http://127.0.0.1` e `dangerousInsecureTransportProtocol`.
  Em produção esse endpoint seria `https://` público e a flag sairia
  (sem ela o plugin recusa `http` fora de debug — comportamento lido na
  fonte e contornado aqui só para o teste).
- **Windows/Linux não exercitados**: nenhum `.exe`/NSIS/MSI/AppImage foi
  gerado nem atualizado aqui (mesmo bloqueio de toolchain da A.3). O
  plugin tem caminhos próprios para eles (instalador silencioso/passivo,
  AppImage substituído no lugar) — não verificados.
- **Chave de teste descartável e sem senha**, guardada fora do git num
  cache regenerável. Apagá-la não perde nada além da capacidade de
  assinar builds de teste; regenerar exige atualizar a `pubkey` do overlay.
- **`requireSignedVersion` desligado** (padrão do plugin): não foi
  provado o pareamento versão-assinada × versão anunciada, nem downgrade
  (`allowDowngrades` também desligado, padrão).
- **Sem UI de update**: nada de diálogo “nova versão disponível”,
  progresso em tela ou botão — a direção é env + espelho do harness, como
  na A.2. Um produto precisaria desenhar esses estados.
- **2º boot sem observabilidade por pipe** (LaunchServices/`/dev/null`):
  a prova do relaunch é plist+pid+GET, não o evento do contrato de
  medição no processo novo.

## 6. Reproduzir

Pré-requisitos da fatia (Node ≥ 22, Rust, macOS) e o par de chaves de
teste no caminho padrão (pule a geração se ele já existir; ao regenerar,
atualize `pubkey` no overlay com o novo `.pub`):

```sh
cd summa-nativo/tauri && npm ci
W=$HOME/Library/Caches/summa-nativo/atualizador-teste-work
K=$HOME/Library/Caches/summa-nativo/atualizador-teste-chaves
mkdir -p "$W" "$K" && chmod 700 "$K"
./node_modules/.bin/tauri signer generate --ci -w "$K/atualizador-teste.key" -p ""
node -e "const fs=require('fs');const p=fs.readFileSync(process.env.K+'/atualizador-teste.key.pub','utf8').trim();const f='src-tauri/tauri.updater-teste.conf.json';const c=JSON.parse(fs.readFileSync(f,'utf8'));c.plugins.updater.pubkey=p;fs.writeFileSync(f,JSON.stringify(c,null,2)+'\n')"
```

Builds (pela trava; confira carga < 7 e `df` ≥ 25 GiB antes de cada um) e
preservação dos dois artefatos:

```sh
export CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-tauri
export TAURI_SIGNING_PRIVATE_KEY=$K/atualizador-teste.key
# atualizador-teste inclui prova-boot + prova-sondas: as envs do harness
# (ATUALIZADOR/ATUALIZAR_INSTALAR/DEBUG/CASCA/TEMA) valem neste build;
# a publicação de produção usa só `--features atualizador`.
../comum/pesado.sh npm run tauri build -- --features atualizador-teste \
  --config src-tauri/tauri.updater-teste.conf.json --bundles app
B=$CARGO_TARGET_DIR/release/bundle/macos
rm -rf "$W/pacote-0.1.0.app"; cp -R "$B/Summa Nativo Tauri.app" "$W/pacote-0.1.0.app"

../comum/pesado.sh npm run tauri build -- --features atualizador-teste \
  --config src-tauri/tauri.updater-teste.conf.json \
  --config src-tauri/tauri.updater-teste-0.1.1.conf.json --bundles app
cp "$B/Summa Nativo Tauri.app.tar.gz" "$W/pacote-0.1.1.app.tar.gz"
cp "$B/Summa Nativo Tauri.app.tar.gz.sig" "$W/pacote-0.1.1.app.tar.gz.sig"

npm run test:atualizador    # 4/4; porta 18765 (SUMMA_ATUALIZADOR_PORTA), logs em updater-teste/saida/
```

Build normal + boot (a prova da §3 está neste caminho):

```sh
env -u TAURI_SIGNING_PRIVATE_KEY ../comum/pesado.sh npm run tauri build -- --bundles app
SUMMA_NATIVO_MEDIR=1 "$B/Summa Nativo Tauri.app/Contents/MacOS/summa-nativo-tauri" \
  --pdf /tmp/summa-nativo-1000.pdf    # esperar primeira_pintura + primeira_pagina_pdf, depois matar
```

## 7. Disco durante a etapa (registro)

O disco começou em 26.649.692 KiB livres (25,42 GiB). O primeiro build de
teste consumiu ~640 MiB e derrubou o livre a 25.845.252 KiB (**abaixo do
piso de 25 GiB**): parei antes do build 0.1.1, como mandam as REGRAS.
Recuperação só dentro da pasta desta fatia: removi o `debug/` regenerável
do `target-tauri` (1,2 GB, restos das tentativas cross da A.3) e depois
402 diretórios por-hash antigos em `target-tauri/release/build`
(932,9 MiB, mtime anterior às 20:39 deste dia). Os blocos estavam presos
nos snapshots locais do Time Machine; sob a pressão o sistema os purgou
sozinho (**não rodei `tmutil`** — a lista de snapshots locais ficou vazia
por ação do macOS) e o livre saltou a 31.473.084 KiB (30,0 GiB). Os builds
seguintes rodaram com folga; fim da etapa em 28.692.196 KiB (27,36 GiB —
a máquina é compartilhada, o número anda). Nada fora de
`summa-nativo/tauri/` e do cache `target-tauri` foi apagado.

## 8. Arquivos desta etapa

Novos: `updater-teste/executar.mjs`, `src-tauri/tauri.updater-teste.conf.json`
(com a chave pública de teste), `src-tauri/tauri.updater-teste-0.1.1.conf.json`,
`RESULTADO-ATUALIZADOR.md`.
Alterados: `src-tauri/Cargo.toml` (feature + dep opcional) e `Cargo.lock`,
`src-tauri/src/lib.rs` (config `SUMMA_NATIVO_ATUALIZADOR`/`ATUALIZAR_INSTALAR`,
`versaoApp` via AppHandle, comandos `verificar_atualizacao`/
`instalar_atualizacao`, plugin atrás da feature), `src/main.js` (fluxo
dirigido por env + campos no espelho), `package.json` (`test:atualizador`),
`.gitignore` (`updater-teste/saida/` e nomes da chave, por cinto e
suspensório — a chave vive fora do repo).
Fora do git: par de chaves em `~/Library/Caches/summa-nativo/atualizador-teste-chaves/`
e artefatos preservados em `~/Library/Caches/summa-nativo/atualizador-teste-work/`.

