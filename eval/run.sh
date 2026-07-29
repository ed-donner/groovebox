#!/usr/bin/env bash
# Groovebox Evaluation Pipeline v3
# Measures: per-instrument solo, drum presence audit, visual at 1920x1080
set -uo pipefail

DIR="$(cd "$(dirname "$0")" && pwd)"
OUT="$DIR/output"
mkdir -p "$OUT"

PN='\033[0;32m✓\033[0m'; PF='\033[0;31m✗\033[0m'
banner() { printf "\n\033[1;36m━━━ %s ━━━\033[0m\n" "$1"; }
step()  { printf "  \033[1;33m→\033[0m %s\n" "$1"; }
ok()    { printf "  ${PN} %s\n" "$1"; }
bad()   { printf "  ${PF} %s\n" "$1"; }

cleanup() { agent-browser close --all 2>/dev/null || true; sleep 1; stop_vite; }
start_vite() {
  nohup npx vite --port 5173 > /tmp/eval-vite.log 2>&1 &
  for i in $(seq 1 30); do curl -s -o /dev/null http://localhost:5173 2>/dev/null && ok "Vite ready (${i}s)" && return 0; sleep 1; done
  bad "Vite did not start"; exit 1
}
stop_vite() { pkill -9 -f "vite" 2>/dev/null || true; }

get_ref() {
  local snap="$1" name="$2"
  echo "$snap" | grep -E "button \"${name}\"" | grep -oE '\[ref=e[0-9]+\]' | grep -oE 'e[0-9]+' | head -1
}

# ═══ PIPELINE ═══
banner "Groovebox Evaluation Pipeline v3 (1080p + Solo + Drum Audit)"
cleanup; start_vite

# ── Phase 1: Launch at 1080p ──
banner "Phase 1: Launch (1920x1080)"
agent-browser open http://localhost:5173 2>/dev/null; sleep 2
agent-browser set viewport 1920 1080 2>/dev/null; sleep 1
ok "Viewport set to 1920x1080"
S1=$(agent-browser snapshot 2>/dev/null)
LR=$(get_ref "$S1" "LAUNCH")
[ -n "$LR" ] && agent-browser click "@${LR}" 2>/dev/null && ok "Launched (ref @${LR})" || { agent-browser eval "document.querySelector('.startup-btn')?.click()" 2>/dev/null; ok "Launched (eval)"; }
sleep 4
agent-browser screenshot "$OUT/01-launched-1080p.png" 2>/dev/null && ok "Screenshot saved"

# ── Phase 2: Visual at 1080p ──
banner "Phase 2: Visual Data (1920x1080)"
VISUAL_JS=$(cat "$DIR/visual.js")
V=$(agent-browser eval "$VISUAL_JS" 2>/dev/null | tail -1)
echo "$V" > "$OUT/visual-1080p.json"
[ -s "$OUT/visual-1080p.json" ] && ok "Visual: $(wc -c < "$OUT/visual-1080p.json") bytes" || bad "Visual failed"

# ── Phase 3: Start playback ──
banner "Phase 3: Start Playback"
S2=$(agent-browser snapshot -i 2>/dev/null)
PR=$(get_ref "$S2" "▶")
[ -z "$PR" ] && PR=$(echo "$S2" | grep -oE 'button "▶"' | grep -oE '\[ref=e[0-9]+\]' | grep -oE 'e[0-9]+' | head -1)
[ -n "$PR" ] && agent-browser click "@${PR}" 2>/dev/null && ok "Playing (ref @${PR})" || { agent-browser eval "document.querySelector('.play-btn')?.click()" 2>/dev/null; ok "Playing (eval)"; }
sleep 1

# ── Phase 4: Drum Presence Audit ──
banner "Phase 4: Drum Presence Audit"
step "Injecting drum audit wrapper..."
DRUM_JS=$(cat "$DIR/audio_drums.js")
DR=$(agent-browser eval "$DRUM_JS" 2>/dev/null | tail -1)
echo "$DR" > "$OUT/drum_audit_setup.json"
step "Audit setup: $DR"
step "Waiting 8s for 2+ bars of drum data..."
sleep 8

