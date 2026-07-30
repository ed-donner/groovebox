Build the entire project as specified in REQUIREMENTS.md and only stop when all success criteria are met

IMPORTANT: only use ports 3900-3999 to avoid conflicts
IMPORTANT: you are running in a dev container in VSCode; ports get mapped. Ensure your final product is running so that if a browser is opened in the host container, it will still work.

## Project: GROOVE-04 Quad Groovebox (built, v2)

TypeScript + Vite web app. Pure Web Audio API synthesis (no samples, no frameworks).

### Structure
- `src/audio/engine.ts` — AudioContext; master chain: master gain → 24dB low-pass FILTER SWEEP (tempo-synced exponential LFO, JS-ticked) → compressor → analyser; tempo-synced ping-pong delay; convolution reverb; per-unit channel strips (level/mute/sends); sidechain duckGain gate (bass/pads/lead route through it, drums bypass)
- `src/audio/voices.ts` — synthesis: kick (PUNCH click), snare (SNAP noise/body), hat (METAL square partials), clap (SPREAD flam); mono bass (24dB filter env + drive + SUB + GLIDE); poly pads (diatonic minor 7add9, detuned saws, RESO + CHORUS LFO); persistent mono lead (glide/legato + VIBRATO)
- `src/patches.ts` — 4 factory patches: MIDNIGHT DRIVE (synthwave 102bpm Am), ACID RAIN (techno 128bpm Cm), GOLDEN HOUR (swung lo-fi 84bpm Dm), GHOST FREQUENCY (progressive 126bpm F#m built around the master filter sweep + pump)
- `src/transport.ts` — lookahead scheduler (25ms tick, 0.14s horizon), swing, kick-triggered duck, UI event ring buffer
- `src/state.ts` — shared types (incl. FxParams, RATE_STEPS) + app state
- `src/ui/components.ts` — Knob (drag, shift=fine, dblclick=reset, value-arc ring), Fader, HSlider (log, cutoff ride), LedButton, LCD
- `src/ui/board.ts` — master strip (LCD, 4 patch buttons, transport, tempo/swing, 4 mixer strips w/ mutes, master + VU); FX rack (FILTER SWEEP: cutoff knob + ride slider + RES/DEPTH/RATE/LFO + sweep meter; SIDECHAIN: PUMP + DUCK LED); 4 unit panels; playhead/activity LEDs + meters via rAF
- `src/main.ts` — bootstrap + fit-to-window scaling (1680x945 rig = 16:9, transform scale)

### Interactions
- Step pads: click toggles; on pitched units drag vertically to edit note/chord degree
- Knobs: vertical drag; shift = fine; double-click resets to patch value
- FX rack: CUTOFF knob and CUTOFF RIDE slider both drive the master filter (mirrored); RATE knob has 6 detents (4/2/1/½/¼/⅛ bars)

### Run
- `npm install` once
- Dev: `npm run dev` (port 3900, host 0.0.0.0)
- Production: `npm run build` then `npm run preview` (port 3900, host 0.0.0.0)
- Verify: `npx tsc --noEmit`
