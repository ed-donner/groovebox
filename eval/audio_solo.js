/**
 * Groovebox Audio Evaluation v3 — Per-instrument solo capture.
 * Mutes all except the target channel, captures 16 steps, reports presence.
 */
(function () {
  var ga = window.__GROOVEBOX_AUDIO;
  if (!ga || !ga.limiter) return JSON.stringify({ error: 'no audio engine' });

  var ctx = ga.limiter.context;
  var analyser = ctx.createAnalyser();
  analyser.fftSize = 4096;
  analyser.smoothingTimeConstant = 0.2;
  try { ga.limiter.connect(analyser); } catch (e) { return JSON.stringify({ error: 'connect: ' + e.message }); }

  var CHANNELS = ['drum', 'bass', 'pads', 'lead'];
  var allResults = {};
  var binHz = ctx.sampleRate / analyser.fftSize;
  var freqBuf = new Uint8Array(analyser.frequencyBinCount);
  var timeBuf = new Uint8Array(analyser.fftSize);
  var steps = [];
  var count = 0;
  var MAX = 144; // 4 channels x 32 samples + margin
  var STEPS_PER = 32; // 2x oversampling for timing tolerance

  var currentChan = 0;
  var startStep = 0;
  var tempo = window.__GROOVEBOX?.transport?.getState?.()?.tempo || 120;
  var intervalMs = Math.max(30, (60 / tempo) * 1000 / 8); /* 2x per step for reliable capture */

  function bandEnergy(buf, lo, hi) {
    var loI = Math.max(0, Math.floor(lo / binHz));
    var hiI = Math.min(buf.length, Math.ceil(hi / binHz));
    var s = 0;
    for (var i = loI; i < hiI; i++) s += buf[i];
    return Math.round(s);
  }

  function capture() {
    if (count >= MAX) {
      clearInterval(timer);
      analyser.disconnect();
      // unmute all
      CHANNELS.forEach(function (c) { if (ga.channels[c]) ga.channels[c].mute = false; });
      window.__GROOVEBOX_AUDIO_SOLO = allResults;
      return;
    }

    analyser.getByteFrequencyData(freqBuf);
    analyser.getByteTimeDomainData(timeBuf);

    var bands = {
      sub20: bandEnergy(freqBuf, 20, 60),
      bass60: bandEnergy(freqBuf, 60, 250),
      lowMid250: bandEnergy(freqBuf, 250, 500),
      mid500: bandEnergy(freqBuf, 500, 2000),
      highMid2k: bandEnergy(freqBuf, 2000, 8000),
      high8k: bandEnergy(freqBuf, 8000, 20000),
    };

    var rms = 0;
    for (var i = 0; i < timeBuf.length; i++) { var v = (timeBuf[i] - 128) / 128; rms += v * v; }
    rms = Math.sqrt(rms / timeBuf.length);

    var num = 0, den = 0;
    for (var i = 0; i < freqBuf.length; i++) { var hz = i * binHz; num += hz * freqBuf[i]; den += freqBuf[i]; }
    var centroid = den > 0 ? num / den : 0;

    var relStep = count - startStep;

    if (relStep >= STEPS_PER) {
      // switch to next channel
      var chanName = CHANNELS[currentChan];
      var raw = steps.slice(-STEPS_PER);
      // downsample 2x→1x: average pairs of consecutive samples
      var downsampled = [];
      for (var pi = 0; pi < 16; pi++) {
        var a = raw[pi * 2] || { bands: { sub20:0,bass60:0,lowMid250:0,mid500:0,highMid2k:0,high8k:0 }, rms:0, centroid:0 };
        var b = raw[pi * 2 + 1] || { bands: { sub20:0,bass60:0,lowMid250:0,mid500:0,highMid2k:0,high8k:0 }, rms:0, centroid:0 };
        var avgBands = {};
        for (var bk in a.bands) avgBands[bk] = Math.round((a.bands[bk] + b.bands[bk]) / 2);
        downsampled.push({
          step: pi,
          bands: avgBands,
          rms: Math.max(a.rms, b.rms),
          centroid: Math.round((a.centroid + b.centroid) / (a.centroid > 0 || b.centroid > 0 ? (a.centroid > 0 ? 1 : 0) + (b.centroid > 0 ? 1 : 0) : 1)),
        });
      }
      allResults[chanName] = {
        channel: chanName,
        steps: downsampled,
        stepsWithSound: downsampled.filter(function (s) { return s.rms > 0.03; }).length,
        stepsAboveNoise: downsampled.filter(function (s) { return s.rms > 0.06; }).length,
        avgRMS: Math.round(downsampled.reduce(function (a, s) { return a + s.rms; }, 0) / 16 * 1000) / 1000,
        avgCentroid: Math.round(downsampled.filter(function (s) { return s.centroid > 0; }).reduce(function (a, s) { return a + s.centroid; }, 0) / Math.max(1, downsampled.filter(function (s) { return s.centroid > 0; }).length)),
        minCentroid: Math.min.apply(null, downsampled.filter(function (s) { return s.centroid > 0; }).map(function (s) { return s.centroid; })),
        maxCentroid: Math.max.apply(null, downsampled.map(function (s) { return s.centroid; })),
        maxRms: Math.max.apply(null, downsampled.map(function (s) { return s.rms; })),
      };

      CHANNELS.forEach(function (c) { if (ga.channels[c]) ga.channels[c].mute = false; });

      currentChan++;
      if (currentChan >= CHANNELS.length) {
        clearInterval(timer);
        analyser.disconnect();
        window.__GROOVEBOX_AUDIO_SOLO = allResults;
        return;
      }

      // mute all except current
      CHANNELS.forEach(function (c) {
        if (ga.channels[c]) ga.channels[c].mute = c !== CHANNELS[currentChan];
      });

      startStep = count;
    }

    steps.push({
      step: relStep,
      channel: CHANNELS[currentChan],
      bands: bands,
      rms: Math.round(rms * 1000) / 1000,
      centroid: Math.round(centroid),
    });
    count++;
  }

  // start: mute all except first channel
  CHANNELS.forEach(function (c) {
    if (ga.channels[c]) ga.channels[c].mute = c !== CHANNELS[0];
  });
  startStep = 0;
  capture();
  var timer = setInterval(capture, intervalMs);

  return JSON.stringify({
    started: true,
    method: 'per-instrument-solo',
    intervalMs: intervalMs,
    tempo: tempo,
    channels: CHANNELS,
  });
})();