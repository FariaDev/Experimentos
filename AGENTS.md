# Experimentos — instruções para agentes

Repositório **público**, com projetos independentes: `summa-nativo/`, `persona/` e `summa-redesenho/`. Mexa só no do seu pedido. O resto deste arquivo vale para `summa-nativo/`.

## O que é

Porte da Summa 1.5.3 (Electron, `FariaDev/summa`, tag `v1.5.3`) para Tauri, em `summa-nativo/tauri/`. **Esta branch leva o redesenho para o porte.** Ela parte de `t3/fase-2`; nada daqui entra em `summa-nativo/fase-1` nem na `main` sem OK do Lucas.

O critério é o redesenho aprovado, em [`summa-redesenho/redesign/`](summa-redesenho/redesign/README.md). Não desenhe de novo. Funções e dados salvos ficam como na 1.5.3, menos o que [`redesign-comportamento.md`](summa-redesenho/redesign/redesign-comportamento.md) muda; item marcado **confirmar** só com o sim do Lucas. O que o redesenho ainda não alcançou continua igual à 1.5.3: não melhore no caminho.

## Onde ler

- [`redesign/PLANO.md`](summa-redesenho/redesign/PLANO.md): fatias, medidas de imitação a tirar, contraste e o que falta desenhar.
- [`fase-1/PARIDADE.md`](summa-nativo/fase-1/PARIDADE.md): estado de cada item (`[x]`, `[~]`).
- [`fase-1/DEVIN.md`](summa-nativo/fase-1/DEVIN.md): instalação, suíte completa (§4), capturas lado a lado (§5) e roteiro do Lucas (§8).
- [`fase-1/ESTADO.md`](summa-nativo/fase-1/ESTADO.md): diário com mais de 6 mil linhas. Leia as regras em vigor no topo e a última seção; o resto, por busca.
- [`REGRAS.md`](summa-nativo/REGRAS.md): contrato de medição e PDF sintético da fase 0, já encerrada.

## Travas

- **Merge na `fase-1` só com OK do Lucas**, uma fatia por vez, `--ff-only`, com o CI dos 3 sistemas verde no commit exato.
- **Commits sem `Co-Authored-By`**, mesmo que a ferramenta sugira.
- **Nunca use dados reais do Lucas.** Todo lançamento do app ou da 1.5.3 passa por `tauri/scripts/isolamento-captura.mjs`, e `cargo test` roda com `HOME` temporário: sem isso o app lê e grava na pasta padrão de dados.
- `~/Developer/summa` e `FariaDev/summa` são só leitura aqui.
- Encerre processos pelo PID que você lançou, nunca por nome: há outras sessões na máquina.
- Sem release, endpoint real de atualização ou certificado pago.

## Código gerado e copiado

- Em `tauri/casca.html`, só o bloco do shim é gerado: mude o shim, ou um módulo de `casca-real/src/` que ele embute, e rode `node scripts/gerar-shim-casca.mjs`. O HTML das telas se edita ali mesmo.
- `tauri/casca-real/src/` é igual à 1.5.3, menos os arquivos de `scripts/liberados-redesenho.json`. O visual novo entra nesses arquivos, não numa folha por cima. Mexeu num deles: ponha na lista, na sua fatia, e rode `npm run verify:fidelidade`. `casca-real/style.css` fica fora dessa checagem.
- `casca-real/src/generated/` sai das leis em `scripts/provas-bend/`: mude a fonte, a lei e a prova, e rode `npm run leis:gerar`. `npm run leis:conferir` acusa gerado que não bate com a fonte; `npm run test:proof` prova as leis.
- O resto do código do porte vive em `casca-real/shim-boot.mjs` e módulos irmãos, `src-tauri/` e `scripts/`.

## Verificar (em `summa-nativo/tauri/`)

```sh
npm ci
node --test tests/<nome>.test.mjs   # um arquivo de teste
npm test && npm run check && npm run verify:fidelidade
```

- No Mac do Lucas, build e cargo passam por `summa-nativo/comum/pesado.sh <comando>`, um por vez e sem aninhar.
- Tela redesenhada se compara com o protótipo, não com a 1.5.3: claro e escuro, a 1440 e 1024 px, em português e inglês. Abra as imagens antes de afirmar que batem.
- Tela que o redesenho não tocou segue a regra do par fiel × porte, no topo do `ESTADO.md`.
- Teste de correção falha sem ela e passa com ela; teste que só procura texto no código não conta.
