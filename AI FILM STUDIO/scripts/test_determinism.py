#!/usr/bin/env python3
"""Seek/determinism regression test for the real 2D film page.

Usage:
  python scripts/test_determinism.py [film-folder]

The test uses only the engine's actual public page globals:
window.renderAt(t), window.READY, and the top-level rng(seed) /
envRand(seed) functions defined in engine/core.js. It does not assume a
film-level seed setter: the current renderer has no such API.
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
SEED_A = 123456
SEED_B = 654321


def open_film(browser, folder):
    page = browser.new_page(viewport={"width": 1920, "height": 1080})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on(
        "console",
        lambda message: errors.append("console.error: " + message.text)
        if message.type == "error" else None,
    )
    page.goto(page_url(folder))
    page.wait_for_function("window.READY === true", timeout=120000)
    page.wait_for_function("typeof window.renderAt === 'function'")
    return page, errors


def snapshot(page, frame):
    """Return renderAt's actual REPORT object and the engine canvas pixels."""
    return page.evaluate(
        """(frame) => {
          const state = window.renderAt(frame / 30);
          const canvas = document.getElementById('c2d') || document.getElementById('c');
          if (!canvas || typeof canvas.toDataURL !== 'function')
            throw new Error('Engine canvas (#c2d or #c) not found');
          return {
            state: JSON.stringify(state),
            image: canvas.toDataURL('image/png')
          };
        }""",
        frame,
    )


def digest(value):
    payload = (value["state"] + value["image"]).encode("utf-8")
    return hashlib.sha256(payload).hexdigest()


def engine_seed_probe(page, seed):
    """Exercise the engine's real seeded PRNG functions, not Math.random."""
    return page.evaluate(
        """(seed) => {
          if (typeof window.rng !== 'function' ||
              typeof window.envRand !== 'function') {
            throw new Error('Expected engine seeded RNG functions rng(seed) and envRand(seed) are unavailable');
          }
          const a = window.rng(seed);
          const b = window.envRand(seed);
          const values = [];
          for (let i = 0; i < 8; i++) values.push([a(), b()]);
          return values;
        }""",
        seed,
    )


def run(folder):
    failures = []
    repeat_hashes = []
    reverse_hash = same_seed_hash = changed_seed_hash = None
    rng_a = rng_b = None
    js_errors = []

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=browser_args(is_3d(folder)))
        try:
            # The engine PRNG functions are top-level declarations in core.js.
            # Prove that changing their explicit seed changes their sequences.
            page, errors = open_film(browser, folder)
            rng_a = engine_seed_probe(page, SEED_A)
            rng_a_repeat = engine_seed_probe(page, SEED_A)
            rng_b = engine_seed_probe(page, SEED_B)
            if rng_a != rng_a_repeat:
                failures.append("engine RNG is not reproducible for the same seed")
            if rng_a == rng_b:
                failures.append("changing seed did not change actual engine rng/envRand outputs")
            if rng_a == rng_b or rng_a != rng_a_repeat:
                failures.append("actual engine seed-change proof failed")

            # Five renders of frame 60 in the same page/session.
            first = snapshot(page, FRAME)
            repeated = [snapshot(page, FRAME) for _ in range(REPEAT_COUNT - 1)]
            repeat_hashes = [digest(first)] + [digest(item) for item in repeated]
            if len(set(repeat_hashes)) != 1:
                failures.append("frame 60 changed across five consecutive renders")

            # Seek elsewhere, then jump backwards to frame 60.
            for other_frame in (150, 240, 30, 119):
                snapshot(page, other_frame)
            reverse = snapshot(page, FRAME)
            reverse_hash = digest(reverse)
            if reverse_hash != repeat_hashes[0]:
                failures.append("frame 60 changed after rendering other frames and seeking backwards")
            js_errors.extend(errors)
            page.close()

            # Fresh page, same engine RNG seeds and same film: output must match.
            same_page, same_errors = open_film(browser, folder)
            same_seed_hash = digest(snapshot(same_page, FRAME))
            js_errors.extend(same_errors)
            same_page.close()
            if same_seed_hash != repeat_hashes[0]:
                failures.append("same engine/film seed environment did not reproduce frame 60 in a fresh page")

            # Changed seed is tested against the engine's actual rng/envRand
            # outputs above. The current film has no seed injection API, so it
            # is incorrect to demand that this fixed-seed film's frame changes.
            changed_page, changed_errors = open_film(browser, folder)
            changed_probe = engine_seed_probe(changed_page, SEED_B)
            changed_seed_hash = digest(snapshot(changed_page, FRAME))
            js_errors.extend(changed_errors)
            changed_page.close()
            if changed_probe != rng_b:
                failures.append("engine RNG changed-seed probe was inconsistent across fresh pages")
            if changed_seed_hash != repeat_hashes[0]:
                # Rendering is intentionally compared separately from the PRNG
                # probe: this film does not expose a film-level seed parameter.
                failures.append("fixed-seed film frame changed between fresh pages")

            if js_errors:
                failures.append("JavaScript errors: " + " | ".join(js_errors))
        finally:
            browser.close()

    print("ENGINE RNG SAME SEED:", "MATCH" if rng_a == rng_a_repeat else "MISMATCH")
    print("ENGINE RNG DIFFERENT SEED:", "DIFFERENT" if rng_a != rng_b else "UNCHANGED")
    print("FRAME 60 REPEAT HASHES:", json.dumps(repeat_hashes))
    print("FRAME 60 AFTER REVERSE SEEK:", reverse_hash)
    print("FRAME 60 SAME SEED:", same_seed_hash)
    print("FRAME 60 CHANGED-PROBE PAGE:", changed_seed_hash)
    print("JAVASCRIPT ERRORS:", len(js_errors))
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
