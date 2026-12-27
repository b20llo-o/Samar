#!/usr/bin/env bash
# يشغّل اختبارات الصلاحيات على Postgres مؤقت: bash supabase/test.sh
set -euo pipefail
B=$(ls -d /usr/lib/postgresql/*/bin | tail -1); D=$(mktemp -d /tmp/samar-pg.XXXX); H=$(cd "$(dirname "$0")" && pwd)
run() { if [ "$(id -u)" = 0 ]; then su postgres -c "$1" </dev/null; else bash -c "$1"; fi; }
[ "$(id -u)" = 0 ] && chown postgres "$D"
trap 'run "$B/pg_ctl -D $D/d -m immediate stop" >/dev/null 2>&1 || true; rm -rf "$D"' EXIT
run "$B/initdb -D $D/d -A trust -U postgres" >/dev/null
run "$B/pg_ctl -D $D/d -o '-p 5599 -k $D -c listen_addresses=' -l $D/log -w start" >/dev/null
psql -h "$D" -p 5599 -U postgres -qAt -f "$H/test.sql" 2>&1 | grep -oE "(ok|FAIL|ERROR|FATAL).*" | tee "$D/out"
! grep -qE "FAIL|ERROR|FATAL" "$D/out"
