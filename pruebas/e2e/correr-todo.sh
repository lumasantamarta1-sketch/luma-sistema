#!/usr/bin/env bash
# Levanta lo necesario y corre los recorridos: primero el uso sencillo, de cero, y luego los demás sobre otra base limpia.
# La salida de cada uno queda en /tmp/<recorrido>.log. Se puede pedir solo algunos: ./correr-todo.sh e2e-sencillo.mjs
set -uo pipefail
cd /home/claude/herramientas
su pgrun -c "export PATH=/usr/lib/postgresql/16/bin:\$PATH; cd /home/claude/pg; pg_ctl -D data -o '-p 54329 -k /home/claude/pg' -l log.txt status" >/dev/null 2>&1 </dev/null \
  || su pgrun -c "export PATH=/usr/lib/postgresql/16/bin:\$PATH; cd /home/claude/pg; pg_ctl -D data -o '-p 54329 -k /home/claude/pg' -l log.txt -w start" >/dev/null 2>&1 </dev/null
limpiar() { ./reiniciar.sh >/tmp/reiniciar.log 2>&1 </dev/null || { tail -20 /tmp/reiniciar.log; exit 1; }; }
limpiar
pgrep -f "node supabase-local.mjs" >/dev/null || setsid nohup node supabase-local.mjs >/tmp/mock.log 2>&1 </dev/null &
if ! curl -s -o /dev/null http://localhost:3100/ingresar; then
  (cd /home/claude/luma-sistema && NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_local \
    SUPABASE_SECRET_KEY=sb_secret_local NEXT_PUBLIC_SITE_URL= PORT=3100 setsid nohup npx next start -p 3100 >/tmp/next.log 2>&1 </dev/null &)
fi
for i in $(seq 1 60); do curl -s -o /dev/null http://localhost:3100/ingresar && curl -s -o /dev/null http://localhost:54321/ && break; sleep 1; done
correr() {
  local salida="/tmp/$(basename "$1" .mjs).log"
  echo "== $1"
  timeout 500 node "$1" >"$salida" 2>&1 </dev/null || { tail -40 "$salida"; exit 1; }
  grep -E "^ok|FALLÓ|Errores|Sin errores|consola|pageerror" "$salida"
}
if [[ $# -gt 0 ]]; then for r in "$@"; do correr "$r"; done; exit 0; fi
correr e2e-sencillo.mjs
limpiar
for r in e2e.mjs e2e-ventas.mjs e2e-dinero.mjs e2e-compras.mjs e2e-informes.mjs e2e-venta-rapida.mjs; do correr "$r"; done
