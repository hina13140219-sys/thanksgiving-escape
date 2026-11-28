// Farmer Barnaby's side of the chase: where he is, how he searches for a
// hidden turkey and how he lunges once he is close enough to grab.
import { TURKEY, CHASE, POINTS } from './config.js';

export function createFarmer() {
  return { shownGap: CHASE.startGap, search: 0, eating: false, lunge: 'ready', timer: 3, dodged: false };
}

// Where his feet are on screen: the bigger the turkey's lead, the further back.
export function farmerX(game) {
  return TURKEY.x - 72 - game.farmer.shownGap * 1.72;
}

export function isSearching(game) {
  return game.farmer.search > 0;
}

// The turkey vanished into cover: he stops and looks around.
export function startSearch(game) {
  const { farmer } = game;
  farmer.search = CHASE.searchSeconds;
  farmer.eating = false;
  if (farmer.lunge !== 'ready') {
    farmer.lunge = 'ready';
    farmer.timer = CHASE.lungeCooldown;
  }
}

// A pie thrown back at him: he stops to eat it, which is as good as losing the trail.
export function distract(game) {
  startSearch(game);
  game.farmer.search = CHASE.pieSeconds;
  game.farmer.eating = true;
}

function resolveGrab(game) {
  const { farmer, turkey } = game;
  if (farmer.dodged) {
    game.whiffs += 1;
    game.score += POINTS.whiff;
    game.gap = Math.min(CHASE.maxGap, game.gap + CHASE.whiffGain);
    game.events.push({ type: 'whiff' });
  } else {
    turkey.feathers -= 1;
    turkey.hurtTime = TURKEY.hurtGrace;
    game.gap = Math.min(CHASE.maxGap, game.gap + CHASE.pluckGain);
    game.cause = 'got grabbed by Farmer Barnaby';
    game.events.push({ type: 'plucked' });
  }
}

// ready -> windup (the warning) -> dive (the grab) -> sprawl -> ready.
function updateLunge(game, dt) {
  const { farmer, turkey } = game;
  farmer.timer -= dt;
  if (farmer.lunge === 'ready') {
    // He waits until the turkey has stopped blinking from its last knock, so each lunge is a fresh danger.
    if (farmer.timer <= 0 && game.gap < CHASE.lungeGap && !isSearching(game) && turkey.hurtTime <= 0) {
      farmer.lunge = 'windup';
      farmer.timer = CHASE.lungeWindup;
      game.events.push({ type: 'lungeWarn' });
    }
  } else if (farmer.lunge === 'windup') {
    if (farmer.timer <= 0) {
      farmer.lunge = 'dive';
      farmer.timer = CHASE.lungeDive;
      farmer.dodged = false;
    }
  } else if (farmer.lunge === 'dive') {
    // Off the ground or dashing at any moment of the dive: he misses.
    if (!turkey.grounded || turkey.dashTime > 0) farmer.dodged = true;
    if (farmer.timer <= 0) {
      resolveGrab(game);
      farmer.lunge = 'sprawl';
      farmer.timer = farmer.dodged ? 0.9 : 0.6;
    }
  } else if (farmer.timer <= 0) {
    farmer.lunge = 'ready';
    farmer.timer = CHASE.lungeCooldown;
  }
}

export function updateFarmer(game, dt) {
  const { farmer } = game;
  // He slides to his new place instead of jumping there.
  farmer.shownGap += (game.gap - farmer.shownGap) * Math.min(1, dt * 5);
  if (farmer.search > 0) {
    farmer.search -= dt;
    if (farmer.search <= 0) {
      farmer.eating = false;
      game.events.push({ type: 'spotted' });
    }
  }
  updateLunge(game, dt);
}
