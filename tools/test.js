// Checks on the rules, played out over many whole games. Run: node tools/test.js
// Fails (exit 1) if a draw or a move ever breaks a rule of the game.
const R = require('../rules.js'), assert = require('assert');
let seed = 11; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
let games = 0;
for (const tecs of [3, 4, 5]) for (const drops of [0, 4]) for (let i = 0; i < 300; i++) {
  const g = R.fresh(rnd, { tecs, drops, sharp: tecs > 3 && drops ? R.SHARP : null });
  // the draw
  assert.strictEqual(g.tecs.length, tecs); assert.strictEqual(new Set(g.tecs).size, tecs, 'two detectives on one spot');
  for (const a of g.tecs) for (const b of g.tecs) if (a !== b) assert(R.D[a][b] >= 3, 'detectives start too close: ' + R.D[a][b]);
  for (const t of g.tecs) assert(R.D[t][g.pos] >= 4, 'she starts too near a detective');
  assert(g.maybe.length >= 20 && g.maybe.includes(g.pos), 'the draw left her too few spots to start on: ' + g.maybe.length);
  assert.strictEqual(g.drops.length, drops, 'not every flag was placed'); assert(!g.drops.includes(g.pos), 'she starts on a flag');
  for (const d of g.drops) assert(R.D[g.pos][d] >= 4 && !g.tecs.includes(d), 'a flag is too near a start');
  // the chase
  const passes = () => g.tix.reduce((s, t) => s + t.foot + t.bus + t.trolley, 0) + g.my.foot + g.my.bus + g.my.trolley;
  let total = passes(), guard = 0;
  while (!g.over) {
    assert(++guard < 200, 'the game never ends');
    const a = R.roseAI(g); if (!a) { R.finish(g); break; }
    assert(R.moves(g).some(m => m.to === a.m.to && m.way === a.m.way && m.dark === a.m.dark), 'she made a move that is not allowed');
    assert(!g.tecs.includes(a.m.to), 'she moved onto a detective');
    const dark = a.m.dark, ev = R.rose(g, a.m, a.twice); if (!dark) total--;
    assert(g.dark >= 0 && g.twice >= 0 && Object.values(g.my).every(v => v >= 0), 'she spent a pass she did not have');
    assert.strictEqual(passes(), total, 'a pass was lost or made up');
    const l = g.log[g.log.length - 1]; if (g.cfg.seen.includes(g.turn)) assert.strictEqual(l.at, g.pos, 'she was not shown on a reveal move');
    assert(g.over || g.maybe.includes(g.pos), 'the detectives ruled out the spot she is really on');
    if (g.over || l.twice) continue;
    g.tecs.forEach((x, k) => { const m = R.tecAI(g, k); assert(m || !R.tecOpts(g, k).length, 'a detective stood still when she could have moved'); if (m) assert(R.tecOpts(g, k).some(o => o.to === m.to && o.way === m.way), 'a detective made a move that is not allowed'); R.tecGo(g, k, m); });
    assert.strictEqual(new Set(g.tecs).size, tecs, 'two detectives on one spot'); assert.strictEqual(passes(), total, 'a pass was lost or made up');
    assert(g.tix.every(t => Object.values(t).every(v => v >= 0)), 'a detective spent a pass she did not have');
    R.finish(g);
  }
  assert(['won', 'caught', 'cornered'].includes(g.over)); assert(g.turn <= g.cfg.turns, 'the game ran past midnight');
  if (g.over === 'won') assert.strictEqual(g.turn, g.cfg.turns); if (g.over === 'caught') assert(g.tecs.includes(g.pos));
  games++;
}
// the board
const N = R.nodes.length, bus = new Set(R.E.bus.flat()), trolley = new Set(R.E.trolley.flat());
assert(R.D.every(row => row.every(d => d < 99)), 'a spot cannot be reached');
assert(R.adj.foot.every(a => a.length >= 2), 'a dead-end spot');
assert([...trolley].every(n => bus.has(n)), 'a trolley stop is not a bus stop');
// one ride, put in by hand, is a single long block: Boundary and Maple to George and Boundary. Every other ride is two walks or more
assert(R.E.bus.filter(([a, b]) => R.adj.foot[a].includes(b)).every(([a, b]) => [R.nodes[a].name, R.nodes[b].name].sort().join('|') === 'Boundary and Maple|George and Boundary'), 'a bus ride no longer than a walk');
assert([...bus].every(n => R.adj.bus[n].length >= 2), 'a bus line that just ends');
// the lines: what the board shows has to be what the rules allow
const via = R.M.via;
for (const k of ['bus', 'trolley']) {
  const stops = k === 'bus' ? bus : trolley, rides = via[k];
  // a bus calls at every stop it passes (the trolley is an express, and may pass bus stops)
  if (k === 'bus') rides.forEach(v => assert(!v.slice(1, -1).some(n => bus.has(n)), 'a bus ride passes a stop without calling: ' + v.map(n => n + 1).join('-')));
  rides.forEach(v => { assert(new Set(v).size === v.length, 'a ride visits a spot twice'); for (let i = 1; i < v.length; i++) assert(R.adj.foot[v[i - 1]].includes(v[i]), 'a ride leaves the roads between ' + (v[i - 1] + 1) + ' and ' + (v[i] + 1)); });
  // no stop is the end of a line: its rides leave it at least two ways
  for (const s of stops) assert(new Set(rides.filter(v => v[0] === s || v[v.length - 1] === s).map(v => (v[0] === s ? v[1] : v[v.length - 2]))).size >= 2, 'every ' + k + ' ride from ' + (s + 1) + ' leaves the same way');
  // blue lines meet only at stops: every bus ride is its own line, and no plain spot is on two of them. So nothing forks, joins or crosses between stops, and what leaves a stop on the board is exactly where its buses go
  const line = R.nodes.map(() => new Set()); rides.forEach(v => { for (let i = 1; i < v.length; i++) { line[v[i - 1]].add(v[i]); line[v[i]].add(v[i - 1]); } });
  if (k === 'bus') { const on = {}; rides.forEach(v => v.slice(1, -1).forEach(n => { assert(!(n in on), 'two blue lines meet at plain spot ' + (n + 1)); on[n] = 1; })); }
}
// two blue lines never share the last stretch into a spot. A spot can stand for two corners a short way apart; walks that come in by the other corner are drawn along the same road for a while, and two lines doing that read as one line running past the stop
{ const M = R.M, P = R.nodes, stub = {}, busWalk = new Set(); Object.values(M.via.bus).forEach(v => { for (let i = 1; i < v.length; i++) { busWalk.add(v[i - 1] + '|' + v[i]); busWalk.add(v[i] + '|' + v[i - 1]); } });
  M.foot.forEach((e, i) => { const g = M.geo[i]; if (!g.length) return; for (const n of e) { const o = e[0] === n ? e[1] : e[0]; if (!busWalk.has(n + '|' + o)) continue; const q = [[g[0], g[1]], [g[g.length - 2], g[g.length - 1]]].sort((a, b) => Math.hypot(a[0] - P[n].x, a[1] - P[n].y) - Math.hypot(b[0] - P[n].x, b[1] - P[n].y))[0]; if (Math.hypot(q[0] - P[n].x, q[1] - P[n].y) <= 62) continue; (stub[n] = stub[n] || []).forEach(([p, w]) => assert(Math.hypot(p[0] - q[0], p[1] - q[1]) >= 25, `blue lines from ${w + 1} and ${o + 1} share the road into ${n + 1}`)); stub[n].push([q, o]); } }); }
