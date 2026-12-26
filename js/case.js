'use strict';
// Chapter one, "One Vote": who forged the letter? Everything said, found and suspected lives here.
Object.assign(FACES, {
  hancock: { name: 'John Hancock, President of Congress', coat: '#51283a', hair: '#c9c4b8', bg: '#6d7a7c' },
  huber: { name: 'Jacob Huber, blacksmith', coat: '#5b4a3a', hair: '#2f2218', bg: '#8a5f45', fat: true },
  will: { name: 'Will Tanner, farm boy', coat: '#7a6a3a', hair: '#b5762e', hat: '#6b5334', trim: '#6b5334', bg: '#7f8a72' },
  fell: { name: 'Mr. Ambrose Fell, paper merchant', coat: '#8b8b88', hair: '#4a4036', hat: '#3b3835', trim: '#8b8b88', bg: '#75705f' },
  koch: { name: 'Barnabas Koch, innkeeper', coat: '#6b5334', hair: '#7a7468', bg: '#8f7f63', fat: true },
  captain: { name: 'A man with a soldier’s back', coat: '#4a2a26', hair: '#d9d4c8', hat: '#1b1b1a', bg: '#3a3630' },
  big: { name: 'A gentleman of the large states', coat: '#2f3d2c', hair: '#a9a294', bg: '#8b8b78' },
  small: { name: 'A gentleman of the small states', coat: '#5a4a6b', hair: '#6b4a2e', bg: '#7f8a72' },
  you: { name: 'You', coat: '#d39a2d', hair: '#4a3222', hat: '#2d241c', trim: '#f2e6c4', bg: '#8a8064' },
});
FACES.pike = { ...FACES.pike, name: 'Mr. Pike, aide to a Virginia delegate' }; // the first game used him too

