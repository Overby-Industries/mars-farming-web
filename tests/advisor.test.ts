// "What now?" and the picked plant in words.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FarmGame } from '../src/game/farmGame.ts';
import { PLACE } from '../src/game/place.ts';
import { loadTestRules } from './helpers.ts';

async function game(options: ConstructorParameters<typeof FarmGame>[1] = { seed: 3 }) {
  const made = new FarmGame(await loadTestRules(), options);
  made.start();
  return made;
}

function skipUntil(g: FarmGame, wanted: () => boolean, days = 120) {
  for (let h = 0; h < days * 24 && !wanted(); h += 6) g.skip(6);
  assert.ok(wanted(), 'never happened');
}

test('at the start of a round it points at the mission crops still to sow', async () => {
  const g = await game();
  const advice = g.askWhatNow();
  assert.equal(advice.key, 'mission');
  assert.match(advice.text, /radish and tomato/);
  assert.equal(g.getSnapshot().advice!.text, advice.text);
  assert.equal(g.getSnapshot().asked, 1);
  g.dismissAdvice();
  assert.equal(g.getSnapshot().advice, null);
  g.dispose();
});

test('an empty bed is told to sow, and a dry bed to water', async () => {
  const g = await game({ seed: 3, startCrop: null });
  g.keepGrowing(); // no effect while playing
  g.startTraining(4); // a practice bed is not a round, so no mission hints
  assert.equal(g.askWhatNow().key, 'sow');
  g.select({ bed: 0, slot: 0 });
  g.setCrop('radish');
  g.sowBed();
  skipUntil(g, () => g.getSnapshot().slots.some((v) => v.state.kind === 'water'));
  const advice = g.askWhatNow();
  assert.equal(advice.key, 'dry');
  assert.match(advice.text, /running dry.*Press Water/);
  assert.ok(advice.text.includes(PLACE.medium));
  g.dispose();
});

test('a ripe crop comes first', async () => {
  const g = await game({ seed: 3 });
  g.setAutoIrrigate(true);
  skipUntil(g, () => g.getSnapshot().slots.some((v) => v.state.kind === 'harvest'));
  const advice = g.askWhatNow();
  assert.equal(advice.key, 'ready');
  assert.match(advice.text, /lettuce.*Harvest/);
  g.dispose();
});

test('a slot is described in words, with what to do next', async () => {
  const g = await game({ seed: 3 });
  assert.match(g.describe({ bed: 0, slot: 0 }), /^Bed 1, slot 1 is empty\..*Press \+ to sow lettuce/);
  const planted = g.describe({ bed: 0, slot: 5 });
  assert.match(planted, /^Butterhead lettuce in bed 1, slot 6: .*% grown, and healthy\./); // its own name, as on the desktop
  assert.match(planted, new RegExp(`About \\d+ ${PLACE.days} to go\\.$`));
  g.dispose();
});
