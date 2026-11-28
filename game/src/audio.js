// All sound is synthesised on the spot: no sound files at all. Each effect is
// layered (a body plus a sparkle or a thump), the common ones wobble a little in
// pitch so they never grate, and corn eaten in a quick chain climbs a scale.

const semitones = (n) => Math.pow(2, n / 12);
// A major pentatonic scale, so any climb of the corn chain sounds tuneful.
const PENTATONIC = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
// Sounds heard over and over get a little random pitch each time.
const VARIED = new Set(['jump', 'flap', 'land', 'dodge', 'trip', 'smash']);

// Each stage's tune: a key and a four-chord loop, chords as [semitones from the key, minor?].
const STAGE_MUSIC = {
  farmyard: { key: 196, chords: [[0, false], [7, false], [9, true], [5, false]] },
  field: { key: 146.8, chords: [[0, false], [9, true], [5, false], [7, false]] },
  kitchen: { key: 220, chords: [[0, true], [8, false], [10, false], [7, false]] },
};

export function createAudio(startMuted = false) {
  let ac = null;
  let master = null;
  let muted = startMuted;
  let pitch = 1;
  let stepTimer = 0;
  let step = 0;

  // Browsers only allow sound after the player has done something.
  function wake() {
    if (!ac) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      ac = new Context();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume();
  }

  function tone(freq, length, { type = 'square', gain = 0.16, slide = 0, delay = 0 } = {}) {
    if (!ac) return;
    const start = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const env = ac.createGain();
    const from = freq * pitch;
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, from + slide * pitch), start + length);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(gain, start + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(env).connect(master);
    osc.start(start);
    osc.stop(start + length + 0.03);
  }

  function noise(length, { gain = 0.2, cutoff = 1200, kind = 'lowpass', delay = 0 } = {}) {
    if (!ac) return;
    const start = ac.currentTime + delay;
    const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * length), ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ac.createBufferSource();
    const filter = ac.createBiquadFilter();
    const env = ac.createGain();
    source.buffer = buffer;
    filter.type = kind;
    filter.frequency.value = cutoff;
    env.gain.value = gain;
    source.connect(filter).connect(env).connect(master);
    source.start(start);
  }

  // A gobble is a quick warble that falls away.
  function gobble(delay = 0) {
    for (let i = 0; i < 6; i += 1) {
      tone(520 - i * 38 + (i % 2) * 150, 0.07, { type: 'sawtooth', gain: 0.1, slide: -90, delay: delay + i * 0.055 });
    }
  }

  const crunch = (gain = 0.3) => noise(0.18, { cutoff: 900, gain });
  const arpeggio = (notes, type, length, gap, gain = 0.12) => notes.forEach((f, i) => tone(f, length, { type, gain, delay: i * gap }));

  const EFFECTS = {
    jump: () => { noise(0.12, { cutoff: 1500, kind: 'highpass', gain: 0.1 }); tone(320, 0.12, { slide: 300, gain: 0.07 }); },
    flap: () => { noise(0.08, { cutoff: 2200, kind: 'bandpass', gain: 0.2 }); tone(520, 0.1, { type: 'triangle', slide: 380, gain: 0.08 }); },
    land: () => { tone(140, 0.1, { type: 'sine', slide: -80, gain: 0.18 }); noise(0.06, { cutoff: 600, gain: 0.08 }); },
    corn: ({ chain = 0 } = {}) => {
      const lift = semitones(PENTATONIC[Math.min(chain, PENTATONIC.length - 1)]);
      tone(880 * lift, 0.07, { type: 'triangle', gain: 0.12 });
      tone(1760 * lift, 0.06, { type: 'sine', gain: 0.05, delay: 0.03 });
    },
    pumpkin: () => { tone(300, 0.09, { type: 'sine', slide: 600, gain: 0.14 }); arpeggio([660, 830, 990, 1320], 'triangle', 0.14, 0.06); },
    pie: () => { tone(300, 0.09, { type: 'sine', slide: 500, gain: 0.13 }); arpeggio([784, 988, 1175], 'triangle', 0.16, 0.07); },
    decoy: () => {
      noise(0.2, { cutoff: 2000, kind: 'bandpass', gain: 0.14 });
      tone(160, 0.12, { type: 'sine', slide: -60, gain: 0.18, delay: 0.25 });
      tone(200, 0.5, { type: 'triangle', slide: 30, gain: 0.08, delay: 0.4 });
    },
    heal: () => { arpeggio([523, 659, 784, 1047, 1319], 'sine', 0.22, 0.07, 0.13); noise(0.4, { cutoff: 6000, kind: 'highpass', gain: 0.04 }); },
    hide: () => { noise(0.3, { cutoff: 700, gain: 0.18 }); tone(220, 0.3, { type: 'sine', slide: 120, gain: 0.14 }); },
    dodge: () => tone(1600, 0.04, { type: 'sine', gain: 0.06 }),
    dash: () => { gobble(); noise(0.35, { cutoff: 1800, kind: 'bandpass', gain: 0.16 }); },
    tired: () => tone(150, 0.16, { type: 'sawtooth', slide: -50, gain: 0.07 }),
    throw: () => { tone(1100, 0.08, { gain: 0.06 }); tone(1100, 0.08, { gain: 0.06, delay: 0.14 }); noise(0.15, { cutoff: 5000, kind: 'highpass', gain: 0.08, delay: 0.3 }); },
    trip: () => { crunch(); tone(220, 0.18, { slide: -110, gain: 0.12 }); },
    wound: () => { crunch(0.34); tone(700, 0.12, { type: 'sawtooth', slide: -300, gain: 0.1 }); gobble(0.08); },
    smash: () => { crunch(0.3); noise(0.25, { cutoff: 3000, kind: 'highpass', gain: 0.12 }); },
    lungeWarn: () => { tone(220, 0.15, { slide: 220, gain: 0.12 }); tone(110, 0.1, { type: 'sine', gain: 0.18 }); },
    whiff: () => { tone(140, 0.12, { type: 'sine', slide: -70, gain: 0.2 }); tone(300, 0.45, { type: 'sawtooth', slide: -150, gain: 0.09, delay: 0.1 }); },
    plucked: () => { tone(1200, 0.08, { type: 'triangle', slide: -600, gain: 0.12 }); gobble(0.06); },
    spotted: () => { tone(660, 0.1, { gain: 0.1 }); tone(880, 0.14, { gain: 0.1, delay: 0.1 }); },
    feat: () => arpeggio([659, 784, 988, 1319, 1568], 'triangle', 0.18, 0.08, 0.13),
    stage: () => arpeggio([392, 523, 659, 784], 'triangle', 0.22, 0.1),
    caught: () => [440, 415, 392, 330].forEach((f, i) => tone(f, i === 3 ? 0.8 : 0.32, { type: 'sawtooth', gain: 0.11, slide: i === 3 ? -40 : 0, delay: i * 0.3 })),
    escaped: () => { arpeggio([523, 659, 784, 1047, 784, 1047, 1319], 'triangle', 0.22, 0.12, 0.13); gobble(1.0); },
    start: () => gobble(),
  };

  function playStep(urgency, stageId) {
    const song = STAGE_MUSIC[stageId] || STAGE_MUSIC.farmyard;
    const [offset, minor] = song.chords[Math.floor(step / 8) % song.chords.length];
    const root = song.key * semitones(offset);
    const third = semitones(minor ? 3 : 4);
    const beat = step % 8;
    // Boom-chick bass: the root on the beat, the fifth in between.
    if (beat === 0 || beat === 4) tone(root / 2, 0.18, { type: 'triangle', gain: 0.13 });
    if (beat === 3 || beat === 6) tone((root / 2) * semitones(7), 0.12, { type: 'triangle', gain: 0.09 });
    // A light picked arpeggio over the chord.
    const arp = [1, third, semitones(7), 2, semitones(7), third, 1, third][beat];
    tone(root * 2 * arp, 0.09, { type: 'square', gain: 0.03 });
    // Drums: kick, snare, and hats that grow louder as the farmer closes in.
    if (beat === 0 || beat === 4) tone(120, 0.12, { type: 'sine', slide: -70, gain: 0.16 });
    if (beat === 2 || beat === 6) noise(0.09, { cutoff: 1800, kind: 'bandpass', gain: 0.1 });
    if (beat % 2 === 1) noise(0.03, { cutoff: 7000, kind: 'highpass', gain: 0.02 + urgency * 0.06 });
    step += 1;
  }

  return {
    wake,
    play(name, detail) {
      const effect = EFFECTS[name];
      if (!effect) return;
      pitch = VARIED.has(name) ? 0.94 + Math.random() * 0.12 : 1;
      effect(detail);
      pitch = 1;
    },
    // Steps the music on: faster as the farmer closes in, in each stage's own key.
    music(dt, urgency, stageId) {
      stepTimer -= dt;
      if (stepTimer > 0) return;
      stepTimer = 0.2 - urgency * 0.05;
      playStep(urgency, stageId);
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted: () => muted,
  };
}
