# Rigby2D Integration Audit

**Status:** Research complete; integration design proposed; no third-party runtime copied or installed.
**Reviewed:** 2026-12-27
**Target:** Stickman-2 / AI FILM STUDIO

## Executive decision

Rigby2D is a credible candidate for an **optional skeletal-character pipeline**, not a replacement for the existing Stickman renderer. Keep the current Canvas 2D engine, character drawing, camera, lighting, environments, effects, and film timeline intact. Introduce Rigby2D only behind an adapter after a small proof of compatibility.

The upstream project is currently on the public-beta 0.6.2 line. Its own roadmap describes 1.0 as a future stable release, so the file format and runtime should be treated as evolving until that milestone.

## What was verified

- Upstream repository: https://github.com/jaisurya-dev-art/rigby2d
- Upstream package version: `0.6.2`.
- Declared license: `MIT OR Apache-2.0`.
- JavaScript runtime source is in `src/core/`; the runtime exports skeleton readers, `Pose`, `AnimationState`, atlas parsing, geometry helpers, and scene support.
- The documented JavaScript runtime has no runtime dependency requirement and can expose world-space textured geometry for a custom renderer.
- Exported assets consist of skeleton JSON (or supported binary `.skel`), an `.atlas`, and texture page images.
- The upstream documentation describes Y-up world coordinates and supports layered animation tracks, crossfades, IK, meshes, constraints, events, and state machines.
- The project documents multiple other engine runtimes, including PixiJS 8, Phaser, Godot, Unity, Defold, and plain JavaScript.

## Compatibility with Stickman-2

| Area | Current Stickman-2 | Rigby2D | Assessment |
|---|---|---|---|
| Renderer | Canvas 2D, 1920×1080 | Runtime geometry plus WebGL renderer | Keep Canvas; build a Canvas geometry adapter first |
| Characters | Procedural vector characters in `engine/chars.js` | Bone/mesh skeletons and atlases | Complementary systems; do not replace current cast |
| Animation | Authored time-based poses and custom IK | AnimationState, tracks, constraints, IK | Strong potential for optional imported characters |
| Timeline | `FILM` time and seekable `renderAt(t)` | Stateful `update(dt)` playback | Critical risk: adapter must support deterministic arbitrary-time rendering |
| Coordinates | Canvas Y-down, 1920×1080 | Runtime world coordinates Y-up | Requires explicit scale/origin conversion |
| Camera | Existing cinematic camera transforms | Runtime renderer accepts camera parameters | Avoid double-applying camera transforms |
| Effects/lighting | Existing Stickman passes | Runtime geometry and atlas output | Compose Rigby characters as a dedicated layer before existing finishing passes |
| Assets | Local JS-defined characters | JSON/.skel + atlas + texture pages | Add a separate imported-character asset format |

## Proposed integration boundary

Create an optional module (proposed name: `engine/rigby_adapter.js`) with these responsibilities:

1. Load a Rigby skeleton export and atlas without changing the current character API.
2. Evaluate the requested film timestamp deterministically, without depending on how many frames were rendered before it.
3. Convert Rigby Y-up geometry into Stickman canvas coordinates.
4. Render textured triangles/quads onto an offscreen Canvas layer, preserving atlas UVs, tint, alpha, clipping, and draw order where supported.
5. Apply the existing camera exactly once and return a normal compositing layer to the current engine.
6. Keep audio/event dispatch separate from frame rendering so seeking and offline export cannot duplicate sounds.
7. Fail safely: if an imported rig fails to load, the current procedural character pipeline must continue working.

## Main technical risks to resolve in a proof of concept

- **Deterministic seeking:** Stickman renders arbitrary timestamps. Rigby physics and state updates may be incremental. Confirm a reset/replay or direct-pose evaluation path before adoption.
- **Canvas triangle renderer:** textured mesh triangles need affine texture mapping and clipping; verify UV orientation, atlas rotation, blend modes, clipping masks, and edge seams.
- **Coordinate and camera ownership:** avoid flipping Y twice or applying camera zoom/translation twice.
- **Performance:** compare a single character and a small multi-character scene at 1080×1920/30 FPS before setting any production limits.
- **Asset versioning:** pin the tested Rigby2D version and document export settings. Re-test when upstream changes its format/runtime.
- **License notices:** retain the applicable upstream MIT or Apache-2.0 notice and any required attribution for every source file or binary actually redistributed. Do not copy code until the selected license path and notices are recorded.

## Implementation sequence

1. **Audit (this document):** inspect upstream runtime, exports, license, and our rendering/timeline contracts.
2. **Isolated proof of concept:** vendor or pin only the minimal JavaScript runtime needed on a dedicated branch; do not add it to the production page yet.
3. **Canvas adapter:** render one imported test character to an offscreen canvas with coordinate, UV, clipping, and camera checks.
4. **Timeline test:** render the same timestamps in forward, reverse, and shuffled order; output must be pixel-identical for deterministic non-physics animation.
5. **Performance and visual review:** compare frame time and output quality at the target vertical resolution.
6. **Adoption decision:** merge only if visual output, seek behavior, performance, and license compliance pass. Otherwise retain the research and do not burden production.

## Current conclusion

**Proceed to an isolated proof of concept, not a production dependency yet.** Rigby2D's plain-JavaScript runtime is the most promising external expert component for adding a skeletal-animation workflow while preserving Stickman-2's current identity and renderer. PixiJS should remain a separate future benchmark; adopting both at once would add unnecessary variables.

## Sources

- Rigby2D repository and README: https://github.com/jaisurya-dev-art/rigby2d
- Rigby2D JavaScript/runtime documentation: https://github.com/jaisurya-dev-art/rigby2d/blob/develop/docs/runtimes.md
- Rigby2D export formats: https://github.com/jaisurya-dev-art/rigby2d/blob/develop/docs/export.md
- Rigby2D public roadmap: https://rigby2d.com/blog/public-roadmap.html
- Stickman-2 renderer: `AI FILM STUDIO/engine/core.js`
- Stickman-2 character renderer: `AI FILM STUDIO/engine/chars.js`
- Stickman-2 motion/timeline helpers: `AI FILM STUDIO/engine/motion.js`
