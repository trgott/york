'use strict';
// Words, missions and history. Every card separates what is true, what is legend, and what we made up.
const FACES = {
  thomson: { name: 'Charles Thomson, Secretary of Congress', coat: '#3d4a5c', hair: '#c9c4b8', bg: '#7d8a83' },
  weiss: { name: 'Anna Weiss, landlady', coat: '#6d3f46', hair: '#8a5a30', bg: '#a08a5d', fat: true },
  smith: { name: 'James Smith, lawyer of York', coat: '#4a3a2c', hair: '#8f887c', bg: '#7b6d58', spec: true },
  pike: { name: 'Mr. Pike, aide to Virginia', coat: '#27466b', hair: '#5a3823', hat: '#1d1c20', bg: '#8b7a55' },
  crane: { name: 'Mistress Crane, copyist for the small states', coat: '#4e6a4a', hair: '#a5562c', bg: '#8c8468' },
  laurens: { name: 'Henry Laurens, President of Congress', coat: '#5b2630', hair: '#d9d4c8', bg: '#6d7a7c' },
  harnett: { name: 'Cornelius Harnett, North Carolina', coat: '#6b5a34', hair: '#d2ccbc', bg: '#8f7f63', fat: true },
  lee: { name: 'Richard Henry Lee, Virginia', coat: '#2f3d2c', hair: '#a9a294', bg: '#8b8b78' },
  gerry: { name: 'Elbridge Gerry, Massachusetts', coat: '#5a4a6b', hair: '#6b4a2e', bg: '#7f8a72' },
};
const BARKS = ['Guten Tag!', 'Congress owes me for eleven suppers.', 'Six to a bed at the Plough!', 'Have you coin? Not paper. Coin.', 'That pig is mine.', 'Is it true Burgoyne gave up?', 'They argue louder than my hens.', 'Mind the mud, friend.', 'A dollar for bread!', 'Which one is Mr. Lee?', 'My barn is full of senators, or whatever they are.', 'Ach, more lawyers.', 'The bell again?', 'No beds. No beds!', 'Philadelphia can have them back.'];
const NIGHT_BARKS = ['Who goes there?', 'Late to be out.', 'Bed, friend.', 'Did you hear hooves?', 'Gute Nacht.'];
const INTRO = [
  { who: 'thomson', text: 'You are the new rider? Good. The last one sold his horse and enlisted. The one before him sold his horse and did not enlist.' },
  { who: 'thomson', text: 'The British hold Philadelphia, so the government of thirteen states now meets in this court house. Come and see me at the door when you are ready to earn your keep.' },
];
const STATES = [
  ['Virginia', 'First to ratify the Articles, in December 1777.'], ['South Carolina', 'Ratified in February 1778. Henry Laurens, President of Congress in York, was a South Carolinian.'], ['New York', 'Ratified in February 1778, with its largest city in British hands.'],
  ['Rhode Island', 'Ratified in February 1778. The British held Newport at the time.'], ['Connecticut', 'Ratified in February 1778. It claimed western land beyond Pennsylvania.'], ['Georgia', 'Ratified in February 1778. It was the youngest of the thirteen colonies.'],
  ['New Hampshire', 'Ratified in March 1778. It had been the first colony to write its own constitution, in January 1776.'], ['Pennsylvania', 'Ratified in March 1778, while hosting Congress in York.'], ['Massachusetts', 'Ratified in March 1778, and sent a list of suggested changes.'],
  ['North Carolina', 'Ratified in April 1778. Its delegate Thomas Burke had pressed for the promise that each state keeps its sovereignty.'], ['New Jersey', 'Held out until November 1778. It had no western land and wanted Congress to control it.'], ['Delaware', 'Held out until early 1779, with the same complaint about western land.'],
  ['Maryland', 'Last of all, in 1781. It refused until the big states gave up western land claims, so the Articles only took force on March 1, 1781.'],
];

