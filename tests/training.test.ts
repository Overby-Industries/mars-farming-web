// The How to play tutorial, played through the way the page does it: the game ticks and the tutorial ticks, one frame at a time.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FarmGame } from '../src/game/farmGame.ts';
import { LESSON_COUNT, SKIP_DAYS, Training } from '../src/game/training.ts';
import type { Coach, LessonId, Target } from '../src/game/training.ts';
import { loadTestRules } from './helpers.ts';

const FRAME = 1 / 30;
const ORDER: LessonId[] = ['welcome', 'sow', 'grow', 'dry', 'harvest', 'select', 'ask', 'finish'];

// a coach without a voice whose pointer takes a moment to arrive
function silentCoach(pointed: Target[] = []): Coach {
  let frames = 0;
  return {
    pointTo: (target) => {
      if (++frames < 6) return false;
      frames = 0;
      pointed.push(target);
      return true;
    },
    click: () => {},
    busy: () => false,
  };
}

async function tutorial(playing = false) {
  const game = new FarmGame(await loadTestRules(), { seed: 5 });
  if (playing) game.start();
  game.startTraining(9);
  return { game, training: new Training(game) };
}

// frames of the page: the game's clock, then the tutorial
function frames(game: FarmGame, training: Training, coach: Coach, done: () => boolean, seconds = 200): number {
  for (let t = 0; t < seconds; t += FRAME) {
    if (done()) return t;
    game.tick(FRAME);
    training.tick(FRAME, coach);
  }
  assert.fail(`still in ${training.getView().id} (phase ${training.getView().phase}) after ${seconds} s`);
}

function targetSlot(training: Training) {
  const target = training.getView().target;
  assert.ok(target && (target.kind === 'slot' || target.kind === 'plant'), `no slot to point at in ${training.getView().id}`);
  return { bed: target.bed, slot: target.slot };
}

const at = (training: Training, id: LessonId, phase = 0) => () => training.getView().id === id && training.getView().phase === phase;

test('the practice bed is empty, the clock waits, and the quickest crop is picked', async () => {
  const { game, training } = await tutorial();
  const s = game.getSnapshot();
  assert.equal(s.mission.phase, 'training');
  assert.equal(s.mission.returnsTo, 'briefing');
  assert.ok(s.slots.every((v) => !v.plant));
  assert.equal(s.speed, 0);
  assert.equal(s.crop, 'radish');
  assert.equal(training.getView().id, 'welcome');
  assert.equal(training.getView().target, null);
  game.dispose();
});

test('a player does the six lessons on the real controls, in order', async () => {
  const { game, training } = await tutorial();
  const coach = silentCoach();
  const seen: LessonId[] = [];
  const lines: string[] = [];
  training.subscribe(() => {
    const view = training.getView();
    if (seen.at(-1) !== view.id) seen.push(view.id);
    if (view.line && lines.at(-1) !== view.line.text) lines.push(view.line.text);
  });
  training.pressStart();

  game.press(targetSlot(training)); // sow one slot
  frames(game, training, coach, at(training, 'sow', 1));
  assert.deepEqual(training.getView().target, { kind: 'control', name: 'sow-bed' });
  game.sowBed();
  frames(game, training, coach, at(training, 'grow'));

  assert.deepEqual(training.getView().target, { kind: 'speeds' });
  game.setSpeed(64);
  frames(game, training, coach, at(training, 'dry'));
  frames(game, training, coach, at(training, 'dry', 1));
  assert.equal(game.getSnapshot().speed, 0, 'the clock stops when the bed runs dry');
  assert.equal(game.getSnapshot().status.autoIrrigate, false);
  game.press(targetSlot(training)); // Water
  frames(game, training, coach, at(training, 'harvest'));

  assert.equal(game.getSnapshot().status.autoIrrigate, true);
  assert.ok(game.getSnapshot().speed > 0, 'the harvest lesson runs the clock');
  frames(game, training, coach, at(training, 'harvest', 1));
  assert.equal(game.getSnapshot().speed, 0);
  game.press(targetSlot(training)); // Harvest
  frames(game, training, coach, at(training, 'select'));

  assert.equal(game.getSnapshot().selected, null);
  const picked = targetSlot(training);
  game.select(picked);
  frames(game, training, coach, () => training.getView().done);
  assert.match(training.getView().note, new RegExp(`bed ${picked.bed + 1}, slot ${picked.slot + 1}`, 'i'));
  frames(game, training, coach, at(training, 'ask'));

  assert.deepEqual(training.getView().target, { kind: 'control', name: 'what-now' });
  game.askWhatNow();
  frames(game, training, coach, at(training, 'finish'));

  assert.deepEqual(seen, ORDER.slice(1));
  assert.equal(training.getView().lesson, 0);
  assert.equal(ORDER.length - 2, LESSON_COUNT);
  assert.match(training.getView().text, /your mission/i);
  assert.ok(lines.length >= LESSON_COUNT + 3, 'every lesson is spoken');
  game.dispose();
});

