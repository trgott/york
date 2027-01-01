# Versions

The White Rose, by Gottsch Digital LLC. Versions up to 1.4.1 also held the builder game York, which was removed in 1.5.0 and is kept in the git history at tag v1.4.1.

## 1.26.4 (1 January 2027)

- The move counter names the move being waited for. While the White Rose had yet to move it showed the number of moves finished, so on her 21st move it read "move 20 of 24". The clock is unchanged.

## 1.26.3 (31 December 2026)

- The five spots 1.26.2 drew half way between two corners are put right properly. Two walks still met some 40 m short of each, so from 75 the line seemed to run through to 173. No other road leads into any of the five, so at each one walk comes off, the one no bus or trolley runs on where there is a choice: 27 to 75, 23 to 24, 39 to 69, 42 to 45 and 58 to 59. Each spot is drawn back on a corner of its own, and no spot is drawn half way any more.
- With the walk from 23 gone, nothing meets the walk from 84 at 24, so that walk goes plainly down Sherman Street again; only the walk from 47 to 46 still goes by another road.
- The builder mends the bus stops it starts from when they cannot be laid as lines, and a street with a walk taken off still counts as whole when stops are picked along it.
- 186 spots, 316 walks, 53 bus stops, 75 rides, 13 trolley stops. The bus lines are laid afresh and run differently in places. The computer's White Rose escapes about 49% against three, 37% against four and 24% against five.

## 1.26.2 (31 December 2026)

- No line looks as if it runs past a spot. Some twenty spots stood for two corners a block apart and were drawn on one of them; walks that came in by the other met a block from the spot, so the line from 74 seemed to run on to 3, and the line from 47 on to 124, when neither move could be made. Each is now put right the plainest way that works:
  - Ten spots are drawn on the corner their walks meet at, and five half way between two corners under 90 m apart.
  - At two spots a walk goes by another road. The builder now knows every street in the map data, not only the board's own, so the walk from 84 to 24 turns off Sherman Street and comes in to 24 from the north, and the walk from 47 comes in to 46 by the side streets. A walk sent round may not use a road another walk is on, nor pass another spot's corner, nor be much over half as long again.
  - At five spots no other road leads in, and one of the walks that met at the corner comes off: 4 to 74, 7 to 113, 40 to 69, 67 to 116, and 90 to 16 and to 55. Every spot still has two ways out or more.
  - One corner gets a spot of its own, 186, a block from Irving and Pine (164): the trolley's eastern belt runs along the walks there, so none could come off.
- A test now fails if two walks into a spot meet more than 50 m from where it is drawn, or if two walks out of a spot share a road. The round-the-corner walks of 1.21.6 are gone, builder and all.
- 186 spots, 321 walks, 56 bus stops, 81 rides, 13 trolley stops. The computer's White Rose escapes about 50% against three, 38% against four and 22% against five.

## 1.25.2 (31 December 2026)

- No walk runs past another spot. From 74 you could walk to 4 or straight on to 3 along the same line, and the two could not be told apart; there were 24 walks like it across the board. Each is gone: the spot in between is a stop on the way, so from 74 it is 4, then 3. A new test fails if two walks out of one spot share a road.
- The bus lines are fitted to the new walks: 54 bus stops, 76 rides, eight squares. The computer's White Rose escapes about 50% against three, 38% against four and 24% against five.

## 1.25.1 (31 December 2026)

- A couple more squares in the bus lines: rings of four stops joined by four rides, which give the White Rose a way round a detective and the detectives a way to close from two sides. While the lines go down, a ride that closes a ring is three times taken ahead of a shorter one that does not. Nine rings now, up from seven, with 57 bus stops and 81 rides.
- The computer's White Rose escapes about 51% against three, 35% against four and 22% against five.

## 1.25.0 (31 December 2026)

