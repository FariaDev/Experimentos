#!/bin/sh
# Conta as caixas do PARIDADE.md: [x] / [~] / [ ].
# Uso (de qualquer cwd): summa-nativo/comum/contar-paridade.sh
# Rodar em todo MARCO, junto da suíte, para a contagem citada ser reproduzível.
DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
P="$DIR/../fase-1/PARIDADE.md"
X=$(grep -cE '^[[:space:]]*- \[x\]' "$P")
T=$(grep -cE '^[[:space:]]*- \[~\]' "$P")
E=$(grep -cE '^[[:space:]]*- \[ \]' "$P")
echo "PARIDADE: $X [x] / $T [~] / $E [ ]"
