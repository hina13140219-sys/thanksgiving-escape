// Farmer Barnaby: straw hat, denim overalls and a very keen carving knife.
import { blob, shadedBlob, shadedSlab, shape, slab, stroke, INK } from './brush.js';

export function drawBlade(ctx, length) {
  slab(ctx, -12, -4, 16, 8, 3, '#6b3a1c', 2);
  shape(ctx, [[4, -6], [length, -5], [length + 12, 0], [length - 6, 6], [4, 5]], '#e8eef4', 2);
  stroke(ctx, [[9, -2], [length - 4, -2]], '#ffffff', 2);
}

function drawLeg(ctx, hipX, swing) {
  const kneeX = hipX + Math.sin(swing) * 22;
  const footX = kneeX + Math.sin(swing - 0.4) * 20;
  const footY = -Math.max(0, Math.cos(swing)) * 10;
  stroke(ctx, [[hipX, -48], [kneeX, -26], [footX, footY - 5]], INK, 17);
  stroke(ctx, [[hipX, -48], [kneeX, -26], [footX, footY - 5]], '#3f5f8f', 12);
  slab(ctx, footX - 8, footY - 9, 24, 10, 5, '#4a2c17', 2);
}

function star(ctx, x, y, r) {
  const points = [];
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 ? r * 0.45 : r;
    points.push([x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]);
  }
  shape(ctx, points, '#ffe14d', 2);
}

// A plucked tail feather, held up like a trophy.
function drawTrophyFeather(ctx) {
  blob(ctx, 4, -16, 7, 18, '#e88a24', 0.25);
  blob(ctx, 8, -31, 5, 5, '#fff0cf', 0, 1.5);
  stroke(ctx, [[-1, 2], [7, -28]], INK, 2);
}

// Draws the farmer with his feet on (x, y). `fury` from 0 to 1 reddens him,
// `lean` tips him forward for a dive, `dizzy` circles stars over a missed grab
// and `prize` swaps the knife for a plucked feather.
export function drawFarmer(ctx, x, y, { stride = 0, raise = 0, fury = 0, size = 1, idle = false, lean = 0, dizzy = false, prize = false } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  if (lean) ctx.rotate(lean);
  const swing = idle ? 0.25 : Math.sin(stride) * 0.9;
  drawLeg(ctx, -6, -swing);
  drawLeg(ctx, 8, swing);

  const bob = idle ? 0 : Math.abs(Math.cos(stride)) * 4;
  ctx.translate(0, -bob);
  ctx.rotate(idle ? 0 : 0.12);
  // Plaid shirt, then the overalls on top.
  shadedSlab(ctx, -20, -102, 42, 58, 14, '#b8352a', '#93261d');
  for (let i = -12; i <= 14; i += 13) stroke(ctx, [[i, -98], [i, -50]], '#e4685a', 3);
  stroke(ctx, [[-17, -84], [19, -84]], '#7d1f18', 3);
  shadedSlab(ctx, -18, -72, 38, 30, 8, '#4a6fa5', '#36568a');
  stroke(ctx, [[-12, -98], [-8, -70]], '#4a6fa5', 7);
  stroke(ctx, [[14, -98], [10, -70]], '#4a6fa5', 7);
  blob(ctx, -8, -68, 3, 3, '#f2c14e', 0, 1);
  blob(ctx, 10, -68, 3, 3, '#f2c14e', 0, 1);

  // Head
  const angry = fury > 0.55;
  const skin = angry ? '#ef8f6d' : '#f1bb8e';
  shadedBlob(ctx, 5, -118, 19, 19, skin, angry ? '#d07052' : '#d99a6c', '#ffe2c4');
  blob(ctx, 1, -111, 4, 2.5, 'rgba(220,90,70,0.45)', 0, 0);
  blob(ctx, 12, -107, 15, 9, '#8a4b22', 0.1, 2);
  blob(ctx, 21, -117, 6, 5, '#e89a76', 0, 2);
  blob(ctx, 23, -119, 2, 1.4, '#fff1e0', 0, 0);
  blob(ctx, 14, -123, 3, 3, INK, 0, 0);
  stroke(ctx, [[8, -131], [21, -126]], INK, 4);
  // The hat brim shades his brow.
  ctx.globalAlpha = 0.2;
  blob(ctx, 8, -129, 17, 4, INK, 0.05, 0);
  ctx.globalAlpha = 1;
  // Straw hat
  blob(ctx, 4, -133, 32, 6, '#e6b84f', 0.05);
  for (let i = -20; i <= 26; i += 9) stroke(ctx, [[4 + i, -135], [7 + i, -131]], '#c99a35', 2);
  shadedSlab(ctx, -12, -154, 32, 21, 9, '#e6b84f', '#c79a35');
  slab(ctx, -12, -141, 32, 6, 1, '#9a2f23', 1.5);
  if (dizzy) {
    for (let i = 0; i < 3; i += 1) {
      const angle = stride * 2 + (i * Math.PI * 2) / 3;
      star(ctx, 5 + Math.cos(angle) * 30, -160 + Math.sin(angle) * 8, 7);
    }
  }

  // Knife arm; `raise` swings it over his head just before a throw.
  const reach = 0.15 - raise * 1.9 + (idle ? 0 : Math.sin(stride) * 0.15);
  ctx.translate(8, -90);
  ctx.rotate(reach);
  stroke(ctx, [[0, 0], [30, 8]], INK, 16);
  stroke(ctx, [[0, 0], [30, 8]], '#b8352a', 11);
  blob(ctx, 34, 9, 8, 8, skin, 0, 2);
  ctx.translate(38, 7);
  if (prize) {
    drawTrophyFeather(ctx);
  } else {
    ctx.rotate(-0.9);
    drawBlade(ctx, 36);
  }
  ctx.restore();
}
