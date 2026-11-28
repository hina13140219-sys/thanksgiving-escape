// Backdrops for the three stages, drawn in parallax layers.
import { blob, shape, slab, stroke, label, grain, INK } from './brush.js';
import { drawPumpkin } from './hazardArt.js';
import { VIEW } from '../config.js';

const { width: W, height: H, ground: G } = VIEW;

function sky(ctx, top, bottom) {
  const wash = ctx.createLinearGradient(0, 0, 0, G);
  wash.addColorStop(0, top);
  wash.addColorStop(1, bottom);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);
}

// Calls `paint` for every copy of a repeating prop that is on screen.
function repeat(scroll, depth, every, paint) {
  const offset = scroll * depth;
  const first = Math.floor(offset / every) - 1;
  for (let n = first; n < first + W / every + 3; n += 1) paint(n * every - offset, n);
}

function hills(ctx, scroll, depth, baseY, colour, swell) {
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 20) {
    const wx = x + scroll * depth;
    ctx.lineTo(x, baseY + Math.sin(wx / 170) * swell + Math.sin(wx / 71) * swell * 0.35);
  }
  ctx.lineTo(W, H);
  ctx.fillStyle = colour;
  ctx.fill();
}

function tree(ctx, x, y, n) {
  slab(ctx, x - 7, y - 62, 14, 62, 3, '#6b4226', 2);
  const crown = ['#d4531c', '#e8891d', '#b83a20', '#e5ab22'][Math.floor(grain(n) * 4)];
  blob(ctx, x - 26, y - 70, 28, 24, crown, 0, 2);
  blob(ctx, x + 26, y - 72, 28, 24, crown, 0, 2);
  blob(ctx, x, y - 96, 36, 32, crown, 0, 2);
}

function barn(ctx, x, y) {
  slab(ctx, x, y - 110, 150, 110, 2, '#a83a28');
  shape(ctx, [[x - 12, y - 108], [x + 30, y - 168], [x + 120, y - 168], [x + 162, y - 108]], '#6d2418');
  slab(ctx, x + 48, y - 70, 54, 70, 2, '#7c2a1c');
  stroke(ctx, [[x + 48, y - 70], [x + 102, y]], '#f1d9b5', 4);
  stroke(ctx, [[x + 102, y - 70], [x + 48, y]], '#f1d9b5', 4);
  blob(ctx, x + 75, y - 130, 13, 13, '#f6d27a', 0, 3);
}

// A post-and-rail fence along the back of the farmyard.
function fenceRow(ctx, scroll) {
  stroke(ctx, [[0, 389], [W, 389]], '#8a5a34', 6);
  stroke(ctx, [[0, 404], [W, 404]], '#8a5a34', 6);
  repeat(scroll, 0.6, 64, (x) => slab(ctx, x, 377, 10, 40, 2, '#a8703c', 2));
}

// A scarecrow keeping watch over the corn, sometimes with a crow for company.
function scarecrow(ctx, x, n) {
  const base = 430;
  for (const [from, to] of [[[x, base], [x, base - 120]], [[x - 48, base - 92], [x + 48, base - 92]]]) {
    stroke(ctx, [from, to], INK, 9);
    stroke(ctx, [from, to], '#8a5a34', 5);
  }
  shape(ctx, [[x - 30, base - 98], [x + 30, base - 98], [x + 22, base - 50], [x - 22, base - 50]], '#c8402c');
  stroke(ctx, [[x - 26, base - 80], [x + 26, base - 80]], '#e97720', 3);
  stroke(ctx, [[x - 9, base - 98], [x - 11, base - 52]], '#e97720', 3);
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k += 1) stroke(ctx, [[x + side * 48, base - 92], [x + side * (57 + k * 3), base - 99 + k * 6]], '#f2c14e', 2.5);
  }
  for (let k = -2; k <= 2; k += 1) stroke(ctx, [[x + k * 6, base - 50], [x + k * 8, base - 39]], '#f2c14e', 2.5);
  blob(ctx, x, base - 116, 15, 15, '#e6c99a');
  blob(ctx, x - 5, base - 119, 2, 2, INK, 0, 0);
  blob(ctx, x + 5, base - 119, 2, 2, INK, 0, 0);
  stroke(ctx, [[x - 7, base - 110], [x - 3, base - 108], [x + 3, base - 108], [x + 7, base - 110]], INK, 2);
  blob(ctx, x, base - 128, 22, 5, '#b8862f');
  slab(ctx, x - 11, base - 146, 22, 18, 6, '#b8862f');
  if (grain(n) > 0.45) {
    blob(ctx, x + 36, base - 101, 9, 7, '#2b2b33');
    blob(ctx, x + 43, base - 108, 5, 5, '#2b2b33');
    shape(ctx, [[x + 47, base - 110], [x + 54, base - 107], [x + 47, base - 105]], '#f2c14e', 1);
  }
}

