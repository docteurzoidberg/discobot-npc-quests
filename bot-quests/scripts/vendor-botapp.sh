#!/usr/bin/env bash
#
# Vendors the external shared library `drz-ts-botapplication` (built output only)
# into bot-quests/vendor/ so the Docker image can be built with npc-quests/ as the
# build context. Docker cannot COPY files located outside the build context, and
# this lib lives at ../../libs/drz-ts-botapplication (outside npc-quests/) — it is a
# separately versioned package shared with other projects, so we do NOT duplicate
# its source, only its compiled dist + package.json.
#
# Run before building the bot image:  pnpm vendor:deps
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BOT_DIR="$(dirname "$SCRIPT_DIR")"
LIB_SRC="$BOT_DIR/../../libs/drz-ts-botapplication"
VENDOR_DIR="$BOT_DIR/vendor/drz-ts-botapplication"

if [ ! -d "$LIB_SRC" ]; then
	echo "ERROR: lib source not found at $LIB_SRC" >&2
	exit 1
fi

echo "==> Building drz-ts-botapplication ($LIB_SRC)"
( cd "$LIB_SRC" && pnpm install --frozen-lockfile && pnpm run build )

echo "==> Vendoring built output -> $VENDOR_DIR"
rm -rf "$VENDOR_DIR"
mkdir -p "$VENDOR_DIR"
cp "$LIB_SRC/package.json" "$VENDOR_DIR/package.json"
cp -r "$LIB_SRC/dist" "$VENDOR_DIR/dist"

echo "==> Done."
