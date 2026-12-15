# The Botanist's Two Windows

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Mimzy54/two-windows/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Mimzy54/two-windows/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Entered in the [make.fun spot-the-difference bounty](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400).

A spot-the-difference game in four hand-drawn rooms. Each room is drawn
twice — once true, once through the twin window, where a few quiet things
have changed. Find every difference before the light runs out.

![The glasshouse, mid-game](screenshots/1-glasshouse.jpg)

## The rooms

1. **The Glasshouse** — morning light, wet leaves, and a cat who owns the
   stool. 9 differences, 2:30 of light.
2. **The Baker's Shelf** — warm bread, jam jars, and a mouse with
   ambitions. 8 differences, 2:45.
3. **The Astronomer's Attic** — charts, candlelight, and an owl who judges
   your astronomy. 8 differences, 3:00.
4. **The Night-Train Diner** — tea at midnight while the countryside rolls
   past the glass. 10 differences, 3:15.

## How to play

Open `game/index.html` in a desktop browser (or serve the folder with any
static server; `node serve.ts` works). No network, no downloads, no build
step — every picture is drawn by the game's own canvas code.

- **Click or tap** anything that differs between the two pictures. Found
  differences are ringed on both pictures, and the green counter in the
  middle always says how many remain.
- **Keyboard:** arrow keys move the brass ring, `Enter` marks, `Tab`
  switches picture, `H` asks for a hint, `P` pauses, `1`–`4` jump to a
  room, `Esc` returns to the room list.
- A wrong mark costs five seconds. A hint costs fifty points and pulses
  around one hiding difference. Finding several in a row builds a combo
  bonus, and leftover light turns into points at the end.
- Finish a room cleanly for three stars; stars are kept between visits.

## How it is made

`game/src/scenes.js` holds the four rooms. Each room is a single drawing
routine; the twin picture is the same routine with a set of difference ids
switched on, so the two pictures cannot drift apart anywhere except at a
listed difference. A difference is a circle (`x`, `y`, `r`) plus the words
shown when you find it, which keeps hit-testing honest: what you can click
is exactly what changed.

`game/src/main.js` is the game itself — timer, score, combo, hints,
markers, menu, win and lose cards, and the screenshot staging used for
`screenshots/` (real renders of the game, dealt a fixed hand via
`?shot=`).

`main.ts` hands the entry in: it copies `game/` and `screenshots/` to the
output directory and writes the judge dossier with the vendored
`vendor/makefun-game.ts`.

## Licence

MIT — see `LICENSE`.
