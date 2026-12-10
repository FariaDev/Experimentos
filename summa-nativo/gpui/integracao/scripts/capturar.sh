#!/bin/sh
# Capturas da janela integrada: sobe o app por tema, espera os eventos
# (primeira_pintura do chat + geogebra_pronto do applet), captura só a
# janela e mata o processo. Uso:
#   scripts/capturar.sh <binario> <diretorio-capturas>
# Saída: integracao-claro.png, integracao-escuro.png no diretório dado.
# A janela é localizada por CGWindowList (scripts/janela.swift) pelo pid.
set -eu

BIN=${1:?uso: capturar.sh <binario> <diretorio-capturas>}
DIR=${2:?uso: capturar.sh <binario> <diretorio-capturas>}
SCRIPT_DIR=$(dirname "$0")
mkdir -p "$DIR"

# $1 = pid do app, $2 = destino png
capturar_janela_pid() {
  linha=$(swift "$SCRIPT_DIR/janela.swift" "$1" 2>/dev/null | head -1)
  if [ -z "$linha" ]; then
    echo "capturar: janela do pid $1 não achada" >&2
    return 1
  fi
  wid=$(echo "$linha" | cut -d' ' -f1)
  ret=$(echo "$linha" | cut -d' ' -f2)
  screencapture -x -o -l "$wid" "$2" 2>/dev/null || screencapture -x -o -R "$ret" "$2"
}

# Espera um evento no log do app (até $3 segundos); 0 se aparecer.
esperar_evento() {
  limite=$(( $(date +%s) + $3 ))
  while [ "$(date +%s)" -lt "$limite" ]; do
    if grep -q "\"evento\":\"$2\"" "$1" 2>/dev/null; then return 0; fi
    sleep 1
  done
  return 1
}

capturar_tema() {
  tema=$1
  log="/tmp/captura-integracao-$tema.out"
  : > "$log"
  SUMMA_NATIVO_MEDIR=1 SUMMA_NATIVO_TEMA="$tema" "$BIN" \
    >"$log" 2>"/tmp/captura-integracao-$tema.err" &
  pid=$!
  # O chat termina o streaming em ~2 s; o applet pode levar bem mais (rede).
  esperar_evento "$log" geogebra_pronto 60 || \
    echo "capturar: sem geogebra_pronto em 60 s no tema $tema (captura sai do estado atual)" >&2
  sleep 3
  capturar_janela_pid "$pid" "$DIR/integracao-$tema.png"
  echo "ok $DIR/integracao-$tema.png"
  kill "$pid" 2>/dev/null || true
  wait "$pid" 2>/dev/null || true
  sleep 2
}

for tema in claro escuro; do
  capturar_tema "$tema"
done
