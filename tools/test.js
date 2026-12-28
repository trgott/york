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
    g.tecs.forEach((x, k) => { const m = R.tecAI(g, k); if (m) assert(R.tecOpts(g, k).some(o => o.to === m.to && o.way === m.way), 'a detective made a move that is not allowed'); R.tecGo(g, k, m); });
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
assert(R.E.bus.every(([a, b]) => !R.adj.foot[a].includes(b)), 'a bus ride no longer than a walk');
assert([...bus].every(n => R.adj.bus[n].length >= 2), 'a bus line that just ends');
console.log(`ok: ${games} games, ${N} spots, ${bus.size} bus stops, ${trolley.size} trolley stops`);
