'use strict';
const L = World.L;
const TYPES = {
  town: { hp: 35, speed: 60, side: 'civ' }, constable: { hp: 60, speed: 172, side: 'law', weapon: 'club' }, militia: { hp: 60, speed: 178, side: 'law', weapon: 'club', dmg: 9 }, regular: { hp: 75, speed: 165, side: 'law', weapon: 'musket', dmg: 10 },
  foe: { hp: 68, speed: 158, side: 'foe', weapon: 'club', dmg: 14 }, bruiser: { hp: 125, speed: 128, side: 'foe', weapon: 'fists', dmg: 24, armour: true, scale: 1.34, windup: 0.78 }, thief: { hp: 54, speed: 194, side: 'foe', weapon: 'knife', dmg: 12, windup: 0.4 }, buyer: { hp: 70, speed: 88, side: 'foe', weapon: 'knife', dmg: 10, windup: 0.4 }, ally: { hp: 120, speed: 190, side: 'ally', weapon: 'musket', dmg: 10 }, delegate: { hp: 999, speed: 150, side: 'none', safe: true },
  npc: { hp: 999, speed: 90, side: 'none', safe: true }, watch: { hp: 60, speed: 176, side: 'none', weapon: 'club' }, agent: { hp: 60, speed: 186, side: 'none', weapon: 'club' },
};
const HORSE_COATS = ['#74492b', '#5a3823', '#8a6034', '#3f322b', '#9a8468', '#6a3322'];
const OPT_KEY = 'york-options', SAVE_KEY = 'york-save';
const stored = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || '{}') }; } catch { return { ...d }; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window: play on without saving */ } };
const NEW_SAVE = { done: 0, cash: 5, large: 0, small: 0, choice: '', knife: false, musket: false, broad: [], fast: false };
const G = { mode: 'title', time: 0, dark: 0, dusk: false, ents: [], horses: [], pigs: [], items: [], spots: [], decals: [], parts: [], floats: [], barriers: [], kegs: [], stop: 0, brawl: null, heat: 0, unseen: 0, timer: null, target: null, mission: null, field: null, fieldT: 0, lawT: 0, popT: 0, slow: 0,
  opt: stored(OPT_KEY, { sound: true, music: true, shake: true, rumble: true }), save: { ...NEW_SAVE, broad: [] }, p: null };
const stars = () => G.heat >= 9 ? 3 : G.heat >= 4 ? 2 : G.heat >= 1 ? 1 : 0;
const applyOpt = () => { Sfx.on = G.opt.sound; Sfx.music = G.opt.music; Input.rumbleOn = G.opt.rumble; store(OPT_KEY, G.opt); };

// ---------- Making things ----------
const COATS = ['#7a4b3a', '#5a6b4a', '#8a7a55', '#4d5a6b', '#6b4a5a', '#91683d', '#5b5148'], DRESS = ['#7d4a4f', '#4f6a78', '#8b6b3f', '#5d6a48', '#74587a'];
function spawn(type, x, y, o = {}) {
  const t = TYPES[type], e = { type, x, y, a: Math.random() * TAU, walk: 0, v: 0, kx: 0, ky: 0, cool: 0, stun: 0, swing: 0, loaded: true, reloadT: 0, aimT: 0, aimA: 0, role: 'walk', ...t, hp0: t.hp, ...o };
  if (type === 'town' && !e.look) { const woman = Math.random() < 0.45, skin = pick(['#d9ab86', '#d9ab86', '#c99872', '#8a5c40']); e.look = woman ? { coat: pick(DRESS), dress: pick(DRESS), cap: '#f0ead9', leg: '#ddd', skin, hat: '#222', trim: '#222' } : { coat: pick(COATS), hat: pick(['#2d241c', '#4a3c2a', '#3a3a38']), trim: pick(['#2d241c', '#6d5a3a']), leg: pick(['#a5967a', '#6b6155', '#8a7a62']), skin }; }
  G.ents.push(e); return e;
}
function addHorse(x, y, o = {}) { const h = { x, y, a: 0, v: 0, wind: 1, gait: 0, turn: 0, kind: 'horse', coat: pick(HORSE_COATS), ...o }; G.horses.push(h); return h; }
const part = (x, y, vx, vy, r, t, c, o = {}) => { if (G.parts.length < 420) G.parts.push({ x, y, vx, vy, r, t, t0: t, c, ...o }); };
const smoke = (x, y, a) => { for (let i = 0; i < 16; i++) { const s = 30 + Math.random() * 130, b = a + (Math.random() - 0.5) * 0.6; part(x, y, Math.cos(b) * s, Math.sin(b) * s, 6 + Math.random() * 9, 1 + Math.random() * 1.6, '#e4ded0', { grow: 11, al: 0.6 }); } part(x, y, 0, 0, 13, 0.09, '#ffe9a0', { flash: true }); };
const float = (x, y, s, c = '#ffe9b0') => G.floats.push({ x, y, s, c, t: 1.5 });
const bark = (e, s, t = 2.4) => { e.bark = { s, t }; };
const cash = n => { G.save.cash = Math.max(0, G.save.cash + n); float(G.p.x, G.p.y - 26, (n < 0 ? '−$' : '+$') + Math.abs(n), n < 0 ? '#ff9d86' : '#ffe07a'); Sfx.coin(); };
const respect = (k, n) => { G.save[k] = clamp(G.save[k] + n, -100, 100); };

// ---------- Crime and the law ----------
function crime(pts, x, y, loud) {
  if (G.pass || G.brawl) return;
  let seen = false; for (const e of G.ents) if (!e.down && e.side !== 'foe' && e.side !== 'none' && dist(e, { x, y }) < (loud ? 520 : 300) && (loud || World.los(e, { x, y }))) { seen = true; if (e.side === 'civ' && e.role === 'walk') scare(e); }
  if (!seen) return; const was = stars(); G.heat = Math.min(12, G.heat + pts); G.unseen = 0; if (stars() > was) { Sfx.alarm(); Input.rumble(0.3, 0.5, 200); if (!was) UI.toast(`The constable is after you. Break line of sight and hide, or change your coat at the Tailor.`, 6); }
}
function scare(e) { if (e.mounted) return; if (!e.flee && Math.random() < 0.6) bark(e, pick(['Constable!', 'Murder!', 'Gott im Himmel!', 'Run, Anna!', 'Not my good hat!'])); e.flee = 3.5; }
function law(dt) {
  const n = stars(), p = G.p; let seen = false, count = 0;
  for (const e of G.ents) if (e.side === 'law' && !e.down) { count++; if (!n) { if (dist(e, p) > 800) e.gone = true; } else if (dist(e, p) < 480 && World.los(e, p)) seen = true; }
  if (!n) return; G.unseen = seen ? 0 : G.unseen + dt; if (G.unseen > 9) { G.heat = [0, 0.9, 3.9, 8.9][n] === 0.9 ? 0 : [0, 0, 3.9, 8.9][n]; G.unseen = 3; if (!stars()) UI.toast('They have given up looking for you.'); }
  if ((G.lawT -= dt) > 0 || count >= [0, 2, 4, 6][n]) return; G.lawT = 2.2; const at = offscreen(520, 900); if (!at) return;
  const type = n === 1 ? 'constable' : n === 2 ? 'militia' : pick(['militia', 'regular', 'regular']); spawn(type, at.x, at.y, { role: 'fight', weapon: type === 'constable' ? 'club' : type === 'regular' ? 'musket' : pick(['club', 'musket']), mounted: n > 1 && p.mount && Math.random() < 0.7 ? 'horse' : undefined, hcoat: pick(HORSE_COATS), lantern: G.dark > 0.3 });
}
function offscreen(a, b) { const p = G.p, c = World.nodes.filter(n => { const d = dist(n, p); return d > a && d < b && !onScreen(n); }); if (c.length) return pick(c); for (let i = 0; i < 12; i++) { const t = Math.random() * TAU, q = { x: p.x + Math.cos(t) * b, y: p.y + Math.sin(t) * b }; if (q.x > 30 && q.x < World.W - 30 && q.y > 30 && q.y < World.H - 30 && !World.inBuilding(q.x, q.y) && !onScreen(q)) return q; } return null; }
const onScreen = (q, m = 70) => { const c = Render.cam, w = Render.cv.width / 2 / c.z + m, h = Render.cv.height / 2 / c.z + m; return Math.abs(q.x - c.x) < w && Math.abs(q.y - c.y) < h; };

