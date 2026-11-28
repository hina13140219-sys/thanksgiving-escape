// Draws a run in progress, back to front.
import { drawScenery, drawExit, drawStageGate } from './art/sceneryArt.js';
import { drawItem, drawPie } from './art/hazardArt.js';
import { drawTurkey } from './art/turkeyArt.js';
import { drawFarmer } from './art/farmerArt.js';
import { blob, label, stroke } from './art/brush.js';
import { drawLeaves, drawBursts, drawGroundEffects } from './effects.js';
import { courseMeters } from './rules.js';
import { farmerX } from './chase.js';
import { VIEW, TURKEY, CHASE, PACE, STAGES, ESCAPE_METERS } from './config.js';

const { width: W, height: H, ground: G } = VIEW;
const BLEND = 90;

// A wash over everything behind the path, pushing the scenery back in
// contrast and saturation so the dangers in front of it read at a glance.
const HAZE = { farmyard: 'rgba(255,241,218,0.34)', field: 'rgba(255,206,170,0.28)', kitchen: 'rgba(255,238,210,0.32)' };

// What Farmer Barnaby shouts, changing as the run goes on.
const TAUNTS = ['COME HERE, SUPPER!', "GRAVY'S GETTING COLD!", 'NO BIRD ESCAPES BARNABY!', 'STUFFING TIME!'];
const SEARCHING = ["Where'd that bird go?", 'Here, turkey turkey...', "I know you're in there!"];
let blendLayer = null;

// Where a point `meters` along the course is on screen right now.
function courseX(game, meters) {
  return TURKEY.x + (meters - courseMeters(game)) * PACE.pixelsPerMeter;
}

function clipped(ctx, left, right, paint) {
  if (right <= left) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, 0, right - left, H);
  ctx.clip();
  paint(ctx);
  ctx.restore();
}

// Paints a second backdrop over the first, fading in from `from` to `to`.
function fadedIn(ctx, from, to, paint) {
  blendLayer = blendLayer || document.createElement('canvas');
  if (blendLayer.width !== ctx.canvas.width || blendLayer.height !== ctx.canvas.height) {
    blendLayer.width = ctx.canvas.width;
    blendLayer.height = ctx.canvas.height;
  }
  const layer = blendLayer.getContext('2d');
  layer.setTransform(ctx.getTransform());
  layer.clearRect(-W, -H, W * 3, H * 3);
  paint(layer);
  const fade = layer.createLinearGradient(from, 0, to, 0);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(1, 'rgba(0,0,0,1)');
  layer.globalCompositeOperation = 'destination-in';
  layer.fillStyle = fade;
  layer.fillRect(-W, -H, W * 3, H * 3);
  layer.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(blendLayer, 0, 0);
  ctx.restore();
}

// Shows the area on one side of a stage boundary. Outdoors the two scenes melt
// into each other; at the farmhouse wall the change is a clean cut.
function paintSide(ctx, x, side, stageId, scroll, soft) {
  const paint = (target) => drawScenery(target, stageId, scroll);
  if (soft) {
    if (side === 'right') fadedIn(ctx, x - BLEND, x + BLEND, paint);
    else fadedIn(ctx, x + BLEND, x - BLEND, paint);
  } else if (side === 'right') {
    clipped(ctx, x, W, paint);
  } else {
    clipped(ctx, 0, x, paint);
  }
}

// The backdrop, with the next area already in sight as the turkey nears it.
function drawBackdrop(ctx, game) {
  const last = STAGES.length - 1;
  const index = game.stageIndex;
  const here = STAGES[index].id;
  const before = index > 0 ? STAGES[index - 1].id : game.endless ? STAGES[last].id : here;
  const after = index < last ? STAGES[index + 1].id : STAGES[0].id;
  const start = courseX(game, STAGES[index].at);
  const end = courseX(game, index < last ? STAGES[index + 1].at : ESCAPE_METERS);
  const outdoors = (a, b) => a !== 'kitchen' && b !== 'kitchen';

  drawScenery(ctx, here, game.scroll);
  if (before !== here && start > -BLEND) paintSide(ctx, start, 'left', before, game.scroll, outdoors(before, here));
  if (end < W + BLEND) paintSide(ctx, end, 'right', after, game.scroll, outdoors(here, after));

  const doors = [];
  if (before !== here && start > -160) {
    if (here === 'farmyard') doors.push(start);
    else drawStageGate(ctx, start, here);
  }
  if (end < W + 160) {
    if (index === last) doors.push(end);
    else drawStageGate(ctx, end, after);
  }
  ctx.fillStyle = HAZE[here];
  ctx.fillRect(0, 0, W, G);
  // The way out stays bright: it is the goal.
  for (const x of doors) drawExit(ctx, x);
}

