# Revisão somente-leitura — correções R3 pós-revisão (diff `75823ce..4f45461`)

Revisor somente-leitura da fatia B.11 "correções R3 pós-revisão"
(commit `4f45461` sobre `75823ce`). Conferidos o diff integral contra
cada achado de `REVISAO-MERGES-R3-ATTACH.md` (1× P1 + 6× P2) e, item a
item, contra a Summa fiel 1.5.3 em `/tmp/summa-nativo-ref` (caminhos
`desk/…`; `tauri/…` são do porte, todos no estado `4f45461`). Sem
build pesado (o orquestrador roda a suíte na árvore mesclada): só
leitura e `node --check` nos JS tocados. Nenhum código de produto foi
editado por esta revisão.

## Veredito

**Apto, com uma ressalva P2 residual de fidelidade no remapeio da
config externa** (detalhe no P1-1). O núcleo de segurança do P1-1 está
correto dos dois lados — executáveis salvos preservados, `piPath` fora
do arquivo final, symlink recusado, escrita 0600, falha virando aviso
em `restoreWarnings` sem rollback total e sem prefixo duplicado — e os
6 P2 estão corrigidos com teste nomeado cada um. A ressalva não planta
executável nem desfaz o restore: é divergência de *quais* matérias são
remapeadas na config externa, a corrigir em follow-up curto.

| Achado | Resultado |
|---|---|
| P1-1 `restoreConfig` sem guarda | Corrigido no núcleo; remapeio mais largo que o fiel (ressalva P2 abaixo) |
| P2-1 `err.zip.inflate` EN | Corrigido |
| P2-2 frases de falha do restore | Corrigido (pt-BR fiel, como no restante do Rust) |
| P2-3 diálogo de pasta / rótulo do filtro | Corrigido |
| P2-4 chaves `err.pkg.local*`/`sessionOutside` | Corrigido |
| P2-5 resíduo no PARIDADE sob o `[x]` | Removido, caixa intacta |
| P2-6 journal sem dedup do `config.json` | Corrigido |

## P1-1 — guarda do `restoreConfig` (`restauracao.rs`) × fiel

Fiel de referência: `desk/src/study-data/restore-config.cjs:15-84`,
`desk/executable-host.cjs:13` e `desk/src/study-data/backup-services.cjs:396-406`.

- **Executáveis salvos preservados.** Porte
  `restauracao.rs:392,394-406` (`CAMPOS_EXECUTAVEL` =
  `claudePath/xournalPath/opencodePath/piPath`; valor salvo se string,
  senão `""` — vazio continua vazio) × fiel `restore-config.cjs:15-20`
  (`keepSavedExecutables` sobre `EXECUTABLE_FIELDS` de
  `executable-host.cjs:13`, mais o `piPath` legado na linha 18). O
  snapshot hostil não vence nenhum dos quatro campos.
- **`piPath` fora do arquivo final.** Porte: `fundir_config_restaurada`
  remove na fusão (`restauracao.rs:483`), depois de fundir
  `{...bruto, ...conhecida}` com `desk` por chave/painéis por índice
  (`:411-458`) e `courses` por id (`:459-482`) × fiel
  `stripExecutableLike` (`restore-config.cjs:25-28`) aplicada em
  `:67-69`. Efeito final idêntico: os três executáveis voltam ao salvo
  e o `piPath` — inclusive o salvo — sai do disco.
- **Alvo symlink recusado, com o texto fiel da fase certa.** Porte
  recusa antes de copiar (`restauracao.rs:633-638`, texto de
  `err.backup.targetSymlink`) × fiel `backup-services.cjs:406` lançando
  `err.backup.targetSymlink` (`desk/src/locales/pt-BR.json:702`),
  embrulhado como aviso em `restore-config.cjs:47`. A segunda checagem,
  na fusão, repete o texto da fase 2 fiel: porte
  `restauracao.rs:705-708` × `restore-config.cjs:63`.
- **Escrita 0600.** Porte `escrever_config_0600` (`restauracao.rs:540-581`):
  temporário no mesmo diretório com `create_new` (`:558`), modo
  `0o600` em unix (`:562`), rename (`:573`), temporário removido em
  qualquer falha (`:574,578`) × fiel `restore-config.cjs:70-72`
  (`flag:'wx', mode:0o600` + rename + `rmSync` em `finally`).
