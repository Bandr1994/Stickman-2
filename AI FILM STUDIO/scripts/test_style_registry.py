#!/usr/bin/env python3
"""Browser contract tests for registered styles and motion determinism."""
import re
from pathlib import Path
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeoutError
from common import browser_args, is_3d, page_url

ROOT = Path(__file__).resolve().parents[1]
FILM = ROOT / "documentary_first_test"
BUILD = Path(__file__).with_name("build.py")
REGISTRY = ROOT / "engine" / "style_registry.js"
EXPECTED = {
    "cinematic_historical_stickman", "expressive_comic",
    "educational_explainer", "ancient_civilization",
    "technical_discovery", "scientific_documentary",
}


def load_style(browser, style_id):
    page = browser.new_page(viewport={"width": 1920, "height": 1080})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text)
            if message.type == "error" else None)
    url = page_url(FILM)
    if style_id:
        url += "?style=" + style_id + "&duration=5"
    page.goto(url, wait_until="load")
    try:
        page.wait_for_function("window.READY === true", timeout=120000)
    except PlaywrightTimeoutError as error:
        raise AssertionError("READY timeout for style " + str(style_id)) from error
    if errors:
        raise AssertionError("Browser errors for " + str(style_id) + ": " + repr(errors))
    return page


def main():
    build_source = BUILD.read_text(encoding="utf-8")
    registry_source = REGISTRY.read_text(encoding="utf-8")
    build_default = re.search(
        r'os\.environ\.get\("STYLE_ID"\)\s+or\s+"([^"]+)"', build_source
    )
    registry_default = re.search(
        r"const DEFAULT_STYLE_ID = '([^']+)'", registry_source
    )
    assert build_default and registry_default, "Could not read default style identifiers"
    assert build_default.group(1) == registry_default.group(1), (
        build_default.group(1), registry_default.group(1)
    )
    assert registry_default.group(1) == "cinematic_historical_stickman"

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=browser_args(is_3d(FILM)))
        try:
            default_page = load_style(browser, None)
            default_result = default_page.evaluate("""() => ({
              defaultId: StickmanStyleRegistry.defaultStyleId,
              resolvedId: StickmanStyleRegistry.resolve().id,
              filmId: FILM.styleId,
              duration: FILM.dur,
              cuts: FILM.cuts,
              styles: StickmanStyleRegistry.list().map(item => item.id).sort()
            })""")
            assert default_result["defaultId"] == registry_default.group(1), default_result
            assert default_result["resolvedId"] == default_result["defaultId"], default_result
            assert default_result["filmId"] == default_result["defaultId"], default_result
            assert default_result["duration"] == 10, default_result
            assert set(default_result["styles"]) == EXPECTED, default_result
            # A drawing-layer switch must leave actor reports and RNG consumption identical.
            layer_result = default_page.evaluate("""() => {
              const probe = rng(97531), expected = rng(97531);
              const first = probe();
              const baseline = [0.5, 1.5, 2.5, 4.5].map(t => JSON.stringify(renderAt(t).people));
              FILM.characterRenderLayer = 'flork_alt';
              const alternative = [0.5, 1.5, 2.5, 4.5].map(t => JSON.stringify(renderAt(t).people));
              const consumed = [first, probe(), probe()];
              const reference = [expected(), expected(), expected()];
              FILM.characterRenderLayer = undefined;
              return {baseline, alternative, consumed, reference,
                available: !!window.StickmanFlorkAlt && StickmanFlorkAlt.id === 'flork_alt'};
            }""")
            assert layer_result["available"], layer_result
            assert layer_result["baseline"] == layer_result["alternative"], (
                "Flork renderer changed motion reports", layer_result
            )
            assert layer_result["consumed"] == layer_result["reference"], (
                "Flork renderer consumed RNG values", layer_result
            )
            default_page.close()

            motion_reports = {}
            rng_sequences = {}
            for style_id in sorted(EXPECTED):
                page = load_style(browser, style_id)
                result = page.evaluate("""() => {
                  const registry = window.StickmanStyleRegistry;
                  const listed = registry.list().map(item => item.id).sort();
                  const resolved = registry.resolve(FILM.styleId);
                  const base = {skin: '#old', cloth: '#old'};
                  const appearance = registry.applyCharacterAppearance(base, FILM.styleId);
                  const film = {dur: 1};
                  registry.applyFilm(film, FILM.styleId);
                  const random = rng(246813579);
                  const firstRandom = random();
                  const reports = [0.5, 1.5, 2.5, 4.5].map(t => {
                    const report = renderAt(t);
                    return JSON.stringify(report.people);
                  });
                  const rngValues = [firstRandom, random(), random()];
                  return {
                    filmId: FILM.styleId,
                    duration: FILM.dur,
                    cuts: FILM.cuts,
                    visualStyle: FILM.visualStyle,
                    resolvedId: resolved.id,
                    listed,
                    appearanceId: appearance._styleId,
                    sourceUnchanged: base.skin === '#old' && base.cloth === '#old',
                    appliedFilmId: film.styleId,
                    rngValues,
                    reports
                  };
                }""")
                assert result["filmId"] == style_id, result
                assert result["duration"] == 5, result
                assert result["cuts"][-1] == 150, result
                if style_id in {"educational_explainer", "ancient_civilization", "technical_discovery", "scientific_documentary"}:
                    assert result["visualStyle"] == style_id, result
                assert result["resolvedId"] == style_id, result
                assert set(result["listed"]) == EXPECTED, result
                assert result["appearanceId"] == style_id, result
                assert result["sourceUnchanged"], result
                assert result["appliedFilmId"] == style_id, result
                motion_reports[style_id] = result["reports"]
                rng_sequences[style_id] = result["rngValues"]
                page.close()

            assert len({tuple(value) for value in motion_reports.values()}) == 1, (
                "Motion reports differ between styles", motion_reports
            )
            assert len({tuple(value) for value in rng_sequences.values()}) == 1, (
                "Seeded RNG sequence differs between styles", rng_sequences
            )
        finally:
            browser.close()

    print("STYLE DEFAULT CONTRACT: PASS")
    print("REGISTERED STYLE LOADS: PASS (6)")
    print("BUILD / REGISTRY DEFAULT MATCH: PASS")
    print("MOTION REPORTS AND SEEDED RNG CONSISTENCY: PASS (6 styles)")


if __name__ == "__main__":
    main()
