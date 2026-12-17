# RESULTADO — módulo de estado travado + hash no par (estado-travado)

16/12/2026. Worktree `/Volumes/Hd 1tb/summa-slices/estado-travado`, branch
`t3/estado-travado`, base `t3/sem-semente-revisao` `d925c5a8`.
Sem build, sem abrir app/fiel, sem recapturar, `casca-real/*.mjs` e
`casca-real/src` intocados, `ESTADO.md`/`PARIDADE.md` intocados.

## 1. API de `scripts/semente-estado-travado.mjs`

Arquivo único (479 linhas), ESM com `// @ts-check`, sem dependência de
produto além dos núcleos gerados `reviewschedule.core.js` e
`studystats.core.js` (os mesmos que `semente-b11f3` já usava).

Exports principais:

- `NOMES_ESTADO_TRAVADO`: lista congelada dos presets (`mesa-limpa`,
  `plano-congelado`, `plano-congelado-vazio`, `revisao-b7a`,
  `plano-com-prova-b11f6`).
- `montarEstadoTravado(nome, {lado, raiz, ...})`: grava o estado do lado
  (`fiel` = runtime com `desk.json`/`config.json`/lojas na raiz; `porte` =
  casca com `estado.json`/`config.json`/`janela-limites.json`/lojas em
  `estudo/`), incluindo `studyPlan` nos três lugares da fiel (desk raiz,
  `courseStates[cid].studyPlan` e `courseStates[cid].state.studyPlan`) ou
  em `estado.json` do porte. Devolve
  `{nome, lado, raiz, hash, arquivos, estado}` (o hash é relido do disco na
  mesma projeção do `conferir`).
- `conferirEstadoTravado({nome, lado, raiz, hashDeclarado})`: lê o disco
  depois do boot, projeta os dados na mesma forma canônica e devolve
  `{hash, ok, hashDeclarado, divergencias}`; `ok=false` com divergência
  nomeando os dois hashes (e arquivos obrigatórios ausentes).
- `hashEstadoDados(projecao)`: sha256 hex do JSON canônico (objetos com
  chaves ordenadas, sem espaços, UTF-8; `undefined` omitido em objeto e
  `null` em array).
- `INSTANTE_CONGELADO_MS`, `CURSO_ID`, `CURSO_ID_CONGELADO`,
  `TEXTO_PDF_NOTES_VAZIO = "{}\n"`.
- Internos exportados para os chamadores/testes: `diaLocalDe`,
  `sementeRevisao`, `sementeRevisaoFutura`, `escreverSementeRevisao`,
  `planoLimpo`, `escreverSementeMesaLimpa`, `diaCongelado`,
  `montarStoreStatsCongelado`, `textoStoreStatsCongelado`,
  `planoCongelado`.

Instante: todos os presets recebem `instanteMs` por parâmetro (default
`INSTANTE_CONGELADO_MS`), sem `Date.now()` dentro do módulo. O par
`capturar-153-b11f3`/`provar-tauri-b11f3` calcula o instante no script
(`SUMMA_INSTANTE_ESTADO_MS` ou `Date.now()` uma vez) e passa aos dois lados.

`pdf-notes.json` vazio: um formato só, `{}\n`, gravado nos dois lados
(`TEXTO_PDF_NOTES_VAZIO`), provado no teste do módulo.

## 2. Projeção do hash (dados, sem tema/bounds/voláteis)

`hashEstadoDados` recebe:

```
{
  versao: 1,
  cursoId,
  studyPlan,       // {tasks:[{id,text,done,pdf,page}], notes, exams:[{id,date,name}], examDismissedOn} ou null
  review,          // review.json da raiz (fiel) ou estudo/ (porte), ou null
  reviewSchedule,  // review-schedule.json idem, ou null
  pdfNotes,        // pdf-notes.json idem, ou null
  studyStats,      // study-stats.json normalizado: version/activity/prompts/usage e
                   // meta.{createdAt,resetAt,frozen,timer.{running,idle,held,courseId,startedAt,seconds,lastSession}}
  cards,           // cards.json idem, ou null
  tutorSessoes,    // [{engine, started, preview}] ordenado como gravado, ou null
  notas,           // [{caminho, sha256}] dos Notas/*.md do curso (ordenado por caminho)
  livrosDigest,    // sha256 do JSON canônico de [{caminho, sha256}] sob livros/, ou null
}
```

