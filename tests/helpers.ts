// The tests run the same WebAssembly rules the game does, loaded from public/wasm.
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { FarmRules } from '../src/rules/types.ts';

const folder = fileURLToPath(new URL('../public/wasm/', import.meta.url));
let rules: Promise<FarmRules> | null = null;

export function loadTestRules(): Promise<FarmRules> {
  rules ??= import(new URL('../public/wasm/farm-rules.mjs', import.meta.url).href).then((module) =>
    module.default({ locateFile: (file: string) => join(folder, file) }),
  );
  return rules!;
}
