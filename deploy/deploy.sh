#!/usr/bin/env bash
# Run on the web host after uploading the staged release.
set -euo pipefail
exec python3 "$(dirname "$0")/static-release.py" "$@"
