// The in-run display: feathers, score, distance to freedom, the farmer's
// closeness and the dash meter, plus on-screen pads for touch players.
import { slab, blob, label, stroke, INK } from '../art/brush.js';
import { button, drawButton } from './buttons.js';
import { drawPumpkin } from '../art/hazardArt.js';
import { VIEW, TURKEY, DASH, CHASE, STAGES, ESCAPE_METERS, COMBO } from '../config.js';
import { totalScore, courseMeters } from '../rules.js';

const ZONE_COLOURS = { farmyard: 'rgba(159,211,86,0.3)', field: 'rgba(240,190,70,0.35)', kitchen: 'rgba(235,110,60,0.4)' };

export function hudButtons(touch, game) {
  const list = [button('pause', VIEW.width - 56, 98, 40, 36, 'II', 'pad')];
  // Holding a pie: a button to throw it (E or Q on the keyboard).
  if (game && game.pie) list.push(button('pie', 12, 150, 168, 40, touch ? 'THROW PIE' : 'THROW PIE (E)'));
  if (touch) {
    list.push(button('duck', 18, 462, 150, 62, 'DUCK', 'pad'));
    list.push(button('jump', VIEW.width - 168, 462, 150, 62, 'JUMP', 'pad'));
    list.push(button('dash', VIEW.width - 336, 462, 150, 62, 'DASH', 'pad'));
  }
  return list;
}

function panel(ctx, x, y, w, h) {
  slab(ctx, x, y, w, h, 12, 'rgba(48,24,10,0.78)', 2);
}

function featherIcon(ctx, x, y, full) {
  blob(ctx, x, y, 7, 17, full ? '#f39a24' : 'rgba(255,255,255,0.16)', 0.55, 2);
  stroke(ctx, [[x - 11, y + 16], [x + 6, y - 9]], full ? INK : 'rgba(255,255,255,0.3)', 2);
}

function meter(ctx, x, y, w, fraction, colour) {
  slab(ctx, x, y, w, 14, 7, 'rgba(0,0,0,0.5)', 2);
  if (fraction > 0.02) slab(ctx, x + 2, y + 2, (w - 4) * Math.min(1, fraction), 10, 5, colour, 0);
}

function routeBar(ctx, game) {
  const x = 292;
  const w = 376;
  panel(ctx, x - 14, 12, w + 28, 62);
  const metres = Math.floor(game.meters);
  const heading = game.endless ? `${game.stage.name} · LAP ${game.lap} · ${metres} m` : `${game.stage.name} · ${metres} / ${ESCAPE_METERS} m`;
  label(ctx, heading, x + w / 2, 31, 18, '#fff3c4', { outline: null });
  slab(ctx, x, 48, w, 14, 7, 'rgba(0,0,0,0.5)', 2);
  // Coloured zones show where each stage of the course begins.
  const along = (meters) => x + 2 + (w - 4) * (meters / ESCAPE_METERS);
  STAGES.forEach((stage, i) => {
    const to = i + 1 < STAGES.length ? along(STAGES[i + 1].at) : x + w - 2;
    ctx.fillStyle = ZONE_COLOURS[stage.id];
    ctx.fillRect(along(stage.at), 50, to - along(stage.at), 10);
    if (i > 0) stroke(ctx, [[along(stage.at), 46], [along(stage.at), 64]], '#fff3c4', 2);
  });
  const done = Math.min(1, courseMeters(game) / ESCAPE_METERS);
  if (done > 0.01) slab(ctx, x + 2, 50, (w - 4) * done, 10, 5, '#9fd356', 0);
  blob(ctx, along(done * ESCAPE_METERS), 55, 9, 9, '#a65f33', 0, 2);
}

// How close the farmer is: the single most important thing to read.
function chaseBar(ctx, game) {
  panel(ctx, 12, 88, 214, 52);
  const lead = Math.max(0, game.gap / CHASE.maxGap);
  const danger = game.gap < 35;
  const text = danger ? 'FARMER ON YOUR TAIL!' : 'LEAD OVER FARMER';
  const blink = danger && Math.floor(game.time * 6) % 2 === 0;
  label(ctx, text, 119, 104, 14, blink ? '#ff8a5c' : '#fff3c4', { outline: null });
  meter(ctx, 24, 117, 190, lead, danger ? '#ff4d2e' : lead < 0.6 ? '#ffb02e' : '#7ccf4b');
}

// Corn eaten, pumpkins grabbed and times hidden, as small pictures with counts.
function statIcons(ctx, game) {
  const y = 55;
  const counts = [['corn', game.corn], ['pumpkin', game.pumpkins], ['hide', game.hides]];
  counts.forEach(([icon, count], i) => {
    const x = VIEW.width - 204 + i * 64;
    if (icon === 'corn') {
      blob(ctx, x, y, 4.5, 8, '#ffd23c', 0.35, 1.5);
    } else if (icon === 'pumpkin') {
      drawPumpkin(ctx, x, y + 1, 7);
    } else {
      stroke(ctx, [[x - 4, y + 8], [x - 2, y - 8]], '#9fd356', 3);
      stroke(ctx, [[x + 4, y + 8], [x + 3, y - 6]], '#9fd356', 3);
    }
    label(ctx, `×${count}`, x + 11, y, 14, '#ffd98a', { align: 'left', outline: null });
  });
}

export function drawHud(ctx, game, { touch, best, muted }) {
  panel(ctx, 12, 12, 214, 68);
  for (let i = 0; i < TURKEY.maxFeathers; i += 1) featherIcon(ctx, 42 + i * 34, 36, i < game.turkey.feathers);
  label(ctx, 'LIVES', 181, 36, 15, '#fff3c4', { outline: null });
  const ready = game.turkey.energy >= DASH.cost;
  meter(ctx, 24, 59, 118, game.turkey.energy / DASH.maxEnergy, ready ? '#ffe14d' : '#b98b2c');
  label(ctx, ready ? 'DASH!' : 'eat corn', 180, 66, 14, ready ? '#ffe14d' : '#d8bd8a', { outline: null });

  routeBar(ctx, game);
  chaseBar(ctx, game);

  panel(ctx, VIEW.width - 228, 12, 216, 76);
  label(ctx, `SCORE ${totalScore(game)}`, VIEW.width - 120, 32, 23, '#ffffff', { outline: null });
  statIcons(ctx, game);
  label(ctx, `best ${Math.max(best, totalScore(game))}`, VIEW.width - 120, 74, 13, '#d8bd8a', { outline: null });

  if (muted) label(ctx, 'SOUND OFF (M)', VIEW.width - 132, 116, 12, '#fff3c4');
  for (const item of hudButtons(touch, game)) drawButton(ctx, item);
  if (game.chain >= COMBO.perStep + 1 && game.time - game.lastCornTime < COMBO.window) {
    const multiplier = Math.min(COMBO.maxMultiplier, 1 + Math.floor((game.chain - 1) / COMBO.perStep));
    label(ctx, `CORN COMBO ×${multiplier}`, VIEW.width - 120, 152, 18, '#fff3a0');
  }
}

export function drawBanner(ctx, title, hint, life) {
  if (life <= 0) return;
  ctx.globalAlpha = Math.min(1, life * 2);
  slab(ctx, 250, 164, 460, 76, 16, 'rgba(48,24,10,0.85)', 3);
  label(ctx, title, 480, 189, 30, '#ffd45a');
  label(ctx, hint, 480, 220, 18, '#fff3c4', { outline: null });
  ctx.globalAlpha = 1;
}
