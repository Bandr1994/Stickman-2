#!/usr/bin/env python3
"""One command from film folder to checked MP4.
usage: build.py <folder> --out name.mp4 [--shots 3 7] [--audio-only] [--jobs N] [--crf 25]
Each shot renders to its own file, so a stopped or timed-out run resumes where it left off and a fix re-renders only that shot."""
import argparse, base64, json, multiprocessing as mp, os, subprocess, sys
from pathlib import Path
from urllib.parse import quote
from common import FRAME_JS, browser_args, ffmpeg, is_3d, page_url

SCRIPTS = Path(__file__).resolve().parent


def style_page_url(folder, style_id, duration=None, character_layer=None):
    url = page_url(folder) + "?style=" + quote(style_id, safe="")
    if duration is not None:
        url += "&duration=" + quote(str(duration), safe="")
    if character_layer:
        url += "&character_layer=" + quote(character_layer, safe="")
    return url


def info(folder, style_id, duration=None, character_layer=None):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(args=browser_args(is_3d(folder))); g = b.new_page()
        errs = []; g.on("pageerror", lambda e: errs.append(str(e)))
        g.goto(style_page_url(folder, style_id, duration, character_layer))
        try:
            g.wait_for_function("window.READY", timeout=120000)
        except Exception:
            sys.exit("film did not load: " + "; ".join(errs))
        d = g.evaluate("({dur:DUR,cuts:CUTF,events:EVENTS,plants:PLANTS})"); b.close()
    return d


def worker(a):
    folder, shots, cuts, tmp, style_id, duration, character_layer = a
    from playwright.sync_api import sync_playwright
    os.chdir(folder)
    with sync_playwright() as p:
        b = p.chromium.launch(args=browser_args(is_3d("."))); g = b.new_page(viewport={"width": 1920, "height": 1080})
        g.goto(style_page_url(".", style_id, duration, character_layer)); g.wait_for_function("window.READY", timeout=120000)
        for sh in shots:
            t_ = Path(tmp) / f"tmp_{sh:03d}.mp4"
            ff = subprocess.Popen([ffmpeg(), "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-g", "30", str(t_)], stdin=subprocess.PIPE)
            st = []
            for i in range(cuts[sh], cuts[sh + 1]):
                r = g.evaluate(FRAME_JS, i); st.append(json.loads(r[0])); ff.stdin.write(base64.b64decode(r[1].split(",")[1]))
            ff.stdin.close()
            if ff.wait() == 0:
                os.replace(t_, Path(tmp) / f"shot_{sh:03d}.mp4"); json.dump(st, open(Path(tmp) / f"st_{sh:03d}.json", "w")); print("shot", sh, "done", flush=True)
        b.close()


