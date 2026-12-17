# Sticky knob pages + side rails Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every bank B knob page usable without an MPK: clicked tiles keep their page open, and on wide screens all eight pages sit in rails beside the app.

**Architecture:** A pinned page (`pagePin`) sits under the MPK hold (`pageHeld`) in `curPage()`, so `turnKnob`, `renderKnob` and the MPK keep working unchanged. Rails are two fixed `<aside>`s whose knobs call the page slots' `get`/`set`/`fmt` directly; they're shown by a width media query plus a saved `S.rails` switch.

**Tech Stack:** plain HTML/CSS/JS in `site/app/index.html` (no build), Playwright tests in `tests/`.

**Spec:** `docs/superpowers/specs/2026-12-16-sticky-pages-design.md`

## Global Constraints

- One file: all app code goes in `site/app/index.html`. No dependencies.
- MPK behaviour doesn't change: hold + turn, and a tap = `pageTap` (on/off).
- Rails threshold: `(min-width:1760px)`. Rails switch: a `knob rails: on|off` button in ⋯ (`#moremenu`, next to `#knobmode`), saved in `SAVE_KEYS` as `rails`, default on.
- The pinned page is never saved, so a reload starts on `knobs · sound`.
- Terse copy, mid-tone theme colours (reuse the `.knob`/`.mk` vars and the `html.modern` overrides), no layout jumps. Respect `prefers-reduced-motion` for the rail flash.
- Test server: `python3 -m http.server 8791 --bind 127.0.0.1 -d site`. Tests print `errors [...]` and `FAIL ...` lines.
- Commit only when Chad asks. The commit steps below are local commits, made only once he says so. Never deploy.

## Review Focus

1. **Pad layer flips to CC/PROG while a page is pinned** (the tiles change role): clear the pin in `setPadLayer` when the layer isn't `note`. Test in Task 1.
2. **"pads: drums" mode (`S.padDrums`)**: a tile click plays a drum, as now, and never pins. Test in Task 1.
3. **Esc with a pop-up open** (map, presets, key pop-out): Esc closes the pop-up first, and only a later Esc unpins. Test in Task 1.
4. **Resizing across 1760px while pinned**: entering rails mode clears the pin, and the knobs card goes back to sound. Test in Task 2.
5. **A demo or tutorial starting while pinned**: `stopDemo`/demo start clears the pin, so the demo's knobs aren't a page. Test in Task 1.

---

### Task 1: Pinned pages (click to keep open)

**Files:**
- Modify: `site/app/index.html`: `PAGES` (~1728), `curPage` (~1769), `PAGE_PADS`/`FNS`/`fnDown` (~4238–4258), `setPadLayer` (~4400), `buildUI` fn tiles (~4556–4559), keydown handler Escape chain (~4869–4880), knobs `h2` click, demo start/`stopDemo`
- Test: `tests/pages.mjs` (new), add `'pages'` to `GROUPS.full` in `tests/run.mjs`

**Interfaces:**
- Produces: `let pagePin = null` (page id or null); `pinPage(id: string|null): void` (sets the pin, calls `renderKnobLayer()`; same id again → null); `curPage = () => pageHeld?.id || pagePin || null`; `fnClick(i: number, shift: boolean): void`, the on-screen tile handler; `pTog(...)` returns objects with `tog: true` (used by Task 2).

