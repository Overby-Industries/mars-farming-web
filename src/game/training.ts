// The How to play tutorial: the real game, played through with a coach on a practice bed. It follows the desktop game's training
// (godot/scripts/training.gd), with the same six lessons in the same order:
//
//   SOW     press the + over a slot, then fill the bed       GROW     run the clock and watch the plant's percentage climb
//   DRY     the bed runs low: press Water                    HARVEST  a crop is ripe: press Harvest
//   SELECT  pick a plant and hear it described               ASK      press What now? for the next thing to do
//
// "Show me" does a step on the real controls while a pointer shows where, "Watch it all" plays the whole tutorial, and the waiting can
// be skipped. No React and no three.js here, so the tests can play it. The same file in both farming sims; place.ts holds what differs.

import type { FarmGame, MissionPhase, SlotRef } from './farmGame.ts';
import { PLACE, SLOTS_PER_BED } from './place.ts';
import { slotState } from './slotState.ts';
import type { SlotKind } from './slotState.ts';

export const GROW_TO = 0.25; // the Grow lesson is done when a plant is this far along (0 to 1)
export const FAST = 64; // the clock speed the pointer picks, game hours per second
export const SKIP_DAYS = 5;
export const STALL_S = 10; // watching: a lesson still not done this long after its demo is done for the player
export const DONE_PAUSE_S = 0.9; // a finished lesson goes on after this, once the coach has finished speaking
export const LESSON_COUNT = 6;
// the order the pointer looks at the slots in: near the middle of the front row first
const SLOT_ORDER = [5, 6, 4, 7, 1, 2, 0, 3].filter((slot) => slot < SLOTS_PER_BED);

export type LessonId = 'welcome' | 'sow' | 'grow' | 'dry' | 'harvest' | 'select' | 'ask' | 'finish';

export type Target =
  | { kind: 'slot'; bed: number; slot: number } // the button over a slot
  | { kind: 'plant'; bed: number; slot: number } // the plant under that button
  | { kind: 'speeds' } // 16x and 64x
  | { kind: 'control'; name: 'speed-64' | 'sow-bed' | 'what-now' };

// what the page gives the tutorial on every frame
export interface Coach {
  pointTo(target: Target, dt: number): boolean; // moves the on-screen pointer towards a target; true once it is there
  click(): void; // the pointer presses
  busy(): boolean; // the coach is still speaking, or the words still need time to be read
}

export interface Line {
  id: number;
  text: string;
}

export interface TrainingView {
  id: LessonId;
  phase: number;
  title: string;
  lesson: number; // 1 to LESSON_COUNT; 0 for the welcome and the end
  text: string;
  hint: string;
  note: string; // what the coach adds: the picked plant in words
  done: boolean;
  line: Line | null; // the newest thing to say aloud
  target: Target | null; // what the ring is around
  auto: boolean; // watching
  waiting: boolean; // waiting for game time: the page offers to skip ahead
  returnsTo: MissionPhase | null;
}

interface PhaseText {
  text: string;
  hint: string;
  compactHint?: string; // on small screens, where the layout differs
  say?: string; // spoken, where the words on screen would sound wrong
}

interface Lesson {
  id: LessonId;
  title: string;
  lesson: number;
  praise?: string;
  phases: PhaseText[];
}

