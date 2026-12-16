# Corte de texto do popover de modelos — fiel × porte (rodada 3)

Medido no DOM vivo de cada captura pela mesma função (`medirTextoLinhasModelos`):
por linha visível do listbox, `Range.getClientRects` dá o número de linhas
renderizadas e o overflow/`-webkit-line-clamp` dá a presença de elipse, no nome
e na nota. `1l/elipse` = uma linha renderizada com elipse; `2l/sem-elipse` =
duas linhas sem corte. O `display` computado da nota (`flow-root` × `-webkit-box`)
não entra no critério: o que se compara é o corte visível.

## Resumo por posição e tema

| Tema | Posição | Visíveis (fiel/porte) | Nome 1 linha (fiel/porte) | Nome com elipse (fiel/porte) | Nota 1 linha (fiel) | Nota 2 linhas (fiel) | Nota com elipse (fiel/porte) | Títulos iguais | Divergências de corte |
|---|---|---|---|---|---|---|---|---|---|
| claro | topo | 5/5 | 5/5 | 0/0 | 5 | 0 | 0/0 | sim | 0 |
| claro | y1200 | 6/6 | 6/6 | 0/0 | 0 | 6 | 0/0 | sim | 0 |
| claro | y2400 | 8/8 | 8/8 | 0/0 | 8 | 0 | 0/0 | sim | 0 |
| claro | y3600 | 7/7 | 7/7 | 0/0 | 1 | 6 | 0/0 | sim | 0 |
| claro | fim | 6/6 | 6/6 | 0/0 | 0 | 6 | 0/0 | sim | 0 |
| escuro | topo | 5/5 | 5/5 | 0/0 | 5 | 0 | 0/0 | sim | 0 |
| escuro | y1200 | 6/6 | 6/6 | 0/0 | 0 | 6 | 0/0 | sim | 0 |
| escuro | y2400 | 8/8 | 8/8 | 0/0 | 8 | 0 | 0/0 | sim | 0 |
| escuro | y3600 | 7/7 | 7/7 | 0/0 | 1 | 6 | 0/0 | sim | 0 |
| escuro | fim | 6/6 | 6/6 | 0/0 | 0 | 6 | 0/0 | sim | 0 |

Totais: 10 posições; divergências de corte **0**; posições com título diferente **0**.

## Por linha do modelo