function walkRoute(e, dt, sp, end) { if (!e.rf || e.ri !== e.rn) { e.rn = e.ri; const [x, y] = e.route[e.ri]; e.rf = World.flood(x, y); } const [x, y] = e.route[e.ri], q = { x, y }; if (dist(e, q) < 34) { if (e.ri < e.route.length - 1) e.ri++; else end(e); return; } goTo(e, q, sp, dt, e.rf); }
const foe = (x, y, o = {}) => spawn('foe', x, y, { role: 'fight', mission: true, a: 0, ...o });

function cornered(e) { e.ctl = null; e.role = 'fight'; e.hp = Math.max(e.hp, 46); bark(e, 'Fine! Lads, over here!'); for (let i = 0; i < 2; i++) { const q = offscreen(420, 700); if (q) foe(q.x, q.y, { hp: 40 }); } UI.toast(`A red flash means a blow is coming. ${Input.glyph('dodge')} dodge at the last moment, then hit back.`, 8); }
const MISSIONS = [
  { title: 'A Cold Welcome', date: 'Monday, November 10, 1777', at: 'court', ask: 'Report to Mr. Thomson', hint: 'Report to Charles Thomson at the Court House door.',
    stages: [
      { obj: '', enter: () => UI.say([
        { who: 'thomson', text: 'Congress has been stuck on the Articles of Confederation for sixteen months. Every time we agree on a line, somebody loses the page.' },
        { who: 'thomson', text: 'This time it is the committee’s fair copy, left at the Golden Plough. West on High Street, by the creek. The delegates lodge wherever there is a bed, and so do their papers.' },
        { who: 'thomson', text: 'Take Button, the bay mare by the square. She belongs to Congress, so do try to bring her back.' }], nextStage) },
      { cp: true, obj: 'Ride west to the Golden Plough Tavern.', enter: () => { G.target = L.plough.door; UI.toast(`${Input.glyph('use')} mount Button &nbsp; ${Input.glyph('sprint')} gallop &nbsp; ${Input.glyph('whistle')} whistle for her`, 9); },
        spots: () => [{ at: 'plough', label: 'Ask for the fair copy', fn: () => UI.say([
          { who: 'weiss', text: 'Papers? Ja, papers everywhere. In the soup, under the cat. I have nine delegates in four beds and all of them snore about liberty.' },
          { who: 'weiss', text: 'But the leather packet, a man in a grey coat just... Moment. That man! There! He has it! And he has not paid!' }], nextStage) }] },
      { cp: true, obj: 'Stop the thief in the grey coat!', enter: m => {
          m.data.far = 0; const t = spawn('thief', 1000, 1320, { mission: true, route: [[1000, 1200], [1650, 1200], [1650, 1550], [1650, 1900], [2300, 1900], [2950, 1900], [2950, 1300]], ri: 0, rn: -1 }); m.thief = t; bark(t, 'Long live the King!');
          t.ctl = (e, dt) => { if (e.hp < e.hp0 * 0.8) { cornered(e); } else walkRoute(e, dt, e.speed, cornered); };
          t.onDown = e => { G.items.push({ x: e.x + 8, y: e.y + 12, k: 'paper', fn: nextStage }); m.data.got = true; G.objective = 'Pick up the packet.'; }; UI.toast(`${Input.glyph('attack')} strike. You can also ride him down.`, 6); },
        update: (m, dt) => { G.target = m.data.got ? G.items.find(i => i.k === 'paper') : m.thief; if (!m.data.got) { m.data.far = dist(m.thief, G.p) > 950 ? m.data.far + dt : 0; if (m.data.far > 4) fail('The thief got clean away with the fair copy.'); } } },
      { cp: true, obj: 'Take the packet back to Mr. Thomson.', enter: () => { G.save.knife = true; G.target = L.court.door; Sfx.paper(); UI.toast(`You keep the thief’s knife. ${Input.glyph('next')} changes weapon.`, 7); },
        spots: () => [{ at: 'court', label: 'Hand over the packet', fn: () => UI.say([
          { who: 'thomson', text: 'All here, and only one boot print. A Tory, was he? Then someone in this town is paying for our private business.' },
          { who: 'thomson', text: 'Here is your wage, in Continental dollars. Spend it today. By Thursday it will buy half as much.' }], () => finish(20, ['A Cold Welcome', 'What really happened', [
            ['True', 'York had about 286 houses and 1,800 people when Congress moved in. It met in the court house on Centre Square from September 30, 1777.'],
            ['True', 'Charles Thomson was Secretary of Congress for its whole life, from 1774 to 1789.'],
            ['True', 'The Golden Plough Tavern is real, and still stands on West Market Street, which was then High Street.'],
            ['Invented', 'You, Button, Anna Weiss, the thief and the missing packet.']]])) }] },
    ] },

  { title: 'Loose Lips', date: 'Wednesday night, November 12, 1777', at: 'smith', ask: 'Call on James Smith', hint: 'Call on James Smith at his law office on George Street.', setup: () => { G.dark = 0.6; G.ents = G.ents.filter(e => e.role !== 'walk' || onScreen(e)); },
    stages: [
      { obj: '', enter: () => UI.say([
        { who: 'smith', text: 'Come in, shut the door, mind the cannon reports. I lent this office to the government and have not seen my own desk since.' },
        { who: 'smith', text: 'Somebody is selling a private tally: which delegates are wavering, and who might reopen the fight over one vote for each state. In the wrong hands it could sink the Articles.' },
        { who: 'smith', text: 'The buyer wears a green coat and drinks at the inn on the square. Follow him, quietly, and see where he goes. Take this musket. It is slow to load, so make the first shot count.' }], () => { G.save.musket = true; nextStage(); }) },
      { cp: true, obj: 'Go to the inn on Centre Square.', enter: () => { G.save.musket = true; G.target = L.inn.door; UI.toast(`Musket: ${Input.glyph('attack')} fires, ${Input.glyph('reload')} reloads. Press ${Input.glyph('reload')} again in the green band to load faster.`, 10); }, spots: () => [{ at: 'inn', label: 'Wait for the green coat', fn: () => nextStage() }] },
      { cp: true, obj: '', enter: m => {
          Object.assign(m.data, { sus: 0, far: 0, look: 5, turn: 0 }); m.buyer = spawn('buyer', 2330, 1740, { mission: true, lantern: true, route: [[2145, 1690], [2145, 1550], [1650, 1550], [1650, 1900], [1000, 1900], [1000, 2100], [860, 2100]], ri: 0, rn: -1 }); bark(m.buyer, 'Good night, gentlemen.');
          m.buyer.ctl = (e, dt) => { const d = m.data; if (d.turn > 0) { d.turn -= dt; e.moving = false; e.a += angDiff(e.a, d.back) * Math.min(1, dt * 7); return; } if ((d.look -= dt) < 0) { d.look = 5 + Math.random() * 3; d.warned = false; d.turn = 1.5; d.back = e.a + Math.PI; return; } if (d.look < 0.9) { if (!d.warned) { d.warned = true; bark(e, 'Hm?', 1.6); } e.moving = false; return; } walkRoute(e, dt, e.speed, () => { m.data.arrived = true; }); };
          m.buyer.onDown = () => { if (G.mission === m && m.stage === 2) fail('He is no use to us lying in the road. We needed to know where he was going.'); }; UI.toast('Keep back. When he says “Hm?” he is about to turn: get behind a corner, or stand still. A horse is easy to hear.', 8); },
        update: (m, dt) => {
          const d = m.data, b = m.buyer, r = dist(b, G.p), see = World.los(b, G.p); G.target = b; if (d.arrived) return nextStage(); if (b.down) return;
          d.sus = clamp(d.sus + (see && d.turn > 0 && d.turn < 1.25 && r < 360 && Math.abs(angDiff(b.a, Math.atan2(G.p.y - b.y, G.p.x - b.x))) < 0.8 ? (G.p.moving || G.p.mount ? 0.85 : 0.35) : see && r < (G.p.mount ? 260 : 135) ? 0.45 : -0.14) * dt, 0, 1); d.far = r > 640 ? d.far + dt : 0;
          G.objective = `Follow the green coat. ${d.far > 0 ? 'You are losing him!' : d.sus > 0.6 ? 'He is about to bolt! Drop back!' : d.sus > 0.25 ? 'He is uneasy.' : 'He suspects nothing.'}`; if (d.sus > 0.6) Input.rumble(0, 0.4, 60);
          if (d.sus >= 1) fail('He saw you, and the meeting is off.'); else if (d.far > 5) fail('You lost him in the dark.'); } },
      { cp: true, obj: 'It is a nest of Loyalists. Deal with them.', enter: m => {
          if (m.buyer && !m.buyer.gone && G.ents.includes(m.buyer)) m.buyer.gone = true; G.ents = G.ents.filter(e => e !== m.buyer); const down = e => { m.data.last = { x: e.x, y: e.y }; };
          m.gang = [spawn('buyer', 880, 2095, { mission: true, role: 'fight', speed: 150, onDown: down }), foe(852, 2062, { onDown: down }), foe(858, 2140, { onDown: down }), foe(818, 2112, { weapon: 'musket', dmg: 8, onDown: down })]; m.gang.forEach(e => { e.lantern = true; }); m.down = down; G.kegs = [[905, 2150], [815, 2060], [925, 2052]].map(([x, y]) => ({ x, y })); UI.toast(`Red kegs are full of powder. Shoot one. With an empty musket, ${Input.glyph('attack')} swings the butt.`, 8); bark(m.gang[0], 'The Congress man! Get him!'); },
        update: m => { let up = m.gang.filter(e => !e.down); if (up.length <= 1 && !m.data.more) { m.data.more = true; const o = { mission: true, role: 'fight', lantern: true, onDown: m.down }; const add = [spawn('bruiser', 806, 2084, o), foe(812, 2118, o), foe(822, 2136, { ...o, weapon: 'musket' })]; bark(add[0], 'Who is breaking my door?', 3); m.gang.push(...add); up = up.concat(add); G.objective = 'More of them, and a big one!'; } G.target = up[0] || G.items.find(i => i.k === 'paper'); if (!up.length && !m.data.drop) { m.data.drop = true; G.objective = 'Pick up the tally.'; G.items.push({ x: m.data.last.x + 10, y: m.data.last.y + 10, k: 'paper', fn: nextStage }); } } },
      { cp: true, obj: 'You hold every waverer’s name. Take it to Virginia’s man at Roberdeau’s house, to the small states’ copyist at the Print Shop, or sealed to Mr. Smith.', enter: () => { G.p.hp = Math.max(G.p.hp, 60); },
        spots: () => {
          const end = (choice, large, small, pay) => () => { G.save.choice = choice; respect('large', large); respect('small', small); finish(pay, ['Loose Lips', 'What really happened', [
            ['True', 'James Smith was a York lawyer who had signed the Declaration of Independence. He gave up his law office for government use while Congress was in town.'],
            ['True', 'Large states wanted votes to follow population or taxes. Small states wanted one vote each. In October 1777 the small states won that point.'],
            ['Liberty taken', 'A drilled soldier could load a musket in about 15 to 20 seconds. Yours takes about five, because standing still for 20 seconds is no fun.'],
            ['Invented', 'The tally, the green-coated buyer, Mr. Pike, Mistress Crane and the fight at the mill.']]]); };
          return [
            { at: 'roberdeau', label: 'Give it to Virginia’s man', fn: () => UI.say([{ who: 'pike', text: 'Every waverer, by name? My dear rider. A state of half a million should not be outvoted by a sandbar, and now I know whom to have supper with.' }, { who: 'pike', text: 'Virginia pays its debts. When you next need to be somewhere quickly, there will be a horse.', choices: [{ label: 'Hand it over', sub: 'Large states +35, small states −20. A fast horse later.', fn: end('large', 35, -20, 30) }, { label: 'Think again', fn: () => {} }] }]) },
            { at: 'print', label: 'Give it to the small states’ copyist', fn: () => UI.say([{ who: 'crane', text: 'I copy letters for Delaware and New Jersey. They have one fear: that the giants will swallow them. This tells me which giants are hungry.' }, { who: 'crane', text: 'We have little money but plenty of cousins. If you take the Lancaster road, some of them can ride with you.', choices: [{ label: 'Hand it over', sub: 'Small states +35, large states −20. Armed riders later.', fn: end('small', -20, 35, 20) }, { label: 'Think again', fn: () => {} }] }]) },
            { at: 'smith', label: 'Return it to Mr. Smith, sealed', fn: () => UI.say([{ who: 'smith', text: 'Still sealed? You did not even look? Extraordinary. I have practised law for thirty years and never met one.' }, { who: 'smith', text: 'I shall burn it, and tell both sides who saved their skins. Mr. Thomson can keep the law off your back in return.', choices: [{ label: 'Hand it over, sealed', sub: 'Both sides +12. A pass from Congress later.', fn: end('sealed', 12, 12, 15) }, { label: 'Think again', fn: () => {} }] }]) },
          ]; } },
    ] },

  { title: 'The Fifteenth of November', date: 'Saturday, November 15, 1777', at: 'court', ask: 'Report to Mr. Thomson', hint: 'It is the day of the vote. Report to Mr. Thomson at the Court House.',
    stages: [
      { obj: '', enter: () => UI.say([
        { who: 'thomson', text: 'Today. It must be today. The Articles are finished, the ink is dry, and I am three delegates short of a respectable room.' },
        { who: 'thomson', text: 'Mr. Harnett is at the Golden Plough with his gout and will not walk a step. Mr. Lee is on George Street at General Roberdeau’s. Mr. Gerry is by the Print Shop, and I am told there is a pig involved.' },
        { who: 'thomson', text: 'A horse carries one passenger. Our wagon by the square carries three. You have two minutes before somebody proposes an adjournment.' }], nextStage) },
      { cp: true, obj: '', late: 'Someone moved to adjourn, and it passed at once. It is the only thing they ever agree on.', enter: m => {
          G.timer = 130; m.data = { ...m.data, in: 0 }; const H = L.plough.door, R = L.roberdeau.door, P = L.print.door; addHorse(2190, 1756, { kind: 'cart', ok: true, keep: true, mission: true, label: 'Take Congress’s wagon', coat: '#5a3823' });
          const man = (name, x, y, look) => spawn('delegate', x, y, { role: 'idle', mission: true, name, look, a: Math.PI / 2 });
          m.men = [man('Harnett', H.x + 22, H.y + 8, { coat: '#6b5a34' }), man('Lee', R.x - 4, R.y + 24, { coat: '#2f3d2c' }), man('Gerry', P.x + 26, P.y - 4, { coat: '#5a4a6b' })]; m.men[0].speed = 62;
          m.bullies = [foe(R.x - 32, R.y + 4, { wait: 210, a: 0.6 }), foe(R.x - 30, R.y + 50, { wait: 210, a: -0.6 })]; m.pig = { home: { x: P.x, y: 1560 }, x: P.x - 70, y: P.y - 24, a: Math.PI, s: 1, notes: true }; G.pigs.push(m.pig); },
        update: (m, dt) => {
          const [h, l, g] = m.men, p = G.p, talk = (e, s) => { if (!e.bark && dist(e, p) < 190) bark(e, s, 2.6); };
          if (h.role === 'idle') { if (p.mount && dist(h, p) < 74) { h.role = 'follow'; bark(h, 'At last, a vehicle.'); } else talk(h, 'My foot! I ride, or I stay.'); }
          if (l.role === 'idle') { if (m.bullies.every(b => b.down)) { if (dist(l, p) < 90) { l.role = 'follow'; bark(l, 'Obliged. Shall we make a country?'); } } else talk(l, 'Unhand my waistcoat, sir!'); }
          if (g.role === 'idle') { if (m.pig.notes && dist(m.pig, p) < (p.mount ? 34 : 27)) { m.pig.notes = false; m.pig.run = 2; Sfx.pig(); UI.toast('You have Mr. Gerry’s notes. Only slightly chewed.'); } if (!m.pig.notes) { if (dist(g, p) < 90) { g.role = 'follow'; bark(g, 'That pig is a Loyalist.'); } } else talk(g, 'My notes! The pig has my notes!'); }
          const D = L.court.door; for (const e of m.men) if (!e.in && (e.role === 'follow') && dist(p.riders.includes(e) ? p : e, D) < 105) { e.in = true; m.data.in++; p.riders = p.riders.filter(r => r !== e); G.ents = G.ents.filter(q => q !== e); Sfx.coin(); float(D.x, D.y - 40, `${e.name} is in!`); }
          const out = m.men.filter(e => !e.in), carrying = p.riders.length || out.some(e => e.role === 'follow' && dist(e, p) < 260), todo = out.filter(e => e.role === 'idle'), full = p.riders.length >= (p.mount && p.mount.kind === 'cart' ? 3 : 1);
          G.objective = `Fetch the missing delegates: ${m.data.in} of 3 inside.${carrying ? ' Bring them to the Court House door.' : ''}`; if (!out.length) return nextStage();
          const near = todo.slice().sort((a, b) => dist(a, p) - dist(b, p))[0]; G.target = full || !near ? D : near === g && m.pig.notes && dist(g, p) < 420 ? m.pig : near === l && !m.bullies.every(b => b.down) && dist(l, p) < 260 ? m.bullies.find(b => !b.down) : near; } },
      { obj: '', enter: () => { Sfx.bell(3); UI.say([
        { who: 'harnett', text: 'If we are to be hanged together, may we at least do it sitting down?' },
        { who: 'laurens', text: 'Order! Thirteen Articles are before you. Each state keeps its sovereignty. Each state has one vote. The title shall be The United States of America.' },
        { who: 'lee', text: 'It is not perfect.' }, { who: 'gerry', text: 'Parts of it have been in a pig.' },
        { who: 'laurens', text: 'Then we are agreed that no one is entirely happy, which is the surest sign of a fair bargain. The Articles of Confederation are adopted.' },
        { who: 'thomson', text: 'Now it must be printed for all thirteen states, and our printer’s press is not running here yet. Francis Bailey in Lancaster will do it. Ride east on High Street and do not stop.' },
        { who: 'thomson', text: { large: 'Virginia has sent round a horse for you. Old Dominion. He is faster than he is polite.', small: 'Two of Mistress Crane’s cousins are waiting at the edge of town. They are farmers, but they can shoot.', sealed: 'Take this pass. No constable will touch you, and I have had the men cleared from the barricade on the road.' }[G.save.choice] || 'Good luck.' }], nextStage); } },
      { cp: true, obj: 'Carry the Articles east to the Lancaster road.', late: 'The last ferry left without you, and the Articles missed the press.', enter: m => {
          G.dark = 0.34; G.dusk = true; G.timer = 80; G.heat = 0; const p = G.p, D = L.court.door, c = G.save.choice; if (p.mount) dismount(); Object.assign(p, { x: D.x, y: D.y, hp: 100 }); G.horses = G.horses.filter(h => !h.mission); bringHorse(2360, 1690); snapCam(); m.data = { wave: 0 };
          if (c === 'large') addHorse(2300, 1716, { ok: true, keep: true, mission: true, fast: true, coat: '#2f2724', blaze: true, label: 'Ride Old Dominion' }); if (c === 'sealed') G.pass = true;
          if (c === 'small') for (const y of [-34, 34]) spawn('ally', 3640, 1550 + y, { role: 'fight', mission: true, mounted: 'horse', hcoat: pick(HORSE_COATS), hold: true });
          const bx = 7000, by = World.roadY(bx); for (const y of [-62, 0, 62]) G.barriers.push({ x: bx, y: by + y, a: Math.PI / 2 }); if (c !== 'sealed') for (const y of [-40, 40]) foe(bx + 46, by + y, { weapon: 'musket', wait: 560, a: Math.PI }); G.kegs = [-22, 22].map(y => ({ x: bx + 78, y: by + y })); Sfx.bell(2); },
        update: (m, dt) => {
          const p = G.p, d = m.data; G.target = p.x < 3400 ? { x: 3600, y: 1550 } : { x: World.W - 190, y: World.roadY(World.W - 190) };
          for (const e of G.ents) if (e.side === 'ally' && e.hold && dist(e, p) < 300) { e.hold = false; bark(e, 'Cousin Crane sent us!'); }
          const riders = (n, guns, s) => { for (let i = 0; i < n; i++) { const x = p.x - 760 - i * 60; foe(x, World.roadY(x) + (i - 1) * 40, { mounted: 'horse', hcoat: pick(HORSE_COATS), weapon: i < guns ? 'musket' : 'club', dmg: 9 }); } UI.toast(s, 4); Sfx.neigh(); };
          if (d.wave === 0 && p.x > 4300) { d.wave = 1; riders(2, 0, 'Loyalist riders behind you!'); } if (d.wave === 1 && p.x > 6250) { d.wave = 2; UI.toast('Barricade ahead! Jump it at speed, or swing round.', 4); } if (d.wave === 2 && p.x > 7700) { d.wave = 3; riders(3, 1, 'More riders, and one has a musket!'); }
          if (p.x > World.W - 260) { const left = Math.floor(G.timer), hp = Math.round(p.hp); finish(60, ['Adopted, and on the road', `You crossed for Lancaster with ${left} seconds to spare and ${hp}% of your health.`, [
            ['True', 'Congress adopted the Articles in York on Saturday, November 15, 1777, after about sixteen months of argument.'],
            ['True', 'They were printed in Lancaster by Francis Bailey, and then sent to the states to ratify. Virginia came first. Maryland came last, in 1781.'],
            ['True', 'John and Samuel Adams missed the moment. They had left York for home on November 11.'],
            ['Legend', 'You will hear York called the first capital of the United States, because the Articles used that name. Historians still argue about it.'],
            ['Invented', 'The late delegates, the pig and the chase. Harnett, Lee and Gerry were real men; their excuses are ours.']], ending]); } } },
    ] },
];
function ending() {
  Object.assign(G.p, { x: L.court.door.x, y: L.court.door.y }); if (G.p.mount) dismount(); bringHorse(2360, 1700); snapCam(); G.mode = 'play'; populate(true); const s = G.save, c = s.choice;
  const t = c === 'large' ? 'Virginia toasts you by name. Delaware crosses the street when you pass.' : c === 'small' ? 'The small states name a cow after you. Virginia has asked for its horse back, though you never had it.' : 'Both sides trust you, which in York makes you the only one.';
  UI.menu({ title: 'York Town remembers', body: `<p>${t}</p><p>Winter is coming. General Gates is on his way to York, and so are whispers about replacing General Washington. That story is for another chapter.</p><p>York is still yours to roam: take express jobs from the notice board, and look for the 13 broadsides. You have ${s.broad.length}.</p>`, items: [{ label: 'Keep riding' }] });
}
