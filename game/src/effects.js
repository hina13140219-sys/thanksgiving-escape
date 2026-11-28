// Short-lived decoration: drifting leaves, flying bits, floating words and shake.
import { blob, label } from './art/brush.js';
import { VIEW } from './config.js';

const LEAF_COLOURS = ['#d4531c', '#e8891d', '#b83a20', '#e5ab22', '#8e3b17'];

export function createEffects() {
  const leaves = [];
  for (let i = 0; i < 34; i += 1) {
    leaves.push({
      x: Math.random() * VIEW.width,
      y: Math.random() * VIEW.height,
      size: 4 + Math.random() * 6,
      fall: 24 + Math.random() * 40,
      spin: Math.random() * 6,
      colour: LEAF_COLOURS[i % LEAF_COLOURS.length],
    });
  }
  return { leaves, bits: [], words: [], shake: 0, flash: 0, flashColour: '#ff3b1f' };
}

export function burst(fx, x, y, colour, count = 12) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const force = 70 + Math.random() * 230;
    fx.bits.push({ x, y, vx: Math.cos(angle) * force, vy: Math.sin(angle) * force - 120, life: 0.7, colour, size: 3 + Math.random() * 5 });
  }
}

export function shout(fx, text, x, y, colour = '#fff3c4', size = 24) {
  fx.words.push({ text, x, y, colour, size, life: 1.1 });
}

export function jolt(fx, strength, colour = null) {
  fx.shake = Math.max(fx.shake, strength);
  if (colour) {
    fx.flash = 0.35;
    fx.flashColour = colour;
  }
}

export function updateEffects(fx, dt, wind) {
  for (const leaf of fx.leaves) {
    leaf.spin += dt * 3;
    leaf.x -= (wind * 0.25 + 30 + Math.sin(leaf.spin) * 40) * dt;
    leaf.y += leaf.fall * dt;
    if (leaf.x < -12 || leaf.y > VIEW.height + 12) {
      leaf.x = Math.random() * VIEW.width * 1.4;
      leaf.y = -12;
    }
  }
  for (const bit of fx.bits) {
    bit.life -= dt;
    bit.vy += 900 * dt;
    bit.x += bit.vx * dt;
    bit.y += bit.vy * dt;
  }
  for (const word of fx.words) {
    word.life -= dt;
    word.y -= 46 * dt;
  }
  fx.bits = fx.bits.filter((bit) => bit.life > 0);
  fx.words = fx.words.filter((word) => word.life > 0);
  fx.shake = Math.max(0, fx.shake - dt * 40);
  fx.flash = Math.max(0, fx.flash - dt);
}

export function drawLeaves(ctx, fx) {
  for (const leaf of fx.leaves) {
    blob(ctx, leaf.x, leaf.y, leaf.size, leaf.size * 0.5, leaf.colour, leaf.spin, 0);
  }
}

export function drawBursts(ctx, fx) {
  for (const bit of fx.bits) {
    ctx.globalAlpha = Math.min(1, bit.life * 2);
    blob(ctx, bit.x, bit.y, bit.size, bit.size * 0.6, bit.colour, bit.x / 20, 0);
  }
  ctx.globalAlpha = 1;
  for (const word of fx.words) {
    ctx.globalAlpha = Math.min(1, word.life * 2.5);
    label(ctx, word.text, word.x, word.y, word.size, word.colour);
  }
  ctx.globalAlpha = 1;
}
