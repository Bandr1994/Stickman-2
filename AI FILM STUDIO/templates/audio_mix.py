"""Opt-in audio mix for one film. No voice, music, or sound is added unless selected."""
import json, os, sys
from pathlib import Path
sys.path.insert(0, os.environ["STICKMAN_SCRIPTS"])
from audio_kit import Mix

info = json.load(open("film.json", encoding="utf8"))
config_path = Path("production.json")
config = json.loads(config_path.read_text(encoding="utf8")) if config_path.exists() else {}
audio = config.get("audio", {})
m = Mix(info["dur"], seed=int(audio.get("seed", 9)))

# All tracks are opt-in. File paths are resolved from the project root.
project_root = Path(os.environ.get("STICKMAN_ROOT", Path(__file__).resolve().parents[1]))
if audio.get("sound_effects", False):
    events = {
        "latch": lambda t: m.sfx("metallatch", t, .72, 3200, .32, .35),
        "door": lambda t: m.door_open(t, pan=.35),
        "doorstop": lambda t: m.door_stop(t, pan=.35),
        "cupdown": lambda t: m.cup_down(t, pan=-.4),
    }
    for event in info.get("events", []):
        action = events.get(event.get("k"))
        if action: action(float(event["t"]))
    for t in info.get("plants", {}).get("stranger", []):
        m.step(float(t), pan=.35, surface=audio.get("footstep_surface", "wood"))

music = audio.get("music_file")
if music:
    path = (project_root / music).resolve()
    if not path.is_file():
        raise SystemExit(f"Selected music file not found: {path}")
    m.music_file(str(path), gain_db=float(audio.get("music_gain_db", -16)))
elif audio.get("generated_music", False):
    m.music(mood=audio.get("music_mood", "warm"))

voice = audio.get("voice_file")
if voice:
    path = (project_root / voice).resolve()
    if not path.is_file():
        raise SystemExit(f"Selected voice file not found: {path}")
    m.voice(str(path), at=float(audio.get("voice_start", .5)), gain_db=float(audio.get("voice_gain_db", -3.5)))

m.write("audio.wav")