// A soft halo of light around the sun.
function sunGlow(ctx, x, y, radius, colour) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, colour);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

// A puffy cloud: a few overlapping blobs with no outline, lit on top.
function cloud(ctx, x, y, s, colour) {
  blob(ctx, x, y, 38 * s, 15 * s, colour, 0, 0);
  blob(ctx, x - 26 * s, y + 2 * s, 24 * s, 12 * s, colour, 0, 0);
  blob(ctx, x + 18 * s, y - 10 * s, 26 * s, 17 * s, colour, 0, 0);
  blob(ctx, x - 8 * s, y - 12 * s, 18 * s, 13 * s, colour, 0, 0);
}

// Dark tufts along the very bottom of the screen, nearer than the path, so
// the scene reads in depth even when it stands still.
function foreground(ctx, scroll, colour) {
  repeat(scroll, 1.3, 150, (x, n) => {
    for (let k = 0; k < 5; k += 1) {
      const bx = x + k * 10 + grain(n + k) * 12;
      const tall = 14 + grain(n * 3 + k) * 26;
      shape(ctx, [[bx - 7, H + 2], [bx + 1, H - tall], [bx + 7, H + 2]], colour, 0);
    }
  });
}

function groundStrip(ctx, scroll, soil, edge, tuft) {
  ctx.fillStyle = soil;
  ctx.fillRect(0, G, W, H - G);
  ctx.fillStyle = edge;
  ctx.fillRect(0, G, W, 12);
  repeat(scroll, 1, 46, (x, n) => {
    const y = G + 24 + grain(n) * 58;
    blob(ctx, x + grain(n + 9) * 30, y, 7 + grain(n + 2) * 6, 3, tuft, grain(n + 5) * 2 - 1, 0);
  });
}

function farmyard(ctx, scroll) {
  sky(ctx, '#7ec3e6', '#ffe2ad');
  sunGlow(ctx, 800, 100, 150, 'rgba(255,236,160,0.55)');
  blob(ctx, 800, 100, 46, 46, '#ffd75e', 0, 0);
  repeat(scroll, 0.04, 420, (x, n) => cloud(ctx, x + grain(n) * 160, 64 + grain(n + 3) * 80, 0.8 + grain(n + 5) * 0.6, 'rgba(255,255,255,0.9)'));
  // The farthest hills fade into the haze; nearer ones are richer.
  hills(ctx, scroll, 0.04, 284, '#efc690', 16);
  hills(ctx, scroll, 0.08, 300, '#d98a45', 26);
  hills(ctx, scroll, 0.16, 345, '#b9692f', 20);
  repeat(scroll, 0.3, 640, (x) => barn(ctx, x + 180, 408));
  repeat(scroll, 0.42, 260, (x, n) => tree(ctx, x + grain(n) * 120, 420 + grain(n + 4) * 10, n));
  ctx.fillStyle = '#c98f45';
  ctx.fillRect(0, 414, W, G - 414);
  fenceRow(ctx, scroll);
  repeat(scroll, 0.7, 190, (x, n) => drawPumpkin(ctx, x + grain(n) * 90, 426, 9 + grain(n + 1) * 8));
  groundStrip(ctx, scroll, '#8a5a2c', '#c9973f', '#e0762a');
  foreground(ctx, scroll, '#5b3416');
}

function field(ctx, scroll) {
  sky(ctx, '#5b3f7e', '#ff9d57');
  sunGlow(ctx, 710, 270, 220, 'rgba(255,200,110,0.5)');
  blob(ctx, 710, 270, 70, 70, '#ffcf62', 0, 0);
  repeat(scroll, 0.03, 460, (x, n) => cloud(ctx, x + grain(n) * 180, 88 + grain(n + 7) * 70, 0.9 + grain(n + 2) * 0.5, 'rgba(255,172,140,0.55)'));
  hills(ctx, scroll, 0.035, 292, '#b0646a', 22);
  hills(ctx, scroll, 0.07, 305, '#8f4a52', 30);
  hills(ctx, scroll, 0.14, 350, '#7a3b34', 18);
  // Rows of dry corn and tied corn shocks.
  repeat(scroll, 0.35, 22, (x, n) => {
    const tall = 62 + grain(n) * 30;
    stroke(ctx, [[x, 424], [x + 4, 424 - tall]], '#b8862f', 5);
    stroke(ctx, [[x + 2, 424 - tall * 0.55], [x + 17, 424 - tall * 0.75]], '#c99a3a', 3);
  });
  repeat(scroll, 0.45, 760, (x, n) => scarecrow(ctx, x + 300 + grain(n) * 120, n));
  repeat(scroll, 0.55, 300, (x, n) => {
    const cx = x + grain(n) * 100;
    shape(ctx, [[cx - 38, 436], [cx - 6, 358], [cx + 6, 358], [cx + 38, 436]], '#d9a845', 2);
    stroke(ctx, [[cx - 14, 386], [cx + 14, 386]], '#7a3b22', 5);
    drawPumpkin(ctx, cx + 56, 424, 15);
  });
  ctx.fillStyle = '#9c5f2c';
  ctx.fillRect(0, 428, W, G - 428);
  groundStrip(ctx, scroll, '#6e3f22', '#a66c2c', '#d99a32');
  foreground(ctx, scroll, '#3e2216');
}

