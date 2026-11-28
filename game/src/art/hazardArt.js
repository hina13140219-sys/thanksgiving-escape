// How every obstacle, hiding place and treat looks.
import { blob, shadedBlob, shadedSlab, shape, slab, stroke, label, grain, INK } from './brush.js';
import { drawBlade } from './farmerArt.js';
import { VIEW, TURKEY } from '../config.js';

const G = VIEW.ground;
// Things that can hurt wear this paint, which nothing in the scenery uses.
const DANGER_RED = '#d8322a';

function band(ctx, from, to, width = 4) {
  stroke(ctx, [from, to], INK, width + 3);
  stroke(ctx, [from, to], DANGER_RED, width);
}

function hay(ctx, item) {
  const x = item.x - 28;
  shadedSlab(ctx, x, G - 46, 56, 46, 9, '#f5bb2e', '#d29321');
  for (let i = 0; i < 14; i += 1) {
    const sx = x + 5 + grain(i) * 44;
    const sy = G - 40 + grain(i + 20) * 34;
    stroke(ctx, [[sx, sy], [sx + 8, sy - 3]], '#fde08a', 2);
  }
  band(ctx, [x + 17, G - 45], [x + 17, G - 2]);
  band(ctx, [x + 39, G - 45], [x + 39, G - 2]);
}

// A painted barrier, red with white rails, so it never passes for scenery.
function fence(ctx, item) {
  for (const dx of [-10, 10]) {
    shape(ctx, [[item.x + dx - 6, G], [item.x + dx - 6, G - 44], [item.x + dx, G - 54], [item.x + dx + 6, G - 44], [item.x + dx + 6, G]], DANGER_RED);
  }
  slab(ctx, item.x - 19, G - 38, 38, 8, 2, '#fff6e8', 2);
  slab(ctx, item.x - 19, G - 19, 38, 8, 2, '#fff6e8', 2);
}

function crate(ctx, item) {
  const x = item.x - 25;
  shadedSlab(ctx, x, G - 38, 50, 38, 3, '#c9813c', '#a3662d');
  band(ctx, [x + 4, G - 34], [x + 46, G - 4], 3);
  for (let i = 0; i < 3; i += 1) blob(ctx, x + 11 + i * 14, G - 42, 10, 9, i === 1 ? '#c8402c' : '#e97720', 0, 2);
}

// A wash line hangs too low to jump; the only way is underneath.
function washline(ctx, item) {
  const left = item.x - 56;
  for (const px of [left, item.x + 56]) {
    stroke(ctx, [[px, G - 6], [px, G - 168]], INK, 10);
    stroke(ctx, [[px, G - 6], [px, G - 168]], DANGER_RED, 6);
    blob(ctx, px, G - 170, 5, 5, '#fff6e8', 0, 2);
  }
  stroke(ctx, [[left, G - 160], [item.x, G - 150], [item.x + 56, G - 160]], INK, 3);
  const flap = Math.sin(item.age * 6) * 4;
  shape(ctx, [[item.x - 46, G - 154], [item.x - 6, G - 150], [item.x - 8 + flap, G - 48], [item.x - 44 + flap, G - 52]], '#f4efe2');
  slab(ctx, item.x + 3, G - 150, 40, 60, 3, '#b8352a');
  shape(ctx, [[item.x + 8, G - 94], [item.x + 24, G - 94], [item.x + 18 + flap, G - 46], [item.x + 6 + flap, G - 46]], '#4a6fa5');
  shape(ctx, [[item.x + 24, G - 94], [item.x + 40, G - 94], [item.x + 42 + flap, G - 46], [item.x + 28 + flap, G - 46]], '#4a6fa5');
}

function pitchfork(ctx, item) {
  blob(ctx, item.x, G - 5, 24, 9, '#d9a63c');
  stroke(ctx, [[item.x, G - 4], [item.x - 4, G - 44]], INK, 8);
  stroke(ctx, [[item.x, G - 4], [item.x - 4, G - 44]], '#a8703c', 4);
  const tines = [[[-17, -68], [-16, -46], [10, -44], [8, -68]], [[-4, -68], [-4, -45]]];
  for (const tine of tines) {
    const points = tine.map(([dx, dy]) => [item.x + dx, G + dy]);
    stroke(ctx, points, INK, 7);
    stroke(ctx, points, '#cfd8df', 3);
  }
}

