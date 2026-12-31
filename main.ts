// main.ts — hands Aurora Button in: copies game/ and screenshots/ to the
// output directory and writes dossier.json with the kit's buildDossier.

import { cpSync, mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

for (const part of ['game', 'screenshots']) {
  const from = join(repoRoot, part);
  const to = join(outputDir, part);
  if (existsSync(to)) rmSync(to, { recursive: true, force: true });
  mkdirSync(outputDir, { recursive: true });
  cpSync(from, to, { recursive: true });
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`Aurora Button handed in: game/, screenshots/ and dossier.json (${dossier.length} bytes) in ${outputDir}`);
