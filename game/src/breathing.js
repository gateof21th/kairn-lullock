// breathing.js — the closing cue.
//
// When the last ring comes home the puzzle is done, and the session ends
// the way the night does: with breathing. Four slow breaths — in for four
// and a half seconds, a held moment, out for five and a half, a rest — and
// then goodnight. The cue exposes one number, breath, that rises on the
// inhale and falls on the exhale; the scene's circle and the sound's breath
// both follow it, and the words follow the phase.

const INHALE = 4.5;
const HOLD = 1.5;
const EXHALE = 5.5;
const REST = 1.2;
const CYCLE = INHALE + HOLD + EXHALE + REST;
const BREATHS = 4;

const WORDS = {
  inhale: 'breathe in',
  hold: '',
  exhale: 'breathe out',
  rest: '',
  goodnight: 'goodnight',
};

function smooth(t) {
  return t * t * (3 - 2 * t);
}

export function createBreathing() {
  let elapsed = 0;
  let finished = false;

  // Advance the cue; returns { breath, word, done } for this moment.
  function update(dt) {
    if (finished) return { breath: 0, word: WORDS.goodnight, done: true };
    elapsed += dt;
    if (elapsed >= CYCLE * BREATHS) {
      finished = true;
      return { breath: 0, word: WORDS.goodnight, done: true };
    }
    const at = elapsed % CYCLE;
    if (at < INHALE) {
      return { breath: smooth(at / INHALE), word: WORDS.inhale, done: false };
    }
    if (at < INHALE + HOLD) {
      return { breath: 1, word: WORDS.hold, done: false };
    }
    if (at < INHALE + HOLD + EXHALE) {
      const t = (at - INHALE - HOLD) / EXHALE;
      return { breath: 1 - smooth(t), word: WORDS.exhale, done: false };
    }
    return { breath: 0, word: WORDS.rest, done: false };
  }

  // Pose the cue at an exact moment, for screenshots: the same curve,
  // without waiting for it.
  function pose(seconds) {
    elapsed = seconds;
    finished = seconds >= CYCLE * BREATHS;
    return update(0);
  }

  return { update, pose, cycleSeconds: CYCLE, breathCount: BREATHS };
}