test('Watch it all plays the whole tutorial without help', async () => {
  const { game, training } = await tutorial();
  const pointed: Target[] = [];
  training.toggleWatch();
  const seconds = frames(game, training, silentCoach(pointed), () => training.getView().id === 'finish');
  assert.equal(training.forced, 0);
  assert.ok(seconds < 90, `${seconds.toFixed(0)} s`);
  assert.ok(pointed.some((t) => t.kind === 'control' && t.name === 'sow-bed'));
  assert.ok(pointed.some((t) => t.kind === 'control' && t.name === 'what-now'));
  assert.ok(game.getSnapshot().status.harvestedKg > 0);
  game.dispose();
});

test('Show me does each lesson in turn', async () => {
  const { game, training } = await tutorial();
  const coach = silentCoach();
  training.pressStart();
  for (const id of ORDER.slice(1, -1)) {
    assert.equal(training.getView().id, id);
    training.showMe();
    assert.ok(training.pointing, `no demonstration for ${id}`);
    frames(game, training, coach, () => training.getView().id !== id);
  }
  assert.equal(training.getView().id, 'finish');
  game.dispose();
});

test('skipping ahead stops as soon as the moment the lesson waits for comes', async () => {
  const { game, training } = await tutorial();
  const coach = silentCoach();
  training.pressStart();
  training.showMe();
  frames(game, training, coach, at(training, 'grow'));
  assert.ok(training.getView().waiting);
  const day = game.bay.status().day;
  training.skipDays();
  assert.equal(game.bay.status().day, day + SKIP_DAYS);
  while (training.getView().id === 'grow') {
    training.skipDays();
    training.tick(FRAME, coach);
    training.tick(1, coach);
  }
  while (training.getView().id === 'dry' && training.getView().phase === 0) {
    training.skipDays();
    training.tick(FRAME, coach);
  }
  assert.equal(training.getView().id, 'dry');
  const plants = game.getSnapshot().slots.filter((v) => v.plant);
  assert.ok(plants.length === 8 && plants.every((v) => v.plant!.health > 0.8), 'skipping did not let the plants suffer');
  game.dispose();
});

test('the tutorial waits for the coach to finish speaking before it goes on', async () => {
  const { game, training } = await tutorial();
  let speaking = true;
  const coach: Coach = { ...silentCoach(), busy: () => speaking };
  training.pressStart();
  training.showMe();
  frames(game, training, coach, () => training.getView().done);
  for (let i = 0; i < 90; i++) training.tick(FRAME, coach);
  assert.equal(training.getView().id, 'sow');
  speaking = false;
  training.tick(FRAME, coach);
  assert.equal(training.getView().id, 'grow');
  game.dispose();
});

test('the player\'s own round waits and comes back just as it was', async () => {
  const game = new FarmGame(await loadTestRules(), { seed: 5 });
  game.start();
  for (let i = 0; i < 20; i++) game.skip(6);
  game.setSpeed(16);
  game.setCrop('tomato');
  const before = game.getSnapshot();
  const bed = before.slots.map((v) => v.plant && `${v.plant.species} ${v.plant.progress.toFixed(4)}`);

  game.startTraining(9);
  assert.equal(game.getSnapshot().mission.returnsTo, 'playing');
  const training = new Training(game);
  assert.match(training.getView().hint, /your own farm waits/i);
  training.toggleWatch();
  frames(game, training, silentCoach(), () => training.getView().id === 'finish');
  assert.match(training.getView().text, /farm waits where you left it/i);

  game.endTraining();
  const after = game.getSnapshot();
  assert.equal(after.mission.phase, 'playing');
  assert.equal(after.speed, 16);
  assert.equal(after.crop, 'tomato');
  assert.equal(after.status.day, before.status.day);
  assert.equal(after.status.harvestedKg, before.status.harvestedKg);
  assert.equal(after.mission.plantsLost, before.mission.plantsLost);
  assert.deepEqual(after.slots.map((v) => v.plant && `${v.plant.species} ${v.plant.progress.toFixed(4)}`), bed);
  assert.equal(after.advice, null);
  game.dispose();
});
