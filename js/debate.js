'use strict';
// Tuesday morning in the Court House. The vote counts what you really did on Monday: the men you won say aye, the men you lost say no,
// and anyone still undecided gets one note from you on the floor. Nothing here is fixed. The real result is in js/men.js (REAL) for comparison.
const Debate = (() => {
  const D = { on: false }, S = () => G.save, say = (who, text) => ({ who, text });
  const present = ROLL.filter(s => s[1] !== 'absent');
  D.SEATS = present.length; D.FIRM = present.filter(s => s[1] === 'aye').length; D.NEED = 9; D.CARRY = Math.floor(D.SEATS / 2) + 1; // 9 makes it hold; a bare majority only carries it
  const NOTES = { // what Thomson can have said for you, one of each kind
    principle: ['A state is a state.', 'We did not leave one king to be ruled by our bigger neighbours.'], bargain: ['Nine must agree.', 'The great questions will need nine states anyway. No small club can empty your purse.'],
    wit: ['Move that dinner be counted.', 'It is past six, and the Golden Plough has nine portions left.'], proof: ['The letter smells of paper and gold.', 'Dutch paper and British guineas. It is thin, but it is something.'] };
  const man = i => (MEN[present[i][1]] ? present[i][1] : null);
  const tally = () => [D.v.filter(x => x > 0).length, D.v.filter(x => x < 0).length, D.v.filter(x => x === 0 && D.called).length];
  const words = () => { const a = D.v.filter(x => x > 0).length, n = D.v.filter(x => x < 0).length, u = D.v.length - a - n; return `Aye ${a}. No ${n}. ${D.called ? 'Divided' : 'Undecided'} ${u}. It holds at ${D.NEED}.`; };
  const show = () => { G.objective = words(); };

  D.begin = () => {
    D.on = true; D.called = false; D.scores = []; D.cur = null; D.strong = Case.has('sheets');
    D.set = present.map(([, k]) => !MEN[k] || Parley.state(k) === 'won' || Parley.state(k) === 'lost'); D.v = present.map(([, k, o]) => (k === 'aye' ? 1 : k === 'no' ? -1 : Parley.state(k) === 'won' ? 1 : Parley.state(k) === 'lost' ? (o && o.split ? 0 : -1) : 0)); seat(); show();
    const lines = [say('hancock', 'Order. Order! Tuesday, the seventh of October. The question is how the states shall vote under these Articles.'),
      say('thomson', `${Case.has('sheets') ? 'You have it? All of it? Good.' : 'You have no proof? Then we win it honestly, or not at all.'} Sit by the door and look like furniture. You may not speak, but you may pass me notes.`),
      say('thomson', `By my count: ${D.v.filter(x => x > 0).length} for us, ${D.v.filter(x => x < 0).length} against, and ${D.set.filter(x => !x).length} who have not said. Seven carries it. But a rule seven states force on the rest will be torn up by spring. I want nine.`)];
    if (D.strong) { const turned = []; present.forEach(([st, k], i) => { if (MEN[k]) { if (D.set[i]) return; if (MEN[k].likes === 'proof') { D.v[i] = 1; D.set[i] = true; turned.push(st); } else Parley.st(k).trust++; } });
      lines.push(say('thomson', 'Mr. President, before any gentleman speaks of a certain letter, I have forty sheets of paper to show the house. They are one man’s practice at another’s handwriting.'), say('hancock', turned.length ? `Pass them along. …I see ${turned.join(' and ')} has read enough.` : 'Pass them along. Quietly, gentlemen. Quietly!')); }
    UI.say(lines, () => { show(); floor(0); });
  };
  // Each undecided man rises once. You send one note.
  function floor(i) {
    while (i < present.length && D.set[i]) i++; if (i >= present.length) return roll(0);
    const id = man(i), m = MEN[id], kinds = Object.keys(NOTES); D.cur = id; D.i = i; show(); G.timer = G.opt.debateClock === false ? null : 30; D.ticking = true;
    const hint = k => (Parley.knows(id) && k === m.likes ? 'You have heard he respects this.' : (Parley.knows(id) || S().skills.persuasion >= 2) && k === m.hates ? 'You suspect he cannot stand this.' : null);
    UI.say([{ who: id, text: m.floor, choices: kinds.map(k => { const strong = k === 'proof' && D.strong, n = strong ? ['Point to the forger’s sheets.', 'Forty tries at one hand. The letter that frightened him is a fraud.'] : NOTES[k]; return { label: `${Parley.KIND[k]}: ${n[0]}`, sub: hint(k) || n[1], fn: () => note(i, k, n[1]) }; }) }]);
  }
  function note(i, kind, text) {
    D.ticking = false; G.timer = null; D.set[i] = true; const id = man(i), m = MEN[id], split = (present[i][2] || {}).split; let line;
    if (!kind) { D.v[i] = Math.random() < 0.35 ? 1 : 0; line = D.v[i] > 0 ? 'No note reaches him. He looks at the ceiling, then at his neighbours, and nods to himself.' : 'No note reaches him. He sits down again, having decided nothing.'; }
    else if (kind === m.hates) { D.v[i] = split ? 0 : -1; line = m.no; } else if (Parley.note(id, kind, kind === 'proof' && D.strong)) { D.v[i] = 1; line = kind === m.likes ? m.yes[0] : 'He reads it twice. Then he puts it in his pocket, which is where he keeps things he agrees with.'; } else { line = 'He reads it, and frowns, and passes it to the man beside him. They begin to argue in whispers.'; D.div = D.div || []; D.div.push(i); }
    Sfx[D.v[i] > 0 ? 'coin' : D.v[i] < 0 ? 'block' : 'click'](); Input.rumble(D.v[i] > 0 ? 0.2 : 0.6, 0.5, 150); show();
    UI.say([...(kind ? [say('thomson', `“${text}”`)] : []), say(id, line)], () => floor(i + 1));
  }
  // The roll is called, north to south, as it was.
  function roll(i) {
    D.cur = null; D.called = true; if (i >= present.length) return result(); const [st, k] = present[i], v = D.v[i]; Sfx[v > 0 ? 'click' : v < 0 ? 'block' : 'paper'](); if (i === 0) Sfx.bell(1); D.at = i; show();
    const o = present[i][2] || {}, extra = v > 0 ? o.aye : v < 0 ? o.no : o.div; UI.say([say(MEN[k] ? k : v > 0 ? 'small' : 'big', `${i ? '' : 'The question is put, and Mr. Thomson calls the roll. '}${st}: ${v > 0 ? '“Aye.”' : v < 0 ? '“No.”' : '“Divided.”'}${extra ? ' ' + extra : ''}`)], () => roll(i + 1));
  }
  const count = () => { const a = D.v.filter(x => x > 0).length, n = D.v.filter(x => x < 0).length; return [a, n, D.v.length - a - n]; };
  function result() {
    const [a, n, u] = count(), t = `${a} aye, ${n} no${u ? `, ${u} divided` : ''}`; D.at = 99;
    if (a >= D.NEED) return UI.say([say('hancock', `${t}. It is carried, and carried well. In determining questions, each state shall have one vote. Somebody please open a window.`)], () => end('won'));
    if (a >= D.CARRY) return UI.say([say('hancock', `${t}. It is carried. Narrowly.`), say('thomson', 'It stands. But I can see three gentlemen already writing the motion to reopen it. We shall be at this again before the snow.')], () => end('narrow'));
    const l = D.appealed ? [] : present.map((s, i) => i).filter(i => man(i) && D.v[i] <= 0);
    if (a === D.CARRY - 1 && l.length) return UI.say([say('hancock', `${t}. One short. The question is…`), { who: 'thomson', text: 'Wait. He has not struck the table yet. One note, to one man. Choose well: there will not be another.', choices: [...l.slice(0, 5).map(i => { const id = man(i), odds = appealOdds(id); return { label: `${MEN[id].short}, ${present[i][0]}`, sub: `About ${Math.round(odds / 5) * 5} in 100.${Town.side(MEN[id].quest) === 2 && !Parley.st(id).fav ? ' He owes you a favour.' : ''}`, fn: () => appeal(i) }; }), { label: 'Let it fall.', fn: () => lost(t) }] }]);
    UI.say([say('hancock', `${t}.`)], () => lost(t));
  }
  const appealOdds = id => Math.min(85, 15 + 10 * S().skills.persuasion + (Town.side(MEN[id].quest) === 2 && !Parley.st(id).fav ? 25 : 0) + (D.strong ? 15 : 0) + (Parley.state(id) === 'lost' ? -10 : 5));
  function appeal(i) { const id = man(i), ok = Math.random() * 100 < appealOdds(id); D.appealed = true; if (ok) { D.v[i] = 1; Sfx.coin(); show(); return UI.say([say(id, 'He reads it. He looks at you for a long moment across the room. “Mr. President. I wish to change my state’s vote.”'), say('hancock', 'Then it is carried, by one. I have seen duels with wider margins.')], () => end('narrow')); } Sfx.block(); UI.say([say(id, 'He reads it, tears it neatly in two, and looks out of the window.')], () => lost(`${count()[0]} aye, ${count()[1]} no`)); }
  function lost(t) {
    Sfx.block(); UI.say([say('hancock', `The article fails. ${t}. We adjourn until somebody thinks of something better.`), say('thomson', 'That is not how this was meant to go. It is not how it went, either, in any history I would care to read.')], () => UI.menu({ title: 'The vote is lost', body: `<p>${t}. On the real seventh of October, the article carried: ${REAL.text}</p><p>You can live with it, or you can have the time back.</p>`, items: [
      { label: 'Go back to Monday', sub: 'Your proof and favours are kept. Men you lost will hear you once more, with little patience', fn: () => { D.on = false; D.appealed = false; D.div = null; Parley.reset(); Case.set('nightdone'); S().step = 'day'; G.objective = ''; Rpg.save(); Rpg.day(World.L.court.door); Rpg.refresh(); UI.toast('Monday again. Talk to the delegates, then tell Mr. Thomson to call the vote.', 7); } },
      { label: 'Call the vote again', sub: 'The same men, the same morning. Your notes may land differently', fn: () => { D.appealed = false; D.div = null; D.begin(); } }, { label: 'Let it stand', sub: 'End the chapter with the vote lost', fn: () => end('lost') }] }));
  }
  function end(how) {
    D.on = false; G.objective = ''; Case.set('done'); Case.set('won', how); const [a, n, u] = count(), same = a === REAL.tally[0] && n === REAL.tally[1]; D.scores = [[a, n, u]]; if (how !== 'lost') Sfx.win(); Rpg.xp(how === 'won' ? 60 : how === 'narrow' ? 30 : 10); Rpg.finish();
    UI.card(how === 'lost' ? 'One Vote, lost' : same ? 'One Vote: just as it happened' : how === 'won' ? 'One Vote' : 'One Vote, just barely', `Your vote: ${a} aye, ${n} no${u ? `, ${u} divided` : ''}. In 1777: ${REAL.text}`, REAL.card, Rpg.epilogue);
  }
  function seat() { if (World.room) World.enter({ ...World.room, solids: World.room.solids.filter(f => f.k !== 'bench') }); G.ents = G.ents.filter(e => !e.chair); const n = present.length; present.forEach(([, k], i) => { const a = Math.PI * (0.1 + 0.8 * i / (n - 1)), r = i % 2 ? 285 : 215; spawn('npc', 390 - Math.cos(a) * r, 165 + Math.sin(a) * r * 0.5, { chair: i + 1, role: 'idle', a: -Math.PI / 2, look: MEN[k] ? { ...Town.cast[k][4], bare: false, hat: '#1e1a1a' } : { coat: ['#5a4a6b', '#2f3d2c', '#6b5a34', '#5d2f3b', '#3d4a5c', '#4a3a2c'][i % 6], hat: '#1e1a1a', trim: i % 3 ? '#1e1a1a' : '#d9b24b', leg: '#efe6d0', hair: '#c9c4b8' } }); }); }
  D.mark = e => { if (!D.v) return; const i = e.chair - 1, v = D.v[i]; Pixel.icon(v > 0 ? 'yes' : v < 0 ? 'no' : 'who', e.x, e.y - 34 - (D.cur && man(i) === D.cur ? 6 : 0)); };
  D.tick = dt => { if (!D.on || !D.ticking || !UI.choosing() || G.timer === null) return; const was = G.timer; G.timer -= dt; if (G.timer < 10 && Math.ceil(was) !== Math.ceil(G.timer)) Sfx.click(); if (G.timer <= 0) { UI.hush(); note(D.i, null); } };
  return D;
})();
