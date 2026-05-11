#!/usr/bin/env bash
# init.sh -- Verify the project builds cleanly and all gates pass.
# Run this after cloning or when resuming work.
set -euo pipefail

echo "=== Project 01 (Python) Init ==="
echo ""

echo "[1/3] uv sync (install + lock)..."
uv sync
echo ""

echo "[2/3] tox -e unit (pytest)..."
uv run tox -e unit
echo ""

echo "[3/3] tox -e e2e (uvicorn + robot)..."
uv run tox -e e2e
echo ""

echo "=== Init complete. All gates passed. ==="
echo "Run 'uv run uvicorn kb.app:app --reload' to launch the service."
