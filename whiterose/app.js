'use strict';
// The White Rose: the board, the controls and the telling. The rules are in rules.js, the streets in map.js.
const App = (() => {
  const $ = id => document.getElementById(id), cv = $('view'), c = cv.getContext('2d'), M = RoseMap, N = Rose.nodes;
  const INK = '#1c1420', WAY = { foot: ['On foot', '#fbf5e4'], trolley: ['By trolley', '#e04838'], motor: ['By motor cab', '#ffd840'], creek: ['By boat on the Codorus', '#58b0f0'], dark: ['Dark move', '#8a7ab0'] }, GLYPH = { foot: 'F', trolley: 'T', motor: 'C', dark: '?' };
  const LEVELS = [['An easy night', 'Four detectives, one motor cab between them', { tecs: 4, cars: 1 }], ['A fair chase', 'Five detectives, two with motor cabs', { tecs: 5, cars: 2 }], ['Captain Thorn is angry', 'Six detectives, three with motor cabs', { tecs: 6, cars: 3 }]];
  const FACTS = { 'Continental Square': 'The Continental Congress met in the court house that stood in this square from September 1777 to June 1778.', 'Central Market': 'Central Market House opened in 1888, designed by the York architect J. A. Dempwolf. It is still a market.', 'the Yorktowne Hotel': 'The Yorktowne Hotel opened in October 1925, a year before tonight, and was the grandest address in town.', 'the Strand Theatre': 'The Strand Theatre opened in 1925 for vaudeville and pictures. Today it is part of the Appell Center for the Performing Arts.', 'the railroad station': 'York’s passenger station stands on North Duke Street by the tracks, built about 1890.', 'the Fairgrounds gate': 'The York Fair began in 1765 and has been held on these grounds since 1888.', 'Penn Park': 'Penn Park, the old public common, held a large Union army hospital during the Civil War.', 'Farquhar Park': 'Farquhar Park is named for A. B. Farquhar, who made farm machinery in York and sold it across the world.' };
  const SPARE = ['National Prohibition ran from January 1920 to December 1933. York’s breweries turned to near beer, ice cream and cold storage, or closed.', 'York’s streetcars ran from the 1880s until 1939, when buses replaced them.', 'York is the White Rose City, after the white rose of the House of York. Lancaster, across the river, is the Red Rose City.', 'The Codorus Creek runs north through the middle of York on its way to the Susquehanna.'];
  const OFF = { 'Continental Square': [-20, 17], 'Central Market': [-62, -4], 'the Yorktowne Hotel': [72, 4], 'the Strand Theatre': [20, -16] };
  let g = null, level = 1, dark = false, sel = 0, opts = [], wide = false, cam = { x: 0, y: 0, s: 0.2 }, busy = false, anim = [], toastT = 0, sheetBtns = [], sheetSel = 0, facts = 0, lastPad = {}, t0 = performance.now();

  // ---------- view ----------
  const size = () => { const r = devicePixelRatio || 1; cv.width = innerWidth * r; cv.height = innerHeight * r; };
  addEventListener('resize', size); size();
  const X = x => (x - cam.x) * cam.s + cv.width / 2, Y = y => (y - cam.y) * cam.s + cv.height / 2;
  function aim(dt) {
    const b = M.box, fit = Math.min(cv.width / (b[2] - b[0]), cv.height / (b[3] - b[1])), p = g ? shown() : { x: 0, y: 0 }, want = wide || !g ? { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, s: fit } : { x: p.x, y: p.y + 120, s: Math.max(fit, Math.min(cv.width, cv.height) / 2100) }, k = Math.min(1, dt * 5);
    cam.x += (want.x - cam.x) * k; cam.y += (want.y - cam.y) * k; cam.s += (want.s - cam.s) * k;
  }
  const shown = () => { const a = anim.find(q => q.who === 'rose'); return a ? a.at : N[g.pos]; };
  const line = (pts, w, col, dash) => { c.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? c.lineTo(X(pts[i]), Y(pts[i + 1])) : c.moveTo(X(pts[i]), Y(pts[i + 1])); c.lineWidth = w; c.strokeStyle = col; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); };
  const dot = (x, y, r, fill, edge = INK, lw = 2) => { c.beginPath(); c.arc(X(x), Y(y), r, 0, 7); c.fillStyle = fill; c.fill(); if (edge) { c.lineWidth = lw; c.strokeStyle = edge; c.stroke(); } };
  const text = (s, x, y, px, col = INK, halo = '#f0e6c8') => { c.font = `${px}px 'York Pixel', monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (halo) { c.lineWidth = Math.max(3, px / 5); c.strokeStyle = halo; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); };
  function rose(x, y, r, ghost) { c.globalAlpha = ghost ? 0.45 : 1; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; c.beginPath(); c.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.62, 0, 7); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); } c.beginPath(); c.arc(x, y, r * 0.4, 0, 7); c.fillStyle = '#ffd840'; c.fill(); c.stroke(); c.globalAlpha = 1; }

  function draw() {
    const now = performance.now(), dt = Math.min(0.1, (now - t0) / 1000); t0 = now; aim(dt); tween(dt);
    const r = devicePixelRatio || 1, u = Math.max(1, cam.s * 26), close = cam.s * 2100 / Math.min(cv.width, cv.height) > 0.6;
    c.fillStyle = '#e8dcb8'; c.fillRect(0, 0, cv.width, cv.height);
    for (const t of M.towns) for (const l of t.lines) line(l, 2 * r, 'rgba(120,90,60,.35)', [10 * r, 8 * r]);
    for (const w of M.water) { line(w, Math.max(5 * r, cam.s * 34), '#3c78b8'); line(w, Math.max(3 * r, cam.s * 24), '#78b4e8'); }
    for (const l of M.rail) line(l, 1.5 * r, '#6a5a50', [6 * r, 4 * r]);
    for (const [net, pts] of M.streets) if (!net) line(pts, Math.max(1, cam.s * 7), '#d2c296');
    for (const [net, pts] of M.streets) if (net) line(pts, Math.max(2 * r, cam.s * 15), '#a89468');
    for (const [net, pts] of M.streets) if (net) line(pts, Math.max(1 * r, cam.s * 10), '#fbf5e4');
    for (const [a, b] of Rose.E.trolley) line([N[a].x, N[a].y, N[b].x, N[b].y], 2.5 * r, 'rgba(216,64,48,.75)', [7 * r, 5 * r]);
    for (const [a, b] of Rose.E.motor) line([N[a].x, N[a].y, N[b].x, N[b].y], 1.5 * r, 'rgba(160,120,0,.35)', [2 * r, 7 * r]);
    for (const [name, x, y] of [['WEST YORK', -2450, 900], ['NORTH YORK', 150, -2250], ['SPRING GARDEN', 1900, 1500], ['WEST MANCHESTER', -2500, -1500], ['SPRINGETTSBURY', 2500, -1500], ['YORK', 0, -330]]) text(name, X(x), Y(y), (close ? 22 : 16) * r, 'rgba(90,60,40,.55)', null);
    if (!g) return;
    // where the detectives think she may be
    if (g.maybe.length > 1) for (const n of g.maybe) dot(N[n].x, N[n].y, Math.max(5 * r, u * 0.9), 'rgba(138,122,176,.28)', null);
    for (const n of N) { dot(n.x, n.y, Math.max(2.5 * r, u * 0.32), n.cab ? '#ffd840' : n.landing ? '#78b4e8' : '#fbf5e4', INK, 1.5 * r); if (n.place && close) { const o = OFF[n.name] || [0, -15]; text(n.name.replace(/^the /, ''), X(n.x) + o[0] * r, Y(n.y) + o[1] * r, 15 * r, '#6a3020'); } }
    g.drops.forEach(d => { const n = N[d], done = g.done.includes(d), x = X(n.x), y = Y(n.y), k = 9 * r; c.fillStyle = done ? '#8a8a7a' : '#ffd840'; c.strokeStyle = INK; c.lineWidth = 2 * r; c.fillRect(x - k, y - k, k * 2, k * 2); c.strokeRect(x - k, y - k, k * 2, k * 2); text(done ? '✓' : '$', x, y + 1, 16 * r, INK, null); });
    if (g.last != null && g.last !== g.pos) { const n = N[g.last]; rose(X(n.x), Y(n.y), 9 * r, true); text(`seen, move ${g.lastTurn}`, X(n.x), Y(n.y) + 20 * r, 14 * r, '#5a4a80'); }
    // the moves on offer
    if (!busy && !g.over) opts.forEach((m, i) => { const a = N[g.pos], b = N[m.to], col = WAY[m.way][1], on = i === sel; line([a.x, a.y, b.x, b.y], (on ? 6 : 3) * r, INK); line([a.x, a.y, b.x, b.y], (on ? 4 : 1.5) * r, col); dot(b.x, b.y, (on ? 11 : 7) * r, col, INK, 2 * r); if (on) { c.beginPath(); c.arc(X(b.x), Y(b.y), (15 + Math.sin(now / 160) * 2) * r, 0, 7); c.lineWidth = 2 * r; c.strokeStyle = INK; c.stroke(); } });
    g.tecs.forEach((t, i) => { const a = anim.find(q => q.who === i), p = a ? a.at : N[t], x = X(p.x), y = Y(p.y), k = 11 * r; c.fillStyle = i < g.cfg.cars ? '#5a2030' : '#2a3050'; c.strokeStyle = '#fff'; c.lineWidth = 2 * r; c.beginPath(); c.moveTo(x, y - k * 1.3); c.lineTo(x + k, y - k * 0.4); c.lineTo(x + k * 0.7, y + k); c.lineTo(x - k * 0.7, y + k); c.lineTo(x - k, y - k * 0.4); c.closePath(); c.fill(); c.stroke(); text(String(i + 1), x, y + 1, 16 * r, '#fff', null); });
    const p = shown(); rose(X(p.x), Y(p.y), 10 * r);
  }
  function tween(dt) { for (const a of anim) { a.t += dt / a.dur; const k = Math.min(1, a.t), e = k * k * (3 - 2 * k); a.at = { x: a.from.x + (a.to.x - a.from.x) * e, y: a.from.y + (a.to.y - a.from.y) * e }; } anim = anim.filter(a => a.t < 1); }
  const loop = () => { draw(); if (toastT > 0 && (toastT -= 1 / 60) <= 0) $('toast').style.opacity = 0; pad(); requestAnimationFrame(loop); };

  // ---------- telling ----------
  const toast = (s, t = 5) => { $('toast').innerHTML = s; $('toast').style.opacity = 1; toastT = t; };
  const clock = turn => { const m = 21 * 60 + turn * 20, h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h >= 12 && h < 24 ? 'pm' : 'am'}`; };
  function hud() {
    const next = g.cfg.seen.find(s => s > g.turn);
    $('clock').innerHTML = `<b>${clock(g.turn)}</b> · move ${g.turn} of ${g.cfg.turns}`;
    $('tally').innerHTML = `Deliveries <b>${g.done.length} of ${g.drops.length}</b> · Dark moves <b>${g.dark}</b><br>${next ? `You will be seen on move <b>${next}</b>` : 'No more sightings before dawn'}`;
    $('log').textContent = g.log.map(l => GLYPH[l.way] + (l.at != null ? '!' : '')).join(' ') || 'Nothing yet.';
    if (g.over) { $('move').hidden = true; return; }
    opts = Rose.moves(g).filter(m => m.dark === dark).sort((a, b) => Math.atan2(N[a.to].y - N[g.pos].y, N[a.to].x - N[g.pos].x) - Math.atan2(N[b.to].y - N[g.pos].y, N[b.to].x - N[g.pos].x)); if (sel >= opts.length) sel = 0;
    const m = opts[sel]; $('move').hidden = false; $('where').innerHTML = `You are at <b>${N[g.pos].name}</b>.`;
    $('pick').innerHTML = m ? `${dark ? 'Dark move: ' : ''}${WAY[m.way][0]} to <b>${N[m.to].name}</b>${g.drops.includes(m.to) && !g.done.includes(m.to) ? ' · <b>a delivery</b>' : ''}${g.tecs.some(t => Rose.D[t][m.to] <= 1) ? ' · <b>a detective is one move away</b>' : ''}` : dark ? 'No dark move from here.' : 'Nowhere to go but a dark move.';
    $('btns').innerHTML = ''; const btn = (label, fn, on) => { const b = document.createElement('button'); b.innerHTML = label; if (on) b.className = 'on'; b.onclick = fn; $('btns').append(b); };
    btn('Go <kbd>Enter</kbd>', go); btn(`Dark move: ${dark ? 'on' : 'off'} (${g.dark} left) <kbd>X</kbd>`, toggleDark, dark); btn(`${wide ? 'Close view' : 'Whole map'} <kbd>M</kbd>`, () => { wide = !wide; hud(); });
  }
  const toggleDark = () => { if (!g || g.over || busy) return; if (!dark && g.dark <= 0) return toast('No dark moves left.'); dark = !dark; sel = 0; hud(); if (dark) toast('Dark move: the detectives will not learn how you travelled, and the boat on the Codorus is yours alone. It is blue on the map where you can reach it.', 7); };
  function go() {
    const m = opts[sel]; if (!m || busy || g.over) return; busy = true; const from = N[g.pos], before = g.tecs.slice(), ev = Rose.play(g, m);
    anim.push({ who: 'rose', from, to: N[m.to], at: from, t: 0, dur: 0.45 }); let wait = 500;
    for (const e of ev) {
      if (e.type === 'tec') { setTimeout(() => anim.push({ who: e.i, from: N[e.from], to: N[e.to], at: N[e.from], t: 0, dur: 0.4 }), wait); wait += 160; }
      if (e.type === 'seen') toast(`<b>You were seen</b> at ${N[e.at].name}. Every detective in York knows it.`, 6);
      if (e.type === 'drop') { const f = FACTS[N[e.at].name] || SPARE[facts++ % SPARE.length]; toast(`<b>Delivered</b> at ${N[e.at].name}, and somebody talked: the detectives know you were here.<br>${f}`, 11); }
    }
    // hold the detectives where they were until their own move is drawn
    const real = g.tecs.slice(); g.tecs = before; ev.filter(e => e.type === 'tec').forEach((e, k) => setTimeout(() => { g.tecs[e.i] = e.to; }, 500 + k * 160));
    setTimeout(() => { g.tecs = real; busy = false; dark = false; sel = 0; hud(); if (g.over) end(); }, wait + 450);
    $('move').hidden = true;
  }
  function end() {
    const won = g.over === 'won', n = g.done.length; Stats.send(won ? 'Rose.won' : 'Rose.caught', { level: String(level), move: String(g.turn), drops: String(n) });
    sheet(won ? 'Dawn' : g.over === 'caught' ? 'Caught' : 'Cornered', won ? `<p>Five in the morning. The milk wagons are out, the Thorn men have gone home to bed, and the White Rose was never there. You made <b>${n} of ${g.drops.length}</b> deliveries${n >= g.drops.length ? ', every one' : ''}.</p><p>On each doorstep, one white rose.</p>` : `<p>${g.over === 'caught' ? `${Rose.TECS[ev(g)]} steps out of a doorway at ${N[g.pos].name} and takes you by the elbow.` : `Every way out of ${N[g.pos].name} has a Thorn man standing in it.`} It is ${clock(g.turn)}, move ${g.turn} of ${g.cfg.turns}, with ${n} of ${g.drops.length} deliveries made.</p>`,
      [['Another night', () => start(level)], ['Choose how hard', title], ['Back to York', () => { location.href = '../'; }]]);
  }
  const ev = q => Math.max(0, q.tecs.indexOf(q.pos));
  function sheet(h, body, items) { $('modal').hidden = false; $('sheet').innerHTML = `<h1>${h}</h1>${body}`; sheetBtns = items.map(([label, fn, sub], i) => { const b = document.createElement('button'); b.innerHTML = label + (sub ? `<br><small style="color:#6a8ad0">${sub}</small>` : ''); b.onclick = () => { $('modal').hidden = true; sheetBtns = []; fn(); }; b.onmouseenter = () => pickSheet(i); $('sheet').append(b); return b; }); pickSheet(0); }
  const pickSheet = i => { sheetSel = (i + sheetBtns.length) % sheetBtns.length; sheetBtns.forEach((b, j) => b.classList.toggle('sel', j === sheetSel)); };
  function title() {
    g = null; $('hud').hidden = true; $('move').hidden = true;
    sheet('The White Rose', '<p>York, Pennsylvania. 1926. The country is dry and York is thirsty. Somebody is delivering the good stuff to the best addresses in town, and leaving a white rose on the doorstep.</p><p>The Thorn Detective Agency has been hired to catch that somebody. That somebody is you.</p>',
      [...LEVELS.map(([a, b], i) => [a, () => start(i), b]), ['How to play', how], ['About', about], ['Back to York', () => { location.href = '../'; }]]);
    pickSheet(1);
  }
  const how = () => sheet('How to play', `<dl><dt>The night</dt><dd>You move, then every detective moves. Last until dawn, ${Rose.CFG.turns} moves, without a detective landing on you.</dd><dt>Getting about</dt><dd>On foot to the next corner. By trolley along the red dashed lines. By motor cab between the yellow corners. The detectives always learn <i>how</i> you travelled, never where to.</dd><dt>Seen</dt><dd>On moves ${Rose.CFG.seen.join(', ')} somebody sees you, and the detectives learn exactly where you are. The purple haze is where they think you might be.</dd><dt>Dark moves</dt><dd>You have ${Rose.CFG.dark}. A dark move hides how you travelled. It is also the only way onto the rowing boat on the Codorus, which no detective can follow. Blue corners are landings.</dd><dt>Deliveries</dt><dd>The gold crates. Not needed to win, but they are why you are out. Each one gives you away for a moment: somebody always talks.</dd><dt>Controls</dt><dd>Click a lit corner to choose it, click again to go. Or arrows or stick to choose, <kbd>Enter</kbd> or A to go, <kbd>X</kbd> for a dark move, <kbd>M</kbd> or Y for the whole map.</dd></dl>`, [['Back', title]]);
  const about = () => sheet('About', `<p><b>The White Rose</b>, a game by Gottsch Digital LLC. © 2026 Gottsch Digital LLC. All rights reserved.</p><dl><dt>True</dt><dd>The streets, the creek, the railroad and the borough lines are York’s own, drawn from OpenStreetMap. Prohibition, the trolleys, and the places you deliver to are real.</dd><dt>Invented</dt><dd>The White Rose, the Thorn Detective Agency and everyone in it. The map is today’s streets, so a few of them are newer than 1926, and the trolley and cab routes are a fair guess at the real ones.</dd><dt>Map</dt><dd>Street map © OpenStreetMap contributors, under the Open Database License.</dd><dt>Privacy</dt><dd>Plays are counted anonymously. No name, no cookies.</dd></dl>`, [['Back', title]]);
  function start(i) { level = i; g = Rose.fresh(Math.random, LEVELS[i][2]); dark = false; sel = 0; anim = []; busy = false; wide = false; cam.x = N[g.pos].x; cam.y = N[g.pos].y; $('hud').hidden = false; hud(); Stats.send('Rose.started', { level: String(i) }); toast(`Nine o’clock. You are at <b>${N[g.pos].name}</b>. The Thorn men do not know that yet. The gold crates are tonight’s deliveries.`, 9); }

  // ---------- controls ----------
  function turnTo(dx, dy) { if (!opts.length) return; const a = Math.atan2(dy, dx), p = N[g.pos]; let best = -1, bs = 0.35; opts.forEach((m, i) => { if (i === sel && opts.length > 1) return; const b = Math.atan2(N[m.to].y - p.y, N[m.to].x - p.x), s = Math.cos(a - b); if (s > bs) { bs = s; best = i; } }); if (best >= 0) { sel = best; hud(); } }
  addEventListener('keydown', e => { const k = e.key;
    if (sheetBtns.length) { if (k === 'ArrowDown' || k === 's') pickSheet(sheetSel + 1); else if (k === 'ArrowUp' || k === 'w') pickSheet(sheetSel - 1); else if (k === 'Enter' || k === ' ') sheetBtns[sheetSel].click(); else return; e.preventDefault(); return; }
    if (!g) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] }[k];
    if (d) turnTo(...d); else if (k === 'Enter' || k === ' ') go(); else if (k === 'x' || k === 'X') toggleDark(); else if (k === 'm' || k === 'M') { wide = !wide; hud(); } else if (k === 'q' || k === 'e' || k === 'Tab') { sel = (sel + (k === 'q' ? opts.length - 1 : 1)) % Math.max(1, opts.length); hud(); } else return; e.preventDefault(); });
  cv.addEventListener('click', e => { if (!g || busy || g.over) return; const r = devicePixelRatio || 1, x = e.clientX * r, y = e.clientY * r, near = opts.map((m, i) => [Math.hypot(X(N[m.to].x) - x, Y(N[m.to].y) - y) - (i === sel ? 4 : 0), i]).filter(q => q[0] < 30 * r).sort((p, q) => p[0] - q[0])[0]; if (!near) return; if (near[1] === sel) return go(); sel = near[1]; hud(); });
  function pad() { const p = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean); if (!p) return; const b = i => p.buttons[i] && p.buttons[i].pressed, ax = p.axes, now = { a: b(0), x: b(2), y: b(3), l: b(4), r: b(5), up: b(12) || ax[1] < -0.6, down: b(13) || ax[1] > 0.6, left: b(14) || ax[0] < -0.6, right: b(15) || ax[0] > 0.6 }, hit = k => now[k] && !lastPad[k];
    if (sheetBtns.length) { if (hit('down')) pickSheet(sheetSel + 1); if (hit('up')) pickSheet(sheetSel - 1); if (hit('a')) sheetBtns[sheetSel].click(); }
    else if (g) { if (hit('up') || hit('down') || hit('left') || hit('right')) turnTo((now.right ? 1 : 0) - (now.left ? 1 : 0), (now.down ? 1 : 0) - (now.up ? 1 : 0)); if (hit('a')) go(); if (hit('x')) toggleDark(); if (hit('y')) { wide = !wide; hud(); } if (hit('r') || hit('l')) { sel = (sel + (now.l ? opts.length - 1 : 1)) % Math.max(1, opts.length); hud(); } }
    lastPad = now; }
  title(); requestAnimationFrame(loop);
  return { draw, get g() { return g; }, start, go, toggleDark, get opts() { return opts; }, pick: i => { sel = i; hud(); }, set wide(v) { wide = v; } };
})();
