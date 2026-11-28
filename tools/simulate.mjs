// Headless balance test: plays many seeded runs with no drawing, at several
// skill levels, and prints how far each level gets.
//   node tools/simulate.mjs [runs per level]
import { createRun, updateRun, totalScore } from '../game/src/rules.js';
import { steer } from './autopilot.js';

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function play(seed, miss) {
  const game = createRun(seeded(seed));
  const skill = { miss, random: seeded(seed * 7919 + 13) };
  const counts = {};
  let frames = 0;
  while (!game.outcome && frames < 60 * 300) {
    const duck = miss < 1 ? steer(game, skill) : false;
    updateRun(game, 1 / 60, duck);
    for (const event of game.events.splice(0)) counts[event.type] = (counts[event.type] || 0) + 1;
    frames += 1;
  }
  return { game, counts, seconds: frames / 60 };
}

const RUNS = Number(process.argv[2]) || 300;
const pct = (n) => `${Math.round((n / RUNS) * 100)}%`.padStart(4);

console.log(`${RUNS} runs per skill level (miss = chance of fumbling any one danger)`);
for (const miss of [0, 0.05, 0.1, 0.15, 0.2, 0.3, 1]) {
  let escaped = 0;
  let field = 0;
  let kitchen = 0;
  let seconds = 0;
  let metres = 0;
  let score = 0;
  const totals = {};
  for (let seed = 1; seed <= RUNS; seed += 1) {
    const result = play(seed, miss);
    if (result.game.outcome === 'escaped') escaped += 1;
    if (result.game.meters >= 280) field += 1;
    if (result.game.meters >= 600) kitchen += 1;
    seconds += result.seconds;
    metres += result.game.meters;
    score += totalScore(result.game);
    for (const [type, n] of Object.entries(result.counts)) totals[type] = (totals[type] || 0) + n;
  }
  const per = (type) => ((totals[type] || 0) / RUNS).toFixed(1);
  console.log(
    `miss ${miss.toFixed(2)}  escaped ${pct(escaped)}  reached field ${pct(field)} kitchen ${pct(kitchen)}` +
      `  avg ${String(Math.round(metres / RUNS)).padStart(3)} m ${String(Math.round(seconds / RUNS)).padStart(2)} s score ${String(Math.round(score / RUNS)).padStart(4)}` +
      `  | per run: trips ${per('trip')} wounds ${per('wound')} hides ${per('hide')} lunges ${per('lungeWarn')} whiffs ${per('whiff')} plucks ${per('plucked')} knives ${per('throw')}`,
  );
}