// ---------- Hurting ----------
function hurt(e, d, by, how, big) {
  if (e.down || e.safe) { if (e.safe && by === G.p) bark(e, 'Sir! I am a member of Congress!'); return; }
  e.hp -= d; e.flash = 0.13; e.grab = 0; const tough = !big && e.hp > 0 && (e.armour || (e.wu > 0 && e.wu < 0.32)); // a man already swinging will finish the swing
  if (!tough) { e.guard = 0; e.gt = 0.5 + Math.random() * 0.5; e.stun = big ? 0.95 : 0.34; e.aimT = 0; e.wu = 0; } const a = Math.atan2(e.y - by.y, e.x - by.x), k = (how === 'horse' ? 330 : how === 'blast' ? 620 : big ? 520 : 170) * (e.armour ? 0.55 : 1) * (e.hp <= 0 ? 1.25 : 1); if (big && !tough) { e.fly = 0.5; e.flyBy = by; } e.kx += Math.cos(a) * k; e.ky += Math.sin(a) * k;
  for (let i = 0; i < 6; i++) part(e.x, e.y, Math.cos(a) * 60 + (Math.random() - 0.5) * 120, Math.sin(a) * 60 + (Math.random() - 0.5) * 120, 3, 0.35, how === 'fists' || how === 'horse' || how === 'slam' ? '#f3e7c0' : '#7d1f18', { sq: true });
  if (by === G.p) { if (e.side === 'civ') { if (e.role === 'walk') { if (!e.mounted && Math.random() < 0.18 && e.hp > 0) { e.side = 'foe'; e.role = 'fight'; e.weapon = 'fists'; e.dmg = 6; e.grudge = 14; bark(e, 'Have at you!'); } else scare(e); } crime(how === 'fists' ? 1 : how === 'horse' ? 0.35 : 2, e.x, e.y); } else if (e.side === 'law') crime(2, e.x, e.y); }
  if (e.hp > 0) return;
  e.down = true; e.dead = how === 'knife' || how === 'musket' || how === 'blast'; if (e.side === 'foe' || e.side === 'law') { const p = G.p; if ((by === p || how === 'slam' || how === 'blast') && p.hp > 0) { p.hp = Math.min(100, p.hp + 4); p.streak = (p.streakT > 0 ? p.streak : 0) + 1; p.streakT = 4; if (p.streak > 1) float(p.x, p.y - 44, ['', '', 'Two down!', 'Three down!', 'Four down!'][p.streak] || 'Unstoppable!', '#ffd35c'); } } e.a = a; e.downT = 0; e.bark = null; if (e.dead) G.decals.push({ x: e.x, y: e.y, r: 13, c: 'rgba(94,22,18,.4)' }); if (G.decals.length > 60) G.decals.shift();
  if (e.mounted) { const h = addHorse(e.x, e.y, { kind: e.mounted, a: e.a, coat: e.hcoat, v: 90 }); e.mounted = undefined; h.bolt = 1.5; }
  if (by === G.p && e.side === 'civ') crime(e.dead ? 4 : how === 'horse' ? 0.35 : 1, e.x, e.y); if (!e.mission && Math.random() < 0.7) G.items.push({ x: e.x + 14, y: e.y, k: 'coin', n: 1 + Math.floor(Math.random() * 5) }); if (e.onDown) e.onDown(e);
}
function hurtPlayer(d, by) {
  const p = G.p; if (p.down || p.safeT > 0 || p.dodge > 0 || G.mode !== 'play') return; p.hp -= d; p.hurtT = 0.45; p.combo = 0; p.counter = 0; G.stop = 0.07; p.hitT = 5; Render.cam.shake = Math.min(20, 5 + d * 0.5); Input.rumble(0.8, 0.5, 180); Sfx.punch(0); if (by && !p.mount) { const a = Math.atan2(p.y - by.y, p.x - by.x); p.kx = Math.cos(a) * 130; p.ky = Math.sin(a) * 130; }
  if (p.hp <= 0) { p.hp = 0; G.killer = by && `${by.type}/${by.weapon}${by.mounted || ''}`; ended(by && by.side === 'law' ? 'gaol' : 'hurt'); }
}
function ended(why) {
  const p = G.p; if (p.down) return; if (p.mount) dismount(); p.down = true; p.dead = false; G.mode = 'ending'; G.endT = 2.7; G.endWhy = why; Sfx.lose(); Input.rumble(1, 1, 500);
  UI.big(why === 'gaol' ? 'Clapped in gaol' : why === 'hurt' ? 'Laid low' : 'You failed', why === 'gaol' ? 'Congress will have to vouch for you again.' : why === 'hurt' ? 'The surgeon reaches for his saw, then thinks better of it.' : why, 2.9);
}
function afterEnd() {
  const p = G.p; p.down = false; p.hp = 100; p.kx = p.ky = 0; p.safeT = 2; G.heat = 0; G.unseen = 0; G.ents = G.ents.filter(e => e.side !== 'law'); G.mode = 'play'; const why = G.endWhy;
  if (G.mission) { UI.menu({ title: why === 'gaol' ? 'Clapped in gaol' : why === 'hurt' ? 'Laid low' : 'You failed', body: `<p>${why === 'gaol' || why === 'hurt' ? 'The job is not done yet.' : why}</p>`, items: [{ label: 'Try again', sub: 'From the last checkpoint', fn: retry }, { label: 'Give up the job', sub: 'Roam York Town', fn: () => { abandon(); wake(why); } }] }); return; }
  if (G.brawl) abandon(); const lose = Math.ceil(G.save.cash * 0.25); if (lose) cash(-lose); wake(why);
}
function wake(why) { const d = why === 'gaol' ? L.gaol.door : L.friends.door; Object.assign(G.p, { x: d.x, y: d.y }); bringHorse(d.x + 40, d.y + 34); snapCam(); }

// ---------- Shooting ----------
function shoot(from, a, side) {
  Sfx.musket(dist(from, G.p)); const c = Math.cos(a), s = Math.sin(a); smoke(from.x + c * 34, from.y + s * 34, a); if (side === 'player') { Render.cam.shake = 13; Input.rumble(1, 0.6, 220); from.kx -= c * 90; from.ky -= s * 90; }
  for (let d = 18; d < 640; d += 7) {
    const x = from.x + c * d, y = from.y + s * d; if (World.inBuilding(x, y)) { for (let i = 0; i < 7; i++) part(x, y, (Math.random() - 0.5) * 120, (Math.random() - 0.5) * 120, 3, 0.4, '#c9bb98', { sq: true }); return; }
    const keg = G.kegs.find(q => Math.hypot(q.x - x, q.y - y) < 14); if (keg) { explode(keg); return; }
    const p = G.p; if (side !== 'player' && side !== 'ally' && !p.gone && Math.hypot(p.x - x, p.y - y) < (p.mount ? 19 : 12)) { hurtPlayer(27, from); return; }
    for (const e of G.ents) if (e !== from && !e.down && !e.safe && Math.hypot(e.x - x, e.y - y) < (e.mounted ? 20 : 13)) { if (side === 'player' || (side === 'ally' && e.side === 'foe') || (side === 'foe' && e.side === 'ally')) { hurt(e, side === 'player' ? 95 : 40, from, 'musket', true); if (side === 'player') { G.stop = 0.09; for (const q of G.ents) if (q !== e && q.side === 'foe' && !q.down && !q.armour && dist(q, e) < 90) { q.stun = 0.7; q.wu = 0; q.aimT = 0; } } return; } }
  }
}

