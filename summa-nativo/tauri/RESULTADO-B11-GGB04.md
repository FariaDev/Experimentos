# Resultado B.11 GGB-04 — fluxo de obtenção do pack do GeoGebra no porte

Fatia sobre a branch `summa-nativo/fase-1` (worktree
`t3/fatia-b11-ggb04-pack-geogebra`). Só `summa-nativo/` foi tocado;
`casca-real/src/` intacto (verify:fidelidade 673 abaixo). Nenhum
lançamento/captura de app nesta fatia — testes unitários com
diretórios temporários, sem contato com dado real (guarda de
isolamento não invocada porque nada foi lançado).

## Como a 1.5.3 obtém/valida/baixa o pack (cópia fiel, leitura)

O download **não** acontece em tempo de execução. Ele vive no setup:

- `desk/geogebra-pack.cjs` fixa o pin 5.4.932.1: URL oficial
  (`geogebra-math-apps-bundle-5-4-932-1.zip`, linha 26), SHA-256
  `c139…3837` e 33.454.039 bytes (linhas 29–33), e a entrada
  conferida `GeoGebra/deployggb.js` (linha 36).
- `readInstalledPack(dir)` (linhas 61–67): o cache local vale quando
  `pack.json` traz versão+hash do pin **e** a entrada existe — só
  leitura, nenhuma rede.
- `installPack({dir, fetchZip, extractZip, expected, log})`
  (linhas 120–168): loga `Baixando o GeoGebra …`, busca a URL
  (`fetchZipBuffer`: recusa não-200 com `Download recusado: {url}
  respondeu {status}; esperado 200.`, linhas 55–59), confere
  tamanho+SHA (`verifyZip`, linhas 109–117: `Pacote do GeoGebra não
  confere: recebido …; esperado …`), extrai numa vizinha
  `{dir}.parte-{pid}` (`pacote.zip` + `conteudo/`), exige a entrada
  (`O pacote extraído não tem …; esperado o Math Apps Bundle …`,
  linha 136), grava `pack.json {version, sha256, url}` e só então
  apaga a final e renomeia a vizinha; a vizinha sai no `finally`.
  A extração é `extractZipPackage` (linhas 82–100): bsdtar do sistema
  quando lê zip (`extractWithTar`, linhas 62–80, recusa `Não foi
  possível extrair o pacote com o tar do sistema ({causa}).`), senão
  o leitor próprio `extractWithZipReader` (linhas 88–97, recusa `Não
  foi possível extrair o pacote com o leitor de zip ({reason});
  esperado um zip válido do Math Apps Bundle.`) sobre o `zipkit.cjs`
  — que lê tudo antes de escrever, confere CRC, aplica tetos
  (20.000 entradas, 256 MiB/entrada, 2 GiB total, razão 1.000) e
  recusa caminho suspeito, link simbólico e entrada repetida, com
  motivos de locale pt-BR (`err.zip.*`).
- Quem chama com consentimento é o script de setup
  `desk/scripts/geogebra-offline.mjs` (`offerGeogebraOffline`,
  linhas 39–84): cache válido → `already`; pergunta no terminal
  (`consentText`, linhas 25–37); recusa → `skipped`; instala →
  `installed`; falha → `failed` com `Não foi possível instalar o
  GeoGebra offline: …` + a volta ao applet da web.
- Em runtime, `desk/geogebra-host.cjs:144` só decide a sessão:
  `offline = !!readInstalledPack(ggbPackDir)` → `mesa-ggb://` local
  ou applet da web. **Nunca baixa.** A janela offline `desk/ggb.html`
  (linhas 93–100) só avisa e manda rodar `npm run geogebra:offline`.

Ou seja: a fiel **baixa, sim — mas só no setup, com pergunta**; o
runtime é só-cache nos dois lados.

## O que o porte já tinha × o que faltava

O porte já tinha a metade runtime, equivalente: `pack_instalado`
(versão+hash do pin 5.4.938.0 + entrada) e o protocolo `mesa-ggb://`
servindo do diretório (`src-tauri/src/ggb.rs`), com a flag
`ggb_pack` no `casca_config` e a decisão offline/online no
`ggb-quadro.mjs` — provado na B.4/B.11-GGB01. Faltava **toda** a
obtenção: sem URL fixada, sem tamanho fixado, sem download, sem
`verifyZip`, sem extração e sem a troca atômica — o pack só podia
chegar copiado à mão para dentro dos dados do app.

## O que esta fatia implementou (equivalente fiel)

