# Experimentos — instruções para agentes

Repositório **público**, com projetos independentes: `summa-nativo/`, `persona/` e `summa-redesenho/`. Mexa só no do seu pedido. O resto deste arquivo vale para `summa-nativo/`.

## O que é

Porte 1:1 da Summa 1.5.3 (Electron, `FariaDev/summa`, tag `v1.5.3`) para Tauri, em `summa-nativo/tauri/`. A branch de integração é `summa-nativo/fase-1`; a `main` não recebe este trabalho.

Paridade é o critério: repita também os defeitos da 1.5.3, salvo perda de dados. Não melhore a tela nem o texto no caminho.

## Onde ler

- [`fase-1/PARIDADE.md`](summa-nativo/fase-1/PARIDADE.md): estado de cada item (`[x]`, `[~]`).
- [`fase-1/DEVIN.md`](summa-nativo/fase-1/DEVIN.md): instalação, suíte completa (§4), capturas lado a lado (§5) e roteiro do Lucas (§8).
- [`fase-1/ESTADO.md`](summa-nativo/fase-1/ESTADO.md): diário com mais de 6 mil linhas. Leia as regras em vigor no topo e a última seção; o resto, por busca.
- [`REGRAS.md`](summa-nativo/REGRAS.md): contrato de medição e PDF sintético da fase 0, já encerrada.

## Travas

- **Merge na `fase-1` só com OK do Duet ou do Lucas**, uma fatia por vez, `--ff-only`, com o CI dos 3 sistemas verde no commit exato.
- **Commits sem `Co-Authored-By`**, mesmo que a ferramenta sugira.
- **Nunca use dados reais do Lucas.** Todo lançamento do app ou da 1.5.3 passa por `tauri/scripts/isolamento-captura.mjs`, e `cargo test` roda com `HOME` temporário: sem isso o app lê e grava na pasta padrão de dados.
- `~/Developer/summa` e `FariaDev/summa` são só leitura aqui.
- Encerre processos pelo PID que você lançou, nunca por nome: há outras sessões na máquina.
- Sem release, endpoint real de atualização ou certificado pago.

## Código gerado e copiado

- `tauri/casca.html` é gerado: mude o shim e rode `node scripts/gerar-shim-casca.mjs`.
- `tauri/casca-real/src/` é a cópia byte a byte da 1.5.3, conferida por `npm run verify:fidelidade`. O código do porte vive em `casca-real/shim-boot.mjs` e módulos irmãos, `src-tauri/` e `scripts/`.

## Verificar (em `summa-nativo/tauri/`)

```sh
npm ci
node --test tests/<nome>.test.mjs   # um arquivo de teste
npm test && npm run check && npm run verify:fidelidade
```

- No Mac do Lucas, build e cargo passam por `summa-nativo/comum/pesado.sh <comando>`, um por vez e sem aninhar.
- Item visível só vira `[x]` com par de capturas fiel × porte nos temas claro e escuro, na mesma janela lógica, ou com a prova pelo código descrita no topo do `ESTADO.md`. Abra as imagens antes de afirmar que batem.
- Teste de correção falha sem ela e passa com ela; teste que só procura texto no código não conta.
