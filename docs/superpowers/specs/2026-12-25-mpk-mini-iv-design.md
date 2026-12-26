# MPK mini IV profile

## Why
petal treated the mini IV as a mini 3. Its knobs send other CCs, so they did nothing, and it copies everything you play to a second USB port, so each hit landed twice.

## Approaches
- **A. Its own profile (picked).** Auto-detected, uses the transport buttons and encoder. The mini 3 is untouched.
- B. Correct the numbers in the shared profile. Rejected: wastes the transport, and the map would show a joystick it doesn't have.

## What it sends (captured from the hardware, Plugin preset, firmware USB version 1.43)
- **MIDI port:** keys ch 1 · pads ch 10, notes 36–51 · knobs CC 24–31 · pitch bend · mod wheel CC 1 (doesn't spring back)
- **Plugin port:** a copy of the keys, pads and knobs, plus encoder CC 14 (1 / 127), encoder press CC 13, − / + CC 80 / 81, BANK CC 12, SHIFT CC 17
- **DAW port:** undo 73, loop 74, play 76, record 77, overdub 78 (press only)
- **Not captured:** CC and PROG pads and the Software Control port. They need a User preset; the mini 3's numbers are assumed for the pads.

## Design
- Notes, pads, knobs and wheels come from the MIDI port only.
- Play = drums · Record = loop record · Overdub = overdub (never a first take) · Loop = loop play/stop · Undo = loop undo
- Encoder: turn = sound, press = drums · − / + = beat
- Mod wheel = vibrato, also in arp stick mode. The organ (chorus) and drive stick modes keep their use of it. Pitch wheel = bend, or arp up/down.
- Absolute knobs move from petal's current value, so changing page doesn't make them jump. The Plugin preset can't be set to relative.
- Learn skips the joystick steps.

## Default
With no profile (nothing plugged in, or an unlisted keyboard) the maps, cheat sheet and docs show the mini IV, and knobs answer to both CC 24–31 and 70–77.