function oven(ctx, item) {
  const x = item.x - 40;
  shadedSlab(ctx, x, G - 112, 80, 112, 8, '#5c5c65', '#43434a');
  // A cold sheen down the metal, on the side the light comes from.
  ctx.globalAlpha = 0.18;
  shape(ctx, [[x + 62, G - 110], [x + 72, G - 110], [x + 72, G - 4], [x + 62, G - 4]], '#ffffff', 0);
  ctx.globalAlpha = 1;
  slab(ctx, x + 4, G - 108, 72, 22, 4, '#6f7079', 2);
  for (let i = 0; i < 4; i += 1) blob(ctx, x + 15 + i * 17, G - 97, 5, 5, '#e9e9ee', 0, 2);
  slab(ctx, x + 9, G - 80, 62, 56, 6, '#2b1308');
  const pulse = 0.5 + Math.sin(item.age * 14) * 0.5;
  for (let i = 0; i < 5; i += 1) {
    const fx = x + 17 + i * 12;
    const tall = 18 + grain(i + Math.floor(item.age * 9)) * 24 + pulse * 6;
    shape(ctx, [[fx - 8, G - 28], [fx, G - 28 - tall], [fx + 8, G - 28]], '#ff7b1c', 0);
    shape(ctx, [[fx - 4, G - 28], [fx, G - 28 - tall * 0.55], [fx + 4, G - 28]], '#ffd34d', 0);
  }
  slab(ctx, x + 14, G - 20, 52, 7, 3, '#d8d8de', 2);
  // Heat shimmering out of the top.
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 3; i += 1) {
    const hx = x + 20 + i * 20;
    const rise = (item.age * 40 + i * 9) % 26;
    stroke(ctx, [[hx, G - 116 - rise], [hx + 5, G - 123 - rise], [hx, G - 130 - rise]], '#ffb25c', 3);
  }
  ctx.globalAlpha = 1;
}

function potrack(ctx, item) {
  const x = item.x;
  stroke(ctx, [[x - 50, 0], [x - 50, G - 172]], INK, 4);
  stroke(ctx, [[x + 50, 0], [x + 50, G - 172]], INK, 4);
  slab(ctx, x - 66, G - 176, 132, 12, 5, '#6a4326');
  const sway = Math.sin(item.age * 4) * 3;
  for (let i = 0; i < 4; i += 1) {
    const px = x - 45 + i * 30 + sway;
    const drop = 70 + (i % 2) * 22;
    stroke(ctx, [[px, G - 165], [px, G - 165 + drop]], INK, 5);
    blob(ctx, px, G - 150 + drop, 18, i % 2 ? 20 : 16, i % 2 ? '#c8743a' : '#8d949e');
    blob(ctx, px - 4, G - 155 + drop, 6, 7, i % 2 ? '#eaa067' : '#c3c9d1', 0, 0);
  }
}

function knife(ctx, item) {
  if (item.warn > 0) {
    // The warning sits at the edge the knife will come from, at its height.
    const blink = Math.floor(item.warn * 10) % 2 === 0;
    const y = item.y + 8;
    shape(ctx, [[18, y + 18], [40, y - 20], [62, y + 18]], blink ? '#ffd21f' : '#ff6a2b');
    label(ctx, '!', 40, y + 4, 24, INK, { outline: null });
    label(ctx, item.low ? 'JUMP' : 'DUCK', 74, y + 2, 20, '#fff3c4', { align: 'left' });
    return;
  }
  ctx.save();
  ctx.translate(item.x, item.y + 8);
  stroke(ctx, [[-66, -6], [-34, -6]], 'rgba(255,255,255,0.8)', 3);
  stroke(ctx, [[-78, 5], [-38, 5]], 'rgba(255,255,255,0.6)', 3);
  ctx.rotate(Math.sin(item.age * 30) * 0.12);
  ctx.translate(-14, 0);
  drawBlade(ctx, 32);
  ctx.restore();
}

function cleaver(ctx, item) {
  if (!item.landed) {
    // Shadow on the floor shows where it will strike.
    ctx.globalAlpha = 0.35;
    blob(ctx, item.x, G + 2, 26, 6, '#000', 0, 0);
    ctx.globalAlpha = 1;
  }
  ctx.save();
  ctx.translate(item.x, item.y);
  if (!item.fall) ctx.rotate(Math.sin(item.age * 12) * 0.12);
  slab(ctx, -5, -4, 10, 22, 4, '#6b3a1c', 2);
  slab(ctx, -19, 14, 38, 38, 5, '#dfe6ec');
  stroke(ctx, [[-14, 46], [14, 46]], '#ffffff', 3);
  blob(ctx, 9, 23, 4, 4, '#8d949e', 0, 2);
  ctx.restore();
}

