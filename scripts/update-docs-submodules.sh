#!/usr/bin/env bash
# Initialize and pull the latest remote commits for all docs submodules.
# Set SKIP_DOCS_SUBMODULE_UPDATE=1 to skip (e.g. offline work or after CI already updated them).
set -euo pipefail

if [[ "${SKIP_DOCS_SUBMODULE_UPDATE:-}" == "1" ]]; then
  exit 0
fi

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

git submodule update --init --remote
