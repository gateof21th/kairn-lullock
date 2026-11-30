// scene.js — painting the pond.
//
// One picture lives on the dial: a spiral of moonlight that starts at the
// hub and unwinds to the rim. Each ring carries its own stretch of the
// spiral in its own frame, so while a ring is turned away the spiral is
// broken at that ring's edges — and the moment every ring is home, the
// stretches meet and the light runs unbroken from the moon to the shore.
// Around it: mosaic wedges, a seeded field of stars that comes out as the
// dusk deepens, and the hub moon, whose crescent fills as the dial settles.

import { TAU } from './rings.js';

// How much the spiral twists, in radians, from hub to rim.
const SPIRAL_TWIST = 2.05;
// The spiral leaves the hub pointing straight up.
const SPIRAL_START = -Math.PI / 2;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixColor(c1, c2, t) {
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t)),
  ];
}

function rgba(c, alpha) {
  return `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;
}

// The palette, early evening → deep night. Everything the scene paints is
// mixed between these two ends by the session's dusk, so the dimming is one
// smooth slide and never a jump.
const PALETTE = {
  room: [[10, 13, 26], [3, 4, 9]],
  pondEdge: [[38, 52, 92], [10, 14, 30]],
  pondHeart: [[24, 34, 66], [6, 9, 22]],
  wedgeA: [[52, 68, 112], [16, 22, 44]],
  wedgeB: [[44, 60, 100], [13, 18, 38]],
  rim: [[120, 138, 180], [52, 62, 96]],
  spiral: [[240, 226, 178], [214, 200, 158]],
  moon: [[233, 238, 250], [206, 214, 236]],
  star: [[210, 220, 245], [196, 208, 240]],
};

export function createScene(canvas, seed = 7) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  const centre = size / 2;
  const pondRadius = size * 0.464;

  // A fixed field of stars over the pond, seeded so every visit — and every
  // screenshot — sees the same sky.
  const rand = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 130; i++) {
    const r = Math.sqrt(rand()) * pondRadius * 0.99;
    const a = rand() * TAU;
    stars.push({ x: centre + Math.cos(a) * r, y: centre + Math.sin(a) * r, size: 0.7 + rand() * 1.5, phase: rand() * TAU });
  }

  function spiralAngle(radiusPx) {
    return SPIRAL_START + SPIRAL_TWIST * (radiusPx / pondRadius);
  }

  function drawRing(ring, ringIndex, dusk, selected) {
    const rIn = ring.innerRadius * pondRadius;
    const rOut = ring.outerRadius * pondRadius;
    const gap = 0.011; // radians of open water between wedges

    // Mosaic wedges, in the ring's own frame.
    for (let i = 0; i < ring.wedges; i++) {
      const a0 = ring.angle + i * ring.step + gap;
      const a1 = ring.angle + (i + 1) * ring.step - gap;
      const even = (i + ringIndex) % 2 === 0;
      ctx.beginPath();
      ctx.arc(centre, centre, rOut, a0, a1);
      ctx.arc(centre, centre, rIn, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = rgba(mixColor(...(even ? [PALETTE.wedgeA[0], PALETTE.wedgeA[1]] : [PALETTE.wedgeB[0], PALETTE.wedgeB[1]]), dusk), 1);
      ctx.fill();
    }

    // Rims.
    ctx.beginPath();
    ctx.arc(centre, centre, rOut, 0, TAU);
    ctx.arc(centre, centre, rIn, 0, TAU);
    ctx.strokeStyle = rgba(mixColor(...PALETTE.rim, dusk), selected ? 0.95 : 0.5);
    ctx.lineWidth = selected ? 3 : 1.6;
    ctx.stroke();

    // This ring's stretch of the spiral, in its own frame: a soft band of
    // moonlight following the spiral curve across the annulus, with a pearl
    // where the spiral crosses the ring's middle.
    const steps = 26;
    ctx.beginPath();
    for (let s = 0; s <= steps; s++) {
      const r = rIn + ((rOut - rIn) * s) / steps;
      const a = ring.angle + spiralAngle(r);
      const x = centre + Math.cos(a) * r;
      const y = centre + Math.sin(a) * r;
      if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = rgba(mixColor(...PALETTE.spiral, dusk), ring.home ? 0.95 : 0.55);
    ctx.lineWidth = size * 0.006;
    ctx.lineCap = 'round';
    ctx.stroke();

    const rMid = (rIn + rOut) / 2;
    const pAngle = ring.angle + spiralAngle(rMid);
    const px = centre + Math.cos(pAngle) * rMid;
    const py = centre + Math.sin(pAngle) * rMid;
    ctx.beginPath();
    ctx.arc(px, py, size * (ring.home ? 0.0095 : 0.0075), 0, TAU);
    ctx.fillStyle = rgba(mixColor(...PALETTE.spiral, dusk), ring.home ? 1 : 0.75);
    ctx.fill();

    // The home tick: a small moon-dot on the rim at the ring's own "up".
    // When it sits under the fixed north star, this ring is home.
    const tickAngle = ring.angle + SPIRAL_START;
    ctx.beginPath();
    ctx.arc(centre + Math.cos(tickAngle) * rOut, centre + Math.sin(tickAngle) * rOut, size * 0.005, 0, TAU);
    ctx.fillStyle = rgba(mixColor(...PALETTE.moon, dusk), 0.9);
    ctx.fill();
  }

  function drawMoon(dusk, time) {
    const r = pondRadius * 0.145;
    const halo = ctx.createRadialGradient(centre, centre, r * 0.4, centre, centre, r * 3.1);
    halo.addColorStop(0, rgba(mixColor(...PALETTE.moon, dusk), 0.20 + 0.25 * dusk));
    halo.addColorStop(1, rgba(mixColor(...PALETTE.moon, dusk), 0));
    ctx.fillStyle = halo;
    ctx.fillRect(centre - r * 3.1, centre - r * 3.1, r * 6.2, r * 6.2);

    ctx.beginPath();
    ctx.arc(centre, centre, r, 0, TAU);
    ctx.fillStyle = rgba(mixColor(...PALETTE.moon, dusk), 1);
    ctx.fill();

    // The unlit side of the moon, clipped to the disc so it never spills
    // onto the water: it slides away as the dusk deepens, so the moon is a
    // thin crescent at the start of the session and whole by the end of it.
    const shadowShift = (1 - dusk) * r * 1.02;
    if (shadowShift > 0.5) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(centre, centre, r, 0, TAU);
      ctx.clip();
      ctx.beginPath();
      ctx.arc(centre + shadowShift, centre - r * 0.10, r * 0.96, 0, TAU);
      ctx.fillStyle = rgba(mixColor([64, 76, 110], [34, 40, 64], dusk), 1);
      ctx.fill();
      ctx.restore();
    }
    void time;
  }

  function drawNorthStar(dusk) {
    // The one fixed point of the scene, at the pond's top edge: when every
    // ring's moon-dot has come to rest beneath it, the dial is home.
    const x = centre;
    const y = centre - pondRadius * 1.0;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = rgba(mixColor(...PALETTE.star, dusk), 0.9);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const len = i % 2 === 0 ? size * 0.011 : size * 0.004;
      ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // state: { rings, dusk, selected, phase, breath, ripples, time }
  function draw(state) {
    const { dusk, time } = state;

    // The room and the pond.
    ctx.fillStyle = rgba(mixColor(...PALETTE.room, dusk), 1);
    ctx.fillRect(0, 0, size, size);
    const pondGrad = ctx.createRadialGradient(centre, centre, pondRadius * 0.1, centre, centre, pondRadius);
    pondGrad.addColorStop(0, rgba(mixColor(...PALETTE.pondHeart, dusk), 1));
    pondGrad.addColorStop(1, rgba(mixColor(...PALETTE.pondEdge, dusk), 1));
    ctx.beginPath();
    ctx.arc(centre, centre, pondRadius, 0, TAU);
    ctx.fillStyle = pondGrad;
    ctx.fill();

    // Stars, faint at first, sure by the end.
    for (const star of stars) {
      const twinkle = 0.72 + 0.28 * Math.sin(time * 0.6 + star.phase);
      ctx.globalAlpha = (0.10 + 0.55 * dusk) * twinkle;
      ctx.fillStyle = rgba(mixColor(...PALETTE.star, dusk), 1);
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;

    // Ripples from rings that have just come home.
    for (const ripple of state.ripples) {
      const age = time - ripple.at;
      if (age < 0 || age > 2.6) continue;
      const r = ripple.radius * pondRadius * (1 + age * 0.10);
      ctx.beginPath();
      ctx.arc(centre, centre, r, 0, TAU);
      ctx.strokeStyle = rgba(mixColor(...PALETTE.spiral, dusk), 0.35 * (1 - age / 2.6));
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    for (let i = 0; i < state.rings.length; i++) {
      drawRing(state.rings[i], i, dusk, i === state.selected);
    }
    drawNorthStar(dusk);
    drawMoon(dusk, time);

    // The closing phases: the pond sinks almost to black, and what is left
    // is the breathing circle — a thin ring of light that swells and settles
    // with the breath.
    if (state.phase === 'breathe' || state.phase === 'goodnight') {
      const sink = state.phase === 'goodnight' ? 0.97 : 0.88;
      ctx.fillStyle = `rgba(2,3,8,${sink})`;
      ctx.fillRect(0, 0, size, size);
      if (state.phase === 'breathe') {
        const b = state.breath; // 0 resting, 1 fully breathed in
        const r = pondRadius * (0.30 + 0.13 * b);
        const glow = ctx.createRadialGradient(centre, centre, 0, centre, centre, r * 2.1);
        glow.addColorStop(0, `rgba(214,224,248,${0.04 + 0.07 * b})`);
        glow.addColorStop(0.55, `rgba(214,224,248,${0.02 + 0.03 * b})`);
        glow.addColorStop(1, 'rgba(214,224,248,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(centre - r * 2.1, centre - r * 2.1, r * 4.2, r * 4.2);
        ctx.beginPath();
        ctx.arc(centre, centre, r, 0, TAU);
        ctx.strokeStyle = `rgba(226,233,250,${0.35 + 0.45 * b})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(centre, centre, pondRadius * 0.035, 0, TAU);
        ctx.fillStyle = `rgba(233,238,250,${0.5 + 0.4 * b})`;
        ctx.fill();
      }
    }
  }

  return { draw };
}
