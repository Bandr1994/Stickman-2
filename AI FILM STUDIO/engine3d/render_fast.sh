#!/usr/bin/env bash
# Fast production entry point. Writes one H.264 MP4 directly; no PNG frame folder.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENGINE="$ROOT/AI FILM STUDIO/engine3d/blender_cli_engine.py"
SPEC="${1:-}"
if ! command -v blender >/dev/null 2>&1; then
  echo "ERROR: blender is not installed or not on PATH" >&2; exit 127
fi
if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "ERROR: ffmpeg is not installed or not on PATH" >&2; exit 127
fi
if [[ -n "$SPEC" ]]; then
  [[ -f "$SPEC" ]] || { echo "ERROR: scene spec not found: $SPEC" >&2; exit 2; }
  blender --background --factory-startup --python "$ENGINE" -- --spec "$SPEC" --fast
else
  blender --background --factory-startup --python "$ENGINE" -- --fast
fi
