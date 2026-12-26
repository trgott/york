// Paste into the console (or load) to play the whole slice through a fake gamepad. Reports what happened.
// Usage: Bot.play({ id: 'xbox' | 'ps', choice: 0 | 1 | 2 })
window.Bot = (() => {
  G.testing = true;
  const ID = { xbox: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', ps: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)' };
  const pad = { id: ID.xbox, index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) };
  navigator.getGamepads = () => [pad];
  const set = (i, on) => { pad.buttons[i] = { pressed: !!on, value: on ? 1 : 0 }; }, step = n => { for (let i = 0; i < n; i++) tick(1 / 60); }, tap = i => { set(i, 1); step(2); set(i, 0); step(2); };
  let field = null, key = '', px = 0, py = 0, snag = 0, dodge = 0, da = 0;
  const steer = (t, run = true) => { if (dodge-- > 0) { pad.axes[0] = Math.cos(da); pad.axes[1] = Math.sin(da); return; } const p = G.p, k = World.cell(t.x, t.y) + ''; if (k !== key) { key = k; const bl = World.room ? World.room.blocked : World.blocked; let g = t, bd = 1e9; if (bl[World.cell(t.x, t.y)]) for (let y = -128; y <= 128; y += 32) for (let x = -128; x <= 128; x += 32) { const q = { x: t.x + x, y: t.y + y }, d = Math.hypot(x, y) + (World.los(q, t, false) ? 0 : 200); if (q.x > 0 && q.y > 0 && !bl[World.cell(q.x, q.y)] && d < bd) { bd = d; g = q; } } field = World.flood(g.x, g.y); } const a = dist(p, t) < 500 && World.los(p, t, true) ? Math.atan2(t.y - p.y, t.x - p.x) : World.downhill(field, p) ?? Math.atan2(t.y - p.y, t.x - p.x); if (Math.hypot(p.x - px, p.y - py) > 14) { px = p.x; py = p.y; snag = 0; } else if (++snag > 60) { snag = 0; dodge = 25; da = Math.random() * 6.28; } pad.axes[0] = Math.cos(a); pad.axes[1] = Math.sin(a); set(0, run && !p.reloading); };
  const halt = () => { pad.axes = [0, 0, 0, 0]; set(0, 0); set(7, 0); set(1, 0); };
  function aimAt(e) { const a = Math.atan2(e.y - G.p.y, e.x - G.p.x); pad.axes[2] = Math.cos(a); pad.axes[3] = Math.sin(a); }
  function play({ id = 'xbox', choice = 0, skill = true, max = 60 * 600, from, until } = {}) {
    if (from) { start({ ...NEW_SAVE, broad: [], done: from, knife: true, musket: true, choice: ['large', 'small', 'sealed'][choice] }); UI.open = null; document.getElementById('modal').hidden = true; }
    pad.id = ID[id]; const log = []; let seen = '', fails = 0, f = 0, stuck = 0, last = { x: 0, y: 0 };
    for (; f < max && !(until && until()); f += 1) {
      const p = G.p, m = G.mission, now = `${m ? m.i + ':' + m.stage : 'free'}`; if (now !== seen) { log.push(`${(f / 60).toFixed(0)}s ${now} hp${Math.round(p.hp)} heat${G.heat.toFixed(1)}`); seen = now; }
      if (G.mode === 'ui') { halt(); if (UI.open === 'menu' && /Try again/.test(document.getElementById('sheet').textContent)) { fails++; log.push(`FAIL ${G.endWhy} by ${G.killer} at ${Math.round(p.x)},${Math.round(p.y)} heat ${G.endHeat} timer ${G.timer && G.timer.toFixed(0)}`); if (fails > 6) break; } if (/Keep riding/.test(document.getElementById('sheet').textContent)) { tap(0); log.push(`${(f / 60).toFixed(0)}s END cash${G.save.cash}`); break; } tap(0); f += 4; continue; }
      if (G.mode !== 'play') { step(1); continue; } G.endHeat = G.heat.toFixed(1);
      halt(); const foes = G.ents.filter(e => e.side === 'foe' && !e.down && dist(e, p) < 330 && !(m && m.i === 1 && m.stage === 2)).sort((a, b) => dist(a, p) - dist(b, p)); const e = foes[0]; let t = G.target; const sp = nearSpot();
      if (m && m.i === 1 && m.stage === 4) t = L[['roberdeau', 'print', 'smith'][choice]].door;
      if (m && m.i === 1 && m.stage === 2) { if (p.mount) tap(3); const d = dist(m.buyer, p); if (d > 330 && (d > 380 || !m.data.warned)) steer(m.buyer, d > 480); step(1); continue; }
      if (e && !(m && m.i === 2 && m.stage === 3)) { const d = dist(e, p); aimAt(e); if (G.save.musket && p.loaded && d > 60 && d < 320 && World.los(e, p)) { if (p.weapon !== 'musket') { tap(5); f += 4; } else { set(7, f % 6 < 3); } } else { if (d < 70 && p.weapon === 'musket') { tap(5); f += 4; } if (d > 27) steer(e); set(7, f % (skill ? 16 : 9) < 4); } if (skill) { const w = G.ents.find(q => !q.down && ((q.wu > 0 && q.wu < 0.17 && dist(q, p) < 125) || (q.aimT > 0.85 && q.side !== 'ally'))); if (w) { const a = Math.atan2(p.y - w.y, p.x - w.x) + 1.3; pad.axes[0] = Math.cos(a); pad.axes[1] = Math.sin(a); set(1, f % 4 < 2); } else set(1, 0); } step(1); continue; }
      const cart = m && m.i === 2 && m.stage === 1 && G.horses.find(h => h.mission); const ride = m && m.i === 2 && m.stage === 3 && (G.horses.find(h => h.mission && h.fast) || p.own);
      if (cart && p.mount !== cart) { if (p.mount) tap(3); else if (nearHorse() === cart) tap(3); else steer(cart); step(1); continue; }
      if (ride && p.mount !== ride) { if (nearHorse() === ride) tap(3); else steer(ride); step(1); continue; }
      if (t) { if (sp && sp.main && dist(sp, { x: t.x, y: t.y }) < 40 && !(p.mount && p.mount.v > 80)) { tap(3); f += 4; continue; } const d = dist(t, p); if (d > 20) { steer(t, d > 200); if (p.mount && d < 110) { pad.axes[0] *= 0.5; pad.axes[1] *= 0.5; } } if (p.mount && p.mount.wind < 0.15) set(0, 0); }
      step(1); if (f % 120 === 0) { if (dist(last, p) < 6) { if (++stuck === 6) { log.push(`STUCK ${Math.round(p.x)},${Math.round(p.y)} target ${t && Math.round(t.x) + ',' + Math.round(t.y)}`); } if (stuck > 12) break; } else stuck = 0; last = { x: p.x, y: p.y }; }
    }
    halt(); Render.frame(G); return { device: Input.device, fails, seconds: Math.round(f / 60), log, save: G.save };
  }
  // Fights the five brawl rounds and reports rounds won, health left and seconds taken.
  function brawl(skill, weapon = 'fists') {
    start({ ...NEW_SAVE, broad: [], done: 3, knife: true, musket: true }); UI.open = null; document.getElementById('modal').hidden = true; halt(); G.ents = []; Object.assign(G.p, { x: L.stable.door.x, y: 1560 }); G.p.weapon = weapon; startBrawl(); let f = 0, hits = 0, hp = 100, near = 0, n = 0, slips = 0, slow = 0;
    for (; f < 60 * 240 && G.brawl && G.mode === 'play'; f++) { const p = G.p; halt(); const es = G.ents.filter(e => e.brawl && !e.down).sort((a, b) => dist(a, p) - dist(b, p)), e = es[0]; if (e) { n++; if (dist(e, p) < 45) near++; aimAt(e); const shut = skill && e.guard > 0 && !(p.counter > 0) && p.combo < 2; if (dist(e, p) > (shut ? 120 : 84)) steer(e, false); set(7, !shut && f % (skill ? 16 : 9) < 4); if (skill) { const w = es.find(q => q.wu > 0 && q.wu < 0.17 && dist(q, p) < 125); if (w) { const a = Math.atan2(p.y - w.y, p.x - w.x) + 1.3; pad.axes[0] = Math.cos(a); pad.axes[1] = Math.sin(a); set(1, f % 4 < 2); } } } if (G.slow > slow) slips++; slow = G.slow; step(1); if (p.hp < hp) hits++; hp = p.hp; }
    halt(); return { won: !G.brawl && G.mode === 'play', wave: G.brawl ? G.brawl.wave + 1 : 5, hp: Math.round(G.p.hp), seconds: Math.round(f / 60), hits, slips, closeShare: +(near / n).toFixed(2) };
  }
  return { brawl, play, tap, step, set, pad, steer, halt };
})();
