'use strict';
// The roll of October 7, 1777, and the men the vote turns on.
// TRUE, from the Journals of the Continental Congress, vol. 9: twelve states were present and Delaware was absent. "Each State shall have
// one vote" carried 10 to 1, Virginia against and North Carolina divided (Penn no, Harnett aye). John Adams voted no and was outvoted by
// Samuel Adams and Gerry. Arthur Middleton voted no and was outvoted by Heyward and Laurens. Roberdeau had voted for one of the plans to
// weight votes by population. Roberdeau's house and who lodged in it are from Prowell.
// OURS: that any of these men wavered because of a forged letter, what each respects, every word they say, their troubles, and where the
// others lodge. In the record, seven of the eight simply voted aye.
const ROLL = [ // in the order the roll was called, north to south
  ['New Hampshire', 'aye'], ['Massachusetts', 'gerry', { aye: 'Mr. John Adams says “No”, loudly, and is outvoted by his cousin and Mr. Gerry.', no: 'Mr. Samuel Adams says “Aye”. Mr. John Adams and Mr. Gerry say “No”.' }], ['Rhode Island', 'aye'], ['Connecticut', 'williams'], ['New York', 'duane'], ['New Jersey', 'aye'],
  ['Pennsylvania', 'robd'], ['Delaware', 'absent'], ['Maryland', 'schase'], ['Virginia', 'no'], ['North Carolina', 'penn', { split: true, aye: 'Mr. Harnett looks at Mr. Penn as if he had grown a second head.', div: 'Mr. Harnett says “Aye”. Mr. Penn says “No”.' }],
  ['South Carolina', 'heyward', { aye: 'Mr. Middleton says “No”, and is outvoted by Mr. Laurens and Mr. Heyward.', no: 'Mr. Laurens says “Aye”. Mr. Middleton and Mr. Heyward say “No”.' }], ['Georgia', 'walton'],
];
const REAL = { tally: [10, 1], text: '10 aye, 1 no and 1 divided. Virginia voted no, North Carolina split, and Delaware was absent.', card: [
  ['True', 'On October 7, 1777, at the four o’clock sitting in York, Congress voted down three plans to give bigger or richer states more votes. Then “each State shall have one vote” carried, 10 to 1.'],
  ['True', 'John Adams voted no and was outvoted in his own delegation by Samuel Adams and Elbridge Gerry. In North Carolina, John Penn said no and Cornelius Harnett said aye, so the state was divided.'],
  ['True', 'Five delegates lodged in General Roberdeau’s house on South George Street, John Adams among them. The record of that day’s votes is in Charles Thomson’s handwriting.'],
  ['Liberty taken', 'No forged letter threatened this vote, so far as anyone knows. What the delegates say, and their wigs, teeth and hens, are ours.'],
  ['Invented', 'You, Mr. Fell and his letter, the cellars, the mill, and everybody who helped you. Mr. Fell got away. He will have made other plans.']] };
