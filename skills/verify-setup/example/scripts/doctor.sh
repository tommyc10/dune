#!/usr/bin/env bash
# Read-only: is the Tasks instance on this port worth driving? Exits non-zero and says why when it isn't.
set -euo pipefail
port="${1:?usage: doctor.sh <port>}"
dir="/tmp/tasks-verify-$port"
health="$(curl -fsS "http://127.0.0.1:$port/health")" || { echo "nothing answers on port $port"; exit 1; }
[[ "$health" == *'"seeded":true'* ]] || { echo "up but not seeded yet: $health"; exit 1; }
want="$(git rev-parse --short HEAD)"
got="$(curl -fsS "http://127.0.0.1:$port/version")"
[[ "$got" == *"$want"* ]] || { echo "port $port runs $got, not this checkout ($want)"; exit 1; }
pid="$(cat "$dir/pid" 2>/dev/null)" || { echo "no pid file in $dir: this instance wasn't started by start.sh"; exit 1; }
kill -0 "$pid" 2>/dev/null || { echo "pid $pid from $dir/pid is not running"; exit 1; }
echo "ok: port $port, build $want, pid $pid"
