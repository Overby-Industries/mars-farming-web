import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeDomeBay } from '../src/game/dome.ts';
import type { GroupKey, SpeciesKey } from '../src/rules/types.ts';
import { loadTestRules } from './helpers.ts';

// The rules library scores a colony partly on its diet (core/colony.hpp; its own tests are in the library). These check that the browser
// binding carries the numbers the score is made of, as the desktop games' binding does.

const GROUPS: GroupKey[] = ['greens', 'roots', 'fruit', 'grains', 'legumes'];

const sum = (values: number[]): number => values.reduce((a, b) => a + b, 0);

test('the rules say what the colony score asks of the menu', async () => {
  const diet = (await loadTestRules()).dietRules();
  assert.equal(diet.balanceBonus, 0.3);
  assert.equal(diet.proteinBonus, 0.1);
  assert.equal(diet.proteinFloor, 15);
  assert.equal(diet.proteinTarget, 30);
  assert.equal(diet.proteinMinKcalPerKg, 600);
  assert.equal(diet.varietyMaxCrops, 8);
  assert.equal(diet.pointsPerCrop, 150);
  assert.deepEqual(Object.keys(diet.groupShare), GROUPS);
  assert.ok(Math.abs(sum(Object.values(diet.groupShare)) - 0.5) < 1e-9, 'the five groups are asked for half of the energy between them');
  assert.equal(diet.groupShare.grains, 0.2);
});

test('a colony that has grown nothing has an empty menu, and the diet is worth nothing yet', async () => {
  const rules = await loadTestRules();
  const bay = makeDomeBay(rules, 7, 1);
  bay.startColony(0, 1, 1);
  const c = bay.colony();
  assert.deepEqual(Object.keys(c.dietShares!), GROUPS);
  assert.deepEqual(Object.keys(c.dietCredits!), GROUPS);
  assert.ok(Object.values(c.dietShares!).every((v) => v === 0) && Object.values(c.dietCredits!).every((v) => v === 0));
  assert.equal(c.groupsMet, 0);
  assert.equal(c.plateCredit, 0);
  assert.equal(c.proteinPer1000Kcal, 0);
  assert.equal(c.proteinCredit, 0);
  assert.equal(c.scoreParts!.balance, 0);
  assert.equal(c.scoreParts!.protein, 0);
  bay.delete();
});

test('what a farm harvests is a menu: the diet bonuses are shares of the food points, scaled by how good the menu is', async () => {
  const rules = await loadTestRules();
  const diet = rules.dietRules();
  const bay = makeDomeBay(rules, 7, 1);
  bay.setSetting('auto_irrigate', 1);
  bay.setSetting('nutrient_stock', 200);
  bay.startColony(0, 1, 1);
  // two slots each of a green, a root, a grain and a legume, and no fruit
  const crops: SpeciesKey[] = ['lettuce', 'lettuce', 'radish', 'radish', 'barley', 'barley', 'pea', 'pea'];
  crops.forEach((crop, slot) => assert.ok(bay.plant(0, slot, crop)));
  let c = bay.colony();
  const grownAll = () => c.dietShares!.greens > 0 && c.dietShares!.roots > 0 && c.dietShares!.grains > 0 && c.dietShares!.legumes > 0;
  for (let day = 0; day < 118 && c.running && !grownAll(); day++) {
    if (bay.bedInfo(0)!.nutrient < 0.5) bay.feed(0, 1);
    crops.forEach((crop, slot) => {
      if (bay.plantAt(0, slot)?.ready) {
        bay.harvest(0, slot);
        bay.plant(0, slot, crop);
      }
    });
    bay.advance(24);
    c = bay.colony();
  }
  assert.ok(c.running && grownAll(), `four of the five food groups were harvested (day ${c.day})`);

  const shares = c.dietShares!;
  const credits = c.dietCredits!;
  assert.equal(shares.fruit, 0, 'no fruit was grown');
  assert.ok(Math.abs(sum(Object.values(shares)) - 1) < 1e-9, 'the shares of what was grown add up to the whole');
  for (const group of GROUPS) {
    assert.ok(Math.abs(credits[group] - Math.min(1, shares[group] / diet.groupShare[group])) < 1e-9, `${group} earns up to the share it is asked for`);
  }
  assert.ok(Math.abs(c.plateCredit! - sum(Object.values(credits)) / 5) < 1e-9, 'the plate is the average of the groups');
  assert.ok(c.plateCredit! <= 0.8 + 1e-9 && c.groupsMet! <= 4, 'and cannot be complete without fruit');

  const parts = c.scoreParts!;
  assert.ok(parts.balance > 0 && Math.abs(parts.balance - diet.balanceBonus * parts.food * c.plateCredit!) < 1e-6, 'the balance bonus is a share of the food points');
  const credit = Math.min(1, Math.max(0, (c.proteinPer1000Kcal! - diet.proteinFloor) / (diet.proteinTarget - diet.proteinFloor)));
  assert.ok(c.proteinPer1000Kcal! > 0 && Math.abs(c.proteinCredit! - credit) < 1e-9, 'the protein is judged between the floor and the target');
  assert.ok(Math.abs(parts.protein - diet.proteinBonus * parts.food * c.proteinCredit!) < 1e-6, 'and the protein bonus is a share of the food points by that');
  const total = parts.days + parts.food + parts.variety + parts.balance + parts.protein + parts.reserve + parts.growth + parts.expansion + parts.bonus - parts.lost - parts.hunger;
  assert.ok(Math.abs(c.score! - total * parts.multiplier) <= 1, 'every part is there: they add up to the score');
  bay.delete();
});
