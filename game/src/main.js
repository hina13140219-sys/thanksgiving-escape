// Entry point: owns which screen is showing and runs the frame loop.
import { VIEW, TURKEY } from './config.js';
import { createRun, updateRun, pressJump, pressDash, keepRunning, totalScore } from './rules.js';
import { farmerX } from './chase.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createEffects, updateEffects, burst, shout, jolt } from './effects.js';
import { hitTest } from './ui/buttons.js';
import { drawHud, drawBanner, hudButtons } from './ui/hud.js';
import { screenButtons, drawTitle, drawPause, drawCaught, drawEscaped } from './ui/screens.js';
import { drawRun } from './view.js';

const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d');
const SAVED = { best: 'feather-fugitive-best', muted: 'feather-fugitive-muted' };

// Saved values live in localStorage, which a private window may refuse.
function loadNumber(key) {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
}

function saveNumber(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Nothing is lost but the memory of it.
  }
}

const audio = createAudio(loadNumber(SAVED.muted) === 1);

const app = {
  state: 'title',
  game: createRun(),
  fx: createEffects(),
  best: loadNumber(SAVED.best),
  touch: window.matchMedia('(pointer: coarse)').matches,
  clock: 0,
  endClock: 0,
  banner: { title: '', hint: '', life: 0 },
  throwPose: 0,
};

function showBanner(title, hint) {
  app.banner = { title, hint, life: 3 };
}

function startRun() {
  app.game = createRun();
  app.fx.bits = [];
  app.fx.words = [];
  app.throwPose = 0;
  app.state = 'playing';
  showBanner(app.game.stage.name, app.game.stage.hint);
  audio.play('start');
}

function finishRun(outcome) {
  app.state = outcome;
  app.endClock = 0;
  const score = totalScore(app.game);
  if (score > app.best) {
    app.best = score;
    saveNumber(SAVED.best, score);
  }
}

// What the player sees and hears for each thing that happens in a run.
function react(event) {
  const { fx, game } = app;
  const x = TURKEY.x;
  const y = game.turkey.y - 70;
  const farmerHead = VIEW.ground - 150;
  audio.play(event.type);
  switch (event.type) {
    case 'corn':
      burst(fx, event.item.x, event.item.y + 14, '#ffd23c', 5);
      break;
    case 'pumpkin':
      burst(fx, event.item.x, event.item.y + 14, '#ee7f1f', 12);
      shout(fx, '+60 PUMPKIN', x + 60, y);
      break;
    case 'heal':
      shout(fx, 'GOLDEN FEATHER: +1 LIFE', x + 60, y, '#ffe14d');
      break;
    case 'hide':
      shout(fx, 'HIDDEN! He lost you  +150', x + 90, y - 50, '#b6f26a', 28);
      break;
    case 'spotted':
      shout(fx, 'THERE YOU ARE!', farmerX(game) + 50, farmerHead - 60, '#ff8a5c', 22);
      break;
    case 'dodge':
      shout(fx, '+25', x - 34, y + 6, '#fff3c4', 15);
      break;
    case 'dash':
      shout(fx, 'GOBBLE DASH!', x + 40, y, '#ffe14d', 28);
      break;
    case 'tired':
      shout(fx, 'need more corn', x, y, '#d8bd8a', 18);
      break;
    case 'trip':
      jolt(fx, 10, '#ff8a2b');
      burst(fx, x + 20, game.turkey.y - 20, '#c9591d', 14);
      shout(fx, 'TRIPPED! He is gaining', x + 60, y, '#ff8a5c', 26);
      break;
    case 'wound':
      jolt(fx, 16, '#ff2a1a');
      burst(fx, x, game.turkey.y - 34, '#e88a24', 24);
      shout(fx, 'OUCH! -1 LIFE', x + 60, y, '#ff6a4c', 30);
      break;
    case 'smash':
      jolt(fx, 6);
      burst(fx, event.item.x, VIEW.ground - 30, '#e7b23f', 22);
      shout(fx, 'SMASH!', event.item.x, y, '#ffd45a', 26);
      break;
    case 'whiff':
      jolt(fx, 6);
      burst(fx, x - 40, VIEW.ground - 6, '#c98f45', 16);
      shout(fx, 'WHIFF!  +50', x + 40, y - 30, '#ffe14d', 30);
      break;
    case 'plucked':
      jolt(fx, 16, '#ff2a1a');
      burst(fx, x - 30, game.turkey.y - 40, '#e88a24', 26);
      shout(fx, 'PLUCKED! -1 LIFE', x + 60, y, '#ff6a4c', 30);
      break;
    case 'throw':
      app.throwPose = 1;
      break;
    case 'stage': {
      const newLap = event.lap > 1 && event.stage.id === 'farmyard';
      showBanner(event.stage.name, newLap ? `Lap ${event.lap}: faster this time!` : event.stage.hint);
      break;
    }
    case 'caught':
    case 'escaped':
      finishRun(event.type);
      break;
    default:
      break;
  }
}