- **Falha vira aviso, sem rollback total.** Staging ausente/ilegível
  (`restauracao.rs:601-605`), config atual ilegível (`:613-616`) e
  symlink (`:633-638`) voltam como `Err` *string de aviso* de
  `restaurar_config_externa`, que o chamador só acumula
  (`restauracao.rs:1305-1309`) e devolve em `restoreWarnings`
  (`:1351`); o `aplicar_internos` (`:1150-1161`) nunca vê essas falhas.
  Textos com o prefixo fiel `Configurações pessoais preservadas: `
  (`restauracao.rs:598,603,614,635`) × `restore-config.cjs:47`; a
  falha de fusão usa `Não foi possível atualizar as matérias nas
  configurações: {e}` (`restauracao.rs:740-742`) × `:80`, restaurando
  os bytes/modo de antes (`restauracao.rs:722-739`) × `:74-79`. No JS,
  o shim soma os avisos do Rust aos da prévia sem perder nenhum
  (`backup-shim.mjs:319-322`) × fiel `:82`.
- **Sem prefixo duplicado.** A mensagem antiga com
  `a restauração falhou e foi desfeita:` dentro do bloco sumiu do
  diff (0 ocorrências no estado `4f45461`); falha de config não passa
  mais pelo embrulho de rollback de `aplicar_internos:1161`, e a
  frase de rollback que resta sai uma vez só (`restauracao.rs:1171`).

### Ressalva P2 residual (remapeio da config externa)

A fiel remapeia a config externa apenas para os grupos *decididos*
(`result.materialsRemapped`: `backup.cjs:266-267,303`, consumidos em
`restore-config.cjs:49`, inclusive na fase 2 mesmo quando a fase 1
falhou, `:49-60`). O porte passa **todos** os grupos do plano
(`restauracao.rs:1192-1196` aplicado na chamada em `:1306`), dentro do
guarda `restaurar_config && external/mesa-config.json` (`:1305`). Logo:
(i) no sucesso, remapeia também grupos `keep`/não-stale/sem arquivos
que a fiel manteria; (ii) na falha da fase 1, não remapeia nada — a
config fica como o laço principal a deixou. O teste nomeado do P1
cristaliza o comportamento largo (fixture sem `stale`/`files` espera
remapeio). Correção curta sugerida ao orquestrador, fora desta
revisão: passar `&remapeadas` (`restauracao.rs:1270-1277`) em vez de
`&grupos`. Não bloqueia o mérito do P1: `from`/`to` vêm do plano
local, nada de executável é plantado e a falha preserva a config
anterior. Limitado e já declarado no RESULTADO da fatia: a fusão vai
sem o `normalize` do núcleo fiel (`restore-config.cjs:67`), inclusive
defaults de `desk`/`courses` em snapshot patológico.

## P2-1 e P2-4 — textos EN e chaves `err.pkg.local*`

- **P2-1.** Porte `backup-textos.mjs:208`
  (`corrupted zip (inflate of {name}): {detail}`) × fiel
  `desk/src/locales/en.json:1118`. O pt-BR (`backup-textos.mjs:96`)
  já conferia com `desk/src/locales/pt-BR.json:1118`.
- **P2-4.** As 4 chaves entraram nas duas tabelas com os valores fiéis:
  pt-BR `backup-textos.mjs:68-71` × `desk/src/locales/pt-BR.json:988-990,1000`;
  en `backup-textos.mjs:180-183` × `desk/src/locales/en.json:988-990,1000`
  (uso fiel em `desk/src/study-data/adopt-package.cjs`).

## P2-2 — frases fiéis das falhas de restore no Rust

- `frase_falha_restauracao` (`restauracao.rs:1169-1177`):
  `restauração falhou e foi revertida: {causa}` e
  `… (rollback incompleto: {detalhe})` × fiel
  `desk/src/locales/pt-BR.json:698-699`, lançadas em
  `desk/src/study-data/backup.cjs:307`. Consumida uma única vez em
  `restauracao.rs:1153-1161` — sem o prefixo duplicado do P1-1.
- Plano ausente sem sufixo inventado: `restauracao.rs:1078`
  (`prévia não encontrada: {plan_id}`) × fiel
  `desk/src/locales/pt-BR.json:697` via `backup.cjs:195`.
- São os textos **pt-BR** fiéis; em locale en o painel seguirá vendo
  pt-BR embutido do Rust — a convenção já registrada do porte e
  declarada no RESULTADO da fatia, não regressão deste diff. As
  paráfrases curtas de `copia.rs` fora do restore ficaram fora do
  achado, como na revisão original.

## P2-3 — pasta com criar-nova e rótulo do filtro pelo locale

- **Criar pasta nova.** Fiel pede `createDirectory`
  (`desk/study-backup-host.cjs:15`). Porte: tipo novo só do backup,
  `pasta-criar` no shim (`shim-boot.mjs:3541`) →
  `set_can_create_directories(true)` (`janela.rs:862-869`), com a
  costura de prova aceitando o tipo como pasta (`janela.rs:818`) e o
  tipo antigo `pasta` intacto (`janela.rs:861`). A guarda
  `dialogo_permite_criar_pasta` (`janela.rs:841-843`) mantém o
  criar-pasta-nova restrito ao backup.
