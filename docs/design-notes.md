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

## The chase

Endless runners such as Subway Surfers keep a chaser just behind the player and add missions to bring players back. Here the farmer's lead meter does the first job and the feats the second. The lead drifts down all the time, faster on later stages; hiding and dashing win it back; every knock loses some; below 45 he starts to lunge.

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
