# AI Cinematic Director — mandatory production workflow

This workflow applies to **every request to create or develop a Stickman Video Director video**, regardless of whether the user submits a topic, rough idea, complete script, scene list, or an already-written generation prompt. It applies across every useful A- and B-family visual style; never force A5 or any single style.

## Always-on behaviour
1. Treat the user's supplied text as the source of truth. Preserve narration/dialogue word-for-word whenever the user says to use it exactly. Do not invent facts, lines, characters, or plot turns.
2. Analyze genre, period, audience, emotional arc, setting, action density, and format. Select the best available style automatically. Style selection is automatic by default; only a direct user override changes it. A scene may use a controlled style variation when it improves storytelling, while character identity and world continuity remain fixed.
3. Default every new video to exactly 10 seconds. Do not extend the runtime based on source-brief wording or inferred narration length; change it only after the user reviews the result and explicitly approves a new duration.
12. Before any media generation, produce a production plan containing: story outline, character/reference-sheet specifications, audio plan, storyboard with shot/action/camera/motion/timing, aspect ratio, duration estimate, subtitle plan, and timing risks.
4. Calculate narration duration from the actual script and a realistic speaking rate. Compare it with the target duration. If they conflict, flag the conflict and propose timing options; never silently speed-read, truncate, omit, or rewrite required narration.
5. Present the plan and wait for explicit user approval. Until approval, do not render, generate images/video/voice/music, upload source material to an external service, call an external provider, or consume credits.
6. After approval, create a separate, self-contained generation prompt for every scene. Each prompt repeats the relevant style, character identities, set/prop continuity, action, camera, motion, lighting, aspect ratio, and audio/subtitle constraints so it can be used independently by a provider.
7. Use character reference IDs and approved reference assets consistently across all shots. Keep costume, body proportions, age presentation, props, screen direction, geography, and lighting continuity unless a scripted change occurs.
8. Plan audio as separate layers: narration, character dialogue, music, sound effects, and ambience. Do not add optional music, voice, subtitles, or reusable library assets unless requested or explicitly selected by the user. Preserve supplied subtitle text exactly and synchronize it to the final audio.
9. Choose the appropriate production route per scene through the unified AI Generators Hub. Prefer local/free options when suitable, but verify current provider capability and cost. Website-only Google Flow remains a manual handoff; use only configured official APIs for automation.
10. Require separate explicit approval for any paid generation, paid API, external upload, or action with a cost. A general approval of the storyboard does not authorize paid use.
11. Run continuity, timing, audio, subtitle, and export checks. Report checks actually performed; never claim a render or external generation succeeded unless it did.

## Automatic style selector
Use the project's style catalog and choose based on narrative fit, not user prompt order. Current selectable families include A1 Classic Explainer, A2 Modern Pop, A3 Prehistoric Cartoon, A4 Cozy Storytelling, A5 Historical Cartoon, A6 Amber Noir, A7 Rubber-Hose Comedy, A8 Hand-Painted Fantasy, plus B1 Hand-Drawn Ink, B2 Retro TV, B3 Survival Thriller, B4 Character-Led Explainer, and B5 Cinematic Painterly. These are internal creative directions, not instructions to copy a protected studio, living artist, existing character, or identifiable franchise. Use original designs.

## CLI
- `python3 scripts/cinematic_director.py plan --brief story.txt --project film_name`
- Review `film_name/production_plan.md` and `production_plan.json`.
- Only after the user's explicit approval: `python3 scripts/cinematic_director.py approve --project film_name --confirm yes`
- This unlocks `scene_generation_prompts.md`; it does not itself call a provider or render a video.

## Camera language and movement
Use the camera rig in `engine/core.js` for every new storyboard. Keep movement motivated by story and avoid continuous motion without purpose.
- **Establishing shot:** begin wide; use a slow push-in to reveal the location and guide attention.
- **Character emphasis:** use a gentle push-in or a controlled pan toward the speaking/acting character.
- **Tracking:** update the camera target smoothly to follow a moving character; preserve screen direction and enough look-room.
- **Reveal:** use a pan or crane move to uncover a prop, threat, or new part of the environment.
- **Emotional beat:** use a restrained push-in; reserve roll for deliberate disorientation, not ordinary dialogue.
- **Impact/action:** use brief, low-amplitude shake only at the impact, then settle; do not shake continuously.
- **Transitions:** settle the camera before a cut when possible; do not let camera motion hide essential action or text.
Use camera keyframes for planned moves and the optional per-shot `FILM.camera(shot,u,t)` callback for additional motion. The rig supports pan, crane, push, pull, target follow, zoom, roll, and deterministic shake. Keep zoom within a readable range and keep important faces/props inside the safe frame.

## Cinematic lighting and shadows
Use the shared helpers in `engine/core.js` rather than drawing hard black shapes.
- Every character rendered through `actor()` receives a soft elliptical ground shadow. Tune its alpha and blur for the surface and distance.
- Use `drawCastShadow()` for important props or architecture when a visible directional cast shadow helps explain the light source.
- Add a per-shot `FILM.lighting(shot,u,t)` callback when a scene needs lighting. It may return:
  - `ambient`: 0–1 subtle ambient grade strength, with optional `tint` as an RGB string such as `"255,224,190"`.
  - `glow`: array of practical light sources, each with `x,y,radius,alpha,color`.
  - `beam`: array of soft directional light beams, each with `x,y,width,height,alpha,color`.
  - `vignette`: 0–0.65 edge falloff; set `false` to disable.
- Keep faces readable; avoid crushed blacks, clipped highlights, and multiple competing key lights. Match shadow direction to the strongest visible light source.
- Use warm practical lights for interiors and sunset, cool ambient fill for night/exterior scenes, and restrained beams only when haze or dust is present.
