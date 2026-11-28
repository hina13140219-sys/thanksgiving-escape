// The run itself: pace, collisions, stages and how a run ends.
// Nothing here draws; it reports what happened as a list of events.
import { TURKEY, DASH, CHASE, PACE, STAGES, ESCAPE_METERS, POINTS, COMBO } from './config.js';
import { createTurkey, updateTurkey, jumpTurkey, dashTurkey, turkeyBox } from './turkey.js';
import { updateItem, itemBox, overlaps, isGone } from './hazards.js';
import { createSpawner, updateSpawner, teachStage } from './spawner.js';
import { createFarmer, updateFarmer, startSearch, distract } from './chase.js';

export function createRun(random = Math.random) {
  const spawner = createSpawner(random);
  teachStage(spawner, STAGES[0].id);
  return {
    turkey: createTurkey(),
    farmer: createFarmer(),
    spawner,
    items: [],
    events: [],
    seen: {},
    time: 0,
    meters: 0,
    scroll: 0,
    speed: PACE.startSpeed,
    gap: CHASE.startGap,
    score: 0,
    corn: 0,
    pumpkins: 0,
    hides: 0,
    whiffs: 0,
    chain: 0,
    bestChain: 0,
    lastCornTime: -1,
    pie: false,
    stageIndex: 0,
    stage: STAGES[0],
    lap: 1,
    endless: false,
    escaped: false,
    outcome: null,
    cause: '',
  };
}

function report(game, type, data = {}) {
  game.events.push({ type, ...data });
}

export function pressJump(game) {
  const kind = jumpTurkey(game.turkey);
  if (kind) report(game, kind);
}

// Throwing the pie back: the farmer stops to eat it, and the turkey gains ground.
// When to spend it is the player's call.
export function pressPie(game) {
  if (!game.pie || game.outcome) return;
  game.pie = false;
  game.gap = Math.min(CHASE.maxGap, game.gap + CHASE.pieGain);
  distract(game);
  report(game, 'decoy');
}

export function pressDash(game) {
  if (dashTurkey(game.turkey)) report(game, 'dash');
  else if (game.turkey.dashTime <= 0) report(game, 'tired');
}

// How far along the course the turkey is. After the escape the course repeats.
export function courseMeters(game) {
  return game.endless ? (game.meters - ESCAPE_METERS) % ESCAPE_METERS : game.meters;
}

function stageIndexAt(meters) {
  let index = 0;
  while (index + 1 < STAGES.length && meters >= STAGES[index + 1].at) index += 1;
  return index;
}

function currentSpeed(game) {
  const ramp = Math.min(1, game.time / PACE.rampSeconds);
  let speed = PACE.startSpeed + (PACE.topSpeed - PACE.startSpeed) * ramp;
  if (game.endless) speed += Math.min(PACE.endlessExtra, (game.meters - ESCAPE_METERS) * 0.18);
  if (game.turkey.dashTime > 0) speed *= 1.35;
  if (game.turkey.tripTime > 0) speed *= 0.7;
  return speed;
}

function advanceStage(game) {
  const index = stageIndexAt(courseMeters(game));
  if (index === game.stageIndex) return;
  if (index < game.stageIndex) game.lap += 1;
  game.stageIndex = index;
  game.stage = STAGES[index];
  teachStage(game.spawner, game.stage.id);
  // A breather at the doorway between two stages.
  game.spawner.wait = Math.max(game.spawner.wait, 1.6);
  report(game, 'stage', { stage: game.stage, lap: game.lap });
}

const CAUSES = {
  hay: 'tripped on a hay bale',
  fence: 'clipped a fence post',
  crate: 'crashed into a crate',
  washline: 'got tangled in the washing',
  pitchfork: 'met a pitchfork',
  oven: 'wandered into the oven',
  potrack: 'rang the hanging pans',
  knife: 'got clipped by a carving knife',
  cleaver: 'stopped under a falling cleaver',
};

function hurt(game, item) {
  const { turkey } = game;
  turkey.hurtTime = TURKEY.hurtGrace;
  turkey.tripTime = 0.45;
  game.cause = CAUSES[item.kind] || 'slowed down';
  if (item.effect === 'wound') {
    turkey.feathers -= 1;
    game.gap -= CHASE.woundLoss;
    report(game, 'wound', { item });
  } else {
    game.gap -= CHASE.stumbleLoss;
    report(game, 'trip', { item });
  }
}

// Corn in a quick chain is worth more: every few in a row raise the multiplier.
function eatCorn(game, item) {
  game.chain = game.time - game.lastCornTime < COMBO.window ? game.chain + 1 : 1;
  game.lastCornTime = game.time;
  game.bestChain = Math.max(game.bestChain, game.chain);
  const multiplier = Math.min(COMBO.maxMultiplier, 1 + Math.floor((game.chain - 1) / COMBO.perStep));
  game.corn += 1;
  game.score += POINTS.corn * multiplier;
  game.turkey.energy = Math.min(DASH.maxEnergy, game.turkey.energy + DASH.perCorn);
  report(game, 'corn', { item, chain: game.chain, multiplier });
}

