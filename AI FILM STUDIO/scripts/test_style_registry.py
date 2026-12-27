#!/usr/bin/env python3
"""Browser-level tests for the isolated Style Registry and its default profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeoutError
from common import browser_args, is_3d, page_url

ROOT = Path(__file__).resolve().parents[1]
FILM = ROOT / "documentary_first_test"


def main():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=browser_args(is_3d(FILM)))
        page = browser.new_page(viewport={"width": 1920, "height": 1080})
        console_errors = []
        page_errors = []
        failed_requests = []

        page.on("console", lambda message: console_errors.append(message.text)
                if message.type == "error" else None)
        page.on("pageerror", lambda error: page_errors.append(str(error)))
        page.on("requestfailed", lambda request: failed_requests.append(
            f"{request.method} {request.url}: {request.failure or 'request failed'}"
        ))

        try:
            page.goto(page_url(FILM), wait_until="load")
            try:
                page.wait_for_function("window.READY === true", timeout=120000)
            except PlaywrightTimeoutError as error:
                diagnostics = [
                    "window.READY did not become true.",
                    "console errors: " + repr(console_errors),
                    "page errors: " + repr(page_errors),
                    "failed requests: " + repr(failed_requests),
                ]
                raise AssertionError("\\n".join(diagnostics)) from error

            result = page.evaluate("""() => {
              const registry = window.StickmanStyleRegistry;
              if (!registry) throw new Error('Style Registry did not load');
              const selected = registry.resolve();
              const listed = registry.list();
              const before = { skin: '#old', cloth: '#old' };
              const after = registry.applyCharacterAppearance(before);
              return {
                defaultId: registry.defaultStyleId,
                selectedId: selected.id,
                selectedName: selected.name,
                listed: listed.map(item => item.id),
                sourceUnchanged: before.skin === '#old' && before.cloth === '#old',
                appearanceStyleId: after._styleId,
                paletteLoaded: after.skin === selected.appearance.palette.skin &&
                  after.cloth === selected.appearance.palette.cloth,
                expressive: registry.resolve('expressive_comic'),
                expressiveAppearance: registry.applyCharacterAppearance(before, 'expressive_comic'),
                filmStyleId: FILM.styleId,
                filmProfileName: FILM.styleProfile && FILM.styleProfile.name
              };
            }""")
            if console_errors or page_errors or failed_requests:
                raise AssertionError(
                    "Browser diagnostics: console=" + repr(console_errors) +
                    "; pageerror=" + repr(page_errors) +
                    "; requestfailed=" + repr(failed_requests)
                )
        finally:
            browser.close()

    assert result["defaultId"] == "cinematic_historical_stickman", result
    assert result["selectedId"] == result["defaultId"], result
    assert result["selectedName"] == "Cinematic Historical Stickman", result
    assert result["listed"] == [result["defaultId"], "expressive_comic"], result
    assert result["sourceUnchanged"], result
    assert result["appearanceStyleId"] == result["defaultId"], result
    assert result["paletteLoaded"], result
    assert result["expressive"]["id"] == "expressive_comic", result
    assert result["expressive"]["appearance"]["line"]["expressiveMarks"], result
    assert result["expressiveAppearance"]["_styleId"] == "expressive_comic", result
    assert result["expressiveAppearance"]["_styleLook"]["width"] == 10, result
    assert result["filmStyleId"] == result["defaultId"], result
    assert result["filmProfileName"] == "Cinematic Historical Stickman", result
    print("STYLE REGISTRY: PASS")
    print("WINDOW READY: PASS (window.READY === true)")
    print("DEFAULT STYLE:", result["selectedName"])
    print("STYLE COUNT:", len(result["listed"]))
    print("EXPRESSIVE COMIC: PASS (appearance-only adapter)")
    print("APPEARANCE ADAPTER: PASS (source appearance unchanged)")
    print("FILM DEFAULT LOAD: PASS")


if __name__ == "__main__":
    main()
