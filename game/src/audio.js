// All sound is synthesised on the spot: no sound files at all.

export function createAudio(startMuted = false) {
  let ac = null;
  let master = null;
  let muted = startMuted;
  let beatTimer = 0;
  let beat = 0;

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
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), start + length);
    env.gain.setValueAtTime(gain, start);
    env.gain.exponentialRampToValueAtTime(0.001, start + length);
    osc.connect(env).connect(master);
    osc.start(start);
    osc.stop(start + length + 0.02);
  }

  function noise(length, { gain = 0.2, cutoff = 1200 } = {}) {
    if (!ac) return;
    const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * length), ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const source = ac.createBufferSource();
    const filter = ac.createBiquadFilter();
    const env = ac.createGain();
    source.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    env.gain.value = gain;
    source.connect(filter).connect(env).connect(master);
    source.start();
  }

  // A gobble is a quick warble that falls away.
  function gobble(delay = 0) {
    for (let i = 0; i < 6; i += 1) {
      tone(520 - i * 38 + (i % 2) * 150, 0.07, { type: 'sawtooth', gain: 0.1, slide: -90, delay: delay + i * 0.055 });
    }
  }

  const EFFECTS = {
    jump: () => tone(300, 0.16, { slide: 260, gain: 0.1 }),
    land: () => tone(120, 0.07, { type: 'sine', gain: 0.1, slide: -50 }),
    flap: () => { noise(0.1, { cutoff: 2600, gain: 0.16 }); tone(430, 0.14, { slide: 300, gain: 0.08 }); },
    corn: () => tone(990, 0.08, { type: 'triangle', slide: 330 }),
    pumpkin: () => [660, 880, 1320].forEach((f, i) => tone(f, 0.12, { type: 'triangle', delay: i * 0.07 })),
    heal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, { type: 'sine', delay: i * 0.08 })),
    hide: () => { tone(220, 0.3, { type: 'sine', slide: 440, gain: 0.2 }); noise(0.25, { cutoff: 900 }); },
    dodge: () => tone(1500, 0.05, { type: 'sine', gain: 0.07 }),
    dash: () => { gobble(); noise(0.3, { cutoff: 3000, gain: 0.12 }); },
    tired: () => tone(160, 0.14, { gain: 0.09, slide: -60 }),
    throw: () => { tone(1100, 0.1, { gain: 0.07 }); tone(1100, 0.1, { gain: 0.07, delay: 0.16 }); },
    trip: () => { noise(0.2, { cutoff: 700, gain: 0.3 }); tone(180, 0.2, { type: 'sawtooth', slide: -110 }); },
    wound: () => { noise(0.28, { cutoff: 1500, gain: 0.3 }); gobble(0.03); },
    smash: () => noise(0.22, { cutoff: 2200, gain: 0.32 }),
    lungeWarn: () => { tone(260, 0.12, { gain: 0.12 }); tone(390, 0.18, { gain: 0.12, slide: 200, delay: 0.12 }); },
    whiff: () => { noise(0.3, { cutoff: 500, gain: 0.35 }); tone(300, 0.4, { type: 'sine', slide: -220, gain: 0.14, delay: 0.05 }); },
    plucked: () => { noise(0.12, { cutoff: 4000, gain: 0.25 }); gobble(0.05); tone(880, 0.1, { type: 'triangle', delay: 0.3 }); },
    spotted: () => [880, 660].forEach((f, i) => tone(f, 0.12, { delay: i * 0.12, gain: 0.1 })),
    feat: () => [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.18, { type: 'triangle', gain: 0.14, delay: i * 0.09 })),
    stage: () => [392, 523, 659].forEach((f, i) => tone(f, 0.22, { type: 'triangle', delay: i * 0.11 })),
    caught: () => [440, 370, 311, 196].forEach((f, i) => tone(f, 0.34, { type: 'sawtooth', gain: 0.12, delay: i * 0.24 })),
    escaped: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.24, { type: 'triangle', delay: i * 0.13 })); gobble(0.9); },
    start: () => gobble(),
  };

  // A plucked two-step bass line that quickens as the farmer closes in, with a
  // jaunty fiddle-like tune on top.
  const BASS = [131, 196, 165, 196, 147, 220, 175, 196];
  const TUNE = [523, 587, 659, 784, 659, 587, 523, 440, 494, 523, 587, 494, 440, 392, 440, 0];

  return {
    wake,
    play: (name) => EFFECTS[name]?.(),
    music(dt, urgency) {
      beatTimer -= dt;
      if (beatTimer > 0) return;
      beatTimer = 0.28 - urgency * 0.11;
      tone(BASS[beat % BASS.length], 0.16, { type: 'triangle', gain: 0.11 });
      if (beat % 2) noise(0.04, { cutoff: 5000, gain: 0.05 + urgency * 0.06 });
      const note = TUNE[beat % TUNE.length];
      if (note) tone(note, 0.13, { type: 'square', gain: 0.035 });
      beat += 1;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted: () => muted,
  };
}
