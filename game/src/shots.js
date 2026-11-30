// shots.js — poses for the maker's screenshots.
//
// The screenshots in screenshots/ are real renders of this app, taken by
// opening the page with a query like ?shot=dim&seed=1 (shots.json lists
// them). A shot query freezes the session at one of its three acts — the
// bright start, the dimmed middle, the breathing close — with a seeded sky,
// so a picture can be taken without playing a whole session first. Ordinary
// visits carry no shot query and simply play.

export function readShot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') ?? 1);
  return { shot, seed: Number.isFinite(seed) ? seed : 1 };
}

// The starting offsets, in notches per ring (outer, middle, inner), for a
// seed: always the same handful of turns for the same seed, and never a
// ring already home.
export function startStepsFor(seed) {
  const table = [
    [4, -3, 2],
    [5, 2, -2],
    [-3, 4, 3],
    [2, -4, -3],
  ];
  return table[Math.abs(seed) % table.length];
}
