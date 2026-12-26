# petal

A chord machine in the browser, played from an AKAI MPK mini IV (or any MIDI keyboard). Hold a chord shape on the pads, press any key, and petal plays a voice-led chord with bass, drums and effects.

**Live:** https://petal.space.fast · **Guide:** https://petal.space.fast/guide.html

Inspired by one-finger chord instruments. petal is an independent hobby project, not affiliated with or endorsed by any instrument maker.

![petal on a laptop between studio monitors, played from a 25-key MIDI controller through a desktop audio interface](site/img/setup-bg.webp)

## Screenshots

![petal in the default graphite theme playing the chorus of rainmaker: a B♭ chord on the display, the pads, knobs, a drum grid, the loop card with the song strip and the keyboard](site/img/guide/screen.webp)

Two themes, switched with **I**: graphite (above) and retro.

![the retro theme: walnut sides, cream panels and an amber chord display](site/img/retro-1200.webp)

| song arranger | pocket petal on a phone |
|---|---|
| ![the arranger pop-out with rainmaker copied in: intro, verse, fill, chorus, break, build, chorus and end blocks, each with bars, a sound, its chords and a key](site/img/guide/arranger.webp) | <img src="site/img/phone.webp" width="240" alt="pocket petal on an iPhone playing suspicious: eight chord pads, one octave of keys, a demo picker and drums"> |

## What it does

- **Chords:** pads choose the chord type and extensions, and keys choose the root. Chords are voice-led, and the voicing, spread and key lock are all adjustable. Key lock knows 16 scales: major, minor, the modes, harmonic and melodic minor, and an exotic set (dorian ♯4, phrygian dominant, lydian augmented, lydian dominant, super locrian, bhairav, hungarian minor).
- **42 chord sounds in 7 families** (knob 1, or the ▾ family menu under it):
  - Keys: keys, vintage, reed, grand, tine (DX), clav, harpsi.
  - Mallets: bell, celesta, music box, vibes, marimba, kalimba, steel pan.
  - Plucks: pluck, harp, strum (Omnichord-style), 12-string, koto, harpejji (tapped strings).
  - Strings: strings, ensemble (string machine), cello, pizz.
  - Pads: pad, glass, choir, juno (PWM), digital (FM), breath.
  - Organ and wind: organ, combo, pipe, accordion, flute.
  - Synths: poly, brass, synbrass, supersaw, huge (a wide wall of saws), sync, chip.

  They come from a few shared engines: FM, virtual analogue, organ, and Karplus-Strong plucks and modal bars drawn once per note. Vibes, pizz and flute are small recordings that load when first picked. Sampled Rhodes and grand piano are optional.
- **Perform modes:** block, strum, harp, rhythmic patterns, arps and ping-pong, all locked to the drums.
- **Lead:** one voice over the chords with its own sounds (including nylon and electric guitar, cello, sync and chip), played full-keyboard or as a split. The voicing knob moves the lead by octaves.
- **Bass:** auto or manual, with 18 bass tones (upright, fingered, fretless, bowed, moog, acid, reese, 808, wobble and more). The auto bass can move: 15 patterns (8ths, pump, gallop, four on the floor, bossa, boogie, Motown, reggae, disco and more), including a walk that learns your progression and steps into the next chord. Moving lines stay at or below B3: a chord that would climb higher drops an octave.
- **Drums:**
  - 40 beats from world, downtempo, rock/80s, 70s funk and disco, and high-energy styles, plus beats in other meters: 3/4, 2/4, 5/4, 6/8, 7/8 and 12/8.
  - A meter menu: ‹ › stay in the current meter, and the bar length follows it everywhere (arps, bass movements, fills, arranger, looper, MIDI clock). bpm counts quarter notes, or the dotted quarter in 6/8 and 12/8.
  - Sections: intro, verse, verse B, chorus, break, fill (rock fills down the toms on rock beats), build and end. Intro and verse B are generated from every beat.
  - Song arranger: blocks of sections and bars that the drums follow bar by bar, with a pop-out timeline, a preset per block and saved songs.
  - MIDI practice: import a .mid into the arranger. The drums play bar for bar and every other part plays through petal's sounds at the file's own volumes (CC7/CC11), with its markers as sections, a speed setting (50–100%), a loop per section and a count-in.
  - Vary: natural variation in dynamics, ghost notes and the odd kick, never moving the snare or hats.
  - Groove controls: swing, human, room and phase.
  - Kits for the 16 pads.
  - Recorded cymbals.
  - A beat editor with add lane, clear, save as and delete.
