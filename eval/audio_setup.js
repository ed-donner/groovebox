/**
 * Groovebox Audio Evaluation — Phase A: Setup.
 * Creates analyser, starts capture loop into global __GROOVEBOX_AUDIO_CAPTURE.
 */
(function () {
  var ga = window.__GROOVEBOX_AUDIO;
  if (!ga || !ga.limiter) return JSON.stringify({error:'no audio engine'});

  var ctx = ga.limiter.context;
  var analyser = ctx.createAnalyser();
  analyser.fftSize = 4096;
  analyser.smoothingTimeConstant = 0.2;

  try { ga.limiter.connect(analyser); } catch(e) { return JSON.stringify({error:'connect: '+e.message}); }

  var steps = [];
  var freqBuf = new Uint8Array(analyser.frequencyBinCount);
  var timeBuf = new Uint8Array(analyser.fftSize);
  var binHz = ctx.sampleRate / analyser.fftSize;

  function bandEnergy(buf, lo, hi) {
    var loI = Math.max(0, Math.floor(lo/binHz));
    var hiI = Math.min(buf.length, Math.ceil(hi/binHz));
    var s = 0; for (var i = loI; i < hiI; i++) s += buf[i]; return s;
  }

  var count = 0;
  var MAX = 32;
  var tempo = window.__GROOVEBOX?.transport?.getState?.()?.tempo || 120;
  var intervalMs = Math.max(60, (60/tempo)*1000/4);

  function capture() {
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
    for (var i = 0; i < timeBuf.length; i++) { var v = (timeBuf[i]-128)/128; rms += v*v; }
    rms = Math.sqrt(rms / timeBuf.length);

    var num = 0, den = 0;
    for (var i = 0; i < freqBuf.length; i++) { var hz = i*binHz; num += hz*freqBuf[i]; den += freqBuf[i]; }
    var centroid = den > 0 ? num/den : 0;

    var maxI = 0, maxV = 0;
    for (var i = 0; i < freqBuf.length; i++) { if (freqBuf[i] > maxV) { maxV = freqBuf[i]; maxI = i; } }
    var peakHz = maxI * binHz;

    steps.push({ step: count, bands: bands, rms: Math.round(rms*1000)/1000, centroid: Math.round(centroid), peakHz: Math.round(peakHz) });
    count++;

    if (count >= MAX) {
      clearInterval(timer);
      analyser.disconnect();
      window.__GROOVEBOX_AUDIO_CAPTURE = { sampleRate: ctx.sampleRate, state: ctx.state, tempo: tempo, steps: steps, complete: true };
    }
  }

  var timer = setInterval(capture, intervalMs);
  capture(); // immediate first

  return JSON.stringify({ started: true, intervalMs: intervalMs, maxSteps: MAX, tempo: tempo });
})();