#!/usr/bin/env bash
# napi.sh — thin curl wrapper for the npc-quests www-api.
#
# Usage:
#   napi.sh [-t TARGET] <METHOD> <PATH> [JSON_BODY]
#
#   -t TARGET   one of: local | dev | prod   (default: NAPI_DEFAULT_TARGET in targets.env)
#   METHOD      GET | POST | PUT | DELETE
#   PATH        request path, must start with / (e.g. /quests/123456789)
#   JSON_BODY   optional raw JSON string (for POST/PUT/DELETE bodies)
#
# Base URL resolution (first match wins):
#   1. $API_URL                  — explicit override, ignores targets
#   2. -t TARGET / $NAPI_TARGET  — picks NAPI_URL_<TARGET> from targets.env
#   3. NAPI_DEFAULT_TARGET       — default target from targets.env
#
# Targets are defined in ./targets.env (local/dev/prod). Edit that file to set
# the real prod URL, then flip NAPI_DEFAULT_TARGET to "prod".
#
# Examples:
#   napi.sh GET /channels                         # default target
#   napi.sh -t dev  GET /quests/123456789012345678
#   napi.sh -t prod GET /users
#   API_URL=http://localhost:5001 napi.sh GET /channels   # one-off override
#   napi.sh POST /quests/123456789012345678 \
#     '{"id":"x","title":"Slay","description":"d","createdBy":42,"icon":"⚔️","players":[{"id":42}]}'
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=targets.env
[[ -f "$SCRIPT_DIR/targets.env" ]] && source "$SCRIPT_DIR/targets.env"

TARGET="${NAPI_TARGET:-${NAPI_DEFAULT_TARGET:-local}}"
if [[ "${1:-}" == "-t" ]]; then
  TARGET="${2:?-t requires a target (local|dev|prod)}"
  shift 2
fi

METHOD="${1:?usage: napi.sh [-t TARGET] <METHOD> <PATH> [JSON_BODY]}"
REQ_PATH="${2:?usage: napi.sh [-t TARGET] <METHOD> <PATH> [JSON_BODY]}"
BODY="${3:-}"

case "$REQ_PATH" in
  /*) ;;
  *) echo "PATH must start with / (got: $REQ_PATH)" >&2; exit 2 ;;
esac

# Resolve base URL.
if [[ -n "${API_URL:-}" ]]; then
  BASE="$API_URL"
else
  case "$TARGET" in
    local) BASE="${NAPI_URL_LOCAL:-}" ;;
    dev)   BASE="${NAPI_URL_DEV:-}" ;;
    prod)  BASE="${NAPI_URL_PROD:-}" ;;
    *) echo "unknown target '$TARGET' (expected local|dev|prod)" >&2; exit 2 ;;
  esac
  if [[ -z "$BASE" ]]; then
    echo "target '$TARGET' has no URL. Set NAPI_URL_${TARGET^^} (in targets.env or env), or pass API_URL=..." >&2
    exit 2
  fi
fi

url="${BASE%/}${REQ_PATH}"

curl_args=(-sS -X "$METHOD" -w $'\n__HTTP_STATUS__:%{http_code}')
if [[ -n "$BODY" ]]; then
  curl_args+=(-H 'Content-Type: application/json' -d "$BODY")
fi

resp="$(curl "${curl_args[@]}" "$url")"
status="$(printf '%s' "$resp" | sed -n 's/^__HTTP_STATUS__://p')"
payload="$(printf '%s' "$resp" | sed '/^__HTTP_STATUS__:/d')"

if command -v jq >/dev/null 2>&1 && printf '%s' "$payload" | jq -e . >/dev/null 2>&1; then
  printf '%s' "$payload" | jq .
else
  printf '%s\n' "$payload"
fi

echo "→ [$TARGET] HTTP $status  ($METHOD $url)" >&2