- A bus into town from the south. After the last rebuild the stops south of Penn Park were a long way from downtown by bus: George and Boundary to Continental Square, one trolley ride, took nine bus rides. Now Boundary and Maple (107) is a stop, with a ride past Penn Park to College and Pershing (146), which rides on to King Street; and one long block to George and Boundary (67), the only bus ride on the board that is a single walk. George and Boundary to the Square is three rides.
- Boundary and Maple is drawn at the corner most of its walks come in by, so they no longer share a road into it.
- The bus lines hang together. The builder now mends them: while two stops with a free road between them are four rides or more apart, the pair furthest apart gets a line. A new test fails if two stops under 900 m apart are five rides or more from each other; on 1.24.1 that was 37 pairs, now none.
- The King Street bus runs on from Pershing Avenue over the creek to Market and Penn (123), and the Penn Street bridge has its bus again, College and Hartley (135) to Kings Mill and Penn (133). Both are laid by hand. No ride is longer than four walks.
- Now 53 bus stops and 76 rides. The computer's White Rose escapes about 48% against three, 32% against four and 20% against five.

## 1.24.1 (31 December 2026)

- No two blue lines share a road, for good. Buses had begun using the new round-the-corner walks, which run along roads other walks use too, so by 58 and 107 two lines lay on top of each other and three seemed to meet at one corner. Buses now keep off those walks, and a new test traces every ride along its roads and fails if any stretch lies on another's.
- A stop put in by hand never has another stop next door: with 135 a stop, 134 is a plain corner and the stop over the bridge is 133.
- Now 58 bus stops and 79 rides. The kayak row from 30 to 58 is three moves by land, not four, since a bus now crosses close by. The computer's White Rose escapes about 51% against three, 35% against four and 26% against five.

## 1.24.0 (31 December 2026)

- Two easier ways over the creek by bus, both put in by hand. A King Street bus runs from Duke Street (155) to Pershing Avenue (154): downtown east of the creek had one way west by bus, through Continental Square and Central Market, and took three rides to cross water a few blocks away; now it takes two. And College and Hartley (135) is a bus stop, so the bank by Bantz Park has a stop at all, with rides to 29, to 37 and over the Penn Street bridge to 133. The rest of the bus lines are fitted round these: 59 stops, 84 rides.
- With the better crossings the detectives close in a little more easily: the computer's White Rose escapes about 48% against three, 31% against four and 22% against five.

## 1.23.1 (31 December 2026)

- The computer's White Rose no longer dithers. She used to go straight back to the spot she had just left on about one move in six, shuttling between two or three spots while the detectives closed in. Now doubling back costs her, and she prefers to travel in a way that leaves the detectives more spots to search. She doubles back about half as often, and escapes a little more: about 53% against three detectives, 37% against four, 25% against five.
- Round a table needs at least two people. With one it was the same as playing alone, so the setup will not let the last-but-one person be handed to the computer, and says why.

## 1.23.0 (31 December 2026)

- Round a table takes computer players. After choosing how many detectives, a new screen asks who plays: the White Rose and each detective can be a person or the computer, as long as one detective is a person. So people and the computer can hunt a person's White Rose together, or everyone at the table can hunt the computer's. With the computer as the White Rose there is no curtain, and no roses to leave.

## 1.22.2 (31 December 2026)

- A phone on its side works. On a wide, short screen the boxes used to pile on top of each other and hide the map. Now the clock and the detectives sit in the top corners as strips that open on a tap, the travel box is a low band along the bottom, and the menus use the width, with their choices two abreast. This holds for every way to play, round a table included.

## 1.22.1 (31 December 2026)

- Round a table asks again for the screen to stay awake on any tap, if the browser refused or dropped it.
- Round a table has no purple haze: the option is gone from its setup, and the haze stays off there even if it is switched on for the other ways to play.

## 1.22.0 (31 December 2026)

- Round a table: a new way to play, for two to six people sharing one phone or tablet, with no computer players. The board lies flat and shows what the detectives know, and they move in the open. On her move a curtain asks for the board to be handed to the White Rose; she taps to see her own view and moves, a double move included, and the board hides itself the moment she has moved. Sightings, roses and catches are worked out by the game. The screen is kept awake where the browser allows.

