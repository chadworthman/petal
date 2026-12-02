# petal

A chord machine in the browser, played from an AKAI MPK mini 3 (or any MIDI keyboard). Hold a chord shape on the pads, press any key, and petal plays a voice-led chord with bass, drums and effects.

**Live:** https://petal.space.fast · **Guide:** https://petal.space.fast/guide.html

Inspired by one-finger chord instruments. petal is an independent hobby project, not affiliated with or endorsed by any instrument maker.

## What it does

- **Chords:** pads choose the chord type and extensions, and keys choose the root. Chords are voice-led, and the voicing, spread and key lock are all adjustable. Key lock knows 16 scales: major, minor, the modes, harmonic and melodic minor, and an exotic set (dorian ♯4, phrygian dominant, lydian augmented, lydian dominant, super locrian, bhairav, hungarian minor).
- **41 chord sounds in 7 families** (knob 1, or the ▾ family menu under it):
  - Keys: keys, vintage, reed, grand, tine (DX), clav, harpsi.
  - Mallets: bell, celesta, music box, vibes, marimba, kalimba, steel pan.
  - Plucks: pluck, harp, strum (Omnichord-style), 12-string, koto.
  - Strings: strings, ensemble (string machine), cello, pizz.
  - Pads: pad, glass, choir, juno (PWM), digital (FM), breath.
  - Organ and wind: organ, combo, pipe, accordion, flute.
  - Synths: poly, brass, synbrass, supersaw, huge (a wide wall of saws), sync, chip.

  They come from a few shared engines: FM, virtual analogue, organ, and Karplus-Strong plucks and modal bars drawn once per note. Vibes, pizz and flute are small recordings that load when first picked. Sampled Rhodes and grand piano are optional.
- **Perform modes:** block, strum, harp, rhythmic patterns, arps and ping-pong, all locked to the drums.
- **Lead:** one voice over the chords with its own sounds (including nylon and electric guitar, cello, sync and chip), played full-keyboard or as a split. The voicing knob moves the lead by octaves.
- **Bass:** auto or manual, with 18 bass tones (upright, fingered, fretless, bowed, moog, acid, reese, 808, wobble and more). The auto bass can move: 14 patterns (8ths, pump, gallop, four on the floor, bossa, boogie, Motown, reggae and more), including a walk that learns your progression and steps into the next chord.
- **Drums:**
  - 37 beats from world, downtempo, rock/80s and high-energy styles, plus beats in other meters: 3/4, 2/4, 5/4, 6/8, 7/8 and 12/8.
  - A meter menu: ‹ › stay in the current meter, and the bar length follows it everywhere (arps, bass movements, fills, arranger, looper, MIDI clock). bpm counts quarter notes, or the dotted quarter in 6/8 and 12/8.
  - Sections: intro, verse, verse B, chorus, break, fill (rock fills down the toms on rock beats), build and end. Intro and verse B are generated from every beat.
  - Song arranger: blocks of sections and bars that the drums follow bar by bar, with a pop-out timeline, a preset per block and saved songs.
  - MIDI practice: import a .mid drum track into the arranger. It plays bar for bar, with its markers as sections, a speed setting (50–100%), a loop per section and a count-in.
  - Vary: natural variation in dynamics, ghost notes and the odd kick, never moving the snare or hats.
  - Groove controls: swing, human, room and phase.
  - Kits for the 16 pads.
  - Recorded cymbals.
  - A beat editor with add lane, clear, save as and delete.
- **Looper:** record and overdub, 10 save slots (kept in the browser's IndexedDB), and export to file.
- **Mixer:** mute and solo per channel, plus a 7-band master EQ graph. The mixer can be dragged around.
- **Effects:** chorus, delay, drift, vinyl dust and crackle, and a Leslie rotating speaker controlled by the joystick. Chord effects: phaser, flanger, drive and a resonant low-pass filter, plus a chord "human" feel (loose timing and velocity). All off by default, and unplugged at 0 so they cost no CPU.
- **Demos:** songs in many genres, each playing its own arrangement in the song arranger (copy one to your songs as a starting point), each with a "show me" tutorial. Transport: back to start, pause, stop. There's also a feature tour and a first-song walkthrough.
- **Themes:** retro (default), mpk and studio, in the ⋯ menu or on <kbd>I</kbd>.
- **MIDI out to a DAW:**
  - Channels: chords on ch 1, bass on ch 2, lead on ch 3, drums on ch 10. Each can be moved to any channel (1–16) or turned off.
  - Block chord: an optional part (off by default, ch 4) that sends the held chord as a plain block, whatever the perform mode. To match the Orchid (performance 1, bass 2, block chord 3), move the lead off ch 3.
  - MIDI clock out (24 ppqn, start/stop with the drums), and an optional follow-clock-in for tempo and start/stop.
  - A "local" switch turns petal's own sound on and off.
- **Controller support:**
  - **MPK mini 3:** factory map, plus its CC and PROG CHANGE pad layers.
  - **Other controllers:** profiles for Launchkey, MiniLab, KeyStep, Komplete Kontrol, Oxygen Pro Mini and nanoKEY Studio.
  - **Knobs and learn:** absolute or relative knobs, and a learn mode for anything else.
- **Computer keyboard:** shortcuts for everything (see the guide).

## Running it

It's static files with no build step and no dependencies.

```sh
python3 -m http.server 8791 --bind 127.0.0.1 -d site
# open http://127.0.0.1:8791/
```

Web MIDI needs Chrome or Edge, and the page must be served over http(s), not opened from `file://`. A service worker (`site/sw.js`) caches the page and every file it uses; ⋯ → save offline downloads all samples so it runs with no connection. On iPad (no Web MIDI) it's a touch instrument: the piano docks to the bottom in landscape, shows two octaves in portrait, and MIDI-only controls are hidden. Phones get "pocket petal", a one-screen lite version (pads, one octave, a key, a demo, drums), with a "full version" link. On a laptop the whole thing fits on one screen. Browsers start audio only after a click or key press on the page; MIDI notes don't count.

## Files

| path | what |
|---|---|
| `site/index.html` | the whole app: HTML, CSS and JS in one file |
| `site/guide.html` | the user guide |
| `site/sw.js` | service worker: offline cache for the page, drums, samples and fonts |
| `site/drums/` | drum and cymbal samples (mp3) |
| `site/samples/` | vibes, pizz and flute samples (mp3, named by MIDI note), loaded on demand |
| `site/fonts/` | Space Mono and Shrikhand (woff2), plus Inter for the mpk and studio themes |
| `petal-mpk-map.pdf` | printable map of the MPK mini 3 controls |

## Credits

- Rhodes samples: FluidR3 GM (CC BY 3.0), via gleitz/midi-js-soundfonts.
- Grand piano: Salamander Grand Piano (CC BY 3.0), Alexander Holm.
- Inter font (mpk and studio themes): Rasmus Andersson, SIL Open Font License 1.1. Latin variable subset via Fontsource.
- Vibraphone (soft mallets): Versilian Community Sample Library (CC0).
- Pizzicato strings (violin, viola and cello sections) and flute: VSCO 2 Community Edition by Versilian Studios (CC0).
- Percussion and cymbals: Versilian Community Sample Library (CC0). Ride: "Ride_01-25" by CBeeching on Freesound (CC0).
- The demo songs use chord progressions and grooves in the style of the artists named. They contain no melodies or recordings from those artists' records.
