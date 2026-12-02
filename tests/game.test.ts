import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MARS_DOME_SETTINGS, makeDomeBay, SLOTS_PER_BED } from '../src/game/dome.ts';
import { DEFAULT_SPEED, FarmGame, MAX_HOURS_PER_TICK } from '../src/game/farmGame.ts';
import { slotState } from '../src/game/slotState.ts';
import { SPECIES_KEYS, Stage } from '../src/rules/types.ts';
import { loadTestRules } from './helpers.ts';

// runs the game as the page does, one drawn frame at a time
function play(game: FarmGame, gameHours: number): void {
  const frame = 1 / 60;
  const start = hoursSinceStart(game);
  while (hoursSinceStart(game) - start < gameHours) game.tick(frame);
  game.publish();
}

function hoursSinceStart(game: FarmGame): number {
  const status = game.bay.status();
  return (status.day - 1) * 24 + status.clockH - 6;
}

// a round already started (the briefing closed)
async function startedGame(options: ConstructorParameters<typeof FarmGame>[1] = { seed: 3 }): Promise<FarmGame> {
  const game = new FarmGame(await loadTestRules(), options);
  game.start();
  return game;
}

test('the rules load and know the crops, the first four first, and the groups the picker sorts them into', async () => {
  const rules = await loadTestRules();
  const species = rules.speciesList();
  assert.deepEqual(species.map((s) => s.key), [...SPECIES_KEYS]);
  assert.deepEqual(species.slice(0, 4).map((s) => s.key), ['lettuce', 'radish', 'tomato', 'potato']);
  const groups = rules.groupList();
  assert.deepEqual(groups.map((g) => g.key), ['greens', 'roots', 'fruit', 'grains', 'legumes']);
  assert.ok(groups.every((g) => g.name.length > 0 && g.label.length > 0 && g.label.length <= 8), 'every group has a name and a label short enough for a tab');
  for (const group of groups) {
    const members = species.filter((s) => s.group === group.key);
    assert.ok(members.length >= 4 && members.length <= 7, `${group.key} holds ${members.length} crops: few enough to scan`);
  }
  assert.equal(species.length, 29);
  assert.ok(species.every((s) => s.kcalPerKg > 0 && s.daysToMature > 0), 'every crop gives food and takes time');
  // the protein of the same food entries (USDA): a few grams a kilo of lettuce, hundreds of a soybean; never more energy than the food holds
  assert.ok(species.every((s) => s.proteinPerKg > 5 && s.proteinPerKg < 400 && 4 * s.proteinPerKg < s.kcalPerKg), 'every crop carries some protein');
  assert.equal(species.find((s) => s.key === 'soybean')!.proteinPerKg, 364.9);
  assert.equal(species.find((s) => s.key === 'lettuce')!.proteinPerKg, 13.6);
  // the quickest crop (the tutorial sows it) stays the radish
  assert.equal(species.reduce((a, b) => (b.daysToMature < a.daysToMature ? b : a)).key, 'radish');
});

test('a Mars dome bay takes every setting', async () => {
  const rules = await loadTestRules();
  const bay = makeDomeBay(rules, 7, 1);
  const status = bay.status();
  assert.equal(status.tankCapacityL, 120);
  assert.equal(status.tankL, 80);
  assert.equal(status.sunPeakPpfd, 650);
  assert.equal(status.powerBudgetW, 360);
  assert.equal(bay.bedCount(), 1);
  assert.equal(bay.bedInfo(0)!.lightLevel, 0.5);
  assert.equal(bay.setSetting('no_such_setting' as (typeof MARS_DOME_SETTINGS)[number][0], 1), false);
  bay.delete();
});

test('the game starts with a row of lettuce growing, at 4x, with nothing selected', async () => {
  const game = await startedGame();
  const s = game.getSnapshot();
  assert.equal(s.beds.length, 1);
  assert.equal(s.slots.length, SLOTS_PER_BED);
  assert.ok(s.slots.slice(4).every((v) => v.plant?.species === 'lettuce' && v.state.kind === 'growing'));
  assert.ok(s.slots.slice(0, 4).every((v) => v.state.kind === 'sow'));
  assert.equal(s.speed, DEFAULT_SPEED);
  assert.equal(s.selected, null);
  assert.equal(s.status.day, 1);
  game.dispose();
});

