#!/usr/bin/env bash
# Deploys one Germany Assist stack (staging or production) on the server.
# Invoked over SSH by .github/workflows/deploy.yml with deployment values in
# the environment. Writes the gitignored .env file, rebuilds the compose stack
# and verifies the readiness endpoint.

set -euo pipefail

: "${DEPLOY_ENV:?DEPLOY_ENV is required (staging|production)}"
: "${DEPLOY_PATH:?DEPLOY_PATH is required}"
: "${APP_COMMIT_SHA:?APP_COMMIT_SHA is required}"
: "${APP_ORIGIN:?APP_ORIGIN is required}"

case "$DEPLOY_ENV" in
  staging)
    APP_PORT=3003
    COMPOSE_SUFFIX=staging
    ;;
  production)
    APP_PORT=3002
    COMPOSE_SUFFIX=prod
    ;;
  *) echo "Unknown DEPLOY_ENV: $DEPLOY_ENV" >&2; exit 1 ;;
esac

case "$S3_MODE" in
  s3|localstack) ;;
  *) echo "S3_MODE must be 's3' or 'localstack' (got '${S3_MODE:-}')" >&2; exit 1 ;;
esac

if [ -z "${STACK_PREFIX:-}" ]; then
  echo "STACK_PREFIX is required" >&2
  exit 1
fi

cd "$DEPLOY_PATH"

if [ "$S3_MODE" = "s3" ]; then
  if [ -z "${AWS_ACCESS_KEY_ID:-}" ] || [ -z "${AWS_SECRET_ACCESS_KEY:-}" ]; then
    echo "AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY are required when S3_MODE=s3" >&2
    exit 1
  fi
else
  if [ -z "${LOCALSTACK_VOLUME_NAME:-}" ]; then
    echo "LOCALSTACK_VOLUME_NAME is required when S3_MODE=localstack" >&2
    exit 1
  fi
fi

if [ -z "${STRIPE_SK:-}" ] || [ -z "${STRIPE_WEBHOOK_SECRET:-}" ] || [ -z "${STRIPE_PUBLISHABLE_KEY:-}" ]; then
  echo "Stripe is not fully configured for ${DEPLOY_ENV}" >&2
  exit 1
fi

case "${STRIPE_SK}" in
  sk_live_*) KEY_MODE=live ;;
  sk_test_*) KEY_MODE=test ;;
  *) echo "STRIPE_SK has an unexpected prefix" >&2; exit 1 ;;
esac

if [ "$KEY_MODE" != "${STRIPE_MODE:-test}" ]; then
  echo "STRIPE_MODE (${STRIPE_MODE:-}) does not match STRIPE_SK prefix (${KEY_MODE})" >&2
  exit 1
fi

if [ "${SEND_EMAILS:-false}" = "true" ] && [ -z "${RESEND_API_KEY:-}" ]; then
  echo "RESEND_API_KEY is required when SEND_EMAILS=true" >&2
  exit 1
fi

for required in \
  DB_USERNAME DB_PASSWORD DB_NAME REDIS_PASSWORD \
  ACCESS_TOKEN_SECRET REFRESH_TOKEN_SECRET HASH_ID_SALT \
  S3_BUCKET_NAME AWS_REGION; do
  if [ -z "${!required:-}" ]; then
    echo "${required} is required for ${DEPLOY_ENV}" >&2
    exit 1
  fi
done

echo "Pulling latest code for ${DEPLOY_ENV} (${APP_COMMIT_SHA})..."
PREVIOUS_SHA="$(git rev-parse HEAD)"
git fetch origin
git reset --hard "$APP_COMMIT_SHA"

APP_BUILD_TIME="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

echo "Writing ${DEPLOY_ENV} .env..."
tmp_env="$(mktemp "$DEPLOY_PATH/.env.XXXXXX")"
chmod 600 "$tmp_env"

write_env() {
  local key="$1"
  local value="${!key:-}"
  printf '%s="%s"\n' "$key" "$value" >> "$tmp_env"
}

