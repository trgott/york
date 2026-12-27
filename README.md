# York

A time-travel game about York, Pennsylvania. You push open the door of the Golden Plough Tavern in 2026 as lightning strikes, and find yourself on an empty lot in 1741. You help build the town on its real street grid, the years slipping past each time you sleep, and your last job is getting home.

The time travel is invented. The buildings, streets, dates and most of the people are real, and every finished job says which is which.

Created by Gottsch Digital LLC. Version 1.4.1. © 2026 Gottsch Digital LLC. All rights reserved. Version history is in `CHANGELOG.md`; the version number lives at the top of `js/build.js` and in the `?v=` on every file in `index.html` (change both together, or browsers will mix old and new files) and shows on the title screen's About page.

## The game

York from 1741 to 1766: a grid of streets staked out in the woods, and you with a horse, a wagon and four tools. Swing the axe at any tree, the pick at boulders, the shovel at the clay bank, and the hammer at the building. Walk over what you cut to pick it up (four in your arms), walk to the wagon to load it, and pull up at the lot to unload. Gallop a loaded wagon off the road or through the ford and the load slides off.

Five jobs. Four are real buildings on their real streets, each a different kind of work, and the fifth gets you home:

- **Golden Plough Tavern, 1741:** build it: stone, oak, brick you fire yourself, shingles you split.
- **Lutheran log church, 1744:** a church raising. Drive out to five farms, bring the families in by wagon, and the walls rise as they arrive. A bonus for doing it quickly.
- **County Court House, 1754:** survey for George Stevenson. He names a crossing by its name today (Market, Pershing); you find it and drive the stake.
- **Friends Meeting House, 1766:** William Willis has built it. You make six benches and carry them inside onto the chalk marks.

Each later job brings a tool from the person who needs the work done: a horn that calls families to the wagon, a surveyor's chain that gives the distance to the crossing but not the way, and a saw that gets three benches from a log. Each job falls in its own season: autumn 1741, spring 1744, summer 1754, winter 1766.

Around town there are people with small troubles (a broken axle, a lost sow, a cracked oven) who appear as the town grows, and twelve curiosities lying in the grass, each with a line of real history. The journal keeps track of both.

- **The way home, 1766:** Hannah the peddler has noticed you never age. Her plan uses Benjamin Franklin's lightning rod (real: Poor Richard's Almanack for 1753): buy an iron rod, raise a mast on the Plough, and walk through the door when the storm strikes.

Years pass between jobs: the woods grow back and more houses line the streets. A finished building opens: go in by the front door to meet people, run errands for shillings, buy a beer and the news at the Plough, and buy better tools from the peddler there. The Pack button (R on a keyboard, X on Xbox, Square on PS5) lets you put down what you are carrying or take things off the wagon.

The town was written York Town or Yorktown in its first decades. The game calls it York, as people do now, so nobody takes it for Yorktown, Virginia.

The streets are York's real grid in their real order: Water (today Pershing Avenue), Beaver, George, Duke and Queen from west to east; Philadelphia, High (today Market) and King from north to south; Centre Square (today Continental Square) in the middle; Codorus Creek to the west. Blocks are compressed and not to scale.

Code: `js/build.js` (the game: jobs, people and text are tables at the top), `js/world.js` (the town map), `test/build.js` (an automated player that builds all four).

### What is true in it

From George Prowell's *History of York County* (1907), Gibson's (1886), Carter and Glossbrenner (1834) and the Golden Plough's published descriptions:

- Thomas Cookson surveyed the town in October 1741 where the Monocacy Road crossed the Codorus. 23 lots were taken that November; lot 120 went to an Eichelberger.
- A lot holder had to build a house at least 16 ft square with a brick or stone chimney within a year, and pay 7 shillings a year.
- The Golden Plough is attributed to Martin Eichelberger, about 1741, on the north-east corner of today's West Market Street and Pershing Avenue. Its ground floor is oak posts with hewn beams slotted between them; the upper floor is half-timber with brick. It was restored in 1961-64.
- The first bridge over the Codorus at High Street was built in 1743. Water Street became Pershing Avenue in 1926.

- Lutherans built York's first church, of wood, in 1744 on two Penn-granted lots on South George Street; a visiting pastor recorded baptisms from 1733. (Carter and Glossbrenner; Prowell says 1743-4.)
- The Court House was built in Centre Square from 1754 to 1756: brick on a stone foundation, about 45 ft square. William Willis supplied the stone and made and laid the brick; John Meem and Jacob Klein did the carpentry; Robert Jones hauled 7,000 shingles from Philadelphia. (County commissioners' minutes, via June Lloyd's Universal York column.) It was demolished in 1841; the replica of 1976 is at 205 West Market Street.
- The Friends Meeting House, 135 West Philadelphia Street, was built in 1766 of brick by William Willis on land Nathan Hussey deeded to trustees; it is still in use.
- Baltzer Spengler took lot 70 in November 1741 and the 1749 election was held at his unfinished public house. George Stevenson was deputy surveyor and clerk from 1749. James Smith was York's only lawyer for years (he arrived about 1750; the exact year is not settled).

