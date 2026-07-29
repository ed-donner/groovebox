# Groovebox

A four-voice browser instrument for drums, bass, pads, and lead. Each hardware-style
unit has its own synthesized voice, live sound controls, mute switch, performance
pads, and 16-step pattern. All four units share a sample-accurate clock and can be
switched together through four original factory scenes.

The sound engine is built entirely with the Web Audio API. It does not use samples,
third-party audio, or recreate an existing song. A resonant master filter, animated
spectral motion, rhythmic pumping, and a momentary Bloom sweep make the whole mix
playable as an instrument.

## Run locally

Node.js 22.13 or newer is required.

```bash
npm install
npm run dev -- --port 3300
```

Open `http://localhost:3300`. Press **Play** to start the loaded scene.

## Controls

- Select **Neon Tides**, **Velvet Transit**, **Solar Flare**, or the filter-driven
  **Parallax Bloom** from the top patch bank.
- Click a sequencer step to cycle through on, accent, and off.
- Sculpt each voice with six dedicated knobs or sliders, then shape the complete mix
  with **Filter**, **Reso**, **Motion**, and **Pump** in the Spectral Motion rack.
- Hold **Bloom** for a dramatic, tempo-synchronized filter opening.
- Use the four performance pads on any unit to audition its current sound.
- Mute individual units with their **Live** switch.
- Press `Space` for play/stop and `1`–`4` to change scenes when focus is outside a control.

Edits are held independently in each patch for the current browser session.

## Verification

```bash
npm run build
npm test
```
