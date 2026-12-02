// Every crop can be grown the way a player grows it: sow it, press what the button over it says (Water, Feed), and pick it when it
// says Harvest. The rules' own tests grow every crop in both greenhouses; this does it through the game, with the buttons.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FarmGame } from '../src/game/farmGame.ts';
import { slotState } from '../src/game/slotState.ts';
import { loadTestRules } from './helpers.ts';

test('every crop can be sown, grown and harvested with the buttons, in the time the rules give it and a little over', async () => {
  const rules = await loadTestRules();
  for (const species of rules.speciesList()) {
    const game = new FarmGame(rules, { seed: 7, startCrop: null });
    game.start();
    game.setCrop(species.key);
    const slot = { bed: 0, slot: 0 };
    game.press(slot); // + sows the chosen crop
    assert.equal(game.getSnapshot().slots[0].plant?.species, species.key, `${species.key} is sown`);

    let picked = 0;
    for (let turn = 0; turn < (24 * 300) / 4 && picked === 0; turn++) { // four game hours a turn, 300 days at the most
      const kind = slotState(game.bay, 0, 0).kind;
      assert.notEqual(kind, 'clear', `${species.key} died on day ${game.getSnapshot().status.day}`);
      if (kind === 'harvest' || kind === 'water' || kind === 'feed') game.press(slot);
      game.tick(1);
      game.publish();
      picked = game.getSnapshot().status.harvestedBySpecies[species.key];
    }
    const { status } = game.getSnapshot();
    assert.ok(picked > 0, `${species.key} was never harvested`);
    assert.equal(status.harvestedKg, picked, `${species.key} is the only crop harvested`);
    // what a slot gives: at most the rules' yield, and most of it for a plant that was looked after
    assert.ok(picked <= species.yieldKg * 1.0001 && picked >= species.yieldKg * 0.5, `${species.key} gave ${picked} kg of ${species.yieldKg}`);
    // ripe in about the days the rules give it: a little over where the light is short of what the crop likes
    const days = status.day - 1;
    assert.ok(days > species.daysToMature * 0.9 && days < species.daysToMature * 1.8, `${species.key} was ripe after ${days} days (the rules say ${species.daysToMature})`);
    game.dispose();
  }
});
