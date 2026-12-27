'use strict';
// The White Rose: rules, map and detectives. No drawing in here, so it can be run and tested without a browser.
// York today, on its real streets (see map.js). The list of liberties is in the README.
const Rose = (() => {
  const M = typeof RoseMap !== 'undefined' ? RoseMap : require('./map.js');
  const nodes = M.nodes.map(([x, y, name], i) => ({ i, x, y, name: M.place[i] || name, place: !!M.place[i], cab: M.hubs.includes(i), landing: M.landings.includes(i) })), N = nodes.length;
  // three ways about: on foot everywhere, the bus along the main streets, and the trolley, a few stops far apart. (In map.js the bus routes are filed as trolley and the trolley stops as motor.)
  const E = { foot: M.foot, bus: M.trolley, trolley: M.motor, creek: M.creek };
  const adj = {}; for (const k in E) { adj[k] = nodes.map(() => []); for (const [a, b] of E[k]) { adj[k][a].push(b); adj[k][b].push(a); } }
  const WAYS = ['foot', 'bus', 'trolley'], dadj = nodes.map((n, i) => [...new Set(WAYS.flatMap(k => adj[k][i]))]);
  const D = nodes.map((n, s) => { const d = new Array(N).fill(99); d[s] = 0; const q = [s]; for (let h = 0; h < q.length; h++) for (const m of dadj[q[h]]) if (d[m] > d[q[h]] + 1) { d[m] = d[q[h]] + 1; q.push(m); } return d; });

  // tickets: each detective starts with tix, the White Rose with mine, and every ticket a detective spends is handed to her. She has one dark ticket for each detective
  const CFG = { turns: 24, drops: 4, seen: [3, 8, 13, 18, 24], tecs: 5, twice: 2, tix: { foot: 10, bus: 8, trolley: 4 }, mine: { foot: 4, bus: 3, trolley: 3 } };
  const DROPS = nodes.filter(q => q.place).map(q => q.i);
  const TECS = ['Detective Thorn', 'Detective Briar', 'Detective Bramble', 'Detective Burr', 'Detective Nettle'];

  function fresh(rnd = Math.random, cfg = {}) {
    const c = { ...CFG, ...cfg }, pick = a => a[Math.floor(rnd() * a.length)], all = nodes.map(q => q.i), tecs = [];
    // everybody draws a starting spot: the detectives well apart from each other, the White Rose well away from them all
    for (let tries = 0; tecs.length < c.tecs; tries++) { const t = pick(all); if (!tecs.includes(t) && tecs.every(o => D[o][t] >= (tries < 3000 ? 5 : 1))) tecs.push(t); }
    const startPool = all.filter(s => tecs.every(t => D[t][s] >= 4)), start = pick(startPool), drops = [];
    for (let tries = 0; drops.length < c.drops && tries < 4000; tries++) { const d = pick(tries < 400 && drops.length < Math.min(2, DROPS.length) ? DROPS : all); if (d !== start && !tecs.includes(d) && !drops.includes(d) && drops.every(o => D[o][d] >= 5) && D[start][d] >= 4) drops.push(d); }
    return { twice: c.twice, tix: tecs.map(() => ({ ...c.tix })), my: { ...c.mine }, cfg: c, turn: 0, pos: start, tecs, drops, done: [], dark: c.dark == null ? c.tecs : c.dark, log: [], last: null, lastTurn: 0, maybe: startPool, over: null, rnd };
  }
  // every move the White Rose may make: { to, way, dark }
  function moves(g) {
    const out = [], free = n => !g.tecs.includes(n);
    for (const k of WAYS) if (g.my[k] > 0) for (const n of adj[k][g.pos]) if (free(n)) out.push({ to: n, way: k, dark: false });
    if (g.dark > 0) { for (const k of WAYS) for (const n of adj[k][g.pos]) if (free(n)) out.push({ to: n, way: k, dark: true }); for (const n of adj.creek[g.pos]) if (free(n)) out.push({ to: n, way: 'creek', dark: true }); }
    return out;
  }
  const spread = (set, ways, g) => [...new Set(set.flatMap(n => ways.flatMap(k => adj[k][n])))].filter(n => !g.tecs.includes(n));
  // the White Rose moves, then the detectives. Returns what happened, for the screen to tell
  function play(g, m, twice) {
    if (g.over) return []; const ev = []; g.turn++; g.pos = m.to; if (m.dark) g.dark--; else g.my[m.way]--; if (twice && g.twice > 0 && g.turn < g.cfg.turns) g.twice--; else twice = false;
    g.maybe = spread(g.maybe, m.dark ? [...WAYS, 'creek'] : [m.way], g); const drop = g.drops.includes(m.to) && !g.done.includes(m.to), seen = g.cfg.seen.includes(g.turn) || drop;
    g.log.push({ turn: g.turn, way: m.dark ? 'dark' : m.way, at: seen ? m.to : null, drop });
    if (drop) { g.done.push(m.to); ev.push({ type: 'drop', at: m.to }); }
    if (seen) { g.maybe = [m.to]; g.last = m.to; g.lastTurn = g.turn; if (!drop) ev.push({ type: 'seen', at: m.to }); }
    const left = g.drops.filter(d => !g.done.includes(d));
    if (twice) { g.log[g.log.length - 1].twice = true; if (!moves(g).length) { g.over = 'cornered'; ev.push({ type: 'cornered' }); } return ev; }
    g.tecs.forEach((t, i) => {
      // each detective takes a different guess at where she is, and closes on it; when the guesses are many, they also watch the drops
      const cand = g.maybe.length ? g.maybe : [g.last == null ? g.tecs[0] : g.last], goal = cand.slice().sort((a, b) => D[t][a] - D[t][b])[Math.min(cand.length - 1, Math.floor(i * cand.length / g.tecs.length))];
      const guard = g.maybe.length > 6 && left.length ? left[i % left.length] : null, tx = g.tix[i], how = {}; for (const k of ['trolley', 'bus', 'foot']) if (tx[k] > 0) for (const n of adj[k][t]) if (!how[n] || tx[k] >= tx[how[n]]) how[n] = k; const opts = [t, ...Object.keys(how).map(Number)].filter(n => n === t || !g.tecs.includes(n));
      const score = n => (guard != null ? D[n][guard] * 0.7 : 0) + D[n][goal] + cand.reduce((s, q) => s + D[n][q], 0) / cand.length * 0.6 - Math.min(...g.tecs.filter((o, j) => j !== i).map(o => D[n][o]), 4) * 0.25 + (n === t ? 0.4 : 0) + g.rnd() * 0.05;
      let best = opts[0]; for (const n of opts) if (g.maybe.includes(n) && g.maybe.length <= 2) { best = n; break; } else if (score(n) < score(best)) best = n;
      if (best !== t) { tx[how[best]]--; g.my[how[best]]++; ev.push({ type: 'tec', i, from: t, to: best, way: how[best] }); g.tecs[i] = best; } g.maybe = g.maybe.filter(n => n !== best);
    });
    if (g.tecs.includes(g.pos)) { g.over = 'caught'; ev.push({ type: 'caught', by: g.tecs.indexOf(g.pos) }); }
    else if (g.turn >= g.cfg.turns) { g.over = 'won'; ev.push({ type: 'won' }); }
    else if (!moves(g).length) { g.over = 'cornered'; ev.push({ type: 'cornered' }); }
    return ev;
  }
  return { M, nodes, E, adj, D, CFG, TECS, WAYS, fresh, moves, play };
})();
if (typeof module !== 'undefined') module.exports = Rose;