// A soft shadow on the ground that shrinks as its owner rises.
function shadow(ctx, x, height, width) {
  const squash = Math.max(0.35, 1 - height / 260);
  ctx.globalAlpha = 0.22 * squash;
  blob(ctx, x, G + 4, width * squash, 6 * squash, '#2a1205', 0, 0);
  ctx.globalAlpha = 1;
}

// He hops over anything low that slides past his boots instead of running through it.
function hopHeight(game, x) {
  let lift = 0;
  for (const item of game.items) {
    const low = item.effect === 'trip' || item.effect === 'wound';
    const overhead = item.kind === 'washline' || item.kind === 'potrack' || item.kind === 'knife';
    if (!low || overhead || item.smashed || (item.kind === 'cleaver' && !item.landed)) continue;
    const reach = item.w / 2 + 34;
    const dx = item.x - (x + 6);
    if (Math.abs(dx) < reach) lift = Math.max(lift, (Math.min(item.h, 70) + 16) * Math.cos(((dx / reach) * Math.PI) / 2));
  }
  return lift;
}

// How Farmer Barnaby stands this frame: running, searching or mid-lunge.
function farmerPose(game, throwPose) {
  const { farmer } = game;
  let x = farmerX(game);
  const reach = Math.max(30, TURKEY.x - 100 - x);
  const pose = { stride: game.scroll * 0.034, raise: throwPose, fury: 1 - farmer.shownGap / 100, size: 1.14, lift: 0 };
  if (farmer.lunge === 'ready' && farmer.search <= 0) pose.lift = hopHeight(game, x);
  if (farmer.search > 0 && farmer.eating) {
    pose.idle = true;
    pose.raise = 0.6 + Math.sin(farmer.search * 12) * 0.15;
  } else if (farmer.search > 0) {
    pose.idle = true;
    pose.raise = 0.2;
    x -= Math.sin(farmer.search * 3) * 14;
  } else if (farmer.lunge === 'windup') {
    const t = 1 - farmer.timer / CHASE.lungeWindup;
    pose.idle = true;
    pose.lean = -0.2 * t;
    pose.raise = 0.9;
    x -= 12 * t;
  } else if (farmer.lunge === 'dive') {
    const t = 1 - farmer.timer / CHASE.lungeDive;
    pose.lean = 1.15 * t;
    pose.raise = 0;
    x += reach * t;
  } else if (farmer.lunge === 'sprawl') {
    pose.idle = true;
    if (farmer.dodged) {
      pose.lean = 1.45;
      pose.dizzy = true;
      x += reach;
    } else {
      pose.lean = 0.25;
      pose.prize = true;
      pose.raise = 0.8;
      x += reach * 0.6;
    }
  }
  return { x, pose };
}

function drawChaser(ctx, game, throwPose) {
  const { farmer } = game;
  const { x, pose } = farmerPose(game, throwPose);
  shadow(ctx, x + 4 + Math.sin(pose.lean || 0) * 70, pose.lift, 34);
  drawFarmer(ctx, x, G + 4 - pose.lift, pose);
  const textX = Math.max(120, x + 8);
  if (farmer.search > 0 && farmer.eating) {
    drawPie(ctx, x + 40, G + 2);
    label(ctx, 'Mmm... pumpkin pie!', textX + 20, G - 204, 17, '#ffd27a');
  } else if (farmer.search > 0) {
    label(ctx, SEARCHING[Math.max(0, game.hides - 1) % SEARCHING.length], textX, G - 204, 17, '#ffffff');
    label(ctx, '?', x + 44, G - 176, 36, '#ffd45a');
  } else if (farmer.lunge === 'windup') {
    label(ctx, '!', x + 8, G - 196, 46, '#ffe14d');
    if (Math.floor(farmer.timer * 10) % 2 === 0) label(ctx, 'JUMP!', TURKEY.x, game.turkey.y - 104, 28, '#ffe14d');
  } else if (farmer.lunge === 'sprawl' && !farmer.dodged) {
    label(ctx, 'Got a feather!', textX, G - 186, 17, '#ffffff');
  } else if (farmer.lunge === 'ready' && game.gap < 35) {
    label(ctx, TAUNTS[Math.floor(game.meters / 150) % TAUNTS.length], textX + 30, G - 204, 17, '#ff8a5c');
  }
}

