# Rigby2D optional runtime bridge

This branch contains an isolated integration prototype. It does not replace the procedural Stickman-2 renderer and is not enabled as a required dependency.

## Upstream provenance and license

- Project: https://github.com/jaisurya-dev-art/rigby2d
- Upstream branch: `develop`
- Upstream commit pinned for this import: `bca60e9c754743e4ac52bd09d45edf43af92cab9`
- Upstream package version observed: `0.6.2`
- Dual license: MIT OR Apache-2.0
- Upstream license texts are retained in this directory.

The files under `vendor/rigby2d/` are upstream runtime source modules. Their original SPDX headers are preserved. Do not update them independently of the upstream pin above; review the upstream diff and license notices first.

## Files

- `rigby_adapter.js`: optional browser bridge, atlas loading, pose evaluation and Canvas triangle drawing.
- `rigby_bootstrap.js`: ES-module bootstrap that imports the vendored runtime and registers it.
- `vendor/rigby2d/`: minimal runtime module closure and upstream license texts.
- `core.js`: calls the optional bridge after the film's normal draw, before VFX/environment/lighting/finishing.
- `index.html`: loads the bridge and bootstrap.

## Loading a character (prototype API)

After the page reports `RIGBY_READY === true`, register a manifest:

```js
await StickmanRigby.load('hero', {
  name: 'hero',
  skeleton: skeletonJsonObject, // Rigby2D exported JSON object
  atlas: atlasText,              // exported .atlas text
  pages: [{ name: 'hero.png', src: 'assets/hero.png' }],
  animation: 'walk',
  loop: true,
  start: 0,
  transform: { x: 960, y: 820, scale: 1, opacity: 1 }
});
```

The manifest must use atlas page names that match the exported atlas. The character is evaluated at the current film time and drawn as a separate layer. Remove it with `StickmanRigby.remove('hero')`.

## Deliberate limitations in this prototype

- Canvas rendering currently preserves geometry, texture, alpha and blend mode, but does not yet implement Rigby2D's full two-color tint pipeline.
- Physics constraints are disabled in the bridge to avoid non-deterministic seek behavior.
- The current bridge evaluates animation from time zero in fixed 1/60-second steps. This favors deterministic seeking over performance; it needs caching or direct timeline sampling before large scenes.
- The bridge has not yet been validated against a real exported Rigby2D character or through a production MP4 render.
- No sample character or asset has been added to the public repository.
- Do not merge into `main` or rely on this for production until visual, seek-order, browser-console, and 1080×1920 render checks pass.

## Adoption gate

A candidate character must render identically when requested in forward, reverse, and shuffled timestamp order (with physics disabled), preserve atlas UVs/clipping/draw order, remain aligned with camera motion, and meet the agreed frame-time budget. Only then should the adapter be considered production-ready.