// {crop}, {bed}, {tank}, {sowBed} and {days} are filled in
const LESSONS: Lesson[] = [
  {
    id: 'welcome', title: PLACE.welcome, lesson: 0, phases: [{
      text: 'This short tutorial is the real game on a practice bed. You will sow {crop}, let it grow, water it when it runs dry, harvest it, look at a plant and ask what to do next.',
      hint: 'Press Start and do each step yourself, or Watch it all to see it played through.',
    }],
  },
  {
    id: 'sow', title: 'Sow', lesson: 1, praise: 'Sown.', phases: [{
      text: 'Every empty slot has a + over it. Press one to sow {crop} in that slot.',
      hint: '+ sows the crop picked under "+ sows". The tutorial picked {crop}, the quickest to grow.',
      say: 'Every empty slot has a plus over it. Press one to sow {crop} in that slot.',
    }, {
      text: 'Slot by slot is precise. To fill the rest of the bed at once, press {sowBed}.',
      hint: '{sowBed} is in the slot panel, which works on the bed you picked. A full bed is what you will water and harvest.',
    }],
  },
  {
    id: 'grow', title: 'Grow', lesson: 2, praise: 'It is growing.', phases: [{
      text: 'Plants grow as time passes. Press 16x or 64x, and watch the percentage on the plant\'s button climb.',
      hint: 'The clock is paused until you start it.',
      say: 'Plants grow as time passes. Press the sixteen times or the sixty-four times button, and watch the percentage on the plant\'s button climb.',
    }],
  },
  {
    id: 'dry', title: 'Dry', lesson: 3, praise: 'Watered.', phases: [{
      text: 'Plants drink from their bed. Keep the clock running until the bed runs low: its buttons turn blue and say Water.',
      hint: 'Automatic irrigation is off for this lesson.',
    }, {
      text: 'Bed {bed} is running dry, so the clock is paused. Press Water on any plant in that bed.',
      hint: 'The water comes from the {tank}. The slot panel can water the bed too.',
    }],
  },
  {
    id: 'harvest', title: 'Harvest', lesson: 4, praise: 'Harvested.', phases: [{
      text: 'Now let it ripen. Automatic irrigation is on, so the bed waters itself while you wait. A ripe crop\'s button says Harvest.',
      hint: 'Automatic irrigation is the checkbox in the left panel. It draws on the {tank}.',
      compactHint: 'Automatic irrigation draws on the {tank}.',
    }, {
      text: 'A crop is ripe, so the clock is paused. Press its Harvest button.',
      hint: 'What you harvest adds up in the left panel.',
      compactHint: 'What you harvest adds up in the bar at the top.',
    }],
  },
  {
    id: 'select', title: 'Select', lesson: 5, praise: 'That is how you check on a plant.', phases: [{
      text: 'Click or tap any plant or slot in the bed. The slot panel shows its details, and the coach describes it.',
      hint: 'Drag to look around; scroll or pinch to zoom.',
    }],
  },
  {
    id: 'ask', title: 'What now?', lesson: 6, phases: [{
      text: 'Not sure what to do next? Press What now? for the most useful thing to do right now.',
      hint: 'Ask as often as you like, here or on your own farm.',
      say: 'Not sure what to do next? Press What now, for the most useful thing to do right now.',
    }],
  },
  {
    id: 'finish', title: 'Tutorial complete', lesson: 0, phases: [{
      text: 'That is the whole loop: sow, grow, water, harvest, and press What now? when you are unsure.',
      hint: 'How to play brings this tutorial back any time.',
    }],
  },
];

type Action =
  | { wait: number }
  | { point: () => Target | null }
  | { press: () => void }
  | { until: () => boolean; limit: number };

const slotTarget = (ref: SlotRef | null): Target | null => (ref ? { kind: 'slot', ...ref } : null);

export class Training {
  forced = 0; // lessons the watch mode had to do because the demo did not (the tests expect 0)
  private readonly game: FarmGame;
  private readonly compact: () => boolean;
  private step = 0;
  private phase = 0;
  private time = 0;
  private advanceAt = -1;
  private dryBed = 0;
  private baseKg = 0;
  private askedBefore = 0;
  private note = '';
  private line: Line | null = null;
  private lineCount = 0;
  private auto = false;
  private demoRan = false;
  private stall = 0;
  private script: Action[] = [];
  private waited = 0;
  private view!: TrainingView;
  private viewKey = '';
  private readonly listeners = new Set<() => void>();

  // game.startTraining() has made the practice bed
  constructor(game: FarmGame, compact: () => boolean = () => false) {
    this.game = game;
    this.compact = compact;
    this.enter(0);
  }

  // ---- the page's side --------------------------------------------------------------------------

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getView = (): TrainingView => this.view;

  // the pointer is showing something
  get pointing(): boolean {
    return this.script.length > 0;
  }

  // Advance the tutorial by `dt` real seconds. The game's own clock runs in FarmGame.tick.
  tick(dt: number, coach: Coach): void {
    this.time += dt;
    this.runScript(dt, coach);
    if (this.advanceAt >= 0) {
      if (this.time >= this.advanceAt && !coach.busy()) this.enter(this.step + 1);
    } else if (this.id !== 'finish') {
      this.moveOn();
      if (this.stepDone()) this.complete(coach);
      else if (this.auto) this.watch(dt, coach);
    }
    this.refresh();
  }

