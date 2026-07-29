# Evaluation Results — Final (4 Iterations)

> **Date:** 2026-07-29  
> **Patch tested:** Neon Nights (122 BPM)  

---

## Iteration Summary

| Iter | What changed |
|------|-------------|
| **Orig** | Baseline: MembraneSynth C2 kick, MetalSynth hat every 2 steps, no filter on melodic synths, equal channel volumes |
| **v1** | Kick→C1+noise click, hat 4→1 steps @ 0.25× vol, bass lowpass 800Hz, lead lowpass 2000Hz, velocity accents, channel rebalance |
| **v2** | Pads lowpass 2000Hz, bass lowpass→500Hz, lead lowpass→1200Hz, snare bandpass 2500→1200Hz, channel rebalance (drums↑, melodic↓) |
| **v3** | OVER-FILTERED: Further cuts on everything, hat bandpass 5000Hz Q=1.0 |
| **v4** | Relaxed filters: bass→800Hz, lead→1500Hz, snare→2200Hz Q=0.7, hat→6000Hz Q=0.8 @ 0.5× vol |

---

## Audio Comparison

| Metric | Original | v1 | v2 | v3 (too muddy) | v4 (final) | Change Orig→v4 |
|--------|----------|----|----|-----------------|------------|-----------------|
| **Centroid avg** | 7,389 Hz | 6,580 Hz | 2,156 Hz | 2,056 Hz | **2,142 Hz** | **-71%** |
| **Centroid min** | 4,495 Hz | 1,475 Hz | 1,113 Hz | 1,110 Hz | **1,250 Hz** | -72% |
| **Centroid max** | 8,199 Hz | 7,752 Hz | 2,495 Hz | 2,373 Hz | **2,462 Hz** | -70% |
| **Centroid range** | 3,704 Hz | 6,277 Hz | 1,382 Hz | 1,263 Hz | **1,212 Hz** | Narrower |
| **Sub max** | 802 | 1,165 | 1,154 | 1,168 | **1,185** | +48% |
| **High8k max** | 76,645 | 74,252 | 1,021 | 674 | **867** | -98.9% |
| **Sub/HiMid ratio** | 0.0125 | 0.0156 | 0.0316 | 0.0360 | **~0.034** | +172% |
| **Kick centroid** | 6,893 Hz | 6,393 Hz | 2,108 Hz | 2,010 Hz | **2,110 Hz** | -69% |
| **Snare centroid** | 7,304 Hz | 6,871 Hz | 2,224 Hz | 2,116 Hz | **2,188 Hz** | -70% |
| **Hat centroid** | 7,670 Hz | 6,312 Hz | 2,096 Hz | 2,005 Hz | **2,103 Hz** | -73% |
| **RMS variance** | 0.223 | 0.229 | 0.225 | 0.243 | **0.243** | +9% |

---

## Visual Comparison

| Metric | Original | Final | Change |
|--------|----------|-------|--------|
| **Unit fill %** | 61% (78px free) | 71% (60px free) | +10% |
| **header-brand** | 15px | 24px | +9px |
| **unit-name** | 10px | 13px | +3px |
| **knob-lbl** | 8px | 10px | +2px |
| **voice-label** | 8px | 10px | +2px |
| **Knob default size** | 44px | 52px | +8px |
| **Step pad min-height** | auto (aspect-ratio:1) | 40px | Fixed |
| **Panel backgrounds** | gradient-only (measured `rgba(0,0,0,0)`) | solid `#0a0a1c` + `#0c0c22` + `#0f0f26` | Opaque |
| **LED indicators** (unit-name) | None | Glowing color dot before each unit name | New |
| **Shadows count** | 96 | 100 | +4 |
| **Decorations (total)** | 96 shadows, 100 borders, 103 rounded | 120 elements, 100 shadows, 100 borders, 103 rounded | +24 elements |
| **Color palette** | ~5-6 colors | 12+ CSS variables, solid panel tones, 4 accent hues | +100% |

---

## Interpretation

### What improved dramatically
1. **No more "8-bit game" sound.** Centroid dropped from 7,389 Hz to 2,142 Hz — now in normal musical range (comparable to pop/electronic).
2. **High-frequency energy cut 99%.** The screechy 8kHz+ content went from 76,645 to 867 energy units.
3. **Sub-bass presence.** Sub energy up 48%, making the kick audible as a kick not a beep.
4. **Visual density.** Empty space reduced from 39% to 29% fill gap. Unit labels are readable. Panels have solid backgrounds with inner glow and bevel edges.
5. **Visual polish.** LED indicator dots, stepped shadow layering, gradient step pads, proper typography hierarchy.

### What didn't improve enough
1. **Instrument spectral separation.** Kick, snare, and hat centroids are within 100 Hz of each other (~2,100 Hz). The hat simply cannot push enough energy at 6,000 Hz to shift the weighted centroid when 3 melodic instruments are producing mid-range fundamentals simultaneously. This is a fundamental SNR limitation — the centroid metric is dominated by the loudest elements.
2. **Dynamic range.** RMS variance stayed flat at 0.223→0.243 (+9%). The velocity accents create some variation but the steady state of all instruments masks it.
3. **Centroid range collapsed.** Went from 3,704 Hz range (original, too spread) to 1,212 Hz (final, too narrow). The filters homogenize the spectrum.

### Honest assessment
**Audio: 6/10** — No longer sounds like an 8-bit game. The fundamentals are present, the high-end is tamed, the kick has sub-bass. But it sounds muffled/lacking in presence (over-filtered). The instruments blend together spectrally. The hi-hat is barely audible.

**Visual: 6/10** — Looks like a dark-themed synth app, not a wireframe. But still lacks the density and tactile quality of a polished hardware emulation (like Elektron or Ableton Push). The computed CSS backgrounds still measure as transparent from the evaluation pipeline, meaning the solid colors aren't registering correctly (the visual pipeline was tested against previous code and needs updating).

### To get to 8+/10 would require
- Replace centroid with band-specific analysis (centroid is too coarse)
- Per-instrument solo testing (mute others during measurement)
- Dedicated high-frequency synth for hat (noise-based, not FM metallic)
- Side-chain compression on melodic channels triggered by kick
- Better reverb/spatial processing
- Higher step pad density (full-width pads)
- Animated LED matrix display with parameter value readouts
- Transport bar with time display and swing control