## 1.21.6 (31 December 2026)

- If two walks meet on the board, you can turn from one to the other. Where a spot stands for two corners a short way apart, walks coming in by the far corner met there on the board without being joined: 84 and 8 both ran to the corner west of 24, but you could not walk from 84 to 8. There were 26 such pairs, and each now has a walk of its own along the roads through that corner. The bus lines are laid again on the new walks: 57 stops, 81 rides.

## 1.21.5 (31 December 2026)

- No blue line runs past a stop any more. A spot can stand for two corners a short way apart, and two bus lines coming in by the far corner were drawn along the same road for the last stretch, so they looked like one line that skipped the stop: 85 seemed to run straight to 68, when both rides really ended at 24. The bus lines are laid again so that only one line uses each such stretch, and the test now fails if two ever do. Still 57 bus stops; 79 rides.

## 1.21.4 (31 December 2026)

- The purple haze no longer goes missing. It was hidden whenever only one spot was left, which is on every move she is seen and, worse, whenever the detectives' moves had ruled out every spot but one. Now the halo shows on that one spot too.

## 1.21.3 (30 December 2026)

- A detective who can move must move. The computer's detectives used to be allowed to stand still when they judged it best, for instance on a trolley stop with no trolley passes left. Now one stands still only when no pass she holds leads to a free spot.

## 1.21.2 (30 December 2026)

- The kayak is worth its dark move. There are four landings, not five, and three long rows of about 900 to 1,000 metres down the creek: 30 to 58, 58 to 131, 131 to 102. Each row lands you four or five moves away by land. Before, two of the rows were barely 330 metres, and one (56 to 154) was matched by a single bus ride.

## 1.21.1 (29 December 2026)

- Playing the detectives, it is plain whose move it is: the move box says "D3 to move" (in the small box too), and the other detectives fade back on the board until their turn.

## 1.21.0 (29 December 2026)

- Shorter bus hops. More stops went in, each two walks from the stops around it, so a bus ride now takes you two or three spots along and never further: 62 rides of two walks and 21 of three. Before, some ran four.
- More junctions. Stops were shifted a corner over to where roads cross, so their lines stop getting in each other's way: 39 stops now have three lines or more (was 25), and 12 of those have four or five (was 3).
- 57 bus stops (was 46) and 83 rides (was 60). Every stop has at least two rides, no ride is shorter than two walks, and blue lines still meet only at stops.
- Balance: the computer White Rose escapes about 49% against three detectives, 31% against four and 19% against five; about 23% and 10% against the sharp four and five.

## 1.20.0 (29 December 2026)

- The bus lines are laid out afresh, as on a board: every blue line runs from one stop to another and touches no other line on the way. Lines never meet, fork or cross at a plain spot, so each line you see leaving a stop is a ride you can take, and there is nothing else to work out. The rides that wound through several junctions (95 to 102, 102 to 49) are gone.
- 46 bus stops (was 52) and 60 rides (was 134). Every stop has two, three or four rides. Six stops that fewer than two lines could reach went back to plain spots. No part of town is more than two walks from a bus.
- A bus and a trolley may run between the same two stops by different roads.
- The test checks that no plain spot is on two bus lines.
- The trolley closes its loop round the south-west: from George and Country Club (148) through York College to Grantley and Jackson (33), and on by Richland Avenue and Belvidere to Market and Belvidere (27). 33 is the thirteenth trolley stop.
- Balance: the computer White Rose escapes about 51% against three detectives, 31% against four and 18% against five; about 24% and 11% against the sharp four and five.

## 1.19.5 (28 December 2026)

- Bus and trolley lines turn a corner cleanly. Where a line changed from one side of its road to the other at a turn, it used to overshoot and leave a small hook; now the two stretches meet in one square corner.

## 1.19.4 (28 December 2026)

