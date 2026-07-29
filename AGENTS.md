Build the entire project as specified in REQUIREMENTS.md and only stop when all success criteria are met

IMPORTANT: only use ports 3900-3999 to avoid conflicts
IMPORTANT: you are running in a dev container in VSCode; ports get mapped. Ensure your final product is running so that if a browser is opened in the host container, it will still work.

## Project: GROOVE-04 Quad Groovebox (built)

TypeScript + Vite web app. Pure Web Audio API synthesis (no samples, no frameworks).

### Structure
- `src/audio/engine.ts` — AudioContext, master chain (compressor + analyser), tempo-synced ping-pong delay, convolution reverb, per-unit channel strips (level/mute/sends)
- `src/audio/voices.ts` — synthesis: kick/snare/hat/clap, mono bass (24dB filter env + drive + sub), poly pads (diatonic minor 7add9 chords, detuned saws), persistent mono lead (glide/legato)
- `src/patches.ts` — the 3 factory patches: MIDNIGHT DRIVE (synthwave 102bpm A minor), ACID RAIN (techno 128bpm C minor), GOLDEN HOUR (swung lo-fi 84bpm D minor)
- `src/transport.ts` — lookahead scheduler (25ms tick, 0.14s horizon), swing, UI event ring buffer
- `src/state.ts` — shared types + app state
- `src/ui/components.ts` — Knob (drag, shift=fine, dblclick=reset), Fader, LedButton, LCD
- `src/ui/board.ts` — master strip (LCD, patch select, transport, tempo/swing, 4 mixer strips w/ mutes, master + VU) and the 4 unit panels; playhead/activity LEDs via rAF
- `src/main.ts` — bootstrap + fit-to-window scaling (1600x900 rig, transform scale)

### Interactions
- Step pads: click toggles; on pitched units drag vertically to edit note/chord degree
- Knobs: vertical drag; shift = fine; double-click resets to patch value

### Run
- `npm install` once
- Dev: `npm run dev` (port 3900, host 0.0.0.0)
- Production: `npm run build` then `npm run preview` (port 3900, host 0.0.0.0)
- Verify: `npx tsc --noEmit`
