// sound.js — the lullaby, made of air.
//
// Nothing here is a recording: the pad is two detuned oscillators breathing
// through a low-pass filter, the chimes are single sine bells, and the
// closing breath is filtered noise. One master chain carries the whole
// session's quieting — as the dusk deepens, the gain sinks and the filter
// closes, so the sound dims exactly the way the light does, smoothly and
// never in a step. Browsers will not let sound start uninvited, so the
// context wakes on the player's first touch or key.

// A lullaby progression in C: Cmaj7, Am7, Fmaj7, G6 — one chord every nine
// seconds, crossfaded so no change is ever a change you can point to.
const CHORDS = [
  [130.81, 196.0, 246.94, 329.63], // C3 G3 B3 E4
  [110.0, 164.81, 261.63, 392.0], // A2 E3 C4 G4
  [87.31, 174.61, 220.0, 329.63], // F2 F3 A3 E4
  [98.0, 146.83, 246.94, 392.0], // G2 D3 B3 G4
];
const CHORD_SECONDS = 9;
// One bell pitch per ring, outer to inner: a little scale of moonlight.
const BELLS = [523.25, 587.33, 698.46];

export function createSound() {
  let ctx = null;
  let master = null;
  let padGain = null;
  let padOscillators = [];
  let chordIndex = 0;
  let chordTimer = null;
  let breathSource = null;
  let breathGain = null;
  let dusk = 0;

  function wake() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    ctx = new AudioCtor();

    master = ctx.createGain();
    master.gain.value = 0.0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1100;
    filter.Q.value = 0.4;
    master.connect(filter);
    filter.connect(ctx.destination);
    soundFilter = filter;

    padGain = ctx.createGain();
    padGain.gain.value = 0.16;
    padGain.connect(master);
    startChord(CHORDS[0]);
    chordTimer = setInterval(nextChord, CHORD_SECONDS * 1000);
    applyDusk();
  }

  let soundFilter = null;

  function startChord(notes) {
    const now = ctx.currentTime;
    const fresh = [];
    for (const freq of notes) {
      for (const detune of [-4, 3]) {
        const osc = ctx.createOscillator();
        osc.type = detune < 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq;
        osc.detune.value = detune;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(0.05, now + 3.5);
        osc.connect(g);
        g.connect(padGain);
        osc.start(now);
        fresh.push({ osc, g });
      }
    }
    for (const { osc, g } of padOscillators) {
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(g.gain.value, now);
      g.gain.linearRampToValueAtTime(0, now + 4.5);
      osc.stop(now + 5);
    }
    padOscillators = fresh;
  }

  function nextChord() {
    chordIndex = (chordIndex + 1) % CHORDS.length;
    startChord(CHORDS[chordIndex]);
  }

  // The session's one volume knob: dusk 0 → present but gentle; dusk 1 →
  // barely there, and darker in tone.
  function applyDusk() {
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    const gain = 0.30 * (1 - dusk) + 0.07;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(gain, now, 1.2);
    if (soundFilter) soundFilter.frequency.setTargetAtTime(1150 - 620 * dusk, now, 1.2);
  }

  function setDusk(next) {
    dusk = Math.min(1, Math.max(0, next));
    applyDusk();
  }

  // A ring has come home: one soft bell, pitched for that ring, decaying
  // the way a struck bowl does. Quieter the deeper the dusk already is.
  function chime(ringIndex) {
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = BELLS[ringIndex % BELLS.length];
    const g = ctx.createGain();
    const peak = 0.14 * (1 - dusk * 0.5);
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 3);
  }

  // The closing cue breathes through filtered noise. setBreath follows the
  // cue's own curve, so the sound swells on the inhale and settles on the
  // exhale.
  function startBreath() {
    if (!ctx || breathSource) return;
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; // brownish, soft
      data[i] = last * 3.2;
    }
    breathSource = ctx.createBufferSource();
    breathSource.buffer = buffer;
    breathSource.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 480;
    bp.Q.value = 0.6;
    breathGain = ctx.createGain();
    breathGain.gain.value = 0;
    breathSource.connect(bp);
    bp.connect(breathGain);
    breathGain.connect(master);
    breathSource.start();
    // The pad has done its work; let it go.
    if (chordTimer) clearInterval(chordTimer);
    if (padGain) padGain.gain.setTargetAtTime(0.015, ctx.currentTime, 2.5);
  }

  function setBreath(level) {
    if (!ctx || !breathGain) return;
    breathGain.gain.setTargetAtTime(0.20 * level, ctx.currentTime, 0.35);
  }

  return { wake, setDusk, chime, startBreath, setBreath };
}