- Fixed: about one five-detective chase in 33,000 could not start, because the detectives' draw left the White Rose no spot four moves from them all. Now the detectives draw again whenever she would have fewer than 20 spots to start on, which also ends the starts where they as good as knew where she was.
- The lines of the moves on offer run under the spots, not across them, so a plain spot never looks like a bus stop. A ride's highlight lies on its own blue or red line, never beside it as a second line.
- The faded rose at the spot where she was last seen is drawn over the spot again.
- Fixed: 14 bus rides were drawn with a straight cut through the blocks where the line skipped a corner. Every ride now goes corner by corner along its roads. That showed 23 more pairs of stops joined by a blue line with no stop between, and each is now a ride: 134 rides, the same 52 stops.
- The computer players score each move once. They used to roll fresh luck every time two moves were compared, so a move could beat another and then lose to it.
- The test now checks the lines: no bus ride passes a stop, no stop is the end of a line, every ride keeps to the roads, and every pair of stops joined along the blue lines is a ride.
- The map builder names the corner each hand-placed fix belongs to and stops if a rebuild would move it.
- The board is drawn at half rate while nothing is moving. A new share picture.
- Balance after all this: the computer White Rose escapes about 42% against three detectives, 26% against four and 14% against five; about 17% and 8% against the sharp four and five.

## 1.19.3 (28 December 2026)

- Fixed: the lines of the moves on offer ran across the spot numbers and hid them. The numbers are drawn again on top.

## 1.19.2 (28 December 2026)

- Every spot stands on a real corner. A spot made from several corners used to sit in the gap between them, so a walk seemed to stop in the middle of a block; 26 spots moved, College and Pine among them. Each now stands on the corner of the two streets it is named for.
- A walk or a ride no longer sets off the wrong way from a spot and comes back.
- Nothing else changed: the same numbers, names, walks, bus stops and rides as before.

## 1.19.1 (28 December 2026)

- Fixed: where blue lines met at a corner with no stop, a bus could only carry on one way. From Jackson and Pershing, for one, the bus went up George Street to Boundary but not down it to Country Club. Now every stop has a ride to every stop that can be reached along the blue lines past plain corners, as How to play always said. 46 rides added, 111 in all; the lines on the board are the same.
- With buses this much handier the detectives catch her more often, so the sharp detectives were eased to match: the computer White Rose escapes about 48% against three, 32% against four and 19% against five, and about 21% and 11% against the sharp four and five.

## 1.19.0 (28 December 2026)

- Four and five detectives are much harder to slip when you play the White Rose. They now think a move ahead: each weighs where she could be after her next move, how many such spots there are and how far the team is from them. Against them the computer White Rose escapes about 24% of the time from four and 12% from five, where it was 43% and 30%.
- Three detectives play as before, and the menu says which is which.
- The computer detectives who help you when you play the detectives are unchanged.

## 1.18.1 (28 December 2026)

- The three sizes of chase are named for the new story: A small bet, The Courier's bet, Double or nothing. "Lancaster joins in" made no sense once Lancaster was behind every chase.

## 1.18.0 (28 December 2026)

- A new story. For years somebody has left white roses on York's doorsteps and nobody knows who. A Lancaster newspaper has bet it can unmask her before midnight and has hired the Thorn Detective Agency; the town is on her side. The festival game and its phone app are gone from the text.
- She is now "spotted" where her phone used to ping: somebody rings the newspaper's tip line. A dark move is "by the back ways" where it was "phone off".
- The trolley is the White Rose Trolley, a visitors' loop, and no longer old streetcars run for one night. It is still made up, and About says so.
- The end of a chase says who won the bet.
- No rule has changed.

## 1.17.0 (28 December 2026)

