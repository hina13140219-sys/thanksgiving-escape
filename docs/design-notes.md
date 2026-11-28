# Design notes

How Feather Fugitive was shaped, and what it took from game-feel research.

## The brief, criterion by criterion

| What the bounty's judge asks for | Where it is in the game |
| --- | --- |
| A complete turkey escape | Title screen; a run with a HUD of lives, dash, lead over the farmer, distance and score; a caught screen and an escaped screen, each with a restart |
| Fun and depth | Jump, flap, duck, hide and dash; a farmer who chases (the lead meter), searches (after you hide), corners you (the lunge) and throws knives; three stages from the farmyard to the kitchen, each harder; feats, ranks, a best score and endless laps as reasons to run again |
| Feel and polish | Hit-stop, screen shake and flashes; squash and stretch; dust; debris left on the ground; synthesised sound and music; every danger announced before it lands |
| Look and originality | An autumn farm and kitchen drawn with canvas shapes, with Thanksgiving props: pies, a horn of plenty, a calendar with dinner circled, a leaf garland, scarecrows |
| Structure | One job per file (see the README's table) |

## Game feel

Martin Jonasson and Petri Purho's "Juice It or Lose It" and Jan Willem Nijman's "The Art of Screenshake" both build a plain game into a lively one through many small layered reactions rather than one big effect. The ones used here:

- **Hit-stop and screen shake** on every knock, scaled to how bad it is: a trip freezes the run for 0.05 s, a lost life for 0.09 s.
- **Squash and stretch:** the turkey pulls tall with speed in the air and squashes for a moment when it lands.
- **Permanence:** feathers knocked loose and straw from a smashed bale settle on the ground and are left behind as the run goes on.
- **Dust** on landing and on every other stride.
- **Readable danger:** a thrown knife says JUMP or DUCK before it flies, the lunge shows "!" and JUMP!, and red creeps in at the screen's edges while the farmer is close enough to grab.
- **Variation:** the farmer's taunts, his muttering while he searches, and his last word at the end change from run to run.

## Art

Valve's illustrative rendering for Team Fortress 2 reads characters by their silhouettes, with shading that varies in brightness and hue and rim highlights rather than heavy lines; Blender Studio's notes on *Wing It!* use rim light to lift characters off busy backgrounds. Toon-shading advice adds: one light, simple shapes for light and shadow. Raymond Schlitter's parallax notes warn that layers only feel deep if the still picture already reads in depth.

- **One light, from the upper right** (where the sun is): every shaded shape has its shadow side on the lower left and a thin rim of light on the upper right, drawn by two helpers in `art/brush.js`.
- **Characters:** the round, wide-eyed turkey against the big, boxy farmer, so each reads by silhouette alone; feather veins, blush, a hat-brim shadow.
- **Depth:** hazy far hills, clouds and a sun glow at the back, then barns, trees and fences, then the path, then dark tufts along the bottom edge nearer than the path.

## Readability: dangers in front, scenery behind

A playtester took hay bales and wash lines for scenery. The advice is consistent: most readability failures are value failures, so push the background back in value and saturation before adding any detail, and check a frame in greyscale; Dead Cells keeps background and collisions as far apart as possible and gives the things that hurt the strongest saturation and contrast; Cuphead mutes its backgrounds and outlines what can be touched; Sable leans on distant fog.

- **A wash over everything behind the path** (`HAZE` in `view.js`) lowers the scenery's contrast and saturation; the path, the dangers, the runners and the exit stay at full strength.
- **No look-alikes:** the farmyard's background fence and roadside pumpkins are gone, and the distant corn shocks are dull and unoutlined.
- **Danger paint:** only things that hurt use the red of `DANGER_RED`: twine on the bales, the barrier, the wash-line poles, the crate's brace.
- **Ground shadows** anchor every danger to the path and redden as it nears the turkey.
- **Labels:** the first two of each kind in a run carry JUMP, DUCK, DOUBLE JUMP or HIDE above them.
- **Greyscale check:** `tools/playtest.mjs` saves a grey copy of a farmyard frame (`yard-dangers-grey`) to confirm the bale still stands out by value alone.

## Sound and touch

Advice on game audio: give a repeated sound a small random pitch shift so it never wears thin, raise the pitch step by step along a chain to reward it, and layer a reward (a bright body plus a sparkle). On controls, Celeste's developers and others buffer a jump pressed just before landing instead of spending a double jump on it.

- **Layered effects** in `audio.js`: a jump is a whoosh and a rising chirp; a landing a low thump and a little grit; a knock a crunch and a bonk; a pumpkin a pop and a chime.
- **Pitch wobble** of about ±6% on jumps, flaps, landings, dodges, trips and smashes.
- **Corn chains climb a pentatonic scale** while the corn keeps coming within 0.8 s, so a good line sounds like a tune.
- **Music per stage:** a four-chord loop in its own key (G major in the farmyard, D major in the field, A minor in the kitchen) with boom-chick bass, a picked arpeggio, kick and snare, and hi-hats that grow louder and quicker as the farmer closes in.
- **Jump buffer:** a jump pressed within 0.12 s of landing goes off as the feet touch.
- **Speed lines** while dashing, and a ring of light where corn or a pumpkin is picked up.

## The chase

Endless runners such as Subway Surfers keep a chaser just behind the player and add missions to bring players back. Here the farmer's lead meter does the first job and the feats the second. The lead drifts down all the time, faster on later stages; hiding and dashing win it back; every knock loses some; below 45 he starts to lunge.

## Choices and skill

- **The pie is a decision.** A pie floats high in the field and the kitchen, so taking it costs a jump at a time of the game's choosing. Holding it, the player decides when to throw it (E, Q or the THROW PIE button): the farmer stops for 2.6 s to eat it, the lead grows by 20, and he neither throws nor lunges while he eats. Spending it early buys room; saving it answers a lunge.
- **Corn chains reward lines.** Corn within 0.8 s of the last keeps a chain: every three raise the score multiplier, to ×4, and each one climbs the pentatonic scale, so following an arc through the air is heard as well as scored.
- **New dangers teach themselves:** the first two of each kind carry a label, then the player is on their own.

## Tuning

`tools/simulate.mjs` plays 300 seeded runs per skill level with a bot that fumbles a share of the dangers it meets, the way a person of that skill would. The chase numbers were chosen so that a careful player usually escapes and a new one gets to the kitchen:

| Dangers fumbled | Escapes | Reaches the kitchen |
| --- | --- | --- |
| 5% | 92% | 100% |
| 10% | 67% | 95% |
| 20% | 25% | 74% |
| 30% | 4% | 36% |

## Sources

- Martin Jonasson and Petri Purho, [Juice It or Lose It](https://gdcvault.com/play/1016789/Juice-It-or-Lose), GDC Europe 2012
- [Vlambeer co-founder shares advice on building better action games](https://gamedeveloper.com/design/vlambeer-co-founder-shares-advice-on-building-better-action-games), Game Developer, on "The Art of Screenshake"
- DK Liao, [The Art of Screenshake recreation: a breakdown of all the effects](https://dkliao.itch.io/the-art-of-screenshake-recreation/devlog/451576/quick-breakdown-of-all-the-effects)
- [Subway Surfers gameplay analysis](https://gameworldobserver.com/2016/06/24/subway-surfers-gameplay-analysis), Game World Observer
- Jason Mitchell, Moby Francke and Dhabih Eng, [Illustrative Rendering in Team Fortress 2](https://www.advances.realtimerendering.com/s2007/Mitchell-IllustrativeRenderingInTF2(Siggraph07%20Course%20Notes).pdf), SIGGRAPH 2007 course notes
- Blender Studio, [Shading and rendering of Wing It!](https://studio.blender.org/blog/shading-and-rendering-of-wing-it)
- Raymond Schlitter, [Pixelblog 23: Parallax Scrolling](https://www.slynyrd.com/blog/2019/11/12/pixelblog-23-parallax-scrolling)
- [How to reduce visual confusion in your game](https://gamedeveloper.com/design/how-to-reduce-visual-confusion-in-your-game), Game Developer
- [Art design deep dive: giving back colors to cryptic worlds in Dead Cells](https://gamedeveloper.com/production/art-design-deep-dive-giving-back-colors-to-cryptic-worlds-in-i-dead-cells-i-), Game Developer
- [Creating Clarity in Cuphead](https://medium.com/super-jump/creating-clarity-in-cuphead-b938eabb89f3), SuperJump
- [How Shedworks refined the art of Sable in pursuit of readability](https://gamedeveloper.com/gdc2022/how-shedworks-refined-the-art-of-sable-in-pursuit-of-readability), Game Developer, GDC 2022
- [The power of pitch shifting](https://gamedeveloper.com/audio/the-power-of-pitch-shifting), Game Developer
- [Creating "game juice": using sound effects to improve player feedback](https://creatorsoundspro.com/creating-game-juice-using-sound-effects-to-improve-player-feedback)
- [Celeste dev explains how they made their game feel](https://www.gamespot.com/articles/celeste-dev-explains-how-they-made-their-game-feel/1100-6474775/), GameSpot
