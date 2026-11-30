// rings.js — the puzzle itself: three concentric rings floating on the pond,
// each turned away from home by a whole number of notches.
//
// A ring never spins. Its angle chases the player's hand with a capped speed
// and a soft ease, the way something heavy moves in water; when the hand lets
// go, the ring drifts the last little way onto the nearest notch and rests.
// There is no way to lose: a ring is only ever nearer home or farther, and the
// session's dusk (see duskLevel) simply follows how near home everything is.

export const TAU = Math.PI * 2;

// The fastest a ring may ever turn: a slow sweep, never a spin.
const MAX_TURN_SPEED = 0.85; // radians per second
// How eagerly the angle closes on its target each second.
const CHASE = 3.2;

export class Ring {
  constructor({ name, wedges, innerRadius, outerRadius, startSteps }) {
    this.name = name;
    this.wedges = wedges;
    this.step = TAU / wedges;
    this.innerRadius = innerRadius; // as a fraction of the pond radius
    this.outerRadius = outerRadius;
    this.startSteps = startSteps;
    this.angle = startSteps * this.step; // current angle, radians
    this.target = this.angle; // where the hand (or the snap) wants it
    this.snappedSteps = startSteps; // notch the ring last rested on
    this.home = startSteps === 0;
  }

  // Signed distance, in notches, from the notch the ring rests on to home.
  stepsFromHome() {
    const wrapped = ((this.snappedSteps % this.wedges) + this.wedges) % this.wedges;
    return wrapped > this.wedges / 2 ? wrapped - this.wedges : wrapped;
  }

  // Turn the target by whole notches (keyboard, wheel).
  nudge(steps) {
    const current = Math.round(this.target / this.step);
    this.target = (current + steps) * this.step;
  }

  // Let go: drift onto the nearest notch.
  release() {
    this.target = Math.round(this.target / this.step) * this.step;
  }

  // Advance the angle toward the target, calmly. Returns true on the frame
  // the ring settles onto a new notch.
  update(dt) {
    const diff = this.target - this.angle;
    if (diff !== 0) {
      const chaseStep = diff * Math.min(1, CHASE * dt);
      const capped = Math.max(-MAX_TURN_SPEED * dt, Math.min(MAX_TURN_SPEED * dt, chaseStep));
      // Never overshoot the target: settle exactly onto it.
      this.angle = Math.abs(capped) >= Math.abs(diff) ? this.target : this.angle + capped;
    }
    const resting = Math.round(this.angle / this.step);
    const settled = this.angle === this.target && resting !== this.snappedSteps;
    if (this.angle === this.target) this.snappedSteps = resting;
    if (settled) this.home = this.stepsFromHome() === 0;
    return settled;
  }
}

// The three rings of the Moon Dial, outermost first. Radii are fractions of
// the pond radius; between them sit thin gaps of open water.
export function makeRings(startSteps) {
  return [
    new Ring({ name: 'sky', wedges: 12, innerRadius: 0.665, outerRadius: 0.965, startSteps: startSteps[0] }),
    new Ring({ name: 'water', wedges: 9, innerRadius: 0.405, outerRadius: 0.635, startSteps: startSteps[1] }),
    new Ring({ name: 'moon', wedges: 6, innerRadius: 0.175, outerRadius: 0.375, startSteps: startSteps[2] }),
  ];
}

// How far the whole dial has wound down, 0 (just begun) to 1 (every ring
// home). Measured in notches still to travel over notches there were at the
// start, so the light can follow the player's real progress.
export function duskLevel(rings) {
  let remaining = 0;
  let initial = 0;
  for (const ring of rings) {
    remaining += Math.abs(ring.stepsFromHome());
    initial += Math.abs(ring.startSteps);
  }
  if (initial === 0) return 1;
  return Math.min(1, Math.max(0, 1 - remaining / initial));
}

export function allHome(rings) {
  return rings.every((ring) => ring.stepsFromHome() === 0 && ring.angle === ring.target);
}
