// Real-browser play test. Starts headless Chrome with its sound off, plays the
// game through the DevTools protocol with the play-test bot, reports page
// errors and every request, and saves canvas captures of chosen moments.
//   node tools/playtest.mjs <output folder> [seed]
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { startServer } from '../serve.mjs';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const out = resolve(process.argv[2] || 'captures');
const seed = Number(process.argv[3]) || 7;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function launch() {
  const profile = await mkdtemp(join(tmpdir(), 'ff-chrome-'));
  const child = spawn(CHROME, [
    '--headless=new', '--mute-audio', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--window-size=960,540', 'about:blank',
  ]);
  for (let i = 0; i < 100; i += 1) {
    await wait(100);
    try {
      const [port] = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n');
      const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = pages.find((p) => p.type === 'page');
      if (page) return { child, profile, url: page.webSocketDebuggerUrl };
    } catch {
      // Chrome is still starting.
    }
  }
  throw new Error('Chrome did not start');
}

async function connect(url, problems, requests) {
  const socket = new WebSocket(url);
  await new Promise((ok, bad) => { socket.onopen = ok; socket.onerror = bad; });
  const pending = new Map();
  let next = 0;
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    } else if (message.method === 'Runtime.exceptionThrown') {
      problems.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    } else if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
      problems.push(`${message.params.entry.text} ${message.params.entry.url || ''}`);
    } else if (message.method === 'Network.requestWillBeSent') {
      requests.push(message.params.request.url);
    }
  };
  const send = (method, params = {}) => new Promise((done) => {
    next += 1;
    pending.set(next, done);
    socket.send(JSON.stringify({ id: next, method, params }));
  });
  const run = async (expression) => {
    const reply = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (reply.result.exceptionDetails) throw new Error(reply.result.exceptionDetails.exception?.description || reply.result.exceptionDetails.text);
    return reply.result.result.value;
  };
  return { send, run, close: () => socket.close() };
}

// Runs before the game: seeds Math.random so a run can be replayed, and lets
// the test stop the game's own frame loop to step it frame by frame.
const PAGE_SETUP = `(() => {
  let s = ${seed} >>> 0;
  window.reseed = (n) => { s = n >>> 0; };
  Math.random = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const realFrame = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => (window.frozen ? 0 : realFrame(callback));
})();`;

// The bot's source, turned into a plain script that reaches the live game,
// and the helpers that play until a chosen moment.
async function helperScript() {
  const source = await readFile(new URL('./autopilot.js', import.meta.url), 'utf8');
  const body = source.replace(/^import .*$/gm, '').replace(/export function (\w+)/g, 'window.$1 = function $1');
  return `(async () => {
    const { TURKEY } = await import('/src/config.js');
    const { pressJump, pressDash, pressPie } = await import('/src/rules.js');
    ${body}
    window.hunt = (condition, miss, limitSeconds) => {
      const ff = window.featherFugitive;
      const skill = { miss, random: Math.random };
      let duck = false;
      const setDuck = (want) => {
        if (want === duck) return;
        duck = want;
        window.dispatchEvent(new KeyboardEvent(duck ? 'keydown' : 'keyup', { code: 'ArrowDown' }));
      };
      for (let i = 0; i < limitSeconds * 60; i += 1) {
        const { app } = ff;
        if (condition(app)) { setDuck(false); return true; }
        if (app.state === 'playing') setDuck(window.steer(app.game, skill));
        else if (app.state === 'caught' || app.state === 'escaped') { setDuck(false); app.endClock = 1; ff.press('restart'); }
        else if (app.state === 'title') ff.press('start');
        ff.update(1 / 60);
      }
      setDuck(false);
      return false;
    };
    window.stepFrames = (frames) => { for (let i = 0; i < frames; i += 1) window.featherFugitive.update(1 / 60); };
    window.snap = () => { window.featherFugitive.render(); return document.getElementById('screen').toDataURL('image/jpeg', 0.92); };
    // The same frame in grey: dangers should still stand out by value alone.
    window.snapGray = () => {
      window.featherFugitive.render();
      const screen = document.getElementById('screen');
      const grey = document.createElement('canvas');
      grey.width = screen.width;
      grey.height = screen.height;
      const g = grey.getContext('2d');
      g.filter = 'grayscale(1)';
      g.drawImage(screen, 0, 0);
      return grey.toDataURL('image/jpeg', 0.9);
    };
    window.coverScore = (app) => {
      const g = app.game;
      if (app.state !== 'playing' || g.stage.id !== 'kitchen' || app.banner.life > 0 || g.turkey.hurtTime > 0) return 0;
      // A clean picture of a chase: no dash blur, no farmer standing about
      // searching, and no big floating words over the turkey.
      if (g.turkey.dashTime > 0 || g.farmer.search > 0) return 0;
      // A mid-air dive covers the labels; the wind-up before it reads far better.
      if (g.farmer.lunge === 'dive' || g.farmer.lunge === 'sprawl') return 0;
      if (app.fx.words.some((w) => w.size > 16 && w.life > 0.2 && Math.abs(w.x - 300) < 240 && w.y > 140 && w.y < 440)) return 0;
      // The turkey must be in the air over an oven; everything else is a bonus.
      if (g.turkey.grounded || !g.items.some((i) => i.kind === 'oven' && Math.abs(i.x - 300) < 28)) return 0;
      const onScreen = (i) => i.x > 30 && i.x < 930;
      let score = 3;
      if (g.items.some((i) => i.kind === 'knife' && i.warn <= 0 && i.x > 60 && i.x < 280)) score += 3;
      if (g.items.some((i) => (i.kind === 'cleaver' || i.kind === 'potrack') && onScreen(i))) score += 1;
      if (g.items.some((i) => i.effect === 'corn' && onScreen(i))) score += 1;
      if (g.gap < 35) score += 2;
      else if (g.gap < 50) score += 1;
      if (g.farmer.lunge === 'windup') score += 2;
      return score;
    };
  })()`;
}

