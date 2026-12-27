# Media library

This library is deliberately opt-in. Store only media you own or are licensed to use.

- `audio/arabic/`: Arabic narration and character voices.
- `audio/english/`: English narration and character voices.
- `audio/music/`: licensed music beds.
- `audio/sound_effects/`: reusable effects.
- `subtitles/arabic/`, `subtitles/english/`, `subtitles/bilingual/`: SRT/VTT/ASS caption files.

Do not place credentials here. Add entries to `library.json` only if you want the asset listed by the Studio inspector. To use audio, select its relative project path in a film's `production.json`; no library item is chosen automatically. Subtitle burn-in is an explicit `scripts/export.py --subtitles ...` operation.