Novo módulo `src-tauri/src/ggb_pack.rs` + comando
`casca_ggb_pack_instalar` (registrado no `lib.rs`), espelhando o
`installPack` da fiel:

- **Pin atualizado para a realidade**: `PACK_URL` do bundle
  5.4.938.0 (mesmo host/modelo), `PACK_BYTES` 33.443.047 e o
  SHA-256 `b4bd…6979` já fixado na B.4 — a URL 5-4-932-1 da 1.5.3
  responde 404 hoje, então portar a URL velha seria portar um
  endereço morto; o modelo (URL oficial + tamanho + hash fixados)
  é o da fiel.
- `verificar_zip`: tamanho+SHA com o texto fiel verbatim
  (`Pacote do GeoGebra não confere: recebido …`).
- `mensagem_recusa_download`: `Download recusado: {url} respondeu
  {status}; esperado 200.` verbatim, usada pelo comando quando a
  resposta não é sucesso.
- `instalar_pack`/`instalar_pack_baixado`: mesmos logs fiéis
  (`Baixando o GeoGebra {versão} de {url}…`, `Hash conferido.
  Extraindo…`), mesma vizinha `{dir}.parte-{pid}`, mesmo
  `pack.json` (versão/hash/URL, um espaço de recuo), mesma troca
  (só troca a final depois de extrair e conferir a entrada; recusa
  sem entrada mantém a instalação anterior), limpeza da vizinha no
  fim sempre. Busca e extração por parâmetro, como lá — o comando
  baixa com o reqwest assíncrono já usado no app (redirecionamento
  seguido, corpo inteiro em memória como o `fetchZipBuffer`) e
  entra direto no miolo; a entrada síncrona fica para os testes
  com fakes nomeados.
- Extração `extrair_zip_pacote` como o `extractZipPackage`:
  bsdtar/libarchive do sistema quando lê zip (`extrair_com_tar`,
  recusa fiel `…com o tar do sistema ({causa}).`, causa = stderr ou
  `status {código}`), senão o leitor de zip do app
  (`extrair_com_leitor_zip`, recusa fiel `…com o leitor de zip
  ({motivo}); esperado um zip válido do Math Apps Bundle.`).
  O leitor espelha o `zipkit`: valida todas as entradas antes de
  escrever qualquer uma, confere CRC-32 por entrada, aplica os
  mesmos tetos (20.000 entradas, 256 MiB/entrada, 2 GiB total e de
  zip, razão 1.000) e usa os motivos de locale da fiel verbatim
  (`zip com caminho suspeito (entrada {i}): {nome}`, `zip com link
  simbólico: {nome}`, `zip com entrada grande demais…` →
  `entrada grande demais: {nome}`, `razão de compressão suspeita
  em {nome}`, `zip grande demais depois de descompactar`, `zip
  corrompido (CRC de {nome})`, `zip com entrada repetida`). O
  caminho seguro é o `safeRelPath` portátil da fiel (barra,
  unidade, absoluto, `.`/`..`, vazio, >1024, byte nulo).
  - Divergência nomeada nº 1: a crate `zip` indexa por nome e
    colapsa duplicatas cruas no mapa (`has_duplicate_names()` só
    booleano) — nesse caso recuso com `zip com entrada repetida`
    **sem o nome**, onde a fiel nomeia a entrada. Duplicatas só de
    forma normalizada (`a//b` × `a/b`) a crate mantém separadas e
    aí o motivo traz o nome, como na fiel.
  - Divergência nomeada nº 2: o link simbólico é detectado pelos
    bits crus do modo POSIX (`external_attributes >> 16`, como o
    `readZip`), não pelo `is_symlink()` da crate, que só os expõe
    para zips feitos em Unix — era o que fazia o primeiro teste
    passar reto.
- O comando devolve `"already"` sem baixar quando o cache confere
  (espelho do retorno `already` do `offerGeogebraOffline`) e
  `"installed"` depois da troca; a falha volta como `Err` com o
  texto fiel da recusa. O `ggb.rs` só ganhou `pub(crate)` no
  `PACK_ENTRY` para compartilhar a entrada conferida.
- Dependências: `sha2 0.11` e `zip 9` (só `deflate-flate2`, sem as
  features padrão que pedem bzip2/zstd fora do cache) — mesmos
  crates/versões já travados no grafo via rustls/updater; o
  `Cargo.lock` ganhou só as 3 linhas das arestas diretas.

## Lacunas nomeadas (não fechadas aqui)

