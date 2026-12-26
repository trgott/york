'use strict';
// Night work: what guards see and hear, how they hunt, and what you can do about it.
const Sneak = (() => {
  const S = {}, skill = k => G.save.skills[k];
  S.reset = () => { S.stones = []; S.rings = []; S.aim = null; S.box = null; S.uses = { crane: 2, huber: 2, will: 3 }[G.save.friend] || 0; S.spotted = 0; };
  const guards = () => G.ents.filter(e => e.guard2 && !e.down);
  S.chased = () => (G.ents ? G.ents.filter(e => e.guard2 && !e.down && e.st === 'chase').length : 0);
  S.watched = () => guards().some(e => e.st === 'chase' && dist(e, G.p) < 420);

  // ---------- Making guards ----------
  S.guard = (type, x, y, route, o = {}) => spawn(type, x, y, { guard2: true, ctl: think, mission: true, role: 'guard', lantern: true, st: 'patrol', sus: 0, saw: 9, route, ri: 0, rn: -1, wait: Math.random() * 1.5, a: Math.random() * TAU, home: { x, y }, look: type === 'watch' ? Render.look.militia : Render.look.foe, ...o });
  const reach = e => { const p = G.p; let r = World.room ? 255 : 290; r *= p.sneak ? 0.62 : p.running ? 1.15 : 1; if (p.mount) r *= 1.25; if (e.st === 'chase') r *= 1.25; return r * (1 - 0.08 * (skill('stealth') - 1)) * (Town.has('cloak') ? 0.88 : 1) * (1 - 0.06 * Rpg.ease()) * (e.keen || 1); };
  function sees(e) { // 0 = no, otherwise how clearly
    const p = G.p, d = dist(e, p); if (p.gone || p.safeT > 0 || e.stun > 0) return 0; if (p.hid) return e.st === 'chase' && e.saw < 0.6 && d < 190 ? 1 : 0;
    const r = reach(e); if (d > r) return 0; const off = Math.abs(angDiff(e.a, Math.atan2(p.y - e.y, p.x - e.x))); if (off > (e.st === 'chase' ? 1.6 : 0.6) && !(d < 40 && !p.sneak)) return 0;
    return World.los(e, p, p.sneak) ? clamp(1.35 - d / r, 0.3, 1.1) : 0;
  }
  function notice(e, dt) {
    const p = G.p, d = dist(e, p), v = sees(e), pass = G.save.friend === 'crane' && !p.running && !p.sneak && !(S.box && S.box.open) ? 0.4 : Town.side('song') === 2 && e.type === 'agent' && !e.fell ? 0.7 : 1;
    if (v) { e.saw = 0; e.last = { x: p.x, y: p.y }; e.sus = Math.min(1, e.sus + v * dt * (p.sneak ? 0.95 : 1.55) * pass); }
    else { e.saw += dt; const n = p.noise * (World.los(e, p) ? 1 : 0.6); if (d < n && !p.hid) { e.last = { x: p.x, y: p.y }; e.sus = Math.max(e.sus, Math.min(0.72, e.sus + dt * 0.9)); } else if (e.st !== 'chase') e.sus = Math.max(0, e.sus - dt * 0.2); }
    return v;
  }
  S.notice = notice;
  S.raise = (e, quiet) => { if (e.st !== 'chase') { if (!quiet) { S.spotted++; bark(e, e.type === 'watch' ? pick(['Curfew! Stop there!', 'You! Hold!']) : pick(['Intruder!', 'There! After them!', 'Stop that rider!']), 2); Sfx.alarm(); Input.rumble(0.4, 0.6, 250); } } e.st = 'chase'; e.sus = 1; e.lf = null; e.last = e.last || { x: G.p.x, y: G.p.y }; };
  function alarm(e) { S.raise(e); for (const q of guards()) if (q !== e && q.type === e.type && dist(q, e) < (World.room ? 300 : 340)) { q.last = { ...e.last }; q.saw = 0.5; S.raise(q, true); } }
  S.hear = (x, y, r) => { S.rings.push({ x, y, r, t: 0.6 }); for (const e of guards()) if (dist(e, { x, y }) < r && e.st !== 'chase') { e.last = { x, y }; e.st = 'look'; e.lookT = 0; e.lf = null; e.sus = Math.max(e.sus, 0.35); bark(e, pick(['What was that?', 'Hm?', 'Who’s there?', 'Rats again.']), 1.8); } };

  // ---------- What a guard does ----------
  function think(e, dt) {
    const p = G.p, v = notice(e, dt), d = dist(e, p); if (onScreen(e) || skill('observation') >= 3) e.side = 'foe'; e.hop = (e.hop || 0) - dt;
    if (e.settled > 0) { e.settled -= dt; e.sus = 0; e.moving = false; return; }
    if (e.sus >= 1 && e.st !== 'chase') alarm(e);
    if (e.st === 'chase') {
      if (e.saw < 1.2 && !p.hid) e.last = { x: p.x, y: p.y };
      if (!p.hid || e.saw < 0.6) if (d < (p.mount ? 50 : p.hid ? 80 : 38) && p.safeT <= 0) { if (p.hid) S.unhide(); return grab(e); }
      if (e.saw > 5.5) { e.st = 'patrol'; e.sus = 0.3; e.rn = -1; bark(e, pick(['Lost them.', 'Gone. Curse it.', 'Nobody. Again.'])); return; }
      if (G.barriers.some(b => Math.hypot(b.x - e.x, b.y - e.y) < 34) && e.hop < 0 && !e.mounted) { e.stun = 0.75; e.hop = 2.5; return; } // climbing after you is slow
      const sp = e.mounted ? 262 - 14 * Rpg.ease() : e.speed; if (e.saw < 1.2) return goTo(e, p, sp, dt, G.field);
      if (dist(e, e.last) < 44 || e.saw > 3.8) { e.moving = false; e.a += Math.sin(G.time * 2.4 + e.home.x) * dt * 3.4; return; }
      if (!e.lf) e.lf = World.flood(e.last.x, e.last.y); return goTo(e, e.last, sp, dt, e.lf);
    }
    if (e.st === 'look') {
      if (!v && dist(e, e.last) > 40 && (e.lookT += dt) < 6) { if (!e.lf) e.lf = World.flood(e.last.x, e.last.y); return goTo(e, e.last, 84, dt, e.lf); }
      if (v) { e.moving = false; e.a += angDiff(e.a, Math.atan2(p.y - e.y, p.x - e.x)) * Math.min(1, dt * 6); e.lf = null; return; }
      e.moving = false; e.lookT += dt; e.a += Math.sin(G.time * 1.9 + e.home.y) * dt * 2.6; if (e.lookT > 8.5 || (dist(e, e.last) < 40 && e.sus < 0.05)) { e.st = 'patrol'; e.rn = -1; } return;
    }
    if (e.sus > 0.42) { e.st = 'look'; e.lookT = 0; e.lf = null; bark(e, pick(['Who goes there?', 'Hm?', 'Show yourself.']), 1.8); return; }
    const body = G.ents.find(q => q.down && q.guard2 && !q.found && dist(q, e) < 170 && World.los(q, e)); if (body) { body.found = true; e.last = { x: body.x, y: body.y }; e.st = 'look'; e.lookT = 0; e.lf = null; e.sus = 0.7; bark(e, 'What happened to you?', 2.5); return; }
    if (!e.route || e.wait > 0) { e.wait -= dt; e.moving = false; e.a += Math.sin(G.time * 1.3 + e.home.x) * dt * 1.5; return; }
    const [x, y] = e.route[e.ri], q = { x, y }; if (dist(e, q) < 26) { e.ri = (e.ri + 1) % e.route.length; e.wait = 1.1 + Math.random() * 1.4; return; }
    if (e.rn !== e.ri) { e.rn = e.ri; e.rf = World.flood(x, y); } goTo(e, q, 58, dt, e.rf);
  }
  function grab(e) {
    const p = G.p; if (e.cool > 0 || p.held) return;
    if (p.mount) { if (p.mount.v < 95) { dismount(); p.safeT = 0.25; float(p.x, p.y - 30, 'Dragged off your horse!', '#ff9d86'); } else { hit(5); e.cool = 2; e.stun = 0.9; } return; }
    if (G.time - (p.grabAt || -99) > 12) p.grabs = 0; p.grabAt = G.time; p.held = { by: e, need: Math.min(8, 5 + (p.grabs || 0)), t: 2.8 }; p.grabs = (p.grabs || 0) + 1; p.sneak = false; Sfx.punch(0); Input.rumble(0.8, 0.5, 250);
  }
  function hit(n) { const p = G.p; p.hp -= n; p.hurtT = 0.45; p.hitT = 6; Render.cam.shake = 9; Input.rumble(0.7, 0.4, 160); Sfx.punch(0); if (p.hp <= 0) { p.hp = 0; caught(); } }
  function caught() { G.p.held = null; ended('Caught. They lock you in a root cellar with a great many turnips.'); }
  // Struggling free: tap the strike button. Holding it works too, only slower.
  S.struggle = dt => { const p = G.p, h = p.held, I = Input; p.moving = false; h.t -= dt; h.hold = I.down('attack') ? (h.hold || 0) + dt : 0; if (I.hit('attack') || I.hit('use')) h.need--; else if (h.hold > 0.28) { h.hold = 0; h.need--; } Render.cam.shake = 3;
    if (h.need <= 0) { p.held = null; p.safeT = 2.2; Sfx.slam(0); Input.rumble(1, 0.5, 200); Render.cam.shake = 11; float(p.x, p.y - 34, 'Broke free!', '#b9e07a'); for (const e of guards()) if (dist(e, p) < 110) { const a = Math.atan2(e.y - p.y, e.x - p.x); e.stun = 3; e.kx = Math.cos(a) * 420; e.ky = Math.sin(a) * 420; } hit(9); }
    else if (h.t <= 0) { p.held = null; p.safeT = 1; hit(34); } };

  // ---------- Your side of it ----------
  const HAY = World.props.filter(q => q.k === 'hay').map(q => ({ x: q.x, y: q.y, name: 'hay' }));
  S.extra = [[985, 2050], [790, 2200], [745, 1985], [1580, 1470], [1560, 1935], [1180, 1928], [2050, 1500], [1905, 1880], [1075, 1600]].map(([x, y]) => ({ x, y, name: 'hay', made: true }));
  S.hides = () => World.room ? World.room.furn.filter(f => f.k === 'sacks').map(f => ({ x: f.x + f.w / 2, y: f.y + f.h / 2, r: Math.max(f.w, f.h) / 2 + 24, name: 'sacks' })) : [...HAY, ...S.extra];
  S.nearHide = () => { let b = null, bd = 1e9; for (const h of S.hides()) { const d = dist(h, G.p); if (d < (h.r || 44) && d < bd) { bd = d; b = h; } } return b; };
  S.hide = h => { const p = G.p; p.hid = { ...h, bx: p.x, by: p.y }; p.x = h.x; p.y = h.y; p.sneak = true; Sfx.paper(); };
  S.unhide = () => { const p = G.p; if (!p.hid) return; p.x = p.hid.bx; p.y = p.hid.by; p.hid = null; Sfx.paper(); };
  S.strike = () => { // a shove up close, a thrown pebble otherwise
    const p = G.p; if (p.cool > 0) return; let e = null, bd = 58; for (const q of guards()) { const d = dist(q, p); if (d < bd) { bd = d; e = q; } }
    if (e) { p.swing = 0.22; p.aim = Math.atan2(e.y - p.y, e.x - p.x); p.a = p.aim; p.aimT2 = 0.3; p.cool = 0.55; const back = e.st !== 'chase' && e.sus < 0.9 && !e.mounted && Math.abs(angDiff(e.a, p.aim)) < 1.1;
      if (back) { e.hp = 1; hurt(e, 5, p, 'fists'); e.downT = 0; Sfx.slam(0); float(e.x, e.y - 26, 'Out cold!', '#b9e07a'); S.hear(e.x, e.y, 95); } else { e.stun = 1.1; e.kx = Math.cos(p.aim) * 380; e.ky = Math.sin(p.aim) * 380; e.last = { x: p.x, y: p.y }; e.saw = 0; Sfx.punch(0); if (e.st !== 'chase') alarm(e); } Input.rumble(0.6, 0.4, 130); return; }
    const t = S.target(); p.cool = 0.75; p.swing = 0.2; Sfx.swing(); S.stones.push({ x: p.x, y: p.y, x0: p.x, y0: p.y, x1: t.x, y1: t.y, t: 0 });
  };
  S.target = () => { const p = G.p, I = Input; let d = 210, a = p.aim; if (I.mouse.on && I.device === 'kb') { const m = Render.toWorld(I.mouse.x, I.mouse.y); d = clamp(dist(m, p), 60, 320); } else if (I.aim.on) d = 90 + 230 * Math.hypot(I.aim.x, I.aim.y); while (d > 30 && World.inBuilding(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d)) d -= 12; const t = { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d }; return World.los(p, t) ? t : { x: p.x + Math.cos(a) * d * 0.5, y: p.y + Math.sin(a) * d * 0.5 }; };
  S.fire = () => { const p = G.p; if (p.cool > 0) return; p.cool = 0.8; p.aimT2 = 0.5; G.shotUsed = true; shoot(p, p.aim, 'player'); p.weapon = 'fists'; S.rings.push({ x: p.x, y: p.y, r: 700, t: 1 }); for (const e of guards()) if (dist(e, p) < 1300) { e.last = { x: p.x, y: p.y }; e.saw = 0.5; S.raise(e, true); } UI.toast('That woke half of York. Run!', 4); };
  S.ability = () => {
    const f = G.save.friend, p = G.p; if (!f) return UI.toast('You came alone tonight.', 3); if (S.uses <= 0) return UI.toast('Your friend has done all they can tonight.', 3); const close = guards().filter(e => dist(e, p) < (f === 'will' ? 420 : 190));
    if (f === 'will') { const t = S.target(); S.uses--; Sfx.whistle(); float(p.x, p.y - 34, 'Hoo! Hoo!'); const far = { x: p.x + (t.x - p.x) * 1.35, y: p.y + (t.y - p.y) * 1.35 }; S.hear(World.inBuilding(far.x, far.y) ? t.x : far.x, World.inBuilding(far.x, far.y) ? t.y : far.y, 420); return; }
    if (!close.length) return UI.toast('Nobody is close enough for that.', 3); S.uses--;
    if (f === 'huber') { Sfx.slam(0); Render.cam.shake = 14; float(p.x, p.y - 34, 'Huber: “Good night!”'); p.held = null; for (const e of close) { const a = Math.atan2(e.y - p.y, e.x - p.x); e.stun = 3.6; e.sus = 0.3; e.kx = Math.cos(a) * 520; e.ky = Math.sin(a) * 520; } S.rings.push({ x: p.x, y: p.y, r: 190, t: 0.6 }); }
    if (f === 'crane') { Sfx.paper(); float(p.x, p.y - 34, 'Crane: “We are expected. Read it.”'); p.held = null; for (const e of close) { e.st = 'patrol'; e.sus = 0; e.rn = -1; e.settled = 4.5; bark(e, pick(['Oh. Beg pardon.', 'That seal looks right.', 'Go on, then.'])); } }
  };
  S.tick = dt => {
    for (const s of S.stones) { s.t += dt / 0.42; const k = Math.min(1, s.t); s.x = lerp(s.x0, s.x1, k); s.y = lerp(s.y0, s.y1, k); if (s.t >= 1) { s.gone = true; Sfx.click(); S.hear(s.x1, s.y1, 250); } } S.stones = S.stones.filter(s => !s.gone);
    for (const r of S.rings) r.t -= dt; S.rings = S.rings.filter(r => r.t > 0); if (S.box && S.box.on) box(dt);
  };

  // ---------- The strongbox: stop the needle in the green, three times ----------
  S.openBox = done => { S.box = { on: true, n: 0, x: 0, dir: 1, done, green: 0.5, k: 0 }; Input.flush(); if (Case.has('key')) { S.box.on = false; S.box.open = true; Sfx.ready(); done(); } };
  function box(dt) { const b = S.box, I = Input, w = 0.1 + skill('observation') * 0.015; b.x += b.dir * dt * (0.75 + b.n * 0.2); if (b.x > 1) { b.x = 1; b.dir = -1; } if (b.x < 0) { b.x = 0; b.dir = 1; } if (I.hit('dodge') || Math.hypot(I.move.x, I.move.y) > 0.6) { b.on = false; return; }
    if (I.hit('use') || I.hit('attack')) { if (Math.abs(b.x - b.green) < w) { b.n++; b.green = 0.2 + Math.random() * 0.6; Sfx.ram(); Input.rumble(0, 0.6, 80); if (b.n >= 3) { b.on = false; b.open = true; Sfx.ready(); b.done(); } } else { Sfx.block(); b.n = Math.max(0, b.n - 1); S.hear(G.p.x, G.p.y, 300); } } }
  S.boxTick = dt => box(dt);
  S.boxWidth = () => 0.1 + skill('observation') * 0.015;

  // ---------- Drawing ----------
  S.draw = see => {
    if (Debate.on) return; const { c, ell } = Pixel.kit, p = G.p; if (p.hid) Pixel.hay(p.x, p.y);
    for (const e of guards()) if (see(e.x, e.y, 320)) {
      const r = reach(e), half = e.st === 'chase' ? 0.95 : 0.6, col = e.st === 'chase' ? '230,60,40' : e.sus > 0.4 || e.st === 'look' ? '245,150,50' : '255,226,130', n = 14; if (!(e.stun > 0 || e.settled > 0)) {
        c.beginPath(); c.moveTo(e.x, e.y); for (let i = 0; i <= n; i++) { const a = e.a - half + 2 * half * i / n; let d = 10; while (d < r && !World.inBuilding(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, p.sneak)) d += 10; c.lineTo(e.x + Math.cos(a) * Math.min(d, r), e.y + Math.sin(a) * Math.min(d, r)); } c.closePath(); c.fillStyle = `rgba(${col},.3)`; c.fill(); c.strokeStyle = `rgba(${col},.5)`; c.lineWidth = 1.5; c.stroke(); }
      if (e.st === 'chase') Pixel.icon('hunt', e.x, e.y - 34); else if (e.sus > 0.03) { Pixel.icon('who', e.x, e.y - 34); c.fillStyle = '#2a1c28'; c.fillRect(e.x - 16, e.y - 46, 32, 6); c.fillStyle = '#f8a838'; c.fillRect(e.x - 14, e.y - 44, 28 * Math.min(1, e.sus), 2); }
    }
    for (const r of S.rings) { c.strokeStyle = `rgba(255,240,190,${r.t * 0.8})`; c.lineWidth = 2.5; c.beginPath(); c.arc(r.x, r.y, r.r * (1 - r.t * 0.8), 0, TAU); c.stroke(); }
    for (const s of S.stones) ell(c, s.x, s.y - Math.sin(Math.min(1, s.t) * Math.PI) * 34, 4, 4, '#d9d4c8');
    if (G.night && !p.hid && !p.mount && !p.held && !(S.box && S.box.on) && (Input.aim.on || Input.mouse.on && Input.device === 'kb') && p.weapon !== 'musket') { const t = S.target(); c.strokeStyle = 'rgba(255,240,190,.65)'; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.arc(t.x, t.y, 11, 0, TAU); c.stroke(); c.setLineDash([]); }
    if (p.held) { const w = 90, k = clamp(p.held.t / 2.8, 0, 1); c.fillStyle = '#1d140c'; c.fillRect(p.x - w / 2 - 2, p.y + 26, w + 4, 12); c.fillStyle = '#e63c28'; c.fillRect(p.x - w / 2, p.y + 28, w * k, 8); }
    if (S.box && S.box.on) { const b = S.box, w = 180, x = p.x - w / 2, y = p.y - 74, g = S.boxWidth(); c.fillStyle = '#1d140c'; c.fillRect(x - 4, y - 4, w + 8, 26); c.fillStyle = '#5b4a38'; c.fillRect(x, y, w, 18); c.fillStyle = '#6f9a45'; c.fillRect(x + w * Math.max(0, b.green - g), y, w * g * 2, 18); c.fillStyle = '#fff3c8'; c.fillRect(x + w * b.x - 2, y - 3, 4, 24); for (let i = 0; i < 3; i++) ell(c, p.x - 18 + i * 18, y - 14, 5, 5, i < b.n ? '#b9e07a' : '#5b4a38'); }
  };
  return S;
})();
