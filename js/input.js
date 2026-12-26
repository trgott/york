'use strict';
// Keyboard, mouse and gamepads, merged into one set of named actions.
const Input = (() => {
  const KEYS = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
    Space: 'dodge', KeyF: 'attack', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyE: 'use', KeyR: 'reload', KeyQ: 'next',
    Digit1: 'w1', Digit2: 'w2', Digit3: 'w3', KeyM: 'map', Escape: 'pause', KeyP: 'pause', KeyH: 'whistle', KeyJ: 'journal', Tab: 'journal', KeyC: 'dodge', Enter: 'confirm', Backspace: 'cancel',
  };
  // Standard layout indexes: south, east, west, north, L1, R1, L2, R2, select, start, L3, R3, d-pad u/d/l/r, home, touchpad
  const PAD = { 0: ['sprint', 'confirm'], 1: ['dodge', 'cancel'], 2: ['reload'], 3: ['use'], 4: ['prev'], 5: ['next'], 7: ['attack'],
    8: ['map'], 9: ['pause'], 10: ['whistle'], 12: ['mUp', 'whistle'], 13: ['mDown', 'journal'], 14: ['mLeft', 'prev'], 15: ['mRight', 'next'], 17: ['map'] };
  const GLYPH = {
    kb:   { attack: 'Click', sprint: 'Shift', use: 'E', reload: 'R', dodge: 'Space', next: 'Q', map: 'M', pause: 'Esc', whistle: 'H', journal: 'J', confirm: 'Enter', cancel: 'Bksp', move: 'WASD', aim: 'Mouse' },
    xbox: { attack: 'RT', sprint: 'A', use: 'Y', reload: 'X', dodge: 'B', next: 'RB', map: 'View', pause: 'Menu', whistle: 'D-pad ↑', journal: 'D-pad ↓', confirm: 'A', cancel: 'B', move: 'Left stick', aim: 'Right stick' },
    ps:   { attack: 'R2', sprint: '✕', use: '△', reload: '□', dodge: '○', next: 'R1', map: 'Touchpad', pause: 'Options', whistle: 'D-pad ↑', journal: 'D-pad ↓', confirm: '✕', cancel: '○', move: 'Left stick', aim: 'Right stick' },
  };
  const COLOR = { xbox: { A: 'g', B: 'r', Y: 'y', X: 'b' }, ps: { '✕': 'b', '○': 'r', '△': 'g', '□': 'p' } };
  const held = new Set(), tapped = new Set();
  let cur = new Set(), prev = new Set(), swallow = false;
  const I = { device: 'kb', mouse: { x: 0, y: 0, on: false }, move: { x: 0, y: 0 }, aim: { x: 0, y: 0, on: false }, padIndex: -1, onDisconnect: null, onDevice: null };

  const setDevice = d => { if (I.device !== d) { I.device = d; I.onDevice && I.onDevice(d); } };
  const press = a => { held.add(a); tapped.add(a); setDevice('kb'); };
  addEventListener('keydown', e => {
    const a = KEYS[e.code]; if (!a || e.metaKey || e.ctrlKey) return; if (e.target && e.target.tagName === 'INPUT' && e.code !== 'Enter' && e.code !== 'Escape') return; // typing a name
    e.preventDefault(); if (e.repeat) return;
    if (a === 'attack') I.mouse.on = false;
    press(a); if (e.code === 'Space') tapped.add('confirm');
  });
  addEventListener('keyup', e => { const a = KEYS[e.code]; if (a) held.delete(a); });
  addEventListener('blur', () => held.clear());
  addEventListener('mousemove', e => { I.mouse.x = e.clientX; I.mouse.y = e.clientY; if (Math.abs(e.movementX) + Math.abs(e.movementY) > 1) { I.mouse.on = true; setDevice('kb'); } });
  addEventListener('mousedown', e => { if (e.button === 0) { I.mouse.x = e.clientX; I.mouse.y = e.clientY; I.mouse.on = true; press('attack'); } });
  addEventListener('mouseup', e => { if (e.button === 0) held.delete('attack'); });
  addEventListener('gamepaddisconnected', e => { if (e.gamepad.index === I.padIndex) { I.padIndex = -1; setDevice('kb'); I.onDisconnect && I.onDisconnect(); } });

  const isSony = id => /054c|sony|dualsense|dualshock|playstation|^wireless controller/i.test(id);
  // Some browsers report raw button order rather than the standard one. Put it right.
  function normalize(p) {
    const b = p.buttons.map(x => (typeof x === 'number' ? x : Math.max(x.value, x.pressed ? 1 : 0))), a = Array.from(p.axes);
    if (p.mapping === 'standard') return { b, a };
    const o = new Array(18).fill(0);
    if (isSony(p.id)) {
      [[0, 1], [1, 2], [2, 0], [3, 3], [4, 4], [5, 5], [6, 6], [7, 7], [8, 8], [9, 9], [10, 10], [11, 11], [16, 12], [17, 13]].forEach(([s, r]) => o[s] = b[r] || 0);
      const hat = a.length > 9 ? Math.round((a[9] + 1) * 3.5) : 9;
      if (a.length > 9 && a[9] <= 1.05) { o[12] = +[7, 0, 1].includes(hat); o[15] = +[1, 2, 3].includes(hat); o[13] = +[3, 4, 5].includes(hat); o[14] = +[5, 6, 7].includes(hat); }
      return { b: o, a: [a[0], a[1], a[2], a.length > 5 ? a[5] : a[3]] };
    }
    if (a.length >= 8 && b.length <= 15) { // Xbox pad reported in raw order: triggers and d-pad are axes
      for (let i = 0; i < 6; i++) o[i] = b[i] || 0;
      o[8] = b[6] || 0; o[9] = b[7] || 0; o[10] = b[9] || 0; o[11] = b[10] || 0;
      o[6] = a[2] > 0.2 ? a[2] : 0; o[7] = a[5] > 0.2 ? a[5] : 0;
      o[14] = +(a[6] < -0.5); o[15] = +(a[6] > 0.5); o[12] = +(a[7] < -0.5); o[13] = +(a[7] > 0.5);
      return { b: o, a: [a[0], a[1], a[3], a[4]] };
    }
    return { b, a };
  }
  const stick = (x = 0, y = 0, dz = 0.2) => { const m = Math.hypot(x, y); if (m < dz) return { x: 0, y: 0, m: 0 }; const k = Math.min(1, (m - dz) / (0.95 - dz)); return { x: x / m * k, y: y / m * k, m: k }; };
  const list = () => (navigator.getGamepads ? Array.from(navigator.getGamepads()) : []).filter(p => p && p.connected !== false);

  // A trigger that never quite returns to zero must not count as held: measure from the lowest reading seen so far.
  const rest = new Map();
  function settle(p, n) { const r = rest.get(p.index) || {}; rest.set(p.index, r); for (const i of [6, 7]) { const v = n.b[i] || 0; r[i] = Math.min(r[i] ?? Math.min(v, 0.7), v); n.b[i] = v > r[i] + 0.25 ? Math.max(v, 0.41) : 0; } return n; }

  I.poll = () => {
    prev = cur; cur = new Set([...held, ...tapped]); tapped.clear();
    let mx = (cur.has('right') ? 1 : 0) - (cur.has('left') ? 1 : 0), my = (cur.has('down') ? 1 : 0) - (cur.has('up') ? 1 : 0);
    const m = Math.hypot(mx, my); if (m) { mx /= m; my /= m; }
    I.aim.on = false;
    for (const p of list()) {
      const n = settle(p, normalize(p)), L = stick(n.a[0], n.a[1]), R = stick(n.a[2], n.a[3], 0.3);
      const active = L.m > 0 || R.m > 0 || n.b.some(v => v > 0.4);
      if (active) { I.padIndex = p.index; setDevice(isSony(p.id) ? 'ps' : 'xbox'); I.mouse.on = false; }
      if (p.index !== I.padIndex) continue;
      for (const i in PAD) if (n.b[i] > 0.4) PAD[i].forEach(a => cur.add(a));
      if (L.m) { mx = L.x; my = L.y; if (Math.abs(L.y) > 0.6) cur.add(L.y < 0 ? 'mUp' : 'mDown'); if (Math.abs(L.x) > 0.6) cur.add(L.x < 0 ? 'mLeft' : 'mRight'); }
      if (R.m) I.aim = { x: R.x, y: R.y, on: true };
    }
    if (cur.has('up')) cur.add('mUp'); if (cur.has('down')) cur.add('mDown');
    I.move = { x: mx, y: my };
    if (swallow) { prev = new Set(cur); swallow = false; }
  };
  I.down = a => cur.has(a);
  I.hit = a => cur.has(a) && !prev.has(a);
  I.flush = () => { swallow = true; tapped.clear(); }; // the press that closed a menu must not act in the game
  I.label = a => GLYPH[I.device][a] || a;
  I.glyph = a => { const g = I.label(a), c = (COLOR[I.device] || {})[g] || ''; return `<kbd class="${I.device} ${c}">${g}</kbd>`; };
  I.rumble = (strong, weak, ms) => {
    if (I.device === 'kb' || !I.rumbleOn) return;
    const p = list().find(q => q.index === I.padIndex), v = p && p.vibrationActuator;
    if (v && v.playEffect) Promise.resolve(v.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })).catch(() => {});
  };
  I.rumbleOn = true;
  Object.assign(I, { KEYS, PAD, GLYPH }); // so another screen can lay the buttons out its own way
  return I;
})();
