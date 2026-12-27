#!/usr/bin/env python3
"""Independent MP4 container and video-decode integrity check."""
import argparse
import json
import shutil
import subprocess
from pathlib import Path


def has_top_level_moov(path):
    size = path.stat().st_size
    with path.open("rb") as stream:
        offset = 0
        while offset + 8 <= size:
            stream.seek(offset)
            header = stream.read(8)
            atom_size = int.from_bytes(header[:4], "big")
            atom_type = header[4:8]
            header_size = 8
            if atom_size == 1:
                extended = stream.read(8)
                if len(extended) != 8:
                    return False
                atom_size = int.from_bytes(extended, "big")
                header_size = 16
            elif atom_size == 0:
                atom_size = size - offset
            if atom_size < header_size or offset + atom_size > size:
                return False
            if atom_type == b"moov":
                return True
            offset += atom_size
    return False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mp4", type=Path)
    args = parser.parse_args()
    path = args.mp4.resolve()
    if not path.is_file() or path.stat().st_size == 0:
        raise SystemExit("MP4 integrity: file missing or empty")
    if not has_top_level_moov(path):
        raise SystemExit("MP4 integrity: top-level moov atom missing or malformed")
    ffprobe = shutil.which("ffprobe")
    ffmpeg = shutil.which("ffmpeg")
    if not ffprobe or not ffmpeg:
        raise SystemExit("MP4 integrity: ffprobe and ffmpeg are required")
    probe = subprocess.run(
        [ffprobe, "-v", "error", "-count_frames", "-select_streams", "v:0",
         "-show_entries", "stream=codec_type,nb_read_frames",
         "-of", "json", str(path)],
        check=True, capture_output=True, text=True
    )
    streams = json.loads(probe.stdout).get("streams", [])
    if not streams or int(streams[0].get("nb_read_frames") or 0) < 1:
        raise SystemExit("MP4 integrity: no readable video frames")
    subprocess.run(
        [ffmpeg, "-v", "error", "-i", str(path), "-map", "0:v:0",
         "-f", "null", "-"],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True
    )
    print("MP4 INTEGRITY: PASS (moov present; video frames decoded)")


if __name__ == "__main__":
    main()
