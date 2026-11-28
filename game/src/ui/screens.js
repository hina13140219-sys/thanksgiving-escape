// The full-screen pages: title, pause, caught and escaped.
import { slab, blob, label, stroke, shape, INK } from '../art/brush.js';
import { drawTurkey, drawRoast } from '../art/turkeyArt.js';
import { drawFarmer } from '../art/farmerArt.js';
import { drawPumpkin } from '../art/hazardArt.js';
import { drawScenery, drawExit } from '../art/sceneryArt.js';
import { drawLeaves } from '../effects.js';
import { button, drawButton } from './buttons.js';
import { VIEW, ESCAPE_METERS } from '../config.js';
import { totalScore } from '../rules.js';
import { FEATS, nextFeat } from '../feats.js';

const { width: W, height: H, ground: G } = VIEW;

// The farmer has more than one thing to say about how it ended.
const DINNER_LINES = ['"Seconds, anyone?"', '"Who wants a drumstick?"', '"Pass the cranberry sauce!"'];
const DOORWAY_LINES = ['"Come back here!"', '"Next year, bird!"', '"Fine. Soup again."'];

export function screenButtons(state) {
  if (state === 'title') return [button('start', 360, 446, 240, 58, 'RUN FOR IT!')];
  if (state === 'paused') {
    return [button('resume', 360, 270, 240, 56, 'RESUME'), button('restart', 360, 346, 240, 56, 'RESTART', 'plain')];
  }
  if (state === 'caught') {
    return [button('restart', 244, 462, 230, 56, 'TRY AGAIN'), button('menu', 498, 462, 218, 56, 'TITLE', 'plain')];
  }
  if (state === 'escaped') {
    return [button('endless', 200, 462, 270, 56, 'KEEP RUNNING'), button('restart', 494, 462, 266, 56, 'PLAY AGAIN', 'plain')];
  }
  return [];
}

// A title for the run, so there is always a better one to chase.
export function runnerRank(game) {
  if (game.endless) return 'Free-Range Legend';
  if (game.escaped) return game.turkey.feathers >= 3 ? 'Legend of the Coop' : 'Feather Fugitive';
  if (game.meters >= 600) return 'Kitchen Daredevil';
  if (game.meters >= 280) return 'Cornfield Sprinter';
  if (game.meters >= 100) return 'Barnyard Bolter';
  return 'Gravy in Waiting';
}

function controlsCard(ctx, touch) {
  slab(ctx, 196, 146, 568, 190, 16, 'rgba(48,24,10,0.85)', 3);
  const rows = touch
    ? [['TAP', 'jump, tap again to flap'], ['SWIPE DOWN', 'duck and hide (hold)'], ['SWIPE RIGHT', 'gobble dash']]
    : [['SPACE · ↑ · CLICK', 'jump, again to flap'], ['↓ · S · RIGHT-CLICK', 'duck and hide (hold)'], ['SHIFT · → · D', 'gobble dash (needs corn)']];
  rows.forEach(([key, what], i) => {
    label(ctx, key, 440, 172 + i * 31, 17, '#ffd45a', { align: 'right', outline: null });
    label(ctx, what, 462, 172 + i * 31, 17, '#fff3c4', { align: 'left', outline: null });
  });
  label(ctx, 'E throw a pie · P pause · M sound · R restart', 480, 264, 13, '#d8bd8a', { outline: null });
  stroke(ctx, [[232, 281], [728, 281]], 'rgba(255,243,196,0.25)', 2);
  label(ctx, `Escape through the back door, ${ESCAPE_METERS} m away.`, 480, 299, 17, '#ffffff', { outline: null });
  label(ctx, "Dodge the ovens and carving knives. Don't get caught!", 480, 320, 15, '#ffb58a', { outline: null });
}

