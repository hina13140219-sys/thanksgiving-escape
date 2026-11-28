// Short-lived decoration: drifting leaves, flying bits, dust, things left
// lying on the ground, floating words and shake.
import { blob, label, stroke } from './art/brush.js';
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
  return { leaves, bits: [], words: [], puffs: [], debris: [], rings: [], shake: 0, flash: 0, flashColour: '#ff3b1f' };
}

export function clearEffects(fx) {
  fx.bits = [];
  fx.words = [];
  fx.puffs = [];
  fx.debris = [];
  fx.rings = [];
}

// A ring of light that pops outward where something good was picked up.
export function ring(fx, x, y, colour) {
  fx.rings.push({ x, y, colour, r: 6, life: 0.3 });
}

// A little cloud of dust kicked up from the ground.
export function puff(fx, x, y, size = 10) {
  fx.puffs.push({ x, y, size, life: 0.45, max: 0.45 });
}

// Feathers knocked loose or straw from a smashed bale: they fall, settle on
// the ground and are left behind as the run goes on.
export function scatter(fx, kind, x, y, count) {
  for (let i = 0; i < count; i += 1) {
    fx.debris.push({
      kind,
      x: x + (Math.random() - 0.5) * 30,
      y: y + (Math.random() - 0.5) * 20,
      vx: (Math.random() - 0.5) * 120,
      vy: -80 - Math.random() * 120,
      spin: Math.random() * 6,
      landed: false,
      life: 5,
    });
  }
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
  for (const pop of fx.rings) {
    pop.life -= dt;
    pop.r += dt * 110;
    pop.x -= wind * dt;
  }
  fx.rings = fx.rings.filter((pop) => pop.life > 0);
  for (const cloud of fx.puffs) {
    cloud.life -= dt;
    cloud.x -= wind * dt;
    cloud.size += dt * 26;
  }
  for (const piece of fx.debris) {
    piece.life -= dt;
    piece.x -= wind * dt;
    if (piece.landed) continue;
    const feather = piece.kind === 'feather';
    piece.spin += dt * 5;
    piece.vy = Math.min(piece.vy + 300 * dt, feather ? 70 : 420);
    piece.x += (piece.vx + (feather ? Math.sin(piece.spin) * 45 : 0)) * dt;
    piece.y += piece.vy * dt;
    if (piece.y >= VIEW.ground - 2) {
      piece.y = VIEW.ground - 2;
      piece.landed = true;
    }
  }
  fx.bits = fx.bits.filter((bit) => bit.life > 0);
  fx.words = fx.words.filter((word) => word.life > 0);
  fx.puffs = fx.puffs.filter((cloud) => cloud.life > 0);
  fx.debris = fx.debris.filter((piece) => piece.life > 0 && piece.x > -30);
  fx.shake = Math.max(0, fx.shake - dt * 40);
  fx.flash = Math.max(0, fx.flash - dt);
}

export function drawLeaves(ctx, fx) {
  for (const leaf of fx.leaves) {
    blob(ctx, leaf.x, leaf.y, leaf.size, leaf.size * 0.5, leaf.colour, leaf.spin, 0);
  }
}

// Dust and the things lying on the ground, drawn behind the runners.
export function drawGroundEffects(ctx, fx) {
  for (const piece of fx.debris) {
    ctx.globalAlpha = Math.min(1, piece.life);
    if (piece.kind === 'feather') {
      const tilt = piece.landed ? 1.35 : Math.sin(piece.spin) * 0.8;
      blob(ctx, piece.x, piece.y - 4, 4, 10, '#d9641a', tilt, 1.5);
      blob(ctx, piece.x + Math.sin(tilt) * 8, piece.y - 4 - Math.cos(tilt) * 8, 3, 3, '#fff0cf', 0, 0);
    } else {
      const angle = piece.landed ? 0.15 : piece.spin;
      const dx = Math.cos(angle) * 7;
      const dy = Math.sin(angle) * 7;
      stroke(ctx, [[piece.x - dx, piece.y - 2 - dy], [piece.x + dx, piece.y - 2 + dy]], '#e7b23f', 3);
    }
  }
  for (const cloud of fx.puffs) {
    ctx.globalAlpha = (cloud.life / cloud.max) * 0.55;
    blob(ctx, cloud.x, cloud.y - cloud.size * 0.5, cloud.size, cloud.size * 0.6, '#d8b98a', 0, 0);
  }
  ctx.globalAlpha = 1;
}

export function drawBursts(ctx, fx) {
  for (const pop of fx.rings) {
    ctx.globalAlpha = Math.max(0, pop.life / 0.3);
    ctx.beginPath();
    ctx.arc(pop.x, pop.y, pop.r, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = pop.colour;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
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