- **Rótulo pelo locale.** Fiel usa `backup.fileFilter`
  (`desk/study-backup-host.cjs:53`; `Matéria da Summa` em
  `desk/src/locales/pt-BR.json:218`, `Summa course` em
  `desk/src/locales/en.json:218`). Porte: o shim passa `filtro` pelo
  locale vigente (`shim-boot.mjs:3545`), `casca_escolher` ganhou o
  parâmetro (`janela.rs:888-897`) e `rotulo_filtro_materia`
  (`janela.rs:832-837`) usa o rótulo recebido com default pt-BR fiel;
  o texto fixo `Summa matéria` sumiu (`janela.rs:872-874`). Os dois
  chamadores internos de `casca_escolher` passaram o `None` novo
  (`lib.rs:328,340`); os chamadores JS dos demais tipos omitem
  `filtro`, o que é seguro: no Tauri usado aqui chave ausente de
  parâmetro `Option` deserializa como `None`.
- O painel nativo em si (criar pasta no macOS, nome visível do filtro)
  não roda headless: provados a fiação JS→comando e os seletores
  puros. Limite já declarado no RESULTADO da fatia.

## P2-6 — dedup do journal

- `registrar_no_diario` (`restauracao.rs:493-521`) confere o caminho
  nas listas antes do push e agora serve ao laço principal
  (`restauracao.rs:1290-1294`) e à devolução da config
  (`restauracao.rs:649,651`), com `config_nav_diario`
  (`restauracao.rs:523-536`) evitando recopiar o backup prévio quando
  o `config.json` já entrou pelo plano × fiel
  `journal.replaced.find`/`journal.created.includes`
  (`desk/src/study-data/backup.cjs:277,281`).

## P2-5 — resíduo do PARIDADE sob o `[x]`

O item segue `[x]` (`summa-nativo/fase-1/PARIDADE.md:169`) e os dois
resíduos que negavam a virada saíram; o texto passou a registrar a
virada no merge e a nota datada da revisão fecha o item sem mudar
nenhuma caixa (`PARIDADE.md:173-186`, conferido no diff). Só
documentação, como no achado.

## Restrições da fatia — `casca-real/src/`, `casca.html`, testes

- `casca-real/src/` intocado: `git diff 75823ce..4f45461 --` nesse
  caminho é vazio (0 linhas); o commit toca só os shims irmãos.
- `casca.html` regerado coerente: os hunks espelham exatamente os
  shims tocados (4 chaves × pt/en, `err.zip.inflate` EN,
  `restoreWarnings` do shim, `pasta-criar`/`filtro` do boot) e o hash
  do CSP recalculado bate com o bloco embutido (3 ocorrências;
  gerador em `scripts/gerar-shim-casca.mjs:111,123-128`). Conferidos
  por contagem e por recomputo do SHA-256 do bloco nos dois estados.
- Teste nomeado por correção:
  JS `tests/casca-b11-r3-revisor-fixes.test.mjs` — P2-1 `:15`, P2-4
  `:26`, P1-1 `:99` (avisos do Rust somados aos da prévia),
  P2-3 `:143`, P2-5 `:153`;
  Rust `restauracao.rs` — P1-1 `:1500,1541,1563,1581` (hostil, sem
  staging, ilegível, symlink unix), P2-6 `:1605`, P2-2
  `:1629,1637,1652`;
  Rust `janela.rs` — P2-3 `:1362,1382`. O fake do teste R3 só aprendeu
  o tipo `pasta-criar`, nenhum assert mudou.
- `node --check` passou nesta revisão nos 5 JS tocados
  (`backup-textos.mjs`, `backup-shim.mjs`, `shim-boot.mjs` e os dois
  testes).

## O que não foi coberto

- Nenhum build ou suíte foi rodado por instrução (sem `cargo`, sem
  bundle, sem `test:janela`): os números do RESULTADO da fatia
  (npm 569/569, cargo 188/0/1, gates locais) são alegação da fatia,
  não reverificados aqui — a suíte completa é a do orquestrador na
  árvore mesclada. Os testes Rust novos foram lidos, não executados;
  o de rollback parcial (`restauracao.rs:1652`) depende de permissão
  unix não-root para forçar o rollback incompleto.
- Runtime não exercitado: diálogo nativo real de criar pasta e o
  rótulo visível do filtro, restore real de snapshot com config
  externa, e o locale en fim a fim (a tabela permitiu conferir os
  textos; o caminho en do diálogo está provado só no seletor puro).
- A ressalva do remapeio acima e o limite sem-`normalize` já declarado
  no RESULTADO da fatia. Um `config.json` que venha como entrada comum
  do plano principal segue a via já existente do porte (fora do bloco
  do achado); a guarda nova cobre a via external/`restoreConfig`.

