/**
 * Groovebox Visual Evaluation — injected into running app via agent-browser eval
 * Collects comprehensive visual metrics as JSON for offline analysis.
 */
(function () {
  var r = {};

  /* ── viewport ── */
  r.viewport = { w: window.innerWidth, h: window.innerHeight };

  /* ── layout skeleton ── */
  r.layout = {};
  ['.app', '.header', '.transport-bar', '.unit-grid'].forEach(function (sel) {
    var el = document.querySelector(sel);
    if (!el) return;
    var b = el.getBoundingClientRect();
    var s = getComputedStyle(el);
    r.layout[sel.replace('.', '')] = {
      x: Math.round(b.x),
      y: Math.round(b.y),
      w: Math.round(b.width),
      h: Math.round(b.height),
      padding: s.padding,
      gap: s.gap,
      display: s.display,
    };
  });

  /* ── each unit's internal geometry ── */
  r.units = [];
  document.querySelectorAll('.unit').forEach(function (u, i) {
    var name = (u.querySelector('.unit-name')?.textContent || 'unit-' + i).trim();
    var head = u.querySelector('.unit-head');
    var body = u.querySelector('.unit-body');
    var seq = u.querySelector('.seq-grid');
    var controls = u.querySelector('.controls-row');
    var headB = head?.getBoundingClientRect();
    var bodyB = body?.getBoundingClientRect();
    var seqB = seq?.getBoundingClientRect();
    var unitB = u.getBoundingClientRect();

var unitInfo = {
      name: name,
      rect: { x: Math.round(unitB.x), y: Math.round(unitB.y), w: Math.round(unitB.width), h: Math.round(unitB.height) },
      header_h: headB ? Math.round(headB.height) : 0,
      body_h: bodyB ? Math.round(bodyB.height) : 0,
      sequencer_h: seqB ? Math.round(seqB.height) : 0,
      stepCount: u.querySelectorAll('.step').length,
      stepsOn: u.querySelectorAll('.step.on').length,
      knobCount: u.querySelectorAll('.knob-wrap').length,
      bodyRect: bodyB ? { x: Math.round(bodyB.x), y: Math.round(bodyB.y), w: Math.round(bodyB.width), h: Math.round(bodyB.height) } : null,
      bodyUsedH: (seqB ? Math.round(seqB.height): 0) +
                 (controls ? Math.round(controls.getBoundingClientRect().height): 0) +
                 (u.querySelector('.voice-label') ? Math.round(u.querySelector('.voice-label').getBoundingClientRect().height): 0),
      bodyFreeH: bodyB ? (Math.round(bodyB.height) - ((seqB ? Math.round(seqB.height): 0) +
                        (controls ? Math.round(controls.getBoundingClientRect().height): 0) +
                        (u.querySelector('.voice-label') ? Math.round(u.querySelector('.voice-label').getBoundingClientRect().height): 0))) : 0,
    };

    /* For drums: also measure drum lane grids inside the body */
    if (name === 'DRUMS') {
      var drumLanesH = 0;
      var laneGrids = u.querySelectorAll('.unit-body > div > div[style*="grid"]'); /* inner grid of DrumLane */
      laneGrids.forEach(function (g) { drumLanesH += Math.round(g.getBoundingClientRect().height); });
      unitInfo.bodyUsedH += drumLanesH;
      unitInfo.bodyFreeH = Math.max(0, (unitInfo.bodyFreeH || 0) - drumLanesH);
    }
    r.units.push(unitInfo);
  });

  /* ── step pad sizes ── */
  var firstStep = document.querySelector('.step');
  if (firstStep) {
    var sb = firstStep.getBoundingClientRect();
    r.stepPadSize = { w: Math.round(sb.width), h: Math.round(sb.height), aspect: (sb.width/sb.height).toFixed(2) };
  }

  /* ── typography hierarchy ── */
  r.typography = {};
  var textSelectors = ['.header-brand', '.unit-name', '.patch-tab', '.knob-lbl', '.voice-label', '.step-label', '.step-num', '.tempo-value', '.play-btn', '.transport-label', '.transport-bpm'];
  textSelectors.forEach(function (sel) {
    var el = document.querySelector(sel);
    if (!el) { r.typography[sel] = 'missing'; return; }
    var s = getComputedStyle(el);
    r.typography[sel] = {
      size: s.fontSize,
      weight: s.fontWeight,
      family: s.fontFamily.split(',')[0].replace(/"/g, ''),
      color: s.color,
      textTransform: s.textTransform,
      letterSpacing: s.letterSpacing,
    };
  });
  /* Collect all unique font sizes */
  var allSizes = new Set();
  document.querySelectorAll('*').forEach(function (el) { allSizes.add(getComputedStyle(el).fontSize); });
  r.typography.allSizes = Array.from(allSizes).sort(function (a, b) { return parseFloat(a) - parseFloat(b); });

  /* ── color palette ── */
  r.colors = {};
  var colorSelectors = { 'body': 'body', '.header': '.header', '.transport-bar': '.transport-bar', '.unit': '.unit', '.unit-head': '.unit-head', '.step.off': '.step:not(.on)', '.step.on.drums': '.step.on.drums', '.step.on.bass': '.step.on.bass', '.step.on.pads': '.step.on.pads', '.step.on.lead': '.step.on.lead', '.knob-ring': '.knob-ring', '.play-btn': '.play-btn', '.patch-tab.active': '.patch-tab.active', '.patch-tab': '.patch-tab:not(.active)', '.mute-btn': '.mute-btn' };
  Object.entries(colorSelectors).forEach(function (e) {
    var el = document.querySelector(e[1]);
    if (!el) { r.colors[e[0]] = 'missing'; return; }
    var s = getComputedStyle(el);
    r.colors[e[0]] = { bg: s.backgroundColor, color: s.color, border: s.border, borderColor: s.borderColor, boxShadow: s.boxShadow, borderRadius: s.borderRadius };
  });

  /* ── visual decoration presence ── */
  r.decorations = {
    elementsWithShadow: document.querySelectorAll('[style], .unit, .header, .transport-bar, .knob-ring, .step').length,
    count_shadows: 0,
    count_borders: 0,
    count_rounded: 0,
    hasGradientText: !!document.querySelector('style')?.textContent?.includes('gradient'),
  };
  document.querySelectorAll('.unit, .header, .transport-bar, .knob-ring, .step, .play-btn, .patch-tab, .mute-btn').forEach(function (el) {
    var s = getComputedStyle(el);
    if (s.boxShadow && s.boxShadow !== 'none') r.decorations.count_shadows++;
    if (s.borderWidth !== '0px' && s.borderStyle !== 'none') r.decorations.count_borders++;
    if (parseFloat(s.borderRadius) > 0) r.decorations.count_rounded++;
  });

  /* ── content density per unit ── */
  r.density = r.units.map(function (u) {
    var totalArea = u.rect.w * u.rect.h;
    var usedArea = (u.bodyUsedH || 0) * u.rect.w + (u.header_h || 0) * u.rect.w;
    return { name: u.name, totalPx: totalArea, usedPx_est: usedArea, fillPct: totalArea > 0 ? Math.round(usedArea / totalArea * 100) : 0 };
  });

  /* ── output ── */
  return JSON.stringify(r, null, 0);
})();