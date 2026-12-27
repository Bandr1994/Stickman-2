#!/usr/bin/env python3
"""Create platform-sized MP4 exports from an existing master render."""
import argparse, shutil, subprocess, sys
from pathlib import Path
from common import ffmpeg

PROFILES = {
    "youtube": (1920, 1080),
    "shorts": (1080, 1920),
    "square": (1080, 1080),
}

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("input", type=Path); ap.add_argument("--profile", choices=PROFILES, required=True)
    ap.add_argument("--out", type=Path, required=True); ap.add_argument("--subtitles", type=Path)
    ap.add_argument("--crf", type=int, default=20); args = ap.parse_args()
    if not args.input.is_file(): ap.error(f"input not found: {args.input}")
    if args.subtitles and not args.subtitles.is_file(): ap.error(f"subtitle file not found: {args.subtitles}")
    w, h = PROFILES[args.profile]
    # Scale to fill, then center-crop; output is always even-sized H.264/AAC MP4.
    vf = f"scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},setsar=1"
    cmd = [ffmpeg(), "-y", "-i", str(args.input)]
    if args.subtitles:
        sub = str(args.subtitles.resolve()).replace("\\", "/").replace(":", r"\\:").replace("'", r"\\'")
        vf += f",subtitles='{sub}'"
    cmd += ["-vf", vf, "-c:v", "libx264", "-preset", "medium", "-crf", str(args.crf), "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(args.out)]
    args.out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(cmd, check=True)
    verifier = Path(__file__).resolve().with_name("verify_mp4.py")
    subprocess.run([sys.executable, str(verifier), str(args.out)], check=True)
    print(f"Exported {args.profile} ({w}x{h}): {args.out.resolve()}")

if __name__ == "__main__": main()
