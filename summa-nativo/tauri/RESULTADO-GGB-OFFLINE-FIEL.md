# Resultado GGB offline fiel — convite, dica e remoção do GeoGebra offline como a 1.5.3

17/12/2026 (~09:45 BRT). Worktree
`/Volumes/Hd 1tb/summa-slices/restauro-curso-fiel`, branch `t3/ggb-offline-fiel`
a partir de `1590baf2` (`t3/restauro-curso-completo`), sem push/merge. Só
`summa-nativo/` foi tocado; `casca-real/src/` intacto (`verify:fidelidade` 673
abaixo), `casca-real/` e `casca.html` intocados (shim não mudou — gerador não
rodou). Nada de app/fiel/build/rede real; testes com diretórios temporários
apagados.

## Aviso de premissa (A21 desatualizada na base)

A base `1590baf2` já trazia `c19a3a07` (`ggb-consentimento (B.11 GGB-04)`),
que está em `summa-nativo/fase-1` e em `origin/summa-nativo/fase-1` (`7f64b4cc`).
Por isso a premissa do inventário A21 não batia inteira com a worktree:

- `summa-nativo/tauri/src-tauri/src/ggb_consentimento.rs` já existia (espelho de
  terminal `--geogebra-offline [--yes] [--remove]`);
- `summa-nativo/tauri/public/ggb.html:126` **não** mandava mais rodar
  `npm run geogebra:offline`: a fatia anterior tinha trocado a dica pelo texto
  inventado `summa-nativo-tauri --geogebra-offline`;
- `--remove` era reconhecido, mas só imprimia um aviso de limite e saía com
  código 2, sem apagar nada (`removePack` não portado).

O que faltava de fato, e foi feito aqui: restaurar a dica literal da 1.5.3,
portar a remoção (`removePack`/`--remove`) no único lugar onde a fiel tem
chamador e alinhar as dicas de texto ao literal fiel, sem inventar comando.

## A fiel (v1.5.3, leitura em `~/Developer/summa/desk`)

### Onde o usuário vê o convite/consentimento

- **Só no terminal do setup de desenvolvimento**, nunca no app publicado:
  - `desk/scripts/geogebra-offline.mjs:50-68` — `offerGeogebraOffline`
    (cache válido → `already`; `choice:'no'` → `skipped`; pergunta; instala;
    falha → `failed`).
  - Chamadores: `desk/scripts/setup.mjs:43-46` (`npm run setup`, flags
    `--geogebra`/`--no-geogebra`) e `desk/package.json:33`
    (`"geogebra:offline": "node scripts/geogebra-offline.mjs"`); documentado em
    `desk/SETUP.md:27-35`.
  - O payload publicado **não** leva esses scripts:
    `desk/bundle-runtime.cjs:51` copia `ggb.html`, `package.json` etc., e
    `desk/bundle-runtime.cjs:65-68` copia só `scripts/install-app.mjs` para
    `scripts/`. Logo o usuário da 1.5.3 publicada nunca vê o convite (o
    `package.json` do bundle até lista o script, mas o arquivo não existe).
  - Runtime só decide cache: `desk/geogebra-host.cjs:144`
    (`offline=!!readInstalledPack(ggbPackDir)`); nunca oferece nem baixa.
  - `desk/first-run.cjs`: zero ocorrências de `geogebra`/`offline` (primeiro
    arranque em GUI não oferece nada).
  - Locales: nenhuma chave de consentimento/oferta em
    `desk/src/locales/pt-BR.json` nem `en.json` (o único `ggb.*Offline` é
    `ggb.err.appletTimeoutOffline`, runtime, pt-BR:1463).
- **Dica da janela offline no mesmo lugar** (`desk/ggb.html:41`, bloco principal
  da página): offline mostra
  `Recarregue a aba. Se continuar assim, rode npm run geogebra:offline para baixar o pacote de novo.`
  (prefixo de `ggbFail`: `Não foi possível carregar o GeoGebra. `); online
  mostra `Verifique a conexão com a internet e recarregue a aba.`. É a mesma
  frase na fonte 1.5.3 e no payload publicado (o `.app` instalado nesta máquina
  é 1.5.2 e traz a mesma linha; a 1.5.3 é a tag/`~/Developer/summa` conferida).

### Texto exato pt-BR (não há texto em inglês; tudo fixo fora dos locales)

- `LICENSE_URL` (`desk/scripts/geogebra-offline.mjs:20`):
  `https://www.geogebra.org/license`.
