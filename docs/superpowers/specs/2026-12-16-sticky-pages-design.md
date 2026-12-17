# Clicked tiles stay open (pages without an MPK)

## Why
Without an MPK there's no way to change most page settings. The eight bank B tiles (mix, lead, loop, song, key, bass, fx, drums) only open their knob page while held, and a mouse can't hold a tile and turn a knob at the same time. The trigger: bass movement couldn't be changed. Its only other control is hidden in the key pop-out.

## Approaches
- **A. Clicked tiles stay open (picked).** Clicking a tile on screen opens its page on the knobs until you dismiss it. One change fixes all eight pages, and you use the same knobs as on the MPK.
- B. A pop-out per tile with ordinary controls. Rejected: it's a second copy of every page to keep in sync.
- C. Move bass tone/movement into a bass ↗ pop-out. Rejected: it only fixes bass.

## Design
- **On-screen click/tap on a bank B tile** opens that page and keeps it open: `knobs · bass`, with the tile outlined (the existing `.pg` style).
- **Closing it:** click the same tile again, press Esc, or click the knobs title. Clicking another tile switches to that page.
- **On/off:** a plain click no longer runs `TAP_ACT` on screen. Shift-click does (the old one-click toggle). On most pages, knob 1 is already the on/off.
- **MPK unchanged:** hold + turn and tap = on/off work exactly as before. While a page is open, the MPK knobs turn that page. Holding a different MPK pad shows its page temporarily, then the open page comes back.
- **Saved state:** the open page isn't saved. A reload starts on `knobs · sound`.
- **Copy:** tile tooltips and the page tip read "click: settings · shift-click: on/off" on screen. Update `guide.html`, the tutorial steps that mention hold + turn, and `MODE_HELP` if it's affected. The MPK map doesn't change.

## Wide screens: side rails
On a wide screen, all eight pages are on screen at once, in the empty margins beside the app (mockup A, "side rails", picked over a rack under the keys and a 3 × 3 wall).
- **When:** the viewport is wide enough for the app (max-width 1120) plus a rail on each side (about 1760px or more). It's on automatically. ⋯ has a "knob rails" on/off switch, saved through `SAVE_KEYS`. Below that width, or with the rails switched off, you get the click-to-open behaviour above.
- **Layout:** left rail: key, bass, lead, drums. Right rail: fx, mix, loop, song. Each page is a small card with its eight knobs in a 4 × 2 grid, labelled like the page slots; empty slots are dimmed. The rails stay put next to the app (sticky), and the app doesn't move or resize. The knobs card in the app stays on **sound**.
- **Controls:** each rail knob drives its page slot directly (the slot's `get`/`set`/`fmt`). Drag or scroll turns it, the same as the main knobs. A list slot (`pSel`) opens its menu when you click the name, like the bass mini knobs. Toggles flip on click.
- **MPK:** holding a bank B pad outlines that rail page in orange, and the MPK knobs turn it, as they do today. The knobs card also switches pages as it does now, so the hardware behaves the same everywhere.
- **Tiles:** when the rails are showing, clicking a bank B tile briefly highlights its rail page instead of opening the page on the knobs. Shift-click is still on/off.
- **Rendering:** rail values refresh with the knob layer and on setting changes, not every frame.

## Non-goals
- No changes to the key ↗ or mix ↗ pop-outs.
- No new hardware behaviour.

## Left to the builder (my calls)
- Clicks on key and bass run the hold behaviour (`lockDown`/`bassDown`) when a page opens, and their release behaviour when it closes. Use these only if they're harmless; otherwise skip them for on-screen clicks.
- On phones, the knobs card may be off-screen when a tile is clicked. Scroll it into view smoothly only if it isn't visible.
- Tests: a targeted Playwright check: click bass → knob 3 changes bass movement → Esc → knobs are back on sound; shift-click bass toggles bass.
