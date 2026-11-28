// Hands the game in for make.fun's turkey escape bounty: copies game/ and
// screenshots/ from this repository into the output folder, then writes
// dossier.json there with the kit's buildDossier, built from the copies.
//   MAKEFUN_OUTPUT_DIR=out node main.ts      (the grader's folder is /output)
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const repository = import.meta.dirname;
const output = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The limits the competition's gate holds every entry to.
const CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function handIn(folder: string): void {
  const target = join(output, folder);
  rmSync(target, { recursive: true, force: true });
  cpSync(join(repository, folder), target, { recursive: true });
}

mkdirSync(output, { recursive: true });
handIn('game');
handIn('screenshots');
const dossier = buildDossier(output, CAPS);
writeFileSync(join(output, 'dossier.json'), dossier);
const shots = readdirSync(join(output, 'screenshots')).filter((name) => !name.startsWith('.')).length;
console.log(`Feather Fugitive handed in to ${output}: game/, ${shots} screenshots and dossier.json (${dossier.length} bytes)`);