- **Looper:** record and overdub, 10 save slots (kept in the browser's IndexedDB), and export to file.
- **Stems:** record drums, bass, chords, lead, loop, fx and vinyl as separate 32-bit WAVs, sample-locked from bar 1, straight into a folder for a DAW (Chrome or Edge).
- **Mixer:** chords, lead (a little louder than chords by default), bass, drums, loop and vinyl, with mute and solo per channel and a 7-band master EQ graph. The mixer can be dragged around. A soft clipper on the output keeps it from ever hard-clipping.
- **Effects:** chorus, delay, drift, vinyl dust and crackle, and a Leslie rotating speaker controlled by the joystick. Chord effects: phaser, flanger, drive and a resonant low-pass filter, plus a "human" feel (loose timing and velocity), on the chords, the lead or both. The joystick's drive mode adds drive pushing up and brightness pushing sideways. All off by default, and unplugged at 0 so they cost no CPU.
- **Demos:** 21 songs in many genres, from trip hop and amapiano to clav funk and disco, each playing its own arrangement in the song arranger (copy one to your songs as a starting point). Each has a "show me" tutorial; "do it for me" plays a step and moves on. Transport (back to start, pause, stop) stays in the header, dimmed until a demo plays. There's also a feature tour and a first-song walkthrough.
- **Themes:** retro (default), mpk and studio, in the ⋯ menu or on <kbd>I</kbd>.
- **MIDI out to a DAW:**
  - Channels: chords on ch 1, bass on ch 2, lead on ch 3, drums on ch 10. Each can be moved to any channel (1–16) or turned off.
  - Block chord: an optional part (off by default, ch 4) that sends the held chord as a plain block, whatever the perform mode. For a performance 1, bass 2, block chord 3 layout, move the lead off ch 3.
  - MIDI clock out (24 ppqn, start/stop with the drums), and an optional follow-clock-in for tempo and start/stop.
  - A "local" switch turns petal's own sound on and off.
- **Controller support:**
  - **MPK mini IV (default):** pads, knobs, wheels, transport buttons and encoder, found by name.
  - **MPK mini 3:** factory map, plus its CC and PROG CHANGE pad layers.
  - **Other controllers:** profiles for Launchkey, MiniLab, KeyStep, Komplete Kontrol, Oxygen Pro Mini and nanoKEY Studio, and the Korg TRITON taktile 25 / 49 (sliders, F1–F8, touchpad and transport too; printable map: `site/petal-taktile-map.pdf`).
  - **Knobs and learn:** absolute or relative knobs, and a learn mode for anything else.
- **Computer keyboard:** shortcuts for everything (see the guide).

## Running it locally

petal is plain static files: no build step, no packages to install, no account.

**You need**
- Chrome or Edge (Web MIDI). Safari and Firefox play from the on-screen and computer keys, but can't see a MIDI keyboard.
- Python 3 to serve the files (macOS and most Linux have it; on Windows get it from python.org or the Microsoft Store). Any static file server works instead.
- Optional: a USB MIDI keyboard. It's laid out for the AKAI MPK mini IV, but any keyboard plays.

**Steps**

1. Get the code, either with git:
   ```sh
   git clone https://github.com/chadworthman/petal.git
   cd petal
   ```
   or with **Code → Download ZIP** on GitHub. Unzip it and open a terminal in the folder.
2. Serve the `site` folder:
   ```sh
   python3 -m http.server 8791 --bind 127.0.0.1 -d site
   ```
   On Windows use `py -m http.server 8791 --bind 127.0.0.1 -d site`. With Node instead: `npx serve site -l 8791`.
3. Open **http://127.0.0.1:8791/app/** for the instrument. **http://127.0.0.1:8791/** is the landing page, and **/guide.html** is the guide.
4. Plug in the MIDI keyboard (before or after opening, either works). When Chrome asks, allow MIDI. The header shows the device name once it's connected.
5. Click **sound on**, or press any key. Browsers only start audio after a click or key press on the page; MIDI notes don't count.
6. Optional: press **samples** in the header to download the sampled Rhodes and grand piano (~2 MB, once). Under **⋯**, **save offline** caches everything so it runs with no connection.

Opening `site/app/index.html` straight from the file system (`file://`) won't work: Web MIDI, the offline cache and sample loading all need it served over http.

**Tests** (optional, needs Node 18+). Keep the server from step 2 running, then:
```sh
cd tests && npm install && cd ..
node tests/run.mjs smoke      # quick check, about a minute
node tests/run.mjs full       # the whole regression set, about 3 minutes
```
Tests drive your installed Chrome through Playwright; no browser download is needed. Set `PETAL_URL` to test another address.

**More on how it behaves**

A service worker (`site/sw.js`) caches the page and every file it uses. On iPad (no Web MIDI) it's a touch instrument: the piano docks to the bottom in landscape, shows two octaves in portrait, and MIDI-only controls are hidden. Phones get "pocket petal", a one-screen lite version (pads, one octave, a key, a demo, drums), with a "full version" link. On a laptop the whole thing fits on one screen.

## Files

| path | what |
|---|---|
| `site/app/index.html` | the whole app: HTML, CSS and JS in one file |
| `site/index.html` | the landing page |
| `site/guide.html` | the user guide |
| `site/sw.js` | service worker: offline cache for the page, drums, samples and fonts |
| `site/drums/` | drum and cymbal samples (mp3) |
| `site/samples/` | vibes, pizz and flute samples (mp3, named by MIDI note), loaded on demand |
| `site/img/`, `site/audio/` | landing-page and guide screenshots (`img/guide/`, made by `tests/guideshots.mjs`), setup illustration and the recorded demo |
| `site/fonts/` | Space Mono and Shrikhand (woff2), plus Inter for the mpk and studio themes |
| `tests/` | Playwright checks (`node tests/run.mjs smoke` or `full`) |
| `publish.sh` | deploy script: tests a frozen copy of `site/`, then publishes to Spacefast (reads the space from the local, untracked `.spacefast/space.json`). Pushing to GitHub doesn't deploy: auto-deploy is off |
| `petal-mpk-map.pdf` | printable map of the MPK mini IV controls (`node tests/mappdf.mjs` regenerates it, plus the one-page cheat sheet `site/petal-sheet.pdf` and the taktile map `site/petal-taktile-map.pdf`) |
| `drafts/landing/` | unpublished landing-page drafts, kept for reference |

## Credits

- Rhodes samples: FluidR3 GM (CC BY 3.0), via gleitz/midi-js-soundfonts.
- Grand piano: Salamander Grand Piano (CC BY 3.0), Alexander Holm.
- Inter font (mpk and studio themes): Rasmus Andersson, SIL Open Font License 1.1. Latin variable subset via Fontsource.
- Vibraphone (soft mallets): Versilian Community Sample Library (CC0).
- Pizzicato strings (violin, viola and cello sections) and flute: VSCO 2 Community Edition by Versilian Studios (CC0).
- Percussion and cymbals: Versilian Community Sample Library (CC0). Ride: "Ride_01-25" by CBeeching on Freesound (CC0).
- The demo songs use chord progressions and grooves in the style of the artists named. They contain no melodies or recordings from those artists' records.
