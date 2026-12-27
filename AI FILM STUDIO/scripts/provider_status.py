#!/usr/bin/env python3
"""List optional AI provider readiness without exposing secrets or submitting jobs."""
from __future__ import annotations
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG = ROOT / "studio" / "external_connectors.json"


def main() -> int:
    data = json.loads(CONFIG.read_text(encoding="utf-8"))
    providers = data.get("providers", {})
    print("AI provider readiness (status only; no jobs submitted)\n")
    for provider_id, item in providers.items():
        name = item.get("display_name", provider_id)
        env_name = item.get("credential_env")
        if env_name:
            status = "credential detected" if os.environ.get(env_name, "").strip() else item.get("status", "unknown")
        else:
            status = item.get("status", "unknown")
        print(f"{name}: {status}")
        print(f"  Category: {item.get('category', 'unspecified')}")
        print(f"  Connection: {item.get('connection_type', 'not_configured')}")
        print(f"  Free allowance: {item.get('free_allowance', 'not_verified')}")
        print(f"  Automatic balance check: {'available' if item.get('automatic_credit_balance_check') is True else 'not available'}")
        if item.get("official_url"):
            print(f"  Official website: {item['official_url']}")
        if item.get("notes"):
            print(f"  Note: {item['notes']}")
        print()
    print("Safety: credentials were not displayed; no browser session was opened; no generation task was submitted.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
