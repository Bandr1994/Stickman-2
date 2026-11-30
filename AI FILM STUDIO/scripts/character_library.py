#!/usr/bin/env python3
"""Create and manage original character profiles and reusable voice identities."""
import argparse, json, re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIB = ROOT / "assets" / "characters"


def slugify(value):
    value = re.sub(r"[^a-zA-Z0-9_-]+", "-", value.strip().lower()).strip("-")
    if not value:
        raise SystemExit("Character name must contain letters or numbers.")
    return value[:60]


def create(args):
    slug = slugify(args.name)
    folder = LIB / slug
    profile = folder / "character.json"
    if profile.exists() and not args.overwrite:
        raise SystemExit(f"Character already exists: {slug}. Use --overwrite to replace its profile.")
    folder.mkdir(parents=True, exist_ok=True)
    data = {
        "schema_version": 1,
        "id": slug,
        "name": args.name,
        "origin": "original_user_project_character",
        "visual_identity": {
            "description": args.visual or "Describe the character's original appearance.",
            "palette": args.palette or [],
            "reference_images": [],
            "consistency_notes": "Keep silhouette, proportions, colors and distinguishing features consistent across scenes."
        },
        "personality": {
            "traits": args.trait or [],
            "speaking_style": args.speaking_style or "Clear, expressive, original delivery."
        },
        "voice_identity": {
            "language": args.language,
            "voice_description": args.voice or "Original voice; do not imitate a named actor, creator, or copyrighted character.",
            "pitch": args.pitch,
            "pace": args.pace,
            "energy": args.energy,
            "emotion_range": ["happy", "sad", "surprised", "angry", "curious"],
            "voice_model": None,
            "voice_asset_paths": [],
            "consent_and_license": "Use only original, user-authorized, or properly licensed voice assets."
        },
        "rights": {
            "asset_origin": "original",
            "third_party_assets": [],
            "commercial_use_checked": False,
            "notes": "Review rights for every added image, model, recording, font and sound asset."
        },
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    profile.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Created character profile: {profile.relative_to(ROOT)}")
    print("This creates a reusable identity profile; it does not generate artwork or audio by itself.")


def listing(_args):
    LIB.mkdir(parents=True, exist_ok=True)
    profiles = sorted(LIB.glob("*/character.json"))
    if not profiles:
        print("No characters yet. Create one with: python3 scripts/character_library.py create --name \"Milo\"")
        return
    for path in profiles:
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            print(f"- {data.get('name', path.parent.name)} [{data.get('id', path.parent.name)}] — {data.get('voice_identity', {}).get('language', 'unknown')}")
        except (OSError, json.JSONDecodeError):
            print(f"- {path.parent.name} [profile needs repair]")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    sub = ap.add_subparsers(dest="command", required=True)
    c = sub.add_parser("create", help="create a reusable original character profile")
    c.add_argument("--name", required=True)
    c.add_argument("--visual")
    c.add_argument("--palette", action="append", help="repeat for each color")
    c.add_argument("--trait", action="append", help="repeat for each personality trait")
    c.add_argument("--speaking-style")
    c.add_argument("--voice", help="describe general vocal qualities, not a real person's identity")
    c.add_argument("--language", default="en")
    c.add_argument("--pitch", choices=["low", "mid", "high"], default="mid")
    c.add_argument("--pace", choices=["slow", "medium", "fast"], default="medium")
    c.add_argument("--energy", choices=["calm", "balanced", "high"], default="balanced")
    c.add_argument("--overwrite", action="store_true")
    c.set_defaults(func=create)
    l = sub.add_parser("list", help="list saved character profiles")
    l.set_defaults(func=listing)
    args = ap.parse_args(); args.func(args)

if __name__ == "__main__": main()