function drawHero(ctx, game) {
  const { turkey } = game;
  const hidden = game.items.some((item) => item.effect === 'hide' && item.hidden && Math.abs(item.x - TURKEY.x) < item.w / 2);
  shadow(ctx, TURKEY.x, G - turkey.y, 30);
  // Blink while the grace period after a hit lasts.
  if (turkey.hurtTime > 0 && Math.floor(turkey.hurtTime * 14) % 2 === 0) return;
  const pose = turkey.ducking ? 'duck' : turkey.grounded ? 'run' : 'air';
  const mood = turkey.hurtTime > 0 || game.gap < 35 ? 'panic' : 'run';
  if (turkey.dashTime > 0) {
    for (let i = 3; i > 0; i -= 1) {
      ctx.globalAlpha = 0.14 * (4 - i);
      drawTurkey(ctx, TURKEY.x - i * 26, turkey.y, { pose, stride: turkey.stride - i, feathers: turkey.feathers });
    }
  }
  // Stretched by speed in the air, squashed for a moment on touching down.
  let stretch = 1;
  if (!turkey.grounded) stretch = 1 + Math.min(0.14, (Math.abs(turkey.vy) / 760) * 0.14);
  else if (turkey.landTime > 0 && !turkey.ducking) stretch = 1 - 0.22 * (turkey.landTime / 0.14);
  drawTurkey(ctx, TURKEY.x, turkey.y, { pose, mood, stride: turkey.stride, wing: game.time, feathers: turkey.feathers, size: 1.12, stretch });
  if (hidden) label(ctx, 'shh!', TURKEY.x + 6, turkey.y - 70, 20, '#fff3c4');
}

// White streaks rushing past while the turkey dashes.
function speedLines(ctx, game) {
  const { dashTime } = game.turkey;
  if (dashTime <= 0) return;
  ctx.globalAlpha = Math.min(1, dashTime * 3) * 0.45;
  for (let i = 0; i < 9; i += 1) {
    const y = 96 + ((i * 97) % 320);
    const x = W - ((game.time * 1500 + i * 211) % (W + 220));
    stroke(ctx, [[x, y], [x + 90 + (i % 3) * 40, y]], '#ffffff', 3);
  }
  ctx.globalAlpha = 1;
}

// Red creeps in at the edges while the farmer is close enough to grab.
function dangerGlow(ctx, game) {
  const danger = Math.max(0, (40 - game.farmer.shownGap) / 40);
  if (danger <= 0) return;
  const pulse = 0.75 + Math.sin(game.time * 9) * 0.25;
  const glow = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
  glow.addColorStop(0, 'rgba(200,24,0,0)');
  glow.addColorStop(1, `rgba(200,24,0,${(0.45 * danger * pulse).toFixed(3)})`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
}

export function drawRun(ctx, game, fx, { throwPose }) {
  ctx.save();
  if (fx.shake > 0) ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake);
  drawBackdrop(ctx, game);

  for (const item of game.items) if (item.kind !== 'knife') drawItem(ctx, item);
  drawGroundEffects(ctx, fx);
  drawChaser(ctx, game, throwPose);
  speedLines(ctx, game);
  drawHero(ctx, game);
  for (const item of game.items) drawItem(ctx, item, true);
  for (const item of game.items) if (item.kind === 'knife') drawItem(ctx, item);

  // Leaves only fall out of doors.
  if (game.stage.id !== 'kitchen') drawLeaves(ctx, fx);
  drawBursts(ctx, fx);
  ctx.restore();
  dangerGlow(ctx, game);

  if (fx.flash > 0) {
    ctx.globalAlpha = fx.flash;
    ctx.fillStyle = fx.flashColour;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
}
