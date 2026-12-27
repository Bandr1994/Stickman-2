#!/usr/bin/env python3
"""Browser-level tests for the isolated Style Registry and its default profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from common import browser_args, is_3d, page_url

ROOT = Path(__file__).resolve().parents[1]
FILM = ROOT / "documentary_first_test"

def main():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=browser_args(is_3d(FILM)))
        page = browser.new_page(viewport={"width": 1920, "height": 1080})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(page_url(FILM))
        page.wait_for_function("window.READY === true", timeout=120000)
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
            filmStyleId: FILM.styleId,
            filmProfileName: FILM.styleProfile && FILM.styleProfile.name
          };
        }""")
        browser.close()
    assert not errors, "JavaScript errors: " + " | ".join(errors)
    assert result["defaultId"] == "cinematic_historical_stickman", result
    assert result["selectedId"] == result["defaultId"], result
    assert result["selectedName"] == "Cinematic Historical Stickman", result
    assert result["listed"] == [result["defaultId"]], result
    assert result["sourceUnchanged"], result
    assert result["appearanceStyleId"] == result["defaultId"], result
    assert result["paletteLoaded"], result
    assert result["filmStyleId"] == result["defaultId"], result
    assert result["filmProfileName"] == "Cinematic Historical Stickman", result
    print("STYLE REGISTRY: PASS")
    print("DEFAULT STYLE:", result["selectedName"])
    print("STYLE COUNT:", len(result["listed"]))
    print("APPEARANCE ADAPTER: PASS (source appearance unchanged)")
    print("FILM DEFAULT LOAD: PASS")

if __name__ == "__main__":
    main()