| Tema | Posição | # | Chave | Nome fiel | Nome porte | Nota fiel | Nota porte | Corte igual |
|---|---|---|---|---|---|---|---|---|
| claro | topo | 0 | `["opencode-go","subq-savant-1.4-free"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| claro | topo | 1 | `["claude-agent","claude-fable-5-2[1m]"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| claro | topo | 2 | `["claude-agent","claude-fable-5"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| claro | topo | 3 | `["claude-agent","claude-fable-5-1"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| claro | topo | 4 | `["claude-agent","fable"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| claro | y1200 | 0 | `["nexus-fireworks","accounts/fireworks/routers/glm-fast-latest"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| claro | y1200 | 1 | `["nexus-fireworks","accounts/fireworks/routers/glm-flash-latest"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| claro | y1200 | 2 | `["nexus-fireworks","accounts/fireworks/routers/kimi-fast-latest"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| claro | y1200 | 3 | `["nexus-fireworks","accounts/fireworks/routers/kimi-latest"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| claro | y1200 | 4 | `["nexus-fireworks","accounts/fireworks/routers/kimi-k3p1-pro-ultrafast"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| claro | y1200 | 5 | `["nexus-fireworks","accounts/fireworks/routers/minimax-latest"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| claro | y2400 | 0 | `["openai","gpt-6.1-terra-fast"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| claro | y2400 | 1 | `["openai","gpt-6.2-astra"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| claro | y2400 | 2 | `["openai","gpt-6.2-astra-fast"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| claro | y2400 | 3 | `["openai","gpt-6.2-astra-ultrafast"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| claro | y2400 | 4 | `["openai","gpt-6.2-sol"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| claro | y2400 | 5 | `["openai","gpt-6.2-sol-fast"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| claro | y2400 | 6 | `["openai","gpt-6.2-sol-ultrafast"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| claro | y2400 | 7 | `["openai","gpt-6.3-astra"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| claro | y3600 | 0 | `["opencode-go","grok-4.7"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| claro | y3600 | 1 | `["opencode-go","hy4"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| claro | y3600 | 2 | `["opencode-go","hy4-flash"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| claro | y3600 | 3 | `["opencode-go","iceman-contributor-free"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| claro | y3600 | 4 | `["opencode-go","kimi-k3"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| claro | y3600 | 5 | `["opencode-go","kimi-k3.1-pro"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| claro | y3600 | 6 | `["opencode-go","longcat-2.5"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| claro | fim | 0 | `["xai","grok-4.5"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| claro | fim | 1 | `["xai","grok-4.6"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| claro | fim | 2 | `["xai","grok-4.7"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| claro | fim | 3 | `["xai","grok-4.20-0309-non-reasoning"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| claro | fim | 4 | `["xai","grok-4.20-0309-reasoning"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| claro | fim | 5 | `["xai","grok-4.20-multi-agent-0309"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | topo | 0 | `["opencode-go","subq-savant-1.4-free"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| escuro | topo | 1 | `["claude-agent","claude-fable-5-2[1m]"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| escuro | topo | 2 | `["claude-agent","claude-fable-5"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| escuro | topo | 3 | `["claude-agent","claude-fable-5-1"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| escuro | topo | 4 | `["claude-agent","fable"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| escuro | y1200 | 0 | `["nexus-fireworks","accounts/fireworks/routers/glm-fast-latest"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | y1200 | 1 | `["nexus-fireworks","accounts/fireworks/routers/glm-flash-latest"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | y1200 | 2 | `["nexus-fireworks","accounts/fireworks/routers/kimi-fast-latest"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | y1200 | 3 | `["nexus-fireworks","accounts/fireworks/routers/kimi-latest"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | y1200 | 4 | `["nexus-fireworks","accounts/fireworks/routers/kimi-k3p1-pro-ultrafast"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | y1200 | 5 | `["nexus-fireworks","accounts/fireworks/routers/minimax-latest"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | y2400 | 0 | `["openai","gpt-6.1-terra-fast"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| escuro | y2400 | 1 | `["openai","gpt-6.2-astra"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| escuro | y2400 | 2 | `["openai","gpt-6.2-astra-fast"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| escuro | y2400 | 3 | `["openai","gpt-6.2-astra-ultrafast"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| escuro | y2400 | 4 | `["openai","gpt-6.2-sol"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| escuro | y2400 | 5 | `["openai","gpt-6.2-sol-fast"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| escuro | y2400 | 6 | `["openai","gpt-6.2-sol-ultrafast"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| escuro | y2400 | 7 | `["openai","gpt-6.3-astra"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| escuro | y3600 | 0 | `["opencode-go","grok-4.7"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | y3600 | 1 | `["opencode-go","hy4"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | y3600 | 2 | `["opencode-go","hy4-flash"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | y3600 | 3 | `["opencode-go","iceman-contributor-free"]` | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | 1l/sem-elipse | sim |
| escuro | y3600 | 4 | `["opencode-go","kimi-k3"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | y3600 | 5 | `["opencode-go","kimi-k3.1-pro"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | y3600 | 6 | `["opencode-go","longcat-2.5"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | fim | 0 | `["xai","grok-4.5"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | fim | 1 | `["xai","grok-4.6"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | fim | 2 | `["xai","grok-4.7"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | fim | 3 | `["xai","grok-4.20-0309-non-reasoning"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | fim | 4 | `["xai","grok-4.20-0309-reasoning"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
| escuro | fim | 5 | `["xai","grok-4.20-multi-agent-0309"]` | 1l/sem-elipse | 1l/sem-elipse | 2l/sem-elipse | 2l/sem-elipse | sim |
