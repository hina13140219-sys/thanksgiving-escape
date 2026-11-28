// Entry point: owns which screen is showing and runs the frame loop.
import { VIEW, TURKEY, COMBO } from './config.js';
import { createRun, updateRun, pressJump, pressDash, pressPie, keepRunning, totalScore } from './rules.js';
import { farmerX } from './chase.js';
import { checkFeats } from './feats.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createEffects, clearEffects, updateEffects, burst, shout, jolt, puff, scatter, ring } from './effects.js';
import { hitTest } from './ui/buttons.js';
import { drawHud, drawBanner, hudButtons } from './ui/hud.js';
import { screenButtons, drawTitle, drawPause, drawCaught, drawEscaped } from './ui/screens.js';
import { drawRun } from './view.js';

const canvas = document.getElementById('screen');
const ctx = canvas.getContext('2d');
const SAVED = { best: 'feather-fugitive-best', muted: 'feather-fugitive-muted', feats: 'feather-fugitive-feats' };

// Saved values live in localStorage, which a private window may refuse.
function loadText(key) {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

function saveText(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Nothing is lost but the memory of it.
  }
}

const loadNumber = (key) => Number(loadText(key)) || 0;
const saveNumber = (key, value) => saveText(key, String(value));
const loadFeats = () => new Set(loadText(SAVED.feats).split(',').filter(Boolean));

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
  freeze: 0,
  feats: loadFeats(),
  newFeats: [],
  lastStep: 0,
};

function showBanner(title, hint) {
  app.banner = { title, hint, life: 3 };
}

function startRun() {
  app.game = createRun();
  clearEffects(app.fx);
  app.throwPose = 0;
  app.freeze = 0;
  app.newFeats = [];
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
  // Corn eaten in a quick chain climbs a scale.
  audio.play(event.type, { chain: Math.max(0, (event.chain || 1) - 1) });
  switch (event.type) {
    case 'land':
      puff(fx, x - 14, VIEW.ground, 11);
      puff(fx, x + 16, VIEW.ground, 9);
      break;
    case 'corn':
      burst(fx, event.item.x, event.item.y + 14, '#ffd23c', 5);
      ring(fx, event.item.x, event.item.y + 14, '#fff3a0');
      if (event.multiplier > 1 && (event.chain - 1) % COMBO.perStep === 0) shout(fx, `CORN COMBO ×${event.multiplier}!`, x + 80, y - 60, '#fff3a0', 22);
      break;
    case 'pie':
      ring(fx, event.item.x, event.item.y + 14, '#ffd27a');
      shout(fx, app.touch ? 'GOT A PIE! Tap THROW PIE' : 'GOT A PIE! Press E to throw it', x + 100, y - 50, '#ffd27a', 20);
      break;
    case 'decoy':
      burst(fx, farmerX(game) + 40, VIEW.ground - 30, '#e0a24f', 12);
      shout(fx, "He can't resist pie!", x + 70, y - 40, '#ffd27a', 20);
      break;
    case 'pumpkin':
      burst(fx, event.item.x, event.item.y + 14, '#ee7f1f', 12);
      ring(fx, event.item.x, event.item.y + 14, '#ffd27a');
      shout(fx, '+60 PUMPKIN', x + 60, y);
      break;
    case 'heal':
      shout(fx, 'GOLDEN FEATHER: +1 LIFE', x + 60, y, '#ffe14d');
      break;
    case 'hide':
      // A new hiding place makes his last "there you are" old news.
      fx.words = fx.words.filter((word) => word.text !== 'THERE YOU ARE!');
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
      app.freeze = 0.05;
      jolt(fx, 10, '#ff8a2b');
      burst(fx, x + 20, game.turkey.y - 20, '#c9591d', 14);
      shout(fx, 'TRIPPED! He is gaining', x + 60, y, '#ff8a5c', 26);
      break;
    case 'wound':
      app.freeze = 0.09;
      jolt(fx, 16, '#ff2a1a');
      burst(fx, x, game.turkey.y - 34, '#e88a24', 24);
      scatter(fx, 'feather', x - 10, game.turkey.y - 40, 3);
      shout(fx, 'OUCH! -1 LIFE', x + 60, y, '#ff6a4c', 30);
      break;
    case 'smash':
      jolt(fx, 6);
      burst(fx, event.item.x, VIEW.ground - 30, '#e7b23f', 22);
      scatter(fx, 'straw', event.item.x, VIEW.ground - 30, 10);
      shout(fx, 'SMASH!', event.item.x, y, '#ffd45a', 26);
      break;
    case 'whiff':
      jolt(fx, 6);
      burst(fx, x - 40, VIEW.ground - 6, '#c98f45', 16);
      shout(fx, 'WHIFF!  +50', x + 40, y - 30, '#ffe14d', 30);
      break;
    case 'plucked':
      app.freeze = 0.09;
      jolt(fx, 16, '#ff2a1a');
      burst(fx, x - 30, game.turkey.y - 40, '#e88a24', 26);
      scatter(fx, 'feather', x - 30, game.turkey.y - 40, 4);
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
  else if (id === 'pie') pressPie(app.game);
}

function visibleButtons() {
  return app.state === 'playing' ? hudButtons(app.touch, app.game) : screenButtons(app.state);
}

const input = createInput(canvas, {
  jump() {
    audio.wake();
    if (app.state === 'playing') pressJump(app.game);
  },
  dash() {
    if (app.state === 'playing') pressDash(app.game);
  },
  pie() {
    if (app.state === 'playing') pressPie(app.game);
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

// A small puff of dust behind the turkey's feet on every other stride.
function kickUpDust(turkey) {
  const step = Math.floor(turkey.stride / Math.PI);
  if (step === app.lastStep) return;
  app.lastStep = step;
  if (turkey.grounded && !turkey.ducking && step % 2 === 0) puff(app.fx, TURKEY.x - 18, VIEW.ground, 6);
}

function rewardFeats() {
  for (const feat of checkFeats(app.game, app.feats)) {
    app.feats.add(feat.id);
    app.newFeats.push(feat);
    saveText(SAVED.feats, [...app.feats].join(','));
    audio.play('feat');
    shout(app.fx, `FEAT: ${feat.name}!`, VIEW.width / 2, 150, '#ffe14d', 26);
  }
}

function update(dt) {
  if (app.state === 'paused') return;
  app.clock += dt;
  app.endClock += dt;
  if (app.state === 'playing') {
    if (app.freeze > 0) {
      // A split-second hit-stop sells a hard knock; the effects keep moving.
      app.freeze -= dt;
    } else {
      updateRun(app.game, dt, input.isDucking());
      audio.music(dt, 1 - Math.min(1, app.game.gap / 100), app.game.stage.id);
      kickUpDust(app.game.turkey);
    }
    app.banner.life -= dt;
    app.throwPose = Math.max(0, app.throwPose - dt * 1.4);
  }
  for (const event of app.game.events.splice(0)) react(event);
  if (app.state !== 'title') rewardFeats();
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
  const info = { touch: app.touch, best: app.best, muted: audio.isMuted(), feats: app.feats, newFeats: app.newFeats };
  if (app.state === 'title') {
    drawTitle(ctx, app.clock, app.fx, info);
  } else if (app.state === 'caught') {
    drawCaught(ctx, app.game, app.endClock, info);
  } else if (app.state === 'escaped') {
    drawEscaped(ctx, app.game, app.endClock, app.fx, info);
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
