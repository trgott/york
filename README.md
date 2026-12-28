# The White Rose Chase

A hidden-movement chase across present-day York, Pennsylvania. Once a year the White Rose City plays tag with itself: one player is the White Rose, and the detectives of the Thorn Detective Agency are trying to land on her spot before midnight. If she lasts 24 moves she wins. You can play either side; the computer plays the other. For one night the old trolleys run again.

Created by Gottsch Digital LLC. Version 1.16.1. © 2026 Gottsch Digital LLC. All rights reserved. Version history is in `CHANGELOG.md`. The version number lives in `data-v` on the `<html>` tag of `index.html` and in the `?v=` on every script there; change them together.

## Two ways to play

- **Be the White Rose.** The computer plays three, four or five detectives.
- **Be the detectives.** Choose three, four or five, and which of them you move yourself (all of them, or as few as one); the computer moves the rest and plays the White Rose. You never see her. A travel ledger shows how she went on each move and the spot she was seen at on moves 3, 8, 13, 18 and 24.

## Rules

- 207 numbered spots on York's real street map. Every chase starts with a shuffle: you and each detective draw a random starting spot.
- The three ways about nest, as on a board: all 207 spots can be walked, 58 are also bus stops, and 13 of those are also trolley stops, on lines along Market, George and Carlisle Avenue with a few stretches round the edge of town. Every line is drawn along its real road, and no bus line stops dead: each carries on to another stop. A bus ride always takes you at least two walks along, and a trolley ride further still.
- Three ways about, each costing a pass: **foot** (white) to the next spot, **bus** (blue) along the main streets, **trolley** (red) between a few stops far apart. Each spot is a pie with a slice for every way out of it.
- Each detective starts with 10 foot, 8 bus and 4 trolley passes. You start with 4, 3 and 3, and are handed every pass a detective spends.
- The detectives learn how you travelled each move, and the festival app pings exactly where you are on moves 3, 8, 13, 18 and 24.
- **Dark moves**, one for each detective, hide how you travelled and are the only way onto the kayak on the Codorus Creek, between five landings, where no detective can follow.
- **Double moves**, two a night: two moves before the detectives get one.
- When a chase ends you can look back over it move by move, with the White Rose's whole route shown.
- Roses (an option, on by default): leaving a white rose at a gold flag gives your position away but earns one more dark move, and tells a true fact about York. Switch roses off on the setup screen for a pure chase.

## Controls

Controller: LB/RB how to travel, stick or D-pad where to, A go, Y double move, X whole map, LT/RT zoom, right stick look around. Keyboard: 1 to 4, arrows, Enter, T, M, minus and plus, I J K L, Esc to leave a chase. Mouse alone also works: click any spot you can reach to choose it, click again to go; wheel zooms, drag looks around.

## True and invented

True: the streets, creek, railroad, borough lines and landmarks, drawn from OpenStreetMap (© OpenStreetMap contributors, ODbL), and every fact told when a rose is left. Invented: the chase, the Thorn Detective Agency and everyone in it. York's last streetcar ran in 1939; the trolleys and their route are made up, and the bus routes are a guess.

The rose facts were checked against Pennsylvania historical markers, the York County History Center, the City of York, the National Park Service, the Pennsylvania Game Commission, the colleges' and companies' own histories, and Wikipedia. Where sources differ the fact is worded loosely ("thought to be", "usually dated", "about").

## Files

`index.html`, `app.js` (screen and controls), `rules.js` (rules and detectives, runs without a browser), `map.js` (generated), `stats.js` (anonymous play counts to TelemetryDeck), `fonts/`, `share.png` (the picture shown with a shared link), `sitemap.xml`.

## Tools

- `python3 tools/whiterose_map.py` rebuilds `map.js` from the OpenStreetMap extracts in `tools/data/` (streets, the two campuses, Farquhar Park, and the parks, grounds and water drawn in colour; fetched from the Overpass API, © OpenStreetMap contributors, ODbL).
- `node tools/test.js` plays 1,800 whole games and fails if a draw or a move ever breaks a rule, or the board has a dead end, an unreachable spot or a bus line that just ends. Run it after any change to the rules or the map.
- `node tools/sim.js` measures the balance: how often the computer White Rose escapes the computer detectives. It stands at about 58% against three, 40% against four and 28% against five.

The earlier builder game, York, is in the git history at tag `v1.4.1`.
