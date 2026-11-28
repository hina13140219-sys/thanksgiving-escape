// Lays out the road ahead. One "beat" is one challenge; beats are spaced in
// seconds so there is always time to react, however fast the run has become.
import { VIEW, TURKEY, PACE, CHASE } from './config.js';
import { createItem } from './hazards.js';
import { farmerX, isSearching } from './chase.js';

const ENTRY_X = VIEW.width + 120;

const BEATS = {
  farmyard: [['hay', 4], ['fence', 3], ['washline', 2], ['knifeLow', 1], ['knifeHigh', 1], ['cornpatch', 1]],
  field: [['hay', 2], ['crate', 2], ['pitchfork', 3], ['cornpatch', 3], ['knifeLow', 2], ['knifeHigh', 2], ['washline', 1]],
  kitchen: [['oven', 4], ['potrack', 3], ['cleaver', 3], ['knifeLow', 2], ['knifeHigh', 2], ['table', 2], ['crate', 1]],
};

export function createSpawner(random) {
  return { random, wait: 1.4, queue: [], last: '', beats: 0 };
}

// The first beats of each stage teach its new idea in a fixed order.
export function teachStage(spawner, stageId) {
  const lessons = {
    farmyard: ['hay', 'hay', 'washline', 'knifeHigh'],
    field: ['cornpatch', 'pitchfork', 'knifeLow'],
    kitchen: ['oven', 'potrack', 'cleaver', 'table'],
  };
  spawner.queue = [...lessons[stageId]];
}

function pickWeighted(random, table, avoid) {
  const fresh = table.filter(([name]) => name !== avoid);
  const options = fresh.length ? fresh : table;
  const total = options.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = random() * total;
  for (const [name, weight] of options) {
    roll -= weight;
    if (roll <= 0) return name;
  }
  return options[0][0];
}

// A thrown knife arrives on its own clock, so it may only be thrown when no
// obstacle will reach the turkey at about the same moment.
function laneIsClear(items, speed) {
  return items.every((item) => {
    if (item.effect !== 'trip' && item.effect !== 'wound' && item.effect !== 'hide') return true;
    if (item.kind === 'knife') return false;
    const reach = (item.x - item.w / 2 - TURKEY.x) / speed;
    const leave = (item.x + item.w / 2 - TURKEY.x) / speed;
    return leave < 0.55 || reach > 2.1;
  });
}

function addTreats(spawner, game) {
  const { random } = spawner;
  const { items, speed } = game;
  const start = ENTRY_X + speed * 0.55;
  const roll = random();
  if (roll < 0.55) {
    // An arc of corn that traces a good jump.
    for (let i = 0; i < 5; i += 1) {
      const lift = Math.sin((i / 4) * Math.PI) * 78;
      items.push(createItem('corn', start + i * 38, { y: VIEW.ground - 44 - lift }));
    }
  } else if (roll < 0.8) {
    for (let i = 0; i < 4; i += 1) items.push(createItem('corn', start + i * 40));
  } else if (roll < 0.9 || game.stage.id === 'farmyard') {
    items.push(createItem('pumpkin', start + 60));
  } else {
    // Out in the field and in the kitchen, now and then, a pie to throw.
    items.push(markLesson(game, createItem('pie', start + 60)));
  }
}

// The first two of each kind in a run carry a label saying what to do, so a
// new danger is never mistaken for scenery.
function markLesson(game, item) {
  game.seen[item.kind] = (game.seen[item.kind] || 0) + 1;
  if (game.seen[item.kind] <= 2) item.hint = true;
  return item;
}

function placeBeat(beat, game) {
  const { items, speed } = game;
  if (beat === 'knifeLow' || beat === 'knifeHigh') {
    const height = beat === 'knifeLow' ? VIEW.ground - 30 : VIEW.ground - 60;
    // It leaves the farmer's hand, so the closer he is, the less time to react.
    items.push(createItem('knife', farmerX(game) + 40, { y: height, warn: 0.85, flight: 560, low: beat === 'knifeLow' }));
    return 'knife';
  }
  if (beat === 'cleaver') {
    // Released early enough that it is on the floor or falling in plain sight.
    items.push(markLesson(game, createItem('cleaver', ENTRY_X, { y: 40, fall: 0, releaseX: TURKEY.x + speed * 0.7, landed: false })));
    return beat;
  }
  items.push(markLesson(game, createItem(beat, ENTRY_X)));
  return beat;
}

export function updateSpawner(spawner, dt, game) {
  spawner.wait -= dt;
  if (spawner.wait > 0) return null;

  // He only throws while he can see the turkey, and twice as often when close.
  const searching = isSearching(game);
  const keen = game.gap < CHASE.keenGap;
  const table = BEATS[game.stage.id]
    .filter(([name]) => !(searching && name.startsWith('knife')))
    .map(([name, weight]) => [name, keen && name.startsWith('knife') ? weight * 2 : weight]);
  const beat = spawner.queue.length ? spawner.queue[0] : pickWeighted(spawner.random, table, spawner.last);
  const thrown = beat.startsWith('knife');
  if (thrown && (searching || !laneIsClear(game.items, game.speed))) {
    spawner.wait = 0.15;
    return null;
  }
  if (spawner.queue.length) spawner.queue.shift();

  const placed = placeBeat(beat, game);
  spawner.last = beat;
  spawner.beats += 1;

  const ramp = Math.min(1, game.time / PACE.rampSeconds);
  let spacing = PACE.startSpacing + (PACE.endSpacing - PACE.startSpacing) * ramp;
  spacing += spawner.random() * 0.3;
  if (beat === 'cornpatch' || beat === 'table') spacing += 0.35;
  if (thrown) spacing += 0.45;
  spawner.wait = spacing;

  if (!thrown && beat !== 'cornpatch' && beat !== 'table' && spawner.random() < 0.7) {
    addTreats(spawner, game);
  }
  if (game.turkey.feathers < TURKEY.maxFeathers && spawner.beats % 13 === 0) {
    game.items.push(createItem('quill', ENTRY_X + game.speed * 0.8));
  }
  return placed;
}
