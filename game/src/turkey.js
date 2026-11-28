// The player's body: jumping, flapping, ducking and dashing.
import { VIEW, TURKEY, DASH } from './config.js';

export function createTurkey() {
  return {
    y: VIEW.ground,
    vy: 0,
    grounded: true,
    flapReady: true,
    ducking: false,
    dashTime: 0,
    hurtTime: 0,
    tripTime: 0,
    feathers: TURKEY.maxFeathers,
    energy: 40,
    stride: 0,
  };
}

// Returns the kind of jump that happened ('jump', 'flap') or null.
export function jumpTurkey(turkey) {
  if (turkey.grounded) {
    turkey.vy = -TURKEY.jumpSpeed;
    turkey.grounded = false;
    turkey.flapReady = true;
    return 'jump';
  }
  if (turkey.flapReady) {
    turkey.vy = -TURKEY.flapSpeed;
    turkey.flapReady = false;
    return 'flap';
  }
  return null;
}

export function dashTurkey(turkey) {
  if (turkey.dashTime > 0 || turkey.energy < DASH.cost) return false;
  turkey.energy -= DASH.cost;
  turkey.dashTime = DASH.seconds;
  return true;
}

export function updateTurkey(turkey, dt, wantsDuck, speed) {
  turkey.ducking = wantsDuck && turkey.grounded;
  let pull = TURKEY.gravity;
  if (wantsDuck && !turkey.grounded) pull += TURKEY.fastFall;
  if (!turkey.grounded) {
    turkey.vy += pull * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= VIEW.ground) {
      turkey.y = VIEW.ground;
      turkey.vy = 0;
      turkey.grounded = true;
    }
  }
  turkey.dashTime = Math.max(0, turkey.dashTime - dt);
  turkey.hurtTime = Math.max(0, turkey.hurtTime - dt);
  turkey.tripTime = Math.max(0, turkey.tripTime - dt);
  turkey.stride += dt * speed * 0.045;
}

export function turkeyBox(turkey) {
  const height = turkey.ducking ? TURKEY.duckHeight : TURKEY.standHeight;
  return {
    left: TURKEY.x - TURKEY.width / 2,
    right: TURKEY.x + TURKEY.width / 2,
    top: turkey.y - height,
    bottom: turkey.y,
  };
}
