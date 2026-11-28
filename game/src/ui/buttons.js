// Buttons drawn on the canvas. Each screen lists the ones it shows, and the
// same list answers "what did the player click?".
import { slab, label, INK } from '../art/brush.js';

export function button(id, x, y, w, h, text, tone = 'main') {
  return { id, x, y, w, h, text, tone };
}

const TONES = { main: '#e8671d', plain: '#7a4a24', pad: 'rgba(58,32,18,0.55)' };

export function drawButton(ctx, item) {
  const { x, y, w, h } = item;
  if (item.tone !== 'pad') slab(ctx, x, y + 5, w, h, 14, INK, 0);
  slab(ctx, x, y, w, h, 14, TONES[item.tone], 3);
  label(ctx, item.text, x + w / 2, y + h / 2 + 1, Math.min(26, h * 0.45), '#fff6d8');
}

export function hitTest(buttons, point) {
  const found = buttons.find((b) => point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h);
  return found ? found.id : null;
}
