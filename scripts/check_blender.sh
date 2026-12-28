#!/usr/bin/env bash
set -euo pipefail

if ! command -v blender >/dev/null 2>&1; then
  echo "ERROR: Blender CLI is not installed or is not on PATH." >&2
  exit 1
fi

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "ERROR: FFmpeg is not installed or is not on PATH." >&2
  exit 1
fi

echo "Blender version:"
blender --version | head -n 1

echo "Checking Blender Python API and background rendering..."
blender --background --factory-startup --python-expr '
import bpy
scene = bpy.context.scene
scene.render.resolution_x = 64
scene.render.resolution_y = 64
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = "/tmp/stickman2_blender_smoke_test.png"
bpy.ops.mesh.primitive_cube_add(size=1.0)
bpy.ops.render.render(write_still=True)
print("STICKMAN2_BLENDER_API_OK", bpy.app.version_string)
'

test -s /tmp/stickman2_blender_smoke_test.png
echo "PASS: Blender CLI, bpy API, headless render, and FFmpeg are available."