def main():
    a = argparse.ArgumentParser(); a.add_argument("folder"); a.add_argument("--out", default="film.mp4"); a.add_argument("--shots", nargs="*", type=int)
    a.add_argument("--audio-only", action="store_true"); a.add_argument("--jobs", type=int, default=0); a.add_argument("--crf", type=int, default=25)
    a.add_argument("--style", default=None, help="registered visual style id (overrides STYLE_ID)")
    a.add_argument("--duration", type=float, default=None, help="temporary render duration in seconds; omitted keeps the authored duration")
    a.add_argument("--character-layer", choices=["flork_alt"], default=None, help="optional alternative character drawing layer")
    o = a.parse_args()
    if o.duration is not None and o.duration <= 0:
        a.error("--duration must be greater than zero")
    style_id = o.style or os.environ.get("STYLE_ID") or "cinematic_historical_stickman"
    print("RESOLVED_STYLE_ID", style_id, flush=True)
    folder = Path(o.folder).resolve(); parts = folder / "shots"; parts.mkdir(exist_ok=True)
    if not (folder / "index.html").is_file():
        a.error(f"film folder is missing index.html: {folder}")
    if not (folder / "audio_mix.py").is_file():
        a.error(f"film folder is missing audio_mix.py: {folder}")
    d = info(folder, style_id, o.duration, o.character_layer); json.dump(d, open(folder / "film.json", "w")); cuts = d["cuts"]; n = len(cuts) - 1
    env = dict(os.environ, STICKMAN_SCRIPTS=str(SCRIPTS), STICKMAN_ROOT=str(SCRIPTS.parent))
    subprocess.run([sys.executable, "audio_mix.py"], cwd=folder, env=env, check=True)
    if not o.audio_only:
        todo = list(o.shots) if o.shots else [s for s in range(n) if not (parts / f"shot_{s:03d}.mp4").exists()]
        for s in todo:
            (parts / f"shot_{s:03d}.mp4").unlink(missing_ok=True)
        jobs = o.jobs or min(os.cpu_count() or 2, 1 if is_3d(folder) else 4, max(len(todo), 1))
        # balance by frames so each process gets a similar load
        buckets = [[] for _ in range(jobs)]; load = [0] * jobs
        for s in sorted(todo, key=lambda s: cuts[s] - cuts[s + 1]):
            k = load.index(min(load)); buckets[k].append(s); load[k] += cuts[s + 1] - cuts[s]
        if todo:
            with mp.get_context("spawn").Pool(jobs) as pool:
                pool.map(worker, [(str(folder), sorted(b), cuts, str(parts), style_id, o.duration, o.character_layer) for b in buckets if b])
    missing = [s for s in range(n) if not (parts / f"shot_{s:03d}.mp4").exists()]
    if missing:
        sys.exit(f"shots not rendered: {missing}. Run the same command again to resume.")
    lst = folder / "list.txt"; lst.write_text("".join(f"file 'shots/shot_{s:03d}.mp4'\n" for s in range(n)))
    f = ffmpeg()
    subprocess.run([f, "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", "list.txt", "-c", "copy", "silent.mp4"], cwd=folder, check=True)
    # Limit transient peaks before AAC, then measure the encoded MP4 itself.
    # AAC can recreate inter-sample overs, so tighten the limiter iteratively
    # against ebur128's measured true peak rather than trusting the WAV target.
    import re
    limit = 0.84
    measured_peak = None
    for attempt in range(8):
        encoded_audio = folder / "audio_limited.m4a"
        candidate = folder / (o.out + ".peak-check.mp4")
        subprocess.run([
            f, "-y", "-loglevel", "error", "-i", "audio.wav",
            "-af", f"alimiter=limit={limit:.6f}:attack=5:release=50:level=false",
            "-c:a", "aac", "-b:a", "192k", str(encoded_audio)
        ], cwd=folder, check=True)
        subprocess.run([
            f, "-y", "-loglevel", "error", "-i", "silent.mp4", "-i", str(encoded_audio),
            "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "copy",
            "-shortest", "-movflags", "+faststart", str(candidate)
        ], cwd=folder, check=True)
        probe = subprocess.run(
            [f, "-hide_banner", "-i", str(candidate), "-af", "ebur128=peak=true", "-f", "null", "-"],
            cwd=folder, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
            text=True, check=True
        )
        # FFmpeg ebur128 builds may label the true-peak value as either
        # "Peak:" (under the "True peak:" summary heading) or "TPK:".
        # Read the merged stream because FFmpeg diagnostics normally use stderr.
        output = probe.stdout or ""
        summary_start = output.rfind("Summary:")
        summary = output[summary_start:] if summary_start >= 0 else output
        peak_lines = re.findall(r"(?im)^\s*(?:Peak|TPK)\s*:\s*([^\r\n]+)", summary)
        # TPK may report one value per channel; the highest (least negative)
        # channel value is the measured true peak.
        peaks = [
            float(value)
            for line in peak_lines
            for value in re.findall(r"-?(?:\d+(?:\.\d*)?|\.\d+)", line)
        ]
        if not peaks:
            tail = "\n".join(output.splitlines()[-30:])
            raise RuntimeError(
                "Could not parse ebur128 True Peak from encoded MP4. "
                "Last FFmpeg output lines:\n" + (tail or "<no output>")
            )
        measured_peak = max(peaks)
        print(f"AAC true-peak pass {attempt + 1}: {measured_peak:.2f} dBTP (limiter {limit:.4f})")
        if measured_peak <= -1.0:
            os.replace(candidate, folder / o.out)
            break
        candidate.unlink(missing_ok=True)
        limit *= 10 ** (-0.35 / 20)
    else:
        raise RuntimeError(f"AAC true peak remained above -1.0 dBTP after 8 passes: {measured_peak:.2f} dBTP")
    encoded_audio.unlink(missing_ok=True)
    subprocess.run([sys.executable, str(SCRIPTS / "audit.py"), str(folder), o.out], check=True)
    print("OUTPUT", folder / o.out)


if __name__ == "__main__":
    main()
