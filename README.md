# Groovebox GX-4

A four-unit hardware-style groovebox in the browser. Everything you hear is synthesised live
with the Web Audio API — no samples, no audio libraries.

## Run

```
npm install
npm run dev      # http://localhost:3600
```

`npm run build` type-checks and bundles to `dist/`. Desktop browsers, optimised for 16:9.

## The instrument

Four units share one transport, one tempo and one 16-step loop:

| Unit | Voice |
| --- | --- |
| **RHYTHM DR-16** | six synthesised drums — kick, snare, clap, closed/open hat, FM perc |
| **BASS MB-1** | mono saw/square/pulse + sub, resonant filter with envelope, glide, drive |
| **PADS PX-4** | polyphonic detuned-saw chords, filter LFO, per-step chord shape |
| **LEAD LX-2** | mono saw/pulse/triangle/FM with filter envelope, glide and echo |

Everything feeds a master bus: per-unit level and sends into a ping-pong delay and a
generated-impulse reverb, then saturation and a bus compressor.

## Patches

Three factory patches, each a complete snapshot — every sound setting, all four patterns,
tempo, swing and FX. Switching is instant and works during playback. Patch A is loaded at
startup, so the first press of play makes music.

- **A · NEON RIVIERA** — synthwave, F minor, 112 BPM. Gated clap, wide ninth pads, delayed hook.
- **B · BASALT** — dark techno, A phrygian, 130 BPM. Four-on-the-floor, acid bass, FM stabs.
- **C · SUNROOM** — lo-fi soul, C minor, 94 BPM, heavy swing. Round sub bass, lush chords.

## Playing it

- **Space** plays/stops, **1 / 2 / 3** select patches.
- Drum pads cycle rest → hit → accent; drag across the grid to paint.
- Melodic steps toggle on click; drag up/down or scroll to change pitch. On the pads unit,
  shift-click cycles the chord shape (min / maj / sus / dim / aug).
- The **VELOCITY** lane under each melodic sequencer draws per-step dynamics.
- Every knob and fader is drag up/down; hold shift for fine control. The unit display shows
  what you are moving.
- **REVERT** restores the current patch to its factory state after live tweaking.

## Layout

```
src/
  audio/    master.ts (bus + FX)  drums.ts  synths.ts  engine.ts (scheduler)
  components/   Transport, Unit, Knob, Fader, DrumGrid, NoteGrid, VelocityLane, LedStrip
  patches.ts    the three factory patches
  params.ts     control definitions that drive both the UI and the synths
```

The scheduler uses the standard Web Audio lookahead pattern: a 25 ms timer queues steps
0.12 s ahead on the audio clock, so timing does not drift with the UI. LED position comes
from a requestAnimationFrame loop reading that queue.
