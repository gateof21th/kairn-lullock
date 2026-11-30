// Lullock — hand-in program (Node 22, standard library only).
//
// The game itself is the static web app in game/ beside this file: plain files a
// desktop browser opens offline, no build step, no network. This program hands
// it in the way the bounty asks: it copies game/ and screenshots/ into the
// output directory (MAKEFUN_OUTPUT_DIR, or /output in the grader) and writes
// dossier.json there with buildDossier from the vendored house library, under
// the gate's own caps, so the dossier on disk is byte for byte the one the
// gate rebuilds and compares against.
//
// Run it locally before submitting:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps, as the kit's starter names them: the dossier text is capped
// at 160 KiB, screenshots at 4 files of 256 KiB, game/ at 993 entries and
// 48 MiB with no path over 1,000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(handInSummary(out));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // The grader keeps a run's output from the entrant, so this local message is
  // the one place a refusal can be read before submitting: name it and fail.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}

// What was just handed in, counted from the output tree itself: the game
// files and their total size, the screenshots by name, and the dossier's
// size. A local run prints it; the grader's run is the same hand-in with
// nobody reading.
function handInSummary(outDir: string): string {
  let gameFiles = 0;
  let gameBytes = 0;
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile()) {
        gameFiles++;
        gameBytes += statSync(path).size;
      }
    }
  };
  walk(join(outDir, 'game'));
  const shots = readdirSync(join(outDir, 'screenshots')).filter((name) => !name.startsWith('.')).sort();
  const dossierBytes = statSync(join(outDir, 'dossier.json')).size;
  const kib = (n: number): string => `${(n / 1024).toFixed(1)} KiB`;
  return [
    `Lullock handed in: ${gameFiles} game files (${kib(gameBytes)}),`,
    `  screenshots: ${shots.length > 0 ? shots.join(', ') : 'none'},`,
    `  dossier.json: ${kib(dossierBytes)}.`,
  ].join('\n');
}