- `consentText` (`:23-30`), com os valores do pin 5.4.932.1 da fiel:
  ```
  GeoGebra offline: o pacote oficial 5.4.932.1 (cerca de 32 MB de download, 116 MB no disco)
  será baixado de https://download.geogebra.org/installers/5.4/geogebra-math-apps-bundle-5-4-932-1.zip para desk/.runtime/geogebra/.
  Ele é do GeoGebra, sob a licença não comercial de https://www.geogebra.org/license: uso pessoal e sem fins comerciais, com o aviso "Made with GeoGebra®".
  A Mesa não distribui o pacote; ao baixar você aceita essa licença. Sem ele, a aba GeoGebra continua usando o applet da web.
  ```
- `askYesNo` (`:38-43`): sem terminal (não-TTY) é não (`:39`); só
  `/^\s*(s|sim|y|yes)\s*$/i` é sim (`:41`).
- Pergunta (`:55`): `Baixar o GeoGebra offline agora? [s/N] `.
- Já instalado (`:51`): `GeoGebra offline ${PACK.version} já está em ${dir}.`
- Pulado (`:56`): `GeoGebra offline pulado. Para baixar depois: npm run geogebra:offline`
- Instalado (`:61`): `GeoGebra offline ${PACK.version} pronto em ${dir}. Reabra a Mesa para ele valer.`
- Falha (`:64-65`): `Não foi possível instalar o GeoGebra offline: ${error.message}` e
  `A aba GeoGebra segue usando o applet da web. Tente de novo com: npm run geogebra:offline`
- Removido (`:74`): `GeoGebra offline removido; a aba volta ao applet da web.`
- Inglês: **não existe** — `consentText` e `offerGeogebraOffline` são pt-BR
  fixos, fora de `src/locales`.

### O que `removePack` faz

- `desk/geogebra-pack.cjs:146`:
  `function removePack(dir){fs.rmSync(dir,{recursive:true,force:true});}` —
  apaga a pasta inteira do pacote (`pack.json` + `GeoGebra/`) recursivamente;
  `force` torna pasta ausente um sucesso silencioso (idempotente).
- Único chamador na fiel: `desk/scripts/geogebra-offline.mjs:72-74`
  (`--remove` no terminal): `removePack(packDirFor(path.resolve(desk,'..')));`
  e `console.log('GeoGebra offline removido; a aba volta ao applet da web.');`,
  saída 0 (sem `process.exitCode`). Sem chamador no app (grep em v1.5.3 só
  acha script, export e testes); o runtime volta ao applet da web porque
  `readInstalledPack` (`desk/geogebra-pack.cjs:43-52`) passa a devolver `null`.

## O que mudou no porte

- `summa-nativo/tauri/public/ggb.html:126`: a dica offline volta à frase
  literal da 1.5.3 (`npm run geogebra:offline`), removendo o comando inventado
  `summa-nativo-tauri --geogebra-offline`; a dica online já era a fiel.
- `src-tauri/src/ggb_pack.rs`: novo `pub fn remover_pack(dir)` espelhando
  `removePack`/`rmSync(dir,{recursive:true,force:true})`: apaga a pasta
  inteira, pasta ausente é `Ok`, arquivo/link no lugar também é removido;
  erro do sistema nomeia o caminho recebido e a causa.
- `src-tauri/src/ggb_consentimento.rs`:
  - `COMO_BAIXAR_DEPOIS = "npm run geogebra:offline"` (literal fiel de
    `:56,65`; some o `summa-nativo-tauri --geogebra-offline` inventado);
  - `REMOCAO_CONCLUIDA` e `remover_pack_terminal(dir, registrar)`: apaga com
    `remover_pack` e registra a linha literal `:74`; código 0 no sucesso;
  - `executar_oferta_terminal` com `--remove` agora apaga o pacote e sai 0
    (antes só avisava limite e saía 2); o `--remove` nunca instala nem
    pergunta;
  - removido `nome_do_executavel` (ficou sem uso).
  - O espelho de terminal continua sendo o único chamador de instalar/remover
    (a fiel não tem chamador no app); `casca_ggb_pack_instalar` segue
    registrado sem chamador de shim/GUI, e nenhuma tela nova foi criada.
- `src-tauri/src/ggb_consentimento_testes.rs`: teste da dica agora exige a
  frase literal da 1.5.3 e a ausência do comando inventado; dois testes novos
  de remoção (ponta a ponta pelo `executar_oferta_terminal` com
  `SUMMA_NATIVO_GGB_PACK` temporário; e aviso literal + pasta ausente =
  sucesso).
- `tests/casca-ggb-offline-fiel.test.mjs` (novo): executa o script principal
  de `public/ggb.html` em VM mínima e dispara o timeout de 20 s, provando o
  texto exibido em `#ggb-error` nos modos offline e online.