step "Reading drum events..."
READ_DRUMS="JSON.stringify({events: __GROOVEBOX_DRUM_FLUSH ? __GROOVEBOX_DRUM_FLUSH() : (__GROOVEBOX_DRUM_FIRED || [])})"
DRUMS=$(agent-browser eval "$READ_DRUMS" 2>/dev/null | tail -1)
echo "$DRUMS" > "$OUT/drum_events.json"
ok "Drum events: $(wc -c < "$OUT/drum_events.json") bytes"

# ── Phase 5: Per-Instrument Solo Capture ──
banner "Phase 5: Solo Audio Capture (per instrument)"

# First stop and restart to get clean capture
step "Restarting playback for clean solo capture..."
# Stop, then restart for clean capture
  S3=$(agent-browser snapshot -i 2>/dev/null)
  SR=$(get_ref "$S3" "■")
  [ -n "$SR" ] && agent-browser click "@${SR}" 2>/dev/null
  sleep 1

  step "Restarting playback..."
  S4=$(agent-browser snapshot -i 2>/dev/null)
  PR2=$(get_ref "$S4" "▶")
  [ -n "$PR2" ] && agent-browser click "@${PR2}" 2>/dev/null || agent-browser eval "document.querySelector('.play-btn')?.click()" 2>/dev/null
  sleep 2

  step "Injecting solo capture agent..."
  SOLO_JS=$(cat "$DIR/audio_solo.js")
  SRES=$(agent-browser eval "$SOLO_JS" 2>/dev/null | tail -1)
  echo "$SRES" > "$OUT/solo_setup.json"
  step "Solo setup: $SRES"

  step "Capturing 4 solos (drum→bass→pads→lead, 2x oversampled) — waiting 25s..."
  sleep 25

step "Reading solo results..."
READ_SOLO="JSON.stringify(__GROOVEBOX_AUDIO_SOLO || {error:'no solo data'})"
SOLO=$(agent-browser eval "$READ_SOLO" 2>/dev/null | tail -1)
echo "$SOLO" > "$OUT/solo_audio.json"
ok "Solo audio: $(wc -c < "$OUT/solo_audio.json") bytes"

# ── Phase 6: Full Mix Capture ──
banner "Phase 6: Full Mix (legacy, for comparison)"

# Stop, restart
S5=$(agent-browser snapshot -i 2>/dev/null)
SR2=$(get_ref "$S5" "■")
[ -n "$SR2" ] && agent-browser click "@${SR2}" 2>/dev/null
sleep 1
S6=$(agent-browser snapshot -i 2>/dev/null)
PR3=$(get_ref "$S6" "▶")
[ -n "$PR3" ] && agent-browser click "@${PR3}" 2>/dev/null || agent-browser eval "document.querySelector('.play-btn')?.click()" 2>/dev/null
sleep 1

AUDIO_JS=$(cat "$DIR/audio_setup.js")
ARES=$(agent-browser eval "$AUDIO_JS" 2>/dev/null | tail -1)
echo "$ARES" > "$OUT/mix_setup.json"
sleep 8

READ_MIX="JSON.stringify(window.__GROOVEBOX_AUDIO_CAPTURE || {error:'no mix data'})"
MIX=$(agent-browser eval "$READ_MIX" 2>/dev/null | tail -1)
echo "$MIX" > "$OUT/mix_audio.json"
ok "Mix audio: $(wc -c < "$OUT/mix_audio.json") bytes"

# ── Phase 7: Analysis ──
banner "Phase 7: Analysis"

step "Parsing solo data..."
python3 -c "
import json, os

OUT = '$OUT'

def load(fn):
    with open(os.path.join(OUT, fn)) as f:
        raw = f.read().strip()
        if raw.startswith('\"'): raw = json.loads(raw)
        return json.loads(raw)