function explode(k) {
  if (k.gone) return; k.gone = true; G.kegs = G.kegs.filter(q => q !== k); const p = G.p, d0 = dist(k, p); Sfx.boom(d0); if (d0 < 800) { Render.cam.shake = 26; Input.rumble(1, 1, 420); G.stop = 0.1; } G.decals.push({ x: k.x, y: k.y, r: 46, c: 'rgba(24,18,14,.55)' });
  for (let i = 0; i < 34; i++) { const a = Math.random() * TAU, s = 60 + Math.random() * 380; part(k.x, k.y, Math.cos(a) * s, Math.sin(a) * s, 9 + Math.random() * 13, 0.35 + Math.random() * 0.5, pick(['#ffe08a', '#ff9d3c', '#e2592a']), { grow: -8, flash: i < 4 }); part(k.x, k.y, Math.cos(a) * s * 0.6, Math.sin(a) * s * 0.6, 10, 1.4 + Math.random() * 1.6, pick(['#5c544c', '#857b6e']), { grow: 15, al: 0.6 }); if (i % 2) part(k.x, k.y, Math.cos(a) * s * 1.4, Math.sin(a) * s * 1.4, 6, 0.8, '#6b4526', { sq: true }); }
  for (const e of [...G.ents]) if (!e.down && dist(e, k) < 125) { if (e.safe) { bark(e, 'Good heavens!'); continue; } hurt(e, dist(e, k) < 80 ? 130 : 55, k, 'blast', true); if (e.side === 'civ') crime(3, e.x, e.y, true); }
  if (d0 < 115 && !p.gone) { hurtPlayer(d0 < 65 ? 34 : 18, k); } for (const q of [...G.kegs]) if (dist(q, k) < 130) { q.fuse = 0.18; }
}
// ---------- Player ----------
function newPlayer(x, y) { return { type: 'player', x, y, a: Math.PI / 2, aim: 0, aimT2: 0, hp: 100, kx: 0, ky: 0, walk: 0, moving: false, weapon: 'fists', loaded: true, reload: 0, reloading: false, fumble: false, cool: 0, swing: 0, mount: null, own: null, riders: [], satchel: true, hitT: 0, safeT: 0, combo: 0, comboT: 0, dodge: 0, dodgeCd: 0, counter: 0, streak: 0, streakT: 0, hurtT: 0 }; }
const weapons = () => ['fists', ...(G.save.knife ? ['knife'] : []), ...(G.save.musket ? ['musket'] : [])];
function arm(w) { const p = G.p; if (!weapons().includes(w) || p.weapon === w) return; p.weapon = w; p.reloading = false; Sfx.click(); }
function assist(range, cone, a) { let best = null, bs = 1e9; for (const e of G.ents) { if (e.down || e.safe || e.side === 'none' || e.side === 'ally') continue; const d = dist(e, G.p); if (d > range) continue; const off = Math.abs(angDiff(a, Math.atan2(e.y - G.p.y, e.x - G.p.x))); if (off > cone && d > 26) continue; const s = d + off * 160 + (e.side === 'civ' ? 400 : 0); if (e.side === 'civ' && range > 100) continue; if (s < bs && World.los(e, G.p)) { bs = s; best = e; } } return best; }
function startReload() { const p = G.p; if (p.weapon !== 'musket' || p.loaded) return; if (!p.reloading) { p.reloading = true; p.reload = 0; p.fumble = false; Sfx.paper(); return; } if (p.fumble) return; p.fumble = true; if (p.reload > 0.44 && p.reload < 0.63) { p.reload = 0.93; float(p.x, p.y - 30, 'Quick hands!', '#b9e07a'); Sfx.ready(); } else { p.reload = Math.max(0, p.reload - 0.18); float(p.x, p.y - 30, 'Fumbled it!', '#ff9d86'); Sfx.ram(); } }
function dodge(mv, mm) {
  const p = G.p; if (p.mount || p.dodgeCd > 0) return; p.dodgeA = mm ? Math.atan2(mv.y, mv.x) : p.aim + Math.PI; p.dodge = 0.28; p.dodgeCd = 0.55; p.cool = 0; Sfx.dodge(); for (const e of G.ents) e.grab = 0;
  const near = G.ents.find(e => !e.down && ((e.wu > 0 && e.wu < 0.3 && dist(e, p) < 120) || (e.aimT > 0.72 && e.side !== 'ally'))); if (near) { G.slow = 0.75; p.counter = 1.7; p.combo = 2; p.comboT = 1.7; Sfx.slip(); float(p.x, p.y - 34, 'Slipped him! Hit back!', '#b9e07a'); Input.rumble(0, 0.8, 160); }
}
function strike() {
  const p = G.p; let butt = false;
  if (p.weapon === 'musket') {
    if (p.loaded) { p.loaded = false; p.cool = 0.4; p.aimT2 = 0.5; shoot(p, p.aim, 'player'); if (!G.ents.some(e => e.side === 'foe' && !e.down && dist(e, p) < 600)) crime(1, p.x, p.y, true); p.reload = 0; p.reloading = true; p.fumble = false; return; }
    if (!assist(78, 1.6, p.aim)) { if (!p.reloading) startReload(); return; } butt = true; // no powder, no problem
  }
  const knife = p.weapon === 'knife', t = p.mount ? null : assist(knife ? 125 : 105, 1.1, p.aim), third = p.combo >= 2, counter = p.counter > 0; if (t) p.aim = Math.atan2(t.y - p.y, t.x - p.x);
  const big = third || counter || butt, reach = (knife ? 54 : 52) + (p.mount ? 16 : 0) + (big ? 6 : 0); p.cool = butt ? 0.5 : third ? 0.42 : knife ? 0.2 : 0.25; p.swing = 0.22; p.aimT2 = 0.4; p.a = p.mount ? p.a : p.aim; p.hand = !p.hand; Sfx.swing();
  if (t) { const d = dist(t, p); if (d > 42) { const v = Math.min(600, (d - 40) * 9); p.kx += Math.cos(p.aim) * v; p.ky += Math.sin(p.aim) * v; } }
  p.combo = third ? 0 : p.combo + 1; p.comboT = 0.75; p.counter = 0; G.blows = (G.blows || 0) + 1; const lunge = t ? Math.max(0, Math.min(66, dist(t, p) - 40)) : 0; let n = 0;
  for (const e of [...G.ents]) if (!e.down && !(e.side === 'civ' && t && t.side !== 'civ') && dist(e, p) < reach + lunge + (e.mounted ? 12 : 0) + (e.scale ? 6 : 0) && Math.abs(angDiff(p.aim, Math.atan2(e.y - p.y, e.x - p.x))) < (big ? 1.15 : 0.8)) {
    if (e.guard > 0 && !e.stun && !third && !counter && Math.abs(angDiff(e.a + Math.PI, p.aim)) < 1.2) { // straight into his guard
      e.guard = 0; e.hp = Math.max(1, e.hp - 2); e.wu = e.wu0 = 0.4; e.cool = 0; p.combo = 0; p.cool = butt ? 0.6 : 0.5; p.kx = -Math.cos(p.aim) * 210; p.ky = -Math.sin(p.aim) * 210; Sfx.block(); Input.rumble(0.2, 0.7, 90); Render.cam.shake = 5; G.stop = 0.04; float(e.x, e.y - 26, 'Blocked!', '#bcd3e6'); for (let i = 0; i < 6; i++) part((e.x + p.x) / 2, (e.y + p.y) / 2, (Math.random() - 0.5) * 200, (Math.random() - 0.5) * 200, 3, 0.3, '#dfe9f2', { sq: true }); return;
    }
    const back = knife && !e.stun && !e.wu && Math.abs(angDiff(e.a, p.aim)) < 0.8, base = butt ? 24 : knife ? third ? 38 : 17 : third ? 30 : 13; hurt(e, back ? 90 : base * (counter ? 2 : 1), p, knife ? 'knife' : 'fists', big || back); n++; if (n >= (big ? 3 : 1)) break;
  }
  if (n) { (knife ? Sfx.knife : big ? Sfx.slam : Sfx.punch)(0); Input.rumble(big ? 0.9 : 0.45, 0.3, big ? 160 : 80); Render.cam.shake = big ? 12 : 4; G.stop = big ? 0.095 : 0.035; }
}
function mountUp(h) { const p = G.p; p.mount = h; h.bolt = 0; h.called = false; p.x = h.x; p.y = h.y; Sfx.neigh(); if (!h.mine && !h.ok) { crime(1, h.x, h.y); } }
function dismount() { const p = G.p, h = p.mount; if (!h) return; p.mount = null; h.x = p.x; h.y = p.y; h.v = Math.min(h.v, 60); const a = h.a + Math.PI / 2; p.x += Math.cos(a) * 32; p.y += Math.sin(a) * 32; if (World.inBuilding(p.x, p.y)) { p.x = h.x - Math.cos(a) * 32; p.y = h.y - Math.sin(a) * 32; } World.collide(p, 11); p.a = h.a; p.riders.forEach((r, i) => { r.x = p.x + 14 * i; r.y = p.y + 14; G.ents.push(r); }); p.riders = []; }
function use() {
  const p = G.p, s = nearSpot(); if (s) { s.fn(); return; } if (p.mount) { dismount(); return; } const h = nearHorse(); if (!h) return;
  if (h.mounted) { const q = addHorse(h.x, h.y, { kind: h.mounted, a: h.a, coat: h.hcoat }); h.mounted = undefined; h.stun = 1; h.kx = Math.cos(h.a + 1.6) * 220; h.ky = Math.sin(h.a + 1.6) * 220; h.x += Math.cos(h.a + 1.6) * 30; h.y += Math.sin(h.a + 1.6) * 30; bark(h, 'Thief! My horse!'); if (h.side === 'civ') { h.flee = 4; mountUp(q); } else { q.ok = true; mountUp(q); } } else mountUp(h);
}
const nearSpot = () => { let b = null, bd = 56; for (const s of G.spots) { const d = dist(s, G.p); if (d < bd) { bd = d; b = s; } } return b; };
const nearHorse = () => { let b = null, bd = 64; for (const h of [...G.horses, ...G.ents.filter(e => e.mounted && !e.safe)]) { const d = dist(h, G.p) - (h.mine ? 20 : 0); if (d < bd) { bd = d; b = h; } } return b; };
function whistle() { const p = G.p, h = p.own; if (p.mount || !h) return; Sfx.whistle(); if (dist(h, p) > 1300) { const q = offscreen(500, 900); if (q) { h.x = q.x; h.y = q.y; } } h.called = true; }
function bringHorse(x, y) { const p = G.p; if (!p.own) return; Object.assign(p.own, { x, y, v: 0, called: false, wind: 1 }); World.collide(p.own, 16); if (!G.horses.includes(p.own)) G.horses.push(p.own); }

