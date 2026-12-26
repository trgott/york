'use strict';
const Render = (() => {
  const { W, H, TOWN_E, SQ } = World, cv = document.getElementById('view'), c = cv.getContext('2d'), CH = 512;
  const cam = { x: 2300, y: 1700, z: 1, shake: 0 }, dark = document.createElement('canvas'), dc = dark.getContext('2d');
  const chunks = new Map(), R = { cam, cv };
  const poly = (g, pts, fill) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } };
  const ell = (g, x, y, a, b, fill, rot = 0) => { g.beginPath(); g.ellipse(x, y, a, b, rot, 0, TAU); g.fillStyle = fill; g.fill(); };
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => clamp(Math.round(v * k), 0, 255); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };

  // ---------- Ground, painted once per 512px chunk ----------
  function ground(cx, cy) {
    const k = cx * 100 + cy; if (chunks.has(k)) return chunks.get(k);
    const e = document.createElement('canvas'); e.width = e.height = CH; const g = e.getContext('2d'), r = rng(k + 5), x0 = cx * CH, y0 = cy * CH, x1 = x0 + CH, y1 = y0 + CH;
    const vis = (x, y, w, h, m = 60) => x < x1 + m && x + w > x0 - m && y < y1 + m && y + h > y0 - m;
    const speck = (n, cols, a, b) => { for (let i = 0; i < n; i++) { g.fillStyle = pick(cols, r); g.fillRect(r() * CH | 0, r() * CH | 0, a + r() * b | 0, a + r() * (b - 1) | 0); } };
    g.fillStyle = '#6c6f45'; g.fillRect(0, 0, CH, CH); speck(1500, ['#666a41', '#74754a', '#7d784c', '#5f643d', '#80774a'], 2, 5); speck(150, ['#9b6a35', '#a87a37', '#85552f'], 2, 2);
    g.translate(-x0, -y0);
    for (const f of World.fields) if (vis(f.x, f.y, f.w, f.h)) {
      const [a, b] = { stubble: ['#a08a50', '#b59c5c'], plowed: ['#65492f', '#573e29'], pasture: ['#757a48', '#6b7142'] }[f.k];
      g.fillStyle = a; g.fillRect(f.x, f.y, f.w, f.h); g.fillStyle = b; for (let y = f.y + 5; y < f.y + f.h - 3; y += 11) g.fillRect(f.x + 4, y, f.w - 8, 4);
      g.strokeStyle = '#4b3b29'; g.lineWidth = 3; g.setLineDash([18, 5]); g.strokeRect(f.x - 4, f.y - 4, f.w + 8, f.h + 8); g.setLineDash([]);
    }
    if (vis(520, y0, 260, 1)) { // Codorus Creek
      const bank = (w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let y = y0 - 80; y <= y1 + 80; y += 20) g.lineTo(World.creekX(y), y); g.stroke(); };
      g.lineJoin = 'round'; bank(154, '#7a6a45'); bank(136, '#5d5a3c'); bank(122, '#3f6068'); bank(74, '#365661');
      for (let i = 0; i < 40; i++) { const y = y0 + r() * CH; g.fillStyle = 'rgba(190,215,210,.18)'; g.fillRect(World.creekX(y) - 50 + r() * 90, y, 8 + r() * 20, 2); }
    }
    const blob = (x, y, w, h, col, m) => { g.fillStyle = col; g.fillRect(x - m, y - m, w + 2 * m, h + 2 * m); };
    const rr = World.roads.filter(q => vis(q.x, q.y, q.w, q.h)); const country = x1 > TOWN_E - 60;
    const lane = (w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let x = Math.max(TOWN_E - 40, x0 - 80); x <= x1 + 80; x += 20) g.lineTo(x, World.roadY(x)); g.stroke(); };
    rr.forEach(q => blob(q.x, q.y, q.w, q.h, '#7d6c49', q.alley ? 3 : 7)); if (country) lane(124, '#7d6c49');
    rr.forEach(q => blob(q.x, q.y, q.w, q.h, q.alley ? '#8c7752' : '#97815a', 0)); if (country) lane(108, '#97815a');
    for (let i = 0; i < 1500; i++) { const x = x0 + r() * CH, y = y0 + r() * CH; if (World.onRoad(x, y)) { g.fillStyle = pick(['#8b7650', '#a28c64', '#84704b', '#a9946c', '#7a6644'], r); g.fillRect(x | 0, y | 0, 2 + r() * 6 | 0, 2 + r() * 3 | 0); } }
    rr.forEach(q => { if (q.alley || q.name === 'Centre Square') return; g.fillStyle = 'rgba(92,72,44,.38)'; for (const s of [-1, 1]) for (const o of [11, 25]) if (q.w > q.h) g.fillRect(q.x, q.y + q.h / 2 + s * o, q.w, 4); else g.fillRect(q.x + q.w / 2 + s * o, q.y, 4, q.h); });
    if (country) for (const o of [-24, 20]) { g.strokeStyle = 'rgba(92,72,44,.38)'; g.lineWidth = 4; g.beginPath(); for (let x = Math.max(TOWN_E, x0 - 40); x <= x1 + 40; x += 20) g.lineTo(x, World.roadY(x) + o); g.stroke(); }
    if (vis(SQ.x, SQ.y, SQ.w, SQ.h)) { // cobbles round the court house
      blob(SQ.x + 20, SQ.y + 20, SQ.w - 40, SQ.h - 40, '#87806c', 0);
      for (let y = SQ.y + 22, j = 0; y < SQ.y + SQ.h - 26; y += 10, j++) for (let x = SQ.x + 22 + (j % 2) * 6; x < SQ.x + SQ.w - 30; x += 12) { const s = Math.sin(x * 12.9 + y * 78.2) * 43758.5, f = s - Math.floor(s); g.fillStyle = ['#969080', '#8f8874', '#a09883', '#7f7967'][f * 4 | 0]; g.fillRect(x, y, 10, 8); }
    }
    for (const b of World.buildings) if (vis(b.x, b.y, b.w, b.h, 80)) { // yard dirt and a baked shadow
      g.fillStyle = 'rgba(120,100,66,.5)'; g.fillRect(b.x - 9, b.y - 9, b.w + 18, b.h + 18);
      const s = b.z * 0.55; poly(g, [[b.x, b.y + b.h], [b.x + s, b.y + b.h + s], [b.x + b.w + s, b.y + b.h + s], [b.x + b.w + s, b.y + s], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h]], 'rgba(28,24,30,.33)');
    }
    for (const t of World.trees) if (vis(t.x, t.y, 0, 0, 90)) { ell(g, t.x + 22, t.y + 22, t.r, t.r * 0.9, 'rgba(28,24,30,.25)'); if (!t.bare) for (let i = 0; i < 14; i++) { const a = i * 2.4 + t.s, d = t.r * (0.3 + (i % 5) * 0.22); g.fillStyle = t.c; g.fillRect(t.x + Math.cos(a) * d, t.y + Math.sin(a) * d, 4, 3); } }
    chunks.set(k, e); return e;
  }

  // ---------- Things with height: pushed outward from the camera, as GTA2 did ----------
  const up = (x, y, h) => { const k = 520 / (520 - h); return [cam.x + (x - cam.x) * k, cam.y + (y - cam.y) * k]; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  function wall(b, x1, y1, x2, y2, k, lit, door) {
    const z = b.z, a0 = [x1, y1], b0 = [x2, y2], a1 = up(x1, y1, z), b1 = up(x2, y2, z), len = Math.hypot(x2 - x1, y2 - y1);
    poly(c, [a0, b0, b1, a1], shade(b.wall, k));
    const at = (u, v) => mix(mix(a0, b0, u), mix(a1, b1, u), v), quad = (u, v, w, h, col) => poly(c, [at(u, v), at(u + w, v), at(u + w, v + h), at(u, v + h)], col);
    if (b.style === 'log' || b.style === 'board' || b.style === 'red') { c.strokeStyle = 'rgba(30,20,10,.28)'; c.lineWidth = 1.2; for (let v = 0.15; v < 1; v += 0.17) { const p = at(0, v), q = at(1, v); c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke(); } }
    if (b.style === 'timber') { c.strokeStyle = '#4c3623'; c.lineWidth = 3; for (const u of [0.01, 0.25, 0.5, 0.75, 0.99]) { c.beginPath(); c.moveTo(...at(u, 0)); c.lineTo(...at(u, 1)); c.stroke(); } for (const v of [0.48, 0.98]) { c.beginPath(); c.moveTo(...at(0, v)); c.lineTo(...at(1, v)); c.stroke(); } c.beginPath(); c.moveTo(...at(0, 0)); c.lineTo(...at(0.25, 0.48)); c.moveTo(...at(1, 0)); c.lineTo(...at(0.75, 0.48)); c.stroke(); }
    if (b.barn) { quad(0.34, 0, 0.32, 0.6, '#3b2a1c'); return; }
    const n = Math.max(2, Math.round(len / 30)), ww = 0.36 / n, glow = lit ? '#ffcf6b' : '#38434a';
    for (let i = 0; i < n; i++) for (const v of z > 45 ? [0.17, 0.62] : [0.3]) { const u = (i + 0.5) / n - ww / 2; if (door && v < 0.5 && Math.abs(u + ww / 2 - 0.5) < 0.6 / n) continue; quad(u - ww * 0.22, v - 0.03, ww * 1.44, 0.28, '#e0d6bd'); quad(u, v, ww, 0.22, lit && (i * 7 + b.seed * 10 | 0) % 3 === 0 ? '#38434a' : glow); if (b.bars) { c.strokeStyle = '#1d1d1d'; c.lineWidth = 1; for (const f of [0.3, 0.7]) { c.beginPath(); c.moveTo(...at(u + ww * f, v)); c.lineTo(...at(u + ww * f, v + 0.22)); c.stroke(); } } }
    if (door) { const dw = 17 / len; quad(0.5 - dw / 2 - 0.015, 0, dw + 0.03, 0.44, '#e0d6bd'); quad(0.5 - dw / 2, 0, dw, 0.4, '#4a2f22'); }
  }
  function box(x, y, w, h, z0, z1, col, top) {
    const p = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], lo = p.map(q => up(q[0], q[1], z0)), hi = p.map(q => up(q[0], q[1], z1));
    [[0, cam.y < y, .7], [1, cam.x > x + w, .85], [2, cam.y > y + h, 1], [3, cam.x < x, .78]].forEach(([i, vis, k]) => { if (vis) poly(c, [lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]], shade(col, k)); });
    poly(c, hi, top || shade(col, 1.15)); return hi;
  }
  function spire(x, y, s, z0, z1, col) { const p = [[x - s, y - s], [x + s, y - s], [x + s, y + s], [x - s, y + s]].map(q => up(q[0], q[1], z0)), t = up(x, y, z1); [0.75, 0.9, 1.1, 0.85].forEach((k, i) => poly(c, [p[i], p[(i + 1) % 4], t], shade(col, k))); }
  function building(b, lit) {
    const { x, y, w, h, z } = b, x2 = x + w, y2 = y + h, door = World.L[b.id] && World.L[b.id].door, D = door ? (door.y > y2 ? 's' : door.y < y ? 'n' : door.x > x2 ? 'e' : 'w') : b.ridgeX ? 's' : 'e';
    if (cam.y < y) wall(b, x, y, x2, y, 0.68, lit, D === 'n'); if (cam.x > x2) wall(b, x2, y, x2, y2, 0.86, lit, D === 'e');
    if (cam.y > y2) wall(b, x, y2, x2, y2, 1, lit, D === 's'); if (cam.x < x) wall(b, x, y, x, y2, 0.77, lit, D === 'w');
    const o = 5, A = up(x - o, y - o, z), B = up(x2 + o, y - o, z), C = up(x2 + o, y2 + o, z), E = up(x - o, y2 + o, z), t = z + b.rise;
    const P = b.ridgeX ? up(x - o, b.cy, t) : up(b.cx, y - o, t), Q = b.ridgeX ? up(x2 + o, b.cy, t) : up(b.cx, y2 + o, t);
    const slope = (p, k) => { poly(c, p, shade(b.roof, k)); c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = 1.3; for (let i = 1; i < 6; i++) { const m = mix(p[0], p[3], i / 6), n = mix(p[1], p[2], i / 6); c.beginPath(); c.moveTo(...m); c.lineTo(...n); c.stroke(); } };
    const g = shade(b.wall, 0.92);
    if (b.ridgeX) { poly(c, [A, E, P], g); poly(c, [B, C, Q], g); const far = [A, B, Q, P], nr = [E, C, Q, P]; cam.y < b.cy ? (slope(nr, 1.12), slope(far, 0.86)) : (slope(far, 0.86), slope(nr, 1.12)); }
    else { poly(c, [A, B, P], g); poly(c, [E, C, Q], g); const l = [A, E, Q, P], r = [B, C, Q, P]; cam.x < b.cx ? (slope(r, 1.1), slope(l, 0.9)) : (slope(l, 0.9), slope(r, 1.1)); }
    c.strokeStyle = shade(b.roof, 1.4); c.lineWidth = 2.5; c.beginPath(); c.moveTo(...P); c.lineTo(...Q); c.stroke();
    if (b.chimney) { const px = b.ridgeX ? x + w * 0.78 : b.cx - 6, py = b.ridgeX ? b.cy - 6 : y + h * 0.2; box(px, py, 13, 12, t - 9, t + 13, '#84503f', '#2b2220'); }
    if (b.cupola) { box(b.cx - 15, b.cy - 15, 30, 30, t - 9, t + 26, '#e6dcc3', '#4a3e36'); const m = up(b.cx, b.cy, t + 28); ell(c, m[0], m[1], 7, 7, '#c99a3a'); spire(b.cx, b.cy, 18, t + 30, t + 62, '#77604e'); }
    if (b.steeple) { box(b.cx - 15, y + 4, 30, 30, t - 14, t + 28, '#d8cdb2'); spire(b.cx, y + 19, 17, t + 28, t + 82, '#5a4d49'); }
    if (b.wheel) { c.save(); c.translate(x - 10, b.cy); c.fillStyle = '#4a3625'; c.fillRect(-9, -36, 18, 72); c.fillStyle = '#80623f'; for (let i = 0; i < 8; i++) { const v = ((i * 9 + R.time * 16) % 72) - 36; c.fillRect(-9, v, 18, 3); } c.restore(); }
  }
  function tree(t, hero) {
    const top = up(t.x, t.y, t.z), a0 = Math.hypot(top[0] - hero.x, top[1] - hero.y) < t.r + 26 ? 0.42 : 1; c.globalAlpha = a0;
    c.strokeStyle = '#4b3a2a'; c.lineWidth = 7; c.beginPath(); c.moveTo(t.x, t.y); c.lineTo(...top); c.stroke();
    if (t.bare) { c.lineWidth = 2.5; for (let i = 0; i < 7; i++) { const a = i * 0.9 + t.s, m = mix([t.x, t.y], top, 0.5 + i * 0.07); c.beginPath(); c.moveTo(...m); c.lineTo(top[0] + Math.cos(a) * t.r, top[1] + Math.sin(a) * t.r); c.stroke(); } }
    else { const m = up(t.x, t.y, t.z * 0.6); ell(c, m[0], m[1], t.r, t.r, shade(t.c, 0.6)); for (let i = 0; i < 5; i++) { const a = i * 1.256 + t.s; ell(c, top[0] + Math.cos(a) * t.r * 0.45, top[1] + Math.sin(a) * t.r * 0.45, t.r * 0.56, t.r * 0.52, shade(t.c, 0.8 + i * 0.07)); } ell(c, top[0] - 5, top[1] - 6, t.r * 0.4, t.r * 0.36, shade(t.c, 1.22)); }
    c.globalAlpha = 1;
  }
  function prop(p) {
    c.save(); c.translate(p.x, p.y); ell(c, 4, 5, p.solid + 2, p.solid, 'rgba(20,16,20,.28)');
    if (p.k === 'barrel') { ell(c, 0, 0, 11, 11, '#5d4128'); ell(c, 0, 0, 8.5, 8.5, '#82603b'); c.strokeStyle = '#5d4128'; c.lineWidth = 1; c.beginPath(); c.moveTo(-8, -3); c.lineTo(8, -3); c.moveTo(-8, 3); c.lineTo(8, 3); c.stroke(); }
    else if (p.k === 'crate') { c.rotate(p.a); c.fillStyle = '#6b4d2f'; c.fillRect(-12, -12, 24, 24); c.fillStyle = '#95723f'; c.fillRect(-10, -10, 20, 9); c.fillRect(-10, 1, 20, 9); }
    else if (p.k === 'wood') { c.rotate(p.a); for (let i = -2; i <= 2; i++) { c.fillStyle = i % 2 ? '#7a5735' : '#8e6841'; c.fillRect(-15, i * 5 - 2, 30, 4.5); } }
    else if (p.k === 'hay') { ell(c, 0, 0, 16, 14, '#a88a3d'); ell(c, -2, -3, 10, 8, '#cbae58'); }
    else if (p.k === 'stall') { c.fillStyle = '#5b4229'; c.fillRect(-18, 6, 36, 12); for (let i = -4; i < 4; i++) ell(c, i * 4 + 2, 12, 2.4, 2.4, i % 2 ? '#b5472c' : '#c9a03a'); for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#e8dfc8' : p.c; c.fillRect(-20 + i * 6.7, -16, 6.7, 21); } }
    else if (p.k === 'board') { c.fillStyle = '#4c3623'; c.fillRect(-22, -4, 44, 8); c.fillStyle = '#efe5c8'; for (const x of [-18, -6, 7]) c.fillRect(x, -7, 10, 8); }
    c.restore();
  }

  // ---------- People, horses, pigs ----------
  const LOOK = {
    player: { coat: '#d39a2d', hat: '#2d241c', trim: '#f2e6c4', leg: '#e7dcc0' }, constable: { coat: '#4a3b57', hat: '#1d1a1c', trim: '#c9c2b0', leg: '#6b6155' }, militia: { coat: '#6b5334', hat: '#2b2320', trim: '#7d8b4a', leg: '#a5967a' },
    regular: { coat: '#2f4a78', hat: '#17181c', trim: '#f0ead8', leg: '#e7dcc0', cross: true }, bruiser: { coat: '#7a2f2a', hat: '#1d1614', trim: '#c9a24a', leg: '#3b332c' }, foe: { coat: '#4f5a3c', hat: '#241f1b', trim: '#8c2f27', leg: '#4a4036' }, thief: { coat: '#8b8b88', hat: '#3b3835', trim: '#3b3835', leg: '#59524a' },
    buyer: { coat: '#2e6b4b', hat: '#1b1b1a', trim: '#d9b24b', leg: '#e0d6bd' }, delegate: { coat: '#5d2f3b', hat: '#1e1a1a', trim: '#d9b24b', leg: '#efe6d0' }, ally: { coat: '#7a6038', hat: '#27211b', trim: '#e9dfc2', leg: '#b8a98a' },
  };
  R.look = LOOK;
  function person(e) {
    const L = { ...LOOK[e.type], ...e.look }, f = Math.sin(e.walk || 0), mv = e.moving ? 1 : 0;
    c.save(); c.translate(e.x, e.y); if (e.scale) c.scale(e.scale, e.scale); if (e.flash > 0) c.filter = 'brightness(2.4) saturate(.4)';
    if (e.dodge > 0) { c.rotate(e.dodgeA + (0.28 - e.dodge) / 0.28 * TAU); ell(c, 0, 0, 15, 15, 'rgba(20,16,20,.3)'); ell(c, 0, 0, 12, 12, L.coat); c.fillStyle = L.leg; c.fillRect(-12, -5, 9, 10); ell(c, 7, 0, 6, 6, '#d9ab86'); hat(L, 9, 0, 0.8); c.restore(); return; }
    if (e.down) { c.rotate(e.a); if (e.dead) ell(c, -4, 2, 15, 12, 'rgba(94,22,18,.55)'); c.fillStyle = L.leg; c.fillRect(-20, -6, 12, 4); c.fillRect(-20, 3, 12, 4); ell(c, -3, 0, 11, 8, L.coat); c.fillStyle = L.coat; c.fillRect(-5, -14, 5, 28); ell(c, 11, 0, 5.5, 5.5, '#d9ab86'); hat(L, 25, 9, 0.8); if (!e.dead) { c.fillStyle = '#f5e6a8'; for (let i = 0; i < 3; i++) { const a = R.time * 4 + i * 2.1; c.fillRect(11 + Math.cos(a) * 10, Math.sin(a) * 10, 3, 3); } } c.restore(); return; }
    if (!e.mounted) ell(c, 3, 4, 13, 11, 'rgba(20,16,20,.3)'); c.rotate(e.a);
    if (!e.mounted) { c.fillStyle = L.leg; c.fillRect(-3 + f * 8 * mv, -7, 9, 5); c.fillRect(-3 - f * 8 * mv, 2, 9, 5); c.fillStyle = '#211a16'; c.fillRect(4 + f * 8 * mv, -7, 5, 5); c.fillRect(4 - f * 8 * mv, 2, 5, 5); }
    const gd = e.guard > 0 && !(e.wu > 0), punch = e.swing > 0 ? Math.sin(e.swing / 0.22 * Math.PI) * 17 : e.wu > 0 ? -8 * (1 - e.wu / e.wu0) : 0, left = e.type === 'player' && e.hand && e.weapon === 'fists', dk = shade(toHex(L.coat), 0.72), skin = L.skin || '#d9ab86';
    if (L.dress) ell(c, -3, 0, 12, 13, L.dress);
    ell(c, -1, 0, 9.5, 13.5, dk); ell(c, 0, 0, 8, 12, L.coat);
    if (L.cross) { c.strokeStyle = '#efe8d6'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-5, -9); c.lineTo(5, 7); c.moveTo(-5, 9); c.lineTo(5, -7); c.stroke(); }
    if (e.satchel) { c.strokeStyle = '#5b3a20'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(5, -9); c.lineTo(-6, 9); c.stroke(); c.fillStyle = '#7b4c28'; c.fillRect(-11, 7, 11, 8); }
    if (e.weapon === 'musket') { const r = e.reloading; c.save(); c.translate(2, 6); if (e.swing > 0) c.rotate(1.3 - e.swing / 0.22 * 2.4); else if (r) c.rotate(-0.9); c.fillStyle = '#5a3a20'; c.fillRect(-9, -2.2, 24, 4.4); c.fillStyle = '#a9adb0'; c.fillRect(10, -1.3, 25, 2.6); c.restore(); ell(c, 7, 8, 3.6, 3.6, skin); ell(c, 13, 3, 3.6, 3.6, skin); }
    else { ell(c, gd ? 12 : 5 - f * 4 * mv + (left ? punch : 0), gd ? -5 : -12 + (left ? punch * 0.5 : 0), 4, 4, skin); ell(c, 5 + f * 4 * mv + (left ? 0 : punch), 11 - (left ? 0 : punch * 0.5), 4, 4, skin); if (e.weapon === 'knife') { c.fillStyle = '#d9dee0'; c.fillRect(8 + punch, 9.5 - punch * 0.5, 13, 2.8); } if (e.weapon === 'club') { c.fillStyle = '#6b4526'; c.fillRect(6 + punch, 9 - punch * 0.5, 19, 4); } }
    ell(c, 1, 0, 6.2, 6.2, skin);
    if (L.cap) { ell(c, 0, 0, 7.6, 7.6, L.cap); ell(c, -1, 0, 5, 5, shade(toHex(L.cap), 0.9)); } else { c.fillStyle = L.hair || '#3a2a1e'; c.fillRect(-11, -1.6, 7, 3.2); hat(L, 0, 0, 1); }
    c.restore();
  }
  const toHex = s => s[0] === '#' ? s : '#777777';
  function hat(L, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(11, 0); c.quadraticCurveTo(3, -4, -7, -9.5); c.quadraticCurveTo(-5, 0, -7, 9.5); c.quadraticCurveTo(3, 4, 11, 0); c.closePath(); c.fillStyle = L.hat; c.fill(); c.strokeStyle = L.trim; c.lineWidth = 1.6; c.stroke(); ell(c, -1.5, 0, 4.2, 4.2, shade(L.hat, 1.7)); c.restore(); }
  function horse(h) {
    const k = h.coat || '#74492b', d = shade(k, 0.66), g = h.gait || 0, m = Math.min(1, (h.v || 0) / 120);
    c.save(); c.translate(h.x, h.y); ell(c, 6, 8, 30, 15, 'rgba(20,16,20,.3)', h.a); c.rotate(h.a);
    if (h.kind === 'cart') {
      c.save(); c.translate(-26, 0); c.rotate(h.sway || 0); c.fillStyle = '#4a3421'; c.fillRect(0, -13, 34, 3); c.fillRect(0, 10, 34, 3);
      for (const [x, y] of [[-34, -22], [-34, 17], [-6, -22], [-6, 17]]) { c.fillStyle = '#2f2117'; c.fillRect(x, y, 19, 5); c.fillStyle = '#8a6a44'; c.fillRect(x + (g * 6 % 19 + 19) % 19, y, 2, 5); }
      c.fillStyle = '#5d4128'; c.fillRect(-42, -17, 48, 34); c.fillStyle = '#8b6a42'; for (let i = 0; i < 4; i++) c.fillRect(-39, -14.5 + i * 7.4, 42, 6.4); c.restore(); c.translate(24, 0);
    }
    for (const [x, y, o] of [[15, -8, 0], [15, 8, 2.2], [-15, -8, 3.4], [-15, 8, 5.2]]) ell(c, x + Math.sin(g + o) * 9 * m, y, 6.5, 2.8, d);
    c.strokeStyle = '#2a1c14'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-23, 0); c.quadraticCurveTo(-31, Math.sin(g * 0.5) * 4, -37, Math.sin(g * 0.5 + 1) * 7); c.stroke();
    ell(c, -11, 0, 14.5, 10.5, k); ell(c, 9, 0, 13.5, 9.5, k); c.fillStyle = k; c.fillRect(-11, -8.6, 20, 17.2);
    const nod = Math.sin(g) * 1.5 * m; c.save(); c.translate(17, 0); c.rotate((h.turn || 0) * 0.35); poly(c, [[-3, -6.5], [15 + nod, -4], [15 + nod, 4], [-3, 6.5]], k); ell(c, 20 + nod, 0, 9, 4.6, k); ell(c, 27 + nod, 0, 3.6, 3.3, d); if (h.blaze) { c.fillStyle = '#f2ead8'; c.fillRect(17 + nod, -1.2, 9, 2.4); } c.fillStyle = d; c.fillRect(12 + nod, -6.5, 4, 3); c.fillRect(12 + nod, 3.5, 4, 3); c.strokeStyle = '#2a1c14'; c.lineWidth = 4; c.beginPath(); c.moveTo(-7, 0); c.lineTo(12 + nod, 0); c.stroke(); c.restore(); c.lineCap = 'butt';
    if (h.kind !== 'cart') { ell(c, -1, 0, 9, 10, h.mine ? '#7d2f2a' : '#4b3322'); ell(c, -1, 0, 6, 6.5, '#8c5c35'); }
    c.restore();
  }
  function pig(p) { const f = Math.sin(p.walk || 0) * 3; c.save(); c.translate(p.x, p.y); ell(c, 2, 3, 13, 8, 'rgba(20,16,20,.3)'); c.rotate(p.a); for (const [x, y, s] of [[7, -6, 1], [7, 6, -1], [-7, -6, -1], [-7, 6, 1]]) ell(c, x + f * s, y, 3, 2, '#a96f62'); ell(c, 0, 0, 12.5, 7.6, '#d99c8b'); ell(c, 11, 0, 5.8, 5, '#dfa796'); ell(c, 16, 0, 2.4, 2.8, '#b87365'); ell(c, -4, 2, 4, 3, '#6b4b42'); if (p.notes) { c.fillStyle = '#f7eed2'; c.fillRect(13, -7, 9, 7); } c.restore(); }

  // ---------- A frame ----------
  R.resize = () => { const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = Math.max(320, innerWidth * d); cv.height = Math.max(200, innerHeight * d); };
  addEventListener('resize', R.resize);
  R.toWorld = (mx, my) => { const d = cv.width / innerWidth; return { x: (mx * d - cv.width / 2) / cam.z + cam.x, y: (my * d - cv.height / 2) / cam.z + cam.y }; };
  R.toScreen = (x, y) => { const d = cv.width / innerWidth; return { x: ((x - cam.x) * cam.z + cv.width / 2) / d, y: ((y - cam.y) * cam.z + cv.height / 2) / d }; };
  R.kit = { c, up, box, ell, poly, shade, person }; // for the rooms and the night
  R.frame = G => {
    R.time = G.time; const w = cv.width, h = cv.height, p = G.p, sh = G.opt.shake ? cam.shake : 0;
    const ox = (Math.random() - 0.5) * sh, oy = (Math.random() - 0.5) * sh, cx = cam.x, cy = cam.y; cam.x += ox; cam.y += oy;
    const z = cam.z, hw = w / 2 / z, hh = h / 2 / z; c.setTransform(z, 0, 0, z, w / 2 - cam.x * z, h / 2 - cam.y * z); c.imageSmoothingEnabled = true;
    const see = (x, y, m = 60) => Math.abs(x - cam.x) < hw + m && Math.abs(y - cam.y) < hh + m;
    const inside = World.room; if (inside) { c.fillStyle = '#17120e'; c.fillRect(cam.x - hw, cam.y - hh, hw * 2, hh * 2); } else for (let i = Math.floor((cam.x - hw) / CH); i <= Math.floor((cam.x + hw) / CH); i++) for (let j = Math.floor((cam.y - hh) / CH); j <= Math.floor((cam.y + hh) / CH); j++) if (i >= 0 && j >= 0 && i * CH < W && j * CH < H) c.drawImage(ground(i, j), i * CH, j * CH, CH + 0.6, CH + 0.6); else { c.fillStyle = '#5f643d'; c.fillRect(i * CH, j * CH, CH + 1, CH + 1); }
    for (const d of G.decals) if (see(d.x, d.y)) ell(c, d.x, d.y, d.r, d.r * 0.8, d.c);
    if (!inside) for (const o of World.props) if (see(o.x, o.y)) prop(o);
    if (!inside && !G.rpg) for (const b of World.broadsides) if (!G.save.broad.includes(b.i) && see(b.x, b.y)) { const s = 1 + Math.sin(G.time * 4 + b.i) * 0.12; c.save(); c.translate(b.x, b.y); ell(c, 0, 0, 22 * s, 22 * s, 'rgba(255,226,130,.28)'); c.rotate(-0.2); c.scale(s, s); c.fillStyle = '#f8efd3'; c.fillRect(-9, -12, 18, 24); c.fillStyle = '#4a3b2a'; c.fillRect(-6, -9, 12, 3); for (let i = 0; i < 4; i++) c.fillRect(-6, -3 + i * 3.4, 12, 1.3); c.restore(); }
    for (const it of G.items) { const s = Math.sin(G.time * 5) * 2; ell(c, it.x + 2, it.y + 4, 9, 6, 'rgba(0,0,0,.3)'); if (it.k === 'coin') { ell(c, it.x, it.y - s, 6, 6, '#b98a2b'); ell(c, it.x, it.y - s, 4, 4, '#efc95c'); } else { c.fillStyle = '#efe4c4'; c.fillRect(it.x - 11, it.y - 8 - s, 22, 16); ell(c, it.x, it.y - s, 4, 4, '#a32c22'); } }
    for (const s of G.spots) if (see(s.x, s.y)) { if (s.quiet) continue; const r = 23 + Math.sin(G.time * 4) * 3; c.strokeStyle = s.main ? '#ffd35c' : '#e9e0c8'; c.lineWidth = 4; c.globalAlpha = 0.85; c.beginPath(); c.arc(s.x, s.y, r, 0, TAU); c.stroke(); c.globalAlpha = 0.18; c.fillStyle = c.strokeStyle; c.fill(); c.globalAlpha = 1; }
    for (const o of G.barriers) { c.save(); c.translate(o.x, o.y); c.rotate(o.a); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(-28, -3, 62, 16); c.fillStyle = '#5b4229'; c.fillRect(-30, -8, 60, 16); c.fillStyle = '#7d5c38'; c.fillRect(-30, -6, 60, 5); c.restore(); }
    for (const k of G.kegs) if (see(k.x, k.y)) { ell(c, k.x + 4, k.y + 5, 14, 12, 'rgba(20,16,20,.3)'); ell(c, k.x, k.y, 12, 12, '#3d2418'); ell(c, k.x, k.y, 9.5, 9.5, '#b03a26'); c.fillStyle = '#f6e3b0'; c.font = 'bold 13px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', k.x, k.y + 1); }
    for (const e of G.ents) if (e.wu > 0 && !e.down && see(e.x, e.y)) { const t = 1 - e.wu / e.wu0, r = e.armour ? 100 : 86, w = 0.55; c.beginPath(); c.moveTo(e.x, e.y); c.arc(e.x, e.y, r, e.a - w, e.a + w); c.closePath(); c.fillStyle = 'rgba(214,44,28,.2)'; c.fill(); c.beginPath(); c.moveTo(e.x, e.y); c.arc(e.x, e.y, r * t, e.a - w, e.a + w); c.closePath(); c.fillStyle = e.wu < 0.3 ? 'rgba(255,90,50,.62)' : 'rgba(214,44,28,.42)'; c.fill(); }
    for (const e of G.ents) if (e.guard > 0 && !e.down && !(e.wu > 0) && !(e.stun > 0) && see(e.x, e.y)) { c.strokeStyle = '#cfe2f2'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(e.x, e.y, 23, e.a - 0.85, e.a + 0.85); c.stroke(); c.lineCap = 'butt'; }
    if (p.counter > 0) { c.strokeStyle = '#b9e07a'; c.lineWidth = 4; c.beginPath(); c.arc(p.x, p.y, 24, -Math.PI / 2, -Math.PI / 2 + TAU * p.counter / 1.7); c.stroke(); }
    for (const e of G.ents) if (e.down && see(e.x, e.y)) person(e);
    for (const e of G.horses) if (see(e.x, e.y, 90) && e !== p.mount) horse(e);
    for (const e of G.pigs) if (see(e.x, e.y)) pig(e);
    for (const e of G.ents) if (!e.down && see(e.x, e.y, 90)) { if (e.mounted) horse({ x: e.x, y: e.y, a: e.a, kind: e.mounted, coat: e.hcoat, v: e.v, gait: e.walk }); if (e.aimT > 0) aimLine(e, e.aimA, 'rgba(190,40,30,' + (0.25 + e.aimT * 0.55) + ')', 520); person(e.mounted === 'cart' ? { ...e, x: e.x - Math.cos(e.a) * 16, y: e.y - Math.sin(e.a) * 16 } : e); }
    if (!p.gone && !p.hid) {
      const leap = p.air ? 1 + 0.3 * Math.sin(p.air / 0.62 * Math.PI) : 1; c.save(); if (leap > 1) { ell(c, p.x + 14, p.y + 24, 28, 14, 'rgba(20,16,20,.3)'); c.translate(p.x, p.y); c.scale(leap, leap); c.translate(-p.x, -p.y); }
      if (p.mount) horse(p.mount);
      if (p.weapon === 'musket' && p.loaded && !p.down) aimLine(p, p.aim, 'rgba(255,240,190,.5)', 560);
      const seat = p.mount && p.mount.kind === 'cart' ? 16 : 0; const draw = (o, back) => person({ ...o, x: p.x - Math.cos(p.a) * (seat + back), y: p.y - Math.sin(p.a) * (seat + back), a: p.mount ? p.mount.a : o.a, mounted: 1, moving: 0 });
      (p.riders || []).forEach((r, i) => draw(r, 15 + i * 15)); person(p.mount ? { ...p, x: p.x - Math.cos(p.mount.a) * seat, y: p.y - Math.sin(p.mount.a) * seat, a: p.aimT2 > 0 ? p.aim : p.mount.a, mounted: 1 } : { ...p, a: p.aimT2 > 0 || p.weapon === 'musket' && p.loaded ? p.aim : p.a }); c.restore();
    }
    for (const q of G.parts) if (see(q.x, q.y) && !q.high) { c.globalAlpha = clamp(q.t / q.t0, 0, 1) * (q.al || 1); q.sq ? (c.fillStyle = q.c, c.fillRect(q.x, q.y, q.r, q.r)) : ell(c, q.x, q.y, q.r, q.r, q.c); } c.globalAlpha = 1;
    const tall = []; if (!inside) { for (const b of World.buildings) if (see(b.cx, b.cy, 190)) tall.push([Math.hypot(b.cx - cam.x, b.cy - cam.y), b]); for (const t of World.trees) if (see(t.x, t.y, 110)) tall.push([Math.hypot(t.x - cam.x, t.y - cam.y), t]); }
    tall.sort((a, b) => b[0] - a[0]); for (const [, t] of tall) t.w ? building(t, G.dark > 0.3) : tree(t, p);
    for (const q of G.parts) if (q.high && see(q.x, q.y, 200)) { const u = up(q.x, q.y, q.high); c.globalAlpha = clamp(q.t / q.t0, 0, 1) * (q.al || 1); q.sq ? (c.fillStyle = q.c, c.fillRect(u[0], u[1], q.r, q.r * 0.7)) : ell(c, u[0], u[1], q.r, q.r, q.c); } c.globalAlpha = 1;
    // Objective arrow, circling the hero
    const o = G.target; if (o && !p.gone) { const d = Math.hypot(o.x - p.x, o.y - p.y); if (d > 90) { const a = Math.atan2(o.y - p.y, o.x - p.x), r = 58 + Math.sin(G.time * 6) * 4; c.save(); c.translate(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); c.rotate(a); poly(c, [[17, 0], [-10, -12], [-4, 0], [-10, 12]], '#ffd35c'); c.strokeStyle = '#3a2410'; c.lineWidth = 2.5; c.stroke(); c.restore(); } const b = 46 + Math.sin(G.time * 6) * 5; poly(c, [[o.x, o.y - b + 18], [o.x - 11, o.y - b], [o.x + 11, o.y - b]], '#ffd35c'); c.strokeStyle = '#3a2410'; c.lineWidth = 2.5; c.stroke(); }
    if (G.dark > 0.02) night(G, w, h, z);
    if (G.rpg) Sneak.draw(see);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const e of G.ents) if (e.bark && see(e.x, e.y)) bubble(e.x, e.y - 34, e.bark.s, Math.min(1, e.bark.t * 3));
    if (p.bark) bubble(p.x, p.y - 38, p.bark.s, Math.min(1, p.bark.t * 3));
    for (const f of G.floats) { c.globalAlpha = Math.min(1, f.t * 2); c.font = `bold ${17 / z * (h / 760)}px Georgia`; c.lineWidth = 4 / z; c.strokeStyle = '#1d140c'; c.strokeText(f.s, f.x, f.y); c.fillStyle = f.c; c.fillText(f.s, f.x, f.y); } c.globalAlpha = 1;
    if (p.hurtT > 0 || p.hp < 30 && !p.gone) { c.setTransform(1, 0, 0, 1, 0, 0); const g = c.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.62); g.addColorStop(0, 'rgba(150,20,10,0)'); g.addColorStop(1, `rgba(150,20,10,${Math.max(p.hurtT, p.hp < 30 ? 0.3 : 0)})`); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    cam.x = cx; cam.y = cy;
  };
  function aimLine(e, a, col, len) { let d = 24; while (d < len && !World.inBuilding(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d)) d += 12; c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([9, 8]); c.beginPath(); c.moveTo(e.x + Math.cos(a) * 36, e.y + Math.sin(a) * 36); c.lineTo(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d); c.stroke(); c.setLineDash([]); }
  function bubble(x, y, s, al) { const f = 14 / cam.z * (cv.height / 760); c.globalAlpha = al; c.font = `${f}px Georgia`; const w = c.measureText(s).width + f; c.fillStyle = '#f6edd4'; c.beginPath(); c.roundRect(x - w / 2, y - f * 0.85, w, f * 1.7, f * 0.4); c.fill(); poly(c, [[x - f * .3, y + f * .8], [x + f * .3, y + f * .8], [x, y + f * 1.35]], '#f6edd4'); c.fillStyle = '#2b1d12'; c.fillText(s, x, y); c.globalAlpha = 1; }
  function night(G, w, h, z) {
    const q = 4, W2 = Math.ceil(w / q), H2 = Math.ceil(h / q); if (dark.width !== W2 || dark.height !== H2) { dark.width = W2; dark.height = H2; }
    dc.setTransform(1, 0, 0, 1, 0, 0); dc.globalCompositeOperation = 'source-over'; dc.clearRect(0, 0, W2, H2); dc.fillStyle = `rgba(${G.dusk ? '58,28,44' : '14,20,48'},${G.dark})`; dc.fillRect(0, 0, W2, H2); dc.globalCompositeOperation = 'destination-out';
    const light = (x, y, r, a) => { const X = ((x - cam.x) * z + w / 2) / q, Y = ((y - cam.y) * z + h / 2) / q, S = r * z / q; if (X < -S || Y < -S || X > W2 + S || Y > H2 + S) return; const g = dc.createRadialGradient(X, Y, 0, X, Y, S); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); dc.fillStyle = g; dc.fillRect(X - S, Y - S, S * 2, S * 2); };
    light(G.p.x, G.p.y, G.p.hid ? 120 : 250, 0.85); if (World.room) for (const [x, y, r] of World.room.lights) light(x, y, r + Math.sin(G.time * 7 + x) * 5, 0.95); else for (const l of Object.values(World.L)) light(l.door.x, l.door.y, 150 + Math.sin(G.time * 7 + l.door.x) * 6, 0.9); if (!World.room) for (const b of World.buildings) if (b.seed > 0.45 && !b.barn) light(b.cx, b.y + b.h + 8, 95, 0.55); for (const f of G.parts) if (f.flash) light(f.x, f.y, 260, 0.9); for (const e of G.ents) if (e.lantern) light(e.x, e.y, 130, 0.8);
    c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(dark, 0, 0, w, h); c.setTransform(z, 0, 0, z, w / 2 - cam.x * z, h / 2 - cam.y * z);
  }

  // ---------- Maps and portraits ----------
  const S = 1 / 8, mini = document.createElement('canvas'); mini.width = W * S; mini.height = H * S; R.mini = mini; R.miniScale = S;
  { const g = mini.getContext('2d'); g.scale(S, S); g.fillStyle = '#d8c99d'; g.fillRect(0, 0, W, H); World.fields.forEach(f => { g.fillStyle = '#c9b987'; g.fillRect(f.x, f.y, f.w, f.h); }); World.trees.forEach(t => ell(g, t.x, t.y, 24, 24, '#b0ab76')); g.strokeStyle = '#7ba0a3'; g.lineWidth = 124; g.beginPath(); for (let y = -20; y <= H + 20; y += 20) g.lineTo(World.creekX(y), y); g.stroke(); g.fillStyle = '#f5ecd0'; World.roads.forEach(r => g.fillRect(r.x, r.y, r.w, r.h)); g.strokeStyle = '#f5ecd0'; g.lineWidth = 108; g.beginPath(); for (let x = TOWN_E - 20; x <= W; x += 20) g.lineTo(x, World.roadY(x)); g.stroke(); World.buildings.forEach(b => { g.fillStyle = b.id ? '#8d3d2d' : '#8a7354'; g.fillRect(b.x, b.y, b.w, b.h); }); }
  R.minimap = (el, G) => { const g = el.getContext('2d'), w = el.width, k = 0.105, p = G.p; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#c3b688'; g.fillRect(0, 0, w, w); g.save(); g.translate(w / 2, w / 2); g.scale(k, k); g.translate(-p.x, -p.y); g.drawImage(mini, 0, 0, W, H); g.restore(); const dot = (x, y, r, col, edge) => { let X = (x - p.x) * k, Y = (y - p.y) * k; const m = Math.hypot(X, Y), lim = w / 2 - 12; if (m > lim) { if (!edge) return; X *= lim / m; Y *= lim / m; } ell(g, X + w / 2, Y + w / 2, r + 1.5, r + 1.5, '#2b1d12'); ell(g, X + w / 2, Y + w / 2, r, r, col); }; if (p.own && p.own !== p.mount) dot(p.own.x, p.own.y, 4, '#7d2f2a', true); for (const e of G.ents) if (!e.down) { if (e.side === 'law') dot(e.x, e.y, 4, '#4668b0'); else if (e.side === 'foe') dot(e.x, e.y, 4, '#c23325'); else if (e.side === 'ally') dot(e.x, e.y, 4, '#5a8a3c'); } for (const s of G.spots) if (!s.shop && !(G.rpg && s.quiet && !s.icon)) dot(s.x, s.y, 5, '#ffd35c', s.main); if (G.target && !G.rpg) dot(G.target.x, G.target.y, 6, '#ffd35c', true); if (G.rpg && !G.night && !G.lesson) for (const d of Town.pins()) dot(d.x, d.y, 3.5, d.done ? '#80d860' : '#fbf5e4'); if (G.target && G.rpg) { const X = (G.target.x - p.x) * k, Y = (G.target.y - p.y) * k, m = Math.hypot(X, Y), lim = w / 2 - 12, a = Math.atan2(Y, X), on = G.time * 1.5 % 1; if (m > lim) { g.save(); g.translate(w / 2 + Math.cos(a) * (lim + 1), w / 2 + Math.sin(a) * (lim + 1)); g.rotate(a); poly(g, [[11, 0], [-7, -10], [-7, 10]], '#2b1d12'); poly(g, [[7, 0], [-4.5, -6.5], [-4.5, 6.5]], on < 0.5 ? '#ffd35c' : '#fff6c0'); g.restore(); } else { g.strokeStyle = '#2b1d12'; g.lineWidth = 2; g.beginPath(); g.arc(X + w / 2, Y + w / 2, 7 + on * 7, 0, 6.3); g.stroke(); dot(G.target.x, G.target.y, 6, '#ffd35c', true); } } g.save(); g.translate(w / 2, w / 2); g.rotate(p.mount ? p.mount.a : p.a); poly(g, [[11, 0], [-7, -7], [-3, 0], [-7, 7]], '#2b1d12'); g.restore(); };
  R.bigmap = (el, G) => {
    const g = el.getContext('2d'), w = el.width, h = el.height, k = w / 4300, y0 = 230; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#d8c99d'; g.fillRect(0, 0, w, h); g.setTransform(k, 0, 0, k, 0, -y0 * k); g.drawImage(mini, 0, 0, W, H); g.textAlign = 'center'; g.fillStyle = '#54402a'; g.font = 'italic 46px Georgia'; [['High Street', 1330, 1564], ['High Street', 3250, 1564], ['Philadelphia Street', 1960, 864], ['King Street', 1330, 2264]].forEach(a => g.fillText(...a)); [['Water Street', 1000, 1040], ['Beaver Street', 1650, 2050], ['George Street', 2300, 1060], ['Duke Street', 2950, 1060], ['Queen Street', 3550, 1060], ['Codorus Creek', 590, 1080]].forEach(([s, x, y]) => { g.save(); g.translate(x + 14, y); g.rotate(-Math.PI / 2); g.fillText(s, 0, 0); g.restore(); });
    const lab = { court: 'Court House', plough: 'Golden Plough', print: 'Print Shop', inn: 'Inn', smith: 'Smith’s Law Office', roberdeau: 'Roberdeau’s', gaol: 'Gaol', tailor: 'Tailor', stable: 'Stable', john: 'St. John’s', friends: 'Friends Meeting', mill: 'Creek Mill', lutheran: 'Christ Lutheran', reformed: 'Reformed Church' }; g.font = 'bold 44px Georgia'; g.lineWidth = 12; g.strokeStyle = '#f5ecd0'; for (const id in lab) { const b = World.L[id].b, y = id === 'roberdeau' || id === 'lutheran' ? b.y + b.h + 44 : b.y - 14; g.strokeText(lab[id], b.cx, y); g.fillStyle = '#6d2418'; g.fillText(lab[id], b.cx, y); }
    g.textAlign = 'right'; g.fillStyle = '#54402a'; g.font = 'italic 46px Georgia'; g.fillText('to Lancaster', 4270, 1500); for (const s of G.spots) if (!s.shop && !(G.rpg && s.quiet && !s.icon)) ell(g, s.x, s.y, 30, 30, '#d99a1c'); if (G.rpg && !G.night) { g.font = 'bold 60px Georgia'; for (const d of Town.pins()) { ell(g, d.x, d.y, 42, 42, '#2b1d12'); ell(g, d.x, d.y, 36, 36, d.done ? '#80d860' : '#ffd35c'); g.fillStyle = '#2b1d12'; g.textAlign = 'center'; g.fillText(d.done ? '?' : '!', d.x, d.y + 21); } } if (G.target) { ell(g, G.target.x, G.target.y, 40, 40, '#2b1d12'); ell(g, G.target.x, G.target.y, 32, 32, '#ffd35c'); } if (G.p.own) ell(g, G.p.own.x, G.p.own.y, 24, 24, '#7d2f2a'); g.save(); g.translate(G.p.x, G.p.y); g.rotate(G.p.mount ? G.p.mount.a : G.p.a); poly(g, [[60, 0], [-38, -38], [-16, 0], [-38, 38]], '#2b1d12'); g.restore();
  };
  R.portrait = (el, f) => {
    const g = el.getContext('2d'), w = el.width; g.setTransform(w / 100, 0, 0, w / 100, 0, 0); g.fillStyle = f.bg || '#7b8a7c'; g.fillRect(0, 0, 100, 100);
    poly(g, [[8, 100], [18, 76], [40, 66], [60, 66], [82, 76], [92, 100]], f.coat); poly(g, [[40, 66], [60, 66], [56, 100], [44, 100]], '#f3ecd9'); poly(g, [[43, 66], [57, 66], [61, 82], [50, 78], [39, 82]], '#fffaf0'); poly(g, [[40, 66], [30, 74], [42, 96]], shade(f.coat, 1.25)); poly(g, [[60, 66], [70, 74], [58, 96]], shade(f.coat, 1.25));
    ell(g, 50, 44, f.fat ? 24 : 20, 27, f.hair); ell(g, 28, 52, 7, 12, f.hair); ell(g, 72, 52, 7, 12, f.hair); g.fillStyle = shade('#e0b08c', 0.85); g.fillRect(43, 60, 14, 10); ell(g, 50, 47, f.fat ? 18 : 15.5, 20, '#e0b08c'); ell(g, 50, 27, 16, 7, f.hair);
    g.fillStyle = '#fff'; g.fillRect(41, 43, 7, 4); g.fillRect(53, 43, 7, 4); g.fillStyle = '#2a1d15'; g.fillRect(44, 43, 3, 4); g.fillRect(55, 43, 3, 4); g.fillStyle = shade(f.hair, 0.6); g.fillRect(40, 38, 9, 2.4); g.fillRect(52, 38, 9, 2.4); poly(g, [[50, 45], [54, 55], [48, 55]], '#c98f6c'); g.fillStyle = '#9b5145'; g.fillRect(45, 60, 11, 2); if (f.spec) { g.strokeStyle = '#4b4238'; g.lineWidth = 1.4; g.strokeRect(39, 41, 10, 8); g.strokeRect(52, 41, 10, 8); }
    if (f.hat) { poly(g, [[16, 30], [30, 12], [50, 6], [70, 12], [84, 30], [50, 23]], f.hat); g.strokeStyle = f.trim || '#d9b24b'; g.lineWidth = 2; g.beginPath(); g.moveTo(16, 30); g.lineTo(50, 23); g.lineTo(84, 30); g.stroke(); }
  };
  R.resize(); return R;
})();
