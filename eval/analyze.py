import json

# === VISUAL ===
with open('eval/output/visual.json') as f:
    raw = f.read().strip()
    if raw.startswith('"'):
        raw = json.loads(raw)
    v = json.loads(raw)

print('=== VISUAL ===')
print("Viewport:", v.get('viewport'))

for u in v.get('units', []):
    ph = u.get('body_h', 1)
    uh = u.get('bodyUsedH', 0)
    fh = u.get('bodyFreeH', 0)
    pct = round((uh / max(ph, 1)) * 100)
    print(f"  {u['name']:6s}  total:{ph}px  used:{uh}px  free:{fh}px  fill={pct}%")

print()
print('Typography:')
for k, val in sorted(v.get('typography', {}).items()):
    if isinstance(val, dict):
        print(f"  {k:25s}  size:{val['size']:>6s}  weight:{val['weight']:>4s}  color:{val.get('color', '?')}")

computed = v.get('colorPalette', {}).get('computed', {})
print(f'\nComputed bgs: {len(computed)}')
for k, val in list(computed.items())[:10]:
    bg = val.get('bg', '?')[:35]
    color = val.get('color', '?')
    bdr = val.get('border', '?')[:20]
    print(f"  {k:20s} bg={bg:35s} color={color} border={bdr}")

print()
print('Decorations:', v.get('decorations'))

# === AUDIO ===
with open('eval/output/audio.json') as f:
    raw = f.read().strip()
    if raw.startswith('"'):
        raw = json.loads(raw)
    a = json.loads(raw)

print()
print('=== AUDIO ===')
st = a.get('steps', [])
print(f"Steps: {len(st)}  Tempo: {a.get('tempo')}")

print(f"{'Step':>4} {'Sub':>8} {'Bass':>8} {'LoMid':>8} {'Mid':>8} {'HiMid':>8} {'High':>8} {'RMS':>6} {'Cent':>8} {'Peak':>6}")
for s in st:
    b = s['bands']
    print(f"{s['step']:>4} {b['sub20']:>8} {b['bass60']:>8} {b['lowMid250']:>8} {b['mid500']:>8} {b['highMid2k']:>8} {b['high8k']:>8} {s['rms']:>6.3f} {s['centroid']:>8} {s.get('peakHz', 0):>6}")

cs = [s['centroid'] for s in st if s['centroid'] > 0]
print(f"\nCentroid: {min(cs)}-{max(cs)} Hz (avg: {sum(cs)//len(cs)})")

sub = [s['bands']['sub20'] for s in st]
hi = [s['bands']['highMid2k'] for s in st]
bass = [s['bands']['bass60'] for s in st]
print(f"Sub avg: {sum(sub)//max(len(sub),1)}  max: {max(sub)}")
print(f"Bass avg: {sum(bass)//max(len(bass),1)}  max: {max(bass)}")
print(f"HiMid avg: {sum(hi)//max(len(hi),1)}  max: {max(hi)}")
print(f"Sub/HiMid ratio: {sum(sub)/max(sum(hi), 1):.4f}")

rms_vals = [s['rms'] for s in st if s['rms'] > 0]
print(f"RMS range: {min(rms_vals):.3f}-{max(rms_vals):.3f}  var: {max(rms_vals)-min(rms_vals):.3f}")

kicks = [s for s in st if s['step'] % 4 == 0 and s['centroid'] > 0]
snares = [s for s in st if s['step'] % 4 == 2 and s['centroid'] > 0]
hats = [s for s in st if s['step'] % 4 == 1 and s['centroid'] > 0]
if kicks: print(f"Kick centroid avg: {sum(c['centroid'] for c in kicks)//len(kicks)} Hz")
if snares: print(f"Snare centroid avg: {sum(c['centroid'] for c in snares)//len(snares)} Hz")
if hats: print(f"Hat centroid avg: {sum(c['centroid'] for c in hats)//len(hats)} Hz")