- No more walks that barely go anywhere. Corners within about 130 m of each other are now one spot, so the shortest walk is about 130 m where it was 31 m. Renumbered.
- A bus or trolley line no longer drives out to a spot it only passes and turns round; it cuts straight across the corner. Seven rides were drawn that way.
- Two bus rides that share a road are drawn as one line, not two side by side.
- A walk through the fairgrounds and one through Memorial Park: a single spot in each, joined to a corner on either side. And a walk across Penn Park, from the Penn Park spot to Beaver and College. 185 spots in all, down from 207, and 52 bus stops.
- A bus from Grantley and Jackson through York College to College and Penn, so that stop is no longer the end of a line. Another from Newberry and Springettsbury to the trolley at George and Country Club, for the same reason.
- The west end has one stop for bus and trolley, at Adams and Carlisle, in place of the two at Carlisle Road and at Market and Adams where the bus lines just ended. The trolley loops out Market Street and back by Carlisle Avenue and Belvidere. 12 trolley stops. The walk along Kings Mill Road between Kings Mill and Penn and Grantley and Jackson is gone.
- The computer detectives are re-tuned for the smaller board.

## 1.16.1 (28 December 2026)

- Bus stops read the way they play. A bus now calls at every stop on its line: before, six rides ran through a stop without stopping, which made neighbouring stops look like a one-stop ride. Four more stops are taken out where two sat next door on the same line. 58 bus stops, down from 62.

## 1.16.0 (28 December 2026)

- Phones and tablets. Tap a spot to choose it and tap again to go, drag to look around, pinch to zoom. On a narrow screen the boxes pack down to strips that open on a tap, and a new Map button shows the whole board.

## 1.15.1 (28 December 2026)

- A bus ride is now a real ride. Buses run through six downtown stops, so no hop is shorter than about 450 m, where before fourteen were under 400 m. Two short hops are left (364 m and 408 m) where skipping a stop would have cut a line. 62 bus stops, down from 68; the spot numbers are unchanged.

## 1.15.0 (27 December 2026)

- Colour under the board. Parks, woods, cemeteries and ponds are drawn as their real shapes, with York College, Penn State York, the hospitals and the fairgrounds each in a pale tint of their own. Every borough and township has its own shade of ground, and downtown is a touch warmer. None of it changes the game.
- The White Rose pulses: rings spread out from her so she is easy to find on the board.
- More to learn from the roses: 43 facts, up from 14, each checked against a source. A rose left close to a landmark tells that landmark's fact; elsewhere the general facts take turns, starting from a different one each visit. The Prohibition fact is gone.

## 1.14.0 (27 December 2026)

- A smaller board: 207 spots, down from 246. In the close grid of the west end only every other street is used; West, Madison, Linden, Poplar, Pearl and Salem are left off. Renumbered.
- The travel box at the bottom and the box at the top left shrink to a one-line strip when you are not using them, and open when you point at them or press a key or a controller button.
- The detectives box loses its small print; a ? beside its title shows it when wanted. The map credit moves to the corner of the screen.
- The gold flags are always all placed, on a board of any size.
- The computer detectives are re-tuned for the smaller board.

## 1.13.0 (27 December 2026)

- The view follows each detective the computer moves, one at a time, so you can see where each goes.
- Look back over the chase: from the end screen, step through every move, hers and the detectives', one at a time, with nothing hidden and her route drawn in gold.
- When the White Rose is off the screen she gets a marker and arrow at the edge, as the detectives do.
- You can leave a chase: Esc, the Menu button, or Start on a controller.
- The detectives' draw: they start five moves apart where the draw allows, otherwise four or three. Before, a draw that could not manage five let them start side by side (one game in nine with five detectives).
- Messages and controller zoom keep the same speed on 120 Hz screens.
- Browser shortcuts with Cmd, Ctrl or Alt are left alone, so page zoom works again.
- A click on the spot you last chose no longer moves at once on a later turn.
- How to play describes the haze as the option it now is. Penn Market was listed twice.
- A picture for shared links.
- In the repo: the map data and the balance simulator now live in `tools/`, with a test that plays 1,800 games against the rules. The computer detectives are re-tuned from 2,000 games a setting.

## 1.12.3 (27 December 2026)

- No more white lines that leave a spot and stop. The bigger streets under the board were drawn white for their whole length, so they looked like walks running on past the last spot. Every street is now plain ground, and only the board's own walks are white.
- A street that jogs a few yards sideways at a corner is one street again. Four walks appear: Market and Albemarle to Albemarle and Philadelphia, Penn and Philadelphia to North and Penn, Boundary and Maple to George and Maple, Hill and Irving to Albemarle and Irving. 71 bus stops.

