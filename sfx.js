// Tiny synthesized sound effects (WebAudio, no audio files). Muted state persists per browser.
window.Sfx = (() => {
  let ac = null, master = null;
  let muted = false;
  try { muted = localStorage.getItem("sotong:muted") === "1"; } catch {}
  function ctx() {
    if (muted) return null;
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .5; master.connect(ac.destination); } catch { return null; } }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }
  function tone(freq, start, dur, type = "square", vol = .15, slideTo = null) {
    const a = ctx(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + start;
    o.type = type; o.frequency.setValueAtTime(freq, t0); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + .02);
  }
  function noise(start, dur, vol = .2, from = 800, to = 3000, q = 1) {
    const a = ctx(); if (!a) return;
    const len = Math.ceil(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), t0 = a.currentTime + start;
    src.buffer = buf; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(from, t0); f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + dur * .2); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master); src.start(t0); src.stop(t0 + dur + .02);
  }
  const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51]; // C major pentatonic-ish
  return {
    get muted() { return muted; },
    setMuted(m) { muted = !!m; try { localStorage.setItem("sotong:muted", muted ? "1" : "0"); } catch {} if (muted && ac) ac.suspend(); },
    unlock() { ctx(); },
    click() { tone(880, 0, .05, "square", .06); },
    wrong() { tone(160, 0, .18, "sawtooth", .12, 110); tone(120, .06, .16, "square", .08, 90); },
    // tier 0 (ikan bilis) .. 5 (sotong emas): longer, higher arpeggio for rarer answers
    correct(tier) { const n = 2 + tier; for (let i = 0; i < n; i++) tone(NOTES[Math.min(7, i + tier)], i * .07, .16, "square", .1);
      if (tier >= 5) for (let i = 0; i < 6; i++) tone(NOTES[7] * (i % 2 ? 1.5 : 2), .5 + i * .05, .08, "triangle", .06); },
    miss() { tone(330, 0, .14, "triangle", .1, 260); tone(260, .14, .22, "triangle", .1, 200); },
    splash() { noise(0, .35, .18, 2500, 500, .7); },
    jet() { noise(0, .28, .14, 300, 1800, 1.2); tone(220, 0, .2, "sine", .05, 440); },
    tick(last) { tone(last ? 1320 : 990, 0, .04, "square", .05); },
    fanfare() { [0, 4, 7, 12, 7, 12, 16].forEach((st, i) => tone(523.25 * Math.pow(2, st / 12), i * .11, .2, "square", .1)); },
  };
})();