function featIcon(ctx, icon, x, y) {
  if (icon === 'feather') {
    blob(ctx, x, y, 5, 12, '#e88a24', 0.5, 2);
  } else if (icon === 'corn-stalk') {
    stroke(ctx, [[x - 5, y + 11], [x - 3, y - 11]], '#7d7a26', 4);
    stroke(ctx, [[x + 5, y + 11], [x + 4, y - 8]], '#7d7a26', 4);
    blob(ctx, x, y, 9, 3, '#b9a738', -0.5, 1.5);
  } else if (icon === 'star') {
    const points = [];
    for (let i = 0; i < 10; i += 1) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const radius = i % 2 ? 5 : 11;
      points.push([x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]);
    }
    shape(ctx, points, '#ffe14d', 2);
  } else if (icon === 'corn') {
    blob(ctx, x, y, 5, 10, '#ffd23c', 0.35, 2);
  } else if (icon === 'pumpkin') {
    drawPumpkin(ctx, x, y + 2, 9);
  } else {
    slab(ctx, x - 7, y - 11, 14, 22, 2, '#a8703c', 2);
    blob(ctx, x + 3, y, 1.5, 1.5, INK, 0, 0);
  }
}

// The row of feats on the title screen: earned ones bright, the rest faded,
// the best score beside them and the next goal underneath.
function featShelf(ctx, earned, best) {
  const count = FEATS.filter((feat) => earned.has(feat.id)).length;
  label(ctx, `FEATS ${count}/${FEATS.length}`, 292, 372, 15, '#ffd45a', { align: 'right' });
  FEATS.forEach((feat, i) => {
    const x = 318 + i * 46;
    const got = earned.has(feat.id);
    ctx.globalAlpha = got ? 1 : 0.5;
    blob(ctx, x, 372, 16, 16, got ? '#fff0c2' : '#5a3a22');
    featIcon(ctx, feat.icon, x, 372);
    ctx.globalAlpha = 1;
  });
  if (best > 0) label(ctx, `BEST ${best}`, 580, 372, 17, '#ffffff', { align: 'left' });
  const next = nextFeat(earned);
  label(ctx, next ? `Next feat: ${next.hint}` : 'Every feat earned. A true legend of the coop!', 480, 404, 14, '#fff3c4');
}

export function drawTitle(ctx, time, fx, { touch, best, feats }) {
  drawScenery(ctx, 'farmyard', time * 60);
  drawLeaves(ctx, fx);
  drawFarmer(ctx, 150 + Math.sin(time * 2) * 10, G, { stride: time * 9, size: 1.35, fury: 1, raise: 0.4 + Math.sin(time * 5) * 0.15 });
  drawTurkey(ctx, 790, G, { stride: time * 16, size: 1.9, mood: 'panic' });
  drawPumpkin(ctx, 905, 424, 28);
  drawPumpkin(ctx, 52, 500, 22);

  const wobble = Math.sin(time * 3) * 3;
  label(ctx, 'FEATHER FUGITIVE', 480, 66 + wobble, 66, '#ffb52e');
  label(ctx, "It's Thanksgiving. You're the dinner. RUN!", 480, 118, 22, '#ffffff');
  controlsCard(ctx, touch);
  featShelf(ctx, feats, best);
  for (const item of screenButtons('title')) drawButton(ctx, item);
  if (!touch) label(ctx, 'or press ENTER', 480, 524, 14, '#fff3c4');
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(25,10,2,0.65)';
  ctx.fillRect(0, 0, W, H);
  label(ctx, 'PAUSED', 480, 196, 56, '#ffd45a');
  for (const item of screenButtons('paused')) drawButton(ctx, item);
}

