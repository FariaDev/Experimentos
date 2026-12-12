# Resultado B.11 GGB-04 (consentimento) — superfície chamadora do pack GeoGebra

Fatia sobre a branch `summa-nativo/fase-1` (worktree
`t3-6d771231-895ae7eabc9864b3`). Só `summa-nativo/` foi tocado;
`casca-real/src/` intacto (verify:fidelidade abaixo). Nenhum
lançamento de app nesta fatia: testes unitários com diretórios
temporários e fixture sintética, sem contato com dado real (guarda
de isolamento não invocada porque nada foi lançado; o caminho de
terminal de produção não foi executado).

Fecha a lacuna 1 do `RESULTADO-B11-GGB04.md` (superfície chamadora
de consentimento) e a lacuna 2 (dica da janela offline), 1:1 com a
fiel 1.5.3 da cópia de consulta `/tmp/summa-nativo-ref`. A lacuna 3
(remoção do pack) segue fora de escopo, como limite nomeado abaixo.

## A superfície fiel (terminal do setup, só leitura)

A oferta de download offline **não existe no app** da 1.5.3 — nem
tela, nem diálogo, nem chave de locale. Ela vive só no setup de
desenvolvimento:

- `desk/scripts/geogebra-offline.mjs` é a superfície inteira:
  - `consentText(pack)` (linhas 23–30): o texto do consentimento em
    **pt-BR fixo** — versão/tamanhos do pin, URL oficial, licença
    não comercial com o aviso "Made with GeoGebra®", "A Mesa não
    distribui o pacote" e a volta ao applet da web. Nenhuma chave
    correspondente existe nos locales (busca por `consent`/
    `Baixar o GeoGebra` em `desk/src/locales/pt-BR.json` e
    `en.json`: zero; as chaves `ggb.*` dos locales são do runtime,
    não da oferta). **Não há texto em inglês na fiel.**
  - `askYesNo` (linhas 38–43): pergunta s/N no terminal; sem
    terminal (CI, pipe) a resposta é **não**; só `s|sim|y|yes`
    (sem caixa) é sim.
  - `offerGeogebraOffline` (linhas 50–68): cache válido →
    `already` sem perguntar; `choice: 'no'` → `skipped` em silêncio;
    senão loga o `consentText` e pergunta `Baixar o GeoGebra
    offline agora? [s/N] ` — recusa → `skipped` com a dica
    `npm run geogebra:offline`; aceite → `install` uma vez e
    `installed` com "Reabra a Mesa para ele valer."; falha →
    `failed` com `Não foi possível instalar o GeoGebra offline: …`
    e "A aba GeoGebra segue usando o applet da web."
  - O `main` do script (linhas 70–79): `--yes` é o consentimento
    dado (não pergunta), `--remove` chama `removePack` (linhas
    72–74, `GeoGebra offline removido; …`).
- Quem chama no setup: `desk/scripts/setup.mjs:43-46`
  (`--geogebra` → `yes`, `--no-geogebra` → `no`, senão pergunta) e
  o atalho `npm run geogebra:offline` (`desk/package.json:33`),
  documentado em `desk/SETUP.md:27-35`.
- A instalação é o `installPack` já portado no GGB-04
  (`desk/geogebra-pack.cjs:122-143` × `ggb_pack.rs`).
- Em runtime a fiel **nunca** oferece o download: o host só decide
  cache (`desk/geogebra-host.cjs:144`, `readInstalledPack`) e a
  janela offline só avisa no erro de carga para rodar
  `npm run geogebra:offline` (`desk/ggb.html:41`).
- O primeiro arranque em GUI também não oferece nada: busca por
  `geogebra`/`offline` em `desk/first-run.cjs`: zero ocorrências.

## O porte antes desta fatia

O comando `casca_ggb_pack_instalar` existia (`ggb_pack.rs`, pin
5.4.938.0 com tamanho+SHA-256 conferidos, troca atômica) **sem
chamador**: nenhum shim, tela ou terminal o invocava, e a dica da
janela offline (`public/ggb.html:126`) mandava rodar
`npm run geogebra:offline`, script que o porte não tem — caminho
morto para o usuário do porte. Não havia script de setup de
terminal no porte (o `main.rs` só chama `run()`; sem subcomando).