Fica FORA do hash: tema, `uiLanguage`, `chatWidth`, `pdfSplit`, `bounds`/
`janela-limites`, `releaseNotesSeen`, `passivityNotice`, caminhos
absolutos/ids de sessão/UUID, `meta.activeAt`, `meta.beats`, `meta.boot`,
`meta.seen`/`seenStable` e demais voláteis de boot. `tutorSessoes` da fiel
sai do descritor da sessão corrente (`desk.session`), normalizado para
`{engine, started, preview}`; no porte sai de `estudo/tutor-sessoes.json`
na mesma forma. `livrosDigest`/`notas` entram quando a fixture/arquivos
existem.

## 3. Presets

| Preset | Plano | Lojas | pdf-notes | Fixture |
|---|---|---|---|---|
| `mesa-limpa` | `planoLimpo()` (1 tarefa marcada, sem texto) | review/schedule futura +30d | `{}\n` | opcional |
| `plano-congelado` | 3 tarefas B.7 (1 marcada), nota, prova em +3d do instante | `sementeRevisao` 4 itens (due -1/0/+1/+3) + `study-stats.json` congelado | `{}\n` | opcional |
| `plano-congelado-vazio` | `tasks: []`, nota `Notas sintéticas do plano vazio.` | review 4 itens + stats congelado | `{}\n` | opcional |
| `revisao-b7a` | `planoLimpo()` (mesa limpa, em vez do `planoSemeado` removido) | review 4 itens B7a | `{}\n` | `livros/` opcional (`fixture.livros`) |
| `plano-com-prova-b11f6` | 1 tarefa `Revisar derivadas`, prova `Simulado B.11f6` em +3d | ausentes (null) | `{}\n` | opcional |

Ambos os lados gravam uma sessão de tutor equivalente para o hash bater
(fiel: descritor determinístico em `conversations/opencode-<uuid>.json`
com `started=instanteMs`, ou `criarSessao`/`sessao` se informado; porte:
`estudo/tutor-sessoes.json` com `started=instanteMs`).

## 4. Migração e legado apagado

Apagados (mesma fatia): `scripts/semente-b11f3.mjs`,
`scripts/semente-mesa-limpa.mjs`, `scripts/semente-estatisticas-congelada.mjs`.
`extrairTextosDeTempo` (helper de comparação, não semente) foi para
`scripts/estrutural.mjs`.

Chamadores migrados para o módulo novo:

- `scripts/capturar-par-plano-checkbox.mjs` — presets `plano-congelado` nos
  dois lados, `montarEstadoTravado` + `conferirEstadoTravado` no momento da
  foto, metadado `<etapa>-<tema>-estado.json` e comparador com metadado.
- `scripts/capturar-par-estatisticas-relogio.mjs` — idem, metadado
  `estatisticas-<tema>-estado.json`.
- `scripts/capturar-153-b11f3.mjs` — preset `revisao-b7a` no lado fiel
  (sem `planoSemeado`, sem cópia de `pdf-notes`/`Notas` do porte; `livros/`
  via fixture).
- `scripts/provar-tauri-b11f3.mjs` — preset `revisao-b7a` no lado porte.
- `scripts/medir-acessibilidade-mac.mjs`, `scripts/provar-tauri-b11attach.mjs`,
  `scripts/provar-tauri-b11d23phone.mjs`, `scripts/provar-tauri-exportwhere.mjs`,
  `scripts/provar-tauri-openimage.mjs`, `scripts/provar-tauri-phone-sonda-fonte.mjs`,
  `scripts/provar-tauri-phonepar.mjs`, `scripts/provar-tauri-r3par.mjs` —
  importam `escreverSementeMesaLimpa` do módulo novo.
- `tests/casca-b11-exportwhere.test.mjs`, `tests/relogio-estatisticas.test.mjs`
  — imports atualizados; `tests/semente-estado-travado.test.mjs` novo.

## 5. Metadado do par, comparador e template do RESULTADO

Cada captura grava no momento da foto o hash conferido do disco e, ao fim
dos dois lados, o JSON:

```
{estado, hashDeclarado, hashFiel, hashPorte, valido}
```

`scripts/estrutural-comparar.mjs` agora exige esse metadado (6º argumento
ou `ESTADO_PAR_METADADOS`). Se faltar, não for legível ou
`hashFiel !== hashPorte === hashDeclarado`/`valido !== true`, imprime
`ERRO_ESTADO_TRAVADO: ... hashDeclarado=... hashFiel=... hashPorte=...` e
sai 1 **sem escrever o relatório/RESULTADO**. Com hashes válidos, o
cabeçalho do relatório e o stdout imprimem:

