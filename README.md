# petal

A chord machine in the browser, played from an AKAI MPK mini 3 (or any MIDI keyboard). Hold a chord shape on the pads, press any key, and petal plays a voice-led chord with bass, drums and effects.

**Live:** https://petal.space.fast · **Guide:** https://petal.space.fast/guide.html

Inspired by chord machines like the Telepathic Instruments Orchid. petal is an independent hobby project, not affiliated with or endorsed by them.

## What it does

- **Chords:** pads choose the chord type and extensions, and keys choose the root. Chords are voice-led, and the voicing, spread and key lock are all adjustable.
- **13 sounds:** pad, strings, choir, glass, keys, vintage, grand, reed, bell, pluck, poly, organ and brass. Sampled Rhodes and grand piano are optional.
- **Perform modes:** block, strum, harp, rhythmic patterns, arps and ping-pong, all locked to the drums.
- **Lead:** one voice over the chords with its own sounds (including nylon and electric guitar), played full-keyboard or as a split. The voicing knob moves the lead by octaves.
- **Bass:** auto or manual, with several bass sounds (round, moog, acid, wobble and more). The auto bass can move: 14 patterns (8ths, pump, gallop, four on the floor, bossa, boogie, Motown, reggae and more), including a walk that learns your progression and steps into the next chord.
- **Drums:**
  - 28 beats from world, downtempo, rock/80s and high-energy styles.
  - Sections: verse, chorus, break, fill (rock fills down the toms on rock beats), build and end.
  - Groove controls: swing, human, room and phase.
  - Kits for the 16 pads.
  - Recorded cymbals.
  - A beat editor with add lane, clear, save as and delete.
- **Looper:** record and overdub, with export to file.
- **Mixer:** mute and solo per channel, plus a 7-band master EQ graph. The mixer can be dragged around.
- **Effects:** chorus, delay, drift, vinyl crackle, and a Leslie rotating speaker controlled by the joystick.
- **Demos:** 16 songs, including two mixtapes, each with a "show me" tutorial. There's also a feature tour and a first-song walkthrough.
- **MIDI out to a DAW:**
  - Channels: chords on ch 1, bass on ch 2, lead on ch 3, drums on ch 10.
  - A menu sets which parts are sent.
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

Web MIDI needs Chrome or Edge, and the page must be served over http(s), not opened from `file://`. On iPad (no Web MIDI) it's a touch instrument, with the piano docked in landscape. Phones get a "bigger screen please" message, with an option to open it anyway. Browsers start audio only after a click or key press on the page; MIDI notes don't count.

## Files

| path | what |
|---|---|
| `site/index.html` | the whole app: HTML, CSS and JS in one file |
| `site/guide.html` | the user guide |
| `site/drums/` | drum and cymbal samples (mp3) |
| `site/fonts/` | Space Mono and Shrikhand (woff2) |
| `petal-mpk-map.pdf` | printable map of the MPK mini 3 controls |

## Credits

- Rhodes samples: FluidR3 GM (CC BY 3.0), via gleitz/midi-js-soundfonts.
- Grand piano: Salamander Grand Piano (CC BY 3.0), Alexander Holm.
- Percussion and cymbals: Versilian Community Sample Library (CC0). Ride: "Ride_01-25" by CBeeching on Freesound (CC0).
- The demo songs use chord progressions and grooves in the style of the artists named. They contain no melodies or recordings from those artists' records.