function player(dt) {
  const p = G.p, I = Input, mv = I.move, mm = Math.hypot(mv.x, mv.y); p.cool -= dt; p.swing = Math.max(0, p.swing - dt); p.aimT2 -= dt; p.hitT -= dt; p.safeT -= dt; p.comboT -= dt; if (p.comboT < 0) p.combo = 0; p.counter -= dt; p.streakT -= dt; p.hurtT -= dt; p.dodgeCd -= dt; p.dodge = Math.max(0, p.dodge - dt); if (p.hitT < 0 && p.hp < 45) p.hp = Math.min(45, p.hp + dt * 4);
  const ws = weapons(); if (I.hit('next')) arm(ws[(ws.indexOf(p.weapon) + 1) % ws.length]); if (I.hit('prev')) arm(ws[(ws.indexOf(p.weapon) + ws.length - 1) % ws.length]); if (I.hit('w1')) arm('fists'); if (I.hit('w2')) arm('knife'); if (I.hit('w3')) arm('musket');
  if (I.hit('whistle')) whistle(); if (I.hit('use')) { use(); if (G.mode !== 'play') return; } if (I.hit('reload')) startReload();
  const range = p.weapon === 'musket' ? 560 : 60, face = p.mount ? p.mount.a : p.a;
  if (I.aim.on) { const a = Math.atan2(I.aim.y, I.aim.x), t = assist(range, 0.2, a); p.aim = t ? Math.atan2(t.y - p.y, t.x - p.x) : a; p.aimT2 = 0.35; }
  else if (I.mouse.on && I.device === 'kb') { const m = Render.toWorld(I.mouse.x, I.mouse.y); p.aim = Math.atan2(m.y - p.y, m.x - p.x); if (!p.mount || p.weapon === 'musket') p.aimT2 = Math.max(p.aimT2, 0.1); }
  else { const t = assist(range, p.weapon === 'musket' ? 0.75 : 1.5, face); p.aim = t ? Math.atan2(t.y - p.y, t.x - p.x) : face; }
  if (I.hit('dodge')) dodge(mv, mm); if (I.hit('attack')) p.buf = 0.2; if ((p.buf -= dt) > 0 && p.cool <= 0 && !(p.dodge > 0.1)) { p.buf = 0; strike(); if (G.mode !== 'play') return; }
  const wet = World.water(p.x, p.y), sprint = I.down('sprint');
  if (p.reloading) { const was = p.reload * 4 | 0; p.reload += dt / 5.2 * (p.mount ? 0.6 : sprint && mm ? 0 : 1); if ((p.reload * 4 | 0) > was) Sfx.ram(); if (p.reload >= 1) { p.reloading = false; p.loaded = true; Sfx.ready(); Input.rumble(0, 0.5, 80); } }
  if (wet === 2 && p.loaded && G.save.musket && !p.mount) { p.loaded = false; p.reloading = false; UI.toast('The creek has soaked your powder. Reload the musket.'); }
  if (p.mount) ride(dt, mv, mm, sprint, wet); else {
    const sp = (sprint ? 208 : 132) * (p.reloading && !sprint ? 0.6 : 1) * [1, 0.75, 0.45][wet]; p.moving = mm > 0; if (p.dodge > 0) { const v = 520 * (0.45 + p.dodge / 0.28 * 0.55); p.x += Math.cos(p.dodgeA) * v * dt; p.y += Math.sin(p.dodgeA) * v * dt; if (Math.random() < 0.6) part(p.x, p.y, 0, 0, 4, 0.4, '#b7a27a', { grow: 12, al: 0.5 }); } else if (mm) { const a = Math.atan2(mv.y, mv.x); p.a += angDiff(p.a, a) * Math.min(1, dt * 14); p.x += mv.x * sp * dt; p.y += mv.y * sp * dt; p.walk += dt * mm * (sprint ? 15 : 10); if (wet && Math.random() < 0.3) part(p.x, p.y, (Math.random() - .5) * 60, (Math.random() - .5) * 60, 3, 0.5, '#bcd4d2'); }
    p.x += p.kx * dt; p.y += p.ky * dt; p.kx *= Math.exp(-8 * dt); p.ky *= Math.exp(-8 * dt); World.collide(p, 11); block(p, 14);
  }
  for (const it of G.items) if (dist(it, p) < 30) { it.gone = true; if (it.k === 'coin') cash(it.n); else if (it.fn) it.fn(); } G.items = G.items.filter(i => !i.gone);
  for (const b of World.broadsides) if (!G.save.broad.includes(b.i) && dist(b, p) < 32) broadside(b.i);
}
function ride(dt, mv, mm, sprint, wet) {
  const p = G.p, h = p.mount, cart = h.kind === 'cart', fast = h.fast ? 1.17 : 1, run = sprint && mm > 0.3 && (cart || h.wind > 0.02) && !h.blown; if (h.wind <= 0.02) h.blown = true; if (h.wind > 0.3) h.blown = false;
  const top = (cart ? run ? 275 : 195 : run ? 400 : 245) * fast * [1, 0.72, 0.42][wet] * (World.onRoad(p.x, p.y) ? 1 : 0.86); h.wind = clamp(h.wind + (run ? -dt / 9 : dt / 7), 0, 1);
  if (mm) { const d = angDiff(h.a, Math.atan2(mv.y, mv.x)), rate = (cart ? 3.4 : 4.6) - h.v / (cart ? 230 : 190), turn = clamp(d, -rate * dt, rate * dt); h.a += turn; h.turn = lerp(h.turn, clamp(d, -1, 1), Math.min(1, dt * 8)); h.sway = lerp(h.sway || 0, clamp(-d * 0.35, -0.4, 0.4), dt * 4); const want = top * mm * (Math.abs(d) > 2 ? 0.12 : Math.abs(d) > 1 ? (cart ? 0.25 : 0.5) : 1); h.v += clamp(want - h.v, -420 * dt, (cart ? 170 : 330) * dt); }
  else { h.v = Math.max(0, h.v - 330 * dt); h.turn *= 0.9; }
  const g0 = h.gait; h.gait += h.v * dt * 0.052; if (Math.floor(h.gait / 1.6) !== Math.floor(g0 / 1.6)) { Sfx.clop(Math.floor(h.gait / 1.6) % 2); if (h.v > 200) part(p.x - Math.cos(h.a) * 22, p.y - Math.sin(h.a) * 22, 0, 0, 5, 0.7, wet ? '#bcd4d2' : '#b7a27a', { grow: 9, al: 0.5 }); }
  p.x += Math.cos(h.a) * h.v * dt + p.kx * dt; p.y += Math.sin(h.a) * h.v * dt + p.ky * dt; p.kx *= Math.exp(-8 * dt); p.ky *= Math.exp(-8 * dt); p.air = Math.max(0, (p.air || 0) - dt);
  if (!cart && !p.air && h.v > 205 && G.barriers.some(b => { const dx = b.x - p.x, dy = b.y - p.y, f = dx * Math.cos(h.a) + dy * Math.sin(h.a); return f > 0 && Math.hypot(dx, dy) < 74; })) { p.air = 0.62; Sfx.neigh(); Input.rumble(0.3, 0.6, 250); }
  const push = World.collide(p, cart ? 18 : 15) + (p.air ? 0 : block(p, 22)); if (push > 1.5) { if (h.v > 250) { Render.cam.shake = 8; Input.rumble(0.6, 0.3, 120); Sfx.punch(200); } h.v *= Math.max(0.5, 1 - push * 0.06); }
  h.x = p.x; h.y = p.y; p.a = h.a; p.moving = false;
  if (h.v > 165 && !G.rpg) for (const e of G.ents) if (!e.down && !e.safe && !e.mounted && e.stun <= 0 && Math.hypot(e.x - p.x - Math.cos(h.a) * 16, e.y - p.y - Math.sin(h.a) * 16) < 23) { hurt(e, cart ? 60 : 36, p, 'horse'); Sfx.punch(0); Input.rumble(0.7, 0.3, 120); h.v *= 0.82; }
}
const block = (e, r) => { let s = 0; for (const b of G.barriers) { const c = Math.cos(b.a), n = Math.sin(b.a), x = e.x - b.x, y = e.y - b.y, u = clamp(x * c + y * n, -30, 30), dx = x - u * c, dy = y - u * n, d = Math.hypot(dx, dy) || 0.01, need = r + 8; if (d < need) { e.x += dx / d * (need - d); e.y += dy / d * (need - d); s += need - d; } } for (const k of G.kegs) { const dx = e.x - k.x, dy = e.y - k.y, d = Math.hypot(dx, dy) || 0.01, need = r * 0.7 + 11; if (d < need) { e.x += dx / d * (need - d); e.y += dy / d * (need - d); s += need - d; } } return s; };

