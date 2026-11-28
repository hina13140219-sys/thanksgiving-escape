// Feats: small goals remembered between runs, so there is always a reason to
// run again. Each one is a test on the run in progress.
import { ESCAPE_METERS, STAGES } from './config.js';

export const FEATS = [
  { id: 'getaway', name: 'Clean Getaway', hint: 'Escape with all 3 lives', icon: 'feather', met: (g) => g.outcome === 'escaped' && g.turkey.feathers >= 3 },
  { id: 'disguise', name: 'Master of Disguise', hint: 'Hide 6 times in one run', icon: 'corn-stalk', met: (g) => g.hides >= 6 },
  { id: 'whiffs', name: 'Butterfingers Barnaby', hint: 'Make the farmer miss 3 lunges in one run', icon: 'star', met: (g) => g.whiffs >= 3 },
  { id: 'cornfed', name: 'Corn-Fed', hint: 'Eat 40 corn in one run', icon: 'corn', met: (g) => g.corn >= 40 },
  { id: 'pumpkins', name: 'Pumpkin Picker', hint: 'Grab 5 pumpkins in one run', icon: 'pumpkin', met: (g) => g.pumpkins >= 5 },
  { id: 'lap', name: 'Round Two', hint: 'Escape, keep running, and reach the field again', icon: 'door', met: (g) => g.endless && g.meters >= ESCAPE_METERS + STAGES[1].at },
];

// The feats this run has just earned that were not earned before.
export function checkFeats(game, earned) {
  return FEATS.filter((feat) => !earned.has(feat.id) && feat.met(game));
}

export function nextFeat(earned) {
  return FEATS.find((feat) => !earned.has(feat.id)) || null;
}
