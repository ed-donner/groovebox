/**
 * Groovebox Audio Evaluation — injected into running app via agent-browser eval.
 * Captures 2 full bars (32 steps) of: FFT per step, waveform peak per step,
 * per-channel RMS, and system health.
 */
(async function () {
  var r = {};

  /* ── system health ── */
  var ga = window.__GROOVEBOX_AUDIO;
  if (!ga || !ga.limiter) { r.error = 'no audio engine'; return JSON.stringify(r); }
  var ctx = ga.limiter.context;
  r.sampleRate = ctx.sampleRate;
  r.audioContextState = ctx.state;
  r.transportPlaying = window.__GROOVEBOX?.transport?.getState?.()?.isPlaying || false;
  r.currentTempo = window.__GROOVEBOX?.transport?.getState?.()?.tempo || 0;

  /* ── per-channel RMS (instant snap) ── */
  r.channels = {};
  var chNames = ['drum','bass','pads','lead'];
  chNames.forEach(function (name) {
    var ch = ga.channels[name];
    if (!ch) return;
    r.channels[name] = {
      volume: ch.volume?.value,
      mute: ch.mute,
    };
  });

  /* ── AnalyserNode on master output ── */
  var analyser = ctx.createAnalyser();
  analyser.fftSize = 4096;
  analyser.smoothingTimeConstant = 0.3;
  try { ga.limiter.connect(analyser); } catch(e) { r.error = 'cannot connect analyser: '+e.message; return JSON.stringify(r); }

  var freqBins = analyser.frequencyBinCount; // 2048
  var freqBuf = new Uint8Array(freqBins);
  var timeBuf = new Uint8Array(analyser.fftSize);

  var binHz = ctx.sampleRate / analyser.fftSize;

  /* Helper: sum energy in a frequency range */
  function bandEnergy(buf, loHz, hiHz) {
    var lo = Math.floor(loHz / binHz);
    var hi = Math.ceil(hiHz / binHz);
    lo = Math.max(0, lo); hi = Math.min(buf.length, hi);
    var sum = 0;
    for (var i = lo; i < hi; i++) sum += buf[i];
    return sum;
  }

  /* Helper: spectral centroid */
  function spectralCentroid(buf) {
    var num = 0, den = 0;
    for (var i = 0; i < buf.length; i++) {
      var hz = i * binHz;
      num += hz * buf[i];
      den += buf[i];
    }
    return den > 0 ? num / den : 0;
  }

  /* ── capture 32 steps (2 bars) ── */
  r.steps = [];
  var stepDurationMs = (60 / r.currentTempo) * 1000 / 4; // ms per 16th note
  stepDurationMs = Math.max(stepDurationMs, 50); // floor

  for (var step = 0; step < 32; step++) {
    await new Promise(function (resolve) { setTimeout(resolve, stepDurationMs); });
    analyser.getByteFrequencyData(freqBuf);
    analyser.getByteTimeDomainData(timeBuf);

    var bands = {
      sub20_60: bandEnergy(freqBuf, 20, 60),
      bass60_250: bandEnergy(freqBuf, 60, 250),
      lowMid250_500: bandEnergy(freqBuf, 250, 500),
      mid500_2k: bandEnergy(freqBuf, 500, 2000),
      highMid2k_8k: bandEnergy(freqBuf, 2000, 8000),
      high8k_20k: bandEnergy(freqBuf, 8000, 20000),
    };

    /* RMS from time domain */
    var rms = 0;
    for (var i = 0; i < timeBuf.length; i++) {
      var v = (timeBuf[i] - 128) / 128;
      rms += v * v;
    }
    rms = Math.sqrt(rms / timeBuf.length);

    var centroid = spectralCentroid(freqBuf);

    /* peak frequency (simplified: bin with max energy) */
    var maxIdx = 0, maxVal = 0;
    for (var i = 0; i < freqBuf.length; i++) { if (freqBuf[i] > maxVal) { maxVal = freqBuf[i]; maxIdx = i; } }
    var peakHz = maxIdx * binHz;

    r.steps.push({
      step: step,
      bands: bands,
      rms: Math.round(rms * 1000) / 1000,
      centroid: Math.round(centroid),
      peakHz: Math.round(peakHz),
    });
  }

  analyser.disconnect();

  return JSON.stringify(r, null, 0);
})();