# Stickman Video Director — Hybrid Studio

A local-first 2D/3D animation toolkit with optional external AI providers. The project does **not** silently call paid services, create voiceovers, add music, or attach subtitles. You choose assets and providers for each production.

## Quick start

```bash
python3 scripts/doctor.py
python3 scripts/studio.py doctor
python3 scripts/studio.py providers
python3 scripts/studio.py assets
python3 scripts/studio.py director plan --brief story.txt --project my_film
python3 scripts/new_film.py my_film
python3 scripts/build.py my_film --out my_film.mp4
```

The starter film is a 12-second technical example, not a 30-second production template. Set the story timeline in `my_film/film.js` to the exact requested duration before rendering.

## AI Cinematic Director (always on)

Every video request is routed through the Cinematic Director first, whether you provide a topic, story, complete script, scene list, or generation prompt. It automatically selects the best-fit style across the A/B style families, prepares a story outline, character reference specifications, audio plan, storyboard and timing check, then waits for your approval. It never silently rewrites supplied narration or starts media generation before approval.

```bash
python3 scripts/cinematic_director.py plan --brief story.txt --project my_film
# Review my_film/production_plan.md and production_plan.json.
# Only after explicit user approval:
python3 scripts/cinematic_director.py approve --project my_film --confirm yes
# Scene prompts are written to my_film/scene_generation_prompts.md.
python3 scripts/cinematic_director.py status --project my_film
```

The approval command unlocks prompts only; it does not itself call a provider, upload files, render video, or spend credits. Paid generation and external uploads still require separate explicit approval. See `references/cinematic-director.md`.

## Hybrid AI Generators Hub

Provider definitions and credentials are kept separate. Copy `.env.example` to `.env` and fill only credentials for providers you actually use. `.env` is ignored by Git. The hub currently provides a safe registry and credential/readiness checks; it does not claim that a provider API is integrated until a real adapter is installed and configured. No API calls are made by `studio.py`.

## Reusable audio and subtitles

- Put voice files in `assets/audio/arabic/` or `assets/audio/english/`.
- Put licensed music in `assets/audio/music/` and sound assets in `assets/audio/sound_effects/`.
- Put `.srt`, `.vtt`, or `.ass` files in the matching `assets/subtitles/` folder.
- Register an asset in `assets/library.json` or use `python3 scripts/studio.py assets` to inspect the library.
- Assets are never automatically selected. Select a specific file in a production's `production.json` only after the user requests it.

## Export sizes

```bash
python3 scripts/export.py my_film/my_film.mp4 --profile youtube --out exports/youtube.mp4
python3 scripts/export.py my_film/my_film.mp4 --profile shorts --out exports/shorts.mp4
python3 scripts/export.py my_film/my_film.mp4 --profile square --out exports/square.mp4
```

Optional subtitle burn-in: add `--subtitles path/to/captions.srt`. Keep a separate subtitle file if you need selectable captions.

## Important limits

- MIT licensing applies to this repository, not to external AI services, their generated media terms, or third-party assets.
- Local rendering can avoid per-generation AI fees but still needs CPU/GPU, disk space, and installed dependencies.
- External model use may require paid credits, subscriptions, API keys, or provider approval. Check provider pricing before use.
- Never commit API keys, private voice recordings, or unlicensed media.

## Original character library

Create and list reusable character identity profiles:

```bash
python3 scripts/character_library.py create --name "Milo" --visual "Original blue stick figure with a round head" --trait curious --trait playful --voice "Bright mid-range voice, quick pace, warm comic energy"
python3 scripts/character_library.py list
```

Profiles preserve visual, personality and voice direction. They do not clone real voices or generate media by themselves. Add only original or authorized reference assets.

## External asset and open-source discovery (read-only)

```bash
python3 scripts/discover_assets.py github "2D animation python library"
python3 scripts/discover_assets.py images "cartoon background"
python3 scripts/discover_assets.py audio "cartoon boing sound"
```

GitHub repository metadata and Openverse media search results are saved under `assets/discovery/`. These commands do not download, install or execute anything. A displayed license is a lead, not legal clearance; inspect the source license and terms before use. No paid provider is called.

## YouTube reference analysis (rights-aware)

```bash
python3 scripts/youtube_reference.py "https://www.youtube.com/watch?v=VIDEO_ID"
python3 scripts/youtube_reference.py "https://www.youtube.com/watch?v=VIDEO_ID" --transcript path/to/authorized-transcript.txt --title "My original episode"
```

The tool retrieves public oEmbed metadata only. It does not download video/audio or scrape captions. For structural analysis, provide a transcript/caption file that you own or are authorized to use. The report estimates broad story beats and gives guidance for a new, original script; it does not copy dialogue, jokes, scenes, character designs or music.

## Free-first external AI providers hub

Run `python scripts/provider_status.py` to inspect the provider registry. It
never submits generation jobs, opens a browser session, or prints credentials.

The registry includes Google Flow/Veo, Dreamina, PixVerse, Vidu, Viggle,
Adobe Firefly, Hailuo/MiniMax, Kling Website, and Kling API.

### Free Account Manager

Track which provider accounts you have created or signed into, plus a note
about the free allowance shown in your own account:

```bash
python scripts/account_manager.py list
python scripts/account_manager.py update --provider pixverse --registered yes --logged-in yes --allowance "Displayed free credits: check again tomorrow"
python scripts/studio.py accounts
```

Use provider IDs shown by the `list` command. The account manager stores only
your manually entered status and quota notes in
`studio/provider_accounts.local.json`, which is excluded from Git. It never
stores passwords, cookies, API keys or session tokens, and it does not sign in
or check balances automatically. Daily-credit availability and amounts must
be verified on each provider's official account page. This is an account
checklist, not an authentication integration.
 Website workflows
currently use **manual handoff**: open the provider's official website yourself,
create/export the media, then import it into the project. This is a provider
catalog and safe handoff layer, **not** a claim that every provider has a working
API adapter or automatic account-credit checker.

Free allowances can vary by account, region, plan, promotion, feature, and date.
The project therefore does not hard-code daily credit amounts or promise that
an account receives them. Check the allowance shown in your own official
account before each session. Website credits are never assumed to work through
an API. API access and API billing must be verified separately.

For Kling API, set `KLING_API_KEY` as an environment variable or Codespaces
secret only after you choose to configure it. Do not commit it to source
control. A detected key does not mean a free balance exists or that an API job
is free.

No external generation task should be submitted until the project can show
whether the task is free or its estimated cost, explain any upload, and receive
your explicit approval. No passwords or browser cookies are collected; private
or undocumented browser automation is intentionally disabled. Local rendering
remains the fallback.

See `studio/external_connectors.json` for the provider catalog and security
policy, and `.env.example` for the Kling API secret name.