// likes / hates: principle, proof, bargain or wit. quest: the trouble you can help him with, which puts him in your debt.
const MEN = {
  gerry: { short: 'Mr. Gerry', state: 'Massachusetts', quest: 'specs', likes: 'bargain', hates: 'wit', bio: 'Sits on the Treasury Board. Samuel Adams is for one vote each and John Adams is against, so Gerry decides for Massachusetts.',
    tell: 'Mr. Gerry counts everything. Show him what a thing costs and he listens. Make a joke and he counts that against you too.',
    open: ['You are Mr. Thomson’s rider. I know why you are here. Everybody has heard about the letter by now.', 'Massachusetts pays more into this war than any four of the small states. If they would sell us to General Howe, I see no reason to hand them an equal say in spending our money.', 'Well? I have warrants to sign.'],
    yes: ['Hm. That is an argument with a number in it. I can add that up. Go on.', 'Yes. Yes, the sum comes out. It is cheaper to keep them than to lose them.'], meh: 'That may be so. It does not change what it costs.', no: 'Is this amusing to you? The army has no shoes. I do not laugh before the accounts are closed.',
    win: ['Very well. Massachusetts will vote for one state, one vote. Mr. John Adams will be unbearable about it for a week.'], lose: ['You have taken up enough of the Treasury’s time. Good day. No, I mean it. Good day.'],
    remind: '“Your spectacles, sir. You said you were obliged.”', owes: 'So I did. And I pay what I owe, which is more than Congress does. Say your piece. I will hear it kindly.',
    floor: 'Mr. President, Massachusetts would like to know what an equal vote will cost her, in dollars.' },
  williams: { short: 'Mr. Williams', state: 'Connecticut', quest: 'bells', likes: 'principle', hates: 'bargain', bio: 'A merchant from Lebanon, Connecticut, and a serious man. He signed the Declaration.',
    tell: 'Mr. Williams reads his Bible before breakfast. Talk to him about what is right. Offer him a trade and he will think you are buying him.',
    open: ['Sit, if you can find somewhere that is not ringing.', 'Connecticut is not a large state, and I was for one vote each. But this letter troubles me. If small states would deal with the enemy behind our backs, they have not earned an equal voice. It is a question of character.'],
    yes: ['That is honestly said. I did not expect to hear it from a post rider.', 'Yes. We did not come this far to set up thirteen ranks of men. You have reminded me of my own mind.'], meh: 'Perhaps. I should want to pray on it.', no: 'A bargain. I see. And what is my conscience fetching at market this week? Do not insult me, young friend.',
    win: ['Connecticut will stand where she always meant to stand. One state, one vote. Now, if you could do something about the bells.'], lose: ['I think we have said all there is. I shall vote as I see fit, and I do not see it your way. God keep you.'],
    remind: '“You have slept, sir. You said you owed me a night’s rest.”', owes: 'I did say so, and I have slept nine hours, and the world looks kinder. Go on, then. I am listening as a friend.',
    floor: 'Mr. President, I rise with a troubled mind. I ask only whether this is right.' },
  duane: { short: 'Mr. Duane', state: 'New York', quest: 'mail', likes: 'proof', hates: 'principle', bio: 'A New York lawyer, careful and slow to move. The British hold his city. He works at the Board of War in James Smith’s office.',
    tell: 'Mr. Duane is a lawyer to his boots. Bring him something he could put before a judge. Fine speeches he has heard, and billed for.',
    open: ['Yes? I am at the Board of War until dark, so be brief.', 'A letter says the small states mean to treat with General Howe. New York has the enemy in her harbour. I will not give an equal vote to anyone who might open the door to him.', 'I have seen no evidence it is false. Have you?'],
    yes: ['Now that is evidence. That I can weigh. Go on.', 'Then the letter is a fraud, and I have been arguing from a forgery. That will not do at all.'], meh: 'That is an opinion. I asked for a fact.', no: 'Spare me. I have heard liberty explained by better men than you, and every one of them sent a bill afterwards.',
    win: ['New York will vote for the article as it stands. And I should like a quiet word with whoever wrote that letter.'], lose: ['You have brought me nothing I can use. I must ask you to leave. The Board of War is waiting.'],
    remind: '“The letter from your wife, sir. From the ford.”', owes: 'I have read it eleven times. You may say anything you like to me today, and I shall do my best to believe it.',
    floor: 'Mr. President, New York has heard a great deal of sentiment this week. Has anybody any evidence?' },
  robd: { short: 'General Roberdeau', state: 'Pennsylvania', quest: 'tooth', likes: 'principle', hates: 'wit', bio: 'A general of the Pennsylvania militia. Five delegates lodge in his house on South George Street. He has been very unwell.',
    tell: 'The General is a soldier and a sick man. Speak to him of the men in the line. He has no patience left for anybody being clever.',
    open: ['You will forgive me if I do not get up.', 'Pennsylvania has three hundred thousand souls. I think it only just that numbers should count for something, and this letter does not make me think better of the small states.', 'Say what you came to say. Slowly. My head is splitting.'],
    yes: ['…Yes. I have seen Delaware men hold a line that others ran from. Nobody asked how big their state was.', 'You are right, and I knew it before you said it. A soldier is a soldier.'], meh: 'That is as may be. It is not what troubles me.', no: 'I buried my wife this year, I have a houseful of lawyers, and my jaw is on fire. Do not be witty at me, sir.',
    win: ['Pennsylvania will vote for one state, one vote. Mr. Morris will come with me. Now let me lie down.'], lose: ['Enough. I am too ill for this, and you have not helped. Close the door behind you. Quietly.'],
    remind: '“The cloves, General. You said you were obliged.”', owes: 'I can feel my own face again, and I owe that to you. Speak. I shall hear you out to the end.',
    floor: 'Mr. President, Pennsylvania has many people and one vote. I should like to be told why that is just.' },
  schase: { short: 'Mr. Chase', state: 'Maryland', quest: 'coat', likes: 'wit', hates: 'proof', bio: 'A big, loud lawyer from Annapolis who signed the Declaration and enjoys an argument more than winning one.',
    tell: 'Make Mr. Chase laugh and he is yours for the afternoon. Wave papers at him and he will tell you where to file them.',
    open: ['Come in! Do not mind the shirt. A man is the same man without his coat, only colder.', 'This letter, now. If it is true, the small states are a nest of traitors and should have no vote at all. If it is false, somebody has gone to a deal of trouble. Either way I am enjoying myself.', 'Convince me. Be quick, and for God’s sake be interesting.'],
    yes: ['Ha! That is good. I shall steal it and say it was mine.', 'Ha! Stop, stop, the seam is going again. You win, sir. A man who can make me laugh in this town is telling the truth.'], meh: 'True enough. Dull, but true enough.', no: 'Papers! Everybody in this town has papers. I can have papers drawn up by supper to prove you are a Dutchman. Put them away.',
    win: ['Maryland votes for one state, one vote. And I shall tell the house so at the top of my voice, coat or no coat.'], lose: ['You are boring me, sir, and I do not forgive it. Off you go. Mind the pins.'],
    remind: '“Your buttons, Mr. Chase. All three.”', owes: 'They do not match, and I am the handsomest man in Congress regardless. I owe you a hearing. A long one. Proceed!',
    floor: 'Mr. President! Maryland is bored. Will nobody say something worth the candle?' },
  penn: { short: 'Mr. Penn', state: 'North Carolina', quest: 'wig', likes: 'wit', hates: 'principle', bio: 'A North Carolina lawyer. His colleague Mr. Harnett is for one vote each, and Penn is not. If Penn cannot be turned, the state splits and casts no vote.',
    tell: 'Mr. Penn has made up his mind and enjoys saying so. Lecture him and he digs in. But he cannot resist a man who is amusing.',
    open: ['If Mr. Harnett sent you, you may tell him no.', 'I think numbers should count. I thought so before any letter, and the letter has not hurt my case. North Carolina is not Rhode Island, and I do not see why she should be counted as if she were.', 'You may try. Others have.'],
    yes: ['…That was nearly funny. Do not tell Harnett I smiled.', 'Oh, very well. Very well! A man cannot hold a grudge and laugh in the same breath.'], meh: 'I have heard that one. From Harnett. Twice a day.', no: 'I have been preached at by Mr. Harnett since Baltimore. I will not be preached at by the mail.',
    win: ['North Carolina will vote aye, and Mr. Harnett will think he did it. Let him.'], lose: ['No. And now it is no twice. Harnett may vote how he pleases. I shall cancel him.'],
    remind: '“Your wig, sir. I chased a pig for it.”', owes: 'So you did, and it is the only kindness anybody has shown me in this town. I owe you a fair hearing, and you shall have it.',
    floor: 'Mr. President, North Carolina is of two minds, and I am the stubborn one.' },
  heyward: { short: 'Mr. Heyward', state: 'South Carolina', quest: 'bed', likes: 'proof', hates: 'bargain', bio: 'A young planter and judge from South Carolina. Mr. Laurens is for one vote each and Mr. Middleton is against, so Heyward decides.',
    tell: 'Mr. Heyward sat as a judge at home. He wants to see the thing proved. Try to trade with him and he hears a bribe.',
    open: ['Mind the grey. He bites.', 'Mr. Laurens says aye and Mr. Middleton says no, and both of them say it to me, at length. I should like to vote aye. But I will not vote on a rumour, and this letter is the only thing anybody talks of.', 'Is it true, or is it not?'],
    yes: ['That is something a court would hear. Go on.', 'Then it is a forgery, and the case falls. I am satisfied.'], meh: 'A fair point. It is not proof.', no: 'An arrangement? I have sent men to gaol for arrangements. Do not offer me another.',
    win: ['South Carolina votes aye. Mr. Middleton may dissent as loudly as he likes. He usually does.'], lose: ['I have heard nothing that would stand up before a jury. I shall vote with Mr. Middleton. Good day to you.'],
    remind: '“The Widow Spengler’s spare room, sir.”', owes: 'A bed with corners, and nobody leaning on me. I am in your debt, and I know it. Tell me what you know.',
    floor: 'Mr. President, South Carolina would vote aye, if she could be sure that letter was false.' },
  walton: { short: 'Mr. Walton', state: 'Georgia', quest: 'hens', likes: 'bargain', hates: 'proof', bio: 'Signed the Declaration for Georgia, the smallest and poorest state in the room, and the furthest from home.',
    tell: 'Georgia has no money and a long border. Mr. Walton listens to anybody who can show what she gains. Papers confuse him, and he will not admit it.',
    open: ['Have you come about Mr. Pym? No. Nobody comes about Mr. Pym.', 'Georgia is small, so you would think I was safe for you. But the large states have let it be known that if we vote against them, we need not ask them for powder, or money, or men. And Georgia needs all three.', 'So. What does Georgia get?'],
    yes: ['Now you are talking about something Georgia can spend.', 'Then we do better inside a union of equals than begging at Virginia’s back door. Yes. I see it.'], meh: 'Handsomely put. It will not feed a garrison.', no: 'I have been shown a great many papers this month. I could not tell you which were true, and nor could the men who showed them. Take it away.',
    win: ['Georgia votes for one state, one vote. And if Virginia keeps her powder, I shall say so in the Journal.'], lose: ['You have nothing for Georgia. Then Georgia must look after herself. Good day.'],
    remind: '“Mr. Pym is out, sir. All five hens are home.”', owes: 'He is, and he has already lost my inkwell. I owe you for it all the same. Go on, I am well disposed.',
    floor: 'Mr. President, Georgia asks what she gains by this. Plainly, if you please.' },
};
