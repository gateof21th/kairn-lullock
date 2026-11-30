// main.js — the session: one slow puzzle, played once, put to bed.
//
// Wires the rings, the scene, the sound and the breathing cue together and
// owns the session's shape: play, while the light and the lullaby sink with
// every ring that comes home; a held moment of stillness when the last one
// settles; then the breathing cue; then goodnight. There is no score, no
// clock on show, no way to fail — only nearer to sleep, or less near.

import { makeRings, duskLevel, allHome, TAU } from './rings.js';
import { createScene } from './scene.js';
import { createSound } from './sound.js';
import { createBreathing } from './breathing.js';
import { readShot, startStepsFor } from './shots.js';

const canvas = document.getElementById('pond');
const hint = document.getElementById('hint');
const title = document.getElementById('title');
const cue = document.getElementById('cue');
cue.style.transition = 'opacity 1.4s ease';

const shot = readShot();
const seed = shot ? shot.seed : 7;
const rings = makeRings(startStepsFor(seed));
const scene = createScene(canvas, seed * 31 + 7);
const sound = createSound();
const breathing = createBreathing();

let phase = 'play'; // play → settle → breathe → goodnight
let dusk = 0;
let selected = 0;
let settleWait = 0;
let time = 0;
let lastCueWord = null;
let posedBreath = null;
const ripples = [];
const wasHome = rings.map((ring) => ring.home);

// --- Shot poses: freeze the session at one of its acts for the maker. ---
if (shot) {
  if (shot.shot === 'dim') {
    // Two rings home; the moon ring still two turns away; dusk well fallen.
    for (const ring of rings) {
      ring.angle = 0;
      ring.target = 0;
      ring.snappedSteps = 0;
      ring.home = true;
    }
    const inner = rings[2];
    inner.angle = 2 * inner.step;
    inner.target = inner.angle;
    inner.snappedSteps = 2;
    inner.home = false;
    selected = 2;
  } else if (shot.shot === 'breathe') {
    for (const ring of rings) {
      ring.angle = 0;
      ring.target = 0;
      ring.snappedSteps = 0;
      ring.home = true;
    }
    phase = 'breathe';
    const posed = breathing.pose(2.2); // mid-inhale
    posedBreath = posed.breath;
    setCue(posed.word);
    // A posed frame is a still: no fades half-finished.
    hint.style.display = 'none';
    cue.style.transition = 'none';
    cue.style.opacity = '0.95';
  }
  dusk = phase === 'breathe' ? 1 : duskLevel(rings);
}

// --- Words on the page. ---
function setCue(word) {
  if (word === lastCueWord) return;
  lastCueWord = word;
  cue.textContent = word;
  cue.style.opacity = word ? '0.92' : '0';
}

// --- The hand: drag a ring, and it follows the way things move in water. ---
let drag = null;

function pointerPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
  const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  return { x, y };
}

function ringAt(x, y) {
  const dx = x - canvas.width / 2;
  const dy = y - canvas.height / 2;
  const frac = Math.hypot(dx, dy) / (canvas.width * 0.464);
  for (let i = 0; i < rings.length; i++) {
    if (frac >= rings[i].innerRadius - 0.02 && frac <= rings[i].outerRadius + 0.02) return i;
  }
  return -1;
}

function pointerAngle(x, y) {
  return Math.atan2(y - canvas.height / 2, x - canvas.width / 2);
}

canvas.addEventListener('pointerdown', (event) => {
  sound.wake();
  hint.style.opacity = '0';
  const { x, y } = pointerPoint(event);
  const index = ringAt(x, y);
  if (index === -1 || phase !== 'play') return;
  selected = index;
  drag = { index, last: pointerAngle(x, y) };
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener('pointermove', (event) => {
  if (!drag) return;
  const { x, y } = pointerPoint(event);
  const angle = pointerAngle(x, y);
  let delta = angle - drag.last;
  if (delta > Math.PI) delta -= TAU;
  if (delta < -Math.PI) delta += TAU;
  drag.last = angle;
  rings[drag.index].target += delta;
});

function endDrag() {
  if (!drag) return;
  rings[drag.index].release();
  drag = null;
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

// --- Keys and wheel: the same slow turns, without the hand. ---
window.addEventListener('keydown', (event) => {
  if (phase !== 'play') return;
  sound.wake();
  hint.style.opacity = '0';
  if (event.key === 'ArrowLeft') {
    rings[selected].nudge(-1);
    event.preventDefault();
  } else if (event.key === 'ArrowRight') {
    rings[selected].nudge(1);
    event.preventDefault();
  } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    selected = (selected + 1) % rings.length;
    event.preventDefault();
  } else if (event.key === 'Tab') {
    selected = (selected + 1) % rings.length;
    event.preventDefault();
  }
});

let lastWheel = 0;
canvas.addEventListener('wheel', (event) => {
  if (phase !== 'play') return;
  event.preventDefault();
  sound.wake();
  const now = performance.now();
  if (now - lastWheel < 420) return;
  lastWheel = now;
  rings[selected].nudge(event.deltaY > 0 ? 1 : -1);
}, { passive: false });

// --- The loop. ---
let lastStamp = performance.now();

function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - lastStamp) / 1000);
  lastStamp = now;
  if (shot) dt = 0; // a posed session does not move
  time += dt;

  for (let i = 0; i < rings.length; i++) {
    rings[i].update(dt);
    if (rings[i].home && !wasHome[i]) {
      sound.chime(i);
      ripples.push({ radius: (rings[i].innerRadius + rings[i].outerRadius) / 2, at: time });
    }
    wasHome[i] = rings[i].home;
  }
  for (let i = ripples.length - 1; i >= 0; i--) {
    if (time - ripples[i].at > 2.6) ripples.splice(i, 1);
  }

  // The light follows the puzzle, eased so it can never jump.
  const duskTarget = phase === 'breathe' || phase === 'goodnight' ? 1 : duskLevel(rings);
  dusk += (duskTarget - dusk) * Math.min(1, dt * 0.9 + (shot ? 1 : 0));
  sound.setDusk(dusk);
  title.style.opacity = String(0.66 * (1 - dusk * 0.65));

  // The session's shape.
  let breath = posedBreath ?? 0;
  if (phase === 'play' && allHome(rings)) {
    phase = 'settle';
    settleWait = 2.4; // a held moment of stillness before the cue
    hint.style.opacity = '0';
  } else if (phase === 'settle') {
    settleWait -= dt;
    if (settleWait <= 0) {
      phase = 'breathe';
      sound.startBreath();
    }
  } else if (phase === 'breathe' && !shot) {
    const state = breathing.update(dt);
    breath = state.breath;
    sound.setBreath(breath);
    setCue(state.word);
    if (state.done) {
      phase = 'goodnight';
      setCue('goodnight');
      sound.setBreath(0);
    }
  }

  scene.draw({
    rings,
    dusk,
    selected,
    phase,
    breath,
    ripples,
    time: shot ? 1.3 : time,
  });
}

requestAnimationFrame(frame);