function cornpatch(ctx, item, front) {
  // Drawn twice: tall stalks behind the turkey, a few short leaves in front of
  // it, kept low and thin so a hiding turkey can still be seen.
  const count = front ? 5 : 12;
  if (front && item.hidden) ctx.globalAlpha = 0.6;
  for (let i = 0; i < count; i += 1) {
    const x = item.x - 92 + (i / (count - 1)) * 184;
    const sway = Math.sin(item.age * 2.5 + i) * 3;
    const tall = front ? 20 + grain(i + 3) * 10 : 98 + grain(i) * 30;
    stroke(ctx, [[x, G], [x + sway, G - tall]], front ? '#a9922c' : '#8d8a2c', 7);
    for (let k = 1; k <= 3; k += 1) {
      const y = G - (tall * k) / 3.6;
      const side = (i + k) % 2 ? 1 : -1;
      blob(ctx, x + side * 13 + sway * 0.5, y - 5, 16, 4.5, front ? '#d3b640' : '#b9a738', side * -0.5, 1.5);
    }
    if (!front && i % 2 === 0) blob(ctx, x + 6 + sway, G - tall * 0.72, 6, 15, '#ffd44a', 0.35, 2);
  }
  ctx.globalAlpha = 1;
}

function table(ctx, item, front) {
  const x = item.x - 105;
  if (!front) {
    slab(ctx, x + 12, G - 80, 12, 80, 2, '#6a4326');
    slab(ctx, x + 186, G - 80, 12, 80, 2, '#6a4326');
    ctx.fillStyle = 'rgba(30,10,4,0.55)';
    ctx.fillRect(x + 6, G - 76, 198, 76);
    return;
  }
  // The long cloth hangs in front, with a scalloped hem to peek under.
  slab(ctx, x - 4, G - 92, 218, 16, 5, '#f3e6cc');
  // A hiding turkey shows faintly through the cloth.
  ctx.globalAlpha = item.hidden ? 0.72 : 1;
  for (let i = 0; i < 8; i += 1) {
    const sx = x + i * 26.25;
    slab(ctx, sx, G - 78, 26.5, 34, 3, i % 2 ? '#b8352a' : '#f3e6cc', 2);
    blob(ctx, sx + 13.2, G - 45, 13, 9, i % 2 ? '#b8352a' : '#f3e6cc', 0, 2);
  }
  ctx.globalAlpha = 1;
  blob(ctx, item.x - 50, G - 102, 20, 12, '#e97720');
  blob(ctx, item.x + 40, G - 98, 30, 7, '#d9dde2');
  blob(ctx, item.x + 40, G - 106, 16, 9, '#c46a22', 0, 2);
}

function corn(ctx, item) {
  const y = item.y + 15 + Math.sin(item.age * 6) * 3;
  blob(ctx, item.x, y, 8, 13, '#ffd23c', 0.35, 2.5);
  for (let i = -1; i <= 1; i += 1) blob(ctx, item.x + i * 2, y + i * 6, 2, 2, '#fff0a0', 0, 0);
  shape(ctx, [[item.x - 12, y + 3], [item.x - 2, y + 17], [item.x + 1, y + 6]], '#6fae3c', 2);
}

export function drawPumpkin(ctx, x, y, r) {
  shadedBlob(ctx, x - r * 0.55, y, r * 0.6, r * 0.8, '#d9641a', '#b04a12');
  shadedBlob(ctx, x + r * 0.55, y, r * 0.6, r * 0.8, '#e06c1c', '#c0561a', '#f7a65a');
  shadedBlob(ctx, x, y, r * 0.65, r * 0.9, '#ee7f1f', '#cf661a', '#ffb468');
  stroke(ctx, [[x, y - r * 0.85], [x + r * 0.22, y - r * 1.25]], '#4f7a2a', Math.max(3, r * 0.22));
}

// A pumpkin pie in its dish, with a dab of cream.
export function drawPie(ctx, x, y) {
  shape(ctx, [[x - 27, y - 11], [x + 27, y - 11], [x + 21, y], [x - 21, y]], '#c98a3e', 2);
  blob(ctx, x, y - 11, 27, 6, '#e0a24f', 0, 2);
  blob(ctx, x, y - 11, 21, 4, '#d9641a', 0, 0);
  blob(ctx, x + 5, y - 13, 6, 2.5, '#fff6e0', 0, 0);
}