for key in \
  APP_ORIGIN \
  DB_USERNAME DB_PASSWORD DB_NAME DB_SSL DB_SSL_REJECT_UNAUTHORIZED \
  REDIS_PASSWORD \
  ACCESS_TOKEN_SECRET REFRESH_TOKEN_SECRET HASH_ID_SALT \
  ACCESS_TOKEN_EXPIRE_DURATION REFRESH_TOKEN_EXPIRE_DURATION REFRESH_COOKIE_AGE \
  S3_MODE S3_BUCKET_NAME AWS_REGION AWS_ACCESS_KEY_ID AWS_SECRET_ACCESS_KEY \
  LOCALSTACK_VOLUME_NAME STACK_PREFIX \
  S3_ENDPOINT S3_EXTERNAL_ENDPOINT S3_LEGACY_BUCKET_NAMES SIGN_URL_EXPIRATION \
  STRIPE_SK STRIPE_WEBHOOK_SECRET STRIPE_PUBLISHABLE_KEY STRIPE_MODE \
  STRIPE_CONNECT_ENABLED PLATFORM_FEE_RATE ESCROW_HOLD_DAYS \
  GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET \
  SEND_EMAILS RESEND_API_KEY EMAIL_FROM EMAIL_ALLOWLIST SENTRY_DSN \
  SUPPORT_REPORT_EMAILS ANALYTICS_DIGEST_RECIPIENTS CALL_RECORDING_ENABLED COMPANY_EMAIL \
  CALL_STUN_URLS CALL_TURN_URLS CALL_TURN_USERNAME CALL_TURN_CREDENTIAL \
  CALL_RING_TIMEOUT_MS; do
  write_env "$key"
done
printf 'APP_COMMIT_SHA="%s"\n' "$APP_COMMIT_SHA" >> "$tmp_env"
printf 'APP_BUILD_TIME="%s"\n' "$APP_BUILD_TIME" >> "$tmp_env"
mv "$tmp_env" "$DEPLOY_PATH/.env"
chmod 600 "$DEPLOY_PATH/.env"

compose_args=(-f "docker-compose.${COMPOSE_SUFFIX}.yml")
if [ "$S3_MODE" = "localstack" ]; then
  if ! docker volume inspect "$LOCALSTACK_VOLUME_NAME" >/dev/null 2>&1; then
    docker volume create "$LOCALSTACK_VOLUME_NAME" >/dev/null
  fi
  compose_args+=(-f docker-compose.localstack.yml)
fi

compose=(docker compose -p "germany-assist-${COMPOSE_SUFFIX}" "${compose_args[@]}")

if [ "$DEPLOY_ENV" = "production" ]; then
  backup_dir="$HOME/backups/germany-assist-production"
  mkdir -p "$backup_dir"
  chmod 700 "$backup_dir"
  if docker ps --format '{{.Names}}' | grep -qx 'ga-prod-postgres'; then
    backup_file="$backup_dir/predeploy-$(date -u +%Y%m%dT%H%M%SZ).dump"
    echo "Backing up production database to $backup_file..."
    docker exec ga-prod-postgres pg_dump -U "$DB_USERNAME" -d "$DB_NAME" -Fc -Z 6 > "$backup_file"
    chmod 600 "$backup_file"
    find "$backup_dir" -type f -name 'predeploy-*.dump' -mtime +14 -delete
  fi
fi

echo "Rebuilding and restarting ${DEPLOY_ENV}..."
"${compose[@]}" up --build -d --wait app

if ! curl -fsS --retry 12 --retry-delay 5 --retry-connrefused "http://127.0.0.1:${APP_PORT}/ready"; then
  echo "Readiness check failed for ${DEPLOY_ENV}. Previous commit: ${PREVIOUS_SHA}" >&2
  "${compose[@]}" logs --tail=120 app >&2 || true
  exit 1
fi
echo

echo "Pruning dangling images..."
docker image prune -f >/dev/null || true

echo "Deployment of ${DEPLOY_ENV} completed successfully at ${APP_COMMIT_SHA}."
