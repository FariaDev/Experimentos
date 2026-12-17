#!/bin/sh
# Build da prova do porte da fatia opencode-popover-rolagem: release só `.app`
# com a feature `prova-zen` (lê SUMMA_NATIVO_ZEN_PROVA no ramo sem rede), pela
# trava comum/pesado.sh. O release normal (CI/suíte, build-macos-assinado.sh)
# continua sem a feature; este script é só para a captura/prova do popover.
set -eu

DIR_TAURI=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
cd "$DIR_TAURI"

export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$HOME/Library/Caches/summa-nativo/target-tauri}"

livre_kib=$(df -k / | awk 'NR==2 {print $4}')
minimo_kib=14648438
if [ "$livre_kib" -lt "$minimo_kib" ]; then
  echo "erro: disco com ${livre_kib} KiB livres em /, esperado >= ${minimo_kib} KiB (15 GB)" >&2
  exit 1
fi

if [ ! -x node_modules/.bin/tauri ]; then
  echo "erro: node_modules/.bin/tauri ausente, esperado apos 'npm ci' nesta pasta" >&2
  exit 1
fi

identidades=$(security find-identity -v -p codesigning 2>&1 || true)
identidade="${APPLE_SIGNING_IDENTITY:-}"
if [ -z "$identidade" ] && printf '%s' "$identidades" | grep -q 'Learning Canvas Code Signing'; then
  identidade="Learning Canvas Code Signing"
fi
if [ -z "$identidade" ]; then
  identidade="-"
fi
case "$identidade" in
  *'"'*|*'\'*)
    echo "erro: identidade recebida '${identidade}', esperada sem aspas nem barra invertida" >&2
    exit 1 ;;
esac
override=$(printf '{"bundle":{"macOS":{"signingIdentity":"%s"}}}' "$identidade")

../comum/pesado.sh ./node_modules/.bin/tauri build --features prova-zen --config "$override" --bundles app

echo "artefato da prova: $CARGO_TARGET_DIR/release/bundle/macos/Summa.app"