const server = await startServer(0);
const PORT = server.address().port;
const chrome = await launch();
const problems = [];
const requests = [];
const page = await connect(chrome.url, problems, requests);
const saved = [];

async function capture(name, grey = false) {
  const data = await page.run(grey ? 'snapGray()' : 'snap()');
  const bytes = Buffer.from(data.split(',')[1], 'base64');
  await writeFile(join(out, `${name}.jpg`), bytes);
  saved.push(`${name} (${Math.round(bytes.length / 1024)} KiB)`);
}

async function scene(name, condition, miss, { limit = 900, after = 0 } = {}) {
  const found = await page.run(`hunt((app) => ${condition}, ${miss}, ${limit})`);
  if (!found) {
    console.log(`scene not found: ${name}`);
    return false;
  }
  if (after) await page.run(`stepFrames(${after})`);
  await capture(name);
  return true;
}

async function key(code, down) {
  await page.run(`window.dispatchEvent(new KeyboardEvent('${down ? 'keydown' : 'keyup'}', { code: '${code}', bubbles: true }))`);
}

async function click(x, y) {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
}

const state = () => page.run('featherFugitive.app.state');

try {
  await mkdir(out, { recursive: true });
  await page.send('Runtime.enable');
  await page.send('Log.enable');
  await page.send('Network.enable');
  await page.send('Page.enable');
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: PAGE_SETUP });
  await page.send('Emulation.setDeviceMetricsOverride', { width: 960, height: 540, deviceScaleFactor: 1, mobile: false });
  await page.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await wait(2000);
  await page.run(await helperScript());
  console.log('canvas size:', await page.run(`(() => { const c = document.getElementById('screen'); return c.width + 'x' + c.height; })()`));
  await capture('title');

  // Real input on the live page, with the game's own frame loop running.
  await click(480, 474);
  console.log('after clicking RUN FOR IT:', await state());
  await wait(300);
  await key('Space', true);
  await key('Space', false);
  await wait(120);
  console.log('turkey airborne after Space:', await page.run('!featherFugitive.app.game.turkey.grounded'));

  // From here the test steps the game itself, one frame at a time, from a
  // fresh seed, so the same seed always plays the same scenes.
  await page.run('window.frozen = true');
  await wait(100);
  await page.run(`reseed(${seed})`);
  await page.run(`featherFugitive.press('restart')`);

  if (await scene('yard-dangers', `app.game.stage.id === 'farmyard' && app.game.items.some((i) => (i.kind === 'hay' || i.kind === 'washline') && i.hint && i.x > 430 && i.x < 640)`, 0)) {
    await capture('yard-dangers-grey', true);
  }
  await scene('yard-knife',`app.game.stage.id === 'farmyard' && app.banner.life <= 0 && app.game.items.some((i) => i.kind === 'knife' && i.warn <= 0 && i.x > 150 && i.x < 270)`, 0);
  await scene('gate-field', `app.game.meters > 266 && app.game.meters < 268`, 0);
  await scene('field-hide', `app.game.stage.id === 'field' && app.banner.life <= 0 && app.game.farmer.search > 1.3 && app.game.items.some((i) => i.kind === 'cornpatch' && i.hidden && Math.abs(i.x - 300) < 70)`, 0.05);
  if (await scene('pie-held', `app.game.pie && app.state === 'playing' && app.banner.life <= 0 && app.game.turkey.grounded`, 0.05, { limit: 1500 })) {
    await page.run(`featherFugitive.press('pie')`);
    await scene('pie-eat', `app.game.farmer.eating && app.game.farmer.search < 2.0`, 0, { limit: 10 });
  }
  await scene('gate-kitchen',`app.game.meters > 584 && app.game.meters < 586`, 0);
  await scene('exit', `!app.game.endless && app.game.meters > 946`, 0);
  await scene('escaped', `app.state === 'escaped'`, 0, { after: 70 });

  await page.run(`featherFugitive.app.endClock = 1; featherFugitive.press('endless')`);
  console.log('after KEEP RUNNING:', await state(), await page.run('featherFugitive.app.game.stage.id'));
  await scene('endless-start', `app.game.endless && app.game.meters > 966`, 0);
  await scene('endless-field', `app.game.endless && app.game.stage.id === 'field'`, 0, { limit: 120 });

  await page.run(`featherFugitive.app.endClock = 1; featherFugitive.press('restart')`);
  await scene('lunge-windup', `app.game.farmer.lunge === 'windup' && app.game.farmer.timer < 0.3 && app.game.turkey.hurtTime <= 0`, 0.2);
  await scene('lunge-dive', `app.game.farmer.lunge === 'dive' && app.game.farmer.timer < 0.1`, 0.2);
  await scene('whiff', `app.game.farmer.lunge === 'sprawl' && app.game.farmer.dodged && app.game.farmer.timer < 0.55`, 0.2);
  await scene('plucked', `app.game.farmer.lunge === 'sprawl' && !app.game.farmer.dodged && app.game.farmer.timer < 0.4`, 0.5);
  // The best cover first: an oven jump with the farmer right behind; else any clean oven jump.
  if (!(await scene('cover', 'coverScore(app) >= 7', 0.15, { limit: 4000 }))) await scene('cover', 'coverScore(app) >= 5', 0.12, { limit: 3000 });
  await scene('caught', `app.state === 'caught' && app.game.meters > 620 && /oven|carving knife/.test(app.game.cause)`, 0.2, { limit: 6000, after: 80 });

  // A real click on TRY AGAIN, then a player who does nothing at all.
  await click(359, 490);
  console.log('after clicking TRY AGAIN:', await state());
  await page.run(`(() => { const ff = featherFugitive; for (let i = 0; i < 60 * 120 && ff.app.state === 'playing'; i += 1) ff.update(1 / 60); })()`);
  console.log('a player who does nothing ends:', await state(), Math.round(await page.run('featherFugitive.app.game.meters')), 'm');
  await page.run('stepFrames(80)');
  await capture('caught-idle');

  await key('KeyR', true);
  await key('KeyR', false);
  await key('KeyP', true);
  await key('KeyP', false);
  console.log('after R then P:', await state());
  await capture('paused');
  await key('KeyP', true);
  await key('KeyP', false);
  console.log('after P again:', await state());

  // Back to the title after all that play: the feats earned so far and the best score show.
  await page.run(`(() => { const ff = featherFugitive; for (let i = 0; i < 60 * 120 && ff.app.state === 'playing'; i += 1) ff.update(1 / 60); ff.app.endClock = 1; ff.press('menu'); })()`);
  console.log('feats earned in this browser:', await page.run('[...featherFugitive.app.feats].join(", ")'), '| state:', await state());
  await page.run('stepFrames(90)');
  await capture('title-after');
  await page.run(`featherFugitive.press('start')`);

  // Touch: a tap jumps, holding the DUCK pad ducks, and the pads appear.
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const touch = (type, x, y) => page.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await touch('touchStart', 600, 300);
  await touch('touchEnd');
  console.log('a tap jumps:', await page.run('!featherFugitive.app.game.turkey.grounded'), '| touch mode:', await page.run('featherFugitive.app.touch'));
  await page.run('stepFrames(60)');
  await touch('touchStart', 93, 493);
  await page.run('stepFrames(2)');
  console.log('holding the DUCK pad ducks:', await page.run('featherFugitive.app.game.turkey.ducking'));
  await capture('touch-pads');
  await touch('touchEnd');
  await page.run('stepFrames(2)');
  console.log('letting go stands up:', await page.run('!featherFugitive.app.game.turkey.ducking'));
} finally {
  const outside = requests.filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`) && !u.startsWith('data:') && u !== 'about:blank');
  console.log('captures:', saved.join(', '));
  console.log('page errors:', problems.length ? problems : 'none');
  console.log('requests outside the game folder:', outside.length ? outside : 'none');
  page.close();
  chrome.child.kill();
  server.close();
  await wait(500);
  await rm(chrome.profile, { recursive: true, force: true }).catch(() => {});
}
