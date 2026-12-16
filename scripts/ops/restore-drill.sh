#!/usr/bin/env bash
# Restore a PostgreSQL custom-format dump into a throwaway container and report
# elapsed time plus sanity counts. Never touches the production database.
#
# Usage: restore-drill.sh <path-to-dump>
# Can run as the deploy user on the production host (or anywhere with Docker).

set -euo pipefail

DUMP="${1:?Usage: restore-drill.sh <path-to-dump>}"
if [ ! -f "$DUMP" ]; then
  echo "Dump file not found: $DUMP" >&2
  exit 1
fi

CONTAINER="ga-restore-drill-$$"
START_SECONDS="$(date +%s)"

cleanup() {
  docker rm -f "$CONTAINER" >/dev/null 2>&1 || true
}
trap cleanup EXIT

docker run -d --name "$CONTAINER" \
  -e POSTGRES_PASSWORD=drill \
  -e POSTGRES_USER=ga_drill \
  -e POSTGRES_DB=ga_restore_drill \
  postgres:18-alpine >/dev/null

ready=0
for _ in $(seq 1 60); do
  if docker exec "$CONTAINER" pg_isready -U ga_drill -d ga_restore_drill >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 1
done
if [ "$ready" != "1" ]; then
  echo "Throwaway Postgres did not become ready" >&2
  docker logs --tail=40 "$CONTAINER" >&2 || true
  exit 1
fi

docker exec -i "$CONTAINER" pg_restore -U ga_drill -d ga_restore_drill --no-owner < "$DUMP"

ELAPSED="$(( $(date +%s) - START_SECONDS ))"
echo "Restore completed in ${ELAPSED}s"

docker exec "$CONTAINER" psql -U ga_drill -d ga_restore_drill -v ON_ERROR_STOP=1 -P pager=off -c "
SELECT 'users' AS table_name, count(*) FROM users
UNION ALL SELECT 'services', count(*) FROM services
UNION ALL SELECT 'orders', count(*) FROM orders
UNION ALL SELECT 'service_providers', count(*) FROM service_providers
UNION ALL SELECT 'assets', count(*) FROM assets;
"
docker exec "$CONTAINER" psql -U ga_drill -d ga_restore_drill -tAc "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';" | awk '{print "public tables: " $1}'