- Mantidas (documentadas como adaptações da fatia anterior) as diferenças de
  valor no consentimento do porte: pin 5.4.938.0 (URL 932.1 da fiel responde
  404), destino efetivo `<dados>/geogebra` em vez de `desk/.runtime/geogebra`,
  e omissão de `, 116 MB no disco` (descompactado do 938.0 não medido; não se
  inventa número).

## Vermelho → verde (saídas reais)

- Vermelho JS (`node --test tests/casca-ggb-offline-fiel.test.mjs`, exit 1):
  ```
  ✖ janela offline do porte mostra a mesma dica da 1.5.3, sem comando inventado
    + 'Não foi possível carregar o GeoGebra. Recarregue a aba. Se continuar assim, rode summa-nativo-tauri --geogebra-offline para baixar o pacote de novo.'
    - 'Não foi possível carregar o GeoGebra. Recarregue a aba. Se continuar assim, rode npm run geogebra:offline para baixar o pacote de novo.'
  ```
  Verde JS: `tests 2, pass 2, fail 0` (exit 0).
- Vermelho Rust (`../../comum/pesado.sh cargo test --lib ggbconsent_remove -- --nocapture`,
  `CARGO_HOME=/Volumes/Hd 1tb/summa-slices/cargo-home`,
  `CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri`,
  `CARGO_NET_OFFLINE=true`, `CARGO_PROFILE_DEV_DEBUG=line-tables-only`, exit 101):
  ```
  Remoção do pacote offline do GeoGebra não portada no porte Tauri (limite nomeado da fatia GGB-04-consentimento): nada foi removido.
  assertion `left == right` failed: a remoção termina com sucesso, como o --remove fiel
    left: 2
   right: 0
  test result: FAILED. 0 passed; 1 failed; 0 ignored; 0 measured; 358 filtered out
  ```
- Verde Rust (`cargo test --lib ggbconsent` pela trava, exit 0):
  `test result: ok. 14 passed; 0 failed; 0 ignored; 0 measured; 346 filtered out`.
  Completo pela trava (`cargo test --lib`, exit 0):
  `test result: ok. 359 passed; 0 failed; 1 ignored; 0 measured; 0 filtered out`.
  Sem warning novo nos arquivos desta fatia (11 warnings pré-existentes de
  outros módulos).
- `~/Library/Caches/summa-nativo/target-tauri/debug` apagado ao fim pela
  trava (`../../comum/pesado.sh rm -rf .../debug`, exit 0, diretório ausente).

## Gates

- `bash -c 'npm test'` (exit 0):
  `tests 1098, suites 9, pass 1095, fail 0, cancelled 0, skipped 3, todo 0`
  (`duration_ms 61965.5`).
- `bash -c 'npm run check'` (exit 0):
  `check: sintaxe ok em 414 arquivos.`
- `bash -c 'npm run verify:fidelidade'` (exit 0):
  `verify:fidelidade: ok — 673 arquivos conferem com desk/src v1.5.3 (nenhum byte divergiu).`
- Gerador de `casca.html`: não rodou porque o shim não mudou
  (`casca-real/` e `casca.html` fora do diff; `public/ggb.html` é página
  separada, embutida no Rust via `include_str!`).

## Lacunas

- A dica restaurada (`npm run geogebra:offline`) é letra fiel, mas não existe
  no porte (não há `scripts/geogebra-offline.mjs` nem script no
  `package.json`, que não pode ser tocado); na fiel publicada o script também
  não entra no payload. Defeito visível repetido por paridade, não corrigido
  porque o pedido manda não inventar texto.
- A 1.5.3 publicada não tem superfície de convite/consentimento no app; o porte
  também não tem (nem tela, nem diálogo, nem chave de locale). O espelho de
  terminal `--geogebra-offline [--yes] [--remove]` é o análogo do script de
  setup de desenvolvimento, fora da GUI.
- Consentimento do porte difere em valores do pin (5.4.938.0 × 5.4.932.1),
  caminho de destino exibido e omissão do tamanho em disco (não medido).
- `--remove` com erro de sistema imprime `caminho: erro` e sai 1 (a fiel
  deixa a exceção do `rmSync` subir); caso de permissão negada não foi
  exercitado.
- Caminho real de TTY (pergunta), download real e remoção do pacote real não
  foram executados (regra: sem app/fiel/rede/dados reais); a prova é fake
  nomeado + zip sintético + diretório temporário.
- `casca_ggb_pack_instalar` continua registrado sem chamador de shim (a fiel
  não tem chamador no app); o terminal usa o miolo
  `instalar_pack_producao`.
