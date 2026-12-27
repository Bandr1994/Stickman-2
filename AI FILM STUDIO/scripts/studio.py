#!/usr/bin/env python3
"""Safe project hub: inspect providers and reusable media without calling external APIs."""
import argparse, json, os, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def read_json(path, default):
    try:
        return json.loads(path.read_text(encoding="utf8"))
    except FileNotFoundError:
        return default
    except json.JSONDecodeError as exc:
        raise SystemExit(f"Invalid JSON in {path}: {exc}")

def load_env_file():
    # Small .env reader; does not override environment variables and never prints secrets.
    p = ROOT / ".env"
    if not p.exists():
        return
    for raw in p.read_text(encoding="utf8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip("\"'"))

def providers():
    load_env_file()
    data = read_json(ROOT / "studio/providers.json", {"providers": []})
    print("Provider readiness (no network/API calls made):")
    for item in data.get("providers", []):
        env = item.get("env")
        ready = bool(os.environ.get(env)) if env else item.get("integration") == "built_in"
        state = "credential present" if ready and env else ("built in" if ready else "not configured")
        print(f"- {item['name']} [{item['category']}]: {state}; integration={item['integration']}")
    print("Paid providers may charge per use. Review price and approve each generation before connecting/calling them.")

def assets():
    data = read_json(ROOT / "assets/library.json", {"audio": [], "subtitles": []})
    print("Reusable assets (manual selection only):")
    for kind in ("audio", "subtitles"):
        items = data.get(kind, [])
        print(f"{kind}: {len(items)} registered")
        for item in items:
            p = ROOT / item.get("path", "")
            print(f"  - {item.get('id','(no id)')}: {item.get('path','(no path)')} {'[available]' if p.is_file() else '[file missing]'}")
    for folder in (ROOT / "assets/audio", ROOT / "assets/subtitles"):
        files = [p for p in folder.rglob("*") if p.is_file() and p.name != ".gitkeep"]
        print(f"discovered in {folder.relative_to(ROOT)}: {len(files)} file(s) (not auto-selected)")
        for p in files:
            print(f"  - {p.relative_to(ROOT)}")

def characters():
    import subprocess
    subprocess.run([sys.executable, str(ROOT / "scripts/character_library.py"), "list"], check=True)

def doctor():
    required = [ROOT / "engine/index.html", ROOT / "scripts/build.py", ROOT / "scripts/audio_kit.py", ROOT / "templates/film_2d.js", ROOT / "scripts/character_library.py", ROOT / "scripts/discover_assets.py", ROOT / "scripts/youtube_reference.py", ROOT / "scripts/cinematic_director.py", ROOT / "references/cinematic-director.md"]
    missing = [str(p.relative_to(ROOT)) for p in required if not p.is_file()]
    if missing:
        print("Missing required files:", *missing, sep="\n- "); return 1
    try:
        import numpy, scipy, PIL, playwright
    except ImportError as exc:
        print(f"Missing Python dependency: {exc}. Run python3 scripts/doctor.py"); return 1
    print("Project structure and core Python imports: OK")
    print("Provider adapters: not configured unless explicitly shown by 'providers'.")
    return 0

def accounts():
    import subprocess
    subprocess.run([sys.executable, str(ROOT / "scripts/account_manager.py"), "list"], check=True)

def director():
    import subprocess
    subprocess.run([sys.executable, str(ROOT / "scripts/cinematic_director.py"), *sys.argv[2:]], check=True)

def main():
    ap = argparse.ArgumentParser(description=__doc__); ap.add_argument("command", choices=["doctor", "providers", "accounts", "assets", "characters", "director"]); args, _ = ap.parse_known_args()
    if args.command == "providers": providers(); return 0
    if args.command == "accounts": accounts(); return 0
    if args.command == "assets": assets(); return 0
    if args.command == "characters": characters(); return 0
    if args.command == "director": director(); return 0
    return doctor()

if __name__ == "__main__": sys.exit(main())
