'use strict';
// The practice mission: ten small steps with Old Tobias, each one done and not just read. Nothing in it can be lost.
const Lesson = (() => {
  const g = a => Input.glyph(a), say = (...t) => Case.say('tobias', ...t), at = (x, y) => ({ x, y }), near = (q, r = 46) => dist(q, G.p) < r;
  const A = at(2440, 1700), B = at(2150, 1700), HIDE = at(385, 320), CHEST = at(690, 77); let hidT = 0;
  const STEPS = [
    { goal: () => `Walk to the glowing mark. Your map, bottom left, shows it too. ${g('move')}`, to: () => A, ok: () => near(A) },
    { goal: () => `Now run back. Hold ${g('sprint')} while you move.`, to: () => B, ok: () => near(B) },
    { goal: () => `Talk to Old Tobias. Stand close and press ${g('use')}.`, to: () => person(), ok: () => L1.talked, on: () => { L1.talked = false; } },
    { goal: () => `Things can be used too. Read the notice board with ${g('use')}.`, to: () => World.L.board.door, ok: () => L1.read && G.mode === 'play' },
    { goal: () => `Get on your horse, Button. Stand by her and press ${g('use')}. ${g('whistle')} whistles for her.`, to: () => G.p.own, ok: () => !!G.p.mount, on: () => { if (dist(G.p.own, G.p) > 400) bringHorse(G.p.x + 70, G.p.y); } },
    { goal: () => `Ride to the Livery Stable. Hold ${g('sprint')} to gallop.`, to: () => at(2830, 1575), ok: () => near(at(2830, 1575), 90) },
    { goal: () => `Go into the barn with ${g('use')}. Tobias has a sneaking lesson ready.`, to: () => World.L.stable.door, ok: () => World.room && World.room.id === 'drill' },
    { goal: () => `Fritz is the guard. Stay out of his yellow light. Crouch with ${g('dodge')}.`, to: () => at(275, 330), ok: () => G.p.sneak, inside: true },
    { goal: () => `Hide! Go to the sacks, press ${g('use')}, and let Fritz walk by.`, to: () => HIDE, ok: () => hidT > 2.5, inside: true, on: () => { hidT = 0; } },
    { goal: () => `Climb out with ${g('use')}. Then throw a pebble with ${g('attack')}. Fritz will go and look at the noise.`, to: () => null, ok: () => Sneak.rings.length > 0 || Sneak.stones.length > 0, inside: true },
    { goal: () => `Creep up behind Fritz and press ${g('attack')} to knock him out. He has agreed to this.`, to: () => G.ents.find(e => e.guard2), ok: () => !G.ents.some(e => e.guard2 && !e.down), inside: true, on: () => fritz() },
    { goal: () => `Open the chest with ${g('use')}. At night, that is where the proof will be.`, to: () => CHEST, ok: () => L1.chest, inside: true },
  ];
  const L1 = {}, person = () => G.ents.find(e => e.who === 'tobias') || B, S = { steps: STEPS.length };
  const now = () => STEPS[L1.i];
  function enterStep() { hidT = 0; if (now().on) now().on(); Rpg.refresh(); }
  S.start = () => { Object.assign(L1, { i: 0, talked: false, read: false, chest: false }); G.lesson = L1; Object.assign(G.p, { x: 2300, y: 1745 }); bringHorse(2222, 1760); Town.tobias(); enterStep(); UI.big('Practice', 'Ten minutes to spare before work.', 2.4); };
  S.goal = () => now().goal(); S.target = () => now().to(); S.count = () => `Practice, step ${L1.i + 1} of ${STEPS.length}`;
  S.spots = () => {
    const out = []; if (World.room) { if (L1.i >= 11 && !L1.chest) out.push({ ...CHEST, r: 60, label: 'Open the chest', main: true, fn: () => { L1.chest = true; Sfx.ready(); } }); return out; }
    const t = G.ents.find(e => e.who === 'tobias'); if (t) out.push({ x: t.x, y: t.y, r: 60, label: 'Talk to Old Tobias', main: L1.i === 2, fn: () => UI.say(say('So you are the new rider. Forty years I did this job. Sit up straight.', 'Everything in York works the same way: walk up to it and press the button. People, doors, barrels, trees. If it can be used, the bottom of the screen says so.'), () => { L1.talked = true; }) });
    out.push(...Town.outSpots().filter(s => s.tag === 'board')); if (L1.i === 6) out.push({ ...World.L.stable.door, r: 60, label: 'Go into the barn', main: true, fn: drill }); return out;
  };
  function fritz() {
    G.ents = G.ents.filter(e => !e.guard2); if (L1.i === 10) { const f = Sneak.guard('agent', 620, 345, null, { keen: 0.6, a: 0, ctl: (e, dt) => { Sneak.notice(e, dt); e.a = 0; e.side = 'foe'; if (e.sus >= 1) Sneak.raise(e, true); } }); bark(f, 'Hm, hm, hmmm…', 3); return; }
    Sneak.guard('agent', 560, 330, [[560, 330], [270, 330], [270, 370], [560, 370], [640, 200]], { keen: 0.7, drill: true, wait: 2.5, a: 0 }); }
  function drill() { Rpg.enter('drill'); G.night = true; G.save.friend = ''; Sneak.reset(); Object.assign(G.p, { x: 70, y: 340, safeT: 1 }); fritz(); Rpg.refresh(); }
  S.tick = dt => {
    const p = G.p; if (p.hid) { hidT += dt; } if (now().inside || World.room) { // caught? No harm done
      if (Sneak.chased() || p.held) { const e = G.ents.find(q => q.guard2); p.held = null; if (p.hid) Sneak.unhide(); Object.assign(p, { x: 70, y: 340, sneak: true, safeT: 2, hp: 100 }); fritz(); Sfx.block(); bark(G.ents.find(q => q.guard2), 'Ha! Saw you. Try again.', 2.5); UI.toast('He saw you. No harm done: try again, crouched, and wait for him to turn.', 5); return; } }
    if (!now().ok()) return; Sfx.coin(); L1.i++; if (L1.i >= STEPS.length) return ending(); enterStep();
  };
  function ending() {
    L1.i--; const right = { afraid: 'Give him proof.', proud: 'Give him a principle.' }, done = () => UI.say(say('Good. You will do.', 'Here, two pretzels. If you get hurt tonight you will eat one without being told. Everybody does.', 'Now go and see Mr. Thomson in the Court House. He did not look well this morning.'), () => { S.stop(); Town.give('pretzel', 2); Rpg.xp(20); });
    const quiz = wrong => UI.say([{ who: 'tobias', text: wrong ? 'No, no. A frightened man does not want that. He wants to see for himself. Again!' : 'One more thing. Tomorrow you will pass notes to men in Congress. You have to read the room. Say a man is frightened. What do you give him?', choices: [{ label: 'Make a joke.', sub: 'Wit works on bored men', fn: () => quiz(true) }, { label: 'Offer him money.', sub: 'A bargain works on greedy men', fn: () => quiz(true) }, { label: 'Show him proof.', sub: 'Proof works on frightened men', fn: done }, { label: 'Speak of honour.', sub: 'Principle works on proud men', fn: () => quiz(true) }] }]);
    UI.say(say('Ha! Fritz is asleep and the chest is open. The last person who did that so well is in the gaol.'), () => quiz(false));
  }
  S.stop = () => { const was = G.lesson; G.lesson = null; G.night = false; if (World.room) Rpg.leave({ x: 2830, y: 1590 }); Case.set('taught'); Rpg.day({ x: was ? 2420 : 2300, y: 1745 }); Rpg.save(); Rpg.brief(); };
  return S;
})();
