# Groovebox — Final State (Evaluation v3)

## What was measured (1080p, Neon Nights @ 122 BPM)

### Drum Presence Audit — VERIFIED
All 4 drum sounds fire on correct steps across multiple bars:
| Sound | Fired | Steps |
|-------|-------|-------|
| KICK | 17× | 0, 4, 8, 12 |
| CLICK (kick transient) | 17× | 0, 4, 8, 12 |
| SNARE | 16× | 2, 6, 10, 14 |
| HAT | 32× | 1, 3, 5, 7, 9, 11, 13, 15 |
| CLAP | 8× | 4, 12 |

**Before:** Only KICK and CLAP. SNARE=0, HAT=0.

### Per-Instrument Solo Audio (RMS comparison)
| Channel | Avg RMS | Max RMS | Active steps/16 | Centroid |
|---------|---------|---------|----------------|----------|
| drum | 0.145 | 0.413 | **10/16** | 6,578 Hz |
| bass | 0.224 | 0.272 | 16/16 | 1,541 Hz |
| pads | 0.084 | 0.194 | 10/16 | 2,368 Hz |
| lead | 0.135 | 0.170 | 16/16 | 2,328 Hz |

**Before:** Drum 0.095 RMS / 4 steps / 7,705 Hz. No lead captured.

### Visual Fill at 1920×1080
| Unit | Fill | Free space | Content |
|------|------|-----------|---------|
| DRUMS | **84%** | 65px | 4 drum lanes + 7 knobs |
| BASS | 57% | 180px | 16-step seq + 5 knobs |
| PADS | 57% | 180px | 16-step seq + 6 knobs |
| LEAD | 57% | 180px | 16-step seq + 6 knobs |

**Before:** Drum 28% (broken measurement). Bass 42%.

## Architecture fixes applied this session

### 1. Drum sequencer — rewrote from single pattern to 4 independent lanes
- **Store** (`sequencer.ts`): Added `drumLanes: {kick, snare, hat, clap}` each 16 boolean[]
- **Patches** (`defaultPatches.ts`): Each patch defines real beats via drumLanes
- **Engine** (`engine.ts`): `triggerDrums()` checks 4 lanes independently instead of step-position mapping
- **UI** (`DrumUnit.tsx`): 4-row DrumLane component, each with label + 16-step grid

### 2. Kick audibility
- Fundamental: C3 (130 Hz) — audible on laptop speakers (was C1/32 Hz)
- Pitch sweep: 6 octaves (was 12)
- Decay: 0.40× (was 0.30×) — longer body
- Noise click: 0.015s decay for transient attack
- Volume: -1 dB base (was -3), +2 dB headroom

### 3. Drum channel rebalance
- drum channel: 3.0 dB (was 0.92 → 2.0)
- bass: -1.0 dB, pads: -2.0 dB, lead: -1.0 dB
- Synth volumes: hat -6→4 (±6 dB boost), clap -6→-4, snare -3→0

### 4. Visual responsive sizing (clamp)
- Step pads: 36px min → 90px max (at 1080p: ~90px)
- Knobs: 72px default
- Unit-head: 28-44px
- Fonts: unit-name 11-18px, labels 8-13px

### 5. Evaluation pipeline v3
- **Solo capture** (`audio_solo.js`): 2× oversampling (captures at 2× step rate, downsamples to 16)
- **Drum audit** (`audio_drums.js`): Wraps triggerAttackRelease on each drum synth
- **1080p visual** (run.sh): `agent-browser set viewport 1920 1080`
- **Cleanup fix**: `pkill -9` instead of `pkill` (prevents zombie hangs)

## Known remaining issues
- Bass/Pads/Lead visual fill at 57% — single-row 16-step sequencer can't fill 414px vertical body at 1080p with aspect-ratio:1 pads. Would need a second row of content or parameter display.
- Drum RMS still lower than bass (0.145 vs 0.224) — 6/16 steps still below noise threshold
- Eval pipeline occasionally times out on cleanup (agent-browser close --all)

## To run
```bash
npx tsc -b && npx vite build
bash eval/run.sh  # v3 pipeline: solo + drum audit + 1080p
```