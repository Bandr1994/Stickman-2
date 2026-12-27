#!/usr/bin/env python3
"""Seek/determinism regression test for the real 2D film page.

Usage:
  python scripts/test_determinism.py [film-folder]

The film page must expose the engine's documented window.renderAt(t) and
window.READY globals. No engine-only test hooks are assumed.
"""
import argparse
import hashlib
import json
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright
from common import browser_args, is_3d, page_url


FRAME = 60
REPEAT_COUNT = 5


def seeded_page(browser, folder, seed):
    page = browser.new_page(viewport={"width": 1920, "height": 1080})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on(
        "console",
        lambda message: errors.append("console.error: " + message.text)
        if message.type == "error" else None,
    )
    # Seed Math.random before any film scripts execute. This does not add or
    # assume an engine API; it gives each isolated page a reproducible seed.
    page.add_init_script(
        """(() => {
          let state = __STICKMAN_TEST_SEED__ >>> 0;
          Math.random = () => {
            state = (state + 0x6D2B79F5) >>> 0;
            let value = state;
            value = Math.imul(value ^ (value >>> 15), value | 1);
            value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
            return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
          };
        })();""".replace("__STICKMAN_TEST_SEED__", str(int(seed))),
    )
    page.goto(page_url(folder))
    page.wait_for_function("window.READY === true", timeout=120000)
    page.wait_for_function("typeof window.renderAt === 'function'")
    return page, errors


def snapshot(page, frame):
    return page.evaluate(
        """(frame) => {
          const state = window.renderAt(frame / 30);
          const canvas = document.getElementById('c2d') || document.getElementById('c');
          if (!canvas) throw new Error('Engine canvas (#c2d or #c) not found');
          return {
            state: JSON.stringify(state),
            image: canvas.toDataURL('image/png')
          };
        }""",
        frame,
    )


def digest(snapshot_value):
    payload = (snapshot_value["state"] + snapshot_value["image"]).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def run(folder):
    failures = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=browser_args(is_3d(folder)))
        try:
            page, errors = seeded_page(browser, folder, 123456)
            first = snapshot(page, FRAME)
            repeated = [snapshot(page, FRAME) for _ in range(REPEAT_COUNT - 1)]
            repeat_hashes = [digest(first)] + [digest(item) for item in repeated]
            if len(set(repeat_hashes)) != 1:
                failures.append("frame 60 changed across five consecutive renders")

            # Render away from frame 60, then seek backwards to it.
            for other_frame in (150, 240, 30, 119):
                snapshot(page, other_frame)
            reverse = snapshot(page, FRAME)
            if digest(reverse) != repeat_hashes[0]:
                failures.append("frame 60 changed after rendering other frames and seeking backwards")
            if errors:
                failures.append("JavaScript errors: " + " | ".join(errors))
            page.close()

            same_page, same_errors = seeded_page(browser, folder, 123456)
            same_seed = snapshot(same_page, FRAME)
            same_page.close()
            if digest(same_seed) != repeat_hashes[0]:
                failures.append("same seed did not reproduce frame 60 in a fresh page")
            if same_errors:
                failures.append("JavaScript errors with repeated seed: " + " | ".join(same_errors))

            changed_page, changed_errors = seeded_page(browser, folder, 654321)
            changed_seed = snapshot(changed_page, FRAME)
            changed_page.close()
            if digest(changed_seed) == repeat_hashes[0]:
                failures.append("changing the seed did not change frame 60")
            if changed_errors:
                failures.append("JavaScript errors with changed seed: " + " | ".join(changed_errors))
        finally:
            browser.close()

    print("FRAME 60 REPEAT HASHES:", json.dumps(repeat_hashes))
    print("FRAME 60 AFTER REVERSE SEEK:", digest(reverse))
    print("FRAME 60 SAME SEED:", digest(same_seed))
    print("FRAME 60 CHANGED SEED:", digest(changed_seed))
    print("JAVASCRIPT ERRORS:", len(errors) + len(same_errors) + len(changed_errors))
    if failures:
        for failure in failures:
            print("FAIL:", failure)
        print("DETERMINISM TEST: FAIL")
        return 1
    print("DETERMINISM TEST: PASS")
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "film_folder",
        nargs="?",
        default=str(Path(__file__).resolve().parents[1] / "documentary_first_test"),
        help="film folder containing index.html (default: documentary_first_test)",
    )
    args = parser.parse_args()
    target = Path(args.film_folder).resolve()
    if not (target / "index.html").is_file():
        parser.error(f"film folder is missing index.html: {target}")
    raise SystemExit(run(target))
