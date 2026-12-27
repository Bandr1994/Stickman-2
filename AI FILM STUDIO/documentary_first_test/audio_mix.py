"""Opt-in audio mix for the documentary test.
The default configuration is intentionally silent; Mix writes a silent WAV of the exact film duration.
"""
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, os.environ["STICKMAN_SCRIPTS"])
from audio_kit import Mix

info = json.loads(Path("film.json").read_text(encoding="utf-8"))
config_path = Path("production.json")
config = json.loads(config_path.read_text(encoding="utf-8")) if config_path.exists() else {}
audio = config.get("audio", {})
mix = Mix(info["dur"], seed=int(audio.get("seed", 9)))

# The first proof render is silent by design. Optional tracks are only mixed
# when explicitly enabled in production.json.
project_root = Path(os.environ.get("STICKMAN_ROOT", Path(__file__).resolve().parents[1]))

if audio.get("sound_effects", False):
    events = {
        "thunder": lambda t: mix.thunder(t, g=.42, pan=-.25),
        "whistle": lambda t: mix.sfx("impactmetal-heavy-000", t, .42, 1800, .24, .1, .5),
        "tick": lambda t: mix.tick(t, g=.065, pan=.45),
        "metal": lambda t: mix.sfx("impactmetal-heavy-002", t, .58, 2600, .32, 0, .45),
        "footstep": lambda t: mix.step(t, pan=.2, g=.24, surface="concrete"),
        "wind": lambda t: mix.wind_bed([(0, 0), (t-.2, 0), (t, .7), (t+2, .15), (60, 0)]),
        "latch": lambda t: mix.sfx("metallatch", t, .72, 3200, .32, .35),
    }
    for event in info.get("events", []):
        action = events.get(event.get("k"))
        if action:
            action(float(event["t"]))
    for t in info.get("plants", {}).get("stranger", []):
        mix.step(float(t), pan=.35, surface=audio.get("footstep_surface", "wood"))
    mix.rain_bed([(0, .3), (12, .55), (35, .75), (52, .5), (60, .25)])
    mix.engine_pass(0, d=60, pan0=-.5, pan1=.5, g=.06)

music = audio.get("music_file")
if music:
    path = (project_root / music).resolve()
    if not path.is_file():
        raise SystemExit(f"Selected music file not found: {path}")
    mix.music_file(str(path), gain_db=float(audio.get("music_gain_db", -16)))
elif audio.get("generated_music", False):
    mix.music(mood=audio.get("music_mood", "warm"))

voice = audio.get("voice_file")
if voice:
    path = (project_root / voice).resolve()
    if not path.is_file():
        raise SystemExit(f"Selected voice file not found: {path}")
    mix.voice(str(path), at=float(audio.get("voice_start", .5)), gain_db=float(audio.get("voice_gain_db", -3.5)))

mix.write("audio.wav")