## DECISÕEs desta fatia

1. **Superfície: terminal espelhado na porta do binário.**
   Provado acima que a superfície fiel é o terminal do setup e que
   não há equivalente em GUI na fiel nem no porte, o menor espelho
   possível é a mesma superfície de terminal: novo módulo
   `src-tauri/src/ggb_consentimento.rs` com `texto_consentimento`
   (o `consentText`), `resposta_afirmativa` (o predicado do
   `askYesNo`) e `oferecer_instalacao_offline` (o
   `offerGeogebraOffline`, com pergunta/instalação/log por
   parâmetro como na fiel), fiado em `lib.rs`: com
   `--geogebra-offline [--yes]` o processo roda a oferta **antes**
   da janela e sai com o código dela (`failed` → 1, como o
   `process.exitCode=1` fiel). Aceitar chama a instalação de
   produção existente (núcleo extraído de
   `casca_ggb_pack_instalar` para `instalar_pack_producao`, sem
   mudar comportamento do comando); recusar, `--no` ou stdin sem
   terminal segue o caminho fiel: nada baixa e a aba continua no
   applet da web. Nenhuma tela nova foi inventada — a oferta pela
   GUI (ex.: pelo diálogo nativo que o shim já tem) segue **limite
   nomeado**, não escopo desta fatia.
2. **Texto do consentimento sem o tamanho em disco.** O gabarito
   fiel traz `{unpackedMegabytes} MB no disco` (116 no pin 932.1);
   o descompactado do pin do porte (5.4.938.0) nunca foi medido
   (o download da B.4 registrou só bytes+hash), então a linha 1 do
   porte diz só `cerca de 32 MB de download`. Número inventado não
   entra no texto; o restante é verbatim.
3. **Destino e dica verdadeiros no porte.** Onde a fiel escrevia
   `para desk/.runtime/geogebra/.`, o porte escreve a pasta
   efetiva do pacote (`<dados>/geogebra` ou `SUMMA_NATIVO_GGB_PACK`);
   onde a fiel dizia `npm run geogebra:offline` (recusa, falha e a
   dica da janela offline em `public/ggb.html:126`), o porte diz
   `summa-nativo-tauri --geogebra-offline` — o único caminho que
   existe nele. Os demais textos (licença, pergunta, `already`,
   `skipped`, `installed`, `failed`) são verbatim.
4. **Idioma: só pt-BR, como na fiel.** O espelho não tem parâmetro
   de idioma: o consentimento é pt-BR fixo fora dos locales nos
   dois lados. Os `ggb.err.*` de runtime seguem byte-fiéis.
5. **`--remove` reconhecido, não portado.** Com
   `--geogebra-offline --remove`, o porte avisa o limite nomeado e
   sai com código 2 sem tocar em nada — nunca instala por engano.
   A remoção do pack (apagar a pasta) segue **fora de escopo**,
   dono: fatia de remoção do pack (lacuna 3 do GGB-04).

## O que foi fiado

- `src-tauri/src/ggb_consentimento.rs` (novo): `LICENCA_URL`,
  `PERGUNTA_BAIXAR`, `EscolhaOferta` (`Sim`/`Nao`/`Perguntar` =
  `yes`/`no`/`ask`), `texto_consentimento`, `resposta_afirmativa`,
  `oferecer_instalacao_offline` (retornos `already`/`skipped`/
  `installed`/`failed` idênticos aos da fiel), pergunta real de
  terminal (sem TTY é não, como o `askYesNo`), leitura de
  `--geogebra-offline [--yes] [--remove]` e o executor de terminal.
- `src-tauri/src/ggb_pack.rs`: o miolo de download+instalação virou
  `instalar_pack_producao` (público), usado pelo comando existente
  (comportamento idêntico: `already` sem baixar, logs `[ggb-pack]`
  preservados) e pela oferta; `sha256_hex` virou `pub(crate)`;
  o módulo de testes virou `pub(crate)` para a fixture de zip ser
  compartilhada sem duplicação.
