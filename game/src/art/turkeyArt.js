// Our hero: a round, wide-eyed turkey with a fan of autumn feathers.
import { blob, shadedBlob, shape, stroke, INK } from './brush.js';

const FAN = ['#8e3b17', '#c9591d', '#e88a24', '#f3b33a', '#e88a24', '#c9591d', '#8e3b17'];

function drawFan(ctx, spread, feathers) {
  for (let i = 0; i < FAN.length; i += 1) {
    const angle = -2.75 + (i / (FAN.length - 1)) * 1.75 * spread;
    ctx.save();
    ctx.rotate(angle);
    blob(ctx, 30, 0, 22, 9, FAN[i]);
    stroke(ctx, [[12, 0], [43, 0]], 'rgba(58,32,18,0.35)', 2);
    // Lost feathers leave pale tips.
    blob(ctx, 45, 0, 6, 5, i % 3 < feathers ? '#fff0cf' : '#8e6a55', 0, 0);
    ctx.restore();
  }
}

function drawLegs(ctx, stride, airborne) {
  for (const [offset, phase] of [[-6, 0], [8, Math.PI]]) {
    const swing = airborne ? -0.5 : Math.sin(stride + phase) * 0.8;
    const footX = offset + Math.sin(swing) * 15;
    const footY = airborne ? -6 : -Math.max(0, Math.cos(stride + phase)) * 6;
    stroke(ctx, [[offset, -18], [footX, footY]], '#e0861c', 5);
    stroke(ctx, [[footX, footY], [footX + 9, footY + 1]], '#e0861c', 4);
  }
}

function drawHead(ctx, x, y, mood) {
  shadedBlob(ctx, x, y, 13, 13, '#b4673a', '#8e4b27', '#e3a06e');
  blob(ctx, x + 6, y + 5, 3.5, 2.2, 'rgba(255,130,120,0.55)', 0, 0);
  blob(ctx, x + 5, y - 4, 6, 7, '#fff', 0, 2);
  blob(ctx, x + (mood === 'panic' ? 7 : 8), y - 4, mood === 'panic' ? 2 : 3, mood === 'panic' ? 2 : 3.5, INK, 0, 0);
  shape(ctx, [[x + 11, y], [x + 25, y + 3], [x + 11, y + 7]], '#f6a623', 2);
  blob(ctx, x + 10, y + 13, 4, 8, '#d8332b', 0.2, 2);
  if (mood === 'panic') {
    blob(ctx, x - 14, y - 14, 3, 5, '#aee2ff', 0.5, 1.5);
  }
}

// Draws the turkey standing on (x, y). `pose` is 'run', 'air', 'duck' or 'sit';
// `stretch` above 1 pulls it tall and thin, below 1 squashes it, keeping its bulk.
export function drawTurkey(ctx, x, y, { pose = 'run', stride = 0, feathers = 3, mood = 'run', size = 1, wing = 0, stretch = 1 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / stretch, size * stretch);
  const ducking = pose === 'duck';
  if (!ducking && pose !== 'sit') drawLegs(ctx, stride, pose === 'air');
  if (ducking) {
    ctx.translate(0, -2);
    stroke(ctx, [[-10, -4], [-22, 0]], '#e0861c', 5);
    stroke(ctx, [[8, -4], [-2, 0]], '#e0861c', 5);
  }
  const bob = pose === 'run' ? Math.abs(Math.sin(stride)) * 2.5 : 0;
  ctx.save();
  ctx.translate(-10, (ducking ? -17 : -34) - bob);
  if (ducking) ctx.scale(1, 0.55);
  drawFan(ctx, ducking ? 0.7 : 1, feathers);
  ctx.restore();

  const bodyY = (ducking ? -16 : -31) - bob;
  shadedBlob(ctx, 0, bodyY, ducking ? 28 : 23, ducking ? 13 : 20, '#7a3f1f', '#5a2c14', '#b0683a');
  blob(ctx, 8, bodyY + 5, 12, ducking ? 6 : 11, '#a65f33', 0, 0);
  const flapping = pose === 'air' ? Math.sin(wing * 26) * 0.7 - 0.4 : 0.35;
  ctx.save();
  ctx.translate(-5, bodyY - 2);
  ctx.rotate(flapping);
  shadedBlob(ctx, -6, 4, 16, ducking ? 6 : 9, '#a8501f', '#80391a', '#d9803e');
  ctx.restore();

  if (ducking) {
    drawHead(ctx, 24, -17, mood);
  } else {
    stroke(ctx, [[13, bodyY - 8], [19, bodyY - 20]], INK, 13);
    stroke(ctx, [[13, bodyY - 8], [19, bodyY - 20]], '#b4673a', 8);
    drawHead(ctx, 20, bodyY - 24, mood);
  }
  ctx.restore();
}

// The sad ending: our hero as the centrepiece of the dinner table.
export function drawRoast(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  blob(ctx, 0, 14, 124, 24, '#d9dde2');
  blob(ctx, 0, 10, 104, 16, '#f4f6f8', 0, 2);
  for (let i = -4; i <= 4; i += 1) blob(ctx, i * 24, 11 - Math.abs(i), 17, 9, i % 2 ? '#5f9a3d' : '#79b84a', i * 0.2, 2);
  blob(ctx, 0, -22, 70, 40, '#c46a22');
  blob(ctx, -12, -35, 34, 16, '#e08a32', -0.2, 0);
  for (const side of [-1, 1]) {
    blob(ctx, side * 54, -22, 30, 14, '#b85d1c', side * -0.6);
    stroke(ctx, [[side * 72, -36], [side * 84, -50]], INK, 11);
    stroke(ctx, [[side * 72, -36], [side * 84, -50]], '#fff6e0', 7);
    blob(ctx, side * 86, -53, 8, 8, '#fff6e0');
  }
  ctx.restore();
}