```
estado: <preset>
hashEstado: <sha256>
hashFiel: <sha256>
hashPorte: <sha256>
```

(é o hash que o `[x]` do PARIDADE deve citar). Template do bloco de
RESULTADO de par: `estado=<preset> hashEstado=<sha256> hashFiel=<sha256>
hashPorte=<sha256> valido=true`.

## 6. Scripts da recaptura da parte 1

Cobertos pelo hash no comparador nesta fatia (são os que já tinham
comparador estrutural e preset A no módulo):

- Plano — `capturar-par-plano-checkbox.mjs` (itens 13/14 do inventário).
- Estatísticas — `capturar-par-estatisticas-relogio.mjs` (fora da lista
  imediata, já A).

Migrados para o módulo mas ainda SEM metadado/hash no comparador:

- B7a — `capturar-153-b11f3.mjs` × `provar-tauri-b11f3.mjs` (item 3).

Ficaram sem metadado/hash (recaptura da parte 1; precisam da mesma
ligação quando forem recapturados): item 1 R5MENU, item 2 seleção/tinta
(b11sel), itens 4/5 Plano/Livros B.7, item 6 b11f5, item 7 b11f8,
item 8 b11f10, item 9 b11f12, item 10 b11f6, item 11 fullscreen/b11f4,
item 12 caderno-anotacoes, item 15 tutormesa/tutorreal. Os comparadores
específicos (`comparar-capturas.mjs`, `comparar-phonepar.mjs`,
`comparar-phone-sonda-fonte.mjs`, `comparar-acessmac.mjs`) também não
foram ligados ao metadado.

## 7. Vermelho / verde

- Vermelho 1 (ambiente): primeiro `npm test` inteiro deu `tests 760 /
  pass 693 / fail 65 / skipped 2` porque a cópia de `node_modules` criou
  `node_modules/node_modules` (faltavam `@tauri-apps/api`, `pdfjs-dist`,
  `@anomaly/tear` no lugar certo) e o `guardas-ci` ainda lia os 3 módulos
  apagados por estarem só como deleção não staged no índice.
- Correção: layout do `node_modules` achatado e deleções staged (`git add
  -A`); nenhum teste/critério de comparação foi alterado.
- Verde: `npm test` inteiro em bash → `tests 1013 / pass 1010 / fail 0 /
  cancelled 0 / skipped 3 / todo 0` (EXIT 0). O arquivo novo
  `tests/semente-estado-travado.test.mjs` tem 8 testes, todos verdes:
  preset dá o mesmo hash nos dois lados e confere no disco; instante fixo
  repetido/alterado; mudar dado muda o hash e reprova a conferência; ordem
  de chaves não muda o hash; `pdf-notes.json` vazio num formato só;
  comparador falha nomeando os dois hashes e sem gerar RESULTADO; sem
  metadado recusa; com hashes iguais gera relatório com o hash;
  `plano-com-prova-b11f6` com prova em +3d.
- `npm run check` → `check: sintaxe ok em 391 arquivos.`
- `npm run verify:fidelidade` → `verify:fidelidade: ok — 673 arquivos
  conferem com desk/src v1.5.3 (nenhum byte divergiu).`

## 8. Lacunas e divergências

- **Divergência de inventário:** o inventário lista 3 `capturar-par-*`
  (`plano-checkbox`, `plano-lacunas`, `estatisticas-relogio`), mas nesta
  base `d925c5a8` só existem 2: `capturar-par-plano-lacunas.mjs` existe
  apenas na branch `t3/plano-lacunas` (worktree `plano-lacunas`) e não foi
  trazido nem migrado; o preset/estado vazio está no módulo
  (`plano-congelado-vazio`), pronto para quando o script entrar.
- Sem build/abertura de app/captura: o hash pós-boot real (fiel 1.5.3 e
  porte Tauri) não foi exercitado neste ambiente; só a montagem/leitura no
  disco e o comparador foram testados.
- No par de Estatísticas o porte passou a receber também
  `estudo/tutor-sessoes.json` determinístico (antes não tinha; a fiel já
  tinha sessão nativa) para a projeção `tutorSessoes` bater dos dois lados;
  os valores visuais do diálogo não foram recapturados.
- O check da CI com allowlist de nomes de semente (item 3 da regra do
  Duet) continua para depois da `sem-semente-porte`, como combinado no
  pedido.
- `comparar-capturas.mjs` e os comparadores específicos de phone/acessibilidade
  não receberam validação de metadado nesta fatia.