- `src-tauri/src/lib.rs`: `mod ggb_consentimento` e o desvio em
  `run()` antes do `Builder` — só com a flag; sem ela, o app abre
  a janela exatamente como antes (`--pdf` intacto).
- `public/ggb.html:126` (cópia do porte, fora de `casca-real/src/`):
  a dica do erro offline aponta para o espelho
  (`summa-nativo-tauri --geogebra-offline`) em vez do script npm
  inexistente. Nenhum shim foi tocado — sem regen de `casca.html`.

## Testes novos (nomeados)

`src-tauri/src/ggb_consentimento_testes.rs`, espelhando
`desk/tests/geogebra-offline-script.test.mjs` (pergunta, instalação
e log como fakes nomeados em `EspiaoOferta`; integração com zip
sintético montado à mão e a instalação real):

- `ggbconsent_texto_verbatim_ptbr_do_pin_do_porte` — o texto inteiro
  igual ao gabarito fiel com os valores do pin do porte (versão,
  32 MB, URL, licença, "A Mesa não distribui", destino efetivo).
- `ggbconsent_nao_pula_sem_perguntar_nem_instalar`
- `ggbconsent_recusa_nao_instala_e_diz_como_baixar_depois` —
  pergunta literal `[s/N]` uma vez, nada instala, licença antes da
  recusa, dica do caminho do porte.
- `ggbconsent_aceite_instala_uma_vez_e_avisa_reabrir` — instala uma
  vez na pasta pedida, licença antes de "pronto em", "Reabra a Mesa".
- `ggbconsent_sim_nao_pergunta` (`--yes` já é o consentimento)
- `ggbconsent_falha_mantem_applet_web_e_dica`
- `ggbconsent_ja_instalado_nao_pergunta_nem_instala` — linha
  `já está em` verbatim com a pasta pedida.
- `ggbconsent_resposta_afirmativa_so_s_sim_y_yes` — os 7 casos da
  fiel mais ` sim ` com espaços.
- `ggbconsent_aceite_instala_pacote_sintetico_com_hash_conferido` —
  aceite → instalação real: busca a URL uma vez, confere o hash
  ("Hash conferido. Extraindo…" antes de "pronto em"), grava
  `pack.json` com o SHA da fixture, sem resto de pasta temporária.
- `ggbconsent_recusa_nao_cria_pasta_do_pacote` — recusa com a
  instalação real fiada: nem busca a URL, pasta nunca criada.
- `ggbconsent_argumentos_da_linha_de_comando` — sem flag principal
  nenhuma oferta (nem com `--yes` sozinho); `--remove` reconhecido.
- `ggbconsent_dica_do_erro_offline_aponta_para_o_espelho` — a dica
  de `public/ggb.html` aponta para a flag do porte e não cita mais
  o `npm run` inexistente.

## Saídas reais das suítes

- `cargo test ggbconsent` via `comum/pesado.sh` (trava única,
  `CARGO_TARGET_DIR=~/Library/Caches/summa-nativo/target-tauri`,
  `CARGO_NET_OFFLINE=true`): **12 passed; 0 failed** (os 12 testes
  `ggbconsent_*` acima). Uma primeira corrida falhou em
  `future cannot be sent between threads safely` (o registrador do
  núcleo assíncrono sem `Send + Sync`); corrigida a assinatura das
  costuras e os espiões para `Mutex`, verde na segunda.
- `cargo test` completo pela mesma trava: **178 passed; 0 failed;
  1 ignored** (166 da base + 12 novos). Sem warning nos arquivos
  desta fatia.
- `npm test` (`summa-nativo/tauri`, após `npm ci` neste worktree):
  **551 pass, 0 fail**.
- `npm run verify:fidelidade`: **ok — 673 arquivos** conferem com
  `desk/src` v1.5.3 (nenhum byte divergiu; `casca-real/src/`
  intocado, nenhum shim tocado — sem regen de `casca.html`).
- `npm run check`: ok — 237 arquivos.

## Limites honestos

- **Remoção do pack não portada** (lacuna 3 do GGB-04, fora de
  escopo): `--geogebra-offline --remove` só avisa o limite (código
  2); apagar o pacote hoje é manual, apagando a pasta. Dono: fatia
  de remoção do pack.