1. **Consentimento do setup**: a pergunta no terminal
   (`consentText`) e os textos do `offerGeogebraOffline` (`Não foi
   possível instalar o GeoGebra offline: …`, a volta ao applet)
   pertencem ao script de terminal da fiel; o porte não tem essa
   superfície. O comando instala quando chamado — quem chamar (UI
   futura) apresenta a pergunta. Sem UI chamadora ainda, o comando
   é a costura pronta, não um fluxo de usuário completo.
2. **A dica da janela offline**: `public/ggb.html` (cópia fiel da
   B.4) ainda manda rodar `npm run geogebra:offline`, script que o
   porte não tem. Mantido verbatim de propósito nesta fatia; a
   troca da dica pelo caminho do porte (`casca_ggb_pack_instalar`)
   vai junto da superfície de UI do item 1.
3. **Remoção do pack** (`removePack`/`--remove` da fiel): sem
   chamador no setup do porte, não portado.
4. **Idioma**: os textos do pack são pt-BR fixos na fiel (terminal
   de setup, fora dos locales); no porte seguem fixos no Rust pelo
   mesmo motivo. Os `ggb.err.*` de runtime seguem nos locales
   byte-fiéis, intocados.

## Testes novos (nomeados, provam o pedido da fatia)

`src-tauri/src/ggb_pack_testes.rs` (módulo `testes_ggb_pack` do
`ggb_pack.rs`), espelhando `desk/tests/geogebra-pack.test.mjs`,
com busca fake nomeada (`BuscadorFalso`) e extração real sobre zips
montados à mão pelo próprio teste:

- `ggb04_pack_presente_valido_serve` — pack válido em disco:
  `pack_instalado` confere e o protocolo serve a entrada e o
  web3d com 200 e o conteúdo certo.
- `ggb04_pack_ausente_baixa_e_instala_valido` — ausente: busca a
  URL esperada, confere, instala (arquivos, `pack.json`
  versão/hash/URL, logs fiéis na ordem, sem resto de pasta
  temporária).
- `ggb04_sha_divergente_recusa_sem_instalar` — hash do zip
  divergente: recusa verbatim com recebido×esperado, extração
  nunca chamada, nenhuma pasta criada.
- `ggb04_download_recusado_texto_fiel` — status não-200 recusa com
  o texto fiel e nada é instalado.
- `ggb04_pack_json_sha_divergente_recusa` — `pack.json` com a
  versão certa e hash errado: o cache não vale.
- `ggb04_pacote_sem_entrada_recusa_e_mantem_anterior` — zip sem a
  entrada recusa com o texto fiel e a instalação anterior fica
  intacta.
- `ggb04_leitor_recusa_suspeito_simbolico_e_duplicado` — `../`
  (nada escrito antes da recusa, nada fora do destino), link
  simbólico e duplicada recusam com os motivos da fiel.
- `ggb04_extrator_de_producao_instala` — o caminho de produção
  (bsdtar aqui, leitor onde não houver) extrai o pacote bom.
- `ggb04_pin_fixado_coerente` — URL carrega a versão fixada, hash
  hex de 64, tamanho > 1 MB, e outro arquivo não confere.

## Saídas reais das suítes

- `cargo test ggb04` via `comum/pesado.sh` (trava única,
  `CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri`,
  `CARGO_NET_OFFLINE=true`), saída em arquivo: **9 passed; 0
  failed** (os 9 testes `ggb04_*` acima).
- `cargo test` completo pela mesma trava: **161 passed; 0 failed;
  1 ignored**. Sem warning novo nos arquivos desta fatia (o
  `instalar_pack` síncrono leva `#[allow(dead_code)]` documentado —
  é a costura dos testes; a produção entra pelo miolo).
- `npm test` (`summa-nativo/tauri`): **529 pass, 0 fail**
  (385 testes/35 falhas antes do `npm ci` neste worktree fresco —
  `ERR_MODULE_NOT_FOUND`, ambiental, sem nenhum JS tocado).
- `npm run verify:fidelidade`: **ok — 673 arquivos** conferem com
  `desk/src` v1.5.3 (nenhum byte divergiu).
- `npm run check`: ok — 230 arquivos. (Nenhum JS foi alterado;
  rodei como sanidade de entrega.)

## Commits

Dois commits locais na branch da fatia, sem `Co-Authored-By`,
sem push/tag: o código+testes+dependências e a documentação
(este resultado + a nota no PARIDADE, sem caixa nova). Os hashes
vão no fecho da entrega.
