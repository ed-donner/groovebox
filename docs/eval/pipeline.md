# Evaluation Pipeline — User Guide

## File structure

```
eval/
├── run.sh           # One-command orchestrator
├── visual.js        # JS injected for visual metrics collection
├── audio_setup.js   # JS injected to start audio capture loop
└── output/
    ├── visual.json                # Layout, typo, colors, density
    ├── audio.json                 # 32-step FFT, RMS, centroid, peakHz
    ├── audio_setup_result.json    # Capture confirmation
    ├── 01-launched.png            # Screenshot
    └── 02-playing.png             # Screenshot
```

## How to run

```bash
# 1. Build the app
npx tsc -b && npx vite build

# 2. Run the full evaluation
bash eval/run.sh

# 3. View visual data
python3 -c "
import json
with open('eval/output/visual.json') as f:
    raw = f.read().strip()
    if raw.startswith('\"'): raw = json.loads(raw)
    d = json.loads(raw)
# Check content density
for u in d['units']:
    pct = round((u['bodyUsedH']/(u['body_h'] or 1))*100)
    print(f\"{u['name']:6s} fill={pct}%  free={u['bodyFreeH']}px\")
# Check typography
for k,v in d['typography'].items():
    if isinstance(v,dict):
        print(f\"{k:25s} {v['size']:6s} {v['weight']:4s}\")
"

# 4. View audio data
python3 -c "
import json
with open('eval/output/audio.json') as f:
    raw = f.read().strip()
    if raw.startswith('\"'): raw = json.loads(raw)
    d = json.loads(raw)
st = d['steps']
print(f\"Steps: {len(st)}  Tempo: {d['tempo']}\")
# Print table
print(f\"{'Step':>4} {'Sub':>8} {'Bass':>8} {'LoMid':>8} {'Mid':>8} {'HiMid':>8} {'High':>8} {'RMS':>6} {'Cent':>8}\")
for s in st:
    b = s['bands']
    print(f\"{s['step']:>4} {b['sub20']:>8} {b['bass60']:>8} {b['lowMid250']:>8} {b['mid500']:>8} {b['highMid2k']:>8} {b['high8k']:>8} {s['rms']:>6.3f} {s['centroid']:>8}\")
# Aggregate
cs = [s['centroid'] for s in st]
print(f\"\\nCentroid: {min(cs)}-{max(cs)} Hz (avg: {sum(cs)//len(cs)})\")
sub = [s['bands']['sub20'] for s in st]
hi = [s['bands']['highMid2k'] for s in st]
print(f\"Sub avg: {sum(sub)//len(sub)}  HiMid avg: {sum(hi)//len(hi)}  Ratio: {sum(sub)/max(sum(hi),1):.4f}\")
"
```

## What the pipeline does step by step

1. **Kills prior browser/vite instances**, starts fresh
2. **Opens the app** in agent-browser
3. **Clicks LAUNCH** (or eval fallback), waits for main UI
4. **Injects `visual.js`** — collects layout, typography, colors, density → `visual.json`
5. **Clicks PLAY** to start transport
6. **Injects `audio_setup.js`** — creates AnalyserNode on master output, starts `setInterval` capture loop
7. **Waits 8 seconds** for 32 steps to be captured (≥ 2 bars at any tempo 60-200 BPM)
8. **Reads `window.__GROOVEBOX_AUDIO_CAPTURE`** → `audio.json`
9. **Clicks STOP** to end playback
10. **Cleans up** — closes browser, kills vite

## Prerequisites

- `agent-browser` installed and in PATH
- Node.js with npm (for `npx vite`)
- The app must expose `window.__GROOVEBOX` (stores) and `window.__GROOVEBOX_AUDIO` (audio engine)

## Known issues

- CSS gradient backgrounds return `rgba(0,0,0,0)` from `getComputedStyle` — panel colors cannot be measured directly
- The audio capture `setInterval` timing is approximate (JS timer precision) — step alignment may drift slightly
- Step 0 of the FFT capture sometimes shows all zeros (race condition between capture start and first step)
- `bc` command not available in dev container — wait time is hardcoded at 8 seconds