// ---------- Everyone else ----------
function go(e, a, sp, dt) { e.a += angDiff(e.a, a) * Math.min(1, dt * (e.mounted ? 5 : 9)); const w = [1, 0.8, 0.5][World.water(e.x, e.y)], d = e.mounted ? e.a : a; e.v = sp; e.x += Math.cos(d) * sp * w * dt; e.y += Math.sin(d) * sp * w * dt; e.walk += dt * sp * (e.mounted ? 0.05 : 0.082); e.moving = true; }
function goTo(e, q, sp, dt, field) { const direct = dist(e, q) < 700 && World.los(e, q, true); let a = Math.atan2(q.y - e.y, q.x - e.x); if (!direct && field) { const f = World.downhill(field, e); if (f !== null) a = f; } go(e, a, sp, dt); }
function pickNode(e, first) {
  if (first !== undefined) { e.at = first; e.prev = -1; } const n = World.nodes[e.at], c = n.n.filter(q => q.i !== e.prev), l = pick(c.length ? c : n.n), t = World.nodes[l.i], a = Math.atan2(t.y - n.y, t.x - n.x), o = e.mounted ? l.hw * 0.42 : (l.hw - 9) * e.lane; e.prev = e.at; e.at = l.i; e.goal = { x: t.x - Math.sin(a) * o, y: t.y + Math.cos(a) * o }; e.stuck = 0;
}
function townsfolk(e, dt) {
  const p = G.p; if (e.flee > 0) { e.flee -= dt; go(e, Math.atan2(e.y - p.y, e.x - p.x) + Math.sin(e.x) * 0.5, 165, dt); return; }
  if (!e.mounted && p.mount && p.mount.v > 110) { const dx = e.x - p.x, dy = e.y - p.y, c = Math.cos(p.mount.a), n = Math.sin(p.mount.a), ahead = dx * c + dy * n, side = dy * c - dx * n; if (ahead > 0 && ahead < 190 && Math.abs(side) < 42) { const s = side < 0 ? -1 : 1; if (!e.bark && Math.random() < 0.05) bark(e, pick(['Mind the road!', 'Slow down!', 'Madman!'])); go(e, Math.atan2(c * s, -n * s), 175, dt); return; } }
  if (!e.goal) { e.lane = Math.random() < 0.5 ? 1 : -1; pickNode(e, e.node); } const d = dist(e, e.goal); if (d < 24) pickNode(e); if (e.pause > 0) { e.pause -= dt; e.moving = false; return; } if (!e.mounted && Math.random() < dt * 0.02) e.pause = 2 + Math.random() * 3;
  let sp = e.mounted ? e.mounted === 'cart' ? 78 : 115 : e.speed; if (e.mounted) for (const q of [p, ...G.ents]) if (q !== e && !q.down) { const dd = dist(q, e); if (dd < 74 && Math.abs(angDiff(e.a, Math.atan2(q.y - e.y, q.x - e.x))) < 0.6) sp = 0; }
  if (sp) goTo(e, e.goal, sp, dt); else { e.v = 0; e.moving = false; } e.stuck = (e.stuck || 0) + dt; if (e.stuck > 26) { if (!onScreen(e)) e.gone = true; else pickNode(e); }
  if (!e.bark && dist(e, p) < 130 && Math.random() < dt * 0.12) bark(e, pick(G.dark > 0.3 ? NIGHT_BARKS : G.rpg ? BARKS.filter(s => !/Burgoyne|bell/.test(s)) : BARKS), 3);
}
function fighter(e, dt) {
  const p = G.p; if (e.grudge !== undefined && (e.grudge -= dt) < 0) { e.side = 'civ'; e.role = 'walk'; e.grudge = undefined; return; } if (e.side === 'law' && !stars()) { e.aimT = 0; e.goal = e.goal || null; if (!e.goal) { e.lane = 1; let b = 0, bd = 1e9; World.nodes.forEach((n, i) => { const d = dist(n, e); if (d < bd) { bd = d; b = i; } }); pickNode(e, b); } if (dist(e, e.goal) < 26) pickNode(e); goTo(e, e.goal, 62, dt); return; }
  let t = null, bd = 1e9; if (e.side === 'ally') { for (const q of G.ents) if (q.side === 'foe' && !q.down) { const d = dist(q, e); if (d < bd && d < 620) { bd = d; t = q; } } if (!t) { if (e.hold) { e.moving = false; return; } if (dist(e, p) > 90) goTo(e, p, Math.min(400, dist(e, p) * 1.6), dt, G.field); else e.moving = false; return; } }
  else { t = p; bd = dist(e, p); if (e.side === 'foe') for (const q of G.ents) if (q.side === 'ally' && !q.down) { const d = dist(q, e); if (d < bd) { bd = d; t = q; } } }
  if (e.side === 'foe' && e.wait && bd > e.wait) { e.moving = false; return; } e.wait = 0; const see = World.los(e, t), a = Math.atan2(t.y - e.y, t.x - e.x), sp = e.mounted ? (e.side === 'law' ? 335 : 352) : e.speed, mountedTarget = t === p && p.mount;
  if (e.weapon === 'musket') {
    if (!e.loaded) { if ((e.reloadT -= dt) <= 0) e.loaded = true; }
    if (e.loaded && see && bd < (e.mounted ? 360 : 450) && bd > 44) { if (e.aimT <= 0) e.aimA = a; e.aimT += dt / (e.side === 'ally' ? 0.8 : 1.25); e.aimA += angDiff(e.aimA, a) * Math.min(1, dt * 4.2); if (e.mounted) go(e, a, bd > 170 ? sp : 200, dt); else { e.a = e.aimA; e.moving = false; } if (e.aimT >= 1) { e.aimT = 0; e.loaded = false; e.reloadT = 5 + Math.random() * 2; shoot(e, e.aimA + (Math.random() - 0.5) * 0.07, e.side); } return; }
    e.aimT = 0; if (!e.loaded && bd > 130 && see && !e.mounted) { e.moving = false; e.a = a; return; }
  }
  if (e.type === 'constable') { // he wants to hold you, not hurt you
    if (bd > (mountedTarget ? 46 : 40)) { e.grab = Math.max(0, (e.grab || 0) - dt); goTo(e, t, sp, dt, G.field); return; }
    e.moving = false; e.a = a; e.grab = (e.grab || 0) + dt; if (Math.random() < dt) bark(e, 'Hold there!'); if (mountedTarget) { if (p.mount.v < 70 && e.grab > (p.mount.kind === 'cart' ? 2 : 1)) { dismount(); e.grab = 0; } } else if (e.grab > 1.25) ended('gaol'); return;
  }
  const W = e.windup || 0.55, fat = e.armour ? 14 : 0;
  if (e.wu > 0) { // winding up: the player's cue
    e.wu -= dt; if (e.wu > 0.14) e.a += angDiff(e.a, a) * Math.min(1, dt * 7); if (e.mounted) go(e, a, bd > 60 ? sp : 230, dt); else e.moving = false; if (e.wu > 0) return;
    e.swing = 0.22; e.cool = 0.6 + Math.random() * 0.6; e.guard = 0; e.gt = 0.75; Sfx.swing(); if (!e.mounted) { const v = clamp((bd - 40) * 8, 0, 340); e.kx += Math.cos(e.a) * v; e.ky += Math.sin(e.a) * v; e.back = 0.5; }
    if (bd < 90 + fat && Math.abs(angDiff(e.a, a)) < 0.95) { if (t === p) { const safe = p.dodge > 0; hurtPlayer(e.dmg || 8, e); if (safe) e.stun = 0.7; } else { t.hp -= 12; if (t.hp <= 0) hurt(t, 1, e, 'fists'); } } else e.stun = 0.55; return;
  }
  if (e.back > 0) { e.back -= dt; e.a = a; e.x -= Math.cos(a) * 120 * dt; e.y -= Math.sin(a) * 120 * dt; e.walk -= dt * 8; e.moving = true; return; } // step out again after a blow
  const busy = t === p ? G.ents.filter(q => q.wu > 0).length : 0;
  if (bd < 86 + fat && e.cool <= 0 && busy < 2) { e.guard = 0; e.wu = W; e.wu0 = W; Sfx.warn(dist(e, p)); return; }
  if (e.mounted) { goTo(e, t, bd < 90 ? 250 : sp, dt, t === p ? G.field : null); return; }
  if (bd > (e.cool > 0 || busy >= 2 ? 128 : 76)) { goTo(e, t, sp, dt, t === p ? G.field : null); return; }
  if (!e.armour && t === p) { if (e.guard > 0) e.guard -= dt; else if ((e.gt = (e.gt ?? 0.3) - dt) < 0) { e.guard = 0.9 + Math.random() * 0.9; e.gt = 0.45 + Math.random() * 0.5; } }
  e.orbit = e.orbit || (Math.random() < 0.5 ? 1 : -1); if (Math.random() < dt * 0.4) e.orbit *= -1; const o = a + e.orbit * (bd < 108 ? 2.35 : 1.45), ox = e.x, oy = e.y; e.x += Math.cos(o) * 92 * dt; e.y += Math.sin(o) * 92 * dt; e.walk += dt * 7; e.moving = ox !== e.x || oy !== e.y; e.a += angDiff(e.a, a) * Math.min(1, dt * 9); // circle and wait his turn
}
function everyone(dt) {
  const p = G.p; for (const e of G.ents) {
    if (e.bark && (e.bark.t -= dt) < 0) e.bark = null; if (e.down) { e.downT += dt; if (e.downT > 9 && !onScreen(e) && !e.mission) e.gone = true; e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= Math.exp(-6 * dt); e.ky *= Math.exp(-6 * dt); { const hit = World.collide(e, 9); e.flash -= dt; if (e.fly > 0) flung(e, dt, hit); } continue; }
    e.cool -= dt; e.swing = Math.max(0, e.swing - dt); e.moving = false; e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= Math.exp(-7 * dt); e.ky *= Math.exp(-7 * dt); const ox = e.x, oy = e.y;
    if (e.stun > 0) e.stun -= dt; else if (e.ctl) e.ctl(e, dt); else if (e.role === 'fight') fighter(e, dt); else if (e.role === 'walk') townsfolk(e, dt); else if (e.role === 'follow') follow(e, dt);
    e.flash -= dt; const push = World.collide(e, e.mounted ? 15 : 10) + (e.side === 'foe' ? 0 : block(e, 12)); if (e.fly > 0) flung(e, dt, push); if (push > 1 && e.role === 'walk' && !e.flee) { e.stuck += dt * 4; e.a += 0.02; }
    if (e.role === 'walk' && !e.mission && dist(e, p) > 1500) e.gone = true;
  }
  G.ents = G.ents.filter(e => !e.gone); const es = G.ents; for (let i = 0; i < es.length; i++) { const a = es[i]; if (a.down) continue; for (let j = i + 1; j < es.length; j++) { const b = es[j]; if (b.down) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.1, n = a.mounted || b.mounted ? 34 : a.role === 'fight' && b.role === 'fight' ? 46 : 21; if (d < n) { const k = (n - d) / d / 2; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; } } if (!p.mount && !p.gone) { const dx = a.x - p.x, dy = a.y - p.y, d = Math.hypot(dx, dy) || 0.1, n = a.mounted ? 30 : a.role === 'fight' && a.side !== 'ally' ? (a.armour ? 44 : 38) : 21; if (d < n) { a.x += dx * (n - d) / d; a.y += dy * (n - d) / d; World.collide(a, 9); } } }
}
function flung(e, dt, push) { // a body in flight breaks on walls and bowls over its friends
  e.fly -= dt; const v = Math.hypot(e.kx, e.ky); if (v < 110) { e.fly = 0; return; }
  if (push > 1.2) { e.fly = 0; const f = { x: e.x + e.kx, y: e.y + e.ky }; e.kx *= -0.25; e.ky *= -0.25; Sfx.slam(dist(e, G.p)); Render.cam.shake = Math.max(Render.cam.shake, 10); for (let i = 0; i < 8; i++) part(e.x, e.y, (Math.random() - 0.5) * 200, (Math.random() - 0.5) * 200, 4, 0.5, '#c9bb98', { sq: true }); if (!e.down) { hurt(e, 26, f, 'slam'); e.stun = 1.2; float(e.x, e.y - 24, 'Crunch!'); } return; }
  for (const q of G.ents) if (q !== e && !q.down && !q.safe && !q.mounted && q.side !== 'ally' && q.side !== 'civ' && !(q.fly > 0) && dist(q, e) < 27) { q.fly = 0; hurt(q, 16, e, 'slam', !q.armour); Sfx.punch(dist(q, G.p)); e.kx *= 0.6; e.ky *= 0.6; }
}
function follow(e, dt) { const p = G.p, d = dist(e, p); if (p.mount && d < 66 && p.mount.v < 90 && p.riders.length < (p.mount.kind === 'cart' ? 3 : 1)) { p.riders.push(e); G.ents = G.ents.filter(q => q !== e); bark(p, pick(['Hold on, sir!', 'Mind your wig!']), 1.6); return; } if (d > 46) goTo(e, p, d > 200 ? 196 : e.speed, dt, G.field); }
function animals(dt) {
  const p = G.p; for (const h of G.horses) { if (h === p.mount) continue; if (h.bolt > 0) { h.bolt -= dt; h.v = 170; } else if (h.called) { const d = dist(h, p); if (d < 74) { h.called = false; h.v = 0; } else { const a = World.los(h, p) ? Math.atan2(p.y - h.y, p.x - h.x) : World.downhill(G.field, h) ?? h.a; h.a += angDiff(h.a, a) * Math.min(1, dt * 6); h.v = Math.min(330, d * 2.2 + 50); } } else h.v = Math.max(0, h.v - 260 * dt); h.wind = Math.min(1, h.wind + dt / 7); if (h.v > 0) { h.x += Math.cos(h.a) * h.v * dt; h.y += Math.sin(h.a) * h.v * dt; h.gait += h.v * dt * 0.052; World.collide(h, 15); } if (!h.mine && !h.keep && dist(h, p) > 1700) h.gone = true; } G.horses = G.horses.filter(h => !h.gone);
  for (const g of G.pigs) { const d = dist(g, p), run = d < (g.notes ? 125 : 60) || g.run > 0; if (d < 60 && !(g.run > 0)) { g.run = 1; if (Math.random() < 0.6) Sfx.pig(); } g.run -= dt; g.tired = clamp((g.tired || 0) + (run ? dt : -dt * 0.5), 0, 9); if (run) { g.a += angDiff(g.a, Math.atan2(g.y - p.y, g.x - p.x) + Math.sin(G.time * 3 + g.s) * 0.9) * Math.min(1, dt * 7); if (run && g.home && dist(g, g.home) > 230) g.a += angDiff(g.a, Math.atan2(g.home.y - g.y, g.home.x - g.x)) * Math.min(1, dt * 9); } else if (g.home && dist(g, g.home) > 150) g.a = Math.atan2(g.home.y - g.y, g.home.x - g.x); else if (Math.random() < dt) g.a += (Math.random() - 0.5) * 2; const sp = run ? 215 - (g.tired || 0) * 13 : 22; g.x += Math.cos(g.a) * sp * dt; g.y += Math.sin(g.a) * sp * dt; g.walk = (g.walk || 0) + sp * dt * 0.12; if (World.collide(g, 9) > 0.5) g.a += 1.3 + Math.random(); if (!g.notes && !g.keep && dist(g, p) > 1500) g.gone = true; } G.pigs = G.pigs.filter(g => !g.gone);
}
function populate(first) {
  const p = G.p, near = World.nodes.map((n, i) => ({ n, i })).filter(({ n }) => dist(n, p) < 1250 && (first || !onScreen(n))), town = p.x < World.TOWN_E + 300; if (!near.length) return;
  const walkers = G.ents.filter(e => e.role === 'walk' && !e.down), want = town ? G.quiet ? 5 : G.dark > 0.3 ? 12 : 26 : 3; for (let i = walkers.length; i < want && i < walkers.length + (first ? 40 : 3); i++) { const { n, i: k } = pick(near), l = pick(n.n), t = World.nodes[l.i], f = first ? Math.random() : 0; const rider = walkers.filter(w => w.mounted).length < 5 && Math.random() < 0.18; spawn('town', lerp(n.x, t.x, f), lerp(n.y, t.y, f), { node: k, ...(rider ? { mounted: Math.random() < 0.5 ? 'cart' : 'horse', hcoat: pick(HORSE_COATS), lane: 1 } : {}), lantern: G.dark > 0.3 && Math.random() < 0.4 }); }
  for (const s of World.posts) if (dist(s, p) < 1500 && (first || !onScreen(s, 120)) && !G.horses.some(h => dist(h, s) < 60)) addHorse(s.x, s.y, { a: s.a + (Math.random() < 0.5 ? Math.PI : 0) });
  if (town && G.pigs.length < 5) { const q = first ? pick(near).n : offscreen(500, 1100); if (q) G.pigs.push({ x: q.x + 20, y: q.y + 20, a: Math.random() * TAU, s: Math.random() * 9 }); }
}

