# Regras comuns dos agentes da fase 0 (encerrada)

Para o trabalho atual valem o `AGENTS.md` da raiz e as regras no topo de `fase-1/ESTADO.md`. Daqui seguem úteis o contrato de medição e o PDF de teste.

Todo agente da fase 0 lê este arquivo inteiro antes de começar. O pedido de cada um diz a tarefa; aqui ficam as regras que valem para todos.

## Objetivo da fase 0

Juntar dados para decidir se a Summa (app Electron de estudo, repo FariaDev/summa) deve sair do Electron, comparando **GPUI + gpui-component** com **Tauri 2**. É um protótipo de medição, não uma migração. Nada daqui vai para o repo da Summa.

## Onde trabalhar

- Só dentro de `summa-nativo/` deste repo (FariaDev/Experimentos, público). Não mexa em `persona/` nem em `summa-redesenho/`.
- Pastas: `summa-nativo/comum/` (scripts compartilhados), `summa-nativo/gpui/`, `summa-nativo/tauri/`, `summa-nativo/medidas/`, `summa-nativo/relatorio/`.
- Faça commit no branch da sua worktree. Não faça push, tag nem release. Commits sem `Co-Authored-By`.
- Antes de entregar, rode `git status` e confirme que não ficou nada sem commit.

## Consulta à Summa

- Há uma cópia de consulta da tag `v1.5.3` em `/tmp/summa-nativo-ref` (árvore do tarball, sem `.git`). Só leitura: não edite, não rode `npm install` nem build dentro dela. Se precisar instalar dependências, copie a parte necessária para uma pasta sua (`/tmp/summa-nativo-<seu-nome>/`) e apague ao terminar.
- A regra do Bend da fatia está em `summa-nativo/BEND.md`.
- Nunca toque em `~/Developer/summa`, no vault real do usuário nem no `config.json` real da Summa (`~/Library/Application Support/Summa*`). Ao rodar a Summa 1.5.3 para medir, use um diretório de dados temporário.
- Nada novo pode depender do Claude ou do SDK do Claude.

## PDF de teste

Só o PDF sintético. Gere com:

```sh
python3 -I summa-nativo/comum/gerar_pdf.py /tmp/summa-nativo-1000.pdf
```

- 1000 páginas A4. As 10 primeiras têm numeração impressa i–x; da 11ª em diante, 1, 2, 3… A página impressa 700 é a física 710.
- O termo de busca é `quaterniao`. Ele aparece só nas páginas impressas 3, 350 e 700.
- "Pular para a página 700" significa a página **impressa** 700.

Não use nenhum PDF real, nem material de curso.

## Contrato de medição (os dois protótipos)

Assim a mesma ferramenta mede GPUI, Tauri e a Summa 1.5.3. Cada protótipo aceita:

- argumento `--pdf <caminho>`: abre esse PDF ao partir;
- variável `SUMMA_NATIVO_MEDIR=1`: imprime no stdout uma linha JSON por evento, `{"evento":"<nome>","epoch_ms":<Date.now() ou SystemTime em ms>}`. Os eventos:
  - `primeira_pintura`: o primeiro quadro da janela foi apresentado (não só "janela criada");
  - `primeira_pagina_pdf`: a primeira página do PDF está pintada na tela;
  - `rolagem_fim`: terminou a rolagem automática;
- variável `SUMMA_NATIVO_ROLAR=1`: depois da primeira página, rola o PDF inteiro do começo ao fim em passos fixos (uma tela por vez, 16 ms entre passos, esperando cada página aparecer) e então emite `rolagem_fim`;
- variável `SUMMA_NATIVO_TEMA=claro|escuro`: força o tema.

Diga no README do protótipo onde cada evento é emitido e por que esse ponto é a pintura de verdade.

## Desempenho, medidas e capturas

