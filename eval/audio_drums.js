/**
 * Groovebox Drum Presence Audit — wraps drum synth triggerAttackRelease
 * to record exactly which drum sounds fire at which steps.
 */
(function () {
  var ga = window.__GROOVEBOX_AUDIO;
  if (!ga || !ga.synths) return JSON.stringify({ error: 'no synths' });

  var fired = [];
  var DRUM_KEYS = ['kick', 'kickNoise', 'snare', 'hat', 'clap'];
  var DRUM_LABELS = { kick: 'KICK', kickNoise: 'CLICK', snare: 'SNARE', hat: 'HAT', clap: 'CLAP' };

  DRUM_KEYS.forEach(function (key) {
    var synth = ga.synths[key];
    if (!synth || !synth.triggerAttackRelease) return;
    var orig = synth.triggerAttackRelease.bind(synth);
    synth.triggerAttackRelease = function () {
      var step = (window.__GROOVEBOX || {}).transport?.getState?.()?.currentStep ?? -1;
      var args = Array.prototype.slice.call(arguments);
      fired.push({
        drum: DRUM_LABELS[key] || key,
        step: step,
        time: Date.now(),
        note: args[0],
        duration: args[1],
        velocity: args[3],
      });
      return orig.apply(null, args);
    };
  });

  window.__GROOVEBOX_DRUM_FIRED = fired;
  window.__GROOVEBOX_DRUM_FLUSH = function () {
    var result = fired.slice();
    fired.length = 0;
    return result;
  };

  return JSON.stringify({ audited: DRUM_KEYS.filter(function (k) { return ga.synths[k]; }), method: 'triggerAttackRelease-wrapping' });
})();