- [ ] **Step 1: Write `tests/pages.mjs`** (pattern: `tests/t25.mjs`, viewport 1440×900, `localStorage.clear()`, reload, `ensureStart()`). Locate tiles by `const fi = id => FNS.findIndex(f => f.id === id)` and click `#fn${fi('bass')}` with `p.click`. Assertions (print `FAIL <what>` on each miss):
  - click bass → `curPage() === 'bass'` after mouse-up; `$('knobs').querySelector('h2').textContent === 'knobs · bass'`; `#fn<bass>` has class `pg`
  - `turnKnob(2, 127)` → `S.bassMove` differs from its value before
  - click drums → `curPage() === 'drums'`; click drums again → `curPage() === null`
  - click bass, press Escape → `curPage() === null`, h2 `knobs · sound`
  - click bass, click the knobs `h2` → `curPage() === null`
  - shift-click bass (`p.click(sel, {modifiers:['Shift']})`) → `S.bass` flipped, `curPage() === null`
  - MPK over a pin: click bass, then `onMidi({data:[0x99, 44 + fi('fx'), 100]})` → `curPage() === 'fx'`; `onMidi({data:[0x89, 44 + fi('fx'), 0]})` → `curPage() === 'bass'`, and `S.fx` state unchanged by the release (the knob wasn't turned, so the MPK tap toggles, as today. Assert only that the pin returns.)
  - Review Focus 1: pin bass, `setPadLayer('cc')` → `curPage() === null`; `setPadLayer('note')`
  - Review Focus 2: `S.padDrums = true; render()`, click bass tile → `curPage() === null`; restore
  - Review Focus 3: pin bass, open the map (`$('map').hidden = false`), Escape → map hidden **and** `curPage() === 'bass'`; Escape again → null
  - Review Focus 5: pin bass, start a demo the way `t25` / the demo button does, then stop it → `curPage() === null`
  - reload → `curPage() === null`
  - end with `console.log('errors', e)`

  Confirm the note offset 44 against `DEFAULT_MAP` + `fnDown` mapping (bank B = targets 8–15, notes 44–51). If FNS order ≠ target order, derive the note from `MAP.pads` instead.

- [ ] **Step 2: Run it and confirm it fails**
  Run: `node tests/pages.mjs`. Expected: `FAIL` lines (a click doesn't pin today).

- [ ] **Step 3: Implement**
  - `pagePin`, `pinPage`, and the new `curPage`.
  - In `buildUI`, fn tiles in the note layer: `holdable` down → `fnClick(i, e.shiftKey)` (pass the event through `holdable`'s down callback), up → nothing. `fnClick`: if `S.padDrums` → `drumPad(8 + i)`; else if shift → `pageTap(FNS[i].id)`; else `pinPage(FNS[i].id)` (Task 2 adds the rails branch). Keep `showBank(true)` and `mapHit`. The CC and PROG layer branches stay as they are.
  - Don't call `lockDown`/`bassDown` for on-screen clicks.
  - `renderFns` `.pg` already follows `curPage()`.
  - Escape: append `if (e.key === "Escape" && pagePin) { pinPage(null); return; }` *after* the existing pop-up closers.
  - Knobs `h2`: `onclick = () => pagePin && pinPage(null)`, `cursor:pointer` only while pinned.
  - `setPadLayer(l)`: `if (l !== "note") pagePin = null`.
  - Demo start and `stopDemo`: `pinPage(null)`.
  - `pTog` gains `tog: true`.
  - In `pinPage`, if `#knobs` isn't in the viewport (phones), `scrollIntoView({behavior: reduced-motion ? "auto" : "smooth", block:"nearest"})`.

- [ ] **Step 4: Run and confirm it passes**
  Run: `node tests/pages.mjs && node tests/run.mjs smoke`. Expected: no FAIL lines, `errors []`, smoke ok.

- [ ] **Step 5: Commit** (only when Chad asks): `git add site/app/index.html tests/pages.mjs tests/run.mjs && git commit -m "Click a bank B tile to keep its knob page open"`

### Task 2: Side rails on wide screens

**Files:**
- Modify: `site/app/index.html`: markup after `<main>` (two `<aside class="rail">`), CSS near `.knob` styles (~181–293, plus `html.modern` ~944), `#moremenu` (line ~1069), `SAVE_KEYS` (~4523), `renderKnobLayer` (~1774), `render()` (~4774), `fnClick`
- Test: `tests/rails.mjs` (new), add `'rails'` to `GROUPS.full`

**Interfaces:**
- Consumes: `PAGES`, slot objects `{name, get, set, fmt?, list?, pick?, none?, tog?}`, `curPage()`, `pageHeld`, `fnClick`, `pinPage`.
- Produces: `const RAILW = matchMedia("(min-width:1760px)")`; `railsOn(): boolean` (= `RAILW.matches && S.rails !== false`); `buildRails(): void` (once, in `buildUI`); `renderRails(): void`; `railFlash(id): void`. DOM: `#railL` (key, bass, lead, drums), `#railR` (fx, mix, loop, song); each page is `.rp#rp-<id>` with an `h5` and 8 `.rk#rk-<id>-<slot>` knobs (svg like `.mk`, `b` value, `span` name); `body.rails` class while on; `.rp.on` while that page is `pageHeld`; `.rp.flash` for 600 ms after a tile click.

- [ ] **Step 1: Write `tests/rails.mjs`**, viewport 1920×1080, same setup. Assertions:
  - `document.body.classList.contains('rails')`; `#railL .rp` ids are exactly `rp-key, rp-bass, rp-lead, rp-drums`; `#railR`: `rp-fx, rp-mix, rp-loop, rp-song`; each `.rp` has 8 `.rk`
  - the rails don't overlap `#main`: rail rects lie entirely left/right of `#main`'s rect
  - wheel up on `#rk-bass-2 svg` (`p.mouse.wheel` over it, deltaY −100) → `S.bassMove` changed and `#rk-bass-2 b` text equals `PAGES.bass.slots[2].fmt()`
  - drag `#rk-mix-7 svg` up 60px → `$('vol').value` rose
  - click `#rk-drums-0` (a `tog`) → `D.on` flipped; click again → back
  - `#rk-key-7` (pNone) has class `none`
  - click the bass tile → `curPage() === null`, h2 `knobs · sound`, `#rp-bass` has `flash`
  - MPK hold fx (note as in Task 1) → `#rp-fx.on`; release → not `.on`
  - ⋯ → `#railbtn` click → no `body.rails`, text `knob rails: off`; reload → still off; click → on again
  - Review Focus 4: set viewport 1440 → no `body.rails`; pin bass; set viewport 1920 → `body.rails`, `curPage() === null`
  - at 1700 wide → no rails
  - screenshot `tests/out/rails.png` (full page) for Chad
  - `console.log('errors', e)`

- [ ] **Step 2: Run it and confirm it fails**
  Run: `node tests/rails.mjs`. Expected: FAIL (no rails).

- [ ] **Step 3: Implement**
  - Markup + CSS: rails `position:fixed`, width 272px, `left: calc(50% - 560px - 288px)` / mirrored `right`, `top` = `#main`'s top (set in JS on build and resize), `display:none` unless `body.rails`; cards styled like `.box`, knobs like `.mk` at 30px, 4 × 2 grid, empty slots dimmed (`.none`).
  - `buildRails`: per slot, wire wheel (±4/127 of the slot's 0..1 value via `set`), pointer drag (0.8 per px like the main knobs, on 0..127 then /127), and click without movement on a `tog` slot → `set(get() ? 0 : 1)`. A `list` slot gets the transparent cloned `<select>` overlay over its `b`, as `renderKnob` does with `.pk`. Every interaction calls `ensureStart()` then `renderRails()`.
  - `renderRails` (no-op unless `railsOn()`): arc + value text from `get`/`fmt`, `.on` from `pageHeld?.id`. Call it from `renderKnobLayer`, `render()` and `renderBassKnobs()`.
  - `RAILW.onchange` and the switch: toggle `body.rails`; when turning on, `pinPage(null)`; then `renderRails()`.
  - `fnClick`: when `railsOn()`, non-shift → `railFlash(id)` instead of `pinPage`.
  - `#railbtn` in `#moremenu`; `rails` in `SAVE_KEYS` (default `true` when undefined).

- [ ] **Step 4: Run and confirm it passes**
  Run: `node tests/rails.mjs && node tests/pages.mjs && node tests/run.mjs smoke`. Expected: all clean. Look at `tests/out/rails.png`.

- [ ] **Step 5: Commit** (only when Chad asks): `git add site/app/index.html tests/rails.mjs tests/run.mjs && git commit -m "Side rails: every knob page on screen on wide displays"`

### Task 3: Copy, docs, housekeeping

**Files:**
- Modify: `site/app/index.html`: `PAGES[*].tip` (8× `"hold + turn a knob · tap: on/off"`), fn tile title (~4557), the `MODE_HELP`/`TUT` text that mentions hold + turn (grep `hold .* turn`)
- Modify: `site/guide.html` (the knob pages section); `.gitignore` (add `.superpowers/`)
- Regenerate: `node tests/guideshots.mjs` if a guide screenshot shows the knobs card

**Interfaces:** none.

- [ ] **Step 1: Update copy.** Page tip: `"MPK: hold + turn a knob · tap: on/off · screen: click to open · shift-click: on/off"`. Fn tile title: `` `${id}: click: settings · shift-click: on/off · MPK: hold + turn a knob` ``. Guide: one short paragraph covering click to open, Esc or click again to close, shift-click on/off, and rails on wide screens (switch in ⋯). The MPK map/PDF doesn't change.
- [ ] **Step 2: Verify.** Run: `node tests/run.mjs docchk smoke pages rails`. Expected: all ok.
- [ ] **Step 3: Commit** (only when Chad asks): `git add site/app/index.html site/guide.html site/img/guide .gitignore && git commit -m "Docs: click-to-open knob pages and side rails"`