  pressStart(): void {
    if (this.id === 'welcome') this.enter(1);
  }

  showMe(): void {
    if (this.id !== 'welcome' && this.id !== 'finish' && this.advanceAt < 0) this.startDemo();
    this.refresh();
  }

  toggleWatch(): void {
    this.auto = !this.auto;
    if (!this.auto) this.script = [];
    this.refresh();
  }

  // jump ahead, stopping as soon as the moment the lesson waits for has come
  skipDays(): void {
    if (!this.waiting()) return;
    for (let hours = 0; hours < SKIP_DAYS * 24 && !this.momentHasCome(); hours += 6) this.game.skip(6);
    this.refresh();
  }

  // ---- the lessons ------------------------------------------------------------------------------

  private get id(): LessonId {
    return LESSONS[this.step].id;
  }

  private enter(step: number): void {
    this.step = Math.min(step, LESSONS.length - 1);
    this.phase = 0;
    this.advanceAt = -1;
    this.script = [];
    this.demoRan = false;
    this.stall = 0;
    this.note = '';
    const game = this.game;
    switch (this.id) {
      case 'welcome':
        game.setSpeed(0);
        break;
      case 'dry':
        game.setAutoIrrigate(false);
        break;
      case 'harvest':
        game.setAutoIrrigate(true);
        this.baseKg = game.bay.status().harvestedKg;
        if (game.getSnapshot().speed <= 0) game.setSpeed(FAST);
        break;
      case 'select':
        game.select(null);
        break;
      case 'ask':
        game.dismissAdvice();
        this.askedBefore = game.getSnapshot().asked;
        break;
    }
    this.speak();
    this.refresh();
  }

  private setPhase(phase: number): void {
    this.phase = phase;
    this.speak();
  }

  private speak(): void {
    const words = LESSONS[this.step].phases[this.phase];
    this.say(this.format(words.say ?? this.fullText()));
  }

  private say(text: string): void {
    this.line = { id: ++this.lineCount, text };
  }

  // the moments the Dry and Harvest lessons wait for: the clock stops there, so nothing is lost while the player learns
  private moveOn(): void {
    if (this.phase !== 0) return;
    if (this.id === 'sow' && this.occupied() > 0) {
      this.setPhase(1);
    } else if (this.id === 'dry') {
      const ref = this.find('water');
      if (ref) {
        this.dryBed = ref.bed;
        this.game.setSpeed(0);
        this.setPhase(1);
      }
    } else if (this.id === 'harvest' && this.find('harvest')) {
      this.game.setSpeed(0);
      this.setPhase(1);
    }
  }

  private stepDone(): boolean {
    switch (this.id) {
      case 'sow': return this.phase === 1 && this.someBedFull();
      case 'grow': return this.bestProgress() >= GROW_TO;
      case 'dry': return this.phase === 1 && !this.bedSays(this.dryBed, 'water');
      case 'harvest': return this.game.bay.status().harvestedKg > this.baseKg + 0.0001;
      case 'select': return this.game.getSnapshot().selected !== null;
      case 'ask': return this.game.getSnapshot().asked > this.askedBefore;
      default: return false;
    }
  }

  private complete(coach: Coach): void {
    this.advanceAt = this.time + DONE_PAUSE_S;
    this.script = [];
    const selected = this.game.getSnapshot().selected;
    if (this.id === 'select' && selected) {
      // the coach describes what was picked; that is the lesson's feedback
      this.note = this.game.describe(selected);
      this.say(this.note);
    } else {
      const praise = LESSONS[this.step].praise;
      if (praise && !coach.busy()) this.say(praise);
    }
  }

  private waiting(): boolean {
    return this.advanceAt < 0 && (this.id === 'grow' || ((this.id === 'dry' || this.id === 'harvest') && this.phase === 0));
  }

  private momentHasCome(): boolean {
    if (this.id === 'grow') return this.bestProgress() >= GROW_TO;
    return this.find(this.id === 'dry' ? 'water' : 'harvest') !== null;
  }

  // ---- the bed ----------------------------------------------------------------------------------

