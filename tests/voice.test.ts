// The coach's choice of voices (the page uses the browser's own).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classifyVoice, pickVoices } from '../src/components/coachVoice.ts';

const voice = (name: string, lang = 'en-US', localService = true) => ({ name, lang, localService });

test('voices are told apart by their names, as on the desktop', () => {
  assert.equal(classifyVoice('Microsoft Zira - English (United States)'), 'female');
  assert.equal(classifyVoice('Microsoft David - English (United States)'), 'male');
  assert.equal(classifyVoice('Google UK English Female'), 'female');
  assert.equal(classifyVoice('Google UK English Male'), 'male');
  assert.equal(classifyVoice('Samantha'), 'female');
  assert.equal(classifyVoice('Google US English'), '');
});

test('the best English voice of each kind: on the device first, American first', () => {
  const picked = pickVoices([
    voice('Google UK English Male', 'en-GB', false),
    voice('Microsoft Hazel', 'en-GB'),
    voice('Microsoft David', 'en-US'),
    voice('Microsoft Zira', 'en-US'),
    voice('Amelie', 'fr-CA'),
  ]);
  assert.equal(picked.male!.name, 'Microsoft David');
  assert.equal(picked.female!.name, 'Microsoft Zira');
  assert.equal(picked.on, undefined);
  assert.equal(pickVoices([voice('Google US English', 'en-US', false)]).on!.name, 'Google US English');
  assert.deepEqual(pickVoices([voice('Amelie', 'fr-CA')]), {});
});