- **Oferta só no terminal**: não há oferta pela GUI — nem na fiel
  (que também é só terminal do setup), nem no porte. Quem abre o
  app sem o pack segue no applet da web sem ser perguntado, como
  na 1.5.3. Uma oferta na primeira abertura seria tela nova,
  fora do espelho fiel.
- **Tamanho em disco omitido** do texto (DECISÃO nº 2): o
  descompactado do 5.4.938.0 não foi medido.
- **Pin 5.4.938.0** segue o do GGB-04/B.4 (a URL 932.1 da fiel é
  404 hoje); o texto cita o pin do porte, não o da fiel.
- O caminho de produção (pergunta real no TTY + download real)
  **não foi executado** nesta fatia (nada foi lançado; rede e
  pacote real fora dos testes, por regra). A prova é a oferta com
  fakes nomeados + a instalação real sobre fixture sintética.

## Commits

Dois commits locais na branch da fatia, sem `Co-Authored-By`,
sem push/tag: código+testes e documentação (este resultado + nota
datada no PARIDADE, sem caixa nova). Os hashes vão no fecho da
entrega ao orquestrador.

## Rebase-prep B.11 sobre `caa6f4f` (sem merge, sem push)

Cherry-pick de `f9164ca` + `987cb01` sobre
`refs/heads/summa-nativo/fase-1` (`caa6f4f`) na branch
`t3/b11-ggb04-rebase-prep`, nesta ordem, sem tocar
`casca-real/src/`. Ambos aplicaram **sem conflito** (nenhuma
resolução manual):

| Arquivo | Conflito | Resolução |
| --- | --- | --- |
| `src-tauri/src/lib.rs` | auto-merge limpo | União conferida: `git diff caa6f4f HEAD` = só o acrescimo do pack (`mod ggb_consentimento` + gancho `--geogebra-offline` em `run()`); nada da base perdido |
| `fase-1/PARIDADE.md` | auto-merge limpo | +22 linhas (nota da fatia), sem remoção |
| `scripts/gerar-shim-casca.mjs` | nenhum (pack não tocou) | União já presente na base: `config-shim`, `pdf-grants-shim`, `link-confirm-shim`, `mini-shim`, `quadro-abrir-shim`, `midia-shim`, `backup-textos`, `backup-regras`, `backup-metodos-shim`, `backup-shim` em `MODULOS_EMBUTIDOS` e no regex. `phone-shim`, `menu-alt-shim` e `atualizador-componentes-shim` **não existem** nem na base nem no pack (`git ls-tree -r caa6f4f casca-real/` sem os três; `shim-boot.mjs` não os importa), logo não entraram — incluí-los em `MODULOS_EMBUTIDOS` quebraria a geração com ENOENT. Nenhum módulo perdido |
| `casca.html` | nenhum (pack não tocou) | `--ours` desnecessário; `node scripts/gerar-shim-casca.mjs` duas passagens, ambas `shim inalterado (sha256-N5NzpuHrnoXMBtyv5z3ceDZ2Rprzl1kDfCRmSPtLLx8=)` |
| `src-tauri/gen/schemas` | — | Sem churn (`git status` limpo após as provas); nada a reverter |

Provas na árvore rebaseada (saída em arquivo, nunca pipe para
`tail`; `CARGO_TARGET_DIR` só pelo symlink compartilhado
`~/Library/Caches/summa-nativo/target-tauri`; disco:
28.665.208 KiB livres em `/`, piso de 26.214.400 KiB respeitado):

- `cargo test ggbconsent` via `comum/pesado.sh` a partir de
  `src-tauri`: **12 passed; 0 failed** (190 filtered out).
  Complemento: `cargo test ggb_pack`: **9 passed; 0 failed**.
- `npm test` completo: **569 pass; 0 fail**.
- `npm run verify:fidelidade`:
  `ok — 673 arquivos conferem com desk/src v1.5.3`.
- `git diff caa6f4f HEAD -- casca-real/src/`: **vazio** (e
  `casca-real/` inteiro vazio).

Nenhum teste nomeado da fatia falhou pela base nova; nenhuma
correção além do cherry-pick foi necessária.