  private slots(): SlotRef[] {
    const refs: SlotRef[] = [];
    for (let bed = 0; bed < this.game.bay.bedCount(); bed++) for (const slot of SLOT_ORDER) refs.push({ bed, slot });
    return refs;
  }

  private kind(ref: SlotRef): SlotKind {
    return slotState(this.game.bay, ref.bed, ref.slot).kind;
  }

  private find(kind: SlotKind): SlotRef | null {
    return this.slots().find((ref) => this.kind(ref) === kind) ?? null;
  }

  private bedSays(bed: number, kind: SlotKind): boolean {
    return this.slots().some((ref) => ref.bed === bed && this.kind(ref) === kind);
  }

  private occupied(): number {
    return this.slots().filter((ref) => this.game.bay.plantAt(ref.bed, ref.slot)).length;
  }

  private someBedFull(): boolean {
    for (let bed = 0; bed < this.game.bay.bedCount(); bed++) {
      if (this.slots().filter((ref) => ref.bed === bed).every((ref) => this.game.bay.plantAt(ref.bed, ref.slot))) return true;
    }
    return false;
  }

  private bestProgress(): number {
    return Math.max(0, ...this.slots().map((ref) => this.game.bay.plantAt(ref.bed, ref.slot)?.progress ?? 0));
  }

  private sowSlot(): SlotRef | null {
    return this.find('sow');
  }

  private plantSlot(): SlotRef | null {
    return this.slots().find((ref) => this.game.bay.plantAt(ref.bed, ref.slot)) ?? null;
  }

  // ---- the pointer: what "Show me" does, on the real controls ------------------------------------

  private startDemo(): void {
    const script = this.demo();
    if (script.length === 0) return;
    this.demoRan = true;
    this.script = script;
    this.waited = 0;
  }

  private demo(): Action[] {
    const press: Action = { press: () => this.act() };
    const speedUp: Action[] = this.game.getSnapshot().speed < 16
      ? [{ wait: 0.4 }, { point: () => ({ kind: 'control', name: 'speed-64' }) }, { wait: 0.5 }, { press: () => this.game.setSpeed(FAST) }]
      : [];
    const pointAndPress = (point: () => Target | null): Action[] => [{ wait: 0.4 }, { point }, { wait: 0.5 }, press, { wait: 0.4 }];
    switch (this.id) {
      case 'sow': {
        const sowBed = pointAndPress(() => ({ kind: 'control', name: 'sow-bed' }));
        if (this.phase === 1) return sowBed;
        return [...pointAndPress(() => slotTarget(this.sowSlot())), { until: () => this.phase === 1, limit: 5 }, ...sowBed];
      }
      case 'grow':
        return [...speedUp, { until: () => this.stepDone(), limit: 150 }];
      case 'dry':
      case 'harvest': {
        const kind = this.id === 'dry' ? 'water' : 'harvest';
        const act = pointAndPress(() => slotTarget(this.find(kind)));
        if (this.phase === 1) return act;
        return [...speedUp, { until: () => this.phase === 1, limit: 150 }, ...act];
      }
      case 'select':
        return pointAndPress(() => {
          const ref = this.plantSlot();
          return ref ? { kind: 'plant', ...ref } : null;
        });
      case 'ask':
        return pointAndPress(() => ({ kind: 'control', name: 'what-now' }));
      default:
        return [];
    }
  }

  // what the player's hand would do for the lesson, through the same calls the controls make
  private act(): void {
    const game = this.game;
    switch (this.id) {
      case 'sow':
        if (this.phase === 0) {
          const ref = this.sowSlot();
          if (ref) game.press(ref);
        } else {
          if (!game.getSnapshot().selected) game.select(this.plantSlot());
          game.sowBed();
        }
        break;
      case 'grow':
        game.setSpeed(FAST);
        break;
      case 'dry':
      case 'harvest': {
        const ref = this.find(this.id === 'dry' ? 'water' : 'harvest');
        if (ref) game.press(ref);
        break;
      }
      case 'select': {
        const ref = this.plantSlot();
        if (ref) game.select(ref);
        break;
      }
      case 'ask':
        game.askWhatNow();
        break;
    }
  }

