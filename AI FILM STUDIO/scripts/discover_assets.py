#!/usr/bin/env python3
"""Read-only discovery of open-source GitHub projects and openly licensed media."""
import argparse, json, urllib.parse, urllib.request, urllib.error
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "discovery"
USER_AGENT = "StickmanVideoDirector/0.1 (read-only asset discovery)"


def get_json(url):
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=20) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise SystemExit(f"Source returned HTTP {exc.code}. Try later or check API limits.")
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
        raise SystemExit(f"Could not reach or parse source: {exc}")


def github(query, limit):
    params = urllib.parse.urlencode({"q": query, "sort": "stars", "order": "desc", "per_page": min(limit, 30)})
    data = get_json("https://api.github.com/search/repositories?" + params)
    results = []
    for item in data.get("items", []):
        results.append({"name": item.get("full_name"), "url": item.get("html_url"), "description": item.get("description"), "license": (item.get("license") or {}).get("spdx_id"), "stars": item.get("stargazers_count"), "updated_at": item.get("updated_at"), "source": "GitHub"})
    return results


def openverse(query, kind, limit):
    params = urllib.parse.urlencode({"q": query, "page_size": min(limit, 20), "license": "cc0,pdm,by,by-sa,by-nc,by-nd,by-nc-sa,by-nc-nd"})
    endpoint = "images" if kind == "image" else "audio"
    data = get_json(f"https://api.openverse.org/v1/{endpoint}/?{params}")
    results = []
    for item in data.get("results", []):
        results.append({"title": item.get("title"), "creator": item.get("creator"), "url": item.get("foreign_landing_url"), "file_url": item.get("url"), "license": item.get("license"), "license_url": item.get("license_url"), "attribution": item.get("attribution"), "source": "Openverse"})
    return results


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("source", choices=["github", "images", "audio"])
    ap.add_argument("query", help="search terms")
    ap.add_argument("--limit", type=int, default=10)
    args = ap.parse_args()
    if not 1 <= args.limit <= 30: ap.error("--limit must be between 1 and 30")
    if args.source == "github": results = github(args.query, args.limit)
    else: results = openverse(args.query, "image" if args.source == "images" else "audio", args.limit)
    OUT.mkdir(parents=True, exist_ok=True)
    record = {"schema_version": 1, "created_at": datetime.now(timezone.utc).isoformat(), "query": args.query, "source": args.source, "results": results, "policy": "discovery_only_no_download_no_install_no_execution"}
    path = OUT / f"latest-{args.source}.json"
    path.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Found {len(results)} result(s); saved {path.relative_to(ROOT)}")
    for i, item in enumerate(results, 1):
        label = item.get("name") or item.get("title") or "Untitled"
        print(f"{i}. {label}\n   license={item.get('license') or 'not stated'} | {item.get('url') or item.get('file_url')}")
    print("Discovery only: nothing was downloaded, installed, executed, or approved for use.")
    print("Verify the original license page and commercial/modification terms before using any result.")

if __name__ == "__main__": main()
