# petal: notes for Claude

A browser chord machine (Web MIDI + Web Audio), built around the AKAI MPK mini IV (and the mini 3 before it). Plain HTML/CSS/JS, with no build step and no dependencies.

## Layout

- `site/app/index.html` is the entire app (about 300 KB, one file), served at `/app/`. Edit it in place.
- `site/index.html` is the marketing landing page. Its screenshots (`site/img/graphite*`, `retro*`, `b-*`, `phone.webp`) come from `node tests/landingshots.mjs`. Its demo plays `site/audio/rainmaker.m4a`, a recording of the app (older recordings are in `drafts/demos/`).
- `site/guide.html` is the user guide, styled like the graphite theme. Update it whenever a feature changes. Its screenshots in `site/img/guide/` come from `node tests/guideshots.mjs`; rerun it when the layout changes.
- `site/drums/*.mp3` are drum samples. Cymbals and percussion come from VCSL (CC0); the kick, 808 and scratches are synthesised in code.
- `petal-mpk-map.pdf` is the printable MPK map. It's generated from the page's print view, so regenerate it (`node tests/mappdf.mjs`, which also writes the one-page cheat sheet `site/petal-sheet.pdf` and the TRITON taktile map `site/petal-taktile-map.pdf`, drawn by `taktilePages()`) when the pads, knobs or modes change.
- `petal-v1…v4.html` are old snapshots, kept for reference. Don't edit them.
- `drafts/landing/` holds the landing-page variants that weren't chosen. It sits outside `site/`, so it isn't published.

## Workflow

- Test locally: `python3 -m http.server 8791 --bind 127.0.0.1 -d site`, then open http://127.0.0.1:8791/app/ (the landing page is at /). Port 8765 is used by another project.
- Test headless with Playwright. Launch Chrome with `--autoplay-policy=no-user-gesture-required --mute-audio` (unmuted runs play through the speakers), call `ensureStart()`, and drive the page with `onMidi({data:[status, d1, d2]})`.
- Tests live in `tests/` (`cd tests && npm install` once). `node tests/run.mjs smoke` is the quick check; `node tests/run.mjs full` is the regression set. They hit `PETAL_URL` (default http://127.0.0.1:8791/) and write screenshots to `tests/out/`.
- Run a quick targeted check per batch of changes. Run the full regression set only before a deploy. `node tests/midilevels.mjs file.mid` prints per-bar levels for an imported MIDI file (to catch clipping). Keep new reusable checks in `tests/` (print `errors [...]`, and a `FAIL` line on a failed assertion).
- Deploy only when asked, with `publish.sh`. It freezes `site/`, tests the copy on a temporary port, then publishes to https://petal.space.fast, commits just `site/`, and pushes:
  - `./publish.sh quick "message"`: demo songs, copy, small tweaks (smoke test, ~1 min).
  - `./publish.sh full "message"`: anything touching the audio engine, scheduler, layout or saved state (smoke + full set, ~3 min).
  - Add `--dry-run` to do everything except publish, commit and push.
- The GitHub repo is connected to the Spacefast space with production auto-deploy **off** and root directory `site`. A plain push doesn't go live; `publish.sh` is the only way to publish. Don't turn auto-deploy on without a root directory: with none set, a push once published the whole repo (CLAUDE.md, tests, drafts) as the live site. Check with `sf git inspect --space petal -T chad-team`.
- Commit and push only when asked.

## Things that are easy to get wrong

- **MPK mini IV MIDI** (captured from the hardware, Plugin preset; details in `docs/superpowers/specs/2026-12-25-mpk-mini-iv-design.md`):
  - It has four USB ports. The Plugin port copies the keys, pads and knobs, so only the MIDI port may play them (`m4Port`), or every hit lands twice.
  - Pads ch 10, notes 36–51. Knobs CC 24–31. Mod wheel CC1 (doesn't spring back). Transport on the DAW port, encoder and − / + on the Plugin port (`M4_BTNS`).
  - CC / PROG pads only work in a User preset. Their numbers are assumed to match the mini 3, not captured.
  - The maps draw the mini IV unless the profile is the mini 3 (`mini3()`).
- **MPK mini 3 factory MIDI:**
  - Pads in note mode send ch 10, notes 36–51. In CC mode they send CC 16–31, bottom row first, like the notes.
  - PROG CHANGE sends program 0–15. In petal it plays the drum kit.
  - Knobs send CC 70–77.
  - Joystick X is pitch bend; Y sends CC1 in both directions.
  - The PAD BANK, CC and PROG buttons send nothing themselves, so petal works out the pad layer from the first pad hit.
- **Saved state:**
  - Settings persist in `localStorage` through `SAVE_KEYS`. Add new state there.
  - Demos snapshot the user's state and restore it afterwards (`S0`, `DEMO_FRESH`, `stopDemo`).
- **Beats:** saved by index (`S.beat`). User beats (`S.myBeats`) are appended after the built-in beats.
- **Docs that must stay in sync:**
  - `MODE_HELP` (shown in the page when a mode is picked)
  - the tutorial steps (`TUT`, `SONG_TUT`)
  - the MPK map pages (`mapPads`, `printMap`)
  - `guide.html`
- **Demo songs:** use chord progressions and grooves "after" an artist, never their melodies. Don't use the Orchid name or branding.

## Design conventions

- Terse UI copy. Mid-tone dark/retro theme. Motion should be smooth, with no layout jumps.
- Show mockups or screenshots before big layout changes, and keep the old layout until one is chosen.
