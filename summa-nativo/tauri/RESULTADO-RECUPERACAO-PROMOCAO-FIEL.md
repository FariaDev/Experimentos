# Resultado: recuperação da promoção Livre → matéria como a 1.5.3

Referências da 1.5.3: `desk/free-promotion.cjs`, `desk/free-boot-recovery.cjs`,
`desk/free-workspace-promotion.cjs` e `desk/free-promotion-host.cjs`.

## O que mudou

| Comportamento | Antes | Agora (como a 1.5.3) |
|---|---|---|
| Diário inválido no boot | parava todos os outros | linha `inválido; preservado` e segue |
| Diário sem sessão, matéria ou pasta absoluta | restaurava arquivos e depois falhava | inválido: nada é tocado |
| Falha em um diário | abortava a varredura | linha `:348`, ação `failed` e segue |
| Store recusa concluir | diário e config ficavam pela metade | linha `:334` e rollback |
| Rollback de plano `prepared` | podia apagar a pasta de destino | só o palco sai |
| Erro de leitura (permissão) | contava como pasta ausente | erro; o plano e o diário ficam |
| Destino apareceu no meio | seguia até o rename | `COLLISION`; a pasta do aluno fica intacta |
| Recibo não grava depois do rename | pasta ficava renomeada | a pasta volta a ser palco |
| Matéria já é de outra sessão | não conferia | `OWNED`, antes de gravar |
| Diário não abre | palco e plano ficavam órfãos | os dois são desfeitos |
| Estado restaurado no boot | JSON cru ia para a memória | passa pela limpeza da carga normal |
| Palco órfão, `committing` sem diário, sessão sem caminho nativo | não tratados | como `free-boot-recovery.cjs:25-40` |

## Diferença de formato do porte

O registro Livre mora no `estado.json`; na 1.5.3 cada um tem o seu
`workspace.json`, fora do diário. Por isso o Rust restaura o backup do estado
mantendo `free.workspaces` atual, numa escrita só. Sem isso, uma queda entre
restaurar e desfazer faria o plano voltar a `prepared` e a pasta já renomeada
perderia o vínculo.

## Provas

- `scripts/provar-recuperacao-promocao-153.mjs <desk da 1.5.3>` roda o
  `recoverFreePromotions` real: 14 cenários, 0 diferença em árvore, conteúdo,
  config, estado, registros, diários e log. Os comandos Rust são emulados no
  script; as guardas reais têm teste próprio em `promocao.rs`,
  `promocao_alvos.rs` e `promocao_diario.rs`.
- Testes novos sobre o código anterior: 8 falham. Sobre este: todos passam
  (`tests/casca-b11-d2d3.test.mjs`, `tests/casca-livre-recuperacao-boot.test.mjs`).

## Diferenças que ficam

- `config.json` regravado na conclusão: mesmos dados, sem a quebra de linha
  final da 1.5.3.
- Quando o destino aparece no meio, a 1.5.3 grava no `desk.log` a chave crua
  (`err.freews.destAppeared`); o porte grava a frase em português.
- Adoção que falha no boot depois de concluir só aparece no diagnóstico
  (`SUMMA_NATIVO_DEBUG=1`): a 1.5.3 não tem esse passo nem linha para ele.
