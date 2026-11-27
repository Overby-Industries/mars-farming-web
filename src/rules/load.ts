import type { FarmRules } from './types.ts';

type Factory = (options?: { locateFile?: (file: string) => string }) => Promise<FarmRules>;

let loading: Promise<FarmRules> | null = null;

// The rules are served as they are from public/wasm (scripts/sync-rules.mjs puts them there) and loaded at run time, so the bundler
// must leave this import alone. Tests load the same files from disk (tests/helpers.ts).
export function loadFarmRules(base = '/wasm/'): Promise<FarmRules> {
  loading ??= (async () => {
    const url = `${base}farm-rules.mjs`;
    const module = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url)) as { default: Factory };
    return module.default({ locateFile: (file) => base + file });
  })().catch((error: unknown) => {
    loading = null; // try again next time (a failed download, say)
    throw error;
  });
  return loading;
}