// two walks out of one spot never lie on the same road: sampled every 10 m, no pair of drawn walks with a spot in common shares 60 m or more
{ const M = R.M, P = R.nodes, pts = M.foot.map((e, i) => { const g = M.geo[i], p = []; for (let k = 0; k < g.length; k += 2) p.push([g[k], g[k + 1]]); return p; }), dseg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  const samp = p => { const o = []; for (let k = 1; k < p.length; k++) { const n = Math.max(1, Math.round(Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]) / 10)); for (let j = 0; j <= n; j++) o.push([p[k - 1][0] + (p[k][0] - p[k - 1][0]) * j / n, p[k - 1][1] + (p[k][1] - p[k - 1][1]) * j / n]); } return o; }, S = pts.map(samp);
  for (let i = 0; i < M.foot.length; i++) for (let j = i + 1; j < M.foot.length; j++) { if (pts[i].length < 2 || pts[j].length < 2 || !M.foot[i].some(n => M.foot[j].includes(n))) continue; const n = S[i].filter(q => pts[j].some((r, k) => k && dseg(q, pts[j][k - 1], r) < 5)).length; assert(n < 6, `walks ${M.foot[i].map(n => n + 1).join('-')} and ${M.foot[j].map(n => n + 1).join('-')} share a road`); } }