// ---------- Missions ----------
function begin(i) { const d = MISSIONS[i]; abandon(); G.mission = { i, def: d, stage: -1, cp: 0, data: {} }; G.heat = 0; UI.big(d.title, d.date, 3); Sfx.bell(1); d.setup && d.setup(G.mission); stage(0); }
function stage(n) { const m = G.mission; m.stage = n; const s = m.def.stages[n]; G.timer = null; G.target = null; if (s.cp) { m.cp = n; m.at = { x: G.p.x, y: G.p.y, data: { ...m.data }, cash: G.save.cash, large: G.save.large, small: G.save.small }; } G.objective = s.obj; G.date = m.def.date; if (s.enter) s.enter(m); setSpots(); }
const nextStage = () => stage(G.mission.stage + 1);
function clearMission() { G.ents = G.ents.filter(e => !e.mission); G.pigs = G.pigs.filter(g => !g.notes); G.kegs = []; G.items = G.items.filter(i => i.k === 'coin'); G.horses = G.horses.filter(h => !h.mission || h === G.p.mount); G.barriers = []; G.timer = null; G.target = null; G.p.riders = []; G.pass = false; }
function retry() { const m = G.mission; clearMission(); G.save.cash = m.at.cash; G.save.large = m.at.large; G.save.small = m.at.small; m.data = { ...m.at.data }; if (G.p.mount) G.p.mount = null; Object.assign(G.p, { x: m.at.x, y: m.at.y, hp: 100, loaded: true, reloading: false }); bringHorse(m.at.x + 44, m.at.y + 30); snapCam(); if (m.def.setup) m.def.setup(m); stage(m.cp); }
function abandon() { if (!G.mission && !G.job && !G.brawl) return; clearMission(); G.mission = null; G.job = null; G.brawl = null; G.dark = 0; G.dusk = false; G.objective = ''; G.date = ''; setSpots(); }
const fail = why => { if (G.mission && G.mode === 'play') ended(why); };
function finish(reward, card) {
  const i = G.mission.i; clearMission(); G.mission = null; G.date = ''; G.dark = 0; G.dusk = false; G.heat = 0; G.save.done = Math.max(G.save.done, i + 1); G.p.hp = 100; if (reward) cash(reward); save(); Sfx.win(); UI.card(...card, () => { G.objective = ''; setSpots(); if (card[3]) card[3](); });
}
const save = () => store(SAVE_KEY, G.save);
function setSpots() {
  const s = G.spots = [], add = (l, label, fn, o = {}) => s.push({ x: L[l].door.x, y: L[l].door.y, label, fn, ...o }), price = Math.round(4 * (1 + G.save.done * 0.75)), m = G.mission;
  if (m) { const st = m.def.stages[m.stage]; if (st.spots) st.spots(m).forEach(q => add(q.at, q.label, q.fn, { main: true })); }
  add('plough', `Eat a hot supper for $${price}`, () => { if (G.p.hp >= 100) return UI.toast('You are full to the buttons already.'); if (G.save.cash < price) return UI.toast('You cannot pay for that.'); cash(-price); G.p.hp = 100; Sfx.win(); }, { shop: true });
  add('tailor', `Change your coat for $${price * 2} and lose the law`, () => { if (!stars()) return UI.toast('No one is after you. Keep your coat.'); if (G.save.cash < price * 2) return UI.toast('You cannot pay for that.'); cash(-price * 2); G.heat = 0; G.ents = G.ents.filter(e => e.side !== 'law'); UI.toast('A new coat, a new man.'); }, { shop: true });
  if (!m) { const n = MISSIONS[G.save.done]; if (G.brawl) { G.target = null; } else if (n && !G.job) { add(n.at, n.ask, () => begin(G.save.done), { main: true }); G.objective = n.hint; G.target = L[n.at].door; } else if (!G.job) { G.objective = G.save.broad.length < 13 ? `York is yours. Find the 13 broadsides: ${G.save.broad.length} of 13.` : 'York is yours.'; G.target = null; } if (!G.job && !G.brawl) { add('board', 'Take an express job', job); add('stable', 'Join the brawl behind the stable', startBrawl); } }
}
function job() {
  const id = pick(['print', 'gates', 'john', 'friends', 'mill', 'lutheran', 'stable', 'gaol', 'reformed'].filter(k => dist(L[k].door, G.p) > 500)), side = Math.random() < 0.5 ? 'large' : 'small', d = dist(L[id].door, G.p), pay = Math.round(6 + d / 130);
  G.job = { id, side, pay }; G.timer = Math.round(d / 105 + 9); G.target = L[id].door; G.objective = `Express: take a ${side}-state letter to ${L[id].name}. Pays $${pay}.`; UI.toast('Ride hard. The clock is running.'); setSpots();
}
const BRAWL = [['foe', 'foe'], ['thief', 'foe', 'foe'], ['bruiser', 'foe'], ['thief', 'thief', 'foe', 'foe', 'foe'], ['bruiser', 'bruiser', 'thief', 'foe']];
function startBrawl() { if (G.p.mount) dismount(); G.brawl = { wave: -1, wait: 1.5, x: L.stable.door.x, y: 1560, won: 0 }; G.p.hp = 100; UI.big('The Brawl', 'Five rounds. No rules. Mind the horses.', 2.2); UI.toast(`${Input.glyph('attack')} strike, third hit is a haymaker and breaks a guard &nbsp; ${Input.glyph('dodge')} dodge when a man flashes red`, 9); setSpots(); }
function brawl(dt) {
  const b = G.brawl; if (dist(G.p, b) > 620) { UI.toast('You walked out on the brawl.'); const w = b.won; abandon(); if (w) cash(w); return; } if (G.ents.some(e => e.brawl && !e.down)) return; if (b.wait === undefined) { b.wait = 1.8; if (b.wave >= 0) { b.won += 4 + b.wave * 3; Sfx.coin(); G.p.hp = Math.min(100, G.p.hp + 10); if (b.wave < BRAWL.length - 1) UI.big(`Round ${b.wave + 2}`, `$${b.won} on the barrel`, 1.4); } }
  G.objective = `Brawl: round ${Math.min(5, b.wave + 2)} of 5`; if ((b.wait -= dt) > 0) return; b.wait = undefined; b.wave++; if (b.wave >= BRAWL.length) { const w = b.won; abandon(); Sfx.win(); cash(w); save(); UI.big('Champion of York', `You win $${w}`, 3); return; }
  G.objective = `Brawl: round ${b.wave + 1} of 5`; BRAWL[b.wave].forEach((t, i) => { const a = i * 2.2 + Math.random(), x = b.x + Math.cos(a) * 230, y = clamp(b.y + Math.sin(a) * 60, 1500, 1604); const e = spawn(t, x, y, { role: 'fight', brawl: true, mission: true, speed: TYPES[t].speed > 170 ? 165 : TYPES[t].speed }); if (!i) bark(e, pick(['Come on, Congress!', 'I had two dollars on you!', 'For the honour of the stable!'])); });
}
function broadside(i) { const s = G.save; s.broad.push(i); Sfx.paper(); Input.rumble(0, 0.6, 120); const [state, text] = STATES[i]; if (s.broad.length === 13) { s.fast = true; if (G.p.own) G.p.own.fast = true; } save(); if (!G.mission) setSpots(); UI.toast(`<b>${state}</b> (${s.broad.length} of 13). ${text}${s.broad.length === 13 ? ' All thirteen! Your horse Button runs faster from now on.' : ''}`, 9); }

