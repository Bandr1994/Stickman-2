#!/usr/bin/env python3
"""Analyze a YouTube reference's public metadata and a user-supplied transcript."""
import argparse, json, re, urllib.parse, urllib.request, urllib.error
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "projects" / "reference_analyses"


def video_id(url):
    p = urllib.parse.urlparse(url)
    host = (p.hostname or "").lower()
    if host in ("youtu.be", "www.youtu.be"):
        vid = p.path.strip("/").split("/")[0]
    elif host in ("youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"):
        if p.path == "/watch": vid = urllib.parse.parse_qs(p.query).get("v", [""])[0]
        else:
            parts = [x for x in p.path.split("/") if x]
            vid = parts[1] if len(parts) >= 2 and parts[0] in ("shorts", "embed", "live") else ""
    else: raise SystemExit("Please provide a valid youtube.com or youtu.be URL.")
    if not re.fullmatch(r"[A-Za-z0-9_-]{11}", vid or ""): raise SystemExit("Could not identify a valid YouTube video ID.")
    return vid


def metadata(url):
    endpoint = "https://www.youtube.com/oembed?" + urllib.parse.urlencode({"url": url, "format": "json"})
    req = urllib.request.Request(endpoint, headers={"User-Agent": "StickmanVideoDirector/0.1"})
    try:
        with urllib.request.urlopen(req, timeout=15) as r: return json.loads(r.read().decode("utf-8"))
    except Exception as exc:
        return {"metadata_unavailable": str(exc)}


def analyze(text):
    lines = [re.sub(r"\s+", " ", x).strip() for x in text.splitlines() if x.strip()]
    # Keep analysis structural: do not reproduce transcript passages in the report.
    chunks = []
    size = max(1, (len(lines) + 5) // 6)
    for i in range(0, len(lines), size):
        part = lines[i:i+size]
        joined = " ".join(part)
        words = re.findall(r"\b[\w'-]+\b", joined)
        chunks.append({"sequence": len(chunks)+1, "approx_word_count": len(words), "role_hypothesis": ["opening / hook", "setup", "development", "complication", "climax", "resolution"][min(len(chunks), 5)], "notes": "Review this section manually; this is a structural estimate, not a verified scene label."})
    return {"transcript_provided": True, "approx_word_count": len(re.findall(r"\b[\w'-]+\b", text)), "structural_beats": chunks, "new_work_guidance": ["Create a new premise, characters, dialogue and jokes.", "Borrow only high-level storytelling techniques such as pacing, escalation and hook placement.", "Do not reproduce dialogue, distinctive scenes, character designs, music or other protected expression."]}


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("url")
    ap.add_argument("--transcript", help="path to transcript/captions you own or are authorized to use")
    ap.add_argument("--title", help="optional working title for your new episode")
    args = ap.parse_args()
    vid = video_id(args.url); meta = metadata(args.url)
    result = {"schema_version": 1, "reference_url": args.url, "video_id": vid, "public_metadata": meta, "analysis": None, "created_at": datetime.now(timezone.utc).isoformat(), "rights_policy": "No video/audio download or transcript scraping. Analyze only supplied/authorized transcript text; use reference for high-level structure, not copying protected expression."}
    if args.transcript:
        p = Path(args.transcript)
        if not p.is_file(): raise SystemExit(f"Transcript file not found: {p}")
        result["analysis"] = analyze(p.read_text(encoding="utf-8", errors="replace"))
    else:
        result["next_step"] = "Supply a transcript/captions file you own or are authorized to use for structural analysis. Public metadata alone cannot reveal the episode script."
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f"{vid}.json"
    path.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Saved reference report: {path.relative_to(ROOT)}")
    print("YouTube public metadata only; no video/audio was downloaded and no captions were scraped.")
    if not args.transcript: print(result["next_step"])
    elif args.title: print(f"Working title: {args.title}")

if __name__ == "__main__": main()