- Antes de medir, leia `~/.claude/plugins/marketplaces/pstack-claude/plugins/pstack/skills/principle-explain-the-number/SKILL.md` e `~/.claude/plugins/marketplaces/pstack-claude/plugins/pstack/skills/benchmark-checklist/SKILL.md`. Todo número vem com o método, o número de repetições, a dispersão e o que o limita.
- A memória conta todos os processos do app. O WebKit do Tauri e os helpers do Electron rodam em processos separados (no WebKit, serviços XPC que nem são filhos do app). Somar só o processo principal é erro.
- Capturas: de cada tela, uma no tema claro e outra no escuro, em PNG, em `summa-nativo/<framework>/capturas/`. Para capturar só a janela: `screencapture -x -o -l <window id> arquivo.png`. Olhe cada captura (abra o PNG) antes de dizer que a tela funciona.

## Rust: disco e carga

- O Mac é compartilhado com outra thread. Antes de qualquer build, confira `uptime`. Com carga de 1 min acima de 7, espere.
- Use o `CARGO_TARGET_DIR` compartilhado do seu framework: `export CARGO_TARGET_DIR=$HOME/Library/Caches/summa-nativo/target-gpui` ou `.../target-tauri`. Nunca deixe o `target/` dentro da worktree.
- Para poupar disco, compile a depuração sem símbolos completos: `export CARGO_PROFILE_DEV_DEBUG=line-tables-only`.
- GPUI: todas as crates da fase 0 usam a mesma versão, para o `target` compartilhado reaproveitar as dependências. `gpui-component` (e as crates irmãs dele, como `gpui-component-webview`, se existir) via git `https://github.com/longbridge/gpui-component`, `rev = "38686fcff7d9c1224bfe327c2cf4c4c9d9bd337f"`, e o `gpui` que esse rev pede. Se esse rev não compilar, diga por quê na entrega antes de trocar.
- Cada crate GPUI fica numa pasta própria (`summa-nativo/gpui/<nome>/`, com `Cargo.toml` próprio, sem workspace por enquanto), para dois agentes não editarem o mesmo arquivo.
- Todo build pesado (`cargo build --release`, `tauri build`, medição) passa pela trava: `summa-nativo/comum/pesado.sh <comando>`. Ela espera a vez, espera a carga baixar e roda com `nice`. `cargo build` de depuração e `cargo check` também passam por ela quando é a primeira compilação das dependências.
- Disco: confira `df -h /` antes de cada build. Com menos de 25 GB livres, pare, não apague nada fora da sua pasta e avise na entrega.

## Muse Code: comandos longos

- **NÃO PARE** antes de terminar a tarefa inteira. Ninguém te acorda depois: se você encerrar o turno dizendo "sigo quando o build terminar", a tarefa morre ali.
- Monitor e processo em segundo plano **não** te acordam. Todo comando seu fica abaixo de 60 s. Para algo longo, rode em segundo plano com log (`nohup … > /tmp/<nome>.log 2>&1 &`) e confira em passos curtos dentro do mesmo turno: `sleep 45; tail -5 /tmp/<nome>.log`, repetindo até acabar.
- Mate todo processo que você iniciou (app, servidor, build) antes de entregar.

## Código

- Arquivo abaixo de 500 linhas. Funções curtas e coesas, no máximo 2 níveis de indentação, early return.
- Nomes específicos, fáceis de achar com grep. Nada de `data`, `handler`, `manager`, `utils`.
- Tipos explícitos. Em TS, nada de `any`.
- Mensagem de erro com o valor recebido e o formato esperado.
- Biblioteca de terceiro atrás de uma casca do projeto quando ela é o ponto de troca (renderizador de PDF, de fórmula).
- Função nova ganha teste do comportamento (`principle-test-behavior-not-implementation`): o teste falha se a função devolver vazio?
- É protótipo de medição: o mínimo que prova a fatia. Leia `~/.claude/plugins/marketplaces/pstack-claude/plugins/pstack/skills/principle-laziness-protocol/SKILL.md`.
- Antes de dizer "pronto", leia `~/.claude/plugins/marketplaces/pstack-claude/plugins/pstack/skills/principle-prove-it-works/SKILL.md` e prove com o app rodando e capturas.

## Entrega

Termine com um relatório curto em português:
- o que funciona e o que não funciona, com a prova (comando, saída, caminho da captura);
- o que te bloqueou e o que você tentou;
- os commits (hash e título);
- o disco livre no fim.