// ---------- Main loop ----------
const snapCam = () => { const c = Render.cam; c.x = G.p.x; c.y = G.p.y; };
function camera(dt) {
  const c = Render.cam, p = G.p, v = p.mount ? p.mount.v : p.moving ? 60 : 0, view = (p.mount ? 730 + v * 0.55 : G.fight && p.weapon !== 'musket' ? 520 : 640), a = p.mount ? p.mount.a : p.a, lead = p.mount ? v * 0.42 : 14; let tx = p.x + Math.cos(a) * lead, ty = p.y + Math.sin(a) * lead; if (p.weapon === 'musket' && p.aimT2 > 0) { tx += Math.cos(p.aim) * 70; ty += Math.sin(p.aim) * 70; }
  const k = 1 - Math.exp(-dt * 4.5); c.x = lerp(c.x, tx, k); c.y = lerp(c.y, ty, k); c.z = lerp(c.z, Render.cv.height / view, 1 - Math.exp(-dt * 1.8)); c.shake *= Math.exp(-dt * 8); const hw = Render.cv.width / 2 / c.z, hh = Render.cv.height / 2 / c.z; c.x = clamp(c.x, Math.min(hw, World.W / 2), Math.max(World.W - hw, World.W / 2)); c.y = clamp(c.y, Math.min(hh, World.H / 2), Math.max(World.H - hh, World.H / 2));
}
function effects(dt) {
  for (const q of G.parts) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= Math.exp(-3 * dt); q.vy *= Math.exp(-3 * dt); if (q.wx) q.x += q.wx * dt; if (q.wy) q.y += q.wy * dt; if (q.grow) q.r += q.grow * dt; } G.parts = G.parts.filter(q => q.t > 0); for (const f of G.floats) { f.t -= dt; f.y -= 22 * dt; } G.floats = G.floats.filter(f => f.t > 0); if (G.p.bark && (G.p.bark.t -= dt) < 0) G.p.bark = null;
  if (World.room) return; const c = Render.cam; if (Math.random() < dt * 9) part(c.x + (Math.random() - 0.5) * 1500, c.y + (Math.random() - 0.5) * 900, 0, 0, 5, 4, pick(['#c98a2e', '#b5672a', '#94482a']), { sq: true, wx: 40, wy: 22, high: 60 });
  if (Math.random() < dt * 14) { const b = pick(World.buildings); if (b.chimney && Math.hypot(b.cx - c.x, b.cy - c.y) < 900) part(b.ridgeX ? b.x + b.w * 0.78 + 6 : b.cx, b.ridgeX ? b.cy : b.y + b.h * 0.2 + 6, 0, 0, 5, 3.4, '#cfc8bb', { wx: 16, wy: 8, grow: 6, al: 0.34, high: b.z + b.rise + 14 }); }
}
function play(dt) {
  if (G.stop > 0) { G.stop -= dt; dt *= 0.05; } else if (G.slow > 0) { G.slow -= dt; dt *= 0.32; }
  for (const k of [...G.kegs]) if (k.fuse !== undefined && (k.fuse -= dt) < 0) explode(k);
  if (G.brawl) brawl(dt);
  G.time += dt; if ((G.fieldT -= dt) < 0) { G.fieldT = 0.3; G.field = World.flood(G.p.x, G.p.y, G.field || undefined); } if ((G.popT -= dt) < 0) { G.popT = 0.8; populate(); }
  player(dt); if (G.mode !== 'play') return; everyone(dt); if (G.mode !== 'play') return; animals(dt); law(dt); effects(dt);
  if (G.timer !== null) { const was = G.timer; G.timer -= dt; if (G.timer < 10 && Math.ceil(was) !== Math.ceil(G.timer)) Sfx.click(); }
  if (G.job) { const j = G.job; if (dist(G.p, L[j.id].door) < 60) { G.job = null; G.timer = null; cash(j.pay); respect(j.side, 6); UI.toast(`Delivered. The ${j.side} states will remember it.`); save(); setSpots(); } else if (G.timer < 0) { G.job = null; G.timer = null; UI.toast('Too late. The letter is old news.'); setSpots(); } }
  const m = G.mission; if (m) { const s = m.def.stages[m.stage]; if (s.update) s.update(m, dt); if (G.mode === 'play' && G.mission && G.timer !== null && G.timer <= 0) fail(s.late || 'You ran out of time.'); }
  const s = nearSpot(), h = !G.p.mount && nearHorse(); G.prompt = s ? `${Input.glyph('use')} ${s.label}` : h ? `${Input.glyph('use')} ${h.mounted ? 'Pull the rider down' : h.mine ? 'Ride Button' : h.ok ? h.label || 'Ride' : h.kind === 'cart' ? 'Take the wagon' : 'Steal the horse'}` : '';
  if (Input.hit('map')) UI.map(); else if (Input.hit('pause')) pause();
}
function pause() {
  const o = G.opt, t = (k, n) => ({ label: `${n}: ${o[k] ? 'on' : 'off'}`, fn: () => { o[k] = !o[k]; applyOpt(); pause(); } });
  UI.menu({ title: 'Paused', back: UI.close, items: [{ label: 'Return to York' }, ...(G.rpg ? Rpg.pauseItems(pause) : []), ...(G.mission ? [{ label: 'Restart from checkpoint', fn: retry }, { label: 'Give up this job', fn: () => { abandon(); snapCam(); } }] : []), { label: 'Controls', fn: () => (G.rpg ? Rpg.controls : UI.controls)(pause) }, t('sound', 'Sound'), t('music', 'Music'), t('shake', 'Screen shake'), t('rumble', 'Controller rumble'), { label: 'Quit to title', fn: title }] });
}
function start(s) {
  G.save = s; Object.assign(G, { ents: [], horses: [], pigs: [], items: [], decals: [], parts: [], floats: [], barriers: [], kegs: [], brawl: null, stop: 0, slow: 0, heat: 0, mission: null, job: null, timer: null, target: null, dark: 0, dusk: false, pass: false }); G.p = newPlayer(2300, 1745); G.p.own = addHorse(2222, 1745, { mine: true, coat: '#8a4f2a', blaze: true, fast: s.fast }); Render.cam.x = 2300; Render.cam.y = 1700; G.live = true; G.field = World.flood(G.p.x, G.p.y); setSpots(); populate(true); G.ents = G.ents.filter(e => dist(e, G.p) > 90); G.mode = 'play';
}
function title() {
  G.rpg = false; G.old = false; G.lesson = null; G.quiet = false; World.enter(null);
  start({ ...NEW_SAVE, broad: [] }); G.live = false; G.p.gone = true; G.p.own.gone = true; G.horses = G.horses.filter(h => !h.mine); Render.cam.x = 2050; Render.cam.y = 1600; Render.cam.z = Pixel.zoom(); document.body.classList.add('gba');
  const music = back => ({ label: `Music: ${G.opt.music ? 'on' : 'off'}`, fn: () => { G.opt.music = !G.opt.music; applyOpt(); back(); } });
  const swap = era => () => { try { era ? localStorage.setItem('york-era', era) : localStorage.removeItem('york-era'); } catch (e) { /* nothing to do */ } location.reload(); };
  if (World.era === 1741) { if (!title.seen) { title.seen = true; Stats.send('York.opened', { saved: String(!!Build.saved()) }); } G.build = null; document.title = 'York, 1741'; Render.cam.x = 1300; Render.cam.y = 1560; return UI.menu({ title: 'York', cls: 'title', body: '<p>Pennsylvania, 1741. Past the Susquehanna there is a creek, a wagon road, and a grid of streets staked out in the woods. Nobody lives on them yet. You are from 2026, and you should not be here.</p>', items: [...(Build.saved() ? [{ label: 'Continue', fn: Build.load }] : []), { label: 'New game', fn: Build.fresh }, { label: 'Controls', fn: () => Rpg.controls(title) }, music(title), { label: 'The White Rose', sub: 'Another game: outrun the detectives across York, 1926', fn: () => { location.href = 'whiterose/'; } }, { label: 'About', sub: `Version ${Build.VERSION} · ${Build.MAKER}`, fn: () => Build.about(title) }] }); }
  UI.menu({ title: 'Articles of Chaos', cls: 'title', body: '<p>York, Pennsylvania. October 1777. Thirteen states are trying to become one country, in a borrowed court house. Tomorrow they vote. Somebody wants them to fail. You carry the mail.</p>', items: [...(Rpg.saved() ? [{ label: 'Continue', fn: Rpg.load }] : []), { label: 'New game', fn: Rpg.fresh }, { label: 'Controls', fn: () => Rpg.controls(title) }, music(title), { label: 'Earlier versions', fn: older }, { label: 'Build York', sub: 'The new game: 1741', fn: swap(null) }] });
}
function older() {
  G.old = true; G.date = ''; document.body.classList.remove('gba'); for (const id of ['goal', 'date']) document.getElementById(id).textContent = '';
  const had = stored(SAVE_KEY, {}), can = had.done > 0 || (had.broad || []).length || had.cash > 5;
  const fresh = () => { start({ ...NEW_SAVE, broad: [] }); save(); UI.say(INTRO, () => UI.toast(`${Input.glyph('move')} walk &nbsp; ${Input.glyph('sprint')} run &nbsp; ${Input.glyph('use')} use`, 8)); };
  UI.menu({ title: 'Earlier versions', cls: 'title', back: () => { UI.close(); title(); }, body: '<p>The street-fighting game. York Town, Pennsylvania. November 1777. Philadelphia has fallen, Congress is camped in a frontier court house, and thirteen quarrelling states need one signed plan. You carry the mail.</p>', items: [...(can ? [{ label: 'Continue', fn: () => start({ ...NEW_SAVE, ...had }) }] : []), { label: 'New game', fn: fresh }, { label: 'Tactics test battle', fn: () => { location.href = 'tactics.html'; } }, { label: 'Controls', fn: () => UI.controls(older) }, { label: 'Back', fn: title }] });
}
Input.onDisconnect = () => { if (G.live && G.mode === 'play') { pause(); UI.toast('Controller disconnected.'); } };
addEventListener('pointerdown', () => Sfx.start()); addEventListener('keydown', () => Sfx.start());
document.addEventListener('visibilitychange', () => { if (document.hidden && G.live && G.mode === 'play' && !G.testing) pause(); });
function tick(dt) {
  Input.poll(); if (G.mode === 'play') (G.rpg ? Rpg.play : play)(dt); else if (G.mode === 'ui') { UI.update(dt); if (G.rpg) Rpg.waiting(dt); if (!G.live) { G.time += dt; everyone(dt); animals(dt); effects(dt); Render.cam.x = 2050 + Math.sin(G.time * 0.08) * 300; } } else if (G.mode === 'ending') { G.time += dt; effects(dt); if ((G.endT -= dt) < 0) (G.rpg ? Rpg.again : afterEnd)(); }
  if (G.live) (G.rpg ? Rpg.camera : camera)(dt); G.fight = G.rpg ? Sneak.chased() > 0 : G.live && G.ents.some(e => !e.down && e.role === 'fight' && !e.ctl && !e.wait && (e.side === 'foe' || e.side === 'law' && stars()) && dist(e, G.p) < 480); Sfx.tick(dt, !G.live ? 'title' : G.mode === 'ending' ? 'off' : G.fight ? 'fight' : 'calm', G.dark > 0.3); UI.hud(dt, G.live && G.mode !== 'ui' || G.live && UI.open === 'talk');
}
let lastT = 0; function loop(t) { const dt = Math.min(0.034, (t - lastT) / 1000 || 0.016); lastT = t; if (!G.testing) { tick(dt); Render.frame(G); } requestAnimationFrame(loop); }
applyOpt(); title(); requestAnimationFrame(loop);