// The pie to grab: up in the air and glowing, so it reads as a prize.
function pieItem(ctx, item) {
  const y = item.y + 24 + Math.sin(item.age * 4) * 4;
  ctx.globalAlpha = 0.4 + Math.sin(item.age * 6) * 0.1;
  blob(ctx, item.x, y - 8, 36, 24, '#fff3a6', 0, 0);
  ctx.globalAlpha = 1;
  drawPie(ctx, item.x, y);
}

function pumpkin(ctx, item) {
  const y = item.y + 16 + Math.sin(item.age * 4) * 3;
  ctx.globalAlpha = 0.35;
  blob(ctx, item.x, y, 27, 25, '#fff3a6', 0, 0);
  ctx.globalAlpha = 1;
  drawPumpkin(ctx, item.x, y, 17);
}

// The golden quill gives back one lost feather.
function quill(ctx, item) {
  const y = item.y + 17 + Math.sin(item.age * 5) * 5;
  ctx.globalAlpha = 0.45;
  blob(ctx, item.x, y, 24, 26, '#fff6b0', 0, 0);
  ctx.globalAlpha = 1;
  blob(ctx, item.x, y, 8, 19, '#ffc928', 0.6);
  stroke(ctx, [[item.x - 12, y + 18], [item.x + 9, y - 12]], INK, 2);
}

const PAINTERS = { hay, fence, crate, washline, pitchfork, oven, potrack, knife, cleaver, cornpatch, table, corn, pumpkin, quill, pie: pieItem };

// A shadow anchors every danger to the path; it reddens as the danger nears the turkey.
function groundShadow(ctx, item) {
  if (item.effect !== 'trip' && item.effect !== 'wound') return;
  if (item.kind === 'knife' || (item.kind === 'cleaver' && !item.landed)) return;
  const ahead = item.x - TURKEY.x;
  const danger = ahead > -40 && ahead < 380 ? Math.min(1, (380 - Math.max(0, ahead)) / 380) : 0;
  const red = Math.round(42 + 186 * danger);
  const green = Math.round(18 + 32 * danger);
  const blue = Math.round(5 + 24 * danger);
  ctx.globalAlpha = 0.3 + danger * 0.3;
  blob(ctx, item.x, G + 3, item.w * (item.kind === 'washline' ? 0.75 : 0.62), 7, `rgb(${red},${green},${blue})`, 0, 0);
  ctx.globalAlpha = 1;
}

// What to do about each kind of danger, and how high above the path to say it.
const HINTS = {
  hay: ['JUMP', 74, '#ffe14d'],
  fence: ['JUMP', 80, '#ffe14d'],
  crate: ['JUMP', 72, '#ffe14d'],
  pitchfork: ['JUMP', 94, '#ffe14d'],
  cleaver: ['JUMP', 84, '#ffe14d'],
  oven: ['DOUBLE JUMP', 140, '#ffb02e'],
  washline: ['DUCK', 192, '#8fe3ff'],
  potrack: ['DUCK', 198, '#8fe3ff'],
  cornpatch: ['HIDE: HOLD ↓', 150, '#b6f26a'],
  table: ['HIDE: HOLD ↓', 126, '#b6f26a'],
  pie: ['JUMP FOR THE PIE!', 150, '#ffd27a'],
};

// The label over the first few of each kind, while they are still ahead.
function drawHint(ctx, item) {
  const hint = HINTS[item.kind];
  if (!item.hint || !hint || item.done) return;
  const ahead = item.x - TURKEY.x;
  if (ahead < -10 || ahead > 520) return;
  if (item.kind === 'cleaver' && !item.landed) return;
  const [text, height, colour] = hint;
  const y = G - height;
  ctx.font = '800 15px "Trebuchet MS", "Segoe UI", sans-serif';
  const width = ctx.measureText(text).width + 22;
  ctx.globalAlpha = Math.min(1, (520 - ahead) / 80);
  slab(ctx, item.x - width / 2, y - 14, width, 26, 9, 'rgba(48,24,10,0.88)', 2);
  shape(ctx, [[item.x - 7, y + 12], [item.x + 7, y + 12], [item.x, y + 20]], 'rgba(48,24,10,0.88)', 0);
  label(ctx, text, item.x, y, 15, colour, { outline: null });
  ctx.globalAlpha = 1;
}

export function drawItem(ctx, item, front = false) {
  if (item.smashed) return;
  const covering = item.kind === 'cornpatch' || item.kind === 'table';
  if (front && !covering) return;
  if (!front) groundShadow(ctx, item);
  PAINTERS[item.kind](ctx, item, front);
  if (!front) drawHint(ctx, item);
}