function kitchenWindow(ctx, x) {
  slab(ctx, x, 120, 150, 120, 6, '#8a5a34');
  slab(ctx, x + 9, 129, 132, 102, 2, '#ffb868', 2);
  blob(ctx, x + 105, 205, 26, 20, '#d4531c', 0, 0);
  blob(ctx, x + 45, 214, 30, 16, '#b83a20', 0, 0);
  stroke(ctx, [[x + 75, 129], [x + 75, 231]], '#8a5a34', 6);
  stroke(ctx, [[x + 9, 178], [x + 141, 178]], '#8a5a34', 6);
  shape(ctx, [[x - 2, 118], [x + 44, 118], [x + 4, 205]], '#b8352a', 2);
  shape(ctx, [[x + 152, 118], [x + 106, 118], [x + 146, 205]], '#b8352a', 2);
  // Late sun through the glass, slanting down the wall to the counter.
  ctx.globalAlpha = 0.16;
  shape(ctx, [[x + 10, 236], [x + 140, 236], [x + 196, 322], [x + 50, 322]], '#ffe2a0', 0);
  ctx.globalAlpha = 1;
}

// A string of paper autumn leaves along the top of the kitchen wall.
function garland(ctx, scroll) {
  const colours = ['#d4531c', '#e8891d', '#b83a20', '#e5ab22'];
  repeat(scroll, 0.3, 240, (x) => {
    const points = [];
    for (let k = 0; k <= 12; k += 1) points.push([x + k * 20, 16 + Math.sin((k / 12) * Math.PI) * 24]);
    stroke(ctx, points, '#6b4226', 2);
    for (let k = 1; k < 12; k += 2) blob(ctx, points[k][0], points[k][1] + 9, 6, 9, colours[k % 4], 0.3, 1.5);
  });
}