## 1.12.2 (27 December 2026)

- Pershing Avenue no longer stops at King Street: it runs on through Market Street to Philadelphia Street. The map data marks old rail track in that street, and the builder had taken it for a railway.
- You can walk through Farquhar Park, which is now in its right place between Penn and Newberry streets. 246 spots, renumbered.

## 1.12.1 (27 December 2026)

- The haze shows again: a purple halo round every spot the White Rose could be on. It had been drawn smaller than the spot, so the spot hid it.
- The haze is now an option on both menus, and starts switched off.
- For search engines: a description, sharing tags, game details in the page, a sitemap, and a short text for readers without JavaScript.

## 1.12.0 (27 December 2026)

- Eleven more real cross streets are on the board (Fulton, Charles, Franklin, Girard, Courtland, Hoke, Pearl, Harrison and Elm streets, Irving Road, Atlantic Avenue), so the very long walks in the east and west ends are broken up. 243 spots, renumbered.
- Buses reach every part of town: no spot is more than two walks from a bus stop. A line that touched no other line is joined on, and a line never ends by doubling back along its own road.
- A spot now sits in the middle of the corners it stands for, and each walk is drawn to the real corner, so lines stay on their road.
- Penn Park is in its right place. Penn Market is on the map.
- The computer detectives are tuned for the bigger board.

## 1.11.1 (27 December 2026)

- A bus ride now always takes you further than a walk: no two bus stops are next door on foot, so every ride passes at least one corner. Bus stops went from 68 to 45.
- No bus ride is left much longer than a trolley ride; the longest ones got a stop in the middle.

## 1.11.0 (27 December 2026)

- Every line now follows its real road instead of cutting straight across.
- Trolley: the too-short hop by Continental Square is gone, and some of the outer ends are joined round the edge of town (west, north-west and east), on streets of their own. Not a full ring.
- Bus: no line just ends; each last stop carries on by road to a stop on another line.
- The detectives draw their starting spots from the bus stops, and the computer detectives spread out to cover the spots the White Rose could be on.

## 1.10.0 (27 December 2026)

- You can walk through York College (five spots) and Penn State York (two), placed on their real footpaths, with bus stops at the campus edges: George and Country Club and Kings Mill and Richland for York College, Albemarle and Rathton and Broad and Rathton for Penn State York.

## 1.9.2 (27 December 2026)

- Bus hops shortened: a bus line now stops at a corner in between wherever two stops were more than 700 m apart, so a bus ride sits between a walk and a trolley ride (averages about 250 m, 470 m and 1 km).
- Dead ends fixed properly: a link that only doubled the road already there no longer counts. The 11th Avenue spur and two other stubs are off the board (198 spots).

## 1.9.1 (27 December 2026)

- No dead ends: every spot now has at least two ways out on foot. Four short street links added, and one stranded spot at the edge of the map removed (203 spots).

## 1.9.0 (27 December 2026)

- Roses are now a trade: each rose you leave earns one more dark move, at the price of being seen there. Roses are an option on the White Rose setup screen, on by default.

## 1.8.0 (27 December 2026)

- Bus and trolley routes rebuilt to nest like a board: every trolley stop is a bus stop and every bus stop a foot spot. Four trolley lines along Market, George, Carlisle Avenue and Queen, with long hops; bus lines along the main streets with a stop every few blocks.
- Leaving a rose is explained on screen: flags are labelled, and the count says how.

## 1.7.0 (27 December 2026)

- Play either side: be the White Rose, or be the detectives against a computer White Rose. As the detectives, choose three, four or five, and which of them you move yourself; the computer moves the rest.
- A travel ledger of 24 squares: how the White Rose went on each move, and her spot on the moves she is seen.

## 1.6.1 (27 December 2026)

- The pursuers are detectives again: festival volunteers playing the Thorn Detective Agency.
- Detectives are easier to find: each has her own colour, a pin with a pulsing ring over her spot, an arrow at the edge of the screen when she is off it, and her distance from you in the panel.

