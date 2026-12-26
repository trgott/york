// Can everything be reached? Fine flood fill with the player's own collision. await import('/test/audit.js?'+Date.now()); audit()
window.audit = () => {
  const S = 8, bad = [], fits = (x, y) => { const e = { x, y, r: G.p.r }; World.collide(e, G.p.r); return Math.hypot(e.x - x, e.y - y) < 0.5; };
  const fill = (sx, sy, w, h, x0 = 0, y0 = 0) => { const C = Math.ceil(w / S), R = Math.ceil(h / S), seen = new Uint8Array(C * R), q = [[Math.round((sx - x0) / S), Math.round((sy - y0) / S)]], pts = []; while (q.length) { const [i, j] = q.pop(); if (i < 0 || j < 0 || i >= C || j >= R || seen[j * C + i]) continue; seen[j * C + i] = 1; const x = x0 + i * S, y = y0 + j * S; if (!fits(x, y)) continue; pts.push([x, y]); q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]); } return pts; };
  const near = (pts, s) => pts.reduce((m, [x, y]) => Math.min(m, Math.hypot(x - s.x, y - s.y)), 1e9);
  if (!World.room) { const pts = fill(G.p.x, G.p.y, World.W - 40, World.H - 40, 20, 20); World.broadsides.forEach(b => { const d = near(pts, b); if (d > 30) bad.push(['paper', b.i, b.x | 0, b.y | 0, d | 0]); }); World.props.forEach((q, i) => { if (q.k === 'wood') { const d = near(pts, q); if (d > 38) bad.push(['wood', i, q.x | 0, q.y | 0, d | 0]); } }); G.spots.forEach(s => { const d = near(pts, s); if (d > (s.r || 56) - 4) bad.push(['out', s.label, d | 0, s.r]); }); }
  const ids = [...Town.houses.map((_, i) => 'h' + i), 'gates', 'smith', 'roberdeau', 'gaol', 'tailor', 'stable', 'friends', 'lutheran', 'reformed', 'john', 'print', 'inn', 'court', 'plough']; let rooms = 0, spots = 0;
  for (const id of ids) { try { Rpg.enter(id); } catch (e) { bad.push([id, e.message]); continue; } rooms++; const r = World.room, pts = fill(G.p.x, G.p.y, r.w, r.h); for (const s of G.spots) { spots++; const d = near(pts, s); if (d > (s.r || 56) - 4) bad.push([id, s.label, s.x | 0, s.y | 0, d | 0, s.r]); } Rpg.leave(); }
  return { rooms, spots, bad };
};
