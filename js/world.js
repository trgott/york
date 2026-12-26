'use strict';
// York Town, November 1777: compressed, but with the streets and landmarks in their real relation to each other.
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];

const World = (() => {
  const W = 11008, H = 3200, T = 32, COLS = W / T, ROWS = H / T, R = rng(1777);
  // Two towns on one grid: York as Congress found it in 1777, and the woods it was staked out in, in 1741.
  const era = 1741, OLD = true; // the 1777 town is no longer offered
  const TODAY = { 'Water Street': 'Pershing Avenue', 'High Street': 'Market Street', 'Centre Square': 'Continental Square' };
  // 1741: ground kept clear of trees for the work sites, as [x, y, radius]
  const CLEAR = OLD ? [[1500, 2760, 90], [3300, 560, 90], [3760, 2150, 90], [1900, 430, 90], [2422, 2400, 120], [2520, 2440, 60], [1220, 740, 130], [3900, 1440, 80], [1117, 1440, 150], [1250, 1430, 60], [330, 1330, 180], [340, 1470, 70], [2900, 2620, 170], [2950, 2380, 70], [2930, 2480, 70], [760, 1930, 170], [940, 1930, 70]] : [];
  const VS = [['Water Street', 1000, 45], ['Beaver Street', 1650, 45], ['George Street', 2300, 50], ['Duke Street', 2950, 45], ['Queen Street', 3550, 45]];
  const HS = [['Philadelphia Street', 850, 45], ['High Street', 1550, 60], ['King Street', 2250, 45]];
  const TOWN_E = 3700, SQ = { x: 2070, y: 1320, w: 460, h: 460 };
  const roadY = x => 1550 + (x > TOWN_E ? 130 * Math.sin((x - TOWN_E) / 520) : 0);
  const roads = [];
  VS.forEach(([name, x, h]) => { const g = name[0] === 'G'; roads.push({ name, x: x - h, y: g ? 0 : 805, w: h * 2, h: g ? H : 1490 }); });
  HS.forEach(([name, y, h]) => { const m = name === 'High Street'; roads.push({ name, x: m ? 0 : 955, y: y - h, w: m ? TOWN_E : 2640, h: h * 2 }); });
  [1200, 1900].forEach(y => roads.push({ name: 'the back alley', x: 1000, y: y - 23, w: 2550, h: 46, alley: true }));
  roads.push({ name: 'the mill lane', x: 790, y: 2074, w: 210, h: 52, alley: true });
  roads.push({ name: 'Centre Square', ...SQ });

  const creekX = y => 640 + 70 * Math.sin(y / 420) + 30 * Math.sin(y / 170);
  let room = null; // when set, everyone is indoors and walls come from the room instead of the town
  const water = (x, y) => room ? 0 : Math.abs(x - creekX(y)) > 62 ? 0 : Math.abs(y - 1550) < 74 ? 1 : 2; // 1 = the ford, 2 = deep

  const buildings = [], trees = [], props = [], fields = [], L = {};
  const WALL = { brick: '#9a5140', stone: '#8f8a7c', log: '#7b5c3e', timber: '#d8c9a4', board: '#a8a18c', blue: '#6d7f86', red: '#8a4336' };
  const ROOF = ['#6a5646', '#5b4a40', '#75604c', '#534b48', '#6f5240'];
  function build(x, y, w, h, o = {}) {
    const b = { x, y, w, h, z: 46 + R() * 16, style: 'brick', roof: pick(ROOF, R), rise: 24, seed: R(), chimney: R() < 0.7, ...o };
    b.wall = b.wall || WALL[b.style]; b.cx = x + w / 2; b.cy = y + h / 2; b.ridgeX = o.ridgeX !== undefined ? o.ridgeX : w >= h; buildings.push(b); return b;
  }
  const mark = (id, name, r, door, o) => { if (OLD) { const n = buildings.length; L[id] = { name, door: { x: door[0], y: door[1] }, b: build(...r, { ...o, id }), later: true }; buildings.length = n; return; } L[id] = { name, door: { x: door[0], y: door[1] }, b: build(...r, { ...o, id }) }; };
  mark('court', 'York County Court House', [2235, 1490, 130, 120], [2300, 1634], { style: 'brick', z: 70, rise: 34, cupola: true, chimney: false });
  mark('plough', 'Golden Plough Tavern', [838, 1373, 102, 95], [888, 1486], { style: 'timber', z: 50, rise: 32 });
  mark('gates', 'The Stone House', [722, 1373, 104, 95], [774, 1486], { style: 'stone', z: 58 });
  mark('print', 'Crane’s Print Shop', [1465, 1632, 120, 100], [1525, 1614], { style: 'brick', z: 62 });
  mark('inn', 'The Inn on the Square', [2380, 1796, 130, 86 - 6], [2445, 1776], { style: 'board', z: 56 });
  mark('smith', 'James Smith’s Law Office', [2135, 1960, 98, 90], [2252, 2005], { style: 'brick', z: 48 });
  mark('roberdeau', 'General Roberdeau’s House', [2368, 1990, 115, 100], [2350, 2040], { style: 'stone', z: 60 });
  mark('lutheran', 'Christ Lutheran Church', [2368, 2330, 105, 150], [2352, 2405], { style: 'stone', z: 66, rise: 34, steeple: true, chimney: false });
  mark('gaol', 'The County Gaol', [2115, 2320, 118, 110], [2252, 2375], { style: 'stone', z: 56, bars: true });
  mark('tailor', 'Breneise the Tailor', [1740, 1373, 100, 95], [1790, 1486], { style: 'blue' });
  mark('stable', 'Livery Stable', [2760, 1632, 140, 100], [2830, 1614], { style: 'red', barn: true, chimney: false });
  mark('john', 'St. John’s Church', [1475, 1010, 108, 140], [1600, 1080], { style: 'brick', z: 60, rise: 32, chimney: false });
  mark('friends', 'Friends Meeting House', [1150, 915, 140, 85], [1220, 899], { style: 'brick', z: 44, chimney: false });
  mark('reformed', 'German Reformed Church', [1330, 1350, 100, 118], [1380, 1486], { style: 'stone', z: 64, rise: 34, steeple: true, chimney: false });
  mark('mill', 'The Creek Mill', [664, 2040, 124, 112], [830, 2100], { style: 'log', z: 60, barn: true, chimney: false, wheel: true });

  const posts = [[2110, 1630, 0], [2490, 1470, 0], [960, 1486, 0], [1880, 1484, 0], [2690, 1616, 0], [1586, 1320, 1.57], [2236, 1120, 1.57], [2364, 2210, 1.57], [3080, 1484, 0], [1250, 1618, 0], [1300, 2184, 0], [2700, 916, 0], [3486, 1300, 1.57]].map(([x, y, a]) => ({ x, y, a }));
  const broadsides = [[888, 1330], [420, 1500], [1330, 1160], [1540, 870], [2300, 330], [2550, 1240], [3420, 1160], [3230, 1940], [2600, 2290], [2300, 2900], [1720, 1960], [1110, 1830], [4350, 1610]].map(([x, y], i) => ({ x, y, i }));
  const hits = (a, m, list) => list.some(b => a.x < b.x + b.w + m && a.x + a.w + m > b.x && a.y < b.y + b.h + m && a.y + a.h + m > b.y);
  const doorNear = r => [...posts, ...broadsides].some(p => p.x > r.x - 30 && p.x < r.x + r.w + 30 && p.y > r.y - 30 && p.y < r.y + r.h + 30) || Object.values(L).some(l => l.door.x > r.x - 26 && l.door.x < r.x + r.w + 26 && l.door.y > r.y - 26 && l.door.y < r.y + r.h + 26);
  function tryBuild(x, y, w, h, o) { const r = { x, y, w, h }; if (CLEAR.some(c => Math.hypot(c[0] - x - w / 2, c[1] - y - h / 2) < c[2] + 90) || hits(r, 15, buildings) || hits(r, 14, roads) || doorNear(r)) return; return build(x, y, w, h, o); }
  const STY = ['brick', 'brick', 'log', 'log', 'timber', 'stone', 'board', 'blue'];
  // Houses along the street fronts, barns and sheds along the alleys.
  for (const [, y, hw] of HS) for (const s of [-1, 1]) for (let x = 1060; x < 3500;) {
    const w = 78 + R() * 52, h = 74 + R() * 26; if (OLD && R() > 0.07) { x += 60; continue; } x += tryBuild(x, s < 0 ? y - hw - 21 - h : y + hw + 21, w, h, { style: OLD ? 'log' : pick(STY, R), ridgeX: true }) ? w + 16 + R() * 24 : 16;
  }
  for (const [, x, hw] of VS) for (const s of [-1, 1]) for (let y = 900; y < 2200;) {
    const w = 72 + R() * 26, h = 76 + R() * 50; if (OLD && R() > 0.07) { y += 60; continue; } y += tryBuild(s < 0 ? x - hw - 21 - w : x + hw + 21, y, w, h, { style: OLD ? 'log' : pick(STY, R), ridgeX: false }) ? h + 16 + R() * 26 : 16;
  }
  for (let i = 0; i < (OLD ? 8 : 200); i++) tryBuild(1090 + R() * 2380, 930 + R() * 1230, 52 + R() * 52, 46 + R() * 42, { style: R() < 0.5 ? 'red' : 'log', barn: true, chimney: false, z: 36 + R() * 14 });
  [[2368, 560], [2150, 420], [2368, 2560], [2130, 2650], [1300, 2420], [3000, 2430], [2700, 600], [250, 1360], [180, 1700], [3180, 620]].forEach(([x, y]) => OLD || tryBuild(x, y, 90 + R() * 30, 82, { style: pick(STY, R) }));
  for (let x = 4050; x < W - 400; x += 300 + R() * 180) { const s = R() < 0.5 ? -1 : 1, y = roadY(x) + s * (190 + R() * 160); tryBuild(x, y, 96, 80, { style: pick(['log', 'stone'], R) }); tryBuild(x + 130, y + 20 * s, 84, 66, { style: 'red', barn: true, chimney: false }); }

  for (let i = 0; i < 80; i++) { const o = i > 12, x = o ? 3900 + R() * 6800 : pick([60, 1100, 2500, 1400, 3000, 250], R) + R() * 300, y = o ? (R() < 0.5 ? 120 + R() * 900 : 2000 + R() * 900) : pick([120, 380, 2560, 2820], R), f = { x, y, w: 200 + R() * 220, h: 150 + R() * 130, k: pick(['stubble', 'plowed', 'pasture'], R) }; if (!CLEAR.some(c => c[0] > f.x - c[2] && c[0] < f.x + f.w + c[2] && c[1] > f.y - c[2] && c[1] < f.y + f.h + c[2]) && !hits(f, 20, buildings) && !hits(f, 20, roads) && !hits(f, 8, fields) && Math.abs(x - creekX(y)) > 420) fields.push(f); }
  for (let i = 0; i < (OLD ? 14 : 260); i++) { const f = { x: 1070 + R() * 2380, y: 910 + R() * 1270, w: 60 + R() * 70, h: 46 + R() * 50, k: pick(['plowed', 'plowed', 'pasture', 'stubble'], R) }; if (!CLEAR.some(c => c[0] > f.x - c[2] && c[0] < f.x + f.w + c[2] && c[1] > f.y - c[2] && c[1] < f.y + f.h + c[2]) && !hits(f, 14, buildings) && !hits(f, 12, roads) && !hits(f, 14, fields) && !doorNear(f)) fields.push(f); }
  const free = (x, y, m) => { const r = { x: x - m, y: y - m, w: 2 * m, h: 2 * m }; return !CLEAR.some(c => Math.hypot(c[0] - x, c[1] - y) < c[2] + m) && !hits(r, 0, buildings) && !hits(r, 4, roads) && !(x > TOWN_E - 60 && Math.abs(y - roadY(x)) < 75 + m) && Math.abs(x - creekX(y)) > 70 + m && !doorNear(r); };
  const LEAF = ['#b5672a', '#c98a2e', '#94482a', '#a8752f', '#7d6a35', '#5f6a38'];
  for (let i = 0; i < (OLD ? 4200 : 2300); i++) { const x = OLD ? R() * 5200 : R() * W, y = R() * H, town = x > 950 && x < 3650 && y > 800 && y < 2300; if ((town ? R() < (OLD ? 0.8 : 0.6) : R() < 0.75) && free(x, y, 24) && !hits({ x, y, w: 1, h: 1 }, 8, fields)) trees.push({ x, y, r: 26 + R() * 20, z: 46 + R() * 34, c: pick(LEAF, R), bare: R() < 0.2, solid: 9, s: R() * 9 }); }
  for (let i = 0; i < (OLD ? 24 : 260); i++) { const x = 1050 + R() * 2450, y = 900 + R() * 1330; if (free(x, y, 15)) props.push({ x, y, k: pick(['barrel', 'barrel', 'crate', 'wood', 'hay'], R), solid: 11, a: R() * TAU }); }
  [[2140, 1428], [2140, 1468], [2140, 1508], [2140, 1548]].forEach(([x, y], i) => OLD || props.push({ x, y, k: 'stall', solid: 17, c: ['#a5493a', '#d6c79c', '#56707a'][i % 3] }));
  props.push({ x: 2092, y: 1768, k: 'board', solid: 8 }); L.board = { name: 'Notice Board', door: { x: 2100, y: 1736 } };
  [[790, 2030], [838, 2176], [905, 2030], [915, 2180]].forEach(([x, y]) => OLD || props.push({ x, y, k: 'crate', solid: 12, a: 0.2 }));

  // Solid lookup, in buckets
  const B = 256, buckets = new Map(), key = (x, y) => x * 1000 + y;
  const put = (o, x, y, w, h) => { for (let i = Math.floor((x - 30) / B); i <= Math.floor((x + w + 30) / B); i++) for (let j = Math.floor((y - 30) / B); j <= Math.floor((y + h + 30) / B); j++) { const k = key(i, j); if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(o); } };
  buildings.forEach(b => put(b, b.x, b.y, b.w, b.h)); [...trees, ...props].forEach(t => put(t, t.x, t.y, 0, 0));
  // 1741: something new now stands here. Things walk round it from now on.
  function addSolid(b, drawn) { put(b, b.x, b.y, b.w, b.h); if (drawn) buildings.push(b); for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { const x = i * T + 16, y = j * T + 16; if (x > b.x - 14 && x < b.x + b.w + 14 && y > b.y - 14 && y < b.y + b.h + 14) blocked[j * COLS + i] = 1; } }
  const near = (x, y) => room ? room.solids : buckets.get(key(Math.floor(x / B), Math.floor(y / B))) || [];
  function collide(e, r) { // push a circle out of everything solid; returns how far it was pushed
    let push = 0;
    for (let pass = 0; pass < 2; pass++) for (const s of near(e.x, e.y)) {
      let dx, dy, d, need;
      if (s.w) {
        const nx = clamp(e.x, s.x, s.x + s.w), ny = clamp(e.y, s.y, s.y + s.h); dx = e.x - nx; dy = e.y - ny; d = Math.hypot(dx, dy); need = r;
        if (d === 0) { const l = e.x - s.x, rr = s.x + s.w - e.x, t = e.y - s.y, b = s.y + s.h - e.y, m = Math.min(l, rr, t, b); if (m === l) e.x = s.x - r; else if (m === rr) e.x = s.x + s.w + r; else if (m === t) e.y = s.y - r; else e.y = s.y + s.h + r; push += m + r; continue; }
      } else { dx = e.x - s.x; dy = e.y - s.y; d = Math.hypot(dx, dy) || 0.01; need = r + s.solid; }
      if (d < need) { e.x += dx / d * (need - d); e.y += dy / d * (need - d); push += need - d; }
    }
    e.x = clamp(e.x, 20, (room ? room.w : W) - 20); e.y = clamp(e.y, 20, (room ? room.h : H) - 20); return push;
  }
  const inBuilding = (x, y, low) => near(x, y).some(s => s.w && (low || !s.low) && x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h);
  const los = (a, b, low) => { const d = dist(a, b), n = Math.ceil(d / 14); for (let i = 1; i < n; i++) if (inBuilding(lerp(a.x, b.x, i / n), lerp(a.y, b.y, i / n), low)) return false; return true; };

  // Step into a room, or back out into the town with enter(null). Low furniture hides only someone crouching.
  function enter(r) {
    room = r; if (!r) return; const g = r.blocked = new Uint8Array(COLS * ROWS).fill(1);
    for (let j = 0; j * T < r.h; j++) for (let i = 0; i * T < r.w; i++) { const x = i * T + 16, y = j * T + 16; g[j * COLS + i] = +(x > r.w - 16 || y > r.h - 16 || r.solids.some(s => s.w ? x > s.x - 11 && x < s.x + s.w + 11 && y > s.y - 11 && y < s.y + s.h + 11 : Math.hypot(s.x - x, s.y - y) < s.solid + 11)); }
  }
  // Path finding: flood out from a goal, then everyone walks downhill.
  const blocked = new Uint8Array(COLS * ROWS);
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { const x = i * T + 16, y = j * T + 16; if (buildings.some(b => x > b.x - 14 && x < b.x + b.w + 14 && y > b.y - 14 && y < b.y + b.h + 14) || props.some(p => Math.hypot(p.x - x, p.y - y) < 22)) blocked[j * COLS + i] = 1; }
  for (const t of trees) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = Math.floor(t.x / T) + i, cy = Math.floor(t.y / T) + j; if (cx >= 0 && cy >= 0 && cx < COLS && cy < ROWS && Math.hypot(cx * T + 16 - t.x, cy * T + 16 - t.y) < 27) blocked[cy * COLS + cx] = 1; }
  const town = blocked, queue = new Int32Array(COLS * ROWS), cell = (x, y) => clamp(Math.floor(y / T), 0, ROWS - 1) * COLS + clamp(Math.floor(x / T), 0, COLS - 1);
  function flood(x, y, field = new Int16Array(COLS * ROWS)) {
    const blocked = room ? room.blocked : town;
    field.fill(-1); const s = cell(x, y); let h = 0, t = 0; queue[t++] = s; field[s] = 0;
    while (h < t) { const c = queue[h++], cx = c % COLS, d = field[c] + 1; for (const n of [cx > 0 ? c - 1 : -1, cx < COLS - 1 ? c + 1 : -1, c - COLS, c + COLS]) if (n >= 0 && n < field.length && field[n] < 0 && !blocked[n]) { field[n] = d; queue[t++] = n; } }
    return field;
  }
  function downhill(field, e) {
    const blocked = room ? room.blocked : town;
    const c = cell(e.x, e.y), cx = c % COLS, cy = (c - cx) / COLS; let best = field[c] < 0 ? 1e9 : field[c], to = null;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue; const n = y * COLS + x;
      if (field[n] < 0 || (dx && dy && (blocked[cy * COLS + x] || blocked[y * COLS + cx]))) continue;
      if (field[n] < best) { best = field[n]; to = { x: x * T + 16, y: y * T + 16 }; }
    }
    return to ? Math.atan2(to.y - e.y, to.x - e.x) : null;
  }

  // The street network townsfolk and riders use
  const nodes = [], link = (a, b, hw) => { nodes[a].n.push({ i: b, hw }); nodes[b].n.push({ i: a, hw }); };
  const node = (x, y) => nodes.push({ x, y, n: [] }) - 1, grid = [];
  HS.forEach(([, y], j) => VS.forEach(([, x], i) => { grid[j * 5 + i] = i === 2 && j === 1 ? -1 : node(x, y); }));
  const ring = [[2140, 1550], [2140, 1405], [2300, 1405], [2460, 1405], [2460, 1550], [2460, 1700], [2300, 1700], [2140, 1700]].map(p => node(...p));
  ring.forEach((n, i) => link(n, ring[(i + 1) % 8], 38));
  for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const a = grid[j * 5 + i]; if (a < 0) continue; const e = i < 4 ? grid[j * 5 + i + 1] : -1, s = j < 2 ? grid[(j + 1) * 5 + i] : -1; if (e >= 0) link(a, e, HS[j][2]); if (s >= 0) link(a, s, VS[i][2]); }
  link(grid[6], ring[0], 60); link(ring[4], grid[8], 60); link(grid[2], ring[2], 50); link(ring[6], grid[12], 50);
  link(grid[5], node(60, 1550), 60); link(grid[2], node(2300, 60), 50); link(grid[12], node(2300, 3140), 50);
  let last = grid[9]; for (let x = 3800; x < W - 90; x += 180) { const n = node(x, roadY(x)); link(last, n, 50); last = n; }

  function place(x, y) {
    if (room) return room.name;
    for (const l of Object.values(L)) if (Math.hypot(l.door.x - x, l.door.y - y) < 70) return l.name;
    if (water(x, y)) return water(x, y) === 1 ? 'The Codorus Ford' : 'Codorus Creek';
    if (x > SQ.x && x < SQ.x + SQ.w && y > SQ.y && y < SQ.y + SQ.h) return 'Centre Square';
    for (const r of roads) if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) return OLD && !r.alley ? `${r.name} · today ${TODAY[r.name] || r.name}` : r.name;
    return x > TOWN_E ? 'The Lancaster Road' : x < 950 || y < 780 || y > 2320 ? (OLD ? 'Outside York' : 'Outside York Town') : OLD ? 'York' : 'York Town';
  }
  const onRoad = (x, y) => x > TOWN_E ? Math.abs(y - roadY(x)) < 60 : roads.some(r => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h);
  return { era, addSolid, build, TODAY, W, H, TOWN_E, SQ, roads, buildings, trees, props, fields, L, posts, broadsides, nodes, roadY, creekX, water, collide, inBuilding, los, flood, downhill, place, onRoad, blocked, cell, enter, get room() { return room; } };
})();
