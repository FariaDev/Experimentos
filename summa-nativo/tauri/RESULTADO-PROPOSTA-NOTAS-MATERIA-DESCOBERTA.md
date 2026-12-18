# Resultado: notas de matéria só descoberta no cofre

Aprovado pelo Duet em 18/12 com condições; é mudança de guarda.

## Por que a 1.5.3 aceita (conferido na fonte)

- `desk/src/boot-host.mts:124`: `courses=mergeCourses(config,appendLog)`, lista
  que já inclui `<vaultPath>/Courses/<nome>/_state.md` (`desk/courses.cjs:40-51,147-173`).
- `desk/main.cjs:436`: a raiz das notas é
  `courses.find(entry=>entry.id===courseId)?.path`.
- `desk/course-notes-host.cjs:10-17`: só exige raiz não vazia e matéria ativa.
- `desk/src/study-data/course-notes.cjs:57-64,99,137`: raiz que é atalho é recusada.

## O que muda

Só `pasta_curso_do_dir` (`src-tauri/src/config.rs`):

1. Matéria escrita na config continua vindo primeiro, por id exato.
2. Senão, o id precisa ser igual ao nome de uma pasta que a descoberta devolveu
   a partir do `vaultPath` gravado. O id recebido nunca é juntado ao caminho.
3. Matéria oculta é recusada, com a identidade de `desk/courses.cjs:21-25`:
   NFC e minúsculas no macOS e no Windows, exata no Linux.

`pasta_raiz_nota`, `pasta_notas` e `caminho_nota` não mudam. `icu_normalizer`
vira dependência direta; a versão já estava no `Cargo.lock`.

## Acento: valores do `mergeCourses` real

Pasta `Cálculo` em NFC, oculta gravada em NFD:

| Sistema | oculta por id | oculta por caminho | caixa + NFD | pedido em NFD |
|---|---|---|---|---|
| macOS | some | some | some | não acha |
| Windows | some | some | some | não acha |
| Linux | aparece | aparece | aparece | não acha |

`pasta_curso_do_dir_compara_acento_da_oculta_como_a_153` confere os mesmos valores.

## Recusas testadas

Oculta por id e por caminho; `../`, `/` e `\`; nome parecido (caixa, espaço,
prefixo, acento); pasta fora do cofre gravado; pasta sem `_state.md`; cofre
vazio; config ausente; atalho para fora do cofre.
