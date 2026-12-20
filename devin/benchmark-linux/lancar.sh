#!/bin/sh
date +%s%N > "$BENCH_STAMP"
exec "$BENCH_APP" "$@"
