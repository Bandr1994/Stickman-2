#!/usr/bin/env python3
"""Track provider account setup locally without storing passwords, cookies or tokens."""
from __future__ import annotations
import argparse, json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / "studio" / "external_connectors.json"
STATE = ROOT / "studio" / "provider_accounts.local.json"


def load(path: Path, default):
    if not path.exists():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise SystemExit(f"Invalid JSON in {path}: {exc}")


def save(state):
    STATE.parent.mkdir(parents=True, exist_ok=True)
    STATE.write_text(json.dumps(state, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("list", help="Show account and free-quota tracking")
    update = sub.add_parser("update", help="Update one provider's account status")
    update.add_argument("--provider", required=True, help="Provider ID from the list")
    update.add_argument("--registered", choices=["yes", "no", "unknown"], default="unknown")
    update.add_argument("--logged-in", choices=["yes", "no", "unknown"], default="unknown")
    update.add_argument("--allowance", default=None, help="Optional note copied from your provider account")
    update.add_argument("--checked", default=None, help="Date checked (YYYY-MM-DD); defaults to today UTC")
    args = parser.parse_args()

    registry = load(REGISTRY, {"providers": {}}).get("providers", {})
    state = load(STATE, {"version": 1, "accounts": {}})
    accounts = state.setdefault("accounts", {})

    if args.command == "list":
        print("Provider Account Manager (local tracking only)\n")
        for pid, provider in registry.items():
            record = accounts.get(pid, {})
            print(f"{provider.get('display_name', pid)} [{pid}]")
            print(f"  Account registered: {record.get('registered', 'unknown')}")
            print(f"  Signed in: {record.get('logged_in', 'unknown')}")
            print(f"  Free allowance note: {record.get('allowance_note', 'not checked')}")
            print(f"  Last checked: {record.get('last_checked', 'never')}")
            print(f"  Access method: {provider.get('connection_type', 'not configured')}")
        print("\nThis tool does not log in, read balances, store credentials, or submit generation jobs.")
        print("Update account details only after checking the provider's official website.")
        return 0

    if args.provider not in registry:
        raise SystemExit(f"Unknown provider '{args.provider}'. Run: python scripts/account_manager.py list")
    record = accounts.setdefault(args.provider, {})
    if args.registered != "unknown":
        record["registered"] = args.registered
    if args.logged_in != "unknown":
        record["logged_in"] = args.logged_in
    if args.allowance is not None:
        record["allowance_note"] = args.allowance
    record["last_checked"] = args.checked or datetime.now(timezone.utc).date().isoformat()
    save(state)
    print(f"Updated local account record for {args.provider}. No credentials were stored and no external service was contacted.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
