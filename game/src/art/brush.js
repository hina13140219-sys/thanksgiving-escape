// Small drawing helpers shared by every piece of art.

export const INK = '#3a2012';

export function blob(ctx, x, y, rx, ry, fill, tilt = 0, line = 3) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) {
    ctx.lineWidth = line;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
}

// An ellipse lit from the upper right, the one light every piece of art shares:
// a shadow crescent on the lower left, a rim of light on the upper right, then ink.
export function shadedBlob(ctx, x, y, rx, ry, fill, shade, light = null, tilt = 0, line = 3) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.16, y - ry * 0.18, rx * 0.96, ry * 0.92, tilt, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (light) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(1, rx - 2.5), Math.max(1, ry - 2.5), tilt, -1.25, 0.05);
    ctx.lineWidth = Math.max(2, Math.min(rx, ry) * 0.16);
    ctx.lineCap = 'round';
    ctx.strokeStyle = light;
    ctx.stroke();
  }
  ctx.restore();
  if (line) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
    ctx.lineWidth = line;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
}

// A rounded slab with its left side in shadow, lit from the right.
export function shadedSlab(ctx, x, y, w, h, r, fill, shade, line = 3) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = shade;
  ctx.fillRect(x - 2, y - 2, w * 0.3 + 2, h + 4);
  ctx.restore();
  if (line) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.lineWidth = line;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
}

export function shape(ctx, points, fill, line = 3) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) {
    ctx.lineWidth = line;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
}

export function slab(ctx, x, y, w, h, r, fill, line = 3) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) {
    ctx.lineWidth = line;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
}

export function stroke(ctx, points, colour, width) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = colour;
  ctx.stroke();
}

export function label(ctx, text, x, y, size, fill, { align = 'center', outline = INK, weight = 800 } = {}) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (outline) {
    ctx.lineWidth = Math.max(3, size / 6);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outline;
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

// A repeatable pseudo-random number for scenery that must not flicker.
export function grain(n) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}
