// GamePix's guidelines (https://partners.gamepix.com/guidelines/submission), checked on the game's source: no system pop-ups, no new
// windows, no analytics, and no web address except the button back to Overby Industries, which the GamePix build leaves out.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const src = fileURLToPath(new URL('../src/', import.meta.url));

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const path = join(dir, item.name);
    if (item.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(item.name) ? [path] : [];
  });
}

// the code without its comments
function code(file: string): string {
  return readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

const files = sourceFiles(src);

test('the game has no system pop-ups, new windows, page changes or analytics', () => {
  const forbidden = /\b(alert|confirm|prompt)\s*\(|window\.open\s*\(|target=["']_blank|location\.(assign|replace)\s*\(|location\.href\s*=|sendBeacon|XMLHttpRequest|gtag|googletagmanager|google-analytics/;
  const found = files.filter((file) => forbidden.test(code(file))).map((file) => relative(src, file));
  assert.deepEqual(found, []);
});

test('the only web address in the game is the button back to Overby Industries, and the GamePix build hides it', () => {
  const withAddress = files.filter((file) => /https?:\/\//.test(code(file))).map((file) => relative(src, file).replaceAll('\\', '/'));
  assert.deepEqual(withAddress, ['components/hud/HomeLink.tsx']);
  const home = code(join(src, 'components/hud/HomeLink.tsx'));
  assert.match(home, /if \(GAMEPIX\) return null;[\s\S]*href=/, 'the link must come after the GamePix check');
});

test('the game never asks the browser for something from another site', () => {
  const found = files.filter((file) => /fetch\(\s*['"`]https?:|import\(\s*['"`]https?:|<script[^>]*src=["']https?:|<link[^>]*href=["']https?:/.test(code(file))).map((file) => relative(src, file));
  assert.deepEqual(found, []);
});