function statRow(ctx, game, y, { best, newFeats }) {
  const stats = [
    ['SCORE', totalScore(game)],
    ['DISTANCE', `${Math.floor(game.meters)} m`],
    ['CORN', game.corn],
    ['PUMPKINS', game.pumpkins],
    ['HIDES', game.hides],
  ];
  slab(ctx, 130, y, 700, 70, 14, 'rgba(48,24,10,0.85)', 3);
  stats.forEach(([name, value], i) => {
    const x = 200 + i * 140;
    label(ctx, name, x, y + 21, 14, '#d8bd8a', { outline: null });
    label(ctx, String(value), x, y + 47, 25, '#ffffff', { outline: null });
  });
  const record = totalScore(game) >= best && totalScore(game) > 0;
  const bestText = record ? '★ NEW BEST ★' : `Best: ${best}`;
  const more = newFeats.length > 1 ? ` +${newFeats.length - 1}` : '';
  const featText = newFeats.length ? `   ·   New feat: ${newFeats[0].name}${more}` : '';
  label(ctx, `Rank: ${runnerRank(game)}   ·   ${bestText}${featText}`, 480, y + 87, 18, '#ffd45a');
}

// Caught: candlelit dinner table, a proud farmer and one very quiet turkey.
export function drawCaught(ctx, game, time, info) {
  const glow = ctx.createRadialGradient(480, 280, 40, 480, 280, 560);
  glow.addColorStop(0, '#8a3d17');
  glow.addColorStop(1, '#1d0a04');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  label(ctx, 'CAUGHT!', 480, 54, 68, '#ff6a2b');
  label(ctx, `You ${game.cause || 'ran out of luck'}. Dinner is served.`, 480, 104, 22, '#fff3c4');
  // The farmer stands behind the table, so he is drawn before it.
  drawFarmer(ctx, 764, 372, { idle: true, size: 1.5, raise: 0.55 + Math.sin(time * 6) * 0.08 });
  label(ctx, DINNER_LINES[Math.floor(game.meters) % DINNER_LINES.length], 596, 168, 20, '#ffffff');
  slab(ctx, 90, 296, 780, 26, 6, '#8a4f26');
  shape(ctx, [[110, 322], [850, 322], [830, 350], [130, 350]], '#a8301f');
  for (const x of [220, 640]) {
    slab(ctx, x - 7, 236, 14, 60, 3, '#f3e6cc', 2);
    blob(ctx, x, 224 + Math.sin(time * 9 + x) * 2, 7, 13, '#ffc22e', 0, 0);
  }
  drawPumpkin(ctx, 290, 277, 24);
  drawRoast(ctx, 470, 269);
  statRow(ctx, game, 360, info);
  for (const item of screenButtons('caught')) drawButton(ctx, item);
  label(ctx, 'ENTER or R: run again', 480, 530, 13, '#d8bd8a', { outline: null });
}

// Escaped: out of the back door at sunrise, with the farmer stuck inside.
export function drawEscaped(ctx, game, time, fx, info) {
  drawScenery(ctx, 'farmyard', 0);
  // The door is drawn smaller so its sign stays clear of the totals.
  ctx.save();
  ctx.translate(190, G);
  ctx.scale(0.78, 0.78);
  ctx.translate(-190, -G);
  drawExit(ctx, 190);
  drawFarmer(ctx, 178, G - 4, { idle: true, fury: 1, size: 0.9, raise: 0.8 + Math.sin(time * 10) * 0.2 });
  ctx.restore();
  drawLeaves(ctx, fx);
  const hop = Math.abs(Math.sin(time * 4)) * 24;
  drawTurkey(ctx, 660, G - hop, { pose: hop > 6 ? 'air' : 'run', stride: time * 12, wing: time, size: 2, feathers: game.turkey.feathers });
  stroke(ctx, [[262, 344], [236, 360]], INK, 4);
  label(ctx, DOORWAY_LINES[game.corn % DOORWAY_LINES.length], 352, 333, 18, '#ffffff');
  label(ctx, 'ESCAPED!', 480, 54, 72, '#ffe14d');
  label(ctx, 'Free as a bird. Tonight they are having soup.', 480, 106, 23, '#ffffff');
  label(ctx, `Lives kept: ${game.turkey.feathers}  (+${game.turkey.feathers * 250} bonus)`, 480, 136, 17, '#fff3c4');
  statRow(ctx, game, 154, info);
  for (const item of screenButtons('escaped')) drawButton(ctx, item);
  label(ctx, 'ENTER: keep running   ·   R: play again', 480, 530, 13, '#fff3c4');
}
