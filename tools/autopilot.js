// Play-test bot, used by tools/simulate.mjs and tools/playtest.mjs; it is not
// part of the game. It steers with the same controls a player has.
// `skill.miss` is its chance of failing to react to any one danger, rolled
// once per danger with `skill.random`, so it plays like a person of that skill.
import { TURKEY } from '../game/src/config.js';
import { pressJump, pressDash, pressPie } from '../game/src/rules.js';

function fumbles(thing, skill) {
  if (thing.botMiss === undefined) thing.botMiss = skill.random() < skill.miss;
  return thing.botMiss;
}

// Decides what to do this frame. Returns whether the duck key is held.
export function steer(game, skill = { miss: 0, random: Math.random }) {
  const { turkey, speed, farmer } = game;
  let duck = false;
  for (const item of game.items) {
    if (item.done || fumbles(item, skill)) continue;
    const ahead = item.x - item.w / 2 - (TURKEY.x + TURKEY.width / 2);
    const behind = item.x + item.w / 2 < TURKEY.x - TURKEY.width / 2;
    if (item.kind === 'knife') {
      if (item.warn > 0) continue;
      const closing = TURKEY.x - item.x;
      if (item.low && closing > 0 && closing < 150 && turkey.grounded) pressJump(game);
      if (!item.low && closing > -60 && closing < 190) duck = true;
      continue;
    }
    if (behind) continue;
    const time = ahead / speed;
    if (item.effect === 'hide') {
      if (Math.abs(item.x - TURKEY.x) < item.w / 2) duck = true;
    } else if (item.kind === 'pie') {
      // Only jump for it when nothing will be in the way on the way down.
      const busy = game.items.some((other) => {
        if (other.done || other.kind === 'knife' || (other.effect !== 'trip' && other.effect !== 'wound')) return false;
        const dx = other.x - TURKEY.x;
        return Math.abs(dx) < 220 || (dx > 0 && dx / speed < 0.9);
      });
      if (!busy && turkey.grounded && time < 0.22 && time > 0) pressJump(game);
    } else if (item.kind === 'washline' || item.kind === 'potrack') {
      if (time < 0.22) duck = true;
    } else if (item.kind === 'oven') {
      if (turkey.grounded && time < 0.3 && time > 0) pressJump(game);
      else if (!turkey.grounded && turkey.flapReady && turkey.vy > -260) pressJump(game);
    } else if (item.effect === 'trip' || item.effect === 'wound') {
      if (turkey.grounded && time < 0.2 && time > 0) pressJump(game);
    }
  }
  // Jump the farmer's lunge just before he dives.
  if (farmer.lunge === 'windup') {
    if (!fumbles(farmer, skill) && farmer.timer < 0.25 && turkey.grounded) pressJump(game);
  } else {
    farmer.botMiss = undefined;
  }
  if (turkey.energy >= 100 && game.gap < 45) pressDash(game);
  // Save the pie for when he is close.
  if (game.pie && game.gap < 35 && farmer.search <= 0) pressPie(game);
  return duck;
}
