'use strict';
// Every sound is synthesised, so there are no audio files. Each one is layered (body, crack, air) and slightly different every time.
const Sfx = (() => {
  let ac, sfx, mus, echo, noise, wind, step = 0, wait = 0, mode = '', birdT = 4; const strings = new Map();
  const S = { on: true, music: true }, vary = (x, k = 0.1) => x * (1 - k + Math.random() * 2 * k), far = d => Math.pow(Math.max(0, 1 - (d || 0) / 1000), 1.5);
  S.start = ctx => {
    if (ac && !ctx) { if (ac.state === 'suspended') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!ctx && !C) return;
    ac = ctx || new C(); strings.clear(); const squash = ac.createDynamicsCompressor(); squash.threshold.value = -16; squash.ratio.value = 5; squash.attack.value = 0.002; squash.release.value = 0.16; const out = ac.createGain(); out.gain.value = 0.75; squash.connect(out).connect(ac.destination);
    sfx = ac.createGain(); sfx.gain.value = 1.7; sfx.connect(squash); mus = ac.createGain(); mus.gain.value = 0.34; mus.connect(squash);
    const n = ac.sampleRate; noise = ac.createBuffer(1, n * 2, n); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const room = ac.createBuffer(2, n * 1.3, n); for (let c = 0; c < 2; c++) { const r = room.getChannelData(c); let l = 0; for (let i = 0; i < r.length; i++) { l += (Math.random() * 2 - 1 - l) * 0.3; r[i] = l * Math.pow(1 - i / r.length, 3.2); } }
    echo = ac.createConvolver(); echo.buffer = room; const wet = ac.createGain(); wet.gain.value = 0.5; echo.connect(wet).connect(squash);
    const w = ac.createBufferSource(), f = ac.createBiquadFilter(); wind = ac.createGain(); wind.gain.value = 0; w.buffer = noise; w.loop = true; f.type = 'lowpass'; f.frequency.value = 320; w.connect(f).connect(wind).connect(sfx); w.start();
  };
  function voice(vol, len, at, o) { const t = ac.currentTime + (at || 0), g = ac.createGain(), a = o.soft || 0.002; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(0, t + a, len / 3.6); g.connect(o.bus || sfx); if (o.echo) { const e = ac.createGain(); e.gain.value = o.echo; g.connect(e).connect(echo); } return { t, g }; }
  const off = () => !ac || !S.on;
  function tone(f, len, vol, o = {}) { if (off() || vol < 0.002) return; const { t, g } = voice(vol, len, o.at, o), s = ac.createOscillator(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || len)); if (o.vib) { const l = ac.createOscillator(), k = ac.createGain(); l.frequency.value = 5.5; k.gain.value = f * o.vib; l.connect(k).connect(s.frequency); l.start(t); l.stop(t + len * 1.6); } s.connect(g); s.start(t); s.stop(t + len * 1.6 + 0.03); }
  function air(len, vol, f, o = {}) { if (off() || vol < 0.002) return; const { t, g } = voice(vol, len, o.at, o), s = ac.createBufferSource(), q = ac.createBiquadFilter(); s.buffer = noise; q.type = o.type || 'lowpass'; q.Q.value = o.q || 0.7; q.frequency.setValueAtTime(f, t); if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + len); s.connect(q).connect(g); s.start(t, Math.random() * 0.5); s.stop(t + len * 1.6 + 0.03); }
  const wood = (f, vol, o = {}) => [[1, 0.07, 1], [2.71, 0.04, 0.5], [5.1, 0.02, 0.3]].forEach(([m, l, a]) => tone(f * m, l * (o.long || 1), vol * a, o));
  function string(f, vol, o = {}) { // a plucked string (Karplus-Strong)
    if (off()) return; const n = ac.sampleRate; if (!strings.has(f)) { const N = Math.round(n / f), b = ac.createBuffer(1, n * 1.4, n), d = b.getChannelData(0); let l = 0; for (let i = 0; i < N; i++) { l += (Math.random() * 2 - 1 - l) * 0.55; d[i] = l; } for (let i = N; i < d.length; i++) d[i] = (d[i - N] + d[i - N + 1]) * 0.498; strings.set(f, b); }
    const { t, g } = voice(vol, o.len || 1.3, o.at, { echo: 0.35, ...o }), s = ac.createBufferSource(); s.buffer = strings.get(f); s.connect(g); s.start(t);
  }
  const snare = (vol, at = 0) => { air(0.1, vol, 1900, { type: 'bandpass', q: 0.5, at, bus: mus, echo: 0.25 }); tone(195, 0.07, vol * 0.7, { to: 150, at, bus: mus }); }, bass = (vol, at = 0) => { tone(92, 0.32, vol, { to: 46, glide: 0.12, at, bus: mus, echo: 0.3 }); air(0.03, vol * 0.35, 500, { at, bus: mus }); };
  const fife = (f, len, vol, at = 0) => { tone(f, len, vol, { soft: 0.03, vib: 0.006, at, bus: mus, echo: 0.6 }); tone(f * 2, len, vol * 0.18, { soft: 0.03, at, bus: mus }); air(len * 0.8, vol * 0.25, f * 1.5, { type: 'bandpass', q: 3, soft: 0.02, at, bus: mus }); };
  Object.assign(S, {
    punch: d => { const v = far(d); tone(vary(150), 0.17, 1.1 * v, { to: 52, glide: 0.09, echo: 0.12 }); air(0.07, 1.3 * v, vary(1100)); air(0.035, 0.9 * v, vary(2400), { type: 'bandpass' }); },
    slam: d => { const v = far(d); tone(vary(115), 0.34, 1.5 * v, { to: 36, glide: 0.16, echo: 0.3 }); air(0.14, 1.6 * v, vary(850), { echo: 0.3 }); wood(vary(210), 0.3 * v, { at: 0.012 }); air(0.03, 0.5 * v, 3000, { type: 'bandpass' }); },
    block: () => { wood(vary(460), 0.42, { long: 1.5, echo: 0.2 }); wood(vary(720), 0.2, { at: 0.018 }); air(0.05, 0.3, 1500, { type: 'bandpass' }); },
    swing: () => air(vary(0.15), 0.5, vary(500), { type: 'bandpass', q: 1.2, to: 1700, soft: 0.05 }),
    dodge: () => { air(0.24, 0.6, 1300, { type: 'bandpass', to: 380, soft: 0.04 }); air(0.1, 0.12, 500, { at: 0.17 }); },
    warn: d => { const v = far(d); air(0.24, 0.55 * v, 350, { type: 'bandpass', q: 1.5, to: 1500, soft: 0.16 }); wood(330, 0.16 * v); },
    slip: () => { air(0.6, 0.22, 2400, { type: 'bandpass', to: 300, soft: 0.03, echo: 0.8 }); tone(70, 0.6, 0.45, { to: 42, soft: 0.05 }); string(587, 0.3); string(880, 0.2, { at: 0.05 }); },
    knife: d => { const v = far(d); air(0.09, 0.3 * v, 5200, { type: 'bandpass', q: 2, to: 2600 }); tone(vary(130), 0.14, 0.8 * v, { to: 55 }); air(0.08, 1 * v, 800, { at: 0.02 }); },
    musket: d => { const v = far(d) * 0.5; air(0.05, 0.3 * v, 5000, { type: 'highpass' }); air(0.035, 1.3 * v, 7000, { at: 0.045 }); air(0.6, 1.1 * v, 3800, { to: 160, at: 0.045, echo: 0.9 }); tone(125, 0.36, 1.1 * v, { to: 32, glide: 0.2, at: 0.045 }); },
    boom: d => { const v = far((d || 0) * 0.6) * 0.6; air(0.05, 1.4 * v, 6000); air(1.7, 1.5 * v, 1600, { to: 70, echo: 1 }); tone(78, 1.1, 1.4 * v, { to: 22, glide: 0.6 }); for (let i = 0; i < 6; i++) wood(vary(420, 0.5), 0.14 * v, { at: 0.25 + Math.random() * 0.8 }); },
    chime: f => { string(f, 0.8, { len: 1.6 }); tone(f, 1.4, 0.12, { echo: 0.5 }); tone(f * 2.76, 0.5, 0.05); },
    click: () => wood(vary(620), 0.28), ram: () => { air(0.17, 0.16, 1500, { type: 'bandpass', q: 3, to: 2700, soft: 0.04 }); wood(1250, 0.05, { at: 0.15 }); }, ready: () => { wood(1500, 0.14); wood(980, 0.2, { at: 0.09 }); air(0.02, 0.2, 4200, { type: 'bandpass', at: 0.09 }); },
    clop: k => { tone(vary(k ? 175 : 145), 0.07, 0.34, { to: 75 }); air(0.05, 0.4, vary(k ? 800 : 620), { type: 'bandpass', q: 1.2 }); },
    neigh: () => { for (let i = 0; i < 9; i++) air(0.06, 0.8 * (1 - i / 11), vary(720 - i * 30), { type: 'bandpass', q: 1.6, at: i * 0.042, soft: 0.012 }); }, // a snort
    whistle: () => { tone(1250, 0.2, 0.15, { to: 1900, soft: 0.03, echo: 0.6 }); tone(1900, 0.32, 0.15, { to: 1350, soft: 0.02, at: 0.22, echo: 0.6 }); air(0.5, 0.03, 2200, { type: 'bandpass', soft: 0.05 }); },
    pig: () => { for (const at of [0, 0.15]) for (let i = 0; i < 4; i++) { tone(vary(105), 0.035, 0.2, { type: 'triangle', at: at + i * 0.024 }); air(0.03, 0.18, vary(520), { type: 'bandpass', q: 2, at: at + i * 0.024 }); } },
    coin: () => { for (const at of [0, 0.075]) [[2350, 0.12], [3710, 0.07], [5480, 0.04]].forEach(([f, v]) => tone(vary(f, 0.03), 0.2, v, { at, echo: 0.2 })); }, paper: () => { for (let i = 0; i < 3; i++) air(0.05, 0.14, vary(3200), { type: 'bandpass', at: i * 0.055, soft: 0.012 }); },
    talk: () => air(0.03, 0.4, vary(3000, 0.25), { type: 'bandpass', q: 2.5, soft: 0.006 }), // a quill
    alarm: () => { for (let i = 0; i < 16; i++) wood(vary(880, 0.06), 0.15 + (i % 8 < 4 ? 0.06 : 0), { at: i * 0.036 + (i > 7 ? 0.12 : 0), echo: 0.3 }); }, // the watchman's rattle
    bell: (n = 1) => { for (let i = 0; i < n; i++) [[0.5, 3.4, 0.3], [1, 2.8, 0.34], [1.19, 2, 0.2], [1.5, 1.5, 0.12], [2, 1.2, 0.14], [2.74, 0.6, 0.07], [4.1, 0.25, 0.05]].forEach(([m, l, v]) => tone(392 * m, l, v, { at: i * 1.1, echo: 0.3 })); },
    win: () => { [196, 294, 392, 494, 587, 784].forEach((f, i) => string(f, 0.6, { at: i * 0.09 })); bass(0.5, 0.45); snare(0.25, 0.45); }, lose: () => [294, 262, 233, 147].forEach((f, i) => string(f, 0.6, { at: i * 0.24 })),
  });
  // Yankee Doodle, a tune both armies knew. Semitones above G, two notes a beat.
  const TUNE = [0, 0, 2, 4, 0, 4, 2, -5, 0, 0, 2, 4, 0, null, -1, null, 0, 0, 2, 4, 5, 4, 2, 0, -1, -5, -3, -1, 0, null, 0, null, -3, -1, -3, -5, -3, -1, 0, null, -5, -3, -5, -7, -8, null, -5, null, -3, -1, -3, -5, -3, -1, 0, -3, -5, 0, -1, 2, 0, null, 0, null];
  const ROOT = [0, 0, 0, -5, 0, 0, -5, -5, 0, 0, 5, 5, -5, -5, 0, 0], hz = n => Math.round(784 * Math.pow(2, n / 12)), FIGHT = [3, 0, 1, 1, 2, 0, 1, 0, 3, 0, 1, 0, 2, 1, 1, 1];
  S.tick = (dt, m, night) => {
    if (!ac) return; if (m !== mode) { if (m === 'fight' || m === 'title') { step = 0; wait = 0; } mode = m; } if (wind) wind.gain.setTargetAtTime(S.on ? (m === 'fight' ? 0.04 : 0.085) * (1 + Math.sin(ac.currentTime * 0.4) * 0.4) : 0, ac.currentTime, 0.6);
    if ((birdT -= dt) < 0 && m !== 'title') { birdT = night ? 1.2 + Math.random() * 1.5 : 4 + Math.random() * 7; if (night) for (let i = 0; i < 5; i++) tone(4100, 0.028, 0.012, { at: i * 0.055, soft: 0.008 }); else { const f = vary(2900, 0.2); for (let i = 0; i < 3; i++) tone(f, 0.09, 0.018, { to: f * 1.25, at: i * 0.13, soft: 0.02, echo: 0.8 }); } }
    if (!S.on || !S.music || (m !== 'title' && m !== 'fight')) return; if ((wait -= dt) > 0) return; const beat = m === 'title' ? 0.21 : 0.135; wait = Math.max(0.05, wait + beat);
    if (m === 'title') { const i = step % 64, n = TUNE[i], pass = Math.floor(step / 64) % 2; if (n !== null) { string(hz(n - 12), 0.42, { bus: mus }); if (pass) fife(hz(n), 0.2, 0.09); } if (i % 4 === 0) { string(hz(ROOT[i >> 2] - 36), 0.55, { bus: mus }); bass(0.22); } else if (i % 4 === 2) { string(hz(ROOT[i >> 2] - 24), 0.2, { bus: mus }); snare(0.07); } }
    else { const i = step % 16, k = FIGHT[i]; if (k === 3) bass(0.6); if (k === 2) snare(0.3); if (k === 1) snare(vary(0.08, 0.3)); if (i === 0 || i === 6 || i === 11) string(hz([-31, -31, -28, -33][(step >> 4) % 4]), 0.6, { bus: mus, len: 0.5 }); }
    step++;
  };
  return S;
})();
