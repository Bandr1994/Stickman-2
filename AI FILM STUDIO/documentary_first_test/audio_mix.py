"""Scene-specific audio mix for the 10-second documentary proof."""
import json
import os
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, os.environ["STICKMAN_SCRIPTS"])
from audio_kit import Mix, SR, decode
from common import ffmpeg

info = json.loads(Path("film.json").read_text(encoding="utf-8"))
config_path = Path("production.json")
config = json.loads(config_path.read_text(encoding="utf-8")) if config_path.exists() else {}
audio = config.get("audio", {})
mix = Mix(info["dur"], seed=int(audio.get("seed", 9)))
project_root = Path(os.environ.get("STICKMAN_ROOT", Path(__file__).resolve().parents[1]))

# Use the existing CC0 sound library for the shovel/soil impacts and a
# restrained desert-wind bed. Do not amplify an empty/silent track.
if audio.get("sound_effects", False):
    events = {
        "thunder": lambda t: mix.thunder(t, g=.42, pan=-.25),
        "whistle": lambda t: mix.sfx("impactmetal-heavy-000", t, .42, 1800, .24, .1, .5),
        "tick": lambda t: mix.tick(t, g=.065, pan=.45),
        "metal": lambda t: mix.sfx("impactmetal-heavy-002", t, .58, 2600, .32, 0, .45),
        "footstep": lambda t: mix.step(t, pan=.2, g=.24, surface="concrete"),
        "wind": lambda t: mix.wind_bed([(0, 0), (t-.2, 0), (t, .7), (t+2, .15), (info["dur"], 0)]),
        "latch": lambda t: mix.sfx("metallatch", t, .72, 3200, .32, .35),
    }
    for event in info.get("events", []):
        action = events.get(event.get("k"))
        if action:
            action(float(event["t"]))
    for t in audio.get("digging_impacts", []):
        mix.sfx(
            audio.get("digging_sound", "impactsoft-heavy-002"),
            float(t), pitch=.82, lp=1900, g=.30, pan=.08, wet=.18
        )
    wind_curve = audio.get(
        "wind_curve",
        [[0, .12], [2, .18], [7, .14], [info["dur"], .08]]
    )
    mix.wind_bed([(float(t), float(level)) for t, level in wind_curve])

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

# Loudness-normalize the actual generated mix with conservative true-peak
# headroom for AAC encoder overshoot. The prior MP4 measurement showed up to
# 1.8 dB of post-encode peak increase, so target -3.5 dBTP before AAC.
normalized = Path("audio.normalized.wav")
result = subprocess.run(
    [
        ffmpeg(), "-y", "-hide_banner", "-i", "audio.wav",
        "-af", "loudnorm=I=-17:TP=-3.5:LRA=11:print_format=summary",
        "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(normalized)
    ],
    check=True, capture_output=True, text=True
)
Path("audio.wav").unlink(missing_ok=True)
normalized.replace("audio.wav")
print(result.stderr.strip())

# Report spectral content from the normalized output, not from an empty input.
samples = decode("audio.wav", channels=2)
mono = samples.mean(axis=1)
power = abs(__import__("numpy").fft.rfft(mono)) ** 2
freq = __import__("numpy").fft.rfftfreq(len(mono), 1 / SR)
centroid = float((power * freq).sum() / max(power.sum(), 1e-9))
print("audio ok; spectral centroid Hz", round(centroid))
