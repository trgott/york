'use strict';
// Winning votes, one man at a time. Every delegate here can be won or lost for good, and nothing about it is settled in advance.
// He has a way of thinking he respects and one he cannot stand. You find out which by listening, by asking around town, or the hard way.
// The men are real members of Congress who were in York. Their words, and what moves each of them, are ours. See MEN in js/men.js.
const Parley = (() => {
  const P = { now: null }, S = () => G.save, say = (...a) => Case.say(...a), WIN = 4;
  const KIND = { principle: 'Principle', proof: 'Proof', bargain: 'A bargain', wit: 'A joke' };
  const ARGS = [ // kind, key, what you say, the gist, and whether you can say it yet
    ['principle', 'p1', 'A state is a state.', 'We did not leave one king to be ruled by our bigger neighbours.'],
    ['principle', 'p2', 'They bleed the same.', 'The small states’ soldiers stand in the same line, and nobody weighs them first.'],
    ['bargain', 'b1', 'Settle this, and taxes come next.', 'Fix the voting today, and the large states can fight for a fair tax with a Congress still here to pass it.'],
    ['bargain', 'b2', 'A union that breaks pays nobody.', 'Every state is owed money by the others. None of it is paid if we go home.'],
    ['wit', 'w1', 'Count heads, and count the pigs.', 'York has as many hogs as voters, and they behave better in company.'],
    ['wit', 'w2', 'Think of the dinners.', 'Vote by size, and Virginia will want the biggest chair and the first cut of beef too.'],
    ['proof', 'f1', 'The letter is a forgery.', 'The hand is copied, and dragged left-handed. Mistress Crane will swear to it.', () => Case.has('style')],
    ['proof', 'f2', 'I know who bought the paper.', 'Dutch paper, sold to one man in York. He is no delegate.', () => Case.has('paper')],
    ['proof', 'f3', 'It was paid for in British gold.', 'The man behind the letter pays his bills in new guineas.', () => Case.has('guineas')],
  ];
  const ids = () => Object.keys(MEN), st = id => (S().men[id] = S().men[id] || { trust: 0, temper: S().skills.persuasion >= 3 ? 4 : 3, used: [], state: 'new' });
  P.state = id => (S().men[id] || {}).state || 'new'; P.count = s => ids().filter(id => P.state(id) === s).length; P.won = () => P.count('won'); P.ids = ids; P.st = st; P.KIND = KIND;
  P.knows = id => S().know.includes(id); P.learn = id => { if (!P.knows(id)) S().know.push(id); };
  P.tell = () => { const l = ids().filter(id => !P.knows(id) && P.state(id) !== 'won' && P.state(id) !== 'lost'); if (!l.length) return null; const id = pick(l); return { tell: id, text: MEN[id].tell }; };
  const pips = (n, of) => '■'.repeat(Math.max(0, Math.min(of, n))) + '□'.repeat(Math.max(0, of - n));
  P.status = () => { const id = P.now, s = st(id); return `<b>${MEN[id].short}</b> of ${MEN[id].state}<br>Won over <span class="pips">${pips(s.trust, WIN)}</span><br>Patience <span class="pips">${pips(s.temper, 4)}</span>`; };
  P.odds = id => Math.min(85, 25 + 12 * S().skills.persuasion + 8 * P.won());
  const left = id => { const s = st(id), out = []; for (const k of Object.keys(KIND)) { const a = ARGS.find(q => q[0] === k && !s.used.includes(q[1]) && (!q[4] || q[4]())); if (a) out.push(a); } return out; };
  const mark = (id, kind) => { const m = MEN[id]; if (P.knows(id) && kind === m.likes) return 'You have heard he respects this.'; if ((P.knows(id) || S().skills.persuasion >= 2) && kind === m.hates) return 'You suspect he cannot stand this.'; return null; };

  function close() { P.now = null; Rpg.save(); Rpg.refresh(); }
  function settle(id, lines) { // after anything is said: is he won, lost, or still listening?
    const m = MEN[id], s = st(id);
    if (s.trust >= WIN) { s.state = 'won'; return UI.say([...lines, ...say(id, m.win)], () => { close(); Rpg.xp(30); Sfx.win(); UI.big(`${m.state} is with you`, `${P.won()} of ${ids().length} won`, 2.6); }); }
    if (s.temper <= 0) { s.state = 'lost'; return UI.say([...lines, ...say(id, m.lose)], () => { close(); Sfx.block(); Input.rumble(0.7, 0.6, 300); UI.big(`${m.state} is lost`, 'He will not hear you again.', 2.8); }); }
    UI.say(lines, () => hub(id, pick(['Well? Go on.', 'I am still listening. Just.', 'Is that all of it?', 'Say what else you came to say.'])));
  }
  function argue(id, a) {
    const m = MEN[id], s = st(id), [kind, key, label, gist] = a; s.used.push(key); let r;
    if (kind === m.likes) { s.trust += 2; r = m.yes[s.used.filter(k => ARGS.find(q => q[1] === k)[0] === kind).length > 1 ? 1 : 0]; Sfx.coin(); }
    else if (kind === m.hates) { s.temper -= 2; r = m.no; Sfx.block(); Input.rumble(0.6, 0.5, 200); }
    else { s.trust += 1; s.temper -= 1; r = m.meh; Sfx.click(); }
    settle(id, [{ who: 'you', text: `“${gist}”` }, ...say(id, r)]);
  }
  function favour(id) { const m = MEN[id], s = st(id); s.fav = true; s.trust += 2; Sfx.coin(); settle(id, [{ who: 'you', text: m.remind }, ...say(id, m.owes)]); }
  function bluff(id) {
    const m = MEN[id], s = st(id), ok = Math.random() * 100 < P.odds(id); s.bluffed = true;
    if (ok) { s.trust += 2; Sfx.coin(); } else { s.temper -= 2; Sfx.block(); Input.rumble(0.6, 0.5, 200); }
    settle(id, [{ who: 'you', text: '“I should not say this, sir. But I hear the others have nearly all come round. You would be the last man standing out.”' }, ...say(id, ok ? m.bluffOk || 'Have they? Hm. I do not care to be the last man anywhere.' : m.bluffBad || 'Have they. I dined with three of them last night, and they said no such thing. Do not try that on me again.')]);
  }
  function hub(id, line) {
    const m = MEN[id], s = st(id), q = m.quest, side = Town.side(q), c = []; P.now = id;
    for (const a of left(id)) c.push({ label: `${KIND[a[0]]}: ${a[2]}`, sub: mark(id, a[0]) || a[3], fn: () => argue(id, a) });
    if (side === 2 && !s.fav) c.push({ label: 'Remind him what he owes you.', sub: 'A favour done. It always counts for something.', fn: () => favour(id) });
    if (!s.bluffed) c.push({ label: 'Bluff: say the others have come round.', sub: `Risky. About ${Math.round(P.odds(id) / 5) * 5} in 100. If he sees through it, he will be angry.`, fn: () => bluff(id) });
    if (side < 2) c.push({ label: side ? 'About that trouble of yours.' : 'You look troubled, sir.', sub: side ? '' : 'A man remembers who helped him.', fn: () => { P.now = null; Town.talk[id](); } });
    c.push({ label: 'I’ll take no more of your time. For now.', sub: 'He stays as he is. Come back when you know more.', fn: close });
    UI.say([{ who: id, text: line, choices: c }]);
  }
  P.talk = id => {
    const m = MEN[id], s = st(id), side = Town.side(m.quest);
    if (Case.flag('done')) return UI.say(say(id, m.after || 'It is done, and Congress is still in one piece. On to the next quarrel.'), close);
    if (s.state === 'won') return side === 1 && Town.ready(id) ? Town.talk[id]() : UI.say(say(id, m.wonAgain || `You have ${m.state}’s vote. Do not make me regret it.`), close);
    if (s.state === 'lost') return UI.say(say(id, m.lostAgain || 'I have nothing more to say to you. Good day.'), close);
    if (side === 1 && Town.ready(id)) return Town.talk[id](); // you are carrying what he asked for
    if (s.state === 'new') { s.state = 'open'; P.now = id; if (!S().heard.includes(m.quest)) S().heard.push(m.quest); return UI.say(say(id, ...m.open.slice(0, -1)), () => hub(id, m.open[m.open.length - 1])); }
    hub(id, m.back || 'You again. Have you something new to say, or the same thing louder?');
  };
  // The floor: one note to a man who has not made up his mind. Returns true if he votes aye.
  P.note = (id, kind, strong) => { const m = MEN[id], s = st(id); if (strong && m.hates !== 'proof') return true; if (kind === m.hates) return false; return Math.random() * 100 < (kind === m.likes ? 35 : 10) + 12 * s.trust + 8 * S().skills.persuasion; };
  P.noteOdds = (id, kind) => { const m = MEN[id], s = st(id); return 30 + 12 * s.trust + 8 * S().skills.persuasion; };
  P.reset = () => { for (const id of ids()) { const s = st(id); if (s.state === 'lost') Object.assign(s, { state: 'open', temper: 2, bluffed: false }); } };
  return P;
})();
