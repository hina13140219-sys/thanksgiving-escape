// What can be met on the way: obstacles, hiding places and treats.
// Each kind says how big its hitbox is and what touching it does.
import { VIEW } from './config.js';

const G = VIEW.ground;

export const KINDS = {
  hay:     { w: 54, h: 44, top: G - 44, effect: 'trip' },
  fence:   { w: 26, h: 52, top: G - 52, effect: 'trip' },
  crate:   { w: 50, h: 48, top: G - 48, effect: 'trip' },
  washline:{ w: 96, h: 110, top: G - 152, effect: 'trip' },
  pitchfork: { w: 30, h: 66, top: G - 66, effect: 'wound' },
  oven:    { w: 78, h: 112, top: G - 112, effect: 'wound' },
  // The pans hang from the ceiling, so the only way past is underneath.
  potrack: { w: 120, h: G - 42, top: 0, effect: 'wound' },
  knife:   { w: 48, h: 16, top: G - 56, effect: 'wound' },
  cleaver: { w: 30, h: 52, top: -60, effect: 'wound' },
  cornpatch: { w: 200, h: 118, top: G - 118, effect: 'hide' },
  table:   { w: 210, h: 92, top: G - 92, effect: 'hide' },
  corn:    { w: 22, h: 30, top: G - 40, effect: 'corn' },
  pumpkin: { w: 36, h: 30, top: G - 34, effect: 'pumpkin' },
  quill:   { w: 26, h: 34, top: G - 150, effect: 'heal' },
  // A pumpkin pie up in the air: worth a jump, because it buys a breather.
  pie:     { w: 40, h: 28, top: G - 122, effect: 'pie' },
};

export function createItem(kind, x, extra = {}) {
  const spec = KINDS[kind];
  return {
    kind,
    x,
    y: spec.top,
    w: spec.w,
    h: spec.h,
    effect: spec.effect,
    age: 0,
    done: false,
    passed: false,
    ...extra,
  };
}

export function itemBox(item) {
  // Trim solid hazards a little so that a graze that looks like a miss is a miss.
  const trim = item.effect === 'trip' || item.effect === 'wound' ? 6 : 0;
  return {
    left: item.x - item.w / 2 + trim,
    right: item.x + item.w / 2 - trim,
    top: item.y + trim,
    bottom: item.y + item.h - trim,
  };
}

export function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

// Moves one item. The world slides left at `speed`; thrown knives fly right
// out of the farmer's hand, and kitchen cleavers drop from the ceiling.
export function updateItem(item, dt, speed) {
  item.age += dt;
  if (item.kind === 'knife') {
    if (item.warn > 0) item.warn -= dt;
    else item.x += item.flight * dt;
    return;
  }
  item.x -= speed * dt;
  if (item.kind === 'cleaver' && item.x < item.releaseX) {
    item.fall += 1900 * dt;
    item.y = Math.min(VIEW.ground - item.h, item.y + item.fall * dt);
    if (item.y >= VIEW.ground - item.h) item.landed = true;
  }
}

export function isGone(item) {
  if (item.kind === 'knife') return item.x > VIEW.width + 80;
  return item.x + item.w / 2 < -60;
}
