import type { FarmRules } from './types.ts';

type Factory = (options?: { locateFile?: (file: string) => string }) => Promise<FarmRules>;

let loading: Promise<FarmRules> | null = null;

// The rules are served as they are from public/wasm (scripts/sync-rules.mjs puts them there) and loaded at run time, so the bundler
// must leave this import alone. Tests load the same files from disk (tests/helpers.ts). They are found next to the page, wherever it
// is served from; the address is made absolute here, because import() would otherwise look beside the script that calls it.
export function loadFarmRules(base = new URL('wasm/', document.baseURI).href): Promise<FarmRules> {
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