// The wall calendar, with Thanksgiving dinner circled in red.
function calendar(ctx, x) {
  slab(ctx, x, 120, 72, 86, 4, '#fff6e6');
  slab(ctx, x, 120, 72, 22, 4, '#b8352a');
  label(ctx, 'NOV', x + 36, 132, 13, '#fff6d8', { outline: null });
  label(ctx, '26', x + 36, 170, 28, INK, { outline: null });
  ctx.beginPath();
  ctx.ellipse(x + 36, 170, 25, 18, -0.1, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#d4231c';
  ctx.stroke();
  label(ctx, 'DINNER!', x + 36, 196, 10, '#d4231c', { outline: null });
}

// A wicker horn of plenty spilling autumn fruit onto the counter.
function cornucopia(ctx, x, y) {
  shape(ctx, [[x - 26, y - 30], [x + 4, y - 26], [x + 26, y - 8], [x + 30, y], [x - 26, y]], '#b07a44');
  for (let k = 0; k < 3; k += 1) stroke(ctx, [[x - 18 + k * 13, y - 27], [x - 14 + k * 13, y - 2]], '#8a5a34', 2);
  stroke(ctx, [[x + 26, y - 8], [x + 40, y - 20], [x + 46, y - 12]], INK, 6);
  stroke(ctx, [[x + 26, y - 8], [x + 40, y - 20], [x + 46, y - 12]], '#b07a44', 3);
  blob(ctx, x - 30, y - 10, 9, 9, '#c8402c', 0, 2);
  blob(ctx, x - 16, y - 6, 7, 6, '#7a3f7a', 0, 2);
  blob(ctx, x - 42, y - 4, 6, 6, '#7a3f7a', 0, 2);
  drawPumpkin(ctx, x - 52, y - 8, 9);
}

// A pumpkin pie cooling on the counter, with a dab of cream.
function pie(ctx, x, y) {
  shape(ctx, [[x - 27, y - 11], [x + 27, y - 11], [x + 21, y], [x - 21, y]], '#c98a3e', 2);
  blob(ctx, x, y - 11, 27, 6, '#e0a24f', 0, 2);
  blob(ctx, x, y - 11, 21, 4, '#d9641a', 0, 0);
  blob(ctx, x + 5, y - 13, 6, 2.5, '#fff6e0', 0, 0);
}

function kitchen(ctx, scroll) {
  sky(ctx, '#f6d9a6', '#eec081');
  repeat(scroll, 0.3, 56, (x) => {
    ctx.fillStyle = 'rgba(190,110,50,0.18)';
    ctx.fillRect(x, 0, 24, 330);
  });
  repeat(scroll, 0.3, 480, (x) => {
    kitchenWindow(ctx, x + 120);
    calendar(ctx, x + 488);
  });
  garland(ctx, scroll);
  repeat(scroll, 0.3, 480, (x, n) => {
    slab(ctx, x + 330, 190, 120, 10, 3, '#8a5a34', 2);
    for (let i = 0; i < 3; i += 1) {
      slab(ctx, x + 340 + i * 36, 160, 24, 30, 6, ['#e8e0cc', '#c8743a', '#7f9a4c'][(i + (n & 1)) % 3], 2);
    }
  });
  // Counters and cupboards along the wall.
  ctx.fillStyle = '#9a6536';
  ctx.fillRect(0, 330, W, G - 330);
  ctx.fillStyle = '#d8c2a0';
  ctx.fillRect(0, 322, W, 14);
  repeat(scroll, 0.55, 118, (x, n) => {
    slab(ctx, x + 8, 350, 102, 82, 5, '#b17a46', 2);
    blob(ctx, x + 96, 390, 4, 4, '#f2c14e', 0, 1.5);
    if (grain(n) > 0.75) drawPumpkin(ctx, x + 60, 308, 13);
    else if (grain(n) > 0.55) cornucopia(ctx, x + 66, 322);
    else if (grain(n) < 0.3) pie(ctx, x + 58, 322);
  });
  // Checked floor tiles.
  ctx.fillStyle = '#e9d3ac';
  ctx.fillRect(0, G, W, H - G);
  repeat(scroll, 1, 96, (x) => {
    ctx.fillStyle = '#a8472c';
    ctx.fillRect(x, G, 48, 32);
    ctx.fillRect(x + 48, G + 32, 48, 32);
    ctx.fillRect(x, G + 64, 48, 32);
  });
  stroke(ctx, [[0, G], [W, G]], '#5a2c14', 4);
}

const STAGE_PAINTERS = { farmyard, field, kitchen };

export function drawScenery(ctx, stageId, scroll) {
  STAGE_PAINTERS[stageId](ctx, scroll);
}

function plank(ctx, from, to, width) {
  stroke(ctx, [from, to], INK, width + 5);
  stroke(ctx, [from, to], '#b07a44', width);
}

// Where one stage meets the next: an open farm gate into the harvest field,
// and the corner of the farmhouse at the kitchen door.
export function drawStageGate(ctx, x, stageId) {
  if (stageId === 'field') {
    for (const px of [x - 64, x + 64]) slab(ctx, px - 9, G - 182, 18, 182, 3, '#8a5a34');
    slab(ctx, x - 84, G - 198, 168, 18, 4, '#6d4527');
    for (const dy of [-112, -72, -32]) plank(ctx, [x + 74, G + dy], [x + 136, G + dy - 12], 8);
    plank(ctx, [x + 74, G - 32], [x + 136, G - 124], 6);
    slab(ctx, x - 78, G - 240, 156, 36, 7, '#e8c67a');
    label(ctx, 'HARVEST FIELD', x, G - 222, 17, '#6d2418', { outline: null });
  } else if (stageId === 'kitchen') {
    slab(ctx, x - 36, -10, 72, G + 10, 0, '#d9b98c');
    for (let y = 18; y < G; y += 26) stroke(ctx, [[x - 34, y], [x + 34, y]], '#b8946a', 3);
    stroke(ctx, [[x - 36, -10], [x - 36, G]], INK, 3);
    stroke(ctx, [[x + 36, -10], [x + 36, G]], INK, 3);
    slab(ctx, x - 58, G - 252, 116, 36, 7, '#3f7d3a');
    label(ctx, 'KITCHEN', x, G - 234, 19, '#fff6d8', { outline: null });
    slab(ctx, x - 44, G - 6, 88, 9, 3, '#b8352a', 2);
  }
}

// The back door to freedom, standing at the end of the kitchen.
export function drawExit(ctx, x) {
  slab(ctx, x - 62, G - 200, 124, 200, 6, '#6a4326');
  const glow = ctx.createLinearGradient(0, G - 190, 0, G);
  glow.addColorStop(0, '#9bd4f0');
  glow.addColorStop(1, '#ffe9a8');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 50, G - 188, 100, 188);
  tree(ctx, x + 6, G, 3);
  shape(ctx, [[x + 50, G - 188], [x + 92, G - 176], [x + 92, G - 8], [x + 50, G]], '#a8703c');
  slab(ctx, x - 40, G - 232, 80, 28, 6, '#3f7d3a');
  ctx.font = '800 18px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff6d8';
  ctx.fillText('EXIT', x, G - 218);
}