  private runScript(dt: number, coach: Coach): void {
    const action = this.script[0];
    if (!action) return;
    this.waited += dt;
    let done: boolean;
    if ('wait' in action) {
      done = this.waited >= action.wait;
    } else if ('point' in action) {
      const target = action.point();
      done = !target || coach.pointTo(target, dt) || this.waited > 2.5;
    } else if ('press' in action) {
      coach.click();
      action.press();
      done = true;
    } else {
      done = action.until() || this.waited >= action.limit;
    }
    if (done && this.script[0] === action) {
      this.script.shift();
      this.waited = 0;
    }
  }

  // "Watch it all": say the lesson, then show it with the pointer; if it somehow does not get done, do it for the player
  private watch(dt: number, coach: Coach): void {
    if (coach.busy() || this.script.length > 0) return;
    if (this.id === 'welcome') {
      this.enter(1);
    } else if (!this.demoRan) {
      this.startDemo();
    } else {
      this.stall += dt;
      if (this.stall > STALL_S) {
        this.stall = 0;
        this.forced++;
        if (this.waiting()) this.skipDays();
        else this.act();
      }
    }
  }

  // ---- the view ---------------------------------------------------------------------------------

  private format(text: string): string {
    const crop = this.game.getSnapshot().crop;
    return text
      .replaceAll('{crop}', crop)
      .replaceAll('{bed}', String(this.dryBed + 1))
      .replaceAll('{tank}', PLACE.reservoir)
      .replaceAll('{sowBed}', this.compact() ? 'Sow bed' : 'Sow the whole bed')
      .replaceAll('{days}', PLACE.days);
  }

  // the lesson's words on screen; the end also says what comes next
  private fullText(): string {
    const text = LESSONS[this.step].phases[this.phase].text;
    if (this.id !== 'finish') return this.format(text);
    const returnsTo = this.game.getSnapshot().mission.returnsTo;
    const next = returnsTo === 'briefing' || returnsTo === null ? `Next, your mission: ${PLACE.mission}.` : 'Your farm waits where you left it.';
    return this.format(`${text} ${next}`);
  }

  private hint(): string {
    const lesson = LESSONS[this.step];
    if (this.advanceAt >= 0) return lesson.praise ? `Done. ${lesson.praise}` : 'Done.';
    if (this.waiting() && this.game.getSnapshot().speed <= 0) return 'The clock is paused: press 16x or 64x, or skip ahead.';
    const words = lesson.phases[this.phase];
    let hint = this.format((this.compact() && words.compactHint) || words.hint);
    const returnsTo = this.game.getSnapshot().mission.returnsTo;
    if (this.id === 'welcome' && (returnsTo === 'playing' || returnsTo === 'free')) hint += ' Your own farm waits and comes back afterwards.';
    return hint;
  }

  // what the ring is around now
  private target(): Target | null {
    if (this.advanceAt >= 0) return null;
    const speeds: Target | null = this.game.getSnapshot().speed < 16 ? { kind: 'speeds' } : null;
    switch (this.id) {
      case 'sow': return this.phase === 1 ? { kind: 'control', name: 'sow-bed' } : slotTarget(this.sowSlot());
      case 'grow': return speeds;
      case 'dry': return this.phase === 1 ? slotTarget(this.find('water')) : speeds;
      case 'harvest': return this.phase === 1 ? slotTarget(this.find('harvest')) : speeds;
      case 'select': {
        const ref = this.plantSlot();
        return ref ? { kind: 'plant', ...ref } : null;
      }
      case 'ask': return { kind: 'control', name: 'what-now' };
      default: return null;
    }
  }

  private refresh(): void {
    const lesson = LESSONS[this.step];
    const view: TrainingView = {
      id: lesson.id,
      phase: this.phase,
      title: lesson.title,
      lesson: lesson.lesson,
      text: this.fullText(),
      hint: this.hint(),
      note: this.note,
      done: this.advanceAt >= 0,
      line: this.line,
      target: this.target(),
      auto: this.auto,
      waiting: this.waiting(),
      returnsTo: this.game.getSnapshot().mission.returnsTo,
    };
    const key = JSON.stringify(view);
    if (key === this.viewKey) return;
    this.viewKey = key;
    this.view = view;
    for (const listener of this.listeners) listener();
  }
}
