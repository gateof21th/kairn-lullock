[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/gateof21th/kairn-lullock/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/gateof21th/kairn-lullock/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

# Lullock — the bedtime puzzle that dims you to sleep

An entry for the make.fun bounty [Lullock: the bedtime puzzle that dims you to sleep](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95).

Lullock is a wind-down for a tired adult: one slow rotating puzzle on a
moonlit pond, played once, and then put to bed. There is no score, no timer,
no fail state and nothing fast — the whole point is switching off.

## The Moon Dial

Three concentric rings float on the pond, each turned away from home by a
few notches. Painted across them, in pieces, is a single spiral of
moonlight: while a ring is turned, the spiral is broken at that ring's
edges, and when every ring is home the light runs unbroken from the moon at
the hub to the shore.

- **Drag a ring** and it follows your hand the way heavy things move in
  water — slowly, with a capped turning speed. Let go and it drifts onto
  the nearest notch. Or **tap a ring and use ← →** (↑ ↓ or Tab chooses the
  ring; the mouse wheel turns it too).
- Every ring that comes home rings one soft bell, and the session **dims
  and quiets as you solve it**: the light sinks notch by notch with your
  real progress, the stars come out, the hub moon's crescent fills, and the
  lullaby pad — synthesized live, no recordings — sinks in volume and tone
  on the same curve.
- When the last ring settles there is a held moment of stillness, then the
  pond goes dark and a single ring of light **breathes** — in, hold, out,
  rest, four times — with the words to follow. Then: *goodnight*.

Solving the puzzle literally puts the world to sleep. That is the game.

## Play it

The app is static files under `game/` with no build step and no network:

```sh
node serve.ts            # Node 22, standard library only
# then open http://localhost:8080
```

Any static HTTP server pointed at `game/` works the same; `game/index.html`
is the page. It plays with mouse and keyboard in desktop Chrome.

## How it is handed in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory (`MAKEFUN_OUTPUT_DIR`, or `/output`
in the grader) and writes `dossier.json` there with `buildDossier` from
`vendor/makefun-game.ts` — the house library, vendored unchanged — under the
gate's caps:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## The source, one job per file

| File | Its job |
| --- | --- |
| `game/index.html` | The page: canvas, title, hint and cue words |
| `game/styles.css` | A dark room around the pond |
| `game/src/main.js` | The session: play → settle → breathe → goodnight |
| `game/src/rings.js` | The puzzle: rings, calm turning, snapping, dusk level |
| `game/src/scene.js` | Painting the pond, the spiral, the moon, the breath |
| `game/src/sound.js` | The synthesized lullaby, bells and breath, quieting |
| `game/src/breathing.js` | The closing cue's timing and curve |
| `game/src/shots.js` | Deterministic poses (`?shot=start\|dim\|breathe`) for the screenshots |

The screenshots in `screenshots/` are real renders of this app in a browser,
posed with the `shots.json` queries: the bright start, the dimmed middle,
and the breathing close.

## License

MIT — see `LICENSE`.
