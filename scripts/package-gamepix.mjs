// Builds the game for GamePix and zips it for upload: dist/mars-farming-gamepix.zip.
//
//   npm run gamepix
//
// The GamePix build loads its own files by relative paths (it runs from whatever folder GamePix puts it in), carries the GamePix SDK
// ahead of the game's scripts, is called "Mars Farming" without the button back to Overby Industries, and links nowhere. It is left in out/ as well;
// "npm run build" puts the ordinary build back.
// GamePix guidelines: https://partners.gamepix.com/guidelines/submission  SDK: https://partners.gamepix.com/sdk/doc/javascript

import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zip } from './zip.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'out');
const target = join(root, 'dist', 'mars-farming-gamepix.zip');
const SDK_URL = 'https://integration.gamepix.com/sdk/v3/gamepix.sdk.js';

function fail(message) {
  console.error(`GamePix package failed: ${message}`);
  process.exit(1);
}

const build = spawnSync(process.execPath, [join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'build'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, NEXT_PUBLIC_PORTAL: 'gamepix', NEXT_TELEMETRY_DISABLED: '1' },
});
if (build.status !== 0) fail('the build failed');

// only what the page loads: the page, its scripts and styles, the rules and the models
const files = [];
(function walk(folder) {
  for (const item of readdirSync(folder, { withFileTypes: true })) {
    const path = join(folder, item.name);
    if (item.isDirectory()) walk(path);
    else files.push(relative(out, path).split(sep).join('/'));
  }
})(out);
const wanted = files.filter((name) => name === 'index.html' || /^(_next|wasm|models)\//.test(name)).sort();

// the GamePix SDK goes first in the page, so it is ready before any of the game's scripts run; the game reports its own loading
let page = readFileSync(join(out, 'index.html'), 'utf8');
if (!page.includes('<head>')) fail('index.html has no <head>');
page = page.replace('<head>', `<head><script>window.GamePixConfig = { lifecycle: 'manual' };</script><script src="${SDK_URL}"></script>`);

// checks against the guidelines: relative paths only, and nothing that leads outside
const addresses = [...page.matchAll(/(?:src|href)="([^"]*)"/g)].map((m) => m[1]);
const absolute = addresses.filter((a) => (a.startsWith('/') || /^[a-z]+:/i.test(a)) && a !== SDK_URL && !a.startsWith('data:'));
if (absolute.length > 0) fail(`index.html has addresses that are not relative: ${absolute.join(', ')}`);
if (!page.includes('<title>Mars Farming</title>')) fail('the page is not titled "Mars Farming": was this built for GamePix?');
for (const name of wanted.filter((n) => /\.(html|js|mjs|css|json)$/.test(n))) {
  const text = name === 'index.html' ? page : readFileSync(join(out, name), 'utf8');
  if (/itch\.io/i.test(text)) fail(`${name} mentions itch.io`);
  if (/overbyindustries\.space/i.test(text)) fail(`${name} has a link to overbyindustries.space: GamePix allows no outside links`);
}
// more of the guidelines, on what is about to be zipped
const head = page.slice(0, page.indexOf('</head>'));
if (!/<meta name="viewport"[^>]*user-scalable=no/i.test(head)) fail('the viewport does not turn off zooming (GamePix: user-scalable=NO)');
if (!/touch-action:\s*none/i.test(page) || !/-ms-touch-action:\s*none/i.test(page)) fail('the body does not set touch-action and -ms-touch-action to none');
if (head.indexOf(SDK_URL) < 0 || head.indexOf(SDK_URL) > head.indexOf('./_next/')) fail("the GamePix SDK is not ahead of the game's scripts");
if (/<a\s[^>]*href=/i.test(page) || /target="_blank"/i.test(page)) fail('index.html has a link: GamePix allows none');
if (/\b(lite|demo|trial)\b/i.test(page)) fail('index.html has a word that reads as a demo (Lite, demo, trial): GamePix does not approve demos');
for (const name of wanted.filter((n) => /\.(html|js|mjs|css)$/.test(n))) {
  const text = name === 'index.html' ? page : readFileSync(join(out, name), 'utf8');
  if (/\blite\b/i.test(text)) fail(`${name} has the word "Lite": GamePix does not approve demos`);
  if (/googletagmanager|google-analytics|\bgtag\(|analytics\.js|plausible\.io|matomo|mixpanel|hotjar/i.test(text)) fail(`${name} has analytics: GamePix allows none`);
}
const long = wanted.filter((name) => name.length > 240);
if (long.length > 0) fail(`file paths longer than 240 characters: ${long.join(', ')}`);

const entries = wanted.map((name) => ({ name, data: name === 'index.html' ? Buffer.from(page, 'utf8') : readFileSync(join(out, name)) }));
const archive = zip(entries);
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, archive);

console.log(`\n${relative(root, target)}: ${entries.length} files, ${(archive.length / 1024 / 1024).toFixed(2)} MB (index.html at the top)`);