function collect(game, item) {
  const { turkey } = game;
  item.done = true;
  if (item.effect === 'corn') {
    eatCorn(game, item);
    return;
  }
  if (item.effect === 'pie') {
    // Only one pie fits under a wing; a spare one is eaten on the spot.
    if (game.pie) game.score += POINTS.pumpkin;
    game.pie = true;
  } else if (item.effect === 'pumpkin') {
    game.pumpkins += 1;
    game.score += POINTS.pumpkin;
  } else if (item.effect === 'heal') {
    turkey.feathers = Math.min(TURKEY.maxFeathers, turkey.feathers + 1);
  }
  report(game, item.effect, { item });
}

// Staying low inside cover for a moment makes the farmer lose the trail.
function tryHiding(game, item, dt) {
  const inside = Math.abs(item.x - TURKEY.x) < item.w / 2 - 8;
  if (!inside || !game.turkey.ducking) return;
  item.hidden = (item.hidden || 0) + dt;
  if (item.hidden >= 0.22) {
    item.done = true;
    game.hides += 1;
    game.score += POINTS.hide;
    game.gap = Math.min(CHASE.maxGap, game.gap + CHASE.hideGain);
    startSearch(game);
    report(game, 'hide', { item });
  }
}

function checkNearMiss(game, item) {
  if (item.passed || item.done || (item.effect !== 'wound' && item.effect !== 'trip')) return;
  const behind = item.kind === 'knife' ? item.x - item.w / 2 > TURKEY.x + 26 : item.x + item.w / 2 < TURKEY.x - 26;
  if (!behind) return;
  item.passed = true;
  if (game.turkey.hurtTime <= 0) {
    game.score += POINTS.nearMiss;
    report(game, 'dodge', { item });
  }
}

function resolveContacts(game, dt) {
  const { turkey } = game;
  const body = turkeyBox(turkey);
  for (const item of game.items) {
    if (item.done) continue;
    if (item.kind === 'knife' && item.warn > 0) continue;
    if (item.effect === 'hide') {
      tryHiding(game, item, dt);
      continue;
    }
    checkNearMiss(game, item);
    if (!overlaps(body, itemBox(item))) continue;
    if (item.effect === 'trip' || item.effect === 'wound') {
      // A dash bursts through anything that would only trip.
      if (turkey.dashTime > 0 && item.effect === 'trip') {
        item.done = true;
        item.smashed = true;
        report(game, 'smash', { item });
      } else if (turkey.hurtTime <= 0 && turkey.dashTime <= 0) {
        item.passed = true;
        hurt(game, item);
      }
    } else {
      collect(game, item);
    }
  }
}

function finish(game, outcome) {
  game.outcome = outcome;
  report(game, outcome);
}

export function updateRun(game, dt, wantsDuck) {
  if (game.outcome) return;
  const { turkey } = game;
  game.time += dt;
  game.speed = currentSpeed(game);
  const travelled = game.speed * dt;
  game.scroll += travelled;
  game.meters += travelled / PACE.pixelsPerMeter;

  if (updateTurkey(turkey, dt, wantsDuck, game.speed)) {
    report(game, 'land');
    // A jump pressed just before landing goes off the moment the feet touch.
    if (turkey.jumpBuffer > 0) {
      turkey.jumpBuffer = 0;
      pressJump(game);
    }
  }
  advanceStage(game);

  const exitNear = !game.endless && game.meters > ESCAPE_METERS - 40;
  if (!exitNear && updateSpawner(game.spawner, dt, game) === 'knife') report(game, 'throw');

  for (const item of game.items) updateItem(item, dt, game.speed);
  resolveContacts(game, dt);
  game.items = game.items.filter((item) => !isGone(item) && (!item.done || item.effect === 'hide'));

  // He creeps up a little faster on every stage; a dash buys time back.
  let drift = CHASE.driftPerSecond - game.stageIndex * CHASE.stageGrip;
  if (turkey.dashTime > 0) drift += DASH.gapGain / DASH.seconds;
  game.gap = Math.min(CHASE.maxGap, game.gap + drift * dt);
  updateFarmer(game, dt);

  if (turkey.feathers <= 0 || game.gap <= 0) {
    game.gap = Math.max(0, game.gap);
    finish(game, 'caught');
  } else if (!game.endless && game.meters >= ESCAPE_METERS) {
    game.escaped = true;
    game.score += POINTS.escape + turkey.feathers * 250;
    finish(game, 'escaped');
  }
}

// After a clean escape the player may keep running, round the farm again.
export function keepRunning(game) {
  game.endless = true;
  game.outcome = null;
  game.items = [];
  game.lap = 2;
  game.stageIndex = 0;
  game.stage = STAGES[0];
  teachStage(game.spawner, game.stage.id);
  game.spawner.wait = 1.4;
}

export function totalScore(game) {
  return game.score + Math.floor(game.meters);
}
