# Feather Fugitive

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/hina13140219-sys/thanksgiving-escape/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/hina13140219-sys/thanksgiving-escape/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

It's Thanksgiving, and you are the dinner. **Feather Fugitive** is a side-scrolling escape game for the desktop browser: run a turkey out of the farmyard, through the harvest field and across the farmhouse kitchen to the back door, while Farmer Barnaby chases you with a carving knife.

![Jumping an oven in the kitchen with Farmer Barnaby close behind](screenshots/1-kitchen-chase.jpg)

## How to play

| Action | Keyboard | Mouse | Touch |
| --- | --- | --- | --- |
| Jump (press again in the air to flap) | Space, ↑, W | left click | tap or swipe up |
| Duck and hide (hold) | ↓, S | hold the right button | swipe down, or hold DUCK |
| Gobble dash | Shift, →, D, X | middle button | swipe right, or DASH |
| Throw a pie (once you have one) | E or Q | click THROW PIE | tap THROW PIE |
| Pause · sound · restart | P or Esc · M · R | | the II button |

- **Outrun him.** Farmer Barnaby creeps closer all the time, faster on every stage. The lead meter shows how far ahead you are; every knock lets him catch up, and if he reaches you, you are caught.
- **Dodge.** Hay bales, fences, crates, wash lines, pitchforks, ovens (they need a double jump), hanging pans, falling cleavers, and the carving knives he throws, announced by a warning that says whether to jump or duck.
- **Hide.** Duck inside tall corn or under the tablecloth: he loses the trail, stops to search, and falls behind until he spots you again.
- **Don't get cornered.** When he gets close he lunges. Jump or dash when the "!" appears, or he plucks a tail feather.
- **Collect.** Corn is worth points and fills the gobble dash, which smashes through anything you would trip on. Pumpkins are a bonus, and a golden feather gives a life back.
- **Corn combos.** Corn eaten in a quick chain climbs a musical scale and raises the score multiplier, up to ×4, so the risky lines through the air pay.
- **Pies.** In the field and the kitchen a pie sometimes floats up high. Jump for it, then throw it whenever you choose: Farmer Barnaby stops to eat it, and you win ground. Spend it early or save it for when he is about to grab you.
- **It gets harder.** The run speeds up, dangers come closer together, and each stage adds new ones. When he is close enough to grab, red creeps in at the edges of the screen.
- **Feats.** Six goals, from escaping with all three lives to making the farmer miss three lunges in one run, are remembered between runs; the title screen shows which ones are left.
- **Endings.** Caught, you are the centrepiece of the dinner table. Escape through the back door and you can keep running round the farm for score. Your best score and rank are remembered.

## Run it

Needs Node.js 22.18 or later; there is nothing to install.

```sh
node serve.mjs
```

Then open http://localhost:8080 in Chrome. Any static web server works: serve the `game/` folder and open `index.html`. (Opening the file straight from disk does not work, because browsers block ES modules on `file://`.)

## Hand it in and check it

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
node tools/check-entry.mjs
```

On Windows PowerShell, the first line is `$env:MAKEFUN_OUTPUT_DIR="out"; node main.ts`. `main.ts` copies `game/` and `screenshots/` into the output folder and writes `dossier.json` with the kit's `vendor/makefun-game.ts`; `tools/check-entry.mjs` checks the result the way the competition's gate does.

## Tests

```sh
node tools/simulate.mjs
node tools/playtest.mjs captures
```

`simulate.mjs` plays 300 seeded runs at each of several skill levels with no graphics and prints how far they get, which is how the difficulty was tuned. `playtest.mjs` plays the real game in headless Chrome with the sound off, through the DevTools protocol, reports any page error or network request, and saves captures of chosen moments; the screenshots in `screenshots/` come from it.

## How the code is laid out

| File | Job |
| --- | --- |
| `game/src/main.js` | Screens, reactions to events, and the frame loop |
| `game/src/rules.js` | The run: pace, collisions, stages and endings |
| `game/src/chase.js` | Farmer Barnaby: where he is, his search and his lunge |
| `game/src/feats.js` | The six feats and how each one is earned |
| `game/src/spawner.js` | Lays out the dangers and treats ahead |
| `game/src/turkey.js` | Jumping, flapping, ducking and dashing |
| `game/src/hazards.js` | Every kind of obstacle, hiding place and treat |
| `game/src/config.js` | All the tuning numbers |
| `game/src/input.js` | Keyboard, mouse and touch |
| `game/src/audio.js` | Sound effects and music, synthesised at run time |
| `game/src/effects.js` | Falling leaves, bursts, floating words and shake |
| `game/src/view.js` | Draws a run, with the next stage blending into view |
| `game/src/art/` | The turkey, the farmer, the dangers and the three stages |
| `game/src/ui/` | The HUD, buttons, and the title, pause and end screens |

Everything is drawn with canvas shapes and every sound is synthesised, so the game ships no images, sound files or fonts and makes no network request.

How the game was shaped, what it took from game-feel research and how it was tuned: [docs/design-notes.md](docs/design-notes.md).

## License

[MIT](LICENSE)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards · made with Claude Code</sub>