function press(id) {
  // A short pause on the end screens so a frantic last tap does not skip them.
  const ended = app.state === 'caught' || app.state === 'escaped';
  if (ended && app.endClock < 0.6) return;
  if (id === 'start' || id === 'restart') startRun();
  else if (id === 'menu') app.state = 'title';
  else if (id === 'pause' && app.state === 'playing') app.state = 'paused';
  else if (id === 'resume') app.state = 'playing';
  else if (id === 'endless') {
    keepRunning(app.game);
    app.state = 'playing';
    showBanner('ROUND THE FARM AGAIN', 'He got the door open. How far can you go?');
  } else if (id === 'jump') pressJump(app.game);
  else if (id === 'dash') pressDash(app.game);
}

function visibleButtons() {
  return app.state === 'playing' ? hudButtons(app.touch) : screenButtons(app.state);
}

const input = createInput(canvas, {
  jump() {
    audio.wake();
    if (app.state === 'playing') pressJump(app.game);
  },
  dash() {
    if (app.state === 'playing') pressDash(app.game);
  },
  confirm() {
    audio.wake();
    if (app.state === 'title') press('start');
    else if (app.state === 'paused') press('resume');
    else if (app.state === 'caught') press('restart');
    else if (app.state === 'escaped') press('endless');
  },
  pause() {
    if (app.state === 'playing') app.state = 'paused';
    else if (app.state === 'paused') app.state = 'playing';
  },
  restart() {
    if (app.state !== 'title') press('restart');
  },
  mute() {
    audio.wake();
    const muted = audio.toggleMute();
    saveNumber(SAVED.muted, muted ? 1 : 0);
    shout(app.fx, muted ? 'sound off' : 'sound on', VIEW.width - 80, 168, '#ffffff', 18);
  },
  blur() {
    if (app.state === 'playing') app.state = 'paused';
  },
  hitButton(point) {
    audio.wake();
    return hitTest(visibleButtons(), point);
  },
  press,
  pointerKind(touch) {
    app.touch = touch;
  },
  isPlaying: () => app.state === 'playing',
});

function update(dt) {
  if (app.state === 'paused') return;
  app.clock += dt;
  app.endClock += dt;
  if (app.state === 'playing') {
    updateRun(app.game, dt, input.isDucking());
    const urgency = 1 - Math.min(1, app.game.gap / 100);
    audio.music(dt, urgency);
    app.banner.life -= dt;
    app.throwPose = Math.max(0, app.throwPose - dt * 1.4);
  }
  for (const event of app.game.events.splice(0)) react(event);
  updateEffects(app.fx, dt, app.state === 'playing' ? app.game.speed : 60);
}

// Draw at the screen's own sharpness: the world stays 960 x 540 units.
function fitCanvas() {
  const shown = canvas.getBoundingClientRect().width || VIEW.width;
  const ideal = (shown * (window.devicePixelRatio || 1)) / VIEW.width;
  const scale = Math.min(2.5, Math.max(1, Math.round(ideal * 4) / 4));
  const width = Math.round(VIEW.width * scale);
  if (canvas.width !== width) {
    canvas.width = width;
    canvas.height = Math.round(VIEW.height * scale);
  }
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
}

function render() {
  fitCanvas();
  const info = { touch: app.touch, best: app.best, muted: audio.isMuted() };
  if (app.state === 'title') {
    drawTitle(ctx, app.clock, app.fx, info);
  } else if (app.state === 'caught') {
    drawCaught(ctx, app.game, app.endClock, app.best);
  } else if (app.state === 'escaped') {
    drawEscaped(ctx, app.game, app.endClock, app.fx, app.best);
  } else {
    drawRun(ctx, app.game, app.fx, app);
    drawHud(ctx, app.game, info);
    if (app.state === 'paused') drawPause(ctx);
    else drawBanner(ctx, app.banner.title, app.banner.hint, app.banner.life);
  }
}

let last = performance.now();
function frame(now) {
  // Long gaps (a hidden tab) are cut short so nothing jumps through the turkey.
  const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A handle for play-testing from the browser console (tools/playtest.mjs uses it).
window.featherFugitive = { app, update, render, press, startRun };
