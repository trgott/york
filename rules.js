'use strict';
// The White Rose: rules, map and detectives. No drawing in here, so it can be run and tested without a browser.
// York today, on its real streets (see map.js). The list of liberties is in the README.
const Rose = (() => {
  const M = typeof RoseMap !== 'undefined' ? RoseMap : require('./map.js');
  const nodes = M.nodes.map(([x, y, name], i) => ({ i, x, y, name: M.place[i] || name, place: !!M.place[i], landing: M.landings.includes(i) })), N = nodes.length;
  // three ways about, nested: every spot is a foot spot, some are also bus stops, and a few of those are also trolley stops
  const E = { foot: M.foot, bus: M.bus, trolley: M.trolley, creek: M.creek };
  const adj = {}; for (const k in E) { adj[k] = nodes.map(() => []); for (const [a, b] of E[k]) { adj[k][a].push(b); adj[k][b].push(a); } }
  const WAYS = ['foot', 'bus', 'trolley'], dadj = nodes.map((n, i) => [...new Set(WAYS.flatMap(k => adj[k][i]))]);
  const D = nodes.map((n, s) => { const d = new Array(N).fill(99); d[s] = 0; const q = [s]; for (let h = 0; h < q.length; h++) for (const m of dadj[q[h]]) if (d[m] > d[q[h]] + 1) { d[m] = d[q[h]] + 1; q.push(m); } return d; });

  // tickets: each detective starts with tix, the White Rose with mine, and every ticket a detective spends is handed to her. She has one dark ticket for each detective
  // how sharp detectives weigh a move: the spots she could reach next, how far the team is from them, the distance to this detective's own guess, and standing on a spot she may be on
  const SHARP = [0.05, 1, 0.9, 1];
  const CFG = { turns: 24, drops: 4, seen: [3, 8, 13, 18, 24], tecs: 5, twice: 2, tix: { foot: 10, bus: 8, trolley: 4 }, mine: { foot: 4, bus: 3, trolley: 3 } };
  // the detectives' starting cards: the bus stops, so nobody starts the night stranded at the edge of town
  const DECK = [...new Set(E.bus.flat())];
  const DROPS = nodes.filter(q => q.place).map(q => q.i);
  const TECS = ['Detective Thorn', 'Detective Briar', 'Detective Bramble', 'Detective Burr', 'Detective Nettle'];

  function fresh(rnd = Math.random, cfg = {}) {
    const c = { ...CFG, ...cfg }, pick = a => a[Math.floor(rnd() * a.length)], all = nodes.map(q => q.i); let tecs, startPool;
    // everybody draws a starting spot: the detectives well apart from each other, the White Rose well away from them all. If the detectives' draw leaves her fewer than 20 spots to start on (now and then it left none), they draw again
    do { tecs = []; for (let tries = 0; tecs.length < c.tecs; tries++) { const t = pick(DECK); if (!tecs.includes(t) && tecs.every(o => D[o][t] >= Math.max(1, 5 - Math.floor(tries / 400)))) tecs.push(t); }   // five moves apart if the draw allows, else four, else three
      startPool = all.filter(s => tecs.every(t => D[t][s] >= 4)); } while (startPool.length < 20);
    const start = pick(startPool), drops = [];
    for (let tries = 0; drops.length < c.drops && tries < 4000; tries++) { const d = pick(tries < 400 && drops.length < Math.min(2, DROPS.length) ? DROPS : all); if (d !== start && !tecs.includes(d) && !drops.includes(d) && drops.every(o => D[o][d] >= Math.max(2, 5 - Math.floor(tries / 800))) && D[start][d] >= 4) drops.push(d); }
    return { twice: c.twice, tix: tecs.map(() => ({ ...c.tix })), my: { ...c.mine }, cfg: c, turn: 0, pos: start, tecs, drops, done: [], dark: c.dark == null ? c.tecs : c.dark, log: [], last: null, lastTurn: 0, maybe: startPool, over: null, rnd, hist: [{ who: 'start', turn: 0, pos: start, tecs: tecs.slice() }] };
  }
  // every move the White Rose may make: { to, way, dark }
  function moves(g) {
    const out = [], free = n => !g.tecs.includes(n);
    for (const k of WAYS) if (g.my[k] > 0) for (const n of adj[k][g.pos]) if (free(n)) out.push({ to: n, way: k, dark: false });
    if (g.dark > 0) { for (const k of WAYS) for (const n of adj[k][g.pos]) if (free(n)) out.push({ to: n, way: k, dark: true }); for (const n of adj.creek[g.pos]) if (free(n)) out.push({ to: n, way: 'creek', dark: true }); }
    return out;
  }
  const spread = (set, ways, g) => [...new Set(set.flatMap(n => ways.flatMap(k => adj[k][n])))].filter(n => !g.tecs.includes(n));
  // the White Rose's own move. Returns what happened, for the screen to tell; the last log entry says whether it was the first half of a double
  function rose(g, m, twice) {
    if (g.over) return []; const ev = [], from = g.pos; g.turn++; g.pos = m.to; if (m.dark) g.dark--; else g.my[m.way]--; if (twice && g.twice > 0 && g.turn < g.cfg.turns) g.twice--; else twice = false;
    g.maybe = spread(g.maybe, m.dark ? [...WAYS, 'creek'] : [m.way], g); const drop = g.drops.includes(m.to) && !g.done.includes(m.to), seen = g.cfg.seen.includes(g.turn) || drop;
    g.log.push({ turn: g.turn, way: m.dark ? 'dark' : m.way, at: seen ? m.to : null, drop, twice: !!twice });
    if (drop) { g.done.push(m.to); g.dark++; ev.push({ type: 'drop', at: m.to }); }
    g.hist.push({ who: 'rose', turn: g.turn, way: m.way, dark: !!m.dark, from, to: m.to, pos: m.to, tecs: g.tecs.slice(), seen, drop });   // the whole chase, for looking back over afterwards
    if (seen) { g.maybe = [m.to]; g.last = m.to; g.lastTurn = g.turn; if (!drop) ev.push({ type: 'seen', at: m.to }); }
    if (twice && !moves(g).length) { g.over = 'cornered'; ev.push({ type: 'cornered' }); }
    return ev;
  }
  // where detective i may go: { to, way }, one for each pass she still holds
  function tecOpts(g, i) { const t = g.tecs[i], out = []; for (const k of WAYS) if (g.tix[i][k] > 0) for (const n of adj[k][t]) if (!g.tecs.includes(n)) out.push({ to: n, way: k }); return out; }
  // the computer's choice for detective i, or null when she cannot move at all. Each takes a different guess at where she is and closes on it; when the guesses are many, they also watch the roses still to be left
  function tecAI(g, i) {
    const t = g.tecs[i], left = g.drops.filter(d => !g.done.includes(d)), cand = g.maybe.length ? g.maybe : [g.last == null ? g.tecs[0] : g.last], goal = cand.slice().sort((a, b) => D[t][a] - D[t][b])[Math.min(cand.length - 1, Math.floor(i * cand.length / g.tecs.length))];
    const guard = g.maybe.length > 6 && left.length ? left[i % left.length] : null, tx = g.tix[i], how = {}; for (const k of ['trolley', 'bus', 'foot']) if (tx[k] > 0) for (const n of adj[k][t]) if (!how[n] || tx[k] >= tx[how[n]]) how[n] = k; const go = Object.keys(how).map(Number).filter(n => !g.tecs.includes(n)), opts = go.length ? go : [t];   // a detective who can move must move: she stands still only when no pass she holds leads anywhere free
    // how well the team covers every spot she could be on if this detective stood at n: the average, over those spots, of the nearest detective's distance. Each one ends up taking a different part of the net
    const others = g.tecs.filter((o, j) => j !== i), W = [0.6, 0.9, 0.6], cover = n => cand.reduce((s, q) => s + Math.min(D[n][q], ...others.map(o => D[o][q])), 0) / cand.length;
    const score = n => (guard != null ? D[n][guard] * 0.4 : 0) + cover(n) * W[0] + D[n][goal] * W[1] - (g.maybe.includes(n) ? W[2] / Math.sqrt(g.maybe.length) : 0) + (n === t ? 0.4 : 0) + g.rnd() * 1.5;
    // sharp detectives think one move on: with this detective at n, where could she be after her next move, how many such spots are there, and how far is the team from them
    const ALL = [...WAYS], sharp = n => { const team = [...others, n], now = cand.filter(q => !team.includes(q)), nx = [...new Set(now.flatMap(q => ALL.flatMap(k => adj[k][q])))].filter(q => !team.includes(q)); if (!nx.length) return -100; const far = nx.reduce((s, q) => s + Math.min(...team.map(o => D[o][q])), 0) / nx.length; return nx.length * g.cfg.sharp[0] + far * g.cfg.sharp[1] + D[n][goal] * g.cfg.sharp[2] + (cand.includes(n) ? -g.cfg.sharp[3] / cand.length : 0) + (n === t ? 0.3 : 0); };
    if (g.cfg.sharp) { let b = opts[0], bs = sharp(b); for (const n of opts) { const s = sharp(n); if (s < bs) { b = n; bs = s; } } return b === t ? null : { to: b, way: how[b] }; }
    // each move is scored once, luck and all, and the lowest score goes
    let best = opts[0], bs = score(best); for (const n of opts) { if (g.maybe.includes(n) && g.maybe.length <= 2) { best = n; break; } const s = n === opts[0] ? bs : score(n); if (s < bs) { best = n; bs = s; } }
    return best === t ? null : { to: best, way: how[best] };
  }
  // detective i makes move m (null: stays). Her pass goes to the White Rose
  function tecGo(g, i, m, ev = []) {
    if (g.over) return ev; if (m) { g.tix[i][m.way]--; g.my[m.way]++; ev.push({ type: 'tec', i, from: g.tecs[i], to: m.to, way: m.way }); const from = g.tecs[i]; g.tecs[i] = m.to; g.hist.push({ who: i, turn: g.turn, way: m.way, from, to: m.to, pos: g.pos, tecs: g.tecs.slice() }); } g.maybe = g.maybe.filter(n => n !== g.tecs[i]);
    if (g.tecs[i] === g.pos) { g.over = 'caught'; ev.push({ type: 'caught', by: i }); } return ev;
  }
  // after the last detective: is it over?
  function finish(g, ev = []) { if (g.over) return ev; if (g.turn >= g.cfg.turns) { g.over = 'won'; ev.push({ type: 'won' }); } else if (!moves(g).length) { g.over = 'cornered'; ev.push({ type: 'cornered' }); } return ev; }
  // a whole round when the player is the White Rose: she moves, then every detective
  function play(g, m, twice) { const ev = rose(g, m, twice); if (g.over || g.log[g.log.length - 1].twice) return ev; g.tecs.forEach((t, i) => tecGo(g, i, tecAI(g, i), ev)); return finish(g, ev); }
  // the computer's White Rose: keep away from the detectives, keep ways out open, go dark when they are close, and double when one is at her elbow
  const ROSE = { far: 4, near: 3, seen: 1, back: 4, hide: 0.5 };
  function roseAI(g) {
    const ms = moves(g); if (!ms.length) return null; const left = g.drops.filter(d => !g.done.includes(d)), near0 = Math.min(...g.tecs.map(t => D[t][g.pos]));
    // she does not dither: going straight back to the spot she just left, or round the same few, costs her, and so does travelling a way that leaves the detectives few spots to search
    const trail = g.hist.filter(h => h.who === 'rose' || h.who === 'start').map(h => h.pos).slice(-4, -1), shown = g.cfg.seen.includes(g.turn + 1), hid = {};
    const hide = m => { const k = m.dark ? 'dark' : m.way; if (!(k in hid)) hid[k] = spread(g.maybe, m.dark ? [...WAYS, 'creek'] : [m.way], g).length; return shown ? 0 : Math.min(Math.log2(1 + hid[k]), 5) * W.hide; };
    const W = g.cfg.rose || ROSE, sc = m => { const near = Math.min(...g.tecs.map(t => D[t][m.to])), exits = new Set(WAYS.flatMap(k => adj[k][m.to]).filter(n => g.tecs.every(t => D[t][n] > 1))).size; if (near <= 1) return -50 + near * 10; return Math.min(near, W.far) * W.near * (shown ? W.seen : 1) + Math.min(exits, 4) * 0.8 - (m.dark ? (m.way === 'creek' ? 0.3 : near <= 2 && !shown ? 0.8 : 3) : 0) + (left.includes(m.to) && near >= 4 ? 0.5 : 0) - (m.to === trail[trail.length - 1] ? W.back : trail.includes(m.to) ? W.back / 2 : 0) + hide(m) + g.rnd(); };
    let best = ms[0], bs = -1e9; for (const m of ms) { const s = sc(m); if (s > bs) { best = m; bs = s; } }   // each move scored once, luck and all
    return { m: best, twice: g.twice > 0 && near0 <= 1 && g.turn < g.cfg.turns - 1 };
  }
  return { M, nodes, E, adj, D, CFG, SHARP, TECS, WAYS, fresh, moves, play, rose, tecOpts, tecAI, tecGo, finish, roseAI };
})();
if (typeof module !== 'undefined') module.exports = Rose;