## 1.6.0 (27 December 2026)

- A new story to fit the map: The White Rose Chase, a festival game of tag across present-day York. Detectives become chasers, tickets become passes, sightings become phone pings, deliveries become white roses left at landmarks, and the boat is a kayak. The heritage trolleys are invented and say so.

## 1.5.1 (27 December 2026)

- Keyboard and mouse are a complete way to play: click any spot you can reach by any ticket to choose it, click again to go. The hints switch between keyboard, mouse and controller as you use them.

## 1.5.0 (27 December 2026)

- The White Rose is now the only game on the site. The builder game York is removed.
- Every night starts with a shuffle: you and each detective draw a random starting spot.
- Tickets: foot, bus and trolley. Each detective starts with 10, 8 and 4; you start with 4, 3 and 3 and are handed every ticket a detective spends. One dark ticket for each detective, two double moves.
- Foot is white, bus is blue, trolley is red. Each spot is a pie with a slice for every way out of it, and every connection is drawn from stop to stop in its colour.
- Only five boat landings, each a long row from the next.
- Zoom with the triggers, look around with the right stick (or mouse wheel and drag).
- Landmarks drawn on the map where they really stand.

## 1.4.1 (27 December 2026)

The White Rose:
- Every spot numbered, with coloured rings for trolley stops, cab ranks and boat landings, and a legend.
- A travel bar: choose how to travel, then where. Built for a controller.
- Double moves, and limited tickets for each detective, shown in a panel.
- A wider creek, with the boat route drawn along it.

## 1.4.0 (27 December 2026)

- A second game on the title screen: The White Rose. Outrun five computer detectives across York's real street map in 1926, with dark moves and a boat on the Codorus.

## 1.3.0 (26 December 2026)

- Anonymous play counts through TelemetryDeck: opened, new game, each job finished, the ending. Stated on the About page.

## 1.2.4 (26 December 2026)

- The way home shows as a checklist: rod, mast timber, chain, raise, door. Pegging the chain is now a step you do yourself with the chain.
- Fixed: every person showed a yellow mark, whether or not they had anything for you.

## 1.2.3 (25 December 2026)

- Church raising: each family now walks from the farm to the wagon, rides in it as people you can see, and climbs down at the church lot.

## 1.2.2 (25 December 2026)

- Every file is now loaded with the version number, so a browser that has played before always gets the new files together. This fixes the name screen showing as one long list.
- The name box stays in view while you pick letters.

## 1.2.1 (25 December 2026)

- A letter grid on the name screen, so a name can be entered with a controller.

## 1.2.0 (25 December 2026)

- You are now a time traveller from 2026. A new opening: the storm, the door of the Golden Plough, and 1741.
- People notice: Eichelberger remarks on your clothes, Stevenson on your street names, Hannah on the fact that you never age.
- A fifth and last job, the way home: an iron rod, a mast on the Plough, Franklin's lightning rod, and the door in a thunderstorm.
- An ending back in 2026, with what still stands today.

## 1.1.0 (25 December 2026)

- Each job has its own season, seen on the ground and trees: autumn, spring, summer, winter.
- Three new tools, each handed over at the start of a later job: horn, surveyor's chain, saw.
- Six side quests, met by chance as the town grows.
- Twelve curiosities to find, each with a note of real history.

## 1.0.0 (25 December 2026)

First public version.

- York in 1741 on its real street grid, with today's street names shown as you walk.
- Four jobs: build the Golden Plough Tavern (1741), fetch families for the Lutheran church raising (1744), survey crossings for the Court House (1754), and make and set the benches for the Friends Meeting House (1766).
- Four tools you swing: axe, pick, shovel, hammer. A wagon that spills if driven hard.
- Finished buildings can be entered: people to meet, errands, a peddler's shop, beer and the news.
- Pack and wagon menu to put things down.
- You choose your name, and people use it.
- Keyboard and mouse, Xbox and PS5 controllers.
