#!/usr/bin/env bash
# Optional: install pgvector for indexed vector similarity search in PostgreSQL.
# The app stores embeddings in JSONB by default (no extension required).
# Use this script if you later want to use the vector type and HNSW index.
# PostgreSQL from EDB: /Library/PostgreSQL/17 (or set PG_CONFIG).
set -e

# Default: EDB PostgreSQL 17 on macOS. Override with PG_CONFIG if needed.
export PG_CONFIG="${PG_CONFIG:-/Library/PostgreSQL/17/bin/pg_config}"

if ! command -v "$PG_CONFIG" &>/dev/null; then
  echo "pg_config not found at $PG_CONFIG."
  echo "Install PostgreSQL or set PG_CONFIG to your pg_config path, e.g.:"
  echo "  export PG_CONFIG=/opt/homebrew/opt/postgresql@17/bin/pg_config"
  exit 1
fi

echo "Using pg_config: $PG_CONFIG"

# pg_config (from EDB Postgres) often points -isysroot to a non-existent SDK (e.g. MacOSX15.2.sdk).
# So clang can't find stdio.h. Create a symlink so that path resolves to the current SDK.
SDK_DIR="/Library/Developer/CommandLineTools/SDKs"
REAL_SDK="${SDKROOT:-$(xcrun --show-sdk-path 2>/dev/null)}"
if [ -z "$REAL_SDK" ] || [ ! -d "$REAL_SDK" ]; then
  echo "Could not detect SDK. Install Xcode Command Line Tools: xcode-select --install"
  exit 1
fi
# If the compiler will look for MacOSX15.2.sdk (or similar), symlink it to the real SDK.
for name in MacOSX15.2.sdk MacOSX15.sdk MacOSX14.sdk; do
  LINK="$SDK_DIR/$name"
  if [ ! -d "$LINK" ] && [ -d "$SDK_DIR" ] && [ -w "$SDK_DIR" ]; then
    if [ -d "$(dirname "$REAL_SDK")/$(basename "$REAL_SDK")" ]; then
      echo "Linking $LINK -> $REAL_SDK (so compiler finds system headers)"
      sudo ln -sf "$REAL_SDK" "$LINK" 2>/dev/null || true
    fi
  fi
done
# Ensure one of the common SDK names exists so -isysroot works
if [ ! -d "$SDK_DIR/MacOSX15.2.sdk" ] && [ ! -d "$SDK_DIR/MacOSX.sdk" ]; then
  echo "Using SDK: $REAL_SDK"
  export SDKROOT="$REAL_SDK"
fi

BUILD_DIR="${BUILD_DIR:-/tmp/pgvector-build}"
mkdir -p "$BUILD_DIR"
cd "$BUILD_DIR"

if [ ! -d "pgvector" ]; then
  git clone --depth 1 --branch v0.8.1 https://github.com/pgvector/pgvector.git
fi
cd pgvector
make clean 2>/dev/null || true
make
sudo env PG_CONFIG="$PG_CONFIG" make install

echo "Done. Enable in your database with: CREATE EXTENSION vector;"
echo "Then run: npx prisma migrate dev"
