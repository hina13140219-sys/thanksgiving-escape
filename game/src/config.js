// Every tuning number of the game lives here.

export const VIEW = { width: 960, height: 540, ground: 446 };

export const TURKEY = {
  x: 300,
  width: 44,
  standHeight: 62,
  duckHeight: 32,
  gravity: 2300,
  jumpSpeed: 760,
  flapSpeed: 660,
  fastFall: 2600,
  maxFeathers: 3,
  hurtGrace: 1.25,
};

export const DASH = {
  cost: 50,
  seconds: 0.9,
  maxEnergy: 100,
  perCorn: 9,
  gapGain: 14,
};

// The gap is the turkey's lead over Farmer Barnaby, from 0 (caught) to 100.
// He creeps closer all the time (faster on every stage); hiding and dashing
// shake him off, and every knock lets him catch up.
export const CHASE = {
  startGap: 60,
  maxGap: 100,
  driftPerSecond: -0.4,
  stageGrip: 0.35,
  stumbleLoss: 22,
  woundLoss: 16,
  hideGain: 18,
  searchSeconds: 1.8,
  keenGap: 40,
  lungeGap: 45,
  lungeWindup: 0.75,
  lungeDive: 0.3,
  lungeCooldown: 2.6,
  whiffGain: 12,
  pluckGain: 10,
  pieSeconds: 2.6,
  pieGain: 20,
};

// Corn eaten within this many seconds of the last keeps a chain going; every
// three in a chain raise the score multiplier, up to four times.
export const COMBO = { window: 0.8, perStep: 3, maxMultiplier: 4 };

export const PACE = {
  startSpeed: 330,
  topSpeed: 540,
  rampSeconds: 80,
  endlessExtra: 140,
  startSpacing: 1.55,
  endSpacing: 1.08,
  pixelsPerMeter: 30,
};

// Stages in running order. `at` is the distance in meters where each begins.
export const STAGES = [
  { id: 'farmyard', name: 'The Farmyard', at: 0, hint: 'Jump the hay. Duck the wash line.' },
  { id: 'field', name: 'Harvest Field', at: 280, hint: 'Duck inside tall corn to hide!' },
  { id: 'kitchen', name: 'The Kitchen', at: 600, hint: 'Ovens need a double jump!' },
];

export const ESCAPE_METERS = 960;

export const POINTS = { corn: 10, pumpkin: 60, hide: 150, nearMiss: 25, whiff: 50, escape: 1000 };
