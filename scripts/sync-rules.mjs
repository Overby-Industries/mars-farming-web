// Copies the WebAssembly rules built by farming-shared-rules-library (its scripts/build-wasm.sh) into public/wasm, where the game loads
// them from and from where they are committed, so that building the web game needs no C++ tools.
//
//   npm run sync-rules
//
// The library is expected next to this repository; set FARM_RULES_DIR to its dist folder if it is somewhere else.

import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const from = process.env.FARM_RULES_DIR ?? resolve(root, '..', 'farming-shared-rules-library', 'dist');
const to = join(root, 'public', 'wasm');
const files = ['farm-rules.mjs', 'farm-rules.wasm', 'build-info.json'];

const missing = files.filter((file) => !existsSync(join(from, file)));
if (missing.length > 0) {
  console.error(`Missing in ${from}: ${missing.join(', ')}`);
  console.error('Build the rules first: scripts/build-wasm.sh in farming-shared-rules-library.');
  process.exit(1);
}

mkdirSync(to, { recursive: true });
for (const file of files) copyFileSync(join(from, file), join(to, file));

const info = JSON.parse(readFileSync(join(to, 'build-info.json'), 'utf8'));
console.log(`Rules copied to public/wasm (library commit ${info.sourceCommit}, Emscripten ${info.emscripten}).`);
