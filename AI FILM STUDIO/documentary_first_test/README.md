# Documentary first test — 10 seconds

An isolated, original 2D proof scene for the documentary art foundation.

## Scene
An ancient builder digs a well in an early settlement. The shot progression establishes the location, shows the digging action, then reveals groundwater. The test is exactly 10 seconds (300 frames at 30 FPS).

## Rendering
From the \`AI FILM STUDIO\` directory:

\`\`\`bash
python scripts/build.py documentary_first_test --out master.mp4
python scripts/export.py documentary_first_test/master.mp4 --profile shorts --out exports/documentary-first-test.mp4
\`\`\`

The export profile is 1080×1920. The 2D engine renders a 1920×1080 master and the existing Shorts exporter center-crops it; this test deliberately stages the action in the central portrait-safe area. This is a crop-compatibility proof, not yet a native portrait renderer.

## Audio
The first test intentionally uses a silent mix: no narration, generated music, external provider, or unlicensed asset is introduced. Audio design can be reviewed separately after the visual pipeline is verified.

## Review requirements
Inspect \`contact_sheet.jpg\` and the MP4. A successful encode does not certify artistic quality, historical accuracy, or portrait composition; verify the actor, well, shovel and title remain fully visible.
