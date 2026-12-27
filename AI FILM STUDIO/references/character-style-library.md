# Stickman-2 Character Style Library

## Audience and design direction

This is an original style system informed by the visual patterns that repeatedly work in popular animation channels: instantly readable silhouettes, a recognizable recurring cast, expressive posing, clean color separation, and movement/sound-led storytelling. It is not a copy of any creator's character designs or artwork.

Reference observations:
- Alan Becker's official channel describes dialogue-free stick-figure stories built around humor and emotion, with a recurring visual identity and clear action. https://www.youtube.com/@alanbecker
- Recent channel coverage highlights the importance of a recognizable character, a clear story premise, and repeatable worlds rather than detail for its own sake. https://air.io/en/trending/10-most-popular-animation-channels-on-youtube-in-2026
- Storytime animation examples emphasize expressive poses and relatable situations. https://www.youtube.com/@JaidenAnimations

## Included original presets

| ID | Style | Best use |
|---|---|---|
| classic_ink | Familiar, colorful stickman | Broad comedy and general Shorts |
| cinematic_story | Warm cinematic palette | Narration, emotional stories, history |
| neon_action | High contrast, cyan/pink accents | Action, parkour, game-like scenes |
| doodle_comedy | Warm, playful palette | Reactions, slapstick, everyday comedy |
| whiteboard_explainer | Monochrome with red accent | Science and educational explainers |
| noir_mystery | Dark coats and restrained red | Mystery, suspense, dark comedy |
| primitive_history | Earthy historical palette | Ancient history and survival |
| pastel_storytime | Soft pastel palette | Personal stories and friendship |

## API

The library is loaded as `window.StickmanStyles`.

- `StickmanStyles.list()` returns the available presets.
- `StickmanStyles.get('neon_action')` returns a preset descriptor.
- `StickmanStyles.apply(character, 'neon_action')` returns a new palette object without mutating the supplied character.

Select a preset for one pose with `p.style = 'neon_action'`, or set `FILM.characterStyle = 'cinematic_story'` for a film-wide style. With neither set, the existing character palettes are unchanged.

## Art direction recommendation

Use one consistent main style per series and reserve alternate styles for special episodes. Preserve character-specific palette distinctions where the story relies on a recognizable cast. The best default for a new general-audience channel is **classic_ink**, with **cinematic_story** for narrated/history videos and **doodle_comedy** for humor-led Shorts.

## Important limitation

These are first-pass palette presets, not fully separate geometry rigs or rendered style packs. Line treatment, silhouette variations, facial design variants, and sample-scene previews should be developed and reviewed in the next iteration before presenting the library as a finished art system.