// no line seems to run past a spot: two drawn walks into a spot never meet each other more than 50 m from where the spot is drawn
{ const M = R.M, P = R.nodes; P.forEach((p, s) => { const c = []; M.foot.forEach((e, i) => { const g = M.geo[i]; if (!e.includes(s) || !g.length) return; const q = [[g[0], g[1]], [g[g.length - 2], g[g.length - 1]]].sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.y) - Math.hypot(b[0] - p.x, b[1] - p.y))[0]; if (Math.hypot(q[0] - p.x, q[1] - p.y) <= 50) return; assert(!c.some(r => Math.hypot(r[0] - q[0], r[1] - q[1]) < 25), `walks into ${s + 1} meet away from the spot`); c.push(q); }); }); }
// the bus lines hang together: two stops under 900 m apart are never five rides or more from each other
{ const P = R.nodes, st = [...bus]; for (const a of st) { const d = { [a]: 0 }, q = [a]; for (const u of q) for (const v of R.adj.bus[u]) if (!(v in d)) { d[v] = d[u] + 1; q.push(v); } for (const b of st) if (b > a && Math.hypot(P[a].x - P[b].x, P[a].y - P[b].y) < 900) assert(d[b] < 5, `bus stops ${a + 1} and ${b + 1} are close by but ${d[b]} rides apart`); } }
// no two blue lines share a road. Each ride is traced along its walks and sampled every 12 m; away from the stops at its two ends, no stretch of 36 m or more may lie within 7 m of another ride
{ const M = R.M, P = R.nodes, G = {}; M.foot.forEach((e, i) => { const g = M.geo[i], pts = []; if (g.length) for (let k = 0; k < g.length; k += 2) pts.push([g[k], g[k + 1]]); else pts.push([P[e[0]].x, P[e[0]].y], [P[e[1]].x, P[e[1]].y]); const near = n => Math.hypot(pts[0][0] - P[n].x, pts[0][1] - P[n].y) <= Math.hypot(pts[pts.length - 1][0] - P[n].x, pts[pts.length - 1][1] - P[n].y); G[e[0] + '|' + e[1]] = near(e[0]) ? pts : pts.slice().reverse(); G[e[1] + '|' + e[0]] = G[e[0] + '|' + e[1]].slice().reverse(); });
  const line = v => { const out = [[P[v[0]].x, P[v[0]].y]]; for (let i = 1; i < v.length; i++) out.push(...G[v[i - 1] + '|' + v[i]], [P[v[i]].x, P[v[i]].y]); return out; }, dseg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  const rides = Object.values(M.via.bus), lines = rides.map(line);
  rides.forEach((v, i) => { const ends = [v[0], v[v.length - 1]], L = lines[i], pts = []; for (let k = 1; k < L.length; k++) { const d = Math.hypot(L[k][0] - L[k - 1][0], L[k][1] - L[k - 1][1]), n = Math.max(1, Math.round(d / 12)); for (let j = 1; j <= n; j++) pts.push([L[k - 1][0] + (L[k][0] - L[k - 1][0]) * j / n, L[k - 1][1] + (L[k][1] - L[k - 1][1]) * j / n]); }
    rides.forEach((w, j) => { if (j === i) return; let run = 0; for (const p of pts) { const free = ends.every(n => Math.hypot(p[0] - P[n].x, p[1] - P[n].y) > 90), close = free && lines[j].some((q, k) => k && dseg(p, lines[j][k - 1], q) < 7); run = close ? run + 1 : 0; assert(run < 3, `blue lines ${v.map(n => n + 1).join('-')} and ${w.map(n => n + 1).join('-')} share a road`); } }); }); }
console.log(`ok: ${games} games, ${N} spots, ${bus.size} bus stops, ${trolley.size} trolley stops`);