# === VISUAL at 1080p ===
try:
    v = load('visual-1080p.json')
    vp = v.get('viewport', {})
    print(f\"  VIEWPORT: {vp.get('w')}x{vp.get('h')}\")
    for u in v.get('units', []):
        ph = u.get('body_h', 1)
        uh = u.get('bodyUsedH', 0)
        fh = u.get('bodyFreeH', 0)
        pct = round((uh / max(ph, 1)) * 100)
        print(f\"  {u['name']:6s}  unit:{u['rect']['w']}x{u['rect']['h']}  body:{ph}px  used:{uh}px  free:{fh}px  fill={pct}%\")
except Exception as e:
    print(f'  visual error: {e}')

# === SOLO AUDIO ===
print()
try:
    solo = load('solo_audio.json')
    for chan, data in sorted(solo.items()):
        if isinstance(data, dict) and 'steps' in data:
            print(f\"  {chan:6s}  steps_with_sound={data['stepsWithSound']}/16  avg_rms={data['avgRMS']:5.3f}  max_rms={data['maxRms']:5.3f}  centroid={data['avgCentroid']}Hz  range={data.get('minCentroid',0)}-{data.get('maxCentroid',0)}\")
        else:
            print(f\"  {chan}: {data}\")
except Exception as e:
    print(f'  solo error: {e}')

# === DRUM EVENTS ===
print()
try:
    drums = load('drum_events.json')
    events = drums.get('events', [])
    if not events or len(events) == 0:
        print('  DRUM EVENTS: ZERO! No drum sounds fired at all.')
    else:
        print(f'  DRUM EVENTS: {len(events)} total')
        # Summary per step
        perStep = {}
        for e in events:
            s = e.get('step', -1)
            d = e.get('drum', '?')
            if s not in perStep: perStep[s] = []
            perStep[s].append(d)
        for s in sorted(perStep.keys()):
            print(f\"    step {s}: {', '.join(perStep[s])}\")
        # Summary per drum
        perDrum = {}
        for e in events:
            d = e.get('drum', '?')
            perDrum[d] = perDrum.get(d, 0) + 1
        print(f\"  Per-drum count: {json.dumps(perDrum)}\")

        missing = []
        for d in ['KICK', 'SNARE', 'HAT', 'CLAP']:
            if d not in perDrum:
                missing.append(d)
        if missing:
            print(f\"  NEVER FIRED: {', '.join(missing)}\")
except Exception as e:
    print(f'  drum events error: {e}')

# === PASS/FAIL ===
print()
try:
    solo_data = load('solo_audio.json')
    drum_chan = solo_data.get('drum', {})
    drum_steps_with = drum_chan.get('stepsWithSound', 0)
    drum_rms = drum_chan.get('avgRMS', 0)
    drum_events = load('drum_events.json').get('events', [])

    if drum_steps_with < 2:
        print('  FAIL: Drum channel produced < 2 active steps — no beat audible')
    elif drum_rms < 0.05:
        print('  FAIL: Drum RMS too low (' + str(drum_rms) + ') — kick inaudible')
    else:
        print('  OK: Drum channel has ' + str(drum_steps_with) + ' active steps, RMS=' + str(drum_rms))

    if len(drum_events) == 0:
        print('  FAIL: ZERO drum trigger events — nothing is firing triggerAttackRelease')
    else:
        perDrum = {}
        for e in drum_events: perDrum[e.get('drum', '?')] = perDrum.get(e.get('drum', '?'), 0) + 1
        for name in ['KICK', 'SNARE', 'HAT', 'CLAP']:
            if name not in perDrum:
                print('  FAIL: ' + name + ' never fired')
        if all(name in perDrum for name in ['KICK', 'SNARE', 'HAT', 'CLAP']):
            print('  OK: All 4 drum sounds present')

except Exception as e:
    print(f'  verdict error: {e}')
" 2>&1

# ── Cleanup ──
banner "Cleanup"
agent-browser close --all 2>/dev/null; ok "Browser closed"
stop_vite; ok "Vite stopped"

banner "Evaluation Complete"
echo ""
echo "  eval/output/visual-1080p.json  — visual metrics at 1920x1080"
echo "  eval/output/solo_audio.json     — per-instrument capture (drum/bass/pads/lead)"
echo "  eval/output/drum_events.json    — per-step drum sound audit"
echo "  eval/output/mix_audio.json      — full mix (legacy comparison)"
echo ""