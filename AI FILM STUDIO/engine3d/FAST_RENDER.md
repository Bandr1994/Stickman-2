# Blender Fast Render

Use this entry point for compact cloud renders. It renders directly to MP4 (H.264), avoiding hundreds of temporary PNG files.

## Requirements
- Blender 4.0.2 (project baseline) available as `blender`
- FFmpeg available as `ffmpeg`

## Run
From the repository root:

```bash
bash "AI FILM STUDIO/engine3d/render_fast.sh"
```

With a scene specification:

```bash
bash "AI FILM STUDIO/engine3d/render_fast.sh" "AI FILM STUDIO/engine3d/blender_scene_spec.example.json"
```

Fast mode uses EEVEE, 8 render samples, simplified subdivision, the realtime FFmpeg preset, and direct H.264 MP4 output. The normal engine command remains compatible with the existing PNG diagnostic workflow; use `--fast` only when a compact MP4 is wanted.

The scene specification controls duration through `frame_start` and `frame_end`. Keep the production default at 300 frames / 10 seconds at 30 FPS unless a project explicitly overrides it.
