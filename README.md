# Word Ring — chain the ring

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/JohnyKucel/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/JohnyKucel/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A word game people want to play — an entry for the [make.fun bounty "Build a Word Game People Want to Play"](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## The game

**Word Ring** is a chain word game on a ring of 12 letter tiles. Tap tiles in
order (or type the letters) to spell a word, then play it.

- **Chain your words.** The first word can start with any letter. Every word
  after it must start with the **last letter** of the word before it.
- **Longer words score more.** 3 letters = 30, 4 = 50, 5 = 80, 6 = 120,
  7 = 170, 8+ = 250 — plus +10 for every link in your chain.
- **Beat the clock.** 90 seconds per round.
- **The twist: the ring rewrites itself.** Every word you play **spins the
  ring** by the word's length and replaces the tiles you spent with fresh
  letters — the board you chained on is never the board you chained from.
- **Stuck?** Shuffle deals a fresh ring; your score and chain survive, and
  the letter you need is guaranteed to be on it.

A how-to-play panel lives inside the game (rules, scoring, controls, and the
twist), and the end-of-round panel shows your score, words, best chain, and
longest word, with a Play again button.

## Play it

Open `game/index.html` in a desktop browser — no build step, no network, all
files local. Or serve it: `node serve.ts` is not shipped; any static server
works, e.g. `python3 -m http.server` from `game/`.

Controls: tap tiles or type letters · **Enter** plays the word ·
**Backspace** undoes a letter · **Esc** clears the word.

## Entry

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json` with the
vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of this game from headless Chromium:
`1-start.jpg` (how-to-play), `2-play.jpg` (a round in progress),
`3-end.jpg` (end of round). Deterministic presets live behind
`?shot=start|play|end` in `game/src/shots.js`.

## Layout

```
main.ts            entrypoint: copies game/ + screenshots/, writes dossier.json
vendor/
  makefun-game.ts  make.fun dossier library, verbatim from the kit starter
game/
  index.html       page shell
  css/style.css    deep-navy / teal / gold theme
  src/main.js      bootstrap (+ ?shot= presets, window.__wordRing for tests)
  src/game.js      round state, chain rule, scoring, timer
  src/ring.js      the letter ring: rotate + replace after every word
  src/rng.js       seeded RNG + weighted letter bag
  src/words.js     2,860-word dictionary (3–8 letters, aspell-checked)
  src/ui.js        DOM rendering, input, how-to + end panels
  src/shots.js     deterministic screenshot presets (real game rules)
screenshots/      1-start.jpg, 2-play.jpg, 3-end.jpg
```

## License

MIT — see [LICENSE](LICENSE).
