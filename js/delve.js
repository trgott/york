'use strict';
// Dungeons: dark rooms with gates, levers, pressure plates, crates to push and locks to pick.
// A room here is an ordinary room (see rooms.js) plus "things". What has been opened or moved is kept in the save.
const Delve = (() => {
  const D = {}, live = {}, S = () => G.save, st = () => (S().delve = S().delve || {}), on = t => !!(st()[t] || live[t]);
  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y, say = (...t) => Case.say('you', ...t);
  Object.assign(Town.ITEMS, { lantern: ['A tin lantern', 'Huber made it. It lights cellars and other places people would rather you did not see.'], lockpick: ['A roll of lockpicks', 'Mr. Fell’s own. They open locked gates and boxes, if your hands are steady.'] });

  const DEF = {
    // Under Mr. Fell's room. By day, nobody about: this is where you learn the tricks.
    ploughc: { name: 'Under the Golden Plough', w: 820, h: 560, dark: 0.86, stone: true, floor: ['#5c5448', '#544c42'], start: [744, 112], lights: [],
      put: [['wall', 16, 200, 364, 16], ['wall', 440, 200, 364, 16], ['wall', 300, 216, 16, 164], ['wall', 300, 450, 16, 94], ['wall', 140, 216, 16, 60], ['wall', 16, 326, 140, 16],
        ['barrel', 520, 40, 40, 36], ['barrel', 566, 40, 40, 36], ['barrel', 150, 30, 40, 36], ['crate', 230, 60, 54, 54], ['sacks', 96, 120, 90, 40], ['shelf', 300, 16, 140, 24],
        ['barrel', 740, 240, 40, 36], ['crate', 420, 470, 60, 54], ['sacks', 700, 490, 80, 40], ['desk', 190, 490, 100, 42]],
      things: [
        { k: 'stairs', x: 716, y: 30, w: 56, h: 44, label: 'Climb back up', go: () => Rpg.enter('plough', [722, 236]) },
        { k: 'lever', x: 36, y: 150, tag: 'p1', main: () => !on('p1') }, { k: 'gate', x: 380, y: 200, w: 60, h: 16, tag: 'p1' },
        { k: 'push', id: 'pA', x: 560, y: 260, w: 44, h: 44 }, { k: 'plate', x: 552, y: 440, w: 60, h: 60, tag: 'p2' }, { k: 'gate', x: 300, y: 380, w: 16, h: 70, tag: 'p2' },
        { k: 'box', x: 50, y: 470, label: 'Unroll the leather bundle', done: () => Town.has('lockpick'), fn: () => UI.say(say('A roll of fine steel picks, oiled and well used. Not the luggage of a man who sells buttons.', 'Yours now.'), () => { Town.give('lockpick'); Sfx.ready(); UI.big('Lockpicks', 'They open locked gates and boxes', 3); Rpg.xp(15); Rpg.save(); Rpg.refresh(); }) },
        { k: 'gate', x: 140, y: 276, w: 16, h: 50, tag: 'p3', lock: true },
        { k: 'box', x: 40, y: 250, label: 'Open Mr. Fell’s travelling box', done: () => on('pdone'), fn: () => UI.say(say('Guineas. British gold, a good deal of it, and a map of the creek with the old mill ringed in ink.', 'And a list: the hours the mill is watched, and by how many men. He keeps the rest of it there.'), () => { st().pdone = true; S().cash += 15; Rpg.clue('guineas'); if (!S().leads.includes('mill')) S().leads.push('mill'); Rpg.xp(30); Rpg.save(); Rpg.refresh(); }) },
        { k: 'reset', x: 660, y: 120 }] },
    // Under the mill, at night, with company.
    millc: { name: 'The Wheel Cellar', w: 1000, h: 640, dark: 0.8, stone: true, floor: ['#565048', '#4e4840'], start: [70, 116], lights: [[600, 300, 110], [900, 180, 100]],
      put: [['wall', 330, 16, 16, 264], ['wall', 330, 360, 16, 264], ['wall', 680, 16, 16, 84], ['wall', 680, 180, 16, 444], ['wall', 696, 330, 124, 16], ['wall', 880, 330, 104, 16],
        ['barrel', 60, 300, 40, 36], ['barrel', 106, 300, 40, 36], ['sacks', 200, 520, 100, 40], ['crate', 220, 60, 60, 60], ['crate', 420, 190, 60, 110], ['sacks', 370, 400, 90, 40], ['crate', 596, 200, 60, 60], ['barrel', 620, 580, 40, 36],
        ['desk', 760, 60, 110, 44], ['shelf', 860, 16, 110, 24], ['sacks', 720, 570, 80, 40]],
      things: [
        { k: 'stairs', x: 40, y: 30, w: 56, h: 44, label: 'Back up to the mill', go: () => (G.boxed ? UI.toast('Not that way. They are on the stairs!', 3) : Rpg.night('inside', [130, 600])) },
        { k: 'lever', x: 50, y: 570, tag: 'm1', main: () => !on('m1') }, { k: 'gate', x: 330, y: 280, w: 16, h: 80, tag: 'm1' },
        { k: 'push', id: 'mA', x: 460, y: 520, w: 44, h: 44 }, { k: 'plate', x: 540, y: 512, w: 60, h: 60, tag: 'm2' }, { k: 'gate', x: 680, y: 100, w: 16, h: 80, tag: 'm2' },
        { k: 'gate', x: 820, y: 330, w: 60, h: 16, tag: 'm3', lock: true },
        { k: 'box', x: 900, y: 550, label: 'Open the strongbox', done: () => G.boxed, fn: () => Sneak.openBox(Rpg.papers) },
        { k: 'trap', x: 716, y: 420, w: 52, h: 40, label: 'Out through the wheel race', main: () => G.boxed, go: () => (G.boxed ? Rpg.night('run', { x: 655, y: 2196 }) : UI.toast('A grating over the wheel race. It would give way to a man in a hurry. You are not in one yet.', 4)) },
        { k: 'reset', x: 150, y: 120 }] },
  };
  for (const id in DEF) { const r = DEF[id]; r.exits = []; Rooms.add(id, r); r.base = r.furn; }
  Rooms.all.plough.flat = [{ k: 'trap', x: 700, y: 200, w: 44, h: 32 }];
  D.is = id => !!DEF[id]; D.has = k => !!st()[k]; D.lamp = id => (DEF[id] ? (Town.has('lantern') ? 210 : 44) : 0);

  const crates = r => r.things.filter(t => t.k === 'push').map(t => { const p = st()[t.id] || [t.x, t.y]; return { k: 'crate', x: p[0], y: p[1], w: t.w, h: t.h, id: t.id, low: false }; });
  function build(r) {
    r.furn = [...r.base, ...crates(r), ...r.things.filter(t => t.k === 'gate' && !on(t.tag)).map(t => ({ ...t, low: false })),
      ...r.things.filter(t => t.k === 'lever').map(t => ({ k: 'lever', x: t.x, y: t.y, w: 22, h: 10, on: on(t.tag), low: true })), ...r.things.filter(t => t.k === 'box').map(t => ({ k: 'chest', x: t.x, y: t.y, w: 56, h: 34, low: true }))];
    r.flat = r.things.filter(t => /plate|stairs|trap/.test(t.k)).map(t => ({ ...t, on: t.k === 'plate' && on(t.tag) }));
  }
  D.prepare = id => { const r = DEF[id]; if (!r) return; for (const k in live) delete live[k]; build(r); };
  const redo = () => { build(World.room); Rpg.reopen(); };

  // ---------- What you can do ----------
  function push(r, c) {
    const p = G.p, dx = c.x + c.w / 2 - p.x, dy = c.y + c.h / 2 - p.y, ax = Math.abs(dx) > Math.abs(dy), n = { ...c, x: c.x + (ax ? Math.sign(dx) * 40 : 0), y: c.y + (ax ? 0 : Math.sign(dy) * 40) };
    if (n.x < 18 || n.y < 18 || n.x + n.w > r.w - 18 || n.y + n.h > r.h - 18 || r.solids.some(f => f.id !== c.id && hit(n, f))) { Sfx.block(); return UI.toast('It will not go that way. Push from the other side.', 3); }
    st()[c.id] = [n.x, n.y]; Sfx.ram(); Input.rumble(0, 0.4, 60); if (G.night) Sneak.hear(p.x, p.y, 230); Rpg.save(); plates(r); redo();
  }
  function pick(t) { if (!Town.has('lockpick')) return UI.toast('Locked, and well made. You would need lockpicks.', 4); Sneak.box = { on: true, n: 0, x: 0, dir: 1, green: 0.5, k: 0, done: () => { st()[t.tag] = true; Rpg.xp(10); Rpg.save(); redo(); } }; Input.flush(); }
  function plates(r) {
    let ch = false; const p = G.p, me = { x: p.x - 9, y: p.y - 9, w: 18, h: 18 }, cs = crates(r);
    for (const t of r.things) if (t.k === 'plate') { const v = hit(me, { x: t.x + 8, y: t.y + 8, w: t.w - 16, h: t.h - 16 }) || cs.some(c => hit({ x: c.x + c.w / 2 - 4, y: c.y + c.h / 2 - 4, w: 8, h: 8 }, t));
      if (v === !!live[t.tag] || !v && r.things.some(g => g.k === 'gate' && g.tag === t.tag && hit({ x: p.x - 14, y: p.y - 14, w: 28, h: 28 }, g))) continue; live[t.tag] = v; ch = true; }
    if (ch) Sfx.click(); return ch;
  }
  D.spots = r => {
    const out = [], add = (x, y, label, fn, o = {}) => out.push({ x, y, label, fn, ...o });
    for (const t of r.things) { const cx = t.x + (t.w || 22) / 2, cy = t.y + (t.h || 10) / 2;
      if (t.k === 'stairs' || t.k === 'trap') add(cx, cy, t.label, t.go, { quiet: !(t.main && t.main()), main: !!(t.main && t.main()) });
      else if (t.k === 'lever') add(cx, cy + 16, on(t.tag) ? 'Push the lever back' : 'Pull the lever', () => { st()[t.tag] = !st()[t.tag]; Sfx.ram(); if (G.night) Sneak.hear(cx, cy, 240); UI.toast(st()[t.tag] ? 'Somewhere in the dark, iron slides back.' : 'A gate drops shut.', 3); Rpg.save(); redo(); }, { main: !!(t.main && t.main()), icon: 'look' });
      else if (t.k === 'gate' && t.lock && !on(t.tag)) add(cx, cy, 'Pick the lock', () => pick(t), { r: 58, icon: 'look', main: Town.has('lockpick') });
      else if (t.k === 'box' && !t.done()) add(t.x + 28, t.y + 17, t.label, t.fn, { main: true, icon: 'look', r: 66 });
      else if (t.k === 'reset' && r.things.some(q => q.k === 'push' && st()[q.id])) add(t.x, t.y, 'Start over: put the crates back', () => { for (const q of r.things) if (q.k === 'push') delete st()[q.id]; Sfx.click(); Rpg.save(); redo(); }, { quiet: true }); }
    for (const c of crates(r)) add(c.x + c.w / 2, c.y + c.h / 2, 'Push the crate', () => push(r, c), { r: 50, quiet: true });
    return out;
  };
  D.tick = dt => { const r = World.room; if (!r || !DEF[r.id]) return; if (plates(r)) redo(); if (!G.night && Sneak.box && Sneak.box.on) Sneak.boxTick(dt); if (r.id === 'millc' && G.boxed) G.objective = 'Get out! The wheel race, beside the strongbox.'; };

  // ---------- Getting in ----------
  D.trapdoor = () => { if (!Town.has('lantern')) return UI.toast('A trapdoor under the rug, and a ladder into the pitch dark. You would break your neck. Huber the smith makes lanterns.', 6); Rpg.enter('ploughc'); if (!st().seen) { st().seen = true; UI.menu({ title: 'Under the Golden Plough', cls: 'keys', body: `<p>Mr. Fell has been busy down here. Find what he is hiding.</p><dl><dt>${Input.glyph('use')}</dt><dd>Pull levers, push crates, open what you find.</dd><dt>■</dt><dd>A floor plate holds a gate open only while something heavy sits on it.</dd></dl>`, items: [{ label: 'Go' }] }); } };
  D.lantern = () => { if (Town.has('lantern')) return; Town.give('lantern'); UI.big('A lantern', 'It lights cellars and dark corners', 3); UI.toast('Huber: “And take this lantern. The man in grey ordered it and never paid. Whatever he wanted to see in the dark, you go and see it first.”', 9); };
  D.night = () => { // down the hatch in the mill's counting room
    Rpg.enter('millc'); G.boxed = false; Sneak.stones = []; Sneak.rings = []; Sneak.box = null; const g = (x, y, route, o) => Sneak.guard('agent', x, y, route, o);
    g(600, 440, [[600, 440], [400, 460], [400, 130], [630, 130]]); g(900, 200, [[900, 200], [730, 250]], { keen: 0.85 });
    G.objective = 'Find their strongbox. Mind the men with lanterns.'; G.target = null; Rpg.refresh();
  };
  return D;
})();