Invented: the time traveller and everything about getting here and home, the rod on the Plough, the seasons each job falls in, the horn, chain and saw being handed to you, every side-quest person, and where the curiosities lie (what each one says is true). Also invented: Kasper, the church elder, the five farm families, Stevenson's re-survey and his use of modern street names, that you made the meeting house benches, Hannah the peddler, every errand, everything anyone says, and that one wagoner did all this. The look of the log church is a guess. The kiln, the outcrop and the clay bank are placed for play.

Liberties and doubts: the tavern probably began as one storey; 1741 is tradition; one source names the builder Michael; nobody has shown lot 120 is the tavern corner; the names Beaver, George, Philadelphia and King are not attested as early as 1741; where the stone and clay come from is a guess, and you may fell any tree for 'oak'; the ford before the bridge is inferred. Kasper the carpenter and all speech are invented.


A top-down action-adventure in the browser, drawn like a Game Boy Advance game. You carry the mail for Congress in York, Pennsylvania, in October 1777, and somebody is trying to wreck tomorrow's vote. You explore the town, race the smith, chase a pig, earn tools (a lantern, lockpicks), work through two cellars of levers, gates, pressure plates and locks, sneak past guards at night, and ride for the Court House with the proof. When you deliver it, the vote goes the way it really went: 10 to 1.

The box at the top left always shows the goal, your tools and the next step, and your map marks where to go. Nobody has to be argued into anything: the real delegates are characters who give you jobs and pay for help.

## The White Rose (a second game)

In `whiterose/`, reached from the title screen. York, 1926, during Prohibition. You are the White Rose, delivering to the best addresses in town; the detectives of the Thorn Detective Agency, all played by the computer, hunt you across the map until dawn.

- You move, then every detective moves. They always learn how you travelled (foot, trolley, motor cab) but only see where you are on certain moves, and whenever you make a delivery.
- A dark move hides how you travelled, and is the only way onto the rowing boat on the Codorus, which no detective can use.
- Last 24 moves without being caught. Deliveries are optional and each one gives you away.
- Every spot is numbered. A red ring is a trolley stop, a yellow ring a cab rank, a blue ring a boat landing.
- You have two double moves: two moves before the detectives get one.
- Each detective has a limited number of foot, trolley and cab tickets, shown on screen.
- Controller: LB/RB choose how to travel, stick chooses where, A goes, Y is a double move, X shows the whole map.

The board is York's real street layout, with West York, North York and the edges of the neighbouring townships: 204 real intersections. The geometry comes from OpenStreetMap (© OpenStreetMap contributors, Open Database License) and is built into `whiterose/map.js` by `tools/whiterose_map.py`.

True: the streets, creek, railroad and borough lines; Prohibition; the trolleys; the delivery landmarks and what is said about them. Invented: the White Rose, the Thorn Detective Agency and its detectives. Liberties: the map is today's streets, so some are newer than 1926 (the modern highways are left out); the trolley routes follow streets that had lines but are approximate; the cab ranks and the boat landings are placed for play.

## Play

Open `index.html` through any web server, or host the folder as a static site (GitHub Pages works as it is). To run it on your own machine:

    python3 -m http.server 8177 --bind 127.0.0.1

Then open http://localhost:8177. There is nothing to install or build. For a controller, pair or plug it in and press any button; the on-screen prompts switch to match.

| | Keyboard and mouse | Xbox | PS5 |
|---|---|---|---|
| Move | WASD | Left stick | Left stick |
| Swing the tool | Click or F | RT | R2 |
| Next tool | Q | RB | R1 |
| Use, talk, climb on the wagon | E | Y | Triangle |
| Pack and wagon | R | X | Square |
| Gallop | Shift | A | Cross |
| Call the horse | H | D-pad up | D-pad up |
| Map | M | View | Touchpad |
| Journal | J | D-pad down | D-pad down |

Progress is saved in the browser it is played in.

The game counts plays anonymously with TelemetryDeck (`js/stats.js`): game opened, new game, each job finished, and the ending, with the version number. No names or cookies. A copy run on `localhost` marks its signals as tests.

## Files

- `js/build.js`: the game. Jobs, people and all text are tables at the top.
- `js/world.js`, `js/pixel.js`, `js/rooms.js`: the town map, the drawing, and the interiors.
- `js/rpg.js`, `js/game.js`, `js/input.js`, `js/audio.js`, `js/ui.js`: movement, the horse and wagon, controls, sound and menus.
- The other files in `js/` are left from earlier versions of the game. The game still loads them and parts of the engine lean on them, but nothing in them can be reached in play.
- `test/build.js`: an automated player that works through all four jobs.
