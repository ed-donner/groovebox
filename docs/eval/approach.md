# Groovebox Evaluation Approach

## Principles

1. **No automated scoring.** Raw numbers, not opinions. Scores like "10/10" are meaningless without objective criteria.
2. **Two separate domains.** Visual and audio are evaluated independently with different tools.
3. **User-observable validation.** Every finding must be cross-checked: does the data match what a human would see/hear?
4. **Reproducible.** Single command: `bash eval/run.sh`. Outputs deterministic JSON files.

## Visual Evaluation

### Data collected (via `agent-browser eval`)

| Metric | Method | What it reveals |
|--------|--------|-----------------|
| Layout geometry | `getBoundingClientRect()` on every major element (app, header, transport-bar, unit-grid, all 4 units, sequencer, controls) | Element sizes, positions, aspect ratios, spacing |
| Unit composition | Per-unit: header height, body height, sequencer height, control row height, used vs free vertical space | Content density — is it crowded or empty? |
| Step pad dimensions | First `.step` element width/height | Are pads appropriately sized? |
| Typography hierarchy | `getComputedStyle` on 11 text elements: size, weight, family, color, text-transform, letter-spacing | Is there a clear visual hierarchy? Are labels readable? |
| Color palette | `getComputedStyle` on 15 key elements: backgroundColor, color, borderColor, boxShadow, borderRadius | Color diversity, contrast, depth cues |
| Decorations | Count elements with boxShadow, borders, border-radius | Indicator of visual polish (shadows, bevels, rounded corners) |
| Density per unit | (used area / total area) × 100 | Percentage fill — higher = busier, lower = emptier |

### Known limitation
`getComputedStyle` returns `rgba(0,0,0,0)` for elements with CSS gradient backgrounds. This means panel color differentiation cannot be measured directly — only borders, shadows, and text colors reveal the visual structure.

## Audio Evaluation

### Data collected (via `agent-browser eval` into `window.__GROOVEBOX_AUDIO_CAPTURE`)

| Metric | Method | What it reveals |
|--------|--------|-----------------|
| System health | AudioContext state, sample rate, transport playing state, tempo | Is audio actually running? |
| Per-channel state | Volume value, mute state for drum/bass/pads/lead channels | Which channels are active? |
| 32-step FFT | `AnalyserNode` with fftSize=4096, smoothingConstant=0.2, tapped on master limiter output. `getByteFrequencyData()` every step. 6 frequency bands: sub 20-60Hz, bass 60-250, low-mid 250-500, mid 500-2000, high-mid 2000-8000, high 8000-20000. Raw energy sums (not normalized). | Where does the energy live? Kick should dominate sub/bass, hat should dominate high. |
| Per-step RMS | `getByteTimeDomainData()` — root-mean-square amplitude of waveform | Dynamic range. Flat RMS = no groove accents. |
| Spectral centroid | Weighted mean frequency = Σ(hz × energy) / Σ(energy) | Single number for "brightness." Kick should be 100-300Hz. Hat should be 6000-10000Hz. If centroid never drops below 4000Hz across all 32 steps → everything sounds bright/thin. |
| Peak frequency | Frequency bin with maximum energy | What single frequency is loudest? Confirms if fundamentals exist even if buried. |

### Capture process
1. Inject `audio_setup.js` which creates AnalyserNode → limiter output, starts `setInterval` capture loop
2. Wait 8 seconds (≥ 2 bars at any tempo 60-200 BPM)
3. Read `window.__GROOVEBOX_AUDIO_CAPTURE` — 32 step objects with bands, RMS, centroid, peakHz

## Analysis approach

After running the pipeline, the raw JSON files are analyzed with Python scripts (or manual reading) to extract:

**Visual:**
- Content density per unit (percentage)
- Typography size range and distribution
- Number of distinct colors
- Presence/absence of visual depth cues

**Audio:**
- Centroid range across 32 steps (narrow = same timbre, wide = varied instruments)
- Sub-bass as percentage of total energy
- RMS variance (dynamic range)
- Step-by-step centroid pattern (does centroid drop on kick steps? stay high on hat steps?)

## How to run

```bash
# Build the app first
npx tsc -b && npx vite build

# Run evaluation
bash eval/run.sh

# Analyze results
python3 -c "
import json
# See docs/eval/pipeline.md for full analysis scripts
"
```

## Output files

| File | Contents |
|------|----------|
| `eval/output/visual.json` | Layout, typo, colors, density |
| `eval/output/audio.json` | 32-step FFT, RMS, centroid, peakHz |
| `eval/output/audio_setup_result.json` | Confirmation capture started (tempo, interval) |
| `eval/output/01-launched.png` | Screenshot after launch |
| `eval/output/02-playing.png` | Screenshot during playback |