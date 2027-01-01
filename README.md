# The White Rose Chase

A hidden-movement chase across present-day York, Pennsylvania. For years somebody has left white roses on York's doorsteps and nobody knows who. A Lancaster newspaper, the Red Rose Courier, has bet that it can unmask the White Rose before midnight, and has hired the Thorn Detective Agency to land on her spot. If she lasts 24 moves, York wins the bet. You can play either side; the computer plays the other.

Created by Gottsch Digital LLC. Version 1.25.1. © 2026 Gottsch Digital LLC. All rights reserved. Version history is in `CHANGELOG.md`. The version number lives in `data-v` on the `<html>` tag of `index.html` and in the `?v=` on every script there; change them together.

## Two ways to play

- **Be the White Rose.** The computer plays three, four or five detectives.
- **Be the detectives.** Choose three, four or five, and which of them you move yourself (all of them, or as few as one); the computer moves the rest and plays the White Rose. You never see her. A travel ledger shows how she went on each move and the spot she was seen at on moves 3, 8, 13, 18 and 24.

## Rules

- 185 numbered spots on York's real street map. Every chase starts with a shuffle: you and each detective draw a random starting spot.
- The three ways about nest, as on a board: all 185 spots can be walked, 57 are also bus stops, and 13 of those are also trolley stops, on lines along Market, George and Carlisle Avenue with a few stretches round the edge of town. Every line is drawn along its real road, and no bus line stops dead. Every blue line runs from one stop to another and touches no other line on the way, so lines only ever meet at a stop. A bus ride always takes you at least two walks along, and a trolley ride further still.
- Three ways about, each costing a pass: **foot** (white) to the next spot, **bus** (blue) along the main streets, **trolley** (red) between a few stops far apart. Each spot is a pie with a slice for every way out of it.
- Each detective starts with 10 foot, 8 bus and 4 trolley passes. You start with 4, 3 and 3, and are handed every pass a detective spends.
- The detectives learn how you travelled each move, and on moves 3, 8, 13, 18 and 24 somebody spots you and rings the newspaper's tip line, so they learn exactly where you are.
- **Round a table**: one phone or tablet for everyone, with the computer filling any seat you like: the White Rose and each detective can be a person or the computer. The board lies flat and shows what the detectives know; a person playing the White Rose picks it up to make her move behind a curtain, and it hides itself again the moment she has moved.
- **Dark moves**, one for each detective, hide how you travelled and are the only way onto the kayak on the Codorus Creek, between four landings, where no detective can follow.
- **Double moves**, two a night: two moves before the detectives get one.
- When a chase ends you can look back over it move by move, with the White Rose's whole route shown.
- Roses (an option, on by default): leaving a white rose at a gold flag gives your position away but earns one more dark move, and tells a true fact about York. Switch roses off on the setup screen for a pure chase.

## Controls

Controller: LB/RB how to travel, stick or D-pad where to, A go, Y double move, X whole map, LT/RT zoom, right stick look around. Keyboard: 1 to 4, arrows, Enter, T, M, minus and plus, I J K L, Esc to leave a chase. Mouse alone also works: click any spot you can reach to choose it, click again to go; wheel zooms, drag looks around.

## True and invented

True: the streets, creek, railroad, borough lines and landmarks, drawn from OpenStreetMap (© OpenStreetMap contributors, ODbL), and every fact told when a rose is left. Invented: the White Rose and her doorstep roses, the bet, both newspapers (the Red Rose Courier is not a real paper), the Thorn Detective Agency and everyone in it. York and Lancaster really are the White Rose and Red Rose cities. York's last streetcar ran in 1939; the White Rose Trolley, a visitors' trolley on rubber tyres, and its route are made up, and the bus routes are a guess.

The rose facts were checked against Pennsylvania historical markers, the York County History Center, the City of York, the National Park Service, the Pennsylvania Game Commission, the colleges' and companies' own histories, and Wikipedia. Where sources differ the fact is worded loosely ("thought to be", "usually dated", "about").

## Files

`index.html`, `app.js` (screen and controls), `rules.js` (rules and detectives, runs without a browser), `map.js` (generated), `stats.js` (anonymous play counts to TelemetryDeck), `fonts/`, `share.png` (the picture shown with a shared link), `sitemap.xml`.

## Tools

- `python3 tools/whiterose_map.py` rebuilds `map.js` from the OpenStreetMap extracts in `tools/data/` (streets, the two campuses, Farquhar Park, and the parks, grounds and water drawn in colour; fetched from the Overpass API, © OpenStreetMap contributors, ODbL).
- `node tools/test.js` plays 1,800 whole games and fails if a draw or a move ever breaks a rule, or the board has a dead end, an unreachable spot or a bus line that just ends. Run it after any change to the rules or the map.
- `node tools/sim.js` measures the balance: how often the computer White Rose escapes the computer detectives. It stands at about 51% against three, 35% against four and 22% against five. When a person plays the White Rose, four and five detectives think a move ahead; against those the computer White Rose escapes about 26% and 14%.

The earlier builder game, York, is in the git history at tag `v1.4.1`.
