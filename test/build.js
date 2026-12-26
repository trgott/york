// A player for the building game: does whatever Build.want() says is next, with the tools.
await import('/test/bot.js?' + Date.now()); await import('/test/mystery.js?' + Date.now());
const { tap, step, halt, steer } = Bot, p = () => G.p, log = [];
const walk = (t, near, max = 9000, run = false) => { let n = 0; for (; n < max && G.mode === 'play' && dist(p(), t) > near; n++) { steer(t, run); step(1); } halt(); step(2); return dist(p(), t) <= near; };
const up = () => { if (!p().mount) { walk(p().own, 44, 1500, true); tap(3); step(4); if (!p().mount) log.push(`could not mount at ${Math.round(p().x)},${Math.round(p().y)}: ${G.prompt}`); } }, down = () => { if (p().mount) { halt(); step(20); Build.swing(); step(24); } };
const drive = (t, near = 120) => { if (dist(p().mount ? p() : p().own, t) > near + 60) { up(); if (!walk(t, near, 2500)) { log.push(`teleported the wagon to ${Math.round(t.x)},${Math.round(t.y)}`); p().x = t.x + 60; p().y = t.y + 70; step(5); } } down(); };
const use = re => { const s = G.spots.find(q => re.test(q.label)); if (!s) return false; walk(s, 34, 1500); s.fn(); step(5); return true; };
const swing = (tool, n = 1) => { G.build.tool = tool; for (let i = 0; i < n; i++) { Build.swing(); step(26); } };
const arms = () => Object.values(G.build.carry).reduce((a, c) => a + c, 0);
const gather = () => { const b = G.build; for (let i = 0; i < 14 && b.drops.length; i++) { const q = b.drops.slice().sort((a, c) => dist(a, p()) - dist(c, p()))[0]; if (arms() >= 4) walk(p().own, 50, 2000); else walk(q, 14, 1200); step(3); } if (arms()) walk(p().own, 50, 2000); step(3); };
const sig = () => { const b = G.build; return JSON.stringify([b.job, b.open, b.stock, b.wagon, b.carry, b.stage, b.raised, b.kiln.clay, b.kiln.log, b.kiln.ready, b.felled.length, b.drops.length, b.rocks, b.clay, b.hits, b.met, b.prog, b.fam, b.made, b.placed, !!World.room]); };
const BOULDERS = [[2850, 2590], [2905, 2570], [2960, 2605], [2880, 2650], [2940, 2670], [2990, 2650], [2830, 2650], [3010, 2590]], CLAYS = [[660, 1915], [700, 1900], [740, 1925], [680, 1960], [725, 1975], [765, 1965], [640, 1955], [770, 2000]];
window.BuildBot = { log, run(max = 900, stopJob = 9) {
  const t0 = G.build.t; let last = '';
  for (let i = 0; i < max && !G.build.done && G.build.job < stopJob; i++) {
    if (G.mode === 'ui') { Myst.talk(); if (G.mode === 'ui') { tap(0); step(4); } continue; }
    const w = Build.want(), was = sig(), b = G.build, t = Build.target(); if (w !== last) { log.push(`${Math.round(b.t - t0)}s j${b.job} ${w}`); last = w; }
    if (w === 'chain') { down(); walk(t, 30, 3000); G.build.tool = 5; Build.swing(); step(70); }
    else if (w === 'rod') { drive(t, 150); down(); const h = G.spots.find(q => /Hannah/.test(q.label)); walk(h, 34, 1500); h.fn(); step(5); }
    else if (w === 'home') { down(); const d = G.spots.find(q => /Go into.*Plough/.test(q.label)); walk(d, 30, 2500); d.fn(); step(5); }
    else if (w === 'meet' || w === 'next') { drive(t, 150); use(/^Talk to/); }
    else if (w === 'inside') { const m = Build.cheat().marks[0]; if (b.carry.bench && m) { walk({ x: m[0], y: m[1] + 34 }, 10, 2000); step(4); } else use(/Go outside/); }
    else if (w === 'folk' && Object.keys(b.fam).length % 2) { drive({ x: t.x + 300, y: t.y + 200 }, 100); G.build.tool = 4; Build.swing(); step(70); }
    else if (w === 'folk') { drive(t, 150); const sp = G.spots.filter(q => /aboard/.test(q.label)).sort((m, n) => dist(m, t) - dist(n, t))[0]; walk(sp, 40, 1500); sp.fn(); step(5); }
    else if (w === 'survey') { const c = Build.cheat().cross; G.build.tool = 5; Build.swing(); step(70); log.push('chain: ' + document.getElementById('toast').textContent.slice(0, 70)); drive(c, 150); walk(c, 20, 3000); swing(3, 1); }
    else if (w === 'saw') { down(); walk({ x: t.x, y: t.y + 30 }, 14, 3000); swing(6, 2); }
    else if (w === 'take') { down(); use(/Pick up benches/); }
    else if (w === 'place') { down(); if (!b.carry.bench) { step(30); } else use(/Go into.*Friends/); }
    else if (w === 'log') { const own = p().mount ? p() : p().own; let tr = World.trees.filter(q => !q.gone && !World.inBuilding(q.x, q.y)).sort((a, c) => dist(a, own) - dist(c, own))[0]; drive(tr, 110); tr = World.trees.filter(q => !q.gone).sort((a, c) => dist(a, p()) - dist(c, p()))[0]; walk(tr, 40, 1500); swing(0, 6); gather(); }
    else if (w === 'stone' || w === 'clay') { drive(t, 150); const list = w === 'stone' ? BOULDERS : CLAYS, st = w === 'stone' ? b.rocks : b.clay, j = list.findIndex((q, k) => st[k] !== 0); if (j < 0) { step(600); continue; } walk({ x: list[j][0], y: list[j][1] + 30 }, 12, 1500); swing(w === 'stone' ? 1 : 2, 4); gather(); }
    else if (w === 'deliver') { up(); if (!walk(t, 110, 2500)) { log.push('teleported home'); p().x = t.x + 40; p().y = t.y + 40; } halt(); step(60); }
    else if (w === 'raise') { down(); walk(t, 30, 3000); swing(3, 3); }
    else if (w === 'split') { down(); walk({ x: t.x, y: t.y + 30 }, 14, 3000); swing(0, 2); }
    else if (w === 'stack' || w === 'light' || w === 'bricks') { drive(t, 120); use(/kiln|bricks/i); }
    else if (w === 'haul') { drive(t, 130); use(/Jones/); }
    else { step(120); continue; }
    if (b.drops.length && !p().mount) gather();
    if (sig() === was) { log.push(`no change: ${w} at ${Math.round(p().x)},${Math.round(p().y)} ${document.getElementById('toast').textContent.slice(0, 50)}`); if (log.filter(l => /no change/.test(l)).length > 8) break; }
  }
  return { done: G.build.done, job: G.build.job, open: G.build.open, stage: G.build.stage, raised: G.build.raised, secs: Math.round(G.build.t - t0), cash: G.build.cash, stock: G.build.stock, wagon: G.build.wagon, carry: G.build.carry, log: log.slice(-16) };
} };