const Case = (() => {
  const CLUES = {
    letter: ['The forged letter', 'It says the small states will make a private peace with General Howe unless they get one vote each. Unsigned, and written to be found.', []],
    style: ['A borrowed hand', 'Mistress Crane says someone copied her handwriting. The ink is dragged the wrong way: whoever wrote it is left-handed.', ['fell', 'crane']],
    paper: ['Dutch paper', 'Held to a window, the letter shows a crowned lion. The Print Shop sold one ream of it, to Mr. Fell.', ['fell']],
    left: ['Mr. Fell’s left hand', 'He wrote down his direction for you, and he did it left-handed.', ['fell']],
    alibi: ['Pike’s bad night', 'Mr. Pike lost at cards in the inn until four in the morning. Twelve people watched him do it.', ['notpike']],
    motive: ['Pike’s opinion', 'Mr. Pike would be delighted to see the small states shamed before the vote. He says so to anyone.', ['pike']],
    guineas: ['King George’s gold', 'Mr. Fell pays for everything in new British guineas.', ['fell']],
    boots: ['Boots with creek clay', 'In Mr. Fell’s room: boots caked in blue clay. The only blue clay in York is by the creek mill.', ['fell']],
    blotter: ['The blotter', 'Read backwards, the blotter in Mr. Fell’s room says “…a private peace with General Howe…”', ['fell']],
    lights: ['Lights at the mill', 'Will Tanner has seen lanterns in the creek mill after midnight. The miller has been gone since August.', []],
    key: ['A strongbox key', 'Huber cut a key for a gentleman in grey, and kept the pattern. It fits a strongbox at the mill.', ['fell']],
    sheets: ['The practice sheets', 'Forty attempts at Mistress Crane’s handwriting, each better than the last. Proof.', ['fell']],
    cipher: ['A letter from Philadelphia', 'General Howe’s headquarters promises Mr. Fell fifty guineas if Congress breaks up over the voting.', ['fell']],
    talk: ['What you overheard', '“If they agree on how to vote, they will agree on everything else.”', ['fell']],
  };
  const LEADS = {
    plough: ['The Golden Plough', 'Ask Anna Weiss about her lodgers.'], print: ['The Print Shop', 'Ask who could have written this hand.'], inn: ['The Inn on the Square', 'Find out who was up late last night.'],
    stable: ['The Livery Stable', 'Huber the smith sees every horse and stranger.'], mill: ['The Creek Mill', 'Ask about lights by the creek.'],
  };
  const SUSPECTS = { fell: ['Ambrose Fell', 'Sells paper. Arrived a week after Congress did.'], crane: ['Mistress Crane', 'Copies letters for the small states. The handwriting looks like hers.'], pike: ['Mr. Pike', 'Hates the idea of one vote for each state.'] };
  const PLACES = { // one checked fact for each place. Sources are in the README
    court: 'Brick, built in the 1750s in the middle of the square. Congress has sat here, behind closed doors, since September 30, 1777. The bell in the cupola is on loan from St. John’s.',
    plough: 'Built about 1741: logs below, half-timber and brick above. It is still standing today, and so is the stone house beside it.', gates: 'Built about 1751. It will be called the Gates House, but General Gates does not come to York until January 1778. Today he is up the Hudson, facing Burgoyne.',
    print: 'This shop is invented. In October 1777 Congress had no press in York and sent its printing to Lancaster. Hall and Sellers’ press was not working here until November.', smith: 'James Smith of York signed the Declaration. The Board of War meets in his law office on South George Street.',
    roberdeau: 'Five delegates lodge with General Roberdeau, both Adamses among them. John Adams wrote that he was “very comfortably situated” here.', gaol: 'The county gaol. Prisoners of war were held in York during the war.', friends: 'The Friends’ meeting house on Philadelphia Street. Its first part was built in 1766, and it is still in use.',
    john: 'St. John’s has no belfry, so its English bell hangs in the Court House. In 1777 its minister is locked up as a Tory.', lutheran: 'Rev. Nicholas Kurtz preaches here in German. John Adams counted three churches in York, two of them German.', reformed: 'The German Reformed church. Rev. Daniel Wagner is its pastor. This building burned in 1797.',
    mill: 'Codorus Creek runs down the west side of town. This mill is invented.', stable: 'Thirty horses, and stalls for eighteen. Invented, but lodging in York really was that hard to find.', inn: 'A public inn stood at this corner of the square. York has 286 houses and about 1,800 people, and Congress brought no beds.', tailor: 'Martin Breneise, a tailor, rang the Court House bell to call Congress to its sittings.',
  };

  const s = () => G.save, has = id => s().clues.includes(id), flag = k => s().flags[k], set = (k, v = true) => { s().flags[k] = v; }, clue = id => Rpg.clue(id), lead = id => { if (!s().leads.includes(id)) { s().leads.push(id); UI.toast(`New lead: <b>${LEADS[id][0]}</b>. ${LEADS[id][1]}`, 6); } };
  const say = (who, ...texts) => texts.map(text => ({ who, text })), run = (lines, then) => UI.say(lines, () => { if (then) then(); Rpg.refresh(); });
  const ask = (who, text, list) => { const l = Array.isArray(text) ? text : [text], items = list.filter(Boolean).map(c => ({ ...c, fn: () => { c.fn && c.fn(); Rpg.refresh(); } })); UI.say([...l.slice(0, -1).map(t => ({ who, text: t })), { who, text: l[l.length - 1], choices: items }]); };
  const o = (label, fn, sub) => ({ label, fn, sub }), bye = { label: 'Leave it there.' };
  const chk = (skill, n, label, fn) => { const ok = s().skills[skill] >= n; return { label, sub: `${Rpg.SKILLS[skill][0]} ${n}${ok ? '' : `, you have ${s().skills[skill]}`}`, locked: !ok, fn: () => { Rpg.xp(10); fn(); } }; };
  const evidence = () => s().clues.filter(c => c !== 'letter').length;

  // ---------- Conversations ----------
  const TALK = {
    thomson() {
      if (flag('done')) return run(say('thomson', 'One vote for each state, settled. Now we only have to agree who pays for the war and who owns everything west of the mountains. I expect that will take an afternoon.'));
      if (flag('nightdone')) return ask('thomson', 'Monday again, by some mercy. The proof is safe in my desk. Go and talk to the gentlemen who are still wavering. When you have done all you can, say so.', [o('Call the vote.', () => Rpg.morning(), `${Rpg.votes()} of ${Debate.NEED} states so far`), o('Not yet.')]);
      if (!flag('met')) return run([
        ...say('thomson', 'You are the new rider? Good. Shut the door. Were you followed? Never mind, you would not know.', 'Congress votes tomorrow on how the states shall vote: one vote each, or more for the bigger ones. It has taken us over a year to get this far.'),
        ...say('thomson', 'This morning I found a letter under my door. It says the small states mean to make a private peace with General Howe if they do not get their way.', 'If I read it out, there is no Congress by supper. I think it is a forgery. I need to know who wrote it, and I need to know by tonight.'),
        ...say('thomson', 'Ask around. Anna Weiss at the Golden Plough knows what everyone eats. The copyist at the Print Shop knows handwriting. The innkeeper on the square never sleeps. Come back to me when you have a name.', 'One thing more. Whoever did this will have a bolt-hole, and men to watch it. Do not walk in the front door of anything.')],
        () => { set('met'); s().leads.push('plough', 'print', 'inn'); clue('letter'); UI.toast(`Your leads and clues are in the journal: ${Input.glyph('journal')}. The map ${Input.glyph('map')} marks where to look.`, 9); });
      const n = evidence();
      if (!Delve.has('pdone')) return run(say('thomson', n ? 'Suspicions. A lawyer would laugh at you, and I have a building full of them. Find where this man keeps his secrets, and bring me something I can hold.' : 'Nothing yet? The Print Shop, the smith, the Golden Plough. Somebody saw something.'));
      ask('thomson', ['You have the look of somebody with a name.', 'Be certain. Whoever you choose, we follow tonight. If it is the wrong one, the right one gets a long head start.'], [...Object.keys(SUSPECTS).map(k => o(`It was ${SUSPECTS[k][0]}.`, () => accuse(k))), o('I want to look further first.')]);
    },
    weiss() {
      if (flag('done')) return run(say('weiss', 'You kept Congress together? Then you can tell them their bill is due.'));
      if (flag('pig') === 'got') { set('pig', 'home'); set('fellkey'); set('annaKnows'); return run(say('weiss', 'Kaiser! You wicked, wicked ham! Come to Mama!', 'You are a good soul. So, listen. Mr. Fell in the back room. He says he sleeps like a child. Children do not come home at three in the morning with mud to the knee.', 'And he pays me in gold. New gold, with the King’s fat head on it. Here is the key to his room. I am going to look at my soup for a while.'), () => { clue('guineas'); Rpg.quest('Anna’s runaway pig'); lead('mill'); }); }
      if (!flag('annaMet')) set('annaMet');
      const pig = () => run(say('weiss', 'Kaiser is out! Last I saw him he went east, up High Street, with somebody’s wig. He is quick, but he gets tired. Everyone gets tired but me.'), () => { set('pig', 'loose'); Rpg.pig(); });
      if (flag('pig') === 'loose') return run(say('weiss', 'East along High Street. A pig with a wig. You cannot miss him.'));
      ask('weiss', 'Nine delegates in four beds, and every one of them snores about liberty. What do you want? Quick, my pig is loose and my soup is catching.', [
        !flag('annaKnows') && o('Is anyone here behaving strangely?', () => run(say('weiss', 'All of them! They are lawyers. Get my pig back, then I will have time to tell you which one is strange in the bad way.'), pig)),
        !flag('annaKnows') && chk('persuasion', 2, 'You already know who. I can see it in how you’re stirring.', () => run(say('weiss', 'Ach. You are good. Mr. Fell, the back room. Comes home at three in the morning with mud to the knee, and pays me in new gold with the King’s head on it.', 'His door is locked and I will not lose a paying guest by opening it. Not for free. But if you brought back my pig…'), () => { set('annaKnows'); clue('guineas'); lead('mill'); })),
        (flag('annaKnows') || Town.side('wig') === 1) && flag('pig') !== 'home' && o('About that pig.', pig), bye]);
    },
    fell() {
      ask('fell', flag('fellMet') ? 'Ah, the mail. We must stop meeting over breakfast.' : ['Ambrose Fell, paper and fine stationery. You carry letters? Then we are in the same trade, you and I.', 'Terrible business, this war. I hear Congress may not last the week. One hears such things.'], [
        !has('left') && o('Could you write down where to send your post?', () => run(say('fell', 'With pleasure. Care of the Golden Plough… there. Mind, the ink is wet. I always smudge it.'), () => clue('left'))),
        o('Heard them from whom?', () => run(say('fell', 'From everyone, my friend. It is in the air. Like smallpox.'))),
        has('guineas') && chk('persuasion', 2, 'You pay in British gold. Expensive habit.', () => run(say('fell', 'A customer in New York. Before the unpleasantness. You are very… thorough, for a post rider.', 'Forgive me. I have cards tonight, at the inn on the square. I should hate to be late.'), () => { set('fellNervous'); UI.toast('You have rattled him. He said he will be at the inn tonight.', 6); })), bye]);
      set('fellMet');
    },
    crane() {
      if (flag('done')) return run(say('crane', 'One vote each. I have copied it out eleven times now and I still like how it sounds.'));
      if (flag('crane')) return run(say('crane', 'I have my pens and a very official-looking face. Say the word tonight and I will come.'));
      const honest = () => run([...say('crane', 'That is my hand. That is my hand! …No. No, look at the tails on the letters. I did not write this.', 'Somebody has practised me. And see how the ink is dragged? They wrote it with the left hand, over their own wet words.'), ...say('crane', 'You could have gone straight to Thomson and had me arrested. You showed me instead. I will not forget it. If you need papers tonight, any papers, with any name at the bottom, I am your woman.')], () => { set('crane'); set('craneMet'); clue('style'); Rpg.quest('Mistress Crane joins you'); });
      ask('crane', 'I copy letters for the gentlemen of the small states. If you want one copied, there is a queue. If you want one lost, I am offended.', [
        o('Someone wrote this. I think you should see it.', honest, 'Show her the letter'),
        !flag('craneMet') && o('This is your handwriting. Explain it.', () => run(say('crane', 'How dare you. It is a copy of my handwriting, and a left-handed one. Look at the smudges before you accuse people of hanging matters.'), () => { set('craneMet'); set('craneCross'); clue('style'); })),
        flag('craneCross') && o('I was wrong to accuse you. I’m sorry.', () => run(say('crane', 'Hm. In six weeks of Congress nobody in this town has said that to me. Very well. I want this forger more than you do. I will come tonight, if you need papers.'), () => { set('crane'); Rpg.quest('Mistress Crane joins you'); })), bye]);
    },
    pike() {
      ask('pike', 'Delaware! You could lose Delaware in my employer’s tobacco field. And it is to have the same vote as us?', [
        !has('motive') && o('You’d like to see the small states shamed.', () => run(say('pike', 'I should adore it. I would pay to watch. But I would do it out loud, in a good coat, so that people knew it was me.'), () => clue('motive'))),
        o('Where were you last night?', () => run(say('pike', 'Here. Losing. Kindly ask somebody else about it, and quietly.'), () => set('pikeAlibi'))), bye]);
    },
    koch() {
      if (flag('done')) return run(say('koch', 'I hear it went well for us. I still have eleven men asleep on the stairs.'));
      ask('koch', 'No beds. If you are here for a bed, no beds. If you are here for beer, also no beds, but beer.', [
        !has('alibi') && o('Who was up late last night?', () => run(say('koch', 'Mr. Pike. Ho! Mr. Pike lost forty dollars, his watch and one shoe. Four in the morning before he went up. Twelve people saw. We sold tickets.', 'Mr. Fell plays too, but he always leaves at ten. Very regular. Off he goes, down the back alley with his lantern. For his digestion, he says.'), () => { clue('alibi'); lead('stable'); })),
        o('Any work going?', () => run(say('koch', 'Huber at the stable wants somebody who can ride. He has bet good money that nobody in Congress can.'), () => lead('stable'))), bye]);
    },
    huber() {
      if (flag('done')) return run(say('huber', 'Any time you need something hit, you come to Huber.'));
      if (flag('huber')) return run(say('huber', 'Tonight? Good. I bring the big hammer. The small one is for Sundays.'));
      const tell = () => run(say('huber', 'Ja, a man in grey. He wanted a key cut for a strongbox. Would not say where it lives. I say to him: friend, there is blue clay on it, so it lives at the creek mill.', 'I kept the pattern. Here, I cut you one too. And if you go there at night, take me. I do not like people who think I am stupid.'), () => { set('huber'); clue('key'); lead('mill'); Rpg.quest('Huber joins you'); Delve.lantern(); });
      ask('huber', 'You are the new rider? I have five dollars that says Congress people cannot ride. Once round the block, before the glue sets on this wheel. Win, and I tell you anything you like.', [
        o('Start counting.', () => Rpg.race(), 'A ride through the east side against the clock'),
        chk('riding', 3, 'I shod that horse myself. Look at her.', () => tell()), bye]);
    },
    huberWon() { set('raced'); cash(5); run(say('huber', 'Gott im Himmel. She flies! All right, all right. Here is your five dollars. Ask.'), () => { set('huber'); run(say('huber', 'A man in grey wanted a key cut for a strongbox. There was blue clay on it, so it lives at the creek mill. I kept the pattern. Here, one for you.', 'And if you go there at night, take me. I do not like people who think I am stupid.'), () => { clue('key'); Delve.lantern(); lead('mill'); Rpg.quest('Huber joins you'); }); }); },
    will() {
      if (flag('done')) return run(say('will', 'Is it true I helped save the country? Can I tell my mother? She thinks I was at church.'));
      if (flag('will')) return run(say('will', 'I know a way in through the hayloft. I am not saying how I know it.'));
      const tell = () => run(say('will', 'There’s lights in the mill. After midnight, most nights. The miller’s been gone since August, so it isn’t him. And men, five or six, and they don’t talk like here.', 'I sleep in the hayloft sometimes. Don’t tell. If you want to get in without the front door, I can show you.'), () => { set('will'); clue('lights'); Rpg.quest('Will Tanner joins you'); });
      ask('will', 'I didn’t see anything. I’m not even here. I’m meant to be in the turnips.', [
        chk('persuasion', 2, 'Nobody’s in trouble. You look like you haven’t slept.', tell), s().cash >= 4 ? o('Here’s four dollars for the thing you didn’t see.', () => { cash(-4); tell(); }, 'You have $' + s().cash) : null,
        o('I’ll keep your name out of it.', () => (flag('willAsk') ? tell() : (set('willAsk'), run(say('will', 'That’s what the constable said about the chickens. …Are you really from Congress? Come back when you know something. Then I’ll know you’re not with them.')))), has('boots') || has('guineas') || has('key') ? 'You know about the man in grey now' : ''), bye]);
      if (flag('willAsk') && !(has('boots') || has('guineas') || has('key'))) set('willAsk', false);
    },
  };
  function accuse(who) {
    s().suspect = who; const right = who === 'fell', list = ['crane', 'huber', 'will'].filter(flag);
    const choose = () => ask('thomson', list.length ? 'Take one friend. Two people are quiet. Three are a parade.' : 'You have nobody to go with you? Then go carefully.', [
      list.includes('will') && o('Will Tanner', () => go('will'), 'Knows a way in by the hayloft. Draws guards off with an owl call.'), list.includes('huber') && o('Jacob Huber', () => go('huber'), 'Opens the barred back door. Flattens anyone who grabs you.'), list.includes('crane') && o('Mistress Crane', () => go('crane'), 'Forged papers: guards are slower to suspect you, and one look at a pass settles them.'), o('I’ll go alone.', () => go(''))]);
    const go = f => { s().friend = f; Rpg.night('tail'); };
    if (right) UI.say(say('thomson', 'Fell. A paper merchant. Of course: who else has the paper? But I cannot hang a man for owning paper. I need what he hides.', 'He will be at cards in the inn tonight. Follow him when he leaves, find where he works, and bring me proof before we sit in the morning.'), choose);
    else UI.say(say('thomson', who === 'crane' ? 'Crane? I have read her letters for a year. Well. You have looked and I have not.' : 'Pike? He could not keep a secret if you sewed it into him. But very well.', 'We shall watch. If you are wrong, I pray you notice quickly.'), choose);
  }

  // ---------- Who stands where, and what can be looked at ----------
  const NPC = {
    thomson: { coat: '#3d4a5c', hat: '#1e1a1a', trim: '#c9c4b8', leg: '#d8cfba', hair: '#c9c4b8' }, weiss: { coat: '#6d3f46', dress: '#6d3f46', cap: '#f0ead9', leg: '#ddd', hat: '#222', trim: '#222' }, crane: { coat: '#4e6a4a', dress: '#4e6a4a', cap: '#e9dcc0', leg: '#ddd', hat: '#222', trim: '#222' },
    fell: { coat: '#8b8b88', hat: '#3b3835', trim: '#3b3835', leg: '#59524a' }, pike: { coat: '#27466b', hat: '#1d1c20', trim: '#d9b24b', leg: '#e7dcc0' }, koch: { coat: '#6b5334', hat: '#6b5334', trim: '#efe6d0', leg: '#6b6155' }, huber: { coat: '#5b4a3a', hat: '#2f2218', trim: '#2f2218', leg: '#4a4036' }, will: { coat: '#7a6a3a', hat: '#6b5334', trim: '#8a7a55', leg: '#8a7a62' },
    hancock: { coat: '#51283a', hat: '#1e1a1a', trim: '#d9b24b', leg: '#efe6d0' }, captain: { coat: '#4a2a26', hat: '#1b1b1a', trim: '#8c2f27', leg: '#e0d6bd' },
  };
  const IN = { court: [['thomson', 390, 70, 1.57]], plough: [['weiss', 360, 76, 1.57], ['fell', 200, 246, 3.14]], print: [['crane', 555, 112, 1.57]], inn: [['koch', 160, 84, 1.57], ['pike', 475, 160, 1.57]], mill: [] };
  const LABEL = { thomson: 'Talk to Charles Thomson', weiss: 'Talk to Anna Weiss', fell: 'Talk to the man in grey', crane: 'Talk to Mistress Crane', pike: 'Talk to Mr. Pike', koch: 'Talk to the innkeeper', huber: 'Talk to Huber the smith', will: 'Talk to the farm boy' };
  const look = (x, y, label, fn) => ({ x, y, label, fn, clue: true });
  function roomSpots(id) {
    const out = [], note = t => () => UI.toast(t, 6), once = (k, x, y, label, t, n = 5) => out.push(look(x, y, label, () => { if (!flag(k)) { set(k); Rpg.xp(n); Rpg.save(); } UI.toast(t, 7); }));
    if (id === 'print') { if (flag('met') && !has('paper')) out.push(look(565, 56, 'Hold the letter up beside the paper stock', () => run(say('you', 'A crowned lion in the watermark. Dutch paper. One ream on this shelf has the same lion, with a sales tag: “Mr. Fell, paid in gold.”'), () => clue('paper')))); once('press', 135, 268, 'Look at the press', 'The letters are set in the tray backwards. You can read them anyway, if you squint: a notice about a stolen cow.'); }
    if (id === 'plough') {
      if (flag('fellkey') && !flag('fellopen')) out.push({ x: 622, y: 150, label: 'Unlock Mr. Fell’s room', main: true, fn: () => { set('fellopen'); Sfx.ready(); Rpg.reopen(); UI.toast('Quietly. He is only eating his breakfast.', 4); } });
      else if (!flag('fellopen')) out.push({ x: 622, y: 150, label: 'Try the locked door', quiet: true, fn: note('Locked. Anna Weiss will have a key.') });
      if (flag('fellopen')) { out.push({ x: 722, y: 216, label: 'Lift the trapdoor under the rug', main: !Delve.has('pdone'), fn: () => Delve.trapdoor() }); if (!has('boots')) out.push(look(830, 250, 'Look at the boots by the chest', () => run(say('you', 'Good boots, ruined. Blue clay up to the knee. The only blue clay in York is on the creek bank, by the old mill.'), () => { clue('boots'); lead('mill'); }))); if (!has('blotter')) out.push(look(728, 84, 'Study the blotter on the desk', () => { if (s().skills.observation >= 2) run(say('you', 'A blotter takes ink backwards. Peace… private… “a private peace with General Howe.” He blotted the letter here.'), () => clue('blotter')); else UI.toast('Backwards scribble. You can’t make it out. <b>Observation 2</b> would help.', 6); })); }
      once('beds', 740, 400, 'Look into the delegates’ room', 'Four beds, nine nightcaps, and one list of who snores, signed by all present and passed without debate.');
    }
    if (id === 'inn') once('cards', 475, 262, 'Look at the card table', 'Someone has written a debt on the tabletop in chalk: “Pike, $40, watch, 1 shoe.”');
    if (id === 'court') once('clock', 695, 60, 'Look at the shelf of papers', 'Drafts of the Articles, sixteen months deep. The top one has a ring on it where somebody stood a cup of coffee.');
    return out;
  }
  const CLUE_AT = { plough: ['guineas', 'boots', 'left'], print: ['style', 'paper'], inn: ['alibi'], stable: ['key'], mill: ['lights'] };
  const finished = id => flag('done') || CLUE_AT[id].every(has);
  return { CLUES, LEADS, SUSPECTS, PLACES, TALK, NPC, IN, LABEL, roomSpots, finished, evidence, has, flag, set, run, say, ask, o };
})();