test('time passes with the frames: not while paused, and at most a few hours at once', async () => {
  const game = await startedGame();
  game.setSpeed(0);
  game.tick(10);
  assert.equal(hoursSinceStart(game), 0);
  game.setSpeed(64);
  game.tick(10); // a hidden tab coming back
  assert.ok(Math.abs(hoursSinceStart(game) - MAX_HOURS_PER_TICK) < 1e-9);
  game.dispose();
});

test('a portal pause stops time and keeps the speed', async () => {
  const game = await startedGame();
  game.setSpeed(16);
  game.setHeld(true);
  game.tick(0.5);
  assert.equal(hoursSinceStart(game), 0);
  game.setHeld(false);
  game.tick(0.25);
  assert.ok(Math.abs(hoursSinceStart(game) - 4) < 1e-9);
  assert.equal(game.getSnapshot().speed, 16);
  game.dispose();
});

test('the page hears about changes about four times a second', async () => {
  const game = await startedGame();
  let heard = 0;
  const stop = game.subscribe(() => heard++);
  for (let i = 0; i < 60; i++) game.tick(1 / 60); // one second
  assert.ok(heard >= 3 && heard <= 4, `heard ${heard}`);
  const before = game.getSnapshot();
  assert.equal(game.getSnapshot(), before); // the same object until something changes
  stop();
  game.publish();
  assert.ok(heard <= 4);
  game.dispose();
});

test('lettuce ripens, is announced, and the button harvests it and sows again', async () => {
  const game = await startedGame();
  game.setAutoIrrigate(true);
  let announced = false;
  game.subscribe(() => {
    if (game.getSnapshot().message?.text.endsWith('in bed 1 is ready')) announced = true;
  });
  // feed the bed when it runs short, as a player would
  for (let day = 0; day < 60 && !game.getSnapshot().slots[4].plant?.ready; day++) {
    play(game, 24);
    if (game.getSnapshot().beds[0].nutrient < 0.5) {
      game.select({ bed: 0, slot: 4 });
      game.feed();
    }
  }
  const ripe = game.getSnapshot().slots[4];
  assert.ok(ripe.plant?.ready, `not ready: ${JSON.stringify(ripe.plant)}`);
  assert.equal(ripe.state.kind, 'harvest');
  assert.ok(announced);

  game.press({ bed: 0, slot: 4 });
  let s = game.getSnapshot();
  assert.ok(s.status.harvestedKg > 0);
  assert.match(s.message!.text, /^Harvested \d+\.\d\d kg of lettuce: 1 of 3 mission crops$/);
  assert.equal(s.slots[4].state.kind, 'sow');
  assert.deepEqual(s.selected, { bed: 0, slot: 4 });

  game.setCrop('radish');
  game.press({ bed: 0, slot: 4 });
  s = game.getSnapshot();
  assert.equal(s.slots[4].plant?.species, 'radish');
  assert.equal(s.slots[4].plant?.stage, Stage.Seed);
  game.dispose();
});

test('a dry bed asks for water, and watering answers', async () => {
  const game = await startedGame();
  game.setAutoIrrigate(false);
  for (let day = 0; day < 40 && game.getSnapshot().slots.every((v) => v.state.kind !== 'water'); day++) play(game, 24);
  const thirsty = game.getSnapshot().slots.find((v) => v.state.kind === 'water');
  assert.ok(thirsty, 'no slot asked for water');
  const before = game.getSnapshot().beds[0].waterL;
  game.press(thirsty);
  assert.ok(game.getSnapshot().beds[0].waterL > before);
  game.dispose();
});

test('a full bed has no room: the game says so', async () => {
  const game = await startedGame();
  game.select({ bed: 0, slot: 0 });
  for (let i = 0; i < 20; i++) game.water();
  assert.equal(game.water(), 0);
  assert.equal(game.getSnapshot().message?.text, 'Nothing to add: the bed is full or the tank is empty');
  game.dispose();
});

test('an empty slot offers to sow, and sowing the whole bed fills every empty slot', async () => {
  const game = await startedGame({ seed: 3, startCrop: null });
  assert.ok(game.getSnapshot().slots.every((v) => v.state.kind === 'sow' && v.state.text === '+' && v.visualKey === 'empty'));
  game.select({ bed: 0, slot: 4 });
  assert.equal(game.sowBed(), SLOTS_PER_BED);
  assert.equal(game.clear(), true);
  assert.equal(slotState(game.bay, 0, 4).kind, 'sow');
  game.dispose();
  game.tick(1); // after the page lets go of the game, nothing happens
});
